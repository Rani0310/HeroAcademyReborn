// Timing and look of the two <ProjectileInfo> visuals that aren't a flying
// projectile, read straight out of the Steam binary (re/HeroAcademy.unpacked.exe)
// rather than picked visually:
//  - A Chain attack's lightning (wizard, shaman, sh-sword): FUN_004339d0.
//    Each hop, from the unit last struck to the next, gets a few flickers of
//    its <LaunchArt>/<LaunchArt2> bolt stretched between the two (the sprite
//    helper at 0x434090), then an <Art> burst on the unit it reaches
//    (0x434180).
//  - A Direct projectile's <LaunchArt> (gunner's shotgun spray, heavy's
//    minigun fire, pyro's flame): the tail of the projectile spawner
//    FUN_00432a10, a flash at the attacker aimed at its target that plays
//    alongside the (for those three, invisible BlankTexture) shot.
// Kept free of any DOM/canvas dependency so the timing math is testable;
// game-controller.ts schedules these and render.ts draws them.

/** How far above each link's position - its tile's centre, see render.ts's #unitPoint - a chain bolt runs, end to end, in cocos points (0x52c558). */
export const CHAIN_LIFT_POINTS = 8;
/** A bolt's length scale per point between its two ends - its art spans about 1.1 of that distance at 100 points per unit scale (0x52c1a8). */
export const CHAIN_LENGTH_SCALE_PER_POINT = 0.01;
/** Each hop of an attack's chain starts this much after the one before - a heal's hops all go at once (0x52c2a8). */
const CHAIN_HOP_STAGGER_SECONDS = 0.15;
/** How many times each hop's bolt flickers (10 on a big attack, not modeled yet). */
const CHAIN_FLICKERS = 3;
/** Consecutive flickers of one hop start this far apart (0x52c540). */
const FLICKER_STAGGER_SECONDS = 0.05;
/** A flicker's fade-out, except the last one's (0x52c538)... */
const FLICKER_FADE_OUT_SECONDS = 0.075;
/** ...which lingers this long instead (0x51f190). */
const LAST_FLICKER_FADE_OUT_SECONDS = 0.5;
/** Every flicker and burst fades in over this long first - effectively a pop (0x519ee4). */
const FADE_IN_SECONDS = 0.01;
/** A burst fades out while growing by BURST_GROWTH, both over this long (0x51f070). */
const BURST_SECONDS = 0.4;
/** A burst's CCScaleBy factor (0x52c280). */
const BURST_GROWTH = 1.75;
/** A hop's bolt thickness and burst size taper from 1 on the first hop toward this on the last (0x52c548 + 0x52c550 * remaining/total). */
const TAPER_FLOOR = 0.6;

/** A sprite <LaunchArt> is drawn pointing up and to the right, so it's turned this much more than the attacker -> target angle (0x52c508). */
export const LAUNCH_SPRITE_ROTATION_DEG = 45;
/** A sprite <LaunchArt> pops in at this scale... (0x51f190) */
const LAUNCH_START_SCALE = 0.5;
/** ...eases (CCEaseExponentialOut) up to full size over this long... (0x519e40) */
const LAUNCH_GROW_SECONDS = 0.15;
/** ...holds for this long, then fades out over the same again (0x519ebc). */
const LAUNCH_HOLD_SECONDS = 0.2;

/** One flicker of the bolt of chain hop `hop`, in list order. */
export interface BoltFlicker {
  hop: number;
  /** 0 draws <LaunchArt>, 1 draws <LaunchArt2> - they alternate. */
  frame: 0 | 1;
  /** Turned end over end - every other pair of flickers, so the bolt crackles instead of sitting still. */
  flipped: boolean;
  /** Height scale of the bolt art - see TAPER_FLOOR. */
  thickness: number;
  /** Seconds from now until it pops in. */
  startSeconds: number;
  fadeOutSeconds: number;
}

/** The <Art> burst on the unit chain hop `hop` reaches, as the bolt gets there. */
export interface ChainBurst {
  hop: number;
  /** Starting scale - see TAPER_FLOOR. */
  scale: number;
  /** Seconds from now until it pops in. */
  startSeconds: number;
}

/**
 * How long after the chain's first hop a hop `depth` hops in starts - its
 * record's depth, not its place in the list (FUN_004339d0 at 0x433e56, as
 * the hit's own delay at 0x42ebb3), so the Windblade's two forks go
 * together. `staggered` is true for an attack - its hops go one after
 * another - and false for a heal, whose hops all fire together: the
 * original only staggers a hop whose target is on the other side from the
 * caster.
 */
export function chainHopSeconds(depth: number, staggered: boolean): number {
  return staggered ? depth * CHAIN_HOP_STAGGER_SECONDS : 0;
}

/**
 * Every flicker and burst of a chain whose hops are `depths` hops in (see
 * chainHopSeconds), in list order, the first starting `baseSeconds` from
 * now (the attack's own impact frame). The taper goes by place in the
 * list, the hops left over the whole count (0x433dd4).
 */
export function chainSchedule(
  depths: readonly number[],
  baseSeconds: number,
  staggered: boolean,
): { flickers: BoltFlicker[]; bursts: ChainBurst[] } {
  const flickers: BoltFlicker[] = [];
  const bursts: ChainBurst[] = [];
  const hops = depths.length;
  for (let hop = 0; hop < hops; hop++) {
    const taper = ((hops - hop) / hops) * (1 - TAPER_FLOOR) + TAPER_FLOOR;
    const hopStart = baseSeconds + chainHopSeconds(depths[hop], staggered);
    for (let i = 0; i < CHAIN_FLICKERS; i++) {
      flickers.push({
        hop,
        frame: i % 2 === 0 ? 0 : 1,
        flipped: Math.floor(i / 2) % 2 === 1,
        thickness: taper,
        startSeconds: hopStart + i * FLICKER_STAGGER_SECONDS,
        fadeOutSeconds:
          i === CHAIN_FLICKERS - 1
            ? LAST_FLICKER_FADE_OUT_SECONDS
            : FLICKER_FADE_OUT_SECONDS,
      });
    }
    bursts.push({ hop, scale: taper, startSeconds: hopStart });
  }
  return { flickers, bursts };
}

/** What a flash looks like `t` seconds after it started: `null` once it's gone. */
export interface FlashLook {
  scale: number;
  opacity: number;
}

/** A bolt flicker's opacity `t` seconds in: pops in, then fades out over `fadeOutSeconds`. Null once it's gone. */
export function boltOpacity(t: number, fadeOutSeconds: number): number | null {
  if (t < FADE_IN_SECONDS) return t / FADE_IN_SECONDS;
  const u = (t - FADE_IN_SECONDS) / fadeOutSeconds;
  return u >= 1 ? null : 1 - u;
}

/** A chain burst `t` seconds in: pops in, then fades out while growing by BURST_GROWTH (a linear CCScaleBy). `scale` multiplies its starting scale. */
export function burstLook(t: number): FlashLook | null {
  if (t < FADE_IN_SECONDS) return { scale: 1, opacity: t / FADE_IN_SECONDS };
  const u = (t - FADE_IN_SECONDS) / BURST_SECONDS;
  if (u >= 1) return null;
  return { scale: 1 + (BURST_GROWTH - 1) * u, opacity: 1 - u };
}

/** cocos2d's CCEaseExponentialOut. */
function easeExponentialOut(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** A sprite <LaunchArt> `t` seconds after it's shown. */
export function launchFlashLook(t: number): FlashLook | null {
  if (t >= LAUNCH_HOLD_SECONDS * 2) return null;
  return {
    scale:
      LAUNCH_START_SCALE +
      (1 - LAUNCH_START_SCALE) * easeExponentialOut(t / LAUNCH_GROW_SECONDS),
    opacity:
      t < LAUNCH_HOLD_SECONDS
        ? 1
        : 1 - (t - LAUNCH_HOLD_SECONDS) / LAUNCH_HOLD_SECONDS,
  };
}
