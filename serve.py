#!/usr/bin/env python3
"""Dev server for the Hero Academy remake.

`python3 -m http.server` serves the *entire* repo - the reverse-engineering
notes in re/, the whole extracted app bundle in Payload/, all of it - to
anyone who requests it, and by default listens on every network interface,
not just this machine. This script instead only serves exactly what the
remake needs: its own source at the repo root (index.html, challenge*.html,
client/dist/, rules/dist/), and the specific data files it fetches out of
Payload/itactics.app/ - and only to localhost.

Usage: python3 serve.py [port]  (default port 8420)
"""

import http.server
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
ALLOWED_PUPPET_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Civ/[\w-]+/[\w-]+/(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|png|jpg)$"
)

# Same shape as ALLOWED_PUPPET_PATTERN, but for standalone effect puppets
# (e.g. Effects/KO01.Puppet, the knocked-out stars-ring overlay) instead of
# a per-civ/per-unit folder - these live one level up, directly under
# Effects/ or Effects/Textures/.
ALLOWED_EFFECT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Effects/(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|png|jpg)$"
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


ALLOWED_TOP_LEVEL_FILES = {
    "index.html",
    "challenge.html",
    "challenges.html",
}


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
        or ALLOWED_SHARED_TEXTURE_PATTERN.match(path)
    ):
        return True
    return False


class AllowlistHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(REPO_ROOT), **kwargs)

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
    server = http.server.HTTPServer(("127.0.0.1", PORT), AllowlistHandler)
    print(f"Serving the app (and only the data files it needs from Payload/) at http://127.0.0.1:{PORT}/")
    print("Bound to localhost only - not reachable from other devices on the network.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
