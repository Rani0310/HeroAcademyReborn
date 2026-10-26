import type { GameState, Unit } from "./state.js";
import type { BuffAttachment } from "./combat.js";
import { attachBuff } from "./buffs.js";

// Stomping: a unit that lands on a knocked-out unit's tile, by moving or
// being deployed there, finishes it off for good. Ported from the Steam
// build's action executor FUN_0042bb40
// (re/findings/steam_ally_ability_big_0042bb40.c): its Deploy and Move
// cases both look up whatever entity is on the destination tile and, if
// there is one, hand it to FUN_0044f810, which moves it to the gone-for-good
// state (10) before the unit arrives. The move check (FUN_00445430) only
// lets a unit end its move on an occupied tile when the occupant is a KO'd
// body (state 9) whose type can be stomped (FUN_00445a30). There's no team
// check, so a unit stomps its own side's fallen as readily as the enemy's.
// The attack resolver FUN_004460d0 makes the same call for an attack aimed
// at a body, which is how a wraith consumes one (see soul-leech.ts).
// See re/README.md "Stomping".
//
// The same routine hands out the orcs' Bloodrage: when the other side
// stomps a body, each of its standing teammates whose type has
// `<Bloodrage>` gets a `bloodrageBuff` (see bloodrageFor, and re/README.md
// "Bloodrage").

/**
 * Stomps whatever lies knocked out on (x, y): takes it off the board for
 * good (it can't be revived after this) and counts it in `stompCount`. Call
 * it as a unit lands on the tile, or as an attack aimed at a body lands.
 * Returns the stomped units, normally none or one, so the caller can play
 * their visuals.
 */
export function stompAt(state: GameState, x: number, y: number): Unit[] {
  const stomped = state.units.filter(
    (u) => u.knockedOut && u.x === x && u.y === y,
  );
  if (stomped.length === 0) return stomped;
  state.units = state.units.filter((u) => !stomped.includes(u));
  state.stompCount += stomped.length;
  return stomped;
}

/**
 * The Bloodrage `stomper` sets off by stomping `bodies`, without changing
 * anything: for each body, one buff (its `bloodrage` spec, sourced to the
 * body) on every standing teammate of the body whose type has one - the
 * original's FUN_0044f810 at 0x44f993-0x44fb84. Nothing when the stomper
 * is on the body's own side (0x44f99e) or the body is a crystal
 * (0x44f97a), and never for a knocked-out teammate or a crystal. A unit
 * already carrying one gets another; nothing stops them stacking. Only the
 * stomper's side matters, so a stomper that isn't a unit on the board (a
 * train) passes just that.
 */
export function bloodrageFor(
  state: GameState,
  bodies: readonly Unit[],
  stomper: Pick<Unit, "player">,
): BuffAttachment[] {
  const out: BuffAttachment[] = [];
  for (const body of bodies) {
    if (body.player === stomper.player || body.stats.victoryUnit) continue;
    for (const unit of state.units) {
      const spec = unit.stats.bloodrage;
      if (
        spec &&
        unit.player === body.player &&
        !unit.knockedOut &&
        !unit.stats.victoryUnit
      ) {
        out.push({ unitId: unit.id, spec, sourceUnitId: body.id });
      }
    }
  }
  return out;
}

/**
 * Everything `stomper` landing on (x, y) - by moving or being deployed
 * there - does to what lies there: stompAt, then the Bloodrage it sets off
 * (bloodrageFor), attached at once. Returns both, for the caller's events
 * and visuals.
 */
export function stompUnder(
  state: GameState,
  stomper: Unit,
  x: number,
  y: number,
): { stomped: Unit[]; enraged: BuffAttachment[] } {
  const stomped = stompAt(state, x, y);
  const enraged = bloodrageFor(state, stomped, stomper);
  for (const { unitId, spec, sourceUnitId } of enraged) {
    attachBuff(
      state.units.find((u) => u.id === unitId)!,
      spec,
      sourceUnitId,
    );
  }
  return { stomped, enraged };
}
