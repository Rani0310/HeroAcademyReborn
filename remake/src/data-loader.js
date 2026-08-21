// @ts-check
import {
  fetchXML, children, childText, childInt, childFloat, hasChild,
  attrInt, attrFloat, attrsOf, requiredAttr, requiredChild,
} from "./xml-utils.js";

/** @typedef {import('./types.js').UnitStats} UnitStats */
/** @typedef {import('./types.js').CivInfo} CivInfo */
/** @typedef {import('./types.js').GameSettings} GameSettings */
/** @typedef {import('./types.js').PuzzleData} PuzzleData */
/** @typedef {import('./types.js').PuzzleScript} PuzzleScript */
/** @typedef {import('./types.js').ScriptNode} ScriptNode */

/**
 * Loads database.xml: every unit/item type's base stats, keyed by name
 * (e.g. "knight", "wraith"). Field meanings are documented in
 * re/README.md ("Combat/targeting system") - this loader just reads
 * them, it doesn't interpret them.
 * @param {string} url
 * @returns {Promise<Map<string, UnitStats>>}
 */
export async function loadDatabase(url) {
  const doc = await fetchXML(url);
  /** @type {Map<string, UnitStats>} */
  const byName = new Map();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const name = requiredAttr(entityEl, "name");
    byName.set(name, {
      name,
      type: childText(entityEl, "Type") ?? "unit",
      cls: childText(entityEl, "Class") ?? "",
      hitpoints: childInt(entityEl, "Hitpoints", 0),
      defense: childInt(entityEl, "Defense", 0),
      resist: childInt(entityEl, "Resist", 0),
      power: childInt(entityEl, "Power", 0),
      moveRange: childInt(entityEl, "MoveRange", 0),
      minRange: childInt(entityEl, "MinRange", 1),
      maxRange: childInt(entityEl, "MaxRange", 1),
      aoeRadius: childInt(entityEl, "AOERadius", 0),
      roleBonus: childFloat(entityEl, "RoleBonus", 1.0),
      damageType: childText(entityEl, "DamageType") ?? "physical",
      actionCost: childInt(entityEl, "ActionCost", 1),
      canHeal: hasChild(entityEl, "CanHeal"),
      canRevive: hasChild(entityEl, "CanRevive"),
      diesOnKnockOut: hasChild(entityEl, "DiesOnKnockOut"),
    });
  }
  return byName;
}

/**
 * Loads civs.xml: per-faction info, keyed by name (e.g. "humans").
 * @param {string} url
 * @returns {Promise<Map<string, CivInfo>>}
 */
export async function loadCivs(url) {
  const doc = await fetchXML(url);
  /** @type {Map<string, CivInfo>} */
  const byName = new Map();

  for (const civEl of children(doc.documentElement, "civ")) {
    const name = requiredAttr(civEl, "name");
    byName.set(name, {
      name,
      id: attrInt(civEl, "ID", 0),
      actionsPerTurn: childInt(civEl, "actionsPerTurn", 5),
    });
  }
  return byName;
}

/**
 * Loads settings.xml: board size, AP economy, action costs.
 * @param {string} url
 * @returns {Promise<GameSettings>}
 */
export async function loadSettings(url) {
  const doc = await fetchXML(url);
  const root = doc.documentElement;

  /** @type {Object<string, number>} */
  const actionCosts = {};
  for (const costEl of children(root, "defaultActionCost")) {
    actionCosts[requiredAttr(costEl, "type")] = parseInt(costEl.textContent.trim(), 10);
  }

  return {
    boardWidth: childInt(root, "boardWidth", 9),
    boardHeight: childInt(root, "boardHeight", 5),
    actionPointsPerTurn: childInt(root, "actionPointsPerTurn", 5),
    actionCosts,
    knockoutDeathThreshold: childInt(root, "knockoutDeathThreshold", 1),
  };
}

/**
 * Loads a challenge/puzzle XML file: the board setup (preplaced units,
 * premium tiles) and the trigger/result script. The DSL vocabulary and
 * how it maps onto the original C++ Puzzle*Trigger/Puzzle*Result
 * classes is documented in re/README.md.
 * @param {string} url
 * @returns {Promise<PuzzleData>}
 */
export async function loadPuzzle(url) {
  const doc = await fetchXML(url);
  const root = doc.documentElement;
  const boardEl = requiredChild(root, "board");

  const preplace = children(boardEl, "preplace").map((el) => ({
    name: requiredAttr(el, "name"),
    x: attrInt(el, "x"),
    y: attrInt(el, "y"),
    player: attrInt(el, "player"),
    healthFraction: attrFloat(el, "healthFraction", 1.0),
  }));

  const premiumTilesEl = boardEl.querySelector(":scope > premiumTiles") ?? boardEl;
  const premiumTiles = children(premiumTilesEl, "premiumTile").map((el) => ({
    type: requiredAttr(el, "type"),
    x: attrInt(el, "x"),
    y: attrInt(el, "y"),
  }));

  return {
    includeTeams: children(root, "includeTeam").map((el) => el.textContent.trim()),
    preplace,
    premiumTiles,
    script: parseScript(requiredChild(root, "script")),
  };
}

/**
 * A "script" has one `onStart` body, zero or more `onNamedTag` handlers,
 * and zero or more named `<section>` blocks that get activated later via
 * a `setSection` result (see puzzle-engine.js).
 * @param {Element} scriptEl
 * @returns {PuzzleScript}
 */
function parseScript(scriptEl) {
  /** @type {PuzzleScript} */
  const script = { onStart: [] };

  for (const el of Array.from(scriptEl.children)) {
    if (el.tagName === "onStart") {
      script.onStart = parseNodeList(el);
    } else if (el.tagName === "onNamedTag") {
      script.namedTagHandlers ??= [];
      script.namedTagHandlers.push({ tagName: requiredAttr(el, "tagName"), body: parseNodeList(el) });
    } else if (el.tagName === "section") {
      script.sections ??= {};
      script.sections[requiredAttr(el, "name")] = parseNodeList(el);
    }
  }
  return script;
}

/**
 * Converts a list of XML child elements into ScriptNodes. Trigger
 * elements (onKO, onAPRemaining, onUndo, untilTag, ...) get their own
 * children recursively parsed into `.body`; plain result elements
 * (showDialog, sendTag, victory, ...) are leaves.
 * @param {Element} parentEl
 * @returns {ScriptNode[]}
 */
function parseNodeList(parentEl) {
  return Array.from(parentEl.children).map((el) => ({
    tag: el.tagName,
    attrs: attrsOf(el),
    text: el.textContent.trim(),
    // Recurse for anything that has element children of its own (triggers);
    // leaf result nodes like <sendTag/> or <victory/> just get an empty body.
    body: el.children.length > 0 ? parseNodeList(el) : [],
  }));
}
