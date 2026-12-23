#!/usr/bin/env python3
"""Catalogue the assets the shipped Hero Academy defines or ships but never uses.

Read-only. Run from anywhere:

    python3 -I re/scripts/unused_assets.py            # summary + sanity checks
    python3 -I re/scripts/unused_assets.py --json OUT # full classification as JSON
    python3 -I re/scripts/unused_assets.py --md OUT   # the generated tables, as markdown
    python3 -I re/scripts/unused_assets.py --update-report  # refresh the appendix of the write-up

It builds a reference graph over the Steam data folder, the Steam html/ and
itactics/ folders and the iOS bundle (Payload/itactics.app), seeded from the
names the binaries hard-code (HeroAcademy.exe packed and unpacked, the DLLs,
the iOS itactics binary and its nibs) and from every team in civs.xml. A
node is a file or a record inside one: a database.xml entity, a civs.xml
civ, a SoundSets.xml sound set. Whatever the seeds cannot reach is a
candidate; re/findings/unused-assets.md is the checked write-up.

Files the remake added (data/Extracted/, the sandbox-* rigs, the reborn*
challenges and anything else listed in REMAKE_ADDED) are left out.
"""

import collections
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
STEAM = os.path.join(REPO, "HeroAcademySteam")
SDATA = os.path.join(STEAM, "data")
IOS = os.path.join(REPO, "Payload", "itactics.app")

# Not part of the shipped game: made by this project (or by tools around it).
REMAKE_ADDED = [
    re.compile(r"^steam:data/Extracted/"),
    re.compile(r"^steam:data/Puzzles/sandbox-[^/]*\.xml$"),
    re.compile(r"^steam:data/Puzzles/reborn\d+\.xml$"),
    re.compile(r"^steam:data/UI/UI_Discord(_Pressed)?-hd\.png$"),
]

BINARIES = [
    ("HeroAcademy.exe", os.path.join(STEAM, "HeroAcademy.exe")),
    ("HeroAcademy.unpacked.exe", os.path.join(REPO, "re", "HeroAcademy.unpacked.exe")),
    ("libcocos2d.dll", os.path.join(STEAM, "libcocos2d.dll")),
    ("libCocosDenshion.dll", os.path.join(STEAM, "libCocosDenshion.dll")),
    ("itactics", os.path.join(IOS, "itactics")),
]

IMAGE_EXT = {"png", "jpg", "jpeg", "pvr", "ccz"}
SOUND_EXT = {"mp3", "caf", "m4a", "wav", "ogg"}
TEXT_EXT = {
    "xml", "puppet", "puppetanim", "effectgroup", "html", "htm", "css", "js",
    "cfg", "fnt", "plist", "strings", "dev", "rb", "sh", "txt", "md", "bak",
    "supported", "vdf", "ini", "xib",
}
VARIANT_SUFFIXES = ["-hd-568h", "-568h", "-ipadhd", "-hd", "-ipad", "@2x", "~ipad", "~iphone"]
# Every anim type HeroAcademy.exe can ask a puppet for (lookup 0x404100-0x40459a).
EXE_ANIM_TYPES = set(
    "Idle IdleWeak IdleActive IdleFull Select Place Deploy PickedUp Move Attack "
    "AttackBig AttackMelee AttackDouble AttackUpgrade AttackThrow Damaged "
    "DamagedUpgrade DamagedMagic DamagedMagicBig KnockedOut KnockedOutIdle Death "
    "Ability Bored Revived UpgradeArmor UpgradeWeapon UpgradeTrinket UpgradeScroll "
    "Sleep Play Taunt Taunt2 Taunt3 Consume Birth Play2 Idle2 Death2 AttackBigMelee "
    "TauntReaction Cheer Defeated Defeated2 Defeated3 Defeated4 Defeated5 "
    "GainBloodRage Ability2 AbilityBig AttackMove IdleTileRack".split()
)


def ext_of(path):
    base = path.rsplit("/", 1)[-1]
    return base.rsplit(".", 1)[-1].lower() if "." in base else ""


def strip_variant(stem):
    low = stem
    changed = True
    while changed:
        changed = False
        for suf in VARIANT_SUFFIXES:
            if low.endswith(suf) and len(low) > len(suf):
                low = low[: -len(suf)]
                changed = True
    return low


def norm(path):
    """(full key, base key, ext) for a file path or a reference to one."""
    p = path.strip().replace("\\", "/").lower()
    while p.startswith("./"):
        p = p[2:]
    for pre in ("data/",):
        if p.startswith(pre):
            p = p[len(pre):]
    ext = ext_of(p)
    known = IMAGE_EXT | SOUND_EXT | TEXT_EXT | {"ttf", "otf", "nib", "pem", "db", "pak", "dll", "exe"}
    if ext in known:
        p = p[: -(len(ext) + 1)]
    else:
        ext = ""
    p = strip_variant(p)
    return p, p.rsplit("/", 1)[-1], ext


def ext_group(ext):
    if ext in IMAGE_EXT:
        return "image"
    if ext in SOUND_EXT:
        return "sound"
    return ext


# ---------------------------------------------------------------- inventory

class Asset:
    __slots__ = ("id", "abs", "rel", "full", "base", "ext", "size", "platform")

    def __init__(self, aid, abspath, rel, platform):
        self.id = aid
        self.abs = abspath
        self.rel = rel
        self.full, self.base, self.ext = norm(rel)
        self.ext = ext_of(rel)
        self.size = os.path.getsize(abspath) if os.path.exists(abspath) else 0
        self.platform = platform


RUNTIME_EXT = {"dll", "exe", "pak", "log", "vdf", "ini", "encrypted", "pem"}
THIRD_PARTY = ("Quincy.bundle/", "Hockey.bundle/", "FBDialog.bundle/")


def non_asset_kind(a):
    """Files that are not game assets: the program, its runtime and its packaging, or a bundled SDK."""
    r = a.id
    if a.platform == "ios" and a.rel.startswith(THIRD_PARTY):
        return "third-party SDK"
    if r.startswith("steam:locales/") or r in ("steam:Cookies", "steam:debug.log"):
        return "runtime"
    if a.platform == "steam" and "/" not in a.rel and ext_of(a.rel) in RUNTIME_EXT:
        return "runtime"
    if a.platform == "ios" and (a.rel.startswith(("_CodeSignature/", "SC_Info/")) or a.rel in ("itactics", "itactics.encrypted", "PkgInfo")):
        return "runtime"
    if a.platform == "ios" and re.fullmatch(r"Default[-@~\w]*\.png", a.rel):
        return "runtime"  # launch images: iOS picks them by name
    return None


def scheme(t):
    """The Steam menus' heroacademy:// URLs: data/ is the data folder, anything else is under html/."""
    if t.lower().startswith("heroacademy://"):
        rest = t[len("heroacademy://"):]
        return rest[5:] if rest.lower().startswith("data/") else "html/" + rest
    return t.lstrip("/\\") if t[:1] in "/\\" and ext_of(t) else t


JS_PREFIX = re.compile(r"""(['"])([^'"\s]{3,})\1\s*\+""")


def is_remake_added(aid):
    return any(p.search(aid) for p in REMAKE_ADDED)


def inventory():
    assets = {}
    ios_manifest = {}  # iOS bundle path -> target path (symlinks included, dangling or not)
    seen_real = {}
    # Steam data: rel paths are relative to data/ (how the game names them).
    for dirpath, dirnames, filenames in os.walk(SDATA):
        dirnames.sort()
        for fn in sorted(filenames):
            ap = os.path.join(dirpath, fn)
            rel = os.path.relpath(ap, SDATA).replace(os.sep, "/")
            aid = "steam:data/" + rel
            if is_remake_added(aid):
                continue
            assets[aid] = Asset(aid, ap, rel, "steam")
            seen_real[os.path.realpath(ap)] = aid
    # Steam html/ (the CEF menus) and itactics/ (string tables, cfgs), plus loose root files.
    for sub in ("html", "itactics", "locales"):
        top = os.path.join(STEAM, sub)
        for dirpath, dirnames, filenames in os.walk(top):
            dirnames.sort()
            for fn in sorted(filenames):
                ap = os.path.join(dirpath, fn)
                rel = os.path.relpath(ap, STEAM).replace(os.sep, "/")
                assets["steam:" + rel] = Asset("steam:" + rel, ap, rel, "steam")
    for fn in sorted(os.listdir(STEAM)):
        ap = os.path.join(STEAM, fn)
        if os.path.isfile(ap):
            assets["steam:" + fn] = Asset("steam:" + fn, ap, fn, "steam")
    # iOS bundle: walk without following links; record every link as part of the manifest.
    for dirpath, dirnames, filenames in os.walk(IOS):
        dirnames.sort()
        names = sorted(filenames) + [d for d in dirnames if os.path.islink(os.path.join(dirpath, d))]
        for fn in names:
            ap = os.path.join(dirpath, fn)
            rel = os.path.relpath(ap, IOS).replace(os.sep, "/")
            if os.path.islink(ap):
                ios_manifest[rel] = os.readlink(ap)
                continue
            ios_manifest[rel] = rel
            gamerel = rel[5:] if rel.startswith("data/") else rel
            assets["ios:" + rel] = Asset("ios:" + rel, ap, gamerel, "ios")
    return assets, ios_manifest


# ---------------------------------------------------------------- text and tokens

COMMENT_XML = re.compile(r"<!--(.*?)-->", re.S)
COMMENT_C = re.compile(r"/\*(.*?)\*/", re.S)
QUOTED = re.compile(r"""=\s*(['"])(.*?)\1""", re.S)
JSQUOTED = re.compile(r"""(['"])([^'"\n]{2,200}?)\1""")
TEXTNODE = re.compile(r">([^<>]+)<")
CSSURL = re.compile(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)")
CFGVAL = re.compile(r"^[^=\n#;]+=\s*\"?([^\"\n]+)\"?", re.M)


def read_text(path):
    with open(path, "rb") as f:
        raw = f.read()
    if raw.startswith(b"\xff\xfe") or raw.startswith(b"\xfe\xff"):
        return raw.decode("utf-16", "replace")
    if path.endswith(".plist") or raw.startswith(b"bplist"):
        import plistlib
        try:
            out = []

            def walk(v):
                if isinstance(v, str):
                    out.append(v)
                elif isinstance(v, dict):
                    for k, x in v.items():
                        out.append(k)
                        walk(x)
                elif isinstance(v, (list, tuple)):
                    for x in v:
                        walk(x)
            walk(plistlib.loads(raw))
            return "\x00PLIST\n" + "\n".join(out)
        except Exception:
            if raw.startswith(b"bplist"):
                return binary_strings(raw)
    return raw.decode("utf-8", "replace")


PUPPET_REF = re.compile(
    r"""(?:textureName|clickMaskName|puppetName|Filename)\s*=\s*(['"])(.*?)\1"""
    r"""|<Anim\s+type\s*=\s*['"][^'"]*['"]\s+name\s*=\s*(['"])(.*?)\3""", re.S)


def tokens_of(text, ext):
    """(live tokens, commented-out tokens) - every string that might name something."""
    if ext in ("puppet", "effectgroup", "puppetanim"):
        # Only these attributes name files; part, bone and attachment names are internal.
        def pref(s):
            return {(m.group(2) or m.group(4) or "").strip() for m in PUPPET_REF.finditer(s)} - {""}
        dead = " ".join(COMMENT_XML.findall(text))
        return pref(COMMENT_XML.sub(" ", text)), pref(dead)
    if ext == "strings":
        return set(), set()
    if text.startswith("\x00PLIST\n"):
        return {x.strip() for x in text.split("\n")[1:] if x.strip()}, set()
    comments = []
    if ext in ("css", "js"):
        comments += COMMENT_C.findall(text)
        live = COMMENT_C.sub(" ", text)
    else:
        comments += COMMENT_XML.findall(text)
        live = COMMENT_XML.sub(" ", text)

    def grab(s):
        out = set()
        for _, v in QUOTED.findall(s):
            out.add(v)
        for v in TEXTNODE.findall(s):
            out.add(v)
        for v in CSSURL.findall(s):
            out.add(v)
        if ext in ("js", "html", "htm", "strings", "plist", "rb", "sh", "txt", "md", "dev", "bak"):
            for _, v in JSQUOTED.findall(s):
                out.add(v)
        if ext in ("cfg", "dev", "ini", "fnt", "vdf"):
            out.update(CFGVAL.findall(s))
            out.update(re.findall(r'file="([^"]+)"', s))
        if ext in ("sh", "txt", "md", "rb"):
            out.update(re.findall(r"[\w./\-]+\.\w{2,4}", s))
        res = set()
        for v in out:
            v = v.strip()
            if not v or len(v) > 300:
                continue
            res.add(v)
            # A text node may hold several names ("a b c") or a path inside a sentence.
            for w in re.split(r"[\s,;|]+", v):
                w = w.strip("'\"()[]{}")
                if w and w != v:
                    res.add(w)
        return res

    return grab(live), grab(" ".join("<x>" + c + "</x>" for c in comments) + " ".join(comments))


ASCII_RUN = re.compile(rb"[\x20-\x7e]{3,}")
UTF16_RUN = re.compile(rb"(?:[\x20-\x7e]\x00){4,}")


def binary_strings(raw):
    out = [m.group().decode("ascii") for m in ASCII_RUN.finditer(raw)]
    out += [m.group().decode("utf-16-le") for m in UTF16_RUN.finditer(raw)]
    return "\n".join(out)


# ---------------------------------------------------------------- records

ENTITY_RE = re.compile(r'<entity name="([^"]+)">(.*?)</entity>', re.S)


def line_of(text, pos):
    return text.count("\n", 0, pos) + 1


def split_records(asset, text):
    """Yield (node id, label, body text, line) for the records a file holds, if any."""
    name = asset.rel.lower()
    if name == "database.xml":
        for m in ENTITY_RE.finditer(text):
            yield "E:" + m.group(1), m.group(1), m.group(0), line_of(text, m.start())
    elif name == "civs.xml":
        for m in re.finditer(r'<civ name="([^"]+)".*?</civ>', text, re.S):
            yield "C:" + m.group(1), m.group(1), m.group(0), line_of(text, m.start())
    elif name == "sound/soundsets.xml":
        for m in re.finditer(r'<SoundSet name="([^"]+)".*?</SoundSet>', text, re.S):
            yield "S:" + m.group(1), m.group(1), m.group(0), line_of(text, m.start())


# ---------------------------------------------------------------- graph

class Graph:
    def __init__(self):
        self.edges = collections.defaultdict(set)        # node -> nodes it names (live)
        self.comment_edges = collections.defaultdict(set)
        self.how = {}                                    # (src, dst) -> match kind
        self.labels = {}
        self.where = {}                                  # record node -> (asset id, line)
        self.body = {}

    def add(self, src, dst, how, commented=False):
        if src == dst:
            return
        (self.comment_edges if commented else self.edges)[src].add(dst)
        self.how.setdefault((src, dst), how)


def build(assets):
    g = Graph()
    full_index = collections.defaultdict(set)
    base_index = collections.defaultdict(set)
    for a in assets.values():
        full_index[a.full].add(a.id)
        base_index[a.base].add(a.id)
        # A game path written with a folder the bundle flattened (iOS) still means this file.
        if a.platform == "ios":
            base_index[a.base].add(a.id)

    texts = {}
    records = {}  # record node -> (asset id, body)
    for a in assets.values():
        if ext_of(a.rel) in TEXT_EXT or ext_of(a.rel) == "" and a.size < 200000 and a.platform == "ios":
            try:
                texts[a.id] = read_text(a.abs)
            except OSError:
                continue
    for aid, text in texts.items():
        a = assets[aid]
        for nid, label, body, line in split_records(a, text):
            records[nid] = (aid, body)
            g.labels[nid] = label
            g.where.setdefault(nid, (aid, line))
            g.body.setdefault(nid, body)
            # The file is loaded whole, but a record counts only once something names it.
            g.add(nid, "F:" + aid, "lives-in")

    record_names = collections.defaultdict(set)  # exact name -> record nodes (the engine compares case-sensitively)
    for nid in records:
        record_names[g.labels[nid]].add(nid)

    def resolve(tok, strict=False, here=None):
        """Nodes a token names, with how it matched. here: the naming file's asset, for relative paths."""
        out = []
        t = scheme(tok.strip())
        if here is not None and ("/" in t or ext_of(t)) and not t.startswith(("http:", "https:", "//")):
            d = here.rel.rsplit("/", 1)[0] if "/" in here.rel else ""
            if d:
                rel = os.path.normpath(d + "/" + t).replace(os.sep, "/")
                rf = norm(rel)[0]
                hits = [x for x in full_index.get(rf, ()) if assets[x].platform == here.platform]
                if hits:
                    return [("F:" + x, "relative") for x in hits]
        if not t:
            return out
        if t in record_names:
            out += [(n, "name") for n in record_names[t]]
        full, base, ext = norm(t)
        if not full or len(base) < 2:
            return out
        if "/" not in t and not ext:
            # A bare word ("GameBoard", "Unit", "Gear") is a value, not a file name.
            return out
        grp = ext_group(ext)

        def ok(aid):
            return not ext or ext_group(ext_of(assets[aid].rel)) == grp or ext_of(assets[aid].rel) in ("xml",) and grp == "image"

        hits = [x for x in full_index.get(full, ()) if ok(x)]
        if hits:
            out += [("F:" + x, "path") for x in hits]
        elif ext:
            hits = [x for x in base_index.get(base, ()) if ok(x)]
            # A bare name ("SHL_Death.mp3", "Shadow01.png") resolves by file name.
            out += [("F:" + x, "basename") for x in hits]
        return out

    # Files and records name things through their tokens.
    for aid, text in texts.items():
        a = assets[aid]
        ext = ext_of(a.rel)
        recs = [(nid, body) for nid, (raid, body) in records.items() if raid == aid]
        if recs:
            spans = set()
            for nid, body in recs:
                live, dead = tokens_of(body, ext)
                for t in live:
                    for dst, how in resolve(t):
                        g.add(nid, dst, how)
                for t in dead:
                    for dst, how in resolve(t):
                        g.add(nid, dst, how, commented=True)
                spans.add(body)
            rest = text
            for body in spans:
                rest = rest.replace(body, " ")
            text = rest
        live, dead = tokens_of(text, ext)
        for t in live:
            for dst, how in resolve(t, here=a):
                g.add("F:" + aid, dst, how)
        for t in dead:
            for dst, how in resolve(t, here=a):
                g.add("F:" + aid, dst, how, commented=True)

    # Binaries name things too: exact paths, file names with an extension,
    # record names, and path prefixes / printf patterns that build names.
    bin_strings = {}
    prefix_hits = collections.defaultdict(set)   # asset id -> (binary, prefix)
    pattern_hits = collections.defaultdict(set)
    nib_paths = [os.path.join(dp, f) for dp, _, fs in os.walk(IOS) for f in fs if f.endswith(".nib")]

    def add_prefix(label, pre):
        """Mark every file whose game path starts with a prefix that code or script completes."""
        pre = scheme(pre).lower()
        if "/" not in pre or len(pre.rsplit("/", 1)[-1]) < 3:
            return
        for a in assets.values():
            if a.rel.lower().startswith(pre):
                prefix_hits[a.id].add((label, pre))

    # Script in the Steam menus builds names too ('heroacademy://UI/LeaderboardsWinIcon_' + team + '.png').
    for aid, text in texts.items():
        if ext_of(assets[aid].rel) in ("js", "html", "htm"):
            for _, pre in JS_PREFIX.findall(text):
                add_prefix(assets[aid].rel, pre)

    bins = list(BINARIES) + [("nib:" + os.path.relpath(p, IOS), p) for p in sorted(nib_paths)]
    for label, path in bins:
        if not os.path.exists(path):
            continue
        with open(path, "rb") as f:
            raw = f.read()
        strs = set(binary_strings(raw).split("\n"))
        bin_strings[label] = strs
        node = "BIN:" + label
        g.labels[node] = label
        inner = set()
        for s in strs:
            for _, q in JSQUOTED.findall(s):
                inner.add(q)
            for _, pre in JS_PREFIX.findall(s):
                add_prefix(label, pre)
        strs = strs | inner
        for s in strs:
            s = s.strip()
            if len(s) < 3:
                continue
            for dst, how in resolve(s, strict=True):
                if how == "name" or how == "path" or ext_of(s):
                    g.add(node, dst, "binary-" + how)
            if re.fullmatch(r"[A-Za-z][\w\-]+", s):
                for x in base_index.get(strip_variant(s.lower()), ()):
                    if ext_of(assets[x].rel) in ("nib", "xib"):
                        g.add(node, "F:" + x, "binary-nib-name")
                # Config and data files the code opens by bare name ("Game" -> Game.cfg).
                for x in full_index.get(s.lower(), ()):
                    if ext_of(assets[x].rel) in ("cfg", "xml", "plist", "strings", "fnt"):
                        g.add(node, "F:" + x, "binary-bare-name")
            if "%" in s and re.search(r"%[0-9.]*[sdiSu@]", s) and re.search(r"[A-Za-z]{3}", s):
                body = re.sub(r"%[0-9.]*[sdiSu@]", "\x00", s)
                rx = re.compile("^" + ".*".join(re.escape(p.lower()) for p in body.split("\x00")) + "$")
                lit = body.replace("\x00", "")
                if ("/" in s or ext_of(s)) and len(lit) >= 4:
                    for a in assets.values():
                        cand = a.rel.lower()
                        if rx.match(cand) or rx.match(cand.rsplit("/", 1)[-1]):
                            pattern_hits[a.id].add((label, s))
            if "/" in s and not ext_of(s) and not s.startswith("/") and " " not in s:
                # "Civ/Shaolin/Effects/Combo0" + digit; a bare folder ("sound/") names nothing by itself.
                add_prefix(label, s)
    return g, records, texts, bin_strings, prefix_hits, pattern_hits


def reach(g, roots, use_comments=False):
    seen = set(roots)
    stack = list(roots)
    while stack:
        n = stack.pop()
        nxt = set(g.edges.get(n, ()))
        if use_comments:
            nxt |= g.comment_edges.get(n, set())
        for m in nxt:
            if m not in seen:
                seen.add(m)
                stack.append(m)
    return seen


# ---------------------------------------------------------------- puppet internals

ATTACH_RE = re.compile(r"<Attachment\s+([^>]*?)/?>", re.S)
ATTR_RE = re.compile(r"""(\w+)\s*=\s*(['"])(.*?)\2""", re.S)


def puppet_internals(assets, texts):
    """Attachments no Part, Replacement or OverrideAttachment tag ever shows, and anim types the exe never asks for."""
    unused_attach = []   # (puppet, attachment, texture)
    odd_anim_types = []  # (puppet, type, anim)
    used_textures = collections.defaultdict(set)
    hidden_textures = collections.defaultdict(set)
    for aid, text in texts.items():
        if ext_of(assets[aid].rel) not in ("puppet",):
            continue
        live = COMMENT_XML.sub(" ", text)
        attach = {}
        for m in ATTACH_RE.finditer(live):
            at = dict((k, v) for k, _, v in ATTR_RE.findall(m.group(1)))
            if "name" in at:
                attach[at["name"]] = at.get("textureName") or at.get("puppetName") or ""
        shown = set(re.findall(r"defaultAttachment\s*=\s*['\"]([^'\"]*)['\"]", live))
        shown |= set(re.findall(r"<Replacement[^>]*attachment\s*=\s*['\"]([^'\"]*)['\"]", live))
        shown |= set(re.findall(r"Attachment\s*=\s*\"([^\"]*)\"", live))
        for name, tex in attach.items():
            if tex:
                (used_textures if name in shown else hidden_textures)[norm(tex)[0]].add(aid)
            if name not in shown:
                unused_attach.append((aid, name, tex))
        for m in re.finditer(r"<Anim\s+type\s*=\s*['\"]([^'\"]+)['\"]\s+name\s*=\s*['\"]([^'\"]+)['\"]", live):
            if m.group(1) not in EXE_ANIM_TYPES:
                odd_anim_types.append((aid, m.group(1), m.group(2)))
    never_shown = {k: v for k, v in hidden_textures.items() if k not in used_textures}
    return unused_attach, odd_anim_types, never_shown


# ---------------------------------------------------------------- strings

STRING_LINE = re.compile(r'^\s*"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)"\s*;', re.M)


def string_tables(assets):
    import plistlib
    tables = {}
    for a in assets.values():
        if a.rel.endswith("en.lproj/Localizable.strings"):
            with open(a.abs, "rb") as f:
                raw = f.read()
            if raw.startswith(b"bplist"):
                tables[a.id] = plistlib.loads(raw)
            else:
                tables[a.id] = dict(STRING_LINE.findall(read_text(a.abs)))
    return tables


# ---------------------------------------------------------------- main

def classify():
    assets, ios_manifest = inventory()
    g, records, texts, bin_strings, prefix_hits, pattern_hits = build(assets)

    roots = {"BIN:" + b for b in bin_strings}
    roots |= {n for n in records if n.startswith("C:")}
    # Files the engine loads by a name it builds (not by a literal the strings pass finds),
    # plus the Steam CEF entry page and the iOS bundle's own manifest files.
    for aid, a in assets.items():
        r = a.rel.lower()
        if r in ("civs.xml", "database.xml", "settings.xml", "gameboards.xml", "playercolors.xml",
                 "avatarpacks.xml", "tauntpacks.xml", "training.xml", "sound/soundsets.xml",
                 "puzzles/challengescategories.xml", "puzzles/tutorialscategories.xml",
                 "about/about.html", "credits/credits.html", "html/main.html", "info.plist",
                 "html/gamelayoutlarge.html", "html/osrbase_small.html", "html/osrbase_medium.html",
                 "html/osrbase_large.html") \
                or r.endswith("localizable.strings") or r.endswith("infoplist.strings") \
                or r.endswith("localized.cfg") or r.endswith("localized_win32.cfg"):
            roots.add("F:" + aid)
    # Challenges and tutorials are reached through the category files' filename="..." entries;
    # make that explicit so an unlisted challenge stays unreached.
    for aid, a in assets.items():
        if a.rel.lower().startswith("puzzles/") and a.rel.lower().endswith("categories.xml"):
            for fn in re.findall(r'filename="([^"]+)"', texts.get(aid, "")):
                for b in assets.values():
                    if b.rel.lower() == ("puzzles/" + fn + ".xml").lower():
                        g.add("F:" + aid, "F:" + b.id, "category")
    # "_Color" masks are loaded beside the texture they tint (exe: "_Color.png" suffix).
    color_of = {}
    for aid, a in assets.items():
        if a.full.endswith("_color"):
            color_of[aid] = a.full[: -len("_color")]
    by_full = collections.defaultdict(set)
    for aid, a in assets.items():
        by_full[a.full].add(aid)
    for aid, basefull in color_of.items():
        for src in by_full.get(basefull, ()):
            g.add("F:" + src, "F:" + aid, "color-mask")
    # A -hd / SD pair is one asset: whichever is named, the other is the same art.
    for full, ids in by_full.items():
        ids = sorted(ids)
        for x in ids:
            for y in ids:
                if x != y and ext_group(ext_of(assets[x].rel)) == ext_group(ext_of(assets[y].rel)):
                    g.add("F:" + x, "F:" + y, "variant")

    # Files the code completes a name for ("Civ/Shaolin/Effects/Combo0" + n) are loaded, so what they name is too.
    roots |= {"F:" + aid for aid in prefix_hits} | {"F:" + aid for aid in pattern_hits}
    live = reach(g, roots)
    live_with_comments = reach(g, roots, use_comments=True)
    everything = set(g.edges) | {m for s in g.edges.values() for m in s}
    referrers = collections.defaultdict(set)
    for src, dsts in g.edges.items():
        for d in dsts:
            referrers[d].add(src)
    comment_referrers = collections.defaultdict(set)
    for src, dsts in g.comment_edges.items():
        for d in dsts:
            comment_referrers[d].add(src)

    # Tier 1: records nothing live reaches.
    dead_records = sorted(n for n in records if n not in live)
    # Who reaches whom among the dead: the "top" dead records are the ones no other dead record names.
    tier1 = []
    for n in dead_records:
        aid, line = g.where[n]
        deps = sorted(d for d in g.edges.get(n, ()) if d != "F:" + aid)
        named_by = sorted(r for r in referrers.get(n, ()) if r != "F:" + aid)
        tier1.append({
            "node": n, "name": g.labels[n], "file": aid, "line": line,
            "named_by": named_by, "depends_on": deps,
            "commented_refs": sorted(g.comment_edges.get(n, ())),
        })

    # Files.
    files = {}
    for aid, a in assets.items():
        node = "F:" + aid
        if node in live:
            continue
        refs = sorted(r for r in referrers.get(node, ()) if not g.how.get((r, node)) == "variant")
        entry = {
            "id": aid, "rel": a.rel, "size": a.size, "platform": a.platform,
            "referrers": refs, "comment_referrers": sorted(comment_referrers.get(node, ())),
            "prefix": sorted(prefix_hits.get(aid, ())), "pattern": sorted(pattern_hits.get(aid, ())),
        }
        kind = non_asset_kind(a)
        if kind:
            entry["tier"] = kind
        elif any(r.startswith(("E:", "C:", "S:")) for r in refs):
            entry["tier"] = "2"
        elif refs:
            entry["tier"] = "3b"
        elif entry["comment_referrers"]:
            entry["tier"] = "3c"
        else:
            entry["tier"] = "3a"
        files[aid] = entry

    # Cross-check: does the flagged file's name appear anywhere at all, even inside a longer string?
    blob_parts = []
    for label, strs in bin_strings.items():
        blob_parts.append("\n".join(strs).lower())
    # PuppetAnim files hold only bone keys and their own name, so they can't name anything.
    text_blobs = {aid: t.lower() for aid, t in texts.items() if ext_of(assets[aid].rel) != "puppetanim"}
    bin_blob = "\n".join(blob_parts)
    for aid, entry in files.items():
        if entry["tier"] in ("runtime", "third-party SDK"):
            continue
        stem = assets[aid].base
        if len(stem) < 4:
            entry["mentions"] = ["(name too short to check)"]
            continue
        hits = []
        if stem in bin_blob:
            hits.append("binary")
        for tid, blob in text_blobs.items():
            if tid != aid and assets[tid].full != assets[aid].full and stem in blob and not tid.endswith(".DS_Store"):
                hits.append(tid)
                if len(hits) > 6:
                    break
        entry["mentions"] = hits

    unused_attach, odd_anim_types, never_shown = puppet_internals(assets, texts)

    # Strings: who reads each key of the English tables.
    all_bin = set()
    for s in bin_strings.values():
        all_bin |= {x.strip() for x in s}
    bin_prefixes = sorted({s for s in all_bin if re.fullmatch(r"[A-Za-z][A-Za-z0-9]*_", s)})
    data_tokens = set()
    for aid, text in texts.items():
        if aid.endswith("Localizable.strings"):
            continue
        lv, _ = tokens_of(text, ext_of(assets[aid].rel))
        data_tokens |= lv
    entity_names = {g.labels[n] for n in records if n.startswith("E:")}
    live_entities = {g.labels[n] for n in records if n.startswith("E:") and n in live}
    puzzle_ids = {a.rel[8:-4] for a in assets.values() if a.rel.lower().startswith("puzzles/") and a.rel.endswith(".xml")}
    listed_puzzles = set()
    for aid, a in assets.items():
        if a.rel.lower().startswith("puzzles/") and a.rel.lower().endswith("categories.xml"):
            listed_puzzles |= set(re.findall(r'filename="([^"]+)"', texts.get(aid, "")))
    # A key is read if it appears verbatim in a binary or a data file (any text, not just names),
    # or matches a printf pattern a binary builds keys with ("Leaderboard_%s_wins").
    whole_bin = "\x00".join(all_bin)
    whole_text = "\x00".join(t for tid, t in texts.items() if not tid.endswith((".strings", ".bak")))
    fmt = []
    for x in all_bin:
        if re.search(r"%[0-9.]*[sdiSu@]", x) and re.fullmatch(r"[\w%@.$]+", x) and len(re.sub(r"%[0-9.]*[sdiSu@]", "", x)) >= 4:
            fmt.append(re.compile("^" + ".+".join(re.escape(p) for p in re.split(r"%[0-9.]*[sdiSu@]", x)) + "$"))

    script_prefixes = set()
    for tid, t in texts.items():
        if ext_of(assets[tid].rel) in ("js", "html", "htm"):
            script_prefixes |= {pre for _, pre in JS_PREFIX.findall(t) if len(pre) >= 5}
            # formatByPrefValue("Compact Layout: ", ...) appends ON/OFF.
            script_prefixes |= set(re.findall(r'formatByPrefValue\(\s*["\']([^"\']{5,})["\']', t))

    def reader_of(key):
        variants = {key, key.replace("\\n", "\n").replace("\\r", "\r"), key.replace("\n", "\\n")}
        if len(key) < 3:
            return "too short to check"
        for v in variants:
            if v in whole_bin:
                return "binary"
            if v in whole_text:
                return "data"
        # A binary string stops at a line break, so a multi-line key shows up as its lines.
        lines = [x for x in re.split(r"\\[nr]|[\r\n]", key) if x.strip()]
        if len(lines) > 1 and all(x in whole_bin for x in lines):
            return "binary (by line)"
        for rx in fmt:
            if rx.match(key):
                return "binary pattern"
        # Built from parts: a prefix the binary holds ("Civ_", "Tutorial_") + name + "_" + a field it holds.
        for pre in bin_prefixes:
            if key.startswith(pre):
                rest = key[len(pre):]
                field = rest.rsplit("_", 1)[-1]
                if rest in all_bin or field in all_bin or rest.split("_", 1)[0] in all_bin | data_tokens:
                    return "binary prefix " + pre
        for pre in script_prefixes:
            if key.startswith(pre):
                return "script prefix " + pre
        return None

    strings = {}
    for tid, table in string_tables(assets).items():
        out = []
        for key in table:
            m = re.match(r"Entity_(.+?)_(DisplayName|ShortHelp|DetailedHelp|PowerAttackDisplayName|AltPowerAttackDisplayName|ClassDisplayName|TooltipDescription|Description|LongDescription|ShortDescription|TeamBonusDescription)$", key)
            pm = re.match(r"Puzzle_(.+?)_(DisplayName|Description|.*)$", key)
            if m:
                ent = m.group(1)
                if ent not in entity_names:
                    out.append((key, "entity not in database.xml", table[key]))
                elif ent not in live_entities:
                    out.append((key, "entity never used", table[key]))
            elif pm:
                pid = pm.group(1)
                if "reborn" in pid:
                    continue
                if pid not in puzzle_ids:
                    out.append((key, "no such challenge file", table[key]))
                elif pid not in listed_puzzles:
                    out.append((key, "challenge not in any category", table[key]))
            else:
                if reader_of(key) is None:
                    out.append((key, "no reader found", table[key]))
        strings[tid] = out

    # Platform comparison: game paths each build ships.
    steam_paths = {a.rel.lower() for a in assets.values() if a.id.startswith("steam:data/")}
    ios_paths = {}
    for rel, target in ios_manifest.items():
        game = target[5:] if target.startswith("data/") else target
        if os.path.isdir(os.path.join(IOS, rel)) and not os.path.islink(os.path.join(IOS, rel)):
            continue
        ios_paths[game.lower()] = (rel, target, os.path.exists(os.path.join(IOS, rel)))
    steam_full = {norm(p)[0] for p in steam_paths}
    steam_base = {norm(p)[1] for p in steam_paths}
    ios_only = sorted(
        (rel, target, present) for game, (rel, target, present) in ios_paths.items()
        if norm(game)[0] not in steam_full and norm(game)[1] not in steam_base
    )

    return {
        "assets": assets, "graph": g, "records": records, "live": live,
        "live_with_comments": live_with_comments, "tier1": tier1, "files": files,
        "unused_attach": unused_attach, "odd_anim_types": odd_anim_types,
        "never_shown": never_shown, "strings": strings, "ios_only": ios_only,
        "bin_strings": bin_strings, "prefix_hits": prefix_hits, "pattern_hits": pattern_hits,
    }


def sanity(res):
    live = res["live"]
    files = res["files"]
    problems = []
    if "E:tf2-bombcart" in live:
        problems.append("tf2-bombcart came out as used")
    for must in ("E:knight", "E:tf2-sandwich", "E:Crystal"):
        if must not in live:
            problems.append(must + " came out as unused")
    for aid in ("steam:data/Civ/TF2/Sandvich.png", "steam:data/Puzzles/challenge000.xml",
                "steam:data/Civ/Human/Archer/Idle01.PuppetAnim", "steam:data/sound/Game_Land_Sword.mp3",
                "steam:data/GameBoard03.png"):
        if aid in files:
            problems.append(aid + " came out as unused")
    return problems


TIER_TITLES = [
    ("2", "Used only by unused records"),
    ("3b", "Named only by other unused files"),
    ("3c", "Named only inside comments"),
    ("3a", "Named by nothing at all"),
]


def write_md(res, out):
    """The appendix: every flagged file, by tier and folder, an SD/-hd pair on one line."""
    files = res["files"]
    lines = [
        "<!-- Generated by re/scripts/unused_assets.py --md; do not edit by hand. -->",
        "",
    ]
    for tier, title in TIER_TITLES:
        rows = [f for f in files.values() if f["tier"] == tier]
        if not rows:
            continue
        lines.append("### %s (%d files, %.1f MiB)" % (title, len(rows), sum(f["size"] for f in rows) / 1048576))
        lines.append("")
        groups = collections.defaultdict(list)
        for f in rows:
            plat = "Steam" if f["platform"] == "steam" else "iOS"
            prefix = "" if f["id"].startswith("steam:data/") or f["id"].startswith("ios:data/") else (
                "(Steam folder) " if f["platform"] == "steam" else "(iOS bundle) ")
            folder = f["rel"].rsplit("/", 1)[0] if "/" in f["rel"] else "(top level)"
            groups[(plat, prefix + folder)].append(f)
        for (plat, folder), fs in sorted(groups.items()):
            merged = collections.OrderedDict()
            for f in sorted(fs, key=lambda f: f["rel"]):
                name = f["rel"].rsplit("/", 1)[-1]
                key = re.sub(r"(-hd|@2x)(?=\.\w+$)", "", name)
                m = merged.setdefault(key, {"names": [], "size": 0, "why": set(), "mentions": set()})
                m["names"].append(name)
                m["size"] += f["size"]
                for r in f["referrers"]:
                    if r.startswith(("E:", "C:", "S:")):
                        m["why"].add(r[2:])
                    elif r.startswith("F:"):
                        m["why"].add(r.split(":", 2)[2].replace("data/", "", 1))
                m["mentions"] |= set(f.get("mentions", []))
            total = sum(m["size"] for m in merged.values())
            head = "%s <code>%s</code>: %d file%s, %.0f KiB" % (plat, folder, len(fs), "" if len(fs) == 1 else "s", total / 1024)
            body = []
            for key, m in merged.items():
                hd = " (+ -hd)" if len(m["names"]) > 1 else ("" if not m["names"][0].endswith(("-hd.png", "-hd.jpg")) else " (-hd only)")
                note = ""
                if m["why"]:
                    w = sorted(m["why"])
                    note = " - named by " + ", ".join("`%s`" % x for x in w[:3]) + (" +%d" % (len(w) - 3) if len(w) > 3 else "")
                body.append("- `%s`%s%s" % (key, hd, note))
            if len(body) > 12:
                lines.append("<details><summary>%s</summary>" % head)
                lines.append("")
                lines.extend(body)
                lines.append("")
                lines.append("</details>")
            else:
                lines.append("**" + head.replace("<code>", "`").replace("</code>", "`") + "**")
                lines.append("")
                lines.extend(body)
            lines.append("")
    with open(out, "w") as f:
        f.write("\n".join(lines))


def main(argv):
    res = classify()
    files = res["files"]
    tiers = collections.Counter(f["tier"] for f in files.values())
    print("assets scanned:", len(res["assets"]))
    print("records:", len(res["records"]), " unused records:", len(res["tier1"]))
    for t in sorted(tiers):
        n = sum(1 for f in files.values() if f["tier"] == t)
        sz = sum(f["size"] for f in files.values() if f["tier"] == t)
        print("files tier %-16s %5d  %8.1f KiB" % (t, n, sz / 1024))
    print("attachments never shown:", len(res["unused_attach"]),
          " textures only on those:", len(res["never_shown"]))
    print("anim types the exe never asks for:", len(res["odd_anim_types"]))
    for tid, rows in res["strings"].items():
        print("strings without a reader in", tid + ":", len(rows))
    print("iOS-only bundle paths:", len(res["ios_only"]))
    problems = sanity(res)
    for p in problems:
        print("SANITY FAIL:", p)
    if "--json" in argv:
        out = argv[argv.index("--json") + 1]
        g = res["graph"]
        dump = {
            "tier1": res["tier1"],
            "files": res["files"],
            "unused_attach": res["unused_attach"],
            "odd_anim_types": res["odd_anim_types"],
            "never_shown": {k: sorted(v) for k, v in res["never_shown"].items()},
            "strings": res["strings"],
            "ios_only": res["ios_only"],
            "record_bodies": {n: g.body[n] for n in res["records"] if n not in res["live"]},
            "referrers_of_dead": {
                n: sorted(s for s, d in g.edges.items() if n in d)
                for n in res["records"] if n not in res["live"]
            },
        }
        with open(out, "w") as f:
            json.dump(dump, f, indent=1, default=list)
        print("wrote", out)
    if "--update-report" in argv:
        # Replace the generated appendix of re/findings/unused-assets.md, keeping the write-up above it.
        report = os.path.join(REPO, "re", "findings", "unused-assets.md")
        marker = "<!-- BEGIN GENERATED APPENDIX -->"
        with open(report) as f:
            head = f.read().split(marker)[0]
        tmp = report + ".tmp"
        write_md(res, tmp)
        with open(tmp) as f:
            gen = f.read()
        os.remove(tmp)
        with open(report, "w") as f:
            f.write(head + marker + "\n\n" + gen)
        print("updated", report)
    if "--md" in argv:
        out = argv[argv.index("--md") + 1]
        write_md(res, out)
        print("wrote", out)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
