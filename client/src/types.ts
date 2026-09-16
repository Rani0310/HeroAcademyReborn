// Puzzle-content types: the challenge-script DSL and per-faction info.
// Combat types (UnitStats, GameSettings, GridPos) live in @heroacademy/rules
// now - this file only has types with no equivalent there.

import type { BuffSpec, AttackSpec } from "@heroacademy/rules";

export interface CivInfo {
  name: string;
  id: number;
  actionsPerTurn: number;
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
export interface PowerupInfo {
  deployTarget: "deployZone" | "gameBoard" | "unit";
  deployRelation: "ally" | "enemy" | null;
  /** The `<BuffInfo>` to equip onto the target unit - gear/buff only, null for a "power". */
  buff: BuffSpec | null;
  power: number;
  aoeRadius: number;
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
   * "equip" clink/thud, or (for a power dropped on open board) a cast
   * whoosh. Every gear entity across every civ defines one; it's what
   * actually makes weapon/armor/trinket/scroll equips make noise for
   * non-TF2 units, which mostly have no `PlaySound` tag of their own
   * inside their Puppet's UpgradeWeapon/UpgradeArmor/UpgradeTrinket/
   * UpgradeScroll clips (TF2's puppets happen to carry one directly, which
   * is why those equips already sounded right before this field was read
   * at all - see game-controller.ts's #equip()). null only if the entity
   * has no `<DeploySound>` of its own (none seen so far, but not read yet
   * for a plain unit's own dock tile - a separate `<DeploySound>` for
   * placing the unit itself, still unwired).
   */
  deploySound: string | null;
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
  /** vertical offset from the unit's anchor, puppet-space (+Y up). */
  offsetY: number;
}

/** One `<preplace>` entry from a puzzle XML file: a unit placed on the board before the player does anything. */
export interface PreplacedUnit {
  /** unit type, looked up in the UnitStats database */
  name: string;
  x: number;
  y: number;
  player: number;
  /** 1.0 = full health */
  healthFraction: number;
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
  premiumTiles: { type: string; x: number; y: number }[];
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
