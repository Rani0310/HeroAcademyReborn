import {
  parsePuppet,
  parseClip,
  sampleClip,
  findAnim,
  resolveTag,
  resolvePart,
  attachmentTransformOps,
  parseBitmapFont,
} from "@heroacademy/assets";
import type {
  Attachment,
  BitmapFont,
  Clip,
  Key,
  Replacement,
  Tag,
  TransformOp,
} from "@heroacademy/assets";
import { fetchXML } from "./xml-utils.js";
import { tintedMask } from "./player-colors.js";
import type { PlayerColor } from "./player-colors.js";
import type { HelperIcon } from "./types.js";
import { renderTextAttachment } from "./text-attachment.js";
import { lookupString } from "./strings.js";

// Character art comes from the Steam build's extraction, not
// Payload/itactics.app (the iOS one config.ts's ASSET_ROOT points at for
// everything else) - the iOS bundle only ships SD puppet textures, no
// -hd variants. The .Puppet/.PuppetAnim files themselves are byte-identical
// between the two builds (checked directly), so this only affects textures.
const ASSET_ROOT = "HeroAcademySteam/data";

/**
 * Which sprites under ASSET_ROOT ship SD-only (no -hd twin) and which ship a
 * `_Color` team-colour mask, from the dev server's /api/textures (see
 * serve.py's texture_manifest()). With it, each sprite is fetched once in
 * the variant that exists, and a mask only where there is one. Keys are
 * lowercased: the texture names in the puppet XML don't always match the
 * files' case (Hum-Wiz_Headtaunt01). null until loadTextureManifest() has
 * run, or if the server has no such endpoint - then every sprite is probed
 * instead (see loadTextureVariant).
 */
let textureManifest: { sdOnly: Set<string>; colorMasks: Set<string> } | null =
  null;

/**
 * Fetches the texture manifest (see textureManifest). Call it before
 * loading any art. A server without the endpoint leaves the loader
 * probing, with a warning - a dev server started before the endpoint
 * existed needs a restart.
 */
export async function loadTextureManifest(): Promise<void> {
  textureManifest = null;
  try {
    const response = await fetch("api/textures");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = (await response.json()) as {
      sdOnly: string[];
      colorMasks: string[];
    };
    const keys = (paths: string[]) =>
      new Set(paths.map((p) => p.toLowerCase()));
    textureManifest = {
      sdOnly: keys(body.sdOnly),
      colorMasks: keys(body.colorMasks),
    };
  } catch (error) {
    console.warn(
      "No texture manifest (restart serve.py?) - probing for -hd and _Color art:",
      error,
    );
  }
}

const IDENTITY_KEY = {
  time: 0,
  rot: 0,
  tx: 0,
  ty: 0,
  sx: 1,
  sy: 1,
  alpha: 256,
};
// poseAt()'s default for callers that don't carry any equip state (dock/hand
// tiles, auras, cast effects).
const NO_ACTIVE_CATEGORIES: ReadonlySet<string> = new Set();

/**
 * The subset of a puppet's animation-type vocabulary this project wires
 * to gameplay actions (see game-controller.ts). Confirmed present, with
 * these exact type strings, on every unit checked (voidmonk, Fighter) -
 * the full vocabulary is bigger (Deploy, Taunt, Defeated/Defeated2..5,
 * Death, upgrade reactions, ...), this is just what's used so far.
 * KnockedOut's clip (e.g. Death01) is a fall, not an in-place reaction:
 * its motion is keyed into every bone, so it comes through poseAt() like
 * any other clip, no special-casing needed.
 *
 * "Revived" is the one-shot get-up a knocked-out unit plays when a healer
 * raises it (e.g. Revived01) - present on all but a handful of the shipped
 * puppets (the crystals and the bamboo blocker, none of which can be
 * revived). It carries its own `sound/Game_Revive.mp3` cue and, on most
 * units, an OverrideAttachment sequence walking the face from dead eyes
 * back to its normal one.
 *
 * "PickedUp" is the loop a unit plays while the player is dragging its
 * dock tile toward the board (see game-controller.ts's hand-drag state) -
 * a real per-unit clip (e.g. PickedUp01.PuppetAnim), distinct from Select.
 *
 * "Play" is the one-shot entrance clip an effect puppet plays before it
 * settles into its Idle loop - used for the premium-square ring, which
 * fires it the instant a unit lands on the square (see game-controller.ts).
 * Unit puppets have no "Play" clip; loadAnimatedPuppet() just skips it for
 * them.
 *
 * "UpgradeWeapon"/"UpgradeArmor"/"UpgradeTrinket"/"UpgradeScroll"/"Ability"/
 * "DamagedUpgrade"/"GainBloodRage"/"Taunt" are the one-shot reactions a unit
 * plays when a dock gear/buff tile equips onto it - database.xml's own
 * `<EquipAnim>` value (every one that appears there) names which of these
 * plays (see game-controller.ts's deploy handling). Not every unit has
 * every one (or any); missing ones fall back to Idle like every other
 * optional clip here.
 *
 * "AttackMelee"/"AttackThrow" are the two alternate attack clips a dual-
 * range unit's `<AttackInfo meleeAnim="...">`/`rangedAnim="..."` can name
 * instead of plain "Attack" - see game-controller.ts's #attack() picking
 * between them by the attacker/defender's actual distance. Every value
 * either attribute uses across database.xml today (archer, ninja, grenadier,
 * impaler, gunner, the TF2 civ, ...) is one of these two or literal
 * "Attack" itself; a melee-only unit (no override at all) never loads
 * either.
 *
 * "AttackBig"/"AttackBigMelee" replace "Attack"/"AttackMelee" when the swing
 * is a big attack (see rules' isBigAttack), and "AttackUpgrade" when the
 * unit is dual-wielding - see hit-reaction.ts's attackAnim. "Damaged" is
 * the flinch from a physical hit, "DamagedUpgrade" the same hit on a unit
 * with any Defense, and "DamagedMagic"/"DamagedMagicBig" a magic hit,
 * normal or big - see hit-reaction.ts's damagedAnim.
 */
export type AnimName =
  | "Idle"
  | "IdleFull"
  | "IdleWeak"
  | "Select"
  | "Sleep"
  | "PickedUp"
  | "Move"
  | "Attack"
  | "AttackMelee"
  | "AttackThrow"
  | "AttackBig"
  | "AttackBigMelee"
  | "AttackUpgrade"
  /** The chieftain's lunge (anim type 50, 0x40457d): FUN_0042d720 plays it at 0x42e4b0 for an `<AttackInfo Intercept>` attacker that moved in the action, slid to its landing square over the clip's first Attack tag (FUN_00449820 at 0x44a0e4). See rules' queries.ts lungeLanding. */
  | "AttackMove"
  /** The wraith's attack on a knocked-out body (anim type 34), in place of its usual swing - FUN_0042d720 picks it at 0x42e53c for a `<SoulLeech/>` attacker whose target was lying knocked out. See rules' soul-leech.ts. */
  | "Consume"
  /** A unit's entrance as it's deployed onto the board (anim type 6) - FUN_0042d720 plays it at once (0x42db1b), with the 1.2 -> 1.0 pop every entrance gets (see game-controller.ts's DEPLOY_POP_SCALE). */
  | "Deploy"
  /** A wraith deployed onto a body rises out of it with this (anim type 35) instead of the usual entrance - FUN_0042d720 at 0x42da9e. Only the wraith and the Shaolin shadow have one. */
  | "Birth"
  | "Damaged"
  | "DamagedMagic"
  | "DamagedMagicBig"
  | "KnockedOut"
  | "KnockedOutIdle"
  /** A unit leaving the board for good, played while it fades out: a stomped body, or a `<DiesOnKnockOut/>` unit as it's knocked out. Usually the same clip as KnockedOutIdle; the phantom's is its KnockedOut fall, JiangHu's a real death. */
  | "Death"
  | "Revived"
  | "IdleActive"
  | "Play"
  | "UpgradeWeapon"
  | "UpgradeArmor"
  | "UpgradeTrinket"
  | "UpgradeScroll"
  | "Ability"
  /** The chieftain's whirlwind when it hurts four or more enemies (anim type 48, 0x404551) - see game-controller.ts's #attack. */
  | "Ability2"
  /** ...and when it's a big attack (type 49): his three-hit AtkWhirlwind03. */
  | "AbilityBig"
  | "DamagedUpgrade"
  | "GainBloodRage"
  | "Taunt"
  /** The winning side's celebration once a challenge is over - see game-controller.ts's #celebrationAnim. Just the one: no puppet declares a Cheer2/Cheer3 and the binary's anim-type table has none (the Cheer02/Cheer03 clip files some units ship are unreferenced, or are that unit's one Cheer). */
  | "Cheer"
  /** ...and the losing side's, one of up to five variants (anim types 42-46; 49 puppets have Defeated..Defeated4, 45 of them Defeated5 too) picked per unit. */
  | "Defeated"
  | "Defeated2"
  | "Defeated3"
  | "Defeated4"
  | "Defeated5"
  /** A second set of entrance, loop and exit clips (anim types 36-38). The crystal debuff plays them at its second level - see game-controller.ts's CrystalDebuff. */
  | "Play2"
  | "Idle2"
  | "Death2";

/**
 * What a puppet part draws. Nearly always a loaded texture; a canvas for a
 * `<text>` attachment, which is typed out at load time rather than being a
 * file at all (see text-attachment.ts). Both are drawable by `drawImage`
 * and both carry their own `width`/`height`, which is all render.ts needs.
 */
export type AttachmentImage = HTMLImageElement | HTMLCanvasElement;

export interface PuppetPart {
  image: AttachmentImage;
  ops: TransformOp[];
  /** 0..1 opacity for this part this frame (bone `alpha` / 256, times any BoneRoot alpha). 1 for the common no-alpha-keyframe case. */
  alpha: number;
}

/** One frame's worth of drawable parts, in draw order. */
export type PuppetPose = PuppetPart[];

interface LoadedAttachment {
  attachment: Attachment;
  image: AttachmentImage;
  /**
   * The `Foo_Color.png` uniform mask that goes with this attachment's
   * texture, for the parts of a costume that take the team's colour -
   * null for the majority that have none, and for a `<text>` attachment
   * (which has no texture file to pair with). poseAt() draws it, tinted,
   * straight over the part; see player-colors.ts.
   */
  colorMask: HTMLImageElement | null;
}

/**
 * A puppet part as this loader tracks it - which bone drives it, and its
 * default look plus every gear-equip swap it can take (before any per-frame
 * OverrideAttachment tag override, which always wins over both - see
 * poseAt()). `replacements` mirrors database.xml gear's `<EquipCategory>`
 * (e.g. "weapon"/"armor"/"trinket" - see PowerupInfo.equipCategory): a part
 * with no replacements just always shows `defaultAttachment`, same as
 * before gear-swapping existed. Ported from PuppetViewerV3.java's
 * Part.resolve()/`activeCategories` checkboxes.
 */
interface AnimatedPart {
  /** e.g. "Eyes", "Head" - what an OverrideAttachment tag's `Part` attribute targets. */
  type: string;
  bone: string;
  defaultAttachment: string;
  replacements: Replacement[];
}

/**
 * A unit's puppet with its loaded clips and every attachment image it
 * could ever need preloaded once - sampling a pose from this (poseAt())
 * is cheap and side-effect free, so it's meant to be called every
 * animation frame, not just once. Not every AnimName is guaranteed
 * present (a unit could lack one) - poseAt() falls back to Idle when the
 * requested clip is missing.
 */
export interface AnimatedPuppet {
  parts: AnimatedPart[];
  /**
   * `<CornerOffsetX>`/`<CornerOffsetY>`, puppet units (+y up): the bottom-left
   * corner of the puppet's `size` box, from its origin - see artOffset().
   * An aimed effect reads it too: the pyro's PyroImpact flame is authored
   * blowing from (150, 0) back toward -x, and that point is where it emits
   * from - see render.ts's CastEffectDraw.aimOrigin.
   */
  cornerOffset: { x: number; y: number };
  /** `<SizeX>`/`<SizeY>`, puppet units: the box a unit stands on its tile by - see artOffset(). */
  size: { x: number; y: number };
  /** `<ScaleX>`/`<ScaleY>`: the whole puppet's size about its origin, `{x: 1, y: 1}` for most - see poseAt(). */
  scale: { x: number; y: number };
  /** Every attachment this puppet can show, keyed by attachment name - a part's default plus every name any loaded clip's OverrideAttachment tags can swap it to (e.g. a wince/grimace face during Damaged - see poseAt()). */
  images: Map<string, LoadedAttachment>;
  /**
   * The attachments among those that are whole puppets rather than
   * textures (`puppetName`: the TF2 medic's and pyro's muzzle glows, the
   * spy's haze), by attachment name, each loaded as a unit's own puppet
   * is. The original builds one into its part as a puppet node of its own
   * (FUN_00498890 at 0x4989cb, through the node factory FUN_0049a710), and
   * as it lays the parts out starts it on its Idle, looping, from a random
   * point in it (FUN_00499090 at 0x499385) - so poseAt() draws it running
   * that loop on the clock it's handed (see AttachmentClock), where the part
   * puts it.
   */
  puppets: Map<string, { attachment: Attachment; puppet: AnimatedPuppet }>;
  clips: Partial<Record<AnimName, Clip>>;
  /** OverrideAttachment tags for each loaded clip, pre-filtered from the full tag list - see poseAt(). */
  overrideTags: Partial<Record<AnimName, Tag[]>>;
  /**
   * PlaySound tags for each loaded clip, pre-filtered from the full tag
   * list - see crossedSoundTags() and game-controller.ts's #triggerSounds.
   * A Filename is either a file ("sound/*.mp3") or a cue name like
   * "Game_Damage_Opponent" that sound/SoundSets.xml defines; sound.ts's
   * playSound takes either, as the original's player does.
   */
  soundTags: Partial<Record<AnimName, Tag[]>>;
  /**
   * SpawnEffectGroup tags for each loaded clip: a one-shot effect puppet
   * (`filename`, an `Effects/FX-*` group path - see loadEffect()) the clip
   * spawns `time` seconds in, e.g. a healer's Ability clip spawning
   * `Effects/FX-Heal01` at its feet. A tag naming a `Bone` spawns wherever
   * that bone is at that moment instead (see bonePointAt) - the sniper's
   * muzzle flash at BoneLaunchpoint, the heavy's spent shells at BoneRoot.
   */
  spawnEffectTags: Partial<Record<AnimName, Tag[]>>;
  /**
   * Seconds into each attack clip (Attack/AttackMelee/AttackThrow, the
   * big AttackBig/AttackBigMelee, AttackUpgrade, and a healer's Ability)
   * where a hit actually connects, from that clip's own `<Tag
   * Type="Attack" Time="...">` tags, in clip order (a real
   * reverse-engineered cue, not a guess - at a different time per clip:
   * 0.76s for voidmonk's 1.08s Attack, 0.6s for the human Fighter's, 0.53s
   * for the archer's AttackMelee vs. 0.5s for its plain Attack). Most clips
   * have one; a volley has one per shot - the gunner's AttackBig fires
   * five, 0.75s to 2.08s - and the original lands a hit at each (see
   * hit-reaction.ts's hitSchedule). Keyed per clip because
   * game-controller.ts's #attack() picks whichever actually plays for a
   * given hit (see hit-reaction.ts's attackAnim). Absent for a clip with no
   * such tag, or one that wasn't loaded at all.
   */
  attackHitTimes: Partial<Record<AnimName, number[]>>;
  /**
   * Seconds into each clip of its first `<Tag Type="Ability">`, for the
   * clips that have one: the impaler's yank on her rope (1.0s into her
   * Attack, 2.0s into her AttackBig), the chieftain's tug. A unit an attack
   * with this clip knocks back reacts then - its flinch or fall, and the
   * slide - rather than when the hit lands (FUN_0042d720 gathers it at
   * 0x42e70f and uses it at 0x42eedd). Absent for a clip with no such tag.
   */
  abilityTagTimes: Partial<Record<AnimName, number>>;
}

/**
 * `url`'s image, loaded and decoded - or null if it won't load. A browser
 * otherwise decodes an image on the frame it's first drawn, so art first
 * seen mid-game (a crystal's destruction, the victory burst, the faces a
 * knockout pulls) would all decode during the frames it plays in, and
 * stutter. A decode that fails still hands the image over, to be decoded
 * when it's drawn as before.
 */
function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ready = () => resolve(img);
      void img.decode().then(ready, ready);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Foo.png -> Foo<suffix>.png - the shipped art's naming convention for a sprite's variants. */
function variantPath(relPath: string, suffix: string): string {
  const dot = relPath.lastIndexOf(".");
  return dot < 0
    ? `${relPath}${suffix}`
    : `${relPath.slice(0, dot)}${suffix}${relPath.slice(dot)}`;
}

/** Foo.png -> Foo-hd.png (nearly every sprite in the Steam build ships as both). */
function hdVariant(relPath: string): string {
  if (relPath.toLowerCase().includes("-hd.")) return relPath;
  return variantPath(relPath, "-hd");
}

/**
 * Foo.png -> Foo_Color.png: the uniform mask that goes with a sprite, if
 * it has one. Only the parts of a costume that take the team's colour ship
 * one (the Impaler has 10, for 37 attachments) - the texture manifest says
 * which. The -hd wrapping goes on the outside: the shipped pair is
 * `Foo_Color-hd.png`, and it is always the variant matching whichever of
 * the two the base sprite itself came from, so the two never end up at
 * different resolutions (they're composited centre-on-centre - see
 * player-colors.ts).
 */
function colorMaskPath(relPath: string, hd: boolean): string {
  const mask = variantPath(relPath, "_Color");
  return hd ? hdVariant(mask) : mask;
}

/**
 * Starts loading `relPath`'s `_Color` mask alongside the sprite itself,
 * returning a function that gives it for whichever variant the sprite
 * loaded at (null where the art has none). With the texture manifest the
 * mask is only fetched where one exists. Without it, the -hd one is probed
 * up front - the answer for essentially every sprite - so only an SD-only
 * sprite pays for a second look.
 */
function startColorMask(
  relPath: string,
): (hd: boolean) => Promise<HTMLImageElement | null> {
  const manifest = textureManifest;
  if (manifest) {
    const path = colorMaskPath(relPath, hasHdVariant(manifest, relPath));
    const mask = manifest.colorMasks.has(path.toLowerCase())
      ? loadImage(`${ASSET_ROOT}/${path}`)
      : Promise.resolve(null);
    return () => mask;
  }
  const hdProbe = loadImage(`${ASSET_ROOT}/${colorMaskPath(relPath, true)}`);
  return (hd) =>
    hd ? hdProbe : loadImage(`${ASSET_ROOT}/${colorMaskPath(relPath, false)}`);
}

/** Whether the manifest has `relPath` shipping an -hd twin, i.e. it isn't one of the SD-only few. */
function hasHdVariant(
  manifest: NonNullable<typeof textureManifest>,
  relPath: string,
): boolean {
  return !manifest.sdOnly.has(relPath.toLowerCase());
}

/**
 * Prefers the -hd texture, falling back to the base version for a sprite
 * that ships SD-only - ported from PuppetViewerV3.java's texture()/
 * locate(): it applies no compensation for HD being higher-resolution
 * than SD, and neither does this. The viewer's only size knob
 * (spriteScale) is one flat multiplier applied the same way regardless of
 * which set loaded - here that's render.ts's PUPPET_UNITS_PER_TILE.
 *
 * With the texture manifest, only the variant that exists is requested.
 * Without it, the -hd request comes first, so an SD-only asset (ResetFlash
 * is one) logs a 404 in the dev server before the fallback fetches the
 * file that does exist.
 */
export function loadTexture(relPath: string): Promise<HTMLImageElement | null> {
  return loadTextureVariant(relPath).then((loaded) => loaded?.image ?? null);
}

/** {@link loadTexture}, also saying which of the two variants answered - which is what a sprite's companion uniform mask has to match (see colorMaskPath). */
async function loadTextureVariant(
  relPath: string,
): Promise<{ image: HTMLImageElement; hd: boolean } | null> {
  const manifest = textureManifest;
  if (manifest) {
    const hd = hasHdVariant(manifest, relPath);
    const image = await loadImage(
      `${ASSET_ROOT}/${hd ? hdVariant(relPath) : relPath}`,
    );
    return image ? { image, hd } : null;
  }
  const hd = await loadImage(`${ASSET_ROOT}/${hdVariant(relPath)}`);
  if (hd) return { image: hd, hd: true };
  const sd = await loadImage(`${ASSET_ROOT}/${relPath}`);
  return sd ? { image: sd, hd: false } : null;
}

/** In-flight or finished clip loads by clip file name - see loadAnimatedPuppet(). */
export type ClipCache = Map<string, Promise<Clip>>;

async function loadClipByName(clipName: string): Promise<Clip> {
  const clipDoc = await fetchXML(`${ASSET_ROOT}/${clipName}.PuppetAnim`);
  return parseClip(clipDoc.documentElement);
}

/**
 * Loads a unit's puppet and the clips for every AnimName it has, then
 * preloads every attachment image any of them could ever show - not just
 * each part's default, but every OverrideAttachment tag's target too
 * (ported from PuppetViewerV3.java's activeOverrides()/paintComponent():
 * the original swaps a part's texture mid-clip for things like a wince or
 * grimace face during Damaged/KnockedOut, which a puppet built only from
 * default attachments can't show). Attachments whose texture doesn't
 * resolve are skipped with a console warning rather than guessed at -
 * same "don't paper over the unknown" approach the rest of this project
 * takes with placeholders (see README.md "What's a placeholder, not
 * reverse-engineered"). Every unit has an Idle; a pure one-shot effect
 * puppet (a dock power's `<DeployEffect>` cast via loadEffect() - see
 * game-controller.ts's #spawnCastEffect) can have only a "Play" clip and
 * nothing else, so either one anchors the puppet - poseAt() already falls
 * back cleanly to whichever of the two a given AnimName request doesn't
 * find. The rest are loaded if present, skipped if not.
 */
export async function loadAnimatedPuppet(
  puppetPath: string,
  /** Clip loads by clip file name, shared with other puppets loaded alongside - the wraith's four tiers all play the same clip files, so each is fetched once. Defaults to one of its own. */
  clipCache: ClipCache = new Map(),
): Promise<AnimatedPuppet> {
  const puppetDoc = await fetchXML(`${ASSET_ROOT}/${puppetPath}.Puppet`);
  const puppet = parsePuppet(puppetDoc.documentElement);

  if (!findAnim(puppet, "Idle") && !findAnim(puppet, "Play")) {
    throw new Error(`${puppetPath}: no Idle or Play animation`);
  }

  const animNames: AnimName[] = [
    "Idle",
    "IdleFull",
    "IdleWeak",
    "Select",
    "Sleep",
    "PickedUp",
    "Move",
    "Attack",
    "AttackMelee",
    "AttackThrow",
    "AttackBig",
    "AttackBigMelee",
    "AttackUpgrade",
    "AttackMove",
    "Consume",
    "Deploy",
    "Birth",
    "Damaged",
    "DamagedMagic",
    "DamagedMagicBig",
    "KnockedOut",
    "KnockedOutIdle",
    "Death",
    "Revived",
    "IdleActive",
    "Play",
    "UpgradeWeapon",
    "UpgradeArmor",
    "UpgradeTrinket",
    "UpgradeScroll",
    "Ability",
    "Ability2",
    "AbilityBig",
    "DamagedUpgrade",
    "GainBloodRage",
    "Taunt",
    "Cheer",
    "Defeated",
    "Defeated2",
    "Defeated3",
    "Defeated4",
    "Defeated5",
    "Play2",
    "Idle2",
    "Death2",
  ];
  const clips: Partial<Record<AnimName, Clip>> = {};
  const overrideTags: Partial<Record<AnimName, Tag[]>> = {};
  const soundTags: Partial<Record<AnimName, Tag[]>> = {};
  const spawnEffectTags: Partial<Record<AnimName, Tag[]>> = {};
  const attackHitTimes: Partial<Record<AnimName, number[]>> = {};
  const abilityTagTimes: Partial<Record<AnimName, number>> = {};
  // Every part's default look, plus every gear-equip swap it could ever
  // take (a part's own `<Replacement category="..." attachment="...">`) -
  // preloaded up front the same way an OverrideAttachment tag's target
  // already is, so equipping gear later never has to fetch anything new.
  const neededAttachmentNames = new Set(
    puppet.parts.flatMap((p) => [
      p.defaultAttachment,
      ...p.replacements.map((r) => r.attachment),
    ]),
  );

  for (const name of animNames) {
    const anim = findAnim(puppet, name);
    if (!anim) continue;

    const tags = anim.tags.filter((t) => t.type === "OverrideAttachment");
    if (tags.length > 0) {
      overrideTags[name] = tags;
      // Its own look, and the one each category swaps it to: the knight's
      // wince under his resistHelm is the helm's own squint.
      for (const tag of tags) {
        neededAttachmentNames.add(tag.attachment);
        for (const r of tag.replacements)
          neededAttachmentNames.add(r.attachment);
      }
    }
    const sounds = anim.tags.filter((t) => t.type === "PlaySound");
    if (sounds.length > 0) soundTags[name] = sounds;
    const spawns = anim.tags.filter(
      (t) => t.type === "SpawnEffectGroup" && t.filename,
    );
    if (spawns.length > 0) spawnEffectTags[name] = spawns;
    const hitTimes = anim.tags
      .filter((t) => t.type === "Attack")
      .map((t) => t.time);
    if (hitTimes.length > 0) attackHitTimes[name] = hitTimes;
    const abilityTag = anim.tags.find((t) => t.type === "Ability");
    if (abilityTag) abilityTagTimes[name] = abilityTag.time;
    try {
      // Several anim types often share one clip file (Death is usually
      // the KnockedOutIdle clip) - fetch each file once.
      let clip = clipCache.get(anim.name);
      if (!clip) {
        clip = loadClipByName(anim.name);
        clipCache.set(anim.name, clip);
      }
      clips[name] = await clip;
    } catch (error) {
      console.warn(
        `${puppetPath}: failed to load ${name} clip (${anim.name}):`,
        error,
      );
    }
  }

  const images = new Map<string, LoadedAttachment>();
  const puppets = new Map<
    string,
    { attachment: Attachment; puppet: AnimatedPuppet }
  >();
  for (const attachmentName of neededAttachmentNames) {
    const attachment = puppet.attachments.get(attachmentName);
    if (attachment?.puppetName) {
      try {
        puppets.set(attachmentName, {
          attachment,
          puppet: await loadAnimatedPuppet(attachment.puppetName, clipCache),
        });
      } catch (error) {
        console.warn(
          `${puppetPath}: puppet for attachment "${attachmentName}" (${attachment.puppetName}) failed to load:`,
          error,
        );
      }
      continue;
    }
    // A text attachment has no texture path at all - its picture is the
    // line it types out (see below), so it must not be skipped here.
    if (!attachment || (!attachment.texturePath && !attachment.text)) continue;

    if (attachment.text) {
      // A label rather than a picture - "Victory!", typed out in the
      // player's own language. A missing string is left to lookupString's
      // usual `[key]`, which is visible on screen rather than silent.
      const rendered = renderTextAttachment(
        attachment.text,
        lookupString(attachment.text.key),
      );
      if (!rendered) {
        console.warn(
          `${puppetPath}: could not draw text attachment "${attachmentName}"`,
        );
        continue;
      }
      images.set(attachmentName, {
        attachment,
        image: rendered,
        colorMask: null,
      });
      continue;
    }

    // Started alongside the sprite, not after it - see startColorMask.
    const colorMask = startColorMask(attachment.texturePath);
    const loaded = await loadTextureVariant(attachment.texturePath);
    if (!loaded) {
      console.warn(
        `${puppetPath}: texture not found for attachment "${attachmentName}" (${attachment.texturePath})`,
      );
      continue;
    }
    // Missing for most attachments, and that is not a problem worth
    // logging - only the costume parts that take the team's colour have
    // one at all (see colorMaskPath).
    images.set(attachmentName, {
      attachment,
      image: loaded.image,
      colorMask: await colorMask(loaded.hd),
    });
  }

  const parts: AnimatedPart[] = puppet.parts
    // Kept if its default look loaded, OR (an equip-only part like the
    // archer's Hat/Feather, whose defaultAttachment is "" - invisible until
    // a trinket equips) at least one of its gear swaps did.
    .filter((p) =>
      [p.defaultAttachment, ...p.replacements.map((r) => r.attachment)].some(
        (name) => images.has(name) || puppets.has(name),
      ),
    )
    .map((p) => ({
      type: p.type,
      bone: p.bone,
      defaultAttachment: p.defaultAttachment,
      replacements: p.replacements,
    }));

  return {
    parts,
    cornerOffset: { x: puppet.cornerOffsetX, y: puppet.cornerOffsetY },
    size: { x: puppet.sizeX, y: puppet.sizeY },
    scale: { x: puppet.scaleX, y: puppet.scaleY },
    images,
    puppets,
    clips,
    overrideTags,
    soundTags,
    spawnEffectTags,
    attackHitTimes,
    abilityTagTimes,
  };
}

/**
 * Loads a standalone effect puppet by the path database.xml's
 * `<DeployEffect>` (or settings.xml's `<Aura><Effect>`) names, e.g.
 * "Effects/FX-Inferno" - most of these are actually a thin `.EffectGroup`
 * wrapper (`<EffectGroup><Puppet Filename="Effects/Inferno01"/></EffectGroup>`)
 * pointing at the real `.Puppet`, not a `.Puppet` file at that exact path
 * itself; this follows that indirection when it's there, and falls back to
 * treating `path` as a direct `.Puppet` path (as every aura effect already
 * is) when there's no `.EffectGroup` for it.
 */
export async function loadEffect(path: string): Promise<AnimatedPuppet> {
  let real = path;
  try {
    const doc = await fetchXML(`${ASSET_ROOT}/${path}.EffectGroup`);
    const filename = doc.documentElement
      .querySelector(":scope > Puppet")
      ?.getAttribute("Filename");
    if (filename) real = filename;
  } catch {
    // No .EffectGroup at this path (404, or an unrelated fetch failure) -
    // `path` itself is the .Puppet path then, same as an aura effect.
  }
  return loadAnimatedPuppet(real);
}

/**
 * Which attachment each part (keyed by Part.type, e.g. "Eyes") should
 * show at time `t`, per `tags`' OverrideAttachment entries whose Time has
 * already passed - ported from PuppetViewerV3.java's activeOverrides().
 * Each tag resolves through its own `<Replacement>`s for the categories
 * the unit has on - the original's FUN_00497f50, called with the
 * instance's categories as the tag fires (0x499807), and V3's: the
 * knight's IdleWeak worried face is his resistHelm's worried eyes while he
 * wears one. An override beats the part's own gear (FUN_00499090 checks
 * the override list first, 0x49912c) and lasts its clip (the next clip
 * retires it, 0x4994f2), as here. `tags` is already
 * time-sorted (see assets/parse.ts), so later matches simply overwrite
 * earlier ones as this walks forward, same as the original's
 * map-overwrite approach.
 */
function activeOverrides(
  tags: Tag[] | undefined,
  t: number,
  activeCategories: ReadonlySet<string>,
): Map<string, string> {
  const out = new Map<string, string>();
  if (!tags) return out;
  for (const tag of tags) {
    if (tag.time > t + 1e-6) continue;
    out.set(tag.part, resolveTag(tag, activeCategories));
  }
  return out;
}

/**
 * Which PlaySound tags' cues fall strictly after `fromT` and up to (and
 * including) `toT` - the sounds a unit's clip crossed since it was last
 * sampled, so game-controller.ts's #triggerSounds can play each one exactly
 * once. `fromT` is undefined for a just-started anim instance (nothing
 * played yet this instance), treated as -Infinity so even a Time="0" tag
 * still fires on the very first sampled frame. If `toT < fromT` the clip
 * looped since last frame (Move's walk cycle re-samples via modulo for
 * however long the travel takes - see #currentAnim) - tags are then
 * considered crossed if they fall after `fromT` (the tail of the previous
 * lap) or at/before `toT` (the start of the new one).
 */
export function crossedSoundTags(
  tags: Tag[] | undefined,
  fromT: number | undefined,
  toT: number,
): string[] {
  return crossedTags(tags, fromT, toT).map((tag) => tag.filename);
}

/** {@link crossedSoundTags}, returning the whole tags - a SpawnEffectGroup's `bone` as well as its `filename`. */
export function crossedTags(
  tags: Tag[] | undefined,
  fromT: number | undefined,
  toT: number,
): Tag[] {
  if (!tags) return [];
  const from = fromT ?? -Infinity;
  const looped = toT < from;
  return tags.filter((tag) =>
    looped
      ? tag.time > from || tag.time <= toT
      : tag.time > from && tag.time <= toT,
  );
}

/**
 * Samples every part's bone at time `t` (seconds) within the given
 * animation and returns a ready-to-draw pose - cheap, pure, safe to call
 * once per animation frame. Falls back to Idle if `animName`'s clip
 * wasn't loaded for this puppet. Parts with ~0 scale this frame (the
 * format's convention for hiding a part) are left out, same as a one-off
 * static sample would do. Each part's attachment - and so its texture -
 * can differ per frame if `animName`'s clip overrides it (see
 * activeOverrides()). A part whose attachment didn't load shows nothing
 * (the loader has already warned about it).
 */
export function poseAt(
  puppet: AnimatedPuppet,
  animName: AnimName,
  t: number,
  /** Which `<EquipCategory>` names (weapon/armor/trinket/...) the unit currently has equipped - see game-controller.ts's #equipCategories(). Defaults to none (dock tiles, auras, cast effects - nothing that can carry gear). */
  activeCategories: ReadonlySet<string> = NO_ACTIVE_CATEGORIES,
  /** The owning player's uniform colour, for the parts of this puppet that have a `_Color` mask - see player-colors.ts. Defaults to none: a puppet that belongs to no player (auras, cast effects, the door) is never tinted. */
  color: PlayerColor | null = null,
  /** Where this puppet's attachment puppets are in their Idle loops - see AttachmentClock. Defaults to stopped at the top. */
  attachmentClock: AttachmentClock = STOPPED_CLOCK,
  /** The clip this one is cross-fading out of, if any - see ClipBlend. */
  blend: ClipBlend | null = null,
): PuppetPose {
  const clip = puppet.clips[animName] ?? puppet.clips.Idle;
  if (!clip) return [];
  const from = blend?.puppet ?? puppet;
  const fromClip = blend
    ? (from.clips[blend.name] ?? from.clips.Idle)
    : undefined;

  const overrides = activeOverrides(
    puppet.overrideTags[animName],
    t,
    activeCategories,
  );

  const pose: PuppetPose = [];
  for (const part of puppet.parts) {
    const current = sampleClip(clip, part.bone, t, false) ?? IDENTITY_KEY;
    const key =
      blend && fromClip
        ? mixKeys(
            current,
            sampleClip(fromClip, part.bone, blend.t, false) ?? IDENTITY_KEY,
            blend.weight,
          )
        : current;
    if (Math.abs(key.sx) < 1e-3 || Math.abs(key.sy) < 1e-3) continue;

    // An alpha-0 keyframe is the format's other way of hiding a part (the
    // premium-square ring's Idle clip parks its icon/splashes at alpha 0
    // and only pulses the ring) - skip it like a ~0-scale part.
    const alpha = key.alpha / 256;
    if (alpha < 4e-3) continue;

    // An animation-tag override (a wince/grimace face) always wins; failing
    // that, an equipped gear category can swap the part's look; failing
    // that, its plain default.
    const attachmentName =
      overrides.get(part.type) ?? resolvePart(part, activeCategories);
    // A whole puppet in the part's place, running its Idle loop: carried by
    // the part the way a sprite would be, its origin where a sprite's
    // centre goes (the factory's node is anchored at its origin).
    const sub = puppet.puppets.get(attachmentName);
    if (sub) {
      const place = attachmentTransformOps(key, sub.attachment, 0, 0);
      for (const subPart of loopingIdle(sub.puppet, attachmentClock)) {
        pose.push({
          image: subPart.image,
          ops: scaledOps(puppet, [...place, ...subPart.ops]),
          alpha: alpha * subPart.alpha,
        });
      }
      continue;
    }
    // A part whose attachment has no picture shows nothing - not its
    // default, which would hide a missing file behind a look that's nearly
    // right. That includes an empty name: the knight's resistHelm swaps his
    // open helmet (Hat) for "" under its visor. The original parses one to
    // no attachment at all (-1, 0x4930c8) and makes no sprite for that
    // (FUN_00499090 at 0x499214); PuppetViewerV3 skips it too.
    const loaded = puppet.images.get(attachmentName);
    if (!loaded) continue;

    const ops = scaledOps(
      puppet,
      attachmentTransformOps(
        key,
        loaded.attachment,
        loaded.image.width,
        loaded.image.height,
      ),
    );
    pose.push({ image: loaded.image, ops, alpha });

    // The team-coloured half of this part, drawn immediately over it. It
    // gets its own transform rather than reusing `ops`: the mask is often
    // a pixel or two smaller than the sprite it pairs with, and both are
    // pivoted on their own centre (see attachmentTransformOps), so sharing
    // one transform would offset it by half that difference.
    if (!color || !loaded.colorMask) continue;
    const tint = tintedMask(loaded.colorMask, color);
    if (!tint) continue;
    pose.push({
      image: tint,
      ops: scaledOps(
        puppet,
        attachmentTransformOps(key, loaded.attachment, tint.width, tint.height),
      ),
      alpha,
    });
  }
  return pose;
}

/**
 * The clip a puppet is cross-fading out of: `name`, `t` seconds in, mixed
 * into the clip now playing with `weight` - 1 at the switch, falling to 0.
 * The original keeps the clip it switched from and mixes each bone's two
 * keys as `current × (1 − w) + previous × w` (FUN_004998b0,
 * 0x499ce4-0x499ebe), w being the blend time left over the blend's length.
 * Every component is a plain lerp, rotation too, with no short way round.
 */
export interface ClipBlend {
  name: AnimName;
  t: number;
  weight: number;
  /** The puppet the clip is from, for a unit that has just changed its look (the TF2 sniper standing up) - sharing its bones. Left out, the one being drawn. */
  puppet?: AnimatedPuppet;
}

/**
 * `current` with `previous` mixed in at `weight` - see ClipBlend. A bone the
 * previous clip has no track for mixes in the identity key, as a bone with
 * no track in the current one shows it. (The original's previous-clip key
 * is reset only once a frame, so such a bone takes the key of the bone
 * before it. One shipped clip, JH_Taoist's Defeated03, leaves bones
 * unkeyed.)
 */
function mixKeys(current: Key, previous: Key, weight: number): Key {
  const mix = (a: number, b: number) => a * (1 - weight) + b * weight;
  return {
    time: current.time,
    rot: mix(current.rot, previous.rot),
    tx: mix(current.tx, previous.tx),
    ty: mix(current.ty, previous.ty),
    sx: mix(current.sx, previous.sx),
    sy: mix(current.sy, previous.sy),
    alpha: mix(current.alpha, previous.alpha),
  };
}

/**
 * Where a puppet's attachment puppets (AnimatedPuppet.puppets) are in their
 * Idle loops: `seconds` on the clock they run by, from `phase` of the way
 * into the loop - the random point the original starts each at
 * (FUN_00499410 is handed a fraction of the clip, 0x4994e9, drawn from the
 * game's random source, 0x499357).
 */
export interface AttachmentClock {
  seconds: number;
  phase: number;
}

/** No time gone, from the top: what poseAt() uses for a puppet that's handed no clock. */
const STOPPED_CLOCK: AttachmentClock = { seconds: 0, phase: 0 };

/** `puppet` running its Idle on a loop at `clock` - an attachment puppet (see AnimatedPuppet.puppets). A zero-length Idle holds its one frame. */
function loopingIdle(
  puppet: AnimatedPuppet,
  clock: AttachmentClock,
): PuppetPose {
  const duration = clipDuration(puppet, "Idle");
  const t =
    duration > 0 ? (clock.phase * duration + clock.seconds) % duration : 0;
  return poseAt(puppet, "Idle", t);
}

/**
 * `ops` with the puppet's own `<ScaleX>`/`<ScaleY>` applied ahead of them,
 * so the whole drawn puppet is sized about its origin, as the original's
 * pose composer does (0x499ed6) - left as they are at the usual 1.
 */
function scaledOps(puppet: AnimatedPuppet, ops: TransformOp[]): TransformOp[] {
  const { x, y } = puppet.scale;
  return x === 1 && y === 1 ? ops : [{ op: "scale", sx: x, sy: y }, ...ops];
}

/** A point in poseAt's space, sized by the puppet's own scale the way scaledOps() sizes what's drawn. */
function scaledPoint(
  puppet: AnimatedPuppet,
  point: { x: number; y: number },
): { x: number; y: number } {
  return { x: point.x * puppet.scale.x, y: point.y * puppet.scale.y };
}

/**
 * Where `bone` is `t` seconds into `animName` (falling back to Idle, like
 * poseAt), in the space poseAt's ops draw in: puppet units from the
 * puppet's origin, +x right, +y down, before render.ts applies facing and tile
 * scale. The rig is flat - every bone is keyed on its own, BoneRoot
 * included (see attachmentTransformOps) - so this is just the bone's own
 * key. Null if the clip has no track for `bone`.
 */
export function bonePointAt(
  puppet: AnimatedPuppet,
  animName: AnimName,
  t: number,
  bone: string,
): { x: number; y: number } | null {
  const clip = puppet.clips[animName] ?? puppet.clips.Idle;
  if (!clip) return null;
  const key = sampleClip(clip, bone, t, false);
  if (!key) return null;
  return scaledPoint(puppet, { x: key.tx, y: -key.ty });
}

/**
 * The puppet's `<CornerOffset>` point in the same space as bonePointAt: a
 * point in the puppet's own art, whatever clip is playing (no bone moves
 * it). It's the point the puppet is placed by - the end-of-challenge
 * celebration puts it on the middle of the screen (see render.ts's
 * #drawGameOverEffects).
 */
export function cornerPoint(puppet: AnimatedPuppet): { x: number; y: number } {
  return scaledPoint(puppet, {
    x: puppet.cornerOffset.x,
    y: -puppet.cornerOffset.y,
  });
}

/**
 * Where a unit's puppet origin stands from the unit's position on the
 * board - its tile's centre (see render.ts's #unitPoint) - in puppet units,
 * +x right, +y down, facing `facing`. The original moves the unit's node
 * onto that position (a CCMoveTo, 0x4497f0) and hangs the puppet off it by
 * its type's database.xml `<AnchorPoint>` (`anchor`): the node is the
 * puppet's `size` box (setContentSize, 0x498ee2), the anchor is that
 * fraction of the box (setAnchorPoint, 0x43e480), and the art's origin sits
 * -cornerOffset into the box (every part is laid out at its bone point
 * minus the corner offset, 0x499f50). Facing left (0x43e458) flips the
 * node's x scale and leaves its anchor alone, so the art mirrors about the
 * unit's position. (Only a type drawn as one flat sprite also moves its
 * anchor to 1 - x, 0x43e5f3: a sprite's flip mirrors its texture in place.)
 */
export function artOffset(
  puppet: AnimatedPuppet,
  anchor: { x: number; y: number },
  facing: 1 | -1,
): { x: number; y: number } {
  const corner = boxCorner(puppet, anchor, facing);
  return {
    x: corner.x - facing * puppet.cornerOffset.x,
    y: corner.y + puppet.cornerOffset.y,
  };
}

/**
 * The corner of a unit's puppet box - its node's (0, 0), from which a
 * child hangs - from the unit's tile centre, in puppet units, +x right,
 * +y down, facing `facing`: the anchor's share of the box (see artOffset)
 * back from the centre. A clip's SpawnEffectGroup tag with no bone spawns
 * its effect here: the tag player asks the bone query (FUN_0049a910) for
 * bone -1, which answers (0, 0) at once (0x49a9e0), without the corner
 * offset a real bone has taken off.
 */
export function boxCorner(
  puppet: AnimatedPuppet,
  anchor: { x: number; y: number },
  facing: 1 | -1,
): { x: number; y: number } {
  return {
    x: facing * -anchor.x * puppet.size.x,
    y: anchor.y * puppet.size.y,
  };
}

/**
 * Where a helper icon's art stands on a unit drawn with `unit` hung by
 * `anchor`: its origin from the unit's tile centre, in puppet units, +x
 * right, +y down, as artOffset(). The item's own view becomes a child of the
 * unit's puppet node (FUN_0043fcb0, addChild at 0x43fe84) at the middle of the
 * unit's box plus the icon's offsets (0x43fd38-0x43fd60, 0x43fe90-0x43fe9c),
 * which are in points: two puppet units each. Its node keeps the item type's
 * own `<AnchorPoint>` (`itemAnchor`), at the icon's scale (0x43fef2).
 *
 * Facing left, the unit's node flips, so the icon's place mirrors with it. So
 * does the item's own node, as any player 1 piece's (0x43e2ef, 0x43e458): the
 * two flips cancel, so its art isn't mirrored and always stands as facing
 * right. An icon's drawn that way.
 */
export function helperIconOffset(
  unit: AnimatedPuppet,
  anchor: { x: number; y: number },
  item: AnimatedPuppet,
  itemAnchor: { x: number; y: number },
  icon: HelperIcon,
  facing: 1 | -1,
): { x: number; y: number } {
  const corner = boxCorner(unit, anchor, facing);
  const art = artOffset(item, itemAnchor, 1);
  return {
    x:
      corner.x +
      facing * (unit.size.x / 2 + 2 * icon.offsetX) +
      art.x * icon.scale,
    y: corner.y - (unit.size.y / 2 + 2 * icon.offsetY) + art.y * icon.scale,
  };
}

/**
 * Where a revive's back and front splashes (database.xml's
 * reviveBackEffect/reviveFrontEffect) are put on a unit drawn with
 * `puppet` hung by `anchor`, from its tile centre, in puppet units, +x
 * right, +y down: the unit's position plus (anchor - 0.5) times its box
 * (FUN_00431e90: getAnchorPoint, minus 0.5 at 0x52c130, times
 * getContentSize, plus getPosition). With the usual anchor low in the box
 * that's below the centre, not up in the box. Facing doesn't enter into
 * it, and the splashes aren't flipped.
 */
export function reviveSplashPoint(
  puppet: AnimatedPuppet,
  anchor: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: (anchor.x - 0.5) * puppet.size.x,
    y: (0.5 - anchor.y) * puppet.size.y,
  };
}

/**
 * Where an aura's effect puppet (`aura`, a settings.xml `<Aura>` row's)
 * stands on a unit drawn with `unit` hung by `anchor` - its origin from the
 * unit's tile centre, in puppet units, +x right, +y down, facing `facing`,
 * as artOffset(). The unit view adds every aura slot to the unit's puppet
 * node (FUN_0043d5a0, at the aura's ZOrder) at (contentWidth x anchorX,
 * `offsetY`) (0x43d7d1-0x43d81a): straight under the unit's position, on
 * the bottom edge of its box, raised by settings.xml's `<OffsetY>`, which is
 * in points (a plain strtod, FUN_00427420) - two puppet units each. The aura
 * puppet's node keeps cocos's (0, 0) anchor (nothing sets one), so its art
 * stands its own -cornerOffset from there. Being the unit node's child, it
 * turns with the unit.
 */
export function auraOffset(
  unit: AnimatedPuppet,
  anchor: { x: number; y: number },
  aura: AnimatedPuppet,
  offsetY: number,
  facing: 1 | -1,
): { x: number; y: number } {
  return {
    x: facing * -aura.cornerOffset.x,
    y: anchor.y * unit.size.y - 2 * offsetY + aura.cornerOffset.y,
  };
}

/** `puppet.clips[animName]`'s duration in seconds, or 0 if that clip wasn't loaded. */
export function clipDuration(
  puppet: AnimatedPuppet,
  animName: AnimName,
): number {
  return puppet.clips[animName]?.duration ?? 0;
}

/**
 * Every clip in one of a puppet's per-clip tag tables (overrideTags,
 * soundTags, spawnEffectTags) with its tags. The loader only adds a clip
 * that has at least one, so no entry's list is ever missing.
 */
export function tagsByClip(
  table: Partial<Record<AnimName, Tag[]>>,
): [AnimName, Tag[]][] {
  return Object.entries(table) as [AnimName, Tag[]][];
}

/**
 * Loads an AngelCode BMFont by name (e.g. "damageflyout") - the `.fnt`
 * metrics plus its page texture, which the .fnt names itself. Prefers the
 * -hd pair exactly like loadTexture: an -hd .fnt's `page file=` already
 * points at the matching -hd .png, so the two never end up mismatched.
 *
 * Throws if the .fnt or its page texture can't be loaded. No fallback font:
 * these ship with the game, so a miss is a real problem that should surface
 * rather than be papered over with canvas text.
 */
export async function loadBitmapFont(
  name: string,
): Promise<{ font: BitmapFont; page: HTMLImageElement }> {
  let text: string | null = null;
  for (const candidate of [hdVariant(`${name}.fnt`), `${name}.fnt`]) {
    const res = await fetch(`${ASSET_ROOT}/${candidate}`);
    if (res.ok) {
      text = await res.text();
      break;
    }
  }
  if (text === null) throw new Error(`bitmap font not found: ${name}.fnt`);

  const font = parseBitmapFont(text);
  // The page filename is relative to the .fnt, which lives flat in data/.
  const page = await loadImage(`${ASSET_ROOT}/${font.pageFile}`);
  if (!page) {
    throw new Error(`bitmap font page not found: ${font.pageFile}`);
  }
  return { font, page };
}
