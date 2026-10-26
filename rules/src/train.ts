import type { GridPos, UnitStats } from "./types.js";
import type { GameState, Unit } from "./state.js";
import type { AreaCastResult, GameEvent } from "./combat.js";
import { resolveAreaCast, applyAreaCastResult } from "./combat.js";

// The TF2 board's trains. A SendTrain premium square (type 10) sends a
// train down the column its `linkTarget` names whenever an action leaves a
// unit on it that wasn't there when the action began. Ported from the
// Steam build's action executor FUN_0042bb40, which after every action
// that isn't itself a train (record `+0xc4`) goes through the action's
// records (0x42cb8e-0x42cc00) and hands each to FUN_00435780: when the
// record's unit now stands on a SendTrain square, on a different square
// from the one its record noted when the action first touched it
// (`+0x18`, set by FUN_0042a050 as the record is made; a unit new to the
// board starts off it), it makes a `TrainHazard` entity for that unit's
// side and runs a CastPower action by it at (linkTarget, 2) through the
// executor there and then. The train is a cast like any other (combat.ts
// resolveAreaCast): the hazard's `<BonusRange Y="2"/>` makes its blast the
// whole column, its Power 400 hits everyone in it - its own side too
// (AOEFriendlyFire), but never below CAST_ALLY_HP_FLOOR - `<AutoStomp/>`
// stomps whoever it knocks out, `<Vaporize/>` stomps the bodies already
// lying there, and its knockback="1" pushes the rest a square aside. See
// re/README.md "The TF2 train".

/** The premium square type that sends a train, lowercased (type 10, "SendTrain" at 0x522b54). */
export const SEND_TRAIN = "sendtrain";

/** The row a train's cast is aimed at (FUN_00435780 at 0x43590a); its `Y="2"` box spans the board's five rows from there. */
export const TRAIN_ROW = 2;

/** One train: the square that sent it, where its cast landed, whose it is, and what it did. */
export interface TrainResult {
  switchTile: GridPos;
  /** (linkTarget, TRAIN_ROW). */
  impact: GridPos;
  /** The side of the unit that landed on the square - the train entity is made for it (0x4358b8). */
  owner: number;
  cast: AreaCastResult;
}

/** Where every unit stands, by id - an action's starting squares, for sendTrains. */
export function positionsOf(state: GameState): Map<number, GridPos> {
  return new Map(state.units.map((u) => [u.id, { x: u.x, y: u.y }]));
}

/**
 * The column a SendTrain square at (x, y) sends its train down, or null
 * when there's no such square there (or it has no linkTarget).
 */
function trainColumnAt(state: GameState, x: number, y: number): number | null {
  const tile = state.premiumTiles.find(
    (t) => t.x === x && t.y === y && t.type.toLowerCase() === SEND_TRAIN,
  );
  return tile?.linkTarget ?? null;
}

/**
 * Works out the train `owner`'s side sends from `switchTile` down
 * `column`, without touching `state`: `hazard`'s cast at (column,
 * TRAIN_ROW), by its own stats - its base Power, as every cast uses
 * (0x42c577).
 */
export function resolveTrain(
  state: GameState,
  hazard: UnitStats,
  switchTile: GridPos,
  column: number,
  owner: number,
): TrainResult {
  const impact = { x: column, y: TRAIN_ROW };
  const cast = resolveAreaCast(state, impact, {
    casterPlayer: owner,
    power: hazard.power,
    damageType: hazard.damageType,
    aoeRadius: hazard.aoeRadius,
    aoeUsesGridDistance: hazard.attack.aoeUsesGridDistance,
    aoeFriendlyFire: hazard.attack.aoeFriendlyFire,
    knockback: hazard.attack.knockback,
    attachOnHit: hazard.attack.attachOnHit,
    bonusRange: hazard.bonusRange,
    autoStomp: hazard.autoStomp,
    vaporize: hazard.vaporize,
  });
  return {
    switchTile: { x: switchTile.x, y: switchTile.y },
    impact,
    owner,
    cast,
  };
}

/**
 * Sends every train the action that started from `before` (see
 * positionsOf) has set off, mutating `state`: one for each unit that has
 * moved since - or is new to the board - checked in `state.units` order,
 * each against where it stands at its turn, so a train that pushes a unit
 * off its square first sends nothing for it. Each train lands before the
 * next is worked out. A train's own push never sends another (the train
 * record's `+0xc4` skips the check, 0x42cb8e). Nothing without a
 * `state.trainHazard`.
 *
 * Returns the trains, the units they killed outright (`<DiesOnKnockOut/>`,
 * see applyAreaCastResult), the units they stomped - both already off the
 * board - and their events in order.
 *
 * Not modelled: the original goes by the order the action's records were
 * made, and also checks a unit the action only hit, which a train could
 * then push onto a square of its own. Both only matter when one action
 * sends two trains.
 */
export function sendTrains(
  state: GameState,
  before: ReadonlyMap<number, GridPos>,
): {
  trains: TrainResult[];
  died: Unit[];
  stomped: Unit[];
  events: GameEvent[];
} {
  const out = {
    trains: [] as TrainResult[],
    died: [] as Unit[],
    stomped: [] as Unit[],
    events: [] as GameEvent[],
  };
  const hazard = state.trainHazard;
  if (!hazard) return out;
  const movers = state.units.filter((u) => {
    const from = before.get(u.id);
    return !from || from.x !== u.x || from.y !== u.y;
  });
  for (const unit of movers) {
    const from = before.get(unit.id);
    const column = trainColumnAt(state, unit.x, unit.y);
    if (column === null || !state.units.includes(unit)) continue;
    if (from && from.x === unit.x && from.y === unit.y) continue;
    const train = resolveTrain(state, hazard, unit, column, unit.player);
    out.stomped.push(
      ...state.units.filter((u) => train.cast.stomped.includes(u.id)),
    );
    out.died.push(...applyAreaCastResult(state, train.cast));
    out.events.push(...train.cast.events);
    out.trains.push(train);
  }
  return out;
}
