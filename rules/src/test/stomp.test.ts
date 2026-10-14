import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";

import { stompAt, stompUnder, bloodrageFor } from "../stomp.js";
import { cloneState } from "../state.js";
import { effectiveStat } from "../buffs.js";
import {
  createUnit,
  unitStats,
  gameState,
  buffSpec,
} from "./fixtures.js";

test("stompAt: takes the knocked-out unit on the tile off the board and counts it", () => {
  const body = createUnit("body", unitStats(), 1, 2, 2);
  body.knockedOut = true;
  const other = createUnit("other", unitStats(), 1, 3, 2);
  const state = gameState([body, other], { koCount: 1 });

  deepEqual(stompAt(state, 2, 2), [body]);
  deepEqual(state.units, [other]);
  equal(state.stompCount, 1);
  equal(state.koCount, 1, "still a KO - just a permanent one now");
});

test("stompAt: any team's body - an ally's own fallen get stomped too", () => {
  const body = createUnit("body", unitStats(), 0, 1, 1);
  body.knockedOut = true;
  const state = gameState([body]);
  deepEqual(stompAt(state, 1, 1), [body]);
  equal(state.units.length, 0);
});

test("stompAt: nothing knocked out on the tile - no change", () => {
  const standing = createUnit("standing", unitStats(), 1, 2, 2);
  const body = createUnit("body", unitStats(), 1, 4, 4);
  body.knockedOut = true;
  const state = gameState([standing, body]);

  deepEqual(stompAt(state, 2, 2), []);
  deepEqual(stompAt(state, 0, 0), []);
  equal(state.units.length, 2);
  equal(state.stompCount, 0);
});

test("cloneState: carries stompCount", () => {
  equal(cloneState(gameState([], { stompCount: 3 })).stompCount, 3);
});

/** The orcs' bloodrageBuff: Power x1.5, spent by the next attack, and every other one with it. */
const BLOODRAGE = buffSpec({
  name: "bloodrageBuff",
  effects: [{ kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 }],
  consume: "onPowerAction",
  consumesAllOthers: true,
});
/** A Tribe unit: 200 Power, and enraged when the other side stomps a teammate's body. */
const orc = (x: number, y: number, player = 1) =>
  createUnit("warrior", unitStats({ power: 200, bloodrage: BLOODRAGE }), player, x, y);
const fallen = (x: number, y: number, player = 1) => {
  const body = orc(x, y, player);
  body.knockedOut = true;
  return body;
};

test("bloodrageFor: the other side stomping a Tribe body enrages each standing teammate, the buff sourced to the body", () => {
  const body = fallen(2, 2);
  const a = orc(4, 1);
  const b = orc(6, 3);
  const stomper = createUnit("knight", unitStats(), 0, 1, 2);
  const state = gameState([body, a, b, stomper]);
  deepEqual(bloodrageFor(state, [body], stomper), [
    { unitId: a.id, spec: BLOODRAGE, sourceUnitId: body.id },
    { unitId: b.id, spec: BLOODRAGE, sourceUnitId: body.id },
  ]);
});

test("bloodrageFor: nothing when a Tribe unit stomps its own side's body", () => {
  const body = fallen(2, 2);
  const stomper = orc(1, 2);
  const state = gameState([body, orc(4, 1), stomper]);
  deepEqual(bloodrageFor(state, [body], stomper), []);
});

test("bloodrageFor: a knocked-out teammate, a crystal and a type without Bloodrage get none, nor does the stomper's side", () => {
  const body = fallen(2, 2);
  const down = fallen(4, 4);
  const crystal = createUnit(
    "crystal",
    unitStats({ victoryUnit: true, bloodrage: BLOODRAGE }),
    1,
    8,
    2,
  );
  const human = createUnit("knight", unitStats(), 1, 5, 0);
  const stomper = createUnit("knight", unitStats(), 0, 1, 2);
  const stomperAlly = orc(0, 0, 0);
  const enraged = orc(6, 2);
  const state = gameState([
    body,
    down,
    crystal,
    human,
    stomper,
    stomperAlly,
    enraged,
  ]);
  deepEqual(
    bloodrageFor(state, [body], stomper).map((a) => a.unitId),
    [enraged.id],
  );
});

test("bloodrageFor: a crystal's body sets off nothing, and each body stomped enrages once more", () => {
  const crystalBody = createUnit(
    "crystal",
    unitStats({ victoryUnit: true }),
    1,
    8,
    2,
  );
  crystalBody.knockedOut = true;
  const one = fallen(2, 2);
  const two = fallen(2, 3);
  const teammate = orc(5, 1);
  const stomper = createUnit("knight", unitStats(), 0, 1, 2);
  const state = gameState([crystalBody, one, two, teammate, stomper]);
  deepEqual(bloodrageFor(state, [crystalBody], stomper), []);
  deepEqual(
    bloodrageFor(state, [one, two], stomper).map((a) => a.sourceUnitId),
    [one.id, two.id],
  );
});

test("stompUnder: stomps the body and puts the Bloodrage it sets off on at once, so Power rises by half", () => {
  const body = fallen(2, 2);
  const teammate = orc(5, 1);
  const stomper = createUnit("knight", unitStats(), 0, 1, 2);
  const state = gameState([body, teammate, stomper]);
  const { stomped, enraged } = stompUnder(state, stomper, 2, 2);
  deepEqual(stomped, [body]);
  deepEqual(enraged, [
    { unitId: teammate.id, spec: BLOODRAGE, sourceUnitId: body.id },
  ]);
  equal(state.stompCount, 1);
  deepEqual(teammate.buffs, [{ spec: BLOODRAGE, sourceUnitId: body.id }]);
  equal(effectiveStat(state, teammate, "power"), 300);
});

test("stompUnder: landing on an empty tile stomps and enrages nothing", () => {
  const teammate = orc(5, 1);
  const stomper = createUnit("knight", unitStats(), 0, 1, 2);
  const state = gameState([teammate, stomper]);
  deepEqual(stompUnder(state, stomper, 2, 2), { stomped: [], enraged: [] });
  deepEqual(teammate.buffs, []);
});
