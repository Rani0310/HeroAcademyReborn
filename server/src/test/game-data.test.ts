import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CIVS_FILE, GAMEBOARDS_FILE, readGameData } from "../game-data.js";

describe("readGameData", () => {
  let root: string;

  before(async () => {
    root = await mkdtemp(join(tmpdir(), "game-data-"));
  });

  after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  /** A repo root holding just these two files. */
  async function repoWith(civs: string, gameboards: string): Promise<URL> {
    const dir = await mkdtemp(join(root, "repo-"));
    for (const [file, text] of [
      [CIVS_FILE, civs],
      [GAMEBOARDS_FILE, gameboards],
    ]) {
      await mkdir(join(dir, file, ".."), { recursive: true });
      await writeFile(join(dir, file), text);
    }
    return pathToFileURL(`${dir}/`);
  }

  it("reads the repo's own copy of the original's data", async () => {
    assert.deepEqual(await readGameData(), {
      teams: ["humans", "darkelves", "dwarves", "orcs", "tf2a", "shaolin"],
      boards: 7,
    });
  });

  it("takes every team and board in order, leaving out commented-out ones", async () => {
    const repo = await repoWith(
      `<civs>
         <civ name="humans" ID="0"><deck/></civ>
         <!-- <civ name="pirates" ID="9"/> -->
         <civ  name="orcs" ID="3"/>
       </civs>`,
      `<gameboards>
         <board><Art>A.pvr</Art></board>
         <!--
         <board><Art>Old.pvr</Art></board>
         -->
         <board id="b"><Art>B.pvr</Art></board>
         <boardgame/>
       </gameboards>`,
    );
    assert.deepEqual(await readGameData(repo), {
      teams: ["humans", "orcs"],
      boards: 2,
    });
  });

  it("refuses a repo without the files, so a broken deploy stops at startup", async () => {
    const empty = pathToFileURL(`${await mkdtemp(join(root, "empty-"))}/`);
    await assert.rejects(readGameData(empty), { code: "ENOENT" });
  });
});
