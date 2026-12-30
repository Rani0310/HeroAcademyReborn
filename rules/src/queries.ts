import type { BuffSpec, GridPos } from "./types.js";
import type { GameState, Unit } from "./state.js";
import type { Hit } from "./combat.js";
import {
  inBounds,
  unitAt,
  enemyUnitsOf,
  maxHpOf,
  inOtherSidesZone,
} from "./state.js";
import { effectiveStat, applyStatEffects } from "./buffs.js";
import { OWN_CRYSTAL_FLOOR, commandedView, isCommanded } from "./sands.js";

// Movement/targeting rules ported from the decompiled original engine -
// see ../../src/rules.js and re/README.md ("Combat/targeting system") for
// the reverse-engineering behind these.

export function manhattanDistance(a: GridPos, b: GridPos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/**
 * `unit`'s move range this turn: its base MoveRange plus `<amount>` (2) if
 * it's standing on a Speed premium square - "Increases the movement range
 * of any unit standing on this square by 2" (the original's own tooltip,
 * HeroAcademySteam/itactics/en.lproj/Localizable.strings). Speed isn't a combat StatKey so
 * it lives here rather than in effectiveStat().
 *
 * Then each buff it carries bends it, in the order they went on, truncated
 * after each - the sandvich's +2 (`modifyStat` target `MoveRange`). The
 * original's move-range getter FUN_0044de70 does the square first
 * (0x44decb), then runs every buff's effects on target 16 through
 * FUN_0048ce00 (0x44ded0-0x44df89). It asks no auras.
 */
export function effectiveMoveRange(state: GameState, unit: Unit): number {
  const onSpeedTile = state.premiumTiles.some(
    (t) => t.x === unit.x && t.y === unit.y && t.type.toLowerCase() === "speed",
  );
  const bonus = onSpeedTile
    ? (state.settings.premiumTileAmounts.speed ?? 0)
    : 0;
  let range = unit.stats.moveRange + bonus;
  for (const { spec } of unit.buffs) {
    range = Math.trunc(applyStatEffects(range, spec, "moveRange"));
  }
  return range;
}

/** Whether (x, y) is a Teleporter premium square. */
export function isTeleporterSquare(
  state: GameState,
  x: number,
  y: number,
): boolean {
  return state.premiumTiles.some(
    (t) => t.x === x && t.y === y && t.type.toLowerCase() === "teleporter",
  );
}

/**
 * Every tile `unit` could move to this turn: a breadth-first search
 * outward from its position, up to its MoveRange in steps. Occupied
 * tiles can be passed through (they don't block traversal) but can't
 * be the tile the unit ends its move on.
 *
 * A unit standing on a Teleporter square can also move to any other one,
 * however far ("move instantly to any other Teleporter square"). The
 * original's move check (FUN_00445430) takes a move that's within range,
 * or one from a Teleporter (premium type 7) to another by a unit whose
 * move range is above 0 (0x4454bf-0x4454e8). Either way the square must be
 * free or hold a body to stomp, and not in the other side's deploy zone
 * (see inOtherSidesZone). A square there can still be passed through: the
 * original only checks where the unit ends up.
 * @returns "x,y" keys
 */
export function computeMoveRange(state: GameState, unit: Unit): Set<string> {
  const { board } = state;
  const range = effectiveMoveRange(state, unit);
  const stepsToReach = new Map<string, number>([[`${unit.x},${unit.y}`, 0]]);
  const reachable = new Set<string>();
  const queue: GridPos[] = [{ x: unit.x, y: unit.y }];

  while (queue.length > 0) {
    const current = queue.shift() as GridPos;
    const steps = stepsToReach.get(`${current.x},${current.y}`) as number;
    if (steps >= range) continue;

    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next = { x: current.x + dx, y: current.y + dy };
      const key = `${next.x},${next.y}`;
      if (!inBounds(board, next.x, next.y)) continue;
      if (stepsToReach.has(key)) continue;

      stepsToReach.set(key, steps + 1);
      queue.push(next);
      // Can pass through, but not stop on, an occupied tile or one in the
      // other side's deploy zone.
      if (
        !unitAt(state, next.x, next.y) &&
        !inOtherSidesZone(state, unit, next.x, next.y)
      ) {
        reachable.add(key);
      }
    }
  }
  if (range > 0 && isTeleporterSquare(state, unit.x, unit.y)) {
    // Its own square isn't free: it's standing on it.
    for (const { x, y } of state.premiumTiles) {
      if (
        isTeleporterSquare(state, x, y) &&
        !unitAt(state, x, y) &&
        !inOtherSidesZone(state, unit, x, y)
      ) {
        reachable.add(`${x},${y}`);
      }
    }
  }
  return reachable;
}

/**
 * Whether the path `from` -> `via` -> `to` bends by 45° or less at `via`.
 * The original takes `ccpAngle` between from->via and via->to and compares
 * it against the double at 0x52c2e0, π/4 plus a hair, so exactly 45° still
 * counts. This is the same test in integers: cos θ >= cos 45° is
 * `dot >= 0 && 2·dot² >= |a|²·|b|²`. On a board this size a non-45° grid
 * angle is never within that hair of 45°, so the two agree exactly.
 */
function bendsAtMost45(from: GridPos, via: GridPos, to: GridPos): boolean {
  const ax = via.x - from.x;
  const ay = via.y - from.y;
  const bx = to.x - via.x;
  const by = to.y - via.y;
  const dot = ax * bx + ay * by;
  return dot >= 0 && 2 * dot * dot >= (ax * ax + ay * ay) * (bx * bx + by * by);
}

/**
 * The enemy standing in the way of `unit` reaching `to`, or null when the
 * way is clear - the original's `rangedAttackBlockingVersion2` blocker query
 * (FUN_0044f440, re/findings/steam_blocker_query.c), the only blocking mode
 * shipped settings.xml turns on. Every tile in the bounding box between the
 * two, both endpoints excluded, is a candidate; one blocks when an enemy of
 * `unit` stands on it and the path bends by 45° or less there (see
 * bendsAtMost45). Allies never block, nor do knocked-out units, so a unit
 * can shoot past its own side. It walks the box a row at a time, top to
 * bottom and each row left to right, moving on to the next row at a row's
 * first blocker, and hands back the last one it found (0x44f5cb). Not
 * ported: a blocker wearing a buff with `untargettable` (effect type 8,
 * FUN_0044bb70 at 0x44f51c) doesn't block. Only `tf2a-spyBuff` has it, and
 * nothing hands that buff out. The spy's own cloak,
 * `untargettableAtRangeIfAlive`, doesn't stop him blocking (see cloakedFrom).
 */
export function blockerOf(
  state: GameState,
  unit: Unit,
  to: GridPos,
): Unit | null {
  let found: Unit | null = null;
  for (let y = Math.min(unit.y, to.y); y <= Math.max(unit.y, to.y); y++) {
    for (let x = Math.min(unit.x, to.x); x <= Math.max(unit.x, to.x); x++) {
      if ((x === unit.x && y === unit.y) || (x === to.x && y === to.y))
        continue;
      const blocker = unitAt(state, x, y);
      if (!blocker || blocker.player === unit.player) continue;
      if (bendsAtMost45(unit, { x, y }, to)) {
        found = blocker;
        break;
      }
    }
  }
  return found;
}

/**
 * Whether `unit` can reach `to` without an enemy standing in the way (see
 * blockerOf). An attack with `ignoresBlockers` skips the check (the original
 * also skips it for `pierceMultiplier > 0`, which only the TF2 pyro sets,
 * and it carries `ignoresBlockers` too). Only attacks have it - the
 * original's attack targeting check, FUN_00444aa0. A heal doesn't (see
 * heal.ts computeHealTargets).
 */
export function hasLineOfSight(
  state: GameState,
  unit: Unit,
  to: GridPos,
): boolean {
  return unit.stats.attack.ignoresBlockers || !blockerOf(state, unit, to);
}

/**
 * Whether `unit` is a raiser that can't raise `body` for where it lies: in
 * its other side's deploy zone, where only a `canBeDeployedTo` unit may be
 * stood up - see computeAttackTargets.
 */
function raiseBarred(state: GameState, unit: Unit, body: Unit): boolean {
  const { raiseDead } = unit.stats;
  if (!raiseDead) return false;
  const raised = raiseDead.raises?.stats ?? body.stats;
  return (
    !raised.canBeDeployedTo && inOtherSidesZone(state, unit, body.x, body.y)
  );
}

/**
 * Whether `target`'s cloak hides it from `unit`'s attack: it is
 * `untargettableAtRangeIfAlive` (the TF2 spy), still standing, and more
 * than one square away (Manhattan) - and `unit` isn't one that
 * `canTargetStealthedUnits` (the pyro). The original's targeting check
 * FUN_00444aa0 skips it all for such an attacker (0x444cac), then turns
 * the target away when its type's `<BuffInfo>` has the effect, FUN_0044e6e0
 * puts it more than 1 away, and FUN_0044e5f0 finds it not knocked out
 * (0x444d93-0x444db9). That comes before its reach and lunge tests, so a
 * chieftain can't lunge at a cloaked spy either. Only attacks go through
 * it: a heal has its own check (FUN_004450d0), and dock items and spells
 * never ask, nor does a blast that catches him around another target.
 * It runs the same test over the buffs the target wears (0x444cb9): no
 * shipped buff has the effect, but the Sunscour's Buried does.
 * Not ported: `untargettable` (effect type 8),
 * which turns a target away at any distance - only on `tf2a-spyBuff`,
 * which nothing hands out.
 */
function cloakedFrom(unit: Unit, target: Unit): boolean {
  return (
    (target.stats.untargettableAtRangeIfAlive ||
      target.buffs.some((b) => b.spec.hides)) &&
    !target.knockedOut &&
    !unit.stats.canTargetStealthedUnits &&
    manhattanDistance(unit, target) > 1
  );
}

/**
 * Every unit `unit` could attack right now: within its reach (see
 * inAttackReach) and not blocked by another enemy (see hasLineOfSight). That's every standing enemy, plus, for a
 * `<SoulLeech/>` wraith, a `<RaiseDead>` necromancer or a corpse-exploding
 * witch, every knocked-out body of either side that isn't a crystal's -
 * the original's targeting check FUN_00444aa0 lets a raiser through at
 * 0x444b6c, a wraith at 0x444b97 and a witch at 0x444ba5, and turns a
 * crystal away at 0x444c2e. A raiser can't aim at one in its other side's
 * deploy zone, not even beside it, unless what it would raise
 * `canBeDeployedTo` (0x444c53-0x444c9d): the necromancer's phantom stands
 * up there, but a Shaolin shadow, which raises the body's own type, has no
 * target. Any other unit can aim only at an enemy body
 * beside it that lies in its other side's deploy zone, where it can't step
 * to stomp it (see inOtherSidesZone): the attack stomps it instead
 * (0x444bc4-0x444c05 - FUN_0044e840 wants the other side, FUN_0044e6e0 a
 * Manhattan distance of 1 or less, and the board's slot `0xd8` the zone of
 * `1 - player`). That path has no crystal test. The bodies come last, so
 * a caller matching targets by tile prefers a standing unit. Nothing at
 * all while its attack costs more charges than it holds (0x444af4): a
 * Barbed Crystal that has thrown its thorns this turn. Not ported:
 * FUN_0044e840 also takes a teammate whose type is `<AttackableByAll/>`
 * (the bamboo), a flag the rules don't model.
 *
 * The remake's own: a `glint` unit can aim at its own side's crystals too,
 * while there's more than OWN_CRYSTAL_FLOOR left of them, and a unit under
 * the Whisperer's hold has the targets it would have on the side whose turn
 * it is (sands.ts).
 */
export function computeAttackTargets(state: GameState, unit: Unit): Unit[] {
  if (isCommanded(state, unit)) {
    const { view, turned } = commandedView(state, unit);
    return computeAttackTargets(view, turned);
  }
  if (unit.stats.attack.chargeCost > unit.charge) return [];
  const ownCrystals = unit.stats.glint
    ? state.units.filter(
        (u) =>
          u.player === unit.player &&
          u.stats.victoryUnit &&
          u.hp > OWN_CRYSTAL_FLOOR,
      )
    : [];
  const bodies =
    unit.stats.soulLeech ||
    unit.stats.raiseDead ||
    unit.stats.attack.corpseExplosion > 0
      ? state.units.filter(
          (u) =>
            u.knockedOut &&
            !u.stats.victoryUnit &&
            !raiseBarred(state, unit, u),
        )
      : state.units.filter(
          (u) =>
            u.knockedOut &&
            u.player !== unit.player &&
            manhattanDistance(unit, u) <= 1 &&
            inOtherSidesZone(state, unit, u.x, u.y),
        );
  return [
    ...enemyUnitsOf(state, unit.player),
    ...ownCrystals,
    ...bodies,
  ].filter((target) => {
    if (cloakedFrom(unit, target)) return false;
    // Beyond his reach, a chieftain can still lunge at it (0x444e94).
    if (!inAttackReach(unit, target) && !lungeLanding(state, unit, target)) {
      return false;
    }
    return hasLineOfSight(state, unit, target);
  });
}

/**
 * How far `unit`'s attacks reach: its MaxRange with its buffs' `attackRange`
 * effects on it, truncated after each, as for any stat. Only the Shardbound's
 * Focusing Draught (+1) and the Shardcaller's Clouded (down to 1) have any.
 * Its heal and ally ability go by MaxRange alone.
 */
export function attackRange(unit: Pick<Unit, "buffs" | "stats">): number {
  let range = unit.stats.maxRange;
  for (const { spec } of unit.buffs) {
    range = Math.trunc(applyStatEffects(range, spec, "attackRange"));
  }
  return range;
}

/**
 * Whether `target` is within `unit`'s reach, line of sight aside: its
 * MinRange..MaxRange away (Manhattan), or in its own row or column out to
 * MaxRange plus its `<BonusRange>` on that side - the TF2 sniper's `X="7"`,
 * his whole row. The original's targeting check FUN_00444aa0 takes a
 * target within MaxRange (0x444e26), or one that shares the attacker's row
 * and is no more than MaxRange + XMax to its right or MaxRange - XMin to its
 * left, or shares its column and is within MaxRange + YMax above or
 * MaxRange - YMin below (0x444ec0-0x444f77), the box as it is for either
 * side. That check reads no MinRange at all; the remake keeps its own
 * MinRange floor under both, which only the crystals and the bamboo,
 * which never attack, have above 1. Not ported: the spotting rules
 * (`usesSpotter`, `SpotTargetRange`), which no shipped unit uses.
 *
 * MaxRange is with its buffs on (attackRange). One that cuts it short takes
 * the bonus box away too, or a clouded sniper would keep his whole row.
 */
export function inAttackReach(unit: Unit, target: GridPos): boolean {
  const { minRange, bonusRange: box } = unit.stats;
  const maxRange = attackRange(unit);
  const distance = manhattanDistance(unit, target);
  if (distance < minRange) return false;
  if (distance <= maxRange) return true;
  if (maxRange < unit.stats.maxRange) return false;
  const dx = target.x - unit.x;
  const dy = target.y - unit.y;
  if (dy === 0)
    return dx > 0 ? dx <= maxRange + box.xMax : -dx <= maxRange - box.xMin;
  if (dx === 0)
    return dy > 0 ? dy <= maxRange + box.yMax : -dy <= maxRange - box.yMin;
  return false;
}

/**
 * Where `unit` lands to attack `target` with a lunge, or null if it can't
 * lunge at it: the original's FUN_00445a70. A unit with
 * `<AttackInfo Intercept>` (the chieftain's 4) can lunge at a unit in its
 * own row beyond its MaxRange and no more than Intercept squares away
 * (Manhattan), onto the square beside the target on its own side - as
 * long as no standing unit holds that square. A body there is stomped as
 * it lands (FUN_00448960). Nothing in between is checked here; the usual
 * line of sight (see hasLineOfSight) still applies to the target.
 */
export function lungeLanding(
  state: GameState,
  unit: Unit,
  target: Unit,
): GridPos | null {
  const distance = manhattanDistance(unit, target);
  if (
    target.y !== unit.y ||
    distance <= attackRange(unit) ||
    distance > unit.stats.attack.intercept
  ) {
    return null;
  }
  const landing = {
    x: target.x > unit.x ? target.x - 1 : target.x + 1,
    y: target.y,
  };
  return unitAt(state, landing.x, landing.y) ? null : landing;
}

/** The original's per-point mitigation constant: `0.01f` widened to a double (0x52c1a8 in the unpacked Steam build). */
const MITIGATION_PER_POINT = Math.fround(0.01);

/**
 * How much of an `incoming` hit on `defender` gets through: Defense
 * (physical) or Resist (magic) is the percent it blocks, capped at 100%
 * and not floored - a negative stat lets extra damage through. Recovered
 * from the Steam build's raw x87 (FUN_00448a70 -> FUN_0044d5d0 /
 * FUN_0044d7c0, see re/README.md "Damage formula"):
 * `trunc(incoming * (1 - min(1, stat * 0.01)))`, the blocked fraction held
 * as a float32 as the original stores it. That detail matters because the
 * result truncates - exact arithmetic is a point off for some inputs (10
 * into -30% defense is 12, not 13). A hit below 1 does nothing. The stat
 * is post-buff, post-premium-square (see effectiveStat).
 */
export function mitigate(
  state: GameState,
  incoming: number,
  defender: Unit,
  damageType: string,
): number {
  if (incoming < 1) return 0;
  const stat =
    damageType.toLowerCase() === "magic"
      ? effectiveStat(state, defender, "resist")
      : effectiveStat(state, defender, "defense");
  const blocked = Math.fround(Math.min(1, stat * MITIGATION_PER_POINT));
  return Math.trunc((1 - blocked) * incoming);
}

/**
 * The share of the HP a hit takes off `unit` that its spikes send back at
 * the attacker: the spike armor's 33 gives 0.33. The original's
 * FUN_0044dad0 starts from 0 and runs each buff it carries through its
 * effects on target 11 (Spikes), truncating after each, then returns
 * min(1, that x the same 0.01 mitigation uses), as a float32. No auras,
 * and no type's own.
 *
 * `ranged` is for a hit from more than one square away, which its
 * RangedSpikes (the Prism Plate's 50) send back as well. The original only
 * has that stat on `blastPlate`, a piece of gear no team has. `auras` are
 * the allies' that reach it (buffs.ts aurasOn): only the Wildwood's
 * Thornhart, the remake's own, has one with Spikes.
 */
export function spikesFraction(
  unit: Pick<Unit, "buffs">,
  ranged = false,
  auras: readonly BuffSpec[] = [],
): number {
  let spikes = 0;
  for (const spec of [...unit.buffs.map((b) => b.spec), ...auras]) {
    spikes = Math.trunc(applyStatEffects(spikes, spec, "spikes"));
    if (ranged) {
      spikes = Math.trunc(applyStatEffects(spikes, spec, "rangedSpikes"));
    }
  }
  return Math.fround(Math.min(1, spikes * MITIGATION_PER_POINT));
}

/** The HP fraction at or below which a unit is Wounded (0x51f190). */
const WOUNDED_HP_FRACTION = 0.5;
/** The same for an `<Inanimate/>` unit (0x52c1cc). */
const INANIMATE_WOUNDED_HP_FRACTION = 0.25;

/**
 * Whether `unit` is Wounded: its HP at or below half its max HP, or a
 * quarter for an `<Inanimate/>` unit (a crystal). The original's
 * FUN_0044e610(-1): float32 HP over max HP against 0.5, or 0.25 for an
 * Inanimate type or a puzzle unit placed with `victoryHealthPool="true"`
 * (every one of those shipped is a crystal, so Inanimate covers them).
 * The axe thrower's cutdownBonus skips a Wounded unit, and the client
 * uses the same test for its target ring and its Ability clip; it also
 * picks the IdleWeak rest pose (re/README.md "The axe thrower's cut-down
 * bonus").
 */
export function isWounded(unit: Unit): boolean {
  const limit = unit.stats.inanimate
    ? INANIMATE_WOUNDED_HP_FRACTION
    : WOUNDED_HP_FRACTION;
  return Math.fround(unit.hp / maxHpOf(unit)) <= limit;
}

/** Base attack damage of `attacker` against `defender`, no on-hit effects. */
export function resolveDamage(
  state: GameState,
  attacker: Unit,
  defender: Unit,
): number {
  return mitigate(
    state,
    effectiveStat(state, attacker, "power"),
    defender,
    attacker.stats.damageType,
  );
}

/**
 * Whether `attacker`'s swing is a big attack: its effective Power (buffs,
 * gear, a Power square - see effectiveStat) is at least
 * `bigAttackMultiplierThreshold` times its base Power. A big attack plays
 * the attacker's AttackBig clip and, if it's magic, the defender's
 * DamagedMagicBig reaction. From the Steam build's raw x87 (FUN_004492a0's
 * Attack case at 0x44945d, and the same test inline in FUN_0042d720 at
 * 0x42e2a0): `effective >= base * threshold`, the threshold a float32.
 * The original also forces a big attack from bit 4 of a flag set on the
 * attacker's record, which the Shaolin's combo sets when any unit the
 * attack hits is the second or later of its combo (FUN_004460d0 at
 * 0x446dcf-0x446deb) - so `hits`, the attack's resolved hits, count too.
 */
export function isBigAttack(
  state: GameState,
  attacker: Unit,
  hits: readonly Hit[] = [],
): boolean {
  const threshold = Math.fround(attacker.stats.bigAttackMultiplierThreshold);
  return (
    effectiveStat(state, attacker, "power") >=
      attacker.stats.power * threshold || hits.some((hit) => hit.combo > 1)
  );
}
