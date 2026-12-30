import { test } from "node:test";
import { deepEqual, equal, notEqual, ok } from "node:assert/strict";
import { applyMoveVerbose, generateMoves } from "../moves.js";
import { applyAttackResult, resolveAttack } from "../combat.js";
import { computeAttackTargets } from "../queries.js";
import { hatch, holdOn, isCommanded } from "../sands.js";
import type { GameState, Unit } from "../state.js";
import type { HatchSpec } from "../types.js";
import {
  armorSpec,
  buffSpec,
  createUnit,
  gameSettings,
  gameState,
  healSpec,
  unitStats,
} from "./fixtures.js";

// What the Sunscour do, the remake's own team: Glint, the Buried Drum, the
// Whisperer's hold, and the Siltblade's digging in.

const GLINT = buffSpec({
  name: "glint",
  effects: [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ],
  consume: "onPowerAction",
});
const HOLD = buffSpec({ name: "hold", commands: true, consume: "endOfTurn" });
const BURIED = buffSpec({
  name: "buried",
  hides: true,
  consume: "onActionMoveOrDamage",
});
const WYRM: HatchSpec = {
  typeName: "wyrm",
  stats: unitStats({ name: "wyrm", hitpoints: 800 }),
};

const striker = (x: number, y: number, player = 0) =>
  createUnit("striker", unitStats({ glint: GLINT, power: 200 }), player, x, y);
const plain = (x: number, y: number, player = 0) =>
  createUnit("plain", unitStats(), player, x, y);
const crystal = (x: number, y: number, player: number, hp = 1000) => {
  const unit = createUnit(
    "crystal",
    unitStats({ victoryUnit: true, inanimate: true, notKnockbackable: true }),
    player,
    x,
    y,
  );
  unit.hp = hp;
  return unit;
};
const drum = (x: number, y: number, player: number, power = 250) =>
  createUnit(
    "drum",
    unitStats({
      hatches: WYRM,
      power,
      aoeRadius: 1,
      hitpoints: 300,
      moveRange: 0,
      inanimate: true,
    }),
    player,
    x,
    y,
  );
const held = (unit: Unit): Unit => {
  unit.buffs.push({ spec: HOLD, sourceUnitId: 0 });
  return unit;
};
const names = (unit: Unit) => unit.buffs.map((b) => b.spec.name);
/** `unit` attacks `target`, and the board after it. */
const strike = (state: GameState, unit: Unit, target: Unit) =>
  applyMoveVerbose(state, {
    kind: "attack",
    unitId: unit.id,
    targetId: target.id,
  });
const find = (state: GameState, unit: Unit) =>
  state.units.find((u) => u.id === unit.id)!;

// --- Glint ------------------------------------------------------------

test("glint: hurting an enemy crystal powers up the striker's next attack by half, once", () => {
  const unit = striker(3, 2);
  const theirs = crystal(4, 2, 1);
  const first = strike(gameState([unit, theirs]), unit, theirs);
  equal(find(first.state, theirs).hp, 800);
  deepEqual(names(find(first.state, unit)), ["glint"]);
  ok(
    first.events.some(
      (e) => e.type === "buffAttached" && e.buffName === "glint",
    ),
  );
  const second = strike(first.state, unit, theirs);
  equal(find(second.state, theirs).hp, 500, "300 with its eyes burning");
  deepEqual(
    names(find(second.state, unit)),
    ["glint"],
    "one spent, another in its place",
  );
});

test("glint: a hit on anyone but a crystal, one a crystal takes nothing of, or another team's gives none", () => {
  const unit = striker(3, 2);
  const enemy = plain(4, 2, 1);
  deepEqual(
    names(find(strike(gameState([unit, enemy]), unit, enemy).state, unit)),
    [],
  );
  const hard = crystal(4, 2, 1);
  hard.stats.defense = 100;
  deepEqual(
    names(find(strike(gameState([unit, hard]), unit, hard).state, unit)),
    [],
  );
  const other = plain(3, 2);
  const theirs = crystal(4, 2, 1);
  deepEqual(
    names(find(strike(gameState([other, theirs]), other, theirs).state, other)),
    [],
  );
});

test("glint: only the Sunscour can strike their own crystal, which takes a quarter of the hit", () => {
  const unit = striker(3, 2);
  const other = plain(5, 2);
  const ours = crystal(4, 2, 0);
  const state = gameState([unit, other, ours]);
  deepEqual(computeAttackTargets(state, unit), [ours]);
  deepEqual(computeAttackTargets(state, other), []);
  const { state: after } = strike(state, unit, ours);
  equal(find(after, ours).hp, 950);
  deepEqual(names(find(after, unit)), ["glint"]);
});

test("glint: a side's own strike never takes its crystal below 100 HP, crystal squares or not, and one that low can't be aimed at", () => {
  const unit = createUnit(
    "striker",
    unitStats({ glint: GLINT, power: 4000 }),
    0,
    3,
    2,
  );
  const ours = crystal(4, 2, 0, 300);
  const state = gameState([unit, ours, plain(0, 0)], {
    settings: gameSettings({ premiumTileAmounts: { victorydamageadd: 300 } }),
    premiumTiles: [{ type: "VictoryDamageAdd", x: 0, y: 0 }],
  });
  const { state: after } = strike(state, unit, ours);
  equal(find(after, ours).hp, 100);
  deepEqual(computeAttackTargets(after, find(after, unit)), []);
});

// --- the Buried Drum ----------------------------------------------------

test("a drum waits out its own side's turn end and goes off as the other side's ends: its blow, then its wyrm in its place", () => {
  const planted = drum(4, 2, 0);
  const near = plain(5, 3, 1);
  const far = plain(6, 2, 1);
  const ally = plain(3, 2, 0);
  const theirs = crystal(4, 1, 1);
  const start = gameState([planted, near, far, ally, theirs]);
  const mine = applyMoveVerbose(start, { kind: "endTurn" });
  equal(find(mine.state, planted).typeName, "drum");
  deepEqual(mine.events, []);

  const { state, events } = applyMoveVerbose(mine.state, { kind: "endTurn" });
  equal(find(state, planted), undefined);
  const wyrm = state.units.find((u) => u.typeName === "wyrm")!;
  notEqual(wyrm.id, planted.id);
  deepEqual([wyrm.player, wyrm.x, wyrm.y, wyrm.hp], [0, 4, 2, 800]);
  deepEqual(
    [near, far, ally, theirs].map((u) => find(state, u).hp),
    [750, 1000, 1000, 1000],
    "only the enemies around it, and no crystal",
  );
  deepEqual(events[0], { type: "hatch", unitId: wyrm.id, drumId: planted.id });
  equal(events[1]!.type, "damage");
});

test("a drum broken in time brings nothing, and two go off one after the other", () => {
  const broken = drum(4, 2, 0);
  broken.hp = 0;
  broken.knockedOut = true;
  equal(hatch(gameState([broken]), 1).length, 0);

  const victim = plain(4, 2, 1);
  victim.hp = 400;
  const state = gameState([drum(3, 2, 0), victim, drum(5, 2, 0)]);
  const [first, second] = hatch(state, 1);
  equal(first!.cast.hits[0]!.knockedOut, false);
  equal(second!.cast.hits[0]!.knockedOut, true, "what the first left of it");
  equal(find(state, victim).knockedOut, true);
  equal(state.units.filter((u) => u.typeName === "wyrm").length, 2);
});

// --- the Whisperer's hold -------------------------------------------------

test("a unit under the hold moves or attacks for the side whose turn it is, and does nothing else for them", () => {
  const healer = held(
    createUnit("healer", unitStats({ heal: healSpec() }), 1, 4, 2),
  );
  const friend = plain(4, 3, 1);
  friend.hp = 10;
  const mine = plain(4, 1, 0);
  mine.hp = 10;
  const state = gameState([healer, friend, mine]);
  const moves = generateMoves(state).filter(
    (m) => "unitId" in m && m.unitId === healer.id,
  );
  deepEqual([...new Set(moves.map((m) => m.kind))].sort(), ["attack", "move"]);
  deepEqual(
    moves.flatMap((m) => (m.kind === "attack" ? [m.targetId] : [])),
    [friend.id],
    "its own side, not hers",
  );
  equal(isCommanded(state, friend), false);
  equal(holdOn(friend), null);
});

test("a held unit strikes its own side with everything it carries, stays on that side, and is let go", () => {
  const unit = held(plain(4, 2, 1));
  unit.buffs.push({
    spec: buffSpec({
      name: "scroll",
      effects: [
        { kind: "modifyStat", stat: "power", mode: "multiply", value: 3 },
      ],
      consume: "onPowerAction",
    }),
    sourceUnitId: unit.id,
  });
  const friend = plain(5, 2, 1);
  const { state, events } = strike(gameState([unit, friend]), unit, friend);
  equal(find(state, friend).hp, 100, "the scroll was in it");
  const after = find(state, unit);
  deepEqual([after.player, names(after)], [1, []]);
  equal(isCommanded(state, after), false);
  deepEqual(events.at(-1), {
    type: "buffConsumed",
    unitId: unit.id,
    buffName: "hold",
  });
  equal(state.ap, gameState([]).ap - 1, "for one of her side's AP");
});

test("moving a held unit lets it go too, and so does the end of the turn", () => {
  const unit = held(plain(4, 2, 1));
  const moved = applyMoveVerbose(gameState([unit]), {
    kind: "move",
    unitId: unit.id,
    x: 5,
    y: 2,
  });
  const after = find(moved.state, unit);
  deepEqual([after.x, after.player, names(after)], [5, 1, []]);
  const { state } = applyMoveVerbose(gameState([held(plain(4, 2, 1))]), {
    kind: "endTurn",
  });
  deepEqual(names(state.units[0]!), []);
});

test("a held unit knocked out, or on its own side's turn, isn't commanded", () => {
  const down = held(plain(4, 2, 1));
  down.knockedOut = true;
  const own = held(plain(3, 2, 0));
  const state = gameState([down, own]);
  equal(isCommanded(state, down), false);
  equal(isCommanded(state, own), false);
  own.buffs.push({ spec: armorSpec(), sourceUnitId: own.id });
  const enemy = plain(4, 3, 1);
  const board = gameState([own, enemy]);
  own.x = 4;
  applyAttackResult(board, resolveAttack(board, own.id, enemy.id));
  deepEqual(names(own), ["hold", "armor"], "its own attack doesn't spend it");
});

// --- the Siltblade's digging in -------------------------------------------

test("a buff that hides its wearer keeps it from attacks more than a square away, while it stands", () => {
  const archer = createUnit("archer", unitStats({ maxRange: 3 }), 0, 2, 2);
  const beside = plain(4, 3, 0);
  const pyro = createUnit(
    "pyro",
    unitStats({ maxRange: 3, canTargetStealthedUnits: true }),
    0,
    4,
    0,
  );
  const dug = plain(4, 2, 1);
  dug.buffs.push({ spec: BURIED, sourceUnitId: dug.id });
  const state = gameState([archer, beside, pyro, dug]);
  deepEqual(computeAttackTargets(state, archer), []);
  deepEqual(computeAttackTargets(state, beside), [dug]);
  deepEqual(computeAttackTargets(state, pyro), [dug]);
});
