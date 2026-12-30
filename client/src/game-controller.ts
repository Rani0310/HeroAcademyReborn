import type {
  Hatched,
  ActiveBuff,
  BuffSpec,
  GameState,
  GameSettings,
  GridPos,
  Unit,
  UnitStats,
} from "@heroacademy/rules";
import {
  createUnit,
  continueUnitIds,
  refillHand,
  dealOpeningRack,
  returnTileToChest,
  unitAt,
  inBounds,
  cloneState,
  computeMoveRange,
  isTeleporterSquare,
  computeAttackTargets,
  manhattanDistance,
  resolveAttack,
  applyAttackResult,
  isBigAttack,
  isWounded,
  effectiveMoveRange,
  effectiveStat,
  resonanceBonus,
  attackRange,
  computeHealTargets,
  resolveHeal,
  applyHealResult,
  endBrokenLinks,
  computeAllyAbilityTargets,
  resolveAllyAbility,
  applyAllyAbilityResult,
  resolveAreaCast,
  applyAreaCastResult,
  growthOf,
  regrow,
  sprout,
  hatch,
  isCommanded,
  attachBuff,
  equipGear,
  applyStartingHealth,
  maxHpOf,
  stompUnder,
  consumeMoveBuffs,
  apForStomp,
  resolveItemHeal,
  assaultSquareCount,
  refillCharges,
  expireBodies,
  attachTurnEndBuffs,
  dropEndOfTurnBuffs,
  noteAction,
  winnerOf,
  positionsOf,
  sendTrains,
  SEND_TRAIN,
  TRAIN_ROW,
} from "@heroacademy/rules";
import type {
  BuffAttachment,
  GameEvent,
  Hit,
  LinkCheck,
  Rack,
  Rng,
} from "@heroacademy/rules";
import {
  Renderer,
  HD_PX_PER_POINT,
  SHOT_LANDING_LIFT_POINTS,
} from "./render.js";
import {
  itemTargetTiles,
  itemTargetAt,
  unitDeployTiles,
} from "./deploy-targets.js";
import { updateTileGlow } from "./tile-glow.js";
import type { TileGlowFade } from "./tile-glow.js";
import { TILE_RACK_SLOT_COUNT } from "./render.js";
import type {
  ApWheelDraw,
  ApWheelEffectDraw,
  ArrowDraw,
  ArrowTarget,
  HudButton,
  HudButtonDraw,
  DoorDraw,
  SubmitButtonDraw,
  NextGameButtonDraw,
  RematchButtonDraw,
  ReplayDraw,
  GameOverEffectDraw,
  TileFlightDraw,
  HealthBarImages,
  AuraDraw,
  HelperIconDraw,
  CastEffectDraw,
  ChainBoltDraw,
  LinkBeamDraw,
  LinkBeamEnd,
  EffectFlashDraw,
  FlyoutDraw,
  HealCrossDraw,
  BannerDraw,
  PlayerBannerDraw,
  PlayerBannerSide,
  ProjectileDraw,
  SmokePuffDraw,
  SwitchDraw,
  TrainDraw,
  UnitBioArt,
  UnitBioDraw,
} from "./render.js";
import type { BitmapFont, Tag } from "@heroacademy/assets";
import { PuzzleEngine } from "./puzzle-engine.js";
import type { TriggerCounts } from "./puzzle-engine.js";
import { HUMAN_PLAYER } from "./config.js";
import {
  computeBlockedTargets,
  teamFacing,
  withMirroredOpponentZone,
} from "./sides.js";
import { avatarArt } from "./avatars.js";
import { playerColor, tintedMask, type ColorPicks } from "./player-colors.js";
import type { PlayerColor } from "./player-colors.js";
import { lookupString } from "./strings.js";
import {
  BANNER_FONT,
  BANNER_TINT,
  BIG_ATTACK_BANNER_SECONDS,
  SWAP_BANNER_KEY,
  SWAP_BANNER_SECONDS,
  bannerLook,
  bannerNameKey,
  bannerShownSeconds,
  bannerText,
} from "./big-attack-banner.js";
import { markCompleted } from "./progress.js";
import {
  bannerNumber,
  barFill,
  fadeOpacity,
  fadeTo,
  isLow,
  lowWarningOpacity,
  NUMBER_FADE_SECONDS,
  poolFraction,
  unitCount,
} from "./player-banner.js";
import type { Fade, VictoryPool } from "./player-banner.js";
import {
  BIO_CENTRE_Y_FRACTION,
  BIO_CLOSE_SOUND,
  BIO_DOUBLE_TAP_POINTS,
  BIO_DOUBLE_TAP_SECONDS,
  BIO_FLY_FROM_POINTS,
  BIO_PICK_POINTS,
  bioPose,
  heldBioTopLeft,
  unitBioContent,
} from "./unit-bio.js";
import type { BioContent, BioMotion } from "./unit-bio.js";
import type {
  AuraInfo,
  CivInfo,
  PowerupInfo,
  PremiumTileInfo,
  ProjectileSpec,
  PuzzleData,
  UnitSounds,
} from "./types.js";
import type { DomUI } from "./dom-ui.js";
import type { Tiles, Turn } from "./online.js";
import {
  loadAnimatedPuppet,
  loadBitmapFont,
  loadEffect,
  poseAt,
  clipDuration,
  loadTexture,
  crossedSoundTags,
  crossedTags,
  bonePointAt,
  cornerPoint,
  artOffset,
  boxCorner,
  reviveSplashPoint,
  auraOffset,
  helperIconOffset,
  tagsByClip,
} from "./puppet-loader.js";
import { DEFAULT_ANCHOR_POINT } from "./data-loader.js";
import type {
  AnimatedPuppet,
  AttachmentClock,
  AnimName,
  AttachmentImage,
  ClipBlend,
  ClipCache,
  PuppetPose,
} from "./puppet-loader.js";
import { playSound, preloadSounds, soundOn } from "./sound.js";
import type { SoundHandle } from "./sound.js";
import { flashOpacity, gemLook, initialGems, syncGems } from "./ap-wheel.js";
import type { GemAnim } from "./ap-wheel.js";
import { doorPuppetPath, inferCiv, tileRackTexture } from "./civ.js";
import {
  TILE_LAUNCH_SECONDS,
  TILE_STAGGER_SECONDS,
  sampleTileFlight,
} from "./tile-flight.js";
import {
  travelSeconds,
  travelFraction,
  arcLift,
  timingDistance,
} from "./projectile-motion.js";
import {
  boltOpacity,
  burstLook,
  chainHopSeconds,
  chainSchedule,
  launchFlashLook,
} from "./chain-visuals.js";
import {
  DEFAULT_IMPACT_SECONDS,
  REAPPEAR_SOUND,
  VANISH_SOUND,
  sampleSmokePuff,
  swapTimeline,
  teleportOpacity,
} from "./teleport-swap.js";
import type { TeleportSchedule } from "./teleport-swap.js";
import {
  ACTOR_FLYOUT_EXTRA_SECONDS,
  DAMAGE_FLYOUT_DELAY_SECONDS,
  SHOVE_SECONDS,
  attackAnim,
  arcingHop,
  damagedAnim,
  hitSchedule,
  isAttackAnim,
  isDamagedAnim,
  shoveProgress,
  lungeProgress,
  shoveSeconds,
} from "./hit-reaction.js";

/** One unit's current animation: what's playing, since when, and (Move only) the walk it's interpolating. */
/** One undo point: the rules state, and what lives on the controller beside it - the dock, the chest, and the units respawned into the dock (see #dockUnits). */
interface HistoryEntry {
  state: GameState;
  hand: Rack;
  deck: string[];
  dockUnits: Map<number, Unit>;
  /** What the script's triggers had counted before the action, for an undo to put back - see PuzzleEngine.restoreCounts. */
  triggerCounts: TriggerCounts;
  /** The turn's actions before it (#turnActions), so an undo takes it back off. */
  turnActions: TurnAction[];
}

interface UnitAnim {
  name: AnimName;
  startMs: number;
  from?: GridPos;
  to?: GridPos;
  /** A knockback only - how long it takes to get from `from` to `to`, see hit-reaction.ts's shoveSeconds. */
  shoveSeconds?: number;
  /** A knockback only - whether it hops and spins there rather than sliding, see hit-reaction.ts's arcingHop. */
  hop?: boolean;
  /** Attack/Ability only - the target's x, so #currentFacing() can turn the acting unit toward whoever it's hitting or healing. */
  facingTargetX?: number;
  /** A clip to play straight after this one finishes, still facing the same way - a wraith's Ability flourish after a Consume that climbed a tier. */
  then?: AnimName;
  /** Cross-fades in from the clip showing as it starts, and out into whatever follows it - see CLIP_BLEND_SECONDS. */
  blend?: boolean;
  /** A sniper getting up only (#changeLook): it goes on until a clip scheduled since has started, rather than dropping back to rest to wait for it. */
  playsOn?: boolean;
  /** The clip that's playing on while this one waits to start - see playsOn. */
  meanwhile?: UnitAnim;
}

/**
 * The clip a unit is cross-fading out of (see CLIP_BLEND_SECONDS): `name`,
 * `t` seconds in at `startMs`, when the fade began. It keeps running while
 * it fades, as the original's does (FUN_004998b0 advances its time with the
 * current clip's) - round again if it's a loop, held on its last frame if
 * not.
 */
interface ClipFade {
  name: AnimName;
  t: number;
  loop?: boolean;
  startMs: number;
  /** The puppet it's from, if the unit has changed its look since - see #changeLook. */
  puppet?: AnimatedPuppet;
}

/**
 * One ranged attack's flying visual in progress - see #spawnProjectile/
 * #advanceProjectiles. `startMs` is deliberately in the *future* at spawn
 * time (the attacker's windup hasn't finished yet - see #attack()) rather
 * than "now"; #advanceProjectiles treats a negative elapsed as "not
 * launched yet" and simply doesn't draw it, the same way #currentAnim
 * already holds a pending Damaged/KnockedOut at Idle until its own delay
 * passes. `from`/`to` are tile-center coordinates (`unit.x + 0.5`, etc.),
 * fixed at launch - a ranged attacker/defender never moves mid-attack, so
 * these don't need to track a live unit reference.
 */
interface ActiveProjectile {
  /**
   * Always a plain flattened image, even for a `<Puppet>`-driven
   * projectile (a grenade/rocket/axe/knife) - see #loadProjectileArt's
   * flattenToImage(). Drawing one of those through the normal per-bone
   * puppet transform pipeline double-applies its authored BoneRoot scale
   * (every one in the shipped data is a single static frame at a flat
   * scale like 2.0, calibrated for a different rendering context than a
   * full character rig sized to PUPPET_UNITS_PER_TILE) and comes out
   * comically oversized - confirmed live for the dwarf grenadier/bazooka.
   */
  image: AttachmentImage;
  orient: "direction" | "spin";
  spinRevsPerSec: number;
  arcHeight: number;
  /** Tiles/second - already converted from ProjectileSpec's puppet-units/second (see PROJECTILE_UNITS_PER_TILE). */
  speedTilesPerSec: number;
  accelTilesPerSec2: number;
  /** The attacker's and defender's whole tiles - see render.ts's ProjectileDraw for where on them it flies between. */
  from: GridPos;
  to: GridPos;
  /** See ProjectileDraw.launchOffsetUnits. */
  launchOffsetUnits: { x: number; y: number } | null;
  /** The defender's raw (integer) tile - #spawnCastEffect's own x/y convention (it adds the +0.5 centering itself), used only once, at arrival, for `impactEffect`. */
  impactTile: GridPos;
  /**
   * The distance actually driving `travelFraction`'s timing/position math -
   * usually the real distance between `from`/`to`, but not always: see
   * projectile-motion.ts's `timingDistance` (the confirmed Arc+Spin
   * override replaces it with `2 x arcHeight`, ignoring the real distance
   * entirely). `from`/`to` still hold the real tiles regardless -
   * only the *pacing* of the flight (how long it takes, and so how fast
   * `travelFraction` advances) is affected, never the visual path itself.
   */
  distanceTiles: number;
  startMs: number;
  impactEffect: string | null;
}

function lerpPos(from: GridPos, to: GridPos, f: number): GridPos {
  const t = Math.min(1, Math.max(0, f));
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/**
 * Which Defeated clip a beaten unit slumps in, from a random `r` in
 * [0, 1). The original's anim resolver (FUN_004492a0's Defeated case,
 * 0x449594) holds `r` as a float32 and cascades it down float32 cut-offs:
 * above 0.9 Defeated5, above 0.75 Defeated4, above 0.55 Defeated3, above
 * 0.3 Defeated2, else Defeated - so 30/25/20/15/10 in a hundred, not one in
 * five each.
 */
function defeatedAnim(r: number): AnimName {
  const f = Math.fround(r);
  if (f > Math.fround(0.9)) return "Defeated5";
  if (f > Math.fround(0.75)) return "Defeated4";
  if (f > Math.fround(0.55)) return "Defeated3";
  return f > Math.fround(0.3) ? "Defeated2" : "Defeated";
}

/**
 * The health category a puppet at `hp` of `maxHp` wears, as the original's
 * FUN_0049acf0 picks it from trunc(HP fraction x 100): HealthFull at 100,
 * HealthMiddle above 50, HealthWeak at 50 or below.
 */
function healthCategory(hp: number, maxHp: number): string {
  const percent = Math.trunc(Math.fround(hp / maxHp) * 100);
  if (percent >= 100) return "HealthFull";
  return percent > 50 ? "HealthMiddle" : "HealthWeak";
}

/** The buttons along the top of the board, left to right, and their art - see #loadHudButtonArt(). */
const HUD_BUTTON_ART: readonly (readonly [HudButton, string])[] = [
  ["back", "UI_BackButton"],
  ["settings", "UI_SettingsButton"],
  ["help", "UI_HelpButton"],
  ["chat", "UI_ChatButton"],
];

/** The category a puppet wears while its unit holds a charge, by the name the original looks up (0x51ed4c) - see #poseCategories. */
const CHARGE_CATEGORY = "Charge";

/**
 * The puppet category a linker's art takes on while its link beam shows:
 * the TF2 medic's medigun glow (TF2-Medic_MuzzleFX, on BoneLaunchpoint).
 * The beam's builder sets it as the beam goes up (FUN_00440220, the "link"
 * at 0x51ed60) and its remover clears it as the beam starts to fade
 * (FUN_00440630).
 */
const LINK_CATEGORY = "link";
/** The mask every link beam is drawn through - named by the beam node's own init (FUN_00486360, the string at 0x522120), not by the data. */
const LINK_BEAM_MASK = "Effects/Textures/MedicHealFX_Mask01.png";
/** How fast a link beam's two layers scroll along it, LinkArt's then LinkArt2's, in art widths a second: the beam node's `+0x1e0`, 0.75 (0x51f768) and 0.5 (0x51f190), taken off its texture offset every frame (FUN_00486450). */
const LINK_BEAM_SCROLL_SPEEDS = [0.75, 0.5];
/** How long a link's beam takes to fade in as an action makes the link, or out as one ends it (CCFadeIn and CCFadeOut of 0.5s, 0x51f190). */
const LINK_BEAM_FADE_SECONDS = 0.5;
/** How far above the linked unit's BoneRoot its beam ends, in cocos points: the ccp(0, 20.0) (0x52c324) the beam's follow action adds there (0x403f53). */
const LINK_BEAM_TARGET_LIFT_POINTS = 20;

/**
 * Whether a unit's `anim` spawns its SpawnEffectGroup tags that have no
 * bone - see #triggerBoneEffects: an attack's, a Revived clip's and a
 * GainBloodRage clip's. Only the phantom's Revived clip has one, its
 * FX-PhantomSpawn01, and a phantom dies when knocked out, so a heal never
 * revives one; every Tribe unit's GainBloodRage spawns FX-GainBloodRage.
 */
function playsUnanchoredEffects(anim: AnimName): boolean {
  return isAttackAnim(anim) || anim === "Revived" || anim === "GainBloodRage";
}

/**
 * Whether `unit` carries its Bloodrage buff - the original's FUN_0044fe60,
 * which raises its puppet level by one (see #puppetLevel).
 */
function carriesBloodrage(unit: Unit): boolean {
  return unit.buffs.some((b) => b.spec === unit.stats.bloodrage);
}

/** Straight-line distance between two tiles, in tiles - see MOVE_SECONDS_PER_TILE. */
function tileDistance(from: GridPos, to: GridPos): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/** A `<LaunchArt>` path naming an effect puppet (the pyro's `Civ/TF2/Effects/PyroImpact.Puppet`) as the puppet path loadAnimatedPuppet takes - without the extension; null for a plain sprite. */
function launchPuppetPath(launchArt: string): string | null {
  return launchArt.endsWith(".Puppet")
    ? launchArt.slice(0, -".Puppet".length)
    : null;
}

/** One in-flight effect puppet with no owning unit - see GameController's #castEffects. */
interface ActiveCastEffect {
  puppet: AnimatedPuppet;
  x: number;
  y: number;
  /** May be in the future - a scheduled effect isn't drawn until then. */
  startMs: number;
  layer: "back" | "front";
  /** See CastEffectDraw.scale. */
  scale: number;
  /** See CastEffectDraw's offsetUnits/facing/aimAt: its point, already hung by its CornerOffset (see #loadAndPushCastEffect). */
  placement: EffectPlacement & { offsetUnits: { x: number; y: number } };
  /** How far into its Play clip its own sound and bone-anchored SpawnEffectGroup tags have been fired - see #triggerCastEffectTags. Undefined until first sampled. */
  lastT?: number;
}

/**
 * Where a cast effect is put on its tile - see render.ts's CastEffectDraw.
 * Every effect the original shows is a puppet node anchored at (0, 0)
 * (FUN_0049a710), put on a point and only moved: by the plain spawner
 * FUN_00434ff0, by FUN_0043c6d0 as the child of a puppet's clip tag
 * (0x4997f3) or into a power's holder node. So its art always stands its
 * own CornerOffset back from that point, mirrored with its facing: the
 * annihilator's back-blast (CornerOffsetX 150) behind its launch point -
 * see #loadAndPushCastEffect.
 */
type EffectPlacement = {
  /** On a dock tile instead of a board tile - see render.ts's CastEffectDraw.dock. */
  dock?: { slot: number; art: { x: number; y: number } };
  /** The point, in puppet units from the tile's centre (+y down). Absent: the centre itself, a unit's position - where the plain spawner puts a stomp, a crystal's destruction or a wraith's entrance (each caller hands it the unit node's getPosition, e.g. 0x434ec7), and a power its effect (the cast tile's centre, board vtable 0x38, 0x430852). */
  offsetUnits?: { x: number; y: number };
  facing?: 1 | -1;
  aimAt?: GridPos;
};

/**
 * One scheduled chain bolt flicker, chain burst, or sprite launch flash -
 * see chain-visuals.ts. `startMs` may be in the future: it isn't drawn
 * until then. Positions are whole tiles, fixed when it's spawned.
 */
type ActiveEffectSprite =
  | {
      kind: "bolt";
      image: AttachmentImage;
      from: GridPos;
      to: GridPos;
      thickness: number;
      flipped: boolean;
      fadeOutSeconds: number;
      startMs: number;
    }
  | {
      kind: "burst";
      image: AttachmentImage;
      at: GridPos;
      scale: number;
      startMs: number;
    }
  | {
      kind: "launch";
      image: AttachmentImage;
      at: GridPos;
      aimAt: GridPos;
      startMs: number;
    };

/**
 * A `<Puppet>`-driven projectile's one resolved image (its first part's
 * default attachment, or that part's own `category`-matching `<Replacement>`
 * when given one - e.g. the grenade/bazooka-rocket/axe puppets each carry a
 * `<Replacement category="weapon">` on their one Part, exactly like a unit
 * puppet's held gear), for #loadProjectileArt to treat exactly like a flat
 * `<Art>` sprite - see ActiveProjectile's own comment for why going through
 * the normal bone-transform pipeline instead comes out oversized. null if
 * the puppet has no parts or the resolved attachment never loaded (same
 * "don't guess at the unknown" fallback as everywhere else art can fail).
 */
function flattenToImage(
  puppet: AnimatedPuppet,
  category?: string,
): AttachmentImage | null {
  const part = puppet.parts[0];
  if (!part) return null;
  const attachment =
    (category &&
      part.replacements.find((r) => r.category === category)?.attachment) ||
    part.defaultAttachment;
  return puppet.images.get(attachment)?.image ?? null;
}

/** #projectileTextures key for a `<Puppet>`-driven projectile's "weapon"-upgraded flattening, alongside its plain puppetPath key for the unupgraded one - see flattenToImage/#loadProjectileArt/#spawnProjectile. */
function upgradedProjectileKey(puppetPath: string): string {
  return `${puppetPath}::weapon`;
}

/**
 * How long a Move takes to cross one tile of straight-line distance, in
 * seconds - independent of Move01.PuppetAnim's own authored length
 * (~2.67s). That clip has no root-motion translation in it (see
 * README.md) - it's a walk-*in-place* loop, meant to be sampled for as
 * long as the actual travel takes, not played once at a fixed length. So
 * the walk-cycle itself still plays at its normal, unaltered pace
 * (looping via modulo for however long that takes - see #currentAnim);
 * this constant only controls travel pacing, i.e. how long the player
 * waits between actions - scaled by distance (tileDistance()) so a
 * 1-tile hop and a 4-tile move feel like the same walking speed rather
 * than both taking the same flat time. Distance is straight-line between
 * the start/end tile, matching how the walk is already drawn (a direct
 * interpolation, not the actual BFS move-range path, which can bend
 * around obstacles - computing that path isn't tracked anywhere today).
 * Picked visually, not reverse-engineered - tune to taste.
 */
const MOVE_SECONDS_PER_TILE = 0.3;

/**
 * How long a unit's clip cross-fades into the next, for the clips that do
 * (UnitAnim.blend). The original's puppet-anim action is built with a
 * 0.15s blend (0x519e40) both for starting its clip and for settling back
 * into the rest clip once it ends (FUN_00497bb0, 0x497bc1). The heal's
 * Ability goes through it (FUN_00449820's Ability case, 0x44aa8c).
 */
const CLIP_BLEND_SECONDS = 0.15;

/**
 * How many puppet-units of a `<ProjectileInfo>`'s `Speed`/`AccelerationRate`
 * count as one board tile/second, for #spawnProjectile's travel-time math
 * (projectile-motion.ts's travelSeconds). Deliberately its own constant,
 * not render.ts's PUPPET_UNITS_PER_TILE (100) - that one's a rendering-
 * scale conversion, unrelated to travel *speed*, and reusing it read as
 * noticeably slow-motion once real projectiles were on screen (a 3-tile
 * axe throw took over 3 real seconds to land). Picked visually for a
 * snappier feel, same "tune to taste" as MOVE_SECONDS_PER_TILE - there's
 * no ground truth to match here at all (see projectile-motion.ts's own
 * header comment: the original motion formula was never reverse-
 * engineered, only the raw Speed/ArcHeight/etc. values themselves).
 */
const PROJECTILE_UNITS_PER_TILE = 60;

/**
 * The longest a projectile's flight is ever allowed to take, in seconds,
 * regardless of distance or its own `<ProjectileInfo>` Speed -
 * #spawnProjectile overrides a would-be-slower flight with a constant
 * speed that exactly covers the same distance in this long instead (no
 * acceleration in that override; see there). Exists because a single
 * shared PROJECTILE_UNITS_PER_TILE can't make every unit feel right at
 * once: the orc axethrower's Speed (90) is the slowest of every non-Chain
 * projectile in the shipped data by a wide margin (the next-slowest,
 * grenadier/tf2a-demoman, is already more than double it) - fast enough a
 * conversion to make a gunshot (Speed 800) feel instant makes the axe
 * crawl for anything beyond a couple tiles. Capping the worst case directly
 * fixes that without also compressing every other projectile's own relative
 * pacing at short range, where the raw conversion already feels fine.
 */
const PROJECTILE_MAX_TRAVEL_SECONDS = 0.5;

/**
 * How fast the whole game runs for a moment after a knockout: a tenth of
 * normal speed. The original's attack and cast visuals (FUN_0042d720 at
 * 0x42f29d and 0x4307f7) call FUN_00484520(0.1, 0.8, hit delay) for every
 * hit that leaves its unit knocked out or gone, and that sets cocos2d's
 * scheduler time scale (`+0x14`, which CCScheduler::tick multiplies every
 * frame's time by) once the hit lands. "The whole game", not just the
 * dying unit: every on-board unit samples its animation off the same
 * clock (see render()'s #animMs), so everything slows along with the kill.
 */
const KO_TIME_SCALE = 0.1;
/**
 * How long a knockout's slow motion lasts, in real seconds - 0.08s of the
 * game's own time at KO_TIME_SCALE. FUN_00484520 schedules the reset to
 * 1 (0x4845e0) 0.1 x 0.8 scaled seconds after the slow-down starts.
 */
const KO_SLOW_MOTION_SECONDS = 0.8;

/**
 * How a health bar moves to its new value (FUN_00486eb0, 0x486fcf-0x487075).
 * The green fill gets there in HEALTH_BAR_FILL_SECONDS
 * (`ProgressFromTo(0.01)`), all but a snap. The yellow trail behind it holds
 * the old value for HEALTH_BAR_TRAIL_DELAY_SECONDS, then catches up over
 * HEALTH_BAR_TRAIL_SECONDS under `CCEaseOut` at rate 2, which runs its
 * action at the square root of the time.
 */
const HEALTH_BAR_FILL_SECONDS = 0.01;
const HEALTH_BAR_TRAIL_DELAY_SECONDS = 0.4;
const HEALTH_BAR_TRAIL_SECONDS = 0.2;

/**
 * Where a bar's fill and its trail are `elapsed` seconds into a move from
 * `from` to `to` - see HEALTH_BAR_FILL_SECONDS. Before the move starts,
 * both still show `from`. The units' bars and the player banners' share it
 * (they're the same class in the original, FUN_004868a0).
 */
function barMotion(
  from: number,
  to: number,
  elapsed: number,
): { fill: number; trail: number } {
  if (elapsed < 0) return { fill: from, trail: from };
  const change = to - from;
  const fill = Math.min(1, elapsed / HEALTH_BAR_FILL_SECONDS);
  const trail = Math.min(
    1,
    Math.max(
      0,
      (elapsed - HEALTH_BAR_TRAIL_DELAY_SECONDS) / HEALTH_BAR_TRAIL_SECONDS,
    ),
  );
  return {
    fill: from + change * fill,
    trail: from + change * Math.sqrt(trail),
  };
}
/**
 * How a unit's health bar shows when its HP changes: the bar's update
 * (FUN_00486eb0, through FUN_00435070) runs `Sequence(Delay(change), Show,
 * FadeTo(0.1, 255), Delay(1.0), FadeTo(0.1, 0), Hide)` on it
 * (0x486f43-0x486fcd). It fades in as the change lands, stays a second,
 * then fades out. Only the HUD's player bars, flagged at `+0x11c`
 * (0x480091), stay up instead.
 */
const HEALTH_BAR_FADE_SECONDS = 0.1;
const HEALTH_BAR_HOLD_SECONDS = 1;
const HEALTH_BAR_SHOWN_SECONDS =
  2 * HEALTH_BAR_FADE_SECONDS + HEALTH_BAR_HOLD_SECONDS;

/**
 * What a unit's health bar is doing: whatever last ran on it, since each
 * thing that runs on it stops the one before (`stopAllActions`) and fades
 * from the opacity it has then (`from`). Either showing for an HP change
 * that lands at `landsMs` (see HEALTH_BAR_SHOWN_SECONDS; it holds `from`
 * until then), or a touch's fade in or out (FUN_00477960 / FUN_00477ac0:
 * `FadeTo(0.1, ...)`).
 */
type HealthBarShow = { from: number; landsMs: number } | { fade: Fade };

/** A unit's health bar's opacity at `nowMs` (see HealthBarShow), or null while it isn't showing at all. */
function healthBarOpacity(show: HealthBarShow, nowMs: number): number | null {
  if ("fade" in show) {
    const opacity = fadeOpacity(show.fade, nowMs);
    return opacity > 0 || show.fade.to > 0 ? opacity : null;
  }
  const t = (nowMs - show.landsMs) / 1000;
  if (t < 0) return show.from > 0 ? show.from : null;
  if (t >= HEALTH_BAR_SHOWN_SECONDS) return null;
  return Math.min(
    1,
    show.from + ((1 - show.from) * t) / HEALTH_BAR_FADE_SECONDS,
    (HEALTH_BAR_SHOWN_SECONDS - t) / HEALTH_BAR_FADE_SECONDS,
  );
}

// The one-shot effects a revive plays on the unit it raises, named the way
// the original names them: database.xml `<Type>effect</Type>` entities whose
// `<Puppet>` holds the real path (Effects/ReviveBack01 / ReviveFront01), one
// drawn behind the unit and one in front. Both entity names appear literally
// in the binary's CandidateAction::processVisuals() string table, so it looks
// them up by name exactly like this rather than by path - see re/README.md.
//
// The healer's own Ability clip spawns `Effects/FX-Heal01` (its own
// <Tag Type="SpawnEffectGroup">, see #heal()). Effects/FX-ClericHeal01 and
// FX-HereticHeal01 exist as art but are referenced by nothing at all - not
// one .Puppet, not the binary.
//
// Every heal number goes through FUN_00434280, which shows it 0.3s after
// the time it's given and runs FUN_00431a00 at the same moment. That puts
// Effects/SoulLeech01 on an attacker healing off its own leech, and three
// floating HealingCross.png sprites on any other unit it heals (see
// HEAL_CROSS_OFFSETS_POINTS). A heal and a dock item also run FUN_00431a00
// themselves, earlier, so most of what they heal gets two sets (see #heal
// and EQUIP_HEAL_CROSS_SECONDS). The remake draws the crosses for those
// and for a power's TransferToAllies (Soul Harvest); SoulLeech01 not yet.
// The floating damage/heal numbers' two bitmap fonts, named exactly as the
// original names them where it builds its label pool (10 of each):
//   CCLabelBMFont::labelWithString("+300", "damageflyout.fnt")
//   CCLabelBMFont::labelWithString("-300", "healingflyout.fnt")
// (re/findings/steam_flyout.c). Those "+300"/"-300" strings are only
// placeholders used to size the pooled labels, not the format. Damage
// shows its plain magnitude (FUN_00482b30 streams minus the HP change); a
// heal shows "+" then its amount (FUN_00482e80 streams "+" first, 0x482f6e).
// damageflyout is the orange face, healingflyout the green one.
const DAMAGE_FLYOUT_FONT = "damageflyout";
const HEAL_FLYOUT_FONT = "healingflyout";
/** How long after the moment it's given a heal number shows (FUN_00434280's 0.3, 0x4342da), and the crosses start with it. */
const HEAL_NUMBER_LAG_SECONDS = 0.3;
/**
 * FUN_00431a00's three plus signs, in the order they start, from the
 * healed unit's position in cocos points, y up (0x431b1e-0x431c92). Each
 * starts HEAL_CROSS_STAGGER_SECONDS after the one before (0x431e34) and
 * lasts HEAL_CROSS_SECONDS. Over that time it drifts HEAL_CROSS_RISE_POINTS
 * straight up (CCMoveBy). It fades in over HEAL_CROSS_FADE_SECONDS, holds,
 * and fades out over the same. Its scale starts at HEAL_CROSS_MIN_SCALE,
 * grows to 1 in HEAL_CROSS_GROW_SECONDS, and shrinks back to the minimum
 * for the rest (0x431d45-0x431e18).
 */
const HEAL_CROSS_OFFSETS_POINTS = [
  { x: 0, y: -10 },
  { x: -15, y: 0 },
  { x: 15, y: 10 },
] as const;
const HEAL_CROSS_STAGGER_SECONDS = 0.15;
const HEAL_CROSS_SECONDS = 0.4;
const HEAL_CROSS_RISE_POINTS = 45;
const HEAL_CROSS_FADE_SECONDS = 0.1;
const HEAL_CROSS_MIN_SCALE = 0.1;
const HEAL_CROSS_GROW_SECONDS = 0.15;
/** When a unit a power heals reacts, rather than as the blast reaches it: the cast visuals give a record whose HP went up 1.0s (0x4302b7). */
const CAST_HEAL_SECONDS = 1;
/**
 * When a dock item heals or revives a unit: the Equip case of the action
 * visuals (FUN_0042d720) puts FUN_00431a00's plus signs on it 0.25s after
 * it's dropped (0x52c1cc, 0x42ff94), and gives its number at 0.5s
 * (0x51f190, 0x42ff33), which brings a second set HEAL_NUMBER_LAG_SECONDS
 * on. The remake still shows that number at once; only the crosses wait.
 */
const EQUIP_HEAL_CROSS_SECONDS = 0.25;
const EQUIP_HEAL_NUMBER_SECONDS = 0.5;
/**
 * How long a dock item's equip takes to finish, in game seconds. The Equip
 * case of FUN_0042d720 runs a sequence on the item's own tile: a 0.1s
 * CCScaleTo to 1.2, a 0.2s CCDelayTime, a 0.15s shrink to nothing as it
 * fades out (a CCSpawn of CCScaleTo and CCFadeTo), a 0.5s CCDelayTime, and
 * then the "done" call (0x42fcaa) that finishes the action (#actionEndsMs).
 * That's its branch for an item left equipped: FUN_0044bef0 sets state 7
 * on every item it equips, a one-use one included (0x44c3dd). The other
 * branch, for an item already gone (state 10, 0x42fa2d), isn't one an
 * equip leaves.
 */
const EQUIP_ACTION_SECONDS = 0.1 + 0.2 + 0.15 + 0.5;
/** Where a shot's `<ImpactEffect>` is put, in puppet units from its target's tile centre (+y down): the spot the shot lands on, the target's position 8 points up (FUN_00432a10 at 0x432ced, the point it hands the plain spawner at 0x433350). */
const IMPACT_EFFECT_AT = {
  x: 0,
  y: -SHOT_LANDING_LIFT_POINTS * HD_PX_PER_POINT,
};
// A floating number's life: it fades in while drifting up, overshoots its
// resting height slightly, bounces back and settles - all ONE continuous
// motion, not a rise that stops and a bounce that starts afterwards - then
// sits still and fades out. The rise/bounce is a damped harmonic settle,
//     rise(e) = RISE * (1 - exp(-DECAY*e) * cos(2*PI*HZ*e))
// which starts at 0 with the drift already underway, crosses its target a
// quarter-cycle in, overshoots by however much the decay has left by then,
// and converges on RISE with no discontinuity anywhere.
//
// Its SIZE never changes - the motion is purely vertical, and the one scale
// it has (render.ts's FLYOUT_FONT_SCALE, the original's own 0.6) stays fixed
// relative to the tile it sits on, so it scales with the board like
// everything else.
//
// Matched by eye to how the original reads - cocos2d's CCAction classes
// carry no RTTI in the binary, so there was no action sequence to recover.
const FLYOUT_SECONDS = 1.7;
/** Resting height above the unit the drift settles at, in tile heights. */
const FLYOUT_RISE_TILES = 0.45;
/** The settle's frequency (Hz) and how fast it damps out - together these set how far it overshoots and how many bounces show. */
const FLYOUT_SETTLE_HZ = 0.75;
const FLYOUT_SETTLE_DECAY = 3;
/** Fractions of the life spent fading in at the start and out at the end. */
const FLYOUT_FADE_IN = 0.14;
const FLYOUT_FADE_OUT = 0.16;

/**
 * The celebration a finished challenge plays: the screen-wide burst, then
 * its banner, drawn in this order. These are the original's own Effects/
 * puppets, and they carry the win/lose music and sting themselves, as
 * PlaySound tags on their Play clip - which is why nothing here names a
 * sound file.
 *
 * Both entries are the challenge versions, which are not the ones a live
 * game shows. `VictoryChallenge01` is the challenge burst (`Victory01` is
 * the match one), and `VictoryTextProgrammaticChallenge` is the banner
 * that says just "Victory!" - a match instead says "You are victorious",
 * which is what the pre-rendered VictoryTextEnglish01 texture spells out.
 * The banners type their line out from a Localizable.strings key rather
 * than being an image (see text-attachment.ts), so they are also the only
 * ones that would be right in another language.
 *
 * Losing has no challenge-specific banner in the data, so it uses the
 * programmatic one a match uses ("You have been defeated").
 */
const GAME_OVER_EFFECT_PUPPETS: Record<"victory" | "defeat", string[]> = {
  victory: [
    "Effects/VictoryChallenge01",
    "Effects/VictoryTextProgrammaticChallenge",
  ],
  defeat: ["Effects/Defeated01", "Effects/DefeatedTextProgrammatic"],
};

/**
 * The celebration an online match plays as it ends (GameController's
 * endMatch): the original's picks for a match (0x481f30, the same six
 * names in the iOS build from 0xd96be) - a won match's own burst, with
 * the challenge one's speed lines, stars and shockwave and none of its
 * lift, and the banner that types out VICTORY_EFFECT_MESSAGE ("You are
 * victorious"); a lost one's the same as a lost challenge's.
 */
const MATCH_OVER_EFFECT_PUPPETS: Record<"victory" | "defeat", string[]> = {
  victory: ["Effects/Victory01", "Effects/VictoryTextProgrammatic"],
  defeat: GAME_OVER_EFFECT_PUPPETS.defeat,
};

const REVIVE_BACK_ENTITY = "reviveBackEffect";
const REVIVE_FRONT_ENTITY = "reviveFrontEffect";

// A stomp's burst (Blam, dust, shockwave) and its thud, both named in the
// binary: the effect spawner FUN_00434d60 picks `Effects/CorpseStomp01` for
// every civ but two, and a separate callback plays the sound. The effect's
// clip has no PlaySound tag of its own.
const STOMP_EFFECT = "Effects/CorpseStomp01";
/**
 * The burst instead when the body's owner fields the orcs: the spawner
 * compares the owner's civ with the one it looks up by this name (0x51d698)
 * and picks `Civ/Orcs/Effects/CorpseStompBR01` (0x434e7b-0x434ea5).
 */
const ORCS = "orcs";
const ORC_STOMP_EFFECT = "Civ/Orcs/Effects/CorpseStompBR01";
/**
 * The burst instead, ahead of the orcs' check, when the stomp earns an
 * action point (rules' apForStomp - a TF2 unit on an enemy body): the
 * spawner makes the same checks as the stomp's own grant
 * (0x434dbb-0x434e06) and names it at 0x51d6a0. It carries a "+AP" of its
 * own.
 */
const AP_STOMP_EFFECT = "Civ/TF2/Effects/CorpseStompAP01";
/**
 * ...and a gem lighting up on the action-point wheel for the point, when
 * the stomper is the player's own (0x434e3a): FUN_00483a50 builds it (named
 * at 0x521d98) as a child of the wheel, on its centre, over the gems
 * (z 10). It's hidden until the stomp's delay, then plays its Play once
 * (1.04s, every part faded out by its end). It's turned AP_REGEN_STEP_DEG
 * x (1 + AP) degrees, the -72 at 0x52c5f0 less 72 (0x52c5f8) x AP, for the
 * AP as the visuals are built: the stomp's point already added, but not
 * yet the action's own price. The visuals run as soon as the action does
 * (FUN_00457720), and FUN_00444030 only takes the price off afterwards
 * (0x444223 for a move). That lands its gem on the regained point's slot.
 */
const AP_REGEN_EFFECT = "Civ/TF2/Effects/APRegen01";
const AP_REGEN_STEP_DEG = -72;
/** The one type the original gives a special entrance onto a body, by name (0x42da06). */
const WRAITH = "wraith";
/** What rises with it - a plain `.Puppet`, named in the binary at 0x51d29c. */
const WRAITH_SPAWN_EFFECT = "Effects/WraithSpawn01";
/**
 * The Wildwood's, the remake's own team (re/scripts/build_wildwood.py), all
 * plain `.Puppet`s: what a Sapling comes up with, and - twice its size - the
 * Elder Oak out of one; and what a Foxglove trading places with one goes in,
 * where the ninja has smoke (teleport-swap.ts), with its two sounds.
 */
const SPROUT_EFFECT = "Civ/Wildwood/Effects/Sprout";
const LEAF_SWIRL_EFFECT = "Civ/Wildwood/Effects/LeafSwirl";
const RISE_EFFECT_SCALE = 1.6;
const LEAF_SWIRL_SOUNDS = [
  "sound/JiangHu_Bamboo_Pickup.mp3",
  "sound/JiangHu_Bamboo_Drop.mp3",
];
/**
 * The Sunscour's, the remake's own too (re/scripts/build_sunscour.py): what a
 * wyrm comes up through, over the squares it hurts; and what a Kiterider
 * trading places with one goes in, with its two sounds.
 */
const ERUPT_EFFECT = "Civ/Sunscour/Effects/Erupt";
const SAND_SWIRL_EFFECT = "Civ/Sunscour/Effects/SandSwirl";
const SAND_SWIRL_SOUNDS = [
  "sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3",
  "sound/DWF_Teleport_Core.mp3",
];
/** How far into a turn's end the drums go off, and how long after that the wyrm's through and its hits land, in seconds. */
const ERUPT_SECONDS = 0.4;
const ERUPT_HIT_SECONDS = 0.45;
/** What a swap with one of a side's own (`<OnlyType>`) goes in, and its two sounds, by the type swapped with: the Foxglove's Sapling, the Kiterider's wyrm. */
const SWAP_LOOKS: Readonly<
  Record<string, { effect: string; sounds: readonly string[] }>
> = {
  "ww-sapling": { effect: LEAF_SWIRL_EFFECT, sounds: LEAF_SWIRL_SOUNDS },
  "sc-wyrm": { effect: SAND_SWIRL_EFFECT, sounds: SAND_SWIRL_SOUNDS },
};
/** The look of a swap with `onlyType`, or null for a ninja's, which can be with anyone and goes in smoke. */
const swapLook = (onlyType: string | null | undefined) =>
  onlyType ? (SWAP_LOOKS[onlyType] ?? SWAP_LOOKS["ww-sapling"]!) : null;
/** How far into a turn's end the Wildwood's healing shows, and then its Saplings come up, in seconds: once the bodies they grow from are fading. */
const REGROWTH_SECONDS = 0.1;
const SPROUT_SECONDS = 0.35;
/**
 * The "+AP" that rises over a unit whose deploy cost nothing (the TF2
 * scout's `<DeployCost>0`): a plain `.Puppet` named in the binary at
 * 0x51d2b4. The Deploy visuals spawn it for any type with DeployCost 0,
 * after its entrance clip and by the same call as WRAITH_SPAWN_EFFECT:
 * in front of the unit, at once (FUN_0042d720, 0x42db2c-0x42db71).
 */
const AP_SPAWN_EFFECT = "Civ/TF2/Effects/APSpawn01";
/** The one power the CastPower visuals give an effect of their own, by name (0x51d344). */
const TYPHOON = "typhoon";
/**
 * Its sweep: a plain `.Puppet` (a 1.2s Play, no sound) named in the binary
 * at 0x51d57c - the typhoon's `<DeployEffect>` is commented out of the
 * data. FUN_00433980 spawns it in the cast's column on row 0, at once
 * (0x430822).
 */
const TYPHOON_EFFECT = "Civ/Orcs/Effects/Typhoon01";
/**
 * A move from one Teleporter square to another. The Move case of
 * FUN_0042d720 checks the two squares, not the distance (0x42dcf7-0x42dd3b),
 * and hands such a move to FUN_00431670 instead of the walk. That runs a
 * sequence on the unit's node:
 * - a 0.2s CCScaleTo to 1, which only waits;
 * - a 0.1s CCFadeOut;
 * - 0.001s CCMoveTos off the board and onto the far square;
 * - a 0.001s CCFadeIn;
 * - its Deploy clip (anim type 6);
 * - a 0.4s CCDelayTime (TELEPORTER_DONE_SECONDS), then the "done" call that
 *   finishes the move.
 * It also spawns Effects/Teleport01 (named at 0x51d454) at once on both
 * squares, TELEPORT_EFFECT_DROP_POINTS below each square's centre (board
 * vtable 0x38, 0x52c268) and in front of the unit (its z + 10). It writes
 * its delay, 0, back as the move's time (0x431943), so what the Move case
 * times to the walk - the stomp, the crystals, the auras - happens at once.
 */
const TELEPORTER_SCHEDULE: TeleportSchedule = {
  vanish: 0.2,
  fade: 0.1,
  arrive: 0.2 + 0.1 + 0.001 + 0.001 + 0.001,
};
const TELEPORTER_DONE_SECONDS = 0.4;
const TELEPORT_EFFECT = "Effects/Teleport01";
const TELEPORT_EFFECT_DROP_POINTS = 12;
/** The witch's corpse explosion, on the body: plain `.Puppet`s named in the binary at 0x51d2fc, and 0x51d2d0 for a big attack (0x42efae). */
const WITCH_CORPSE_EXPLOSION = "Civ/Orcs/Effects/WitchCorpseExplosion01";
const WITCH_CORPSE_EXPLOSION_BIG = "Civ/Orcs/Effects/WitchCorpseExplosionBig01";
/**
 * The pop every entrance (Deploy, and a wraith's Birth out of a body) gets:
 * the original's entrance handler (FUN_00449820's Place/Deploy/Birth case,
 * 0x449a83) sets the unit's node to this scale (0x449aa2, 0x52c288) and,
 * alongside the clip, scales it back to 1 over DEPLOY_POP_SECONDS
 * (CCScaleTo, 0x449bc2), linearly, about the unit's position.
 */
const DEPLOY_POP_SCALE = 1.2;
/** See DEPLOY_POP_SCALE (0x519e90). */
const DEPLOY_POP_SECONDS = 0.1;
/**
 * What a crystal blows apart in as it's knocked out - a plain `.Puppet`,
 * spawned by the original's crystal-hit visuals (FUN_00432490 at 0x4329f2)
 * in front of it, from the hit's own time.
 */
const CRYSTAL_DESTRUCTION_EFFECT = "Effects/CrystalDestruction01";
/**
 * The number a Shaolin combo shows at the unit it struck: for a hit that's
 * the n-th of its combo, n from COMBO_NUMBERS.min to .max, the plain
 * `.Puppet` `Civ/Shaolin/Effects/Combo0<n>` - its number over a flash of
 * slashes. The attack visuals spawn it for each hit at that hit's own time
 * (FUN_00435630, called from FUN_0042d720 at 0x42edbe), at the unit's
 * position, z 2000; it streams n onto the string at 0x51d730. The
 * Effects folder also has a ComboKO puppet, but nothing in the binary
 * names it.
 */
const comboEffect = (n: number) => `Civ/Shaolin/Effects/Combo0${n}`;
/** The combo steps FUN_00435630 shows a number for (`n - 2 <= 5`, unsigned, 0x4356c2). */
const COMBO_NUMBERS = { min: 2, max: 7 };
/**
 * What an attacker's sequence runs before its attack clip, in game seconds
 * - the reaction player's attack case (FUN_00449820 at 0x44a019): a 0.05s
 * CCScaleTo (0x52c1c8), then a 0.01s turn to face its target
 * (FUN_00449720's CCScaleTo, 0x519ee4).
 */
const ATTACK_LEAD_IN_SECONDS = 0.05 + 0.01;
/**
 * And after it: a 0.01s turn back, then a CCDelayTime of 0.01s
 * (0x519ee4), or 0.4s (0x51f070) for an attacker with `arcingKnockback`.
 * Only then does its CCCallFuncND (0x4367f0) tell the game the attacker is
 * done, which finishes the action - see #actionEndsMs.
 */
const ATTACK_FOLLOW_THROUGH_SECONDS = 0.01 + 0.01;
const ARCING_ATTACK_FOLLOW_THROUGH_SECONDS = 0.01 + 0.4;
/**
 * And after an Ability clip played in an attack's place (a raise): the
 * reaction player's Ability case (0x44aa27) runs the same lead-in, then
 * the clip, a 0.01s turn back, and the CCDelayTime its prologue made -
 * 0, unless a Game flag (its vtable 0x38, not traced) makes it 0.2s - before
 * its "done" call.
 */
const ABILITY_FOLLOW_THROUGH_SECONDS = 0.01;
/**
 * How long a cast power's action takes to finish, in game seconds: the
 * cast case of FUN_0042d720 runs CCDelayTime(2.0) then the same "done"
 * call on the cast's own tile (0x4301a8), however its hits land.
 */
const CAST_ACTION_SECONDS = 2;

const STOMP_SOUND = "sound/KO_Player_Stomp.mp3";
/**
 * How long a unit leaving the board for good (a stomped body, or a
 * `<DiesOnKnockOut/>` unit as it's knocked out) takes to fade out,
 * linearly, while its Death clip plays. The anim player's Death case
 * (0044a90c, anim type 21) runs a `CCFadeOut` of the float at 0x51f190,
 * 0.5, on the unit's node, from the moment it's stomped or hit.
 */
const DEATH_FADE_SECONDS = 0.5;

/**
 * How long a power's `<DeployEffect>` VFX stays on screen when its puppet
 * has no "Play" one-shot clip of its own to time it by (an effect built
 * from a plain looping Idle, or one that failed to load a Play clip) - see
 * render()'s #castEffects sampling. Picked visually, not reverse-engineered.
 */
const CAST_EFFECT_FALLBACK_SECONDS = 1;

/**
 * hp/maxHp at or below which a live unit's rest pose switches from plain
 * `Idle` to `IdleWeak` (see #standingPose). From the anim resolver
 * FUN_004492a0's Idle case, which asks FUN_0044e610 whether the unit is
 * weak: its hp fraction at or under 0.5 (0x51f190), and IdleFull at 1 or
 * more - see re/README.md "Hit reactions and big attacks".
 */
const IDLE_WEAK_HP_FRACTION = 0.5;
/**
 * The same threshold for an `<Inanimate/>` unit (a crystal, the TF2
 * buildings, the bamboo) or a puzzle unit placed with
 * `victoryHealthPool="true"` (see #victoryPoolUnitIds): 0.25 (0x52c1cc).
 */
const INANIMATE_IDLE_WEAK_HP_FRACTION = 0.25;

/**
 * The status a knocked-out unit carries. Rendered through the same
 * data-driven Aura path as buff visuals (settings.xml's
 * `<Aura type="KnockedOut"><Effect>Effects/KO01</Effect>`, loaded into
 * #auraPuppets) - it's just the one aura that comes from a rules flag
 * (`unit.knockedOut`) instead of an entry in `unit.buffs`. Its "Idle"
 * clip is the four independently-orbiting BoneStar1..4 bones plus a
 * BoneMain halo; loadAnimatedPuppet()/poseAt() handle it like any other
 * puppet, no special-casing needed.
 */
const KO_AURA = "KnockedOut";
/** The aura on a unit its neighbours' Resonance is adding to (the Shardbound's team bonus) - see #updateResonating. */
const RESONANCE_AURA = "Resonance";

/**
 * The `<Aura type="PremiumSquare...">` name for the coloured ring a unit
 * shows while standing on each kind of premium square (settings.xml's own
 * aura table, ZOrder 1000 - drawn over the sprite's feet). Keyed by the
 * puzzle-XML tile type lowercased. Types with no entry (teleporter,
 * sendtrain, victorydamagesubtract) just show no ring.
 */
const PREMIUM_SQUARE_AURA: Record<string, string> = {
  power: "PremiumSquarePower",
  defense: "PremiumSquareDefense",
  resist: "PremiumSquareResist",
  speed: "PremiumSquareSpeed",
  victorydamageadd: "PremiumSquareVictoryDamageAdd",
  crystalspikes: "PremiumSquareCrystalSpikes",
};

/**
 * The crystal debuff: the flames every crystal shows while the other side
 * has units on Assault Boost squares - a puppet behind the crystal and one
 * in front of it. Named in the binary, not the data: the original's
 * puppet builder (FUN_0043e260, 0x43ea3c/0x43eb1d) adds both to any
 * crystal, at ZOrder 10 and -10. See re/README.md "The crystal debuff".
 */
const CRYSTAL_DEBUFF_FRONT = "Effects/CrystalDebuffFront01";
const CRYSTAL_DEBUFF_BACK = "Effects/CrystalDebuff01";
const CRYSTAL_DEBUFF_FRONT_Z = 10;
const CRYSTAL_DEBUFF_BACK_Z = -10;

/** How long after an equip the crystal debuff changes (0x52c1cc, FUN_0042d720 at 0x42ffcd). */
const CRYSTAL_DEBUFF_EQUIP_SECONDS = 0.25;
/** How long after a cast the crystal debuff changes (0x51d360, FUN_0042d720 at 0x4309c0). */
const CRYSTAL_DEBUFF_CAST_SECONDS = 0.7;

/**
 * What one crystal's debuff effect is playing: from `startMs`, the
 * one-shot `clip` (none to go straight to the loop), then `loop` over and
 * over - or, with no `loop`, nothing once the clip ends (the effect hides).
 */
interface CrystalDebuffShow {
  startMs: number;
  clip: AnimName | null;
  loop: AnimName | null;
}

/**
 * One crystal's debuff, as the original's FUN_0043f850 leaves it. `level`
 * is the level it was last set to (the view's `+0xb4`), whether or not
 * that changed what shows. `show` is what plays, null while hidden. Until
 * `show` starts, `held` is the pose the change before it stopped on - the
 * original stops every action on both puppets as it schedules a change -
 * or null if nothing was showing.
 */
interface CrystalDebuff {
  level: number;
  show: CrystalDebuffShow | null;
  held: { clip: AnimName; t: number } | null;
}

/**
 * The clip and time `debuff` shows on `puppet` at `animMs`, or null when
 * nothing shows.
 */
function crystalDebuffPose(
  debuff: CrystalDebuff,
  puppet: AnimatedPuppet,
  animMs: number,
): { clip: AnimName; t: number } | null {
  const { show } = debuff;
  if (!show) return null;
  let t = (animMs - show.startMs) / 1000;
  if (t < 0) return debuff.held;
  if (show.clip) {
    const dur = clipDuration(puppet, show.clip);
    if (t < dur) return { clip: show.clip, t };
    t -= dur;
  }
  if (!show.loop) return null;
  const loopDur = clipDuration(puppet, show.loop);
  return { clip: show.loop, t: loopDur > 0 ? t % loopDur : 0 };
}

/**
 * A counted aura on one unit (AuraInfo.maxCount - the Shaolin's combo
 * wisps): how many copies show, how many showed before its last change,
 * and when that change came - null for none since it was first seen.
 * `leaving` is the pose each copy that went was stopped on, for an aura
 * with no Death clip to fade out. `exitT` is how far through its exit it
 * had got last frame, for the sounds on that clip. `frozenMs` is when a
 * change still to land stopped it: the original schedules a change at the
 * action's start and stops every node of that slot there (0x43d970), so it
 * holds still until the change comes.
 */
interface CountedAura {
  count: number;
  from: number;
  changedMs: number | null;
  leaving: PuppetPose[];
  exitT?: number;
  frozenMs?: number;
}

/** How long an aura with no Death clip takes to fade away (0x51f190, 0x43dbb9). */
const AURA_FADE_SECONDS = 0.5;

/**
 * The auras FUN_00435120 hides at once rather than at the action's own
 * delay (types 0, 8 and 26): a spent scroll, meat or combo potion's glow
 * goes as the action starts.
 */
const AURAS_GONE_AT_ONCE = new Set(["Power", "PowerSmall", "ComboPotionAura"]);

/** The auras FUN_0043d920 squashes as they come and go (types 0 and 26, 0x43d98c, 0x43dbd3). */
const SQUASHED_AURAS = new Set(["Power", "ComboPotionAura"]);

/** How `aura`'s node is scaled at `animMs`, if it is: an entrance from 0.5 x 2 back to normal over 0.15s (0x43d995), an exit out to 0.3 x 3 over 0.2s (0x43dbf9). */
function auraSquash(
  aura: CountedAura,
  animMs: number,
): { x: number; y: number } | undefined {
  if (aura.changedMs === null) return undefined;
  const since = (animMs - aura.changedMs) / 1000;
  if (aura.count < aura.from) {
    const done = Math.min(since / 0.2, 1);
    return { x: 1 - 0.7 * done, y: 1 + 2 * done };
  }
  if (aura.count > aura.from && since < 0.15) {
    const done = since / 0.15;
    return { x: 0.5 + 0.5 * done, y: 2 - done };
  }
  return undefined;
}

/** How long a clip action's cross-fade into the clip it hands over to takes (0x519e40, FUN_00497bb0). */
const NEXT_CLIP_BLEND_SECONDS = 0.15;

/**
 * Every copy `aura` shows on `puppet` at `animMs`, as the original's
 * FUN_0043d920 keeps them: one node per buff, each running the same
 * one-wisp puppet `i / count` of the way round its Idle loop, so they
 * circle evenly spaced. When the count changes, every copy still shown
 * plays Play from its start (0x43da29), then crosses into its Idle at
 * that phase over 0.15s (the clip action's hand-over, 0x497bb0); every
 * copy no longer shown plays Death from its start and goes (0x43db8c), or
 * fades out from where it stopped if its puppet has no Death (0x43dbb9).
 * First seen - a board opening, an undo - each just loops its Idle at its
 * phase, the original's unanimated path (0x43dab4).
 */
function countedAuraPoses(
  aura: CountedAura,
  puppet: AnimatedPuppet,
  animMs: number,
): PuppetPose[] {
  const idleDur = clipDuration(puppet, "Idle");
  const loop = (t: number) => (idleDur > 0 ? t % idleDur : 0);
  const since =
    aura.changedMs === null ? null : (animMs - aura.changedMs) / 1000;
  const poses: PuppetPose[] = [];
  for (let i = 0; i < aura.count; i++) {
    const phase = (i / aura.count) * idleDur;
    if (since === null) {
      poses.push(poseAt(puppet, "Idle", loop(animMs / 1000 + phase)));
      continue;
    }
    const playDur = clipDuration(puppet, "Play");
    if (since < playDur) {
      poses.push(poseAt(puppet, "Play", since));
      continue;
    }
    const idleT = since - playDur;
    const blend: ClipBlend | null =
      idleT < NEXT_CLIP_BLEND_SECONDS
        ? {
            name: "Play",
            t: playDur,
            weight: 1 - idleT / NEXT_CLIP_BLEND_SECONDS,
          }
        : null;
    poses.push(
      poseAt(
        puppet,
        "Idle",
        loop(phase + idleT),
        undefined,
        null,
        undefined,
        blend,
      ),
    );
  }
  if (since === null) return poses;
  const deathDur = clipDuration(puppet, "Death");
  if (deathDur > 0) {
    if (since < deathDur) {
      for (let i = aura.count; i < aura.from; i++) {
        poses.push(poseAt(puppet, "Death", since));
      }
    }
  } else if (since < AURA_FADE_SECONDS) {
    const opacity = 1 - since / AURA_FADE_SECONDS;
    for (const pose of aura.leaving) {
      poses.push(pose.map((p) => ({ ...p, alpha: p.alpha * opacity })));
    }
  }
  return poses;
}

/** Every real `<EquipAnim>` value database.xml uses (see puppet-loader.ts's AnimName) - narrows a powerup's `equipAnim: string | null` before it's played, rather than trusting the XML's string blindly. */
const EQUIP_ANIM_NAMES = new Set<string>([
  "UpgradeWeapon",
  "UpgradeArmor",
  "UpgradeTrinket",
  "UpgradeScroll",
  "Ability",
  "DamagedUpgrade",
  "GainBloodRage",
  "Taunt",
]);

function isEquipAnimName(name: string): name is AnimName {
  return EQUIP_ANIM_NAMES.has(name);
}

/** Every real `<AttackInfo meleeAnim="...">`/`rangedAnim="..."` value database.xml uses (see puppet-loader.ts's AnimName) - narrows `AttackSpec.meleeAnim`/`rangedAnim: string | undefined` before it's played, rather than trusting the XML's string blindly. */
const ATTACK_ANIM_NAMES = new Set<string>([
  "Attack",
  "AttackMelee",
  "AttackThrow",
]);

function isAttackAnimName(name: string): name is AnimName {
  return ATTACK_ANIM_NAMES.has(name);
}

/** The door's own sound, played when a tile is swapped through it (the binary names this one for the tile chest). */
const DOOR_SWAP_SOUND = "sound/UI_Game_Chest_Tap.mp3";
/** A tile leaving the door on its way to the rack, and landing there - the original ships a set of each, one picked at random per tile so a handful thrown together doesn't sound like one noise repeated. */
const TILE_THROW_SOUNDS = [
  "sound/Game_Tile_Throw_To_Rack.mp3",
  "sound/Game_Tile_Throw_To_Rack_2.mp3",
  "sound/Game_Tile_Throw_To_Rack_3.mp3",
];
const TILE_LAND_SOUNDS = [
  "sound/Game_Tile_Land_InRack.mp3",
  "sound/Game_Tile_Land_InRack_2.mp3",
  "sound/Game_Tile_Land_InRack_3.mp3",
];
/** The action-point wheel's press - see activateApWheel. */
const AP_WHEEL_SOUND = "sound/Generic_Push_Button.mp3";
/** The board's background music while the game is on - see #syncBoardMusic. */
const FIELD_LOOP_SOUND = "sound/Amb_Field_LP.mp3";
/** The loop that plays while a unit is selected, deciding where to move or what to attack - see #syncBoardMusic. */
const PONDER_LOOP_SOUND = "sound/Game_Ponder_LP.mp3";
/** How long the ponder loop takes to fade in from silence, and to fade out (re/README.md "iOS board music"). */
const PONDER_FADE_IN_SECONDS = 1;
const PONDER_FADE_OUT_SECONDS = 0.5;
/** The sounds the board itself makes, whatever's on it - preloaded with the rest, see #preloadSounds. */
const BOARD_SOUNDS = [
  STOMP_SOUND,
  DOOR_SWAP_SOUND,
  ...TILE_THROW_SOUNDS,
  ...TILE_LAND_SOUNDS,
  AP_WHEEL_SOUND,
  VANISH_SOUND,
  REAPPEAR_SOUND,
  FIELD_LOOP_SOUND,
  PONDER_LOOP_SOUND,
  BIO_CLOSE_SOUND,
];
/** A piece a unit bio can show for - see GameController's #bioPieceAt. */
interface BioPiece {
  /** Tells it from every other piece: a rack slot's, or a unit's. */
  key: string;
  typeName: string;
  /** The unit, on the board; a rack tile has none. */
  unit: Unit | null;
  /** Its node's position, in canvas pixels: the tile centre, or the rack slot. */
  at: { x: number; y: number };
}
/**
 * Seconds after a power is cast that its hit lands on a unit standing in
 * column `unitX` - when that unit's health bar drains, its number pops and
 * it reacts. The original's CastPower visuals (FUN_0042d720's action type 8,
 * 004302a0-004303ae) time each hit by the power's name: the typhoon's
 * sweep reaches a unit 0.3s in plus 0.06s per column from the cast tile;
 * the dragon's breath 0.9s in less 0.25s per column (never below 0), plus
 * 0.3s in the cast's own column; every other power - inferno, shatter, ... -
 * 0.7s in, as its effect's burst goes off (inferno's switches on at 0.75s).
 * The train hazard has its own, by row - see trainHitDelay. A unit the cast
 * heals rather than damages reacts at 1.0s instead - see #castPower's
 * CAST_HEAL_SECONDS.
 */
function castHitDelay(powerName: string, castX: number, unitX: number): number {
  const dx = Math.abs(unitX - castX);
  if (powerName === TYPHOON) return 0.3 + 0.06 * dx;
  if (powerName === "dragon") {
    return Math.max(0, 0.9 - 0.25 * dx) + (dx === 0 ? 0.3 : 0);
  }
  return 0.7;
}

/** The type a SendTrain square sends (rules' GameState.trainHazard): database.xml's, by this very name (0x51d34c). */
const TRAIN_HAZARD = "TrainHazard";
/** How long a train takes from where it sets off to where it ends (its CCMoveTo, 0x519edc in FUN_00435980) - its record is done as it gets there. */
const TRAIN_SECONDS = 1.5;
/**
 * How far down the screen a train carries a unit it takes off the board,
 * in cocos points, and over how long: the original's CCMoveBy(1.0, (0,
 * -500)) on its node (FUN_0042d720 at 0x43046b, 0x52c66c). Off the bottom
 * of the board from any row, after which it's no longer drawn.
 */
const TRAIN_DRAG_POINTS = 500;
const TRAIN_DRAG_SECONDS = 1;
/** A SendTrain square's switch is built white (0x519e70, handed to FUN_0049a710 at 0x4764e7), so its _Color mask shows as it is. */
const SWITCH_COLOR: PlayerColor = { name: "white", r: 255, g: 255, b: 255 };

/**
 * Seconds after a train sets off that it reaches a unit standing on row
 * `y`: when that unit's health bar drains, its number pops and it reacts,
 * or is carried off. The CastPower visuals' TrainHazard case (FUN_0042d720
 * at 0x430302) gives each record 0.8 + 0.1 x (the cast's row - the
 * unit's), so row 4, where the train comes in, at 0.6s, and row 0 at 1.0s.
 */
function trainHitDelay(y: number): number {
  return 0.8 + 0.1 * (TRAIN_ROW - y);
}

/** Whether `tile` is a SendTrain square - its type in any case, as the puzzles spell it. */
function isSendTrain(tile: { type: string }): boolean {
  return tile.type.toLowerCase() === SEND_TRAIN;
}

/** One of `options` at random - the throw/land sound sets, so repeats don't sound mechanical, or a loser's Defeated variant. */
function pickOne<T>(options: readonly T[], rng: Rng): T {
  return options[
    Math.min(Math.floor(rng() * options.length), options.length - 1)
  ] as T;
}

/**
 * Watches a running board from outside, for the challenge tests (see
 * challenge-tests/): nothing in the app itself sets one.
 */
export interface BoardObserver {
  /**
   * Called every frame for every unit drawn, with the clip it shows and
   * how far into it (seconds). `startMs` is when that clip started, on the
   * animation clock `animMs` is read from (the one KO slow motion slows) -
   * undefined for a rest loop, which has no start of its own. `puppet` is
   * the one the unit is drawn with, for its clips' tags and lengths.
   */
  unitClip?(
    unit: Unit,
    clip: { name: AnimName; localT: number; startMs?: number },
    animMs: number,
    puppet: AnimatedPuppet,
  ): void;
}

/**
 * The board as an online game's turn leaves it - GameController's
 * endTurnToSend - and as a later turn's loadBoard puts it back. Its units
 * keep the sides they're on (0 home, on the left; 1 away, on the right).
 */
export interface SavedBoard {
  units: SavedUnit[];
  ap: number;
  koCount: number;
  koCountByType: Record<string, number>;
  stompCount: number;
  gameOver: GameState["gameOver"];
  /** The ids of the units in each side's victory pool (#victoryPoolUnitIds). */
  victoryPool: number[];
  /** Each side's units waiting in its dock, by slot (#dockUnits), by side. */
  dockUnits: Record<number, [number, SavedUnit][]>;
}

/**
 * A unit as a saved board keeps it: all but its type's stats, which are
 * database.xml's for its typeName and never change in play (a powerup's
 * effect is in its buffs, its HP and max HP), and which are most of what a
 * unit weighs - the server keeps every game's board, and the database's
 * free plan counts every byte sent to and from it. Its buffs are kept by
 * name (SavedBuff). The board's put down with both looked up again
 * (#putBoard).
 */
export type SavedUnit = Omit<Unit, "stats" | "buffs"> & { buffs: SavedBuff[] };

/**
 * A buff as a saved board keeps it: the name of its database.xml entity,
 * not the whole of it. Put back down, it's that entity's one buff again
 * (#powerups), the very one a link or Bloodrage is checked against.
 */
export interface SavedBuff {
  name: string;
  sourceUnitId: number;
}

/** A board square, [x, y]. */
export type Square = [number, number];

/**
 * One thing a turn did, as an online game's turn sends it (endTurnToSend's
 * actions), in the order done, for the other player's game to play back -
 * the original keeps each turn's actions for its replay the same way
 * (Game+0x50, played back by Game's vtable +0x28). A unit is named by the
 * square it stood on, not its id: each game numbers the units deployed
 * during the turn itself. A swap names the slot, not the tile: what went
 * back through the door stays the player's own.
 */
export type TurnAction =
  | { kind: "move"; from: Square; to: Square }
  | { kind: "attack" | "heal" | "allyAbility"; from: Square; at: Square }
  | { kind: "deploy"; slot: number; tile: string; at: Square }
  | { kind: "swap"; slot: number };

/** An online game's last turn, to play back - see GameController.prepareReplay. */
export interface LastTurn {
  /** Whose turn it was: their side. */
  seat: number;
  /** The board as it began - null on the game's first, which began on the fresh board. */
  start: SavedBoard | null;
  /** What it did, in order. */
  actions: TurnAction[];
  /** The board as it left it. */
  board: SavedBoard;
}

/**
 * The tiles a turn put back into the chest through the door: what `chest`
 * holds now beyond what the server `dealt` it, each as often as it was put
 * back.
 */
export function returnedTiles(
  dealt: readonly string[],
  chest: readonly string[],
): string[] {
  const left = [...dealt];
  return chest.filter((tile) => {
    const at = left.indexOf(tile);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
}

/** How long each half of Submit's glow pulse takes: 0.5 s (the 0.5 at 0x51f190, 0x481444). */
export const SUBMIT_GLOW_HALF_SECONDS = 0.5;
/** How faint the glow fades to: 127 of 255 (0x48144f). */
export const SUBMIT_GLOW_LOW = 127 / 255;

/**
 * The glow's opacity `ms` into its pulse: from full down to half over the
 * first half-second, back up over the next, and round again.
 */
export function submitGlowAlpha(ms: number): number {
  const half = SUBMIT_GLOW_HALF_SECONDS * 1000;
  const t = (ms % (2 * half)) / half;
  const fade = t <= 1 ? t : 2 - t;
  return 1 - (1 - SUBMIT_GLOW_LOW) * fade;
}

/** How long Rematch's glow waits before it shows: 3 s (the 3.0 at 0x52c218, 0x481539; 0xd939c). */
export const REMATCH_GLOW_DELAY_SECONDS = 3;
/** How long it then takes to fade in, from nothing to full: 1 s (0x48151e; 0xd93e2). */
export const REMATCH_GLOW_FADE_IN_SECONDS = 1;
/** How long each half of its pulse takes after that: 0.8 s (the 0.8 at 0x52c274, 0x4814e4; 0xd94a0). */
export const REMATCH_GLOW_HALF_SECONDS = 0.8;
/** How faint the pulse fades to: 127 of 255 (0x481506; 0xd9404). */
export const REMATCH_GLOW_LOW = 127 / 255;

/**
 * The glow's opacity `ms` after Rematch came up: nothing for 3 s, up to
 * full over the next second, then down to half and back, 0.8 s each way,
 * round and round (0x4814b0: from opacity 0, Sequence(Delay(3), Show,
 * FadeTo(1, 255), Repeat(Sequence(FadeTo(0.8, 127), FadeTo(0.8, 255)),
 * 100000)) - a repeat that outlasts any game).
 */
export function rematchGlowAlpha(ms: number): number {
  const delay = REMATCH_GLOW_DELAY_SECONDS * 1000;
  const fadeIn = REMATCH_GLOW_FADE_IN_SECONDS * 1000;
  if (ms < delay) return 0;
  if (ms < delay + fadeIn) return (ms - delay) / fadeIn;
  const half = REMATCH_GLOW_HALF_SECONDS * 1000;
  const t = ((ms - delay - fadeIn) % (2 * half)) / half;
  const fade = t <= 1 ? t : 2 - t;
  return 1 - (1 - REMATCH_GLOW_LOW) * fade;
}

/**
 * Owns the running game: state, rendering, and the puzzle script engine.
 * Every player-visible action (clicking a tile, hitting undo) is one
 * named method here, so main.ts only has to wire DOM events to these -
 * it doesn't need to know how moving or attacking actually works.
 *
 * `this.game` is a plain @heroacademy/rules GameState - the same shape
 * `ai/`/`server/` will use once they exist. Deliberately NOT used here:
 * rules/moves.ts's generateMoves/applyMove, which model a symmetric
 * two-player turn (AP hits 0 -> switch active player). This prototype has
 * no opponent that acts - the "enemy" units are static puzzle obstacles -
 * so running out of AP should trigger the puzzle's onAPRemaining hint, not
 * silently hand a turn to a player who never moves. Selection, move-range/
 * attack-target highlighting, and undo history are UI-only concerns and
 * stay client-side fields, same as before this file used the rules engine.
 */
export class GameController {
  game: GameState;
  renderer: Renderer;
  ui: DomUI;
  challengeId: string;
  engine: PuzzleEngine;
  selectedUnit: Unit | null = null;
  /** "x,y" keys the selected unit can move to */
  moveRange: Set<string> = new Set();
  attackTargets: Unit[] = [];
  /** Units in range but not attackable - see computeBlockedTargets(). */
  blockedTargets: Unit[] = [];
  /** Allies the selected healer could heal or revive right now - includes knocked-out units, which unitAt() doesn't see, so click-matching goes by tile (see handleTileClick). */
  healTargets: Unit[] = [];
  /** Allies the selected unit's ally ability reaches right now - for the ninja, every standing ally on the board but a crystal (see rules' computeAllyAbilityTargets). */
  allyAbilityTargets: Unit[] = [];
  /** "x,y" keys of deploy-zone tiles a readied hand tile can be placed on right now (empty ones) - empty unless #selectedHandIndex is set. */
  deployTargets: Set<string> = new Set();
  /** full GameState + hand snapshots for undo (hand lives on this controller, not in GameState, so it's snapshotted alongside, with its respawned units - see #dockUnits). */
  history: HistoryEntry[] = [];
  /** Puppet + clips per unit type name, populated asynchronously by start(). */
  #animatedPuppets: Map<string, AnimatedPuppet> = new Map();
  #puppetPaths: Map<string, string>;
  #puppetUpgrades: Map<string, string[]>;
  /** database.xml `<AnchorPoint>`s by type name - see #artOffset(). */
  #anchorPoints: Map<string, { x: number; y: number }>;
  /** A type's `<Upgrade>` puppets in tier order, loaded by start() for the types that can climb them - see #unitPuppet(). */
  #upgradePuppets: Map<string, AnimatedPuppet[]> = new Map();
  /**
   * Per unit id: the upgrade tier it keeps showing until `atMs`, for a
   * wraith whose rules state has already climbed a tier. The original only
   * swaps the puppet once its Consume clip has finished (a CCCallFuncND
   * after it in one CCSequence, FUN_0042d720 at 0x42e3dd) - see #attack().
   * Likewise for a unit an action enraged or calmed, until that action
   * finishes (#showBloodrage), and for a crouched sniper an action makes
   * stand up: `atMs` is Infinity while the action is being worked out,
   * then when it gets up (#finishAction).
   */
  #tierSwaps: Map<
    number,
    {
      tier: number;
      atMs: number;
      /** The puppet it then cross-fades out of (see #changeLook). With none, it just changes. */
      from?: AnimatedPuppet;
    }
  > = new Map();
  /**
   * Per unit id: a TF2 sniper on its way down into its crouch - when it
   * starts to kneel, when it's down and takes its crouched look, and the
   * standing puppet it kneels on; `kneeling` once a frame has shown it
   * start. Gone once it's down. See #kneel.
   */
  #crouches: Map<
    number,
    {
      kneelMs: number;
      downMs: number;
      from: AnimatedPuppet;
      kneeling: boolean;
    }
  > = new Map();
  /** #animMs when the latest action is done, whatever kind it was, its trains and all - see #finishAction. */
  #actionDoneMs = 0;
  /** settings.xml's `<Aura>` table (effect puppet + z-order + offset per status). */
  #auras: Map<string, AuraInfo>;
  /** Loaded aura effect puppet per aura type ("KnockedOut", "Weaken", ...) - shared across every unit carrying that status, populated by start(). */
  #auraPuppets: Map<string, AnimatedPuppet> = new Map();
  /** This puzzle's `<board><Art>` file (see types.ts's BoardArt), if it has one - read once in the constructor, loaded asynchronously by start(). */
  #boardArtFile: string | null;
  /** The human player's dock/hand tile types, in order (see PuzzleData.hand) - render.ts draws the first few onto the dock. Their puppets load alongside the board units' in #loadPuppets(). */
  #hand: Rack;
  /**
   * The units the TF2 respawn token sent back to the dock, by the slot
   * their tile is in. The original moves the entity itself into the dock
   * (rules' respawnCast), so it comes back as itself when it's deployed
   * again: its bonus max HP, the HP the respawn left it on, its consumed
   * souls (see #deploy). A slot's entry goes with its tile.
   */
  #dockUnits = new Map<number, Unit>();
  /** When each respawned tile started its Revived clip in the dock, by slot - see render()'s hand poses. */
  #dockRevivals = new Map<number, number>();
  /** database.xml stats by type name - kept so render() can tell a hand tile's `<Type>` (unit vs. gear/buff), which changes how it's anchored on the dock, and so #deploy() can build the unit. */
  #database: Map<string, UnitStats>;
  /** database.xml `<Type>gear/buff/power</Type>` entities by name - what deploying a non-unit dock tile actually does (see PowerupInfo). Absent from this map = a plain unit, deployed the old way. */
  #powerups: Map<string, PowerupInfo>;
  /**
   * Units the puzzle placed with `victoryHealthPool="true"`. The original
   * adds each to its player's list at puzzle setup (FUN_00477630), and
   * FUN_0044eae0's membership check gives it the Inanimate IdleWeak
   * threshold - see INANIMATE_IDLE_WEAK_HP_FRACTION.
   */
  #victoryPoolUnitIds = new Set<number>();
  /**
   * Per player: the max HP of every unit the puzzle placed in its victory
   * pool. A crystal that leaves the board still counts: the original's stays
   * in its player's list and in the entity table, gone (state 10), and
   * FUN_00488330 adds up max HP whatever the state. Taken from the puzzle
   * rather than a saved board, which has only the units still on it.
   */
  #victoryPoolMaxHp: [number, number] = [0, 0];
  /** A plain unit's own `<SelectSound>`/`<PickUpSound>`/`<DeploySound>` by type name - see UnitSounds. A gear/buff/power's equivalents live on its `#powerups` entry instead. */
  #unitSounds: Map<string, UnitSounds>;
  /** Loaded effect puppet per distinct `<DeployEffect>` path a power in this puzzle's hand can spawn - populated lazily by #deploy() the first time each one is actually cast. */
  #castEffectPuppets: Map<string, AnimatedPuppet> = new Map();
  /** In-flight one-shot VFX puppets with no owning unit (a power's `<DeployEffect>` at its impact tile) - advanced/pruned each render(), see #castEffects() and render.ts's CastEffectDraw. */
  #castEffects: ActiveCastEffect[] = [];
  /** The stomp's gems on the action-point wheel - see #showApRegen. */
  #apRegens: {
    puppet: AnimatedPuppet;
    startMs: number;
    rotationDeg: number;
  }[] = [];
  /** The trains sent and still running or yet to set off, each from when it does - see #sendTrains and render.ts's TrainDraw. `lastT` is how far into its Play its sound cues have been played: none yet while undefined. */
  #trainRuns: {
    startMs: number;
    column: number;
    owner: number;
    lastT?: number;
  }[] = [];
  /** When each SendTrain square's switch ("x,y") last started its Play - see #sendTrains. */
  #switchPlays = new Map<string, number>();
  /**
   * Units a train took off the board, still drawn: as they were until the
   * train sets off (`frozenMs`), then frozen in that pose, carried
   * TRAIN_DRAG_POINTS down the screen from `dragStartMs` - see #sendTrains.
   */
  #trainDrags: {
    unit: Unit;
    frozenMs: number;
    dragStartMs: number;
    frozenPose: PuppetPose | null;
  }[] = [];
  /** database.xml `<ProjectileInfo>` per unit type name that has one (see ProjectileSpec) - most melee units and a few ranged casters/support have none. */
  #projectileSpecs: Map<string, ProjectileSpec>;
  /** Loaded (and, for a `<Puppet>`-driven one, flattened - see flattenToImage) image per distinct `<ProjectileInfo>` art/puppet path this puzzle's units can fire, keyed by whichever path it came from - populated by start()'s #loadProjectileArt(). */
  #projectileTextures: Map<string, AttachmentImage> = new Map();
  /** A `<Puppet>`-driven projectile's own Idle-clip sound tags, keyed by its puppet path - the orc axe's whoosh, played as it leaves the hand (see #spawnProjectile). Its clip is a single frame, so each tag plays once per throw. */
  #projectileSounds: Map<string, Tag[]> = new Map();
  /** In-flight ranged-attack visuals - advanced/pruned each render(), see #spawnProjectile/#advanceProjectiles and render.ts's ProjectileDraw. */
  #activeProjectiles: ActiveProjectile[] = [];
  /** Chain bolts/bursts and sprite launch flashes scheduled or showing - sampled each render() into render.ts's ChainBoltDraw/EffectFlashDraw, see #spawnChain/#spawnLaunchArt. */
  #effectSprites: ActiveEffectSprite[] = [];
  /** The two flyout bitmap fonts (damage/heal), loaded by start(). Null only if the font failed to load, in which case no numbers are drawn - see the no-fallback rule in loadBitmapFont(). */
  #flyoutFonts: Map<string, { font: BitmapFont; page: HTMLImageElement }> =
    new Map();
  /** The big-attack banner's font (BigNotify), its page already tinted BANNER_TINT - loaded by start(). Null if it failed to load, in which case no banner is drawn (see loadBitmapFont's no-fallback rule). */
  #bannerFont: { font: BitmapFont; page: CanvasImageSource } | null = null;
  /** Big attacks' names showing over their attackers (see #attack), and a replayed swap's label in the middle of the screen (see #playSwap) - see big-attack-banner.ts and render.ts's BannerDraw. */
  #banners: {
    text: string;
    over: GridPos | null;
    seconds: number;
    startMs: number;
  }[] = [];
  /** Floating damage/heal numbers in flight - advanced/pruned each render(), see #spawnFlyout and render.ts's FlyoutDraw. `startMs` may be in the future (waiting on an impact frame), same as a scheduled cast effect. */
  #flyouts: {
    text: string;
    fontName: string;
    x: number;
    y: number;
    startMs: number;
  }[] = [];
  /** The plus signs floating off healed units, one entry per cross: its unit's tile, which of HEAL_CROSS_OFFSETS_POINTS it is, and when it starts. Dropped once it's over. */
  #healCrosses: { x: number; y: number; index: number; startMs: number }[] = [];
  /** HealingCross.png - see #loadHealCrossArt(). Null if it failed to load, and then no cross is drawn. */
  #healCrossImage: HTMLImageElement | null = null;
  /** Where each board unit with attachment puppets starts their Idle loops, by unit id - see #attachmentClock(). */
  #attachmentPhases = new Map<number, number>();
  /** Every link beam art the board's linkers name (OngoingSpec.linkArt/linkArt2), by path - see #loadLinkBeamArt(). One that failed to load is missing, and that layer isn't drawn. */
  #linkBeamImages = new Map<string, HTMLImageElement>();
  /** LINK_BEAM_MASK - null with no linker on the board, or if it failed to load, and then a beam goes unmasked. */
  #linkBeamMask: HTMLImageElement | null = null;
  /** The beam each linker shows, by linker id: whom it runs to, when it went up (its scroll starts there), and whether it fades in - only one an action has just made does (see #showLinks). Kept in step with rules state by #linkBeamDraws. */
  #linkBeams = new Map<
    number,
    { targetId: number; startMs: number; fadesIn: boolean }
  >();
  /** Each linker's beam as it was last drawn, and when it went up - what's left fading out when its link ends (see #showLinks). */
  #lastLinkBeams = new Map<number, { beam: LinkBeamDraw; startMs: number }>();
  /** Links a hit ended, by linker id, whose beam (and the linker's glow) stays up, following its ends, until that hit lands at `fadeStartMs` - see #showLinks. */
  #endingLinks = new Map<number, { targetId: number; fadeStartMs: number }>();
  /** Beams fading out where they were last drawn, from `fadeStartMs`, still scrolling from `startMs`. */
  #fadingLinkBeams: {
    beam: LinkBeamDraw;
    startMs: number;
    fadeStartMs: number;
  }[] = [];
  /** This puzzle's deploy-zone tiles (see PuzzleData.deployZone) - `player` 0 is the human's, `player` 1 the opponent's (drawn only). */
  #deployZone: { x: number; y: number; player: number }[];
  /** This puzzle's premium/special board squares (see PuzzleData.premiumTiles) - Power/Defense/Resist/Speed/etc. render.ts draws each type's settings.xml overlay art on its tile. */
  #premiumTiles: { type: string; x: number; y: number }[];
  /** premium-tile type (lowercased) -> overlay texture filename + landing sound, from settings.xml. #loadPremiumTileArt() turns the ones this puzzle uses into loaded images. */
  #premiumTileInfo: Map<string, PremiumTileInfo>;
  /** Loaded overlay image per premium-tile type (lowercased) this puzzle uses - populated by start(); render.ts skips a type whose art is missing. */
  #premiumTileImages: Map<string, HTMLImageElement> = new Map();
  /** Dock slot the player has readied for deployment, or null. A board-unit selection and a readied hand tile are mutually exclusive. */
  #selectedHandIndex: number | null = null;
  /** #animMs when the currently-readied dock slot was selected - times its one-shot "Select" flourish before it settles into a looping Select pose (see render()'s handPoses). Null whenever #selectedHandIndex is. */
  #handSelectStartMs: number | null = null;
  /**
   * An in-progress drag of a dock tile toward the board (pointer-driven,
   * see main.ts). While set, that hand slot is drawn at the pointer
   * (`x`/`y`, canvas-buffer pixels) playing its looping "PickedUp" clip
   * instead of sitting in its dock slot, and dropping it on a lit deploy
   * tile deploys it. `wasReadied` records whether the slot was already the
   * readied one before the press, so a no-move tap can still toggle it off.
   * Null whenever no drag is active.
   */
  #handDrag: {
    handIndex: number;
    /** The tile in that slot - it can't change while it's held. */
    typeName: string;
    x: number;
    y: number;
    startMs: number;
    wasReadied: boolean;
  } | null = null;
  /** The deploy-zone chevron marker (DeployZone01.png/-hd.png) - one asset for every puzzle. render.ts skips the marker if this is still null (load failed). */
  #deployZoneImage: HTMLImageElement | null = null;
  /** Loaded by start() - see #loadBoardArt(). Null until loaded, or forever if the puzzle has no board art / it fails to load (render.ts falls back to the flat checkerboard either way). */
  #boardImage: HTMLImageElement | null = null;
  /** The real move-range tile-highlight glow (MovementGrid.png/-hd.png) - same asset for every puzzle, not puzzle-specific like #boardImage. Loaded by start(); render.ts falls back to a flat blue rect if this is still null (load failed). */
  #moveHighlightImage: HTMLImageElement | null = null;
  /** The tile-rack parapet art (TileRack.png/-hd.png) drawn across the bottom foreground - same asset for every puzzle. Loaded by start(); render.ts simply omits it if this is still null (load failed). */
  #tileRackImage: HTMLImageElement | null = null;
  /** The real attack-target reticle (AttackReticle.png/-hd.png) - see #loadAttackTargetRing(). render.ts draws no reticle at all if this is still null (load failed) - the art ships with the game, so a miss should be visible, not faked. */
  #attackTargetRingImage: HTMLImageElement | null = null;
  /** The real heal-target reticle (HealReticle.png/-hd.png), the green twin of the attack one - see #loadAttackTargetRing(). render.ts draws no reticle at all if this is still null (load failed). */
  #healTargetRingImage: HTMLImageElement | null = null;
  /** The real ally-ability reticle (AllyReticle01_OutsideRing.png/-hd.png, the binary's "abilityReticle") - see #loadAttackTargetRing(). render.ts draws no reticle at all if this is still null (load failed). */
  #allyTargetRingImage: HTMLImageElement | null = null;
  /** The second attack reticle (AttackReticle2.png, the binary's "attackReticle2"), for a body a raiser would raise from or a unit a cut-down bonus would land on - see #loadAttackTargetRing(). render.ts draws no reticle at all if this is still null (load failed). */
  #raiseTargetRingImage: HTMLImageElement | null = null;
  /** The TeleportSwap smoke puff's two halves (NinjaSmoke_Top/_Bottom.png) - see #loadSmokeArt(). Either can be null (load failed), and then that half just isn't drawn. */
  #smokeImages: {
    top: HTMLImageElement | null;
    bottom: HTMLImageElement | null;
  } = { top: null, bottom: null };
  /** TeleportSwap smoke puffs going up or in the air, by tile - advanced/pruned each render(), see #allyAbility and teleport-swap.ts. `startMs` may be in the future (a puff the swap has cued for later). */
  #smokePuffs: { x: number; y: number; startMs: number }[] = [];
  /**
   * Per unit id mid-TeleportSwap: the tile it's leaving, and its side of the
   * swap's timing (see teleport-swap.ts), counted from `startMs`.
   * applyAllyAbilityResult has already put it on its new tile in rules
   * state; until `schedule.arrive` render() keeps drawing it on `from` -
   * fading out there, then not at all. A move between Teleporter squares
   * goes through here too, on TELEPORTER_SCHEDULE.
   */
  #teleports: Map<
    number,
    { from: GridPos; startMs: number; schedule: TeleportSchedule }
  > = new Map();
  /** Sounds cued for later on the animation clock (a swap's smoke-bomb sounds - see #allyAbility - or a thrown axe's whoosh) - played and dropped by render() as #animMs reaches them. */
  #scheduledSounds: { filename: string; atMs: number }[] = [];
  /** The real "no" icon shown over an in-range-but-not-attackable unit (NO_Symbol.png/-hd.png). render.ts falls back to a plain stroked circle+slash if this is still null (load failed). */
  #blockedTargetImage: HTMLImageElement | null = null;
  /** The real health-bar art (UI/Health-*.png) - see #loadHealthBarArt(). Any entry can be null (load failed); render.ts falls back to flat colored rects for whichever piece is missing. */
  #healthBarImages: HealthBarImages = {
    background: null,
    main: null,
    effect: null,
    lowWarning: null,
    debuff: null,
  };
  /** The player banners' own art - see #loadPlayerBannerArt(). With no ribbon there are no banners at all; a missing colour mask or badge just isn't drawn. Their bars use #healthBarImages. */
  #playerBannerImages: {
    banner: HTMLImageElement | null;
    color: HTMLImageElement | null;
    vsBadge: HTMLImageElement | null;
  } = { banner: null, color: null, vsBadge: null };
  /** The players' avatars, by side, as the constructor's options.avatars. */
  #avatars: readonly (string | null)[];
  /** The avatar on each side's banner of an online game's board, and its `_Color` mask - see #loadAvatarArt(). With no picture there's no avatar. */
  #avatarImages: {
    picture: HTMLImageElement | null;
    color: HTMLImageElement | null;
  }[] = [];
  /**
   * Per player: its banner bar's latest move, as fractions of its victory
   * pool - NaN for a side with no pool, which the bar shows full. See
   * #snapPoolBars and #movePoolBar.
   */
  #poolBars: { from: number; to: number; startMs: number }[] = [0, 1].map(
    () => ({ from: NaN, to: NaN, startMs: -Infinity }),
  );
  /** Per player: when its banner bar's red low warning started pulsing, on the animation clock - no entry while it isn't. See #setLowWarning. */
  #poolLowWarnings = new Map<number, number>();
  /** The banners' numbers fading in while the screen is touched, and out when it's let go - see #showTouch. */
  #numberFade: Fade = {
    from: 0,
    to: 0,
    startMs: -Infinity,
    seconds: NUMBER_FADE_SECONDS,
  };
  /** The helper icons fading in with the touch and out with it, all together - see #showTouch. */
  #helperIconFade: Fade = {
    from: 0,
    to: 0,
    startMs: -Infinity,
    seconds: HEALTH_BAR_FADE_SECONDS,
  };
  /** The press in progress began on one of the human's own pieces (see #touchablePiece): let go as a tap, it leaves the touch showing - see touchEnded. */
  #touchOnPiece = false;
  /** A tap on a piece has left the touch showing, until the next press ends - see touchEnded. */
  #touchHeld = false;
  /** The bio cards' art - see #loadUnitBioArt. With no background, there are no cards at all. */
  #unitBioArt: UnitBioArt | null = null;
  /** Each type's bio portrait, by type name, for those that have one - see #loadUnitBioArt. */
  #unitBioPortraits = new Map<string, HTMLImageElement>();
  /** The bio cards on screen: the touch's, or the desktop's and any it's replaced still fading. Each is built once, as it opens. */
  #unitBios: {
    motion: BioMotion;
    content: BioContent;
    portrait: HTMLImageElement | null;
  }[] = [];
  /** The last press that reached the board, if it was on a piece: the next, soon enough and close enough, on the same piece, opens its bio. */
  #lastPiecePress: { piece: string; x: number; y: number; ms: number } | null =
    null;
  /** The piece the desktop's card is showing, and that card. */
  #heldBio: { piece: string; motion: BioMotion } | null = null;
  /** Per on-board unit id: its current one-shot/looping animation, if not just idling. */
  #animState: Map<number, UnitAnim> = new Map();
  /** Per unit id: the clip it's cross-fading out of, if it is - see #clipBlendAt. */
  #clipFades: Map<number, ClipFade> = new Map();
  /**
   * Per unit id: the flinches a multi-hit attack's earlier hits play (see
   * #playEventReactions), each restarting `name` at its time - drawn over
   * the unit while its #animState reaction for the last hit is still
   * pending (see #earlierFlinchAt). Dropped once that reaction starts.
   */
  #earlierFlinches: Map<number, { name: AnimName; startsMs: number[] }> =
    new Map();
  /**
   * Per revived unit id: the time its revive visually lands (the healer's
   * Ability impact frame). `applyHealResult` clears `knockedOut` in rules
   * state the instant the heal resolves, so without this the unit would pop
   * upright before the revive effect fires - #currentAnim keeps it in its
   * KnockedOutIdle rest pose until then. Same "rules state is instant, the
   * visual waits for the impact frame" split #currentAnim already applies
   * to a pending KnockedOut.
   */
  #pendingRevives: Map<number, number> = new Map();
  /**
   * Per unit raised from a body (see #attack): the time it appears. Rules
   * state has it standing there the instant the attack resolves; until
   * the attack's hit shows it, it isn't drawn.
   */
  #raisedAppearMs: Map<number, number> = new Map();
  /** Per unit just deployed: when its entrance pop started - see DEPLOY_POP_SCALE. Dropped once it's over. */
  #deployPops: Map<number, number> = new Map();
  /** Per unit id: which celebration clip it plays and where in that loop it started (a 0..1 fraction of the clip) - drawn once per celebration, the first time the unit's pose is sampled (see #celebrationAnim/#loopT). */
  #celebrations: Map<number, { name: AnimName; phase: number }> = new Map();
  /** Each glowing tile's fade in or out - see tile-glow.ts. */
  #tileGlowFades: Map<string, TileGlowFade> = new Map();
  /**
   * Units already gone from rules state (`game.units`) that render() keeps
   * drawing: solid until `fadeStartMs`, then playing their Death clip while
   * fading out over DEATH_FADE_SECONDS. That covers a stomped body, whose
   * stomper lands at `fadeStartMs` (see #stomp), a `<DiesOnKnockOut/>`
   * unit, hit at `fadeStartMs` (see #playEventReactions), and a body whose
   * time ran out as its side's turn ended (see #growAtTurnEnd). `lying` says
   * which pose to hold until then: a body lies there, a unit about to die
   * is still standing.
   */
  #fadingBodies: { unit: Unit; fadeStartMs: number; lying: boolean }[] = [];
  /**
   * Per on-board unit id: its health bar's latest move, from the HP before a
   * change to the HP after it, starting at `startMs` - see
   * HEALTH_BAR_FILL_SECONDS. `lookMs` is when the unit's look takes the new
   * HP (#poseHp): with its reaction, which can be before or after the bar.
   * Kept after it's done until the next change, or an undo.
   */
  #healthBarAnims: Map<
    number,
    { from: number; to: number; startMs: number; lookMs: number }
  > = new Map();
  /** Per on-board unit id: what its health bar is doing - see HealthBarShow. No entry for one that's never shown. */
  #healthBarShows: Map<number, HealthBarShow> = new Map();
  /**
   * Per on-board unit id: the premium-square tile key ("x,y", or null for
   * "confirmed not on one") its premium ring has settled onto - only
   * updated once the unit has actually stopped moving there, so the
   * entrance clip fires on landing, not at move-start. Absent = never
   * observed yet (a preplaced unit gets no entrance replay).
   */
  #premiumAuraTileKey: Map<number, string | null> = new Map();
  /** Per on-board unit id: #animMs when its premium ring's one-shot "Play" entrance began - deleted once that clip has run out and it falls to the Idle loop. */
  #premiumAuraPlayStartMs: Map<number, number> = new Map();
  /**
   * Per on-board unit id: how far into its premium ring's "Play" entrance
   * that clip's own sound tags have fired - the landing chime is the ring
   * puppet's, not settings.xml's `<activationSound>`, which the original
   * never plays. Cleared with each new entrance.
   */
  #premiumAuraSoundT: Map<number, number> = new Map();
  /** The ring each unit drew last frame, to catch it going. */
  #premiumRingShown: Map<number, string> = new Map();
  /** A ring playing its Death off a unit that's left its square (0x43f655). */
  #premiumRingExits: Map<number, { name: string; startMs: number }> = new Map();
  /**
   * Per unit id: #animMs until which its premium ring stays as it was, for
   * a unit a hit is about to knock back or knock out. Rules state has it on
   * its new tile (or down) from the click, but the original only takes the
   * old square's ring off and puts the new one's on as the hit lands
   * (FUN_0043f530, called with the hit's delay at 0x42f016). See
   * #playEventReactions.
   */
  #premiumRingHeldUntilMs: Map<number, number> = new Map();
  /** The units shown with their Resonance on - see #updateResonating. */
  #resonating: ReadonlySet<number> = new Set();
  /** Each unit's counted auras (`${unitId}:${aura}`), as last drawn - see countedAuraPoses. */
  #countedAuras: Map<string, CountedAura> = new Map();
  /**
   * Per unit id: the buffs its auras still show, each until an #animMs,
   * oldest first - see #holdAuras/#shownBuffs.
   */
  #auraHolds: Map<number, { untilMs: number; buffs: readonly ActiveBuff[] }[]> =
    new Map();
  /** The crystal debuff's two puppets, once loaded - see CRYSTAL_DEBUFF_FRONT and #loadCrystalDebuff. */
  #crystalDebuffPuppets: {
    front: AnimatedPuppet;
    back: AnimatedPuppet;
  } | null = null;
  /** Per crystal's unit id: its debuff - see #setCrystalDebuff. */
  #crystalDebuffs: Map<number, CrystalDebuff> = new Map();
  /** Per on-board unit id: which anim instance's PlaySound tags #triggerSounds has already fired up to, and how far into it - see #triggerSounds. */
  #soundState: Map<
    number,
    { animName: AnimName; startMs: number; lastT: number }
  > = new Map();
  /** #soundState's counterpart for bone-anchored SpawnEffectGroup tags - see #triggerBoneEffects. */
  #boneEffectState: Map<
    number,
    { animName: AnimName; startMs: number; lastT: number }
  > = new Map();
  /** Effect paths that failed to load, so a clip that spawns one on every hit (the Damaged clips' `Effects/Test` at BoneHead, whose blood particle files never shipped) warns once instead of refetching each time. */
  #failedEffectPaths: Set<string> = new Set();
  /** Virtual animation clock (ms) - see KO_TIME_SCALE and render(). */
  #animMs = 0;
  #lastRealMs: number | null = null;
  /**
   * A knockout's slow motion, in #animMs, from the moment it was asked
   * for until it ends - null when there's none to come. See #slowDown.
   */
  #slowMotion: {
    requestedAtMs: number;
    startsAtMs: number;
    endsAtMs: number;
    started: boolean;
  } | null = null;
  /** Reentrancy guard - see render()'s own comment. */
  #isRendering = false;
  /** The action-point wheel's art (ActionPoints_*.png) - see #loadApWheelArt(). With no `background` the wheel isn't drawn or clickable at all; a missing arrow/gem is just left out. */
  /** The hint-arrow art (TutorialArrow01.png), loaded by start() - see #loadArrowArt(). Null if it failed to load, in which case a script's `<showArrow>` simply shows nothing. */
  #arrowImage: HTMLImageElement | null = null;
  /** #animMs when the challenge was won or lost, i.e. when the celebration started. Null while it is still being played - and back to null if an undo takes the game back out of its ending. */
  #gameOverStartMs: number | null = null;
  /**
   * #animMs when the latest action finishes, for an attack, a heal, a dock
   * item's equip, a teleport or a cast; null after any other kind of
   * action (or a train sets it - see #sendTrains). The original only hands
   * an action's knockouts and heals to the puzzle triggers - and so only
   * starts the ending they set off - once the action's acting entity
   * reports it's done: a CCCallFuncND (0x4367f0) at the end of its sequence
   * calls the Game's slot 4 (FUN_00456c50), which finishes the record
   * (FUN_0042a920) and dispatches it (FUN_0049f7b0). For an attack that's
   * the attacker's sequence around its clip (ATTACK_LEAD_IN_SECONDS,
   * ATTACK_FOLLOW_THROUGH_SECONDS), for a heal the healer's around its
   * Ability (ABILITY_FOLLOW_THROUGH_SECONDS), for an equip the item tile's
   * own (EQUIP_ACTION_SECONDS), for a teleport the unit's
   * (TELEPORTER_SCHEDULE), for a cast a flat
   * CAST_ACTION_SECONDS, so a crystal's destruction is still playing when
   * the celebration starts. All are game time, which a knockout's slow
   * motion stretches.
   */
  #actionEndsMs: number | null = null;
  /** The celebration puppets for this frame's outcome, in draw order - resolved from GAME_OVER_EFFECT_PUPPETS once the game ends (they are preloaded in the background from start(), so this is usually already a cache hit). */
  #gameOverPuppets: AnimatedPuppet[] = [];
  /** How far into its Play clip each celebration puppet's sound cues have been fired, by index - the effects' counterpart of #soundState. */
  #gameOverSoundT = new Map<number, number>();
  /** The celebration's looping sounds (the win/lose theme) still playing - stopped when the celebration is taken down, see #stopGameOverLoops. */
  #gameOverLoops: SoundHandle[] = [];
  /** Set once the board's been left for another screen: its celebration plays no more sounds - see silenceGameOver. */
  #gameOverSilenced = false;
  /** The board's background music while it's playing, and the ponder loop while it's playing - see #syncBoardMusic. */
  #fieldLoop: SoundHandle | null = null;
  #ponderLoop: SoundHandle | null = null;
  /** The art of the buttons along the top of the board (normal / held), loaded by start() - see #loadHudButtonArt(). Null for art that failed to load: with no normal art, that button isn't drawn or hit-tested. */
  #hudButtonImages: {
    button: HudButton;
    normal: HTMLImageElement | null;
    pressed: HTMLImageElement | null;
  }[] = [];
  /** Whether this board is a challenge - see the constructor's options. */
  readonly #challenge: boolean;
  /** Which of them is being held right now, if any - bootstrap.ts sets this from the pointer, and it only swaps which of its #hudButtonImages is drawn. */
  #hudButtonPressed: HudButton | null = null;
  /**
   * Submit, on an online game's board (the original's GameScene button at
   * +0x140): "ready" on the player's turn, "waiting" once it's been sent
   * and it's the opponent's. Null on any other board, which has none.
   */
  #submit: "ready" | "waiting" | null;
  /**
   * How an online match ended for this player, once endMatch has said:
   * held while a turn's still being played back, and the board's ending
   * (gameOver) once it's played. Null until then, and on any other board.
   */
  #matchEnding: "victory" | "defeat" | null = null;
  /** Whether Submit is being held right now - bootstrap.ts sets this from the pointer. */
  #submitPressed = false;
  /** Submit's art: plain, held, greyed, and the glow over it - loaded by start() on a board that has the button. */
  #submitImages: {
    normal: HTMLImageElement | null;
    pressed: HTMLImageElement | null;
    disabled: HTMLImageElement | null;
    overlay: HTMLImageElement | null;
  } = { normal: null, pressed: null, disabled: null, overlay: null };
  /** When Submit's glow began pulsing (out of AP on the player's turn), or null while it's off. */
  #submitGlowStartMs: number | null = null;
  /**
   * Whether Next Game (the original's GameScene button at +0x148) stands
   * in Submit's place: on the opponent's turn, with another game of the
   * player's on theirs (0x481210 - see setNextGame).
   */
  #nextGame = false;
  /** Whether Next Game is being held right now - bootstrap.ts sets this from the pointer. */
  #nextGamePressed = false;
  /** Next Game's art, plain and held (UI/NextGameButton.png, made at 0x47aa05) - loaded with Submit's. */
  #nextGameImages: {
    normal: HTMLImageElement | null;
    pressed: HTMLImageElement | null;
  } = { normal: null, pressed: null };
  /** Whether Rematch is being held right now - bootstrap.ts sets this from the pointer. */
  #rematchPressed = false;
  /** Rematch's art, plain and held, and its glow (UI/RematchButton.png, made at 0x47a83e and 0xd1656; RematchButton01Overlay.png, 0x47a913) - loaded with Submit's. */
  #rematchImages: {
    normal: HTMLImageElement | null;
    pressed: HTMLImageElement | null;
    overlay: HTMLImageElement | null;
  } = { normal: null, pressed: null, overlay: null };
  /** When Rematch came up, for its glow (rematchGlowAlpha), or null until it has. */
  #rematchShownMs: number | null = null;
  /**
   * The chest as this turn began - online, as the server dealt it - so a
   * turn can say which tiles went back in through the door (returnedTiles):
   * what the end of a turn sends, and what its refill skips.
   */
  #dealtDeck: string[] = [];
  /** The side the person at this board plays (see the constructor's options.player). */
  readonly #me: number;
  /** Each side's uniform pick (see the constructor's options.colors). */
  readonly #colors: ColorPicks;
  /** The players' nicknames, on an online game's board (see the constructor's options.playerName). */
  readonly #playerName: string | undefined;
  readonly #opponentName: string | undefined;
  /**
   * The opponent's units waiting in their dock (see #dockUnits), by slot,
   * as a board loaded from their game left them: kept to send back
   * untouched with this player's turn, so they're still there on theirs.
   */
  #opponentDockUnits: [number, Unit][] = [];
  /**
   * What this turn has done so far, in order (see TurnAction): each action
   * adds itself as it starts (#pushHistory), an undo takes it back off, and
   * endTurnToSend sends them with the turn. A new board starts it empty.
   */
  #turnActions: TurnAction[] = [];
  /**
   * The last turn being played back (see prepareReplay), or null: what's
   * left to play of it, whether it's playing yet (startReplay), and the
   * board it ends on.
   */
  #replay: {
    actions: TurnAction[];
    next: number;
    playing: boolean;
    end: SavedBoard;
  } | null = null;
  /** The replay's film strip and fast-forward button (and it held down) - see #loadReplayArt. */
  #replayImages: {
    bar: HTMLImageElement | null;
    fastForward: HTMLImageElement | null;
    fastForwardPressed: HTMLImageElement | null;
  } = { bar: null, fastForward: null, fastForwardPressed: null };
  /** Whether fast-forward is held down - see setFastForwardPressed. */
  #fastForwardPressed = false;
  /**
   * Called once when a challenge's ending actually starts (see
   * #syncGameOverEffects), and again with null if an undo puts the game
   * back in play. bootstrap.ts hangs the end-of-challenge buttons off
   * this; the controller itself has no opinion about where they go.
   */
  onGameOver: ((outcome: "victory" | "defeat" | null) => void) | null = null;
  /** What onGameOver was last told, so the "back in play" call fires exactly once - #restore() has already cleared #gameOverStartMs by the time the next frame looks. */
  #announcedGameOver: "victory" | "defeat" | null = null;
  #apWheelImages: {
    background: HTMLImageElement | null;
    arrow: HTMLImageElement | null;
    gem: HTMLImageElement | null;
  } = { background: null, arrow: null, gem: null };
  /** The wheel's full-screen activation flash (ResetFlash.png) - null if it failed to load, in which case activating the wheel simply doesn't flash. */
  #resetFlashImage: HTMLImageElement | null = null;
  /** Per-AP-slot gem animation state, in real (performance.now) ms rather than #animMs, so a KO slow-motion doesn't drag the HUD along with it - see ap-wheel.ts. */
  #apGems: GemAnim[];
  /**
   * Whether the rack's tiles are asleep - what they do while the opponent
   * is taking their turn, each playing its own "Sleep" clip (Zzz01). There
   * is no opponent in this prototype yet, so nothing sets this on its own;
   * the deck test rig toggles it to check the art.
   */
  tilesAsleep = false;
  /** Real ms the wheel's flash last fired - null if it never has. */
  #resetFlashStartMs: number | null = null;
  /** Which team the player is fielding, recognised from their own units/dock tiles - see civ.ts's inferCiv. Null if nothing matched, in which case the non-TF2 door and dock art are used. */
  #civ: CivInfo | null;
  /** Which team the other side fields, recognised the same way from its preplaced units - for a stomp's burst (ORC_STOMP_EFFECT). Null if nothing matched. */
  #enemyCiv: CivInfo | null;
  /**
   * The tiles the other side can play onto this board: an online game's
   * opponent (the `opponentCivName` option) plays from their team's whole
   * deck, so any of it can show up on the board this player loads. A
   * challenge's enemy plays nothing - only its preplaced units show.
   */
  #opponentDeck: readonly string[];
  /**
   * The tile chest (the binary's own `TileChest`, which the door is the
   * on-screen form of): tiles this player owns that aren't dealt out yet.
   * The door's banner shows how many are left.
   *
   * A puzzle's chest holds only what its own `<tileAllocation>` lists,
   * beyond what fits on the rack - so for every shipped challenge it's
   * empty, since none of them list more than the rack's six. A challenge
   * has no civ deck behind it to draw from; that's a live game's business.
   */
  #deck: string[];
  /** Where deck randomness comes from - seeded by the deck test rig so a deal can be replayed, plain Math.random otherwise. */
  #rng: Rng;
  /** The challenge tests' window on the board - see BoardObserver. Unset in the app. */
  #observer: BoardObserver | undefined;
  /**
   * Whether a dock tile is currently being dragged over the door, which
   * lights it up (the puppet's "Ability" clip, DoorIdleTileSwap01 - a shut
   * door with a glow) to show that dropping it there puts it back in the
   * chest. Purely drag feedback: it goes out the moment the tile is
   * dropped or carried elsewhere.
   */
  get #doorHighlighted(): boolean {
    const drag = this.#handDrag;
    return drag !== null && this.renderer.pixelOnDoor(drag.x, drag.y);
  }
  /** #animMs when the door's open/throw clip started at the end of a turn - null when it isn't playing. */
  #doorOpenStartMs: number | null = null;
  /** How far into that clip its own sound tags (the kick, UI_Door_KickOpenClose) have fired - undefined until it's first sampled. */
  #doorSoundT: number | undefined;
  /** Tiles in flight from the door to the rack, with the #animMs each one leaves at - see render()'s tileFlights. */
  #tileFlights: {
    typeName: string;
    slot: number;
    startMs: number;
    launched: boolean;
  }[] = [];
  /** The academy door beside the dock (Effects/Door01, or DoorTF201 for the TF2 team) - null until loaded, or if its art failed to load, in which case no door is drawn. */
  #doorPuppet: AnimatedPuppet | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GameSettings,
    database: Map<string, UnitStats>,
    puppetPaths: Map<string, string>,
    /** database.xml `<Upgrade>` puppet paths by type name, from data-loader.ts's loadPuppetUpgrades() - see #unitPuppet(). */
    puppetUpgrades: Map<string, string[]>,
    /** database.xml `<AnchorPoint>`s by type name, from data-loader.ts's loadAnchorPoints() - see #artOffset(). */
    anchorPoints: Map<string, { x: number; y: number }>,
    puzzle: PuzzleData,
    ui: DomUI,
    /** used to remember completion - see progress.ts */
    challengeId: string,
    auras: Map<string, AuraInfo>,
    /** premium-tile type (lowercased) -> board-overlay texture + landing sound, from settings.xml - see data-loader.ts's loadPremiumTileInfo(). */
    premiumTileInfo: Map<string, PremiumTileInfo>,
    /** database.xml gear/buff/power entities by name, from data-loader.ts's loadPowerups(). */
    powerups: Map<string, PowerupInfo>,
    /** database.xml plain units' own select/pickup/deploy sounds by type name, from data-loader.ts's loadUnitSounds(). */
    unitSounds: Map<string, UnitSounds>,
    /** database.xml `<ProjectileInfo>` by type name, from data-loader.ts's loadProjectiles(). */
    projectiles: Map<string, ProjectileSpec>,
    /** civs.xml's factions by name, from data-loader.ts's loadCivs() - which one the player is fielding decides the door/dock art and the deck. */
    civs: Map<string, CivInfo>,
    /**
     * Overrides for the deck/hand test rig (see deck-sandbox.ts), and later
     * for live games, which know both of these outright: which civ the
     * player is fielding (rather than recognising it from the board), and
     * where deck randomness comes from (a seeded source makes a deal
     * reproducible). `observer` is for the challenge tests only.
     */
    options: {
      civName?: string;
      rng?: Rng;
      observer?: BoardObserver;
      /**
       * An online game's board, with Submit to send each turn: "ready" on
       * the player's turn, "waiting" on the opponent's.
       */
      submit?: "ready" | "waiting";
      /**
       * Which side the person at this board plays: 0, on the left, in a
       * challenge and for an online game's home player; 1, on the right,
       * for its away player. The board never turns round for them (re/
       * README "Sides").
       */
      player?: number;
      /** The other side's civ, when it's known outright (an online game's) rather than recognised from the board. */
      opponentCivName?: string;
      /**
       * Each side's uniform colour, by its PlayerColors.xml name, indexed
       * by side: an online game's players' own picks. A side with none
       * wears its palette's first, as both do in a challenge.
       */
      colors?: ColorPicks;
      /** Each side's avatar, by its AvatarPacks.xml name, indexed by side: an online game's players'. A side with none has the one every player starts with. */
      avatars?: readonly (string | null)[];
      /** The two players' nicknames, for the banners (an online game's). Without them they read "You" and "Opponent". */
      playerName?: string;
      opponentName?: string;
      /** Whether this board is a challenge (or a tutorial), with nobody on the other side to chat to - see #hudButtonDraws. */
      challenge?: boolean;
    } = {},
  ) {
    this.#me = options.player ?? HUMAN_PLAYER;
    this.#colors = options.colors ?? [];
    this.#avatars = options.avatars ?? [];
    this.#playerName = options.playerName;
    this.#opponentName = options.opponentName;
    this.#challenge = options.challenge ?? false;
    this.game = {
      board: { width: settings.boardWidth, height: settings.boardHeight },
      settings,
      premiumTiles: puzzle.premiumTiles,
      trainHazard: database.get(TRAIN_HAZARD) ?? null,
      deployZone: withMirroredOpponentZone(
        puzzle.deployZone,
        settings.boardWidth,
      ),
      units: [],
      activePlayer: this.#me,
      ap: settings.actionPointsPerTurn,
      koCount: 0,
      koCountByType: {},
      stompCount: 0,
      attackStreak: null,
      gameOver: null,
    };
    this.renderer = new Renderer(canvas, this.game.board);
    this.ui = ui;
    this.challengeId = challengeId;
    this.engine = new PuzzleEngine(this.game, puzzle, ui);
    this.#puppetPaths = puppetPaths;
    this.#puppetUpgrades = puppetUpgrades;
    this.#anchorPoints = anchorPoints;
    this.#auras = auras;
    this.#boardArtFile = puzzle.boardArt?.file ?? null;
    // A puzzle's tiles fill the rack first; any beyond it wait in the
    // chest behind the door (no shipped puzzle has that many, but the
    // split is what the chest means - see #deck).
    this.#hand = Array.from(
      { length: TILE_RACK_SLOT_COUNT },
      (_, slot) => puzzle.hand[slot] ?? null,
    );
    this.#deck = puzzle.hand.slice(TILE_RACK_SLOT_COUNT);
    this.#dealtDeck = [...this.#deck];
    this.#database = database;
    this.#powerups = powerups;
    this.#unitSounds = unitSounds;
    this.#projectileSpecs = projectiles;
    this.#deployZone = this.game.deployZone;
    this.#premiumTiles = puzzle.premiumTiles;
    this.#premiumTileInfo = premiumTileInfo;
    this.#apGems = initialGems(settings.actionPointsPerTurn, this.game.ap);
    // The player's own side only - a challenge preplaces both teams, and
    // the enemy's units would otherwise vote for their civ (challenge000
    // fields dark elves against humans).
    this.#rng = options.rng ?? Math.random;
    this.#observer = options.observer;
    this.#submit = options.submit ?? null;
    // On the opponent's turn, it's their AP the board shows.
    if (this.#submit === "waiting") this.game.activePlayer = 1 - this.#me;
    this.#civ = options.civName
      ? (civs.get(options.civName) ?? null)
      : inferCiv(civs.values(), [
          ...puzzle.preplace
            .filter((p) => p.player === this.#me)
            .map((p) => p.name),
          ...puzzle.hand,
        ]);
    this.#enemyCiv = options.opponentCivName
      ? (civs.get(options.opponentCivName) ?? null)
      : inferCiv(
          civs.values(),
          puzzle.preplace
            .filter((p) => p.player !== this.#me)
            .map((p) => p.name),
        );
    this.#opponentDeck = options.opponentCivName
      ? (this.#enemyCiv?.deck ?? [])
      : [];

    for (const placement of puzzle.preplace) {
      const stats = database.get(placement.name);
      if (!stats) {
        ui.log(`(warning: no database entry for "${placement.name}")`);
        continue;
      }
      const unit = createUnit(
        placement.name,
        stats,
        placement.player,
        placement.x,
        placement.y,
      );
      // Then what the puzzle has it carrying, each item going on as a dock
      // item equips, but with nothing to see or hear: setup equips it
      // through the same routine with no action behind it (FUN_00477630
      // at 0x47787d, FUN_0044bef0 with 0). That's still at full health, so
      // a heal item heals nothing, a one-use one leaves nothing on it, and
      // a max-HP item tops it up to its new max (see equipGear).
      for (const typeName of placement.equip) {
        const item = powerups.get(typeName);
        if (!item) {
          ui.log(`(warning: no item entry for "${typeName}")`);
        } else if (item.buff && !item.consumedOnUse) {
          equipGear(unit, item.buff, unit.id);
        }
      }
      // Its healthFraction comes after (0x4778ac), against the max HP its
      // gear gave it. One that leaves it nothing makes it a body, still
      // wearing its gear. That's no knockout an onKO trigger sees - each
      // shipped one is made later, with its section, counting from 0 - so
      // it isn't counted: challenge 124's onKO count="4" is for the four
      // of its five still standing.
      applyStartingHealth(unit, placement.healthFraction);
      if (placement.knockedOut) {
        unit.hp = 0;
        unit.knockedOut = true;
        this.game.koCount++;
      }
      // No body set this rage off, so it has no source.
      if (placement.enraged && stats.bloodrage) {
        attachBuff(unit, stats.bloodrage, -1);
      }
      if (placement.victoryHealthPool) {
        this.#victoryPoolUnitIds.add(unit.id);
        this.#victoryPoolMaxHp[unit.player as 0 | 1] += maxHpOf(unit);
      }
      this.game.units.push(unit);
    }
  }

  /**
   * Runs the puzzle's opening script and does the first render. Call once,
   * after construction. Loads each on-board unit type's puppet + Idle clip
   * first (network fetches) - a type whose art fails to load warns and isn't
   * drawn (no stand-in shape), it doesn't block the rest.
   * Doesn't start the animation loop itself - see main.ts's
   * requestAnimationFrame loop, which calls render() every frame.
   */
  async start(): Promise<void> {
    await Promise.all([
      this.#loadPuppets(),
      this.#loadBoardArt(),
      this.#loadMoveHighlight(),
      this.#loadHealthBarArt(),
      this.#loadPlayerBannerArt(),
      this.#loadAvatarArt(),
      this.#loadUnitBioArt(),
      this.#loadAttackTargetRing(),
      this.#loadSmokeArt(),
      this.#loadTileRack(),
      this.#loadDoor(),
      this.#loadApWheelArt(),
      this.#loadHudButtonArt(),
      this.#loadSubmitButtonArt(),
      this.#loadReplayArt(),
      this.#loadArrowArt(),
      this.#loadDeployZoneIcon(),
      this.#loadPremiumTileArt(),
      this.#loadProjectileArt(),
      this.#loadFlyoutFonts(),
      this.#loadBannerFont(),
      this.#loadHealCrossArt(),
      this.#loadLinkBeamArt(),
    ]);
    // After #loadPuppets (it reads each unit's spawnEffectTags).
    await this.#preloadEffects();
    // Last: it reads the sound tags of every puppet loaded above.
    await this.#preloadSounds();
    // As the board's set up (GameScene::setGame, 0x47d7bf): already lit,
    // for a unit that starts on an Assault Boost square.
    this.#syncCrystalDebuffs(null);
    // The banners' bars start where the pools stand (0x47d79a).
    this.#snapPoolBars();
    this.engine.start();
    this.#refresh();
  }

  /**
   * Every type of tile this board can ever show: the units on it, the
   * rack, the chest, the civ's whole deck (dealOpeningHand deals from
   * that), and an online opponent's whole deck (#opponentDeck - a board
   * the last turn left, loaded after start(), holds what they played).
   * start() loads everything these can need before the board goes live,
   * so nothing is fetched mid-game - a load then shows as art and sound
   * arriving late, and as stutter while it arrives.
   */
  #boardTypeNames(): Set<string> {
    const names = new Set(this.game.units.map((u) => u.typeName));
    for (const typeName of [
      ...this.#hand,
      ...this.#deck,
      ...(this.#civ?.deck ?? []),
      ...this.#opponentDeck,
    ]) {
      if (typeName !== null) names.add(typeName);
    }
    // And what any of those can raise from a body (the necromancer's
    // phantom). One that keeps the body's own type raises a type already
    // here.
    for (const typeName of [...names]) {
      const raises = this.#database.get(typeName)?.raiseDead?.raises;
      if (raises) names.add(raises.typeName);
    }
    // And what can grow from one: its own (the Wildwood's Second Growth), or
    // by a hit or a spell.
    for (const typeName of [...names]) {
      for (const grown of this.#grownBy(typeName)) names.add(grown);
    }
    return names;
  }

  /** The types `typeName` can have grow on the board: out of its own body, one its hit left spores on, or one its spell's cast over. */
  #grownBy(typeName: string): string[] {
    return [
      this.#database.get(typeName)?.sprouts?.typeName,
      this.#powerups.get(typeName)?.sprouts,
      ...this.#buffsLeftBy(typeName).map((buff) => buff.sprouts?.typeName),
      this.#database.get(typeName)?.hatches?.typeName,
    ].filter((grown): grown is string => !!grown);
  }

  /**
   * Decodes every sound this board can play (see sound.ts's
   * preloadSounds): each loaded puppet's own clip sounds - units, their
   * effects, the door, the auras, the thrown axe, the celebrations - the
   * select/pick-up/deploy sounds of every tile it can show, and the
   * board's own.
   */
  async #preloadSounds(): Promise<void> {
    const names = new Set<string>(BOARD_SOUNDS);
    const puppets = [
      ...this.#animatedPuppets.values(),
      ...this.#castEffectPuppets.values(),
      ...this.#auraPuppets.values(),
      ...(this.#doorPuppet ? [this.#doorPuppet] : []),
    ];
    for (const puppet of puppets) {
      for (const [, tags] of tagsByClip(puppet.soundTags)) {
        for (const tag of tags) names.add(tag.filename);
      }
    }
    for (const tags of this.#projectileSounds.values()) {
      for (const tag of tags) names.add(tag.filename);
    }
    for (const typeName of this.#boardTypeNames()) {
      const unit = this.#unitSounds.get(typeName);
      const item = this.#powerups.get(typeName);
      for (const sound of [
        unit?.selectSound,
        unit?.pickUpSound,
        unit?.deploySound,
        item?.selectSound,
        item?.pickUpSound,
        item?.deploySound,
        ...(swapLook(this.#database.get(typeName)?.allyAbility?.onlyType)
          ?.sounds ?? []),
      ]) {
        if (sound) names.add(sound);
      }
    }
    await preloadSounds(names);
  }

  /**
   * Warms #castEffectPuppets with every effect this board can spawn, so
   * none has to load as it's needed (a scheduled effect keeps its intended
   * start time regardless, but would still show up late): every clip
   * effect its units spawn (#triggerBoneEffects - bone-anchored ones from
   * any clip, unanchored ones from an attack), everything a heal plays -
   * the healers' own Ability-clip spawn tags plus the shared heal/revive
   * ones - each power's cast effect, the corpse stomp, both celebrations,
   * and then every effect those effects spawn in turn
   * (#triggerCastEffectTags).
   */
  async #preloadEffects(): Promise<void> {
    const paths = new Set<string>();
    /** Straight `<Puppet>` paths - see #loadCastEffectPuppet's `direct`. */
    const directPaths = new Set<string>([
      // Any unit can stomp, and a deploy onto a body stomps it.
      STOMP_EFFECT,
      ...([this.#civ, this.#enemyCiv].some((civ) => civ?.name === ORCS)
        ? [ORC_STOMP_EFFECT]
        : []),
      // An online game's board ends as a match, any other as a challenge.
      ...Object.values(
        this.#submit ? MATCH_OVER_EFFECT_PUPPETS : GAME_OVER_EFFECT_PUPPETS,
      ).flat(),
      ...this.#trainPuppetPaths(),
      ...(this.game.premiumTiles.some((t) =>
        isTeleporterSquare(this.game, t.x, t.y),
      )
        ? [TELEPORT_EFFECT]
        : []),
    ]);
    for (const typeName of this.#boardTypeNames()) {
      if (typeName === WRAITH) directPaths.add(WRAITH_SPAWN_EFFECT);
      if (
        this.#grownBy(typeName).length > 0 ||
        this.#database.get(typeName)?.deploysOntoType
      ) {
        directPaths.add(SPROUT_EFFECT);
      }
      const swap = swapLook(
        this.#database.get(typeName)?.allyAbility?.onlyType,
      );
      if (swap) directPaths.add(swap.effect);
      if (this.#database.get(typeName)?.hatches) directPaths.add(ERUPT_EFFECT);
      if (this.#database.get(typeName)?.apForStomp) {
        directPaths.add(AP_STOMP_EFFECT);
        directPaths.add(AP_REGEN_EFFECT);
      }
      // The respawn token is free too, and its respawn shows it as well,
      // with the revive's splashes (see #dockRespawned).
      if (this.#database.get(typeName)?.deployCost === 0) {
        directPaths.add(AP_SPAWN_EFFECT);
      }
      if (this.#powerups.get(typeName)?.respawn) {
        for (const entity of [REVIVE_BACK_ENTITY, REVIVE_FRONT_ENTITY]) {
          const path = this.#puppetPaths.get(entity);
          if (path) directPaths.add(path);
        }
      }
      if (typeName === TYPHOON) directPaths.add(TYPHOON_EFFECT);
      if (this.#database.get(typeName)?.victoryUnit) {
        directPaths.add(CRYSTAL_DESTRUCTION_EFFECT);
      }
      if (this.#database.get(typeName)?.comboCapable) {
        for (let n = COMBO_NUMBERS.min; n <= COMBO_NUMBERS.max; n++) {
          directPaths.add(comboEffect(n));
        }
      }
      const clipPuppet = this.#animatedPuppets.get(typeName);
      for (const [anim, tags] of tagsByClip(
        clipPuppet?.spawnEffectTags ?? {},
      )) {
        for (const tag of tags) {
          if (tag.bone || playsUnanchoredEffects(anim)) {
            paths.add(tag.filename);
          }
        }
      }
      const deployEffect = this.#powerups.get(typeName)?.deployEffect;
      if (deployEffect) paths.add(deployEffect);
      const stats = this.#database.get(typeName);
      // A corpse explosion's burst, either size (see #attack).
      const corpseExplodes = (stats?.attack.corpseExplosion ?? 0) > 0;
      if (corpseExplodes) {
        directPaths.add(WITCH_CORPSE_EXPLOSION);
        directPaths.add(WITCH_CORPSE_EXPLOSION_BIG);
      }
      // A cut-down, execute or corpse-explosion attack can play the Ability
      // clip, effects and all, and a spin any of the three (see #attack).
      const abilityClips: AnimName[] =
        stats?.attack.whirlwind || (stats?.attack.magnetRange ?? 0) > 0
          ? ["Ability", "Ability2", "AbilityBig"]
          : (stats?.attack.cutdownBonus ?? 0) > 0 ||
              stats?.attack.execute ||
              corpseExplodes
            ? ["Ability"]
            : [];
      for (const clip of abilityClips) {
        for (const tag of clipPuppet?.spawnEffectTags[clip] ?? []) {
          paths.add(tag.filename);
        }
      }
      const heal = stats?.heal;
      // A heal that can restore no HP (RoleBonus 0), revive nobody and
      // attach nothing isn't a usable ability - rules' computeHealTargets
      // never offers it, so none of its visuals are ever needed.
      if (
        !stats ||
        !heal ||
        (heal.reviveFraction <= 0 &&
          heal.attachOnHeal.length === 0 &&
          stats.roleBonus <= 0)
      ) {
        continue;
      }
      if (heal.reviveFraction > 0) {
        for (const entity of [REVIVE_BACK_ENTITY, REVIVE_FRONT_ENTITY]) {
          const path = this.#puppetPaths.get(entity);
          if (path) directPaths.add(path);
        }
      }
      for (const tag of clipPuppet?.spawnEffectTags.Ability ?? []) {
        paths.add(tag.filename);
      }
    }
    let loaded = await Promise.all([
      ...[...paths].map((p) => this.#loadCastEffectPuppet(p)),
      ...[...directPaths].map((p) => this.#loadCastEffectPuppet(p, true)),
    ]);
    // Effects that spawn effects of their own (the dragon power's breath).
    const seen = new Set([...paths, ...directPaths]);
    for (;;) {
      const nested = new Set<string>();
      for (const effect of loaded) {
        for (const tag of effect?.spawnEffectTags.Play ?? []) {
          if (tag.bone && !seen.has(tag.filename)) nested.add(tag.filename);
        }
      }
      if (nested.size === 0) break;
      for (const path of nested) seen.add(path);
      loaded = await Promise.all(
        [...nested].map((p) => this.#loadCastEffectPuppet(p)),
      );
    }
  }

  /**
   * The switch's and the train's puppets - settings.xml's SendTrain
   * `<puppet>` and the TrainHazard's own - on a board with a SendTrain
   * square, in that order (null for one there's no path for); none
   * anywhere else. #preloadEffects loads them with the effects.
   */
  #trainPuppetPaths(): string[] {
    if (!this.game.premiumTiles.some((t) => isSendTrain(t))) return [];
    return [
      this.#premiumTileInfo.get(SEND_TRAIN)?.puppet,
      this.#puppetPaths.get(TRAIN_HAZARD),
    ].filter((path): path is string => !!path);
  }

  /** The switch's puppet (see #trainPuppetPaths), or null where it isn't loaded. */
  #switchPuppet(): AnimatedPuppet | null {
    const path = this.#premiumTileInfo.get(SEND_TRAIN)?.puppet;
    return (path && this.#castEffectPuppets.get(path)) || null;
  }

  /** The train's puppet (see #trainPuppetPaths), or null where it isn't loaded. */
  #trainPuppet(): AnimatedPuppet | null {
    const path = this.#puppetPaths.get(TRAIN_HAZARD);
    return (path && this.#castEffectPuppets.get(path)) || null;
  }

  /**
   * Loads the two floating-number bitmap fonts. Each is independent: if one
   * fails, its numbers simply don't draw (and the failure is logged) rather
   * than being faked with canvas text.
   */
  async #loadFlyoutFonts(): Promise<void> {
    for (const name of [DAMAGE_FLYOUT_FONT, HEAL_FLYOUT_FONT]) {
      try {
        this.#flyoutFonts.set(name, await loadBitmapFont(name));
      } catch (error) {
        console.warn(`Flyout font "${name}" failed to load:`, error);
      }
    }
  }

  /**
   * Loads the big-attack banner's BigNotify font and tints its page the
   * banner's yellow once - the original sets the label's colour
   * (big-attack-banner.ts's BANNER_TINT), which multiplies every glyph the
   * same way a team colour multiplies a uniform mask. A failure is logged
   * and leaves banners undrawn.
   */
  async #loadBannerFont(): Promise<void> {
    try {
      const { font, page } = await loadBitmapFont(BANNER_FONT);
      const tinted = tintedMask(page, { name: BANNER_FONT, ...BANNER_TINT });
      if (tinted) this.#bannerFont = { font, page: tinted };
    } catch (error) {
      console.warn(`Banner font "${BANNER_FONT}" failed to load:`, error);
    }
  }

  /** Queues a floating number over `unit`'s tile, starting at `startMs` (which may be in the future - the hit's impact frame). */
  #spawnFlyout(
    unit: Unit,
    text: string,
    fontName: string,
    startMs: number,
  ): void {
    this.#flyouts.push({ text, fontName, x: unit.x, y: unit.y, startMs });
  }

  /** Puts FUN_00431a00's three plus signs on `unit`, the first `delaySeconds` from now - see HEAL_CROSS_OFFSETS_POINTS. */
  #spawnHealCrosses(unit: Unit, delaySeconds: number): void {
    HEAL_CROSS_OFFSETS_POINTS.forEach((_, index) => {
      this.#healCrosses.push({
        x: unit.x,
        y: unit.y,
        index,
        startMs:
          this.#animMs +
          (delaySeconds + index * HEAL_CROSS_STAGGER_SECONDS) * 1000,
      });
    });
  }

  /** Loads the real move-range highlight glow - see #moveHighlightImage. */
  async #loadMoveHighlight(): Promise<void> {
    this.#moveHighlightImage = await loadTexture("MovementGrid.png");
    if (!this.#moveHighlightImage)
      console.warn('Move-highlight art not found: "MovementGrid"');
  }

  /** Loads the action-point wheel and its flash - see #apWheelImages / #resetFlashImage. Each missing piece warns on its own rather than failing the rest. */
  async #loadApWheelArt(): Promise<void> {
    const load = async (file: string) => {
      const img = await loadTexture(file);
      if (!img) console.warn(`AP wheel art not found: "${file}"`);
      return img;
    };
    const [background, arrow, gem, flash] = await Promise.all([
      load("ActionPoints_MetalBG.png"),
      load("ActionPoints_Arrow.png"),
      load("ActionPoints_Gem.png"),
      load("ResetFlash.png"),
    ]);
    this.#apWheelImages = { background, arrow, gem };
    this.#resetFlashImage = flash;
  }

  /** Loads the hint-arrow art - see #arrowImage. A miss warns and leaves the arrow undrawn rather than standing in something else. */
  async #loadArrowArt(): Promise<void> {
    this.#arrowImage = await loadTexture("TutorialArrow01.png");
    if (!this.#arrowImage)
      console.warn('Hint-arrow art not found: "TutorialArrow01"');
  }

  /** Loads the normal and held art of each button along the top - see #hudButtonImages. A missing piece warns; with no normal art there's simply no button. */
  async #loadHudButtonArt(): Promise<void> {
    const load = async (file: string) => {
      const img = await loadTexture(file);
      if (!img) console.warn(`Button art not found: "${file}"`);
      return img;
    };
    const images = await Promise.all(
      HUD_BUTTON_ART.map(([, art]) =>
        Promise.all([load(`${art}.png`), load(`${art}_Pressed.png`)]),
      ),
    );
    this.#hudButtonImages = HUD_BUTTON_ART.map(([button], i) => {
      const [normal, pressed] = images[i]!;
      return { button, normal, pressed };
    });
  }

  /** Loads Submit's art, Next Game's in its place and Rematch's - see #submitImages, #nextGameImages and #rematchImages - on a board that has the button. A missing piece warns; with no plain art there's no button. */
  async #loadSubmitButtonArt(): Promise<void> {
    if (!this.#submit) return;
    const load = async (file: string) => {
      const img = await loadTexture(file);
      if (!img) console.warn(`Submit-button art not found: "${file}"`);
      return img;
    };
    const [
      normal,
      pressed,
      disabled,
      overlay,
      next,
      nextPressed,
      rematch,
      rematchPressed,
      rematchOverlay,
    ] = await Promise.all([
      load("UI_SubmitButton.png"),
      load("UI_SubmitButton_Pressed.png"),
      load("UI_SubmitButtonDis.png"),
      load("UI_SubmitButtonOverlay.png"),
      load("UI/NextGameButton.png"),
      load("UI/NextGameButton_Pressed.png"),
      load("UI/RematchButton.png"),
      load("UI/RematchButton_Pressed.png"),
      load("RematchButton01Overlay.png"),
    ]);
    this.#submitImages = { normal, pressed, disabled, overlay };
    this.#nextGameImages = { normal: next, pressed: nextPressed };
    this.#rematchImages = {
      normal: rematch,
      pressed: rematchPressed,
      overlay: rematchOverlay,
    };
  }

  /**
   * Loads the replay's film strip and fast-forward button - see
   * #replayImages - on an online game's board, where a turn can be played
   * back. A missing piece warns and isn't drawn.
   */
  async #loadReplayArt(): Promise<void> {
    if (!this.#submit) return;
    const load = async (file: string) => {
      const img = await loadTexture(file);
      if (!img) console.warn(`Replay art not found: "${file}"`);
      return img;
    };
    const [bar, fastForward, fastForwardPressed] = await Promise.all([
      load("Replay_ReplayBar.png"),
      load("UI_FFButton.png"),
      load("UI_FFButton_Pressed.png"),
    ]);
    this.#replayImages = { bar, fastForward, fastForwardPressed };
  }

  /**
   * The replay's film strip and fast-forward button for this frame - the
   * pressed art while it's held - or null when no turn is being played
   * back (see ReplayDraw).
   */
  #replayDraw(): ReplayDraw | null {
    if (!this.#replay) return null;
    const { bar, fastForward, fastForwardPressed } = this.#replayImages;
    return {
      bar,
      fastForward: this.#fastForwardPressed
        ? (fastForwardPressed ?? fastForward)
        : fastForward,
    };
  }

  /** Loads the academy door beside the dock - see #doorPuppet. */
  async #loadDoor(): Promise<void> {
    const path = doorPuppetPath(this.#civ);
    try {
      this.#doorPuppet = await loadAnimatedPuppet(path);
    } catch (error) {
      console.warn(`Failed to load door art "${path}":`, error);
    }
  }

  /** Loads the tile-rack parapet art - see #tileRackImage. */
  async #loadTileRack(): Promise<void> {
    const file = tileRackTexture(this.#civ);
    this.#tileRackImage = await loadTexture(file);
    if (!this.#tileRackImage)
      console.warn(`Tile-rack art not found: "${file}"`);
  }

  /** Loads the deploy-zone chevron marker - see #deployZoneImage. */
  async #loadDeployZoneIcon(): Promise<void> {
    this.#deployZoneImage = await loadTexture("DeployZone01.png");
    if (!this.#deployZoneImage)
      console.warn('Deploy-zone art not found: "DeployZone01"');
  }

  /**
   * Loads the board overlay texture for every distinct premium-tile type
   * this puzzle places - see #premiumTileImages. Each loads independently;
   * an unknown type or a failed fetch just means that tile shows no
   * overlay, it doesn't block the others.
   */
  async #loadPremiumTileArt(): Promise<void> {
    const types = new Set(this.#premiumTiles.map((t) => t.type.toLowerCase()));
    await Promise.all(
      Array.from(types).map(async (type) => {
        const path = this.#premiumTileInfo.get(type)?.overlay;
        if (!path) {
          console.warn(`No premium-tile overlay for type "${type}"`);
          return;
        }
        const img = await loadTexture(path);
        if (img) this.#premiumTileImages.set(type, img);
        else console.warn(`Premium-tile art not found: "${path}"`);
      }),
    );
  }

  /** Loads the real attack-, raise-, heal- and ally-ability-target reticles and blocked-target "no" icon - see #attackTargetRingImage/#raiseTargetRingImage/#healTargetRingImage/#allyTargetRingImage/#blockedTargetImage. */
  async #loadAttackTargetRing(): Promise<void> {
    const [ring, raiseRing, healRing, allyRing, blocked] = await Promise.all([
      loadTexture("AttackReticle.png"),
      loadTexture("AttackReticle2.png"),
      loadTexture("HealReticle.png"),
      loadTexture("AllyReticle01_OutsideRing.png"),
      loadTexture("NO_Symbol.png"),
    ]);
    this.#attackTargetRingImage = ring;
    this.#raiseTargetRingImage = raiseRing;
    this.#healTargetRingImage = healRing;
    this.#allyTargetRingImage = allyRing;
    this.#blockedTargetImage = blocked;
    if (!raiseRing)
      console.warn('Raise-target reticle art not found: "AttackReticle2"');
    if (!ring)
      console.warn('Attack-target reticle art not found: "AttackReticle"');
    if (!healRing)
      console.warn('Heal-target reticle art not found: "HealReticle"');
    if (!allyRing)
      console.warn(
        'Ally-target reticle art not found: "AllyReticle01_OutsideRing"',
      );
    if (!blocked)
      console.warn('Blocked-target icon art not found: "NO_Symbol"');
  }

  /** Loads the art of every link beam the board's units could show, and the mask they're all drawn through - see #linkBeamImages. Nothing when no unit on the board links. */
  async #loadLinkBeamArt(): Promise<void> {
    const paths = new Set<string>();
    for (const typeName of this.#boardTypeNames()) {
      const ongoing = this.#database.get(typeName)?.ongoing;
      for (const path of [ongoing?.linkArt, ongoing?.linkArt2]) {
        if (path) paths.add(path);
      }
    }
    if (paths.size === 0) return;
    await Promise.all([
      ...[...paths].map(async (path) => {
        const img = await loadTexture(path);
        if (img) this.#linkBeamImages.set(path, img);
        else console.warn(`Link beam art not found: "${path}"`);
      }),
      loadTexture(LINK_BEAM_MASK).then((img) => {
        this.#linkBeamMask = img;
        if (!img) console.warn(`Link beam mask not found: "${LINK_BEAM_MASK}"`);
      }),
    ]);
  }

  /** Loads the heal crosses' plus sign - see #healCrossImage. */
  async #loadHealCrossArt(): Promise<void> {
    this.#healCrossImage = await loadTexture("HealingCross.png");
    if (!this.#healCrossImage)
      console.warn('Heal-cross art not found: "HealingCross"');
  }

  /** Loads the TeleportSwap smoke puff's two halves - see #smokeImages. */
  async #loadSmokeArt(): Promise<void> {
    const [top, bottom] = await Promise.all([
      loadTexture("NinjaSmoke_Top.png"),
      loadTexture("NinjaSmoke_Bottom.png"),
    ]);
    this.#smokeImages = { top, bottom };
    if (!top) console.warn('Swap smoke art not found: "NinjaSmoke_Top"');
    if (!bottom) console.warn('Swap smoke art not found: "NinjaSmoke_Bottom"');
  }

  /** Loads the real health-bar art - see #healthBarImages. Each of the 4 pieces loads independently; a missing one just falls back to a flat rect in render.ts rather than blocking the others. */
  async #loadHealthBarArt(): Promise<void> {
    const [background, main, effect, lowWarning, debuff] = await Promise.all([
      loadTexture("UI/Health-Background.png"),
      loadTexture("UI/Health-MainBar.png"),
      loadTexture("UI/Health-EffectBar.png"),
      loadTexture("UI/Health-LowWarning.png"),
      loadTexture("HP_Debuff.png"),
    ]);
    this.#healthBarImages = { background, main, effect, lowWarning, debuff };
    for (const [name, img] of Object.entries(this.#healthBarImages)) {
      if (!img) console.warn(`Health-bar art not found: "${name}"`);
    }
  }

  /**
   * Loads the player banners' art - see #playerBannerImages. The ribbon is
   * the iPad's, wider to make room for the bigger avatars (0x47afa9); it's
   * drawn at -hd size already, though its name doesn't say so.
   */
  async #loadPlayerBannerArt(): Promise<void> {
    const [banner, color, vsBadge] = await Promise.all([
      loadTexture("UI/PlayerBanner-iPad.png"),
      loadTexture("UI/PlayerBanner_Color-iPad.png"),
      loadTexture("VsBadge.png"),
    ]);
    this.#playerBannerImages = { banner, color, vsBadge };
    for (const [name, img] of Object.entries(this.#playerBannerImages)) {
      if (!img) console.warn(`Player banner art not found: "${name}"`);
    }
  }

  /**
   * Loads the players' avatars - see #avatarImages - on an online game's
   * board: a challenge's has none, as in the original (0x4801e2).
   */
  async #loadAvatarArt(): Promise<void> {
    if (!this.#submit) return;
    this.#avatarImages = await Promise.all(
      [0, 1].map(async (side) => {
        const art = avatarArt(this.#avatars[side] ?? null);
        const load = async (path: string) => {
          const img = await loadTexture(path);
          if (!img) console.warn(`Avatar art not found: "${path}"`);
          return img;
        };
        const [picture, color] = await Promise.all([
          load(art.picture),
          load(art.color),
        ]);
        return { picture, color };
      }),
    );
  }

  /** Loads the bio cards' art, and the portrait of each type this board can show - see #unitBioArt. */
  async #loadUnitBioArt(): Promise<void> {
    const pieces = {
      separator: "HelpTooltip_Separator.png",
      wideSeparator: "HelpTooltip_SeparatorWide.png",
      hpInset: "HelpTooltip_InsetHP.png",
      hpBar: "HelpTooltip_HPBar.png",
      hpIcon: "HelpTooltip_HP.png",
      bullet: "HelpTooltip_Bulletpoint.png",
      physicalDamage: "UI/TooltipIcon_PhysDmg.png",
      magicalDamage: "UI/TooltipIcon_MagicDmg.png",
      defense: "UI/TooltipIcon_PhysDef.png",
      resist: "UI/TooltipIcon_MagicRes.png",
      rangeIcon: "UI/TooltipIcon_Range.png",
      rangeTile: "TooltipIcon_RangeTile.png",
      moveIcon: "UI/TooltipIcon_Movement.png",
      moveTile: "TooltipIcon_MovementTile.png",
    } as const;
    const load = async (file: string) => {
      const img = await loadTexture(file);
      if (!img) console.warn(`Unit bio art not found: "${file}"`);
      return img;
    };
    const [background, loaded] = await Promise.all([
      load("HelpTooltip_BG.png"),
      Promise.all(
        Object.entries(pieces).map(
          async ([name, file]) => [name, await load(file)] as const,
        ),
      ),
      ...[...this.#boardTypeNames()].map(async (typeName) => {
        const stats = this.#database.get(typeName);
        if (!stats?.portrait) return;
        const img = await load(stats.portrait);
        if (img) this.#unitBioPortraits.set(typeName, img);
      }),
    ]);
    if (background) {
      this.#unitBioArt = {
        background,
        ...(Object.fromEntries(loaded) as Omit<UnitBioArt, "background">),
      };
    }
  }

  /**
   * Aura types any unit in this puzzle could end up showing: "KnockedOut"
   * (from the rules flag), the "PremiumSquare..." ring for each kind of
   * premium square on the board, plus every buff any type the board can
   * show can inflict via its attack (`attachOnHit`) or heal, each unit
   * type's own aura (the paladin's Defiance), each gear/buff tile's own,
   * and whatever the units start out carrying. Only these get their
   * effect puppet loaded.
   */
  #auraNamesInUse(): Set<string> {
    const names = new Set<string>([KO_AURA]);
    for (const tile of this.game.premiumTiles) {
      const aura = PREMIUM_SQUARE_AURA[tile.type.toLowerCase()];
      if (aura) names.add(aura);
    }
    // What the units start out carrying - a puzzle's preplaced <equip>s,
    // Shields are Down!'s shields - shows from the first frame.
    for (const unit of this.game.units) {
      for (const buff of unit.buffs) names.add(buff.spec.aura);
    }
    // Every tile the board can show - the units on it among them: what its
    // hits attach, what its heals attach, and - for a gear/buff tile - its
    // own aura, which won't show up until it's equipped onto someone, and
    // is ready the instant #deploy() attaches it.
    for (const typeName of this.#boardTypeNames()) {
      const stats = this.#database.get(typeName);
      const item = this.#powerups.get(typeName);
      for (const buff of this.#buffsLeftBy(typeName)) names.add(buff.aura);
      names.add(stats?.aura?.spec.aura ?? "");
      if (stats && stats.resonance > 0) names.add(RESONANCE_AURA);
      const aura = item?.buff?.aura;
      if (aura) names.add(aura);
    }
    names.delete("");
    return names;
  }

  /** What tile `typeName` leaves on a unit when it acts: what its hits attach, what its heals attach, what its heal leaves on an ally it links to (the TF2 medic's ubercharge), and what it gives itself, by striking a crystal (the Sunscour's Glint) or as its turn ends. */
  #buffsLeftBy(typeName: string): BuffSpec[] {
    const stats = this.#database.get(typeName);
    const linked = stats?.heal?.linkedFullHealthAttach;
    return [
      ...(stats?.attack.attachOnHit ?? []),
      ...(stats?.heal?.attachOnHeal ?? []),
      ...(this.#powerups.get(typeName)?.attack.attachOnHit ?? []),
      ...(linked ? [linked] : []),
      ...(stats?.glint ? [stats.glint] : []),
      ...(stats?.autoAttach ? [stats.autoAttach] : []),
    ];
  }

  /**
   * Which `<EquipCategory>` names `unit` currently has equipped, derived
   * from its buffs (an `ActiveBuff.spec.name` is the dock item's own
   * typeName, so this looks each one back up in `#powerups` for the
   * category it carries - a plain combat debuff/buff with no gear behind
   * it, or one whose `#powerups` entry has no `<EquipCategory>`, just adds
   * nothing). Passed into `poseAt()` so equipped gear actually shows on the
   * sprite (sword/shield/helmet swap - see puppet-loader.ts's
   * `resolvePart`), not just its invisible stat buff.
   */
  /** Every unit's buffs as they are now, for #holdAuras. */
  #buffsNow(): Map<number, readonly ActiveBuff[]> {
    return new Map(this.game.units.map((u) => [u.id, u.buffs.slice()]));
  }

  /**
   * After an action: each unit goes on showing the auras it had in
   * `before` until its part of the action lands,
   * `delayOf(unitId)` seconds from now. The original brings each unit's
   * auras into line with its record (FUN_00435120) at the record's own
   * time: an attack's hit as it lands, its shot or chain hop included
   * (0x42ed9c), a cast's (0x4303bd), a heal's at the clip's first Attack
   * tag (0x42f662), a move's once the walk is over (0x42def8). A deploy
   * and an equip do it at once (0x42d944, 0x42ffaa).
   */
  #holdAuras(
    before: ReadonlyMap<number, readonly ActiveBuff[]>,
    delayOf: (unitId: number) => number,
  ): void {
    for (const unit of this.game.units) {
      // A unit the action made shows what it has from the start.
      const was = before.get(unit.id);
      if (!was) continue;
      const holds = this.#auraHolds.get(unit.id) ?? [];
      holds.push({
        untilMs: this.#animMs + delayOf(unit.id) * 1000,
        buffs: was,
      });
      this.#auraHolds.set(unit.id, holds);
    }
  }

  /** The buffs `unit`'s auras show right now - see #holdAuras. */
  #shownBuffs(unit: Unit): readonly ActiveBuff[] {
    const holds = this.#auraHolds.get(unit.id);
    while (holds?.length && holds[0].untilMs <= this.#animMs) holds.shift();
    return holds?.length ? holds[0].buffs : unit.buffs;
  }

  #equipCategories(unit: Unit): Set<string> {
    const categories = new Set<string>();
    for (const buff of unit.buffs) {
      const category = this.#powerups.get(buff.spec.name)?.equipCategory;
      if (category) categories.add(category);
    }
    return categories;
  }

  /**
   * Every category `unit`'s puppet picks its parts by: its gear's (see
   * #equipCategories), plus one for how hurt it looks - only the crystals
   * and the bamboo blocker have parts that answer it, a crystal cracking
   * at HealthMiddle and breaking up at HealthWeak. Read off the HP its bar
   * is showing (#poseHp), since the original sets it whenever the bar
   * updates (FUN_0043d580) and when the puppet is made (FUN_0043e260).
   * Plus CHARGE_CATEGORY while it holds a charge (rules' Unit.charge):
   * the Barbed Crystal's thorns and bright vines. The original sets that
   * one (FUN_0043f740) when the puppet is made (0x43ea21), on an undo
   * (0x42b643) and at once as an attack starts (0x42edd1), from the charges
   * left after it - so a thrown crystal loses its thorns as the throw
   * begins, and only its Attack clip's own OverrideAttachment tags keep
   * them on show until the clip ends.
   */
  #poseCategories(unit: Unit): Set<string> {
    const categories = this.#equipCategories(unit);
    categories.add(
      healthCategory(this.#poseHp(unit, this.#animMs), maxHpOf(unit)),
    );
    if (unit.charge > 0) categories.add(CHARGE_CATEGORY);
    if (this.#beamTarget(unit)) categories.add(LINK_CATEGORY);
    return categories;
  }

  /**
   * The clock `puppet`'s attachment puppets run their Idle loops by (see
   * puppet-loader.ts's AttachmentClock): this board's animation clock, from
   * a start point drawn from the board's random source the first time board
   * unit `unitId` is posed - the original draws one as each puppet is built
   * (0x499357). A dock tile's (no `unitId`) starts at the top. Nothing is
   * drawn for a puppet that has no attachment puppets.
   */
  #attachmentClock(puppet: AnimatedPuppet, unitId?: number): AttachmentClock {
    let phase = 0;
    if (unitId !== undefined && puppet.puppets.size > 0) {
      phase = this.#attachmentPhases.get(unitId) ?? this.#rng();
      this.#attachmentPhases.set(unitId, phase);
    }
    return { seconds: this.#animMs / 1000, phase };
  }

  async #loadPuppets(): Promise<void> {
    // Rack tiles render with the same puppet art as an on-board unit would
    // (units, gear, and buffs all have a <Puppet> with an Idle clip).
    const typeNames = this.#boardTypeNames();
    // And what a heal or a hit leaves on a unit without ever being a tile,
    // for its helper icon: the TF2 medic's ubercharge, the engineer's gun -
    // and what a unit starts out carrying, a puzzle's preplaced <equip>s.
    const worn = this.game.units.flatMap((u) => u.buffs.map((b) => b.spec));
    for (const buff of [
      ...[...typeNames].flatMap((typeName) => this.#buffsLeftBy(typeName)),
      ...worn,
    ]) {
      if (this.#powerups.get(buff.name)?.helperIcon) typeNames.add(buff.name);
    }
    // One clip load per clip file across every unit puppet, so a wraith's
    // four tiers don't fetch the clips they share four times.
    const clips: ClipCache = new Map();
    await Promise.all([
      ...Array.from(typeNames).map(async (typeName) => {
        const puppetPath = this.#puppetPaths.get(typeName);
        if (!puppetPath) {
          console.warn(`No puppet art for "${typeName}" in database.xml`);
          return;
        }
        try {
          this.#animatedPuppets.set(
            typeName,
            await loadAnimatedPuppet(puppetPath, clips),
          );
        } catch (error) {
          console.warn(`Failed to load puppet art for "${typeName}":`, error);
        }
      }),
      // Only a type whose tier can actually climb needs its upgrades: a
      // wraith's, by consuming, a Tribe unit's, enraged, and the TF2
      // sniper's, crouched (#puppetLevel).
      ...Array.from(typeNames)
        .filter((typeName) => {
          const stats = this.#database.get(typeName);
          return stats?.soulLeech || stats?.bloodrage || stats?.autoAttach;
        })
        .map(async (typeName) => {
          const paths = this.#puppetUpgrades.get(typeName) ?? [];
          try {
            this.#upgradePuppets.set(
              typeName,
              await Promise.all(paths.map((p) => loadAnimatedPuppet(p, clips))),
            );
          } catch (error) {
            console.warn(
              `Failed to load upgrade art for "${typeName}":`,
              error,
            );
          }
        }),
      ...Array.from(this.#auraNamesInUse()).map(async (auraName) => {
        const effect = this.#auras.get(auraName)?.effect;
        if (!effect) return;
        try {
          this.#auraPuppets.set(auraName, await loadAnimatedPuppet(effect));
        } catch (error) {
          console.warn(`Failed to load "${auraName}" aura puppet art:`, error);
        }
      }),
      this.#loadCrystalDebuff(clips),
    ]);
  }

  /**
   * The crystal debuff's two puppets, for a board where it can ever show:
   * one with a crystal, and an Assault Boost square to light it.
   */
  async #loadCrystalDebuff(clips: ClipCache): Promise<void> {
    const hasCrystal = this.game.units.some((u) => u.stats.victoryUnit);
    const hasAssault = this.game.premiumTiles.some(
      (t) => t.type.toLowerCase() === "victorydamageadd",
    );
    if (!hasCrystal || !hasAssault) return;
    try {
      const [front, back] = await Promise.all([
        loadAnimatedPuppet(CRYSTAL_DEBUFF_FRONT, clips),
        loadAnimatedPuppet(CRYSTAL_DEBUFF_BACK, clips),
      ]);
      this.#crystalDebuffPuppets = { front, back };
    } catch (error) {
      console.warn("Failed to load the crystal debuff art:", error);
    }
  }

  /**
   * The level `crystal`'s debuff should be at: how many of the other
   * side's standing units are on Assault Boost squares (rules'
   * assaultSquareCount), or 0 once it's knocked out (FUN_00481dd0).
   */
  #crystalDebuffLevel(crystal: Unit): number {
    return crystal.knockedOut
      ? 0
      : assaultSquareCount(this.game, 1 - crystal.player);
  }

  /**
   * Sets every crystal's debuff to the level the board gives it now (see
   * #setCrystalDebuff), changing over `delaySeconds` from now - or at once
   * for null.
   */
  #syncCrystalDebuffs(delaySeconds: number | null): void {
    for (const unit of this.game.units) {
      if (!unit.stats.victoryUnit) continue;
      this.#setCrystalDebuff(
        unit,
        this.#crystalDebuffLevel(unit),
        delaySeconds,
      );
    }
  }

  /**
   * Sets `crystal`'s debuff to `level`, the way the original's FUN_0043f850
   * does. At once (`delaySeconds` null - a board loading, an undo or reset,
   * a turn starting): level 1 loops Idle, level 2 Idle2, anything else
   * hides it. Otherwise only a real change plays, after `delaySeconds`:
   * up to level 1 plays Play then loops Idle; down to it, Death2 then
   * Idle; up to level 2, Play2 then Idle2; down to 0, Death and gone. More
   * than two keeps the level-2 look. Whatever was showing stops where it
   * is until then.
   */
  #setCrystalDebuff(
    crystal: Unit,
    level: number,
    delaySeconds: number | null,
  ): void {
    // A board with no Assault Boost square never shows one.
    const puppets = this.#crystalDebuffPuppets;
    if (!puppets) return;
    const debuff = this.#crystalDebuffs.get(crystal.id) ?? {
      level: 0,
      show: null,
      held: null,
    };
    this.#crystalDebuffs.set(crystal.id, debuff);
    const prev = debuff.level;
    debuff.level = level;
    if (delaySeconds === null) {
      const loop: AnimName | null =
        level === 1 ? "Idle" : level === 2 ? "Idle2" : null;
      debuff.show = loop && { startMs: this.#animMs, clip: null, loop };
      debuff.held = null;
      return;
    }
    let change: { clip: AnimName; loop: AnimName | null } | null = null;
    if (level === 1) {
      if (prev > 1) change = { clip: "Death2", loop: "Idle" };
      else if (prev < 1) change = { clip: "Play", loop: "Idle" };
    } else if (level === 2) {
      if (prev < 2) change = { clip: "Play2", loop: "Idle2" };
    } else if (prev > level) {
      change = { clip: "Death", loop: null };
    }
    if (!change) return;
    // Stopped where it is - for a change still waiting, the pose it held.
    debuff.held = crystalDebuffPose(debuff, puppets.back, this.#animMs);
    debuff.show = {
      startMs: this.#animMs + delaySeconds * 1000,
      ...change,
    };
  }

  /**
   * Loads every unit type the board can show's (#boardTypeNames - on it,
   * or a tile that can be deployed and attack) `<ProjectileInfo>` art up front - the
   * flat `<Art>` sprite or `<Puppet>` its ranged attack fires, *and* its
   * `<ImpactEffect>` puppet (see #projectileSpecs), for both its normal
   * and its big `<ProjectileInfoBig>` spec, so neither
   * #spawnProjectile nor #spawnCastEffect ever has to fetch anything the
   * first time a unit actually attacks. Skipping this for ImpactEffect
   * specifically caused a real mid-combat stutter/freeze: bazooka/
   * grenadier/tf2a-soldier/tf2a-demoman's explosion puppets run a dozen-odd
   * full-size HD texture frames each (Annihilator/Grenadier/DemoExplosion),
   * and #spawnCastEffect used to fetch + decode all of them for the first
   * time right as the attack landed, mid-animation, instead of during this
   * already-tolerated startup load. A `<Puppet>`-driven projectile (as
   * opposed to a flat `<Art>` sprite) is flattened to its one resolved
   * image right here (see flattenToImage) - #activeProjectiles never deals
   * with a real AnimatedPuppet, only plain images, keyed by whichever of
   * `art`/`puppetPath` it came from. A type with no ProjectileSpec, or
   * whose art fails to load, just never gets a projectile/impact burst
   * drawn (its hit still lands at the correct time either way - see
   * #attack()).
   */
  async #loadProjectileArt(): Promise<void> {
    const typeNames = this.#boardTypeNames();
    await Promise.all(
      Array.from(typeNames).map(async (typeName) => {
        const base = this.#projectileSpecs.get(typeName);
        if (!base) return;
        // Its normal spec, plus the <ProjectileInfoBig> its big attack
        // fires instead if it has one (the pyro's fireball).
        for (const spec of base.big ? [base, base.big] : [base]) {
          try {
            if (spec.art && !this.#projectileTextures.has(spec.art)) {
              const img = await loadTexture(spec.art);
              if (img) this.#projectileTextures.set(spec.art, img);
              else console.warn(`Projectile art not found: "${spec.art}"`);
            } else if (
              spec.puppetPath &&
              !this.#projectileTextures.has(spec.puppetPath)
            ) {
              const puppet = await loadAnimatedPuppet(spec.puppetPath);
              const sounds = puppet.soundTags.Idle;
              if (sounds) this.#projectileSounds.set(spec.puppetPath, sounds);
              const image = flattenToImage(puppet);
              if (image) this.#projectileTextures.set(spec.puppetPath, image);
              else {
                console.warn(
                  `Projectile puppet "${spec.puppetPath}" has no default attachment image`,
                );
              }
              // Every puppet-driven projectile in the shipped data (grenade/
              // bazooka-rocket/axe/thrown-knife) carries its own
              // <Replacement category="weapon"> right on this one Part - see
              // flattenToImage. Cached separately only when it actually
              // resolves to a different image than the default, so a
              // hypothetical puppet with no weapon replacement at all (none
              // exist today) would just resolve right back to `image` and be
              // skipped here, same "don't guess at the unknown" fallback as
              // everywhere else art can fail.
              const upgradedImage = flattenToImage(puppet, "weapon");
              if (upgradedImage && upgradedImage !== image) {
                this.#projectileTextures.set(
                  upgradedProjectileKey(spec.puppetPath),
                  upgradedImage,
                );
              }
            }
            // <LaunchArt>/<LaunchArt2>: a chain's bolt frames or a Direct
            // shot's flash - a plain sprite, or (the pyro's flame) an effect
            // puppet, preloaded under its path minus ".Puppet" the same way
            // #spawnLaunchArt asks for it.
            for (const path of [spec.launchArt, spec.launchArt2]) {
              if (!path) continue;
              const puppetPath = launchPuppetPath(path);
              if (puppetPath) {
                await this.#loadCastEffectPuppet(puppetPath, true);
              } else if (!this.#projectileTextures.has(path)) {
                const img = await loadTexture(path);
                if (img) this.#projectileTextures.set(path, img);
                else console.warn(`Launch art not found: "${path}"`);
              }
            }
            if (
              spec.impactEffect &&
              !this.#castEffectPuppets.has(spec.impactEffect)
            ) {
              this.#castEffectPuppets.set(
                spec.impactEffect,
                await loadEffect(spec.impactEffect),
              );
            }
          } catch (error) {
            console.warn(
              `Failed to load projectile art for "${typeName}":`,
              error,
            );
          }
        }
      }),
    );
  }

  /** Loads this puzzle's board-art image (see #boardArtFile), if it has one - falls back to render.ts's flat checkerboard if not, or if the image fails to load (logged, not crashed, same as a missing puppet). */
  async #loadBoardArt(): Promise<void> {
    if (!this.#boardArtFile) return;
    this.#boardImage = await loadTexture(`${this.#boardArtFile}.png`);
    if (!this.#boardImage) {
      console.warn(`Board art not found: "${this.#boardArtFile}"`);
    }
  }

  /**
   * Redraws with freshly-sampled animation poses. Mostly read-only, but
   * also retires one-shot animations (Select/Move/Attack/...) once their
   * clip has finished playing, reverting that unit to its looping rest
   * pose - this is the one place that happens, so it has to run every
   * frame regardless of game-state changes. `nowMs` is a
   * DOMHighResTimeStamp (e.g. from requestAnimationFrame or
   * performance.now()) - real time; this advances the internal virtual
   * #animMs clock by that much real time, slowed while a knockout's slow
   * motion is on (see KO_TIME_SCALE), and every unit's animation is
   * sampled against #animMs, not `nowMs` directly.
   *
   * Guarded against re-entering itself mid-call: #advanceProjectiles below
   * can trigger #loadAndPushCastEffect, which is deliberately refresh-free
   * for exactly this reason, but this guard is the last line of defense
   * against a *future* change accidentally calling back into #refresh()/
   * render() from somewhere in this method's own body - confirmed live
   * that doing so recurses synchronously (once the callee has nothing left
   * to `await`) rather than merely scheduling a redundant redraw, which
   * hangs the tab, not just wastes a frame.
   */
  render(nowMs: number): void {
    if (this.#isRendering) return;
    this.#isRendering = true;
    try {
      this.#renderInner(nowMs);
    } finally {
      this.#isRendering = false;
    }
  }

  /**
   * Brings #resonating into line with the board: the units their
   * neighbours' Resonance adds to (rules' resonanceBonus). The rules have a
   * unit on its new square, or knocked out, from the moment the action is
   * made, so this waits until nobody is still on the way there on screen -
   * walking, teleporting, rising from a body, or about to be hit.
   */
  #updateResonating(): void {
    const { units } = this.game;
    const underway = units.some(
      (u) =>
        this.#animState.get(u.id)?.name === "Move" ||
        this.#teleports.has(u.id) ||
        this.#raisedAppearMs.has(u.id) ||
        (this.#premiumRingHeldUntilMs.get(u.id) ?? 0) > this.#animMs,
    );
    if (underway) return;
    this.#resonating = new Set(
      units
        .filter((u) => !u.knockedOut && resonanceBonus(this.game, u) > 0)
        .map((u) => u.id),
    );
  }

  #renderInner(nowMs: number): void {
    // Timestamps come from two clocks - a click's #refresh passes
    // performance.now(), the frame loop requestAnimationFrame's frame time -
    // and the next frame's can be a few ms earlier than a click just
    // handled. Never run the animation clock backwards for that: a clip
    // that had just started would drop back to its rest pose for a frame
    // and replay its opening sound tags when it came back.
    const realDeltaMs =
      this.#lastRealMs === null ? 0 : Math.max(0, nowMs - this.#lastRealMs);
    this.#lastRealMs = Math.max(this.#lastRealMs ?? nowMs, nowMs);
    // Like the original's scheduler, a frame runs at the speed in force
    // as it starts.
    const slow = this.#slowMotion;
    const slowed = slow !== null && this.#animMs >= slow.startsAtMs;
    if (slowed) slow.started = true;
    this.#animMs += realDeltaMs * (slowed ? KO_TIME_SCALE : 1);
    if (slow && this.#animMs >= slow.endsAtMs) this.#slowMotion = null;

    // Checked every frame rather than from #refresh(): a challenge can end
    // from outside any board action - challenge00B's "tap the note to
    // concede" hangs its <defeat/> on a dialog tap, which never goes
    // through #refresh() at all - and this is the one place everything
    // passes through.
    this.#syncGameOverEffects();
    this.#syncBoardMusic();
    // A card held as the win lands goes with it, even if the mouse never
    // moves again to report it.
    if (this.boardLocked) this.#holdUnitBio(null);

    const poses = new Map<number, PuppetPose>();
    const visualPositions = new Map<number, GridPos>();
    /** The clip each unit with a puppet shows this frame - where its bones are. */
    const clips = new Map<number, { name: AnimName; localT: number }>();
    const unitOpacity = new Map<number, number>();
    const facings = new Map<number, 1 | -1>();
    const artOffsets = new Map<number, { x: number; y: number }>();
    const unitScales = new Map<number, number>();
    const unitHops = new Map<number, { lift: number; spin: number }>();
    const auraPoses = new Map<number, AuraDraw[]>();
    const healthBarOpacity = new Map<number, number>();
    const helperIcons = new Map<number, HelperIconDraw[]>();
    const helperIconOpacity = fadeOpacity(this.#helperIconFade, this.#animMs);
    const displayHp = new Map<number, number>();
    const effectHp = new Map<number, number>();
    const healthBarLoss = new Map<number, number>();

    // Units gone from rules state stay drawn until their fade-out is done.
    this.#fadingBodies = this.#fadingBodies.filter(
      (b) => this.#animMs < b.fadeStartMs + DEATH_FADE_SECONDS * 1000,
    );
    for (const b of this.#fadingBodies) {
      const elapsed = (this.#animMs - b.fadeStartMs) / 1000;
      if (elapsed > 0) {
        unitOpacity.set(b.unit.id, 1 - elapsed / DEATH_FADE_SECONDS);
      }
    }
    // And units a train has taken off the board, until they're carried away.
    this.#trainDrags = this.#trainDrags.filter(
      (d) => this.#animMs < d.dragStartMs + TRAIN_DRAG_SECONDS * 1000,
    );
    const units = [
      ...this.game.units,
      ...this.#fadingBodies.map((b) => b.unit),
      ...this.#trainDrags.map((d) => d.unit),
    ];

    this.#updateResonating();
    for (const unit of units) {
      this.#changeLook(unit);
      const puppet = this.#unitPuppet(unit);
      const drag = this.#trainDrags.find((d) => d.unit === unit);
      let animName: AnimName | undefined;
      if (drag?.frozenPose) {
        // Frozen as its train set off: no clip runs on it, and no cue.
        poses.set(unit.id, drag.frozenPose);
      } else if (puppet) {
        // Runs first so a just-finished one-shot's #animState entry is
        // already cleared below before #currentFacing() reads it - that's
        // what makes facing snap back to teamFacing() the instant a Move/
        // Attack ends, rather than sticking on its last direction.
        const anim = this.#currentAnim(unit, puppet, this.#animMs);
        animName = anim.name;
        clips.set(unit.id, anim);
        if (this.#observer?.unitClip) {
          // #animState's start only belongs to the clip on show when the
          // names match: a unit whose flinch is scheduled for the
          // attacker's impact frame is still in its rest loop until then.
          const tracked = this.#animState.get(unit.id);
          this.#observer.unitClip(
            unit,
            {
              name: anim.name,
              localT: anim.localT,
              startMs:
                anim.startMs ??
                (tracked?.name === anim.name ? tracked.startMs : undefined),
            },
            this.#animMs,
            puppet,
          );
        }
        poses.set(
          unit.id,
          poseAt(
            puppet,
            anim.name,
            anim.localT,
            this.#poseCategories(unit),
            playerColor(unit.player, this.#colors),
            this.#attachmentClock(puppet, unit.id),
            this.#clipBlendAt(unit, puppet, this.#animMs),
          ),
        );
        this.#triggerSounds(unit, puppet, anim);
        this.#triggerBoneEffects(unit, puppet, anim);
        if (anim.pos) visualPositions.set(unit.id, anim.pos);
        if (anim.hop) unitHops.set(unit.id, anim.hop);
        if (drag && this.#animMs >= drag.frozenMs) {
          drag.frozenPose = poses.get(unit.id)!;
        }
      }
      if (drag) {
        const carried = (this.#animMs - drag.dragStartMs) / 1000;
        if (carried > 0) {
          unitHops.set(unit.id, {
            lift:
              (-TRAIN_DRAG_POINTS * HD_PX_PER_POINT * carried) /
              TRAIN_DRAG_SECONDS,
            spin: 0,
          });
        }
      }
      // The bar showing for an HP change or a touch: fading in, up, or
      // fading out.
      const barOpacity = this.#healthBarOpacityOf(unit.id);
      if (barOpacity !== null) {
        healthBarOpacity.set(unit.id, barOpacity);
        // The share of it a lowered max took (the original's 100 -
        // maxPercent), by the buffs it's showing - so it comes with the
        // hit that put the Monk's debuff on, as the aura does.
        const shown = { ...unit, buffs: [...this.#shownBuffs(unit)] };
        const loss = 1 - maxHpOf(shown) / maxHpOf(shown, true);
        if (loss > 0) healthBarLoss.set(unit.id, loss);
      }
      // Samples this unit's health bar on its way to its new value (see
      // #playEventReactions' #healthBarAnims.set), if it's not there yet.
      const hpAnim = this.#healthBarAnims.get(unit.id);
      const elapsed = hpAnim
        ? (this.#animMs - hpAnim.startMs) / 1000
        : Infinity;
      if (
        hpAnim &&
        elapsed < HEALTH_BAR_TRAIL_DELAY_SECONDS + HEALTH_BAR_TRAIL_SECONDS
      ) {
        // Before the hit visually lands (the attacker's still mid-windup,
        // or a volley's still firing) the bar stays hidden, and if it's
        // showing anyway - for a touch - it's still the pre-hit HP, not the
        // result rules state already holds.
        const { fill, trail } = barMotion(hpAnim.from, hpAnim.to, elapsed);
        displayHp.set(unit.id, fill);
        effectHp.set(unit.id, trail);
      }
      // Mid-TeleportSwap: still on (and fading from) the tile it left, or
      // not drawn at all, until it lands on the one rules state already has
      // it on - see #allyAbility. Settled before facing, which reads it.
      const teleport = this.#teleports.get(unit.id);
      if (teleport) {
        const t = (this.#animMs - teleport.startMs) / 1000;
        if (t >= teleport.schedule.arrive) {
          this.#teleports.delete(unit.id);
        } else {
          visualPositions.set(unit.id, teleport.from);
          unitOpacity.set(unit.id, teleportOpacity(t, teleport.schedule));
        }
      }
      // Raised from a body and not shown yet - see #raisedAppearMs.
      const appearsAtMs = this.#raisedAppearMs.get(unit.id);
      if (appearsAtMs !== undefined) {
        if (this.#animMs >= appearsAtMs) this.#raisedAppearMs.delete(unit.id);
        else unitOpacity.set(unit.id, 0);
      }
      const facing = this.#currentFacing(unit);
      facings.set(unit.id, facing);
      if (puppet) {
        artOffsets.set(unit.id, this.#artOffset(unit, puppet, facing));
        if (helperIconOpacity > 0) {
          helperIcons.set(unit.id, this.#helperIconDraws(unit, puppet, facing));
        }
      }
      const popStartMs = this.#deployPops.get(unit.id);
      if (popStartMs !== undefined) {
        const t = (this.#animMs - popStartMs) / 1000 / DEPLOY_POP_SECONDS;
        if (t >= 1) {
          this.#deployPops.delete(unit.id);
        } else {
          unitScales.set(
            unit.id,
            DEPLOY_POP_SCALE + (1 - DEPLOY_POP_SCALE) * t,
          );
        }
      }

      // A body on its way out - stomped, or a <DiesOnKnockOut/> unit - shows
      // none from the moment its Death starts: the anim player's Death case
      // clears all 27 aura slots at that delay (FUN_00449820 at
      // 0x44a9f8-0x44aa1c), each playing its way out.
      const dying = this.#fadingBodies.find((b) => b.unit === unit);
      const clearing = !!dying && this.#animMs >= dying.fadeStartMs;
      const shownBuffs = clearing ? [] : this.#shownBuffs(unit);
      // The aura that comes from its state and not a buff. "KnockedOut"
      // once its fall animation is actually playing: gated on animName, not
      // the raw unit.knockedOut rules flag - that flag flips instantly on
      // hit resolution, but #currentAnim holds a pending KnockedOut at plain
      // Idle until the attacker's impact frame, and the ring should land
      // with that hit. Otherwise its own aura's ring while it's standing -
      // the paladin's Defiance, under her: an action's record has it only
      // for a unit that isn't knocked out (0x42a237). The remake's own
      // Shardbound have their Resonance's the same way.
      const stateAura = clearing
        ? undefined
        : animName === "KnockedOut" || animName === "KnockedOutIdle"
          ? KO_AURA
          : (unit.stats.aura?.spec.aura ??
            (this.#resonating.has(unit.id) ? RESONANCE_AURA : undefined));
      // The coloured ring for a premium square the unit is standing on. Its
      // tile key is committed only once the unit has *stopped* moving there
      // (still mid-Move -> leave last frame's value be, so the ring stays
      // hidden until the walk finishes), and the instant it commits a new
      // square the ring's one-shot "Play" entrance is armed (see
      // #premiumAuraPlayStartMs / the draw loop below). The ring is drawn
      // only for the committed square, so it pops in *with* that entrance
      // on landing rather than trailing the sprite across the board. A KO'd
      // unit drops it. A teleport counts as still moving until it lands, and
      // a raised unit until it appears.
      // A unit a hit is about to knock back or knock out keeps the ring it
      // had - on the square it's still standing on, on screen - until the
      // hit lands (#premiumRingHeldUntilMs).
      const midMove =
        this.#animState.get(unit.id)?.name === "Move" ||
        this.#teleports.has(unit.id) ||
        this.#raisedAppearMs.has(unit.id);
      const heldUntil = this.#premiumRingHeldUntilMs.get(unit.id);
      const awaitingHit = heldUntil !== undefined && this.#animMs < heldUntil;
      if (!awaitingHit) this.#premiumRingHeldUntilMs.delete(unit.id);
      const onTile = unit.knockedOut
        ? undefined
        : this.game.premiumTiles.find((t) => t.x === unit.x && t.y === unit.y);
      const premiumKey =
        onTile && PREMIUM_SQUARE_AURA[onTile.type.toLowerCase()]
          ? `${unit.x},${unit.y}`
          : null;
      if (
        !midMove &&
        !awaitingHit &&
        this.#premiumAuraTileKey.get(unit.id) !== premiumKey
      ) {
        const firstObservation = !this.#premiumAuraTileKey.has(unit.id);
        this.#premiumAuraTileKey.set(unit.id, premiumKey);
        this.#premiumAuraSoundT.delete(unit.id);
        if (premiumKey !== null && !firstObservation) {
          this.#premiumAuraPlayStartMs.set(unit.id, this.#animMs);
        } else {
          this.#premiumAuraPlayStartMs.delete(unit.id);
        }
      }
      const committedPremiumKey = this.#premiumAuraTileKey.get(unit.id) ?? null;
      // Leaving a square, it keeps the old ring for the whole walk: both
      // the old ring's exit and the new one's entrance are scheduled for
      // the walk's end (0x42de42, 0x42de62).
      const ringTile = this.game.premiumTiles.find(
        (t) => `${t.x},${t.y}` === committedPremiumKey,
      );
      const premiumAura = ringTile
        ? PREMIUM_SQUARE_AURA[ringTile.type.toLowerCase()]
        : undefined;

      // Each hangs off the unit's own box (see #auraOffset), so a unit
      // whose art didn't load shows none.
      const draws: AuraDraw[] = [];
      const ringInfo = premiumAura ? this.#auras.get(premiumAura) : undefined;
      const ringPuppet = premiumAura
        ? this.#auraPuppets.get(premiumAura)
        : undefined;
      let ringDrawn: string | undefined;
      if (puppet && ringPuppet && ringInfo) {
        ringDrawn = premiumAura;
        // A ring plays its one-shot "Play" entrance for that clip's own
        // length once armed, then falls to the looping Idle.
        const playStart = this.#premiumAuraPlayStartMs.get(unit.id);
        let clip: AnimName = "Idle";
        let localT: number;
        if (playStart !== undefined) {
          const playDur = clipDuration(ringPuppet, "Play");
          const elapsed = (this.#animMs - playStart) / 1000;
          if (playDur > 0 && elapsed < playDur) {
            clip = "Play";
            localT = elapsed;
            // Its landing chime (DWF_Premium_Square, Game_Land_Sword...).
            for (const sound of crossedSoundTags(
              ringPuppet.soundTags.Play,
              this.#premiumAuraSoundT.get(unit.id),
              localT,
            )) {
              playSound(sound);
            }
            this.#premiumAuraSoundT.set(unit.id, localT);
          } else {
            this.#premiumAuraPlayStartMs.delete(unit.id);
            const idleDur = clipDuration(ringPuppet, "Idle");
            localT = idleDur > 0 ? (this.#animMs / 1000) % idleDur : 0;
          }
        } else {
          const idleDur = clipDuration(ringPuppet, "Idle");
          localT = idleDur > 0 ? (this.#animMs / 1000) % idleDur : 0;
        }
        draws.push({
          pose: poseAt(ringPuppet, clip, localT),
          zOrder: ringInfo.zOrder,
          at: this.#auraOffset(
            unit,
            puppet,
            ringPuppet,
            ringInfo.offsetY,
            facing,
          ),
        });
      }
      // The ring it just left plays its Death and goes (0x43f655).
      const lastRing = this.#premiumRingShown.get(unit.id);
      if (lastRing && lastRing !== ringDrawn) {
        this.#premiumRingExits.set(unit.id, {
          name: lastRing,
          startMs: this.#animMs,
        });
      }
      if (ringDrawn) this.#premiumRingShown.set(unit.id, ringDrawn);
      else this.#premiumRingShown.delete(unit.id);
      const ringExit = this.#premiumRingExits.get(unit.id);
      if (ringExit && puppet) {
        const exitPuppet = this.#auraPuppets.get(ringExit.name)!;
        const exitInfo = this.#auras.get(ringExit.name)!;
        const t = (this.#animMs - ringExit.startMs) / 1000;
        if (t < clipDuration(exitPuppet, "Death")) {
          draws.push({
            pose: poseAt(exitPuppet, "Death", t),
            zOrder: exitInfo.zOrder,
            at: this.#auraOffset(
              unit,
              puppet,
              exitPuppet,
              exitInfo.offsetY,
              facing,
            ),
          });
        } else {
          this.#premiumRingExits.delete(unit.id);
        }
      }
      // Every other aura goes through the original's one routine
      // (FUN_0043d920): a copy for each buff of it, up to its MaxCount -
      // one, for all but the combo wisps - playing Play as it comes and
      // going by its Death clip or a fade, drawn on its way out after its
      // buffs have gone. Seen at 0 too, so its first buff comes in.
      for (const [name, info] of this.#auras) {
        const auraPuppet = this.#auraPuppets.get(name);
        if (!puppet || !auraPuppet) continue;
        const slots = Math.max(info.maxCount, 1);
        const showing = (buffs: readonly ActiveBuff[]) =>
          name === stateAura
            ? 1
            : Math.min(slots, buffs.filter((b) => b.spec.aura === name).length);
        const count = AURAS_GONE_AT_ONCE.has(name)
          ? Math.min(showing(shownBuffs), showing(unit.buffs))
          : showing(shownBuffs);
        const key = `${unit.id}:${name}`;
        let counted = this.#countedAuras.get(key);
        if (!counted) {
          counted = { count, from: count, changedMs: null, leaving: [] };
        } else if (counted.count !== count) {
          const stoppedMs = counted.frozenMs ?? this.#animMs;
          counted = {
            count,
            from: counted.count,
            changedMs: this.#animMs,
            leaving: countedAuraPoses(counted, auraPuppet, stoppedMs).slice(
              count,
              counted.count,
            ),
          };
        }
        this.#countedAuras.set(key, counted);
        if (showing(clearing ? [] : unit.buffs) !== count) {
          counted.frozenMs ??= this.#animMs;
        } else {
          delete counted.frozenMs;
        }
        // A shield's shatter, on its Death clip's first frame, comes with
        // the shards.
        if (counted.changedMs !== null && counted.count < counted.from) {
          const exitT = (this.#animMs - counted.changedMs) / 1000;
          for (const sound of crossedSoundTags(
            auraPuppet.soundTags.Death,
            counted.exitT,
            exitT,
          )) {
            playSound(sound);
          }
          counted.exitT = exitT;
        }
        const at = this.#auraOffset(
          unit,
          puppet,
          auraPuppet,
          info.offsetY,
          facing,
        );
        const squash = SQUASHED_AURAS.has(name)
          ? auraSquash(counted, this.#animMs)
          : undefined;
        for (const pose of countedAuraPoses(
          counted,
          auraPuppet,
          counted.frozenMs ?? this.#animMs,
        )) {
          draws.push({
            pose,
            zOrder: info.zOrder,
            at,
            // The node scales about its own position, where it stands off
            // the art by the puppet's corner offset.
            ...(squash && {
              squash: {
                ...squash,
                about: {
                  x: facing * auraPuppet.cornerOffset.x,
                  y: -auraPuppet.cornerOffset.y,
                },
              },
            }),
          });
        }
      }
      // A crystal's debuff, behind it and in front of it, the two puppets
      // playing the same clips. Both sit at the crystal node's anchor x on
      // its bottom edge (0x43eac0-0x43eaee), where an aura with no OffsetY
      // goes.
      const debuff = this.#crystalDebuffs.get(unit.id);
      if (debuff && puppet) {
        const effects = this.#crystalDebuffPuppets!;
        for (const [effect, zOrder] of [
          [effects.back, CRYSTAL_DEBUFF_BACK_Z],
          [effects.front, CRYSTAL_DEBUFF_FRONT_Z],
        ] as const) {
          const shown = crystalDebuffPose(debuff, effect, this.#animMs);
          if (!shown) continue;
          draws.push({
            pose: poseAt(effect, shown.clip, shown.t),
            zOrder,
            at: this.#auraOffset(unit, puppet, effect, 0, facing),
          });
        }
      }
      if (draws.length > 0) auraPoses.set(unit.id, draws);
    }

    // Each dock/hand tile shows its type's full-health rest pose (IdleFull -
    // a tile is always an untouched, full-hp unit), looping on the same
    // virtual clock as everything else - see render.ts's #drawHandTiles.
    // The one readied slot instead plays its "Select" clip from the moment
    // it was picked, looping it for as long as it stays readied (Select has
    // no dedicated held pose - same as a board unit's IdleActive). poseAt
    // falls back to plain Idle for a puppet missing the requested clip. A
    // slot being dragged toward the board is skipped here entirely - it's
    // drawn at the pointer instead (see `handDrag` below).
    const handPoses = new Map<number, PuppetPose>();
    // Every tile on the rack, in the air toward it, or being dragged off it
    // belongs to the person playing, so they all wear that side's uniform -
    // the same colour the units those tiles deploy into are drawn in.
    const handColor = playerColor(this.#me, this.#colors);
    const inFlight = this.#slotsInFlight();
    this.#hand.forEach((typeName, i) => {
      if (typeName === null) return;
      if (this.#handDrag?.handIndex === i) return;
      // Drawn mid-air by #tileFlightDraws until it lands in the slot.
      if (inFlight.has(i)) return;
      const puppet = this.#animatedPuppets.get(typeName);
      if (!puppet) return;
      const selected =
        i === this.#selectedHandIndex && this.#handSelectStartMs !== null;
      // A respawned tile plays its Revived clip through once as it lands.
      const revivedMs = this.#dockRevivals.get(i);
      const reviving =
        revivedMs !== undefined &&
        this.#animMs - revivedMs < clipDuration(puppet, "Revived") * 1000;
      const clip: AnimName = selected
        ? "Select"
        : reviving
          ? "Revived"
          : this.tilesAsleep
            ? "Sleep"
            : "IdleFull";
      const elapsed = selected
        ? (this.#animMs - (this.#handSelectStartMs as number)) / 1000
        : reviving
          ? (this.#animMs - revivedMs) / 1000
          : this.#animMs / 1000;
      const dur = clipDuration(puppet, clip);
      const localT = dur > 0 ? elapsed % dur : 0;
      handPoses.set(
        i,
        poseAt(
          puppet,
          clip,
          localT,
          undefined,
          handColor,
          this.#attachmentClock(puppet),
        ),
      );
    });

    // The dock tile the player is currently dragging toward the board: its
    // "PickedUp" loop, sampled from the drag's start, plus where to draw it
    // (the pointer). Looped like Select - PickedUp has no dedicated held
    // pose either. poseAt falls back to plain Idle if the puppet lacks it.
    let handDrag: { pose: PuppetPose; x: number; y: number } | null = null;
    if (this.#handDrag) {
      const puppet = this.#animatedPuppets.get(this.#handDrag.typeName);
      if (puppet) {
        const dur = clipDuration(puppet, "PickedUp");
        const elapsed = (this.#animMs - this.#handDrag.startMs) / 1000;
        const localT = dur > 0 ? elapsed % dur : 0;
        handDrag = {
          pose: poseAt(
            puppet,
            "PickedUp",
            localT,
            undefined,
            handColor,
            this.#attachmentClock(puppet),
          ),
          x: this.#handDrag.x,
          y: this.#handDrag.y,
        };
      }
    }

    // Every in-flight power VFX (no owning unit - see #spawnCastEffect),
    // pose-sampled at its own "Play" one-shot (falling back to a flat
    // CAST_EFFECT_FALLBACK_SECONDS lifetime for a puppet with no Play clip,
    // e.g. one built from a plain looping Idle), and pruned once that's run
    // out.
    const castEffects: CastEffectDraw[] = [];
    this.#castEffects = this.#castEffects.filter((effect) => {
      const elapsed = (this.#animMs - effect.startMs) / 1000;
      if (elapsed < 0) return true; // scheduled for later - keep, don't draw yet
      const playDur = clipDuration(effect.puppet, "Play");
      const lifetime = playDur > 0 ? playDur : CAST_EFFECT_FALLBACK_SECONDS;
      if (elapsed >= lifetime) return false;
      const clip: AnimName = playDur > 0 ? "Play" : "Idle";
      const idleDur = clipDuration(effect.puppet, "Idle");
      const localT =
        clip === "Play" ? elapsed : idleDur > 0 ? elapsed % idleDur : 0;
      if (clip === "Play") this.#triggerCastEffectTags(effect, localT);
      castEffects.push({
        layer: effect.layer,
        pose: poseAt(effect.puppet, clip, localT),
        x: effect.x,
        y: effect.y,
        scale: effect.scale,
        ...effect.placement,
        aimOrigin: effect.placement.aimAt
          ? effect.puppet.cornerOffset
          : undefined,
      });
      return true;
    });

    // The switch on every SendTrain square: still on its Idle, unless a
    // train it sent is running, when it plays its Play (lighting its
    // beacon) from when the train sets off, back to Idle once that's done.
    const switches: SwitchDraw[] = [];
    const switchPuppet = this.#switchPuppet();
    for (const tile of this.game.premiumTiles) {
      if (!switchPuppet || !isSendTrain(tile)) continue;
      const playMs = this.#switchPlays.get(`${tile.x},${tile.y}`);
      const t = playMs === undefined ? -1 : (this.#animMs - playMs) / 1000;
      const playing = t >= 0 && t < clipDuration(switchPuppet, "Play");
      switches.push({
        x: tile.x,
        y: tile.y,
        pose: poseAt(
          switchPuppet,
          playing ? "Play" : "Idle",
          playing ? t : 0,
          undefined,
          SWITCH_COLOR,
        ),
      });
    }
    // Each train running: its Play once (its sound with it), then its
    // Idle loop, the way a puppet drops into its rest clip once a clip's
    // done (FUN_00497bb0) - for the shipped train, the same frames.
    const trains: TrainDraw[] = [];
    const trainPuppet = this.#trainPuppet();
    this.#trainRuns = this.#trainRuns.filter((run) => {
      const t = (this.#animMs - run.startMs) / 1000;
      if (t >= TRAIN_SECONDS) return false;
      if (t < 0 || !trainPuppet) return true;
      for (const name of crossedSoundTags(
        trainPuppet.soundTags.Play,
        run.lastT,
        t,
      )) {
        playSound(name);
      }
      run.lastT = t;
      const playSeconds = clipDuration(trainPuppet, "Play");
      const idleSeconds = clipDuration(trainPuppet, "Idle");
      trains.push({
        column: run.column,
        progress: t / TRAIN_SECONDS,
        pose:
          t < playSeconds
            ? poseAt(trainPuppet, "Play", t)
            : poseAt(
                trainPuppet,
                "Idle",
                idleSeconds > 0 ? (t - playSeconds) % idleSeconds : 0,
              ),
        facing: teamFacing(run.owner),
      });
      return true;
    });

    // TeleportSwap smoke (see #allyAbility): both halves of each puff on its
    // tile, sampled on the shared clock and dropped once it has blown away.
    // One the swap cued for later is kept but not drawn yet.
    const smokePuffs: SmokePuffDraw[] = [];
    this.#smokePuffs = this.#smokePuffs.filter((puff) => {
      const sample = sampleSmokePuff((this.#animMs - puff.startMs) / 1000);
      if (!sample) return this.#animMs < puff.startMs;
      const halves = [
        ["back", this.#smokeImages.top],
        ["front", this.#smokeImages.bottom],
      ] as const;
      for (const [layer, image] of halves) {
        if (image) {
          smokePuffs.push({ image, layer, x: puff.x, y: puff.y, ...sample });
        }
      }
      return true;
    });

    // Sounds cued for later (a swap's smoke bombs), on the same clock as
    // everything they go with.
    this.#scheduledSounds = this.#scheduledSounds.filter((cue) => {
      if (this.#animMs < cue.atMs) return true;
      playSound(cue.filename);
      return false;
    });

    // Every floating damage/heal number, advanced and pruned. One whose
    // startMs is still in the future is a hit that hasn't landed yet: kept,
    // but not drawn until then (same scheduling as a cast effect).
    const flyouts: FlyoutDraw[] = [];
    this.#flyouts = this.#flyouts.filter((f) => {
      const elapsed = (this.#animMs - f.startMs) / 1000;
      if (elapsed >= FLYOUT_SECONDS) return false;
      if (elapsed < 0) return true;
      const loaded = this.#flyoutFonts.get(f.fontName);
      if (!loaded) return false;
      const t = elapsed / FLYOUT_SECONDS;

      // One continuous damped settle: up, slight overshoot, bounce back,
      // come to rest - see FLYOUT_SETTLE_HZ.
      const rise =
        FLYOUT_RISE_TILES *
        (1 -
          Math.exp(-FLYOUT_SETTLE_DECAY * elapsed) *
            Math.cos(2 * Math.PI * FLYOUT_SETTLE_HZ * elapsed));

      const fadeOutFrom = 1 - FLYOUT_FADE_OUT;
      const alpha =
        t < FLYOUT_FADE_IN
          ? t / FLYOUT_FADE_IN
          : t < fadeOutFrom
            ? 1
            : 1 - (t - fadeOutFrom) / FLYOUT_FADE_OUT;

      flyouts.push({
        text: f.text,
        font: loaded.font,
        page: loaded.page,
        x: f.x,
        y: f.y,
        rise,
        alpha,
      });
      return true;
    });

    // Every heal cross, advanced and pruned the same way - see
    // HEAL_CROSS_OFFSETS_POINTS for its motion.
    const healCrosses: HealCrossDraw[] = [];
    this.#healCrosses = this.#healCrosses.filter((c) => {
      const t = (this.#animMs - c.startMs) / 1000;
      if (t >= HEAL_CROSS_SECONDS) return false;
      if (t < 0) return true;
      const offset = HEAL_CROSS_OFFSETS_POINTS[c.index]!;
      const shrinkSeconds = HEAL_CROSS_SECONDS - HEAL_CROSS_GROW_SECONDS;
      const swing = 1 - HEAL_CROSS_MIN_SCALE;
      const fadeOutFrom = HEAL_CROSS_SECONDS - HEAL_CROSS_FADE_SECONDS;
      healCrosses.push({
        x: c.x,
        y: c.y,
        offsetPoints: {
          x: offset.x,
          y: offset.y + (HEAL_CROSS_RISE_POINTS * t) / HEAL_CROSS_SECONDS,
        },
        scale:
          t < HEAL_CROSS_GROW_SECONDS
            ? HEAL_CROSS_MIN_SCALE + (swing * t) / HEAL_CROSS_GROW_SECONDS
            : 1 - (swing * (t - HEAL_CROSS_GROW_SECONDS)) / shrinkSeconds,
        alpha:
          t < HEAL_CROSS_FADE_SECONDS
            ? t / HEAL_CROSS_FADE_SECONDS
            : t < fadeOutFrom
              ? 1
              : (HEAL_CROSS_SECONDS - t) / HEAL_CROSS_FADE_SECONDS,
      });
      return true;
    });

    // Every big-attack name or swap label showing - see #banners. Dropped once it has
    // faded out; kept but undrawn if its font never loaded. It starts on
    // the frame it was queued, and the clock never runs backwards (see
    // #renderInner), so `t` is never negative.
    const banners: BannerDraw[] = [];
    this.#banners = this.#banners.filter((b) => {
      const t = (this.#animMs - b.startMs) / 1000;
      const look = bannerLook(t, b.seconds);
      if (!look) return false;
      if (this.#bannerFont) {
        banners.push({
          text: b.text,
          font: this.#bannerFont.font,
          page: this.#bannerFont.page,
          over: b.over,
          dropPoints: look.dropPoints,
          alpha: look.alpha,
        });
      }
      return true;
    });

    // Every in-flight ranged-attack visual - see #spawnProjectile. A
    // negative elapsed means the attacker's windup hasn't finished yet
    // (scheduled to launch later, same idea as #currentAnim's pending
    // Damaged/KnockedOut) - left in the list, but not drawn until then.
    // Once travelFraction reaches 1 the flight is over: spawn the
    // `<ImpactEffect>` (if any) at the target tile and drop it from the list.
    const projectiles: ProjectileDraw[] = [];
    this.#activeProjectiles = this.#activeProjectiles.filter((p) => {
      const elapsed = (this.#animMs - p.startMs) / 1000;
      if (elapsed < 0) return true;
      const fraction = travelFraction(
        elapsed,
        p.distanceTiles,
        p.speedTilesPerSec,
        p.accelTilesPerSec2,
      );
      if (fraction >= 1) {
        // #loadAndPushCastEffect, never #spawnCastEffect - this runs from
        // inside render() itself, which shouldn't start a redraw of its own
        // (see #loadAndPushCastEffect's comment).
        void this.#loadAndPushCastEffect(
          p.impactEffect,
          p.impactTile.x,
          p.impactTile.y,
          0,
          "front",
          false,
          1,
          { offsetUnits: IMPACT_EFFECT_AT },
        );
        return false;
      }
      projectiles.push({
        image: p.image,
        from: p.from,
        to: p.to,
        launchOffsetUnits: p.launchOffsetUnits,
        fraction,
        liftUnits: arcLift(fraction, p.arcHeight),
        orient: p.orient,
        spinAngle: elapsed * p.spinRevsPerSec * 2 * Math.PI,
      });
      return true;
    });

    // Chain bolts/bursts and sprite launch flashes - see #spawnChain/
    // #spawnLaunchArt. One not due yet is kept but not drawn; one whose
    // look has run out is dropped.
    const linkBeams = this.#linkBeamDraws(visualPositions, clips);
    const chainBolts: ChainBoltDraw[] = [];
    const effectFlashes: EffectFlashDraw[] = [];
    this.#effectSprites = this.#effectSprites.filter((sprite) => {
      const t = (this.#animMs - sprite.startMs) / 1000;
      if (t < 0) return true;
      if (sprite.kind === "bolt") {
        const opacity = boltOpacity(t, sprite.fadeOutSeconds);
        if (opacity === null) return false;
        chainBolts.push({
          image: sprite.image,
          from: sprite.from,
          to: sprite.to,
          thickness: sprite.thickness,
          flipped: sprite.flipped,
          opacity,
        });
        return true;
      }
      const look = sprite.kind === "burst" ? burstLook(t) : launchFlashLook(t);
      if (look === null) return false;
      effectFlashes.push(
        sprite.kind === "burst"
          ? {
              image: sprite.image,
              at: sprite.at,
              anchor: "center",
              aimAt: null,
              scale: sprite.scale * look.scale,
              opacity: look.opacity,
            }
          : {
              image: sprite.image,
              at: sprite.at,
              anchor: "bottomLeft",
              aimAt: sprite.aimAt,
              scale: look.scale,
              opacity: look.opacity,
            },
      );
      return true;
    });

    // The lit tiles fade in and out rather than popping - on the real
    // clock, not the game's (a knockout's slow motion is no reason for the
    // board's UI to drag).
    const tileGlow = updateTileGlow(
      this.#tileGlowFades,
      new Set([...this.moveRange, ...this.deployTargets]),
      nowMs,
    );

    // FUN_0044b530 gives a target the second attack reticle (frame 1) when
    // the selected unit's cut-down bonus would land on it - it isn't
    // Wounded (0x44b5e1) - or its execute would - it is (0x44b60d) - or
    // it's a body a raiser would raise from (0x44b64d). The rest take the
    // first.
    const cutsDown = (this.selectedUnit?.stats.attack.cutdownBonus ?? 0) > 0;
    const executes = !!this.selectedUnit?.stats.attack.execute;
    const raises = !!this.selectedUnit?.stats.raiseDead;
    // A corpse explosion's body too (0x44b62e).
    const explodes = (this.selectedUnit?.stats.attack.corpseExplosion ?? 0) > 0;
    const secondRing = (t: Unit) =>
      (cutsDown && !isWounded(t)) ||
      (executes && isWounded(t)) ||
      ((raises || explodes) && t.knockedOut);
    // Ahead of those, a target beyond the selected unit's MaxRange but
    // within its Intercept - one it would lunge at, the chieftain's (see
    // rules' lungeLanding) - takes the ability reticle (frame 4, 0x44b5bd).
    // A sniper's target farther along his row is beyond his MaxRange too,
    // but he has no Intercept, so it takes the plain one. Attack targets
    // only exist while a unit is selected.
    const lunges = (t: Unit) => {
      const distance = manhattanDistance(this.selectedUnit!, t);
      const { stats } = this.selectedUnit!;
      return (
        distance > attackRange(this.selectedUnit!) &&
        distance <= stats.attack.intercept
      );
    };
    // A readied tile - tapped, or lifted for a drag, which readies it too -
    // that can rise out of a body marks each one it could land on with the
    // ability reticle (FUN_00477d10 at 0x477f4d) - and a phantom standing
    // in its way, since that marks any unit on a tile it can go on. That's
    // the DeployZone case: a GameBoard unit (the bamboo) only lights the
    // tile.
    const readied =
      this.#selectedHandIndex === null
        ? null
        : this.#hand[this.#selectedHandIndex];
    const readiedStats = readied == null ? null : this.#database.get(readied);
    // The remake's own Elder Oak marks what it can grow out of the same way.
    const risesFrom = (u: Unit) =>
      (!!readiedStats?.deploysOntoBodies && !readiedStats.deploysOnBoard) ||
      u.typeName === readiedStats?.deploysOntoType;
    const replaying = this.#replay !== null;
    this.renderer.draw({
      units,
      tileGlow,
      moveRange: this.moveRange,
      attackTargets: this.attackTargets.filter(
        (t) => !lunges(t) && !secondRing(t),
      ),
      raiseTargets: this.attackTargets.filter(
        (t) => !lunges(t) && secondRing(t),
      ),
      lungeTargets: this.attackTargets.filter(lunges),
      bodyDeployTargets: this.game.units.filter(
        (u) => risesFrom(u) && this.deployTargets.has(`${u.x},${u.y}`),
      ),
      blockedTargets: this.blockedTargets,
      healTargets: this.healTargets,
      allyAbilityTargets: this.allyAbilityTargets,
      selectedUnit: this.selectedUnit,
      poses,
      visualPositions,
      unitOpacity,
      facings,
      artOffsets,
      unitScales,
      unitHops,
      auraPoses,
      boardImage: this.#boardImage,
      moveHighlightImage: this.#moveHighlightImage,
      premiumTiles: this.#premiumTiles,
      premiumTileImages: this.#premiumTileImages,
      deployZone: this.#deployZone,
      deployZoneImage: this.#deployZoneImage,
      deployTargets: this.deployTargets,
      // A replay puts the dock away, its tiles and all (0x452240), for the
      // film strip (#replayDraw): with no dock, no tile on it is drawn.
      tileRackImage: replaying ? null : this.#tileRackImage,
      hand: this.#hand,
      handIsUnit: this.#hand.map(
        (name) =>
          name === null ||
          (this.#database.get(name)?.type ?? "unit") === "unit",
      ),
      handPoses,
      handDrag,
      healthBarOpacity,
      helperIcons,
      helperIconOpacity,
      displayHp,
      effectHp,
      healthBarImages: this.#healthBarImages,
      healthBarLoss,
      attackTargetRingImage: this.#attackTargetRingImage,
      healTargetRingImage: this.#healTargetRingImage,
      allyTargetRingImage: this.#allyTargetRingImage,
      raiseTargetRingImage: this.#raiseTargetRingImage,
      blockedTargetImage: this.#blockedTargetImage,
      animMs: this.#animMs,
      castEffects,
      switches,
      trains,
      smokePuffs,
      projectiles,
      chainBolts,
      linkBeams,
      effectFlashes,
      flyouts,
      banners,
      healCrosses,
      healCrossImage: this.#healCrossImage,
      // And the door, the wheel and Submit (0x483ea0).
      door: replaying ? null : this.#doorDraw(),
      playerBanner: this.#playerBannerDraw(),
      unitBios: this.#unitBioDraws(),
      tileFlights: this.#tileFlightDraws(),
      apWheel: replaying ? null : this.#apWheelDraw(nowMs),
      hudButtons: this.#hudButtonDraws(),
      submitButton: replaying ? null : this.#submitButtonDraw(nowMs),
      nextGameButton: replaying ? null : this.#nextGameButtonDraw(),
      rematchButton: this.#rematchButtonDraw(nowMs),
      replay: this.#replayDraw(),
      arrow: this.#arrowDraw(),
      gameOverEffects: this.#gameOverEffectDraws(),
      resetFlash:
        this.#resetFlashImage && this.#resetFlashStartMs !== null
          ? {
              image: this.#resetFlashImage,
              opacity: flashOpacity(nowMs - this.#resetFlashStartMs),
            }
          : null,
    });
    // A replay plays its next action once all the last one set off is
    // over - checked after the frame, which drops what's done.
    if (this.#replay?.playing && this.#settled()) this.#stepReplay();
  }

  /**
   * The player banners for this frame (see PlayerBannerDraw) - none without
   * the ribbon's art, or when the puzzle hides them
   * (`<hideUI name="PlayerBanner"/>`: puzzle001 and puzzle002).
   */
  #playerBannerDraw(): PlayerBannerDraw | null {
    const { banner, color, vsBadge } = this.#playerBannerImages;
    if (!banner || this.engine.hiddenUi.has("PlayerBanner")) return null;
    const side = (player: number): PlayerBannerSide => {
      const avatar = this.#avatarImages[player];
      const colour = playerColor(player, this.#colors);
      const tinted = (mask: HTMLImageElement | null) =>
        mask && colour ? tintedMask(mask, colour) : null;
      const { fill, trail } = this.#poolBarLook(player);
      const lowSince = this.#poolLowWarnings.get(player);
      return {
        tint: tinted(color),
        avatar: avatar?.picture
          ? { picture: avatar.picture, tint: tinted(avatar.color) }
          : null,
        // The players' nicknames, or a challenge's two sides (0x47d324):
        // the human, and whoever they're up against.
        name:
          player === this.#me
            ? (this.#playerName ?? lookupString("You"))
            : (this.#opponentName ?? lookupString("Opponent")),
        number: bannerNumber(
          this.#victoryPool(player),
          this.game.settings.useVictoryHealthPool,
          this.#unitCount(player),
        ),
        fill: barFill(fill),
        trail: barFill(trail),
        lowWarning:
          lowSince === undefined
            ? 0
            : lowWarningOpacity((this.#animMs - lowSince) / 1000),
      };
    };
    return {
      banner,
      vsBadge,
      numberOpacity: fadeOpacity(this.#numberFade, this.#animMs),
      sides: [side(0), side(1)],
    };
  }

  /**
   * A press on the board or the dock begins: on dock slot `handSlot`, or
   * (null) on board tile (`x`, `y`). bootstrap.ts calls it for those; the
   * wheel and the back button are buttons, and keep their presses to
   * themselves. It shows the touch (see #showTouch) - unless a tap on a
   * piece left it showing, when this press is the one that ends that
   * (Game's touch began, 0x456300: with `+0xa74` and state 3 it takes the
   * touch and shows nothing new, 0x456337-0x456378).
   */
  touchBegan(handSlot: number | null, x: number, y: number): void {
    if (this.#touchHeld) {
      this.#touchHeld = false;
      return;
    }
    this.#touchOnPiece = this.#touchablePiece(handSlot, x, y);
    this.#showTouch(true);
  }

  /**
   * The press touchBegan started ends: as a `tap` (it never moved far
   * enough to be a drag, and wasn't cancelled), or not. Game's touch ended
   * (0x456890): a tap that began on a piece (state 1) leaves the touch
   * showing (state 3, `+0xa74`) until the next press ends; anything else
   * stops showing it (FUN_0047cf80). A cancelled touch always does
   * (0x456900).
   */
  touchEnded(tap: boolean): void {
    const held = this.#touchOnPiece && tap;
    this.#touchOnPiece = false;
    if (held) this.#touchHeld = true;
    else this.#showTouch(false);
  }

  /**
   * Whether a press on dock slot `handSlot`, or (null) board tile (`x`,
   * `y`), lands on one of the human's own pieces, which Game's touch began
   * hands the touch to (0x4564f0; Entity's own touch began, 0x443790,
   * takes it whenever FUN_004433d0 passes). That's a tile in the rack, or
   * a standing unit of theirs on the board, whose type isn't
   * `<NotSelectable/>` - nor, on the board, `<SelectableOnlyOnTileRack/>`.
   * FUN_004433d0 also lets a knocked-out unit with `<CanRespawn/>` count,
   * which no shipped type has, and asks that it's the human's turn, which
   * in a challenge it always is (`+0xa84` bit 4, FUN_0045a780).
   */
  #touchablePiece(handSlot: number | null, x: number, y: number): boolean {
    if (handSlot !== null) {
      const held = this.#hand[handSlot];
      return held != null && !this.#database.get(held)?.notSelectable;
    }
    const unit = unitAt(this.game, x, y);
    if (!unit || !this.#mine(unit)) return false;
    const stats = this.#database.get(unit.typeName);
    return !stats?.notSelectable && !stats?.selectableOnlyOnTileRack;
  }

  /**
   * A press takes the open card down, if there is one: the card (a targeted
   * touch delegate at priority -20, 0x4af9b4, ahead of every other) swallows
   * every touch while it's up, each playing its sound (0x4afa10). Say so,
   * and the press goes no further.
   */
  dismissUnitBio(): boolean {
    const card = this.#unitBios.find(({ motion }) => !motion.held);
    if (!card) return false;
    playSound(BIO_CLOSE_SOUND);
    const { motion } = card;
    if (motion.closeMs === null) {
      motion.closeFromScale = bioPose(motion, this.#animMs)!.scale;
      motion.closeMs = this.#animMs;
    }
    return true;
  }

  /**
   * A press reaching the board on a touch screen, at canvas pixel (`x`,
   * `y`): the second of two on the same piece, close enough in time and
   * place, opens its bio, and takes the press (iOS's touch began,
   * 0x3b49a-0x3b538). The touch is then cancelled like any other
   * (0x3b52c, FUN_00456900's twin): it stops showing, whatever a tap left
   * up. Any other press only notes where it landed (0x3b54c-0x3b578). The
   * desktop's card, which takes no presses, leaves the selection alone.
   */
  doubleTapUnitBio(x: number, y: number): boolean {
    const piece = this.#bioPieceAt(x, y);
    const nowMs = performance.now();
    const last = this.#lastPiecePress;
    if (
      piece &&
      last?.piece === piece.key &&
      (nowMs - last.ms) / 1000 <= BIO_DOUBLE_TAP_SECONDS &&
      Math.hypot(x - last.x, y - last.y) <=
        BIO_DOUBLE_TAP_POINTS * HD_PX_PER_POINT
    ) {
      this.#lastPiecePress = null;
      this.#touchOnPiece = false;
      this.#touchHeld = false;
      this.#showTouch(false);
      // The user's call, not the original's, whose cancel leaves the first
      // tap's selection up: nothing stays selected, looping its IdleActive
      // and its sound, behind the card.
      this.#deselect();
      this.#clearHandSelection();
      this.#openUnitBio(piece);
      this.#refresh();
      return true;
    }
    this.#lastPiecePress = piece && { piece: piece.key, x, y, ms: nowMs };
    return false;
  }

  /**
   * The desktop's way: while the right mouse button's down, the piece under
   * the mouse shows its bio beside it, with no fly-in or sound, and any
   * other press still goes to the board. Moving on to another piece swaps
   * the card; letting go, or leaving the pieces, fades it out. The window's
   * mouse messages send every move and right-button change here with
   * `GetAsyncKeyState(VK_RBUTTON)` (libcocos2d's WindowProc, 0x10044f90,
   * 0x10045157). See FUN_00456950, FUN_00485740.
   *
   * The user's call, not the original's, where a win doesn't stop them (the
   * dispatcher hands them to every delegate, none of which swallows,
   * 0x1005dda0): on a locked board no piece has a card.
   */
  mouseOverUnitBio(x: number, y: number, rightHeld: boolean): void {
    this.#holdUnitBio(
      rightHeld && !this.boardLocked ? this.#bioPieceAt(x, y) : null,
    );
  }

  /** Puts the desktop's card on `piece`, or takes it down for none. */
  #holdUnitBio(piece: BioPiece | null): void {
    const held = this.#heldBio;
    if (held?.piece === piece?.key) return;
    if (held) held.motion.closeMs = this.#animMs;
    this.#heldBio = piece && {
      piece: piece.key,
      motion: this.#openUnitBio(piece, true),
    };
  }

  /**
   * The piece a canvas pixel counts as on, by its key, if it's one a card
   * can be shown for: whichever stands nearest, within BIO_PICK_POINTS, of
   * the rack's tiles and the board's units, knocked-out bodies included: only
   * going for good takes a piece off the list (FUN_00456590, FUN_0044f810's
   * state 10). A unit counts from its tile's centre.
   */
  #bioPieceAt(x: number, y: number): BioPiece | null {
    let nearest: BioPiece | null = null;
    let nearestDistance = (BIO_PICK_POINTS * HD_PX_PER_POINT) ** 2;
    for (const piece of [...this.#rackBioPieces(), ...this.#boardBioPieces()]) {
      const distance = (piece.at.x - x) ** 2 + (piece.at.y - y) ** 2;
      if (distance <= nearestDistance) {
        nearest = piece;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  /** The rack's tiles, each at the point it stands on: its art's offset from there, had it a board position - see render.ts's handSlotPoint. No rack drawn, none. */
  #rackBioPieces(): BioPiece[] {
    const pieces: BioPiece[] = [];
    this.#hand.forEach((typeName, slot) => {
      if (typeName === null) return;
      const puppet = this.#animatedPuppets.get(typeName);
      const anchor = this.#anchorPoints.get(typeName) ?? DEFAULT_ANCHOR_POINT;
      const at = this.renderer.handSlotPoint(
        slot,
        puppet ? artOffset(puppet, anchor, 1) : { x: 0, y: 0 },
      );
      if (at) pieces.push({ key: `slot ${slot}`, typeName, unit: null, at });
    });
    return pieces;
  }

  /** The board's units, each at its tile's centre. */
  #boardBioPieces(): BioPiece[] {
    return this.game.units.map((unit) => ({
      key: `unit ${unit.id}`,
      typeName: unit.typeName,
      unit,
      at: this.renderer.tileCentrePixel(unit.x, unit.y),
    }));
  }

  /**
   * Opens `piece`'s bio card and hands back how it's moving: flying in to
   * the screen's middle from beside the piece (FUN_004af550's modal branch),
   * or just there, `held`, at its piece (FUN_00485890). No art, no card - but
   * still a motion, closed, so the caller needn't care.
   */
  #openUnitBio(piece: BioPiece, held = false): BioMotion {
    const { canvas } = this.renderer;
    const stats = this.#database.get(piece.typeName)!;
    const background = this.#unitBioArt?.background;
    const size = {
      w: background?.naturalWidth ?? 0,
      h: background?.naturalHeight ?? 0,
    };
    const topLeft = heldBioTopLeft(
      piece.at,
      size,
      { w: canvas.width, h: canvas.height },
      HD_PX_PER_POINT,
    );
    const motion: BioMotion = {
      held,
      from: {
        x:
          piece.at.x +
          (stats.victoryUnit ? 0 : BIO_FLY_FROM_POINTS * HD_PX_PER_POINT),
        y: piece.at.y,
      },
      to: held
        ? { x: topLeft.x + size.w / 2, y: topLeft.y + size.h / 2 }
        : { x: canvas.width / 2, y: canvas.height * BIO_CENTRE_Y_FRACTION },
      startMs: this.#animMs,
      closeMs: null,
      closeFromScale: 1,
    };
    if (background) {
      this.#unitBios.push({
        motion,
        content: this.#unitBioContentOf(piece.typeName, piece.unit),
        portrait: this.#unitBioPortraits.get(piece.typeName) ?? null,
      });
    }
    return motion;
  }

  /** What `typeName`'s card says: for a `unit` on the board, as it stands; for a tile in the rack, its type's own values - none of what changes them reaches a rack (`+0x44` location kind). */
  #unitBioContentOf(typeName: string, unit: Unit | null): BioContent {
    const stats = this.#database.get(typeName)!;
    const header = {
      name: lookupString(`Entity_${typeName}_DisplayName`, stats.name),
      className: lookupString(`Entity_${typeName}_ClassDisplayName`, stats.cls),
      help: lookupString(`Entity_${typeName}_ShortHelp`, ""),
    };
    if (stats.type !== "unit") return { kind: "item", ...header };
    const { bonusRange } = stats;
    const maxRange = unit ? attackRange(unit) : stats.maxRange;
    const magical = stats.damageType.toLowerCase() === "magic";
    return unitBioContent({
      ...header,
      damageWord: lookupString(magical ? "Magical" : "Physical"),
      magical,
      rangeWord: lookupString("Range:"),
      hp: unit ? unit.hp : stats.hitpoints,
      maxHp: unit ? maxHpOf(unit) : stats.hitpoints,
      baseMaxHp: stats.hitpoints,
      power: unit ? effectiveStat(this.game, unit, "power") : stats.power,
      basePower: stats.power,
      defense: unit ? effectiveStat(this.game, unit, "defense") : stats.defense,
      baseDefense: stats.defense,
      resist: unit ? effectiveStat(this.game, unit, "resist") : stats.resist,
      baseResist: stats.resist,
      maxRange,
      baseMaxRange: stats.maxRange,
      // Gone while its reach is cut short (see rules' inAttackReach).
      bonusRange:
        maxRange < stats.maxRange
          ? 0
          : Math.max(bonusRange.xMax, bonusRange.yMax),
      moveRange: unit ? effectiveMoveRange(this.game, unit) : stats.moveRange,
      baseMoveRange: stats.moveRange,
    });
  }

  /** The bio cards for this frame (see UnitBioDraw), dropping any that have gone. */
  #unitBioDraws(): UnitBioDraw[] {
    const draws: UnitBioDraw[] = [];
    this.#unitBios = this.#unitBios.filter((card) => {
      const pose = bioPose(card.motion, this.#animMs);
      if (!pose) return false;
      draws.push({
        art: this.#unitBioArt!,
        portrait: card.portrait,
        content: card.content,
        ...pose,
      });
      return true;
    });
    return draws;
  }

  /**
   * Starts showing the touch (`true`), or stops. The banners' numbers fade
   * in or out (FUN_0047ced0 / FUN_0047cf80, `FadeTo(0.075, ...)`), and so
   * does every unit's health bar (FUN_00477960 / FUN_00477ac0), over 0.1s
   * from wherever each one is, in place of whatever it was doing - each
   * snapped to its unit's live HP first, with no animation
   * (FUN_0043f690).
   */
  #showTouch(shown: boolean): void {
    const to = shown ? 1 : 0;
    this.#numberFade = fadeTo(this.#numberFade, to, this.#animMs);
    this.#helperIconFade = fadeTo(this.#helperIconFade, to, this.#animMs);
    for (const unit of this.game.units) {
      const anim = this.#healthBarAnims.get(unit.id);
      if (anim) anim.startMs = -Infinity;
      this.#healthBarShows.set(unit.id, {
        fade: {
          from: this.#healthBarOpacityOf(unit.id) ?? 0,
          to,
          startMs: this.#animMs,
          seconds: HEALTH_BAR_FADE_SECONDS,
        },
      });
    }
  }

  /** Shows unit `unitId`'s health bar for an HP change landing at `landsMs` (FUN_00486eb0, see HEALTH_BAR_SHOWN_SECONDS), from the opacity it has now. */
  #showHealthBarChange(unitId: number, landsMs: number): void {
    this.#healthBarShows.set(unitId, {
      from: this.#healthBarOpacityOf(unitId) ?? 0,
      landsMs,
    });
  }

  /** Unit `unitId`'s health bar's opacity now, or null while it isn't showing - see HealthBarShow. */
  #healthBarOpacityOf(unitId: number): number | null {
    const show = this.#healthBarShows.get(unitId);
    return show ? healthBarOpacity(show, this.#animMs) : null;
  }

  /** `player`'s victory pool: the HP of its units still on the board (see #victoryPoolUnitIds), out of the max HP it started with (#victoryPoolMaxHp). */
  #victoryPool(player: number): VictoryPool {
    const hp = this.game.units
      .filter((u) => u.player === player && this.#victoryPoolUnitIds.has(u.id))
      .reduce((sum, u) => sum + u.hp, 0);
    return { hp, maxHp: this.#victoryPoolMaxHp[player as 0 | 1] };
  }

  /** How many units `player` still has, for its banner - see player-banner.ts's unitCount. Only the human holds tiles here, in the rack and the chest. */
  #unitCount(player: number): number {
    const tiles = player === this.#me ? [...this.#hand, ...this.#deck] : [];
    return unitCount(
      this.game.units,
      player,
      tiles,
      (typeName) => this.#database.get(typeName)?.keepsPlayerInGame ?? false,
    );
  }

  /** Where `player`'s banner bar shows now: its fill and its trail, as pool fractions. */
  #poolBarLook(player: number): { fill: number; trail: number } {
    const bar = this.#poolBars[player]!;
    return barMotion(bar.from, bar.to, (this.#animMs - bar.startMs) / 1000);
  }

  /**
   * Snaps both banner bars to their pools as they stand, with no motion
   * (FUN_00481180): the board's setup, an undo or a reset, a new turn.
   */
  #snapPoolBars(): void {
    this.#poolBars = [0, 1].map((player) => {
      const fraction = poolFraction(this.#victoryPool(player));
      this.#setLowWarning(player, fraction, this.#animMs);
      return { from: fraction, to: fraction, startMs: -Infinity };
    });
  }

  /**
   * A unit's bar is moving at `startMs`. If it's a `<VictoryUnit/>` - a
   * crystal - its side's banner bar moves with it, from where it shows now
   * to the pool as the action left it (FUN_00435070, 0x4350e8). A second
   * one in the same action starts it over: the last one's timing wins.
   */
  #movePoolBarWith(unitId: number, startMs: number): void {
    const unit = this.#unitById(unitId)!;
    if (!unit.stats.victoryUnit) return;
    const fraction = poolFraction(this.#victoryPool(unit.player));
    this.#poolBars[unit.player] = {
      from: this.#poolBarLook(unit.player).fill,
      to: fraction,
      startMs,
    };
    this.#setLowWarning(unit.player, fraction, startMs);
  }

  /**
   * A banner bar below a quarter starts its red pulse at `startMs`, unless
   * it's pulsing already; any other value stops it at once (FUN_004870f0).
   */
  #setLowWarning(player: number, fraction: number, startMs: number): void {
    if (!isLow(fraction)) this.#poolLowWarnings.delete(player);
    else if (!this.#poolLowWarnings.has(player)) {
      this.#poolLowWarnings.set(player, startMs);
    }
  }

  /**
   * Samples the door for this frame: its closed-idle loop (the puppet's
   * "Idle", DoorIdleClosed01) plus how many tiles the deck still holds,
   * which the door's banner shows. Null when its art didn't load.
   */
  #doorDraw(): DoorDraw | null {
    const puppet = this.#doorPuppet;
    if (!puppet || this.engine.hiddenUi.has("TileChest")) return null;
    const deckCount = this.#deck.length;

    // Ending a turn: the one-shot open/throw clip (Door01), until it runs out.
    if (this.#doorOpenStartMs !== null) {
      const elapsed = (this.#animMs - this.#doorOpenStartMs) / 1000;
      if (elapsed < clipDuration(puppet, "Play")) {
        for (const sound of crossedSoundTags(
          puppet.soundTags.Play,
          this.#doorSoundT,
          elapsed,
        )) {
          playSound(sound);
        }
        this.#doorSoundT = elapsed;
        return { pose: poseAt(puppet, "Play", elapsed), deckCount };
      }
      this.#doorOpenStartMs = null;
    }
    // A tile is being held over the door: lit, to show it'll go back in.
    if (this.#doorHighlighted) {
      return { pose: poseAt(puppet, "Ability", 0), deckCount };
    }
    const idleDuration = clipDuration(puppet, "Idle");
    const t = idleDuration > 0 ? (this.#animMs / 1000) % idleDuration : 0;
    return { pose: poseAt(puppet, "Idle", t), deckCount };
  }

  /**
   * Tiles mid-throw from the door to the rack, sampled for this frame -
   * each one retires as it lands, playing the rack's own landing sound.
   * Their `#hand` entries are already in place, so a slot with a tile
   * still in the air is skipped by render()'s handPoses (below) and drawn
   * here instead.
   */
  #tileFlightDraws(): TileFlightDraw[] {
    if (this.#tileFlights.length === 0) return [];
    const draws: TileFlightDraw[] = [];
    this.#tileFlights = this.#tileFlights.filter((flight) => {
      const elapsed = (this.#animMs - flight.startMs) / 1000;
      if (elapsed < 0) {
        // Still waiting its turn behind the door.
        draws.push({
          pose: [],
          slot: flight.slot,
          progress: 0,
          lift: 0,
          rotation: 0,
          scale: 1,
        });
        return true;
      }
      if (!flight.launched) {
        flight.launched = true;
        playSound(pickOne(TILE_THROW_SOUNDS, this.#rng));
      }
      const sample = sampleTileFlight(elapsed);
      if (!sample) {
        playSound(pickOne(TILE_LAND_SOUNDS, this.#rng));
        return false;
      }
      const puppet = this.#animatedPuppets.get(flight.typeName);
      if (puppet) {
        // Sampled on the same clock as a tile sitting on the rack (see
        // render()'s handPoses), so its idle doesn't jump phase the
        // instant it lands.
        const idle = clipDuration(puppet, "IdleFull");
        const localT = idle > 0 ? (this.#animMs / 1000) % idle : 0;
        draws.push({
          pose: poseAt(
            puppet,
            "IdleFull",
            localT,
            undefined,
            playerColor(this.#me, this.#colors),
            this.#attachmentClock(puppet),
          ),
          slot: flight.slot,
          progress: sample.progress,
          lift: sample.lift,
          rotation: sample.rotation,
          scale: sample.scale,
        });
      }
      return true;
    });
    return draws;
  }

  /** Dock slots whose tile is still in the air, so render() leaves them empty until it lands. */
  #slotsInFlight(): Set<number> {
    return new Set(this.#tileFlights.map((flight) => flight.slot));
  }

  /**
   * The buttons along the top this frame, each with the texture it shows:
   * the held one while the pointer is down on it (bootstrap.ts), the plain
   * one otherwise. A button whose art didn't load is left out - neither
   * drawn nor clickable. The held art falls back to the plain one rather
   * than leaving the button blank mid-press if only that half is missing.
   * A challenge has no Chat, there being nobody to talk to, and always has
   * Settings, though most of their scripts hide it
   * (`<hideUI name="SettingsButton"/>`). Both are the other way round in
   * the original (the user's choice, 2026-12-19).
   */
  #hudButtonDraws(): HudButtonDraw[] {
    const draws: HudButtonDraw[] = [];
    for (const { button, normal, pressed } of this.#hudButtonImages) {
      if (!normal) continue;
      if (button === "chat" && this.#challenge) continue;
      const held = this.#hudButtonPressed === button;
      draws.push({ button, image: held ? (pressed ?? normal) : normal });
    }
    return draws;
  }

  /**
   * Starts the celebration the moment the challenge is won or lost, and
   * takes it away again if an undo puts the game back in play. Called from
   * #refresh(), which every action already funnels through. The puppets
   * were loaded at start-up (see #preloadEffects); a
   * cache miss here just means the burst appears as soon as they arrive.
   */
  #syncGameOverEffects(): void {
    const outcome = this.game.gameOver;
    if (!outcome) {
      this.#gameOverStartMs = null;
      this.#gameOverPuppets = [];
      this.#gameOverSoundT.clear();
      this.#stopGameOverLoops();
      // Back in play (an undo) - tell whoever is showing the ending's own
      // interface to take it down, but only if there was one up.
      if (this.#announcedGameOver !== null) {
        this.#announcedGameOver = null;
        this.onGameOver?.(null);
      }
      return;
    }
    if (this.#gameOverStartMs !== null) return;
    // Rules state says the challenge is over the instant the killing blow
    // resolves, which is well before anything on screen agrees. An attack,
    // a heal, an equip, a teleport or a cast ends it as its action finishes
    // - see #actionEndsMs - with the beaten maybe still falling and a
    // crystal still blowing apart. Any other action (a walk, a stomp) waits
    // for the board to settle, which isn't traced in the original.
    const ready =
      this.#actionEndsMs !== null
        ? this.#animMs >= this.#actionEndsMs
        : !this.#stillDying();
    if (!ready) return;
    this.#gameOverStartMs = this.#animMs;
    this.#gameOverSoundT.clear();
    this.#stopGameOverLoops();
    this.#celebrations.clear();
    // The one moment this challenge is beaten - marked here, on the edge,
    // rather than every frame the celebration is up. A match's ending
    // (endMatch) beats no challenge, and has its own puppets.
    const match = this.#matchEnding !== null;
    if (outcome === "victory" && !match) markCompleted(this.challengeId);
    this.#announcedGameOver = outcome;
    this.onGameOver?.(outcome);
    void Promise.all(
      (match ? MATCH_OVER_EFFECT_PUPPETS : GAME_OVER_EFFECT_PUPPETS)[
        outcome
      ].map((path) => this.#loadCastEffectPuppet(path, /* direct */ true)),
    ).then((puppets) => {
      // An undo (or a second ending, impossible today) could have landed
      // while these were loading - only fill in the ending still running.
      if (this.game.gameOver !== outcome || this.#gameOverStartMs === null) {
        return;
      }
      this.#gameOverPuppets = puppets.filter(
        (puppet): puppet is AnimatedPuppet => puppet !== null,
      );
    });
  }

  /**
   * Whether any unit is still going down: its one-shot KnockedOut fall is
   * playing, or scheduled and not yet begun, or it's leaving the board and
   * hasn't finished fading out (#fadingBodies). False once every knocked-out
   * unit has landed in its KnockedOutIdle - which is the moment the win
   * is real to look at, rather than merely true in the rules.
   */
  #stillDying(): boolean {
    const fadeMs = DEATH_FADE_SECONDS * 1000;
    if (this.#fadingBodies.some((b) => this.#animMs < b.fadeStartMs + fadeMs)) {
      return true;
    }
    for (const unit of this.game.units) {
      const anim = this.#animState.get(unit.id);
      if (!anim || anim.name !== "KnockedOut") continue;
      const puppet = this.#unitPuppet(unit);
      const duration = puppet ? clipDuration(puppet, "KnockedOut") : 0;
      if (this.#animMs < anim.startMs + duration * 1000) return true;
    }
    return false;
  }

  /**
   * The celebration puppets sampled for this frame: each plays its one-shot
   * Play clip, then settles into its own looping Idle and stays there - the
   * challenge is over, so there is nothing for it to make way for. Their
   * PlaySound tags (the win/lose theme and sting) are fired here as that
   * play head crosses them, the same way a unit's clip sounds are.
   */
  #gameOverEffectDraws(): GameOverEffectDraw[] {
    const start = this.#gameOverStartMs;
    if (start === null) return [];
    const elapsed = (this.#animMs - start) / 1000;
    return this.#gameOverPuppets.map((puppet, i) => {
      const playDuration = clipDuration(puppet, "Play");
      const inPlay = playDuration > 0 && elapsed < playDuration;
      if (inPlay) this.#triggerGameOverSounds(i, puppet, elapsed);
      const idleDuration = clipDuration(puppet, "Idle");
      const localT = inPlay
        ? elapsed
        : idleDuration > 0
          ? (elapsed - playDuration) % idleDuration
          : 0;
      const clip = inPlay ? "Play" : "Idle";
      return {
        pose: poseAt(puppet, clip, localT),
        corner: cornerPoint(puppet),
      };
    });
  }

  /**
   * Fires celebration puppet `i`'s Play-clip sound cues as its play head
   * crosses them - see #triggerSounds, which does the same for a unit.
   * The win/lose theme's tag asks to loop (`loop="true"`, the only tags in
   * the data that do), and does: the original keeps a looping tag's sound
   * with its puppet (+0x13c) until the puppet goes, and the celebration
   * stays up until the board is left or an undo takes it down.
   */
  #triggerGameOverSounds(
    i: number,
    puppet: AnimatedPuppet,
    localT: number,
  ): void {
    for (const tag of crossedTags(
      puppet.soundTags.Play,
      this.#gameOverSoundT.get(i),
      localT,
    )) {
      if (this.#gameOverSilenced) continue;
      const sound = playSound(tag.filename, { loop: tag.loop });
      if (sound && tag.loop) this.#gameOverLoops.push(sound);
    }
    this.#gameOverSoundT.set(i, localT);
  }

  /**
   * The board's been left for another screen - Rematch's team picker
   * covering it, or going back off it: the win/lose theme stops there and
   * then, and the celebration's sounds still to come (the sting at 2.5s)
   * never play, not even if the board comes back on top. The user's
   * choice (2026-11-19): the original leaves its theme playing under the
   * picker - the board's viewDidDisappear: ends in unloadAllSounds, whose
   * releaseAllBuffers unloads only sounds not playing (unloadBuffer:
   * nonPlayingOnly: YES, 0x1df8a6) - and stops it only when the board
   * goes, with its celebration puppet.
   */
  silenceGameOver(): void {
    this.#gameOverSilenced = true;
    this.#stopGameOverLoops();
  }

  /**
   * The board is leaving for good (see bootstrap.ts's RunningGame.stop):
   * silences the celebration's looping theme, which would otherwise play
   * on over whatever screen comes next - and pile up, one more for every
   * board beaten after it. It goes with its puppets, as in the original
   * (see #triggerGameOverSounds). The board's own music goes too (see
   * #syncBoardMusic), the ponder loop without its fade. One-shot sounds
   * already started just finish.
   */
  dispose(): void {
    this.#stopGameOverLoops();
    this.#fieldLoop?.stop();
    this.#fieldLoop = null;
    this.#ponderLoop?.stop();
    this.#ponderLoop = null;
  }

  /**
   * Keeps the board's two music loops in step with the game, every frame
   * (from render(), so nothing that changes either has to remember to), as
   * the original plays them (re/README.md "iOS board music"):
   *
   *   - the background loop, while the game is on: from start()'s first
   *     frame (its sounds all loaded by then) until the ending starts, when
   *     it stops outright - and, here, again if an undo takes the ending
   *     back down, which the original never does
   *   - the ponder loop, while a unit is selected: faded in from silence
   *     as it's picked, and out as it's let go - each pick its own play,
   *     from the top, while the last one may still be fading
   *
   * One asked for before the page has had a press (see sound.ts's
   * listenForPresses) doesn't play, and is asked for again the next frame.
   * Sound turned off (the in-game menu's Sound) stops both (sound.ts's
   * setSoundOn); they're let go here, so that once it's back on they play
   * again, as the original's sound coming back on resumes its music
   * (0x19d598).
   */
  #syncBoardMusic(): void {
    if (!soundOn()) {
      this.#fieldLoop = null;
      this.#ponderLoop = null;
      return;
    }
    const inPlay = this.#gameOverStartMs === null;
    if (inPlay && !this.#fieldLoop) {
      this.#fieldLoop = playSound(FIELD_LOOP_SOUND, { loop: true });
    } else if (!inPlay && this.#fieldLoop) {
      this.#fieldLoop.stop();
      this.#fieldLoop = null;
    }
    const pondering = this.selectedUnit !== null;
    if (pondering && !this.#ponderLoop) {
      this.#ponderLoop = playSound(PONDER_LOOP_SOUND, {
        loop: true,
        fadeIn: PONDER_FADE_IN_SECONDS,
      });
    } else if (!pondering && this.#ponderLoop) {
      this.#ponderLoop.fadeOut(PONDER_FADE_OUT_SECONDS);
      this.#ponderLoop = null;
    }
  }

  /** Silences the celebration's looping theme - its puppets are going away. */
  #stopGameOverLoops(): void {
    for (const sound of this.#gameOverLoops) sound.stop();
    this.#gameOverLoops = [];
  }

  /**
   * The puzzle script's hint arrow for this frame, or null when there
   * isn't one to draw. A target this build doesn't place gets no arrow at
   * all rather than one pointing at nothing: the script can also name the
   * submit button, which a challenge doesn't have, and the help button,
   * whose help isn't built yet.
   */
  #arrowDraw(): ArrowDraw | null {
    const hint = this.engine.arrow;
    const image = this.#arrowImage;
    if (!hint || !image) return null;
    let target: ArrowTarget | null = null;
    if (hint.uiElement === "ResetButton") {
      target = { kind: "apWheel" };
    } else if (hint.grid === "GameBoard" && hint.slotX !== null) {
      target = { kind: "tile", x: hint.slotX, y: hint.slotY ?? 0 };
    } else if (hint.grid === "TileRack" && hint.slotX !== null) {
      target = { kind: "handSlot", slot: hint.slotX };
    }
    if (!target) return null;
    return {
      image,
      target,
      orientation: hint.orientation,
      animMs: this.#animMs,
    };
  }

  /**
   * Which celebration pose `unit` settles into once the challenge is over:
   * the winning side cheers, the losing side slumps in one of its Defeated
   * variants, drawn per unit at the original's odds (see defeatedAnim) -
   * plain Defeated for a puppet without the one drawn (the JiangHu units
   * have no Defeated5). Null while the game is still on, so #currentAnim
   * falls through to its usual idles. A knocked-out unit never gets here -
   * it is already lying down.
   */
  #celebrationAnim(unit: Unit, puppet: AnimatedPuppet): AnimName | null {
    const outcome = this.game.gameOver;
    if (!outcome || this.#gameOverStartMs === null) return null;
    let pick = this.#celebrations.get(unit.id);
    if (!pick) {
      const winner = outcome === "victory" ? this.#me : 1 - this.#me;
      let name: AnimName = "Cheer";
      if (unit.player !== winner) {
        const drawn = defeatedAnim(this.#rng());
        name = puppet.clips[drawn] ? drawn : "Defeated";
      }
      pick = { name, phase: this.#rng() };
      this.#celebrations.set(unit.id, pick);
    }
    return pick.name;
  }

  /** Holds one of the buttons along the top, or with null lets it go, which only changes which art it draws - bootstrap.ts owns what a completed press actually does. */
  setHudButtonPressed(button: HudButton | null): void {
    this.#hudButtonPressed = button;
  }

  /** Submit's state - see #submit. */
  get submitState(): "ready" | "waiting" | null {
    return this.#submit;
  }

  /**
   * Whether Submit can be pressed: on the player's turn, once the turn has
   * done something that still stands (#turnActions). The original lights
   * it only then (0x481210, its Game's "acted this turn" flag, bit 2 of
   * +0xa84: set by every action, 0x456d5c, and left set by an undo only
   * while an action's still to undo, 0x4578ca). Greyed otherwise.
   */
  get submitEnabled(): boolean {
    return this.#submit === "ready" && this.#turnActions.length > 0;
  }

  /** Holds Submit down or lets it go - bootstrap.ts, from the pointer. Only swaps its art. */
  setSubmitPressed(pressed: boolean): void {
    this.#submitPressed = pressed;
  }

  /**
   * Puts Next Game in Submit's place, or takes it away: the original shows
   * it, on a board that isn't on the player's turn, while one of their
   * other games is (0x481210, counting them with 0x419ee0). It only shows
   * while Submit would be greyed - not on the player's own turn.
   */
  setNextGame(shown: boolean): void {
    this.#nextGame = shown;
  }

  /** Whether Next Game is up - bootstrap.ts takes a press on it then. */
  get nextGameShown(): boolean {
    return this.#nextGame && this.#submit === "waiting";
  }

  /** Holds Next Game down or lets it go - bootstrap.ts, from the pointer. Only swaps its art. */
  setNextGamePressed(pressed: boolean): void {
    this.#nextGamePressed = pressed;
  }

  /**
   * Whether Rematch (the original's GameScene button at +0x144) is up -
   * bootstrap.ts takes a press on it then: on an online board, once the
   * game's over and the board shows it (endMatch), as the original shows
   * it once there's a winner or the player's game is finished (0x481210,
   * 0xd9014). A replay puts it away until it's done (0x483ea0).
   */
  get rematchShown(): boolean {
    return (
      this.#submit !== null &&
      this.#matchEnding !== null &&
      this.#replay === null
    );
  }

  /** Holds Rematch down or lets it go - bootstrap.ts, from the pointer. Only swaps its art. */
  setRematchPressed(pressed: boolean): void {
    this.#rematchPressed = pressed;
  }

  /**
   * Ends the player's turn to send it, as the original's end of a turn does
   * (0x45a030, behind Submit's confirmation): their bodies whose time is
   * up leave the board (#growAtTurnEnd), their units' charges grow
   * back (rules' refillCharges), their snipers crouch (#crouch), the
   * turn's combo debuffs come off (rules' dropEndOfTurnBuffs), and there's nothing left to undo. Answers with the
   * turn: the rack as it stands, the tiles that went back into the chest
   * through the door, the board, and what the turn did (#turnActions).
   */
  endTurnToSend(): Turn {
    this.#growAtTurnEnd();
    refillCharges(this.game, this.game.activePlayer);
    this.#crouch();
    dropEndOfTurnBuffs(this.game);
    noteAction(this.game, null);
    this.history.length = 0;
    this.#clearHandSelection();
    this.#deselect();
    this.#refresh();
    return {
      rack: [...this.#hand],
      returned: returnedTiles(this.#dealtDeck, this.#deck),
      board: this.#savedBoard() as unknown as Turn["board"],
      actions: JSON.parse(JSON.stringify(this.#turnActions)) as Turn["actions"],
    };
  }

  /**
   * Whether the board as it stands has the player winning the game (rules'
   * winnerOf): what the original's Submit asks before it sends a turn
   * (0x47db84), to confirm it with "Submit Victory!". A side's pool is the
   * units the board placed into it (#victoryPoolUnitIds); what keeps the
   * player in is in their rack and chest as well as on the board, and
   * what keeps the opponent in off the board is the server's word,
   * `opponentHolding`. `turn` is which of the match's turns this is, from 1.
   */
  wins(opponentHolding: boolean, turn: number): boolean {
    const keeps = (typeName: string) =>
      this.#database.get(typeName)?.keepsPlayerInGame ?? false;
    const holding: [boolean, boolean] = [opponentHolding, opponentHolding];
    holding[this.#me] = [...this.#hand, ...this.#deck].some(
      (tile) => tile !== null && keeps(tile),
    );
    const win = winnerOf({
      units: this.game.units,
      inPool: (unit) => this.#victoryPoolUnitIds.has(unit.id),
      holding,
      turn,
      keepsPlayerInGame: keeps,
      useVictoryHealthPool: this.game.settings.useVictoryHealthPool,
    });
    return win?.winner === this.#me;
  }

  /**
   * Puts the board as an online game's last turn left it - endTurnToSend's
   * board, from either player's game: its units, its counts, the units in
   * each side's victory pool, and each side's units waiting in their dock
   * (this player's back in their dock; the opponent's kept to send back
   * with this player's turn). On this player's turn they get a fresh
   * turn's AP, settings.xml's actionPointsPerTurn (the original's first
   * turn too: its "First Turn AP" setting defaults to that, 0x455cd3); on
   * the opponent's, the board shows the AP they had left. Units made from
   * now on number past the loaded ones (rules' continueUnitIds), and
   * there's nothing to undo.
   */
  loadBoard(board: SavedBoard): void {
    const myTurn = this.#submit !== "waiting";
    this.#putBoard(
      board,
      myTurn ? this.#me : 1 - this.#me,
      myTurn ? this.game.settings.actionPointsPerTurn : board.ap,
      this.#me,
    );
  }

  /**
   * The board as it stands, as a turn sends it (endTurnToSend): its own
   * copy, so the board can change on without changing it - its units
   * without their stats, and their buffs by name (SavedUnit).
   */
  #savedBoard(): SavedBoard {
    const saved = ({ stats: _stats, buffs, ...unit }: Unit): SavedUnit => ({
      ...unit,
      buffs: buffs.map(({ spec, sourceUnitId }) => ({
        name: spec.name,
        sourceUnitId,
      })),
    });
    const docked = (units: Iterable<[number, Unit]>) =>
      [...units].map(([slot, unit]): [number, SavedUnit] => [
        slot,
        saved(unit),
      ]);
    return JSON.parse(
      JSON.stringify({
        units: this.game.units.map(saved),
        ap: this.game.ap,
        koCount: this.game.koCount,
        koCountByType: this.game.koCountByType,
        stompCount: this.game.stompCount,
        gameOver: this.game.gameOver,
        victoryPool: [...this.#victoryPoolUnitIds],
        dockUnits: {
          [this.#me]: docked(this.#dockUnits),
          [1 - this.#me]: docked(this.#opponentDockUnits),
        },
      } satisfies SavedBoard),
    ) as SavedBoard;
  }

  /**
   * Puts `board` down (see loadBoard) for `activePlayer` to act on with
   * `ap`, side `dockSide`'s units waiting in the dock. Units made from now
   * on number past its own (rules' continueUnitIds), and there's nothing
   * to undo. Each unit gets its type's stats back from database.xml, and
   * each of its buffs its entity's own (SavedUnit).
   */
  #putBoard(
    board: SavedBoard,
    activePlayer: number,
    ap: number,
    dockSide: number,
  ): void {
    const unit = (saved: SavedUnit): Unit => ({
      ...saved,
      stats: this.#database.get(saved.typeName)!,
      buffs: saved.buffs.map(({ name, sourceUnitId }) => ({
        spec: this.#powerups.get(name)!.buff!,
        sourceUnitId,
      })),
    });
    const docked = (side: number) =>
      (board.dockUnits[side] ?? []).map(([slot, saved]): [number, Unit] => [
        slot,
        unit(saved),
      ]);
    const units = board.units.map(unit);
    continueUnitIds(units);
    this.#victoryPoolUnitIds = new Set(board.victoryPool);
    this.#opponentDockUnits = docked(1 - this.#me);
    this.#restore({
      state: {
        ...this.game,
        units,
        ap,
        koCount: board.koCount,
        koCountByType: board.koCountByType,
        stompCount: board.stompCount,
        attackStreak: null,
        gameOver: board.gameOver,
        activePlayer,
      },
      hand: this.#hand,
      deck: this.#deck,
      dockUnits: new Map(docked(dockSide)),
      triggerCounts: this.engine.saveCounts(),
      turnActions: [],
    });
    this.history.length = 0;
  }

  /**
   * Sets an online game's last turn up to play back, as the original does
   * whenever a game's board opens, whoever's turn it was (re/README.md "The
   * replay"): the board goes back to how the turn began, for its player to
   * act on with a fresh turn's AP and their dock's units waiting, and the
   * dock, the door, the wheel and Submit make way for the film strip and
   * fast-forward. startReplay plays it. A turn that did nothing has
   * nothing to play, and its board just goes down (loadBoard), as the
   * original starts the turn with nothing recorded (0x457920).
   */
  prepareReplay(turn: LastTurn): void {
    if (turn.actions.length === 0) {
      this.loadBoard(turn.board);
      return;
    }
    const start = turn.start ?? this.#savedBoard();
    this.#replay = {
      actions: turn.actions,
      next: 0,
      playing: false,
      end: turn.board,
    };
    this.#putBoard(
      start,
      turn.seat,
      this.game.settings.actionPointsPerTurn,
      turn.seat,
    );
  }

  /** Whether a last turn is being played back (prepareReplay) - meanwhile bootstrap.ts takes no press on the board but fast-forward's. */
  get replaying(): boolean {
    return this.#replay !== null;
  }

  /**
   * Starts playing the prepared turn (prepareReplay), once the board's on
   * screen - the original's as its scene finishes coming in (0x47c600).
   * Each action plays once all the last one set off is over (#settled,
   * checked every frame), and once the last one's is, the board goes down
   * as the turn left it.
   */
  startReplay(): void {
    if (!this.#replay || this.#replay.playing) return;
    this.#replay.playing = true;
    this.#stepReplay();
  }

  /**
   * Fast-forward (the original's skip, 0x457dd0): what's left of the turn
   * isn't played, and the board goes straight to how it left it.
   */
  skipReplay(): void {
    if (this.#replay) this.#endReplay();
  }

  /** Holds fast-forward down or lets it go - bootstrap.ts, from the pointer. Only swaps its art. */
  setFastForwardPressed(pressed: boolean): void {
    this.#fastForwardPressed = pressed;
  }

  /** Plays the replay's next action - or, after its last, ends it. */
  #stepReplay(): void {
    const replay = this.#replay!;
    const action = replay.actions[replay.next];
    if (!action) {
      this.#endReplay();
      return;
    }
    replay.next += 1;
    this.#playAction(action);
  }

  /**
   * The replay's over: the board goes down as the turn left it (loadBoard)
   * - the original starts the turn there (0x457e00), and puts the dock, the
   * door, the wheel and Submit back (0x484040). The bodies the turn's end
   * took off (#expiredBy) play their Death as they fade out, as they did
   * on the sender's board (#growAtTurnEnd), what grew from them comes up
   * and who it healed is, and the snipers that crouched at it, their
   * player having AP left, kneel (#crouch).
   */
  #endReplay(): void {
    const { end } = this.#replay!;
    this.#replay = null;
    this.#fastForwardPressed = false;
    const expired = this.#expiredBy(end);
    // Who the turn's end healed, worked out here as it was there, and found
    // on the board it sent by where they stand.
    const ahead = cloneState(this.game);
    const regrown = regrow(ahead, ahead.activePlayer).map((ev) => ({
      ev,
      at: ahead.units.find((u) => u.id === ev.unitId)!,
    }));
    const crouched = new Set(
      this.game.units.filter((u) => this.#crouched(u)).map((u) => u.id),
    );
    // The drums that went off at it, worked out the same way: their hits and
    // their wyrms, those the board it sent has.
    const erupted = hatch(ahead, ahead.activePlayer).flatMap((h) => {
      const unit = end.units.find(
        (u) =>
          u.typeName === h.unit.typeName &&
          u.x === h.drum.x &&
          u.y === h.drum.y,
      );
      return unit ? [{ ...h, unit: { ...h.unit, id: unit.id } }] : [];
    });
    this.loadBoard(end);
    this.#showRegrowth(
      regrown.flatMap(({ ev, at }) => {
        const unit = unitAt(this.game, at.x, at.y);
        return unit?.hp === ev.hpAfter ? [{ ...ev, unitId: unit.id }] : [];
      }),
    );
    this.#fadeExpired(expired);
    this.#showSprouts(
      expired.flatMap((body) => {
        const unit = unitAt(this.game, body.x, body.y);
        return unit && unit.typeName === growthOf(body)?.spec.typeName
          ? [unit]
          : [];
      }),
      SPROUT_SECONDS,
    );
    for (const unit of this.game.units) {
      if (this.#crouched(unit) && !crouched.has(unit.id)) this.#kneel(unit);
    }
    this.#showHatched(erupted);
    // A finished game's ending waited for this (endMatch).
    if (this.#matchEnding) this.game.gameOver = this.#matchEnding;
  }

  /**
   * Plays one action of a replayed turn as it was done, with all it shows
   * and sounds, by the same code a player's own takes - minus selecting
   * anything: its unit is the one standing on the square it names, and its
   * target the one the rules offer that unit on the square it aimed at, as
   * a tap finds it (handleTileClick); a tile is played from the slot it
   * was played from, where it went, if it can go there - out of a rack of
   * its own, since this player's rack and chest are their own still, and
   * their banner counts what's in them (#unitCount). One that
   * doesn't fit the board warns and is skipped - the board the turn left
   * goes down at the end either way. A swap through the door has only a
   * label to show - see #playSwap.
   */
  #playAction(action: TurnAction): void {
    if (action.kind === "swap") {
      this.#playSwap();
      return;
    }
    const skip = () =>
      console.warn("A replayed action doesn't fit the board:", action);
    if (action.kind === "deploy") {
      const [x, y] = action.at;
      if (!this.#deployTargetsFor(action.tile).has(`${x},${y}`)) {
        skip();
        return;
      }
      const own = this.#hand;
      this.#hand = own.map(() => null);
      this.#hand[action.slot] = action.tile;
      this.#deploy(action.slot, x, y);
      this.#hand = own;
      return;
    }
    const unit = unitAt(this.game, action.from[0], action.from[1]);
    if (!unit) {
      skip();
      return;
    }
    if (action.kind === "move") {
      this.#move(unit, action.to[0], action.to[1]);
      return;
    }
    const [x, y] = action.at;
    const targets =
      action.kind === "attack"
        ? computeAttackTargets(this.game, unit)
        : action.kind === "heal"
          ? computeHealTargets(this.game, unit)
          : computeAllyAbilityTargets(this.game, unit);
    const target = targets.find((t) => t.x === x && t.y === y);
    if (!target) {
      skip();
    } else if (action.kind === "attack") {
      this.#attack(unit, target);
    } else if (action.kind === "heal") {
      this.#heal(unit, target);
    } else {
      this.#allyAbility(unit, target);
    }
  }

  /**
   * A replayed swap through the door, which is put away: the door's sound,
   * and "Swapped an item!" in the middle of the screen, never saying which
   * tile (0x431139 on). The original shows the label only while replaying
   * (Game vfunc +0x38), so whoever made the swap sees none. The action is
   * done once the label's gone: its "done" ends the label's own sequence.
   */
  #playSwap(): void {
    this.game.ap -= this.game.settings.actionCosts.Swap ?? 1;
    playSound(DOOR_SWAP_SOUND);
    this.#banners.push({
      text: bannerText(lookupString(SWAP_BANNER_KEY, SWAP_BANNER_KEY)),
      over: null,
      seconds: SWAP_BANNER_SECONDS,
      startMs: this.#animMs,
    });
    this.#actionEndsMs =
      this.#animMs + bannerShownSeconds(SWAP_BANNER_SECONDS) * 1000;
    this.#finishAction();
  }

  /**
   * Whether everything the action played last set off has played out, for
   * a replay's next action - or its end, when the board goes down as the
   * turn left it - to wait for. The whole of each plays (the user's call,
   * 2026-11-16): the original moves on at an action's own done
   * (#actionEndsMs, re/README.md "The replay") while what it set off may
   * still be going. So: that done; no sniper still kneeling (#crouch);
   * nothing still going down (#stillDying);
   * no unit in a clip (#inClip); no damage or heal number still floating
   * (FLYOUT_SECONDS from its hit), no health bar still up from a change
   * (HEALTH_BAR_SHOWN_SECONDS), no spell or entrance effect still playing,
   * and no swap's smoke still blowing away. Everything else an action
   * shows is over before one of those: a shot before its hit lands, a
   * swap's units back before its last puff's gone.
   */
  #settled(): boolean {
    if (this.#actionEndsMs !== null && this.#animMs < this.#actionEndsMs) {
      return false;
    }
    for (const { downMs } of this.#crouches.values()) {
      if (this.#animMs < downMs) return false;
    }
    if (this.#stillDying()) return false;
    if (
      this.#flyouts.length > 0 ||
      this.#castEffects.length > 0 ||
      this.#smokePuffs.length > 0
    ) {
      return false;
    }
    for (const unitId of this.#healthBarShows.keys()) {
      if (this.#healthBarOpacityOf(unitId) !== null) return false;
    }
    return !this.game.units.some((unit) => this.#inClip(unit));
  }

  /**
   * Whether `unit` is in (or waiting to start) a clip something set off -
   * not one it rests in. Sampled as a frame would (#currentAnim), which
   * drops one that's over and starts what follows it. A unit with no
   * puppet has no clip to be in.
   */
  #inClip(unit: Unit): boolean {
    const puppet = this.#unitPuppet(unit);
    if (!puppet) return false;
    this.#currentAnim(unit, puppet, this.#animMs);
    return this.#animState.has(unit.id);
  }

  /**
   * The turn's been sent: the rack the server topped back up comes out of
   * the door into the gaps, as a turn's end throws them (see endTurn), and
   * Submit greys out until the opponent has had theirs.
   */
  turnSent({ rack, deck }: Tiles): void {
    const drawn = rack.flatMap((tile, slot) =>
      tile !== null && this.#hand[slot] === null ? [{ tile, slot }] : [],
    );
    this.#hand = [...rack];
    this.#deck = [...deck];
    this.#dealtDeck = [...deck];
    this.#submit = "waiting";
    this.#throwFromDoor(drawn);
    this.#refresh();
  }

  /**
   * An online match is over, `outcome` for this player as the server
   * decided it, and its board celebrates: the original's FUN_00482260,
   * which starts as the answer to a winning turn comes back (0x47e030) and
   * as the playing back of a finished game's last turn ends (0x4841ca). It
   * is a challenge's ending (#syncGameOverEffects) with the match's own
   * puppets (MATCH_OVER_EFFECT_PUPPETS): the board's music stops, the
   * winner's units cheer and the loser's slump, and nothing on the board
   * acts again. A turn being played back plays to its end first - or
   * until it's fast-forwarded (#endReplay).
   */
  endMatch(outcome: "victory" | "defeat"): void {
    this.#matchEnding = outcome;
    if (!this.#replay) this.game.gameOver = outcome;
  }

  /**
   * Which Submit art this frame shows, and its glow: greyed until it can be
   * pressed (submitEnabled - and so once the turn's sent); otherwise held
   * while pressed, and - once the player's out of AP - with the glow over
   * it pulsing, down to half and back every second (0x481444: a
   * forever-repeating FadeTo 127 then 255, 0.5 s each). Null on a board
   * with no Submit, or when its art didn't load.
   */
  #submitButtonDraw(nowMs: number): SubmitButtonDraw | null {
    const { normal, pressed, disabled, overlay } = this.#submitImages;
    if (!this.#submit || !normal || this.nextGameShown) return null;
    const glowing = this.submitEnabled && this.game.ap === 0;
    if (!glowing) this.#submitGlowStartMs = null;
    else this.#submitGlowStartMs ??= nowMs;
    const image = !this.submitEnabled
      ? (disabled ?? normal)
      : this.#submitPressed
        ? (pressed ?? normal)
        : normal;
    return {
      image,
      overlay:
        glowing && overlay
          ? {
              image: overlay,
              alpha: submitGlowAlpha(nowMs - this.#submitGlowStartMs!),
            }
          : null,
    };
  }

  /**
   * Next Game for this frame - held while pressed - with its label, the
   * string table's "Next\nGame" (0x5214ec); null when it isn't up or its
   * art didn't load.
   */
  #nextGameButtonDraw(): NextGameButtonDraw | null {
    const { normal, pressed } = this.#nextGameImages;
    if (!this.nextGameShown || !normal) return null;
    return {
      image: this.#nextGamePressed ? (pressed ?? normal) : normal,
      label: lookupString("Next\nGame"),
    };
  }

  /**
   * Rematch for this frame - held while pressed - with its label, the
   * string table's "Rematch" (0x521490, 0xd15ca), and its glow
   * (rematchGlowAlpha) timed from when it came up; null while it's down
   * (rematchShown) or its art didn't load.
   */
  #rematchButtonDraw(nowMs: number): RematchButtonDraw | null {
    const { normal, pressed, overlay } = this.#rematchImages;
    if (!this.rematchShown || !normal) return null;
    // Once up, it stays up: the ending's never taken back, and nothing
    // plays the turn back again after it (the in-game menu's Replay isn't
    // built), so the glow starts the once.
    this.#rematchShownMs ??= nowMs;
    return {
      image: this.#rematchPressed ? (pressed ?? normal) : normal,
      label: lookupString("Rematch"),
      overlay: overlay
        ? {
            image: overlay,
            alpha: rematchGlowAlpha(nowMs - this.#rematchShownMs),
          }
        : null,
    };
  }

  /** Samples the action-point wheel for this frame, first starting any gem animations the AP has changed since the last one - every AP change (spend, undo, reset) goes through here, so nothing else has to remember to. */
  #apWheelDraw(nowMs: number): ApWheelDraw | null {
    const { background, arrow, gem } = this.#apWheelImages;
    const effects = this.#apRegenDraws();
    // A puzzle can hide the wheel by name, and two of them do - with no
    // wheel drawn, render.ts stops hit-testing clicks on it too.
    if (!background || this.engine.hiddenUi.has("ResetButton")) return null;
    syncGems(this.#apGems, this.game.ap, nowMs);
    return {
      background,
      arrow,
      gem,
      arrowVisible: this.canUndo(),
      gems: this.#apGems.map((g) => gemLook(g, nowMs)),
      effects,
    };
  }

  /**
   * Which way `unit` should currently face: mid-Move, the direction it's
   * walking; mid-Attack, the direction of its target - both purely
   * transient, snapping back to the unit's fixed teamFacing() the instant
   * that one-shot finishes (see render()'s call order above). Idle,
   * Select, Damaged, KnockedOut... all just use teamFacing() - none of
   * them carry a direction of their own. A purely vertical move/attack
   * (same x) also falls back to teamFacing() - the art has no distinct
   * up/down pose, only left/right.
   */
  #currentFacing(unit: Unit): 1 | -1 {
    const anim = this.#animState.get(unit.id);
    if (
      anim?.name === "Move" &&
      anim.from &&
      anim.to &&
      anim.to.x !== anim.from.x
    ) {
      return anim.to.x > anim.from.x ? 1 : -1;
    }
    // Any clip that was started against a target turns the unit toward it:
    // every attack variant (plain "Attack", but equally the "AttackMelee"/
    // "AttackThrow" a dual-range unit swaps in - see #attack()) and a
    // healer's "Ability". Keyed off facingTargetX being set at all rather
    // than a clip-name list, since only those paths ever set it. A ninja
    // mid-swap is still standing on the tile it's leaving, so that's where
    // it faces from - rules state already has it on its target's tile.
    const x = this.#teleports.get(unit.id)?.from.x ?? unit.x;
    if (anim?.facingTargetX !== undefined && anim.facingTargetX !== x) {
      return anim.facingTargetX > x ? 1 : -1;
    }
    return teamFacing(unit.player);
  }

  /**
   * What `unit` should look like right now: which clip, how far into it,
   * and (mid-Move only) where to actually draw it. `animMs` is the
   * virtual clock (see render()), not real time. The rest pose it settles
   * into once nothing else is playing is IdleFull for a live unit at full
   * hp, IdleWeak at or below IDLE_WEAK_HP_FRACTION, plain Idle in between,
   * or KnockedOutIdle for a dead one, forever after (see below) - everything
   * else is a one-shot that gets retired back to that rest pose once
   * played through, except Move, which is "one-shot" in terms of the
   * *travel* (distance x MOVE_SECONDS_PER_TILE) but loops its walk-cycle
   * clip for however long that travel takes, same as any rest pose does.
   */
  #currentAnim(
    unit: Unit,
    puppet: AnimatedPuppet,
    animMs: number,
  ): {
    name: AnimName;
    localT: number;
    pos: GridPos | null;
    /** Set when the clip runs on a loop (a rest clip, IdleActive while selected, Move's walk cycle) rather than playing once - see ClipFade. */
    loop?: boolean;
    /** When the clip being shown started, if it isn't #animState's own - see #earlierFlinchAt. */
    startMs?: number;
    /** Mid-hop only - how high the unit is and how far it has spun, see hit-reaction.ts's arcingHop. */
    hop?: { lift: number; spin: number };
  } {
    // Kneeling, and holding there until it's down (#crouch).
    const crouch = this.#crouches.get(unit.id);
    if (crouch && animMs >= crouch.kneelMs && animMs < crouch.downMs) {
      return {
        name: "Ability",
        localT: Math.min(
          (animMs - crouch.kneelMs) / 1000,
          clipDuration(puppet, "Ability"),
        ),
        pos: null,
        startMs: crouch.kneelMs,
      };
    }
    const anim = this.#animState.get(unit.id);
    if (anim) {
      const elapsed = (animMs - anim.startMs) / 1000;
      if (elapsed >= 0) {
        this.#earlierFlinches.delete(unit.id);
        const isMove = anim.name === "Move" && anim.from && anim.to;
        // A knockback rides its flinch (any of the Damaged clips - see
        // hit-reaction.ts - or KnockedOut fall, or Death for a unit that
        // dies on knockout, if the hit was lethal, or KnockedOutIdle for a
        // body a cast's push moves) but also carries a
        // from/to, so the sprite moves to the tile applyAttackResult
        // already put it on (see #attack). The move starts with the clip
        // and eases across in its own short time (shoveSeconds), not the
        // clip's length - the original runs the two side by side
        // (FUN_00449820, 0x44a682). One that outlasts its clip holds the
        // clip's last frame until it lands.
        const isShove =
          (isDamagedAnim(anim.name) ||
            anim.name === "KnockedOut" ||
            anim.name === "Death" ||
            anim.name === "KnockedOutIdle") &&
          !!anim.from &&
          !!anim.to;
        // A chieftain's lunge rides his AttackMove the same way, eased in
        // over its first Attack tag (see hit-reaction.ts's lungeProgress).
        const isLunge = anim.name === "AttackMove" && !!anim.from;
        const shoveSecs = anim.shoveSeconds ?? SHOVE_SECONDS;
        const clipLen = clipDuration(puppet, anim.name);
        const activeDuration = isMove
          ? tileDistance(anim.from as GridPos, anim.to as GridPos) *
            MOVE_SECONDS_PER_TILE
          : isShove || isLunge
            ? Math.max(clipLen, shoveSecs)
            : clipLen;

        // IdleActive is dropped the instant the unit is deselected, even
        // mid-playthrough, rather than waiting out its first cycle like a
        // normal one-shot - deselecting should snap back to Idle right away.
        const isStaleIdleActive =
          anim.name === "IdleActive" && unit !== this.selectedUnit;
        // Move's walk cycle goes round for as long as the walk takes; every
        // other clip plays once and holds its last frame.
        const clipTime = (seconds: number) =>
          isMove && clipLen > 0
            ? seconds % clipLen
            : Math.min(seconds, clipLen);

        if (
          !isStaleIdleActive &&
          activeDuration > 0 &&
          elapsed < activeDuration
        ) {
          const localT = clipTime(elapsed);
          if (isShove && anim.hop) {
            const from = anim.from as GridPos;
            const to = anim.to as GridPos;
            const { progress, lift, spin } = arcingHop(
              elapsed,
              shoveSecs,
              to.x > from.x ? 1 : -1,
            );
            return {
              name: anim.name,
              localT,
              pos: lerpPos(from, to, progress),
              hop: { lift, spin },
            };
          }
          const pos = isMove
            ? lerpPos(
                anim.from as GridPos,
                anim.to as GridPos,
                elapsed / activeDuration,
              )
            : isShove
              ? lerpPos(
                  anim.from as GridPos,
                  anim.to as GridPos,
                  shoveProgress(elapsed, shoveSecs),
                )
              : isLunge
                ? lerpPos(
                    anim.from as GridPos,
                    anim.to as GridPos,
                    lungeProgress(elapsed, shoveSecs),
                  )
                : null;
          // IdleActive goes round for as long as the unit stays selected
          // (below), from its first time through.
          return {
            name: anim.name,
            localT,
            pos,
            loop: !!isMove || anim.name === "IdleActive",
          };
        }
        // Select has no dedicated "selected" rest clip, so keep looping the
        // Select clip itself for as long as this unit remains selected,
        // rather than falling through to Idle after one play-through -
        // mirrors how KnockedOut settles into KnockedOutIdle, just reusing
        // its own clip as the loop.
        if (
          anim.name === "IdleActive" &&
          unit === this.selectedUnit &&
          activeDuration > 0
        ) {
          return {
            name: anim.name,
            localT: elapsed % activeDuration,
            pos: null,
            loop: true,
          };
        }
        // Finished. One that blends fades out into whatever comes next, from
        // the frame it ended on.
        if (anim.blend) {
          this.#clipFades.set(unit.id, {
            name: anim.name,
            t: clipTime(activeDuration),
            loop: !!isMove,
            startMs: anim.startMs + activeDuration * 1000,
          });
        }
        if (anim.then) {
          // Finished, with a follow-up: that starts the moment this ends.
          this.#animState.set(unit.id, {
            name: anim.then,
            startMs: anim.startMs + activeDuration * 1000,
            facingTargetX: anim.facingTargetX,
          });
          return this.#currentAnim(unit, puppet, animMs);
        }
        this.#animState.delete(unit.id); // finished - fall through to rest pose below
      } else {
        // A multi-hit attack's earlier hits land before this reaction does,
        // and the unit flinches at each - where it stood, if the last hit
        // is going to shove it.
        const flinch = this.#earlierFlinchAt(unit, puppet, animMs);
        if (flinch) return { ...flinch, pos: anim.from ?? null };
        // A sniper getting up goes on until this lands. Played as if it
        // were all there is, so it ends, and fades out, as it always does.
        if (anim.meanwhile) {
          this.#animState.set(unit.id, anim.meanwhile);
          const shown = this.#currentAnim(unit, puppet, animMs);
          const { startMs } = this.#animState.get(unit.id) ?? {};
          this.#animState.set(unit.id, anim);
          if (startMs !== undefined) {
            return { ...shown, startMs, pos: anim.from ?? null };
          }
        }
        // Scheduled to start later (e.g. Damaged/KnockedOut waiting on the
        // attacker's impact frame, see #attack) - not finished, just not
        // begun yet. Until it does, the unit holds the stance it was
        // already in (#standingPose: IdleFull stays IdleFull until the hit
        // lands, then Damaged, then Idle). unit.knockedOut is already true
        // by now even for a pending KnockedOut (that flag is instant
        // rules-state, see #attack) - it stays standing regardless, since
        // nothing has visually landed yet. But a pending knockback slide carries a
        // `from`: pin the sprite there until it starts, otherwise pos:null
        // would draw it at the destination tile applyAttackResult already
        // moved it to in rules state, and the slide would then snap back
        // to `from` before playing.
        // ...except a unit waiting on its own Revived clip, which is still
        // lying there - standing it up would be early, exactly the thing
        // #pendingRevives exists to prevent. Same for a stomped body
        // waiting on its Death clip until its stomper lands, and a body
        // waiting on a cast's push.
        const pending = this.#pendingRevives.get(unit.id);
        const lying =
          (pending !== undefined && animMs < pending) ||
          this.#fadingBodies.some((b) => b.unit === unit && b.lying) ||
          anim.name === "KnockedOutIdle";
        const waiting: AnimName = lying
          ? "KnockedOutIdle"
          : this.#standingPose(unit, puppet, animMs);
        const localT = this.#loopT(unit, puppet, waiting, animMs);
        return { name: waiting, localT, pos: anim.from ?? null, loop: true };
      }
    }

    const pendingRevive = this.#pendingRevives.get(unit.id);
    if (pendingRevive !== undefined && animMs >= pendingRevive) {
      this.#pendingRevives.delete(unit.id);
    }
    const down =
      unit.knockedOut ||
      (pendingRevive !== undefined && animMs < pendingRevive);
    const restName: AnimName = down
      ? "KnockedOutIdle"
      : this.#standingPose(unit, puppet, animMs);
    const localT = this.#loopT(unit, puppet, restName, animMs);
    return { name: restName, localT, pos: null, loop: true };
  }

  /**
   * Where in its looping rest clip `name` a unit is at `animMs`. Every
   * loop runs on the one shared clock, except the celebration: each unit
   * starts its Cheer/Defeated at its own random point (#celebrations),
   * so the side isn't cheering in lockstep, as in the original.
   */
  #loopT(
    unit: Unit,
    puppet: AnimatedPuppet,
    name: AnimName,
    animMs: number,
  ): number {
    const duration = clipDuration(puppet, name);
    if (duration <= 0) return 0;
    const pick = this.#celebrations.get(unit.id);
    const offset = pick?.name === name ? pick.phase * duration : 0;
    return (animMs / 1000 + offset) % duration;
  }

  /**
   * The clip `unit` is cross-fading out of at `animMs` (see #clipFades), for
   * poseAt. None once CLIP_BLEND_SECONDS have gone, or once the unit has
   * started another clip since the fade began: a clip played with no
   * blend ends a fade still running, as the original's FUN_00499410 does
   * when handed none (0x49948c).
   */
  #clipBlendAt(
    unit: Unit,
    puppet: AnimatedPuppet,
    animMs: number,
  ): ClipBlend | null {
    const fade = this.#clipFades.get(unit.id);
    if (!fade) return null;
    const elapsed = (animMs - fade.startMs) / 1000;
    const from = fade.puppet ?? puppet;
    const anim = this.#animState.get(unit.id);
    const replaced =
      anim !== undefined &&
      anim.startMs > fade.startMs &&
      anim.startMs <= animMs;
    if (elapsed >= CLIP_BLEND_SECONDS || replaced) {
      this.#clipFades.delete(unit.id);
      return null;
    }
    const duration = clipDuration(from, fade.name);
    const t = fade.t + elapsed;
    return {
      name: fade.name,
      t: fade.loop && duration > 0 ? t % duration : t,
      weight: 1 - elapsed / CLIP_BLEND_SECONDS,
      puppet: from,
    };
  }

  /**
   * The earlier-hit flinch `unit` should show at `animMs` (see
   * #earlierFlinches): the one started by the latest hit that has landed,
   * while its clip is still playing - null before the first lands, or once
   * one has played out with the next not yet due.
   */
  #earlierFlinchAt(
    unit: Unit,
    puppet: AnimatedPuppet,
    animMs: number,
  ): { name: AnimName; localT: number; startMs: number } | null {
    const flinches = this.#earlierFlinches.get(unit.id);
    if (!flinches) return null;
    const startMs = flinches.startsMs.filter((s) => s <= animMs).at(-1);
    if (startMs === undefined) return null;
    const localT = (animMs - startMs) / 1000;
    if (localT >= clipDuration(puppet, flinches.name)) return null;
    return { name: flinches.name, localT, startMs };
  }

  /**
   * The loop a unit that's on its feet and not mid-action stands in: the
   * celebration once the challenge's ending has actually started (which
   * waits for the last unit to finish falling - see #stillDying), else
   * IdleFull at full HP, IdleWeak at or below IDLE_WEAK_HP_FRACTION (or
   * INANIMATE_IDLE_WEAK_HP_FRACTION), and plain Idle in between. Driven by
   * the HP its health bar is currently SHOWING (#poseHp), not the raw
   * rules value: resolveAttack/resolveHeal
   * commit HP the instant the player clicks, while the hit itself doesn't
   * land until the attacker's impact frame, so reading unit.hp would change
   * a unit's stance at click time with nothing on screen to justify it yet.
   */
  #standingPose(unit: Unit, puppet: AnimatedPuppet, animMs: number): AnimName {
    const celebration = this.#celebrationAnim(unit, puppet);
    if (celebration) return celebration;
    const hp = this.#poseHp(unit, animMs);
    const maxHp = maxHpOf(unit);
    if (hp >= maxHp) return "IdleFull";
    const weakFraction =
      unit.stats.inanimate || this.#victoryPoolUnitIds.has(unit.id)
        ? INANIMATE_IDLE_WEAK_HP_FRACTION
        : IDLE_WEAK_HP_FRACTION;
    if (hp <= maxHp * weakFraction) return "IdleWeak";
    return "Idle";
  }

  /**
   * The HP `unit`'s rest pose should reflect at `animMs`: its pre-hit value
   * until the change's reaction (the hit is in flight - see
   * #playEventReactions' `lookMs`), and its real HP from that moment on.
   * Purely a presentation concern; rules state is already committed either
   * way.
   */
  #poseHp(unit: Unit, animMs: number): number {
    const hpAnim = this.#healthBarAnims.get(unit.id);
    return hpAnim && animMs < hpAnim.lookMs ? hpAnim.from : unit.hp;
  }

  /**
   * Plays this unit's clip <Tag Type="PlaySound"> cues (attack whoosh,
   * footstep, damage grunt, KO thud...) as its sampled play time crosses
   * each tag's Time - the audio counterpart of poseAt()'s activeOverrides(),
   * see crossedSoundTags(). Only fires while `anim` is a genuine one-shot/
   * travel instance tracked in #animState (Move, Attack, Damaged,
   * KnockedOut, Taunt, equip reactions, ...) - a rest loop (Idle/IdleFull/
   * IdleWeak/KnockedOutIdle) has no #animState entry and no PlaySound tags
   * in the data either, so it's skipped rather than tracked. `anim` is
   * #currentAnim's result for this unit this frame, already computed by the
   * caller.
   */
  #triggerSounds(
    unit: Unit,
    puppet: AnimatedPuppet,
    anim: { name: AnimName; localT: number; startMs?: number },
  ): void {
    const tags = puppet.soundTags[anim.name];
    if (!tags) return;
    const startMs = anim.startMs ?? this.#animState.get(unit.id)?.startMs;
    if (startMs === undefined) return;

    const prev = this.#soundState.get(unit.id);
    const fromT =
      prev && prev.animName === anim.name && prev.startMs === startMs
        ? prev.lastT
        : undefined;
    for (const filename of crossedSoundTags(tags, fromT, anim.localT)) {
      playSound(filename);
    }
    this.#soundState.set(unit.id, {
      animName: anim.name,
      startMs,
      lastT: anim.localT,
    });
  }

  /**
   * Spawns this unit's clip SpawnEffectGroup effects as its play time
   * crosses each tag's Time, #triggerSounds' counterpart on the same terms.
   * One pinned to a bone - a muzzle flash at BoneLaunchpoint, the heavy's
   * shells at BoneRoot - appears where that bone is at that moment (see
   * #bonePoint), mirrored to face the way the unit does. One with no bone
   * is an attack's own visual - the impaler's big-attack javelin, the
   * archer's charge-up, the chieftain's whirlwind - and hangs from the
   * corner of the unit's box, facing the same way (see #tagPoint). Only an
   * attack clip's unanchored tags, and a Revived clip's (a raised phantom's
   * spawn burst), are this method's: a heal's Ability clip plays its own
   * through #spawnHealEffects, and an attack's (the axe thrower's cut-down
   * throw) through #attack.
   */
  #triggerBoneEffects(
    unit: Unit,
    puppet: AnimatedPuppet,
    anim: {
      name: AnimName;
      localT: number;
      pos: GridPos | null;
      startMs?: number;
    },
  ): void {
    const tags = puppet.spawnEffectTags[anim.name];
    if (!tags) return;
    const startMs = anim.startMs ?? this.#animState.get(unit.id)?.startMs;
    if (startMs === undefined) return;

    const prev = this.#boneEffectState.get(unit.id);
    const fromT =
      prev && prev.animName === anim.name && prev.startMs === startMs
        ? prev.lastT
        : undefined;
    const at = anim.pos ?? { x: unit.x, y: unit.y };
    for (const tag of crossedTags(tags, fromT, anim.localT)) {
      if (!tag.bone && !playsUnanchoredEffects(anim.name)) continue;
      void this.#loadAndPushCastEffect(
        tag.filename,
        at.x,
        at.y,
        0,
        "front",
        false,
        1,
        {
          offsetUnits: this.#tagPoint(unit, puppet, anim.name, tag),
          facing: this.#currentFacing(unit),
        },
      );
    }
    this.#boneEffectState.set(unit.id, {
      animName: anim.name,
      startMs,
      lastT: anim.localT,
    });
  }

  /**
   * An effect puppet's own Play-clip tags, fired as `localT` crosses them:
   * its sounds (an explosion's bang, the armor buster's pulverize), and its
   * bone-anchored SpawnEffectGroup tags - the dragon power's Play clip
   * breathing fire from its BoneFlameBreath - placed like
   * #triggerBoneEffects places a unit's, relative to the effect's own
   * position and facing.
   */
  #triggerCastEffectTags(effect: ActiveCastEffect, localT: number): void {
    for (const name of crossedSoundTags(
      effect.puppet.soundTags.Play,
      effect.lastT,
      localT,
    )) {
      playSound(name);
    }
    const facing = effect.placement.facing ?? 1;
    // The effect's own art origin: a bone it has no track for leaves its
    // spawn there (see #tagPoint).
    const base = effect.placement.offsetUnits;
    for (const tag of crossedTags(
      effect.puppet.spawnEffectTags.Play,
      effect.lastT,
      localT,
    )) {
      if (!tag.bone) continue;
      const point = bonePointAt(effect.puppet, "Play", tag.time, tag.bone);
      void this.#loadAndPushCastEffect(
        tag.filename,
        effect.x,
        effect.y,
        0,
        effect.layer,
        false,
        effect.scale,
        {
          offsetUnits: point
            ? {
                x: base.x + point.x * facing * effect.scale,
                y: base.y + point.y * effect.scale,
              }
            : base,
          facing,
        },
      );
    }
    effect.lastT = localT;
  }

  /**
   * Where `bone` is on `unit`, `t` seconds into its `animName` clip: puppet
   * units from its tile's centre, with its current facing applied - the
   * bone's place in the art (see puppet-loader.ts's bonePointAt) from where
   * the art stands (#artOffset). Null for a unit with no puppet loaded or a
   * clip with no such bone.
   */
  #bonePoint(
    unit: Unit,
    animName: AnimName,
    t: number,
    bone: string,
  ): { x: number; y: number } | null {
    const puppet = this.#unitPuppet(unit);
    if (!puppet) return null;
    const point = bonePointAt(puppet, animName, t, bone);
    if (!point) return null;
    const facing = this.#currentFacing(unit);
    const art = this.#artOffset(unit, puppet, facing);
    return { x: art.x + point.x * facing, y: art.y + point.y };
  }

  /**
   * Where a clip tag of `unit`'s (drawn with `puppet`) spawns its effect,
   * in puppet units from its tile's centre, facing the way it does: its
   * bone at the tag's time into `animName` (see #bonePoint) or, for a tag
   * with no bone, the corner of its puppet box (puppet-loader.ts's
   * boxCorner). A bone the clip has no track for leaves the bone query at
   * no offset, so the effect starts at the art's origin (FUN_0049a910 at
   * 0x49aa28: the track sampler returns at once for -1, and the corner
   * offset is then taken off).
   */
  #tagPoint(
    unit: Unit,
    puppet: AnimatedPuppet,
    animName: AnimName,
    tag: { time: number; bone: string },
  ): { x: number; y: number } {
    const facing = this.#currentFacing(unit);
    if (!tag.bone) {
      const anchor =
        this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
      return boxCorner(puppet, anchor, facing);
    }
    return (
      this.#bonePoint(unit, animName, tag.time, tag.bone) ??
      this.#artOffset(unit, puppet, facing)
    );
  }

  /**
   * @param delaySeconds how far in the future this should actually start
   *   (e.g. Damaged/KnockedOut waiting on the attacker's impact frame) - 0
   *   starts immediately.
   * @param facingTargetX Attack only - see UnitAnim.facingTargetX.
   * @param then see UnitAnim.then.
   * @param blend see UnitAnim.blend. It fades in from whatever is showing
   *   now, so it's for a clip that starts at once.
   */
  #playAnim(
    unit: Unit,
    name: AnimName,
    walk?: {
      from: GridPos;
      to: GridPos;
      shoveSeconds?: number;
      hop?: boolean;
    },
    delaySeconds = 0,
    facingTargetX?: number,
    then?: AnimName,
    blend = false,
  ): void {
    const puppet = blend ? this.#unitPuppet(unit) : undefined;
    if (puppet) {
      const shown = this.#currentAnim(unit, puppet, this.#animMs);
      this.#clipFades.set(unit.id, {
        name: shown.name,
        t: shown.localT,
        loop: shown.loop,
        startMs: this.#animMs,
      });
    }
    const current = this.#animState.get(unit.id);
    this.#animState.set(unit.id, {
      name,
      startMs: this.#animMs + delaySeconds * 1000,
      from: walk?.from,
      to: walk?.to,
      shoveSeconds: walk?.shoveSeconds,
      hop: walk?.hop,
      facingTargetX,
      then,
      blend,
      // One still waiting for its turn passes on what was playing.
      meanwhile: current?.playsOn
        ? current
        : current && current.startMs > this.#animMs
          ? current.meanwhile
          : undefined,
    });
  }

  /**
   * Handles a click on board tile (x, y): deploy a readied hand tile,
   * select a unit, move the selected unit there, attack an enemy there,
   * heal or swap with an ally there, or deselect - whichever applies. An
   * ally the selected unit can act on gets that action rather than being
   * selected itself, in the original's own order (FUN_00444720): attack,
   * then heal, then ally ability.
   */
  handleTileClick(x: number, y: number): void {
    if (this.game.gameOver || !inBounds(this.game.board, x, y)) return;

    // A readied hand tile takes priority: a click on a valid deploy tile
    // places it; any other click just cancels the readied state and falls
    // through to normal board handling.
    if (this.#selectedHandIndex !== null) {
      if (this.deployTargets.has(`${x},${y}`)) {
        this.#deploy(this.#selectedHandIndex, x, y);
        this.#refresh();
        return;
      }
      this.#clearHandSelection();
    }

    const clickedUnit = unitAt(this.game, x, y);
    const selected = this.selectedUnit;
    // Attack and heal targets are matched by tile, not by clickedUnit: a
    // knocked-out body (a wraith's consume, a revive) is invisible to
    // unitAt(). Standing targets come first in attackTargets, so they win a
    // shared tile.
    const target = this.attackTargets.find((u) => u.x === x && u.y === y);
    const healTarget = this.healTargets.find((u) => u.x === x && u.y === y);
    const allyTarget = this.allyAbilityTargets.find((u) => u === clickedUnit);

    if (!selected) {
      if (clickedUnit && this.#mine(clickedUnit)) this.#select(clickedUnit);
    } else if (clickedUnit === selected) {
      this.#deselect();
    } else if (target) {
      this.#attack(selected, target);
    } else if (healTarget) {
      this.#heal(selected, healTarget);
    } else if (allyTarget) {
      this.#allyAbility(selected, allyTarget);
    } else if (this.moveRange.has(`${x},${y}`)) {
      this.#move(selected, x, y);
    } else if (clickedUnit && this.#mine(clickedUnit)) {
      this.#select(clickedUnit);
    } else {
      this.#deselect();
    }
    this.#refresh();
  }

  /** Whether the player can pick `unit` up: one of theirs, or one of the opponent's under their Whisperer's hold (rules' isCommanded). */
  #mine(unit: Unit): boolean {
    return unit.player === this.#me || isCommanded(this.game, unit);
  }

  /**
   * Deals a fresh opening hand: the civ's whole deck into the chest, then
   * the rack filled from it the way the original opens a match (rules'
   * dealOpeningRack): at least settings.xml's `<initialUnitWeighting>`
   * units, no bamboo, and the rack shuffled. What the start of a live game does, and what
   * the deck test rig (deck-sandbox.html) calls to try a deal. A no-op
   * with no civ (nothing to deal from).
   *
   * Wipes the undo history: the deal is the new starting point, and the
   * snapshots behind it belong to a hand that no longer exists.
   */
  dealOpeningHand(): void {
    if (!this.#civ) return;
    const dealt = dealOpeningRack(
      this.#civ.deck,
      TILE_RACK_SLOT_COUNT,
      this.game.settings.initialUnitWeighting,
      (tile) => this.#database.get(tile)?.type === "unit",
      this.#rng,
    );
    this.#takeTiles(dealt.hand, dealt.deck);
    this.ui.log(
      `Dealt ${dealt.drawn.length}: ${dealt.drawn.map((d) => d.tile).join(", ")}`,
    );
    this.#refresh();
  }

  /**
   * Gives the player tiles dealt somewhere else - an online game's, by its
   * server, which keeps them from the opponent: `rack` in the dock (null in
   * an empty slot) and `deck` in the chest. Like dealOpeningHand, a new
   * starting point, with no undo history behind it.
   */
  dealTiles(rack: Rack, deck: readonly string[]): void {
    this.#takeTiles([...rack], [...deck]);
    this.ui.log(`Dealt ${rack.filter((tile) => tile !== null).join(", ")}`);
    this.#refresh();
  }

  /** Puts `hand` in the dock and `deck` in the chest, as a fresh deal. */
  #takeTiles(hand: Rack, deck: string[]): void {
    this.#deck = deck;
    this.#dealtDeck = [...deck];
    this.#hand = hand;
    this.#dockUnits.clear();
    this.#dockRevivals.clear();
    this.history.length = 0;
    this.#clearHandSelection();
    this.#deselect();
  }

  /**
   * Ends the turn: tops the rack back up from the chest - not with the
   * tiles swapped away this turn, unless nothing else is left (rules'
   * refillHand) - refreshes AP,
   * takes the side's bodies whose time is up off (#growAtTurnEnd), tops
   * the side's units back up to full charges (rules' refillCharges - a
   * Barbed Crystal grows its thorns back), has its snipers crouch
   * (#crouch), takes the turn's Shaolin combo
   * debuffs off (rules' dropEndOfTurnBuffs) and drops the undo history (a
   * finished turn can't be taken back).
   *
   * This is only the tile/AP half of a turn - handing play to an opponent
   * needs a second player, which this prototype has no flow for. The deck
   * rig uses it to watch the rack refill over several turns.
   *
   * @returns the tile names drawn, in the order they came out
   */
  endTurn(): string[] {
    const filled = refillHand(
      this.#deck,
      this.#hand,
      TILE_RACK_SLOT_COUNT,
      this.#rng,
      returnedTiles(this.#dealtDeck, this.#deck),
    );
    this.#deck = filled.deck;
    this.#dealtDeck = [...filled.deck];
    this.#hand = filled.hand;
    this.game.ap = this.game.settings.actionPointsPerTurn;
    this.#growAtTurnEnd();
    // There's no other player here to end a turn of theirs, so this
    // player's own drums go off as if they had.
    this.#showHatched(hatch(this.game, 1 - this.game.activePlayer));
    refillCharges(this.game, this.game.activePlayer);
    this.#crouch();
    dropEndOfTurnBuffs(this.game);
    // A new turn starts a new list of actions.
    noteAction(this.game, null);
    this.history.length = 0;
    this.#clearHandSelection();
    this.#deselect();
    this.#throwFromDoor(filled.drawn);
    this.ui.log(
      filled.drawn.length
        ? `Turn ended. Drew ${filled.drawn.map((d) => d.tile).join(", ")}. ${this.#deck.length} left in the chest.`
        : `Turn ended. Nothing left to draw.`,
    );
    // A new turn snaps the banners' bars to the pools (0x48412a).
    this.#snapPoolBars();
    this.#refresh();
    return filled.drawn.map((d) => d.tile);
  }

  /**
   * Takes the bodies of the side whose turn is ending off the board once
   * they've lain out their time (rules' expireBodies), each playing its
   * Death clip while it fades out, from where it lies, as the original's
   * turn end plays it (anim type 0x15, 0x45a2af) - as a stomped body goes,
   * minus the stomp. Ahead of that the Wildwood's healing (rules' regrow),
   * and after it their Saplings coming up where those bodies lay (rules'
   * sprout).
   */
  #growAtTurnEnd(): void {
    const { activePlayer } = this.game;
    this.#showRegrowth(regrow(this.game, activePlayer));
    const expired = expireBodies(this.game, activePlayer);
    this.#fadeExpired(expired);
    this.#showSprouts(
      sprout(this.game, expired).map((s) => s.unit),
      SPROUT_SECONDS,
    );
    this.#showHatched(hatch(this.game, activePlayer));
  }

  /**
   * Each drum that went off as the turn ended (rules' hatch): it shakes
   * apart as the ground opens over the squares it hits, its wyrm comes up
   * out of it, and whoever's around takes the blow as it's through.
   */
  #showHatched(hatched: readonly Hatched[]): void {
    for (const { unit, drum, cast, died } of hatched) {
      const through = ERUPT_SECONDS + ERUPT_HIT_SECONDS;
      this.#fadeExpired([drum], ERUPT_SECONDS);
      this.#raisedAppearMs.set(unit.id, this.#animMs + ERUPT_SECONDS * 1000);
      this.#playAnim(unit, "Deploy", undefined, ERUPT_SECONDS);
      void this.#loadAndPushCastEffect(
        ERUPT_EFFECT,
        unit.x,
        unit.y,
        ERUPT_SECONDS,
        "front",
        true,
      );
      this.#playEventReactions(cast.events, () => through, {
        died,
        flinchOf: this.#flinches(cast.hits, drum.stats.damageType, false),
      });
      this.ui.log(
        `A ${unit.typeName} comes up at (${unit.x},${unit.y}), hitting ${cast.hits.length}.`,
      );
    }
  }

  /** Each of `bodies`, already off the board, plays its Death clip from where it lies, `delaySeconds` from now, while it fades out (#fadingBodies). */
  #fadeExpired(bodies: readonly Unit[], delaySeconds = 0): void {
    const fadeStartMs = this.#animMs + delaySeconds * 1000;
    for (const unit of bodies) {
      this.#fadingBodies.push({ unit, fadeStartMs, lying: true });
      this.#playAnim(unit, "Death", undefined, delaySeconds);
    }
  }

  /** Each of `grown`, new on the board, comes up out of the ground `delaySeconds` from now, not drawn until then: its Deploy clip, in SPROUT_EFFECT. */
  #showSprouts(grown: readonly Unit[], delaySeconds: number): void {
    for (const unit of grown) {
      this.#raisedAppearMs.set(unit.id, this.#animMs + delaySeconds * 1000);
      this.#playAnim(unit, "Deploy", undefined, delaySeconds);
      void this.#loadAndPushCastEffect(
        SPROUT_EFFECT,
        unit.x,
        unit.y,
        delaySeconds,
        "front",
        true,
      );
      this.ui.log(`A ${unit.typeName} grows at (${unit.x},${unit.y}).`);
    }
  }

  /** What a turn's end healed (rules' regrow): each one's bar and number, with a heal's plus signs, as the Saplings beside them stretch (their Ability clip). */
  #showRegrowth(events: Extract<GameEvent, { type: "heal" }>[]): void {
    this.#playEventReactions(events, () => REGROWTH_SECONDS);
    const healers = new Set<Unit>();
    for (const { unitId, amount } of events) {
      const unit = this.#unitById(unitId)!;
      this.ui.log(`${unit.typeName} grows back ${amount} HP.`);
      this.#spawnHealCrosses(unit, REGROWTH_SECONDS);
      for (const other of this.game.units) {
        if (
          other.stats.regrowth > 0 &&
          other.stats.inanimate &&
          other.player === unit.player &&
          Math.max(Math.abs(other.x - unit.x), Math.abs(other.y - unit.y)) <= 1
        ) {
          healers.add(other);
        }
      }
    }
    for (const healer of healers) this.#playAnim(healer, "Ability");
  }

  /**
   * The bodies the turn being played back took off as it ended, for its
   * end to fade out (#endReplay): those of its player that the turn's end
   * would take off the board as the replay leaves it (rules'
   * expireBodies, on a copy), and that `end`, the board the turn sent,
   * no longer has.
   */
  #expiredBy(end: SavedBoard): Unit[] {
    const kept = new Set(end.units.map((u) => u.id));
    return expireBodies(cloneState(this.game), this.game.activePlayer).filter(
      (u) => !kept.has(u.id),
    );
  }

  /**
   * The door opens and throws each drawn tile back to its slot - whether it
   * was swapped away this turn or spent on the board, they all come out of
   * the same doorway.
   */
  #throwFromDoor(drawn: readonly { tile: string; slot: number }[]): void {
    this.#doorOpenStartMs = this.#animMs;
    this.#doorSoundT = undefined;
    this.#tileFlights = drawn.map(({ tile, slot }, i) => ({
      typeName: tile,
      launched: false,
      slot,
      startMs:
        this.#animMs + (TILE_LAUNCH_SECONDS + i * TILE_STAGGER_SECONDS) * 1000,
    }));
  }

  /**
   * Swaps dock tile `index` for another out of the chest - dropping it into
   * the door. Costs the Swap action (settings.xml, 1 AP).
   *
   * Refused, with nothing spent, when the chest is empty: there'd be
   * nothing to swap with but the tile itself. That's our rule, not a
   * recovered one - a challenge's chest is always empty, and charging AP to
   * hand the same tile straight back would just be a trap.
   *
   * @returns whether the swap happened
   */
  swapHandTile(index: number): boolean {
    if (this.game.gameOver) return false;
    if (this.#hand[index] == null) return false;
    if (this.#deck.length === 0) return false;
    if (!this.#canAfford("Swap")) {
      this.ui.log("Not enough AP to swap.");
      return false;
    }
    const swapped = this.#hand[index] as string;
    this.#pushHistory({ kind: "swap", slot: index });
    const result = returnTileToChest(this.#deck, this.#hand, index);
    this.#deck = result.deck;
    this.#hand = result.hand;
    // The chest only holds type names: a respawned unit swapped into it
    // comes back out as a fresh one.
    this.#dockUnits.delete(index);
    this.#dockRevivals.delete(index);
    this.game.ap -= this.game.settings.actionCosts.Swap ?? 1;
    playSound(DOOR_SWAP_SOUND);
    this.#clearHandSelection();
    this.ui.log(
      `${swapped} goes into the door. AP: ${this.game.ap} (replaced when the turn ends)`,
    );
    this.#finishAction();
    this.#refresh();
    return true;
  }

  /** How many tiles are mid-throw from the door right now, for the deck test rig's readout. */
  get flyingTiles(): number {
    return this.#tileFlights.length;
  }

  /** What's in the chest right now, for the deck test rig's readout. */
  get chest(): readonly string[] {
    return this.#deck;
  }

  /** The dock's slots right now (null where empty), for the deck test rig's readout. */
  get rack(): Rack {
    return this.#hand;
  }

  /** Reverts to the state before the last move/attack/deploy, if there is one. */
  undo(): void {
    const snapshot = this.history.pop();
    if (snapshot) this.#restore(snapshot);
  }

  /** Reverts the whole turn - back to the state before its first move/attack/deploy - if anything has been done yet. */
  resetTurn(): void {
    const snapshot = this.history[0];
    if (!snapshot) return;
    this.history.length = 0;
    this.#restore(snapshot);
  }

  /**
   * The action-point wheel was pressed: a tap rewinds one action, a long
   * press (see ap-wheel.ts's AP_WHEEL_LONG_PRESS_MS) resets the whole turn.
   * That's the original's "Partial Undo: ON" mode (iTactics_PartialUndo) -
   * with it OFF, its default, even a tap resets the whole turn, which would
   * leave no way to undo just one action here since this client has no
   * settings menu to switch it. Like the original, it's a no-op (no flash)
   * with nothing to undo; otherwise it flashes the screen white first.
   * Once the challenge is won it's out of play altogether - a win can't be
   * taken back, so the wheel doesn't so much as click.
   */
  activateApWheel(longPress: boolean): void {
    if (this.game.gameOver === "victory") return;
    playSound(AP_WHEEL_SOUND);
    if (!this.canUndo()) return;
    this.#resetFlashStartMs = performance.now();
    if (longPress) this.resetTurn();
    else this.undo();
  }

  /** Puts `snapshot` back as the live state and drops every in-flight animation - the shared tail of undo() and resetTurn(). */
  #restore(snapshot: HistoryEntry): void {
    // Mutate the existing `game` object in place rather than reassigning
    // `this.game` - PuzzleEngine was constructed with a reference to this
    // exact object, and swapping it out from under that reference would
    // leave the engine reading stale state.
    this.game.units = snapshot.state.units;
    this.game.ap = snapshot.state.ap;
    this.game.koCount = snapshot.state.koCount;
    this.game.koCountByType = snapshot.state.koCountByType;
    this.game.stompCount = snapshot.state.stompCount;
    this.game.attackStreak = snapshot.state.attackStreak;
    this.game.gameOver = snapshot.state.gameOver;
    this.game.activePlayer = snapshot.state.activePlayer;
    // Hand lives on this controller, not in GameState - restore it from the
    // same snapshot so an undone deploy puts the tile back on the dock.
    this.#hand = snapshot.hand;
    this.#dockUnits = snapshot.dockUnits;
    this.#dockRevivals.clear();
    // Same for the chest behind the door - an undone swap has to put the
    // tile it swapped away back where it came from.
    this.#deck = snapshot.deck;
    this.#turnActions = [...snapshot.turnActions];
    // Whatever was mid-animation no longer matches the restored state's
    // positions/HP - simplest safe thing is to drop it and let every unit
    // settle back into Idle, rather than interpolate from a now-wrong "from".
    // Facing needs no separate handling here - #currentFacing() derives it
    // from #animState, so clearing that alone already reverts every unit
    // to its fixed teamFacing().
    this.#animState.clear();
    this.#clipFades.clear();
    this.#earlierFlinches.clear();
    this.#flyouts.length = 0;
    this.#healCrosses.length = 0;
    this.#banners.length = 0;
    this.#pendingRevives.clear();
    this.#raisedAppearMs.clear();
    this.#deployPops.clear();
    this.#premiumRingHeldUntilMs.clear();
    // Seen afresh, the original's unanimated rebuild: the wisps just circle.
    this.#countedAuras.clear();
    this.#tierSwaps.clear();
    this.#crouches.clear();
    this.#actionDoneMs = 0;
    this.#fadingBodies.length = 0;
    this.#teleports.clear();
    this.#smokePuffs.length = 0;
    this.#scheduledSounds.length = 0;
    // Shots in the air, the bursts and flashes they've set off, and chain
    // bolts belong to the attack being undone too.
    this.#activeProjectiles.length = 0;
    this.#castEffects.length = 0;
    this.#apRegens.length = 0;
    this.#effectSprites.length = 0;
    // And any train the action sent.
    this.#trainRuns.length = 0;
    this.#switchPlays.clear();
    this.#trainDrags.length = 0;
    // An undo can take the game back out of a won/lost state (the snapshot
    // above restores gameOver too), and a celebration left running over a
    // live board would be a lie. #syncGameOverEffects, from #refresh()
    // below, starts a fresh one if the game is somehow still over.
    this.#gameOverStartMs = null;
    this.#gameOverPuppets = [];
    this.#gameOverSoundT.clear();
    this.#stopGameOverLoops();
    this.#healthBarAnims.clear();
    this.#healthBarShows.clear();
    this.#soundState.clear();
    // Drop the premium-ring tracking too so it re-syncs to the restored
    // positions next frame without replaying an entrance for a unit undo
    // just moved on/off a square.
    this.#premiumAuraTileKey.clear();
    this.#premiumAuraPlayStartMs.clear();
    this.#premiumAuraSoundT.clear();
    this.#premiumRingShown.clear();
    this.#premiumRingExits.clear();
    // The crystal debuff snaps to the restored board with no entrance
    // (FUN_0042af30 at 0x42baa6, and the undo/reset buttons at 0x47ebae).
    this.#syncCrystalDebuffs(null);
    // So do the banners' bars (FUN_0042af30 at 0x42ba85, and the buttons'
    // refresh at 0x47eb99).
    this.#snapPoolBars();
    this.#clearHandSelection();
    this.#deselect();
    // The knockouts and heals the script had counted before the undone
    // action count still, rather than starting again as the original's do.
    this.engine.restoreCounts(snapshot.triggerCounts);
    this.engine.checkSectionTriggers(/* justUndid */ true);
    this.#refresh();
  }

  /**
   * Whether a win has put the end card over the board, which then takes
   * every new touch on the screen. The original's `<victory/>`
   * (PuzzleVictoryResult, FUN_004a0710) adds a PuzzleCompleteLayer the
   * size of the window (0x49ca20, at 0x4a0913) whose touch began claims
   * any touch (0x4899c0). It's a swallowing targeted delegate at priority
   * 0 (0x4879f0), and the dispatcher puts a newer one ahead of older ones
   * of the same priority (`forceAddHandler`, 0x1005e6c8), so it goes in
   * front of the board's (Game's, priority 3) and the back button's (a
   * Button, priority 0). bootstrap.ts starts no press while it's true, and
   * the desktop's unit bio stays down (see mouseOverUnitBio).
   *
   * Never a match's (endMatch): a won match brings up no card (its
   * celebration, FUN_00482260, only adds puppets), so its board, waiting
   * on nobody's turn, stays as touchable as the opponent's turn leaves it,
   * back button and all.
   */
  get boardLocked(): boolean {
    return this.game.gameOver === "victory" && this.#matchEnding === null;
  }

  /** @returns whether there's a move/attack to undo - never once the challenge is won, which can't be taken back (the wheel hides its undo arrow) */
  canUndo(): boolean {
    return this.history.length > 0 && this.game.gameOver !== "victory";
  }

  /** A unit picked up - also plays the IdleActive clip and the unit's own `<SelectSound>`. */
  #select(unit: Unit): void {
    const sound = this.#unitSounds.get(unit.typeName)?.selectSound;
    if (sound) playSound(sound);
    // Out of AP, a unit still answers a touch with its sound (and, once
    // there is one, a long press will bring up its summary, as in the
    // original) - it just can't be selected, since it couldn't do anything.
    if (!this.#canActWithUnits()) return;
    this.#clearHandSelection();
    this.#setSelection(unit);
    this.#playAnim(unit, "IdleActive");
  }

  /**
   * Handles a click on dock slot `index`: ready that hand tile for
   * deployment, or un-ready it if it's the one already readied. A no-op
   * once the puzzle is over, if the slot is empty, or without the AP to
   * deploy that tile (see #deployCost).
   */
  handleHandClick(index: number): void {
    if (this.game.gameOver) return;
    // Past either end of the rack, or an empty slot.
    const held = this.#hand[index];
    if (held == null) return;
    if (!this.#canDeploy(held)) return;
    if (this.#selectedHandIndex === index) {
      this.#clearHandSelection();
    } else {
      this.#readyHandTile(index, held);
    }
    this.#refresh();
  }

  /**
   * Starts dragging dock slot `index` toward the board (see main.ts's
   * pointer handling): readies the tile so the deploy targets light up,
   * and lifts it out of its slot to follow the pointer at (`px`, `py`)
   * (canvas-buffer pixels) playing its "PickedUp" loop and `<PickUpSound>`
   * (see #pickUpSoundFor - the audio counterpart of that same clip). No-op
   * once the puzzle is over or the slot is empty; without the AP to deploy
   * it, the tile only plays its sound and stays put.
   */
  beginHandDrag(index: number, px: number, py: number): void {
    if (this.game.gameOver) return;
    const held = this.#hand[index];
    if (held === null) return;
    const sound = this.#pickUpSoundFor(held);
    if (sound) playSound(sound);
    if (!this.#canDeploy(held)) return;
    const wasReadied = this.#selectedHandIndex === index;
    this.#readyHandTile(index, held);
    this.#handDrag = {
      handIndex: index,
      typeName: held,
      x: px,
      y: py,
      startMs: this.#animMs,
      wasReadied,
    };
    this.#refresh();
  }

  /** Moves the in-progress hand drag to pointer (`px`, `py`). No-op if nothing is being dragged. */
  updateHandDrag(px: number, py: number): void {
    if (!this.#handDrag) return;
    this.#handDrag.x = px;
    this.#handDrag.y = py;
    this.#refresh();
  }

  /**
   * Ends the in-progress hand drag at pointer (`px`, `py`). If the pointer
   * `moved` past the click threshold, this is a real drop: deploy onto the
   * tile under the pointer when it's a lit deploy target, otherwise return
   * the tile to the rack deselected. A no-move release is a plain tap -
   * it keeps the freshly-readied tile selected, or toggles it back off if
   * it was already readied before the press. No-op if nothing is being
   * dragged.
   */
  endHandDrag(px: number, py: number, moved: boolean): void {
    const drag = this.#handDrag;
    if (!drag) return;
    this.#handDrag = null;
    if (moved) {
      // Into the door: swap this tile for another out of the chest. Checked
      // before the board, since pixelToTile snaps any off-board point to the
      // nearest tile and would swallow the drop.
      if (this.renderer.pixelOnDoor(px, py)) {
        this.swapHandTile(drag.handIndex);
        this.#refresh();
        return;
      }
      const onDock = this.renderer.pixelToHandSlot(px, py) !== null;
      if (!onDock) {
        const tile = this.renderer.pixelToTile(px, py);
        if (this.deployTargets.has(`${tile.x},${tile.y}`)) {
          this.#deploy(drag.handIndex, tile.x, tile.y);
          this.#refresh();
          return;
        }
      }
      this.#clearHandSelection();
    } else if (drag.wasReadied) {
      this.#clearHandSelection();
    }
    this.#refresh();
  }

  /** Readies dock slot `index`, holding `typeName`, and lights up every tile it can currently be deployed onto - see #deployTargetsFor(). Clears any board-unit selection - the two are mutually exclusive. */
  #readyHandTile(index: number, typeName: string): void {
    this.#deselect();
    this.#selectedHandIndex = index;
    this.#handSelectStartMs = this.#animMs;
    this.deployTargets = this.#deployTargetsFor(typeName);
  }

  /** `typeName`'s own `<PickUpSound>` - a plain unit's (UnitSounds) or a gear/buff/power's (PowerupInfo), whichever this type name actually is (never both). */
  #pickUpSoundFor(typeName: string): string | null {
    return (
      this.#unitSounds.get(typeName)?.pickUpSound ??
      this.#powerups.get(typeName)?.pickUpSound ??
      null
    );
  }

  /**
   * Every "x,y" tile `typeName` can be dropped on right now. A dock item
   * (gear, buff or power) follows the original's rules for it - see
   * deploy-targets.ts: a spell cast on the board lights up every tile, the
   * Pulverizer the enemy units and crystals it can hit, gear and buffs the
   * units that can take them. A plain unit lights up the free tiles of the
   * deploy zone, and a wraith every body it can rise out of too - see
   * deploy-targets.ts's unitDeployTiles - and an Elder Oak every Sapling of
   * its side's. For the side whose turn it is:
   * the player's own, or in a replay the turn's player's (#playAction).
   */
  #deployTargetsFor(typeName: string): Set<string> {
    const info = this.#powerups.get(typeName);
    if (info) {
      return itemTargetTiles(
        this.game,
        typeName,
        info,
        this.game.activePlayer,
        this.#powerups,
      );
    }

    const stats = this.#database.get(typeName);
    return unitDeployTiles(
      this.game,
      this.game.activePlayer,
      this.#deployZone,
      !!stats?.deploysOntoBodies,
      !!stats?.deploysOnBoard,
      stats?.deploysOntoType,
      stats?.deploysNear,
    );
  }

  #clearHandSelection(): void {
    this.#selectedHandIndex = null;
    this.#handSelectStartMs = null;
    this.#handDrag = null;
    this.deployTargets = new Set();
  }

  /**
   * Places hand tile `handIndex` on board tile (x, y) for the human player -
   * spends its #deployCost and records an undo point, then, per the
   * item's `<DeployInfo>` (see PowerupInfo): deploys a plain unit tile onto
   * the (empty) tile as before; equips a gear/buff tile onto the unit
   * standing there (#equip); or explodes a "power" tile as an area cast
   * centered there (#castPower). Caller guarantees (x,y) is a currently-
   * valid deploy target for this item - see #deployTargetsFor().
   */
  #deploy(handIndex: number, x: number, y: number): void {
    // A readied or dragged slot always holds its tile.
    const typeName = this.#hand[handIndex]!;

    // Affordable: a tile is only readied (or dragged) with the AP to deploy
    // it, and every other action drops the readied tile.
    const cost = this.#deployCost(typeName);
    /** How long a unit's entrance takes; an item sets #actionEndsMs itself. */
    let entranceSeconds = 0;

    const info = this.#powerups.get(typeName);
    if (info?.deployTarget === "unit") {
      // A lit tile always has its target: #deployTargetsFor lit it by the
      // same rules (deploy-targets.ts). A replayed one is played as the
      // side whose turn it was (#playAction): it's theirs, not this
      // player's, if it was the opponent's turn.
      const target = itemTargetAt(
        this.game,
        x,
        y,
        typeName,
        info,
        this.game.activePlayer,
        this.#powerups,
      )!;
      this.#consumeHandSlot(handIndex, cost, x, y);
      if (info.kind === "power") {
        this.#castPower(info, typeName, target.x, target.y, target);
      } else {
        this.#equip(info, typeName, target);
      }
    } else if (info?.deployTarget === "gameBoard") {
      this.#consumeHandSlot(handIndex, cost, x, y);
      this.#castPower(info, typeName, x, y);
    } else {
      const stats = this.#database.get(typeName);
      if (!stats) {
        this.ui.log(`(warning: no database entry for "${typeName}")`);
        this.#clearHandSelection();
        return;
      }
      const respawned = this.#dockUnits.get(handIndex);
      this.#consumeHandSlot(handIndex, cost, x, y);
      const before = positionsOf(this.game);
      const unit = createUnit(typeName, stats, this.game.activePlayer, x, y);
      if (respawned) {
        // The original deploys the same entity it sent to the dock (see
        // #dockUnits): what the respawn left it with comes back with it.
        unit.maxHp = respawned.maxHp;
        unit.hp = respawned.hp;
        unit.soulsConsumed = respawned.soulsConsumed;
        unit.charge = respawned.charge;
      }
      const raging = this.#ragingIds();
      const { stomped, enraged } = stompUnder(this.game, unit, x, y);
      // What the Elder Oak grows out of goes without a stomp's burst.
      const host = stomped.find(
        (u) => u.typeName === stats.deploysOntoType && u.player === unit.player,
      );
      this.#fadeExpired(host ? [host] : []);
      this.#stomp(
        stomped.filter((u) => u !== host),
        x,
        y,
        0,
        unit,
        cost,
      );
      this.#narrateBloodrage(enraged);
      // A deploy never calms anyone.
      this.#showBloodrage(raging, 0, 0);
      this.game.units.push(unit);
      // Every unit makes its entrance at once with a pop (0x42db1b, and see
      // DEPLOY_POP_SCALE). A wraith that lands on a body rises out of it
      // instead: its Birth clip, with WraithSpawn01 in front of it
      // (FUN_0042d720 at 0x42da06, which names the wraith outright). It
      // gains nothing from the body - only an attack reaches the soul leech.
      // The remake's own Elder Oak grows out of its Sapling the same way.
      this.#deployPops.set(unit.id, this.#animMs);
      const entrance: AnimName =
        host || (stomped.length > 0 && typeName === WRAITH)
          ? "Birth"
          : "Deploy";
      this.#playAnim(unit, entrance);
      if (entrance === "Birth") {
        void this.#loadAndPushCastEffect(
          host ? SPROUT_EFFECT : WRAITH_SPAWN_EFFECT,
          x,
          y,
          0,
          "front",
          true,
          host ? RISE_EFFECT_SCALE : 1,
        );
      }
      if (cost === 0) {
        void this.#loadAndPushCastEffect(
          AP_SPAWN_EFFECT,
          x,
          y,
          0,
          "front",
          true,
        );
      }
      const sound = this.#unitSounds.get(typeName)?.deploySound;
      if (sound) playSound(sound);
      // At once (FUN_0042d720 at 0x42db80).
      this.#syncCrystalDebuffs(0);
      this.ui.log(`${typeName} deployed to (${x},${y}). AP: ${this.game.ap}`);
      // Its record is done as its entrance is: the clip alongside the pop
      // (0x449c45), then the "done" call.
      const puppet = this.#unitPuppet(unit);
      entranceSeconds = Math.max(
        puppet ? clipDuration(puppet, entrance) : 0,
        DEPLOY_POP_SECONDS,
      );
      this.#sendTrains(
        before,
        { actorId: unit.id, kind: "other", targetId: null, events: [] },
        entranceSeconds,
      );
    }

    this.#clearHandSelection();
    this.#deselect();
    this.engine.checkSectionTriggers();
    this.#finishAction(entranceSeconds);
  }

  /** Snapshots for undo, removes hand slot `handIndex`, and spends `cost` AP - the bookkeeping every #deploy() branch shares regardless of what the item actually does - deploying its tile onto `x`,`y`. */
  #consumeHandSlot(
    handIndex: number,
    cost: number,
    x: number,
    y: number,
  ): void {
    this.#pushHistory({
      kind: "deploy",
      slot: handIndex,
      tile: this.#hand[handIndex]!,
      at: [x, y],
    });
    // The slot empties where it stands - the rest of the rack doesn't
    // shuffle along - and stays that way until the turn ends and the door
    // throws a replacement into it.
    this.#hand = this.#hand.map((tile, i) => (i === handIndex ? null : tile));
    this.#dockUnits.delete(handIndex);
    this.#dockRevivals.delete(handIndex);
    this.game.ap -= cost;
  }

  /**
   * Equips gear/buff `typeName` onto `target`: staples its `BuffSpec` on
   * (self-sourced - a dock item has no attacking-unit "caster" to credit,
   * see rules' `attachBuff`), plays its `<DeploySound>` (the item's own
   * "equip" cue - every gear/buff entity across every civ has one), and, if
   * its puppet has the clip, plays the `<EquipAnim>` reaction named in
   * `info.equipAnim`. The buff's own aura (if it has one) shows
   * automatically from here on - render()'s per-unit aura drawing already
   * reads every buff in `unit.buffs`, and #auraNamesInUse() preloads every
   * hand item's aura puppet up front.
   *
   * `deploySound` and a clip's own embedded `<Tag Type="PlaySound">` (every
   * TF2 unit's UpgradeWeapon/UpgradeArmor/UpgradeTrinket/UpgradeScroll has
   * one, e.g. TF2_WeaponUpgrade.mp3 - no other civ's equivalent clip does)
   * are deliberately left to fire independently here, both unconditionally -
   * an earlier version of this method suppressed `deploySound` whenever the
   * clip had its own tag, guessing the two were meant to be mutually
   * exclusive. That guess wasn't backed by anything reverse-engineered:
   * `re/findings/steam_idle_anim_decompiled.c`'s tag-type dispatcher
   * (`FUN_0049c650`, `_stricmp(param_1,"PlaySound")`) builds a PlaySound
   * tag object identically no matter which Anim type contains it - the
   * original engine has no special-case that skips or suppresses tags for
   * "equip" clips specifically, or ties them to `DeploySound` at all. TF2's
   * extra flourish on top of the same generic equip clink every civ gets is
   * therefore original, intentional layering (a themed crossover-pack
   * touch), not a bug - "consistent" here means every civ's equip fires
   * `DeploySound` the same way, not that every civ sounds identical.
   */
  #equip(info: PowerupInfo, typeName: string, target: Unit): void {
    // A consumable's heal lands first (the potion revives a knocked-out
    // unit instead - see rules' resolveItemHeal), then whatever it leaves
    // on the unit. A one-use item (the potion, the charge) leaves nothing:
    // the original consumes it on the spot.
    const healed = info.heal
      ? resolveItemHeal(
          this.game,
          target.id,
          info.heal.amount,
          info.heal.reviveFraction,
        )
      : null;
    if (healed) applyHealResult(this.game, healed);
    const revived = healed?.hits.some((h) => h.revived) ?? false;
    if (info.buff && !info.consumedOnUse) {
      equipGear(target, info.buff, target.id);
    }
    if (info.deploySound) playSound(info.deploySound);
    if (!revived && info.equipAnim && isEquipAnimName(info.equipAnim)) {
      this.#playAnim(target, info.equipAnim);
    }
    if (healed) {
      this.#playEventReactions(healed.events, () => 0);
      // Two sets of plus signs (see EQUIP_HEAL_CROSS_SECONDS) on a unit the
      // item healed or stood back up - its one event, if any: a unit it
      // found at full health gained nothing, and the Equip case skips that
      // (FUN_0042d720 at 0x42fefd).
      for (const { unitId } of healed.events) {
        const unit = this.#unitById(unitId)!;
        this.#spawnHealCrosses(unit, EQUIP_HEAL_CROSS_SECONDS);
        this.#spawnHealCrosses(
          unit,
          EQUIP_HEAL_NUMBER_SECONDS + HEAL_NUMBER_LAG_SECONDS,
        );
      }
    }
    this.#syncCrystalDebuffs(CRYSTAL_DEBUFF_EQUIP_SECONDS);
    this.#actionEndsMs = this.#animMs + EQUIP_ACTION_SECONDS * 1000;
    this.ui.log(
      revived
        ? `${typeName} revives ${target.typeName}. AP: ${this.game.ap}`
        : `${target.typeName} equips ${typeName}. AP: ${this.game.ap}`,
    );
  }

  /**
   * Explodes power `typeName` at board tile (x, y): resolves + applies the
   * area cast (rules' resolveAreaCast/applyAreaCastResult), narrates it,
   * drives the exact same per-unit reactions #attack() does (#playEventReactions
   * - health bar drains, knockback slides, KO falls), plays the power's own
   * `<DeploySound>` (its cast/explosion cue), and spawns its `<DeployEffect>`
   * puppet at the impact tile, if it has one. The sound and effect start the
   * instant it's cast; each unit's hit lands later, as the effect reaches
   * it - see castHitDelay.
   */
  #castPower(
    info: PowerupInfo,
    typeName: string,
    x: number,
    y: number,
    target?: Unit,
  ): void {
    if (info.deploySound) playSound(info.deploySound);
    const before = positionsOf(this.game);
    const grows = this.#database.get(info.sprouts ?? "") ?? null;
    const result = resolveAreaCast(
      this.game,
      { x, y },
      {
        casterPlayer: this.game.activePlayer,
        power: info.power,
        damageType: info.damageType,
        aoeRadius: info.aoeRadius,
        aoeUsesGridDistance: info.attack.aoeUsesGridDistance,
        aoeFriendlyFire: info.attack.aoeFriendlyFire,
        knockback: info.attack.knockback,
        attachOnHit: info.attack.attachOnHit,
        primaryTarget: target && {
          unitId: target.id,
          aoeOnlyAgainstCrystals: info.attack.aoeOnlyAgainstCrystals,
        },
        aoeDamageConservation: info.attack.aoeDamageConservation,
        transferToAllies: info.transferToAllies ?? undefined,
        bonusRange: info.bonusRange,
        asymmetricTargeting: info.asymmetricTargeting,
        vaporize: info.vaporize,
        sprouts: grows && { typeName: info.sprouts!, stats: grows },
        // The token's own slot is free by now, as the original takes the
        // power out of the dock before it casts (0x42c18b).
        respawn: info.respawn
          ? { room: this.#hand.filter((tile) => tile === null).length }
          : undefined,
      },
    );
    // A cast has no attacker, so it's never a big attack.
    const flinchOf = this.#flinches(result.hits, info.damageType, false);
    const buffsBefore = this.#buffsNow();
    const docked = result.respawned
      .filter((r) => r.toDock)
      .map((r) => this.#unitById(r.unitId)!);
    // Bodies the blast stomps (a Vaporize power's), looked up before the
    // stomps take them off the board.
    // One the blast itself knocked out, which only Wild Growth stomps, falls
    // as it fades instead.
    const vaporized: Unit[] = [];
    const felled: Unit[] = [];
    for (const id of result.stomped) {
      const unit = this.#unitById(id)!;
      (unit.knockedOut ? vaporized : felled).push(unit);
    }
    const raging = this.#ragingIds();
    const died = applyAreaCastResult(this.game, result);
    for (const unit of docked) this.#dockRespawned(unit);
    // The Pulverizer's other half: a direct hit on a unit destroys the gear
    // it wears of `destroysGearClass` ("Gear: Armor").
    const strip = info.destroysGearClass;
    if (target && strip && !target.stats.victoryUnit) {
      const kept = target.buffs.filter(
        (b) => this.#powerups.get(b.spec.name)?.itemClass !== strip,
      );
      if (kept.length < target.buffs.length) {
        this.ui.log(`${target.typeName}'s armor is destroyed.`);
      }
      target.buffs = kept;
    }

    const totalDamage = result.hits.reduce((sum, h) => sum + h.damage, 0);
    this.ui.log(
      info.respawn
        ? `${typeName} is played at (${x},${y}). AP: ${this.game.ap}`
        : `${typeName} explodes at (${x},${y}) for ${totalDamage} total damage ` +
            `(placeholder formula). AP: ${this.game.ap}`,
    );
    for (const unit of docked) {
      this.ui.log(`${unit.typeName} respawns into the dock.`);
    }
    // The caster's side, each taking its share of what the blast took
    // (Soul Harvest). One the share heals or revives reacts a second after
    // the cast, its number and plus signs a moment later.
    const healed = new Set<number>();
    for (const t of result.transfers) {
      if (t.hpAfter === t.hpBefore) continue;
      const ally = this.#unitById(t.unitId)!;
      healed.add(ally.id);
      this.ui.log(
        t.revived
          ? `${ally.typeName} is revived with ${t.hpAfter} HP.`
          : `${ally.typeName} gains ${t.hpAfter - t.hpBefore} HP (max ${maxHpOf(ally)}).`,
      );
    }
    const delayOf = (unitId: number) =>
      healed.has(unitId)
        ? CAST_HEAL_SECONDS
        : castHitDelay(typeName, x, this.#unitById(unitId)!.x);
    this.#playEventReactions(result.events, delayOf, {
      died: [...died, ...felled],
      flinchOf,
      healFlyoutDelayOf: (unitId) => delayOf(unitId) + HEAL_NUMBER_LAG_SECONDS,
    });
    this.#holdAuras(buffsBefore, delayOf);
    // Each body the blast stomped goes as the hit lands on its square: the
    // cast visuals give a record ending in state 10 its Death clip, then
    // the stomp burst, at the record's delay (FUN_0042d720: anim 0x15 at
    // 0x4304ab, FUN_00434d60 at 0x4304d6), as a stomp by a unit does. Wild
    // Growth's have its Saplings come up instead.
    const landed = castHitDelay(typeName, x, x);
    this.#fadeExpired(grows ? vaporized : [], landed);
    this.#showSprouts(
      result.sprouted.map((s) => this.#unitById(s.unit.id)!),
      landed + SPROUT_SECONDS,
    );
    for (const body of grows ? [] : vaporized) {
      this.#stomp(
        [body],
        body.x,
        body.y,
        castHitDelay(typeName, x, body.x),
        null,
        0,
      );
    }
    // A Tribe body stomped enrages its side as it goes.
    this.#showBloodrage(
      raging,
      castHitDelay(typeName, x, x),
      CAST_ACTION_SECONDS,
    );
    for (const unitId of healed) {
      this.#spawnHealCrosses(
        this.#unitById(unitId)!,
        CAST_HEAL_SECONDS + HEAL_NUMBER_LAG_SECONDS,
      );
    }
    this.#syncCrystalDebuffs(CRYSTAL_DEBUFF_CAST_SECONDS);
    // Player 1's dragon comes from the right, as its line does: the visuals
    // flip the effect on the same two checks (0x4308ca-0x4308dc).
    const flipped = info.asymmetricTargeting && this.game.activePlayer === 1;
    void this.#spawnCastEffect(info.deployEffect, x, y, flipped ? -1 : 1);
    if (typeName === TYPHOON) {
      // At the tile's centre, the spot the spawner asks the board for (its
      // vtable 0x38, the unit position call), with its art hung its own
      // CornerOffset back from it: 75 units below for Typhoon01.
      void this.#loadAndPushCastEffect(TYPHOON_EFFECT, x, 0, 0, "front", true);
    }
    this.#actionEndsMs = this.#animMs + CAST_ACTION_SECONDS * 1000;
    this.#sendTrains(
      before,
      {
        actorId: null,
        kind: "other",
        targetId: target?.id ?? null,
        events: result.events,
      },
      CAST_ACTION_SECONDS,
      new Map(result.hits.map((hit) => [hit.unitId, delayOf(hit.unitId)])),
    );
  }

  /**
   * Puts `unit`, which a respawn cast just took off the board (rules'
   * respawnCast), into the lowest free dock slot, a tile again, and shows
   * it arriving there at once. Its view is moved to the slot (the cast
   * visuals for a record now in state 1, FUN_0042d720 at 0x430513-0x4305a4,
   * all at no delay), where it plays anim 24, Revived. `FUN_00431e90` puts
   * the revive's back and front splashes on it (see reviveSplashPoint),
   * and APSpawn01, the "+AP", is spawned on its node in front of it.
   */
  #dockRespawned(unit: Unit): void {
    const slot = this.#hand.indexOf(null);
    this.#hand = this.#hand.map((tile, i) =>
      i === slot ? unit.typeName : tile,
    );
    this.#dockUnits.set(slot, unit);
    this.#dockRevivals.set(slot, this.#animMs);
    // Its clip's sound comes with it: every shipped Revived clip's is at
    // 0 (Game_Revive, or the Shaolin's JiangHu_Revive).
    const puppet = this.#animatedPuppets.get(unit.typeName);
    for (const sound of crossedSoundTags(
      puppet?.soundTags.Revived,
      undefined,
      0,
    )) {
      playSound(sound);
    }
    const anchor =
      this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
    // A tile with no puppet draws nothing, so neither do its effects.
    if (!puppet) return;
    const dock = { slot, art: artOffset(puppet, anchor, 1) };
    const splash = { dock, offsetUnits: reviveSplashPoint(puppet, anchor) };
    for (const [entity, layer] of [
      [REVIVE_BACK_ENTITY, "back"],
      [REVIVE_FRONT_ENTITY, "front"],
    ] as const) {
      void this.#loadAndPushCastEffect(
        this.#puppetPaths.get(entity) ?? null,
        0,
        0,
        0,
        layer,
        true,
        1,
        splash,
      );
    }
    void this.#loadAndPushCastEffect(
      AP_SPAWN_EFFECT,
      0,
      0,
      0,
      "front",
      true,
      1,
      { dock },
    );
  }

  /**
   * Loads (and caches, keyed by path) `deployEffectPath`'s puppet the first
   * time any power/projectile needs it, then adds a one-shot VFX entry at
   * board tile (x, y) for render() to sample and pass to render.ts - see
   * #castEffects. No-op if there's no path or the puppet fails to load
   * (logged, not crashed, same as every other optional art load here).
   *
   * The entry is added a microtask after the call, even for a puppet that's
   * already cached: #loadCastEffectPuppet is async, so awaiting it always
   * yields. So an effect added while a frame is being drawn - a projectile
   * landing, from #advanceProjectiles - first shows on the next frame.
   *
   * Deliberately does *not* call #refresh() itself: #advanceProjectiles
   * calls this from inside render(), which shouldn't kick off a redraw of
   * its own. #spawnCastEffect below adds the #refresh() for callers outside
   * a render (a click handler).
   */
  async #loadAndPushCastEffect(
    deployEffectPath: string | null,
    x: number,
    y: number,
    delaySeconds = 0,
    layer: "back" | "front" = "front",
    direct = false,
    scale = 1,
    placement: EffectPlacement = {},
  ): Promise<void> {
    if (!deployEffectPath) return;
    // Fixed before the (possibly network-bound) load below, so a scheduled
    // effect keeps its intended start time however long the first load of
    // its puppet takes.
    const startMs = this.#animMs + delaySeconds * 1000;
    const puppet = await this.#loadCastEffectPuppet(deployEffectPath, direct);
    if (puppet) {
      const at = placement.offsetUnits ?? { x: 0, y: 0 };
      const facing = placement.facing ?? 1;
      this.#castEffects.push({
        puppet,
        x,
        y,
        startMs,
        layer,
        scale,
        placement: {
          ...placement,
          // Its art hangs its CornerOffset back from its point - except an
          // aimed one, which render.ts turns about the point first (its
          // aimOrigin).
          offsetUnits: placement.aimAt
            ? at
            : {
                x: at.x - facing * puppet.cornerOffset.x * scale,
                y: at.y + puppet.cornerOffset.y * scale,
              },
        },
      });
    }
  }

  /**
   * Loads (and caches, keyed by path) an effect puppet for #castEffects;
   * null - after a logged warning - if it fails to load. `direct` skips
   * loadEffect's `.EffectGroup` probe for a path that came straight out of
   * an entity's own `<Puppet>` tag (the revive effects), which would
   * otherwise 404 once per path before falling back to the same place.
   */
  async #loadCastEffectPuppet(
    path: string,
    direct = false,
  ): Promise<AnimatedPuppet | null> {
    let puppet = this.#castEffectPuppets.get(path);
    if (!puppet) {
      if (this.#failedEffectPaths.has(path)) return null;
      try {
        puppet = direct
          ? await loadAnimatedPuppet(path)
          : await loadEffect(path);
      } catch (error) {
        console.warn(`Failed to load cast-effect puppet "${path}":`, error);
        this.#failedEffectPaths.add(path);
        return null;
      }
      this.#castEffectPuppets.set(path, puppet);
    }
    return puppet;
  }

  /** #loadAndPushCastEffect, plus an immediate #refresh() so a power's cast VFX shows up right away instead of waiting for the next animation frame - only safe to call from a click-handler path (#castPower()), never from inside render() itself - see #loadAndPushCastEffect's own comment. */
  async #spawnCastEffect(
    deployEffectPath: string | null,
    x: number,
    y: number,
    facing: 1 | -1,
  ): Promise<void> {
    await this.#loadAndPushCastEffect(
      deployEffectPath,
      x,
      y,
      0,
      "front",
      false,
      1,
      { facing },
    );
    this.#refresh();
  }

  /**
   * Selects `unit` and works out what it can do - but only the actions the
   * player still has the AP for. handleTileClick() only acts on a tile in
   * one of these sets, so an unaffordable action is neither highlighted nor
   * clickable (same rule #deploy() applies to the dock). The unit can still
   * be selected, just to look at.
   */
  #setSelection(unit: Unit): void {
    this.selectedUnit = unit;
    this.moveRange = this.#canAfford("Move")
      ? computeMoveRange(this.game, unit)
      : new Set();
    const canAttack = this.#canAfford("Attack");
    this.attackTargets = canAttack ? computeAttackTargets(this.game, unit) : [];
    // No attack at all means no "can't attack that one" icons either.
    this.blockedTargets = canAttack
      ? computeBlockedTargets(this.game, unit, this.attackTargets)
      : [];
    // A held unit moves or strikes for the player, and that's all.
    const commanded = isCommanded(this.game, unit);
    this.healTargets =
      this.#canAfford("Heal") && !commanded
        ? computeHealTargets(this.game, unit)
        : [];
    this.allyAbilityTargets =
      this.#canAfford("AllyAbility") && !commanded
        ? computeAllyAbilityTargets(this.game, unit)
        : [];
  }

  /** Whether there's AP left for one `action` - its settings.xml actionCosts entry, 1 when it has none (the same default every AP spend here uses). */
  #canAfford(
    action: "Move" | "Attack" | "Heal" | "AllyAbility" | "Swap",
  ): boolean {
    return this.game.ap >= (this.game.settings.actionCosts[action] ?? 1);
  }

  /**
   * What placing hand tile `typeName` costs. A unit pays its own
   * `<DeployCost>` (UnitStats.deployCost), as in the original's action
   * dispatcher (FUN_00444720, 0x4448e8); one the database doesn't know, the
   * type default of 1. A power pays its own `<DeployCost>` too, which
   * replaces CastPower's price once its target checks pass (0x4447e4): 1
   * for every power but the TF2 respawn token. A gear or buff pays
   * settings.xml's Deploy price.
   */
  #deployCost(typeName: string): number {
    const item = this.#powerups.get(typeName);
    if (item) {
      return item.kind === "power"
        ? item.deployCost
        : (this.game.settings.actionCosts.Deploy ?? 1);
    }
    return this.#database.get(typeName)?.deployCost ?? 1;
  }

  /** Whether there's the AP to place hand tile `typeName`: at least its #deployCost, so a free one even with none left (the original's check, 0x4440c6). */
  #canDeploy(typeName: string): boolean {
    return this.game.ap >= this.#deployCost(typeName);
  }

  /** Whether a board unit could still do anything this turn - if not, there's no point selecting one. */
  #canActWithUnits(): boolean {
    return (
      this.#canAfford("Move") ||
      this.#canAfford("Attack") ||
      this.#canAfford("Heal") ||
      this.#canAfford("AllyAbility")
    );
  }

  /** Logs each unit a stomp enraged (rules' stompUnder). */
  #narrateBloodrage(enraged: readonly BuffAttachment[]): void {
    for (const { unitId, spec } of enraged) {
      this.ui.log(`${this.#unitById(unitId)!.typeName} gains ${spec.name}.`);
    }
  }

  /** The original's puppet level (FUN_0044f650): the wraith's consumes, plus one while the unit is enraged (carriesBloodrage) and one while it's crouched (#crouched) - see #unitPuppet. */
  #puppetLevel(unit: Unit): number {
    return (
      unit.soulsConsumed +
      (carriesBloodrage(unit) ? 1 : 0) +
      (this.#crouched(unit) ? 1 : 0)
    );
  }

  /** Whether `unit` carries a buff with `<UpgradesPuppet/>`, the TF2 sniper's crouch - the only one the game puts on a unit. */
  #crouched(unit: Unit): boolean {
    return unit.buffs.some(
      (b) => this.#powerups.get(b.spec.name)?.upgradesPuppet,
    );
  }

  /**
   * What every action does last, once it's been worked out. It's done
   * `seconds` from now, or at #actionEndsMs for one that sets it.
   *
   * A sniper it made stand up - by its own shot or move, or a hit - keeps
   * its crouched look until then (FUN_0042ab20, as the action finishes; see
   * #pushHistory, which held it), or until its own flinch or shove is over
   * if that takes longer - another blow's too, if one comes before then -
   * and gets up from there (#changeLook). The original cuts a flinch still
   * going as the action finishes.
   *
   * And if it spent the last AP, the player's snipers crouch as it's done,
   * without waiting for the turn to be sent: the original's executor gives
   * them the buff as part of the action itself (FUN_004570c0, 0x42cc42), so
   * undoing it takes it back. Not once it has won or lost the challenge:
   * the celebration starts then.
   */
  #finishAction(seconds = 0): void {
    this.#actionDoneMs = Math.max(
      this.#animMs + seconds * 1000,
      this.#actionEndsMs ?? 0,
    );
    for (const [unitId, swap] of this.#tierSwaps) {
      if (swap.atMs === Infinity) swap.atMs = this.#actionDoneMs;
      const clip = this.#animState.get(unitId);
      if (swap.from && clip && clip.name !== "Move") {
        const seconds = Math.max(
          clipDuration(swap.from, clip.name),
          clip.shoveSeconds ?? 0,
        );
        swap.atMs = Math.max(swap.atMs, clip.startMs + seconds * 1000);
      }
    }
    if (this.game.ap <= 0 && !this.game.gameOver) this.#crouch();
  }

  /** The acting player's snipers crouch (rules' attachTurnEndBuffs), each kneeling once the last action is done (#kneel). */
  #crouch(): void {
    for (const unit of attachTurnEndBuffs(this.game, this.game.activePlayer)) {
      // Only the sniper has another look to go down into: a Siltblade digs
      // in where it stands, its buff's aura over it.
      if (!this.#crouched(unit)) {
        this.ui.log(`${unit.typeName} digs in.`);
        this.#playAnim(unit, "Ability");
        continue;
      }
      this.ui.log(`${unit.typeName} crouches.`);
      this.#kneel(unit);
    }
  }

  /**
   * Shows `unit` go down into the crouch it's just been given, as the
   * original's Equip case does for a buff: its `<EquipAnim>`, Ability, on
   * the standing puppet, held on its last frame - the buff's
   * `<BlendAnimFromEquip>` is empty, so nothing follows the clip
   * (FUN_0043fae0 at 0x43fb55) - until the equip is done,
   * EQUIP_ACTION_SECONDS on, and its look changes to the crouched one
   * (FUN_0042ab20). Both cross-fade (#changeLook).
   */
  #kneel(unit: Unit): void {
    const from = this.#animatedPuppets.get(unit.typeName);
    if (!from) return;
    const kneelMs = Math.max(this.#animMs, this.#actionDoneMs);
    this.#crouches.set(unit.id, {
      kneelMs,
      downMs: kneelMs + EQUIP_ACTION_SECONDS * 1000,
      from,
      kneeling: false,
    });
  }

  /**
   * Starts the cross-fades of a sniper changing its look, as each comes
   * due: standing up, starting to kneel, and down. All are the 0.15s
   * (0x519e40) of CLIP_BLEND_SECONDS, at 0x42abaf and 0x43fb5a.
   *
   * Standing up plays the crouch's `<UnequipAnim>`, Ability2, on the
   * standing puppet: taking the buff off notes it on the unit's record
   * (0x44c6a5), and the action's finish plays it (0x42abf7 ->
   * FUN_00440010), but not on a unit that's knocked out. Nor here on one
   * that's kneeling again at once, or whose game has just ended, which goes
   * straight to its celebration. Nothing follows it in the original, which leaves the sniper on
   * its last frame; it goes back to rest here, or to its selected loop.
   */
  #changeLook(unit: Unit): void {
    const swap = this.#tierSwaps.get(unit.id);
    if (swap?.from && this.#animMs >= swap.atMs) {
      this.#tierSwaps.delete(unit.id);
      this.#fadeFrom(unit, swap.from, swap.atMs);
      if (!unit.knockedOut && !this.game.gameOver && !this.#crouched(unit)) {
        this.#animState.set(unit.id, {
          name: "Ability2",
          startMs: swap.atMs,
          // Dropped at once if it isn't selected (#currentAnim).
          then: "IdleActive",
          blend: true,
          playsOn: true,
        });
      }
    }
    const crouch = this.#crouches.get(unit.id);
    if (!crouch) return;
    if (!crouch.kneeling && this.#animMs >= crouch.kneelMs) {
      crouch.kneeling = true;
      // One standing up as it starts to kneel again is fading already.
      if (this.#clipFades.get(unit.id)?.startMs !== crouch.kneelMs) {
        this.#fadeFrom(unit, crouch.from, crouch.kneelMs);
      }
    }
    if (this.#animMs >= crouch.downMs) {
      this.#fadeFrom(unit, crouch.from, crouch.downMs);
      this.#crouches.delete(unit.id);
    }
  }

  /**
   * Cross-fades `unit` from what it showed on `puppet` just before `atMs`.
   * One in the middle of a clip (a flinch), which both its puppets have,
   * plays on: it's mixed with itself.
   */
  #fadeFrom(unit: Unit, puppet: AnimatedPuppet, atMs: number): void {
    const before = this.#currentAnim(unit, puppet, atMs - 1);
    this.#clipFades.set(unit.id, {
      name: before.name,
      t: before.localT,
      loop: before.loop,
      startMs: atMs,
      puppet,
    });
  }

  /** The units enraged right now, taken before an action for #showBloodrage. */
  #ragingIds(): Set<number> {
    return new Set(this.game.units.filter(carriesBloodrage).map((u) => u.id));
  }

  /**
   * Shows what an action just did to the side's Bloodrage, given who was
   * enraged before it (`before`, from #ragingIds).
   *
   * Each unit it enraged plays GainBloodRage (anim 0x2f) `gainSeconds` in,
   * at its record's delay - FUN_00435280 compares the record's before/after
   * flags (`+0x6c` and `+0x80` bit 0); the Move case passes the walk, the
   * Deploy case 0, the Attack case the record's hit time. It plays it
   * through, keeping its old look, and takes its BloodRage one as the clip
   * ends - our call (the user's, 2026-10-14). The original swaps the look
   * as the action finishes (FUN_0042ab20, `+0xac` vs `+0xb0`), putting the
   * unit back to rest as it does, which reads as cutting the clip short;
   * see re/README.md "Bloodrage".
   *
   * A unit it enraged and knocked out - the witch's blast, felling the
   * body's teammates beside it - plays no GainBloodRage: the attack's
   * reaction loop plays its fall after GainBloodRage at the same delay
   * (0x42edad, then 0x42ef64), which replaces it. It takes its BloodRage
   * look at `calmSeconds`, as the action finishes (FUN_0042ab20), and its
   * fall plays on through the swap; the original puts it straight to
   * KnockedOutIdle there with a 0.15s blend (0x42abc6), which reads as
   * cutting the fall short.
   *
   * Each unit it calmed - spending its rage, or the side's - keeps its
   * BloodRage look until `calmSeconds`, as the action finishes. There's no
   * clip for that: no Tribe puppet has one, and the buff has no
   * UnequipAnim.
   */
  #showBloodrage(
    before: ReadonlySet<number>,
    gainSeconds: number,
    calmSeconds: number,
  ): void {
    for (const unit of this.game.units) {
      const was = before.has(unit.id);
      if (carriesBloodrage(unit) === was) continue;
      let lookSeconds = calmSeconds;
      if (!was && !unit.knockedOut) {
        this.#playAnim(unit, "GainBloodRage", undefined, gainSeconds);
        const puppet = this.#unitPuppet(unit);
        lookSeconds =
          gainSeconds + (puppet ? clipDuration(puppet, "GainBloodRage") : 0);
      }
      this.#tierSwaps.set(unit.id, {
        tier: unit.soulsConsumed + (was ? 1 : 0),
        atMs: this.#animMs + lookSeconds * 1000,
      });
    }
  }

  #deselect(): void {
    this.selectedUnit = null;
    this.moveRange = new Set();
    this.attackTargets = [];
    this.blockedTargets = [];
    this.healTargets = [];
    this.allyAbilityTargets = [];
  }

  #move(unit: Unit, x: number, y: number): void {
    this.#pushHistory({ kind: "move", from: [unit.x, unit.y], to: [x, y] });
    const before = positionsOf(this.game);
    const from = { x: unit.x, y: unit.y };
    // A body on the tile is stomped the moment the move resolves; its
    // visuals wait for the walker to arrive.
    const raging = this.#ragingIds();
    const buffsBefore = this.#buffsNow();
    const { stomped, enraged } = stompUnder(this.game, unit, x, y);
    this.#narrateBloodrage(enraged);
    const price = this.game.settings.actionCosts.Move ?? 1;
    this.game.ap -= price;
    // From one Teleporter square to another, however near: no walk (see
    // TELEPORTER_SCHEDULE).
    const teleport =
      isTeleporterSquare(this.game, from.x, from.y) &&
      isTeleporterSquare(this.game, x, y);
    unit.x = x;
    unit.y = y;
    // What its move uses up is gone (see rules' applyMoveVerbose); its aura
    // goes once it's there (#holdAuras below).
    this.#narrateBuffs(
      consumeMoveBuffs(unit).map((buffName): GameEvent => ({
        type: "buffConsumed",
        unitId: unit.id,
        buffName,
      })),
    );
    let walkSeconds = 0;
    let doneSeconds: number;
    if (teleport) {
      this.#teleports.set(unit.id, {
        from,
        startMs: this.#animMs,
        schedule: TELEPORTER_SCHEDULE,
      });
      this.#playAnim(unit, "Deploy", undefined, TELEPORTER_SCHEDULE.arrive);
      for (const tile of [from, { x, y }]) {
        void this.#loadAndPushCastEffect(
          TELEPORT_EFFECT,
          tile.x,
          tile.y,
          0,
          "front",
          true,
          1,
          {
            offsetUnits: {
              x: 0,
              y: TELEPORT_EFFECT_DROP_POINTS * HD_PX_PER_POINT,
            },
          },
        );
      }
      const puppet = this.#unitPuppet(unit);
      doneSeconds =
        TELEPORTER_SCHEDULE.arrive +
        (puppet ? clipDuration(puppet, "Deploy") : 0) +
        TELEPORTER_DONE_SECONDS;
      this.#actionEndsMs = this.#animMs + doneSeconds * 1000;
    } else {
      // The Move clip itself doesn't move the puppet - BoneRoot has no
      // translation in it, it's an in-place walk cycle (checked directly
      // against Move01.PuppetAnim). This is what actually walks the sprite
      // across tiles: render.ts's #currentAnim interpolates draw position
      // between `from` and the unit's now-updated x/y over the clip's
      // duration, purely a visual overlay on top of the instant rules-side
      // move above. #currentFacing() reads this same from/to to turn the
      // unit toward the direction it's walking, for as long as this Move is
      // active.
      this.#playAnim(unit, "Move", { from, to: { x, y } });
      walkSeconds = tileDistance(from, { x, y }) * MOVE_SECONDS_PER_TILE;
      doneSeconds = walkSeconds;
    }
    this.#stomp(stomped, x, y, walkSeconds, unit, price);
    // A move never calms anyone.
    this.#showBloodrage(raging, walkSeconds, 0);
    // Halfway there, the crystals see it (FUN_0042d720 at 0x42de67); the
    // auras once it's there (0x42dee9).
    this.#syncCrystalDebuffs(walkSeconds / 2);
    this.#holdAuras(buffsBefore, () => walkSeconds);
    this.ui.log(
      teleport
        ? `${unit.typeName} teleports to (${x},${y}). AP: ${this.game.ap}`
        : `${unit.typeName} moves to (${x},${y}). AP: ${this.game.ap}`,
    );
    // Landed - its record done - once the walk, or the teleport, is over.
    this.#sendTrains(
      before,
      { actorId: unit.id, kind: "move", targetId: null, events: [] },
      doneSeconds,
    );
    // A move puts the unit down, as the original's does: its attack
    // tutorial (puzzle003) answers a move with the same "Select either the
    // knight or the archer" it gives a deselect. Attacking after it means
    // picking it up again.
    this.#deselect();
    this.engine.checkSectionTriggers();
    this.#finishAction(doneSeconds);
  }

  /**
   * The visuals of `stomper` stomping `bodies` on (x, y), which rules state
   * has already taken off the board (stompAt): each keeps lying there until
   * the stomping unit lands, `delaySeconds` from now, when the stomp burst
   * and its thud go off over it and it plays its Death clip while fading
   * out (DEATH_FADE_SECONDS). A stomp that earned an action point gets
   * TF2's burst and the gem on the wheel (see AP_STOMP_EFFECT,
   * #showApRegen). `actionPrice` is what the action cost, already taken
   * off the AP. `stomper` is null for a cast's stomps (the inferno's
   * Vaporize), whose stomper is the power itself, which earns no point.
   */
  #stomp(
    bodies: Unit[],
    x: number,
    y: number,
    delaySeconds: number,
    stomper: Unit | null,
    actionPrice: number,
  ): void {
    if (bodies.length === 0) return;
    const atMs = this.#animMs + delaySeconds * 1000;
    for (const unit of bodies) {
      this.#fadingBodies.push({ unit, fadeStartMs: atMs, lying: true });
      this.#playAnim(unit, "Death", undefined, delaySeconds);
      this.ui.log(`${unit.typeName} is stomped!`);
    }
    const earnsAp = !!stomper && apForStomp([bodies[0]!], stomper) > 0;
    const owner = bodies[0]!.player === this.#me ? this.#civ : this.#enemyCiv;
    void this.#loadAndPushCastEffect(
      earnsAp
        ? AP_STOMP_EFFECT
        : owner?.name === ORCS
          ? ORC_STOMP_EFFECT
          : STOMP_EFFECT,
      x,
      y,
      delaySeconds,
      "front",
      true,
    );
    this.#scheduledSounds.push({ filename: STOMP_SOUND, atMs });
    // The original lights it only for the local player's stomps
    // (0x434e3a); every action this client plays is the player's own.
    if (earnsAp) {
      void this.#showApRegen(delaySeconds, this.game.ap + actionPrice);
    }
  }

  /**
   * Lights the gem for a stomp's action point on the wheel, `delaySeconds`
   * from now, turned for `ap` - the AP the original's visuals see (see
   * AP_REGEN_EFFECT).
   */
  async #showApRegen(delaySeconds: number, ap: number): Promise<void> {
    const startMs = this.#animMs + delaySeconds * 1000;
    const rotationDeg = AP_REGEN_STEP_DEG * (1 + ap);
    const puppet = await this.#loadCastEffectPuppet(AP_REGEN_EFFECT, true);
    if (puppet) this.#apRegens.push({ puppet, startMs, rotationDeg });
  }

  /**
   * The stomps' gems on the wheel this frame (see #showApRegen): one not
   * due yet is kept but not drawn, and one whose Play is over is dropped.
   * Its art hangs its CornerOffset back from the wheel's centre: the
   * effect factory (FUN_0049a710) leaves it anchored at its corner.
   */
  #apRegenDraws(): ApWheelEffectDraw[] {
    const draws: ApWheelEffectDraw[] = [];
    this.#apRegens = this.#apRegens.filter((regen) => {
      const t = (this.#animMs - regen.startMs) / 1000;
      if (t < 0) return true;
      if (t >= clipDuration(regen.puppet, "Play")) return false;
      draws.push({
        pose: poseAt(regen.puppet, "Play", t),
        rotationDeg: regen.rotationDeg,
        offsetUnits: {
          x: -regen.puppet.cornerOffset.x,
          y: regen.puppet.cornerOffset.y,
        },
      });
      return true;
    });
    return draws;
  }

  #attack(attacker: Unit, defender: Unit): void {
    this.#pushHistory(
      {
        kind: "attack",
        from: [attacker.x, attacker.y],
        at: [defender.x, defender.y],
      },
      true,
    );
    const before = positionsOf(this.game);
    // A hit landing at melee range (adjacent) can play a distinct clip from
    // one landing farther out - database.xml's <AttackInfo meleeAnim="..."/
    // rangedAnim="...">, e.g. the archer's close-range flourish vs. its bow
    // shot. Computed here, before resolveAttack, rather than read off its
    // result: the animation has to start immediately, and resolveAttack
    // applies the exact same melee/ranged split independently (see its own
    // manhattanDistance check) to scale damage, so the two stay in sync
    // without one needing the other's answer.
    const spec = attacker.stats.attack;
    const isMelee = manhattanDistance(attacker, defender) === 1;
    const rawAnimName =
      (isMelee ? spec.meleeAnim : spec.rangedAnim) ?? "Attack";
    // A necromancer aiming at a knocked-out body raises it, with its
    // Ability clip, never a big attack, and no shot: when the action raised
    // a unit (FUN_00435d10), the visuals pick anim type 22 and clear the
    // ranged flag (FUN_0042d720 at 0x42e57c), which also keeps the big
    // attack's banner away (0x42f2fb).
    const raising = !!attacker.stats.raiseDead && defender.knockedOut;
    // A witch aiming at one blows it up: Ability too, and no shot, from
    // the same branch when the action's records show a body gone by a
    // corpse explosion (FUN_00435f70, 0x42e45c) - but unlike a raise it can
    // be a big attack, with its banner (0x42f2fb only asks about a raise).
    const exploding = spec.corpseExplosion > 0 && defender.knockedOut;
    // A wraith aiming at a knocked-out body consumes it, with its Consume
    // clip in place of the swing (FUN_0042d720 at 0x42e525).
    const consuming = attacker.stats.soulLeech && defender.knockedOut;
    const requestedAnim: AnimName = consuming
      ? "Consume"
      : isAttackAnimName(rawAnimName)
        ? rawAnimName
        : "Attack";
    // resolveAttack works out the whole exchange (damage, knockback,
    // leech, KOs) against the current state without touching it;
    // applyAttackResult then commits it. The returned event list is what
    // drives the reactions below - see rules/src/combat.ts.
    const result = resolveAttack(this.game, attacker.id, defender.id);
    // A big attack (Power boosted far enough past its base, or a Shaolin
    // combo's second strike or later - see rules' isBigAttack) swings with
    // the big version of that clip, and a magic one hits with
    // DamagedMagicBig (see #flinches); otherwise a dual-wielding unit
    // swings with its AttackUpgrade clip. Read before the result is
    // applied: it's the Power this hit is made with, and the hit can use
    // up the buff behind it (a scroll wears off on attack).
    const bigAttack = !raising && isBigAttack(this.game, attacker, result.hits);
    // An axe thrower's cut-down throw - one that hit a unit above half its
    // health (a quarter, for a crystal) - plays its Ability clip, or its
    // AttackBig if the attack is big, and still fires its axe
    // (FUN_0042d720 at 0x42e481). FUN_00435eb0 asks the Wounded test about
    // each unit the action hit (it skips the attacker's own record, which
    // `hits` never holds), on the HP fraction its record saved before the
    // hit - the same HP the bonus was judged on, so every throw that gets
    // the bonus plays it, even one that takes a unit down to half. Read
    // here, before the result is applied.
    const cutsDown =
      spec.cutdownBonus > 0 &&
      result.hits.some((hit) => !isWounded(this.#unitById(hit.unitId)!));
    // A warrior's execution - a hit that knocked out a standing unit that
    // was Wounded before it - plays the same way (FUN_00435df0: a record
    // going from state 2 to 9 or 10, on its saved pre-hit fraction): the
    // warrior's Ability is its Execution01. A shield or a 100% block that
    // keeps the unit up keeps the plain swing.
    const executes =
      spec.execute &&
      result.hits.some(
        (hit) => hit.knockedOut && isWounded(this.#unitById(hit.unitId)!),
      );
    const attackerPuppet = this.#unitPuppet(attacker);
    // A chieftain who lunged (see rules' lungeLanding) swings with his
    // AttackMove, big attack or not, sliding from the square he left to
    // the one he landed on over the clip's first Attack tag
    // (FUN_0042d720 at 0x42e49b; FUN_00449820 at 0x44a0e4).
    const lunge = result.lunge;
    // The chieftain's spin: a whirlwind that hurt two or more of the other
    // side spins with his Ability - Ability2 for four or more, AbilityBig
    // for a big attack - and so does a MagnetRange attack that drew one of
    // them in (FUN_0042d720 at 0x42e4c1-0x42e516, counting hurt and moved
    // records of the other side at 0x42e10f/0x42e128).
    const hurt = result.hits.filter(
      (h) =>
        h.damage > 0 && this.#unitById(h.unitId)!.player !== attacker.player,
    ).length;
    const spins = spec.whirlwind && hurt > 1;
    const draws = spec.magnetRange > 0 && result.pulled.length > 0;
    // A backstab (rules' isBackstab - the TF2 spy's) swings with his
    // Ability, his AtkBackStab01, big attack or not, and fires no shot:
    // the visuals read the action record's backstab flag (`+0xb5`) along
    // with a raise's and send it to the same Ability branch (FUN_0042d720
    // at 0x42e474 -> 0x42e57c), ahead of every other clip choice.
    const animName: AnimName =
      raising || exploding || result.backstab
        ? "Ability"
        : cutsDown || executes
          ? bigAttack
            ? "AttackBig"
            : "Ability"
          : lunge
            ? "AttackMove"
            : spins || draws
              ? bigAttack
                ? "AbilityBig"
                : spins && hurt >= 4
                  ? "Ability2"
                  : "Ability"
              : attackAnim(
                  requestedAnim,
                  bigAttack,
                  this.#dualWielding(attacker),
                  (name) => !!attackerPuppet?.clips[name],
                );
    // #currentFacing() reads facingTargetX to turn the attacker toward the
    // defender for as long as this Attack is active. A consume that earns
    // the wraith a new tier then plays that look's Ability flourish, as
    // the original's swap callback does (0x434b80, anim type 22).
    this.#playAnim(
      attacker,
      animName,
      lunge
        ? {
            ...lunge,
            shoveSeconds: attackerPuppet?.attackHitTimes.AttackMove?.[0] ?? 0,
          }
        : undefined,
      0,
      defender.x,
      result.soulsGained > 0 ? "Ability" : undefined,
    );
    // ...and until the Consume clip is over, the wraith keeps the look it
    // had: the original only swaps the puppet in that same callback, which
    // it chains after the clip (FUN_0042d720 at 0x42e36a-0x42e3dd).
    if (result.soulsGained > 0 && attackerPuppet) {
      this.#tierSwaps.set(attacker.id, {
        tier: attacker.soulsConsumed,
        atMs: this.#animMs + clipDuration(attackerPuppet, animName) * 1000,
      });
    }
    // An attack played with the Ability clip spawns that clip's effects
    // with no bone itself - the axe thrower's FX-AxThrowerAbility01 at
    // 0.208s - from the corner of its box (see #tagPoint), facing its
    // target: #triggerBoneEffects leaves an Ability clip's to the action
    // that plays it, as a heal does.
    if (
      animName === "Ability" ||
      animName === "Ability2" ||
      animName === "AbilityBig"
    ) {
      for (const tag of attackerPuppet?.spawnEffectTags[animName] ?? []) {
        if (tag.bone) continue;
        void this.#loadAndPushCastEffect(
          tag.filename,
          attacker.x,
          attacker.y,
          tag.time,
          "front",
          false,
          1,
          {
            // The attacker's own tags, so its puppet is there.
            offsetUnits: this.#tagPoint(
              attacker,
              attackerPuppet!,
              "Ability",
              tag,
            ),
            facing: this.#currentFacing(attacker),
          },
        );
      }
    }
    // Where everyone the attack strikes stands, in the order it strikes
    // them - a chain's links after the attacker. Taken before the result
    // is applied: a unit it kills outright leaves the board.
    const struck = result.hits.map((hit) => {
      const unit = this.#unitById(hit.unitId)!;
      return { x: unit.x, y: unit.y };
    });
    // Where the shot flies to: the defender's tile as it's hit, not the
    // one a knockback puts it on - the impaler's harpoon reaches the unit
    // it then pulls in.
    const target = { x: defender.x, y: defender.y };
    const flinchOf = this.#flinches(
      result.hits,
      attacker.stats.damageType,
      bigAttack,
    );
    // The body an attack on one stomps, taken before the result is
    // applied: that takes it off the board.
    const stomped = result.stomped.map((id) => this.#unitById(id)!);
    const raging = this.#ragingIds();
    const buffsBefore = this.#buffsNow();
    const died = applyAttackResult(this.game, result);
    const price = this.game.settings.actionCosts.Attack ?? 1;
    this.game.ap -= price;
    // One more in this unit's run of attacks (see #pushHistory).
    noteAction(this.game, attacker.id);

    let leechAmount = 0;
    for (const ev of result.events) {
      if (ev.type === "heal") leechAmount = ev.amount;
    }
    const primaryDamage = result.hits[0]?.damage ?? 0;
    const blocked = result.hits[0]?.blockedByBarrier;
    this.ui.log(
      result.raised
        ? `${attacker.typeName} raises a ${result.raised.typeName} from ${defender.typeName}. AP: ${this.game.ap}`
        : consuming
          ? `${attacker.typeName} consumes ${defender.typeName}` +
            (result.soulsGained > 0
              ? ` (max HP ${maxHpOf(attacker)}, Power ${effectiveStat(this.game, attacker, "power")})`
              : "") +
            `. AP: ${this.game.ap}`
          : `${attacker.typeName} attacks ${defender.typeName} ` +
            (blocked ? `- blocked!` : `for ${primaryDamage}`) +
            (leechAmount > 0 ? `, leeching ${leechAmount}` : "") +
            ` (placeholder formula). AP: ${this.game.ap}`,
    );
    // Every reaction waits on the attacker's actual impact frames (its
    // played clip's own <Tag Type="Attack"> times, not a guess - see
    // puppet-loader.ts's attackHitTimes), so nothing moves before a hit
    // visually lands: one per tag, the gunner's big attack's five shots
    // each a hit of their own (see hit-reaction.ts's hitSchedule). For a
    // unit with a <ProjectileInfo>, that's not the whole wait -
    // #spawnProjectile launches a shot at each tag and returns how much
    // longer it takes to actually travel there, which stacks on top so the
    // defender doesn't flinch before the arrow/bullet/grenade has visibly
    // arrived.
    const tagTimes = attackerPuppet?.attackHitTimes[animName] ?? [];
    const windupDelay = tagTimes[0] ?? 0;
    // Only a hit the original counts as ranged fires its projectile: one
    // landing farther than a tile away, or an adjacent one from a unit that
    // can reach farther and has no <AttackInfo meleeAnim> - its ranged
    // action just played up close (wizard, necromancer, axethrower, ...).
    // Any meleeAnim makes an adjacent hit melee, even the gunner's
    // meleeAnim="Attack", the same clip as its shot: no spray point-blank.
    // FUN_0042d720 sets that flag at 0x42e1ec and spawns the projectile only
    // when it's set (0x42e77b). The chain bolt isn't confirmed to be gated
    // on it too, but every chain unit (wizard, shaman, sh-sword) passes it.
    const firesVisual =
      !raising &&
      !exploding &&
      !result.backstab &&
      (!isMelee ||
        (spec.meleeAnim === undefined && attacker.stats.maxRange > 1));
    // A big attack names itself over the attacker as it starts - "Fists of
    // the Dragon!" - see big-attack-banner.ts. A melee hit (the same flag
    // as above) from a unit with a meleeDamageMultiplier gets the unit's
    // alternate name: the archer's point-blank "Wasted Scroll".
    if (bigAttack) {
      const alt = (spec.meleeDamageMultiplier !== 1 && !firesVisual) || !!lunge;
      this.#banners.push({
        text: bannerText(
          lookupString(bannerNameKey(attacker.typeName, alt), ""),
        ),
        over: { x: attacker.x, y: attacker.y },
        seconds: BIG_ATTACK_BANNER_SECONDS,
        startMs: this.#animMs,
      });
    }
    // A big attack fires the unit's <ProjectileInfoBig> instead when it has
    // one (the pyro's fireball, in place of its flame).
    const normalSpec = this.#projectileSpecs.get(attacker.typeName);
    const projectileSpec = (bigAttack && normalSpec?.big) || normalSpec;
    // A chain (wizard/shaman/sh-sword) has no flying shot - its bolt jumps
    // unit to unit instead, each hop off the unit it forked from (the
    // attacker, for the target) and a little later the more hops in it is,
    // and each unit reacts as its hop lands.
    const isChain = projectileSpec?.moveType === "chain";
    const struckAt = new Map(
      result.hits.map((hit, i) => [hit.unitId, struck[i]]),
    );
    if (projectileSpec && isChain && firesVisual) {
      this.#spawnChain(
        projectileSpec,
        result.hits.map((hit, i) => ({
          from: hit.chainLink
            ? struckAt.get(hit.chainLink.fromId)!
            : { x: attacker.x, y: attacker.y },
          to: struck[i],
          depth: hit.chainLink?.depth ?? 0,
        })),
        windupDelay,
        true,
      );
    }
    // A big attack from a unit whose projectile is <HideForBigAttack/> (the
    // archer, the impaler) fires none at all - its big clip carries its own
    // effect instead - so the hit lands at the clip's impact frame.
    const hidesProjectile = bigAttack && !!projectileSpec?.hideForBigAttack;
    // A shot per tag, the original's FUN_00432a10 loop at 0x42e7ac. They
    // all cover the same distance, so the first's flight time is theirs.
    let travelDelay = 0;
    if (projectileSpec && firesVisual && !hidesProjectile) {
      (tagTimes.length > 0 ? tagTimes : [0]).forEach((t, i) => {
        const travel = this.#spawnProjectile(
          attacker,
          target,
          projectileSpec,
          t,
          animName,
        );
        if (i === 0) travelDelay = travel;
      });
    }
    const depthOf = new Map(
      result.hits.map((hit) => [hit.unitId, hit.chainLink?.depth ?? 0]),
    );
    const scheduleOf = (unitId: number) =>
      hitSchedule(
        tagTimes,
        travelDelay,
        isChain ? chainHopSeconds(depthOf.get(unitId) ?? 0, true) : 0,
      );
    // A body the attack was aimed at goes the way a stomped one does, as
    // the hit lands - its shot's arrival, for a ranged attacker: its Death
    // clip and fade, the stomp burst and its thud (FUN_0042d720 at
    // 0x42ed00, for a hit record the stomp flagged that took no HP, at the
    // record's delay).
    this.#stomp(
      stomped.filter((u) => u === defender),
      defender.x,
      defender.y,
      scheduleOf(defender.id).delay,
      attacker,
      price,
    );
    // A body on the square a lunge lands on goes as he lands there, at the
    // hit (the stomp branch, 0x42ed00, at the body's record's delay).
    if (lunge) {
      this.#stomp(
        stomped.filter((u) => u !== defender),
        lunge.to.x,
        lunge.to.y,
        scheduleOf(defender.id).delay,
        attacker,
        price,
      );
    }
    // ...and a corpse explosion bursts there: the reaction loop spawns the
    // witch's explosion - Big for a big attack - once for every record it
    // reacts, the witch's own and each unit's the blast hit (only the
    // stomped body's skips it, 0x42ed00), so they stack on the body, each
    // at its record's delay (FUN_0042d720 at 0x42ef69), from the body's
    // node - its tile's centre - like any plain-spawner effect.
    if (exploding) {
      const path = bigAttack
        ? WITCH_CORPSE_EXPLOSION_BIG
        : WITCH_CORPSE_EXPLOSION;
      const delays = [
        scheduleOf(defender.id).delay,
        ...result.hits.map((hit) => scheduleOf(hit.unitId).delay),
      ];
      for (const delay of delays) {
        void this.#loadAndPushCastEffect(
          path,
          defender.x,
          defender.y,
          delay,
          "front",
          true,
        );
      }
    }
    // What a raiser raises from it (the necromancer's phantom) appears
    // there at the clip's last Attack tag - its Ability clip's, with no
    // shot to wait for: the visuals hide its node and run
    // Sequence(CCDelayTime(that), CCShow, Revived) on it (FUN_0042d720 at
    // 0x42e9fe-0x42eaf8), Revived settling into its rest clip.
    if (result.raised) {
      const raised = this.#unitById(result.raised.id)!;
      const appearDelay = tagTimes.at(-1) ?? 0;
      this.#raisedAppearMs.set(raised.id, this.#animMs + appearDelay * 1000);
      this.#playAnim(raised, "Revived", undefined, appearDelay);
    }
    // A hit that's the second or later of a Shaolin combo shows its number
    // where it struck, as it lands (see comboEffect).
    result.hits.forEach((hit, i) => {
      if (hit.combo < COMBO_NUMBERS.min || hit.combo > COMBO_NUMBERS.max) {
        return;
      }
      void this.#loadAndPushCastEffect(
        comboEffect(hit.combo),
        struck[i].x,
        struck[i].y,
        scheduleOf(hit.unitId).delay,
        "front",
        true,
      );
    });
    this.#playEventReactions(
      result.events,
      // hitSchedule always has at least one hit.
      (unitId) => scheduleOf(unitId).hits.at(-1)!,
      {
        died,
        flinchOf,
        earlierHitsOf: (unitId) => scheduleOf(unitId).hits.slice(0, -1),
        flyoutDelayOf: (unitId) => scheduleOf(unitId).flyout,
        shoveSecs: shoveSeconds(spec, bigAttack),
        // A single hit from an arcing attacker hops its survivors over;
        // several take the eased move (FUN_0044af60).
        hop: spec.arcingKnockback && tagTimes.length <= 1,
        // The impaler's yank on her rope: whoever the attack moves reacts
        // at her clip's Ability tag, not as the spear lands.
        shoveDelay: attackerPuppet?.abilityTagTimes[animName],
        // The hit's own time even after a yank, and a volley's last tag's
        // without the travel.
        slowMotionDelayOf: (unitId) => scheduleOf(unitId).delay,
      },
    );
    // What its victims' spikes did to the attacker plays on its own record,
    // at the clip's last Attack tag before a shot's travel (0x42e9ae): its
    // bar 0.12s on, with a hit's, its number ACTOR_FLYOUT_EXTRA_SECONDS
    // after that, and no flinch.
    if (result.spiked) {
      const recordSeconds = tagTimes.at(-1) ?? 0;
      this.#playEventReactions(result.spiked.events, () => recordSeconds, {
        flyoutDelayOf: () => recordSeconds + DAMAGE_FLYOUT_DELAY_SECONDS,
        numberLag: ACTOR_FLYOUT_EXTRA_SECONDS,
        flinches: false,
      });
      if (result.spiked.hit.damage > 0) {
        this.ui.log(
          `${attacker.typeName} takes ${result.spiked.hit.damage} back from spikes.`,
        );
      }
    }
    // Each unit as the hit lands, and the attacker - its spent buffs - at
    // the clip's last Attack tag, its record's time before a shot's travel
    // (0x42e9ae). A unit the attack didn't hit still has a record when the
    // attack changed what it wears, and it takes the hit's time like any
    // record but the attacker's (0x42eb26-0x42ecfc): a medic's linked ally
    // losing its ubercharge as the shot reaches him (FUN_00456de0 makes its
    // record at 0x45706c), an ally losing a knocked-out engineer's shield.
    const hitIds = new Set(result.hits.map((hit) => hit.unitId));
    this.#holdAuras(buffsBefore, (unitId) =>
      unitId === attacker.id && !hitIds.has(unitId)
        ? (tagTimes.at(-1) ?? 0)
        : scheduleOf(unitId).delay,
    );
    // At the clip's last Attack tag, with no shot's travel (FUN_0042d720
    // at 0x42f2cc; the time it stored at 0x42e6bf).
    this.#syncCrystalDebuffs(tagTimes.at(-1) ?? 0);
    const clipSeconds = attackerPuppet
      ? clipDuration(attackerPuppet, animName)
      : 0;
    this.#actionEndsMs =
      this.#animMs +
      (ATTACK_LEAD_IN_SECONDS +
        clipSeconds +
        (raising
          ? ABILITY_FOLLOW_THROUGH_SECONDS
          : spec.arcingKnockback
            ? ARCING_ATTACK_FOLLOW_THROUGH_SECONDS
            : ATTACK_FOLLOW_THROUGH_SECONDS)) *
        1000;
    // A body the attack stomped enrages its side at the stomp's own time;
    // an enraged attacker calms, with every teammate its attack calmed,
    // as the attack finishes.
    this.#showBloodrage(
      raging,
      scheduleOf(defender.id).delay,
      (this.#actionEndsMs - this.#animMs) / 1000,
    );
    this.#sendTrains(
      before,
      {
        actorId: attacker.id,
        kind: "attack",
        targetId: defender.id,
        events: [...result.events, ...(result.spiked?.events ?? [])],
      },
      (this.#actionEndsMs - this.#animMs) / 1000,
      new Map([...hitIds].map((id) => [id, scheduleOf(id).delay])),
    );

    this.#deselect();
    this.engine.checkSectionTriggers();
    this.#finishAction();
  }

  /**
   * `healer` heals (or, when `target` is knocked out, revives) `target`.
   * Plays the healer's own "Ability" clip (e.g. the cleric's Heal01) and
   * drives the same health-bar drain/refill the attack path uses, timed to
   * that clip's own impact frame - resolveHeal/applyHealResult in
   * rules/src/heal.ts do the actual work.
   */
  #heal(healer: Unit, target: Unit): void {
    this.#pushHistory({
      kind: "heal",
      from: [healer.x, healer.y],
      at: [target.x, target.y],
    });
    this.#playAnim(healer, "Ability", undefined, 0, target.x, undefined, true);

    const result = resolveHeal(this.game, healer.id, target.id);
    const raging = this.#ragingIds();
    // What it equips shows at once (see below); the rest waits.
    const buffsBefore = this.#buffsNow();
    for (const { unitId, spec, sourceUnitId } of result.attached) {
      buffsBefore.set(unitId, [
        // A heal only equips units already on the board.
        ...buffsBefore.get(unitId)!,
        { spec, sourceUnitId },
      ]);
    }
    // And the healer's old one of what it equips (OnePerCaster: the dwarf
    // engineer's shield) goes at once too, shattering as the new one comes
    // in. A deliberate change from the original, which syncs that unit's
    // auras as the heal lands, at the first Attack tag (0x42f662): the
    // user's call, 2026-12-20.
    const replacing = new Set(
      result.attached
        .filter((a) => a.spec.onePerCaster)
        .map((a) => a.spec.name),
    );
    for (const removal of result.consumed) {
      if (!replacing.has(removal.buffName)) continue;
      buffsBefore.set(
        removal.unitId,
        buffsBefore
          .get(removal.unitId)!
          .filter(
            (b) =>
              b.spec.name !== removal.buffName ||
              b.sourceUnitId !== removal.sourceUnitId,
          ),
      );
    }
    applyHealResult(this.game, result);
    this.game.ap -= this.game.settings.actionCosts.Heal ?? 1;
    this.#showLinks(result.events);
    // What the heal equips shows at once, while the healer is still winding
    // up: for every unit it equips, the original's heal visuals call the
    // Equip case's own FUN_0043fae0, with no delay (FUN_0042d720 at
    // 0x42f6df). So the item's <EquipAnim> plays straight away - the TF2
    // engineer's tf2-gun makes its ally play UpgradeWeapon, whose own
    // PlaySound tag is the upgrade's sound. Unlike a dock item (the Equip
    // case, 0x42f95f), the item's <DeploySound> isn't played.
    for (const { unitId, spec } of result.attached) {
      const equipAnim = this.#powerups.get(spec.name)?.equipAnim;
      if (equipAnim && isEquipAnimName(equipAnim)) {
        this.#playAnim(this.#unitById(unitId)!, equipAnim);
      }
    }

    this.#endLinks({
      actorId: healer.id,
      kind: "heal",
      targetId: target.id,
      events: result.events,
    });

    // A heal that restores no HP but staples something on isn't a heal in
    // the player's terms: it's the dwarf engineer shielding an ally
    // ("Shields a single ally/crystal", per the original's own help text),
    // the TF2 engineer upgrading one's weapon ("Upgrades allies' weapons")
    // or the TF2 medic linking to one ("can link to a full-health ally to
    // increase that ally's power"), so it reads that way in the log too.
    // A link heals nobody, so it has no hit; every other heal has its
    // target's.
    const hit = result.hits[0]!;
    const linked = result.link !== null;
    const attachedOnly =
      !linked && !hit.revived && hit.amount === 0 && result.attached.length > 0;
    const upgrade = attachedOnly
      ? this.#powerups.get(result.attached[0]!.spec.name)
      : undefined;
    this.ui.log(
      linked
        ? `${healer.typeName} links to ${target.typeName}. AP: ${this.game.ap}`
        : hit.revived
          ? `${healer.typeName} revives ${target.typeName} with ${hit.hpAfter} HP.`
          : upgrade?.kind === "gear"
            ? `${healer.typeName} upgrades ${target.typeName} with ` +
              `${result.attached[0]!.spec.name}. AP: ${this.game.ap}`
            : attachedOnly
              ? `${healer.typeName} shields ${target.typeName}. AP: ${this.game.ap}`
              : `${healer.typeName} heals ${target.typeName} for ${hit.amount}` +
                (result.bindingHeal > 0
                  ? `, healing itself for ${result.bindingHeal}`
                  : "") +
                `. AP: ${this.game.ap}`,
    );
    for (const extra of result.hits.slice(1)) {
      const chained = this.game.units.find((u) => u.id === extra.unitId);
      if (chained) {
        this.ui.log(
          extra.revived
            ? `The heal chains on to revive ${chained.typeName} with ${extra.hpAfter} HP.`
            : `The heal chains to ${chained.typeName} for ${extra.amount}.`,
        );
      }
    }

    const healerPuppet = this.#unitPuppet(healer);
    const windupDelay = healerPuppet?.attackHitTimes.Ability?.[0] ?? 0;
    // The shaman's chain heal draws its green bolt through everyone it
    // reaches - all at once, unlike an attack's chain (see chainHopSeconds).
    const healerSpec = this.#projectileSpecs.get(healer.typeName);
    if (healerSpec?.moveType === "chain") {
      // A single path - no healer splits its chain - each hop off the unit
      // before it.
      const links = [
        { x: healer.x, y: healer.y },
        ...result.hits.map((hit) => {
          const unit = this.#unitById(hit.unitId)!;
          return { x: unit.x, y: unit.y };
        }),
      ];
      this.#spawnChain(
        healerSpec,
        links.slice(1).map((to, i) => ({ from: links[i], to, depth: i })),
        windupDelay,
        false,
      );
    }
    this.#playEventReactions(result.events, () => windupDelay);
    this.#holdAuras(buffsBefore, () => windupDelay);
    this.#spawnHealEffects(healer, healerPuppet, result.events, windupDelay);
    // FUN_00431a00's plus signs (see HEAL_CROSS_OFFSETS_POINTS), on each
    // unit whose HP the heal raised - a shield, an upgrade or a link raises
    // none, and the Heal case skips those (FUN_0042d720 at 0x42f6e8). Every
    // one gets a set with its number, HEAL_NUMBER_LAG_SECONDS after the heal
    // lands (FUN_00434280 at 0x42f773). One healed as it stands gets another
    // as the heal lands (0x42f75e); a revived one doesn't (0x42f736 jumps
    // past it), nor does the healer's own binding heal (0x42f6f2). Neither
    // healer that binds - the paladin, the TF2 medic - leeches, or its own
    // set would be Effects/SoulLeech01 (FUN_00431a00 at 0x431a63).
    for (const ev of result.events) {
      if (ev.type !== "heal" && ev.type !== "revive") continue;
      const unit = this.#unitById(ev.unitId)!;
      if (ev.type === "heal" && ev.unitId !== healer.id) {
        this.#spawnHealCrosses(unit, windupDelay);
      }
      this.#spawnHealCrosses(unit, windupDelay + HEAL_NUMBER_LAG_SECONDS);
    }
    // The heal finishes as the healer's sequence does: the reaction player's
    // Ability case runs the attack's lead-in, the clip and its
    // follow-through before its "done" call (0x44aa27, the call built at
    // 0x44aa47; see ABILITY_FOLLOW_THROUGH_SECONDS). Only then does the
    // original hand the heal to the puzzle's triggers, so a win it sets off
    // waits for the healer (#actionEndsMs).
    const healSeconds =
      ATTACK_LEAD_IN_SECONDS +
      (healerPuppet ? clipDuration(healerPuppet, "Ability") : 0) +
      ABILITY_FOLLOW_THROUGH_SECONDS;
    this.#actionEndsMs = this.#animMs + healSeconds * 1000;
    // A heal that spent an enraged healer's Bloodrage calms it, and the
    // side, as its action finishes.
    this.#showBloodrage(raging, 0, healSeconds);
    // As the heal lands: its clip's first Attack tag (FUN_0042d720 at
    // 0x42f5d9).
    this.#syncCrystalDebuffs(windupDelay);

    this.#deselect();
    this.engine.checkSectionTriggers();
    this.#finishAction();
  }

  /**
   * `caster` uses its ally ability on `target` - the ninja's TeleportSwap,
   * trading tiles with an ally anywhere on the board.
   * resolveAllyAbility/applyAllyAbilityResult (rules/src/ally-ability.ts)
   * put both units on their new tiles at once; the visual then catches up
   * the way the original stages it (see teleport-swap.ts): the ninja plays
   * its Ability clip, vanishes in smoke, and reappears on the ally's tile as
   * the ally blinks over onto its old one.
   */
  #allyAbility(caster: Unit, target: Unit): void {
    this.#pushHistory({
      kind: "allyAbility",
      from: [caster.x, caster.y],
      at: [target.x, target.y],
    });
    const casterTile = { x: caster.x, y: caster.y };
    const targetTile = { x: target.x, y: target.y };

    const result = resolveAllyAbility(this.game, caster.id, target.id);
    applyAllyAbilityResult(this.game, result);
    this.game.ap -= this.game.settings.actionCosts.AllyAbility ?? 1;
    this.#endLinks({
      actorId: caster.id,
      kind: "other",
      targetId: target.id,
      events: result.events,
    });
    this.ui.log(
      `${caster.typeName} swaps places with ${target.typeName}. AP: ${this.game.ap}`,
    );

    const puppet = this.#unitPuppet(caster);
    const timeline = swapTimeline(
      puppet?.attackHitTimes.Ability?.[0] ?? DEFAULT_IMPACT_SECONDS,
    );
    const startMs = this.#animMs;
    this.#playAnim(
      caster,
      "Ability",
      undefined,
      timeline.clipStart,
      targetTile.x,
    );
    // The ally only vanishes and reappears - whatever it was in the middle
    // of (a walk toward the tile it's now leaving, say) is dropped.
    this.#animState.delete(target.id);
    for (const { unitId, from } of result.teleports) {
      this.#teleports.set(unitId, {
        from,
        startMs,
        schedule: unitId === caster.id ? timeline.caster : timeline.ally,
      });
    }
    // The remake's own go in leaves or sand, not smoke.
    const look = swapLook(caster.stats.allyAbility!.onlyType);
    for (const puff of timeline.smoke) {
      const tile = puff.tile === "caster" ? casterTile : targetTile;
      if (look) {
        void this.#loadAndPushCastEffect(
          look.effect,
          tile.x,
          tile.y,
          puff.at,
          "front",
          true,
        );
      } else {
        this.#smokePuffs.push({ ...tile, startMs: startMs + puff.at * 1000 });
      }
    }
    timeline.sounds.forEach((cue, i) => {
      this.#scheduledSounds.push({
        filename: look?.sounds[i] ?? cue.filename,
        atMs: startMs + cue.at * 1000,
      });
    });

    this.#deselect();
    this.engine.checkSectionTriggers();
    // Once both are on their new tiles.
    this.#finishAction(timeline.ally.arrive);
  }

  /**
   * The visuals of a heal, timed to the healer's Ability clip: whatever
   * effect groups that clip spawns itself (the staff glow - its
   * SpawnEffectGroup tags, at their own times from the clip start), plus
   * the back/front splash on a unit it revives. A plain heal's only visual
   * is that staff glow plus the target's health bar filling - see
   * REVIVE_BACK_EFFECT's comment for why the green ring/cross art isn't
   * used here.
   */
  #spawnHealEffects(
    healer: Unit,
    healerPuppet: AnimatedPuppet | undefined,
    events: GameEvent[],
    impactDelay: number,
  ): void {
    // Bone-anchored ones (the medic's beam) are #triggerBoneEffects'.
    for (const tag of healerPuppet?.spawnEffectTags.Ability ?? []) {
      if (tag.bone) continue;
      void this.#loadAndPushCastEffect(
        tag.filename,
        healer.x,
        healer.y,
        tag.time,
        "front",
        false,
        1,
        {
          // The healer's own tags, so its puppet is there.
          offsetUnits: this.#tagPoint(healer, healerPuppet!, "Ability", tag),
          facing: this.#currentFacing(healer),
        },
      );
    }

    for (const ev of events) {
      if (ev.type !== "revive") continue;
      // Revived: back among the units on the board.
      const unit = this.game.units.find((u) => u.id === ev.unitId)!;
      const back = this.#puppetPaths.get(REVIVE_BACK_ENTITY) ?? null;
      const front = this.#puppetPaths.get(REVIVE_FRONT_ENTITY) ?? null;
      // Both on one spot worked out from the unit's box (see
      // reviveSplashPoint); a unit drawn with no puppet has none, so its
      // position.
      const puppet = this.#unitPuppet(unit);
      const anchor =
        this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
      const at = {
        offsetUnits: puppet
          ? reviveSplashPoint(puppet, anchor)
          : { x: 0, y: 0 },
      };
      void this.#loadAndPushCastEffect(
        back,
        unit.x,
        unit.y,
        impactDelay,
        "back",
        true,
        1,
        at,
      );
      void this.#loadAndPushCastEffect(
        front,
        unit.x,
        unit.y,
        impactDelay,
        "front",
        true,
        1,
        at,
      );
    }
  }

  /**
   * Launches `attacker`'s ranged-attack visual `spec` (its `<ProjectileInfo>`,
   * or `<ProjectileInfoBig>` on a big attack - see #projectileSpecs) toward
   * `target`, the defender's tile as it's hit - `windupDelay` seconds from now (matching when the attack clip's own
   * impact frame passes, i.e. the moment the arrow actually leaves the
   * bow), not immediately - #advanceProjectiles holds it un-drawn until
   * then, the same "scheduled to start later" idea #currentAnim already
   * uses for a pending Damaged/KnockedOut. Returns the extra seconds the
   * flight itself takes (0 if nothing was spawned - no loaded art, or a
   * `moveType: "chain"`, drawn by #spawnChain instead), which #attack()
   * adds on top of `windupDelay` so the defender's reaction waits for the
   * projectile to actually arrive.
   */
  #spawnProjectile(
    attacker: Unit,
    target: GridPos,
    spec: ProjectileSpec,
    windupDelay: number,
    animName: AnimName,
  ): number {
    if (spec.moveType === "chain") return 0;

    // A `<Puppet>`-driven projectile (grenade/rocket/axe/thrown knife)
    // carries its own <Replacement category="weapon"> right on its one
    // Part, same as a unit puppet's held gear - see flattenToImage/
    // #loadProjectileArt,
    // which preloads that upgraded flattening under upgradedProjectileKey()
    // whenever one exists. A flat `<Art>` sprite (bow/harpoon/bolt/shot)
    // has no such upgrade in the shipped data, so this only ever finds
    // something for the puppet-driven case.
    const upgradedKey = spec.puppetPath
      ? upgradedProjectileKey(spec.puppetPath)
      : null;
    const useUpgraded =
      upgradedKey !== null &&
      this.#projectileTextures.has(upgradedKey) &&
      this.#equipCategories(attacker).has("weapon");
    const key = useUpgraded ? upgradedKey : (spec.art ?? spec.puppetPath);
    const image = key ? this.#projectileTextures.get(key) : null;
    if (!image) return 0;

    // The original launches every shot from the attacker's BoneLaunchpoint
    // (the bow, the gun barrel), wherever the attack clip has it at the
    // moment of release.
    const launchOffsetUnits = this.#bonePoint(
      attacker,
      animName,
      windupDelay,
      "BoneLaunchpoint",
    );
    const arcHeightTiles = spec.arcHeight / PROJECTILE_UNITS_PER_TILE;
    // A tumbling lob (Arc+Spin - axethrower/grenadier/tf2a-demoman) ignores
    // the real distance for timing purposes and always takes the same
    // fixed time to land based only on how high it arcs - confirmed
    // straight from the original binary, see projectile-motion.ts's header
    // comment and re/README.md's "Projectile motion" section. Every other
    // combination just uses the real distance, unchanged.
    const timingDistanceTiles = timingDistance(
      tileDistance(attacker, target),
      spec.moveType,
      spec.orient,
      arcHeightTiles,
    );
    let speedTilesPerSec = spec.speed / PROJECTILE_UNITS_PER_TILE;
    let accelTilesPerSec2 = spec.accelerationRate / PROJECTILE_UNITS_PER_TILE;
    let travelSecs = travelSeconds(
      timingDistanceTiles,
      speedTilesPerSec,
      accelTilesPerSec2,
    );
    // Too slow (see PROJECTILE_MAX_TRAVEL_SECONDS) - override with a
    // constant speed that covers the same (possibly Arc+Spin-overridden)
    // timing distance in exactly the capped time instead, dropping any
    // acceleration. #advanceProjectiles' own travelFraction() reads
    // speedTilesPerSec/accelTilesPerSec2/timingDistanceTiles straight off
    // the pushed entry below, so its visual arrival and this returned
    // travelSecs (which #attack() schedules the hit reaction on) always
    // agree - overriding just the *returned* value here without also
    // overriding what actually drives the animation would land the hit
    // before the projectile visibly arrived. In practice this never fires
    // for the confirmed Arc+Spin case (axethrower/grenadier/tf2a-demoman
    // already land in well under PROJECTILE_MAX_TRAVEL_SECONDS by
    // themselves), only for the remaining tuned/unconfirmed cases.
    if (travelSecs > PROJECTILE_MAX_TRAVEL_SECONDS) {
      speedTilesPerSec = timingDistanceTiles / PROJECTILE_MAX_TRAVEL_SECONDS;
      accelTilesPerSec2 = 0;
      travelSecs = PROJECTILE_MAX_TRAVEL_SECONDS;
    }

    this.#activeProjectiles.push({
      image,
      orient: spec.orient,
      spinRevsPerSec: spec.spinRevsPerSec,
      arcHeight: spec.moveType === "arc" ? spec.arcHeight : 0,
      speedTilesPerSec,
      accelTilesPerSec2,
      from: { x: attacker.x, y: attacker.y },
      to: { x: target.x, y: target.y },
      launchOffsetUnits,
      impactTile: { x: target.x, y: target.y },
      distanceTiles: timingDistanceTiles,
      startMs: this.#animMs + windupDelay * 1000,
      impactEffect: spec.impactEffect,
    });
    for (const tag of spec.puppetPath
      ? (this.#projectileSounds.get(spec.puppetPath) ?? [])
      : []) {
      this.#scheduledSounds.push({
        filename: tag.filename,
        atMs: this.#animMs + (windupDelay + tag.time) * 1000,
      });
    }
    this.#spawnLaunchArt(
      spec,
      attacker,
      target,
      windupDelay,
      launchOffsetUnits,
    );
    return travelSecs;
  }

  /**
   * A Direct shot's `<LaunchArt>`, shown `windupDelay` from now alongside
   * the shot itself - the tail of the original's projectile spawner
   * (FUN_00432a10, see chain-visuals.ts). A sprite (gunner's spray, heavy's
   * minigun fire) flashes at the attacker's position aimed at `target`; a
   * puppet (the pyro's flame) plays from the attacker's BoneLaunchpoint
   * (`launchOffsetUnits`, where the shot leaves from), turned toward
   * `target`'s centre - from its art's origin for a clip with no such bone,
   * as the bone query leaves it (see #tagPoint). With no art of its own,
   * the attacker has nowhere to launch a puppet from, and shows none.
   */
  #spawnLaunchArt(
    spec: ProjectileSpec,
    attacker: Unit,
    target: GridPos,
    windupDelay: number,
    launchOffsetUnits: { x: number; y: number } | null,
  ): void {
    if (!spec.launchArt) return;
    const puppetPath = launchPuppetPath(spec.launchArt);
    if (puppetPath) {
      const puppet = this.#unitPuppet(attacker);
      if (!puppet) return;
      void this.#loadAndPushCastEffect(
        puppetPath,
        attacker.x,
        attacker.y,
        windupDelay,
        "front",
        true,
        1,
        {
          offsetUnits:
            launchOffsetUnits ??
            this.#artOffset(attacker, puppet, this.#currentFacing(attacker)),
          aimAt: { x: target.x + 0.5, y: target.y + 0.5 },
        },
      );
      return;
    }
    const image = this.#projectileTextures.get(spec.launchArt);
    if (!image) return;
    this.#effectSprites.push({
      kind: "launch",
      image,
      at: { x: attacker.x, y: attacker.y },
      aimAt: { x: target.x, y: target.y },
      startMs: this.#animMs + windupDelay * 1000,
    });
  }

  /**
   * A Chain `<ProjectileInfo>`'s lightning across `hops` - one for every
   * unit the attack or heal reaches, in the order it reaches them, each
   * from the unit it came off (the caster, for the first) and `depth` hops
   * in - starting `windupDelay` from now: a few flickers of the
   * `<LaunchArt>`/`<LaunchArt2>` bolt across each hop, and an `<Art>` burst
   * on the unit each hop reaches. See chain-visuals.ts's chainSchedule, and
   * chainHopSeconds for `staggered`. A frame whose art is missing is just
   * left out.
   */
  #spawnChain(
    spec: ProjectileSpec,
    hops: { from: GridPos; to: GridPos; depth: number }[],
    windupDelay: number,
    staggered: boolean,
  ): void {
    const texture = (path: string | null) =>
      path ? (this.#projectileTextures.get(path) ?? null) : null;
    const frames = [texture(spec.launchArt), texture(spec.launchArt2)];
    const burst = texture(spec.art);
    const { flickers, bursts } = chainSchedule(
      hops.map((h) => h.depth),
      windupDelay,
      staggered,
    );
    for (const f of flickers) {
      const image = frames[f.frame];
      if (!image) continue;
      this.#effectSprites.push({
        kind: "bolt",
        image,
        from: hops[f.hop].from,
        to: hops[f.hop].to,
        thickness: f.thickness,
        flipped: f.flipped,
        fadeOutSeconds: f.fadeOutSeconds,
        startMs: this.#animMs + f.startSeconds * 1000,
      });
    }
    if (!burst) return;
    for (const b of bursts) {
      this.#effectSprites.push({
        kind: "burst",
        image: burst,
        at: hops[b.hop].to,
        scale: b.scale,
        startMs: this.#animMs + b.startSeconds * 1000,
      });
    }
  }

  /**
   * A knockout's slow motion, `delaySeconds` from now - the original's
   * FUN_00484520(KO_TIME_SCALE, KO_SLOW_MOTION_SECONDS, delay), called
   * once per unit an action knocks out, in hit order. Once it has started
   * - the first frame it slows - it ignores any more until it's over (its
   * flag at `+0x27c`, set by the timer that starts it, 0x484580). Until
   * then a later call only changes how long the wait is, still counted
   * from the first one: its timer is already scheduled, and
   * CCScheduler::scheduleSelector just replaces its interval
   * (0x10064732 in libcocos2d.dll). So the last knockout of an action sets
   * when it starts, even after one with no wait at all.
   */
  #slowDown(delaySeconds: number): void {
    const pending = this.#slowMotion;
    if (pending?.started) return;
    const requestedAtMs = pending?.requestedAtMs ?? this.#animMs;
    const startsAtMs = requestedAtMs + delaySeconds * 1000;
    this.#slowMotion = {
      requestedAtMs,
      startsAtMs,
      endsAtMs: startsAtMs + KO_SLOW_MOTION_SECONDS * 1000 * KO_TIME_SCALE,
      started: false,
    };
  }

  /**
   * The link check the original runs after every action (rules'
   * endBrokenLinks): ends whatever link `check`'s action broke - the TF2
   * medic's, taking its ubercharge back - says so, and takes its beam
   * down.
   */
  #endLinks(check: LinkCheck, hitDelays?: ReadonlyMap<number, number>): void {
    const events = endBrokenLinks(this.game, check);
    this.#narrateBuffs(events);
    this.#showLinks(events, hitDelays);
  }

  /**
   * How every action ends: it sends the trains it set off (rules'
   * sendTrains) - one for each unit it left on a SendTrain square it
   * didn't start the action on, `before` - then ends the links it and its
   * trains broke (#endLinks), as the original's executor does in that
   * order (FUN_0042bb40: 0x42cbec, then 0x42cc07). `check` is the action's
   * own part of that.
   *
   * On screen each train is a record of its own, queued behind the
   * action's: the board plays one record at a time (FUN_0042a920), so the
   * first train sets off `afterSeconds` from now, as the action's visuals
   * are done, and each next one as the one before it is (TRAIN_SECONDS);
   * the action isn't over until the last one is (#actionEndsMs). As each
   * sets off, its square's switch plays its Play (0x4774d0), and the train
   * runs down its column with its own Play, sound and all (render.ts's
   * TrainDraw). It reaches each unit at trainHitDelay: one that survives
   * takes the hit as from a cast and is pushed aside (#playEventReactions);
   * one it takes off the board - knocked out and stomped, or a body
   * vaporized - plays no fall: the original stops every action on it as
   * the train sets off (0x43043d) and, from its hit, carries it
   * TRAIN_DRAG_POINTS down the screen (#trainDrags). A knockout still slows
   * the game down (0x4307f7). The crystals see the train as they see any
   * cast (0x4309c0). `hitDelays` is when the action's hit lands on each
   * unit it hits, by id, for a link it ended (see #showLinks).
   */
  #sendTrains(
    before: ReadonlyMap<number, GridPos>,
    check: Omit<LinkCheck, "gone">,
    afterSeconds: number,
    hitDelays?: ReadonlyMap<number, number>,
  ): void {
    // Each unit's row before any train: a train only pushes sideways.
    const rows = new Map(this.game.units.map((u) => [u.id, u.y]));
    const sent = sendTrains(this.game, before);
    const removed = [...sent.died, ...sent.stomped];
    sent.trains.forEach((train, i) => {
      const startS = afterSeconds + i * TRAIN_SECONDS;
      const startMs = this.#animMs + startS * 1000;
      this.#trainRuns.push({
        startMs,
        column: train.impact.x,
        owner: train.owner,
      });
      this.#switchPlays.set(
        `${train.switchTile.x},${train.switchTile.y}`,
        startMs,
      );
      const delayOf = (unitId: number) =>
        startS + trainHitDelay(rows.get(unitId)!);
      const goneIds = new Set([
        ...train.cast.stomped,
        ...train.cast.events.flatMap((e) =>
          e.type === "death" ? [e.unitId] : [],
        ),
      ]);
      for (const unit of removed.filter((u) => goneIds.has(u.id))) {
        this.#trainDrags.push({
          unit,
          frozenMs: startMs,
          dragStartMs: this.#animMs + delayOf(unit.id) * 1000,
          frozenPose: null,
        });
      }
      this.ui.log(`A train runs down column ${train.impact.x}.`);
      this.#playEventReactions(train.cast.events, delayOf, {
        flinchOf: this.#flinches(
          train.cast.hits,
          this.game.trainHazard!.damageType,
          false,
        ),
      });
      this.#syncCrystalDebuffs(startS + CRYSTAL_DEBUFF_CAST_SECONDS);
    });
    // Once what the trains took off the board is staged, so a link to one
    // finds it.
    this.#endLinks(
      {
        ...check,
        events: [...check.events, ...sent.events],
        gone: sent.stomped,
      },
      hitDelays,
    );
    if (sent.trains.length > 0) {
      this.#actionEndsMs =
        this.#animMs +
        (afterSeconds + sent.trains.length * TRAIN_SECONDS) * 1000;
    }
  }

  /**
   * Puts link beams up and takes them down for what `events` did to links,
   * the way the original's action visuals do as an action starts
   * (FUN_0042d720 at 0x42dbe8): a link made gets its beam, fading in over
   * LINK_BEAM_FADE_SECONDS (FUN_00440220); a link ended has its beam stop
   * where it was last drawn and fade out over the same (FUN_00440630 stops
   * its follow action; its scroll, an update of its own, goes on).
   *
   * Except a link a hit ended - the medic hurt, or his ally: its beam, and
   * the linker's glow with it, stay up until that hit lands on the linker
   * (or, when it missed him, on the ally), its `hitDelays` seconds from now,
   * and only then fade (#linkBeamDraws). A deliberate change from the
   * original, which takes them down as the action starts (all its action
   * types end at the shared tail 0x42dba2): the user's call, 2026-12-20.
   * A beam not showing, or one whose linker or ally the hit took off the
   * board, still goes as the action starts.
   */
  #showLinks(
    events: readonly GameEvent[],
    hitDelays?: ReadonlyMap<number, number>,
  ): void {
    for (const ev of events) {
      if (ev.type === "unlink") {
        const delay = hitDelays?.get(ev.unitId) ?? hitDelays?.get(ev.targetId);
        const onBoard = (id: number) =>
          this.game.units.some((u) => u.id === id);
        if (
          delay !== undefined &&
          this.#lastLinkBeams.has(ev.unitId) &&
          onBoard(ev.unitId) &&
          onBoard(ev.targetId)
        ) {
          this.#endingLinks.set(ev.unitId, {
            targetId: ev.targetId,
            fadeStartMs: this.#animMs + delay * 1000,
          });
          continue;
        }
        const last = this.#lastLinkBeams.get(ev.unitId);
        if (last) {
          this.#fadingLinkBeams.push({ ...last, fadeStartMs: this.#animMs });
        }
        this.#linkBeams.delete(ev.unitId);
        this.#lastLinkBeams.delete(ev.unitId);
      } else if (ev.type === "link") {
        this.#linkBeams.set(ev.unitId, {
          targetId: ev.targetId,
          startMs: this.#animMs,
          fadesIn: true,
        });
      }
    }
  }

  /**
   * The unit `linker`'s link beam runs to, or null when it shows none: no
   * link, a type with no LinkArt (FUN_00440220 gives up at 0x4402a3), or a
   * linked unit no longer on the board - one killed outright, whose link
   * the original leaves dangling, its beam frozen where it was. A link a
   * hit ended still has its beam until that hit lands (#endingLinks).
   */
  #beamTarget(linker: Unit): Unit | null {
    const ending = this.#endingLinks.get(linker.id);
    const targetId =
      linker.linkedTo ??
      (ending && this.#animMs < ending.fadeStartMs ? ending.targetId : null);
    if (targetId === null || !linker.stats.ongoing!.linkArt) {
      return null;
    }
    return this.game.units.find((u) => u.id === targetId) ?? null;
  }

  /**
   * One end of a link beam: `bone` of `unit` in the clip it's showing now,
   * `liftPoints` higher, from where it's drawn (`visualPositions`, mid-walk
   * and all). The beam's follow action reads each end off its unit every
   * frame (FUN_00403dd0). A unit with no puppet has it at its tile's
   * centre; a bone its clip doesn't key, at its art's origin (#tagPoint).
   */
  #linkBeamEnd(
    unit: Unit,
    bone: string,
    liftPoints: number,
    visualPositions: Map<number, GridPos>,
    clips: Map<number, { name: AnimName; localT: number }>,
  ): LinkBeamEnd {
    const clip = clips.get(unit.id);
    const point = clip
      ? this.#tagPoint(unit, this.#unitPuppet(unit)!, clip.name, {
          time: clip.localT,
          bone,
        })
      : { x: 0, y: 0 };
    return {
      tile: visualPositions.get(unit.id) ?? { x: unit.x, y: unit.y },
      offsetUnits: { x: point.x, y: point.y - liftPoints * HD_PX_PER_POINT },
    };
  }

  /**
   * Every link beam to draw this frame (see LinkBeamDraw): those fading
   * out, then one per link in rules state, from the linker's
   * BoneLaunchpoint to LINK_BEAM_TARGET_LIFT_POINTS above the linked unit's
   * BoneRoot (FUN_00403b60 names the two bones). A beam this hasn't seen
   * go up - the link was there at the start, or an undo brought it back -
   * shows at once, as the original's view builder and undo build it
   * unanimated (0x43ece2, 0x42b672); one an undo took away goes at once
   * too (0x42b655). Its layers scroll at LINK_BEAM_SCROLL_SPEEDS from when
   * it went up.
   */
  #linkBeamDraws(
    visualPositions: Map<number, GridPos>,
    clips: Map<number, { name: AnimName; localT: number }>,
  ): LinkBeamDraw[] {
    const fade = LINK_BEAM_FADE_SECONDS * 1000;
    // A link a hit ended, once that hit has landed: its beam fades from
    // there, where it was last drawn - unless an undo has brought the link
    // back meanwhile.
    for (const [linkerId, ending] of this.#endingLinks) {
      if (this.#animMs < ending.fadeStartMs) continue;
      this.#endingLinks.delete(linkerId);
      // Both ends were on the board as the link ended, and the beam up
      // (#showLinks), and stay so until the hit: an undo puts back only
      // what was there before the action.
      const linker = this.game.units.find((u) => u.id === linkerId)!;
      if (linker.linkedTo === null) {
        this.#fadingLinkBeams.push({
          ...this.#lastLinkBeams.get(linkerId)!,
          fadeStartMs: ending.fadeStartMs,
        });
      }
    }
    this.#fadingLinkBeams = this.#fadingLinkBeams.filter(
      (f) => this.#animMs < f.fadeStartMs + fade,
    );
    const layersAt = (
      images: readonly (AttachmentImage | null)[],
      startMs: number,
    ) =>
      images.map((image, i) =>
        image
          ? {
              image,
              scroll:
                ((this.#animMs - startMs) / 1000) * LINK_BEAM_SCROLL_SPEEDS[i]!,
            }
          : null,
      );
    const draws: LinkBeamDraw[] = this.#fadingLinkBeams.map((f) => ({
      ...f.beam,
      layers: layersAt(
        f.beam.layers.map((layer) => layer?.image ?? null),
        f.startMs,
      ),
      opacity: 1 - (this.#animMs - f.fadeStartMs) / fade,
    }));

    const shown = new Map<
      number,
      { targetId: number; startMs: number; fadesIn: boolean }
    >();
    const last = new Map<number, { beam: LinkBeamDraw; startMs: number }>();
    for (const linker of this.game.units) {
      const linked = this.#beamTarget(linker);
      if (!linked) continue;
      const known = this.#linkBeams.get(linker.id);
      const entry =
        known?.targetId === linked.id
          ? known
          : { targetId: linked.id, startMs: this.#animMs, fadesIn: false };
      shown.set(linker.id, entry);
      const ongoing = linker.stats.ongoing!;
      const beam: LinkBeamDraw = {
        from: this.#linkBeamEnd(
          linker,
          "BoneLaunchpoint",
          0,
          visualPositions,
          clips,
        ),
        to: this.#linkBeamEnd(
          linked,
          "BoneRoot",
          LINK_BEAM_TARGET_LIFT_POINTS,
          visualPositions,
          clips,
        ),
        layers: layersAt(
          [ongoing.linkArt, ongoing.linkArt2].map(
            (path) => this.#linkBeamImages.get(path ?? "") ?? null,
          ),
          entry.startMs,
        ),
        mask: this.#linkBeamMask,
        opacity: entry.fadesIn
          ? Math.min(1, (this.#animMs - entry.startMs) / fade)
          : 1,
      };
      last.set(linker.id, { beam, startMs: entry.startMs });
      draws.push(beam);
    }
    this.#linkBeams = shown;
    this.#lastLinkBeams = last;
    return draws;
  }

  /** Says in the log what `events` did to buffs and links - none of it has an animation of its own here yet. */
  #narrateBuffs(events: readonly GameEvent[]): void {
    for (const ev of events) {
      if (ev.type === "unlink") {
        const linker = this.#unitById(ev.unitId)!.typeName;
        const linked = this.#unitById(ev.targetId)!.typeName;
        this.ui.log(`${linker}'s link to ${linked} ends.`);
        continue;
      }
      const u =
        ev.type === "buffAttached" || ev.type === "buffConsumed"
          ? this.#unitById(ev.unitId)
          : null;
      if (ev.type === "buffAttached" && u) {
        this.ui.log(`${u.typeName} gains ${ev.buffName}.`);
      } else if (ev.type === "buffConsumed" && u) {
        this.ui.log(`${u.typeName}'s ${ev.buffName} wears off.`);
      }
    }
  }

  /**
   * Drives every unit-level visual/log reaction to a resolved hit list -
   * buff attach/consume narration, health-bar drains, knockback slides, KO
   * falls (+ the post-KO slow-motion window), and Damaged flinches -
   * each starting when the hit lands on that unit, `delayOf(unitId)`
   * seconds from now. Shared by #attack() (an attacker's hit, real or
   * AoE/chain, landing on everyone at its impact frame) and #castPower() (a
   * bare-tile area cast with no attacking unit, whose hits can land at
   * different moments - see castHitDelay) - once a `GameEvent[]` exists,
   * every downstream reaction is identical regardless of what produced it.
   * `died` are the units the hit killed outright (`<DiesOnKnockOut/>`),
   * already gone from `game.units`: they react like everyone else, then
   * fall in their Death clip and fade out from their hit. `flinchOf` is
   * which Damaged clip each hurt unit plays - see #flinches. Only an attack
   * or a cast hurts or shoves anyone, and both pass it; a heal's events
   * never need it.
   *
   * `delayOf` is when the hit resolves - the last hit, for an attack that
   * lands several (see hit-reaction.ts's hitSchedule). `earlierHitsOf` are
   * the ones before it, each of which a hurt unit flinches at too (see
   * #earlierFlinches), and `flyoutDelayOf` is when the damage number shows,
   * and the bar with it, which for an attack isn't quite the hit's moment
   * (FUN_00435070 at 0x42f214 takes the number's +0.12). Both default to a
   * single hit with its number right on it. `healFlyoutDelayOf` is when a
   * heal's number shows, by default with it too. `shoveSecs` is how long a
   * knocked-back survivor takes to reach its new tile - the attacker's,
   * see hit-reaction.ts's shoveSeconds; a KO fall always takes
   * SHOVE_SECONDS, and `hop` says whether a survivor hops and spins there
   * instead (see hit-reaction.ts's arcingHop). `shoveDelay`, when given, is when every unit the hit
   * moves reacts instead - its flinch or fall and its slide, its look, and
   * a dying one's fade - though its number and bar still go with the hit: the
   * original does that for a moved unit when the attacker's clip has an
   * Ability tag (FUN_0042d720 at 0x42eec9), the impaler yanking her rope.
   */
  #playEventReactions(
    events: GameEvent[],
    delayOf: (unitId: number) => number,
    {
      died = [],
      flinchOf,
      earlierHitsOf = () => [],
      flyoutDelayOf = delayOf,
      healFlyoutDelayOf = delayOf,
      shoveSecs = SHOVE_SECONDS,
      hop = false,
      shoveDelay,
      slowMotionDelayOf = delayOf,
      flinches = true,
      numberLag = 0,
    }: {
      died?: Unit[];
      flinchOf?: (unitId: number) => AnimName;
      earlierHitsOf?: (unitId: number) => number[];
      flyoutDelayOf?: (unitId: number) => number;
      healFlyoutDelayOf?: (unitId: number) => number;
      shoveSecs?: number;
      hop?: boolean;
      shoveDelay?: number;
      slowMotionDelayOf?: (unitId: number) => number;
      /** False for the action's own unit's record, which the attack's reaction loop plays no flinch for (FUN_0042d720 at 0x42ee77) - an attacker its victims' spikes hurt. */
      flinches?: boolean;
      /**
       * How much later than its bar a damage number shows, in seconds: the
       * attacker's own, ACTOR_FLYOUT_EXTRA_SECONDS. The number waits
       * (0x42f061), the bar doesn't: FUN_00435070 takes every record's
       * delay + 0.12 (0x42f1f0-0x42f214).
       */
      numberLag?: number;
    } = {},
  ): void {
    const hitMs = (unitId: number) => this.#animMs + delayOf(unitId) * 1000;
    const shovedIds = new Set(
      events.flatMap((e) => (e.type === "knockback" ? [e.unitId] : [])),
    );
    /** When `unitId`'s flinch or fall starts, in seconds from now - see `shoveDelay`. */
    const reactionDelayOf = (unitId: number) =>
      shoveDelay !== undefined && shovedIds.has(unitId)
        ? shoveDelay
        : delayOf(unitId);
    // Each among the bodies before its hit is timed: it's already off the
    // board, and a spell's timing depends on the column it stood in (see
    // castHitDelay), which #unitById only finds for it there.
    for (const unit of died) {
      const body = { unit, fadeStartMs: 0, lying: false };
      this.#fadingBodies.push(body);
      body.fadeStartMs = this.#animMs + reactionDelayOf(unit.id) * 1000;
    }
    // A unit the hit moves or knocks out changes premium ring as the hit
    // lands - the hit's own time, even when the attacker's yank moves it
    // later (FUN_0043f530 at 0x42f016) - not the moment it's clicked.
    // After the bodies above, which a spell's hit time looks for.
    for (const ev of events) {
      if (ev.type === "knockback" || ev.type === "ko") {
        this.#premiumRingHeldUntilMs.set(ev.unitId, hitMs(ev.unitId));
      }
    }
    this.#narrateBuffs(events);

    // Schedule each bar's visible drain (or leech refill) from its
    // pre-change value, so it reads as a reaction to the hit rather than a
    // bar that's already changed the instant it appears (see render()'s
    // displayHp). result state is already the post-change value. The
    // original's action visuals move the bar (FUN_00435070) with the damage
    // number, even for a unit a yank moves later; its look changes with its
    // reaction (FUN_0043d580, queued at 0x44a66c). Its bar is a fraction (FUN_00435070
    // hands it HP fraction x 100), so a unit whose max HP grows with its
    // heal (a wraith's consume, Soul Harvest) starts from its old fraction
    // of the new max: a full bar stays full. Each bar also shows from then
    // - see HEALTH_BAR_SHOWN_SECONDS.
    const maxHpGrowth = new Map(
      events.flatMap((e) =>
        e.type === "maxHp" ? [[e.unitId, e] as const] : [],
      ),
    );
    for (const ev of events) {
      if (ev.type === "damage" || ev.type === "heal") {
        const grew = maxHpGrowth.get(ev.unitId);
        const lookMs = this.#animMs + reactionDelayOf(ev.unitId) * 1000;
        const startMs =
          ev.type === "damage"
            ? this.#animMs + flyoutDelayOf(ev.unitId) * 1000
            : lookMs;
        this.#healthBarAnims.set(ev.unitId, {
          from: grew ? (ev.hpBefore * grew.after) / grew.before : ev.hpBefore,
          to: ev.hpAfter,
          startMs,
          lookMs,
        });
        this.#showHealthBarChange(ev.unitId, startMs);
        this.#movePoolBarWith(ev.unitId, startMs);
      } else if (ev.type === "revive") {
        // A revived unit's bar fills up from empty.
        this.#healthBarAnims.set(ev.unitId, {
          from: 0,
          to: ev.hpAfter,
          startMs: hitMs(ev.unitId),
          lookMs: hitMs(ev.unitId),
        });
        this.#showHealthBarChange(ev.unitId, hitMs(ev.unitId));
        this.#movePoolBarWith(ev.unitId, hitMs(ev.unitId));
      }
    }

    // The floating number over each unit whose HP moved: damage in the
    // orange damageflyout face, healing (a heal, a leech, a binding heal or
    // a revive) in the green healingflyout one, after a "+".
    for (const ev of events) {
      if (ev.type !== "damage" && ev.type !== "heal" && ev.type !== "revive") {
        continue;
      }
      const unit = this.#unitById(ev.unitId)!;
      // Never 0: the rules only send these for a real change in HP.
      if (ev.type === "damage") {
        this.#spawnFlyout(
          unit,
          String(ev.amount),
          DAMAGE_FLYOUT_FONT,
          this.#animMs + (flyoutDelayOf(ev.unitId) + numberLag) * 1000,
        );
      } else {
        const amount = ev.type === "revive" ? ev.hpAfter : ev.amount;
        this.#spawnFlyout(
          unit,
          `+${amount}`,
          HEAL_FLYOUT_FONT,
          this.#animMs + healFlyoutDelayOf(ev.unitId) * 1000,
        );
      }
    }

    // Where each knocked-back unit slid from/to, keyed by id.
    // applyAttackResult/applyAreaCastResult already moved them in rules
    // state; these drive the visual catch-up (see #currentAnim's isShove
    // branch). A killed unit can be in here too - it rides the slide over
    // its KnockedOut fall.
    // A unit moved twice - a TF2 scout the chieftain's blow knocks back
    // and his pull brings in again - makes one move, from where it's drawn
    // to where it ends: the original's record keeps one move a unit, which
    // the pull rewrites (FUN_004314e0), and its CCMoveTo starts from where
    // the unit is (0x4497f0).
    const slideByUnit = new Map<number, { from: GridPos; to: GridPos }>();
    for (const ev of events) {
      if (ev.type !== "knockback") continue;
      slideByUnit.set(ev.unitId, {
        from: slideByUnit.get(ev.unitId)?.from ?? ev.from,
        to: ev.to,
      });
      const u = this.#unitById(ev.unitId);
      if (u) {
        this.ui.log(`${u.typeName} is knocked to (${ev.to.x},${ev.to.y}).`);
      }
    }
    const koIds = new Set(
      events.flatMap((e) => (e.type === "ko" ? [e.unitId] : [])),
    );

    // An attack's earlier hits: every unit it hurt flinches at each, ahead
    // of its final reaction below. It's the unit's own flinch each time,
    // or plain Damaged ahead of a KO or death fall (FUN_0044af60).
    for (const ev of events) {
      if (ev.type !== "damage" || !flinches) continue;
      const earlier = earlierHitsOf(ev.unitId);
      if (earlier.length === 0) {
        this.#earlierFlinches.delete(ev.unitId);
        continue;
      }
      this.#earlierFlinches.set(ev.unitId, {
        name: koIds.has(ev.unitId) ? "Damaged" : flinchOf!(ev.unitId),
        startsMs: earlier.map((s) => this.#animMs + s * 1000),
      });
    }

    // Revived units play their one-shot get-up (Revived, e.g. Revived01 -
    // its own Game_Revive.mp3 cue and face-recovery OverrideAttachments come
    // along through the normal clip machinery). #pendingRevives keeps them
    // lying in their KnockedOutIdle rest pose until that starts, since
    // applyHealResult cleared `knockedOut` in rules state the instant the
    // heal resolved - see #currentAnim.
    for (const ev of events) {
      if (ev.type !== "revive") continue;
      const raised = this.#unitById(ev.unitId)!;
      this.#pendingRevives.set(raised.id, hitMs(raised.id));
      this.#playAnim(raised, "Revived", undefined, delayOf(raised.id));
    }

    // KO'd units play the one-shot fall (KnockedOut, e.g. Death01 - the
    // only clip wired so far with real BoneRoot translation in it, which
    // poseAt() honors) settling into a permanent looping KnockedOutIdle
    // (see #currentAnim's rest-pose fallback and render()'s removed
    // knockedOut skip). If the hit also knocked them back, they move to
    // the new tile as they fall, always in SHOVE_SECONDS (0x44a6e0). A unit that dies on knockout plays its
    // Death clip instead, the reaction the original picks for a unit
    // ending the hit gone for good (state 10 -> anim 21, 0042edf8), while
    // it fades out - see #fadingBodies.
    const deathIds = new Set(
      events.flatMap((e) => (e.type === "death" ? [e.unitId] : [])),
    );
    for (const id of koIds) {
      const dead = this.#unitById(id)!;
      const fall: AnimName = deathIds.has(id) ? "Death" : "KnockedOut";
      this.ui.log(
        fall === "Death"
          ? `${dead.typeName} is knocked out and dies! (${this.game.koCount} KOs)`
          : `${dead.typeName} is knocked out! (${this.game.koCount} KOs)`,
      );
      const slide = slideByUnit.get(id);
      this.#playAnim(
        dead,
        fall,
        slide && { ...slide, shoveSeconds: SHOVE_SECONDS },
        reactionDelayOf(id),
      );
      if (dead.stats.victoryUnit) {
        void this.#loadAndPushCastEffect(
          CRYSTAL_DESTRUCTION_EFFECT,
          dead.x,
          dead.y,
          delayOf(id),
          "front",
          true,
        );
        // Its debuff burns out as it breaks (FUN_00432490 at 0x4329b5).
        this.#setCrystalDebuff(dead, 0, delayOf(id));
      }
      this.#slowDown(slowMotionDelayOf(id));
    }

    // Surviving units that were knocked back move over their flinch. A body
    // a cast's push moved lies still as it slides: the cast's visuals give
    // a moved record that lost no HP KnockedOutIdle (anim 0x14) when it's a
    // body (0x43063f-0x430665), and a fall's move takes 0.1s (0x44a6e0).
    for (const [id, slide] of slideByUnit) {
      if (koIds.has(id)) continue;
      const shoved = this.#unitById(id);
      if (shoved?.knockedOut) {
        this.#playAnim(
          shoved,
          "KnockedOutIdle",
          { ...slide, shoveSeconds: SHOVE_SECONDS },
          reactionDelayOf(id),
        );
      } else if (shoved) {
        this.#playAnim(
          shoved,
          flinchOf!(id),
          { ...slide, shoveSeconds: shoveSecs, hop },
          reactionDelayOf(id),
        );
      }
    }

    // Everything else the blast damaged flinches in place.
    for (const ev of events) {
      if (ev.type !== "damage" || !flinches) continue;
      if (koIds.has(ev.unitId) || slideByUnit.has(ev.unitId)) continue;
      const hurt = this.#unitById(ev.unitId);
      if (hurt) {
        this.#playAnim(
          hurt,
          flinchOf!(ev.unitId),
          undefined,
          delayOf(ev.unitId),
        );
      }
    }
  }

  /**
   * Whether `unit` is dual-wielding: its type has `<CanDualWield/>` and so
   * does a piece of gear it carries (the `weapon`, the `tf2-gun`). The
   * original keeps this as a flag on the unit, set when such gear equips
   * onto such a unit (FUN_0043fae0) and cleared when it comes off
   * (FUN_00440010); here it's read off the unit's buffs, which is the same
   * thing - an `ActiveBuff.spec.name` is the dock item's own typeName.
   */
  #dualWielding(unit: Unit): boolean {
    return (
      unit.stats.canDualWield &&
      unit.buffs.some((b) => this.#database.get(b.spec.name)?.canDualWield)
    );
  }

  /**
   * Which Damaged clip each unit in `hits` flinches with (see
   * hit-reaction.ts's damagedAnim), as a lookup for #playEventReactions.
   * Call it before the hits are applied, so each unit's Defense is the
   * one the hit was mitigated by: taking damage can use up a debuff on
   * it. A hit that took no HP off keeps plain Damaged. The original only
   * picks between these for a real HP loss (FUN_0042d720 at 0x42edff), and
   * plays Damaged for one that took none but moved the unit (FUN_00429d90)
   * - a typhoon's push, which does no damage at all.
   */
  #flinches(
    hits: Hit[],
    damageType: string,
    bigAttack: boolean,
  ): (unitId: number) => AnimName {
    const byUnit = new Map<number, AnimName>();
    for (const hit of hits) {
      if (hit.damage <= 0) continue;
      const unit = this.#unitById(hit.unitId)!;
      const puppet = this.#unitPuppet(unit);
      byUnit.set(
        unit.id,
        damagedAnim(
          damageType,
          bigAttack,
          effectiveStat(this.game, unit, "defense"),
          (name) => !!puppet?.clips[name],
        ),
      );
    }
    // Asked about a unit with a damage event (one for each hit that took HP
    // off), or one a push moved without hurting it.
    return (unitId) => byUnit.get(unitId) ?? "Damaged";
  }

  /** The unit with this id - on the board, or gone from it and still fading out (#fadingBodies). */
  /**
   * The puppet `unit` is drawn and timed with: its type's, or the
   * `<Upgrade>` puppet for its tier - upgrade `n - 1` at tier `n`
   * (FUN_00434af0), the tier being #puppetLevel: the wraith's DE-Wraith2..4
   * after one, two and three consumes, a Tribe unit's BloodRage look while
   * it's enraged, a TF2 sniper's crouched one. A tier just changed can
   * wait a while (#tierSwaps, #crouches). The tiers share every clip and tag, so timing lookups agree whichever one
   * answers.
   */
  #unitPuppet(unit: Unit): AnimatedPuppet | undefined {
    const swap = this.#tierSwaps.get(unit.id);
    const crouch = this.#crouches.get(unit.id);
    const tier =
      swap && this.#animMs < swap.atMs
        ? swap.tier
        : crouch && this.#animMs < crouch.downMs
          ? 0
          : this.#puppetLevel(unit);
    const upgrades = this.#upgradePuppets.get(unit.typeName) ?? [];
    return (
      upgrades[Math.min(tier, upgrades.length) - 1] ??
      this.#animatedPuppets.get(unit.typeName)
    );
  }

  /**
   * Where `unit`'s art stands from its tile's centre, facing `facing` - see
   * puppet-loader.ts's artOffset. A type with no `<AnchorPoint>` hangs from
   * DEFAULT_ANCHOR_POINT, as in the original.
   */
  #artOffset(
    unit: Unit,
    puppet: AnimatedPuppet,
    facing: 1 | -1,
  ): { x: number; y: number } {
    const anchor =
      this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
    return artOffset(puppet, anchor, facing);
  }

  /**
   * The icon of everything `unit`, drawn with `puppet`, carries that has one
   * (FUN_00477960 calls FUN_0043fcb0 for each of the unit's attachments): its
   * own puppet going through its idle, as it does on the rack, in its owner's
   * colours.
   */
  #helperIconDraws(
    unit: Unit,
    puppet: AnimatedPuppet,
    facing: 1 | -1,
  ): HelperIconDraw[] {
    const anchor =
      this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
    const color = playerColor(unit.player, this.#colors);
    const draws: HelperIconDraw[] = [];
    for (const { spec } of unit.buffs) {
      const icon = this.#powerups.get(spec.name)?.helperIcon;
      const item = this.#animatedPuppets.get(spec.name);
      if (!icon || !item) continue;
      const dur = clipDuration(item, "Idle");
      draws.push({
        pose: poseAt(
          item,
          "Idle",
          dur > 0 ? (this.#animMs / 1000) % dur : 0,
          undefined,
          color,
        ),
        at: helperIconOffset(
          puppet,
          anchor,
          item,
          this.#anchorPoints.get(spec.name) ?? DEFAULT_ANCHOR_POINT,
          icon,
          facing,
        ),
        scale: icon.scale,
      });
    }
    return draws;
  }

  /** Where `aura` stands on `unit`, drawn with `puppet`, `offsetY` points up - see puppet-loader.ts's auraOffset. */
  #auraOffset(
    unit: Unit,
    puppet: AnimatedPuppet,
    aura: AnimatedPuppet,
    offsetY: number,
    facing: 1 | -1,
  ): { x: number; y: number } {
    const anchor =
      this.#anchorPoints.get(unit.typeName) ?? DEFAULT_ANCHOR_POINT;
    return auraOffset(puppet, anchor, aura, offsetY, facing);
  }

  #unitById(id: number): Unit | undefined {
    return (
      this.game.units.find((u) => u.id === id) ??
      this.#fadingBodies.find((b) => b.unit.id === id)?.unit ??
      this.#trainDrags.find((d) => d.unit.id === id)?.unit
    );
  }

  #pushHistory(action: TurnAction, attack = false): void {
    // Every action starts here, and a swap still being staged ends now:
    // its units are already on their new tiles in rules state, and a walk
    // or attack from there shouldn't be drawn back on the old ones.
    this.#teleports.clear();
    // Only an attack, a heal, an equip, a teleport, a cast or a train sets
    // this again - see #actionEndsMs.
    this.#actionEndsMs = null;
    this.history.push({
      state: cloneState(this.game),
      hand: [...this.#hand],
      deck: [...this.#deck],
      // Nothing changes a respawned unit while its tile waits in the dock.
      dockUnits: new Map(this.#dockUnits),
      triggerCounts: this.engine.saveCounts(),
      turnActions: [...this.#turnActions],
    });
    this.#turnActions.push(action);
    // Anything but an attack ends a unit's run of attacks (rules'
    // noteAction); an attack adds itself to the run once it's resolved
    // with the run so far. The original would count a heal right after
    // the healer's own attacks too, but no shipped healer has a
    // RepeatedAttackBonus.
    if (!attack) noteAction(this.game, null);
    // A unit told to act before its last action, or its crouch, has played
    // out skips the rest of it.
    if ("from" in action) {
      const actor = unitAt(this.game, action.from[0], action.from[1])!;
      this.#crouches.delete(actor.id);
      if (this.#tierSwaps.get(actor.id)?.from) this.#tierSwaps.delete(actor.id);
    }
    // A crouched sniper keeps its look through the action, even one that
    // makes it stand - see #finishAction.
    for (const unit of this.game.units) {
      if (!this.#crouched(unit)) continue;
      this.#tierSwaps.set(unit.id, {
        tier: this.#puppetLevel(unit),
        atMs: Infinity,
        from: this.#unitPuppet(unit),
      });
    }
  }

  #refresh(): void {
    // Spending the last AP drops whatever was selected. Every action ends
    // here, so this is the one place that has to check. A readied tile
    // needs no check: every action drops it, and nothing else lowers AP.
    if (!this.#canActWithUnits()) this.#deselect();
    // Redraw immediately rather than waiting for the next animation frame,
    // so state changes (move/attack/undo) feel instant.
    this.render(performance.now());
  }
}
