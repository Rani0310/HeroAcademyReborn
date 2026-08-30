import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { effectiveStat, barrierCharges, consumeBuffs } from "../buffs.js";
import { createUnit, unitStats, buffSpec } from "./fixtures.js";
import type { BuffSpec } from "../types.js";

const withBuffs = (
  stats: Partial<Parameters<typeof unitStats>[0]>,
  specs: BuffSpec[],
) => {
  const unit = createUnit("u", unitStats(stats), 0, 0, 0);
  unit.buffs = specs.map((spec) => ({ spec, sourceUnitId: 999 }));
  return unit;
};

test("effectiveStat: no buffs returns the base stat", () => {
  const unit = withBuffs({ power: 250 }, []);
  equal(effectiveStat(unit, "power"), 250);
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
  equal(effectiveStat(unit, "defense"), 50);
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
  equal(effectiveStat(unit, "power"), 150);
});

test("effectiveStat: a stack of debuffs can't push a stat below 0", () => {
  const unit = withBuffs({ defense: 10 }, [
    buffSpec({
      effects: [
        { kind: "modifyStat", stat: "defense", mode: "add", value: -50 },
      ],
    }),
  ]);
  equal(effectiveStat(unit, "defense"), 0);
});

test("effectiveStat: only effects for the requested stat apply", () => {
  const unit = withBuffs({ power: 200, resist: 10 }, [
    buffSpec({
      effects: [{ kind: "modifyStat", stat: "resist", mode: "add", value: 40 }],
    }),
  ]);
  equal(effectiveStat(unit, "power"), 200);
  equal(effectiveStat(unit, "resist"), 50);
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
