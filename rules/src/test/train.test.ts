import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";

import {
  SEND_TRAIN,
  TRAIN_ROW,
  positionsOf,
  resolveTrain,
  sendTrains,
} from "../train.js";
import { applyMoveVerbose } from "../moves.js";
import { attachBuff } from "../buffs.js";
import type { PremiumTile, Unit } from "../state.js";
import {
  createUnit,
  unitStats,
  gameState,
  buffSpec,
  healSpec,
  ongoingSpec,
} from "./fixtures.js";

/** database.xml's TrainHazard: Power 400 down its whole column, its own side too, stomping what it knocks out and the bodies already there, pushing the rest a square aside. */
const HAZARD = unitStats({
  name: "TrainHazard",
  hitpoints: 1000,
  power: 400,
  aoeRadius: 0,
  bonusRange: { xMin: 0, xMax: 0, yMin: -2, yMax: 2 },
  autoStomp: true,
  vaporize: true,
  notKnockbackable: true,
  attack: { knockback: 1, aoeFriendlyFire: true, aoeDamageConservation: 1 },
});

/** challenge108's switches: two on the left sending trains down column 3, one on the right down column 5. */
const SWITCHES: PremiumTile[] = [
  { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
  { type: "SendTrain", x: 1, y: 1, linkTarget: 3 },
  { type: "SendTrain", x: 8, y: 0, linkTarget: 5 },
  { type: "Power", x: 2, y: 2 },
];

const board = (units: Unit[]) =>
  gameState(units, { premiumTiles: SWITCHES, trainHazard: HAZARD });

/** A unit of `player`'s with `hp` HP at (x, y). */
const unitAt = (player: number, x: number, y: number, hp = 1000) =>
  createUnit("u", unitStats({ hitpoints: 1000 }), player, x, y, hp / 1000);

test("sendTrains: a unit that's moved onto a SendTrain square sends a train down its linkTarget column, aimed at row 2, for its own side", () => {
  const runner = unitAt(0, 0, 3);
  const victims = [0, 1, 2, 3, 4].map((y) => unitAt(1, 3, y, 100));
  const bystander = unitAt(1, 4, 2, 100);
  const state = board([runner, ...victims, bystander]);
  const before = positionsOf(state);
  runner.x = 1;

  const { trains, events, stomped, died } = sendTrains(state, before);

  equal(trains.length, 1);
  deepEqual(trains[0].switchTile, { x: 1, y: 3 });
  deepEqual(trains[0].impact, { x: 3, y: TRAIN_ROW });
  equal(trains[0].owner, 0);
  // Every unit in the column is knocked out and stomped off the board...
  deepEqual(
    stomped.map((u) => u.id),
    victims.map((u) => u.id),
  );
  deepEqual(died, []);
  deepEqual(
    state.units.map((u) => u.id),
    [runner.id, bystander.id],
  );
  equal(state.koCount, 5);
  equal(state.stompCount, 5);
  // ...and nobody beside it is touched.
  equal(bystander.hp, 100);
  deepEqual(
    events.filter((e) => e.type === "ko").map((e) => e.unitId),
    victims.map((u) => u.id),
  );
});

test("sendTrains: the train hits with its own base Power - 400 physical, so a unit on 405 is left on 5 and pushed aside", () => {
  const runner = unitAt(0, 8, 1);
  const heavy = createUnit("h", unitStats({ hitpoints: 1100 }), 1, 5, 3, 0.37);
  const state = board([runner, heavy]);
  const before = positionsOf(state);
  runner.y = 0;

  sendTrains(state, before);

  equal(heavy.hp, 5);
  // In the train's column, so back toward its own side: player 1 goes right.
  deepEqual([heavy.x, heavy.y], [6, 3]);
});

test("sendTrains: the train's own side is hit too, but never below 100 HP", () => {
  const runner = unitAt(0, 0, 1);
  const friend = unitAt(0, 3, 0, 300);
  const state = board([runner, friend]);
  const before = positionsOf(state);
  runner.x = 1;

  sendTrains(state, before);

  equal(friend.hp, 100);
  ok(!friend.knockedOut);
  // Player 0 is pushed back toward the left.
  equal(friend.x, 2);
});

test("sendTrains: the train vaporizes the bodies already lying in its column", () => {
  const runner = unitAt(0, 0, 1);
  const body = unitAt(1, 3, 4);
  body.knockedOut = true;
  body.hp = 0;
  const state = board([runner, body]);
  const before = positionsOf(state);
  runner.x = 1;

  const { stomped, events } = sendTrains(state, before);

  deepEqual(
    stomped.map((u) => u.id),
    [body.id],
  );
  deepEqual(events, [{ type: "stomp", unitId: body.id }]);
  deepEqual(state.units, [runner]);
});

test("sendTrains: a unit that started the action on its square sends nothing; one new to the board does", () => {
  const sitter = unitAt(0, 1, 3);
  const victim = unitAt(1, 3, 2, 100);
  const state = board([sitter, victim]);

  equal(sendTrains(state, positionsOf(state)).trains.length, 0);
  equal(victim.hp, 100);

  // Deployed (or raised) straight onto the square: it wasn't there before.
  equal(sendTrains(state, new Map()).trains.length, 1);
  deepEqual(state.units, [sitter]);
});

test("sendTrains: nothing without a SendTrain square, a linkTarget, or a TrainHazard type", () => {
  const runner = unitAt(0, 0, 2);
  const victim = unitAt(1, 3, 2, 100);
  const tiles: PremiumTile[] = [
    { type: "SendTrain", x: 1, y: 2 },
    { type: "Power", x: 1, y: 0 },
  ];
  for (const [x, y, trainHazard] of [
    [1, 2, HAZARD],
    [1, 0, HAZARD],
    [1, 3, null],
  ] as const) {
    const state = gameState([runner, victim], {
      premiumTiles: [...tiles, SWITCHES[0]],
      trainHazard,
    });
    const before = positionsOf(state);
    runner.x = x;
    runner.y = y;
    equal(sendTrains(state, before).trains.length, 0, `${x},${y}`);
    runner.x = 0;
    runner.y = 2;
  }
  equal(victim.hp, 100);
});

test("sendTrains: the train is the side's that sent it - the other side's runner sends one that holds its own side at 100 HP and knocks out the rest", () => {
  const runner = unitAt(1, 7, 0);
  const own = unitAt(1, 5, 1, 300);
  const enemy = unitAt(0, 5, 3, 300);
  const state = board([runner, own, enemy]);
  const before = positionsOf(state);
  runner.x = 8;

  const { trains } = sendTrains(state, before);

  equal(trains[0].owner, 1);
  equal(own.hp, 100);
  ok(!state.units.includes(enemy));
});

test("sendTrains: a unit only a train pushed onto a square sends nothing - a train never sets off another", () => {
  const tiles: PremiumTile[] = [
    { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
    { type: "SendTrain", x: 4, y: 1, linkTarget: 6 },
  ];
  const sender = unitAt(0, 0, 3);
  const bystander = unitAt(1, 3, 1);
  const state = gameState([sender, bystander], {
    premiumTiles: tiles,
    trainHazard: HAZARD,
  });
  const before = positionsOf(state);
  sender.x = 1;

  equal(sendTrains(state, before).trains.length, 1);
  deepEqual([bystander.x, bystander.y], [4, 1]);
});

test("sendTrains: the square's type is matched whatever its case", () => {
  equal(SEND_TRAIN, "sendtrain");
  const runner = unitAt(0, 0, 0);
  const state = gameState([runner], {
    premiumTiles: [{ type: "sendtrain", x: 0, y: 1, linkTarget: 5 }],
    trainHazard: HAZARD,
  });
  const before = positionsOf(state);
  runner.y = 1;
  deepEqual(sendTrains(state, before).trains[0].impact, { x: 5, y: 2 });
});

test("sendTrains: two units on two squares send two trains, each landing before the next - and one an earlier train moved off its square, or stomped, sends nothing", () => {
  // The first train (column 3) runs over the second square, at (3,1),
  // where a unit that moved there stands; it's pushed off it.
  const tiles: PremiumTile[] = [
    { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
    { type: "SendTrain", x: 3, y: 1, linkTarget: 6 },
    { type: "SendTrain", x: 8, y: 0, linkTarget: 5 },
  ];
  const first = unitAt(0, 0, 3);
  const pushed = unitAt(1, 3, 0);
  const third = unitAt(0, 8, 1);
  const state = gameState([first, pushed, third], {
    premiumTiles: tiles,
    trainHazard: HAZARD,
  });
  const before = positionsOf(state);
  first.x = 1;
  pushed.y = 1;
  third.y = 0;

  const { trains } = sendTrains(state, before);

  deepEqual(
    trains.map((t) => t.impact.x),
    [3, 5],
  );
  deepEqual([pushed.x, pushed.y], [4, 1]);
  equal(pushed.hp, 600);

  // Pushed by the first train back onto the square it started the action
  // on - a SendTrain square itself - it's where it began, so it sends
  // nothing.
  const homeTiles: PremiumTile[] = [
    { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
    { type: "SendTrain", x: 4, y: 1, linkTarget: 6 },
  ];
  const sender = unitAt(0, 0, 3);
  const homing = unitAt(1, 4, 1);
  const homeState = gameState([sender, homing], {
    premiumTiles: homeTiles,
    trainHazard: HAZARD,
  });
  const homeBefore = positionsOf(homeState);
  sender.x = 1;
  homing.x = 3;
  equal(sendTrains(homeState, homeBefore).trains.length, 1);
  deepEqual([homing.x, homing.y], [4, 1]);

  // Stomped by the first train: gone, and sends nothing.
  const doomed = unitAt(1, 3, 0, 100);
  const runner = unitAt(0, 0, 3);
  const state2 = gameState([runner, doomed], {
    premiumTiles: tiles,
    trainHazard: HAZARD,
  });
  const before2 = positionsOf(state2);
  runner.x = 1;
  doomed.y = 1;
  equal(sendTrains(state2, before2).trains.length, 1);
});

test("resolveTrain: works it out without touching the state", () => {
  const victim = unitAt(0, 3, 4, 100);
  const state = board([victim]);
  const snapshot = JSON.stringify(state);
  const train = resolveTrain(state, HAZARD, { x: 1, y: 1 }, 3, 1);
  equal(JSON.stringify(state), snapshot);
  equal(train.owner, 1);
  deepEqual(train.cast.stomped, [victim.id]);
});

test("positionsOf: every unit's square, by id", () => {
  const a = unitAt(0, 1, 2);
  const b = unitAt(1, 3, 4);
  deepEqual(
    [...positionsOf(board([a, b]))],
    [
      [a.id, { x: 1, y: 2 }],
      [b.id, { x: 3, y: 4 }],
    ],
  );
});

test("applyMoveVerbose: moving onto a SendTrain square sends the train, for the one move's AP", () => {
  const runner = unitAt(0, 1, 2);
  const medics = [0, 1, 2, 3, 4].map((y) => unitAt(1, 3, y, 100));
  const state = board([runner, ...medics]);

  const { state: next, events } = applyMoveVerbose(state, {
    kind: "move",
    unitId: runner.id,
    x: 1,
    y: 3,
  });

  equal(next.ap, 4);
  equal(next.koCount, 5);
  equal(next.units.length, 1);
  equal(events.filter((e) => e.type === "stomp").length, 5);
  // The input state is untouched.
  equal(state.units.length, 6);
});

test("applyMoveVerbose: an attack's knockback onto a SendTrain square sends a train for the side of the unit pushed there", () => {
  const shover = createUnit(
    "s",
    unitStats({ power: 100, attack: { knockback: 1 } }),
    1,
    3,
    3,
  );
  const target = unitAt(0, 2, 3);
  const victim = unitAt(1, 3, 0, 300);
  const state = board([shover, target, victim]);
  state.activePlayer = 1;

  const { state: next } = applyMoveVerbose(state, {
    kind: "attack",
    unitId: shover.id,
    targetId: target.id,
  });

  const moved = next.units.find((u) => u.id === target.id)!;
  deepEqual([moved.x, moved.y], [1, 3]);
  // Player 0's train: the shover, in the column, isn't spared...
  equal(next.units.find((u) => u.id === shover.id)!.hp, 600);
  // ...and its teammate on 300 is knocked out and stomped.
  ok(!next.units.some((u) => u.id === victim.id));
});

test("applyMoveVerbose: the link check after the action sees the train - a medic it damaged, or stomped, loses its link", () => {
  const ubercharge = buffSpec({
    name: "tf2-ubercharge",
    unequipWithOngoingEnd: true,
  });
  const medicStats = unitStats({
    heal: healSpec({ linkedFullHealthAttach: ubercharge }),
    ongoing: ongoingSpec(),
  });
  for (const [hp, gone] of [
    [1000, false],
    [100, true],
  ] as const) {
    const medic = createUnit("m", medicStats, 1, 3, 1, hp / 1000);
    const ally = unitAt(1, 4, 1);
    medic.linkedTo = ally.id;
    attachBuff(ally, ubercharge, medic.id);
    const runner = unitAt(0, 1, 2);
    const state = board([runner, medic, ally]);

    const { state: next, events } = applyMoveVerbose(state, {
      kind: "move",
      unitId: runner.id,
      x: 1,
      y: 1,
    });

    equal(
      next.units.some((u) => u.id === medic.id),
      !gone,
      `hp ${hp}`,
    );
    deepEqual(next.units.find((u) => u.id === ally.id)!.buffs, []);
    ok(events.some((e) => e.type === "unlink" && e.unitId === medic.id));
  }
});

test("applyMoveVerbose: a move that lands on no SendTrain square, or ending the turn, sends nothing", () => {
  const walker = unitAt(0, 0, 0);
  const victim = unitAt(1, 3, 2, 100);
  const state = board([walker, victim]);
  const walked = applyMoveVerbose(state, {
    kind: "move",
    unitId: walker.id,
    x: 2,
    y: 2,
  });
  deepEqual(walked.events, []);
  equal(walked.state.units.length, 2);
  deepEqual(applyMoveVerbose(state, { kind: "endTurn" }).events, []);
});
