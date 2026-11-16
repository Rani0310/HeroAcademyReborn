import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  CIVS_FILE,
  GAMEBOARDS_FILE,
  SETTINGS_FILE,
  readGameData,
} from "../game-data.js";

describe("readGameData", () => {
  let root: string;

  before(async () => {
    root = await mkdtemp(join(tmpdir(), "game-data-"));
  });

  after(async () => {
    await rm(root, { recursive: true, force: true });
  });

  const SETTINGS = `<settings>
       <!-- <tileRackWidth>9</tileRackWidth> -->
       <tileRackWidth>5</tileRackWidth>
     </settings>`;

  /** A repo root holding just these three files. */
  async function repoWith(
    civs: string,
    gameboards: string,
    settings = SETTINGS,
  ): Promise<URL> {
    const dir = await mkdtemp(join(root, "repo-"));
    for (const [file, text] of [
      [CIVS_FILE, civs],
      [GAMEBOARDS_FILE, gameboards],
      [SETTINGS_FILE, settings],
    ]) {
      await mkdir(join(dir, file, ".."), { recursive: true });
      await writeFile(join(dir, file), text);
    }
    return pathToFileURL(`${dir}/`);
  }

  it("reads the repo's own copy of the original's data", async () => {
    const { decks, ...rest } = await readGameData();
    assert.deepEqual(rest, {
      teams: ["humans", "darkelves", "dwarves", "orcs", "tf2a", "shaolin"],
      rackSize: 6,
      boards: 7,
    });
    // Every team has a deck; the Council's is the 28 tiles the original deals from.
    assert.deepEqual([...decks.keys()], rest.teams);
    const humans = decks.get("humans")!;
    assert.equal(humans.length, 28);
    assert.deepEqual(humans.slice(0, 7), [
      "knight",
      "knight",
      "knight",
      "archer",
      "archer",
      "archer",
      "wizard",
    ]);
    for (const deck of decks.values()) assert.ok(deck.length > 6);
  });

  it("takes every team and board in order, leaving out commented-out ones", async () => {
    const repo = await repoWith(
      `<civs>
         <civ name="humans" ID="0">
           <tileAllocation>
             <tile name="knight">2</tile>
             <!-- <tile name="dragon">9</tile> -->
             <tile  name="ninja" >1</tile>
             <tile name="ghost">0</tile>
           </tileAllocation>
         </civ>
         <!-- <civ name="pirates" ID="9"/> -->
         <civ  name="orcs" ID="3"/>
         <civ name="elves" ID="4"><backgroundR>1</backgroundR></civ>
         <civ name="dwarves" ID="5">
           <tileAllocation><tile name="gunner">1</tile></tileAllocation>
         </civ>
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
    const { decks, ...rest } = await readGameData(repo);
    assert.deepEqual(rest, {
      teams: ["humans", "orcs", "elves", "dwarves"],
      // The file's own, not the commented-out one.
      rackSize: 5,
      boards: 2,
    });
    // Each team's deck is its own tileAllocation, a tile per count; a team
    // with none has an empty deck.
    assert.deepEqual(
      [...decks],
      [
        ["humans", ["knight", "knight", "ninja"]],
        ["orcs", []],
        ["elves", []],
        ["dwarves", ["gunner"]],
      ],
    );
  });

  it("refuses a settings.xml with no rack width", async () => {
    const repo = await repoWith("<civs/>", "<gameboards/>", "<settings/>");
    await assert.rejects(readGameData(repo), {
      message: "HeroAcademySteam/data/settings.xml has no <tileRackWidth>.",
    });
  });

  it("refuses a repo without the files, so a broken deploy stops at startup", async () => {
    const empty = pathToFileURL(`${await mkdtemp(join(root, "empty-"))}/`);
    await assert.rejects(readGameData(empty), { code: "ENOENT" });
  });
});
