import type { Attachment, Key } from "./types.js";

// The draw transform for one attachment, ported from PuppetViewerV3.java's
// transformFor(). That viewer exposed every convention below as a toggle
// and was used to confirm each one empirically against real textures -
// these are the confirmed answers, not assumptions, so unlike the viewer
// they're fixed here rather than configurable:
//   - source data is +Y-up, canvas is +Y-down -> Y is negated throughout
//   - bone rotation is used as authored (negateRotation=false) - only
//     the attachment's own rotation is negated (negateAttRot=true)
//   - the attachment's offset is expressed in the bone's own rotated local
//     frame, not unrotated puppet space (offsetAfterRot=true)
//   - the sprite's pivot is its center, not its top-left corner
// One convention the viewer got wrong: it applied BoneRoot to every part
// first. The original lays each part out from its own bone's key alone
// (FUN_004998b0 samples only the part's bone, 0x499c85/0x499cdf, and places
// the sprite from that, 0x499ecf-0x499f78), so BoneRoot is just another
// bone. The authoring tool baked the root into every bone's keys anyway: a
// clip that keys BoneRoot at scale 2 keys its other bones at 2 as well, and
// applying the root on top drew those puppets twice their size.

export type TransformOp =
  | { op: "translate"; x: number; y: number }
  | { op: "rotate"; radians: number }
  | { op: "scale"; sx: number; sy: number };

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Ordered ops to apply (in order, each in the current local frame - e.g.
 * via successive `ctx.translate/rotate/scale` calls, same semantics as
 * Java's `AffineTransform.translate/rotate/scale` this was ported from)
 * after the caller has already positioned/scaled to the puppet's anchor
 * point on screen. Doesn't check for a hidden part (scale ~0) - same as
 * the viewer, that's the caller's job before calling this.
 */
export function attachmentTransformOps(
  key: Key,
  attachment: Attachment,
  imageWidth: number,
  imageHeight: number,
): TransformOp[] {
  const ops: TransformOp[] = [];

  ops.push({ op: "translate", x: key.tx, y: -key.ty });
  ops.push({ op: "rotate", radians: degToRad(key.rot) });
  ops.push({ op: "scale", sx: key.sx, sy: key.sy });
  ops.push({ op: "translate", x: attachment.tx, y: -attachment.ty });
  ops.push({ op: "rotate", radians: degToRad(-attachment.rotation) });

  ops.push({ op: "translate", x: -imageWidth / 2, y: -imageHeight / 2 });

  return ops;
}
