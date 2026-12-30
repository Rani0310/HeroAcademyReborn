import type {
  UnitStats,
  BonusRange,
  PremiumTile,
  AttackSpec,
  ChainSpec,
  HealSpec,
  OngoingSpec,
  AllyAbilitySpec,
  RaiseDeadSpec,
  GameSettings,
  BuffSpec,
  BuffEffect,
  BuffConsume,
  BuffStatKey,
  SproutSpec,
} from "@heroacademy/rules";
import {
  fetchXML,
  children,
  text,
  childText,
  childInt,
  childFloat,
  hasChild,
  ownText,
  attrInt,
  attrFloat,
  attrBool,
  attrsOf,
  requiredAttr,
  requiredChild,
} from "./xml-utils.js";
import type {
  AuraInfo,
  BoardArt,
  ChallengeCategory,
  CivInfo,
  GameBoard,
  PowerupInfo,
  PremiumTileInfo,
  ProjectileSpec,
  PuzzleData,
  PuzzleScript,
  ScriptNode,
  UnitSounds,
  HelperIcon,
} from "./types.js";

/** The buff a `<Bloodrage>` unit gets when the other side stomps a teammate's body - see rules' UnitStats.bloodrage. */
const BLOODRAGE_BUFF = "bloodrageBuff";

/**
 * Loads database.xml: every unit/item type's base stats, keyed by name
 * (e.g. "knight", "wraith"). Field meanings are documented in
 * re/README.md ("Combat/targeting system") - this loader just reads
 * them, it doesn't interpret them.
 */
export async function loadDatabase(
  url: string,
  buffs: Map<string, BuffSpec>,
): Promise<Map<string, UnitStats>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, UnitStats>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const name = requiredAttr(entityEl, "name");
    byName.set(name, {
      name,
      type: childText(entityEl, "Type") ?? "unit",
      cls: childText(entityEl, "Class") ?? "",
      portrait: childText(entityEl, "Portrait") ?? "",
      largePortrait: childText(entityEl, "LargePortrait") ?? "",
      hitpoints: childInt(entityEl, "Hitpoints", 0),
      defense: childInt(entityEl, "Defense", 0),
      resist: childInt(entityEl, "Resist", 0),
      power: childInt(entityEl, "Power", 0),
      moveRange: childInt(entityEl, "MoveRange", 0),
      minRange: childInt(entityEl, "MinRange", 1),
      maxRange: childInt(entityEl, "MaxRange", 1),
      aoeRadius: childInt(entityEl, "AOERadius", 0),
      bonusRange: parseBonusRange(entityEl),
      autoStomp: hasChild(entityEl, "AutoStomp"),
      vaporize: hasChild(entityEl, "Vaporize"),
      roleBonus: childFloat(entityEl, "RoleBonus", 1.0),
      premiumBonus: childFloat(entityEl, "PremiumBonus", 1.0),
      bigAttackMultiplierThreshold: childFloat(
        entityEl,
        "BigAttackMultiplierThreshold",
        2.5,
      ),
      maxCharge: childInt(entityEl, "MaxCharge", 0),
      deployCost: childInt(entityEl, "DeployCost", 1),
      damageType: childText(entityEl, "DamageType") ?? "physical",
      attack: parseAttackSpec(entityEl, buffs),
      actionCost: childInt(entityEl, "ActionCost", 1),
      heal: parseHealSpec(entityEl, buffs),
      allyAbility: parseAllyAbility(entityEl),
      diesOnKnockOut: hasChild(entityEl, "DiesOnKnockOut"),
      apForStomp: hasChild(entityEl, "APForStomp"),
      soulLeech: hasChild(entityEl, "SoulLeech"),
      // Filled in below, once every entity it could name is in.
      raiseDead: null,
      deploysOntoBodies:
        childText(entityEl, "DeployToEntityState") === "KnockedOut",
      deploysOnBoard: childText(entityEl, "DeployInfo") === "GameBoard",
      canBeDeployedTo: hasChild(entityEl, "CanBeDeployedTo"),
      untargettableAtRangeIfAlive:
        entityEl.querySelector(
          ':scope > BuffInfo > Effect[type="untargettableAtRangeIfAlive"]',
        ) !== null,
      canTargetStealthedUnits: hasChild(entityEl, "CanTargetStealthedUnits"),
      cantTeleportWith: hasChild(entityEl, "CantTeleportWith"),
      inanimate: hasChild(entityEl, "Inanimate"),
      victoryUnit: hasChild(entityEl, "VictoryUnit"),
      keepsPlayerInGame: hasChild(entityEl, "KeepsPlayerInGame"),
      notSelectable: hasChild(entityEl, "NotSelectable"),
      selectableOnlyOnTileRack: hasChild(entityEl, "SelectableOnlyOnTileRack"),
      notEquippable: hasChild(entityEl, "NotEquippable"),
      notKnockbackable: hasChild(entityEl, "NotKnockbackable"),
      notHealable: hasChild(entityEl, "NotHealable"),
      autoKnockback: hasChild(entityEl, "AutoKnockback"),
      aura: parseUnitAura(entityEl, name),
      // The original looks the buff up by this literal name (0x51f214).
      bloodrage: hasChild(entityEl, "Bloodrage")
        ? (buffs.get(BLOODRAGE_BUFF) ?? null)
        : null,
      ignoresEquipClassRestrictions: hasChild(
        entityEl,
        "IgnoresEquipClassRestrictions",
      ),
      canDualWield: hasChild(entityEl, "CanDualWield"),
      ongoing: parseOngoing(entityEl),
      comboCapable: hasChild(entityEl, "ComboCapable"),
      autoAttach: parseAutoAttach(entityEl, buffs),
      resonance: resonanceOf(entityEl),
      // Filled in below too.
      sprouts: null,
      regrowth: childInt(entityEl, "Regrowth", 0),
      deploysOntoType: childText(entityEl, "DeployOnto"),
      glint: buffs.get(childText(entityEl, "Glint") ?? "") ?? null,
      hatches: null,
      deploysNear: parseDeployNear(entityEl),
    });
  }
  for (const entityEl of children(doc.documentElement, "entity")) {
    const name = requiredAttr(entityEl, "name");
    byName.get(name)!.sprouts = sproutSpec(entityEl, byName);
    byName.get(name)!.hatches = sproutSpec(entityEl, byName, "Hatches");
    // A buff's, `<Sprouts>` in its `<BuffInfo>`: loadBuffs had no units to
    // look it up in.
    const info = entityEl.querySelector(":scope > BuffInfo");
    const buff = buffs.get(name);
    if (info && buff) buff.sprouts = sproutSpec(info, byName);
    const raiseEl = entityEl.querySelector(":scope > RaiseDead");
    if (!raiseEl) continue;
    const stats = byName.get(requiredAttr(entityEl, "name"))!;
    stats.raiseDead = raiseDeadSpec(raiseEl, byName);
  }
  return byName;
}

/** A `<DeployNear range="n">type</DeployNear>` (rules' UnitStats.deploysNear), or null without one. */
function parseDeployNear(entityEl: Element): UnitStats["deploysNear"] {
  const el = entityEl.querySelector(":scope > DeployNear");
  return el && { typeName: text(el), range: attrInt(el, "range", 1) };
}

/** The type a `<Sprouts>` in `el` names, with its stats - what grows from a body (rules' SproutSpec) - or null without one. With `tag`, the same of a `<Hatches>`: what comes up through a drum (rules' HatchSpec). */
function sproutSpec(
  el: Element,
  byName: Map<string, UnitStats>,
  tag = "Sprouts",
): SproutSpec | null {
  const typeName = childText(el, tag);
  const stats = byName.get(typeName ?? "");
  return typeName && stats ? { typeName, stats } : null;
}

/** The `strength` of an entity's `<Resonance>`, 1 when the tag leaves it out, or 0 without the tag (see rules' UnitStats.resonance). */
function resonanceOf(entityEl: Element): number {
  const el = entityEl.querySelector(":scope > Resonance");
  return el ? attrInt(el, "strength", 1) : 0;
}

/**
 * An entity's `<BonusRange>` box (see rules' UnitStats.bonusRange), all 0
 * without one. The parser reads `XMin`, `XMax`, `YMin` and `YMax`, then
 * `X` - setting XMin to -X and XMax to X - and `Y` the same way, so either
 * short form wins over the long one it overlaps (0x48ff6b-0x490025). The
 * train hazard's `Y="2"` is -2..2 rows; the TF2 sniper's `X="7"`, -7..7
 * columns.
 */
function parseBonusRange(entityEl: Element): BonusRange {
  const el = entityEl.querySelector(":scope > BonusRange");
  if (!el) return { xMin: 0, xMax: 0, yMin: 0, yMax: 0 };
  const box = {
    xMin: attrInt(el, "XMin"),
    xMax: attrInt(el, "XMax"),
    yMin: attrInt(el, "YMin"),
    yMax: attrInt(el, "YMax"),
  };
  // Negated as the ints they are: X="0" is 0..0, never -0.
  if (el.hasAttribute("X")) {
    box.xMax = attrInt(el, "X");
    box.xMin = -box.xMax | 0;
  }
  if (el.hasAttribute("Y")) {
    box.yMax = attrInt(el, "Y");
    box.yMin = -box.yMax | 0;
  }
  return box;
}

/** The buff an `<AutoAttach attachProto="...">` gives its unit at its own turn's end (see rules' UnitStats.autoAttach), or null without one. */
function parseAutoAttach(
  entityEl: Element,
  buffs: Map<string, BuffSpec>,
): BuffSpec | null {
  const el = entityEl.querySelector(
    ':scope > AutoAttach[endOfMyTurn="true"][attachProto]',
  );
  return el ? (buffs.get(el.getAttribute("attachProto")!) ?? null) : null;
}

/**
 * A `<RaiseDead>`: the type its text names (the necromancer's phantom),
 * or the body's own with `PreserveTargetType="true"`, which wins over a
 * name as it does in the original (FUN_004460d0 at 0x44662d). The loader
 * (0x48f7d7) stores the name as a type index, -1 for none; with no type
 * and no `PreserveTargetType`, the unit raises nothing and can't aim at a
 * body for it, so that's null.
 */
function raiseDeadSpec(
  el: Element,
  byName: Map<string, UnitStats>,
): RaiseDeadSpec | null {
  if (el.getAttribute("PreserveTargetType") === "true") return { raises: null };
  const typeName = text(el);
  const stats = byName.get(typeName);
  return stats ? { raises: { typeName, stats } } : null;
}

/**
 * Loads every `<Type>unit</Type>` entity's `<SelectSound>`/`<PickUpSound>`/
 * `<DeploySound>` from database.xml, keyed by name - see `UnitSounds`. Kept
 * separate from `loadDatabase` (which reads everything else into
 * `UnitStats`) for the same "art stays out of rules" reasoning as
 * `loadPuppetPaths`. Missing `<Type>` defaults to "unit", same fallback
 * `loadDatabase` uses, so this covers exactly the entities that ever
 * actually become a `createUnit()` call in game-controller.ts's #deploy().
 */
export async function loadUnitSounds(
  url: string,
): Promise<Map<string, UnitSounds>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, UnitSounds>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    if ((childText(entityEl, "Type") ?? "unit") !== "unit") continue;
    const name = requiredAttr(entityEl, "name");
    byName.set(name, {
      selectSound: childText(entityEl, "SelectSound"),
      pickUpSound: childText(entityEl, "PickUpSound"),
      deploySound: childText(entityEl, "DeploySound"),
    });
  }
  return byName;
}

/**
 * Loads the `<Type>buff</Type>` and `<Type>gear</Type>` entities from
 * database.xml into a name->spec map - everything a unit can be made to
 * carry - ready for `loadDatabase` to resolve `<AttachProto>` and
 * `AttachHealProto` references against. Gear is in it for the TF2
 * engineer, whose `AttachHealProto` names one (`tf2-gun`): the original
 * looks a proto up by name whatever its type (FUN_0043a9b0, from the stat
 * loader at 0x48fc70). `<BuffInfo><Effect>` types the rules engine can't
 * model yet (heal, redirect, physicalEvasion, SuperCombo, ...) and stat
 * targets other than Power/Defense/Resist are dropped; the entity is
 * still kept for whatever effects remain.
 */
export async function loadBuffs(url: string): Promise<Map<string, BuffSpec>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, BuffSpec>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const type = childText(entityEl, "Type");
    if (type !== "buff" && type !== "gear") continue;
    const name = requiredAttr(entityEl, "name");
    byName.set(name, parseBuffSpec(entityEl, name));
  }
  return byName;
}

/** The `<BuffInfo>` half of a `buff`/`gear` entity, for `loadBuffs` - whose one of each `loadPowerups` gives its dock items too. */
function parseBuffSpec(entityEl: Element, name: string): BuffSpec {
  const info = entityEl.querySelector(":scope > BuffInfo");
  return {
    name,
    aura: info ? (childText(info, "Aura") ?? "") : "",
    effects: info ? parseBuffEffects(info) : [],
    consume: parseConsume(info && childText(info, "ConsumeType")),
    consumesAllOthers: info ? hasChild(info, "ConsumesAllOthers") : false,
    unequipWithOngoingEnd: info
      ? hasChild(info, "UnequipWithOngoingEnd")
      : false,
    onePerCasterPerUnit: info ? hasChild(info, "OnePerCasterPerUnit") : false,
    onePerCaster: info ? hasChild(info, "OnePerCaster") : false,
    diesWithCaster: info ? hasChild(info, "DiesWithCaster") : false,
    overrideEquippable: hasChild(entityEl, "OverrideEquippableFlag"),
    // Filled in by loadDatabase, once every unit is in.
    sprouts: null,
    commands: info ? hasChild(info, "Commands") : false,
    hides:
      info?.querySelector(
        ':scope > Effect[type="untargettableAtRangeIfAlive"]',
      ) != null,
  };
}

/**
 * A unit's own `<BuffInfo Range="n">` - its aura (the paladin's Defiance):
 * the same buff fields an item's has, plus how far it reaches (`Range`,
 * 0 when left out, as the original's BuffInfo starts - 0x48fb43), and
 * whether the unit gets it too (`IncludesSelf`, the remake's own). Null for
 * an entity without one.
 */
function parseUnitAura(entityEl: Element, name: string): UnitStats["aura"] {
  const info = entityEl.querySelector(":scope > BuffInfo");
  if (!info) return null;
  return {
    spec: parseBuffSpec(entityEl, name),
    range: attrInt(info, "Range", 0),
    includesSelf: attrBool(info, "IncludesSelf", false),
  };
}

const STAT_BY_TARGET: Record<string, BuffStatKey> = {
  Power: "power",
  Defense: "defense",
  Resist: "resist",
  MaxHitpoints: "maxHitpoints",
  MoveRange: "moveRange",
  Spikes: "spikes",
  UnmodifiedPower: "unmodifiedPower",
  AttackRange: "attackRange",
  RangedSpikes: "rangedSpikes",
  Regrowth: "regrowth",
};

/** An `<Effect>`'s `relativity`: how it bends its stat. */
const MODE_BY_RELATIVITY: Record<
  string,
  Extract<BuffEffect, { kind: "modifyStat" }>["mode"]
> = {
  absolute: "add",
  multiply: "multiply",
  decreaseTo: "decreaseTo",
};

function parseBuffEffects(infoEl: Element): BuffEffect[] {
  const out: BuffEffect[] = [];
  for (const el of children(infoEl, "Effect")) {
    const type = el.getAttribute("type");
    if (type === "barrier") {
      out.push({
        kind: "barrier",
        value: parseFloat(text(el)) || 0,
      });
      continue;
    }
    if (type === "Combo") {
      out.push({ kind: "combo" });
      continue;
    }
    if (type === "SuperCombo") {
      out.push({ kind: "superCombo" });
      continue;
    }
    if (type === "modifyStat") {
      const stat = STAT_BY_TARGET[el.getAttribute("target") ?? ""];
      const mode = MODE_BY_RELATIVITY[el.getAttribute("relativity") ?? ""];
      if (stat && mode) {
        out.push({
          kind: "modifyStat",
          stat,
          mode,
          value: parseFloat(text(el)) || 0,
        });
      }
    }
  }
  return out;
}

function parseConsume(raw: string | null | undefined): BuffConsume {
  switch (raw) {
    case "Triggered":
      return "triggered";
    case "PowerUsingAction":
      return "onPowerAction";
    case "Damaged":
      return "onDamaged";
    case "DamagedPhysical":
      return "onDamagedPhysical";
    case "EndOfTurn":
      return "endOfTurn";
    case "Attack":
      return "onAttack";
    case "Move":
      return "onMove";
    case "ActionOrMoveOrDamage":
      return "onActionMoveOrDamage";
    default:
      return "never";
  }
}

/**
 * Reads an entity's healing ability from `<CanHeal>` / `<CanRevive>` /
 * `<HealRangeMultiplier>`, or null when it has neither tag. `AttachHealProto`
 * resolves against `buffs` like `<AttachProto>` does - gear included, the
 * TF2 engineer's "tf2-gun" (see loadBuffs) - and a name that isn't there
 * is dropped.
 */
function parseHealSpec(
  entityEl: Element,
  buffs: Map<string, BuffSpec>,
): HealSpec | null {
  const healEl = entityEl.querySelector(":scope > CanHeal");
  const reviveEl = entityEl.querySelector(":scope > CanRevive");
  if (!healEl && !reviveEl) return null;

  const attachOnHeal: BuffSpec[] = [];
  const proto = healEl?.getAttribute("AttachHealProto");
  const spec = proto ? buffs.get(proto) : undefined;
  if (spec) attachOnHeal.push(spec);

  return {
    reviveFraction: reviveEl ? attrFloat(reviveEl, "hpMultiplier", 1) : 0,
    bindingHeal: healEl ? attrFloat(healEl, "bindingHeal", 0) : 0,
    rangeMultiplier: childFloat(entityEl, "HealRangeMultiplier", 1),
    allowFullHealthTarget:
      healEl?.getAttribute("AllowFullHealthTarget") === "true",
    allowCrystalHealing: healEl
      ? attrBool(healEl, "allowCrystalHealing", false)
      : false,
    attachOnHeal,
    linkedFullHealthAttach:
      buffs.get(healEl?.getAttribute("LinkedFullHealthAttachProtoID") ?? "") ??
      null,
    allowFullHealthLinkedTarget: healEl
      ? attrBool(healEl, "AllowFullHealthLinkedTarget", true)
      : true,
  };
}

/**
 * An entity's `<Ongoing>` (only the TF2 medic has one), or null - see
 * OngoingSpec. What it leaves out starts as a type does (0x48eb26-0x48eb33):
 * no Heal, Range 0, StopOnMove, StopOnAttack and StopOnDamage on,
 * DontStopOnLinkTarget off.
 */
function parseOngoing(entityEl: Element): OngoingSpec | null {
  const el = entityEl.querySelector(":scope > Ongoing");
  if (!el) return null;
  return {
    heal: attrBool(el, "Heal", false),
    range: attrInt(el, "Range", 0),
    stopOnMove: attrBool(el, "StopOnMove", true),
    stopOnAttack: attrBool(el, "StopOnAttack", true),
    stopOnDamage: attrBool(el, "StopOnDamage", true),
    dontStopOnLinkTarget: attrBool(el, "DontStopOnLinkTarget", false),
    linkArt: el.getAttribute("LinkArt") || null,
    linkArt2: el.getAttribute("LinkArt2") || null,
  };
}

/**
 * Reads an entity's `<AllyAbility>` (the ninja's
 * `<AllyAbility>TeleportSwap<SwapWithAlly/><RangeModifier>100...`), or null
 * when it has none. Its `<Cost>`/`<RequiredTargetState>` don't vary across
 * the shipped data and aren't read - see AllyAbilitySpec.
 */
function parseAllyAbility(entityEl: Element): AllyAbilitySpec | null {
  const el = entityEl.querySelector(":scope > AllyAbility");
  if (!el) return null;
  return {
    swapWithAlly: hasChild(el, "SwapWithAlly"),
    rangeModifier: childInt(el, "RangeModifier", 0),
    onlyType: childText(el, "OnlyType"),
  };
}

/**
 * Reads the ability-carrying attributes of an entity's `<AttackInfo>`
 * block. A missing block (or missing attribute) means the unit has none
 * of these - a plain melee attacker. Only the attributes the rules
 * engine's combat pipeline consumes so far are pulled out; the many
 * others stay in the XML until they're wired up.
 */
function parseAttackSpec(
  entityEl: Element,
  buffs: Map<string, BuffSpec>,
): AttackSpec {
  const el = entityEl.querySelector(":scope > AttackInfo");
  const flag = (name: string) => el?.getAttribute(name) === "true";
  const attachOnHit: BuffSpec[] = [];
  let chain: ChainSpec | null = null;
  if (el) {
    for (const protoEl of children(el, "AttachProto")) {
      const spec = buffs.get(text(protoEl));
      if (spec) attachOnHit.push(spec);
    }
    const jumps = attrInt(el, "chainJumps", 0);
    if (jumps > 0) {
      chain = {
        radius: attrInt(el, "chainRadius", 1),
        jumps,
        falloff: attrFloat(el, "chainFalloff", 1),
        healOnly: el.hasAttribute("chainHealOnly"),
        splitCount: attrInt(el, "chainSplitCount", 1),
      };
    }
  }
  return {
    knockback: el ? attrInt(el, "knockback", 0) : 0,
    // Set by the attribute's mere presence (0x48e3e5): rangedOnlyKnockback="".
    rangedOnlyKnockback: el?.hasAttribute("rangedOnlyKnockback") ?? false,
    leechPct: el ? attrFloat(el, "leechPercentage", 0) : 0,
    radialKnockback: flag("radialKnockback"),
    arcingKnockback: flag("arcingKnockback"),
    magnetRange: el ? attrInt(el, "MagnetRange", 0) : 0,
    intercept: el ? attrInt(el, "Intercept", 0) : 0,
    // Set by the attribute's mere presence (0x48e455): whirlwind="".
    whirlwind: el?.hasAttribute("whirlwind") ?? false,
    aoeDamageConservation: el ? attrFloat(el, "AOEDamageConservation", 1) : 1,
    aoeUsesGridDistance: flag("AOEUsesGridDistance"),
    aoeFriendlyFire: flag("AOEFriendlyFire"),
    ignoresBlockers: el?.hasAttribute("ignoresBlockers") ?? false,
    pierceMultiplier: el ? attrFloat(el, "pierceMultiplier", 0) : 0,
    aoeOnlyAgainstCrystals: flag("AOEOnlyAgainstCrystals"),
    aoeOnlyAtRange: flag("AOEOnlyAtRange"),
    aoeReplaceWithBlockers: flag("AOEReplaceWithBlockers"),
    corpseExplosion: el ? attrFloat(el, "corpseExplosion", 0) : 0,
    cutdownBonus: el ? attrInt(el, "cutdownBonus", 0) : 0,
    assaultBoost: el ? attrFloat(el, "assaultBoost", 1) : 1,
    aoeAttach: flag("AOEAttach"),
    repeatedAttackBonus: el ? attrInt(el, "RepeatedAttackBonus", 0) : 0,
    backstabMultiplier: el ? attrFloat(el, "BackstabMultiplier", 0) : 0,
    // Set by the attribute's mere presence (0x48e439): execute="".
    execute: el?.hasAttribute("execute") ?? false,
    chargeCost: el ? attrInt(el, "ChargeCost", 0) : 0,
    attachOnHit,
    chain,
    meleeDamageMultiplier: el ? attrFloat(el, "meleeDamageMultiplier", 1) : 1,
    rangedDamageMultiplier: el ? attrFloat(el, "rangedDamageMultiplier", 1) : 1,
    meleeAnim: el?.getAttribute("meleeAnim") ?? undefined,
    rangedAnim: el?.getAttribute("rangedAnim") ?? undefined,
  };
}

/**
 * An entity's `<DeployInfo>` tag - what dropping this dock tile onto the
 * board requires. Missing (plain units, and the handful of gear pieces with
 * no tag of their own) defaults to `"deployZone"`, matching the behavior
 * every hand tile already had before `<DeployInfo>` was read at all.
 */
function parseDeployInfo(
  entityEl: Element,
): Pick<
  PowerupInfo,
  | "deployTarget"
  | "deployRelation"
  | "deployTargetState"
  | "deployDamaged"
  | "deployCrystals"
> {
  const el = entityEl.querySelector(":scope > DeployInfo");
  if (!el) {
    return {
      deployTarget: "deployZone",
      deployRelation: null,
      deployTargetState: "alive",
      deployDamaged: false,
      deployCrystals: false,
    };
  }

  const kind = text(el);
  const deployTarget: PowerupInfo["deployTarget"] =
    kind === "GameBoard"
      ? "gameBoard"
      : kind === "Unit"
        ? "unit"
        : "deployZone";
  const relation = el.getAttribute("relation");
  const deployRelation: PowerupInfo["deployRelation"] =
    relation === "ally" || relation === "enemy" ? relation : null;
  // The parser (0043c0a0) sets these as flags: dead/allowDead on bits 1/0,
  // damaged on bit 2, and victoryUnit parsed as a true/false value.
  return {
    deployTarget,
    deployRelation,
    deployTargetState: el.hasAttribute("dead")
      ? "dead"
      : el.hasAttribute("allowDead")
        ? "any"
        : "alive",
    deployDamaged: el.hasAttribute("damaged"),
    deployCrystals: el.getAttribute("victoryUnit") === "true",
  };
}

/**
 * What a consumable restores when applied: its `<BuffInfo>`'s
 * `<Effect type="heal" target="Hitpoints">` and, if it `<CanRevive>`s, the
 * fraction of that a knocked-out unit comes back with. Null when it heals
 * no HP (a heal of anything else - the charge's "Charge" - isn't modelled).
 */
function parseItemHeal(entityEl: Element): PowerupInfo["heal"] {
  const effect = [
    ...entityEl.querySelectorAll(':scope > BuffInfo > Effect[type="heal"]'),
  ].find((el) => el.getAttribute("target") === "Hitpoints");
  if (!effect) return null;
  const reviveEl = entityEl.querySelector(":scope > CanRevive");
  return {
    amount: parseFloat(text(effect)) || 0,
    reviveFraction: reviveEl ? attrFloat(reviveEl, "hpMultiplier", 1) : 0,
  };
}

/**
 * When a power with `<TransferToAllies>` isn't `<CanRevive>`, what a
 * knocked-out ally's share is multiplied by: EntityTypeInfo's constructor
 * default for `+0x174` (0x48ead8). No shipped power gets it.
 */
export const DEFAULT_REVIVE_MULTIPLIER = 0.2;

/**
 * A power's `<TransferToAllies>` (Soul Harvest's), or null without the tag:
 * the fraction, whether its `<SoulLeech/>` raises max HP, and its
 * `<CanRevive hpMultiplier>`. See rules' combat.ts `TransferToAllies`.
 */
function parseTransferToAllies(
  entityEl: Element,
): PowerupInfo["transferToAllies"] {
  if (!hasChild(entityEl, "TransferToAllies")) return null;
  const reviveEl = entityEl.querySelector(":scope > CanRevive");
  return {
    fraction: childFloat(entityEl, "TransferToAllies"),
    raisesMaxHp: hasChild(entityEl, "SoulLeech"),
    reviveMultiplier: reviveEl
      ? attrFloat(reviveEl, "hpMultiplier", 1)
      : DEFAULT_REVIVE_MULTIPLIER,
  };
}

/**
 * Loads the `<Type>gear</Type>`/`<Type>buff</Type>`/`<Type>power</Type>`
 * entities from database.xml into a name->`PowerupInfo` map - every dock
 * tile that isn't a plain unit, reduced to what deploying it actually does
 * (see `PowerupInfo`). `buffs` (from `loadBuffs`) resolves a power's own
 * `<AttachProto>` references, same as `loadDatabase`'s use of it.
 */
/** An entity's `<HelperIconInfo>`, if it has one. */
function parseHelperIcon(entityEl: Element): HelperIcon | null {
  const el = entityEl.querySelector(":scope > HelperIconInfo");
  return (
    el && {
      offsetX: attrFloat(el, "offsetX", 0),
      offsetY: attrFloat(el, "offsetY", 0),
      scale: attrFloat(el, "scale", 1),
    }
  );
}

export async function loadPowerups(
  url: string,
  buffs: Map<string, BuffSpec>,
): Promise<Map<string, PowerupInfo>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, PowerupInfo>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const type = childText(entityEl, "Type");
    if (type !== "gear" && type !== "buff" && type !== "power") continue;
    const name = requiredAttr(entityEl, "name");

    const info = entityEl.querySelector(":scope > BuffInfo");
    byName.set(name, {
      kind: type,
      itemClass: childText(entityEl, "Class") ?? "",
      ...parseDeployInfo(entityEl),
      helperIcon: parseHelperIcon(entityEl),
      overrideEquippable: hasChild(entityEl, "OverrideEquippableFlag"),
      equipsOverExisting:
        hasChild(entityEl, "ReplaceEquip") || hasChild(entityEl, "MultiEquip"),
      heal: parseItemHeal(entityEl),
      consumedOnUse: !!info && childText(info, "ConsumeType") === "Use",
      upgradesPuppet: !!info && hasChild(info, "UpgradesPuppet"),
      destroysGearClass:
        entityEl
          .querySelector(":scope > AttackInfo")
          ?.getAttribute("DestroyInventoryClass") ?? null,
      transferToAllies: parseTransferToAllies(entityEl),
      deployCost: childInt(entityEl, "DeployCost", 1),
      respawn:
        entityEl
          .querySelector(":scope > CanRevive")
          ?.hasAttribute("RespawnRevive") ?? false,
      vaporize: hasChild(entityEl, "Vaporize"),
      sprouts: childText(entityEl, "Sprouts"),
      // The very one loadBuffs made of this entity: a buff is the same
      // object wherever it came from (a unit's attack, the dock), so a
      // saved board's buffs, kept by name, are looked up as themselves.
      buff: type === "power" ? null : buffs.get(name)!,
      power: childInt(entityEl, "Power", 0),
      aoeRadius: childInt(entityEl, "AOERadius", 0),
      bonusRange: parseBonusRange(entityEl),
      asymmetricTargeting: hasChild(entityEl, "AsymmetricTargeting"),
      damageType: childText(entityEl, "DamageType") ?? "physical",
      attack: parseAttackSpec(entityEl, buffs),
      equipAnim: childText(entityEl, "EquipAnim"),
      equipCategory: childText(entityEl, "EquipCategory"),
      deployEffect: childText(entityEl, "DeployEffect"),
      deploySound: childText(entityEl, "DeploySound"),
      selectSound: childText(entityEl, "SelectSound"),
      pickUpSound: childText(entityEl, "PickUpSound"),
    });
  }
  return byName;
}

/**
 * Loads settings.xml's `<Aura>` table: the animated effect puppet shown
 * on a unit carrying each status, keyed by aura type ("Weaken",
 * "Shields", "KnockedOut", ...). Maps 1:1 to a `BuffSpec.aura`.
 */
export async function loadAuras(url: string): Promise<Map<string, AuraInfo>> {
  const doc = await fetchXML(url);
  const byType = new Map<string, AuraInfo>();

  for (const el of children(doc.documentElement, "Aura")) {
    const type = el.getAttribute("type");
    if (!type) continue;
    byType.set(type, {
      effect: childText(el, "Effect") ?? "",
      zOrder: childInt(el, "ZOrder", 0),
      offsetY: childInt(el, "OffsetY", 0),
      maxCount: childInt(el, "MaxCount", 0),
    });
  }
  return byType;
}

/**
 * Loads settings.xml's `<premiumTile type="...">` table: the board-overlay
 * texture (`<gridSlotOverlay>`, e.g. "PremiumTile_Sword.png"), the
 * unused landing cue (`<activationSound>`) and the puppet stood on the
 * square (`<puppet>`, SendTrain's switch) for each special-square type,
 * keyed by the type lowercased ("power", "defense", "resist", "speed",
 * "victorydamageadd", "victorydamagesubtract", "teleporter",
 * "crystalspikes", "sendtrain").
 * Lowercased because the puzzle XMLs are inconsistent about case ("Power"
 * vs "power", "VictoryDamageAdd" vs "victorydamageadd"). `<amount>`/tooltip
 * art still aren't modeled.
 */
export async function loadPremiumTileInfo(
  url: string,
): Promise<Map<string, PremiumTileInfo>> {
  const doc = await fetchXML(url);
  const byType = new Map<string, PremiumTileInfo>();

  for (const el of children(doc.documentElement, "premiumTile")) {
    const type = el.getAttribute("type");
    const overlay = childText(el, "gridSlotOverlay");
    if (type && overlay) {
      byType.set(type.toLowerCase(), {
        overlay,
        activationSound: childText(el, "activationSound"),
        puppet: childText(el, "puppet"),
      });
    }
  }
  return byType;
}

/** Loads civs.xml: per-faction info, keyed by name (e.g. "humans"). */
export async function loadCivs(url: string): Promise<Map<string, CivInfo>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, CivInfo>();

  for (const civEl of children(doc.documentElement, "civ")) {
    const name = requiredAttr(civEl, "name");
    byName.set(name, {
      name,
      id: attrInt(civEl, "ID", 0),
      actionsPerTurn: childInt(civEl, "actionsPerTurn", 5),
      emblem: childText(civEl, "largeEmblemImage") ?? "",
      symbol: childText(civEl, "emblemImage") ?? "",
      // Same `<tileAllocation>` block shape a puzzle's fixed hand uses -
      // here it's the whole deck rather than a starting dock.
      deck: parseHand(civEl),
    });
  }
  return byName;
}

/**
 * Loads database.xml a second time for just the `<Puppet>` path each
 * entity references - kept separate from loadDatabase() rather than
 * added onto UnitStats, since UnitStats is a @heroacademy/rules type
 * shared with a future ai/server that has no reason to care about art.
 */
export async function loadPuppetPaths(
  url: string,
): Promise<Map<string, string>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, string>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const name = requiredAttr(entityEl, "name");
    const puppetEl = entityEl.querySelector(":scope > Puppet");
    if (!puppetEl) continue;
    // ownText(), not childText()/.textContent: some entities (e.g.
    // wraith) nest per-upgrade-tier <Upgrade> paths inside <Puppet>, and
    // .textContent would concatenate those onto the base path.
    const puppetPath = ownText(puppetEl);
    if (puppetPath) byName.set(name, puppetPath);
  }
  return byName;
}

/**
 * Loads each entity's `<Upgrade>` puppet paths, nested inside its
 * `<Puppet>` in tier order - the wraith's DE-Wraith2..4, the orcs'
 * BloodRage looks, the TF2 sniper crouched - keyed by name. An entity with
 * none isn't in the map. The original keeps them as a list on the type
 * (EntityTypeInfo `+0x2b8`, parsed at 0x490c20) and shows upgrade `n - 1`
 * at upgrade level `n` (FUN_00434af0) - see game-controller.ts's
 * #unitPuppet.
 */
export async function loadPuppetUpgrades(
  url: string,
): Promise<Map<string, string[]>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, string[]>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const puppetEl = entityEl.querySelector(":scope > Puppet");
    if (!puppetEl) continue;
    const upgrades = children(puppetEl, "Upgrade")
      .map(ownText)
      .filter((path) => path !== "");
    if (upgrades.length > 0) {
      byName.set(requiredAttr(entityEl, "name"), upgrades);
    }
  }
  return byName;
}

/**
 * A type's puppet anchor when database.xml gives it none: the middle of
 * the puppet's box, which the original's EntityTypeInfo constructor sets
 * (`+0x1f4`, 0x48eb5e) before `<AnchorPoint>` overrides it.
 */
export const DEFAULT_ANCHOR_POINT = { x: 0.5, y: 0.5 };

/**
 * Loads each entity's `<AnchorPoint x= y=>`, keyed by name: the fraction of
 * its puppet's box that stands on the unit's position (see puppet-loader.ts's
 * artOffset). The original reads it at 0x48fa56, and an attribute left out
 * keeps DEFAULT_ANCHOR_POINT's value. An entity without one isn't in the map.
 */
export async function loadAnchorPoints(
  url: string,
): Promise<Map<string, { x: number; y: number }>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, { x: number; y: number }>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const anchorEl = entityEl.querySelector(":scope > AnchorPoint");
    if (!anchorEl) continue;
    byName.set(requiredAttr(entityEl, "name"), {
      x: attrFloat(anchorEl, "x", DEFAULT_ANCHOR_POINT.x),
      y: attrFloat(anchorEl, "y", DEFAULT_ANCHOR_POINT.y),
    });
  }
  return byName;
}

const PROJECTILE_MOVE_TYPES: Record<string, ProjectileSpec["moveType"]> = {
  Direct: "direct",
  Arc: "arc",
  Chain: "chain",
};
const PROJECTILE_ORIENTS: Record<string, ProjectileSpec["orient"]> = {
  Direction: "direction",
  Spin: "spin",
};

/**
 * Loads every entity's `<ProjectileInfo>` (its ranged attack's flying
 * visual) from database.xml, keyed by name - see `ProjectileSpec`. Kept
 * separate from `loadDatabase`/`UnitStats`, same "art stays out of rules"
 * reasoning as `loadPuppetPaths`. Skips entities with no `<ProjectileInfo>`
 * at all (most melee units, plus a few ranged casters/support units that
 * render as an instant impact with no travelling visual - priestess, witch,
 * cleric, sh-taoist). An entity's `<ProjectileInfoBig>` (tf2a-pyro's only)
 * rides along as its spec's `big`.
 */
export async function loadProjectiles(
  url: string,
): Promise<Map<string, ProjectileSpec>> {
  const doc = await fetchXML(url);
  const byName = new Map<string, ProjectileSpec>();

  for (const entityEl of children(doc.documentElement, "entity")) {
    const el = entityEl.querySelector(":scope > ProjectileInfo");
    if (!el) continue;
    const bigEl = entityEl.querySelector(":scope > ProjectileInfoBig");
    byName.set(requiredAttr(entityEl, "name"), {
      ...parseProjectileSpec(el),
      big: bigEl ? { ...parseProjectileSpec(bigEl), big: null } : null,
    });
  }
  return byName;
}

/** One `<ProjectileInfo>` or `<ProjectileInfoBig>` block - everything but `big`. */
function parseProjectileSpec(el: Element): Omit<ProjectileSpec, "big"> {
  return {
    art: childText(el, "Art"),
    puppetPath: childText(el, "Puppet"),
    moveType:
      PROJECTILE_MOVE_TYPES[childText(el, "MoveType") ?? ""] ?? "direct",
    orient:
      PROJECTILE_ORIENTS[childText(el, "OrientType") ?? ""] ?? "direction",
    speed: childFloat(el, "Speed", 0),
    accelerationRate: childFloat(el, "AccelerationRate", 0),
    arcHeight: childFloat(el, "ArcHeight", 0),
    spinRevsPerSec: childFloat(el, "SpinSpeed", 0),
    impactEffect: childText(el, "ImpactEffect"),
    art2: childText(el, "Art2"),
    launchArt: childText(el, "LaunchArt"),
    launchArt2: childText(el, "LaunchArt2"),
    hideForBigAttack: hasChild(el, "HideForBigAttack"),
  };
}

/** Loads settings.xml: board size, AP economy, action costs. */
export async function loadSettings(url: string): Promise<GameSettings> {
  const doc = await fetchXML(url);
  const root = doc.documentElement;

  const actionCosts: Record<string, number> = {};
  for (const costEl of children(root, "defaultActionCost")) {
    actionCosts[requiredAttr(costEl, "type")] = parseInt(text(costEl), 10);
  }

  // Premium/special-square bonus magnitudes (<premiumTile type><amount>),
  // keyed by the type lowercased - see GameSettings.premiumTileAmounts.
  const premiumTileAmounts: Record<string, number> = {};
  for (const el of children(root, "premiumTile")) {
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
    // The original's bool parser (0x41d1c0) takes "true" and "false" and
    // leaves anything else at the default, which is on (0x4a87e9).
    useVictoryHealthPool: childText(root, "useVictoryHealthPool") !== "false",
    // The units forced into an opening rack; the original's default for a
    // missing tag is 3 too (0x4a87f6).
    initialUnitWeighting: childInt(root, "initialUnitWeighting", 3),
  };
}

/**
 * Loads a challenge/puzzle XML file: the board setup (preplaced units,
 * premium tiles) and the trigger/result script. The DSL vocabulary and
 * how it maps onto the original C++ Puzzle*Trigger/Puzzle*Result classes
 * is documented in re/README.md.
 */
export async function loadPuzzle(url: string): Promise<PuzzleData> {
  const doc = await fetchXML(url);
  const root = doc.documentElement;
  return {
    includeTeams: children(root, "includeTeam").map((el) => text(el)),
    ...parseBoard(requiredChild(root, "board")),
    hand: parseHand(root),
    script: parseScript(requiredChild(root, "script")),
  };
}

/**
 * Loads gameboards.xml: the boards a two-player match is played on, in the
 * file's order. Each `<board>` is a puzzle's `<board>`, and the original
 * reads both with the one routine (`ProtoGameBoard`'s load, FUN_004914c0,
 * called for this file by FUN_004a91a0 - see re/README.md), so they share
 * parseBoard here too.
 */
export async function loadGameBoards(url: string): Promise<GameBoard[]> {
  const doc = await fetchXML(url);
  return children(doc.documentElement, "board").map(parseBoard);
}

/**
 * One `<board>`: its art, the units it starts with, its premium squares
 * and its deploy zone.
 */
function parseBoard(boardEl: Element): GameBoard {
  const boardArt = parseBoardArt(boardEl);

  const preplace = children(boardEl, "preplace").map((el) => ({
    name: requiredAttr(el, "name"),
    x: attrInt(el, "x"),
    y: attrInt(el, "y"),
    player: attrInt(el, "player"),
    healthFraction: attrFloat(el, "healthFraction", 1.0),
    knockedOut: el.getAttribute("knockedOut") === "true",
    enraged: el.getAttribute("enraged") === "true",
    victoryHealthPool: el.getAttribute("victoryHealthPool") === "true",
    equip: children(el, "equip")
      .map((equipEl) => text(equipEl))
      .filter((name) => name !== ""),
  }));

  const premiumTilesEl =
    boardEl.querySelector(":scope > premiumTiles") ?? boardEl;
  const premiumTiles = children(premiumTilesEl, "premiumTile").map(
    (el): PremiumTile => ({
      type: requiredAttr(el, "type"),
      x: attrInt(el, "x"),
      y: attrInt(el, "y"),
      // A SendTrain square's track (see rules' PremiumTile.linkTarget).
      ...(el.hasAttribute("linkTarget")
        ? { linkTarget: attrInt(el, "linkTarget") }
        : {}),
    }),
  );

  const deployZoneEl = boardEl.querySelector(":scope > deployZone");
  const deployZone = deployZoneEl
    ? children(deployZoneEl, "tile").map((el) => ({
        x: attrInt(el, "x"),
        y: attrInt(el, "y"),
        player: attrInt(el, "player", 0),
      }))
    : [];

  return { boardArt, preplace, premiumTiles, deployZone };
}

/**
 * Reads `<tileAllocation>`'s `<tile name="...">N</tile>` rows into a flat,
 * ordered list of tile-type names - N > 1 (or missing/invalid, treated as
 * 1) is expanded to that many entries. Empty / absent block -> `[]`. The
 * `randomize` attribute isn't modeled: every shipped puzzle sets it
 * "false" and lists tiles explicitly.
 *
 * Shared by a puzzle's fixed starting dock and a civ's full deck in
 * civs.xml (see loadCivs) - the same block means both things depending on
 * which file it's in.
 */
function parseHand(root: Element): string[] {
  const el = root.querySelector(":scope > tileAllocation");
  if (!el) return [];
  return children(el, "tile").flatMap((tileEl) => {
    const name = requiredAttr(tileEl, "name");
    const count = Math.max(1, parseInt(text(tileEl), 10) || 1);
    return Array<string>(count).fill(name);
  });
}

/** Reads `<board><Art gridOffsetX="..." gridOffsetY="...">GameBoard03.pvr</Art></board>` - null if a board has none (e.g. relies on a shared gameboards.xml entry not modeled here). */
function parseBoardArt(boardEl: Element): BoardArt | null {
  const artEl = boardEl.querySelector(":scope > Art");
  if (!artEl) return null;
  const path = text(artEl);
  const dot = path.lastIndexOf(".");
  return {
    file: dot < 0 ? path : path.slice(0, dot),
    gridOffsetX: attrFloat(artEl, "gridOffsetX", 0),
    gridOffsetY: attrFloat(artEl, "gridOffsetY", 0),
  };
}

/**
 * A "script" has one `onStart` body, zero or more `onNamedTag` handlers,
 * and zero or more named `<section>` blocks that get activated later via
 * a `setSection` result (see puzzle-engine.ts).
 */
function parseScript(scriptEl: Element): PuzzleScript {
  const script: PuzzleScript = { onStart: [] };

  for (const el of Array.from(scriptEl.children)) {
    if (el.tagName === "onStart") {
      script.onStart = parseNodeList(el);
    } else if (el.tagName === "onNamedTag") {
      script.namedTagHandlers ??= [];
      script.namedTagHandlers.push({
        tagName: requiredAttr(el, "tagName"),
        body: parseNodeList(el),
      });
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
 */
function parseNodeList(parentEl: Element): ScriptNode[] {
  return Array.from(parentEl.children).map((el) => ({
    tag: el.tagName,
    attrs: attrsOf(el),
    text: text(el),
    // Recurse for anything that has element children of its own (triggers);
    // leaf result nodes like <sendTag/> or <victory/> just get an empty body.
    body: el.children.length > 0 ? parseNodeList(el) : [],
  }));
}

/**
 * Loads the challenge menu's divisions, in the order they should appear:
 * the tutorial series first, then every pack in challengesCategories.xml.
 *
 * Both files are read as shipped - there is no splitting or regrouping to
 * do here, because the iOS build's challengesCategories.xml already lists
 * the seven packs separately (see config.ts for why that is the copy this
 * reads, and why the Steam copy is not). The tutorials are not a pack in
 * either build's copy of that file; they have a file of their own, which is
 * the same `<category>` of `<puzzle>` entries shape, so it just becomes the
 * first division.
 */
export async function loadChallengeCategories(
  url: string,
  tutorialsUrl: string,
): Promise<ChallengeCategory[]> {
  const [doc, tutorialsDoc] = await Promise.all([
    fetchXML(url),
    fetchXML(tutorialsUrl),
  ]);

  return [
    readCategory(tutorialsDoc.documentElement, true),
    ...children(doc.documentElement, "category").map((el) =>
      readCategory(el, false),
    ),
  ];
}

/** One `<category>`: its name, its puzzles, whether it was sold separately, and whether it's the tutorials. */
function readCategory(el: Element, tutorial: boolean): ChallengeCategory {
  const name = requiredAttr(el, "name");
  return {
    id: slugify(name),
    name,
    puzzleIds: children(el, "puzzle").map((p) => requiredAttr(p, "filename")),
    // The only thing in the data marking a pack as sold rather than shipped.
    bonus: el.hasAttribute("SKU"),
    tutorial,
  };
}

/** "Meet the Dark Elves" -> "meet-the-dark-elves", for a category's ?pack= id. */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
