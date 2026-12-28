"""Tests for serve.py: its allowlist gate under attack, --export (the
folder Cloudflare Pages builds from), and the REDIRECT_TO redirect.

Run from the repo root after the workspaces are built, as CI does
(client/dist/, rules/dist/ and assets/dist/ have to exist):

    python3 -B -m unittest test_serve

-B keeps Python from writing a __pycache__ into the repo. This file isn't on
serve.py's allowlist, so it's never served or exported.
"""

import filecmp
import http.client
import http.server
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.parse
import urllib.request
from pathlib import Path

import serve

REPO_ROOT = serve.REPO_ROOT
API_FILES = {"api/challenges", "api/textures"}


def allowed_files() -> set:
    """Every repo path serve.py would serve, found by walking the repo the
    way the server reaches files (through directory symlinks)."""
    found = set()
    for dirpath, dirnames, filenames in os.walk(REPO_ROOT, followlinks=True):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules")]
        for name in filenames:
            rel = Path(dirpath, name).relative_to(REPO_ROOT).as_posix()
            if serve.is_allowed(rel):
                found.add(rel)
    return found


def exported_files(dest: Path) -> set:
    return {p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file()}


class QuietHandler(serve.AllowlistHandler):
    def log_message(self, format, *args):
        pass


def serve_in_background(test_class, handler):
    """Starts `handler` on a free localhost port for the whole test class
    and returns the port."""
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    test_class.addClassCleanup(server.server_close)
    test_class.addClassCleanup(server.shutdown)
    return server.server_address[1]


def request(port, path, method="GET"):
    """(status, Location header) for `path`. http.client sends the path
    exactly as written - it doesn't resolve ".." or decode %xx the way a
    browser or curl would - and doesn't follow redirects."""
    conn = http.client.HTTPConnection("127.0.0.1", port)
    try:
        conn.request(method, path)
        response = conn.getresponse()
        response.read()
        return response.status, response.getheader("Location")
    finally:
        conn.close()


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ServingTest(unittest.TestCase):
    """The live server's gate, attacked with the usual tricks. Every blocked
    path below leads to a file or folder that exists in the repo, so its 404
    comes from the gate, not from a missing file."""

    @classmethod
    def setUpClass(cls):
        cls.port = serve_in_background(cls, QuietHandler)

    def status(self, path, method="GET"):
        return request(self.port, path, method)[0]

    def test_serves_the_app(self):
        for path in [
            "/",
            "/index.html",
            "/index.html?screen=board&id=challenge082",
            "/client/dist/app.js",
            "/rules/dist/index.js",
            "/assets/dist/index.js",
            "/HeroAcademySteam/data/database.xml",
            "/HeroAcademySteam/data/Civ/Human/Fighter/Death01.PuppetAnim",
            "/Payload/itactics.app/Puzzles/challengesCategories.xml",
            # The avatars a player can pick, one with its team-colour mask,
            # and the team picker's art.
            "/HeroAcademySteam/data/AvatarPacks.xml",
            "/HeroAcademySteam/data/UI/Avatars/Wraith_v2-hd.jpg",
            "/HeroAcademySteam/data/UI/Avatars/Wraith_v2_Color-hd.png",
            "/HeroAcademySteam/data/UI/TeamSelectDarkBar-hd.png",
            "/HeroAcademySteam/data/UI/BoughtSymbol-hd.png",
            "/HeroAcademySteam/data/UI/Button-Cancel-186-hd.png",
            "/HeroAcademySteam/data/UI/Random-Emblem-hd.png",
            "/HeroAcademySteam/data/UI/TF2a-Emblem-hd.png",
            # Rematch on a finished game's board, held, and its glow.
            "/HeroAcademySteam/data/UI/RematchButton-hd.png",
            "/HeroAcademySteam/data/UI/RematchButton_Pressed-hd.png",
            "/HeroAcademySteam/data/RematchButton01Overlay-hd.png",
            # A match's address, and the boards it's played on.
            "/index.html?screen=match&board=0&team=humans",
            "/HeroAcademySteam/data/gameboards.xml",
            # The player banners' art and their names' font.
            "/HeroAcademySteam/data/UI/PlayerBanner-iPad.png",
            "/HeroAcademySteam/data/UI/PlayerBanner_Color-iPad.png",
            "/HeroAcademySteam/data/VsBadge-hd.png",
            "/Payload/itactics.app/BlambotFXProLightBB.ttf",
            "/api/challenges",
            "/api/textures",
        ]:
            self.assertEqual(self.status(path), 200, path)

    def test_refuses_paths_that_climb_out_of_a_served_folder(self):
        for path in [
            "/serve.py",
            "/client/dist/../../serve.py",
            "/client/dist/..%2f..%2fserve.py",
            "/client/dist/..%2F..%2Fserve.py",
            "/client/dist/%2e%2e/%2e%2e/serve.py",
            "/client/dist/%2E%2E%2F%2E%2E%2Fserve.py",
            "//client/dist/../../serve.py",
            "/client/dist/../../serve.py?x=1",
            "/client/dist/app.js/../../../serve.py",
            "/client/dist/../src/puppet-loader.ts",
            "/rules/dist/../../package.json",
            "/assets/dist/../../package.json",
            "/index.html/../serve.py",
            "/client/dist/../../.gitignore",
            "/client/dist/../../client/dist/../../README.md",
        ]:
            for method in ("GET", "HEAD"):
                self.assertEqual(self.status(path, method), 404, f"{method} {path}")

    def test_lists_no_folders(self):
        for path in ["/client/dist/", "/client/dist/../../re/", "/HeroAcademySteam/data/"]:
            self.assertEqual(self.status(path), 404, path)


class RedirectingHandler(QuietHandler):
    # The trailing slash is deliberate: it mustn't double up in Locations.
    redirect_to = "https://example.pages.dev/"


class RedirectTest(unittest.TestCase):
    """With REDIRECT_TO set, nothing is served: every request is sent on to
    the same path and query on the new site."""

    @classmethod
    def setUpClass(cls):
        cls.port = serve_in_background(cls, RedirectingHandler)

    def test_sends_every_request_to_the_same_path_on_the_new_site(self):
        for path in [
            "/",
            "/index.html?screen=board&id=challenge082",
            "/HeroAcademySteam/data/database.xml",
            "/api/textures",
            "/serve.py",
            "/no/such/file",
        ]:
            for method in ("GET", "HEAD"):
                self.assertEqual(
                    request(self.port, path, method),
                    # 302, not 301, so removing REDIRECT_TO undoes it.
                    (302, f"https://example.pages.dev{path}"),
                    f"{method} {path}",
                )

    def test_never_points_at_another_site(self):
        for path in [
            "//evil.example/",
            "//evil.example/..",
            "/client/dist/..%2f..%2fserve.py",
            "http://evil.example/",
        ]:
            status, location = request(self.port, path)
            self.assertEqual(status, 302, path)
            self.assertEqual(
                urllib.parse.urlsplit(location).netloc, "example.pages.dev", path
            )


class ExportTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        # A class cleanup, not tearDownClass: it still runs if the export fails.
        cls.addClassCleanup(shutil.rmtree, cls.tmp)
        # Not created yet: export_site makes it.
        cls.dest = cls.tmp / "site"
        serve.export_site(cls.dest)

    def test_exports_exactly_what_the_server_serves(self):
        self.assertEqual(exported_files(self.dest) - API_FILES, allowed_files())

    def test_copies_match_the_originals_byte_for_byte(self):
        different = [
            rel
            for rel in allowed_files()
            if not filecmp.cmp(REPO_ROOT / rel, self.dest / rel, shallow=False)
        ]
        self.assertEqual(different, [])

    def test_exports_the_app_and_its_data(self):
        for rel in [
            "index.html",
            "manifest.webmanifest",
            "client/dist/app.js",
            "rules/dist/index.js",
            "assets/dist/index.js",
            "HeroAcademySteam/data/database.xml",
            "HeroAcademySteam/data/gameboards.xml",
            "HeroAcademySteam/data/Civ/Human/Fighter/Death01.PuppetAnim",
            "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
            "Payload/itactics.app/BlambotFXProLightBB.ttf",
            "HeroAcademySteam/data/UI/PlayerBanner-iPad.png",
            "HeroAcademySteam/data/UI/PlayerBanner_Color-iPad.png",
            # The unit bio card: its background and its stat icons, and the
            # portraits, one of each of its art's three folders.
            "HeroAcademySteam/data/HelpTooltip_BG-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_PhysDmg-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_MagicDmg-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_PhysDef-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_MagicRes-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_Range-hd.png",
            "HeroAcademySteam/data/UI/TooltipIcon_Movement-hd.png",
            "HeroAcademySteam/data/UI/Avatars/Wizard_v1-hd.jpg",
            # As an avatar, it has its team-colour mask too.
            "HeroAcademySteam/data/UI/Avatars/Wizard_v1_Color-hd.png",
            "HeroAcademySteam/data/AvatarPacks.xml",
            # The three item portraits that are PNGs.
            "HeroAcademySteam/data/UI/Avatars/Avatar_ORC-Typhoon-hd.png",
            "HeroAcademySteam/data/UI/Avatars/Avatar_ORC-Mutton-hd.png",
            "HeroAcademySteam/data/UI/Avatars/Avatar_ORC-SpikeArmor-hd.png",
            # The reinforcements list: its background and its pictures, a
            # team's and a shared one.
            "HeroAcademySteam/data/UI/ReinforcementsBackground-hd.jpg",
            "HeroAcademySteam/data/UI/HUM-RaceStats_Archer-hd.png",
            "HeroAcademySteam/data/UI/RaceStats_Sword-hd.png",
            # Only reachable through the Payload/itactics.app/Puzzles symlink.
            "Payload/itactics.app/Puzzles/challengesCategories.xml",
        ]:
            self.assertTrue((self.dest / rel).is_file(), rel)

    def test_leaves_the_portraits_small_copies_and_other_art_out(self):
        avatars = "HeroAcademySteam/data/UI/Avatars"
        for name in [
            "Wizard_v1.jpg",
            "Wizard_v1_Color.png",
            "Avatar_ORC-Typhoon.png",
            # Beside the item portraits, and no piece's.
            "Avatar_ORC-Bloodrage-hd.png",
            "Avatar_Chest-hd.png",
        ]:
            self.assertTrue((REPO_ROOT / avatars / name).is_file(), name)
            self.assertFalse((self.dest / avatars / name).exists(), name)

    def test_leaves_out_what_the_server_refuses(self):
        # In the repo, so their absence from the export means something.
        for rel in [
            "serve.py",
            "test_serve.py",
            "package.json",
            "README.md",
            "client/src/puppet-loader.ts",
        ]:
            self.assertTrue((REPO_ROOT / rel).is_file(), rel)
            self.assertFalse((self.dest / rel).exists(), rel)
        # Must never be published, whether or not the repo still has them.
        for rel in [
            "re/README.md",
            "iTunesMetadata.plist",
            "IPAToolInfo.plist",
            "Payload/itactics.app/itactics",
        ]:
            self.assertFalse((self.dest / rel).exists(), rel)

    def test_has_a_top_level_404_page(self):
        # Without one, Cloudflare Pages answers every missing file with
        # index.html and a 200 instead of a 404.
        self.assertTrue((self.dest / "404.html").is_file())

    def test_writes_the_endpoints_answers_where_the_client_fetches_them(self):
        self.assertEqual(
            json.loads((self.dest / "api/challenges").read_text()),
            serve.challenge_list(),
        )
        self.assertEqual(
            json.loads((self.dest / "api/textures").read_text()),
            serve.texture_manifest(),
        )

    def test_lists_the_banners_ribbon_as_having_no_hd_twin(self):
        # Already -hd size, without the name: unlisted, the client would ask
        # for a PlayerBanner-iPad-hd.png that isn't there.
        sd_only = serve.texture_manifest()["sdOnly"]
        for name in ["PlayerBanner-iPad.png", "PlayerBanner_Color-iPad.png"]:
            self.assertIn(f"UI/{name}", sd_only)

    def test_server_answers_match_the_exported_files(self):
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            port = server.server_address[1]
            for rel in [
                "api/challenges",
                "api/textures",
                "index.html",
                "Payload/itactics.app/Puzzles/challengesCategories.xml",
            ]:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/{rel}") as r:
                    self.assertEqual(r.read(), (self.dest / rel).read_bytes(), rel)
        finally:
            server.shutdown()
            server.server_close()

    def test_refuses_a_folder_that_isnt_empty(self):
        with tempfile.TemporaryDirectory() as tmp:
            Path(tmp, "old.txt").write_text("left over")
            with self.assertRaises(FileExistsError):
                serve.export_site(Path(tmp))
            self.assertEqual(os.listdir(tmp), ["old.txt"])


class DisplayNamesTest(unittest.TestCase):
    def test_reads_each_puzzles_name_from_the_games_own_string_table(self):
        names = serve.puzzle_display_names()
        self.assertEqual(names["challenge042"], "Clear a Path")
        self.assertEqual(names["puzzle001"], "Deploying")


class CommandLineTest(unittest.TestCase):
    def run_serve(self, *args):
        return subprocess.run(
            [sys.executable, "-B", "serve.py", *args],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            # If --export were ignored, the script would serve forever.
            timeout=120,
        )

    def test_export_writes_the_folder_and_exits(self):
        # An existing, empty folder is accepted.
        with tempfile.TemporaryDirectory() as tmp:
            run = self.run_serve("--export", tmp)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertTrue(Path(tmp, "index.html").is_file())
            self.assertTrue(Path(tmp, "api/textures").is_file())

    def test_export_fails_the_build_on_a_folder_that_isnt_empty(self):
        with tempfile.TemporaryDirectory() as tmp:
            Path(tmp, "old.txt").write_text("left over")
            run = self.run_serve("--export", tmp)
            self.assertNotEqual(run.returncode, 0)
            self.assertIn("isn't empty", run.stderr)

    def test_an_export_inside_a_served_folder_doesnt_copy_itself(self):
        # All of client/dist/ is served, so if export_site walked into dest
        # it would copy the export into itself until the timeout - run as a
        # subprocess so that fails here rather than hanging the run.
        dest = Path(tempfile.mkdtemp(dir=REPO_ROOT / "client/dist"))
        self.addCleanup(shutil.rmtree, dest)
        run = self.run_serve("--export", str(dest))
        self.assertEqual(run.returncode, 0, run.stderr)
        self.assertTrue((dest / "index.html").is_file())
        self.assertFalse((dest / dest.relative_to(REPO_ROOT)).exists())

    def test_serving_still_ignores_other_arguments(self):
        # Serving has never read its arguments (the port comes from PORT), so
        # a start command passing the docstring's old [port] [--lan] must
        # still serve rather than stop on an argparse error.
        server = subprocess.Popen(
            [sys.executable, "-B", "-u", "serve.py", "8420", "--lan"],
            cwd=REPO_ROOT,
            env=dict(os.environ, PORT="0"),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        try:
            line = server.stdout.readline()
        finally:
            server.terminate()
            server.communicate(timeout=10)
        self.assertTrue(line.startswith("Serving the app at"), line)

    def test_redirect_to_turns_the_server_into_a_redirect(self):
        port = free_port()
        server = subprocess.Popen(
            [sys.executable, "-B", "-u", "serve.py"],
            cwd=REPO_ROOT,
            env=dict(os.environ, PORT=str(port), REDIRECT_TO="https://example.pages.dev"),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        try:
            # Printed once it's listening.
            self.assertTrue(server.stdout.readline().startswith("Serving the app at"))
            self.assertEqual(
                server.stdout.readline().strip(),
                "Redirecting every request to https://example.pages.dev",
            )
            self.assertEqual(
                request(port, "/index.html?screen=board&id=challenge082"),
                (302, "https://example.pages.dev/index.html?screen=board&id=challenge082"),
            )
        finally:
            server.terminate()
            server.communicate(timeout=10)

    def test_redirect_to_without_https_refuses_to_start(self):
        # A bare host would redirect to a path on this same server, forever.
        run = subprocess.run(
            [sys.executable, "-B", "serve.py"],
            cwd=REPO_ROOT,
            env=dict(os.environ, PORT=str(free_port()), REDIRECT_TO="heroacademyreborn.pages.dev"),
            capture_output=True,
            text=True,
            timeout=30,
        )
        self.assertNotEqual(run.returncode, 0)
        self.assertIn("REDIRECT_TO must be a full address", run.stderr)


class RepoTest(unittest.TestCase):
    def test_the_pages_build_folder_is_git_ignored(self):
        lines = (REPO_ROOT / ".gitignore").read_text().splitlines()
        self.assertIn("site/", lines)


if __name__ == "__main__":
    unittest.main()
