#!/usr/bin/env python3
"""Dev server for the Hero Academy remake.

`python3 -m http.server` serves the *entire* repo - the reverse-engineering
notes in re/, the whole extracted app bundle in Payload/, all of it - to
anyone who requests it, and by default listens on every network interface,
not just this machine. This script instead only serves exactly what the
remake needs: its own source at the repo root (index.html, challenge*.html,
client/dist/, rules/dist/), the specific data files it fetches out of
Payload/itactics.app/, and one dynamic endpoint (/api/challenges, a JSON
list of {id, name} puzzle entries for challenge-list.html) - and only to
localhost.

Usage: python3 serve.py [port]  (default port 8420)
"""

import http.server
import json
import re
import sys
from pathlib import Path

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8420
REPO_ROOT = Path(__file__).resolve().parent

# Exactly what client/src/config.ts and index.html reference out
# of Payload/itactics.app/ - keep this in sync with those if either changes.
ALLOWED_DATA_FILES = {
    "Payload/itactics.app/database.xml",
    "Payload/itactics.app/civs.xml",
    "Payload/itactics.app/settings.xml",
    "Payload/itactics.app/HeroAcademyLogo.png",
    "Payload/itactics.app/MainMenuScreen.png",
    "Payload/itactics.app/MainMenuScreen_DarkElf.png",
    "Payload/itactics.app/MainMenuScreen_Dwarves.png",
    "Payload/itactics.app/MainMenuScreen_Orcs.png",
    "Payload/itactics.app/MainMenuScreen_Shaolin.png",
    "Payload/itactics.app/MainMenuScreen_TF2.png",
    "Payload/itactics.app/MainMenuSky1.jpg",
    "Payload/itactics.app/MainMenuSky2.jpg",
    "Payload/itactics.app/UIBackground-hd.jpg",
    "Payload/itactics.app/HeaderBar-hd.png",
    "Payload/itactics.app/UI_BackButton-hd.png",
    "Payload/itactics.app/UI_HelpButton-hd.png",
    "Payload/itactics.app/PuzzleBar-hd.png",
    "Payload/itactics.app/PuzzleMarker-checked-hd.png",
    "Payload/itactics.app/PuzzleMarker-unchecked-hd.png",
    "Payload/itactics.app/Button-178-MainMenuFancy-hd.png",
    "Payload/itactics.app/Button-178-MainMenu-hd.png",
    "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
    "Payload/itactics.app/data/sound/Mx_Title_Theme_v4.mp3",
    "Payload/itactics.app/data/sound/UI_Front_End_Select.mp3"
}
ALLOWED_DATA_PATTERN = re.compile(r"^Payload/itactics\.app/Puzzles/[\w-]+\.xml$")

# Puppet character art: HeroAcademySteam/data/Civ/<civ>/<unit>/(Textures/)?
# <file>.{Puppet,PuppetAnim,png,jpg} - scoped to exactly that shape (no
# arbitrary depth/extension) so this stays an allowlist for the one asset
# kind it's meant for, not all of HeroAcademySteam/. This is the Steam
# extraction, not Payload/itactics.app/ (the iOS one everything else comes
# from) - it's the only one of the two with -hd texture variants; the
# .Puppet/.PuppetAnim files themselves are identical between the two.
# The middle <unit> folder is optional: some standalone "power"/"buff"
# puppets with no dedicated unit folder of their own sit directly under
# Civ/<civ>/ instead (e.g. Civ/Shaolin/DragonPearl.Puppet, Civ/TF2/
# TF2-Jarate.Puppet - found via the sandbox.html gear/powerup test rig,
# every civ's own "power" tile).
ALLOWED_PUPPET_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Civ/[\w-]+/(?:[\w-]+/)?(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|png|jpg)$"
)

# Same shape as ALLOWED_PUPPET_PATTERN, but for standalone effect puppets
# (e.g. Effects/KO01.Puppet, the knocked-out stars-ring overlay) instead of
# a per-civ/per-unit folder - these live one level up, directly under
# Effects/ or Effects/Textures/. .EffectGroup is included too: many effect
# names (a dock "power" tile's <DeployEffect>, e.g. Effects/FX-Inferno) are
# actually a thin .EffectGroup wrapper pointing at the real .Puppet, not a
# .Puppet file at that exact path themselves - see client's loadEffect().
ALLOWED_EFFECT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Effects/(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|EffectGroup|png|jpg)$"
)

# Same shape again, for the gear/buff tile puppets (e.g. Gear/Sword.Puppet,
# Gear/Scroll.Puppet, Gear/Gear01.PuppetAnim) a puzzle's <tileAllocation>
# hand can reference - these sit under Gear/ or Gear/Textures/. Their
# attachment textures live flat in data/ and are already covered by
# ALLOWED_SHARED_TEXTURE_PATTERN.
ALLOWED_GEAR_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Gear/(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|png|jpg)$"
)

# Some attachment textures (e.g. Shadow01.png, shared prop art like
# Sword.png/Potion.png/BarbedCrystal_*.png) are referenced by Puppet files
# with no subdirectory at all - they live flat in data/, one level above
# the per-civ/per-unit folders ALLOWED_PUPPET_PATTERN covers. Same shape
# restriction (no nested paths, no arbitrary extensions) so this doesn't
# turn into a way to reach the rest of HeroAcademySteam/data/'s files
# (icons, UI/, sound/, etc).
ALLOWED_SHARED_TEXTURE_PATTERN = re.compile(
    r"^HeroAcademySteam/data/[\w.-]+\.(Puppet|PuppetAnim|png|jpg)$"
)

# The real health-bar art (background/fill/drain-trail/low-health strips) -
# scoped to exactly those 4 file stems under UI/, not all of UI/'s icons and
# other chrome.
ALLOWED_HEALTH_BAR_PATTERN = re.compile(
    r"^HeroAcademySteam/data/UI/Health-(Background|MainBar|EffectBar|LowWarning)(-hd)?\.png$"
)


ALLOWED_TOP_LEVEL_FILES = {
    "index.html",
    "challenge.html",
    "challenges.html",
    "challenge-list.html",
    "sandbox.html",
}

# Puzzle XML files actually present, one dir up from ALLOWED_DATA_PATTERN's
# own "Payload/itactics.app/Puzzles/" root.
PUZZLES_DIR = REPO_ROOT / "Payload/itactics.app/Puzzles"

# Human-readable puzzle titles ("Puzzle_challenge042_DisplayName" = "Clear a
# Path";) live in the recovered Localizable.strings dump - see strings.ts.
# challenge-list.html shows these instead of bare filenames.
DISPLAY_NAMES_FILE = REPO_ROOT / "re/findings/Localizable_en.strings.txt"
DISPLAY_NAME_PATTERN = re.compile(
    r'"Puzzle_(?P<id>\w+)_DisplayName"\s*=\s*"(?P<name>[^"]*)"'
)


def puzzle_display_names() -> dict:
    try:
        text = DISPLAY_NAMES_FILE.read_text(encoding="utf-8")
    except OSError:
        return {}
    return {m["id"]: m["name"] for m in DISPLAY_NAME_PATTERN.finditer(text)}


def is_allowed(url_path: str) -> bool:
    path = url_path.split("?", 1)[0].lstrip("/")
    if path in ("", *ALLOWED_TOP_LEVEL_FILES):
        return True
    # Compiled output only - client/src and rules/src are TypeScript, not
    # servable, and don't need to be reachable by the browser anyway.
    if path.startswith("client/dist/"):
        return True
    if path.startswith("rules/dist/"):
        return True
    if path.startswith("assets/dist/"):
        return True
    if path in ALLOWED_DATA_FILES or ALLOWED_DATA_PATTERN.match(path):
        return True
    if (
        ALLOWED_PUPPET_PATTERN.match(path)
        or ALLOWED_EFFECT_PATTERN.match(path)
        or ALLOWED_GEAR_PATTERN.match(path)
        or ALLOWED_SHARED_TEXTURE_PATTERN.match(path)
        or ALLOWED_HEALTH_BAR_PATTERN.match(path)
    ):
        return True
    return False


class AllowlistHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(REPO_ROOT), **kwargs)

    def do_GET(self):
        # Not a file - a live directory listing of the puzzle XML files that
        # actually exist, for challenge-list.html to link to. Exposes
        # nothing ALLOWED_DATA_PATTERN doesn't already let anyone fetch by
        # name; this just saves hand-maintaining that list as challenges
        # get added.
        if self.path.split("?", 1)[0] == "/api/challenges":
            self._serve_challenge_list()
            return
        super().do_GET()

    # Catalog files, not puzzles - listed alongside the puzzle/challenge
    # XML files in Puzzles/, not part of the playable set.
    NON_PUZZLE_FILES = {"challengesCategories", "tutorialsCategories"}

    def _serve_challenge_list(self):
        ids = sorted(
            p.stem for p in PUZZLES_DIR.glob("*.xml")
            if p.stem not in self.NON_PUZZLE_FILES
            # sandbox-*.xml (see sandbox.html) are gear/powerup test rigs,
            # not real puzzles - keep them off the real puzzle browser.
            and not p.stem.startswith("sandbox-")
        )
        names = puzzle_display_names()
        challenges = [{"id": id, "name": names.get(id)} for id in ids]
        body = json.dumps(challenges).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_head(self):
        if not is_allowed(self.path):
            self.send_error(404, "Not found")
            return None
        return super().send_head()

    def log_message(self, format, *args):
        # Quieter than the default, which logs every request with a
        # full timestamp/user-agent preamble.
        print(f"{self.address_string()} - {format % args}")


if __name__ == "__main__":
    # ThreadingHTTPServer, not HTTPServer: the browser opens several
    # connections at once for all the puzzle art/data, and a single-threaded
    # server makes them queue up one behind another. Handling them on
    # separate threads lets the assets download in parallel.
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), AllowlistHandler)
    print(f"Serving the app (and only the data files it needs from Payload/) at http://127.0.0.1:{PORT}/")
    print("Bound to localhost only - not reachable from other devices on the network.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
