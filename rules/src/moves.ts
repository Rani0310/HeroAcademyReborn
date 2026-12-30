import type { GameState, Unit } from "./state.js";
import { cloneState, noteAction } from "./state.js";
import { computeMoveRange, computeAttackTargets } from "./queries.js";
import type { GameEvent } from "./combat.js";
import { resolveAttack, applyAttackResult } from "./combat.js";
import type { LinkCheck } from "./heal.js";
import {
  computeHealTargets,
  resolveHeal,
  applyHealResult,
  endBrokenLinks,
} from "./heal.js";
import {
  computeAllyAbilityTargets,
  resolveAllyAbility,
  applyAllyAbilityResult,
} from "./ally-ability.js";
import { stompUnder } from "./stomp.js";
import { positionsOf, sendTrains } from "./train.js";
import { regrow, sprout } from "./growth.js";
import { hatch, hatchEvents, isCommanded } from "./sands.js";
import {
  attachTurnEndBuffs,
  consumeMoveBuffs,
  dropEndOfTurnBuffs,
} from "./buffs.js";

// A turn is up to `settings.actionPointsPerTurn` (5, per settings.xml)
// atomic moves - not exactly that many, since a player can stop early.
// Move and Attack are independent 1-AP actions per unit, not a single
// per-unit turn (see ../../src/game-controller.js and re/README.md), so a
// "sequence of moves" is a flat list of these, not one-per-unit.

export type Move =
  | { kind: "move"; unitId: number; x: number; y: number }
  | { kind: "attack"; unitId: number; targetId: number }
  /** A healer restoring HP to a hurt ally, or reviving a knocked-out one. */
  | { kind: "heal"; unitId: number; targetId: number }
  /** A unit's `<AllyAbility>` aimed at one of its own side - the ninja trading tiles with an ally. */
  | { kind: "allyAbility"; unitId: number; targetId: number }
  | { kind: "endTurn" };

/**
 * Every atomic move `state.activePlayer` could make right now: one entry
 * per (unit, reachable tile), (unit, attackable target), (unit,
 * healable/revivable ally) and (unit, ally its ally ability reaches), plus always
 * the option to end the turn early. This is the move generator both the
 * human-facing UI (for move-range/attack-target highlighting) and the AI
 * (for search) are meant to share - see rules/README or ai/'s design doc
 * once it exists.
 */
export function generateMoves(state: GameState): Move[] {
  if (state.gameOver || state.ap <= 0) return [{ kind: "endTurn" }];

  const moves: Move[] = [{ kind: "endTurn" }];
  for (const unit of state.units) {
    // One of the other side's under the Whisperer's hold can move or attack
    // for the side whose turn it is, but not heal or use an ability.
    const commanded = isCommanded(state, unit);
    if (unit.knockedOut) continue;
    if (unit.player !== state.activePlayer && !commanded) continue;

    for (const key of computeMoveRange(state, unit)) {
      const [x, y] = key.split(",").map(Number);
      moves.push({ kind: "move", unitId: unit.id, x, y });
    }
    for (const target of computeAttackTargets(state, unit)) {
      moves.push({ kind: "attack", unitId: unit.id, targetId: target.id });
    }
    if (commanded) continue;
    for (const target of computeHealTargets(state, unit)) {
      moves.push({ kind: "heal", unitId: unit.id, targetId: target.id });
    }
    for (const target of computeAllyAbilityTargets(state, unit)) {
      moves.push({ kind: "allyAbility", unitId: unit.id, targetId: target.id });
    }
  }
  return moves;
}

/**
 * Applies one atomic move and returns a new state - never mutates
 * `state`, so callers (search included) can hold onto earlier states
 * freely. Ends the turn (switches activePlayer, resets ap) once ap
 * reaches 0 or the player chooses `endTurn`. Use `applyMoveVerbose` when
 * you also need the event list (e.g. to drive animations).
 */
export function applyMove(state: GameState, move: Move): GameState {
  return applyMoveVerbose(state, move).state;
}

/**
 * `applyMove` plus the flat list of what happened (damage, knockback,
 * leech, KOs, heals, revives, teleports, stomps, the Bloodrage a stomp sets
 * off, the trains it sends - see train.ts), and the Wildwood's healing and
 * growing if it ended the turn (see growAtTurnEnd). `events` is empty for
 * any other `endTurn`, and for a `move` unless it stomps someone, uses up a
 * buff or sends a train.
 * The client's
 * animation layer and the puzzle engine's triggers consume this instead
 * of diffing states; AI search can ignore it and call `applyMove`.
 */
export function applyMoveVerbose(
  state: GameState,
  move: Move,
): { state: GameState; events: GameEvent[] } {
  const next = cloneState(state);
  const before = positionsOf(next);
  let events: GameEvent[] = [];
  // What the action did, for the link check that ends it - null for
  // ending the turn, which isn't an action.
  let check: Omit<LinkCheck, "events"> | null = null;

  if (move.kind === "move") {
    const unit = next.units.find((u) => u.id === move.unitId);
    if (!unit) throw new Error(`applyMove: no unit with id ${move.unitId}`);
    const { stomped, enraged } = stompUnder(next, unit, move.x, move.y);
    events = [
      ...stomped.map((u): GameEvent => ({ type: "stomp", unitId: u.id })),
      ...enraged.map((a): GameEvent => ({
        type: "buffAttached",
        unitId: a.unitId,
        buffName: a.spec.name,
      })),
    ];
    unit.x = move.x;
    unit.y = move.y;
    // Then whatever its move uses up is gone - the sandvich's +2, the
    // sniper's crouch.
    for (const buffName of consumeMoveBuffs(unit)) {
      events.push({ type: "buffConsumed", unitId: unit.id, buffName });
    }
    next.ap -= next.settings.actionCosts.Move ?? 1;
    noteAction(next, null);
    check = { actorId: unit.id, kind: "move", targetId: null };
  } else if (move.kind === "attack") {
    const result = resolveAttack(next, move.unitId, move.targetId);
    applyAttackResult(next, result);
    events = [...result.events, ...(result.spiked?.events ?? [])];
    next.ap -= next.settings.actionCosts.Attack ?? 1;
    noteAction(next, move.unitId);
    check = { actorId: move.unitId, kind: "attack", targetId: move.targetId };
  } else if (move.kind === "heal") {
    const result = resolveHeal(next, move.unitId, move.targetId);
    applyHealResult(next, result);
    events = result.events;
    next.ap -= next.settings.actionCosts.Heal ?? 1;
    noteAction(next, null);
    check = { actorId: move.unitId, kind: "heal", targetId: move.targetId };
  } else if (move.kind === "allyAbility") {
    const result = resolveAllyAbility(next, move.unitId, move.targetId);
    applyAllyAbilityResult(next, result);
    events = result.events;
    next.ap -= next.settings.actionCosts.AllyAbility ?? 1;
    noteAction(next, null);
    check = { actorId: move.unitId, kind: "other", targetId: move.targetId };
  } else {
    next.ap = 0;
  }

  if (check) {
    // The executor sends any trains the action set off before it checks
    // the links (FUN_0042bb40: 0x42cbec, then 0x42cc07), so what a train
    // did counts there too.
    const trains = sendTrains(next, before);
    events = [...events, ...trains.events];
    events.push(
      ...endBrokenLinks(next, { ...check, events, gone: trains.stomped }),
    );
  }

  if (next.ap <= 0) {
    events = [...events, ...growAtTurnEnd(next, next.activePlayer)];
    refillCharges(next, next.activePlayer);
    attachTurnEndBuffs(next, next.activePlayer);
    dropEndOfTurnBuffs(next);
    next.activePlayer = next.activePlayer === 0 ? 1 : 0;
    next.ap = next.settings.actionPointsPerTurn;
    // A new turn starts a new list of actions.
    noteAction(next, null);
  }

  return { state: next, events };
}

/**
 * What a turn's end does to `player`'s side before anything else, mutating
 * `state`, and its events: the Wildwood's healing (growth.ts regrow), then
 * the bodies whose time is up go (expireBodies), and what grows on their
 * squares (growth.ts sprout) - which is too late to heal anyone until that
 * side's next turn end. Last, the other side's drums go off (sands.ts
 * hatch): whoever they knock out lies there until that side's next turn end.
 */
function growAtTurnEnd(state: GameState, player: number): GameEvent[] {
  const healed = regrow(state, player);
  const grown = sprout(state, expireBodies(state, player));
  return [
    ...healed,
    ...grown.map(({ unit, bodyId }): GameEvent => ({
      type: "sprout",
      unitId: unit.id,
      bodyId,
    })),
    ...hatchEvents(hatch(state, player)),
  ];
}

/**
 * Takes `player`'s knocked-out units off the board for good once they've
 * lain out through `settings.knockoutDeathThreshold` of their own side's
 * turn ends, mutating `state`, and returns them for the caller's visuals.
 * The original's turn end does this first (FUN_0045a160, run by
 * FUN_0045a030 at 0x45a054 for the player whose turn it was): it counts
 * each of that player's bodies' turns (entity `+0x40`, 0x45a219) and,
 * once that reaches settings.xml's threshold (`0x5a08dc`, 1: "number of
 * turns while in knocked out state before a unit dies for good"), plays
 * its Death (anim type 0x15, 0x45a2af) and puts it on the board's list of
 * the gone. So with the shipped 1, a body lasts its side's one turn to be
 * revived, and goes as that turn ends. It's no stomp, so `stompCount`
 * stays as it is.
 *
 * A destroyed crystal (`<VictoryUnit/>`) stays where it is, by the user's
 * word from the real game (2026-12-16). The loop above has no crystal test
 * of its own, but whether a destroyed crystal is in the state it counts
 * (9) was never checked.
 */
export function expireBodies(state: GameState, player: number): Unit[] {
  const expired: Unit[] = [];
  for (const unit of state.units) {
    if (unit.player !== player || !unit.knockedOut) continue;
    if (unit.stats.victoryUnit) continue;
    // A board saved before units carried the count has none: as good as 0.
    unit.koTurns = (unit.koTurns ?? 0) + 1;
    if (unit.koTurns >= state.settings.knockoutDeathThreshold) {
      expired.push(unit);
    }
  }
  if (expired.length > 0) {
    state.units = state.units.filter((u) => !expired.includes(u));
  }
  return expired;
}

/**
 * Tops `player`'s standing units back up to their full charges (see
 * state.ts Unit.charge), mutating `state`: what the original does as that
 * player's turn ends (FUN_0045a700, run by the turn-end routine
 * FUN_0045a030 for the player whose turn it was). A knocked-out unit is
 * left as it is. This is how a Barbed Crystal grows its thorns back.
 */
export function refillCharges(state: GameState, player: number): void {
  for (const unit of state.units) {
    if (unit.player === player && !unit.knockedOut) {
      unit.charge = unit.stats.maxCharge;
    }
  }
}
