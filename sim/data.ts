// Loads the original game's data files into the shapes @heroacademy/rules
// expects. Mirrors client/src/data-loader.ts's field choices - see
// re/README.md for what each stat means.

import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  UnitStats,
  AttackSpec,
  ChainSpec,
  GameSettings,
  BuffSpec,
  BuffEffect,
  BuffConsume,
  StatKey,
} from "@heroacademy/rules";
import {
  readXML,
  kids,
  kid,
  childText,
  childInt,
  childFloat,
  hasChild,
  attrInt,
  attrFloat,
  reqAttr,
} from "./xml.ts";

export interface PuzzleBoard {
  file: string;
  includeTeams: string[];
  preplace: {
    name: string;
    x: number;
    y: number;
    player: number;
    healthFraction: number;
  }[];
  premiumTiles: { type: string; x: number; y: number }[];
}

export async function loadSettings(dataDir: string): Promise<GameSettings> {
  const root = await readXML(join(dataDir, "settings.xml"));

  const actionCosts: Record<string, number> = {};
  for (const el of kids(root, "defaultActionCost")) {
    actionCosts[reqAttr(el, "type")] = parseInt(el.textContent!.trim(), 10);
  }

  const premiumTileAmounts: Record<string, number> = {};
  for (const el of kids(root, "premiumTile")) {
    const type = el.getAttribute("type");
    if (type)
      premiumTileAmounts[type.toLowerCase()] = childInt(el, "amount", 0);
  }

  return {
    boardWidth: childInt(root, "boardWidth", 9),
    boardHeight: childInt(root, "boardHeight", 5),
    actionPointsPerTurn: childInt(root, "actionPointsPerTurn", 5),
    actionCosts,
    knockoutDeathThreshold: childInt(root, "knockoutDeathThreshold", 1),
    premiumTileAmounts,
  };
}

const STAT_BY_TARGET: Record<string, StatKey> = {
  Power: "power",
  Defense: "defense",
  Resist: "resist",
};

function parseBuffEffects(infoEl: Element): BuffEffect[] {
  const out: BuffEffect[] = [];
  for (const el of kids(infoEl, "Effect")) {
    const type = el.getAttribute("type");
    const value = parseFloat((el.textContent ?? "").trim()) || 0;
    if (type === "barrier") {
      out.push({ kind: "barrier", value });
    } else if (type === "modifyStat") {
      const stat = STAT_BY_TARGET[el.getAttribute("target") ?? ""];
      const rel = el.getAttribute("relativity");
      const mode =
        rel === "absolute" ? "add" : rel === "multiply" ? "multiply" : null;
      if (stat && mode) out.push({ kind: "modifyStat", stat, mode, value });
    }
  }
  return out;
}

function parseConsume(raw: string | null): BuffConsume {
  switch (raw) {
    case "Triggered":
      return "triggered";
    case "PowerUsingAction":
      return "onPowerAction";
    case "Damaged":
      return "onDamaged";
    case "DamagedPhysical":
      return "onDamagedPhysical";
    default:
      return "never";
  }
}

export async function loadBuffs(
  dataDir: string,
): Promise<Map<string, BuffSpec>> {
  const root = await readXML(join(dataDir, "database.xml"));
  const byName = new Map<string, BuffSpec>();
  for (const el of kids(root, "entity")) {
    if (childText(el, "Type") !== "buff") continue;
    const name = reqAttr(el, "name");
    const info = kid(el, "BuffInfo");
    byName.set(name, {
      name,
      aura: info ? (childText(info, "Aura") ?? "") : "",
      effects: info ? parseBuffEffects(info) : [],
      consume: parseConsume(info && childText(info, "ConsumeType")),
    });
  }
  return byName;
}

function parseAttackSpec(
  entityEl: Element,
  buffs: Map<string, BuffSpec>,
): AttackSpec {
  const el = kid(entityEl, "AttackInfo");
  const flag = (n: string) => el?.getAttribute(n) === "true";
  const attachOnHit: BuffSpec[] = [];
  let chain: ChainSpec | null = null;
  if (el) {
    for (const p of kids(el, "AttachProto")) {
      const spec = buffs.get((p.textContent ?? "").trim());
      if (spec) attachOnHit.push(spec);
    }
    const jumps = attrInt(el, "chainJumps", 0);
    if (jumps > 0) {
      chain = {
        radius: attrInt(el, "chainRadius", 1),
        jumps,
        falloff: attrFloat(el, "chainFalloff", 1),
      };
    }
  }
  return {
    knockback: el ? attrInt(el, "knockback", 0) : 0,
    leechPct: el ? attrFloat(el, "leechPercentage", 0) : 0,
    radialKnockback: flag("radialKnockback"),
    aoeDamageConservation: el ? attrFloat(el, "AOEDamageConservation", 0) : 0,
    aoeUsesGridDistance: flag("AOEUsesGridDistance"),
    aoeFriendlyFire: flag("AOEFriendlyFire"),
    attachOnHit,
    chain,
  };
}

export async function loadDatabase(
  dataDir: string,
  buffs: Map<string, BuffSpec>,
): Promise<Map<string, UnitStats>> {
  const root = await readXML(join(dataDir, "database.xml"));
  const byName = new Map<string, UnitStats>();
  for (const el of kids(root, "entity")) {
    const name = reqAttr(el, "name");
    byName.set(name, {
      name,
      type: childText(el, "Type") ?? "unit",
      cls: childText(el, "Class") ?? "",
      hitpoints: childInt(el, "Hitpoints", 0),
      defense: childInt(el, "Defense", 0),
      resist: childInt(el, "Resist", 0),
      power: childInt(el, "Power", 0),
      moveRange: childInt(el, "MoveRange", 0),
      minRange: childInt(el, "MinRange", 1),
      maxRange: childInt(el, "MaxRange", 1),
      aoeRadius: childInt(el, "AOERadius", 0),
      roleBonus: childFloat(el, "RoleBonus", 1.0),
      damageType: childText(el, "DamageType") ?? "physical",
      attack: parseAttackSpec(el, buffs),
      actionCost: childInt(el, "ActionCost", 1),
      canHeal: hasChild(el, "CanHeal"),
      canRevive: hasChild(el, "CanRevive"),
      diesOnKnockOut: hasChild(el, "DiesOnKnockOut"),
    });
  }
  return byName;
}

export async function loadPuzzleBoard(path: string): Promise<PuzzleBoard> {
  const root = await readXML(path);
  const boardEl = kid(root, "board");
  if (!boardEl) throw new Error(`${path}: no <board>`);

  const preplace = kids(boardEl, "preplace").map((el) => ({
    name: reqAttr(el, "name"),
    x: attrInt(el, "x"),
    y: attrInt(el, "y"),
    player: attrInt(el, "player"),
    healthFraction: attrFloat(el, "healthFraction", 1.0),
  }));

  const ptEl = kid(boardEl, "premiumTiles") ?? boardEl;
  const premiumTiles = kids(ptEl, "premiumTile").map((el) => ({
    type: reqAttr(el, "type"),
    x: attrInt(el, "x"),
    y: attrInt(el, "y"),
  }));

  return {
    file: path,
    includeTeams: kids(root, "includeTeam").map((el) =>
      (el.textContent ?? "").trim(),
    ),
    preplace,
    premiumTiles,
  };
}

/**
 * The `challengeNNN.xml` scenario files under `dir`, sorted. The other
 * XML in that folder (challengesCategories.xml, a UI manifest) isn't a
 * board.
 */
export async function listPuzzles(dir: string): Promise<string[]> {
  const names = await readdir(dir);
  return names
    .filter((n) => /^challenge.*\.xml$/i.test(n))
    .sort()
    .map((n) => join(dir, n));
}
