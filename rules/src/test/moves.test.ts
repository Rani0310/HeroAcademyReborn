import { test } from "node:test";
import { equal, ok, deepEqual, throws } from "node:assert/strict";

import { generateMoves, applyMove, applyMoveVerbose } from "../moves.js";
import {
  createUnit,
  unitStats,
  gameState,
  gameSettings,
  healSpec,
  allyAbilitySpec,
} from "./fixtures.js";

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

test("generateMoves/applyMoveVerbose: moving onto a knocked-out unit stomps it", () => {
  const mover = createUnit("mover", unitStats({ moveRange: 2 }), 0, 1, 1);
  const body = createUnit("body", unitStats(), 1, 2, 1);
  body.knockedOut = true;
  const state = gameState([mover, body], { koCount: 1 });

  ok(
    generateMoves(state).some(
      (m) =>
        m.kind === "move" && m.unitId === mover.id && m.x === 2 && m.y === 1,
    ),
  );
  const { state: next, events } = applyMoveVerbose(state, {
    kind: "move",
    unitId: mover.id,
    x: 2,
    y: 1,
  });
  deepEqual(events, [{ type: "stomp", unitId: body.id }]);
  deepEqual(
    next.units.map((u) => u.id),
    [mover.id],
  );
  equal(next.stompCount, 1);
  equal(state.units.length, 2, "the input state is untouched");
});

test("generateMoves/applyMove: a healer's heal move restores HP and spends 1 AP", () => {
  const healer = createUnit(
    "cleric",
    unitStats({ power: 200, roleBonus: 3, maxRange: 2, heal: healSpec() }),
    0,
    1,
    1,
  );
  const ally = createUnit("ally", unitStats({ hitpoints: 1000 }), 0, 2, 1, 0.5);
  const state = gameState([healer, ally], { ap: 5 });

  ok(
    generateMoves(state).some(
      (m) =>
        m.kind === "heal" && m.unitId === healer.id && m.targetId === ally.id,
    ),
  );
  const result = applyMoveVerbose(state, {
    kind: "heal",
    unitId: healer.id,
    targetId: ally.id,
  });
  equal(result.state.units[1].hp, 1000); // 500 + 600, capped
  equal(result.state.ap, 4);
  deepEqual(
    result.events.map((e) => e.type),
    ["heal"],
  );
  equal(state.units[1].hp, 500); // input untouched
});

test("applyMove: heal cost falls back to 1 when settings omit it", () => {
  const healer = createUnit("h", unitStats({ heal: healSpec() }), 0, 1, 1);
  const ally = createUnit("a", unitStats(), 0, 2, 1, 0.5);
  const state = gameState([healer, ally], {
    settings: gameSettings({ actionCosts: {} }),
    ap: 5,
  });
  equal(
    applyMove(state, { kind: "heal", unitId: healer.id, targetId: ally.id }).ap,
    4,
  );
});

test("generateMoves/applyMove: the ninja's swap trades tiles with an ally and spends the AllyAbility cost", () => {
  const ninja = createUnit(
    "ninja",
    unitStats({ allyAbility: allyAbilitySpec() }),
    0,
    0,
    0,
  );
  const knight = createUnit("knight", unitStats(), 0, 8, 4);
  const state = gameState([ninja, knight], {
    settings: gameSettings({
      actionCosts: { Move: 1, Attack: 1, Heal: 1, AllyAbility: 2 },
    }),
    ap: 5,
  });

  ok(
    generateMoves(state).some(
      (m) =>
        m.kind === "allyAbility" &&
        m.unitId === ninja.id &&
        m.targetId === knight.id,
    ),
  );
  const result = applyMoveVerbose(state, {
    kind: "allyAbility",
    unitId: ninja.id,
    targetId: knight.id,
  });
  const [movedNinja, movedKnight] = result.state.units;
  deepEqual({ x: movedNinja.x, y: movedNinja.y }, { x: 8, y: 4 });
  deepEqual({ x: movedKnight.x, y: movedKnight.y }, { x: 0, y: 0 });
  equal(result.state.ap, 3);
  deepEqual(
    result.events.map((e) => e.type),
    ["teleport", "teleport"],
  );
  deepEqual({ x: ninja.x, y: ninja.y }, { x: 0, y: 0 }); // input untouched
});

test("applyMove: AllyAbility cost falls back to 1 when settings omit it", () => {
  const ninja = createUnit(
    "ninja",
    unitStats({ allyAbility: allyAbilitySpec() }),
    0,
    0,
    0,
  );
  const knight = createUnit("knight", unitStats(), 0, 1, 0);
  const state = gameState([ninja, knight], {
    settings: gameSettings({ actionCosts: {} }),
    ap: 5,
  });
  equal(
    applyMove(state, {
      kind: "allyAbility",
      unitId: ninja.id,
      targetId: knight.id,
    }).ap,
    4,
  );
});
