#!/usr/bin/env python3
"""
Extract the Steam build's gauntlet cursor out of HeroAcademy.exe into
HeroAcademySteam/data/Extracted/Cursor.png.

The cursor isn't a file anywhere in data/ (data/UI/FakeCursor.png is a grey
dot the game draws "for video capture", not this) - it's a Win32 cursor
resource compiled into the executable:

  RT_GROUP_CURSOR 113 -> RT_CURSOR 23: 32x32, 32bpp BGRA with real alpha,
  hotspot (0, 0) - the fingertip; the gauntlet points up-left.

The exe's other cursor, group 112 -> cursor 22, is a stylised arrow nothing
ever loads. Where 113 is used (unpacked exe 0x4ba0b2 and 0x4d7250): it is
the window-class cursor of the SplashScreen, MessageBox and ProgressHUD
windows. The HeroAcademy main window and libcocos2d.dll's GL view register
IDC_ARROW instead, and neither the exe nor libcocos2d imports SetCursor, so
nothing ever swaps it on hover. The remake shows it everywhere by choice.

PE resource layout, in brief: .rsrc is a three-level tree (type -> id ->
language) of IMAGE_RESOURCE_DIRECTORY nodes, each a 16-byte header then
8-byte entries whose high bit marks a subdirectory; leaves point at an
IMAGE_RESOURCE_DATA_ENTRY holding the data's RVA and size. A group-cursor
leaf is a 6-byte header plus 14-byte entries naming the RT_CURSOR ids it
bundles; an RT_CURSOR leaf is a 4-byte hotspot then a DIB whose
BITMAPINFOHEADER height is doubled to cover the AND mask after the pixels.

Nothing in data/Extracted/ shipped with the game - see its README.md.

Usage:
    python3 re/scripts/extract_cursor.py
"""
import struct
import zlib
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
EXE = REPO_ROOT / "HeroAcademySteam/HeroAcademy.exe"
OUT = REPO_ROOT / "HeroAcademySteam/data/Extracted/Cursor.png"

RT_CURSOR = 1
RT_GROUP_CURSOR = 12
GAUNTLET_GROUP_ID = 113


def resource_section(pe):
    """(file offset, RVA) of the .rsrc section."""
    header = struct.unpack_from("<I", pe, 0x3C)[0]
    section_count = struct.unpack_from("<H", pe, header + 6)[0]
    optional_size = struct.unpack_from("<H", pe, header + 20)[0]
    for i in range(section_count):
        entry = header + 24 + optional_size + i * 40
        if pe[entry:entry + 8].rstrip(b"\0") == b".rsrc":
            rva, _, raw_offset = struct.unpack_from("<III", pe, entry + 12)
            return raw_offset, rva
    raise ValueError("no .rsrc section")


def resources(pe):
    """{(type, id): bytes} for every resource with a numeric type and id,
    taking the first language of each (this exe only has 1033)."""
    base, rva = resource_section(pe)

    def entries(directory):
        named, numbered = struct.unpack_from("<HH", pe, base + directory + 12)
        for i in range(named + numbered):
            name, target = struct.unpack_from("<II", pe, base + directory + 16 + i * 8)
            yield name, target

    found = {}
    for type_id, type_dir in entries(0):
        for res_id, lang_dir in entries(type_dir & 0x7FFFFFFF):
            if (type_id | res_id) & 0x80000000:
                continue  # string-named, not something this looks up
            _, leaf = next(entries(lang_dir & 0x7FFFFFFF))
            data_rva, size = struct.unpack_from("<II", pe, base + leaf)
            start = base + data_rva - rva
            found[(type_id, res_id)] = pe[start:start + size]
    return found


def cursor_rgba(cursor):
    """(width, height, hotspot, top-down RGBA rows) from an RT_CURSOR."""
    hotspot = struct.unpack_from("<HH", cursor, 0)
    header_size, width, double_height, _, bpp, compression = struct.unpack_from(
        "<IiiHHI", cursor, 4
    )
    if bpp != 32 or compression != 0:
        raise ValueError(f"expected a 32bpp BI_RGB cursor, got {bpp}bpp/{compression}")
    height = double_height // 2
    pixels = 4 + header_size
    stride = width * 4
    rows = []
    for y in range(height - 1, -1, -1):  # DIB rows are bottom-up
        row = bytearray(cursor[pixels + y * stride:pixels + (y + 1) * stride])
        row[0::4], row[2::4] = row[2::4], row[0::4]  # BGRA -> RGBA
        rows.append(bytes(row))
    return width, height, hotspot, rows


def png(width, height, rows):
    def chunk(kind, body):
        return (
            struct.pack(">I", len(body)) + kind + body
            + struct.pack(">I", zlib.crc32(kind + body))
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)  # 8-bit RGBA
    idat = zlib.compress(b"".join(b"\0" + row for row in rows), 9)
    return (
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat)
        + chunk(b"IEND", b"")
    )


def main():
    found = resources(EXE.read_bytes())
    group = found[(RT_GROUP_CURSOR, GAUNTLET_GROUP_ID)]
    count = struct.unpack_from("<H", group, 4)[0]
    if count != 1:
        raise ValueError(f"group {GAUNTLET_GROUP_ID} bundles {count} cursors, expected 1")
    cursor_id = struct.unpack_from("<H", group, 6 + 12)[0]
    width, height, hotspot, rows = cursor_rgba(found[(RT_CURSOR, cursor_id)])

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_bytes(png(width, height, rows))
    print(
        f"group {GAUNTLET_GROUP_ID} -> cursor {cursor_id}: {width}x{height}, "
        f"hotspot {hotspot} -> {OUT.relative_to(REPO_ROOT)}"
    )


if __name__ == "__main__":
    main()
