#!/usr/bin/env python3
"""
Parser for Apple's compiled UIKit "NIBArchive" format (used for .nib files
since iOS 6 - this app is Xcode 6.1/iOS 8.1, so all its .nib files are this
format). Not a documented Apple format; ibtool won't decompile it back to
XML for us (confirmed by trying), so this is a from-scratch implementation
based on published reverse-engineering:
  - https://github.com/matsmattsson/nibsqueeze/blob/master/NibArchive.md
  - https://www.mothersruin.com/software/Archaeology/reverse/uinib.html

Format, in brief: a 50-byte header (10-byte "NIBArchive" magic + ten
uint32 LE fields: format version, coder version, then count+offset pairs
for four tables - objects, keys, values, class names), followed by the
four tables themselves. Objects reference a class name and a contiguous
run of key/value pairs; values are typed (int8/16/32/64, float, double,
bool, nil, byte-blob, or a reference to another object index) and each
carries an index into the key table for its property name.

Usage:
    python3 parse_nib.py <file.nib>            # dump the full object tree
    python3 parse_nib.py <file.nib> --frames    # just view/center/bounds-ish keys
"""
import struct
import sys

VINT_CONTINUE_LIMIT = 5  # sanity cap; real values never need more than this


def read_vint(data, pos):
    result = 0
    shift = 0
    for _ in range(VINT_CONTINUE_LIMIT * 8):
        b = data[pos]
        pos += 1
        result |= (b & 0x7F) << shift
        if b & 0x80:
            return result, pos
        shift += 7
    raise ValueError(f"varint too long at {pos}")


class NibArchive:
    def __init__(self, data):
        self.data = data
        if data[:10] != b"NIBArchive":
            raise ValueError("not a NIBArchive file (bad magic)")
        (self.format_version, self.coder_version,
         self.object_count, self.object_offset,
         self.key_count, self.key_offset,
         self.value_count, self.value_offset,
         self.class_count, self.class_offset) = struct.unpack_from("<10I", data, 10)

        self.objects = self._parse_objects()
        self.keys = self._parse_keys()
        self.values = self._parse_values()
        self.classes = self._parse_classes()

    def _parse_objects(self):
        pos = self.object_offset
        out = []
        for _ in range(self.object_count):
            class_index, pos = read_vint(self.data, pos)
            value_start, pos = read_vint(self.data, pos)
            value_count, pos = read_vint(self.data, pos)
            out.append((class_index, value_start, value_count))
        return out

    def _parse_keys(self):
        pos = self.key_offset
        out = []
        for _ in range(self.key_count):
            length, pos = read_vint(self.data, pos)
            name = self.data[pos:pos + length].decode("utf-8", errors="replace")
            pos += length
            out.append(name)
        return out

    def _parse_values(self):
        pos = self.value_offset
        out = []
        d = self.data
        for _ in range(self.value_count):
            key_id, pos = read_vint(d, pos)
            vtype = d[pos]
            pos += 1
            if vtype == 0:
                v = struct.unpack_from("<b", d, pos)[0]; pos += 1
            elif vtype == 1:
                v = struct.unpack_from("<h", d, pos)[0]; pos += 2
            elif vtype == 2:
                v = struct.unpack_from("<i", d, pos)[0]; pos += 4
            elif vtype == 3:
                v = struct.unpack_from("<q", d, pos)[0]; pos += 8
            elif vtype == 4:
                v = False
            elif vtype == 5:
                v = True
            elif vtype == 6:
                v = struct.unpack_from("<f", d, pos)[0]; pos += 4
            elif vtype == 7:
                v = struct.unpack_from("<d", d, pos)[0]; pos += 8
            elif vtype == 8:
                blen, pos = read_vint(d, pos)
                v = d[pos:pos + blen]; pos += blen
            elif vtype == 9:
                v = None
            elif vtype == 10:
                ref = struct.unpack_from("<i", d, pos)[0]; pos += 4
                v = ("ref", ref)
            else:
                raise ValueError(f"unknown value type {vtype} at byte {pos}")
            out.append((key_id, vtype, v))
        return out

    def _parse_classes(self):
        pos = self.class_offset
        out = []
        d = self.data
        for _ in range(self.class_count):
            name_len, pos = read_vint(d, pos)
            num_fallback, pos = read_vint(d, pos)
            fallback = []
            for _ in range(num_fallback):
                idx = struct.unpack_from("<I", d, pos)[0]; pos += 4
                fallback.append(idx)
            name = d[pos:pos + name_len].decode("utf-8", errors="replace").rstrip("\x00")
            pos += name_len
            out.append((name, fallback))
        return out

    def key_name(self, key_id):
        return self.keys[key_id] if 0 <= key_id < len(self.keys) else f"<key{key_id}>"

    def class_name(self, class_index):
        return self.classes[class_index][0] if 0 <= class_index < len(self.classes) else f"<class{class_index}>"

    def object_props(self, obj_index):
        """Yield (keyName, valueType, value) for one object's own values."""
        _, value_start, value_count = self.objects[obj_index]
        for i in range(value_start, value_start + value_count):
            key_id, vtype, v = self.values[i]
            yield self.key_name(key_id), vtype, v

    # Component-type tag -> (struct format char, byte size), reusing the
    # same codes as the outer value-type enum (a byte blob for a geometry
    # key is: 1 tag byte + that many homogeneous components back to back -
    # e.g. UICenter = tag(7=double) + 2 doubles = CGPoint; UIBounds =
    # tag(7=double) + 4 doubles = CGRect origin+size). Confirmed empirically
    # against real cell geometry (decodes to sane on-screen pixel values).
    _STRUCT_COMPONENT = {0: ("b", 1), 1: ("h", 2), 2: ("i", 4), 3: ("q", 8),
                          6: ("f", 4), 7: ("d", 8)}

    def decode_struct_blob(self, blob):
        if not blob:
            return None
        tag = blob[0]
        fmt_size = self._STRUCT_COMPONENT.get(tag)
        if fmt_size is None:
            return None
        fmt_char, size = fmt_size
        rest = blob[1:]
        if len(rest) % size != 0:
            return None
        n = len(rest) // size
        return struct.unpack(f"<{n}{fmt_char}", rest)

    def describe_value(self, vtype, v):
        if vtype == 10:
            ref = v[1]
            cname = self.class_name(self.objects[ref][0]) if 0 <= ref < len(self.objects) else "?"
            return f"-> object #{ref} ({cname})"
        if vtype == 8:
            decoded = self.decode_struct_blob(v)
            if decoded is not None:
                if len(decoded) == 2:
                    return f"point{decoded}"
                if len(decoded) == 4:
                    return f"rect(x={decoded[0]}, y={decoded[1]}, w={decoded[2]}, h={decoded[3]})"
                return f"components{decoded}"
            return f"<{len(v)} bytes: {v[:32].hex()}{'...' if len(v) > 32 else ''}>"
        return repr(v)


def dump_tree(archive, out=sys.stdout):
    for i, (class_index, _, _) in enumerate(archive.objects):
        out.write(f"[{i}] {archive.class_name(class_index)}\n")
        for key, vtype, v in archive.object_props(i):
            out.write(f"      {key} = {archive.describe_value(vtype, v)}\n")


def dump_frames(archive, out=sys.stdout):
    """Just the keys that typically carry position/size data."""
    frame_keys = {"UIBounds", "UICenter", "UIFrame", "UINibFrameSize", "NSFrame", "UIAutoresizingMask"}
    for i, (class_index, _, _) in enumerate(archive.objects):
        rows = [(k, vt, v) for k, vt, v in archive.object_props(i) if k in frame_keys]
        if rows:
            out.write(f"[{i}] {archive.class_name(class_index)}\n")
            for key, vtype, v in rows:
                out.write(f"      {key} = {archive.describe_value(vtype, v)}\n")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    path = sys.argv[1]
    mode_frames = "--frames" in sys.argv[2:]
    with open(path, "rb") as f:
        raw = f.read()
    archive = NibArchive(raw)
    print(f"# {path}")
    print(f"# objects={archive.object_count} keys={archive.key_count} "
          f"values={archive.value_count} classes={archive.class_count}")
    if mode_frames:
        dump_frames(archive)
    else:
        dump_tree(archive)
