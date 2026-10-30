"""Tests for serve.py: its allowlist gate under attack, and --export, the
folder Cloudflare Pages builds from.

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
import subprocess
import sys
import tempfile
import threading
import unittest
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


class ServingTest(unittest.TestCase):
    """The live server's gate, attacked with the usual tricks. Every blocked
    path below leads to a file or folder that exists in the repo, so its 404
    comes from the gate, not from a missing file."""

    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)

    def status(self, path, method="GET"):
        # http.client sends the path exactly as written - it doesn't resolve
        # ".." or decode %xx the way a browser or curl would.
        conn = http.client.HTTPConnection("127.0.0.1", self.server.server_address[1])
        try:
            conn.request(method, path)
            response = conn.getresponse()
            response.read()
            return response.status
        finally:
            conn.close()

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
            "HeroAcademySteam/data/Civ/Human/Fighter/Death01.PuppetAnim",
            "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
            # Only reachable through the Payload/itactics.app/Puzzles symlink.
            "Payload/itactics.app/Puzzles/challengesCategories.xml",
        ]:
            self.assertTrue((self.dest / rel).is_file(), rel)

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


class RepoTest(unittest.TestCase):
    def test_the_pages_build_folder_is_git_ignored(self):
        lines = (REPO_ROOT / ".gitignore").read_text().splitlines()
        self.assertIn("site/", lines)


if __name__ == "__main__":
    unittest.main()
