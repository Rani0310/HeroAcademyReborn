import type { Clip, Key } from "./types.js";

export function hasTrack(clip: Clip, bone: string): boolean {
  return clip.tracks.has(bone);
}

/** Sampled pose of one bone at time `t`. Returns null if the clip has no track for it. */
export function sampleClip(clip: Clip, bone: string, t: number, stepped: boolean): Key | null {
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

  const span = b.time - a.time;
  const f = span <= 1e-9 ? 0 : (t - a.time) / span;

  return {
    time: t,
    rot: lerp(a.rot, b.rot, f),
    tx: lerp(a.tx, b.tx, f),
    ty: lerp(a.ty, b.ty, f),
    sx: lerp(a.sx, b.sx, f),
    sy: lerp(a.sy, b.sy, f),
  };
}

function lerp(a: number, b: number, f: number): number {
  return a + (b - a) * f;
}
