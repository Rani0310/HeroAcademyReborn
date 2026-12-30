import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  CIVS_FILE,
  DATABASE_FILE,
  GAMEBOARDS_FILE,
  PLAYER_COLORS_FILE,
  AVATAR_PACKS_FILE,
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

  const DATABASE = `<database>
       <entity name="knight"><MaxHP>1000</MaxHP><KeepsPlayerInGame/></entity>
       <entity  name="Crystal" ><VictoryUnit /><Inanimate/></entity>
       <!-- <entity name="ghost"><KeepsPlayerInGame/></entity> -->
       <entity name="potion"><Type> gear </Type><Consumable/></entity>
       <entity name="bamboo"><Type>unit</Type></entity>
     </database>`;

  const PLAYER_COLORS = `<PlayerColors>
       <home>
         <color name="Blue" red="45" green="130" blue="200"/>
         <!-- <color name="Gold" red="1" green="2" blue="3"/> -->
         <color  name="Cyan" red="0" green="225" blue="200"/>
       </home>
       <away><color name="Red" red="234" green="50" blue="50"/></away>
       <SKU>HA_UNIFORM_COLORS</SKU>
     </PlayerColors>`;

  const AVATAR_PACKS = `<AvatarPacks>
       <AvatarPack>
         <icon>UI/Avatars/Knight_v0.jpg</icon>
         <avatar>Knight_v0.jpg</avatar>
         <!-- <avatar>Knight_v9.jpg</avatar> -->
       </AvatarPack>
       <AvatarPack><avatar> Wraith_v1.jpg </avatar><HideUntilOwned/></AvatarPack>
     </AvatarPacks>`;

  /** A repo root holding just these six files. */
  async function repoWith(
    civs: string,
    gameboards: string,
    settings = SETTINGS,
    database = DATABASE,
    playerColors = PLAYER_COLORS,
  ): Promise<URL> {
    const dir = await mkdtemp(join(root, "repo-"));
    for (const [file, text] of [
      [CIVS_FILE, civs],
      [GAMEBOARDS_FILE, gameboards],
      [SETTINGS_FILE, settings],
      [DATABASE_FILE, database],
      [PLAYER_COLORS_FILE, playerColors],
      [AVATAR_PACKS_FILE, AVATAR_PACKS],
    ]) {
      await mkdir(join(dir, file, ".."), { recursive: true });
      await writeFile(join(dir, file), text);
    }
    return pathToFileURL(`${dir}/`);
  }

  it("reads the repo's own copy of the original's data", async () => {
    const { decks, keepsPlayerInGame, victoryUnits, units, avatars, ...rest } =
      await readGameData();
    assert.deepEqual(rest, {
      teams: [
        "humans",
        "darkelves",
        "dwarves",
        "orcs",
        "tf2a",
        "shaolin",
        "shardbound",
        "wildwood",
        "sunscour",
      ],
      rackSize: 6,
      boards: 7,
      useVictoryHealthPool: true,
      initialUnitWeighting: 3,
      colors: {
        home: ["Blue", "Purple", "Magenta", "Cyan", "Black"],
        away: ["Red", "Green", "Yellow", "Orange", "White"],
      },
    });
    // Every pack's avatars, free or once for sale: 18 for each team but the
    // Team Fortress one's, which are a pair of nines - and the Shardbound,
    // the Wildwood and the Sunscour, the remake's own, who have none.
    assert.equal(avatars.size, 108);
    for (const avatar of ["Knight_v0.jpg", "Priestess_v1.jpg", "Spy_v1.jpg"])
      assert.ok(avatars.has(avatar), avatar);
    // In no pack, though the art's there.
    assert.ok(!avatars.has("Knight_v2.jpg"));
    // The units an opening rack is forced to hold: every hero, the bamboo,
    // the spire, the Buried Drum, and the Sapling and the Wyrm (which the
    // deal itself leaves out), but no gear, buff or power.
    assert.equal(units.size, 63);
    for (const unit of ["knight", "tf2a-spy", "bamboo", "sb-spire", "ww-elder"])
      assert.ok(units.has(unit), unit);
    assert.ok(units.has("ww-sapling"));
    for (const other of ["potion", "sword", "inferno"])
      assert.ok(!units.has(other), other);
    // Every hero keeps its side in - each deck's units among them - and
    // the crystals are the victory units.
    assert.equal(keepsPlayerInGame.size, 51);
    for (const hero of ["knight", "wraith", "tf2a-spy", "sb-guard", "ww-elder"])
      assert.ok(keepsPlayerInGame.has(hero), hero);
    for (const other of ["potion", "MediumCrystal", "bamboo", "ww-sapling"])
      assert.ok(!keepsPlayerInGame.has(other), other);
    assert.deepEqual(
      [...victoryUnits],
      ["Crystal", "MediumCrystal", "SmallCrystal", "SpikyMediumCrystal"],
    );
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
    const { decks, keepsPlayerInGame, victoryUnits, units, avatars, ...rest } =
      await readGameData(repo);
    assert.deepEqual(rest, {
      teams: ["humans", "orcs", "elves", "dwarves"],
      // The file's own, not the commented-out one.
      rackSize: 5,
      boards: 2,
      // Not said: on, as the original takes it.
      useVictoryHealthPool: true,
      // Not said: 3, as the original takes it.
      initialUnitWeighting: 3,
      // Each side's colours in order, leaving out commented-out ones.
      colors: { home: ["Blue", "Cyan"], away: ["Red"] },
    });
    assert.deepEqual([...avatars], ["Knight_v0.jpg", "Wraith_v1.jpg"]);
    // Each entity by its flags, leaving out commented-out ones.
    assert.deepEqual([...keepsPlayerInGame], ["knight"]);
    assert.deepEqual([...victoryUnits], ["Crystal"]);
    // A unit by its <Type>, or by having none.
    assert.deepEqual([...units], ["knight", "Crystal", "bamboo"]);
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

  it("reads useVictoryHealthPool as settings.xml says it: off only for false", async () => {
    const pool = async (value: string) =>
      (
        await readGameData(
          await repoWith(
            "<civs/>",
            "<gameboards/>",
            `<settings><tileRackWidth>6</tileRackWidth>
               <useVictoryHealthPool> ${value} </useVictoryHealthPool></settings>`,
          ),
        )
      ).useVictoryHealthPool;
    assert.equal(await pool("false"), false);
    assert.equal(await pool("true"), true);
    assert.equal(await pool(""), true);
  });

  it("reads initialUnitWeighting as settings.xml says it", async () => {
    const { initialUnitWeighting } = await readGameData(
      await repoWith(
        "<civs/>",
        "<gameboards/>",
        `<settings><tileRackWidth>6</tileRackWidth>
           <initialUnitWeighting> 2 </initialUnitWeighting></settings>`,
      ),
    );
    assert.equal(initialUnitWeighting, 2);
  });

  it("reads a PlayerColors.xml with a side missing as having no colours there", async () => {
    const { colors } = await readGameData(
      await repoWith(
        "<civs/>",
        "<gameboards/>",
        undefined,
        undefined,
        `<PlayerColors><home><color name="Blue"/></home></PlayerColors>`,
      ),
    );
    assert.deepEqual(colors, { home: ["Blue"], away: [] });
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
