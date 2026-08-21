// @ts-check
// Shared JSDoc type definitions, imported by other files like:
//   /** @typedef {import('./types.js').UnitStats} UnitStats */
// This file has no runtime code - it only exists so editors (VSCode etc.)
// can type-check the rest of the project without needing a TypeScript
// build step. See remake/README.md for why this project uses `@ts-check`
// comments instead of actual .ts files.

/**
 * One `<entity>` block from database.xml - the stats a unit type has
 * before any per-instance state (current HP, position) is applied.
 * @typedef {Object} UnitStats
 * @property {string} name
 * @property {string} type
 * @property {string} cls
 * @property {number} hitpoints
 * @property {number} defense
 * @property {number} resist
 * @property {number} power
 * @property {number} moveRange
 * @property {number} minRange
 * @property {number} maxRange
 * @property {number} aoeRadius
 * @property {number} roleBonus
 * @property {string} damageType
 * @property {number} actionCost
 * @property {boolean} canHeal
 * @property {boolean} canRevive
 * @property {boolean} diesOnKnockOut
 */

/**
 * @typedef {Object} CivInfo
 * @property {string} name
 * @property {number} id
 * @property {number} actionsPerTurn
 */

/**
 * @typedef {Object} GameSettings
 * @property {number} boardWidth
 * @property {number} boardHeight
 * @property {number} actionPointsPerTurn
 * @property {Object<string, number>} actionCosts keyed by action type, e.g. actionCosts.Move
 * @property {number} knockoutDeathThreshold
 */

/** A grid coordinate. Used both for board tiles and as a lightweight (x,y) pair elsewhere. */
/**
 * @typedef {Object} GridPos
 * @property {number} x
 * @property {number} y
 */

/**
 * One `<preplace>` entry from a puzzle XML file: a unit placed on the
 * board before the player does anything.
 * @typedef {Object} PreplacedUnit
 * @property {string} name unit type, looked up in the UnitStats database
 * @property {number} x
 * @property {number} y
 * @property {number} player
 * @property {number} healthFraction 1.0 = full health
 */

/**
 * A single result/action node from the puzzle script DSL, e.g.
 * `<showDialog name="welcome" closeTag="OK1">Challenge_Goal_TeamKill</showDialog>`
 * becomes `{tag: "showDialog", attrs: {name: "welcome", closeTag: "OK1"}, text: "Challenge_Goal_TeamKill", body: []}`.
 * `body` holds any nested XML elements (e.g. `onKO`'s `<sendTag/>`/`<victory/>`);
 * it's an empty array, never missing, for leaf nodes.
 * @typedef {Object} ScriptNode
 * @property {string} tag
 * @property {Object<string, string>} attrs
 * @property {string} text
 * @property {ScriptNode[]} body
 */

/**
 * One named `<onNamedTag tagName="...">` handler from the script.
 * @typedef {Object} NamedTagHandler
 * @property {string} tagName
 * @property {ScriptNode[]} body
 */

/**
 * The parsed `<script>` block of a puzzle.
 * @typedef {Object} PuzzleScript
 * @property {ScriptNode[]} onStart
 * @property {NamedTagHandler[]} [namedTagHandlers]
 * @property {Object<string, ScriptNode[]>} [sections] keyed by section name
 */

/**
 * A fully parsed puzzle/challenge XML file.
 * @typedef {Object} PuzzleData
 * @property {string[]} includeTeams
 * @property {PreplacedUnit[]} preplace
 * @property {{type: string, x: number, y: number}[]} premiumTiles
 * @property {PuzzleScript} script
 */

/** One unit's saved state, as captured for undo. @typedef {Object} UnitSnapshot
 * @property {number} id
 * @property {number} x
 * @property {number} y
 * @property {number} hp
 * @property {boolean} knockedOut
 */

/** A full game-state snapshot, as captured for undo. @typedef {Object} HistorySnapshot
 * @property {number} ap
 * @property {number} koCount
 * @property {UnitSnapshot[]} units
 */

// This file only declares JSDoc types (no runtime values), so the empty
// export below is what makes TypeScript/VSCode treat it as a real module -
// without it, `import('./types.js').Foo` in other files can't resolve.
export {};
