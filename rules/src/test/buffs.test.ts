import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import {
  effectiveStat,
  barrierCharges,
  consumeBuffs,
  attachBuff,
} from "../buffs.js";
import { createUnit, unitStats, buffSpec, gameState } from "./fixtures.js";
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

test("effectiveStat: add modifiers sum, then multiply modifiers compound", () => {
  const unit = withBuffs({ defense: 20 }, [
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "add", value: 50 },
      ],
    }),
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "add", value: 30 },
      ],
    }),
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "multiply", value: 0.5 },
      ],
    }),
  ]);
  // (20 + 50 + 30) * 0.5 = 50
  equal(eff(unit, "defense"), 50);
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

test("effectiveStat: a stack of debuffs can't push a stat below 0", () => {
  const unit = withBuffs({ defense: 10 }, [
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "add", value: -50 },
      ],
    }),
  ]);
  equal(eff(unit, "defense"), 0);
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

test("effectiveStat: a Defense/Resist premium square adds +<amount>%, after buff multipliers", () => {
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
  equal(effectiveStat(state, unit, "defense"), 60); // (100 * 0.5) * 1.2
  equal(effectiveStat(state, unit, "resist"), 60); // 50 * 1.2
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
  equal(effectiveStat(state, unit, "defense"), 120); // 100 * 1.2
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

test("attachBuff: pushes the spec onto the unit's buffs with its source", () => {
  const unit = withBuffs({}, []);
  const spec = buffSpec({ name: "weaponBuff" });
  attachBuff(unit, spec, unit.id);
  deepEqual(unit.buffs, [{ spec, sourceUnitId: unit.id }]);
});
