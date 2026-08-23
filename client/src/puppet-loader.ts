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
 * A unit's puppet with its Idle clip and every part's texture preloaded
 * once - sampling a pose from this (poseAt()) is cheap and side-effect
 * free, so it's meant to be called every animation frame, not just once.
 */
export interface AnimatedPuppet {
  parts: LoadedPart[];
  clip: Clip;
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

/**
 * Loads a unit's puppet and its Idle clip, preloading every default-
 * attachment part's texture once. Attachments whose texture doesn't
 * resolve are skipped with a console warning rather than guessed at -
 * same "don't paper over the unknown" approach the rest of this project
 * takes with placeholders (see README.md "What's a placeholder, not
 * reverse-engineered"). Only Idle is loaded for now - see README.md's
 * "Natural next steps" for wiring Select/Move/Attack/Defeated in later.
 */
export async function loadAnimatedPuppet(puppetPath: string): Promise<AnimatedPuppet> {
  const puppetDoc = await fetchXML(`${ASSET_ROOT}/${puppetPath}.Puppet`);
  const puppet = parsePuppet(puppetDoc.documentElement);

  const idleAnim = findAnim(puppet, "Idle");
  if (!idleAnim) throw new Error(`${puppetPath}: no Idle animation`);

  const clipDoc = await fetchXML(`${ASSET_ROOT}/${idleAnim.name}.PuppetAnim`);
  const clip = parseClip(clipDoc.documentElement);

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
  return { parts, clip };
}

/**
 * Samples every part's bone at time `t` (seconds) and returns a ready-
 * to-draw pose - cheap, pure, safe to call once per animation frame.
 * Parts with ~0 scale this frame (the format's convention for hiding a
 * part) are left out, same as a one-off static sample would do.
 */
export function poseAt(puppet: AnimatedPuppet, t: number): PuppetPose {
  const rootKey = sampleClip(puppet.clip, "BoneRoot", t, false);

  const pose: PuppetPose = [];
  for (const part of puppet.parts) {
    const key = sampleClip(puppet.clip, part.bone, t, false) ?? IDENTITY_KEY;
    if (Math.abs(key.sx) < 1e-3 || Math.abs(key.sy) < 1e-3) continue;

    const ops = attachmentTransformOps(key, rootKey, part.attachment, part.image.naturalWidth, part.image.naturalHeight);
    pose.push({ image: part.image, ops });
  }
  return pose;
}
