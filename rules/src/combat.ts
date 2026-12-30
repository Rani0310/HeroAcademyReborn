import type {
  GridPos,
  BuffSpec,
  ChainSpec,
  BonusRange,
  SproutSpec,
} from "./types.js";
import type { GameState, Unit, ActiveBuff } from "./state.js";
import {
  inBounds,
  unitAt,
  roundToFive,
  createUnit,
  maxHpOf,
  inOtherSidesZone,
} from "./state.js";
import {
  blockerOf,
  mitigate,
  spikesFraction,
  manhattanDistance,
  isWounded,
  lungeLanding,
  attackRange,
} from "./queries.js";
import {
  effectiveStat,
  aurasOn,
  barrierCharges,
  attachBuff,
  crystalDamageBonus,
  unmodifiedPower,
} from "./buffs.js";
import { stompAt, bloodrageFor, apForStomp } from "./stomp.js";
import type { Sprouted } from "./growth.js";
import {
  OWN_CRYSTAL_FLOOR,
  OWN_CRYSTAL_SHARE,
  commandedView,
  holdOn,
  isCommanded,
} from "./sands.js";
import { sproutAt } from "./growth.js";
import { soulsGained, SOUL_LEECH_MAX_HP } from "./soul-leech.js";

// The combat pipeline: turns one "unit A attacks unit B" intent into a
// concrete list of what happens (damage per target, knockbacks, leech,
// KOs) without touching the state, then a separate step writes that plan
// into a state. Keeping resolve and apply split means the same core is
// used by applyMove() (on a cloned state, for AI search) and by the
// client's animation layer (which needs the event list to drive
// reactions) - see game-controller.ts's #attack().
//
// Single-target and AoE (stats.aoeRadius) hits are modeled, with linear
// or radial knockback, attacker leech, buff-aware stats (effectiveStat),
// barrier absorption, and on-hit buff attach/consume (AttachProto,
// ConsumeType). Chain jumps (wizard) would add more entries to `hits` the
// same way AoE does; the rest of the pipeline doesn't change when they
// do. Healing lives in heal.ts. Of <AttackInfo>'s conditional damage
// bonuses, backstab, assaultBoost, cutdownBonus and execute are done.

/**
 * A structured record of one thing that happened during a move, for
 * consumers that can't re-derive it from a state diff: the client's
 * animation layer (which hit landed, who got shoved where) and the puzzle
 * engine's triggers (onKO). Positions are grid tiles.
 */
export type GameEvent =
  | {
      type: "damage";
      unitId: number;
      amount: number;
      hpBefore: number;
      hpAfter: number;
    }
  | {
      type: "heal";
      unitId: number;
      amount: number;
      hpBefore: number;
      hpAfter: number;
      /** `leech` - the attacker's own drain; `heal` - a healer's target; `binding` - the healer's cut of a heal it cast (paladin); `transfer` - an ally's share of a power's damage (Soul Harvest, see TransferToAllies); `regrowth` - what a Wildwood turn's end gives back (see growth.ts). */
      source: "leech" | "heal" | "binding" | "transfer" | "regrowth";
    }
  /** A knocked-out unit stood back up at `hpAfter` (a revive). */
  | { type: "revive"; unitId: number; hpAfter: number }
  /** `unitId`'s max HP grew from `before` to `after`, ahead of the heal that comes with it: a wraith's consume, or a power's TransferToAllies. */
  | { type: "maxHp"; unitId: number; before: number; after: number }
  | { type: "knockback"; unitId: number; from: GridPos; to: GridPos }
  /** `unitId` vanished from `from` and reappeared on `to` - one half of a TeleportSwap (see ally-ability.ts). */
  | { type: "teleport"; unitId: number; from: GridPos; to: GridPos }
  /** The attacker `unitId` lunged from `from` to `to`, beside its target, before striking - a chieftain's Intercept (see AttackResult.lunge). */
  | { type: "lunge"; unitId: number; from: GridPos; to: GridPos }
  | { type: "ko"; unitId: number }
  /** A knocked-out unit was stomped - off the board for good (see stomp.ts). */
  | { type: "stomp"; unitId: number }
  /** `unitId` was raised where the stomped body `bodyId` lay - see AttackResult.raised. */
  | { type: "raise"; unitId: number; bodyId: number }
  /** `unitId` grew where the body `bodyId` lay - the Wildwood's Sapling, see growth.ts. */
  | { type: "sprout"; unitId: number; bodyId: number }
  /** `unitId` came up through the drum `drumId`, now gone - the Sunscour's wyrm, see sands.ts. */
  | { type: "hatch"; unitId: number; drumId: number }
  /**
   * A unit whose type `<DiesOnKnockOut/>` (the phantom, the bamboo) was
   * just knocked out, and so left the board for good on the spot, leaving no
   * body to revive or stomp. Follows its `ko` event - see applyHits.
   */
  | { type: "death"; unitId: number }
  /** A barrier buff absorbed the hit whole - `unitId` took no damage. */
  | { type: "blocked"; unitId: number }
  | { type: "buffAttached"; unitId: number; buffName: string }
  | { type: "buffConsumed"; unitId: number; buffName: string }
  /** `unitId`'s heal linked it to `targetId` - the TF2 medic's (see heal.ts). */
  | { type: "link"; unitId: number; targetId: number }
  /** `unitId`'s link to `targetId` ended (see heal.ts). */
  | { type: "unlink"; unitId: number; targetId: number };

/** What one attacked unit takes from a single attack. */
export interface Hit {
  unitId: number;
  /** HP actually taken off - never more than the unit had left. */
  damage: number;
  hpBefore: number;
  hpAfter: number;
  /** True when this hit brought the unit to 0 (it wasn't already out). */
  knockedOut: boolean;
  /** Final tile if the hit shoved the unit; absent if it stayed put. */
  knockbackTo?: GridPos;
  /** True if a barrier buff ate the hit (damage forced to 0). */
  blockedByBarrier: boolean;
  /** Where this hit stands in its unit's Combination Strike (see comboCount) - 0 when the striker isn't ComboCapable. From 2 it earns comboBonus and the client shows the number. */
  combo: number;
  /** For a chain's link after its target, where its bolt reaches it from (see chainArc). Absent for the target, whose bolt comes from the attacker, and for every other hit. */
  chainLink?: ChainLink;
}

/**
 * Where a chain's bolt reaches a unit from: the unit it forked off, and how
 * many hops into the chain that is - FUN_0044eb30's `+0xc`/`+0x10`, which
 * the resolver copies into the hit's record (`+0xbc`/`+0xc0`,
 * 0x447522-0x447536). The visuals draw the bolt from that unit
 * (FUN_004339d0 at 0x433c88) and land the hit 0.15s a hop in (0x42ebb3).
 */
export interface ChainLink {
  fromId: number;
  depth: number;
}

/** A buff to staple onto `unitId` when the result is applied. */
export interface BuffAttachment {
  unitId: number;
  spec: BuffSpec;
  sourceUnitId: number;
}

/** A buff to drop from `unitId` (by name, first match) when applied. */
export interface BuffRemoval {
  unitId: number;
  buffName: string;
  /** Only one `sourceUnitId` put there - what a link takes with it (see heal.ts). */
  sourceUnitId?: number;
}

/**
 * The full plan for one attack: every unit it hits, how much the attacker
 * heals back, the buffs to attach/remove, and the flat event list built
 * from all of it. Pure data - call `applyAttackResult` to write it into a
 * state.
 */
export interface AttackResult {
  attackerId: number;
  /** A chieftain's lunge: the square he left and the one he landed on, beside his target, before he struck - see queries.ts lungeLanding. Null for any other attack. */
  lunge: { from: GridPos; to: GridPos } | null;
  hits: Hit[];
  /** Units a MagnetRange attacker's pull moved after the hits, in the order it moved them - see magnetPull. */
  pulled: { unitId: number; from: GridPos; to: GridPos }[];
  /** Knocked-out bodies stomped rather than hit: the one the attack was aimed at (a wraith's Consume), and one on the square a lunge lands on. */
  stomped: number[];
  /** The action points the attacker's side earns for `stomped` (stomp.ts apForStomp) - applyAttackResult adds them to `state.ap`. */
  apForStomp: number;
  /** Whether a hit was a backstab (see isBackstab): the original flags the action's record (`+0xb5`, 0x446e74), and its visuals swing with the Ability clip then. */
  backstab: boolean;
  /** Of those, how many the attacker consumed (see soul-leech.ts): each adds SOUL_LEECH_MAX_HP to its max HP when applied. */
  soulsGained: number;
  /**
   * The unit a `<RaiseDead>` attacker raises from the body it stomped, on
   * the attacker's side, or null. Already a whole unit, id and all, so its
   * `raise` event can name it; applyAttackResult puts a copy on the board.
   */
  raised: Unit | null;
  /** HP the attacker regains from leech, a consume's heal included (already capped to its max HP, which a consume raises), less what its victims' spikes sent back. */
  leechHeal: number;
  /** What its victims' spikes did to the attacker, when they sent back more than it leeched - see resolveAttack. Null otherwise. */
  spiked: SpikeResult | null;
  attackerHpBefore: number;
  attackerHpAfter: number;
  attached: BuffAttachment[];
  consumed: BuffRemoval[];
  events: GameEvent[];
}

/**
 * The hit an attacker takes from its victims' spikes (see resolveAttack),
 * and that hit's own events: its damage, or a shield eating it, and what
 * it wears off. They're kept apart from the attack's own `events`, since
 * the original plays them on the attacker's record (see the client's
 * #attack).
 */
export interface SpikeResult {
  hit: Hit;
  events: GameEvent[];
}

/**
 * The least HP the spikes leave an attacker on (FUN_004460d0 at 0x4476eb):
 * one already on less takes nothing from them.
 */
export const SPIKES_FLOOR_HP = 100;

/**
 * A dock "power" tile's (inferno, typhoon, ...) area-of-effect stats - the
 * bits of an `<entity Type="power">` that matter once it's dropped on a bare
 * board tile with no attacking unit involved. `damageType`/`aoeRadius` play
 * the same role `UnitStats.damageType`/`aoeRadius` do for a normal attack.
 */
export interface AreaCastSpec {
  /** The player who cast it: the blast spares their own units unless `aoeFriendlyFire`. */
  casterPlayer: number;
  power: number;
  damageType: string;
  aoeRadius: number;
  aoeUsesGridDistance: boolean;
  /** From the power's `<AttackInfo AOEFriendlyFire="true">`, which no shipped power sets. */
  aoeFriendlyFire: boolean;
  /** The power's `<AttackInfo knockback>`: above 0, every unit the cast hits is pushed that many squares sideways (see sweepAside) - the typhoon's 2. Below 0, they're drawn that many squares toward the square aimed at (see pullIn) - the Lodestone's -1. */
  knockback: number;
  attachOnHit: BuffSpec[];
  /**
   * For a power aimed at a unit rather than a tile (the Pulverizer): with
   * `aoeOnlyAgainstCrystals` there's no rest of the blast unless that unit
   * is a crystal. Absent for a power dropped on a tile.
   */
  primaryTarget?: {
    unitId: number;
    aoeOnlyAgainstCrystals: boolean;
  };
  /**
   * The caster type's AOEDamageConservation. Each unit in the blast takes
   * it to the power of its distance in squares from `impact` - the larger
   * of the two offsets - so the square aimed at takes the full hit
   * (FUN_0044e760, called with the unit's square and the impact at
   * 0x42c53e). The dragon's 0.75 falls off down its line; the Pulverizer's
   * splash, a square off its target, takes its ⅓. Absent: 1, the AttackInfo
   * constructor's, and everyone takes the full hit.
   */
  aoeDamageConservation?: number;
  /** For a power that hands what its blast took to the caster's side (Soul Harvest). Absent for every other power. */
  transferToAllies?: TransferToAllies;
  /** The caster type's `<BonusRange>` box (see UnitStats.bonusRange), which the blast reaches on top of `aoeRadius` - the train's column, the dragon's line. Absent: no box. */
  bonusRange?: BonusRange;
  /**
   * `<AsymmetricTargeting/>` on the caster type (`+0x19e & 4`, 0x48fefd):
   * for a player-1 caster the case turns `bonusRange` round left to right,
   * to `-xMax..-xMin` (0x42c216-0x42c266), so the dragon's line runs back
   * toward whichever side cast it.
   */
  asymmetricTargeting?: boolean;
  /** `<AutoStomp/>` on the caster type (see UnitStats.autoStomp): whoever the cast knocks out is stomped, and so is a body on `impact`. */
  autoStomp?: boolean;
  /** `<Vaporize/>` on the caster type (see UnitStats.vaporize): every body in the blast is stomped. */
  vaporize?: boolean;
  /**
   * `<Sprouts>` on the power, only the Wildwood's Wild Growth (the remake's
   * own): every body in the blast, either side's but a crystal's, is
   * stomped, and so is whoever the blast knocks out - and each leaves one of
   * these on its square for the caster's side.
   */
  sprouts?: SproutSpec | null;
  /**
   * For a power with `<CanRevive RespawnRevive="">` (the TF2 respawn
   * token, type `+0x198 & 4` and `+0x19d & 8`, 0x490175-0x4901a6): it
   * sends the caster's units in its blast back to the dock instead of
   * hitting anyone (see respawnCast). `room` is how many of the caster's
   * dock slots are free. Absent for every other cast.
   */
  respawn?: { room: number };
}

/** What a respawn cast does to one unit - see respawnCast. */
export interface Respawn {
  unitId: number;
  /** Its HP from now on: its type's Hitpoints (FUN_00449180), or its old HP when that's above its max or already it. */
  hpAfter: number;
  /** Whether it goes into the dock: false only when the dock had no slot left for it, and it stays where it lay. */
  toDock: boolean;
}

/**
 * What a cast can take off a unit on the caster's own side at most: all
 * but this much of its HP. The cast case of the action executor clamps
 * the hit, before Defense, to `max(0, min(hit, HP - 100))` for a unit on
 * the caster's team (FUN_0042bb40 at 0x42c58d-0x42c5b3) - so a friendly-
 * fire blast never knocks out its own side, and leaves a unit on 100 HP or
 * less untouched. Only the train hazard's cast reaches its own side.
 */
export const CAST_ALLY_HP_FLOOR = 100;

/**
 * A power's `<TransferToAllies>`: a share of the HP its blast took goes to
 * every unit on the caster's side. Only Soul Harvest has one. The cast
 * case of the action executor (FUN_0042bb40, 0x42c80f-0x42ca1f) works it
 * out after the blast - see re/README.md "Soul Harvest".
 */
export interface TransferToAllies {
  /** How much of the HP taken is shared out (EntityTypeInfo `+0x168`): 1.0 for Soul Harvest. */
  fraction: number;
  /** `<SoulLeech/>` on the power: each ally's max HP grows by its share first, so a unit at full HP still gains all of it. */
  raisesMaxHp: boolean;
  /** What a knocked-out ally's share is multiplied by to revive it: `<CanRevive hpMultiplier>` (`+0x174`), 0.2 for a power with no `<CanRevive>`. */
  reviveMultiplier: number;
}

/** What one unit on the caster's side gets from a TransferToAllies. */
export interface AllyTransfer {
  unitId: number;
  /** Max HP added: its share, or 0 when the power doesn't raise it. */
  maxHpGain: number;
  hpBefore: number;
  hpAfter: number;
  /** True when this brought a knocked-out unit back. */
  revived: boolean;
}

/** The plan for one area cast - same shape as the attacker-less parts of `AttackResult`. */
export interface AreaCastResult {
  hits: Hit[];
  attached: BuffAttachment[];
  consumed: BuffRemoval[];
  /** Each unit on the caster's side and its share, for a power with `transferToAllies`; empty otherwise. */
  transfers: AllyTransfer[];
  /**
   * The units the cast stomps off the board for good (see stomp.ts): the
   * bodies a `vaporize` cast finds in its blast (or an `autoStomp` cast on
   * its impact square), then those an `autoStomp` cast knocks out. A
   * `sprouts` cast (Wild Growth) stomps both, either side's.
   */
  stomped: number[];
  /** The Bloodrage those stomps set off, the caster's side stomping (see stomp.ts bloodrageFor). */
  enraged: BuffAttachment[];
  events: GameEvent[];
  /** The units a respawn cast sends back to the dock (see AreaCastSpec.respawn), in blast order. Empty for every other cast. */
  respawned: Respawn[];
  /** The bodies a push moved (see sweepAside): knocked out before the cast, so no hit carries their square. */
  pushedBodies: { unitId: number; to: GridPos }[];
  /** What a `sprouts` cast grew where the ones it `stomped` lay. Empty for every other cast. */
  sprouted: Sprouted[];
}

/**
 * Where `unit` ends up after being shoved `distance` tiles relative to
 * `origin`: `+distance` moves it directly away from `origin`, `-distance`
 * pulls it toward `origin`. A unit sitting on `origin` has no direction
 * and doesn't move. Walks one tile at a time, stopping before it leaves
 * the board or enters an occupied tile - a knocked-out body holds its tile
 * against a push as a standing unit does (FUN_00452fc0, see re/README.md
 * "What a push may enter") - so the result is always a legal empty tile
 * (possibly the starting one, meaning "couldn't move").
 *
 * `origin` is the attacker's tile for an ordinary knockback and the
 * impact tile for a radial one (radialKnockback) - that's the only
 * difference between "shoved away from whoever hit me" and "blasted
 * outward from the explosion". Direction is diagonal when `unit` isn't
 * row/column aligned with `origin`; exact ranged/arcing knockback pathing
 * (arcingKnockback in the data) is a later refinement.
 *
 * Callers only ever pass a non-zero `distance` (they gate on
 * `spec.knockback !== 0`); a zero would fall through the loop untouched
 * and return the unit's own tile anyway.
 *
 * A unit still `standing` after the hit also stops before the other side's
 * deploy zone (see inOtherSidesZone); one the hit knocked out is a body by
 * the time it's pushed (the damage call's KO at 0x449099 comes before the
 * knockback at 0x4473a4), and a body may go there.
 */
function resolveShove(
  state: GameState,
  origin: GridPos,
  unit: Unit,
  distance: number,
  standing: boolean,
): GridPos {
  const sign = distance > 0 ? 1 : -1;
  const step = {
    x: Math.sign(unit.x - origin.x) * sign,
    y: Math.sign(unit.y - origin.y) * sign,
  };
  if (step.x === 0 && step.y === 0) return { x: unit.x, y: unit.y };

  let pos = { x: unit.x, y: unit.y };
  for (let i = 0; i < Math.abs(distance); i++) {
    const next = { x: pos.x + step.x, y: pos.y + step.y };
    if (!inBounds(state.board, next.x, next.y)) break;
    if (state.units.some((u) => u.x === next.x && u.y === next.y)) break;
    if (standing && inOtherSidesZone(state, unit, next.x, next.y)) break;
    pos = next;
  }
  return pos;
}

/** A unit an attack or heal lands on, and its share of the base amount (1 = full). */
export interface TargetShare {
  unit: Unit;
  damageFactor: number;
  /** The most the hit may be before Defense/Resist - see CAST_ALLY_HP_FLOOR. Absent: no limit. */
  incomingCap?: number;
  /** For a chain's link after its target: where its bolt comes from (see chainArc). */
  link?: ChainLink;
}

/**
 * `a` within `radius` of `b`, by full-square distance or Manhattan diamond.
 * Takes plain grid points (a `Unit` already satisfies `GridPos`) so it also
 * serves area casts centered on a bare tile with no attacking unit.
 */
export function withinRadius(
  a: GridPos,
  b: GridPos,
  radius: number,
  useGridDistance: boolean,
): boolean {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return useGridDistance ? dx + dy <= radius : Math.max(dx, dy) <= radius;
}

/** No `<BonusRange>`: a blast is its radius alone. */
const NO_BONUS_RANGE: BonusRange = { xMin: 0, xMax: 0, yMin: 0, yMax: 0 };

/**
 * `a` within a cast's blast around `impact`. The board's gather
 * (FUN_00453320) walks every square from `box.yMin - radius` to
 * `box.yMax + radius` rows off and `box.xMin - radius` to
 * `box.xMax + radius` columns off, so the box grows by the radius on every
 * side; `useGridDistance` then cuts it to the diamond withinRadius gives.
 * With an empty box it's exactly withinRadius.
 */
function withinBlast(
  a: GridPos,
  impact: GridPos,
  radius: number,
  box: BonusRange,
  useGridDistance: boolean,
): boolean {
  const dx = a.x - impact.x;
  const dy = a.y - impact.y;
  return (
    dx >= box.xMin - radius &&
    dx <= box.xMax + radius &&
    dy >= box.yMin - radius &&
    dy <= box.yMax + radius &&
    (!useGridDistance || withinRadius(a, impact, radius, true))
  );
}

/**
 * The AoE-splash neighbours of `target` (not `target` itself): every live
 * unit within `aoeRadius`, a full square by default - diagonals included,
 * so radius 1 is the whole 3x3 - or a Manhattan diamond when
 * `aoeUsesGridDistance` is set (voidmonk). See re/README.md's
 * FUN_00453320. The attacker is never included; allies only with
 * `aoeFriendlyFire`. The original's AoE builder FUN_00445cd0 also spreads
 * no blast from a target right next to an `aoeOnlyAtRange` attacker, nor
 * from a living one for a `corpseExplosion`, nor from a body for anything
 * else (0x445de7-0x445e24) - only a corpse explosion blows up a body - and
 * swaps the enemies an `aoeReplaceWithBlockers` attacker can't see for
 * their blockers.
 */
function blastNeighbours(
  state: GameState,
  attacker: Unit,
  target: Unit,
): Unit[] {
  const spec = attacker.stats.attack;
  if (spec.aoeOnlyAtRange && manhattanDistance(attacker, target) <= 1) {
    return [];
  }
  if (spec.corpseExplosion > 0 !== target.knockedOut) return [];
  // A whirlwind spins round the attacker himself (0x445d24).
  const centre = spec.whirlwind ? attacker : target;
  const caught = state.units.filter((u) => {
    if (u.knockedOut || u.id === attacker.id || u.id === target.id)
      return false;
    if (u.player === attacker.player && !spec.aoeFriendlyFire) return false;
    return withinRadius(
      u,
      centre,
      attacker.stats.aoeRadius,
      spec.aoeUsesGridDistance,
    );
  });
  if (!spec.aoeReplaceWithBlockers) return caught;
  // The shotgun's spread (0x445edb): an enemy behind someone else is
  // spared, and the one in front of it takes the pellets instead - when
  // that stands next to the target and isn't caught already, the target
  // included. Each one added is looked at in turn too. The target itself
  // always has a clear shot: the attack needed one.
  const hit: (Unit | null)[] = [target, ...caught];
  for (let i = 1; i < hit.length; i++) {
    const unit = hit[i]!;
    if (unit.player === attacker.player) continue;
    const blocker = blockerOf(state, attacker, unit);
    if (!blocker) continue;
    if (withinRadius(blocker, target, 1, false) && !hit.includes(blocker)) {
      hit.push(blocker);
    }
    hit[i] = null;
  }
  return hit.slice(1).filter((u): u is Unit => u !== null);
}

/**
 * Everyone a piercing attack burns on its way besides `target` - the TF2
 * pyro's flame (AttackSpec.pierceMultiplier). The original's victim
 * gather, FUN_00445cd0, does this for an attack with no blast radius
 * (0x445fc0). Aimed along the attacker's row or column, it takes the line
 * from the attacker to the far end of its reach that way: MaxRange, plus
 * its BonusRange's xMax or yMax (0x445ffe-0x44605b). So the flame runs
 * past its target, as `piercesPast` is on for every attack: the
 * AttackInfo constructor sets `+0x25` (0x48dc23), and the attribute can
 * only set it again. The board walks the line (FUN_00453500), and the
 * resolver keeps the standing enemies on it (FUN_0044e840, 0x4465ce).
 * Each takes `pierceMultiplier` (0x446b45) times the share for its
 * distance from the target, aoeDamageConservation to the power of that
 * many squares (FUN_0044e760). They come in board order, lowest square
 * first, as the line is walked. Aimed anywhere else, the attack hits its
 * target alone.
 *
 * Not modelled: the resolver also takes a SplashReduction stat off each
 * (FUN_0044d9b0, stat 13), which no shipped buff has.
 */
function pierceLine(
  state: GameState,
  attacker: Unit,
  target: Unit,
): TargetShare[] {
  const dx = Math.sign(target.x - attacker.x);
  const dy = Math.sign(target.y - attacker.y);
  if (dx !== 0 && dy !== 0) return [];
  const spec = attacker.stats.attack;
  const box = attacker.stats.bonusRange;
  const reach = attackRange(attacker) + (dx !== 0 ? box.xMax : box.yMax);
  const out: TargetShare[] = [];
  for (let step = 1; step <= reach; step++) {
    const unit = unitAt(state, attacker.x + dx * step, attacker.y + dy * step);
    if (!unit || unit === target || unit.player === attacker.player) continue;
    const squares = Math.max(
      Math.abs(unit.x - target.x),
      Math.abs(unit.y - target.y),
    );
    out.push({
      unit,
      damageFactor:
        spec.pierceMultiplier * spec.aoeDamageConservation ** squares,
    });
  }
  return dx + dy < 0 ? out.reverse() : out;
}

/**
 * The angle between two grid vectors, 0..pi - cocos2d's `ccpAngle`, which is
 * what the original ranks chain hops with. Squared lengths stay integers, so
 * two mirror-image hops come out exactly equal, as they do there.
 */
function angleBetween(a: GridPos, b: GridPos): number {
  const cos =
    (a.x * b.x + a.y * b.y) /
    Math.sqrt((a.x ** 2 + a.y ** 2) * (b.x ** 2 + b.y ** 2));
  return Math.acos(Math.max(-1, Math.min(1, cos)));
}

/** One possible next hop, with what the original ranks it by. */
interface ChainHop {
  unit: Unit;
  /** A heal's preference, ahead of distance - see healRank. 0 for every hop of an attack. */
  rank: number;
  dist: number;
  angle: number;
}

/**
 * How much a heal's chain wants `unit` as its next link, lowest first: a
 * knocked-out ally, then a hurt one, then one at full health - the
 * comparator FUN_0044f0e0's heal mode, which settles these before distance
 * (the HP fraction against 1.0 at 0x44f1f4-0x44f245, then the knocked-out
 * state).
 */
function healRank(unit: Unit): number {
  if (unit.knockedOut) return 0;
  return unit.hp < maxHpOf(unit) ? 1 : 2;
}

/**
 * Whether `a` is the better next hop than `b`, by FUN_0044f0e0: for a heal,
 * the one it wants more (healRank); then nearer the unit last struck; then
 * the smaller angle off the attack's own heading; then whichever the
 * board's radius gather (FUN_00453320) reaches last - it scans the box row
 * by row, y then x ascending, and an exact tie is inserted ahead of what it
 * ties with.
 */
function betterHop(a: ChainHop, b: ChainHop): boolean {
  if (a.rank !== b.rank) return a.rank < b.rank;
  if (a.dist !== b.dist) return a.dist < b.dist;
  if (a.angle !== b.angle) return a.angle < b.angle;
  return a.unit.y !== b.unit.y ? a.unit.y > b.unit.y : a.unit.x > b.unit.x;
}

/**
 * The chain arc after the primary target, as the original builds it
 * (FUN_0044eb30 and its next-hop comparator FUN_0044f0e0 - see
 * re/findings/steam_chain_gather.c). Each hop goes from the unit last struck
 * to a not-yet-struck unit within `chain.radius` of it - a full square, or
 * a Manhattan diamond with `aoeUsesGridDistance`:
 * - for an attack (the wizard's lightning), a standing enemy of the
 *   caster's;
 * - for a heal (the shaman's), an ally `canHeal` says the heal could reach
 *   (FUN_004450d0, the healer's own targeting check, range aside): a
 *   knocked-out one too, for a healer that can revive, and the chain goes
 *   on from it. Never the healer itself.
 *
 * Of those it takes, for a heal, the one it wants most (healRank); then the
 * nearest by Manhattan distance; then, between equally near ones, the hop
 * that keeps closest to the way the attack was thrown - the smallest angle
 * between caster -> target and last struck -> candidate - so the bolt
 * carries on across the board rather than doubling back (see betterHop).
 *
 * Each link carries on to the best `chain.splitCount` of those, one after
 * the other, each with one jump fewer - depth first, `chain.jumps` deep
 * (0x44eee8-0x44ef3d). A split of 1, every chain but the Windblade's, is
 * a single path; her 2 forks off her target to both enemies beside it.
 * What a link has to choose from is fixed as it's reached, so a unit an
 * earlier branch has listed since is still carried on from, but listed
 * once. Each unit then takes `chain.falloff` once more than the one listed
 * before it: the resolver counts the falloff by the unit's place in the
 * list (`[ebp-0xf4]`, 0x446b95), not its depth - so the Windblade's second
 * fork takes a quarter. Line of sight isn't checked - the bolt arcs unit
 * to unit.
 *
 * Each link's `link` says where its bolt comes from: the unit it forked
 * off, and how many hops in (see ChainLink), so both of the Windblade's
 * forks come off her target at once. A unit reached again takes the later
 * one, as the original rewrites its entry.
 */
export function chainArc(
  state: GameState,
  attacker: Unit,
  target: Unit,
  chain: ChainSpec,
  canHeal?: (unit: Unit) => boolean,
): TargetShare[] {
  const links: Unit[] = [target];
  const linkOf = new Map<Unit, ChainLink>();
  const useGrid = attacker.stats.attack.aoeUsesGridDistance;
  const heading = { x: target.x - attacker.x, y: target.y - attacker.y };

  const reach = (from: Unit, jumpsLeft: number): void => {
    if (jumpsLeft < 1) return;
    const hops: ChainHop[] = [];
    for (const unit of state.units) {
      if (links.includes(unit)) continue;
      if (canHeal) {
        if (unit.player !== attacker.player || !canHeal(unit)) continue;
      } else if (unit.knockedOut || unit.player === attacker.player) {
        continue;
      }
      if (!withinRadius(unit, from, chain.radius, useGrid)) continue;
      hops.push({
        unit,
        rank: canHeal ? healRank(unit) : 0,
        dist: manhattanDistance(unit, from),
        angle: angleBetween(heading, {
          x: unit.x - from.x,
          y: unit.y - from.y,
        }),
      });
    }
    hops.sort((a, b) => (betterHop(a, b) ? -1 : 1));
    for (const { unit } of hops.slice(0, chain.splitCount)) {
      if (!links.includes(unit)) links.push(unit);
      linkOf.set(unit, {
        fromId: from.id,
        depth: chain.jumps - jumpsLeft + 1,
      });
      reach(unit, jumpsLeft - 1);
    }
  };
  reach(target, chain.jumps);

  let factor = 1;
  return links.slice(1).map((unit) => {
    factor *= chain.falloff;
    return { unit, damageFactor: factor, link: linkOf.get(unit) };
  });
}

/**
 * Everyone this attack lands on, `target` first (so `hits[0]` is the unit
 * directly hit) at full damage, then its AoE-splash neighbours (each at
 * `aoeDamageConservation`), or with no blast its pierce line (see
 * pierceLine), or its chain arc (compounding `chainFalloff`). No unit has
 * more than one of these.
 */
function attackTargets(
  state: GameState,
  attacker: Unit,
  target: Unit,
): TargetShare[] {
  const spec = attacker.stats.attack;
  // A side's own crystal, struck for its Glint, takes only a share of the
  // hit, and never the last of its HP (sands.ts).
  const own = target.player === attacker.player && target.stats.victoryUnit;
  const shares: TargetShare[] = [
    own
      ? {
          unit: target,
          damageFactor: OWN_CRYSTAL_SHARE,
          incomingCap: target.hp - OWN_CRYSTAL_FLOOR,
        }
      : { unit: target, damageFactor: 1 },
  ];

  if (attacker.stats.aoeRadius > 0) {
    for (const u of blastNeighbours(state, attacker, target)) {
      shares.push({ unit: u, damageFactor: spec.aoeDamageConservation });
    }
  } else if (spec.pierceMultiplier > 0) {
    shares.push(...pierceLine(state, attacker, target));
  } else if (spec.chain && !spec.chain.healOnly) {
    shares.push(...chainArc(state, attacker, target, spec.chain));
  }
  return shares;
}

/** What `resolveHits` needs to resolve one blast's worth of targets, independent of who (or what) caused it. */
interface HitResolutionParams {
  /** The attacker's effective power (see effectiveStat), or a cast's raw `<Power>`. */
  power: number;
  /** Scales `power` for every target on top of its own damageFactor - an attack's melee/ranged multiplier. Defaults to 1. */
  multiplier?: number;
  damageType: string;
  knockback: number;
  /** Ordinary knockback shoves away from the attacker; a radial/area one shoves away from the impact tile - either way, this is that origin. */
  shoveOrigin: GridPos;
  attachOnHit: BuffSpec[];
  /** The one unit `attachOnHit` goes on: an attack's own target. The original's resolver attaches an attack's AttachProto only to the unit it was aimed at (FUN_004460d0: 0x4465c7 flags it, 0x446f6c checks it), not to the rest of its blast or chain - unless `aoeAttach`. Absent: every unit hit takes it (an area cast). */
  attachTargetId?: number;
  /** An attack's AttackSpec.aoeAttach: `attachOnHit` goes on every unit it hits, its target or not (0x446f75-0x446f7f). */
  aoeAttach?: boolean;
  /** Credited as each attached buff's caster; defaults to the hit unit itself (a bare-tile area cast has no attacking unit to credit). */
  attachSourceId?: number;
  /** The flat damage a hit on a crystal gets on top, from the crystal squares (see crystalDamageBonus). Defaults to 0. */
  crystalBonus?: number;
  /** Whether every unit hit gets `crystalBonus`, not just a crystal: a Pulverizer aimed at a crystal (see resolveAreaCast). Defaults to false. */
  crystalBonusForAll?: boolean;
  /** The flat damage a hit on a unit that isn't Wounded gets on top - an attack's AttackSpec.cutdownBonus. Defaults to 0. */
  cutdownBonus?: number;
  /** Whether a hit on a Wounded unit gets EXECUTE_BONUS on top - an attack's AttackSpec.execute. Defaults to false. */
  execute?: boolean;
  /** The unit striking, for its backstab (see isBackstab) and its knockback - absent for an area cast, which has none. */
  striker?: Unit;
}

/**
 * Whether `attacker` strikes `victim` in the back, so its hit is
 * multiplied by its BackstabMultiplier - the original's resolver
 * (FUN_004460d0 at 0x446e02-0x446e74). It takes:
 * - a BackstabMultiplier (only the TF2 spy's, 4);
 * - a victim that isn't a crystal (a unit in its owner's victory pool,
 *   FUN_0044eae0, as for the stomp) or an `<Inanimate/>` type
 *   (`+0x19e & 0x8`);
 * - the attacker standing past the victim the way its own side faces: to
 *   its right for player 0, to its left for player 1.
 *
 * Only the columns count, so straight from above or below is no backstab.
 */
export function isBackstab(attacker: Unit, victim: Unit): boolean {
  if (!(attacker.stats.attack.backstabMultiplier > 0)) return false;
  if (victim.stats.victoryUnit || victim.stats.inanimate) return false;
  return attacker.player === 0 ? attacker.x > victim.x : attacker.x < victim.x;
}

/**
 * The flat damage the warrior's execute gives a hit on a Wounded unit
 * (0xf4240, set at 0x446c90): enough to knock out anything Defense lets
 * any of it through to.
 */
const EXECUTE_BONUS = 1_000_000;

/**
 * The Shaolin's Combination Strike: "Each unique unit that damages an
 * opponent in the same turn deals successively higher damage." Every
 * Shaolin attack leaves a `comboDebuff` on the unit it's aimed at, one per
 * caster, worn until that turn ends. A ComboCapable `attacker`'s hit on
 * `victim` is then the n-th of its combo, where n is one more than the
 * combo debuffs `victim` wears - or 1, when one of them is `attacker`'s
 * own, as its second strike adds nothing (the original's FUN_0044cf10,
 * which counts buffs with an effect of type 12, Combo, collecting their
 * casters at `+0x58`). An `attacker` carrying the combo potion, whose
 * SuperCombo is effect type 13, is one further along - `FUN_0044bb70(
 * attacker, 0xd)` adds 1 - so even its first strike on a unit is the 2nd
 * of a combo.
 */
export function comboCount(attacker: Unit, victim: Unit): number {
  const casters = victim.buffs
    .filter((b) => b.spec.effects.some((e) => e.kind === "combo"))
    .map((b) => b.sourceUnitId);
  const potion = attacker.buffs.some((b) =>
    b.spec.effects.some((e) => e.kind === "superCombo"),
  );
  return (
    (casters.includes(attacker.id) ? 0 : casters.length) + (potion ? 1 : 0) + 1
  );
}

/** COMBO_BONUS doubles with each step of a combo past the first (a double, 0x52c1e0). */
const COMBO_BONUS = 200;

/**
 * The flat damage the `n`-th hit of a combo gets on top:
 * `trunc(float32(2^(n-2)) x 200)` from 2 on - 200, 400, 800... - and
 * nothing before (FUN_004460d0 at 0x446d83-0x446dbd, `_CIpow` with 2.0
 * at 0x52c168).
 */
export function comboBonus(n: number): number {
  return n > 1 ? Math.trunc(Math.fround(2 ** (n - 2)) * COMBO_BONUS) : 0;
}

/**
 * The shared core of both `resolveAttack` and `resolveAreaCast`: mitigate
 * damage, absorb it with a barrier if the target has one, apply knockback,
 * flag KOs, staple on-hit buffs, and build the matching `GameEvent`s - for
 * every entry in `targets`. Doesn't know or care whether these came from an
 * attacking unit's AoE/chain or a bare-tile area cast.
 */
function resolveHits(
  state: GameState,
  targets: TargetShare[],
  params: HitResolutionParams,
): {
  hits: Hit[];
  events: GameEvent[];
  attached: BuffAttachment[];
  consumed: BuffRemoval[];
  /** HP a leech feeds on: what the hits actually took off, summed - a kill only counts what its target had left, and a crystal or other `<Inanimate/>` unit counts for nothing. */
  leechable: number;
  /** What the units' spikes send back at the striker, summed over every hit - see spikesFraction. Only an attack uses it. */
  spikesBack: number;
  /** Whether any hit was a backstab (see isBackstab). */
  backstab: boolean;
} {
  const {
    power,
    multiplier = 1,
    damageType,
    knockback,
    shoveOrigin,
    attachOnHit,
    attachTargetId,
    aoeAttach = false,
    attachSourceId,
    crystalBonus = 0,
    crystalBonusForAll = false,
    cutdownBonus = 0,
    execute = false,
    striker,
  } = params;
  const isPhysical = damageType.toLowerCase() !== "magic";
  const events: GameEvent[] = [];
  const attached: BuffAttachment[] = [];
  const consumed: BuffRemoval[] = [];
  /** The <DiesWithCaster/> buffs whose casters this hit list has knocked out so far - see the knockout below. */
  const casterDown: BuffRemoval[] = [];
  // Tiles a shove has already sent someone to this blast, so two units
  // don't get stacked onto the same one in a corner case.
  const shoveClaimed = new Set<string>();
  const hits: Hit[] = [];
  let leechable = 0;
  let spikesBack = 0;
  let backstab = false;

  for (const { unit, damageFactor, incomingCap, link } of targets) {
    // The original multiplies every factor together (as a float32), scales
    // power by that, adds the hit's flat bonus, and truncates - one whole
    // number is what reaches mitigation (re/README.md "Damage formula").
    // The warrior's execute makes it EXECUTE_BONUS for a Wounded unit
    // (FUN_004460d0 at 0x446c5d); the axe thrower's cut-down bonus is
    // added for one that isn't Wounded yet (0x446d20); a Shaolin's combo
    // bonus is added for whichever unit it strikes (0x446d65), counted
    // on that unit's own combo debuffs, a chain's links too. A crouched
    // sniper's 250 goes here as well (0x446d51).
    const combo = striker?.stats.comboCapable ? comboCount(striker, unit) : 0;
    const flat =
      (isWounded(unit) ? (execute ? EXECUTE_BONUS : 0) : cutdownBonus) +
      comboBonus(combo) +
      (striker ? unmodifiedPower(striker) : 0);
    // A backstab multiplies in with the rest (0x446ea0).
    const stabbed = !!striker && isBackstab(striker, unit);
    if (stabbed) backstab = true;
    const stab = stabbed ? striker.stats.attack.backstabMultiplier : 1;
    // So does the striker's assault boost, on the crystal its attack is
    // aimed at (0x446aa5-0x446abd, 0x446ea6).
    const assault =
      !!striker && unit.stats.victoryUnit && unit.id === attachTargetId
        ? striker.stats.attack.assaultBoost
        : 1;
    const raw = Math.trunc(
      power * Math.fround(multiplier * damageFactor * stab * assault) + flat,
    );
    const incoming =
      incomingCap === undefined ? raw : Math.max(0, Math.min(raw, incomingCap));
    // A crystal takes the crystal squares' bonus on top, after its own
    // Defense/Resist and scaled only by this hit's AoE/chain share and the
    // assault boost - not the melee/ranged multiplier (FUN_004460d0 at
    // 0x446eb7-0x446ecf). A hit too weak to do anything gets none of it
    // (FUN_00448a70 bails first). With `crystalBonusForAll`, the units
    // around the crystal get it too.
    const bonus =
      (crystalBonusForAll || unit.stats.victoryUnit) && incoming >= 1
        ? Math.trunc(crystalBonus * Math.fround(damageFactor * assault))
        : 0;
    // Like every HP change, it lands on a multiple of 5 (see roundToFive):
    // the wizard's second chain hop, 112, takes 110.
    let damage = roundToFive(
      Math.max(0, mitigate(state, incoming, unit, damageType) + bonus),
    );

    // A barrier buff (shield) eats the whole hit and is spent doing it -
    // no damage, no knockback, no on-hit debuff. That goes for a hit its
    // unit's Defense/Resist takes all of too: the damage function doesn't
    // look at what's left before it spends the shield (0x448b9e-0x448bfe;
    // iOS 0x1145a6-0x1145f4), only at whether the hit had anything in it to start
    // with (0x448ab1). Not one already gone with its caster, knocked out by
    // a hit before this one.
    let blockedByBarrier = false;
    const barrier =
      barrierCharges(unit) > 0
        ? unit.buffs.find(
            (b) =>
              b.spec.consume === "triggered" &&
              b.spec.effects.some((e) => e.kind === "barrier") &&
              !casterDown.some(
                (r) =>
                  r.unitId === unit.id &&
                  r.buffName === b.spec.name &&
                  r.sourceUnitId === b.sourceUnitId,
              ),
          )
        : undefined;
    if (incoming >= 1 && barrier) {
      damage = 0;
      blockedByBarrier = true;
      consumed.push({ unitId: unit.id, buffName: barrier.spec.name });
      events.push({ type: "blocked", unitId: unit.id });
      events.push({
        type: "buffConsumed",
        unitId: unit.id,
        buffName: barrier.spec.name,
      });
    }

    // A hit that does anything goes through the HP pool (FUN_00448a70 at
    // 0x448e81-0x448eba, FUN_004490e0), which keeps HP within 0 and the
    // max HP: one on a unit above its max - its armor just destroyed -
    // brings it down to the max at least.
    const hpBefore = unit.hp;
    let hpAfter =
      damage > 0
        ? Math.min(maxHpOf(unit), Math.max(0, hpBefore - damage))
        : hpBefore;
    // The leech takes what the damage function returned (FUN_00448a70),
    // not what the buffs below take on top - and nothing off a crystal or
    // any other <Inanimate/> unit (0x447353-0x447371; iOS 0x110a06-0x110a5e).
    const taken = hpBefore - hpAfter;
    if (!unit.stats.victoryUnit && !unit.stats.inanimate) leechable += taken;

    // Its consume and attach events follow its damage event.
    const buffEvents: GameEvent[] = [];
    // Behind a barrier there are none (0x446f81). Without one they come
    // whatever the damage: a hit its unit's Defense/Resist takes all of
    // still puts its debuffs on - nothing between the damage function and
    // the AttachProto loop looks at what it did (0x446ef6-0x446f65; iOS
    // 0x110140-0x110278).
    if (!barrier) {
      const removedHere: BuffRemoval[] = [];
      const attachedHere: BuffAttachment[] = [];
      // Taking damage burns the target's on-damage buffs
      // (poisonerDebuff, physicalWeaknessDebuff, beer, the sniper's crouch:
      // 0x448e30-0x448e60), and so does a hit
      // its Defense/Resist takes all of (0x448e4d-0x448e57) - but not one
      // that had nothing in it to start with (0x448ab1)...
      for (const buff of unit.buffs) {
        const c = buff.spec.consume;
        if (
          incoming >= 1 &&
          (c === "onDamaged" ||
            c === "onActionMoveOrDamage" ||
            (c === "onDamagedPhysical" && isPhysical))
        ) {
          removedHere.push({ unitId: unit.id, buffName: buff.spec.name });
          buffEvents.push({
            type: "buffConsumed",
            unitId: unit.id,
            buffName: buff.spec.name,
          });
        }
      }
      // ...and staples on whatever this hit carries (priestess ->
      // weaken, bazooka -> physicalWeaknessDebuff) - an attack's only on
      // the unit it was aimed at, unless it has AOEAttach (the
      // Windblade's on every unit her chain hits).
      const attaches =
        attachTargetId === undefined || unit.id === attachTargetId || aoeAttach
          ? attachOnHit
          : [];
      for (const buffSpec of attaches) {
        const sourceUnitId = attachSourceId ?? unit.id;
        // The original's slot check (FUN_0044b8d0) refuses a second buff of
        // a type the unit still wears once this hit's damage has burned
        // what it burns: the annihilator's magic blast leaves its own
        // physicalWeaknessDebuff on, so another adds nothing. Only the
        // combo debuff (MultiEquip) goes on beside another, and then not
        // one from the same caster (OnePerCasterPerUnit). A refusal skips
        // all below too, so a Monk hitting a unit that wears a Monk's
        // debuff, his own or another's, only does damage: his own stays
        // where it is, even on a unit this knocks out.
        if (
          buffsAfter(unit.buffs, removedHere, []).some(
            (b) =>
              b.spec.name === buffSpec.name &&
              (!buffSpec.onePerCasterPerUnit ||
                b.sourceUnitId === sourceUnitId),
          )
        ) {
          continue;
        }
        // A <OnePerCaster/> one (the Monk's debuff) first takes its
        // caster's last one off whoever wears it, so a caster has one out
        // at a time (FUN_0044cc70 at 0x44cd37, the board's FUN_00478a10 ->
        // FUN_0044c7b0). That's never this unit: one on it was refused above.
        if (buffSpec.onePerCaster) {
          for (const other of state.units) {
            if (
              other.buffs.some(
                (b) =>
                  b.spec.name === buffSpec.name &&
                  b.sourceUnitId === sourceUnitId,
              )
            ) {
              consumed.push({
                unitId: other.id,
                buffName: buffSpec.name,
                sourceUnitId,
              });
              buffEvents.push({
                type: "buffConsumed",
                unitId: other.id,
                buffName: buffSpec.name,
              });
            }
          }
        }
        // A hit that knocks its unit out puts nothing on it: the equip
        // routine refuses a body for anything without <CanRevive>
        // (FUN_0044b7d0 at 0x44b8a6-0x44b8b5, type +0x198 & 4), and no
        // attack's AttachProto has it. It refuses a NotEquippable unit (a
        // crystal, the phantom, the bamboo) too, for anything without
        // <OverrideEquippableFlag/> (0x44b818-0x44b82b): the Monk's, the
        // Poisoner's and the Priestess's debuffs. OnePerCaster's removal
        // above comes first (FUN_0044cc70 at 0x44cd37), so it still happens.
        if (hpAfter <= 0) continue;
        if (unit.stats.notEquippable && !buffSpec.overrideEquippable) continue;
        attachedHere.push({ unitId: unit.id, spec: buffSpec, sourceUnitId });
        buffEvents.push({
          type: "buffAttached",
          unitId: unit.id,
          buffName: buffSpec.name,
        });
      }
      // Each goes on through the equip routine, which runs a buff's HP
      // through the pool even when it heals nothing (FUN_0044bef0 at
      // 0x44c0ac-0x44c106): HP comes down to the max with it on. The
      // Monk's debuff takes a 1200 HP knight's max to 950 as it lands, so
      // his 120 hit on him at full leaves him on 950 - 250 in all.
      if (attachedHere.length > 0) {
        hpAfter = Math.min(
          hpAfter,
          maxHpOf({
            ...unit,
            buffs: buffsAfter(unit.buffs, removedHere, attachedHere),
          }),
        );
      }
      consumed.push(...removedHere);
      attached.push(...attachedHere);
      // Its spikes send their share of that back, with its buffs as this
      // hit left them: the attack resolver asks FUN_0044dad0 after the
      // hit's damage, debuffs and knockback (FUN_004460d0 at
      // 0x44747e-0x4474a7), and a knockout takes no gear off.
      spikesBack += Math.trunc(
        spikesFraction(
          { buffs: buffsAfter(unit.buffs, removedHere, attachedHere) },
          !!striker && manhattanDistance(striker, unit) > 1,
          aurasOn(state, unit),
        ) * taken,
      );
    }

    // A hit reports the HP it actually took off, not its full size: a
    // 300 hit on a knight with 260 left shows 260. The original's damage
    // function returns the pool's actual change too (FUN_00448a70).
    damage = hpBefore - hpAfter;
    const knockedOut = hpAfter <= 0 && !unit.knockedOut;

    const hit: Hit = {
      unitId: unit.id,
      damage,
      hpBefore,
      hpAfter,
      knockedOut,
      blockedByBarrier,
      combo,
      ...(link && { chainLink: link }),
    };

    if (damage > 0) {
      events.push({
        type: "damage",
        unitId: unit.id,
        amount: damage,
        hpBefore,
        hpAfter,
      });
    }
    events.push(...buffEvents);

    // Knockback applies whether or not the hit was lethal - a killed unit
    // slides to the new tile as it falls (the client rides the KnockedOut
    // clip over the same from/to). Only a hit whose damage took HP shoves
    // (not the Monk's debuff bringing HP down to the new max): the
    // resolver calls the applier only then (FUN_004460d0, `local_cc > 0`
    // before 0x4473a4), so one a barrier ate, or too weak to hurt, moves
    // nobody. A <NotKnockbackable/> unit (a crystal) never moves.
    // Units already knocked out before this attack never reach here -
    // attackTargets/resolveAreaCast exclude them. FUN_00450b20 moves a
    // unit for either of two reasons:
    // - the hit's own knockback, unless the striker has a MagnetRange (his
    //   pull comes after, 0x44738c) or a rangedOnlyKnockback (the TF2
    //   soldier) and strikes from beside (0x450b6b);
    // - an attack's hit on an <AutoKnockback/> unit (the TF2 scout) that
    //   leaves it standing, which moves it at least a square, and always
    //   away (0x450b8b). A cast's push is sweepAside instead.
    const ownShove =
      knockback !== 0 &&
      !(striker && striker.stats.attack.magnetRange > 0) &&
      !(
        striker?.stats.attack.rangedOnlyKnockback &&
        manhattanDistance(striker, unit) <= 1
      );
    const autoShove = !!striker && unit.stats.autoKnockback && !knockedOut;
    if ((ownShove || autoShove) && taken > 0 && !unit.stats.notKnockbackable) {
      // An AutoKnockback unit on a radial blast's impact square has no way
      // out from there, so it goes away from the striker (FUN_00450a60).
      const origin =
        striker &&
        unit.stats.autoKnockback &&
        unit.x === shoveOrigin.x &&
        unit.y === shoveOrigin.y
          ? striker
          : shoveOrigin;
      const to = resolveShove(
        state,
        origin,
        unit,
        ownShove ? knockback : Math.max(1, Math.abs(knockback)),
        !knockedOut,
      );
      const key = `${to.x},${to.y}`;
      if ((to.x !== unit.x || to.y !== unit.y) && !shoveClaimed.has(key)) {
        shoveClaimed.add(key);
        hit.knockbackTo = to;
        events.push({
          type: "knockback",
          unitId: unit.id,
          from: { x: unit.x, y: unit.y },
          to,
        });
      }
    }

    if (knockedOut) {
      events.push({ type: "ko", unitId: unit.id });
      if (unit.stats.diesOnKnockOut) {
        events.push({ type: "death", unitId: unit.id });
      }
      // What it put out that dies with it (the dwarf engineer's shield)
      // comes off whoever wears it as it falls: the knockout routine
      // (FUN_00448ee0 at 0x449067) has the board take the first such one
      // it put on each unit off (FUN_00478bb0 -> FUN_0044c7b0 at
      // 0x478c81). One a hit before this has already spent isn't there.
      for (const other of state.units) {
        const buff = other.buffs.find(
          (b) =>
            b.spec.diesWithCaster &&
            b.sourceUnitId === unit.id &&
            !consumed.some(
              (r) => r.unitId === other.id && r.buffName === b.spec.name,
            ),
        );
        if (!buff) continue;
        const removal = {
          unitId: other.id,
          buffName: buff.spec.name,
          sourceUnitId: unit.id,
        };
        consumed.push(removal);
        casterDown.push(removal);
        events.push({
          type: "buffConsumed",
          unitId: other.id,
          buffName: buff.spec.name,
        });
      }
    }
    hits.push(hit);
  }

  return { hits, events, attached, consumed, leechable, spikesBack, backstab };
}

/**
 * The pull an attacker with a MagnetRange (the chieftain's 2) gives once
 * his hits have landed: the original's FUN_0044fd00, run at 0x447596.
 * Every enemy within MagnetRange of him (a full square, or a diamond with
 * `aoeUsesGridDistance`) - a body too - is moved his `knockback` squares
 * (-1: one toward him) along the line to him, diagonals included
 * (FUN_00450a60/FUN_00450b20 with the attacker as the impact). They go in
 * the board's gather order, row by row from the lowest (vtable 0x68 - the
 * same order chainArc's ties follow), each landing before the next, so the
 * first to a square takes it; a unit beside him has nowhere to go. A
 * `<NotKnockbackable/>` unit (a crystal) never moves, and one the hits
 * killed outright is gone. Units block, standing or knocked out, as for
 * any shove, and a unit still standing stops before the other side's deploy zone (see
 * inOtherSidesZone); a body doesn't. It
 * reads the board as his hits left it: an `<AutoKnockback/>` unit his blow
 * knocked back a square is gathered, and pulled, from there.
 */
function magnetPull(
  state: GameState,
  attacker: Unit,
  hits: Hit[],
): { unitId: number; from: GridPos; to: GridPos }[] {
  const spec = attacker.stats.attack;
  const knockedOut = new Set(
    hits.filter((h) => h.knockedOut).map((h) => h.unitId),
  );
  const moved = new Map<number, GridPos>(
    hits.flatMap((h) => (h.knockbackTo ? [[h.unitId, h.knockbackTo]] : [])),
  );
  const posOf = (u: Unit): GridPos => moved.get(u.id) ?? u;
  const onBoard = state.units.filter(
    (u) => !(knockedOut.has(u.id) && u.stats.diesOnKnockOut),
  );
  const blocked = (x: number, y: number) =>
    onBoard.some((u) => {
      const at = posOf(u);
      return at.x === x && at.y === y;
    });
  const caught = onBoard
    .filter(
      (u) =>
        u.player !== attacker.player &&
        withinRadius(
          posOf(u),
          attacker,
          spec.magnetRange,
          spec.aoeUsesGridDistance,
        ),
    )
    .sort((a, b) => posOf(a).y - posOf(b).y || posOf(a).x - posOf(b).x);
  return drawIn(state, attacker, caught, spec.knockback, {
    moved,
    standing: (u) => !u.knockedOut && !knockedOut.has(u.id),
    blocked,
  });
}

/**
 * Moves each of `caught` in turn `distance` squares along the line to
 * `centre`, diagonals included - below 0, toward it - and returns the ones
 * that moved. Each lands before the next, so the first to a square takes it.
 * `moved` has where the units already moved are, and gets these too.
 * magnetPull and pullIn say what stops them.
 */
function drawIn(
  state: GameState,
  centre: GridPos,
  caught: readonly Unit[],
  distance: number,
  board: {
    moved: Map<number, GridPos>;
    standing: (unit: Unit) => boolean;
    blocked: (x: number, y: number) => boolean;
  },
): { unitId: number; from: GridPos; to: GridPos }[] {
  const out: { unitId: number; from: GridPos; to: GridPos }[] = [];
  const toward = Math.sign(distance);
  for (const unit of caught) {
    if (unit.stats.notKnockbackable) continue;
    const from = board.moved.get(unit.id) ?? unit;
    const step = {
      x: Math.sign(from.x - centre.x) * toward,
      y: Math.sign(from.y - centre.y) * toward,
    };
    let pos = { x: from.x, y: from.y };
    for (let i = 0; i < Math.abs(distance); i++) {
      const next = { x: pos.x + step.x, y: pos.y + step.y };
      if (!inBounds(state.board, next.x, next.y)) break;
      if (board.blocked(next.x, next.y)) break;
      if (
        board.standing(unit) &&
        inOtherSidesZone(state, unit, next.x, next.y)
      ) {
        break;
      }
      pos = next;
    }
    if (pos.x !== from.x || pos.y !== from.y) {
      board.moved.set(unit.id, pos);
      out.push({ unitId: unit.id, from: { x: from.x, y: from.y }, to: pos });
    }
  }
  return out;
}

/**
 * Works out everything one attack does, without mutating `state`. Throws
 * if either unit id is unknown - callers pass ids straight from a Move, so
 * a miss is a bug, not a game condition.
 */
export function resolveAttack(
  state: GameState,
  attackerId: number,
  targetId: number,
): AttackResult {
  const attacker = state.units.find((u) => u.id === attackerId);
  const target = state.units.find((u) => u.id === targetId);
  if (!attacker)
    throw new Error(`resolveAttack: no unit with id ${attackerId}`);
  if (!target) throw new Error(`resolveAttack: no unit with id ${targetId}`);

  // One of the other side's under the Whisperer's hold strikes as a unit of
  // the side whose turn it is, and that's the one thing it does for them.
  const hold = holdOn(attacker);
  if (hold && isCommanded(state, attacker)) {
    const { view } = commandedView(state, attacker);
    const result = resolveAttack(view, attackerId, targetId);
    const removal = { unitId: attacker.id, buffName: hold.name };
    return {
      ...result,
      consumed: [...result.consumed, removal],
      events: [...result.events, { type: "buffConsumed", ...removal }],
    };
  }

  const spec = attacker.stats.attack;
  const impact: GridPos = { x: target.x, y: target.y };

  // A chieftain lunging at a target out of his reach lands beside it
  // first, stomping any body there, and the rest of the attack works from
  // that square: the resolver moves him before it reads his Power or how
  // far he is from his target (FUN_004460d0 at 0x4461e7, FUN_00448960).
  // `striker` is him where he strikes from; `view` the board with him
  // there and the body gone.
  const landing = lungeLanding(state, attacker, target);
  const landedOn = landing
    ? state.units.filter(
        (u) => u.knockedOut && u.x === landing.x && u.y === landing.y,
      )
    : [];
  const striker: Unit = landing ? { ...attacker, ...landing } : attacker;
  const view: GameState = landing
    ? {
        ...state,
        units: state.units.flatMap((u) =>
          u === attacker ? [striker] : landedOn.includes(u) ? [] : [u],
        ),
      }
    : state;

  // A radial blast pushes everything away from the impact tile; an
  // ordinary knockback pushes away from the attacker.
  const shoveOrigin: GridPos = spec.radialKnockback
    ? impact
    : { x: striker.x, y: striker.y };

  // A hit landing at melee range (adjacent - the only distance a pure
  // melee unit ever attacks from) or beyond it can carry its own damage
  // multiplier - see AttackSpec.meleeDamageMultiplier/rangedDamageMultiplier.
  // Mirrors game-controller.ts's own melee/ranged check for which anim to
  // play, computed independently there since the client picks that before
  // calling this (the attack's animation starts before the hit resolves).
  const isMelee = manhattanDistance(striker, target) === 1;

  // An attack aimed at a knocked-out body - only a <SoulLeech/> wraith, a
  // <RaiseDead> necromancer or a corpse-exploding witch can aim one (see
  // computeAttackTargets) - doesn't hit it: the resolver (FUN_004460d0)
  // stomps it instead, counts it for the soul leech below, and raises a
  // unit on it for a raiser.
  const aimedAtBody = target.knockedOut ? [target.id] : [];
  const stomped = [...landedOn.map((u) => u.id), ...aimedAtBody];
  const raised = target.knockedOut ? raiseFrom(attacker, target) : null;
  // A witch's corpse explosion: the blast around the body hits with her
  // Power x corpseExplosion, scaled by how far the body's max HP had grown
  // past its type's (0x4463f8-0x446467): trunc(P x 0.5 x maxHP/Hitpoints).
  let power = effectiveStat(view, striker, "power");
  if (target.knockedOut && spec.corpseExplosion > 0) {
    power = Math.trunc(
      power *
        Math.fround(spec.corpseExplosion) *
        Math.fround(maxHpOf(target) / target.stats.hitpoints),
    );
  }
  const {
    hits,
    events: hitEvents,
    attached,
    consumed,
    leechable,
    spikesBack,
    backstab,
  } = resolveHits(
    view,
    // A lunge strikes only the unit he lunged at: the resolver lists it
    // alone rather than building his blast (FUN_004460d0 at 0x446369).
    (landing
      ? [{ unit: target, damageFactor: 1 }]
      : attackTargets(view, striker, target)
    ).filter((s) => !s.unit.knockedOut),
    {
      power,
      multiplier: isMelee
        ? spec.meleeDamageMultiplier
        : spec.rangedDamageMultiplier,
      damageType: attacker.stats.damageType,
      // A magnet attacker's blow moves nobody but an AutoKnockback unit
      // (FUN_004460d0 passes MagnetRange > 0 at 0x44738c, which
      // FUN_00450b20 takes as "not its own knockback"); his pull comes
      // after, below.
      knockback: spec.knockback,
      shoveOrigin,
      attachOnHit: spec.attachOnHit,
      attachTargetId: target.id,
      aoeAttach: spec.aoeAttach,
      attachSourceId: attacker.id,
      // None for a strike at its own side's crystal, which mustn't take it
      // below OWN_CRYSTAL_FLOOR.
      crystalBonus:
        target.player === attacker.player
          ? 0
          : crystalDamageBonus(view, attacker.player),
      cutdownBonus: spec.cutdownBonus,
      execute: spec.execute,
      striker,
    },
  );
  const lunge = landing
    ? { from: { x: attacker.x, y: attacker.y }, to: landing }
    : null;
  // A MagnetRange attacker then draws in every enemy around him - unless
  // he lunged (0x44758b). A body his attack stomped is off the board by
  // then, so it's neither pulled nor in the way.
  const pulled =
    spec.magnetRange > 0 && !landing
      ? magnetPull(
          { ...view, units: view.units.filter((u) => !stomped.includes(u.id)) },
          striker,
          hits,
        )
      : [];
  // Stomping a body of the other side's sets off its Bloodrage before
  // anything is hit (FUN_0044f810, called at 0x4465fa for the aimed-at body
  // and from FUN_00448960 for a lunge's landing).
  const stompedUnits = state.units.filter((u) => stomped.includes(u.id));
  const enraged = bloodrageFor(state, stompedUnits, attacker);
  const events: GameEvent[] = [
    ...(lunge
      ? [{ type: "lunge", unitId: attacker.id, ...lunge } as const]
      : []),
    ...stomped.map((unitId): GameEvent => ({ type: "stomp", unitId })),
    ...enraged.map((a): GameEvent => ({
      type: "buffAttached",
      unitId: a.unitId,
      buffName: a.spec.name,
    })),
    ...(raised
      ? [{ type: "raise", unitId: raised.id, bodyId: target.id } as const]
      : []),
    ...hitEvents,
    ...pulled.map((p): GameEvent => ({ type: "knockback", ...p })),
  ];

  // The attacker's own "spend on your next attack" buffs (weaken it's
  // carrying, scroll, meat, Bloodrage) fired for this hit's damage above
  // and now wear off - once it has hit a unit: the resolver sets the flag
  // that spends them (`[ebp-0x144]`, 0x446f0e) as it works out a hit's
  // damage, and only then hands it to the consume routine (FUN_0044e890 at
  // 0x447b19). An attack that hits nobody - a wraith's consume, a raise, a
  // corpse explosion with no one beside the body - keeps them.
  if (hits.length > 0) {
    for (const removal of powerActionBuffs(attacker)) {
      consumed.push(removal);
      events.push({ type: "buffConsumed", ...removal });
    }
  }
  // Its ConsumeType Attack ones - the combo potion - go with any attack,
  // whatever it hit: the same burn's second argument, which only the
  // resolver sets (1 at 0x447b14; a heal and an ally ability pass 0),
  // takes ConsumeType 13 (0x44e971-0x44e97a). The sniper's crouch goes
  // whatever the burn is for.
  for (const b of attacker.buffs.filter(
    (b) =>
      b.spec.consume === "onAttack" ||
      b.spec.consume === "onActionMoveOrDamage",
  )) {
    const removal = { unitId: attacker.id, buffName: b.spec.name };
    consumed.push(removal);
    events.push({ type: "buffConsumed", ...removal });
  }
  // Glint, the Sunscour's team bonus: hurting a crystal powers up the
  // striker's next attack. This attack has just used up the last one.
  const { glint } = attacker.stats;
  if (
    glint &&
    hits.some(
      (h) =>
        h.damage > 0 &&
        state.units.find((u) => u.id === h.unitId)!.stats.victoryUnit,
    )
  ) {
    attached.push({
      unitId: attacker.id,
      spec: glint,
      sourceUnitId: attacker.id,
    });
    events.push({
      type: "buffAttached",
      unitId: attacker.id,
      buffName: glint.name,
    });
  }
  for (const removal of [
    ...pushedOut(state, pulled, consumed),
    ...consumedAlongside(state, consumed),
  ]) {
    consumed.push(removal);
    events.push({ type: "buffConsumed", ...removal });
  }

  const attackerHpBefore = attacker.hp;
  let leechHeal = 0;
  let gained = 0;
  // The leech and the spikes settle together (FUN_004460d0 at
  // 0x447675-0x4476da): what the leech gives, less what the spikes send
  // back.
  let net = -spikesBack;
  if (spec.leechPct > 0 && !attacker.knockedOut) {
    // A wraith's consume only pays out here, inside the leech step
    // (FUN_00450d40, called at 004476c9): its max HP grows and the heal
    // takes the same amount on top.
    gained = soulsGained(attacker, aimedAtBody.length);
    // Off the HP the hits actually took, truncated (0044768f).
    net += Math.trunc(leechable * spec.leechPct) + gained * SOUL_LEECH_MAX_HP;
  }
  if (net > 0) {
    // Then onto a multiple of 5 like any HP change, up to the max HP the
    // consume just raised (0x447709).
    leechHeal = Math.min(
      roundToFive(net),
      maxHpOf(attacker) + gained * SOUL_LEECH_MAX_HP - attackerHpBefore,
    );
  }
  // More sent back than leeched hurts the attacker. The rest goes through
  // the damage routine on it (0x44772c) as a hit of its own damage type,
  // so its own Defense or Resist takes its share, and a shield eats it.
  // It never takes the attacker below SPIKES_FLOOR_HP, and does nothing to
  // one already below (0x4476e8-0x447700).
  let spiked: SpikeResult | null = null;
  if (net < 0 && attackerHpBefore > SPIKES_FLOOR_HP) {
    const back = resolveHits(view, [{ unit: striker, damageFactor: 1 }], {
      power: Math.min(-net, attackerHpBefore - SPIKES_FLOOR_HP),
      damageType: attacker.stats.damageType,
      knockback: 0,
      shoveOrigin: striker,
      attachOnHit: [],
    });
    consumed.push(...back.consumed);
    spiked = { hit: back.hits[0]!, events: back.events };
  }
  const attackerHpAfter = spiked
    ? spiked.hit.hpAfter
    : attackerHpBefore + leechHeal;
  if (gained > 0) {
    events.push({
      type: "maxHp",
      unitId: attacker.id,
      before: maxHpOf(attacker),
      after: maxHpOf(attacker) + gained * SOUL_LEECH_MAX_HP,
    });
  }
  if (leechHeal > 0) {
    events.push({
      type: "heal",
      unitId: attacker.id,
      amount: leechHeal,
      hpBefore: attackerHpBefore,
      hpAfter: attackerHpAfter,
      source: "leech",
    });
  }

  return {
    attackerId: attacker.id,
    lunge,
    hits,
    pulled,
    stomped,
    apForStomp: apForStomp(stompedUnits, attacker),
    backstab,
    soulsGained: gained,
    raised,
    leechHeal,
    spiked,
    attackerHpBefore,
    attackerHpAfter,
    attached: [...enraged, ...attached],
    consumed,
    events,
  };
}

/**
 * `unit`'s own buffs a power-using action spends, one removal each: those
 * with ConsumeType PowerUsingAction, which the consume routine FUN_0044e890
 * burns when its first argument is set - by an attack that hit a unit (see
 * resolveAttack) and a heal that restored HP (heal.ts resolveHeal).
 */
export function powerActionBuffs(unit: Unit): BuffRemoval[] {
  return unit.buffs
    .filter((b) => b.spec.consume === "onPowerAction")
    .map((b) => ({ unitId: unit.id, buffName: b.spec.name }));
}

/**
 * The buffs a push spends on the units it moves, one removal each, leaving
 * out those `removals` already takes: the sniper's crouch goes with being
 * moved as much as with moving (FUN_0044e9b0 with 1, called at 0x450d25 for
 * a unit that ended on another square). An attack's own shove only moves a
 * unit it hurt, which has spent it already, so this is for the pushes that
 * move a unit unhurt, behind a shield: a cast's sweep and the chieftain's
 * pull.
 */
function pushedOut(
  state: GameState,
  pushed: readonly { unitId: number }[],
  removals: readonly BuffRemoval[],
): BuffRemoval[] {
  return pushed.flatMap(({ unitId }) =>
    state.units
      .find((u) => u.id === unitId)!
      .buffs.filter(
        (b) =>
          b.spec.consume === "onActionMoveOrDamage" &&
          !removals.some(
            (r) => r.unitId === unitId && r.buffName === b.spec.name,
          ),
      )
      .map((b) => ({ unitId, buffName: b.spec.name })),
  );
}

/**
 * The buffs that go along with `removals` because of `<ConsumesAllOthers/>`
 * (see BuffSpec.consumesAllOthers): the original's buff-removal routine,
 * once it has taken one off (0x44c77f), removes every other instance of
 * that buff its side carries, on any of its units, when that side is the
 * one whose turn it is. One removal per instance, leaving out those
 * `removals` already takes.
 */
export function consumedAlongside(
  state: GameState,
  removals: readonly BuffRemoval[],
): BuffRemoval[] {
  const out: BuffRemoval[] = [];
  const spread = new Set<string>();
  for (const { unitId, buffName } of removals) {
    const owner = state.units.find((u) => u.id === unitId)!;
    const { spec } = owner.buffs.find((b) => b.spec.name === buffName)!;
    if (
      !spec.consumesAllOthers ||
      owner.player !== state.activePlayer ||
      spread.has(buffName)
    ) {
      continue;
    }
    spread.add(buffName);
    for (const unit of state.units) {
      if (unit.player !== owner.player) continue;
      const carried = unit.buffs.filter((b) => b.spec.name === buffName);
      const taken = removals.filter(
        (r) => r.unitId === unit.id && r.buffName === buffName,
      );
      for (let i = taken.length; i < carried.length; i++) {
        out.push({ unitId: unit.id, buffName });
      }
    }
  }
  return out;
}

/**
 * The HP a raised unit starts on: the resolver sets it with
 * FUN_00449180(100) at 0x4466cc, which rounds to 5 and leaves a type whose
 * max HP is below that at its full HP.
 */
export const RAISED_HP = 100;

/**
 * The unit `attacker` raises from the knocked-out `body` it stomps, or
 * null if it raises nothing: FUN_00456b70 makes one of the raised type -
 * the body's own with `PreserveTargetType` - for the attacker's side,
 * standing where the body lay (FUN_004460d0 at 0x446624-0x4466cc).
 */
function raiseFrom(attacker: Unit, body: Unit): Unit | null {
  const raiseDead = attacker.stats.raiseDead;
  if (!raiseDead) return null;
  const { typeName, stats } = raiseDead.raises ?? body;
  const raised = createUnit(typeName, stats, attacker.player, body.x, body.y);
  raised.hp = Math.min(raised.maxHp, RAISED_HP);
  return raised;
}

/**
 * Where a cast's push - a power with knockback above 0: the typhoon, the
 * TF2 bomb cart - sends each of `movers`, by id; units it doesn't move
 * are left out. `down` are the ones the cast itself knocked out. The
 * original's FUN_00436030, run after every hit is applied:
 *
 * - Farthest from the cast's column first (an exchange sort on
 *   |x - cast x|), each move landing before the next, so a unit can slide
 *   into the square the one ahead of it just left. Units the same distance
 *   out never share a row on the same side, so their order doesn't matter.
 * - Straight left or right, never diagonal: away from the cast's column,
 *   and from within it back toward the unit's own side (player 0's is the
 *   left) - or away from the board edge when the cast is on one
 *   (0x4361e1-0x43620d).
 * - Up to `distance` squares, one at a time, stopping before the edge or
 *   another unit, standing or knocked out (FUN_00450b20). A `<NotKnockbackable/>` unit (a crystal)
 *   never moves; one the cast killed outright or stomped (`gone`) is off
 *   the board, so it neither moves nor blocks (the sweep skips a unit no
 *   longer on the board), and a unit it knocked out is a body, which is
 *   pushed. A unit still standing also stops before the other side's
 *   deploy zone (see inOtherSidesZone); a body doesn't.
 *
 * Every unit the cast landed on is pushed, whatever a shield did with its
 * hit: the executor lists each one after its damage (0x42c6fc). So is a
 * body already lying in the blast that the cast doesn't stomp: the
 * per-target loop sends it straight to the list (0x42c450 -> 0x42c6f9).
 */
function sweepAside(
  state: GameState,
  impact: GridPos,
  movers: readonly Unit[],
  down: ReadonlySet<number>,
  distance: number,
  gone: ReadonlySet<number>,
): Map<number, GridPos> {
  const moved = new Map<number, GridPos>();
  const posOf = (u: Unit): GridPos => moved.get(u.id) ?? u;
  const blocked = (x: number, y: number) =>
    state.units.some((u) => {
      if (gone.has(u.id)) return false;
      const at = posOf(u);
      return at.x === x && at.y === y;
    });
  const out = (u: Unit) => Math.abs(u.x - impact.x);
  const order = [...movers].sort((a, b) => out(b) - out(a));
  const lastColumn = state.board.width - 1;
  for (const unit of order) {
    if (unit.stats.notKnockbackable || gone.has(unit.id)) continue;
    const step =
      unit.x < impact.x
        ? -1
        : unit.x > impact.x
          ? 1
          : impact.x === 0
            ? 1
            : impact.x === lastColumn
              ? -1
              : unit.player === 0
                ? -1
                : 1;
    const standing = !unit.knockedOut && !down.has(unit.id);
    let pos = { x: unit.x, y: unit.y };
    for (let i = 0; i < distance; i++) {
      const next = { x: pos.x + step, y: pos.y };
      if (!inBounds(state.board, next.x, next.y)) break;
      if (blocked(next.x, next.y)) break;
      if (standing && inOtherSidesZone(state, unit, next.x, next.y)) break;
      pos = next;
    }
    if (pos.x !== unit.x) moved.set(unit.id, pos);
  }
  return moved;
}

/**
 * Where a cast's pull leaves the units it moved: the Lodestone's, the
 * remake's own, by the same rules as the chieftain's (see drawIn). The ones
 * nearest `impact` go first, so a unit doesn't stop the one behind it when
 * both have room. Units block, standing or knocked out, but for the ones in
 * `gone`; a `<NotKnockbackable/>` one never moves, and one still standing
 * stops before the other side's deploy zone. Nothing holds the square aimed
 * at itself, so an enemy can be drawn onto it.
 */
function pullIn(
  state: GameState,
  impact: GridPos,
  movers: readonly Unit[],
  down: ReadonlySet<number>,
  distance: number,
  gone: ReadonlySet<number>,
): Map<number, GridPos> {
  const moved = new Map<number, GridPos>();
  const out = (u: Unit) => manhattanDistance(u, impact);
  const drawn = drawIn(
    state,
    impact,
    movers.filter((u) => !gone.has(u.id)).sort((a, b) => out(a) - out(b)),
    distance,
    {
      moved,
      standing: (u) => !u.knockedOut && !down.has(u.id),
      blocked: (x, y) =>
        state.units.some((u) => {
          const at = moved.get(u.id) ?? u;
          return !gone.has(u.id) && at.x === x && at.y === y;
        }),
    },
  );
  return new Map(drawn.map(({ unitId, to }) => [unitId, to]));
}

/**
 * Works out an AoE spell dropped straight onto a board tile with no
 * attacking unit (a dock "power" like inferno/typhoon) - every non-KO'd
 * enemy of the caster within `cast.aoeRadius` of `impact`, or its
 * `bonusRange` box, takes the hit, scaled by its distance from `impact`
 * (see AreaCastSpec.aoeDamageConservation; every power but the dragon and
 * the Pulverizer leaves it at 1, the full hit). The caster's own units are
 * spared, as the action executor's CastPower case (FUN_0042bb40 case 8,
 * re/findings/steam_ally_ability_big_0042bb40.c) skips any unit on the
 * power's own team unless its AttackInfo has AOEFriendlyFire (`+0x54`).
 * Not ported: it also hits an `<AttackableByAll/>` unit (the bamboo) on
 * the caster's side, a flag the rules don't model yet. With
 * `cast.transferToAllies` the caster's side then shares out what the blast
 * took - see transferToAllies.
 *
 * The train (see train.ts) is a cast like any other, by its TrainHazard
 * type, and uses the rest of what the case does: a `bonusRange` box on top
 * of the radius (withinBlast) - which the dragon has too, its line -
 * friendly fire that can't take one of the caster's own units below
 * CAST_ALLY_HP_FLOOR, and `vaporize`/`autoStomp` stomps (see
 * AreaCastResult.stomped).
 */
export function resolveAreaCast(
  state: GameState,
  impact: GridPos,
  cast: AreaCastSpec,
): AreaCastResult {
  let radius = cast.aoeRadius;
  let primary: Unit | undefined;
  if (cast.primaryTarget) {
    const { unitId, aoeOnlyAgainstCrystals } = cast.primaryTarget;
    primary = state.units.find((u) => u.id === unitId);
    if (!primary) throw new Error(`resolveAreaCast: no unit with id ${unitId}`);
    if (aoeOnlyAgainstCrystals && !primary.stats.victoryUnit) radius = 0;
  }
  const { xMin, xMax, yMin, yMax } = cast.bonusRange ?? NO_BONUS_RANGE;
  const box =
    cast.asymmetricTargeting && cast.casterPlayer === 1
      ? { xMin: -xMax, xMax: -xMin, yMin, yMax }
      : { xMin, xMax, yMin, yMax };
  if (cast.respawn) {
    const own = state.units.filter(
      (u) =>
        (u.player === cast.casterPlayer || cast.aoeFriendlyFire) &&
        withinBlast(u, impact, radius, box, cast.aoeUsesGridDistance),
    );
    return respawnCast(state, own, cast.respawn.room);
  }
  const blast = state.units.filter(
    (u) =>
      (u.player !== cast.casterPlayer || cast.aoeFriendlyFire) &&
      withinBlast(u, impact, radius, box, cast.aoeUsesGridDistance),
  );
  const conservation = cast.aoeDamageConservation ?? 1;
  const targets: TargetShare[] = blast
    .filter((u) => !u.knockedOut)
    .map((unit) => ({
      unit,
      damageFactor:
        conservation **
        Math.max(Math.abs(unit.x - impact.x), Math.abs(unit.y - impact.y)),
      incomingCap:
        unit.player === cast.casterPlayer
          ? unit.hp - CAST_ALLY_HP_FLOOR
          : undefined,
    }));
  // A body in the blast is stomped rather than hit, by a Vaporize caster,
  // or by an AutoStomp one when it lies on the square aimed at
  // (0x42c460-0x42c4b6). Bodies can always be stomped here: the remake
  // doesn't model `<CannotStomp/>`, which no shipped unit has.
  const bodies = blast.filter(
    (u) =>
      u.knockedOut &&
      (cast.vaporize ||
        (cast.autoStomp && u.x === impact.x && u.y === impact.y)),
  );
  const { sprouts } = cast;
  if (sprouts) {
    bodies.push(
      ...state.units.filter(
        (u) =>
          u.knockedOut &&
          !u.stats.victoryUnit &&
          withinBlast(u, impact, radius, box, cast.aoeUsesGridDistance),
      ),
    );
  }

  const resolved = resolveHits(state, targets, {
    power: cast.power,
    damageType: cast.damageType,
    // A cast's push isn't an attack's: it comes after every hit, sideways
    // (see sweepAside below).
    knockback: 0,
    shoveOrigin: impact,
    attachOnHit: cast.attachOnHit,
    // The crystal squares count for the player whose turn it is
    // (FUN_0042bb40's current player, 0x42bbf9-0x42bc19; FUN_0045bd10 at
    // 0x42c511), whoever's cast it is. A power that only spreads around a
    // crystal (AOEOnlyAgainstCrystals, AttackInfo +0x53) gives it to every
    // unit in its blast when aimed at one (0x42c4d5-0x42c4f7); any other
    // cast gives it to each crystal it hits (0x42c4f9). Each unit gets it
    // at its share of the blast (0x42c5bf-0x42c5db).
    crystalBonus: crystalDamageBonus(state, state.activePlayer),
    crystalBonusForAll:
      !!cast.primaryTarget?.aoeOnlyAgainstCrystals &&
      !!primary?.stats.victoryUnit,
  });
  const { hits, attached, consumed } = resolved;
  // Whoever an AutoStomp cast knocks out is stomped as it falls
  // (0x42c610-0x42c64a), unless its own type already took it off the
  // board (`<DiesOnKnockOut/>`, see applyHits).
  const knockedOut = targets
    .map((t) => t.unit)
    .filter((u) => hits.find((h) => h.unitId === u.id)!.knockedOut);
  const autoStomped = knockedOut.filter(
    (u) =>
      !u.stats.diesOnKnockOut &&
      (cast.autoStomp || (sprouts && !u.stats.victoryUnit)),
  );
  const stomped = [...bodies, ...autoStomped];
  const sprouted = sprouts
    ? stomped.map((body) => sproutAt(body, sprouts, cast.casterPlayer))
    : [];
  const events: GameEvent[] = [
    ...bodies.map((u): GameEvent => ({ type: "stomp", unitId: u.id })),
    ...resolved.events.flatMap((e): GameEvent[] =>
      e.type === "ko" && autoStomped.some((u) => u.id === e.unitId)
        ? [e, { type: "stomp", unitId: e.unitId }]
        : [e],
    ),
  ];
  for (const { unit, bodyId } of sprouted) {
    events.push({ type: "sprout", unitId: unit.id, bodyId });
  }
  // The stomps set off Bloodrage with the caster's side as the stomper
  // (FUN_0044f810), on teammates still standing once the cast is over.
  const down = new Set(knockedOut.map((u) => u.id));
  const enraged = bloodrageFor(state, stomped, {
    player: cast.casterPlayer,
  }).filter((a) => !down.has(a.unitId));
  for (const a of enraged) {
    events.push({
      type: "buffAttached",
      unitId: a.unitId,
      buffName: a.spec.name,
    });
  }
  const gone = new Set([
    ...bodies.map((u) => u.id),
    ...autoStomped.map((u) => u.id),
    ...knockedOut.filter((u) => u.stats.diesOnKnockOut).map((u) => u.id),
  ]);
  // The executor runs its sweep for a power whose knockback is above 0
  // (FUN_0042bb40 at 0x42c755) and does nothing for one below, which no
  // shipped power has: the pull is the remake's, for the Lodestone. The
  // bodies lying in the blast go with the units it hit.
  const pushedBodies: AreaCastResult["pushedBodies"] = [];
  const swept = (cast.knockback < 0 ? pullIn : sweepAside)(
    state,
    impact,
    [
      ...targets.map((t) => t.unit),
      ...blast.filter((u) => u.knockedOut && !bodies.includes(u)),
    ],
    down,
    cast.knockback,
    gone,
  );
  for (const [unitId, to] of swept) {
    const unit = state.units.find((u) => u.id === unitId)!;
    const hit = hits.find((h) => h.unitId === unitId);
    if (hit) hit.knockbackTo = to;
    else pushedBodies.push({ unitId, to });
    events.push({
      type: "knockback",
      unitId,
      from: { x: unit.x, y: unit.y },
      to,
    });
  }
  const moved = [...swept.keys()].map((unitId) => ({ unitId }));
  for (const removal of pushedOut(state, moved, consumed)) {
    consumed.push(removal);
    events.push({ type: "buffConsumed", ...removal });
  }
  const transfers = cast.transferToAllies
    ? transferToAllies(state, cast.casterPlayer, hits, cast.transferToAllies)
    : [];
  for (const t of transfers) {
    if (t.maxHpGain > 0) {
      const before = maxHpOf(state.units.find((u) => u.id === t.unitId)!);
      events.push({
        type: "maxHp",
        unitId: t.unitId,
        before,
        after: before + t.maxHpGain,
      });
    }
    if (t.revived) {
      events.push({ type: "revive", unitId: t.unitId, hpAfter: t.hpAfter });
    } else if (t.hpAfter > t.hpBefore) {
      events.push({
        type: "heal",
        unitId: t.unitId,
        amount: t.hpAfter - t.hpBefore,
        hpBefore: t.hpBefore,
        hpAfter: t.hpAfter,
        source: "transfer",
      });
    }
  }

  return {
    hits,
    attached,
    consumed,
    transfers,
    stomped: stomped.map((u) => u.id),
    enraged,
    events,
    respawned: [],
    pushedBodies,
    sprouted,
  };
}

/**
 * A respawn cast (the TF2 respawn token): the cast case of the action
 * executor (FUN_0042bb40) checks for one first, for each unit in the
 * blast, standing or not (0x42c35e-0x42c404). A unit of the other side is
 * skipped outright, unless the power has AOEFriendlyFire (AttackInfo
 * `+0x54`), so no one is hit and no body is stomped. Each of `units` is
 * respawned:
 * - everything it carries comes off, gear and buffs, through the
 *   buff-removal routine (FUN_0044c930 -> FUN_0044c630), so a
 *   ConsumesAllOthers buff takes its side's others with it (see
 *   consumedAlongside);
 * - its HP is set to its type's Hitpoints (FUN_00449180 with type
 *   `+0x134`): rounded to 5, unless that's above its max HP - which keeps
 *   any bonus it had - or already its HP;
 * - it moves off the board into its player's dock (the board's slot
 *   0x98, 0x454150), where it's an ordinary tile again (state 1, the
 *   dock's 0x4af50e). The dock takes it in its lowest free slot (0x452a40
 *   scans from 0), and the cast has taken the power out of its own slot
 *   by then (0x42c18b). With no slot free the move fails: it stays where
 *   it lay, stripped, on its new HP.
 * `room` is how many dock slots are free.
 */
function respawnCast(
  state: GameState,
  units: readonly Unit[],
  room: number,
): AreaCastResult {
  const stripped: BuffRemoval[] = units.flatMap((unit) =>
    unit.buffs.map(({ spec, sourceUnitId }) => ({
      unitId: unit.id,
      buffName: spec.name,
      sourceUnitId,
    })),
  );
  const respawned = units.map((unit, i): Respawn => {
    const hitpoints = unit.stats.hitpoints;
    const max = roundToFive(unit.maxHp);
    return {
      unitId: unit.id,
      hpAfter:
        hitpoints > max || hitpoints === unit.hp
          ? unit.hp
          : roundToFive(hitpoints),
      toDock: i < room,
    };
  });
  return {
    hits: [],
    attached: [],
    consumed: [...stripped, ...consumedAlongside(state, stripped)],
    transfers: [],
    stomped: [],
    enraged: [],
    events: [],
    respawned,
    pushedBodies: [],
    sprouted: [],
  };
}

/**
 * Soul Harvest's other half, from the cast case of the action executor
 * (FUN_0042bb40, 0x42c80f-0x42ca1f). The pool is the HP the blast's
 * `hits` took, crystals and other `<Inanimate/>` units not counted
 * (0x42c5ef-0x42c60a), times `transfer.fraction`, truncated. It's split
 * among every unit of `casterPlayer`'s on the board except its crystals,
 * knocked-out ones included, as if there were three more of them: the
 * share is pool / (allies + 3), truncated and then rounded to a multiple
 * of 5. Each ally's max HP grows by the share first (with
 * `raisesMaxHp`). A standing one then heals by it, up to that max, and a
 * knocked-out one is revived (FUN_00448600) on share x
 * `reviveMultiplier`, unless that comes to nothing. A pool or share of 0
 * changes nobody. Assumes the blast didn't hit the caster's side: no
 * shipped power with a transfer has `aoeFriendlyFire`.
 */
function transferToAllies(
  state: GameState,
  casterPlayer: number,
  hits: Hit[],
  transfer: TransferToAllies,
): AllyTransfer[] {
  const taken = hits.reduce((sum, hit) => {
    const { stats } = state.units.find((u) => u.id === hit.unitId)!;
    return stats.victoryUnit || stats.inanimate ? sum : sum + hit.damage;
  }, 0);
  const pool = Math.trunc(taken * Math.fround(transfer.fraction));
  const allies = state.units.filter(
    (u) => u.player === casterPlayer && !u.stats.victoryUnit,
  );
  const share = roundToFive(Math.trunc(pool / (allies.length + 3)));
  if (share <= 0) return [];
  return allies.map((ally) => {
    const maxHpGain = transfer.raisesMaxHp ? share : 0;
    const maxHp = maxHpOf(ally) + maxHpGain;
    const hpAfter = ally.knockedOut
      ? Math.min(
          maxHp,
          roundToFive(
            Math.trunc(share * Math.fround(transfer.reviveMultiplier)),
          ),
        )
      : Math.min(maxHp, ally.hp + share);
    return {
      unitId: ally.id,
      maxHpGain,
      hpBefore: ally.hp,
      hpAfter,
      revived: ally.knockedOut && hpAfter > 0,
    };
  });
}

/**
 * The part of applying a result that's common to a unit attack and a bare-
 * tile area cast: HP changes, knockback moves, KO flips (+ `koCount`), spent
 * buffs removed, new ones staples on. Consume runs before attach, so a
 * debuff this same hit applies isn't immediately swept away by the hit's
 * own on-damage consume.
 *
 * A unit knocked out whose type `<DiesOnKnockOut/>` still counts as a KO,
 * but then leaves the board for good. The attack resolver (FUN_004460d0,
 * re/findings/steam_attack_resolver_004460d0.c) sends any hit unit that's
 * now knocked out and has that flag (EntityTypeInfo `+0x199 & 0x10`)
 * straight to FUN_0044f810, the same routine a stomp uses. Returns those
 * units, already removed, for the caller's visuals.
 */
function applyHits(
  state: GameState,
  result: Pick<AttackResult, "hits" | "attached" | "consumed">,
): Unit[] {
  const died: Unit[] = [];
  for (const hit of result.hits) {
    const unit = state.units.find((u) => u.id === hit.unitId);
    if (!unit) continue;
    unit.hp = hit.hpAfter;
    if (hit.knockbackTo) {
      unit.x = hit.knockbackTo.x;
      unit.y = hit.knockbackTo.y;
    }
    if (hit.knockedOut && !unit.knockedOut) {
      unit.knockedOut = true;
      // Its count to leaving the board starts again (see moves.ts
      // expireBodies): a unit revived and knocked out again lies there
      // its full time again.
      unit.koTurns = 0;
      state.koCount++;
      state.koCountByType[unit.typeName] =
        (state.koCountByType[unit.typeName] ?? 0) + 1;
      if (unit.stats.diesOnKnockOut) died.push(unit);
    }
  }
  if (died.length > 0) {
    state.units = state.units.filter((u) => !died.includes(u));
  }

  dropBuffs(state, result.consumed);
  for (const { unitId, spec, sourceUnitId } of result.attached) {
    const unit = state.units.find((u) => u.id === unitId);
    if (unit) attachBuff(unit, spec, sourceUnitId);
  }
  return died;
}

/** `buffs` once `removals` are taken off (one of that name for each, whoever put it there: what the hit's damage uses up) and `attachments` put on, in that order - what a hit unit wears after it. */
function buffsAfter(
  buffs: readonly ActiveBuff[],
  removals: readonly BuffRemoval[],
  attachments: readonly BuffAttachment[],
): ActiveBuff[] {
  const after = buffs.slice();
  for (const { buffName } of removals) {
    const i = after.findIndex((b) => b.spec.name === buffName);
    if (i !== -1) after.splice(i, 1);
  }
  for (const { spec, sourceUnitId } of attachments) {
    after.push({ spec, sourceUnitId });
  }
  return after;
}

/** Takes each of `removals` off its unit (mutating `state`): one buff of that name, the first it finds, for each. */
export function dropBuffs(
  state: GameState,
  removals: readonly BuffRemoval[],
): void {
  for (const { unitId, buffName, sourceUnitId } of removals) {
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) continue;
    const i = unit.buffs.findIndex(
      (b) =>
        b.spec.name === buffName &&
        (sourceUnitId === undefined || b.sourceUnitId === sourceUnitId),
    );
    if (i !== -1) unit.buffs.splice(i, 1);
  }
}

/**
 * Writes an AttackResult into `state` (mutating it): everything `applyHits`
 * does, plus stomping the body it was aimed at (see stomp.ts), growing a
 * wraith that consumed it, healing the attacker for leech (or hurting it
 * with its victims' spikes) and taking the
 * attack's `chargeCost` off its charges (0x4461e2). Meant to run
 * on a state the caller already owns/cloned. Returns the units the attack
 * killed outright (`<DiesOnKnockOut/>`), which are no longer in
 * `state.units`; a stomped body isn't one of them.
 */
export function applyAttackResult(
  state: GameState,
  result: AttackResult,
): Unit[] {
  const died = applyHits(state, {
    ...result,
    // The attacker's own hit from its victims' spikes lands with the rest.
    hits: result.spiked ? [...result.hits, result.spiked.hit] : result.hits,
  });
  for (const body of state.units.filter((u) => result.stomped.includes(u.id))) {
    stompAt(state, body.x, body.y);
  }
  state.ap += result.apForStomp;
  // A copy, so a plan applied to two states never shares the unit.
  if (result.raised) state.units.push({ ...result.raised, buffs: [] });
  for (const pull of result.pulled) {
    const unit = state.units.find((u) => u.id === pull.unitId);
    if (unit) {
      unit.x = pull.to.x;
      unit.y = pull.to.y;
    }
  }
  const attacker = state.units.find((u) => u.id === result.attackerId);
  if (attacker) {
    // A lunge's landing square, which the stomp above has just cleared.
    if (result.lunge) {
      attacker.x = result.lunge.to.x;
      attacker.y = result.lunge.to.y;
    }
    attacker.soulsConsumed += result.soulsGained;
    attacker.maxHp += result.soulsGained * SOUL_LEECH_MAX_HP;
    if (result.leechHeal > 0) attacker.hp = result.attackerHpAfter;
    attacker.charge -= attacker.stats.attack.chargeCost;
  }
  return died;
}

/**
 * Writes an `AreaCastResult` into `state` (mutating it), returning the
 * units it killed outright - see `applyHits`. Its stomps then take their
 * units off the board for good (stomp.ts stompAt, which counts them), and
 * the Bloodrage they set off goes on. Then the caster's side takes its
 * transfers: max HP, HP, and a revived unit stood back up (still counted
 * in `koCount`, as a healer's revive is). Last, each respawned unit takes
 * its new HP, and one going to the dock leaves the board, standing - the
 * caller puts it in the dock.
 */
export function applyAreaCastResult(
  state: GameState,
  result: AreaCastResult,
): Unit[] {
  const died = applyHits(state, result);
  for (const { unitId, to } of result.pushedBodies) {
    const body = state.units.find((u) => u.id === unitId)!;
    body.x = to.x;
    body.y = to.y;
  }
  for (const body of state.units.filter((u) => result.stomped.includes(u.id))) {
    stompAt(state, body.x, body.y);
  }
  // A copy, so applying the plan again grows them afresh.
  for (const { unit } of result.sprouted) state.units.push({ ...unit });
  for (const { unitId, spec, sourceUnitId } of result.enraged) {
    attachBuff(
      state.units.find((u) => u.id === unitId)!,
      spec,
      sourceUnitId,
    );
  }
  for (const t of result.transfers) {
    const ally = state.units.find((u) => u.id === t.unitId);
    if (!ally) continue;
    ally.maxHp += t.maxHpGain;
    ally.hp = t.hpAfter;
    if (t.revived) ally.knockedOut = false;
  }
  for (const { unitId, hpAfter, toDock } of result.respawned) {
    const unit = state.units.find((u) => u.id === unitId)!;
    unit.hp = hpAfter;
    if (!toDock) continue;
    unit.knockedOut = false;
    state.units = state.units.filter((u) => u !== unit);
  }
  return died;
}
