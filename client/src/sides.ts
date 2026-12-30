// Which side of the board a unit fights for, and what follows from that:
// which way it faces, where the opponent deploys, and which enemies in range
// it can't actually hit. Split out of game-controller.ts, which uses all
// three.

import type { GameState, Unit } from "@heroacademy/rules";
import { enemyUnitsOf, inAttackReach, isCommanded } from "@heroacademy/rules";
import { HUMAN_PLAYER } from "./config.js";

/**
 * A unit's "true" rest facing: the human player's team always faces
 * right, the opponent's always faces left - fixed by player, not
 * position (a puzzle's own preplace data can put the human player's
 * units on both sides of the board at once, e.g. challenge000's player-0
 * units flank the player-1 cluster from x=3 and x=8, so this can't be
 * "whichever side of the board you're on"). Not reverse-engineered (see
 * README.md's "What's a placeholder") - no RE artifact documents the
 * original's actual facing rule.
 */
export function teamFacing(player: number): 1 | -1 {
  return player === HUMAN_PLAYER ? 1 : -1;
}

/**
 * The shipped puzzles only ever list the human player's (player 0) deploy
 * tiles. The board is left/right symmetric, so the opponent's deploy zone
 * is the human's reflected across the vertical centre line - derive it
 * here so it's visible even though there's no AI to play on it. Skipped
 * entirely if the puzzle already spells out any non-human deploy tile
 * (then its own data is authoritative), and a reflected tile that lands on
 * one the puzzle already lists is dropped rather than duplicated.
 */
export function withMirroredOpponentZone(
  zone: { x: number; y: number; player: number }[],
  boardWidth: number,
): { x: number; y: number; player: number }[] {
  if (zone.some((t) => t.player !== HUMAN_PLAYER)) return zone;
  const opponent = 1 - HUMAN_PLAYER;
  const mirrored = zone
    .map((t) => ({ x: boardWidth - 1 - t.x, y: t.y, player: opponent }))
    .filter((m) => !zone.some((t) => t.x === m.x && t.y === m.y));
  return [...zone, ...mirrored];
}

/**
 * Every enemy within `unit`'s reach (rules' inAttackReach: its min/max
 * range, and the TF2 sniper's whole row) that computeAttackTargets didn't
 * already return as a valid target - i.e. blocked by line of sight. The
 * original sets the same "blocked" flag for a target its reach test lets
 * through and its line of sight turns away (FUN_00444aa0 at 0x445096).
 * Allies are never included (no friendly fire, so an ally in range isn't
 * "blocked", it's just not a valid attack in the first place - no icon at
 * all). Shown with the "no" icon instead of the attack reticle - see
 * render.ts's #drawBlockedTargetIcon.
 */
export function computeBlockedTargets(
  game: GameState,
  unit: Unit,
  attackTargets: Unit[],
): Unit[] {
  const attackableIds = new Set(attackTargets.map((u) => u.id));
  // One under the Whisperer's hold strikes for the side whose turn it is.
  const side = isCommanded(game, unit) ? game.activePlayer : unit.player;
  return enemyUnitsOf(game, side).filter((enemy) => {
    return (
      enemy.id !== unit.id &&
      !attackableIds.has(enemy.id) &&
      inAttackReach(unit, enemy)
    );
  });
}
