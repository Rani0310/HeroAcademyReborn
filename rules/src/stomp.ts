import type { GameState, Unit } from "./state.js";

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
