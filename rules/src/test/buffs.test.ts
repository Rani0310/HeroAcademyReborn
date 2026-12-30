import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import {
  effectiveStat,
  aurasOn,
  barrierCharges,
  consumeBuffs,
  consumeMoveBuffs,
  attachTurnEndBuffs,
  unmodifiedPower,
  dropEndOfTurnBuffs,
  attachBuff,
  equipGear,
  crystalDamageBonus,
  assaultSquareCount,
  resonanceBonus,
} from "../buffs.js";
import {
  createUnit,
  unitStats,
  buffSpec,
  gameSettings,
  gameState,
  armorSpec,
  snipeBuff,
} from "./fixtures.js";
import type { BuffSpec, StatKey } from "../types.js";
import type { Unit } from "../state.js";

const withBuffs = (
  stats: Partial<Parameters<typeof unitStats>[0]>,
  specs: BuffSpec[],
) => {
  const unit = createUnit("u", unitStats(stats), 0, 0, 0);
  unit.buffs = specs.map((spec) => ({ spec, sourceUnitId: 999 }));
  return unit;
};

/** effectiveStat against a bare board with no premium squares. */
const eff = (unit: Unit, stat: StatKey) =>
  effectiveStat(gameState([unit]), unit, stat);

test("effectiveStat: no buffs returns the base stat", () => {
  const unit = withBuffs({ power: 250 }, []);
  equal(eff(unit, "power"), 250);
});

test("effectiveStat: buffs apply in the order they were attached", () => {
  const add50 = buffSpec({
    effects: [{ kind: "modifyStat", stat: "defense", mode: "add", value: 50 }],
  });
  const half = buffSpec({
    effects: [
      { kind: "modifyStat", stat: "defense", mode: "multiply", value: 0.5 },
    ],
  });
  equal(eff(withBuffs({ defense: 20 }, [add50, half]), "defense"), 35); // (20 + 50) * 0.5
  equal(eff(withBuffs({ defense: 20 }, [half, add50]), "defense"), 60); // 20 * 0.5 + 50
});

test("effectiveStat: power truncates after every buff, then rounds to the nearest 5", () => {
  const unit = withBuffs({ power: 250 }, [
    buffSpec({
      name: "weapon",
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
      ],
    }),
    buffSpec({
      name: "weakenBuff",
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 0.5 },
      ],
    }),
  ]);
  // 250 * 1.5 = 375, * 0.5 = 187.5 -> 187, -> 185 (not round(187.5) = 188)
  equal(eff(unit, "power"), 185);
});

test("effectiveStat: weaken halves power", () => {
  const unit = withBuffs({ power: 300 }, [
    buffSpec({
      name: "weakenBuff",
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 0.5 },
      ],
    }),
  ]);
  equal(eff(unit, "power"), 150);
});

test("effectiveStat: a debuff can push defense below 0, but not power", () => {
  const unit = withBuffs({ defense: 10, power: 100 }, [
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "add", value: -50 },
        { kind: "modifyStat", stat: "power", mode: "add", value: -500 },
      ],
    }),
  ]);
  equal(eff(unit, "defense"), -40); // takes 40% extra physical damage
  equal(eff(unit, "power"), 0);
});

test("effectiveStat: only effects for the requested stat apply", () => {
  const unit = withBuffs({ power: 200, resist: 10 }, [
    buffSpec({
      effects: [{ kind: "modifyStat", stat: "resist", mode: "add", value: 40 }],
    }),
  ]);
  equal(eff(unit, "power"), 200);
  equal(eff(unit, "resist"), 50);
});

test("effectiveStat: a Power premium square adds its flat <amount> to base power", () => {
  const unit = withBuffs({ power: 200 }, []);
  const state = gameState([unit], {
    premiumTiles: [{ type: "Power", x: 0, y: 0 }],
  });
  equal(effectiveStat(state, unit, "power"), 300); // 200 + 100
});

test("effectiveStat: a Defense/Resist premium square adds its <amount> after buffs", () => {
  const unit = withBuffs({ defense: 100, resist: 50 }, [
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "multiply", value: 0.5 },
      ],
    }),
  ]);
  const state = gameState([unit], {
    premiumTiles: [
      { type: "Defense", x: 0, y: 0 },
      { type: "Resist", x: 0, y: 0 },
    ],
  });
  equal(effectiveStat(state, unit, "defense"), 70); // 100 * 0.5 + 20
  equal(effectiveStat(state, unit, "resist"), 70); // 50 + 20
});

test("effectiveStat: a square the ruleset gives no <amount> adds nothing", () => {
  const unit = withBuffs({ power: 200 }, []);
  const state = gameState([unit], {
    settings: gameSettings({ premiumTileAmounts: {} }),
    premiumTiles: [{ type: "Power", x: 0, y: 0 }],
  });
  equal(effectiveStat(state, unit, "power"), 200);
});

test("effectiveStat: premiumBonus scales what a premium square gives", () => {
  const gunner = createUnit(
    "g",
    unitStats({ power: 300, premiumBonus: 1.2 }),
    0,
    0,
    0,
  );
  const engineer = createUnit(
    "e",
    unitStats({ defense: 0, premiumBonus: 1.4 }),
    0,
    1,
    0,
  );
  const state = gameState([gunner, engineer], {
    premiumTiles: [
      { type: "Power", x: 0, y: 0 },
      { type: "Defense", x: 1, y: 0 },
    ],
  });
  equal(effectiveStat(state, gunner, "power"), 420); // 300 + 100 * 1.2
  equal(effectiveStat(state, engineer, "defense"), 28); // 20 * 1.4
});

test("effectiveStat: a premium square only helps a unit actually standing on it, and only its own stat", () => {
  const unit = createUnit(
    "u",
    unitStats({ power: 200, defense: 100 }),
    0,
    3,
    4,
  );
  const state = gameState([unit], {
    premiumTiles: [
      { type: "Power", x: 1, y: 4 }, // wrong tile
      { type: "Defense", x: 3, y: 4 }, // right tile, wrong stat for power
    ],
  });
  equal(effectiveStat(state, unit, "power"), 200);
  equal(effectiveStat(state, unit, "defense"), 120); // 100 + 20
});

/** settings.xml's crystal squares: Assault Boost +300, Crystal Boost -200. */
const CRYSTAL_SQUARES = gameSettings({
  premiumTileAmounts: { victorydamageadd: 300, victorydamagesubtract: -200 },
});

test("crystalDamageBonus: each of the player's units on an Assault Boost square adds 300 times its PremiumBonus", () => {
  const plain = createUnit("k", unitStats({ premiumBonus: 1 }), 0, 4, 0);
  const engineer = createUnit("e", unitStats({ premiumBonus: 1.4 }), 0, 4, 4);
  const gunner = createUnit("g", unitStats({ premiumBonus: 1.2 }), 0, 3, 0);
  const assault = (x: number, y: number) => ({
    type: "VictoryDamageAdd",
    x,
    y,
  });

  const one = gameState([plain], {
    settings: CRYSTAL_SQUARES,
    premiumTiles: [assault(4, 0)],
  });
  equal(crystalDamageBonus(one, 0), 300);

  // Two engineers' worth (challenge023): 420 each.
  const both = gameState([plain, engineer, gunner], {
    settings: CRYSTAL_SQUARES,
    premiumTiles: [assault(4, 0), assault(4, 4), assault(3, 0)],
  });
  equal(crystalDamageBonus(both, 0), 300 + 420 + 360);
});

test("crystalDamageBonus: an enemy on a Crystal Boost square takes its 200 (times its PremiumBonus) off", () => {
  const mine = createUnit("k", unitStats({ premiumBonus: 1 }), 0, 4, 0);
  const theirs = createUnit("g", unitStats({ premiumBonus: 1.2 }), 1, 4, 4);
  const state = gameState([mine, theirs], {
    settings: CRYSTAL_SQUARES,
    premiumTiles: [
      { type: "VictoryDamageAdd", x: 4, y: 0 },
      { type: "VictoryDamageSubtract", x: 4, y: 4 },
    ],
  });
  equal(crystalDamageBonus(state, 0), 300 - 240);
  // From the other side, each is on the wrong kind of square.
  equal(crystalDamageBonus(state, 1), 0);
});

test("crystalDamageBonus: a knocked-out unit, or one off the squares, counts for nothing", () => {
  const down = createUnit("k", unitStats({ premiumBonus: 1.4 }), 0, 4, 0);
  down.knockedOut = true;
  const beside = createUnit("e", unitStats({ premiumBonus: 1.4 }), 0, 5, 0);
  const state = gameState([down, beside], {
    settings: CRYSTAL_SQUARES,
    premiumTiles: [{ type: "VictoryDamageAdd", x: 4, y: 0 }],
  });
  equal(crystalDamageBonus(state, 0), 0);
});

test("assaultSquareCount: counts the player's standing units on Assault Boost squares", () => {
  const onOne = createUnit("e", unitStats(), 0, 4, 0);
  const onOther = createUnit("e", unitStats(), 0, 4, 4);
  const down = createUnit("k", unitStats(), 0, 3, 0);
  down.knockedOut = true;
  const enemy = createUnit("w", unitStats(), 1, 5, 0);
  const elsewhere = createUnit("g", unitStats(), 0, 4, 2);
  const state = gameState([onOne, onOther, down, enemy, elsewhere], {
    premiumTiles: [
      { type: "VictoryDamageAdd", x: 4, y: 0 },
      { type: "victorydamageadd", x: 4, y: 4 },
      { type: "VictoryDamageAdd", x: 3, y: 0 },
      { type: "VictoryDamageAdd", x: 5, y: 0 },
      { type: "Power", x: 4, y: 2 },
    ],
  });
  equal(assaultSquareCount(state, 0), 2);
  equal(assaultSquareCount(state, 1), 1);
});

test("barrierCharges: sums barrier effect values, 0 when none", () => {
  const none = withBuffs({}, []);
  equal(barrierCharges(none), 0);

  const shielded = withBuffs({}, [
    buffSpec({
      name: "shield",
      effects: [{ kind: "barrier", value: 1 }],
      consume: "triggered",
    }),
  ]);
  equal(barrierCharges(shielded), 1);
});

test("consumeBuffs: drops matching buffs, returns their names, leaves the rest", () => {
  const unit = withBuffs({}, [
    buffSpec({ name: "weakenBuff", consume: "onPowerAction" }),
    buffSpec({ name: "poisonerDebuff", consume: "onDamaged" }),
    buffSpec({ name: "runicThreading", consume: "never" }),
  ]);

  const removed = consumeBuffs(unit, "onPowerAction");
  deepEqual(removed, ["weakenBuff"]);
  deepEqual(
    unit.buffs.map((b) => b.spec.name),
    ["poisonerDebuff", "runicThreading"],
  );
});

test("consumeBuffs: no match is a no-op, keeps the same array", () => {
  const unit = withBuffs({}, [buffSpec({ name: "x", consume: "never" })]);
  const before = unit.buffs;
  const removed = consumeBuffs(unit, "onDamaged");
  deepEqual(removed, []);
  equal(unit.buffs, before);
});

test("dropEndOfTurnBuffs: takes every endOfTurn buff off every unit, either side's, and leaves the rest", () => {
  const combo = buffSpec({ name: "comboDebuff", consume: "endOfTurn" });
  const shield = buffSpec({ name: "shield", consume: "triggered" });
  const enemy = withBuffs({}, [combo, shield, combo]);
  enemy.player = 1;
  const ally = withBuffs({}, [combo]);
  const state = gameState([enemy, ally]);

  dropEndOfTurnBuffs(state);
  deepEqual(
    state.units.map((u) => u.buffs.map((b) => b.spec.name)),
    [["shield"], []],
  );
});

test("attachBuff: pushes the spec onto the unit's buffs with its source", () => {
  const unit = withBuffs({}, []);
  const spec = buffSpec({ name: "weaponBuff" });
  attachBuff(unit, spec, unit.id);
  deepEqual(unit.buffs, [{ spec, sourceUnitId: unit.id }]);
});

test("equipGear: attaches like attachBuff, and a max HP gain raises the HP by as much", () => {
  const knight = withBuffs({ hitpoints: 1000 }, []);
  const armor = armorSpec();
  equipGear(knight, armor, knight.id);
  deepEqual(knight.buffs, [{ spec: armor, sourceUnitId: knight.id }]);
  equal(knight.hp, 1100);
  equipGear(knight, armorSpec({ name: "resistHelm" }), knight.id);
  equal(knight.hp, 1200);

  // A hurt unit gains it too, from where it is.
  const hurt = withBuffs({ hitpoints: 1000 }, []);
  hurt.hp = 500;
  equipGear(hurt, armor, hurt.id);
  equal(hurt.hp, 600);
});

test("equipGear: the gain is rounded to 5, and the HP stays within the new max", () => {
  // 830 x 1.1 = 913: each piece's 83 rounds to 85, but two only make the
  // max 830 + 166 = 996, rounded to 995.
  const unit = withBuffs({ hitpoints: 830 }, []);
  equipGear(unit, armorSpec(), unit.id);
  equal(unit.hp, 915);
  equipGear(unit, armorSpec({ name: "resistHelm" }), unit.id);
  equal(unit.hp, 995);
});

test("equipGear: gear with no max HP gain, or a loss, leaves the HP be", () => {
  const unit = withBuffs({ hitpoints: 1000 }, []);
  unit.hp = 700;
  equipGear(unit, buffSpec({ name: "weaponBuff" }), unit.id);
  equipGear(
    unit,
    buffSpec({
      name: "monkDebuff",
      effects: [
        {
          kind: "modifyStat",
          stat: "maxHitpoints",
          mode: "multiply",
          value: 0.75,
        },
      ],
    }),
    unit.id,
  );
  equal(unit.hp, 700);
  equal(unit.buffs.length, 2);
});

test("effectiveStat: a MaxHitpoints effect bends no combat stat", () => {
  const unit = withBuffs({ power: 300, defense: 10, resist: 5 }, [armorSpec()]);
  deepEqual(
    (["power", "defense", "resist"] as const).map((stat) => eff(unit, stat)),
    [300, 10, 5],
  );
});

// --- ally auras (the paladin's Defiance) -------------------------------------

/** The paladin's Defiance: Defense +5, Resist +5, Power x1.05, one square around her. */
const DEFIANCE = {
  spec: buffSpec({
    name: "paladin",
    aura: "Defiance",
    effects: [
      { kind: "modifyStat", stat: "defense", mode: "add", value: 5 },
      { kind: "modifyStat", stat: "resist", mode: "add", value: 5 },
      { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.05 },
    ],
  }),
  range: 1,
  includesSelf: false,
};
const paladin = (x: number, y: number, player = 0) =>
  createUnit("paladin", unitStats({ aura: DEFIANCE }), player, x, y);
const ally = (x: number, y: number, player = 0) =>
  createUnit(
    "ally",
    unitStats({ power: 330, defense: 10, resist: 0 }),
    player,
    x,
    y,
  );

test("effectiveStat: an ally beside a paladin - diagonals too - gets her Defiance", () => {
  const p = paladin(2, 2);
  const side = ally(3, 2);
  const diagonal = ally(1, 3);
  const state = gameState([p, side, diagonal]);
  for (const u of [side, diagonal]) {
    equal(effectiveStat(state, u, "defense"), 15);
    equal(effectiveStat(state, u, "resist"), 5);
    // 330 x 1.05 = 346.5, truncated to 346, then to the nearest 5.
    equal(effectiveStat(state, u, "power"), 345);
  }
  // 50 x 1.05 = 52.5, truncated to 52 before the rounding: 50, not 55.
  const weak = createUnit("weak", unitStats({ power: 50 }), 0, 2, 1);
  equal(effectiveStat(gameState([p, weak]), weak, "power"), 50);
});

test("effectiveStat: Defiance misses the paladin herself, enemies, units two squares off, and stops while she's knocked out", () => {
  const p = paladin(2, 2);
  const far = ally(4, 2);
  const enemy = ally(3, 2, 1);
  const state = gameState([p, far, enemy]);
  equal(effectiveStat(state, p, "defense"), 0, "herself");
  equal(effectiveStat(state, far, "defense"), 10, "two squares off");
  equal(effectiveStat(state, enemy, "defense"), 10, "the other side");

  const near = ally(3, 3);
  const down = paladin(2, 2);
  down.knockedOut = true;
  equal(
    effectiveStat(gameState([down, near]), near, "defense"),
    10,
    "a knocked-out paladin",
  );
});

test("effectiveStat: two paladins' auras stack, each truncated in turn", () => {
  const between = ally(2, 2);
  const state = gameState([paladin(1, 2), between, paladin(3, 2)]);
  equal(effectiveStat(state, between, "defense"), 20);
  // 330 x 1.05 = 346 (truncated), x 1.05 = 363.3 -> 363, then to 365.
  equal(effectiveStat(state, between, "power"), 365);
});

test("effectiveStat: an aura applies after the unit's own buffs", () => {
  const plus10 = {
    spec: buffSpec({
      effects: [{ kind: "modifyStat", stat: "power", mode: "add", value: 10 }],
    }),
    range: 1,
    includesSelf: false,
  };
  const source = createUnit("s", unitStats({ aura: plus10 }), 0, 0, 0);
  const unit = createUnit("u", unitStats({ power: 100 }), 0, 1, 0);
  unit.buffs = [
    {
      spec: buffSpec({
        effects: [
          { kind: "modifyStat", stat: "power", mode: "multiply", value: 2 },
        ],
      }),
      sourceUnitId: 999,
    },
  ];
  // (100 x 2) + 10, not (100 + 10) x 2.
  equal(effectiveStat(gameState([source, unit]), unit, "power"), 210);
});

test("effectiveStat: Power takes RepeatedAttackBonus for each attack the unit made in a row just before, after its buffs, then rounds to 5", () => {
  const stats = unitStats({ power: 100, attack: { repeatedAttackBonus: 52 } });
  const heavy = createUnit("heavy", stats, 0, 0, 0);
  const other = createUnit("other", stats, 0, 1, 0);
  const state = gameState([heavy, other]);
  equal(effectiveStat(state, heavy, "power"), 100, "no run");
  state.attackStreak = { unitId: heavy.id, count: 2 };
  equal(effectiveStat(state, heavy, "power"), 205, "100 + 2 x 52, rounded");
  equal(effectiveStat(state, other, "power"), 100, "another unit's run");
  equal(effectiveStat(state, heavy, "defense"), 0, "Power only");
  attachBuff(
    heavy,
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
      ],
    }),
    heavy.id,
  );
  state.attackStreak = { unitId: heavy.id, count: 1 };
  equal(effectiveStat(state, heavy, "power"), 200, "100 x 1.5 + 52, rounded");
});

test("consumeMoveBuffs: takes the sandvich and the sniper's crouch, and nothing else", () => {
  const unit = withBuffs({}, [
    buffSpec({ name: "tf2-sandwich", consume: "onMove" }),
    buffSpec({ name: "scroll", consume: "onPowerAction" }),
    snipeBuff,
  ]);
  deepEqual(consumeMoveBuffs(unit), ["tf2-sandwich", "tf2a-snipeBuff"]);
  deepEqual(
    unit.buffs.map((b) => b.spec.name),
    ["scroll"],
  );
});

test("unmodifiedPower: what a unit's buffs add to each hit, and none of it in its Power", () => {
  equal(unmodifiedPower(withBuffs({}, [])), 0);
  const sniper = withBuffs({ power: 100 }, [snipeBuff]);
  equal(unmodifiedPower(sniper), 250);
  equal(effectiveStat(gameState([sniper]), sniper, "power"), 100);
});

test("attachTurnEndBuffs: every standing sniper of the player's crouches, once, and nobody else", () => {
  const sniper = (player: number, x: number) =>
    createUnit(
      "tf2a-sniper",
      unitStats({ autoAttach: snipeBuff }),
      player,
      x,
      0,
    );
  const ready = sniper(0, 0);
  const crouched = sniper(0, 1);
  attachBuff(crouched, snipeBuff, crouched.id);
  const down = sniper(0, 2);
  down.knockedOut = true;
  const enemy = sniper(1, 3);
  const plain = createUnit("tf2a-heavy", unitStats(), 0, 4, 0);
  const state = gameState([ready, crouched, down, enemy, plain]);

  deepEqual(attachTurnEndBuffs(state, 0), [ready]);
  deepEqual(ready.buffs, [{ spec: snipeBuff, sourceUnitId: ready.id }]);
  deepEqual(
    state.units.map((u) => u.buffs.length),
    [1, 1, 0, 0, 0],
  );
  deepEqual(attachTurnEndBuffs(state, 0), [], "a second go adds none");
});

test("aurasOn: an aura that includesSelf reaches its own unit, any other only the allies round it", () => {
  const briar = { ...DEFIANCE, includesSelf: true };
  const stag = createUnit("stag", unitStats({ aura: briar }), 0, 4, 2);
  const beside = ally(5, 3);
  const far = ally(6, 2);
  const state = gameState([stag, beside, far, paladin(3, 2)]);
  deepEqual(aurasOn(state, stag), [briar.spec, DEFIANCE.spec]);
  deepEqual(aurasOn(state, beside), [briar.spec]);
  deepEqual(aurasOn(state, far), []);
  deepEqual(aurasOn(state, state.units[3]), [briar.spec]);
});

// --- Resonance (the Shardbound's team bonus, the remake's own) --------------

/** A unit that resonates, counting as `resonance` units. */
const shardbound = (x: number, y: number, resonance = 1, player = 0) =>
  createUnit("sb", unitStats({ defense: 20, resonance }), player, x, y);

test("resonance: 10% Defense and Resist for each resonating teammate on the eight squares around it", () => {
  const unit = shardbound(4, 2);
  const beside = shardbound(5, 2);
  const corner = shardbound(3, 3);
  const away = shardbound(6, 2);
  const state = gameState([unit, beside, corner, away]);
  equal(resonanceBonus(state, unit), 20);
  equal(effectiveStat(state, unit, "defense"), 40);
  equal(effectiveStat(state, unit, "resist"), 20);
  equal(effectiveStat(state, unit, "power"), 300);
});

test("resonance: an enemy, a body, or a unit that doesn't resonate counts for nothing", () => {
  const unit = shardbound(4, 2);
  const enemy = shardbound(5, 2, 1, 1);
  const body = shardbound(3, 2);
  body.knockedOut = true;
  const knight = createUnit("knight", unitStats(), 0, 4, 3);
  const state = gameState([unit, enemy, body, knight]);
  equal(resonanceBonus(state, unit), 0);
  equal(resonanceBonus(state, knight), 0, "and gets nothing itself");
});

test("resonance: the Resonator counts as two, a crystal of its side as one, and it stops at 30", () => {
  const unit = shardbound(4, 2);
  const resonator = shardbound(5, 2, 2);
  const crystal = createUnit("c", unitStats({ victoryUnit: true }), 0, 3, 2);
  equal(resonanceBonus(gameState([unit, resonator]), unit), 20);
  equal(resonanceBonus(gameState([unit, resonator]), resonator), 10);
  equal(resonanceBonus(gameState([unit, crystal]), unit), 10);
  const all = gameState([unit, resonator, crystal, shardbound(4, 3)]);
  equal(resonanceBonus(all, unit), 30);
  equal(resonanceBonus(all, crystal), 0, "a crystal gets nothing");
});

test("resonance: a premium square adds to it", () => {
  const unit = shardbound(4, 2);
  const state = gameState([unit, shardbound(5, 2)], {
    premiumTiles: [{ type: "Defense", x: 4, y: 2 }],
  });
  equal(effectiveStat(state, unit, "defense"), 50);
});
