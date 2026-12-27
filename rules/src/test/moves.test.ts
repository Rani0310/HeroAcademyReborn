import { test } from "node:test";
import { equal, ok, deepEqual, throws } from "node:assert/strict";

import {
  generateMoves,
  applyMove,
  applyMoveVerbose,
  refillCharges,
  expireBodies,
} from "../moves.js";
import type { Move } from "../moves.js";
import {
  createUnit,
  unitStats,
  gameState,
  gameSettings,
  healSpec,
  allyAbilitySpec,
  buffSpec,
  ongoingSpec,
  snipeBuff,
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

/** The Barbed Crystal: 3 squares' reach, one charge, and an attack that costs it. */
const barbed = unitStats({
  moveRange: 0,
  maxRange: 3,
  maxCharge: 1,
  victoryUnit: true,
  attack: { chargeCost: 1 },
});

test("applyMove: a Barbed Crystal throws once, then has no attack until its side's turn comes round again", () => {
  const crystal = createUnit("barbed", barbed, 0, 2, 2);
  const enemy = createUnit("e", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const throwAt: Move = {
    kind: "attack",
    unitId: crystal.id,
    targetId: enemy.id,
  };
  const attacks = (s: ReturnType<typeof gameState>) =>
    generateMoves(s).filter((m) => m.kind === "attack");

  let state = gameState([crystal, enemy], { ap: 5, activePlayer: 0 });
  deepEqual(attacks(state), [throwAt]);
  state = applyMove(state, throwAt);
  deepEqual(attacks(state), [], "thrown");
  equal(state.ap, 4, "with AP to spare");

  state = applyMove(state, { kind: "endTurn" });
  equal(state.units[0]!.charge, 1, "grown back as its own turn ends");
  state = applyMove(state, { kind: "endTurn" });
  deepEqual(attacks(state), [throwAt], "so it throws again next turn");
});

test("applyMove: a turn running out of AP tops the ending side back up too", () => {
  const crystal = createUnit("barbed", barbed, 0, 2, 2);
  const enemy = createUnit("e", unitStats({ hitpoints: 2000 }), 1, 4, 2);
  const state = gameState([crystal, enemy], { ap: 1, activePlayer: 0 });
  const next = applyMove(state, {
    kind: "attack",
    unitId: crystal.id,
    targetId: enemy.id,
  });
  equal(next.activePlayer, 1);
  equal(next.units[0]!.charge, 1);
});

test("applyMove: the Shaolin's combo debuffs last the turn, and are gone once it ends", () => {
  const combo = buffSpec({
    name: "comboDebuff",
    effects: [{ kind: "combo" }],
    consume: "endOfTurn",
    onePerCasterPerUnit: true,
  });
  const monk = (x: number) =>
    createUnit(
      "sh-monk",
      unitStats({
        power: 200,
        comboCapable: true,
        attack: { attachOnHit: [combo] },
      }),
      0,
      x,
      2,
    );
  const [a, b] = [monk(3), monk(5)];
  const enemy = createUnit("e", unitStats({ hitpoints: 9000 }), 1, 4, 2);
  const hit = (unitId: number): Move => ({
    kind: "attack",
    unitId,
    targetId: enemy.id,
  });
  const enemyIn = (s: ReturnType<typeof gameState>) =>
    s.units.find((u) => u.id === enemy.id)!;

  let state = gameState([a, b, enemy], { ap: 2, activePlayer: 0 });
  state = applyMove(state, hit(a.id));
  equal(enemyIn(state).buffs.length, 1, "still on while the turn lasts");
  state = applyMove(state, hit(b.id));
  equal(enemyIn(state).hp, 9000 - 200 - 400, "so the second hit combos");
  equal(state.activePlayer, 1, "and that was the turn's last AP");
  deepEqual(enemyIn(state).buffs, []);
});

test("applyMoveVerbose: a move uses up its mover's onMove buffs - the sandvich - and says so; a knockback doesn't", () => {
  const sandvich = buffSpec({
    name: "tf2-sandwich",
    effects: [{ kind: "modifyStat", stat: "moveRange", mode: "add", value: 2 }],
    consume: "onMove",
  });
  const other = buffSpec({ name: "armor" });
  const heavy = createUnit("tf2-heavy", unitStats({ moveRange: 1 }), 0, 0, 0);
  heavy.buffs.push(
    { spec: sandvich, sourceUnitId: heavy.id },
    { spec: other, sourceUnitId: heavy.id },
  );
  const state = gameState([heavy], { ap: 5, activePlayer: 0 });
  ok(
    generateMoves(state).some((m) => m.kind === "move" && m.x === 3),
    "three squares with it on",
  );

  const { state: after, events } = applyMoveVerbose(state, {
    kind: "move",
    unitId: heavy.id,
    x: 3,
    y: 0,
  });
  const moved = after.units[0]!;
  deepEqual(
    moved.buffs.map((b) => b.spec.name),
    ["armor"],
  );
  deepEqual(events, [
    { type: "buffConsumed", unitId: heavy.id, buffName: "tf2-sandwich" },
  ]);
  ok(
    !generateMoves(after).some((m) => m.kind === "move" && m.x === 6),
    "and one square again after",
  );

  // Knocked back, a unit keeps it for its own next move.
  const soldier = createUnit(
    "tf2-soldier",
    unitStats({ power: 100, attack: { knockback: 1 } }),
    1,
    3,
    0,
  );
  const target = createUnit(
    "tf2-heavy",
    unitStats({ hitpoints: 9000 }),
    0,
    4,
    0,
  );
  target.buffs.push({ spec: sandvich, sourceUnitId: target.id });
  const knocked = applyMove(
    gameState([soldier, target], { ap: 5, activePlayer: 1 }),
    { kind: "attack", unitId: soldier.id, targetId: target.id },
  ).units.find((u) => u.id === target.id)!;
  equal(knocked.x, 5, "pushed a square");
  deepEqual(
    knocked.buffs.map((b) => b.spec.name),
    ["tf2-sandwich"],
  );
});

test("applyMoveVerbose: an attack's events end with what its victims' spikes did to the attacker", () => {
  const spikes = buffSpec({
    effects: [{ kind: "modifyStat", stat: "spikes", mode: "add", value: 33 }],
  });
  const attacker = createUnit("a", unitStats({ power: 160 }), 0, 0, 0);
  const warrior = createUnit("w", unitStats(), 1, 1, 0);
  warrior.buffs.push({ spec: spikes, sourceUnitId: warrior.id });
  const { state, events } = applyMoveVerbose(
    gameState([attacker, warrior], { ap: 5, activePlayer: 0 }),
    { kind: "attack", unitId: attacker.id, targetId: warrior.id },
  );
  deepEqual(events.at(-1), {
    type: "damage",
    unitId: attacker.id,
    amount: 50,
    hpBefore: 1000,
    hpAfter: 950,
  });
  equal(state.units[0]!.hp, 950);
});

test("refillCharges: only the given side's standing units, each back to its own full charges", () => {
  const spent = createUnit("barbed", barbed, 0, 2, 2);
  const twoCharges = createUnit("two", unitStats({ maxCharge: 2 }), 0, 3, 3);
  const knockedOut = createUnit("barbed", barbed, 0, 2, 0);
  const enemy = createUnit("barbed", barbed, 1, 6, 2);
  for (const u of [spent, twoCharges, knockedOut, enemy]) u.charge = 0;
  knockedOut.knockedOut = true;
  const state = gameState([spent, twoCharges, knockedOut, enemy]);

  refillCharges(state, 0);
  deepEqual(
    state.units.map((u) => u.charge),
    [1, 2, 0, 0],
  );
});

test("applyMove: a body lies there through its side's next turn to be revived, and goes as that turn ends", () => {
  const attacker = createUnit("a", unitStats({ power: 500 }), 0, 1, 1);
  const victim = createUnit("v", unitStats({ hitpoints: 100 }), 1, 2, 1);
  let state = gameState([attacker, victim], { ap: 1 });

  state = applyMove(state, {
    kind: "attack",
    unitId: attacker.id,
    targetId: victim.id,
  });
  equal(state.activePlayer, 1, "the attack ended the knocker's turn");
  deepEqual(
    state.units.map((u) => [u.id, u.knockedOut]),
    [
      [attacker.id, false],
      [victim.id, true],
    ],
    "the knocker's turn end leaves the other side's body be",
  );

  state = applyMove(state, { kind: "endTurn" });
  deepEqual(
    state.units.map((u) => u.id),
    [attacker.id],
    "its own side let the turn go by",
  );
  equal(state.stompCount, 0, "no stomp");
});

test("applyMove: a unit knocked out again starts its count again", () => {
  const settings = gameSettings({ knockoutDeathThreshold: 2 });
  const attacker = createUnit("a", unitStats({ power: 500 }), 0, 1, 1);
  const victim = createUnit("v", unitStats({ hitpoints: 100 }), 1, 2, 1);
  victim.koTurns = 1; // revived after lying out one of its turns
  const state = applyMove(gameState([attacker, victim], { settings }), {
    kind: "attack",
    unitId: attacker.id,
    targetId: victim.id,
  });
  deepEqual([state.units[1]!.knockedOut, state.units[1]!.koTurns], [true, 0]);
});

test("expireBodies: counts only the given side's bodies, and takes off the ones that reach the threshold", () => {
  const settings = gameSettings({ knockoutDeathThreshold: 2 });
  const fresh = createUnit("fresh", unitStats(), 0, 1, 1);
  const lain = createUnit("lain", unitStats(), 0, 2, 1);
  const standing = createUnit("standing", unitStats(), 0, 3, 1);
  const enemy = createUnit("enemy", unitStats(), 1, 4, 1);
  const crystal = createUnit(
    "crystal",
    unitStats({ victoryUnit: true }),
    0,
    5,
    1,
  );
  for (const u of [fresh, lain, enemy, crystal]) u.knockedOut = true;
  lain.koTurns = 1;
  const state = gameState([fresh, lain, standing, enemy, crystal], {
    settings,
  });

  deepEqual(expireBodies(state, 0), [lain]);
  deepEqual(
    state.units.map((u) => [u.typeName, u.koTurns]),
    [
      ["fresh", 1],
      ["standing", 0],
      ["enemy", 0],
      ["crystal", 0],
    ],
  );
  deepEqual(expireBodies(state, 0), [fresh]);
  deepEqual(expireBodies(state, 0), [], "nothing left to take");
  ok(state.units.includes(crystal), "a destroyed crystal stays");
});

test("expireBodies: a body from a board saved before units carried the count counts from 0", () => {
  const body = createUnit("body", unitStats(), 1, 2, 2);
  body.knockedOut = true;
  delete (body as Partial<typeof body>).koTurns;
  const state = gameState([body]);

  deepEqual(expireBodies(state, 1), [body]);
  equal(body.koTurns, 1);
});

test("applyMove: a TF2 unit walking onto an enemy body earns back the point the walk cost", () => {
  const mover = createUnit(
    "scout",
    unitStats({ moveRange: 2, apForStomp: true }),
    0,
    1,
    1,
  );
  const body = createUnit("body", unitStats(), 1, 2, 1);
  body.knockedOut = true;
  const state = gameState([mover, body], { ap: 3 });
  const next = applyMove(state, { kind: "move", unitId: mover.id, x: 2, y: 1 });
  equal(next.ap, 3);
  equal(state.ap, 3, "the input state is untouched");
});

test("applyMoveVerbose: walking onto a Tribe body enrages its teammates, reported after the stomp", () => {
  const rage = buffSpec({
    name: "bloodrageBuff",
    consume: "onPowerAction",
    consumesAllOthers: true,
  });
  const body = createUnit("warrior", unitStats({ bloodrage: rage }), 1, 2, 2);
  body.knockedOut = true;
  const teammate = createUnit(
    "warrior",
    unitStats({ bloodrage: rage }),
    1,
    5,
    2,
  );
  const knight = createUnit("knight", unitStats({ moveRange: 2 }), 0, 1, 2);
  const { state, events } = applyMoveVerbose(
    gameState([body, teammate, knight], { ap: 5 }),
    { kind: "move", unitId: knight.id, x: 2, y: 2 },
  );
  deepEqual(events, [
    { type: "stomp", unitId: body.id },
    { type: "buffAttached", unitId: teammate.id, buffName: "bloodrageBuff" },
  ]);
  deepEqual(state.units.find((u) => u.id === teammate.id)!.buffs, [
    { spec: rage, sourceUnitId: body.id },
  ]);
});

test("applyMoveVerbose: every action is followed by the link check - a heal links, and a move, an attack or a swap can end it", () => {
  const ubercharge = buffSpec({ name: "uber", unequipWithOngoingEnd: true });
  const medic = createUnit(
    "medic",
    unitStats({
      power: 200,
      roleBonus: 2,
      maxRange: 2,
      heal: healSpec({ linkedFullHealthAttach: ubercharge }),
      ongoing: ongoingSpec(),
    }),
    0,
    0,
    0,
  );
  const ally = createUnit("ally", unitStats({ moveRange: 4 }), 0, 1, 0);
  const ninja = createUnit(
    "ninja",
    unitStats({ allyAbility: allyAbilitySpec() }),
    0,
    0,
    4,
  );
  const enemy = createUnit("enemy", unitStats(), 1, 0, 2);
  const unlinks = (events: { type: string }[]) =>
    events.filter((e) => e.type === "unlink").length;

  const linked = applyMoveVerbose(gameState([medic, ally, ninja, enemy]), {
    kind: "heal",
    unitId: medic.id,
    targetId: ally.id,
  });
  equal(linked.state.units[0]!.linkedTo, ally.id);
  ok(linked.events.some((e) => e.type === "link"));
  equal(unlinks(linked.events), 0, "the heal that made it");

  const walked = applyMoveVerbose(linked.state, {
    kind: "move",
    unitId: ally.id,
    x: 4,
    y: 0,
  });
  equal(unlinks(walked.events), 1, "4 squares off");

  const shot = applyMoveVerbose(linked.state, {
    kind: "attack",
    unitId: medic.id,
    targetId: enemy.id,
  });
  equal(unlinks(shot.events), 1, "the medic attacked");

  const swapped = applyMoveVerbose(linked.state, {
    kind: "allyAbility",
    unitId: ninja.id,
    targetId: ally.id,
  });
  equal(unlinks(swapped.events), 1, "the ally swapped 4 squares off");
});

test("applyMove: a unit's attacks in a row each add its RepeatedAttackBonus; a move, heal, swap or the turn ending starts the run again", () => {
  const heavy = createUnit(
    "heavy",
    unitStats({ power: 100, maxRange: 3, attack: { repeatedAttackBonus: 50 } }),
    0,
    0,
    0,
  );
  const target = createUnit("target", unitStats({ hitpoints: 5000 }), 1, 2, 0);
  const healer = createUnit("healer", unitStats({ heal: healSpec() }), 0, 0, 3);
  const hurt = createUnit("hurt", unitStats(), 0, 1, 3, 0.5);
  const ninja = createUnit(
    "ninja",
    unitStats({ allyAbility: allyAbilitySpec() }),
    0,
    0,
    4,
  );
  let state = gameState([heavy, target, healer, hurt, ninja], { ap: 20 });
  const shoot = () => {
    const before = state.units.find((u) => u.id === target.id)!.hp;
    state = applyMove(state, {
      kind: "attack",
      unitId: heavy.id,
      targetId: target.id,
    });
    return before - state.units.find((u) => u.id === target.id)!.hp;
  };
  equal(shoot(), 100);
  equal(shoot(), 150, "one before it");
  equal(shoot(), 200, "two before it");
  state = applyMove(state, { kind: "move", unitId: heavy.id, x: 0, y: 1 });
  equal(shoot(), 100, "after a move");
  equal(shoot(), 150);
  state = applyMove(state, {
    kind: "heal",
    unitId: healer.id,
    targetId: hurt.id,
  });
  equal(shoot(), 100, "after another unit's heal");
  equal(shoot(), 150);
  state = applyMove(state, {
    kind: "allyAbility",
    unitId: ninja.id,
    targetId: hurt.id,
  });
  equal(shoot(), 100, "after a swap");
  equal(state.attackStreak!.count, 1);
  state.ap = 1;
  shoot();
  equal(state.activePlayer, 1, "the turn passed");
  equal(state.attackStreak, null, "a new turn, a new run");
});

test("applyMove: the sniper crouches as its own turn ends, whether the AP ran out or not, and stands up when it moves", () => {
  const sniper = createUnit(
    "tf2a-sniper",
    unitStats({ moveRange: 2, autoAttach: snipeBuff }),
    0,
    0,
    0,
  );
  const enemy = createUnit("e", unitStats(), 1, 8, 4);
  const buffsIn = (s: ReturnType<typeof gameState>) =>
    s.units[0]!.buffs.map((b) => b.spec.name);
  const move = (x: number): Move => ({
    kind: "move",
    unitId: sniper.id,
    x,
    y: 0,
  });
  const start = (ap: number) =>
    gameState([sniper, enemy], { ap, activePlayer: 0 });

  deepEqual(buffsIn(applyMove(start(2), move(1))), [], "not mid-turn");
  // The move that ends the turn takes the old one off before the new one.
  deepEqual(buffsIn(applyMove(start(1), move(1))), ["tf2a-snipeBuff"]);

  let state = applyMove(start(3), { kind: "endTurn" });
  deepEqual(buffsIn(state), ["tf2a-snipeBuff"]);
  state = applyMove(state, { kind: "endTurn" });
  deepEqual(buffsIn(state), ["tf2a-snipeBuff"], "through the other's turn");

  const { state: moved, events } = applyMoveVerbose(state, move(1));
  deepEqual(buffsIn(moved), []);
  deepEqual(events, [
    { type: "buffConsumed", unitId: sniper.id, buffName: "tf2a-snipeBuff" },
  ]);
});
