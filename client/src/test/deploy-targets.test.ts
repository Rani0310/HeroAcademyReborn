import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import { createUnit } from "@heroacademy/rules";
import type { GameState, Unit, UnitStats } from "@heroacademy/rules";
import {
  canPlayItemOn,
  itemTargetTiles,
  itemTargetAt,
  unitDeployTiles,
} from "../deploy-targets.js";
import type { PowerupInfo } from "../types.js";

/** Just the unit-type flags these rules read, on top of a 1000-HP body. */
function stats(over: Partial<UnitStats> = {}): UnitStats {
  return {
    hitpoints: 1000,
    victoryUnit: false,
    notKnockbackable: false,
    notHealable: false,
    autoKnockback: false,
    aura: null,
    notEquippable: false,
    ignoresEquipClassRestrictions: false,
    ...over,
  } as UnitStats;
}

function item(over: Partial<PowerupInfo> = {}): PowerupInfo {
  return {
    kind: "gear",
    itemClass: "",
    deployTarget: "unit",
    deployRelation: "ally",
    deployTargetState: "alive",
    deployDamaged: false,
    deployCrystals: false,
    helperIcon: null,
    overrideEquippable: false,
    equipsOverExisting: false,
    heal: null,
    consumedOnUse: false,
    destroysGearClass: null,
    buff: null,
    power: 0,
    aoeRadius: 0,
    damageType: "physical",
    equipCategory: null,
    equipAnim: null,
    deployEffect: null,
    deploySound: null,
    selectSound: null,
    pickUpSound: null,
    ...over,
  } as PowerupInfo;
}

const WEAPON = item({ equipCategory: "weapon" });
const POWERUPS = new Map<string, PowerupInfo>([
  ["weapon", WEAPON],
  ["tf2-gun", item({ equipCategory: "weapon" })],
  ["scroll", item({ kind: "buff", equipCategory: "Scroll" })],
]);

function game(units: Unit[]): GameState {
  return {
    board: { width: 9, height: 5 },
    units,
  } as unknown as GameState;
}

function knockOut(unit: Unit): Unit {
  unit.hp = 0;
  unit.knockedOut = true;
  return unit;
}

function carrying(unit: Unit, ...names: string[]): Unit {
  for (const name of names) {
    unit.buffs.push({
      spec: {
        name,
        aura: "",
        effects: [],
        consume: "never",
        consumesAllOthers: false,
        unequipWithOngoingEnd: false,
        onePerCasterPerUnit: false,
        onePerCaster: false,
        diesWithCaster: false,
        overrideEquippable: false,
        sprouts: null,
        commands: false,
        hides: false,
      },
      sourceUnitId: unit.id,
    });
  }
  return unit;
}

const can = (unit: Unit, name: string, it: PowerupInfo) =>
  canPlayItemOn(unit, name, it, 0, POWERUPS);

test("itemTargetTiles: a spell cast on the board can go on every tile; a deploy-zone item on none of them", () => {
  const inferno = item({ kind: "power", deployTarget: "gameBoard" });
  equal(itemTargetTiles(game([]), "inferno", inferno, 0, POWERUPS).size, 45);
  const zoned = item({ deployTarget: "deployZone" });
  equal(itemTargetTiles(game([]), "x", zoned, 0, POWERUPS).size, 0);
});

test("canPlayItemOn: the Pulverizer - a standing enemy unit or crystal, not an ally or a body", () => {
  const shatter = item({
    kind: "power",
    deployRelation: "enemy",
    deployCrystals: true,
  });
  ok(can(createUnit("e", stats(), 1, 0, 0), "shatter", shatter));
  ok(
    can(
      createUnit("c", stats({ victoryUnit: true }), 1, 0, 0),
      "shatter",
      shatter,
    ),
  );
  ok(!can(createUnit("a", stats(), 0, 0, 0), "shatter", shatter));
  ok(!can(knockOut(createUnit("k", stats(), 1, 0, 0)), "shatter", shatter));

  // Without victoryUnit="true" a crystal is off limits.
  const plain = item({ kind: "power", deployRelation: "enemy" });
  ok(!can(createUnit("c", stats({ victoryUnit: true }), 1, 0, 0), "p", plain));
});

test("canPlayItemOn: a power that needs a knocked-out ally (the TF2 respawn token), or either state", () => {
  const token = item({
    kind: "power",
    deployRelation: "ally",
    deployTargetState: "dead",
  });
  ok(can(knockOut(createUnit("a", stats(), 0, 0, 0)), "t", token));
  ok(!can(createUnit("a", stats(), 0, 0, 0), "t", token));
  ok(!can(knockOut(createUnit("e", stats(), 1, 0, 0)), "t", token));

  const either = item({
    kind: "power",
    deployRelation: null,
    deployTargetState: "any",
  });
  ok(can(knockOut(createUnit("a", stats(), 1, 0, 0)), "t", either));
  ok(can(createUnit("a", stats(), 0, 0, 0), "t", either));
});

test("canPlayItemOn: gear goes on your own equippable, standing units", () => {
  ok(can(createUnit("a", stats(), 0, 0, 0), "weapon", WEAPON));
  ok(!can(createUnit("e", stats(), 1, 0, 0), "weapon", WEAPON));
  ok(
    !can(
      createUnit("c", stats({ notEquippable: true }), 0, 0, 0),
      "weapon",
      WEAPON,
    ),
  );
  ok(!can(knockOut(createUnit("k", stats(), 0, 0, 0)), "weapon", WEAPON));

  // An item that overrides the equippable flag can go on a crystal.
  const shield = item({ kind: "buff", overrideEquippable: true });
  ok(
    can(
      createUnit("c", stats({ notEquippable: true }), 0, 0, 0),
      "shield",
      shield,
    ),
  );
});

test("canPlayItemOn: one of each item, and one piece of gear per category", () => {
  ok(
    !can(
      carrying(createUnit("a", stats(), 0, 0, 0), "weapon"),
      "weapon",
      WEAPON,
    ),
  );
  // tf2-gun is gear in the same "weapon" category.
  ok(
    !can(
      carrying(createUnit("a", stats(), 0, 0, 0), "tf2-gun"),
      "weapon",
      WEAPON,
    ),
  );
  // A buff that happens to be carried doesn't clash with gear's category.
  ok(
    can(
      carrying(createUnit("a", stats(), 0, 0, 0), "scroll", "weakenBuff"),
      "weapon",
      WEAPON,
    ),
  );

  // The chieftain and the Shaolin can double up a category - but not the same item.
  const monk = stats({ ignoresEquipClassRestrictions: true });
  ok(
    can(carrying(createUnit("m", monk, 0, 0, 0), "tf2-gun"), "weapon", WEAPON),
  );
  ok(
    !can(carrying(createUnit("m", monk, 0, 0, 0), "weapon"), "weapon", WEAPON),
  );

  // A buff only clashes with itself; ReplaceEquip/MultiEquip lift even that.
  const scroll = POWERUPS.get("scroll")!;
  ok(
    !can(
      carrying(createUnit("a", stats(), 0, 0, 0), "scroll"),
      "scroll",
      scroll,
    ),
  );
  ok(
    can(
      carrying(createUnit("a", stats(), 0, 0, 0), "weapon"),
      "scroll",
      scroll,
    ),
  );
  const beer = item({ kind: "buff", equipsOverExisting: true });
  ok(can(carrying(createUnit("a", stats(), 0, 0, 0), "beer"), "beer", beer));
});

test("canPlayItemOn: the potion - a hurt or knocked-out ally, never one at full HP", () => {
  const potion = item({
    kind: "buff",
    deployDamaged: true,
    heal: { amount: 1000, reviveFraction: 0.1 },
  });
  ok(!can(createUnit("full", stats(), 0, 0, 0), "potion", potion));
  ok(can(createUnit("hurt", stats(), 0, 0, 0, 0.5), "potion", potion));
  ok(can(knockOut(createUnit("down", stats(), 0, 0, 0)), "potion", potion));

  // An ally at its type's HP, but under the max its gear gives, is hurt.
  const geared = createUnit("geared", stats(), 0, 0, 0);
  geared.buffs.push({
    spec: {
      name: "helm",
      effects: [
        {
          kind: "modifyStat",
          stat: "maxHitpoints",
          mode: "multiply",
          value: 1.1,
        },
      ],
    } as Unit["buffs"][number]["spec"],
    sourceUnitId: geared.id,
  });
  ok(can(geared, "potion", potion));

  // A heal that can't revive leaves the knocked-out alone.
  const meat = item({ kind: "buff", heal: { amount: 700, reviveFraction: 0 } });
  ok(!can(knockOut(createUnit("down", stats(), 0, 0, 0)), "meat", meat));
});

test("canPlayItemOn: an enemy buff (TF2 jarate) goes on the other side only", () => {
  const jarate = item({ kind: "buff", deployRelation: "enemy" });
  ok(can(createUnit("e", stats(), 1, 0, 0), "jarate", jarate));
  ok(!can(createUnit("a", stats(), 0, 0, 0), "jarate", jarate));
  const anySide = item({ kind: "buff", deployRelation: null });
  ok(can(createUnit("a", stats(), 1, 0, 0), "x", anySide));
});

test("itemTargetTiles / itemTargetAt: the tiles of the units it can go on, a standing unit before a body", () => {
  const hurt = createUnit("hurt", stats(), 0, 2, 1, 0.5);
  const body = knockOut(createUnit("body", stats(), 0, 4, 1));
  const full = createUnit("full", stats(), 0, 6, 1);
  const standingOnBody = createUnit("top", stats(), 0, 4, 1, 0.5);
  const state = game([hurt, body, full, standingOnBody]);
  const potion = item({
    kind: "buff",
    deployDamaged: true,
    heal: { amount: 1000, reviveFraction: 0.1 },
  });

  deepEqual([...itemTargetTiles(state, "potion", potion, 0, POWERUPS)].sort(), [
    "2,1",
    "4,1",
  ]);
  equal(
    itemTargetAt(state, 4, 1, "potion", potion, 0, POWERUPS),
    standingOnBody,
  );
  equal(itemTargetAt(game([body]), 4, 1, "potion", potion, 0, POWERUPS), body);
  equal(itemTargetAt(state, 6, 1, "potion", potion, 0, POWERUPS), null);
});

// --- unitDeployTiles -----------------------------------------------------

const ZONE = [
  { x: 0, y: 1, player: 0 },
  { x: 0, y: 3, player: 0 },
  { x: -1, y: 2, player: 0 }, // off the board
  { x: 8, y: 1, player: 1 },
  { x: 8, y: 3, player: 1 },
];

test("unitDeployTiles: the free tiles of your own deploy zone, a body's included", () => {
  const blocker = createUnit("knight", stats(), 0, 0, 1);
  const body = knockOut(createUnit("knight", stats(), 1, 0, 3));
  deepEqual(
    [...unitDeployTiles(game([blocker, body]), 0, ZONE, false)],
    ["0,3"],
  );
});

test("unitDeployTiles: a standing phantom, either side's, doesn't block a tile - but opens none that isn't yours to deploy on", () => {
  const phantom = (player: number, x: number, y: number) =>
    createUnit("phantom", stats({ canBeDeployedTo: true }), player, x, y);
  const state = game([
    phantom(1, 0, 1),
    phantom(0, 0, 3),
    phantom(0, 8, 1),
    phantom(1, 4, 2),
  ]);
  // The wraith too: a phantom is no body for it to rise out of.
  for (const ontoBodies of [false, true]) {
    deepEqual([...unitDeployTiles(state, 0, ZONE, ontoBodies)].sort(), [
      "0,1",
      "0,3",
    ]);
  }
  const onBoard = unitDeployTiles(state, 0, ZONE, true, true);
  ok(onBoard.has("4,2"), "a bamboo lands on one in the open");
  ok(!onBoard.has("0,1"), "but not in a zone");
});

test("unitDeployTiles: a board-wide unit goes on any free tile in neither zone, and on bodies - its own zone's included, the enemy's not", () => {
  const ally = createUnit("archer", stats(), 0, 4, 2);
  const enemy = createUnit("knight", stats(), 1, 6, 0);
  const inTheOpen = knockOut(createUnit("knight", stats(), 1, 5, 4));
  const inOurZone = knockOut(createUnit("knight", stats(), 1, 0, 3));
  const inTheirZone = knockOut(createUnit("knight", stats(), 1, 8, 3));
  const crystal = knockOut(
    createUnit("crystal", stats({ victoryUnit: true }), 1, 7, 4),
  );
  const tiles = unitDeployTiles(
    game([ally, enemy, inTheOpen, inOurZone, inTheirZone, crystal]),
    0,
    ZONE,
    true,
    true,
  );
  // 45 tiles, less the 4 on the board in a zone and the 2 stood on, with
  // the body in our zone back: a body's tile counts as free.
  equal(tiles.size, 45 - 4 - 2 + 1);
  for (const open of ["3,3", "5,4", "7,4", "0,3"]) ok(tiles.has(open), open);
  for (const shut of ["4,2", "6,0", "0,1", "8,1", "8,3"]) {
    ok(!tiles.has(shut), shut);
  }
});

test("unitDeployTiles: one that rises out of a unit (the Elder Oak, out of a Sapling) goes on its own side's anywhere outside the enemy's zone, and on no one else's", () => {
  const sapling = (player: number, x: number, y: number) =>
    createUnit("sapling", stats(), player, x, y);
  const state = game([
    sapling(0, 4, 2),
    sapling(0, 0, 1),
    sapling(0, 8, 1),
    sapling(1, 5, 2),
    createUnit("knight", stats(), 0, 6, 2),
  ]);
  const tiles = (ontoType?: string) =>
    [...unitDeployTiles(state, 0, ZONE, false, false, ontoType)].sort();
  deepEqual(tiles("sapling"), ["0,1", "0,3", "4,2"]);
  deepEqual(tiles(), ["0,3"], "to anyone else a Sapling is in the way");
});

test("unitDeployTiles: a wraith also goes on any body outside the enemy's zone, not a crystal's", () => {
  const ally = knockOut(createUnit("archer", stats(), 0, 4, 2));
  const enemy = knockOut(createUnit("knight", stats(), 1, 6, 0));
  const inTheirZone = knockOut(createUnit("knight", stats(), 1, 8, 1));
  const crystal = knockOut(
    createUnit("crystal", stats({ victoryUnit: true }), 1, 7, 4),
  );
  const underfoot = knockOut(createUnit("knight", stats(), 1, 3, 3));
  const standing = createUnit("knight", stats(), 1, 3, 3);
  const state = game([ally, enemy, inTheirZone, crystal, underfoot, standing]);

  deepEqual([...unitDeployTiles(state, 0, ZONE, true)].sort(), [
    "0,1",
    "0,3",
    "4,2",
    "6,0",
  ]);
  deepEqual([...unitDeployTiles(state, 0, ZONE, false)].sort(), ["0,1", "0,3"]);
});

test("unitDeployTiles: the Buried Drum goes only within its range of its own side's standing Drummer", () => {
  const drummer = (player: number, x: number, y: number) =>
    createUnit("drummer", stats(), player, x, y);
  const near = { typeName: "drummer", range: 1 };
  const drumTiles = (...units: Unit[]) =>
    [...unitDeployTiles(game(units), 0, ZONE, false, true, null, near)].sort();
  deepEqual(drumTiles(drummer(0, 4, 2)), ["3,2", "4,1", "4,3", "5,2"]);
  deepEqual(drumTiles(drummer(1, 4, 2)), [], "not the enemy's");
  deepEqual(drumTiles(knockOut(drummer(0, 4, 2))), [], "nor a fallen one");
  deepEqual(drumTiles(createUnit("knight", stats(), 0, 4, 2)), []);
});
