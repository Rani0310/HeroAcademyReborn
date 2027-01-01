// Puzzle-content types: the challenge-script DSL and per-faction info.
// Combat types (UnitStats, GameSettings, GridPos) live in @heroacademy/rules
// now - this file only has types with no equivalent there.

import type {
  BuffSpec,
  AttackSpec,
  BonusRange,
  PremiumTile,
  TransferToAllies,
} from "@heroacademy/rules";

export interface CivInfo {
  name: string;
  id: number;
  actionsPerTurn: number;
  /** Its `<largeEmblemImage>`, under data/ ("UI/Hum-Emblem-hd.png"): the team picker's emblem. Empty if it has none. */
  emblem: string;
  /** Its `<emblemImage>`, under data/ ("UI/HUM-Symbol-hd.png"): the small symbol a games list row shows for a player's team. Empty if it has none. */
  symbol: string;
  /**
   * Every tile this civ's deck holds, expanded from its `<tileAllocation>`
   * (3 knights, 3 archers, ... 28 in all for the humans) - one entry per
   * physical tile, in the order civs.xml lists them. This is the pile a
   * player's dock is dealt from; see @heroacademy/rules' deck.ts.
   */
  deck: string[];
}

/**
 * A dock/hand tile that isn't a plain unit - a `<Type>gear</Type>`,
 * `<Type>buff</Type>`, or `<Type>power</Type>` database.xml entity - reduced
 * to what deploying it actually does. `deployTarget` mirrors its
 * `<DeployInfo>` tag: `"unit"` must be dropped on an existing unit matching
 * `deployRelation` (equips `buff`, if present, onto it); `"gameBoard"` can be
 * dropped anywhere and explodes as an area spell using `power`/`aoeRadius`/
 * `damageType`/`attack`; `"deployZone"` (the default - most gear has no
 * `<DeployInfo>` of its own to override it) behaves like a plain unit tile.
 * Art-only fields (`equipAnim`, `deployEffect`) live here rather than on
 * `@heroacademy/rules`' `UnitStats`, same reasoning as `loadPuppetPaths`.
 */
/**
 * `<HelperIconInfo>` (type `+0x210`, loaded at 0x48fa1f): where an item's own
 * art shows on the unit carrying it while the board's touched, and how small.
 * The offsets are in points - see puppet-loader.ts's helperIconOffset.
 */
export interface HelperIcon {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export interface PowerupInfo {
  /** `<Type>`: gear (a sword, shield or helmet that stays on), a buff (a scroll, potion, drink...) or a power (a spell). Decides which of the original's checks its targets go through - see deploy-targets.ts. */
  kind: "gear" | "buff" | "power";
  /** `<Class>` (e.g. "Gear: Armor", "Consumable", "Spell") - what a power's `destroysGearClass` matches. "" when absent. */
  itemClass: string;
  deployTarget: "deployZone" | "gameBoard" | "unit";
  deployRelation: "ally" | "enemy" | null;
  /**
   * What state a power's unit target must be in, from `<DeployInfo>`: a
   * standing unit by default, a knocked-out one with `dead=""` (the TF2
   * respawn token), either with `allowDead=""`.
   */
  deployTargetState: "alive" | "dead" | "any";
  /** `<DeployInfo damaged="">`: an ally target must be below full HP (the potion). */
  deployDamaged: boolean;
  /** `<DeployInfo victoryUnit="true">`: a crystal may be the target (the Pulverizer); crystals are refused otherwise. */
  deployCrystals: boolean;
  /** Its icon on the unit carrying it. Null for an item with none. */
  helperIcon: HelperIcon | null;
  /** `<OverrideEquippableFlag/>`: may go on a unit whose type is `notEquippable`. */
  overrideEquippable: boolean;
  /** `<ReplaceEquip/>` or `<MultiEquip/>`: may go on a unit already carrying this same item, or (gear) another of its `equipCategory`. */
  equipsOverExisting: boolean;
  /**
   * The HP it restores when applied, from `<BuffInfo><Effect type="heal"
   * target="Hitpoints">`, and the fraction of that a knocked-out target is
   * revived with, from `<CanRevive hpMultiplier="...">` (0 if it can't
   * revive). Null for an item that heals nothing.
   */
  heal: { amount: number; reviveFraction: number } | null;
  /** `<ConsumeType>Use</ConsumeType>`: used up the moment it's applied, never left on the unit (the potion, the charge). */
  consumedOnUse: boolean;
  /** `<BuffInfo><UpgradesPuppet/>`: a unit carrying it is drawn with the next of its type's `<Upgrade>` puppets (the TF2 sniper's crouch) - see game-controller.ts's #puppetLevel. */
  upgradesPuppet: boolean;
  /** `<AttackInfo DestroyInventoryClass="...">`: the `itemClass` of gear a hit on a unit destroys (the Pulverizer's "Gear: Armor"), or null. */
  destroysGearClass: string | null;
  /** `<TransferToAllies>`: the share of its blast's damage a power hands to the caster's side (Soul Harvest), or null. */
  transferToAllies: TransferToAllies | null;
  /**
   * `<DeployCost>`, 1 when absent: what a power costs to cast. The
   * original's CastPower price is replaced by it once the target checks
   * pass (0x4447e4). Only the TF2 respawn token's is 0. A gear or buff
   * pays the Deploy price instead (see game-controller.ts's #deployCost).
   */
  deployCost: number;
  /** `<CanRevive RespawnRevive="">`: a power that sends the caster's units in its blast back to the dock (rules' AreaCastSpec.respawn) - the TF2 respawn token. */
  respawn: boolean;
  /** `<Vaporize/>`: a power whose blast stomps every body lying in it (rules' AreaCastSpec.vaporize) - the Council's inferno, "destroys knocked-out units". */
  vaporize: boolean;
  /** The `<BuffInfo>` to equip onto the target unit - gear/buff only, null for a "power". */
  buff: BuffSpec | null;
  power: number;
  aoeRadius: number;
  /** `<BonusRange>`: the box of squares a power's blast reaches on top of `aoeRadius`, as offsets from the square aimed at (see rules' UnitStats.bonusRange) - the dragon's `XMin="-3" XMax="0"`, the three squares before it. All 0 for every other power. */
  bonusRange: BonusRange;
  /** `<AsymmetricTargeting/>`: cast by player 1, its `bonusRange` and its `<DeployEffect>` are turned round left to right (rules' AreaCastSpec.asymmetricTargeting) - the dragon, which comes from its caster's side. */
  asymmetricTargeting: boolean;
  damageType: string;
  attack: AttackSpec;
  /** `<EquipAnim>` - the AnimName the target unit plays when this equips onto it, or null. */
  equipAnim: string | null;
  /**
   * `<EquipCategory>` (e.g. "weapon"/"armor"/"trinket"/"spikearmor"/
   * "blastarmor") - gear/buff only, null for a "power". Matches a
   * `<Replacement category="...">` in the *target unit's own* .Puppet file
   * (see puppet-loader.ts's `AnimatedPart.replacements`/`resolvePart`) -
   * once equipped, this is what makes the unit's sprite actually show the
   * sword/shield/helmet, not just the invisible stat buff. Not every unit
   * has a replacement for every category (or any) - a category with no
   * match on a given puppet just leaves it looking as before, same as
   * missing puppet art elsewhere in this project.
   */
  equipCategory: string | null;
  /** `<DeployEffect>` - the puppet path for a one-shot VFX at the impact tile, or null. */
  deployEffect: string | null;
  /**
   * `<DeploySound>` - the sound effect ("sound/..." asset path, same
   * convention as a Puppet clip's `<Tag Type="PlaySound" Filename="...">")
   * this item's own tile plays the instant it's placed - a gear/buff's
   * "equip" clink/thud (see game-controller.ts's #equip()), or a power's
   * cast/explosion whoosh (see #castPower()). Every gear/buff/power entity
   * across every civ defines one. null only if the entity has none of its
   * own (none seen so far).
   */
  deploySound: string | null;
  /** `<SelectSound>` - unused today: this dock item's own select cue would need a distinct "tap without lifting" gesture, which this project's press-drag input model doesn't have (every dock press immediately begins a potential drag - see game-controller.ts's beginHandDrag()). Kept for parity with `deploySound`/`pickUpSound`, same nullability. */
  selectSound: string | null;
  /**
   * `<PickUpSound>` - the sound effect this dock item's tile plays the
   * instant it's lifted to start dragging (see game-controller.ts's
   * beginHandDrag(), which already plays this same moment's "PickedUp"
   * animation clip - this is its audio counterpart).
   */
  pickUpSound: string | null;
}

/** Which burst a hit sets off - see hit-reaction.ts's impactCategory. Named as `<EffectOverride category=>` names them. */
export type ImpactCategory =
  | "Impact"
  | "ImpactBig"
  | "ImpactMagic"
  | "ImpactMagicBig"
  | "ImpactRanged"
  | "ImpactRangedBig";

/**
 * The burst shown on a unit an attack hits: a unit type's own
 * `<EffectOverride>` for one category, or the shared one for it
 * (hit-reaction.ts's impactEffectFor).
 */
export interface ImpactEffect {
  /** Extensionless asset path, a `.EffectGroup` or a plain `.Puppet` - see puppet-loader.ts's loadEffect. */
  path: string;
  /** Seconds added to the hit's delay; the data's are all 0 or negative. */
  timeOffset: number;
  /** Its depth next to the unit it's on: below 0, it's drawn behind. */
  offsetZ: number;
  /** Whether it's turned to face along the blow, from the attacker to the unit. */
  rotate: boolean;
  /** Whether only a unit that lost HP shows it. */
  damagedOnly: boolean;
}

/**
 * A plain unit's own `<SelectSound>`/`<PickUpSound>`/`<DeploySound>` -
 * database.xml has these on every entity, but `loadPowerups` only reads
 * gear/buff/power ones into `PowerupInfo` (a plain unit isn't one). Kept as
 * its own client-side lookup rather than added to `@heroacademy/rules`'
 * `UnitStats`, same "art stays out of rules" reasoning as `loadPuppetPaths`
 * - the headless sim (sim/) builds `UnitStats` directly with no client
 * involvement, so it should never need to know these exist.
 */
export interface UnitSounds {
  /** `<SelectSound>` - played when the player selects this unit on the board (see game-controller.ts's #select(), which already plays its "Select" animation clip the same moment). */
  selectSound: string | null;
  /** `<PickUpSound>` - played the instant this unit's dock tile is lifted to start dragging (see game-controller.ts's beginHandDrag()). */
  pickUpSound: string | null;
  /** `<DeploySound>` - played the instant this unit is placed on the board (a plain deploy, not a gear equip - see game-controller.ts's #deploy()). */
  deploySound: string | null;
}

/**
 * One `<premiumTile type="...">` row from settings.xml, keyed by type
 * lowercased (see loadPremiumTileInfo) - the board-overlay art, and a
 * landing cue the original reads but never plays.
 */
export interface PremiumTileInfo {
  /** `<gridSlotOverlay>` - the board-overlay texture path for this special-square type. */
  overlay: string;
  /**
   * `<activationSound>` - read, but never played: in the original only the
   * loader (0x48abde) and the destructor (FUN_0048a5f0) touch it. The sound
   * a unit makes landing on a square is its premium ring's own Play clip
   * (see game-controller.ts's `#premiumAuraSoundT`).
   */
  activationSound: string | null;
  /**
   * `<puppet>` - a puppet the board stands on every square of this type,
   * settings record `+0x44` (parsed at 0x48ab6b): only SendTrain has one,
   * its switch (Effects/Train/TrainSwitch01). Null for every other type.
   */
  puppet: string | null;
}

/**
 * A unit's `<ProjectileInfo>` - the flying visual its ranged attack fires
 * from attacker to target (an arrow/bullet/grenade), if it has one at all.
 * Most melee units and several ranged casters/support units (priestess,
 * witch, cleric, sh-taoist - confirmed by checking their database.xml
 * entries directly) have none; their hit just lands with no travel visual,
 * same as before this existed. See game-controller.ts's #spawnProjectile/
 * #advanceProjectiles and projectile-motion.ts for the motion math - the
 * base (constant-speed) and Arc+Spin (fixed, distance-independent lob time)
 * cases are reverse-engineered from the original binary, not guessed; only
 * the accelerating-rocket case (bazooka/tf2a-soldier) is still this
 * project's own inference - see projectile-motion.ts's header comment.
 */
export interface ProjectileSpec {
  /** `<Art>` - a flat sprite texture path, or null if this is `<Puppet>`-driven instead. Exactly one of `art`/`puppetPath` is ever set. */
  art: string | null;
  /** `<Puppet>` - an animated puppet path, or null if this is a flat `<Art>` sprite instead. Every one seen in the shipped data is actually a single static frame (no baked spin/tumble) - see game-controller.ts's #spawnProjectile for why that's fine to treat the same as a flat sprite either way. */
  puppetPath: string | null;
  /**
   * `<MoveType>`: `"direct"` (a straight line, e.g. a bullet/bolt), `"arc"`
   * (a parabolic lob, e.g. an arrow/grenade - see `arcHeight`), or
   * `"chain"` (the wizard/shaman/sh-sword's beam hopping between chain-
   * lightning targets). `"chain"` has no flying sprite: it's drawn as
   * `launchArt` bolts between the chain links plus an `art` burst on each
   * target - see game-controller.ts's #spawnChain.
   */
  moveType: "direct" | "arc" | "chain";
  /**
   * `<OrientType>`: `"direction"` faces the sprite along its straight-line
   * travel direction; `"spin"` instead spins it continuously at
   * `spinRevsPerSec`, ignoring travel direction entirely (a tumbling
   * grenade/axe/shuriken/knife).
   */
  orient: "direction" | "spin";
  /**
   * `<Speed>`, puppet-units/second (see game-controller.ts's
   * PROJECTILE_UNITS_PER_TILE for converting to tiles/second - a separate
   * constant from render.ts's PUPPET_UNITS_PER_TILE, which is a rendering-
   * scale conversion, not a travel-speed one). Confirmed via the original
   * binary as the divisor in `duration = distance / Speed` for every
   * non-accelerating projectile (see projectile-motion.ts's header
   * comment) - not a guess.
   */
  speed: number;
  /** `<AccelerationRate>`, puppet-units/second² - 0 for every projectile except the two accelerating rockets (bazooka, tf2a-soldier). Confirmed present as a distinct code path in the original binary (gates an x87 `sqrt()`), but the exact formula it uses isn't - see projectile-motion.ts's header comment. */
  accelerationRate: number;
  /**
   * `<ArcHeight>`, puppet-units the flight path rises above a straight
   * line at its midpoint (see projectile-motion.ts's arcLift) - 0 for
   * `"direct"`/`"chain"`. For `"arc"` + `orient: "spin"` specifically
   * (axethrower, grenadier, tf2a-demoman), this doubles as the *only*
   * input to the confirmed flight-duration formula too (see
   * projectile-motion.ts's `timingDistance`) - the real attacker-target
   * distance is ignored entirely for those three.
   */
  arcHeight: number;
  /** `<SpinSpeed>` reinterpreted as revolutions/second (the XML gives no units and this was never reverse-engineered either - see `speed`) - 0 for a `"direction"`-oriented projectile. */
  spinRevsPerSec: number;
  /**
   * `<ImpactEffect>` - the puppet path for a one-shot VFX at the target
   * tile the instant this projectile arrives, or null (most ranged units
   * have none; the hit just lands with no extra burst). `<ImpactEffectBig>`
   * isn't modeled - nothing in this project distinguishes a "big"/critical
   * attack from a normal one yet.
   */
  impactEffect: string | null;
  /**
   * `<Art2>` - a Chain projectile's second burst sprite, shown on each
   * chain target only on a big attack (not modeled yet - see
   * `impactEffect`), so unused for now; null if absent. A Chain
   * projectile's `art` is the burst every target gets.
   */
  art2: string | null;
  /**
   * `<LaunchArt>` - drawn as the attack fires, or null. On a Chain
   * projectile (wizard/shaman/sh-sword) it's the bolt stretched between
   * each pair of chain links; on a Direct one it's a flash at the attacker
   * aimed at the target - a sprite (gunner's shotgun spray, heavy's
   * minigun fire) or, for a `.Puppet` path, an effect puppet (pyro's
   * flame) - see game-controller.ts's #spawnLaunchArt/#spawnChain.
   */
  launchArt: string | null;
  /** `<LaunchArt2>` - a Chain bolt's alternate frame; its flickers alternate `launchArt`/`launchArt2`. Null if absent. */
  launchArt2: string | null;
  /**
   * `<HideForBigAttack/>` (the archer's arrow, the impaler's harpoon): a big
   * attack fires no projectile at all - the big clip has its own effect
   * instead (the archer's FX-ArcherCharge01). The original checks it before
   * spawning a flying projectile (FUN_0042d720 at 0x42e79f).
   */
  hideForBigAttack: boolean;
  /**
   * `<ProjectileInfoBig>`: what a big attack fires instead - only the TF2
   * pyro's, a fireball in place of its flame. The original keeps it in its
   * own type-info slot (0x20c, the normal one is 0x208) and picks it at
   * FUN_0042d720 0x42e767. Null when absent, and always null on the big
   * spec itself.
   */
  big: ProjectileSpec | null;
}

/**
 * One `<Aura type="...">` row from settings.xml: the animated effect
 * puppet shown on a unit that carries a matching status (a buff's
 * `<Aura>` name, or "KnockedOut"). Same puppet format as unit art - see
 * puppet-loader.ts.
 */
export interface AuraInfo {
  /** effect puppet path, e.g. "Effects/Weaken01" (no extension). */
  effect: string;
  /** draw order vs the unit sprite: < 0 behind it, >= 0 in front. */
  zOrder: number;
  /** how far above the bottom edge of the unit's box it hangs, in points - two puppet units each (see puppet-loader.ts's auraOffset). */
  offsetY: number;
  /**
   * `<MaxCount>`: above 0, the aura shows one copy of its effect for each
   * buff of it the unit carries, up to this many, spaced evenly round its
   * Idle loop - the Shaolin's combo wisps, 5 (see game-controller.ts's
   * countedAuraPoses). 0 (absent): one copy, however many it carries.
   */
  maxCount: number;
}

/** One `<preplace>` entry from a puzzle XML file: a unit placed on the board before the player does anything. */
export interface PreplacedUnit {
  /** unit type, looked up in the UnitStats database */
  name: string;
  x: number;
  y: number;
  player: number;
  /** 1.0 = full health. One whose share of its max HP rounds to 0 starts knocked out, as in the original (see rules' createUnit) - challenge 126's bodies to stomp are `healthFraction="0.0"`. */
  healthFraction: number;
  /** Starts the puzzle already knocked out (0 HP, lying on its tile) - e.g. a body for a healer to revive. */
  knockedOut: boolean;
  /**
   * `enraged="true"`: starts carrying its type's Bloodrage, as if the other
   * side had already stomped a teammate's body - nothing for a type
   * without one. Ours, not the original's: only the sandbox-bloodrage test
   * board uses it, since with no opponent playing, nothing in the client
   * can enrage the player's own side.
   */
  enraged: boolean;
  /** `victoryHealthPool="true"`: its HP counts toward its side's victory pool - every one in the shipped puzzles is a crystal. The client only uses it for the unit's IdleWeak threshold (see game-controller.ts's INANIMATE_IDLE_WEAK_HP_FRACTION). */
  victoryHealthPool: boolean;
  /**
   * Its `<equip>` children, in order: the gear and buffs it starts out
   * carrying ("armor", "weapon", "resistHelm" on Teamwork Counts' knight).
   * The original's preplace parser collects each one's text, skipping an
   * empty one (0x4912b0-0x4912ec, into its record's `+0x30`), and puzzle
   * setup equips them in turn (FUN_00477630 at 0x477823-0x4778aa).
   */
  equip: string[];
}

/**
 * A single result/action node from the puzzle script DSL, e.g.
 * `<showDialog name="welcome" closeTag="OK1">Challenge_Goal_TeamKill</showDialog>`
 * becomes `{tag: "showDialog", attrs: {name: "welcome", closeTag: "OK1"}, text: "Challenge_Goal_TeamKill", body: []}`.
 * `body` holds any nested XML elements (e.g. `onKO`'s `<sendTag/>`/`<victory/>`);
 * it's an empty array, never missing, for leaf nodes.
 */
export interface ScriptNode {
  tag: string;
  attrs: Record<string, string>;
  text: string;
  body: ScriptNode[];
}

/** One named `<onNamedTag tagName="...">` handler from the script. */
export interface NamedTagHandler {
  tagName: string;
  body: ScriptNode[];
}

/** The parsed `<script>` block of a puzzle. */
export interface PuzzleScript {
  onStart: ScriptNode[];
  namedTagHandlers?: NamedTagHandler[];
  /** keyed by section name */
  sections?: Record<string, ScriptNode[]>;
}

/** A puzzle's `<board><Art>` tag: which board background to draw. `gridOffsetX`/`gridOffsetY` (tile units) aren't applied yet - see render.ts's `#drawBoardImage`. */
export interface BoardArt {
  /** base filename with no extension, e.g. "GameBoard03" (the XML's own value is a `.pvr` path - not fetchable in a browser, see puppet-loader.ts's ASSET_ROOT for the `.png` conversion this resolves to instead) */
  file: string;
  gridOffsetX: number;
  gridOffsetY: number;
}

/** A fully parsed puzzle/challenge XML file. */
export interface PuzzleData {
  includeTeams: string[];
  boardArt: BoardArt | null;
  preplace: PreplacedUnit[];
  /** Its `<premiumTiles>`, a SendTrain square's `linkTarget` column included (see rules' PremiumTile). */
  premiumTiles: PremiumTile[];
  /**
   * The human player's starting dock/hand: one entry per tile the player
   * can deploy, in order, from the puzzle's `<tileAllocation>` block (a
   * `<tile name="knight">2</tile>` count > 1 is expanded to that many
   * entries). Each name is a database.xml type - unit, gear, or buff. The
   * dock only shows the first `<tileRackWidth>` (6) of them - see
   * render.ts.
   */
  hand: string[];
  /**
   * Board tiles a player may deploy a hand tile onto, from the puzzle's
   * `<deployZone><tile x="" y="" player=""/></deployZone>` block. `player`
   * defaults to 0 (the human side - every shipped puzzle only defines that
   * one); a `player="1"` tile is the opponent's deploy square, drawn but
   * not playable here. Empty when the puzzle has no deploy zone. render.ts
   * marks each empty one with the DeployZone01 chevron; game-controller.ts
   * lets a readied hand tile be placed on a human one.
   */
  deployZone: { x: number; y: number; player: number }[];
  script: PuzzleScript;
}

/**
 * One of gameboards.xml's boards, which a two-player match is played on:
 * the same `<board>` a puzzle file has, read by the same parser (see
 * data-loader.ts's loadGameBoards).
 */
export type GameBoard = Pick<
  PuzzleData,
  "boardArt" | "preplace" | "premiumTiles" | "deployZone"
>;

/**
 * One pack of challenges from challengesCategories.xml - the "Meet the
 * Dark Elves" / "Meet the Tribe" / ... divisions the challenge menu is
 * built out of. `puzzleIds` is the file's own ordering, which is not the
 * numeric filename order (the packs are sequenced by intended difficulty,
 * so e.g. "Meet the Dwarves" opens on challenge023, not challenge020).
 */
export interface ChallengeCategory {
  /** Slug for the menu URL, e.g. "meet-the-dark-elves" - see challenges.ts. */
  id: string;
  /** Raw `name` from the XML, which doubles as its Localizable.strings key. */
  name: string;
  /** Puzzle filenames, no extension, e.g. "challenge042". */
  puzzleIds: string[];
  /**
   * A bonus pack rather than one of the teach-you-a-team divisions - the
   * original sold these separately (they carry a storefront `SKU`), and the
   * menu gives them the main-menu button art instead of a PuzzleBar row.
   */
  bonus: boolean;
  /**
   * The tutorial series (tutorialsCategories.xml) rather than a pack of
   * challengesCategories.xml. A beaten tutorial's card offers the "Next
   * Tutorial" where a challenge's offers the "Next Challenge" - see
   * bootstrap.ts.
   */
  tutorial: boolean;
}
