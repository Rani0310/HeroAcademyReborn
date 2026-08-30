import { test } from "node:test";
import { equal, ok, deepEqual, throws } from "node:assert/strict";

import { generateMoves, applyMove, applyMoveVerbose } from "../moves.js";
import { createUnit, unitStats, gameState, gameSettings } from "./fixtures.js";

test("generateMoves: always offers endTurn", () => {
  const state = gameState([createUnit("u", unitStats(), 0, 0, 0)]);
  ok(generateMoves(state).some((m) => m.kind === "endTurn"));
});

test("generateMoves: only the active player's live units get move/attack options", () => {
  const mine = createUnit("mine", unitStats({ moveRange: 1 }), 0, 2, 2);
  const enemy = createUnit("enemy", unitStats(), 1, 3, 2);
  const downed = createUnit("downed", unitStats({ moveRange: 1 }), 0, 0, 0);
  downed.knockedOut = true;
  const state = gameState([mine, enemy, downed]);

  const moves = generateMoves(state);
  ok(moves.some((m) => m.kind === "move" && m.unitId === mine.id));
  ok(moves.some((m) => m.kind === "attack" && m.unitId === mine.id));
  ok(!moves.some((m) => "unitId" in m && m.unitId === enemy.id));
  ok(!moves.some((m) => "unitId" in m && m.unitId === downed.id));
});

test("generateMoves: nothing but endTurn once AP is spent", () => {
  const state = gameState([createUnit("u", unitStats(), 0, 0, 0)], { ap: 0 });
  deepEqual(generateMoves(state), [{ kind: "endTurn" }]);
});

test("generateMoves: nothing but endTurn once the game is over", () => {
  const state = gameState([createUnit("u", unitStats(), 0, 0, 0)], {
    gameOver: "victory",
  });
  deepEqual(generateMoves(state), [{ kind: "endTurn" }]);
});

test("applyMove: a move repositions the unit and spends 1 AP", () => {
  const unit = createUnit("u", unitStats({ moveRange: 2 }), 0, 1, 1);
  const state = gameState([unit], { ap: 5 });

  const next = applyMove(state, { kind: "move", unitId: unit.id, x: 2, y: 1 });
  const moved = next.units.find((u) => u.id === unit.id)!;
  deepEqual({ x: moved.x, y: moved.y }, { x: 2, y: 1 });
  equal(next.ap, 4);
});

test("applyMove: does not mutate the input state", () => {
  const unit = createUnit("u", unitStats(), 0, 1, 1);
  const state = gameState([unit], { ap: 5 });
  const snapshot = JSON.stringify(state);

  applyMove(state, { kind: "move", unitId: unit.id, x: 2, y: 1 });
  equal(JSON.stringify(state), snapshot);
});

test("applyMove: throws when a move names an unknown unit", () => {
  const state = gameState([createUnit("u", unitStats(), 0, 0, 0)], { ap: 5 });
  throws(() => applyMove(state, { kind: "move", unitId: 9999, x: 1, y: 0 }));
});

test("applyMove: action cost falls back to 1 when settings omit it", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 1, 1);
  const target = createUnit("t", unitStats({ hitpoints: 800 }), 1, 2, 1);
  const state = gameState([attacker, target], {
    settings: gameSettings({ actionCosts: {} }),
    ap: 5,
  });

  equal(
    applyMove(state, { kind: "move", unitId: attacker.id, x: 1, y: 0 }).ap,
    4,
  );
  equal(
    applyMove(state, {
      kind: "attack",
      unitId: attacker.id,
      targetId: target.id,
    }).ap,
    4,
  );
});

test("applyMove: an attack damages the target and spends 1 AP", () => {
  const attacker = createUnit("a", unitStats({ power: 300 }), 0, 1, 1);
  const target = createUnit(
    "t",
    unitStats({ hitpoints: 800, defense: 0 }),
    1,
    2,
    1,
  );
  const state = gameState([attacker, target], { ap: 5 });

  const next = applyMove(state, {
    kind: "attack",
    unitId: attacker.id,
    targetId: target.id,
  });
  equal(next.units.find((u) => u.id === target.id)!.hp, 500);
  equal(next.ap, 4);
});

test("applyMove: turn flips (player switches, AP refills) when AP hits 0", () => {
  const unit = createUnit("u", unitStats({ moveRange: 3 }), 0, 1, 1);
  const state = gameState([unit], { ap: 1, activePlayer: 0 });

  const next = applyMove(state, { kind: "move", unitId: unit.id, x: 2, y: 1 });
  equal(next.activePlayer, 1);
  equal(next.ap, next.settings.actionPointsPerTurn);
});

test("applyMove: endTurn hands over immediately", () => {
  const state = gameState([createUnit("u", unitStats(), 0, 0, 0)], {
    ap: 4,
    activePlayer: 1,
  });
  const next = applyMove(state, { kind: "endTurn" });
  equal(next.activePlayer, 0);
  equal(next.ap, next.settings.actionPointsPerTurn);
});

test("applyMoveVerbose: attacks report events, moves report none", () => {
  const attacker = createUnit(
    "a",
    unitStats({ power: 900, attack: { knockback: 1 } }),
    0,
    2,
    2,
  );
  const target = createUnit("t", unitStats({ hitpoints: 100 }), 1, 3, 2);
  const state = gameState([attacker, target], { ap: 5 });

  const attack = applyMoveVerbose(state, {
    kind: "attack",
    unitId: attacker.id,
    targetId: target.id,
  });
  deepEqual(
    attack.events.map((e) => e.type),
    ["damage", "knockback", "ko"],
  );

  const move = applyMoveVerbose(state, {
    kind: "move",
    unitId: attacker.id,
    x: 2,
    y: 3,
  });
  equal(move.events.length, 0);
});
