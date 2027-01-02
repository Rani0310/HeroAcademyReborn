import type { UnitStats, GameSettings, BuffSpec } from "./types.js";

export interface Board {
  width: number;
  height: number;
}

/**
 * One premium/special square on the board, from a puzzle's
 * `<premiumTiles><premiumTile type="Power" x="2" y="2"/>`. `type` is the
 * raw XML value (case varies between puzzles - compare lowercased). The
 * bonus magnitude comes from `GameSettings.premiumTileAmounts`, not here.
 */
export interface PremiumTile {
  type: string;
  x: number;
  y: number;
  /**
   * A SendTrain square's `linkTarget`: the column its train runs down (the
   * premium tile record's `+0x10`, parsed at 0x48af2b). Absent on every
   * other square; a SendTrain square without one sends nothing here - no
   * shipped board leaves it out, so the original's default isn't traced.
   */
  linkTarget?: number;
}

/**
 * One square of a side's deploy zone, from a board's
 * `<deployZone><tile x="" y=""/></deployZone>`. The board lists side 0's;
 * the original works side 1's out by mirroring each x (`width - x - 1`,
 * the board's slot `0xd8`, FUN_00478990 at 0x4789ba), and the client hands
 * the rules both (see client sides.ts withMirroredOpponentZone).
 */
export interface DeployTile {
  x: number;
  y: number;
  player: number;
}

export function inBounds(board: Board, x: number, y: number): boolean {
  return x >= 0 && x < board.width && y >= 0 && y < board.height;
}

/** One buff currently riding on a unit: which buff, and who put it there. */
export interface ActiveBuff {
  spec: BuffSpec;
  /** id of the unit that applied it (its caster) - for "one per caster" rules and cleanup on the caster's death. */
  sourceUnitId: number;
  /**
   * Set when the other side put it there - the buff's own player in the
   * original (`+0x2c`). The source alone can't say: it may have left the
   * board since, and an item thrown at an enemy (the TF2 jarate) has none
   * but the unit it's on. See buffs.ts buffsFrom.
   */
  byEnemy?: true;
}

/** A unit type's stats plus this instance's state (HP, position, buffs). */
export interface Unit {
  id: number;
  typeName: string;
  stats: UnitStats;
  player: number;
  x: number;
  y: number;
  maxHp: number;
  hp: number;
  knockedOut: boolean;
  /**
   * How many of its side's turns have ended with it lying knocked out -
   * the original's entity `+0x40`, which its KO routine zeroes as it
   * knocks the unit out (FUN_00448ee0, 0x449092) and its turn end counts
   * up (FUN_0045a160, 0x45a219). See moves.ts expireBodies.
   */
  koTurns: number;
  buffs: ActiveBuff[];
  /**
   * Bodies this unit has consumed so far (a `<SoulLeech/>` wraith), at most
   * SOUL_LEECH_MAX_CONSUMES - the original's entity `+0x64`. Each one adds
   * SOUL_LEECH_POWER to its Power (see effectiveStat); the max HP it gained
   * is already in `maxHp`. Kept through a knockout and a revive: the
   * original's KO routine never resets it.
   */
  soulsConsumed: number;
  /**
   * The charges the unit holds, the original's entity `+0x54`: its type's
   * `maxCharge` from the start (0x443365), less each attack's `chargeCost`
   * (see AttackSpec.chargeCost), and topped back up to `maxCharge` as its
   * side's turn ends, unless it's knocked out (see moves.ts
   * refillCharges). The Barbed Crystal's one charge is its thorns.
   */
  charge: number;
  /**
   * The id of the ally this unit's heal is linked to - the TF2 medic's
   * link, the original's entity `+0x6c` - or null for none. See heal.ts.
   */
  linkedTo: number | null;
}

/**
 * The single source of truth for one match: every unit, whose turn's AP
 * is being spent, and the outcome once there is one. Unlike src/model.js's
 * GameState, this carries no UI-selection state (selectedUnit, moveRange,
 * undo history) and no puzzle-script state (activeSection) - those are
 * client/puzzle-engine concerns that sit on top of this, not inside it.
 */
export interface GameState {
  board: Board;
  settings: GameSettings;
  /** The board's premium/special squares for this match (see PremiumTile). Empty for a puzzle with none. Immutable once set - board layout, not per-turn state. */
  premiumTiles: PremiumTile[];
  /**
   * The type a SendTrain square sends down its column: database.xml's
   * `TrainHazard`, which the original looks up by that very name when the
   * train is sent (0x43588d). Null where there's no such type, and then no
   * square sends anything. Shared reference data, like `premiumTiles`.
   */
  trainHazard: UnitStats | null;
  /**
   * Both sides' deploy zones (see DeployTile). Empty for a board with none.
   * Board layout, like `premiumTiles`. A unit may never step onto the other
   * side's zone - see inOtherSidesZone.
   */
  deployZone: DeployTile[];
  units: Unit[];
  activePlayer: number;
  /** AP remaining for activePlayer this turn. */
  ap: number;
  /**
   * Knockouts so far, for a puzzle's `<onKO count="..">`. A revive doesn't
   * take one back: the original's KO trigger only counts up, one for each
   * unit an action leaves on 0 HP (PuzzleKOTrigger, 0x4a4190, raised by
   * FUN_0049f7b0), and only a reset zeroes it.
   */
  koCount: number;
  /**
   * Those knockouts by the knocked-out unit's type name ("knight": 1), for
   * a puzzle's `<onKO protoName="knight">` - the original's KO trigger only
   * counts a unit whose type is named that (PuzzleKOTrigger, 0x4a4190).
   */
  koCountByType: Record<string, number>;
  /** Knocked-out units stomped so far (see stomp.ts), for a puzzle's `<onStomp count="..">`. */
  stompCount: number;
  /**
   * The unit whose attacks this turn's latest actions were, and how many
   * in a row - null when the latest action wasn't an attack (or there's
   * been none this turn). The original keeps the turn's actions in a list,
   * and a unit's RepeatedAttackBonus counts the attacks by that unit right
   * before the current action (FUN_0044d140 at 0x44d50b-0x44d560). See
   * noteAction.
   */
  attackStreak: { unitId: number; count: number } | null;
  // Real match win conditions (as opposed to a puzzle's scripted victory/
  // defeat triggers) haven't been reverse-engineered yet - see
  // re/README.md. Nothing sets this today; it's here so callers don't have
  // to special-case its absence once a real win condition is known.
  gameOver: "victory" | "defeat" | null;
}

let nextUnitId = 1;

/**
 * `amount` rounded to the nearest multiple of 5. The original keeps every
 * HP value on a multiple of 5: all HP changes - damage, heals, leech,
 * revives - go through one pool mutator (FUN_004490e0) that rounds the
 * change this way first, and a puzzle's partial starting HP is rounded the
 * same way (FUN_00477630). Effective power ends on the same step
 * (FUN_0044d140). A whole-number `amount` never lands on a tie.
 */
export function roundToFive(amount: number): number {
  return Math.floor(amount / 5 + 0.5) * 5;
}

/**
 * Makes every unit made from now on number past each of `units`: for a
 * board loaded from elsewhere (an online game's, saved by another player's
 * game, which numbered its own units), so a unit deployed onto it never
 * takes a number one already has.
 */
export function continueUnitIds(units: readonly { id: number }[]): void {
  for (const unit of units) nextUnitId = Math.max(nextUnitId, unit.id + 1);
}

export function createUnit(
  typeName: string,
  stats: UnitStats,
  player: number,
  x: number,
  y: number,
  healthFraction = 1.0,
): Unit {
  const unit: Unit = {
    id: nextUnitId++,
    typeName,
    stats,
    player,
    x,
    y,
    maxHp: stats.hitpoints,
    hp: stats.hitpoints,
    knockedOut: false,
    koTurns: 0,
    buffs: [],
    soulsConsumed: 0,
    charge: stats.maxCharge,
    linkedTo: null,
  };
  applyStartingHealth(unit, healthFraction);
  return unit;
}

/**
 * How much `spec` adds to `unit`'s max HP: its MaxHitpoints effects
 * applied to the unit's type's own Hitpoints alone, the whole-number
 * difference - armor's ×1.1 on a 1000 HP knight is 100. The original's
 * max-HP getter (FUN_0044dbf0) works each buff out this way on its own
 * (`FUN_0048ce00` on the type's Hitpoints, truncated at 0x44dcdb), so two
 * ×1.1s add 100 each, not 210.
 */
export function maxHpGain(unit: Unit, spec: BuffSpec): number {
  const base = unit.stats.hitpoints;
  let value = base;
  for (const effect of spec.effects) {
    if (effect.kind === "modifyStat" && effect.stat === "maxHitpoints") {
      value =
        effect.mode === "add" ? value + effect.value : value * effect.value;
    }
  }
  return Math.trunc(value) - base;
}

/**
 * `unit`'s max HP with what it carries: `maxHp` (its type's Hitpoints and
 * what it has grown by - a wraith's consumes, a Tribe unit's Bloodrage,
 * the original's `+0x60`) plus each buff's maxHpGain, rounded to 5
 * (FUN_0044dbf0 at 0x44dd22-0x44dd52). A loss counts too - the Monk's
 * debuff takes a quarter of the type's Hitpoints off - unless `onlyGains`,
 * which skips any buff that would lower it (0x44dce2-0x44dcf3). 62 of the
 * getter's 66 calls count losses; the 4 that don't are the health bar's
 * (see client render.ts #drawHealthBar).
 */
export function maxHpOf(unit: Unit, onlyGains = false): number {
  let gear = 0;
  for (const { spec } of unit.buffs) {
    const gain = maxHpGain(unit, spec);
    if (gain > 0 || !onlyGains) gear += gain;
  }
  return roundToFive(unit.maxHp + gear);
}

/**
 * Puts `unit` on its share of its max HP, as a puzzle's `healthFraction`
 * does: trunc(max * fraction), rounded to a multiple of 5 (a 0.34
 * priestess starts on 270, not 272), against the max HP with what it
 * carries - the original applies it after a preplace's gear
 * (FUN_00477630 at 0x4778ac-0x477922, the getter FUN_0044dbf0). A share
 * that rounds to 0 knocks it out, through the KO routine FUN_00448ee0
 * (0x477920): it starts as a body. A fraction of 1 or more leaves it be.
 */
export function applyStartingHealth(unit: Unit, fraction: number): void {
  if (fraction >= 1) return;
  unit.hp = roundToFive(Math.trunc(maxHpOf(unit) * fraction));
  unit.knockedOut = unit.hp <= 0;
}

export function unitAt(state: GameState, x: number, y: number): Unit | null {
  return (
    state.units.find((u) => !u.knockedOut && u.x === x && u.y === y) ?? null
  );
}

/**
 * Whether (x, y) is in the deploy zone of `unit`'s other side, where no
 * standing unit may go: the original's move check FUN_00445430 asks the
 * board's slot `0xd8` about `1 - player` (0x445506) and refuses the square
 * if it's there. That check covers a walk, a Teleporter jump and every
 * push of a standing unit (the push check FUN_00478810 runs it for states
 * 2-5); a knocked-out body is pushed without it.
 */
export function inOtherSidesZone(
  state: GameState,
  unit: Pick<Unit, "player">,
  x: number,
  y: number,
): boolean {
  return state.deployZone.some(
    (t) => t.player !== unit.player && t.x === x && t.y === y,
  );
}

/**
 * Whether `player`'s attacks can hit `unit`: it's on the other side, or its
 * type is `<AttackableByAll/>` (the bamboo) - the original's FUN_0044e840,
 * which its targeting check, its attack resolver and its chain all ask.
 */
export function attackableBy(
  unit: Pick<Unit, "player" | "stats">,
  player: number,
): boolean {
  return unit.player !== player || unit.stats.attackableByAll;
}

/** Every standing unit `player`'s attacks can hit - see attackableBy. */
export function attackableUnitsOf(state: GameState, player: number): Unit[] {
  return state.units.filter((u) => !u.knockedOut && attackableBy(u, player));
}

/**
 * A cheap clone for search: AI move generation will call this thousands of
 * times per turn, so this copies plain fields directly instead of using
 * structuredClone, which is correct but measurably slower at that scale.
 */
export function cloneState(state: GameState): GameState {
  return {
    board: state.board,
    settings: state.settings,
    // Shared refs: board layout, never mutated after setup.
    premiumTiles: state.premiumTiles,
    trainHazard: state.trainHazard,
    deployZone: state.deployZone,
    // The buffs array is copied (attack resolution adds/removes entries),
    // but each ActiveBuff and its `spec` are shared - specs are immutable
    // reference data.
    units: state.units.map((u) => ({ ...u, buffs: u.buffs.slice() })),
    activePlayer: state.activePlayer,
    ap: state.ap,
    koCount: state.koCount,
    koCountByType: { ...state.koCountByType },
    stompCount: state.stompCount,
    attackStreak: state.attackStreak,
    gameOver: state.gameOver,
  };
}

/**
 * Records an action on `state.attackStreak`, mutating `state`: an attack
 * by `attackerId` makes one more in that unit's run, anything else (null)
 * ends the run. In the original the run is the attacks by the same unit
 * right before the current action in the turn's list, so any other action,
 * whoever makes it, breaks it (FUN_0044d140 at 0x44d540-0x44d560).
 */
export function noteAction(state: GameState, attackerId: number | null): void {
  const run = state.attackStreak;
  state.attackStreak =
    attackerId === null
      ? null
      : {
          unitId: attackerId,
          count: run?.unitId === attackerId ? run.count + 1 : 1,
        };
}
