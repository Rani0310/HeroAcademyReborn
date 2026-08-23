// Puzzle-content types: the challenge-script DSL and per-faction info.
// Combat types (UnitStats, GameSettings, GridPos) live in @heroacademy/rules
// now - this file only has types with no equivalent there.

export interface CivInfo {
  name: string;
  id: number;
  actionsPerTurn: number;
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

/** A fully parsed puzzle/challenge XML file. */
export interface PuzzleData {
  includeTeams: string[];
  preplace: PreplacedUnit[];
  premiumTiles: { type: string; x: number; y: number }[];
  script: PuzzleScript;
}
