import { describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ART, ART_PATH, createArt, REPO_ROOT } from "../art.js";

/** Fetches `path` from a throwaway server that answers with `handle`. */
async function get(handle: ReturnType<typeof createArt>, path: string) {
  const server = createServer(
    (request, response) => void handle(request.url!, response),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    return { response, bytes: Buffer.from(await response.arrayBuffer()) };
  } finally {
    server.close();
  }
}

describe("art", () => {
  it("is the original's account welcome-page art, its two fonts and cursor", () => {
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(ART).map(([name, { file }]) => [name, file]),
      ),
      {
        "UIBackground-hd.jpg": "HeroAcademySteam/data/UI/UIBackground-hd.jpg",
        "HeaderBar-hd.png": "HeroAcademySteam/data/UI/HeaderBar-hd.png",
        "HeaderSiderBar-hd.png":
          "HeroAcademySteam/data/UI/HeaderSiderBar-hd.png",
        "WelcomePage_AccountButton-Up.png":
          "HeroAcademySteam/data/UI/WelcomePage_AccountButton-Up.png",
        "WelcomePage_AccountButton-Dn.png":
          "HeroAcademySteam/data/UI/WelcomePage_AccountButton-Dn.png",
        "Cursor.png": "HeroAcademySteam/data/Extracted/Cursor.png",
        "BlambotFXProHeavyLowerCapsBB.ttf":
          "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
        "BlambotFXProLightBB.ttf":
          "Payload/itactics.app/BlambotFXProLightBB.ttf",
      },
    );
  });

  it("reads from the repo's root, where the deploy has the original game's files", async () => {
    const { workspaces } = JSON.parse(
      await readFile(new URL("package.json", REPO_ROOT), "utf8"),
    );
    assert.ok(workspaces.includes("server"));
  });

  it("serves each file byte for byte, with its type, cached for a day", async () => {
    const handle = createArt();
    for (const [name, { file, type }] of Object.entries(ART)) {
      const { response, bytes } = await get(handle, `${ART_PATH}${name}`);
      assert.equal(response.status, 200, name);
      assert.equal(response.headers.get("content-type"), type, name);
      assert.equal(
        response.headers.get("cache-control"),
        "public, max-age=86400",
      );
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.deepEqual(bytes, await readFile(new URL(file, REPO_ROOT)), name);
    }
  });

  it("gives the right type for each kind of file", () => {
    for (const { file, type } of Object.values(ART)) {
      const extension = file.slice(file.lastIndexOf(".") + 1);
      assert.equal(
        type,
        { jpg: "image/jpeg", png: "image/png", ttf: "font/ttf" }[extension],
        file,
      );
    }
  });

  it("serves nothing that isn't on the list, however it's asked for, and never goes looking", async () => {
    // A name that isn't listed never even reaches the disk: a lookup that
    // tried, say, "toString" would fail to find a file and log it.
    const logged = mock.method(console, "error", () => {});
    const handle = createArt();
    for (const name of [
      "nope.png",
      "../package.json",
      "..%2Fpackage.json",
      "%2e%2e/server/.env",
      "UI/HeaderBar-hd.png",
      "HeaderBar-hd.png?v=2",
      "HeaderBar-hd%2Epng",
      "toString",
      "__proto__",
      "constructor",
      "",
    ]) {
      const { response } = await get(handle, `${ART_PATH}${name}`);
      assert.equal(response.status, 404, name);
    }
    assert.equal(logged.mock.callCount(), 0);
    logged.mock.restore();
  });

  it("reads each file once, then keeps it", async () => {
    const root = await mkdtemp(join(tmpdir(), "hero-academy-art-"));
    const file = join(root, ART["Cursor.png"].file);
    await mkdir(join(file, ".."), { recursive: true });
    await writeFile(file, "a cursor");
    const handle = createArt(pathToFileURL(`${root}/`));

    assert.equal(
      (await get(handle, `${ART_PATH}Cursor.png`)).bytes.toString(),
      "a cursor",
    );
    await rm(root, { recursive: true });
    const again = await get(handle, `${ART_PATH}Cursor.png`);
    assert.equal(again.response.status, 200);
    assert.equal(again.bytes.toString(), "a cursor");
  });

  it("answers 404, and logs it, when a listed file is missing from the deploy", async () => {
    const root = await mkdtemp(join(tmpdir(), "hero-academy-art-"));
    const logged = mock.method(console, "error", () => {});
    try {
      const { response } = await get(
        createArt(pathToFileURL(`${root}/`)),
        `${ART_PATH}HeaderBar-hd.png`,
      );
      assert.equal(response.status, 404);
      assert.equal(
        logged.mock.calls[0].arguments[0],
        "Art missing from the deploy: HeroAcademySteam/data/UI/HeaderBar-hd.png",
      );
    } finally {
      logged.mock.restore();
      await rm(root, { recursive: true });
    }
  });
});
