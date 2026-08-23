import {
  parsePuppet,
  parseClip,
  sampleClip,
  findAnim,
  attachmentTransformOps,
} from "@heroacademy/assets";
import type { Attachment, Clip, TransformOp } from "@heroacademy/assets";
import { fetchXML } from "./xml-utils.js";

// Character art comes from the Steam build's extraction, not
// Payload/itactics.app (the iOS one config.ts's ASSET_ROOT points at for
// everything else) - the iOS bundle only ships SD puppet textures, no
// -hd variants. The .Puppet/.PuppetAnim files themselves are byte-identical
// between the two builds (checked directly), so this only affects textures.
const ASSET_ROOT = "HeroAcademySteam/data";

const IDENTITY_KEY = { time: 0, rot: 0, tx: 0, ty: 0, sx: 1, sy: 1 };

/**
 * The subset of a puppet's animation-type vocabulary this project wires
 * to gameplay actions (see game-controller.ts). Confirmed present, with
 * these exact type strings, on every unit checked (voidmonk, Fighter) -
 * the full vocabulary is bigger (Deploy, Taunt, Defeated2..5, KnockedOut,
 * Death, upgrade reactions, ...), this is just what's used so far.
 */
export type AnimName = "Idle" | "Select" | "Move" | "Attack" | "Damaged";

export interface PuppetPart {
  image: HTMLImageElement;
  ops: TransformOp[];
}

/** One frame's worth of drawable parts, in draw order. */
export type PuppetPose = PuppetPart[];

interface LoadedPart {
  bone: string;
  attachment: Attachment;
  image: HTMLImageElement;
}

/**
 * A unit's puppet with its loaded clips and every part's texture
 * preloaded once - sampling a pose from this (poseAt()) is cheap and
 * side-effect free, so it's meant to be called every animation frame,
 * not just once. Not every AnimName is guaranteed present (a unit could
 * lack one) - poseAt() falls back to Idle when the requested clip is
 * missing.
 */
export interface AnimatedPuppet {
  parts: LoadedPart[];
  clips: Partial<Record<AnimName, Clip>>;
  /**
   * Seconds into the Attack clip where the hit actually connects, from
   * that clip's own `<Tag Type="Attack" Time="...">` (a real reverse-
   * engineered cue, not a guess - confirmed present on every unit
   * checked so far, at a different time per unit: 0.76s for voidmonk's
   * 1.08s clip, 0.6s for the human Fighter's). undefined if the Attack
   * clip has no such tag.
   */
  attackImpactTime: number | undefined;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Foo.png -> Foo-hd.png (every sprite in the Steam build ships as both). */
function hdVariant(relPath: string): string {
  if (relPath.toLowerCase().includes("-hd.")) return relPath;
  const dot = relPath.lastIndexOf(".");
  return dot < 0
    ? `${relPath}-hd`
    : `${relPath.slice(0, dot)}-hd${relPath.slice(dot)}`;
}

/**
 * Prefers the -hd texture, falling back to the base version if that
 * specific one is missing - ported from PuppetViewerV3.java's texture()/
 * locate(): it applies no compensation for HD being higher-resolution
 * than SD, and neither does this. The viewer's only size knob (spriteScale)
 * is one flat multiplier applied the same way regardless of which set
 * loaded - here that's render.ts's PUPPET_UNITS_PER_TILE.
 */
function loadTexture(relPath: string): Promise<HTMLImageElement | null> {
  return loadImage(`${ASSET_ROOT}/${hdVariant(relPath)}`).then(
    (hd) => hd ?? loadImage(`${ASSET_ROOT}/${relPath}`),
  );
}

async function loadClipByName(clipName: string): Promise<Clip> {
  const clipDoc = await fetchXML(`${ASSET_ROOT}/${clipName}.PuppetAnim`);
  return parseClip(clipDoc.documentElement);
}

/**
 * Loads a unit's puppet and the clips for every AnimName it has,
 * preloading every default-attachment part's texture once. Attachments
 * whose texture doesn't resolve are skipped with a console warning
 * rather than guessed at - same "don't paper over the unknown" approach
 * the rest of this project takes with placeholders (see README.md
 * "What's a placeholder, not reverse-engineered"). Idle is required
 * (every unit has one); the others are loaded if present, skipped if not.
 */
export async function loadAnimatedPuppet(puppetPath: string): Promise<AnimatedPuppet> {
  const puppetDoc = await fetchXML(`${ASSET_ROOT}/${puppetPath}.Puppet`);
  const puppet = parsePuppet(puppetDoc.documentElement);

  const idleAnim = findAnim(puppet, "Idle");
  if (!idleAnim) throw new Error(`${puppetPath}: no Idle animation`);

  const animNames: AnimName[] = ["Idle", "Select", "Move", "Attack", "Damaged"];
  const clips: Partial<Record<AnimName, Clip>> = {};
  let attackImpactTime: number | undefined;
  for (const name of animNames) {
    const anim = findAnim(puppet, name);
    if (!anim) continue;
    if (name === "Attack") {
      attackImpactTime = anim.tags.find((t) => t.type === "Attack")?.time;
    }
    try {
      clips[name] = await loadClipByName(anim.name);
    } catch (error) {
      console.warn(`${puppetPath}: failed to load ${name} clip (${anim.name}):`, error);
    }
  }

  const parts: LoadedPart[] = [];
  for (const part of puppet.parts) {
    const attachment = puppet.attachments.get(part.defaultAttachment);
    if (!attachment || !attachment.texturePath) continue;

    const image = await loadTexture(attachment.texturePath);
    if (!image) {
      console.warn(
        `${puppetPath}: texture not found for ${part.type} (${attachment.texturePath})`,
      );
      continue;
    }
    parts.push({ bone: part.bone, attachment, image });
  }
  return { parts, clips, attackImpactTime };
}

/**
 * Samples every part's bone at time `t` (seconds) within the given
 * animation and returns a ready-to-draw pose - cheap, pure, safe to call
 * once per animation frame. Falls back to Idle if `animName`'s clip
 * wasn't loaded for this puppet. Parts with ~0 scale this frame (the
 * format's convention for hiding a part) are left out, same as a one-off
 * static sample would do.
 */
export function poseAt(puppet: AnimatedPuppet, animName: AnimName, t: number): PuppetPose {
  const clip = puppet.clips[animName] ?? puppet.clips.Idle;
  if (!clip) return [];

  const rootKey = sampleClip(clip, "BoneRoot", t, false);

  const pose: PuppetPose = [];
  for (const part of puppet.parts) {
    const key = sampleClip(clip, part.bone, t, false) ?? IDENTITY_KEY;
    if (Math.abs(key.sx) < 1e-3 || Math.abs(key.sy) < 1e-3) continue;

    const ops = attachmentTransformOps(key, rootKey, part.attachment, part.image.naturalWidth, part.image.naturalHeight);
    pose.push({ image: part.image, ops });
  }
  return pose;
}

/** `puppet.clips[animName]`'s duration in seconds, or 0 if that clip wasn't loaded. */
export function clipDuration(puppet: AnimatedPuppet, animName: AnimName): number {
  return puppet.clips[animName]?.duration ?? 0;
}
