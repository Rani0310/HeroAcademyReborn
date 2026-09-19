import type { Clip, Key } from "./types.js";

export function hasTrack(clip: Clip, bone: string): boolean {
  return clip.tracks.has(bone);
}

/** Sampled pose of one bone at time `t`. Returns null if the clip has no track for it. */
export function sampleClip(
  clip: Clip,
  bone: string,
  t: number,
  stepped: boolean,
): Key | null {
  const keys = clip.tracks.get(bone);
  if (!keys || keys.length === 0) return null;
  if (keys.length === 1) return keys[0];
  if (t <= keys[0].time) return keys[0];
  const last = keys[keys.length - 1];
  if (t >= last.time) return last;

  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].time <= t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  if (stepped) return a;

  // The bracketing pair always straddles t (a.time <= t < b.time, enforced
  // by the early returns and the advance condition above), so span is always
  // > 0 here. The guard is kept as insurance against a future refactor of
  // the search loop reintroducing a zero-width span; it can't be hit today.
  const span = b.time - a.time;
  /* node:coverage ignore next */
  const f = span <= 1e-9 ? 0 : (t - a.time) / span;

  return {
    time: t,
    rot: lerpAngle(a.rot, b.rot, f),
    tx: lerp(a.tx, b.tx, f),
    ty: lerp(a.ty, b.ty, f),
    sx: lerp(a.sx, b.sx, f),
    sy: lerp(a.sy, b.sy, f),
    alpha: lerp(a.alpha, b.alpha, f),
  };
}

function lerp(a: number, b: number, f: number): number {
  return a + (b - a) * f;
}

/**
 * Interpolates rotation (degrees) the short way round. The .PuppetAnim data
 * stores every rotation wrapped into [-180, 180], so a bone passing straight
 * overhead (an arm raised up) flips from e.g. 179.6 to -179.5 between two
 * adjacent baked frames - a plain lerp would spin it ~359 degrees backwards
 * instead of nudging it ~1 degree. Every >180 jump in the shipped clips sits
 * between consecutive 1/24s or 1/30s frames, so the shortest arc is always
 * the intended motion.
 */
function lerpAngle(a: number, b: number, f: number): number {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  else if (d < -180) d += 360;
  return a + d * f;
}
