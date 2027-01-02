import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";

import { createUnit } from "@heroacademy/rules";
import type { GameState, Unit, UnitStats } from "@heroacademy/rules";
import {
  computeBlockedTargets,
  teamFacing,
  withMirroredOpponentZone,
} from "../sides.js";

/** A 1000-HP unit that attacks from `minRange` to `maxRange` tiles away. */
function stats(
  minRange = 1,
  maxRange = 1,
  bonusRange = { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
): UnitStats {
  return {
    hitpoints: 1000,
    minRange,
    maxRange,
    bonusRange,
    attackableByAll: false,
  } as UnitStats;
}

function game(units: Unit[]): GameState {
  return { board: { width: 9, height: 5 }, units } as unknown as GameState;
}

// --- teamFacing --------------------------------------------------------

test("teamFacing: the human player's units face right, everyone else's left", () => {
  equal(teamFacing(0), 1);
  equal(teamFacing(1), -1);
  equal(teamFacing(2), -1);
});

// --- withMirroredOpponentZone -------------------------------------------

test("withMirroredOpponentZone: the human's deploy tiles are reflected across the board for the opponent", () => {
  const zone = [
    { x: 0, y: 1, player: 0 },
    { x: 1, y: 2, player: 0 },
  ];
  deepEqual(withMirroredOpponentZone(zone, 9), [
    { x: 0, y: 1, player: 0 },
    { x: 1, y: 2, player: 0 },
    { x: 8, y: 1, player: 1 },
    { x: 7, y: 2, player: 1 },
  ]);
});

test("withMirroredOpponentZone: a reflection landing on a tile the zone already has is dropped", () => {
  // The middle column of a 9-wide board reflects onto itself, and these
  // two outer tiles onto each other.
  const zone = [
    { x: 4, y: 0, player: 0 },
    { x: 0, y: 3, player: 0 },
    { x: 8, y: 3, player: 0 },
  ];
  deepEqual(withMirroredOpponentZone(zone, 9), zone);
});

test("withMirroredOpponentZone: a puzzle that lists any opponent tile is left exactly as written", () => {
  const zone = [
    { x: 0, y: 1, player: 0 },
    { x: 6, y: 1, player: 1 },
  ];
  equal(withMirroredOpponentZone(zone, 9), zone);
});

test("withMirroredOpponentZone: no deploy zone stays none", () => {
  deepEqual(withMirroredOpponentZone([], 9), []);
});

// --- computeBlockedTargets ---------------------------------------------

test("computeBlockedTargets: standing enemies in range that aren't attack targets", () => {
  const archer = createUnit("archer", stats(2, 3), 0, 0, 0);
  const tooClose = createUnit("knight", stats(), 1, 1, 0);
  const blocked = createUnit("knight", stats(), 1, 2, 0);
  const attackable = createUnit("knight", stats(), 1, 0, 3);
  const tooFar = createUnit("knight", stats(), 1, 4, 0);
  const ally = createUnit("knight", stats(), 0, 0, 2);
  const down = createUnit("knight", stats(), 1, 1, 1);
  down.knockedOut = true;
  const alsoBlocked = createUnit("knight", stats(), 1, 3, 0);
  const g = game([
    archer,
    tooClose,
    blocked,
    attackable,
    tooFar,
    ally,
    down,
    alsoBlocked,
  ]);
  deepEqual(computeBlockedTargets(g, archer, [attackable]), [
    blocked,
    alsoBlocked,
  ]);
});

test("computeBlockedTargets: a bamboo of the unit's own side is blocked like an enemy", () => {
  const archer = createUnit("archer", stats(1, 3), 0, 0, 0);
  const wall = createUnit("knight", stats(), 1, 1, 0);
  const bamboo = createUnit(
    "bamboo",
    { ...stats(), attackableByAll: true },
    0,
    2,
    0,
  );
  const ally = createUnit("knight", stats(), 0, 3, 0);
  deepEqual(
    computeBlockedTargets(game([archer, wall, bamboo, ally]), archer, [wall]),
    [bamboo],
  );
});

test("computeBlockedTargets: the TF2 sniper's whole row is in his reach, so an enemy there behind another is blocked - one off his row isn't", () => {
  const sniper = createUnit(
    "sniper",
    stats(1, 1, { xMin: -7, xMax: 7, yMin: 0, yMax: 0 }),
    0,
    0,
    2,
  );
  const first = createUnit("knight", stats(), 1, 3, 2);
  const behind = createUnit("knight", stats(), 1, 8, 2);
  const offRow = createUnit("knight", stats(), 1, 4, 3);
  deepEqual(
    computeBlockedTargets(game([sniper, first, behind, offRow]), sniper, [
      first,
    ]),
    [behind],
  );
});

test("computeBlockedTargets: nothing is blocked when every enemy in range can be attacked", () => {
  const knight = createUnit("knight", stats(), 0, 2, 2);
  const enemy = createUnit("knight", stats(), 1, 3, 2);
  deepEqual(computeBlockedTargets(game([knight, enemy]), knight, [enemy]), []);
});
