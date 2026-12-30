#!/usr/bin/env python3
"""Dev server for the Hero Academy remake.

`python3 -m http.server` serves the *entire* repo - the reverse-engineering
notes in re/, the whole extracted app bundle in Payload/, all of it - to
anyone who requests it, and by default listens on every network interface,
not just this machine. This script instead only serves exactly what the
remake needs: its own source at the repo root (index.html, legal.html,
challenge*.html, client/dist/, rules/dist/), the specific data files it
fetches out of Payload/itactics.app/ (the iOS-only home/challenge-select
screen chrome - Steam never shipped equivalent art for those two screens) and
HeroAcademySteam/data/ (game data - database/settings/civs/puzzles/sound -
and all character/board art; Steam is the canonical source for anything
that exists on both sides, see re/README.md), and two dynamic endpoints
(/api/challenges, a JSON list of {id, name} puzzle entries for
challenge-list.html, and /api/textures, which sprites have an -hd twin and
a team-colour mask - see texture_manifest()) - and only to localhost.

Usage: python3 serve.py [port] [--lan]  (default port 8420, localhost only)

--lan additionally binds every network interface, so other devices on the
same network - a phone, a tablet - can load the app. Off by default: it
makes everything the allowlist covers (the remake plus the extracted game
data it reads) fetchable by anything else on that network, so it's only
appropriate on a network you trust. It prints the URL to type on the
other device.

python3 serve.py --export DIR writes the same files into DIR instead of
serving them, for a static host that can't run this script (Cloudflare
Pages): every file the allowlist covers, at its own path, plus the two
endpoints' answers as the files api/challenges and api/textures. DIR must
be empty or not exist yet - see export_site().

REDIRECT_TO=https://heroacademyreborn.pages.dev python3 serve.py serves
nothing at all and sends every request to the same path and query on that
address instead - for once the app has moved (Render, now that Cloudflare
Pages hosts it). The redirect is a temporary one (302), so removing the
variable again brings the app back here.
"""

import argparse
import http.server
import json
import os
import re
import shutil
import socket
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent

# What index.html still references out of Payload/itactics.app/ - keep this
# in sync with that if it changes. This is down to just the menu font now:
# every other bit of iOS-exclusive home/challenge-select chrome turned out
# to exist byte-identically on the Steam side too (just one level deeper,
# under UI/ - see ALLOWED_STEAM_DATA_FILES below), so it moved there with
# the rest of the game data. The fonts stay here: BlambotFXProHeavyLowerCapsBB
# for the menus, and BlambotFXProLightBB for the games list's small print.
ALLOWED_DATA_FILES = {
    "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
    # The player banners' names (index.html's @font-face; the font
    # Localized.cfg names as detailsFont).
    "Payload/itactics.app/BlambotFXProLightBB.ttf",
    # The dev rigs' loading screen - the one file read from the Steam
    # build's html/ UI folder rather than data/ (see client/src/config.ts).
    "HeroAcademySteam/html/UI/LoadingScreen_Full.png",
    # The challenge menu's grouping. The one game-data file read from the iOS
    # side rather than the Steam side, because the two genuinely differ here
    # and only this one lists the packs separately - see config.ts.
    "Payload/itactics.app/Puzzles/challengesCategories.xml",
}

# What client/src/config.ts, home.ts, challenges.ts and the .html screens
# read out of HeroAcademySteam/data/ that isn't already covered by the
# puppet/effect/gear/shared-texture/sound patterns below: the core game data
# (database/civs/settings/PlayerColors) and the screen chrome under UI/
# (logo, menu buttons, splash art, PuzzleBar/HeaderBar/PuzzleMarker/
# UIBackground/back+help icons, and the board screen's dialog panel and
# button) - all flat-under-data/ or one-level-under-UI/ files, but not all
# .Puppet/.png/.jpg-at-data-root, so the generic patterns below don't reach
# them.
ALLOWED_STEAM_DATA_FILES = {
    "HeroAcademySteam/data/database.xml",
    "HeroAcademySteam/data/civs.xml",
    "HeroAcademySteam/data/settings.xml",
    "HeroAcademySteam/data/PlayerColors.xml",
    # The boards a two-player match is played on - see data-loader.ts's
    # loadGameBoards.
    "HeroAcademySteam/data/gameboards.xml",
    # The named sound sets a PlaySound tag can ask for - see sound.ts.
    "HeroAcademySteam/data/sound/SoundSets.xml",
    "HeroAcademySteam/data/UI/HeroAcademyLogo.png",
    "HeroAcademySteam/data/UI/MainMenuScreen.png",
    "HeroAcademySteam/data/UI/MainMenuScreen_DarkElf.png",
    "HeroAcademySteam/data/UI/MainMenuScreen_Dwarves.png",
    "HeroAcademySteam/data/UI/MainMenuScreen_Orcs.png",
    "HeroAcademySteam/data/UI/MainMenuScreen_Shaolin.png",
    "HeroAcademySteam/data/UI/MainMenuScreen_TF2.png",
    "HeroAcademySteam/data/UI/MainMenuSky1.jpg",
    "HeroAcademySteam/data/UI/MainMenuSky2.jpg",
    "HeroAcademySteam/data/UI/UIBackground-hd.jpg",
    "HeroAcademySteam/data/UI/HeaderBar-hd.png",
    "HeroAcademySteam/data/UI/PuzzleBar-hd.png",
    "HeroAcademySteam/data/UI/PuzzleBar_Pressed-hd.png",
    "HeroAcademySteam/data/UI/PuzzleBarPaid-hd.png",
    "HeroAcademySteam/data/UI/PuzzleBarPaid_Pressed-hd.png",
    "HeroAcademySteam/data/UI/PuzzleMarker-checked-hd.png",
    "HeroAcademySteam/data/UI/PuzzleMarker-unchecked-hd.png",
    "HeroAcademySteam/data/UI/PuzzleMarker-Locked-hd.png",
    "HeroAcademySteam/data/UI/Button-178-MainMenuFancy-hd.png",
    "HeroAcademySteam/data/UI/Button-178-MainMenu-hd.png",
    # The Customize screens (index.html's .customize-* rules and
    # client/src/customize.ts): the shop exterior the section
    # menu sits on and its buttons' glow (they're the home screen's
    # Button-178-MainMenu, above), then the color-selector interior,
    # its swatch frame + tintable fill, the box grouping the unlockable
    # four, the radio sockets under each swatch, and the panel's own
    # heading chrome (shirt glyph, "bought" stamp, rule).
    "HeroAcademySteam/data/UI/GiftShopScreen.jpg",
    "HeroAcademySteam/data/UI/Button-178-MainMenuGlow-hd.png",
    "HeroAcademySteam/data/UI/Avatar-ColorSelector-hd.jpg",
    "HeroAcademySteam/data/UI/ColorSwatch-hd.png",
    "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png",
    "HeroAcademySteam/data/UI/ColorBox-hd.png",
    "HeroAcademySteam/data/UI/Socket-Empty-hd.png",
    "HeroAcademySteam/data/UI/Socket-Filled-hd.png",
    "HeroAcademySteam/data/UI/SymbolColor-hd.png",
    "HeroAcademySteam/data/UI/BoughtSymbol-hd.png",
    "HeroAcademySteam/data/UI/TextDivider-hd.png",
    # Its Avatars: the packs, their rows' bar (and pressed), the symbol on
    # them and "Coming Soon..."'s picture. The avatars themselves are
    # ALLOWED_PORTRAIT_PATTERN and ALLOWED_AVATAR_MASK_PATTERN, below.
    "HeroAcademySteam/data/AvatarPacks.xml",
    "HeroAcademySteam/data/UI/BarButton-hd.png",
    "HeroAcademySteam/data/UI/BarButtonSelect-hd.png",
    "HeroAcademySteam/data/UI/SymbolAvatar-hd.png",
    "HeroAcademySteam/data/UI/ComingSoon-RaceIcon-hd.png",
    "HeroAcademySteam/data/UI_BackButton-hd.png",
    "HeroAcademySteam/data/UI_HelpButton-hd.png",
    # The board screen's dialog box (index.html): the game's own
    # message panel and the button art inside it.
    "HeroAcademySteam/data/UI/TutorialScreen_BG-hd.png",
    "HeroAcademySteam/data/UI/Button-186-hd.png",
    # The end-of-challenge card's buttons (index.html's #ending-choices):
    # the large one, and the pressed art of both (Button-186-hd above is
    # the small one).
    "HeroAcademySteam/data/UI/Button-290-hd.png",
    "HeroAcademySteam/data/UI/Button-290-Glow-hd.png",
    "HeroAcademySteam/data/UI/Button-186-Glow-hd.png",
    # The "Loading Game..." indicator's box (index.html's #loading-hud).
    "HeroAcademySteam/data/UI/LoadingBarParchment.png",
    # The player banners across the top of the board (render.ts), and the
    # mask their team colour is laid on with: the iPad's, which is -hd size
    # without saying so.
    "HeroAcademySteam/data/UI/PlayerBanner-iPad.png",
    "HeroAcademySteam/data/UI/PlayerBanner_Color-iPad.png",
    # The unit bio card's stat icons (render.ts). The rest of its art is flat
    # under data/, in ALLOWED_SHARED_TEXTURE_PATTERN's reach.
    "HeroAcademySteam/data/UI/TooltipIcon_PhysDmg-hd.png",
    "HeroAcademySteam/data/UI/TooltipIcon_MagicDmg-hd.png",
    "HeroAcademySteam/data/UI/TooltipIcon_PhysDef-hd.png",
    "HeroAcademySteam/data/UI/TooltipIcon_MagicRes-hd.png",
    "HeroAcademySteam/data/UI/TooltipIcon_Range-hd.png",
    "HeroAcademySteam/data/UI/TooltipIcon_Movement-hd.png",
    # The home screen's Discord button and its pressed art (index.html's
    # .home-discord) - the remake's own art, not the game's.
    "HeroAcademySteam/data/UI/UI_Discord-hd.png",
    "HeroAcademySteam/data/UI/UI_Discord_Pressed-hd.png",
    # The settings screen's buttons, and their pressed glow (index.html's
    # .settings-button).
    "HeroAcademySteam/data/UI/Button-215-hd.png",
    "HeroAcademySteam/data/UI/Button-215-Glow-hd.png",
    # The side rails of the screens with a bar (index.html's .navbar-rail).
    # Its header is HeaderBar-hd.png, above.
    "HeroAcademySteam/data/UI/HeaderSiderBar-hd.png",
    # The games list (index.html's .games-list): its rows' art for each
    # shape and section, their pressed glows and dividers, the sections'
    # tabs, the teams' symbols (civs.xml's emblemImage, and the one for a
    # player who hasn't picked).
    "HeroAcademySteam/data/UI/GamesList-TopBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-TopBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-TopBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-TopBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-FirstGame-hd.png",
    "HeroAcademySteam/data/UI/GamesList-TopListBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-TopListBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-TopListBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-MidBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-MidBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-MidBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-MidBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-BotBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-BotBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-BotBar-hd.png",
    "HeroAcademySteam/data/UI/GamesList-NA-BotBarNoGames-hd.png",
    "HeroAcademySteam/data/UI/GamesList-Glow-hd.png",
    "HeroAcademySteam/data/UI/GamesList-Divider-hd.png",
    "HeroAcademySteam/data/UI/Button-GamesList-Glow-hd.png",
    "HeroAcademySteam/data/UI/GamesListTab-hd.png",
    "HeroAcademySteam/data/UI/GamesListTab-1Row-hd.png",
    "HeroAcademySteam/data/UI/Unknown-Symbol-hd.png",
    "HeroAcademySteam/data/UI/HUM-Symbol-hd.png",
    "HeroAcademySteam/data/UI/DE-Symbol-hd.png",
    "HeroAcademySteam/data/UI/DW-Symbol-hd.png",
    "HeroAcademySteam/data/UI/OR-Symbol-hd.png",
    "HeroAcademySteam/data/UI/TF2a-Symbol-hd.png",
    "HeroAcademySteam/data/UI/SH-Symbol-hd.png",
    "HeroAcademySteam/data/UI/SB-Symbol-hd.png",
    "HeroAcademySteam/data/UI/WW-Symbol-hd.png",
    "HeroAcademySteam/data/UI/SC-Symbol-hd.png",
    # Submit's confirmation on an online game's board (index.html's
    # #submit-confirm): the fade behind it. Its buttons' art is the end
    # card's, above. The board's Settings menu (#game-menu) has the same
    # fade behind it.
    "HeroAcademySteam/data/UI/FullScreenFade-hd.png",
    # The board's Settings menu's buttons (index.html's #game-menu), and
    # pressed.
    "HeroAcademySteam/data/UI/Button-280-hd.png",
    "HeroAcademySteam/data/UI/Button-280-Glow-hd.png",
    # A player's reinforcements list, behind its tiles (see
    # ALLOWED_LARGE_PORTRAIT_PATTERN) - index.html's #reinforcements.
    "HeroAcademySteam/data/UI/ReinforcementsBackground-hd.jpg",
    # Next Game, in Submit's place on an online game's board (render.ts),
    # and held.
    "HeroAcademySteam/data/UI/NextGameButton-hd.png",
    "HeroAcademySteam/data/UI/NextGameButton_Pressed-hd.png",
    # Rematch, over Submit on a finished online game's board (render.ts),
    # and held. Its glow, RematchButton01Overlay-hd.png, is in data/ itself.
    "HeroAcademySteam/data/UI/RematchButton-hd.png",
    "HeroAcademySteam/data/UI/RematchButton_Pressed-hd.png",
    # The team picker (index.html's .select-team-*): its bars, the gradient
    # over its emblems and the frame round the middle one, the Team Page
    # and Buy buttons (BuyButton, pressed, and bought), the red Cancel
    # button, Random's emblem, and each team's (civs.xml's largeEmblemImage).
    "HeroAcademySteam/data/UI/TeamSelectDarkBar-hd.png",
    "HeroAcademySteam/data/UI/TeamSelectMiddleBar-hd.png",
    "HeroAcademySteam/data/UI/TeamSelect_Gradient-hd.png",
    "HeroAcademySteam/data/UI/TeamSelect_Highlight-hd.png",
    "HeroAcademySteam/data/UI/BuyButton-hd.png",
    "HeroAcademySteam/data/UI/BuyButtonPressed-hd.png",
    "HeroAcademySteam/data/UI/BoughtSymbol-hd.png",
    "HeroAcademySteam/data/UI/Button-Cancel-186-hd.png",
    "HeroAcademySteam/data/UI/Button-Cancel-186-Glow-hd.png",
    "HeroAcademySteam/data/UI/Random-Emblem-hd.png",
    "HeroAcademySteam/data/UI/Hum-Emblem-hd.png",
    "HeroAcademySteam/data/UI/DE-Emblem-hd.png",
    "HeroAcademySteam/data/UI/DW-Emblem-hd.png",
    "HeroAcademySteam/data/UI/OR-Emblem-hd.png",
    "HeroAcademySteam/data/UI/TF2a-Emblem-hd.png",
    "HeroAcademySteam/data/UI/SH-Emblem-hd.png",
    "HeroAcademySteam/data/UI/SB-Emblem-hd.png",
    "HeroAcademySteam/data/UI/WW-Emblem-hd.png",
    "HeroAcademySteam/data/UI/SC-Emblem-hd.png",
    # The gauntlet cursor every screen's CSS uses. Not shipped as a file -
    # pulled out of HeroAcademy.exe's resources into data/Extracted/, the
    # one folder of derived files (see its README.md).
    "HeroAcademySteam/data/Extracted/Cursor.png",
}

# The localized text (strings.ts) - every UI label, puzzle display name and
# in-challenge dialog line. Outside data/ with the Steam executable rather
# than with the game data, so it needs its own entry. The Steam build ships
# it as plain text (UTF-16LE, converted to UTF-8 in the repo); the iOS copy
# is a compiled binary plist.
ALLOWED_STRINGS_FILE = "HeroAcademySteam/itactics/en.lproj/Localizable.strings"

ALLOWED_STEAM_PUZZLE_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Puzzles/[\w-]+\.xml$"
)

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
# every civ's own "power" tile). .EffectGroup covers the per-civ effect
# wrappers under Civ/<civ>/Effects/ (Civ/TF2/Effects/FX-SniperMuzzle points at
# SniperMuzzle.Puppet) - see ALLOWED_EFFECT_PATTERN for the shared ones.
ALLOWED_PUPPET_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Civ/[\w-]+/(?:[\w-]+/)?(Textures/)?[\w.-]+\.(Puppet|PuppetAnim|EffectGroup|png|jpg)$"
)

# Same shape as ALLOWED_PUPPET_PATTERN, but for standalone effect puppets
# (e.g. Effects/KO01.Puppet, the knocked-out stars-ring overlay) instead of
# a per-civ/per-unit folder - these live one level up, directly under
# Effects/, Effects/Textures/ or Effects/Train/ (the TF2 board's train and
# its switch). .EffectGroup is included too: many effect
# names (a dock "power" tile's <DeployEffect>, e.g. Effects/FX-Inferno) are
# actually a thin .EffectGroup wrapper pointing at the real .Puppet, not a
# .Puppet file at that exact path themselves - see client's loadEffect().
ALLOWED_EFFECT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/Effects/(Textures/|Train/)?[\w.-]+\.(Puppet|PuppetAnim|EffectGroup|png|jpg)$"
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

# The bitmap fonts the floating damage/heal numbers are drawn with
# (AngelCode .fnt metrics; their page textures are plain .png flat under
# data/ and already covered by ALLOWED_SHARED_TEXTURE_PATTERN). Scoped to
# the flat-under-data/ .fnt files the client actually asks for.
ALLOWED_BITMAP_FONT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/[\w.-]+\.fnt$"
)

# The real health-bar art (background/fill/drain-trail/low-health strips) -
# scoped to exactly those 4 file stems under UI/, not all of UI/'s icons and
# other chrome.
ALLOWED_HEALTH_BAR_PATTERN = re.compile(
    r"^HeroAcademySteam/data/UI/Health-(Background|MainBar|EffectBar|LowWarning)(-hd)?\.png$"
)

# The players' avatars, from AvatarPacks.xml, and the portrait on each
# piece's bio card, from database.xml's <Portrait>, which are among them: the
# -hd JPEGs, and the three items' that are PNGs.
ALLOWED_PORTRAIT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/UI/Avatars/"
    r"(?:[\w.-]+-hd\.jpg|Avatar_ORC-(?:Typhoon|Mutton|SpikeArmor)-hd\.png)$"
)

# The team-colour masks of those avatars, which take the player's colour.
ALLOWED_AVATAR_MASK_PATTERN = re.compile(
    r"^HeroAcademySteam/data/UI/Avatars/[\w-]+_v\d+_Color-hd\.png$"
)

# Each piece's picture in the reinforcements list, from database.xml's
# <LargePortrait>, which names the -hd file itself.
ALLOWED_LARGE_PORTRAIT_PATTERN = re.compile(
    r"^HeroAcademySteam/data/UI/(?:\w+-)?RaceStats_\w+-hd\.png$"
)

# Every sound effect (attack/move/damage/KO cues, menu music/presses, etc.) -
# puppet-loader.ts's <Tag Type="PlaySound" Filename="sound/..."> and the
# menus' press sounds (home.ts, challenges.ts) both point here. Flat under data/sound/, .mp3 only - the same
# directory also holds a handful of .m4a/.caf variants that nothing in the
# client reads, so this doesn't open those up. Its SoundSets.xml is listed
# in ALLOWED_STEAM_DATA_FILES above.
ALLOWED_SOUND_PATTERN = re.compile(r"^HeroAcademySteam/data/sound/[\w.-]+\.mp3$")


ALLOWED_TOP_LEVEL_FILES = {
    # The web app manifest every page links to. Its "scope": "/" is what
    # keeps an iOS home-screen install chrome-free across page navigations -
    # without it each window.location.href to another .html looks like
    # leaving the app and iOS draws an address bar over the page.
    "manifest.webmanifest",
    "index.html",
    # The project's legal notice, which the home screen's Legal link opens.
    "legal.html",
    "challenge.html",
    "challenges.html",
    "challenge-list.html",
    "sandbox.html",
    "heal-sandbox.html",
    "deck-sandbox.html",
    # Cloudflare Pages' not-found page (see --export) - without it Pages
    # answers every missing file with index.html and a 200.
    "404.html",
    # Where the sign-in server sends a player back to (client/src/signed-in.ts).
    "signed-in.html",
}

# Puzzle XML files actually present, one dir up from
# ALLOWED_STEAM_PUZZLE_PATTERN's own "HeroAcademySteam/data/Puzzles/" root.
PUZZLES_DIR = REPO_ROOT / "HeroAcademySteam/data/Puzzles"

# Human-readable puzzle titles ("Puzzle_challenge042_DisplayName" = "Clear a
# Path";) live in the game's own Localizable.strings - the same file the
# client's strings.ts loads. challenge-list.html shows these instead of bare
# filenames.
DISPLAY_NAMES_FILE = REPO_ROOT / ALLOWED_STRINGS_FILE
DISPLAY_NAME_PATTERN = re.compile(
    r'"Puzzle_(?P<id>\w+)_DisplayName"\s*=\s*"(?P<name>[^"]*)"'
)


def puzzle_display_names() -> dict:
    try:
        # UTF-8: shipped as UTF-16LE, converted in the repo.
        text = DISPLAY_NAMES_FILE.read_text(encoding="utf-8")
    except OSError:
        return {}
    return {m["id"]: m["name"] for m in DISPLAY_NAME_PATTERN.finditer(text)}


# Catalog files, not puzzles - listed alongside the puzzle/challenge
# XML files in Puzzles/, not part of the playable set.
NON_PUZZLE_FILES = {"challengesCategories", "tutorialsCategories"}


def challenge_list() -> list:
    """The /api/challenges answer: a live directory listing of the puzzle
    XML files that actually exist, for challenge-list.html to link to.
    Exposes nothing ALLOWED_STEAM_PUZZLE_PATTERN doesn't already let anyone
    fetch by name; this just saves hand-maintaining that list as challenges
    get added."""
    ids = sorted(
        p.stem for p in PUZZLES_DIR.glob("*.xml")
        if p.stem not in NON_PUZZLE_FILES
        # sandbox-*.xml (see sandbox.html / heal-sandbox.html) are test rigs,
        # not real puzzles - keep them off the real puzzle browser.
        and not p.stem.startswith("sandbox-")
    )
    names = puzzle_display_names()
    return [{"id": id, "name": names.get(id)} for id in ids]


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
    if path in ALLOWED_DATA_FILES or path in ALLOWED_STEAM_DATA_FILES:
        return True
    if path == ALLOWED_STRINGS_FILE:
        return True
    if ALLOWED_STEAM_PUZZLE_PATTERN.match(path):
        return True
    if ALLOWED_BITMAP_FONT_PATTERN.match(path):
        return True
    if (
        ALLOWED_PUPPET_PATTERN.match(path)
        or ALLOWED_EFFECT_PATTERN.match(path)
        or ALLOWED_GEAR_PATTERN.match(path)
        or ALLOWED_SHARED_TEXTURE_PATTERN.match(path)
        or ALLOWED_HEALTH_BAR_PATTERN.match(path)
        or ALLOWED_PORTRAIT_PATTERN.match(path)
        or ALLOWED_AVATAR_MASK_PATTERN.match(path)
        or ALLOWED_LARGE_PORTRAIT_PATTERN.match(path)
        or ALLOWED_SOUND_PATTERN.match(path)
    ):
        return True
    return False


TEXTURE_ROOT = REPO_ROOT / "HeroAcademySteam/data"
COLOR_MASK_PATTERN = re.compile(r"_Color(-hd)?\.png$", re.IGNORECASE)


def texture_manifest() -> dict:
    """Which of the servable sprites ship a `_Color` team-colour mask, and
    which ship SD-only (no `-hd` twin), as paths under HeroAcademySteam/data.

    The client can't know either from the puppet XML, and the original
    just checks its local disk. Without this list the client asks for a
    `Foo_Color-hd.png` for every sprite it loads, though most have none
    (only the costume parts that take the team's colour do), and for a
    `-hd` twin of the few that don't have one either - a 404 per guess.
    Only files is_allowed() would serve are listed.
    """
    pngs = {
        p.relative_to(TEXTURE_ROOT).as_posix()
        for p in TEXTURE_ROOT.rglob("*.png")
        if is_allowed(p.relative_to(REPO_ROOT).as_posix())
    }
    masks = sorted(f for f in pngs if COLOR_MASK_PATTERN.search(f))
    sd_only = sorted(
        f
        for f in pngs
        if not f.lower().endswith("-hd.png")
        and not COLOR_MASK_PATTERN.search(f)
        and f"{f[:-4]}-hd.png" not in pngs
    )
    return {"colorMasks": masks, "sdOnly": sd_only}


# Never part of the app, and big: skipped outright by export_site() rather
# than walked and refused file by file.
EXPORT_SKIPPED_DIRS = {".git", "node_modules"}


def export_site(dest: Path) -> None:
    """Writes everything the server serves into `dest` as plain files, for a
    static host (Cloudflare Pages) that can't run this script.

    Every file is_allowed() accepts is copied to the same path under `dest`,
    and the two endpoints' answers go to api/challenges and api/textures -
    the paths the client fetches. Directory symlinks are followed, as the
    server follows them when it opens a file: the challenge menu's
    Payload/itactics.app/Puzzles/challengesCategories.xml is only reachable
    through one. `dest` must be empty or not exist yet, so nothing is left
    over from an earlier export.
    """
    if os.path.isdir(dest) and os.listdir(dest):
        raise FileExistsError(f"{dest} isn't empty - export into a new folder")
    dest_real = os.path.realpath(dest)
    for dirpath, dirnames, filenames in os.walk(REPO_ROOT, followlinks=True):
        # dest itself is skipped too: an export into a folder the allowlist
        # covers (anywhere under client/dist/) would otherwise copy itself.
        dirnames[:] = [
            d for d in dirnames
            if d not in EXPORT_SKIPPED_DIRS
            and os.path.realpath(os.path.join(dirpath, d)) != dest_real
        ]
        for name in filenames:
            source = Path(dirpath, name)
            rel = source.relative_to(REPO_ROOT).as_posix()
            if is_allowed(rel):
                target = dest / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, target)
    api = dest / "api"
    api.mkdir(parents=True, exist_ok=True)
    (api / "challenges").write_text(json.dumps(challenge_list()))
    (api / "textures").write_text(json.dumps(texture_manifest()))


class AllowlistHandler(http.server.SimpleHTTPRequestHandler):
    # Where every request is sent instead of being served once the app has
    # moved: the REDIRECT_TO environment variable (see __main__). None
    # serves the app here as usual.
    redirect_to = None

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(REPO_ROOT), **kwargs)

    def do_GET(self):
        if self.redirect_to:
            self._redirect()
            return
        # Not files - see challenge_list() and texture_manifest().
        if self.path.split("?", 1)[0] == "/api/challenges":
            self._serve_json(challenge_list())
            return
        if self.path.split("?", 1)[0] == "/api/textures":
            self._serve_json(texture_manifest())
            return
        super().do_GET()

    def do_HEAD(self):
        if self.redirect_to:
            self._redirect()
            return
        super().do_HEAD()

    def _redirect(self):
        # A 302, not a 301: browsers keep a 301 more or less forever, so
        # removing REDIRECT_TO again wouldn't bring back anyone already sent
        # on. The address is always redirect_to plus this request's path and
        # query, so no request can point it at another site:
        # //evil.example/ becomes <redirect_to>/evil.example/.
        self.send_response(302)
        self.send_header(
            "Location",
            f"{self.redirect_to.rstrip('/')}/{self.path.lstrip('/')}",
        )
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _serve_json(self, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_head(self):
        # Check the file that will actually be opened, not the request text:
        # translate_path() decodes %xx and resolves "..", so checking the
        # text let /client/dist/..%2f..%2fserve.py (or a plain ../.. sent
        # as-is) through the client/dist/ prefix rule to any file in the
        # repo. A directory comes out as its own path ("client/dist"), which
        # nothing allows, so there are no listings either - only "/" itself,
        # which serves index.html.
        rel = Path(os.path.relpath(self.translate_path(self.path), REPO_ROOT))
        if not is_allowed("" if rel == Path(".") else rel.as_posix()):
            self.send_error(404, "Not found")
            return None
        return super().send_head()

    def log_message(self, format, *args):
        # Quieter than the default, which logs every request with a
        # full timestamp/user-agent preamble.
        print(f"{self.address_string()} - {format % args}")


def lan_address() -> str:
    """This machine's address on the local network, for the --lan banner.

    Opening a UDP socket toward an off-network address picks the interface
    the OS would route out of without sending anything, which is more
    reliable than gethostbyname(hostname) - that tends to answer
    127.0.0.1 or a stale .local name on macOS.
    """
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
        except OSError:
            return "<this machine's IP>"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Serve the remake, or export it for a static host."
    )
    parser.add_argument(
        "--export",
        metavar="DIR",
        type=Path,
        help="write the served files into DIR and exit instead of serving",
    )
    # parse_known_args, not parse_args: serving has always ignored its
    # arguments (the port comes from PORT), so a start command that still
    # passes the old [port] [--lan] keeps working.
    args, _ = parser.parse_known_args()
    if args.export is not None:
        export_site(args.export)
        print(f"Exported the app to {args.export}")
        raise SystemExit

    redirect_to = os.environ.get("REDIRECT_TO", "").strip()
    if redirect_to:
        # A bare host (heroacademyreborn.pages.dev) would make every
        # Location a path on this same server, which redirects again, and
        # again - so refuse to start rather than loop.
        if not redirect_to.startswith(("https://", "http://")):
            raise SystemExit(
                f"REDIRECT_TO must be a full address starting with https:// - got {redirect_to!r}"
            )
        AllowlistHandler.redirect_to = redirect_to

    port = int(os.environ.get("PORT", 8420))
    host = "0.0.0.0"

    # ThreadingHTTPServer, not HTTPServer: the browser opens several
    # connections at once for all the puzzle art/data, and a single-threaded
    # server makes them queue up one behind another. Handling them on
    # separate threads lets the assets download in parallel.
    server = http.server.ThreadingHTTPServer(
        (host, port), AllowlistHandler
    )

    print(f"Serving the app at http://{host}:{port}/")
    if redirect_to:
        print(f"Redirecting every request to {redirect_to}")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()
