import { test, beforeEach, afterEach, mock } from "node:test";
import { deepEqual, equal, notEqual, ok } from "node:assert/strict";

import {
  attachBuff,
  maxHpOf,
  isBigAttack,
  resolveAttack,
  resolveHeal,
  resolveItemHeal,
} from "@heroacademy/rules";
import type {
  BuffSpec,
  GameSettings,
  Unit,
  UnitStats,
} from "@heroacademy/rules";
import {
  GameController,
  type LastTurn,
  type SavedBoard,
  type SavedUnit,
  type TurnAction,
  returnedTiles,
  submitGlowAlpha,
  SUBMIT_GLOW_HALF_SECONDS,
  SUBMIT_GLOW_LOW,
  rematchGlowAlpha,
  REMATCH_GLOW_DELAY_SECONDS,
  REMATCH_GLOW_FADE_IN_SECONDS,
  REMATCH_GLOW_HALF_SECONDS,
  REMATCH_GLOW_LOW,
} from "../game-controller.js";
import type { FlyoutDraw, RenderState } from "../render.js";
import type { PuppetPose } from "../puppet-loader.js";
import { sampleTileFlight } from "../tile-flight.js";
import type { DomUI } from "../dom-ui.js";
import { isCompleted } from "../progress.js";
import { REAPPEAR_SOUND, VANISH_SOUND } from "../teleport-swap.js";
import type {
  AuraInfo,
  CivInfo,
  PremiumTileInfo,
  ProjectileSpec,
  PowerupInfo,
  PreplacedUnit,
  PuzzleData,
  ScriptNode,
  UnitSounds,
} from "../types.js";
import { clearStorage, mockFetch, mockImages } from "./test-utils.js";
import { loadStrings } from "../strings.js";
import { setSoundOn } from "../sound.js";
import { loadPlayerColors } from "../player-colors.js";
import type { UnitBioContent } from "../unit-bio.js";
import { lowWarningOpacity } from "../player-banner.js";

// A real GameController on small made-up data, started the way the app
// starts it, with every piece of art and sound failing to load - the same
// "missing art warns and carries on" path the real board takes. Rows count
// up from the bottom edge, as puzzle files do.

function stats(over: Partial<UnitStats> = {}): UnitStats {
  return {
    name: "test",
    type: "unit",
    cls: "",
    portrait: "",
    largePortrait: "",
    hitpoints: 1000,
    defense: 0,
    resist: 0,
    power: 300,
    moveRange: 2,
    minRange: 1,
    maxRange: 1,
    aoeRadius: 0,
    bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
    autoStomp: false,
    vaporize: false,
    roleBonus: 1,
    premiumBonus: 1,
    bigAttackMultiplierThreshold: 2.5,
    maxCharge: 0,
    deployCost: 1,
    damageType: "physical",
    actionCost: 1,
    heal: null,
    allyAbility: null,
    diesOnKnockOut: false,
    apForStomp: false,
    soulLeech: false,
    raiseDead: null,
    deploysOntoBodies: false,
    deploysOnBoard: false,
    canBeDeployedTo: false,
    untargettableAtRangeIfAlive: false,
    canTargetStealthedUnits: false,
    cantTeleportWith: false,
    inanimate: false,
    victoryUnit: false,
    keepsPlayerInGame: true,
    notSelectable: false,
    selectableOnlyOnTileRack: false,
    notKnockbackable: false,
    notHealable: false,
    autoKnockback: false,
    aura: null,
    bloodrage: null,
    notEquippable: false,
    ignoresEquipClassRestrictions: false,
    canDualWield: false,
    ongoing: null,
    comboCapable: false,
    autoAttach: null,
    resonance: 0,
    sprouts: null,
    regrowth: 0,
    deploysOntoType: null,
    glint: null,
    hatches: null,
    deploysNear: null,
    attack: {
      knockback: 0,
      leechPct: 0,
      radialKnockback: false,
      arcingKnockback: false,
      magnetRange: 0,
      intercept: 0,
      whirlwind: false,
      aoeDamageConservation: 0,
      aoeUsesGridDistance: false,
      aoeFriendlyFire: false,
      ignoresBlockers: false,
      pierceMultiplier: 0,
      aoeOnlyAgainstCrystals: false,
      aoeOnlyAtRange: false,
      aoeReplaceWithBlockers: false,
      corpseExplosion: 0,
      cutdownBonus: 0,
      assaultBoost: 1,
      execute: false,
      repeatedAttackBonus: 0,
      backstabMultiplier: 0,
      chargeCost: 0,
      attachOnHit: [],
      chain: null,
      meleeDamageMultiplier: 1,
      rangedDamageMultiplier: 1,
      meleeAnim: undefined,
      rangedAnim: undefined,
    },
    ...over,
  } as UnitStats;
}

const buff = (name: string): BuffSpec => ({
  name,
  aura: "",
  effects: [],
  consume: "never",
  consumesAllOthers: false,
  unequipWithOngoingEnd: false,
  onePerCasterPerUnit: false,
  onePerCaster: false,
  diesWithCaster: false,
  overrideEquippable: false,
  sprouts: null,
  commands: false,
  hides: false,
});
/** What a linking heal leaves on the ally it links to, while the link lasts - the TF2 medic's ubercharge. */
const UBER: BuffSpec = {
  ...buff("uber"),
  aura: "Uber",
  unequipWithOngoingEnd: true,
};

/** The Shaolin's combo debuff: Combo, gone as the turn ends, one per caster per unit. */
const COMBO: BuffSpec = {
  ...buff("comboDebuff"),
  aura: "ComboDebuff",
  effects: [{ kind: "combo" }],
  consume: "endOfTurn",
  onePerCasterPerUnit: true,
  overrideEquippable: true,
};

/** The Shaolin Monk's debuff: max HP x0.75, its caster's one out at a time. */
const MONK_DEBUFF: BuffSpec = {
  ...buff("monkDebuff"),
  aura: "MonkDebuff",
  effects: [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 0.75 },
  ],
  onePerCaster: true,
  diesWithCaster: false,
  overrideEquippable: false,
};

/** The Engineer's shield: a barrier, spent on the next hit. */
const SHIELDS: BuffSpec = {
  ...buff("shield"),
  aura: "Shields",
  effects: [{ kind: "barrier", value: 1 }],
  consume: "triggered",
};

/** The three kinds of glow a power-using action spends: each hides at once, the first and last squashing as they go. */
const glow = (name: string, aura: string): BuffSpec => ({
  ...buff(name),
  aura,
  consume: "onPowerAction",
});
const SCROLL_GLOW = glow("scrollGlow", "Power");
const MEAT_GLOW = glow("meatGlow", "PowerSmall");
const POTION_GLOW = glow("potionGlow", "ComboPotionAura");

/** The Tribe's Bloodrage: Power x1.5, spent by the next power-using action, and every other one with it. */
const RAGE: BuffSpec = {
  ...buff("bloodrageBuff"),
  effects: [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ],
  consume: "onPowerAction",
  consumesAllOthers: true,
};

/** The TF2 sniper's crouch: 250 more on each hit of its next attack, gone with that, a move or a hit. */
const SNIPE: BuffSpec = {
  ...buff("snipe"),
  effects: [
    { kind: "modifyStat", stat: "unmodifiedPower", mode: "add", value: 250 },
  ],
  consume: "onActionMoveOrDamage",
};

/** The phantom a necromancer raises: 100 HP, and gone for good when knocked out. */
const PHANTOM = stats({
  name: "phantom",
  hitpoints: 100,
  diesOnKnockOut: true,
  canBeDeployedTo: true,
});

/** The Wildwood's Sapling: it heals its side's neighbours as their turn ends, and an Elder Oak grows out of it. */
const SAPLING = stats({
  name: "sapling",
  hitpoints: 300,
  moveRange: 0,
  regrowth: 100,
  inanimate: true,
  diesOnKnockOut: true,
  canBeDeployedTo: true,
  notHealable: true,
  notEquippable: true,
});

/** The Sunscour's: burning eyes for hurting a crystal, the cloak a unit digs in under, the hold that has one act for the other side, and the wyrm a drum brings up. */
const GLINT: BuffSpec = {
  ...buff("glint"),
  effects: [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ],
  consume: "onPowerAction",
};
const BURIED: BuffSpec = {
  ...buff("buried"),
  hides: true,
  consume: "onActionMoveOrDamage",
};
const HOLD: BuffSpec = {
  ...buff("hold"),
  commands: true,
  consume: "endOfTurn",
};
const WYRM = stats({ name: "sc-wyrm", hitpoints: 800, diesOnKnockOut: true });

/** A healer whose heal links it to an ally at full health instead, leaving UBER on it while the link lasts - the TF2 medic. */
const LINKER = stats({
  name: "linker",
  maxRange: 2,
  roleBonus: 2,
  heal: {
    reviveFraction: 0,
    bindingHeal: 0,
    rangeMultiplier: 1,
    allowFullHealthTarget: true,
    allowCrystalHealing: false,
    attachOnHeal: [],
    linkedFullHealthAttach: UBER,
    allowFullHealthLinkedTarget: false,
  },
  ongoing: {
    heal: true,
    range: 3,
    stopOnMove: false,
    stopOnAttack: true,
    stopOnDamage: true,
    dontStopOnLinkTarget: true,
    linkArt: "beam/back.png",
    linkArt2: "beam/front.png",
  },
});

const DATABASE = new Map<string, UnitStats>([
  ["phantom", PHANTOM],
  // The TF2 board's train (see "the TF2 train" below): Power 400 down its
  // whole column, its own side too, stomping what it knocks out and the
  // bodies already there, pushing the rest a square aside.
  [
    "TrainHazard",
    stats({
      name: "TrainHazard",
      power: 400,
      bonusRange: { xMin: 0, xMax: 0, yMin: -2, yMax: 2 },
      autoStomp: true,
      vaporize: true,
      notKnockbackable: true,
      attack: { ...stats().attack, knockback: 1, aoeFriendlyFire: true },
    }),
  ],
  // Casts three tiles, and raises a phantom from a body it aims at.
  [
    "necromancer",
    stats({
      name: "necromancer",
      maxRange: 3,
      raiseDead: { raises: { typeName: "phantom", stats: PHANTOM } },
    }),
  ],
  ["knight", stats({ name: "knight", moveRange: 2 })],
  // Shaped like the Shaolin bamboo: onto a body, but deployed on the board
  // at large.
  [
    "boardblocker",
    stats({
      name: "boardblocker",
      deploysOntoBodies: true,
      deploysOnBoard: true,
    }),
  ],
  // The TF2 scout's free deploy, and a made-up unit that costs 2.
  ["scout", stats({ name: "scout", deployCost: 0 })],
  // The TF2 heavy's spin-up, here big enough on its own: each attack in a
  // row adds 65 Power, and 165 is a big attack (over 1.6 x 100).
  [
    "spinner",
    stats({
      name: "spinner",
      power: 100,
      maxRange: 3,
      bigAttackMultiplierThreshold: 1.6,
      attack: { ...stats().attack, repeatedAttackBonus: 65 },
    }),
  ],
  // A TF2 unit: stomping an enemy body earns a point (<APForStomp/>).
  ["stomper", stats({ name: "stomper", apForStomp: true })],
  // The TF2 spy: four times as hard from behind. Reaching two tiles, with
  // a shot, so a backstab from range shows it fires none.
  [
    "stabber",
    stats({
      name: "stabber",
      power: 200,
      maxRange: 2,
      attack: { ...stats().attack, backstabMultiplier: 4 },
    }),
  ],
  // Made up: attackers with the bonus whose attacks stomp - one consuming a
  // body, one lunging onto it.
  [
    "stompeater",
    stats({
      name: "stompeater",
      soulLeech: true,
      apForStomp: true,
      attack: { ...stats().attack, leechPct: 0.5 },
    }),
  ],
  [
    "stomplunger",
    stats({
      name: "stomplunger",
      apForStomp: true,
      attack: { ...stats().attack, intercept: 4 },
    }),
  ],
  // ...and one that rises out of a body as it's deployed.
  [
    "stompriser",
    stats({ name: "stompriser", deploysOntoBodies: true, apForStomp: true }),
  ],
  ["pricey", stats({ name: "pricey", deployCost: 2 })],
  // Drawn with RECRUIT_XML: a unit with UpgradeWeapon and UpgradeScroll
  // clips.
  ["recruit", stats({ name: "recruit", moveRange: 4 })],
  // Drawn with PILOT_XML.
  ["pilot", stats({ name: "pilot" })],
  ["linker", LINKER],
  // The linker again, drawn with FADER_XML.
  ["fader", { ...LINKER, name: "fader" }],
  // And again, drawn with FADER_XML less its IdleActive.
  ["idler", { ...LINKER, name: "idler" }],
  // The linker's art and Ability, but a heal that shields its ally, one
  // shield out at a time - the dwarf engineer.
  [
    "shieldwright",
    {
      ...LINKER,
      name: "shieldwright",
      heal: {
        ...LINKER.heal!,
        attachOnHeal: [{ ...SHIELDS, onePerCaster: true }],
        linkedFullHealthAttach: null,
      },
      ongoing: null,
    },
  ],
  ["archer", stats({ name: "archer", moveRange: 1, minRange: 2, maxRange: 3 })],
  ["orc", stats({ name: "orc" })],
  // A TF2 scout: any attack that leaves it standing knocks it back.
  ["runner", stats({ name: "runner", autoKnockback: true })],
  // A Tribe warrior: enraged when the other side stomps a teammate's body.
  ["warrior", stats({ name: "warrior", bloodrage: RAGE })],
  // Another, with no BloodRage art to climb to.
  ["grunt", stats({ name: "grunt", bloodrage: RAGE })],
  // Another, whose Bloodrage shows an aura.
  [
    "berserker",
    stats({ name: "berserker", bloodrage: { ...RAGE, aura: "Weaken" } }),
  ],
  // A Tribe healer, enraged the same way.
  [
    "mystic",
    stats({
      name: "mystic",
      maxRange: 2,
      heal: {
        reviveFraction: 0,
        bindingHeal: 0,
        rangeMultiplier: 1,
        allowFullHealthTarget: false,
        allowCrystalHealing: false,
        attachOnHeal: [],
        linkedFullHealthAttach: null,
        allowFullHealthLinkedTarget: true,
      },
      bloodrage: RAGE,
    }),
  ],
  ["skeleton", stats({ name: "skeleton", diesOnKnockOut: true })],
  // A crystal: no Defense, so the knight's 300 lands whole.
  [
    "crystal",
    stats({
      name: "crystal",
      victoryUnit: true,
      keepsPlayerInGame: false,
      notSelectable: true,
    }),
  ],
  // The bamboo: a touch picks it up in the rack, never on the board.
  ["bamboo", stats({ name: "bamboo", selectableOnlyOnTileRack: true })],
  // The Barbed Crystal: one charge, which its throw costs.
  [
    "barbed",
    stats({
      name: "barbed",
      victoryUnit: true,
      moveRange: 0,
      maxRange: 3,
      maxCharge: 1,
      attack: { ...stats().attack, chargeCost: 1 },
    }),
  ],
  // A Shardbound unit: it resonates with its own kind beside it.
  ["shard", stats({ name: "shard", resonance: 1 })],
  // The Wildwood: what grows from their bodies, one whose body does, the
  // one that grows out of a Sapling, the one that trades places with one,
  // and one whose hit leaves spores.
  ["sapling", SAPLING],
  [
    "sprouter",
    stats({
      name: "sprouter",
      sprouts: { typeName: "sapling", stats: SAPLING },
    }),
  ],
  ["oak", stats({ name: "oak", deploysOntoType: "sapling" })],
  [
    "vixen",
    stats({
      name: "vixen",
      allyAbility: {
        swapWithAlly: true,
        rangeModifier: 100,
        onlyType: "sapling",
      },
    }),
  ],
  [
    "sporer",
    stats({
      name: "sporer",
      attack: {
        ...stats().attack,
        attachOnHit: [
          {
            ...buff("spores"),
            sprouts: { typeName: "sapling", stats: SAPLING },
          },
        ],
      },
    }),
  ],
  // The Sunscour: one that glints and digs in, one whose hit holds, a drum
  // and who plants it, its wyrm, and the one that trades places with that.
  ["digger", stats({ name: "digger", glint: GLINT, autoAttach: BURIED })],
  [
    "whisperer",
    stats({
      name: "whisperer",
      power: 100,
      maxRange: 2,
      attack: { ...stats().attack, attachOnHit: [HOLD] },
    }),
  ],
  ["sc-wyrm", WYRM],
  [
    "drum",
    stats({
      name: "drum",
      hitpoints: 300,
      power: 250,
      moveRange: 0,
      aoeRadius: 1,
      inanimate: true,
      diesOnKnockOut: true,
      deploysOnBoard: true,
      hatches: { typeName: "sc-wyrm", stats: WYRM },
      deploysNear: { typeName: "digger", range: 1 },
    }),
  ],
  [
    "rider",
    stats({
      name: "rider",
      allyAbility: {
        swapWithAlly: true,
        rangeModifier: 100,
        onlyType: "sc-wyrm",
      },
    }),
  ],
  // Her Defiance reaches the squares around her.
  [
    "paladin",
    stats({
      name: "paladin",
      aura: {
        spec: { ...buff("paladin"), aura: "Defiance" },
        range: 1,
        includesSelf: false,
      },
    }),
  ],
  [
    "wraith",
    stats({
      name: "wraith",
      deploysOntoBodies: true,
      soulLeech: true,
      // A soul only pays out in the leech step, as for the real wraith.
      attack: { ...stats().attack, leechPct: 0.5 },
    }),
  ],
  [
    "cleric",
    stats({
      name: "cleric",
      maxRange: 2,
      heal: {
        reviveFraction: 0.5,
        bindingHeal: 0,
        rangeMultiplier: 1,
        allowFullHealthTarget: false,
        allowCrystalHealing: false,
        attachOnHeal: [],
        linkedFullHealthAttach: null,
        allowFullHealthLinkedTarget: true,
      },
    } as Partial<UnitStats>),
  ],
  // Healers that do something other than plain healing: one that shields
  // (no HP, a buff), one that upgrades (no HP, a piece of gear - the TF2
  // engineer's), one that heals itself a cut of what it restores, and one
  // whose heal does nothing at all.
  ...(
    [
      ["warden", 0, 0, [{ ...buff("shield"), aura: "Shield" }]],
      ["upgrader", 0, 0, [buff("gun")]],
      ["binder", 1, 0.5, []],
      ["tinkerer", 0, 0, []],
    ] as const
  ).map(
    ([name, roleBonus, bindingHeal, attachOnHeal]) =>
      [
        name,
        stats({
          name,
          maxRange: 2,
          roleBonus,
          heal: {
            reviveFraction: 0,
            bindingHeal,
            rangeMultiplier: 1,
            allowFullHealthTarget: false,
            allowCrystalHealing: false,
            attachOnHeal: [...attachOnHeal],
            linkedFullHealthAttach: null,
            allowFullHealthLinkedTarget: true,
          },
        } as Partial<UnitStats>),
      ] as const,
  ),
  // A unit whose own hits leave a debuff on what they strike.
  [
    "hexer",
    stats({
      name: "hexer",
      attack: {
        ...stats().attack,
        attachOnHit: [{ ...buff("hexed"), aura: "Weaken" }],
      },
    }),
  ],
  ["volley", stats({ name: "volley" })],
  // The TF2 sniper's reach: MaxRange 1 and his whole row.
  [
    "rowsniper",
    stats({
      name: "rowsniper",
      bonusRange: { xMin: -7, xMax: 7, yMin: 0, yMax: 0 },
    }),
  ],
  // The TF2 sniper's crouch, on a unit that reaches three tiles.
  [
    "marksman",
    stats({ name: "marksman", power: 100, maxRange: 3, autoAttach: SNIPE }),
  ],
  // The volley's two shots, fired two tiles.
  ["volleyer", stats({ name: "volleyer", maxRange: 2 })],
  // A slow shot whose hit leaves a debuff with an aura.
  [
    "slowhexer",
    stats({
      name: "slowhexer",
      moveRange: 1,
      minRange: 2,
      maxRange: 3,
      attack: {
        ...stats().attack,
        attachOnHit: [{ ...buff("hexed"), aura: "Weaken" }],
      },
    }),
  ],
  ...[
    "lobber",
    "grenadier",
    "slowpoke",
    "pyro",
    "sniper",
    "flamer",
    "rocker",
    "dud",
  ].map(
    (name) =>
      [name, stats({ name, moveRange: 1, minRange: 2, maxRange: 3 })] as const,
  ),
  [
    "sorcerer",
    stats({
      name: "sorcerer",
      maxRange: 3,
      heal: {
        reviveFraction: 0.5,
        bindingHeal: 0,
        rangeMultiplier: 1,
        allowFullHealthTarget: false,
        allowCrystalHealing: false,
        attachOnHeal: [],
        linkedFullHealthAttach: null,
        allowFullHealthLinkedTarget: true,
      },
    } as Partial<UnitStats>),
  ],
  [
    "shaman",
    stats({
      name: "shaman",
      maxRange: 2,
      heal: {
        reviveFraction: 0.5,
        bindingHeal: 0,
        rangeMultiplier: 1,
        allowFullHealthTarget: false,
        allowCrystalHealing: false,
        attachOnHeal: [],
        linkedFullHealthAttach: null,
        allowFullHealthLinkedTarget: true,
      },
      attack: {
        ...stats().attack,
        chain: {
          radius: 2,
          jumps: 1,
          falloff: 1,
          healOnly: true,
          splitCount: 1,
        },
      },
    } as Partial<UnitStats>),
  ],
  [
    "wizard",
    stats({
      name: "wizard",
      maxRange: 3,
      attack: {
        ...stats().attack,
        chain: {
          radius: 2,
          jumps: 1,
          falloff: 0.5,
          healOnly: false,
          splitCount: 1,
        },
      },
    }),
  ],
  // The wizard, leeching a cut of what its chain takes.
  [
    "stormleech",
    stats({
      name: "stormleech",
      maxRange: 3,
      attack: {
        ...stats().attack,
        chain: {
          radius: 2,
          jumps: 1,
          falloff: 0.5,
          healOnly: false,
          splitCount: 1,
        },
        leechPct: 0.5,
      },
    }),
  ],
  // The Windblade: her chain forks off its target to the two best enemies
  // beside it.
  [
    "windblade",
    stats({
      name: "windblade",
      maxRange: 2,
      attack: {
        ...stats().attack,
        chain: {
          radius: 1,
          jumps: 1,
          falloff: 0.5,
          healOnly: false,
          splitCount: 2,
        },
      },
    }),
  ],
  ["gunner", stats({ name: "gunner" })],
  [
    "duelist",
    stats({
      name: "duelist",
      attack: { ...stats().attack, meleeDamageMultiplier: 2 },
    }),
  ],
  [
    "brute",
    stats({ name: "brute", attack: { ...stats().attack, knockback: 1 } }),
  ],
  // The axe thrower: 200 Power, two squares, 200 more on a unit above half.
  [
    "axethrower",
    stats({
      name: "axethrower",
      power: 200,
      maxRange: 2,
      attack: { ...stats().attack, cutdownBonus: 200 },
    }),
  ],
  // Enough HP that even a raging axe leaves it above half.
  ["ogre", stats({ name: "ogre", hitpoints: 4000 })],
  // Two Shaolin units: ComboCapable, each hit leaving a combo debuff.
  ...["sifu", "disciple"].map((name): [string, UnitStats] => [
    name,
    stats({
      name,
      comboCapable: true,
      attack: { ...stats().attack, attachOnHit: [COMBO] },
    }),
  ]),
  // A Shaolin Monk: his hit leaves his max HP debuff.
  [
    "abbot",
    stats({
      name: "abbot",
      comboCapable: true,
      attack: { ...stats().attack, attachOnHit: [MONK_DEBUFF] },
    }),
  ],
  // The warrior: knocks out a Wounded unit outright.
  [
    "executioner",
    stats({
      name: "executioner",
      attack: { ...stats().attack, execute: true },
    }),
  ],
  // Blocks every bit of a physical hit.
  ["wall", stats({ name: "wall", defense: 100 })],
  // The chieftain: spins round himself, hurting the squares around him
  // (a flat 0.66667 past his target), then draws every enemy within two a
  // square closer; and lunges at an enemy in his row up to four squares off.
  [
    "chieftain",
    stats({
      name: "chieftain",
      aoeRadius: 1,
      attack: {
        ...stats().attack,
        intercept: 4,
        whirlwind: true,
        aoeDamageConservation: 0.66667,
        knockback: -1,
        magnetRange: 2,
      },
    }),
  ],
  // Made up: one who only draws enemies in, with no spin.
  [
    "puller",
    stats({
      name: "puller",
      attack: { ...stats().attack, knockback: -1, magnetRange: 2 },
    }),
  ],
  // Made up: a chieftain whose spin catches his own side too.
  [
    "reckless",
    stats({
      name: "reckless",
      aoeRadius: 1,
      attack: {
        ...stats().attack,
        whirlwind: true,
        aoeDamageConservation: 0.66667,
        aoeFriendlyFire: true,
      },
    }),
  ],

  // The witch: blows up a body, for half her 300 Power on each enemy
  // around it (drawn with the axe thrower's test puppet: an Ability that
  // lands at 0.2s, and an AttackBig).
  [
    "witch",
    stats({
      name: "witch",
      maxRange: 3,
      aoeRadius: 1,
      damageType: "Magic",
      attack: {
        ...stats().attack,
        corpseExplosion: 0.5,
        aoeDamageConservation: 1,
      },
    }),
  ],
  [
    "slinger",
    stats({
      name: "slinger",
      attack: { ...stats().attack, knockback: 1, arcingKnockback: true },
    }),
  ],
  // The slinger's knockback, landed in two hits (the volley's clip).
  [
    "twinslinger",
    stats({
      name: "twinslinger",
      attack: { ...stats().attack, knockback: 1, arcingKnockback: true },
    }),
  ],
  // The impaler: throws her harpoon two tiles and pulls the target in.
  [
    "harpooner",
    stats({
      name: "harpooner",
      maxRange: 2,
      attack: { ...stats().attack, knockback: -1 },
    }),
  ],
  [
    "ninja",
    stats({
      name: "ninja",
      allyAbility: { swapWithAlly: true, rangeModifier: 100 },
    } as Partial<UnitStats>),
  ],
  // The ninja again, drawn with a puppet whose Ability lands at 0.3s.
  [
    "shinobi",
    stats({
      name: "shinobi",
      allyAbility: { swapWithAlly: true, rangeModifier: 100 },
    } as Partial<UnitStats>),
  ],
  // A soul-leecher with no upgrade art for its tiers.
  [
    "ghoul",
    stats({
      name: "ghoul",
      soulLeech: true,
      attack: { ...stats().attack, leechPct: 0.5 },
    }),
  ],
  // Units drawn with CHAMPION_XML, which has every attack and flinch
  // variant: one with its own melee and ranged clips, one with no clip
  // of its own, one whose melee clip isn't an attack at all, a
  // dual-wielder, a magic user, and two to hit - one armoured.
  [
    "champion",
    stats({
      name: "champion",
      maxRange: 3,
      attack: {
        ...stats().attack,
        meleeAnim: "AttackMelee",
        rangedAnim: "AttackThrow",
      },
    }),
  ],
  ["brawler", stats({ name: "brawler" })],
  [
    "dancer",
    stats({
      name: "dancer",
      attack: { ...stats().attack, meleeAnim: "Dance" },
    }),
  ],
  ["twinblade", stats({ name: "twinblade", canDualWield: true })],
  // A TF2 unit the respawn token sends back to the dock (TROOPER_XML),
  // with Hitpoints that aren't a multiple of 5: a respawn rounds them.
  ["trooper", stats({ name: "trooper", hitpoints: 803 })],
  ["mage", stats({ name: "mage", damageType: "magic" })],
  ["target", stats({ name: "target" })],
  ["armored", stats({ name: "armored", defense: 10 })],
  // Drawn with CELEBRANT_XML.
  ["hero", stats({ name: "hero" })],
  ["villain", stats({ name: "villain" })],
  ["monk", stats({ name: "monk" })],
  // Drawn like the sorcerer, but its spark names a bone its clip lacks.
  ["stray", stats({ name: "stray" })],
  // A healer whose heal effect comes off a bone (like the medic's beam).
  [
    "medic",
    stats({
      name: "medic",
      maxRange: 2,
      heal: {
        reviveFraction: 0.5,
        bindingHeal: 0,
        rangeMultiplier: 1,
        allowFullHealthTarget: false,
        allowCrystalHealing: false,
        attachOnHeal: [],
        linkedFullHealthAttach: null,
        allowFullHealthLinkedTarget: true,
      },
    } as Partial<UnitStats>),
  ],
  // The second weapon a dual-wielder can carry, as database.xml lists it.
  ["twinsword", stats({ name: "twinsword", canDualWield: true })],
]);

function item(over: Partial<PowerupInfo>): PowerupInfo {
  return {
    kind: "gear",
    itemClass: "",
    helperIcon: null,
    deployTarget: "unit",
    deployRelation: "ally",
    deployTargetState: "alive",
    deployDamaged: false,
    deployCrystals: false,
    overrideEquippable: false,
    equipsOverExisting: false,
    heal: null,
    consumedOnUse: false,
    upgradesPuppet: false,
    destroysGearClass: null,
    transferToAllies: null,
    deployCost: 1,
    respawn: false,
    vaporize: false,
    sprouts: null,
    buff: null,
    power: 0,
    aoeRadius: 0,
    bonusRange: { xMin: 0, xMax: 0, yMin: 0, yMax: 0 },
    asymmetricTargeting: false,
    damageType: "physical",
    // A cast's blast falls off by its conservation, which the AttackInfo
    // constructor starts at 1 - the full hit - as the loader does.
    attack: { ...stats().attack, aoeDamageConservation: 1 },
    equipAnim: null,
    equipCategory: null,
    deployEffect: null,
    deploySound: null,
    selectSound: null,
    pickUpSound: null,
    ...over,
  };
}

/** A piece of gear named `name` whose buff raises max HP x1.1, as database.xml's resist helm and plates do. */
function maxHpGear(
  name: string,
  equipCategory: string,
  ...more: BuffSpec["effects"]
): PowerupInfo {
  return item({
    itemClass: "Gear",
    equipCategory,
    buff: {
      ...buff(name),
      effects: [
        {
          kind: "modifyStat",
          stat: "maxHitpoints",
          mode: "multiply",
          value: 1.1,
        },
        ...more,
      ],
    },
  });
}

/** Units' own sounds. The squire's are only ever loaded, never played, the same way as the banner's. */
const UNIT_SOUNDS = new Map<string, UnitSounds>([
  [
    "knight",
    {
      selectSound: "sound/Knight_Select.mp3",
      pickUpSound: "sound/Knight_PickUp.mp3",
      deploySound: "sound/Knight_Deploy.mp3",
    },
  ],
  [
    "squire",
    {
      selectSound: "sound/Squire_Select.mp3",
      pickUpSound: "sound/Squire_PickUp.mp3",
      deploySound: "sound/Squire_Deploy.mp3",
    },
  ],
]);

/** The dock items every test board knows: gear, a potion, and two spells. */
const POWERUPS = new Map<string, PowerupInfo>([
  [
    "sword",
    item({
      itemClass: "Gear: Weapon",
      equipCategory: "weapon",
      buff: buff("sword"),
      equipAnim: "UpgradeWeapon",
      deploySound: "sound/Equip_Sword.mp3",
      pickUpSound: "sound/Touch_Sword.mp3",
    }),
  ],
  // The upgrader's heal staples it on (see DATABASE) - its own dock
  // clink is for the dock alone.
  [
    "gun",
    item({
      itemClass: "Gear: Weapon",
      equipCategory: "weapon",
      buff: buff("gun"),
      equipAnim: "UpgradeWeapon",
      deploySound: "sound/Equip_Gun.mp3",
    }),
  ],
  // What the linker's link leaves on its ally (see DATABASE).
  ["uber", item({ kind: "buff", buff: UBER, equipAnim: "UpgradeScroll" })],
  // The warrior's Bloodrage (see DATABASE): every buff is an entity too.
  ["bloodrageBuff", item({ kind: "buff", buff: RAGE })],
  ["shield", item({ kind: "buff", buff: SHIELDS })],
  // The marksman's crouch (see DATABASE).
  ["snipe", item({ kind: "buff", buff: SNIPE, upgradesPuppet: true })],
  // The Sunscour's buffs.
  ["glint", item({ kind: "buff", buff: GLINT })],
  ["buried", item({ kind: "buff", buff: BURIED })],
  ["hold", item({ kind: "buff", buff: HOLD })],
  [
    "risingCharm",
    item({
      kind: "buff",
      buff: { ...buff("risingCharm"), aura: "RisingExit" },
    }),
  ],
  ["scrollGlow", item({ kind: "buff", buff: SCROLL_GLOW })],
  ["meatGlow", item({ kind: "buff", buff: MEAT_GLOW })],
  ["potionGlow", item({ kind: "buff", buff: POTION_GLOW })],
  // A weapon a dual-wielder carries as its second (see DATABASE).
  [
    "twinsword",
    item({
      itemClass: "Gear: Weapon",
      equipCategory: "weapon",
      buff: buff("twinsword"),
    }),
  ],
  // Gear whose sounds no other test plays, so the one test that looks for
  // them being loaded at start sees them fetched.
  [
    "banner",
    item({
      selectSound: "sound/Banner_Select.mp3",
      pickUpSound: "sound/Banner_PickUp.mp3",
      deploySound: "sound/Banner_Deploy.mp3",
    }),
  ],
  [
    "armor",
    item({
      itemClass: "Gear: Armor",
      equipCategory: "armor",
      buff: buff("armor"),
    }),
  ],
  // Gear with database.xml's max HP effect, x1.1 (100 on a 1000 HP unit).
  ["resistHelm", maxHpGear("resistHelm", "helm")],
  // And database.xml's spike armor sends a third of a hit back.
  [
    "spikePlate",
    maxHpGear("spikePlate", "armor", {
      kind: "modifyStat",
      stat: "spikes",
      mode: "add",
      value: 33,
    }),
  ],
  [
    "potion",
    item({
      kind: "buff",
      deployDamaged: true,
      deployTargetState: "any",
      heal: { amount: 300, reviveFraction: 0.5 },
      consumedOnUse: true,
      buff: buff("potion"),
      deploySound: "sound/Potion.mp3",
    }),
  ],
  // database.xml's combo potion: heals its ally 1000, and stays on it -
  // its next strike one further along a combo - until its next attack.
  [
    "comboPotion",
    item({
      kind: "buff",
      heal: { amount: 1000, reviveFraction: 0 },
      buff: {
        ...buff("comboPotion"),
        effects: [{ kind: "superCombo" }],
        consume: "onAttack",
      },
    }),
  ],
  // database.xml's TF2 respawn token: free, on a knocked-out ally, which it
  // sends back to the dock.
  [
    "respawnToken",
    item({
      kind: "power",
      deployTargetState: "dead",
      deployCost: 0,
      respawn: true,
    }),
  ],
  // Like database.xml's, its blast stomps the bodies in it (<Vaporize/>).
  [
    "inferno",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 300,
      aoeRadius: 1,
      damageType: "magic",
      deploySound: "sound/Inferno.mp3",
      vaporize: true,
    }),
  ],
  // The Wildwood's Wild Growth: what lies in its blast grows into Saplings.
  [
    "overgrowth",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 200,
      aoeRadius: 1,
      damageType: "magic",
      sprouts: "sapling",
    }),
  ],
  // database.xml's dragon: 600 at the square aimed at and the three before
  // it, falling off by 0.75 a square, turned round for player 1.
  [
    "dragon",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 600,
      damageType: "magic",
      bonusRange: { xMin: -3, xMax: 0, yMin: 0, yMax: 0 },
      asymmetricTargeting: true,
      attack: { ...stats().attack, aoeDamageConservation: 0.75 },
      deployEffect: "fx/dragon",
    }),
  ],
  // Triples its wearer's power: enough for a big attack.
  [
    "rage",
    item({
      kind: "buff",
      buff: {
        ...buff("rage"),
        effects: [
          { kind: "modifyStat", stat: "power", mode: "multiply", value: 3 },
        ],
      },
    }),
  ],
  [
    "scroll",
    item({ kind: "buff", buff: { ...buff("scroll"), aura: "Weaken" } }),
  ],
  // database.xml's sandvich: heals 500 and adds 2 to its ally's next move,
  // which uses it up. Its aura is the one these tests have art for.
  [
    "sandvich",
    item({
      kind: "buff",
      heal: { amount: 500, reviveFraction: 0 },
      buff: {
        ...buff("sandvich"),
        aura: "Weaken",
        effects: [
          { kind: "modifyStat", stat: "moveRange", mode: "add", value: 2 },
        ],
        consume: "onMove",
      },
    }),
  ],
  // The other power whose hits land column by column (see castHitDelay),
  // besides the dragon: reaching a tile either side of where it's cast, it
  // pushes what it hits two squares aside.
  [
    "typhoon",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 100,
      aoeRadius: 1,
      attack: { ...item({}).attack, knockback: 2 },
    }),
  ],
  // The real typhoon's kind: a push that does no damage.
  [
    "gust",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      aoeRadius: 10,
      attack: { ...stats().attack, knockback: 2 },
    }),
  ],
  // A spell whose hit leaves a Weaken debuff on what it hits.
  [
    "hex",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 50,
      attack: {
        ...stats().attack,
        attachOnHit: [{ ...buff("hex"), aura: "Weaken" }],
      },
    }),
  ],
  // A spell with its own cast effect.
  [
    "blast",
    item({
      kind: "power",
      deployTarget: "gameBoard",
      deployRelation: null,
      power: 100,
      deployEffect: "fx/blast",
    }),
  ],
  ...(["flare", "smoulder", "frozen"] as const).map(
    (name) =>
      [
        name,
        item({
          kind: "power",
          deployTarget: "gameBoard",
          deployRelation: null,
          power: 100,
          deployEffect: `fx/${name}`,
        }),
      ] as const,
  ),
  [
    "pulverizer",
    item({
      kind: "power",
      deployRelation: "enemy",
      power: 100,
      destroysGearClass: "Gear: Armor",
    }),
  ],
  // Soul Harvest's like: what its blast takes goes to the caster's side,
  // onto their max HP too. The siphon shares it without raising max HP.
  ...(
    [
      ["harvest", true],
      ["siphon", false],
    ] as const
  ).map(
    ([name, raisesMaxHp]) =>
      [
        name,
        item({
          kind: "power",
          deployTarget: "gameBoard",
          deployRelation: null,
          power: 400,
          aoeRadius: 1,
          damageType: "magic",
          transferToAllies: { fraction: 1, raisesMaxHp, reviveMultiplier: 1 },
        }),
      ] as const,
  ),
]);

function projectile(over: Partial<ProjectileSpec>): ProjectileSpec {
  return {
    art: null,
    puppetPath: null,
    moveType: "direct",
    orient: "direction",
    speed: 600, // 10 tiles a second
    accelerationRate: 0,
    arcHeight: 0,
    spinRevsPerSec: 0,
    impactEffect: null,
    art2: null,
    launchArt: null,
    launchArt2: null,
    hideForBigAttack: false,
    big: null,
    ...over,
  };
}

/** What each ranged unit fires. */
const PROJECTILES = new Map<string, ProjectileSpec>([
  [
    "archer",
    projectile({
      art: "test/arrow.png",
      impactEffect: "test/impact",
      launchArt: "test/flash.png",
    }),
  ],
  // A tumbling lob: Arc + Spin, its arc a tile high.
  [
    "lobber",
    projectile({
      art: "test/axe.png",
      moveType: "arc",
      orient: "spin",
      arcHeight: 60,
      spinRevsPerSec: 2,
    }),
  ],
  ["grenadier", projectile({ puppetPath: "proj/grenade" })],
  // A chain: two bolt frames to flicker across each hop, and a burst on
  // each unit it reaches.
  ["shaman", projectile({ moveType: "chain", launchArt: "test/bolt1.png" })],
  // A shot with a puppet launch effect, like the pyro's flame.
  [
    "sorcerer",
    projectile({ art: "test/arrow.png", launchArt: "fx/flame.Puppet" }),
  ],
  ...["wizard", "stormleech", "windblade"].map(
    (name) =>
      [
        name,
        projectile({
          moveType: "chain",
          art: "test/burst.png",
          launchArt: "test/bolt1.png",
          launchArt2: "test/bolt2.png",
        }),
      ] as const,
  ),
  // A tile a second: two tiles would take 2s.
  ["slowpoke", projectile({ art: "test/arrow.png", speed: 60 })],
  ["slowhexer", projectile({ art: "test/arrow.png", speed: 60 })],
  // A big attack fires something else (the pyro's fireball)...
  [
    "pyro",
    projectile({
      art: "test/arrow.png",
      big: projectile({ art: "test/axe.png" }),
    }),
  ],
  // The sorcerer's flame, from a unit drawn with the test puppet, whose
  // clips have no launch point.
  [
    "flamer",
    projectile({ art: "test/arrow.png", launchArt: "fx/flame.Puppet" }),
  ],
  // ...or nothing at all (the archer's arrow).
  ["sniper", projectile({ art: "test/arrow.png", hideForBigAttack: true })],
  // The impaler's harpoon.
  ["harpooner", projectile({ art: "test/arrow.png" })],
  ["stabber", projectile({ art: "test/arrow.png" })],
  // The necromancer's bolt.
  ["necromancer", projectile({ art: "test/arrow.png" })],
  ["axethrower", projectile({ art: "test/axe.png" })],
  // A bolt she'd throw at a living target, never at a body she blows up.
  ["witch", projectile({ art: "test/arrow.png" })],
  ["volleyer", projectile({ art: "test/arrow.png" })],
  // The grenade again, with no sound of its own...
  ["rocker", projectile({ puppetPath: "proj/rock" })],
  // A shot with neither art nor a puppet to draw it.
  ["dud", projectile({})],
  // ...and with a fuse no other test plays (see UNIT_SOUNDS).
  ["bomber", projectile({ puppetPath: "proj/bomb" })],
]);

function settings(over: Partial<GameSettings> = {}): GameSettings {
  return {
    boardWidth: 9,
    boardHeight: 5,
    actionPointsPerTurn: 5,
    actionCosts: { Move: 1, Attack: 1, Heal: 1 },
    knockoutDeathThreshold: 1,
    premiumTileAmounts: { power: 100, defense: 20, resist: 20, speed: 2 },
    useVictoryHealthPool: true,
    initialUnitWeighting: 3,
    ...over,
  };
}

function placed(
  name: string,
  x: number,
  y: number,
  player = 0,
  over: Partial<PreplacedUnit> = {},
): PreplacedUnit {
  return {
    name,
    x,
    y,
    player,
    healthFraction: 1,
    knockedOut: false,
    enraged: false,
    victoryHealthPool: false,
    equip: [],
    ...over,
  };
}

function puzzle(
  preplace: PreplacedUnit[],
  over: Partial<PuzzleData> = {},
): PuzzleData {
  return {
    includeTeams: [],
    boardArt: null,
    preplace,
    premiumTiles: [],
    hand: [],
    deployZone: [],
    script: { onStart: [] },
    ...over,
  };
}

/** A knight with an archer behind it and an orc in front - the board most tests play on. */
const STANDARD = [
  placed("knight", 2, 2),
  placed("archer", 2, 3),
  placed("orc", 3, 2, 1),
];

/** Every sound file the board starts playing, in order. */
const played: string[] = [];
/** Every sound file stopped while playing, in order. */
const stopped: string[] = [];
/** Every sound file started looping, in order. */
const looped: string[] = [];
/**
 * Every fade a sound's volume was given, in order: whose volume it is (its
 * file is filled in once its source is wired to it, after a fade-in has been
 * set), the volume it heads for, and over how many seconds.
 */
const fades: [{ file: string }, number, number][] = [];

// jsdom has no Web Audio. This stands in for the AudioContext sound.ts
// makes on first use: a served sound "decodes" to its own URL, and each one
// started is noted in `played`. Its clock stands still at 0, so a fade's
// end time is its length.
class FakeAudioContext {
  destination = {};
  state = "running";
  currentTime = 0;
  async resume(): Promise<void> {}
  async decodeAudioData(bytes: ArrayBuffer): Promise<{ url: string }> {
    return { url: new TextDecoder().decode(bytes) };
  }
  createGain() {
    const gain = {
      value: 1,
      file: "",
      setValueAtTime: (value: number) => (gain.value = value),
      linearRampToValueAtTime: (value: number, at: number) =>
        fades.push([gain, value, at]),
      cancelScheduledValues: () => {},
    };
    return { gain, connect: (node: unknown) => node };
  }
  createBufferSource() {
    const source = {
      buffer: null as { url: string } | null,
      playbackRate: { value: 1 },
      loop: false,
      connect: (node: ReturnType<FakeAudioContext["createGain"]>) => {
        node.gain.file = source.buffer!.url;
        return node;
      },
      start: () => {
        played.push(source.buffer!.url);
        if (source.loop) looped.push(source.buffer!.url);
      },
      stop: () => stopped.push(source.buffer!.url),
    };
    return source;
  }
}
Object.defineProperty(globalThis, "AudioContext", {
  configurable: true,
  writable: true,
  value: FakeAudioContext,
});

/** Whether `file` (as the game names it, e.g. "sound/X.mp3") has been played. */
const heard = (file: string) => played.some((url) => url.endsWith(`/${file}`));

// The one puppet every unit type is drawn with when a test gives it art
// (see board()'s `puppets`): a single sprite on BoneRoot, and a clip per
// animation lasting as long as CLIP_SECONDS says. Its Attack lands at 0.5s,
// with a swing sound there too.
const TEST_PUPPET_XML = `<Puppet>
  <SizeX>100</SizeX>
  <SizeY>120</SizeY>
  <CornerOffsetX>-50</CornerOffsetX>
  <CornerOffsetY>0</CornerOffsetY>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="test/Idle"/>
  <Anim type="IdleFull" name="test/IdleFull"/>
  <Anim type="IdleActive" name="test/IdleActive"/>
  <Anim type="Move" name="test/Move"/>
  <Anim type="Deploy" name="test/Deploy"/>
  <Anim type="Attack" name="test/Attack">
    <Tag Type="Attack" Time="0.5"/>
    <Tag Type="PlaySound" Time="0.5" Filename="sound/Test_Swing.mp3"/>
  </Anim>
  <Anim type="Damaged" name="test/Damaged"/>
  <Anim type="KnockedOut" name="test/KnockedOut"/>
  <Anim type="KnockedOutIdle" name="test/KnockedOutIdle"/>
  <Anim type="Revived" name="test/Revived"/>
</Puppet>`;
// A won challenge's celebration burst, the same way: its Play clip starts
// a looping theme, then it settles into its Idle (the fade-in below).
const CELEBRATION_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneFade" defaultAttachment="body"/>
  <Anim type="Play" name="fx/Play">
    <Tag Type="PlaySound" Time="0" Filename="sound/Test_Theme.mp3" loop="true"/>
  </Anim>
  <Anim type="Idle" name="fx/FadeIn"/>
</Puppet>`;
/**
 * A 2s rest loop that fades in a part on BoneFade from nothing: the part's
 * opacity is half how far into the loop it is. Play clips leave it fully
 * opaque, so a frame's pose shows which clip is up, and where in it.
 */
const FADE_IN_CLIP =
  `<clip name="c"><node name="BoneFade">` +
  `<frame time="0" alpha="0"/>` +
  `<frame time="2" alpha="256"/>` +
  `</node></clip>`;
/** How opaque a fade-in part is, `t` seconds into its loop. */
const fadedTo = (t: number) => (t % 2) / 2;
function near(actual: number, expected: number, message?: string): void {
  ok(Math.abs(actual - expected) < 1e-9, message ?? `${actual} != ${expected}`);
}
const CLIP_SECONDS: Record<string, number> = {
  Deploy: 0.4,
  UpgradeWeapon: 1,
  UpgradeScroll: 1,
  AttackMove: 0.8,
  Ability2: 0.3,
  AbilityBig: 0.3,
  Birth: 0.6,
  Revived: 0.5,
  Consume: 1,
  Play: 1,
  Ability: 0.3,
  Idle: 1,
  IdleFull: 1,
  IdleActive: 0.5,
  Move: 0.8,
  Attack: 1,
  Damaged: 0.6,
  KnockedOut: 0.8,
  KnockedOutIdle: 1,
  Select: 0.5,
  PickedUp: 0.5,
  Sleep: 1,
  AttackMelee: 1,
  AttackThrow: 1,
  GainBloodRage: 1.25,
  AttackBig: 1,
  AttackBigMelee: 1,
  AttackUpgrade: 1,
  DamagedMagic: 0.6,
  DamagedMagicBig: 0.6,
  DamagedUpgrade: 0.6,
  Cheer: 1,
  Defeated: 1,
  Defeated2: 1,
  Defeated3: 1,
  Defeated4: 1,
  Defeated5: 1,
  Death: 1,
};
const clipXml = (seconds: number) =>
  `<clip name="c"><node name="BoneRoot">` +
  `<frame time="0" scaleX="1" scaleY="1"/>` +
  `<frame time="${seconds}" scaleX="1" scaleY="1"/>` +
  `</node></clip>`;
/** Its one texture, which loads. */
const PUPPET_ART = { "test/body.png": { w: 10, h: 10 } };
// The TF2 train (served as the TrainHazard's puppet) and its switch (the
// SendTrain square's), each showing one picture at rest and another while
// its Play is on: "run" and "lit". The train's Play starts its sound.
const TRAIN_XML = `<Puppet>
  <Attachment name="run" textureName="train/run.png"/>
  <Attachment name="rest" textureName="train/rest.png"/>
  <Part type="Car" bone="BoneRoot" defaultAttachment="rest"/>
  <Anim type="Play" name="train/Run">
    <Tag Type="PlaySound" Time="0" Filename="sound/Test_TrainPass.mp3"/>
    <Tag Type="OverrideAttachment" Time="0" Part="Car" Attachment="run"/>
  </Anim>
  <Anim type="Idle" name="train/Rest"/>
</Puppet>`;
const SWITCH_XML = `<Puppet>
  <Attachment name="off" textureName="train/off.png"/>
  <Attachment name="lit" textureName="train/lit.png"/>
  <Part type="Lamp" bone="BoneRoot" defaultAttachment="off"/>
  <Anim type="Idle" name="train/SwitchIdle"/>
  <Anim type="Play" name="train/SwitchPlay">
    <Tag Type="OverrideAttachment" Time="0" Part="Lamp" Attachment="lit"/>
  </Anim>
</Puppet>`;
const TRAIN_CLIP_SECONDS: Record<string, number> = {
  Run: 1,
  Rest: 1,
  SwitchIdle: 1,
  SwitchPlay: 3,
};
const TRAIN_ART = Object.fromEntries(
  ["run", "rest", "off", "lit"].map((look) => [
    `train/${look}.png`,
    { w: 20, h: 40 },
  ]),
);
// A rack tile's puppet, with a picture for each thing a tile does on the
// rack, so a test can see which clip is up and where in it. Its 1s
// IdleFull blinks for the back half; its Select and PickedUp (0.5s each)
// show their own picture from 0.25s in; its Sleep shows its own throughout.
const TILE_PUPPET_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Attachment name="blink" textureName="tile/blink.png"/>
  <Attachment name="selected" textureName="tile/selected.png"/>
  <Attachment name="picked" textureName="tile/picked.png"/>
  <Attachment name="asleep" textureName="tile/asleep.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="test/Idle"/>
  <Anim type="IdleFull" name="test/IdleFull">
    <Tag Type="OverrideAttachment" Time="0.5" Part="Body" Attachment="blink"/>
  </Anim>
  <Anim type="Select" name="test/Select">
    <Tag Type="OverrideAttachment" Time="0.25" Part="Body" Attachment="selected"/>
  </Anim>
  <Anim type="PickedUp" name="test/PickedUp">
    <Tag Type="OverrideAttachment" Time="0.25" Part="Body" Attachment="picked"/>
  </Anim>
  <Anim type="Sleep" name="test/Sleep">
    <Tag Type="OverrideAttachment" Time="0" Part="Body" Attachment="asleep"/>
  </Anim>
</Puppet>`;
const TILE_ART = {
  ...PUPPET_ART,
  "tile/blink.png": { w: 10, h: 10 },
  "tile/selected.png": { w: 10, h: 10 },
  "tile/picked.png": { w: 10, h: 10 },
  "tile/asleep.png": { w: 10, h: 10 },
};
/** A tile whose 0.5s Revived clip shows "revived" and plays its own sound at 0, as every TF2 unit's plays Game_Revive. */
const TROOPER_XML = TILE_PUPPET_XML.replace(
  '<Attachment name="asleep" textureName="tile/asleep.png"/>',
  '<Attachment name="asleep" textureName="tile/asleep.png"/>' +
    '<Attachment name="revived" textureName="tile/revived.png"/>',
).replace(
  "</Puppet>",
  '<Anim type="Revived" name="test/Revived">' +
    '<Tag Type="OverrideAttachment" Time="0" Part="Body" Attachment="revived"/>' +
    '<Tag Type="PlaySound" Time="0" Filename="sound/Trooper_Revive.mp3"/>' +
    "</Anim></Puppet>",
);
const TROOPER_ART = { ...TILE_ART, "tile/revived.png": { w: 10, h: 10 } };
/** The test puppet plus every attack variant (each landing at 0.5s, like its Attack), every flinch, and a Death. */
const CHAMPION_XML = TEST_PUPPET_XML.replace(
  "</Puppet>",
  ["AttackMelee", "AttackThrow", "AttackBig", "AttackBigMelee", "AttackUpgrade"]
    .map(
      (name) =>
        `  <Anim type="${name}" name="test/${name}"><Tag Type="Attack" Time="0.5"/></Anim>\n`,
    )
    .join("") +
    ["DamagedMagic", "DamagedMagicBig", "DamagedUpgrade", "Death"]
      .map((name) => `  <Anim type="${name}" name="test/${name}"/>\n`)
      .join("") +
    "</Puppet>",
);
/** The test puppet plus an UpgradeWeapon clip with its own sound, the way every TF2 unit's has TF2_WeaponUpgrade.mp3, and an UpgradeScroll clip. */
const RECRUIT_XML = TEST_PUPPET_XML.replace(
  "</Puppet>",
  `  <Anim type="UpgradeWeapon" name="test/UpgradeWeapon">
    <Tag Type="PlaySound" Time="0" Filename="sound/Test_Upgrade.mp3"/>
  </Anim>
  <Anim type="UpgradeScroll" name="test/UpgradeScroll"/>
</Puppet>`,
);
/**
 * The linker's puppet: a body, and on BoneLaunchpoint a glow - a puppet of
 * its own (GLOWFX_XML) - that shows only with the "link" category, the way
 * the TF2 medic's muzzle glow does. Every clip of it (LINK_CLIP) holds
 * BoneLaunchpoint 30 right and 40 up.
 */
const LINKER_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Attachment name="glow" puppetName="link/glowfx"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Part type="Glow" bone="BoneLaunchpoint" defaultAttachment="">
    <Replacement category="link" attachment="glow"/>
  </Part>
  <Anim type="Idle" name="link/Idle"/>
  <Anim type="Ability" name="link/Ability"><Tag Type="Attack" Time="0.3"/></Anim>
</Puppet>`;
const LINK_CLIP =
  `<clip name="c">` +
  `<node name="BoneRoot"><frame time="0" scaleX="1" scaleY="1"/>` +
  `<frame time="1" scaleX="1" scaleY="1"/></node>` +
  `<node name="BoneLaunchpoint">` +
  `<frame time="0" translationX="30" translationY="40" scaleX="1" scaleY="1"/>` +
  `<frame time="1" translationX="30" translationY="40" scaleX="1" scaleY="1"/>` +
  `</node></clip>`;
/** The glow's own puppet: a spark its 1s Idle slides from 0 to 20 right. */
const GLOWFX_XML = `<Puppet>
  <Attachment name="spark" textureName="test/glow.png"/>
  <Part type="Spark" bone="BoneSpark" defaultAttachment="spark"/>
  <Anim type="Idle" name="glowfx/Idle"/>
</Puppet>`;
const GLOWFX_CLIP =
  `<clip name="c"><node name="BoneSpark">` +
  `<frame time="0" translationX="0" translationY="0" scaleX="1" scaleY="1"/>` +
  `<frame time="1" translationX="20" translationY="0" scaleX="1" scaleY="1"/>` +
  `</node></clip>`;
/** A dock tile with GLOWFX_XML on it all the time, the way the pyro's pilot light is. */
const PILOT_XML = TEST_PUPPET_XML.replace(
  '  <Part type="Body"',
  '  <Attachment name="flame" puppetName="link/glowfx"/>\n' +
    '  <Part type="Flame" bone="BoneRoot" defaultAttachment="flame"/>\n' +
    '  <Part type="Body"',
);
/** Where `pose`'s glow spark has its own bone slid to this frame - the x of the translate its bone puts first, after its part's. */
const sparkAt = (pose: PuppetPose | undefined) => {
  const spark = (pose ?? []).find((part) =>
    srcOf(part.image).endsWith("/test/glow-hd.png"),
  )!;
  // Its part's placement comes first, with three translates of its own (its
  // bone's key, its attachment's offset, and an empty centring - see
  // attachmentTransformOps); the fourth is the spark's own bone.
  const ops = spark.ops.filter((op) => op.op === "translate");
  return (ops[3] as { x: number }).x;
};
/**
 * A linker whose clips each slide its body from one place to another, so a
 * frame shows how much of each clip it's mixing: its 1s Idle slides
 * BoneRoot from 0 to 100 right, its 0.5s IdleActive from 200 to 250, and
 * its 0.3s Ability from 400 to 430. Its BoneLaunchpoint is 10 right in both
 * idles and 60 right in Ability.
 */
const FADER_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="fader/Idle"/>
  <Anim type="IdleActive" name="fader/IdleActive"/>
  <Anim type="Ability" name="fader/Ability"><Tag Type="Attack" Time="0.3"/></Anim>
</Puppet>`;
const slide = (seconds: number, from: number, to: number, launch: number) =>
  `<clip name="c">` +
  `<node name="BoneRoot">` +
  `<frame time="0" translationX="${from}" scaleX="1" scaleY="1"/>` +
  `<frame time="${seconds}" translationX="${to}" scaleX="1" scaleY="1"/>` +
  `</node>` +
  `<node name="BoneLaunchpoint">` +
  `<frame time="0" translationX="${launch}" scaleX="1" scaleY="1"/>` +
  `<frame time="${seconds}" translationX="${launch}" scaleX="1" scaleY="1"/>` +
  `</node></clip>`;
const FADER_CLIPS: Record<string, string> = {
  Idle: slide(1, 0, 100, 10),
  IdleActive: slide(0.5, 200, 250, 10),
  Ability: slide(0.3, 400, 430, 60),
};
/**
 * The marksman's puppet, standing or crouched, each of its clips holding its
 * body somewhere else (MARKSMAN_CLIPS), so a frame shows which one it's in:
 * the two looks differ in their idle and their Attack, as the TF2 sniper's
 * do, and kneel, walk and flinch the same.
 */
const marksmanXml = (look: "Stand" | "Kneel") => `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="snipe/${look}"/>
  <Anim type="Attack" name="snipe/${look}Attack"><Tag Type="Attack" Time="0.5"/></Anim>
  <Anim type="Ability" name="snipe/Ability"/>
  <Anim type="Ability2" name="snipe/Ability2"/>
  <Anim type="Move" name="snipe/Move"/>
  <Anim type="Damaged" name="snipe/Damaged"/>
  <Anim type="IdleActive" name="snipe/IdleActive"/>
</Puppet>`;
const MARKSMAN_CLIPS: Record<string, string> = {
  Stand: slide(1, 0, 0, 0),
  Kneel: slide(1, 100, 100, 0),
  StandAttack: slide(1, 200, 200, 0),
  KneelAttack: slide(1, 300, 300, 0),
  // On its way down.
  Ability: slide(0.3, 0, 90, 0),
  // And getting up.
  Ability2: slide(0.8, 600, 680, 0),
  Move: slide(0.8, 400, 400, 0),
  Damaged: slide(0.6, 500, 500, 0),
  IdleActive: slide(1, 700, 700, 0),
};
/** How far right `pose`'s body is: its bone's own translate, the first of its part's. */
const bodyAt = (pose: PuppetPose | undefined) => {
  const body = (pose ?? []).find((part) =>
    srcOf(part.image).endsWith("/test/body-hd.png"),
  )!;
  return (body.ops.find((op) => op.op === "translate") as { x: number }).x;
};
/** The beam's two layers, its mask, and the linker's body and glow, all loading. */
const BEAM_ART = {
  ...PUPPET_ART,
  "test/glow.png": { w: 10, h: 10 },
  "beam/back.png": { w: 128, h: 64 },
  "beam/front.png": { w: 128, h: 64 },
  "MedicHealFX_Mask01.png": { w: 128, h: 64 },
};
/** The test puppet plus a Cheer that changes picture halfway through its 1s, and two ways to be beaten. */
const CELEBRANT_XML = TEST_PUPPET_XML.replace(
  '  <Part type="Body"',
  '  <Attachment name="cheer" textureName="test/cheer.png"/>\n  <Part type="Body"',
).replace(
  "</Puppet>",
  `  <Anim type="Cheer" name="test/Cheer">
    <Tag Type="OverrideAttachment" Time="0.5" Part="Body" Attachment="cheer"/>
  </Anim>
  <Anim type="Defeated" name="test/Defeated"/>
  <Anim type="Defeated2" name="test/Defeated2"/>
  <Anim type="Defeated3" name="test/Defeated3"/>
  <Anim type="Defeated4" name="test/Defeated4"/>
  <Anim type="Defeated5" name="test/Defeated5"/>
</Puppet>`,
);
/** The same, without a Defeated5 - like the JiangHu units. */
const NO_DEFEATED5_XML = CELEBRANT_XML.replace(
  '  <Anim type="Defeated5" name="test/Defeated5"/>\n',
  "",
);
const CELEBRANT_ART = { ...PUPPET_ART, "test/cheer.png": { w: 10, h: 10 } };
/** A cast effect with no Play clip, only its Idle: the fade-in. */
const SMOULDER_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneFade" defaultAttachment="body"/>
  <Anim type="Idle" name="fx/FadeIn"/>
</Puppet>`;
/** The test puppet, but its attack hits twice: at 0.3s, then 0.6s. */
const GUNNER_XML = TEST_PUPPET_XML.replace(
  '<Tag Type="Attack" Time="0.5"/>',
  '<Tag Type="Attack" Time="0.3"/><Tag Type="Attack" Time="0.6"/>',
);

// The wraith, one puppet per tier (1, then the upgrades 2-4), each with its
// own picture so a test can see which is up. Its Consume (1s) takes a body
// at 0.7s; its Ability is the flourish after one that climbs a tier.
const wraithXml = (tier: number) => `<Puppet>
  <Attachment name="body" textureName="wraith/w${tier}.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="test/Idle"/>
  <Anim type="IdleFull" name="test/IdleFull"/>
  <Anim type="IdleActive" name="test/IdleActive"/>
  <Anim type="Attack" name="test/Attack"><Tag Type="Attack" Time="0.5"/></Anim>
  <Anim type="Consume" name="test/Consume"><Tag Type="Attack" Time="0.7"/></Anim>
  <Anim type="Birth" name="test/Birth"/>
  <Anim type="Ability" name="test/Ability"/>
</Puppet>`;
// A unit whose animations spawn effects. Its Attack spawns an untied swish
// at its feet at 0.2s and a spark at its hand bone at 0.3s, and lands at
// 0.5s; its Ability (a heal) spawns a glow at 0.1s and lands at 0.3s; its resting IdleFull
// carries an untied tag and a sound too, neither of which must ever fire. The Attack clip keys
// BoneHand at (20, 30) and BoneLaunchpoint at (40, 50), +y up - so (20, -30)
// and (40, -50) in the game's +y-down puppet space.
// The sorcerer's box is the wraith's: 100x120, its bottom-left corner 45
// left of and 12 below the art's origin. Hung from its anchor (0.5, 0.35 -
// ANCHOR_POINTS), its art stands 5 left of and 30 below its tile's centre.
const SORCERER_XML = `<Puppet>
  <SizeX>100</SizeX>
  <SizeY>120</SizeY>
  <CornerOffsetX>-45</CornerOffsetX>
  <CornerOffsetY>-12</CornerOffsetY>
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="sorc/Idle"/>
  <Anim type="IdleFull" name="sorc/Idle">
    <Tag Type="SpawnEffectGroup" Time="0.1" Filename="fx/idle"/>
    <Tag Type="PlaySound" Time="0.1" Filename="sound/Sorc_Hum.mp3"/>
  </Anim>
  <Anim type="Attack" name="sorc/Attack">
    <Tag Type="Attack" Time="0.5"/>
    <Tag Type="SpawnEffectGroup" Time="0.2" Filename="fx/swish"/>
    <Tag Type="SpawnEffectGroup" Time="0.3" Bone="BoneHand" Filename="fx/spark"/>
  </Anim>
  <Anim type="Ability" name="sorc/Ability">
    <Tag Type="Attack" Time="0.3"/>
    <Tag Type="SpawnEffectGroup" Time="0.1" Filename="fx/glow"/>
  </Anim>
</Puppet>`;
const bone = (name: string, x: number, y: number) =>
  `<node name="${name}">` +
  `<frame time="0" translationX="${x}" translationY="${y}" scaleX="1" scaleY="1"/>` +
  `<frame time="1" translationX="${x}" translationY="${y}" scaleX="1" scaleY="1"/>` +
  `</node>`;
const SORCERER_ATTACK_CLIP =
  `<clip name="c">` +
  bone("BoneRoot", 0, 0) +
  bone("BoneHand", 20, 30) +
  bone("BoneLaunchpoint", 40, 50) +
  `</clip>`;
// Every effect puppet: a 1s Play. The spark also has a sound at 0.1s and
// spawns an ember from its own root at 0.2s. The flare spawns two: an
// untied one at 0.1s, and one at 0.2s from a bone its clip doesn't have.
// The dragon, on the sorcerer's Attack clip for its bones, breathes fire
// from its hand at 0.2s.
const fxXml = (name: string) => `<Puppet>
  ${
    name === "spark"
      ? "<CornerOffsetX>150</CornerOffsetX><CornerOffsetY>10</CornerOffsetY>"
      : name === "ember"
        ? "<CornerOffsetX>20</CornerOffsetX>"
        : name === "typhoon"
          ? "<CornerOffsetX>10</CornerOffsetX><CornerOffsetY>75</CornerOffsetY>"
          : name === "corpse"
            ? "<CornerOffsetY>40</CornerOffsetY>"
            : name === "corpseBig"
              ? "<CornerOffsetY>60</CornerOffsetY>"
              : name === "flare"
                ? "<CornerOffsetY>5</CornerOffsetY>"
                : name === "flame"
                  ? "<CornerOffsetX>40</CornerOffsetX>"
                  : name === "tipped"
                    ? "<CornerOffsetX>30</CornerOffsetX>"
                    : name === "apRegen"
                      ? "<CornerOffsetX>6</CornerOffsetX><CornerOffsetY>20</CornerOffsetY>"
                      : ""
  }
  <Attachment name="body" textureName="test/body.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Play" name="${name === "dragon" ? "sorc/Attack" : "fx/Play"}">${
    name === "spark"
      ? `<Tag Type="PlaySound" Time="0.1" Filename="sound/Test_Spark.mp3"/>` +
        `<Tag Type="SpawnEffectGroup" Time="0.2" Bone="BoneRoot" Filename="fx/ember"/>`
      : name === "flare"
        ? `<Tag Type="SpawnEffectGroup" Time="0.1" Filename="fx/loose"/>` +
          `<Tag Type="SpawnEffectGroup" Time="0.2" Bone="BoneTip" Filename="fx/tipped"/>`
        : name === "dragon"
          ? `<Tag Type="SpawnEffectGroup" Time="0.2" Bone="BoneHand" Filename="fx/breath"/>`
          : ""
  }</Anim>
  <Anim type="Idle" name="fx/Idle"/>
</Puppet>`;
const UPGRADES = new Map([
  ["wraith", ["test/wraith2", "test/wraith3", "test/wraith4"]],
  ["warrior", ["test/warriorRage"]],
  ["mystic", ["test/mysticRage"]],
  ["marksman", ["test/marksmanCrouched"]],
]);
/**
 * A Tribe unit's puppet, in its calm look or its BloodRage upgrade's angry
 * one (a picture of that name): the test puppet, plus a 1.25s
 * GainBloodRage clip that spawns "fx/rageBurst" at once, with no bone, the
 * way every shipped one spawns FX-GainBloodRage, and a 0.3s Ability clip
 * for a heal.
 */
const ragerXml = (look: "calm" | "angry") =>
  TEST_PUPPET_XML.replace(
    '<Attachment name="body" textureName="test/body.png"/>',
    `<Attachment name="body" textureName="rage/${look}.png"/>`,
  ).replace(
    '<Anim type="Revived" name="test/Revived"/>',
    '<Anim type="Revived" name="test/Revived"/>' +
      '<Anim type="GainBloodRage" name="test/GainBloodRage">' +
      '<Tag Type="SpawnEffectGroup" Time="0" Filename="fx/rageBurst"/></Anim>' +
      '<Anim type="Ability" name="test/Ability"/>',
  );
const RAGE_ART = {
  ...PUPPET_ART,
  "rage/calm.png": { w: 10, h: 10 },
  "rage/angry.png": { w: 10, h: 10 },
};
/** The orcs, recognised by their warrior. */
const ORCS: CivInfo = {
  name: "orcs",
  id: 3,
  actionsPerTurn: 5,
  emblem: "",
  symbol: "",
  deck: ["warrior"],
};
// Every other type hangs from the default anchor, the middle of its box.
const ANCHOR_POINTS = new Map([
  ["crystal", { x: 0.5, y: 0.22 }],
  ["sorcerer", { x: 0.5, y: 0.35 }],
  ["knight", { x: 0.35, y: 0.5 }],
]);
const WRAITH_ART = Object.fromEntries(
  [1, 2, 3, 4].map((tier) => [`wraith/w${tier}.png`, { w: 10, h: 10 }]),
);

// The grenadier's grenade: a puppet whose one part has a weapon upgrade,
// and whose Idle carries the fuse's sound.
const GRENADE_XML = `<Puppet>
  <Attachment name="grenade" textureName="proj/grenade.png"/>
  <Attachment name="grenadeUp" textureName="proj/grenadeUp.png"/>
  <Part type="Weapon" bone="BoneRoot" defaultAttachment="grenade">
    <Replacement category="weapon" attachment="grenadeUp"/>
  </Part>
  <Anim type="Idle" name="proj/Idle">
    <Tag Type="PlaySound" Time="0.05" Filename="sound/Test_Fuse.mp3"/>
  </Anim>
</Puppet>`;
// The academy door: shut while idle, open for its Play (the end-of-turn
// throw, with a creak at 0.1s), lit for its Ability (a tile held over it).
// Each look its own picture, so a test can tell which one is up.
const DOOR_XML = `<Puppet>
  <Attachment name="closed" textureName="door/closed.png"/>
  <Attachment name="open" textureName="door/open.png"/>
  <Attachment name="lit" textureName="door/lit.png"/>
  <Part type="Door" bone="BoneRoot" defaultAttachment="closed"/>
  <Anim type="Idle" name="door/Idle"/>
  <Anim type="Play" name="door/Play">
    <Tag Type="OverrideAttachment" Time="0" Part="Door" Attachment="open"/>
    <Tag Type="PlaySound" Time="0.1" Filename="sound/Test_DoorOpen.mp3"/>
  </Anim>
  <Anim type="Ability" name="door/Ability">
    <Tag Type="OverrideAttachment" Time="0" Part="Door" Attachment="lit"/>
  </Anim>
</Puppet>`;
const DOOR_ART = {
  "door/closed.png": { w: 60, h: 120 },
  "door/open.png": { w: 60, h: 120 },
  "door/lit.png": { w: 60, h: 120 },
};
// Every aura's effect puppet: a ring with a one-shot Play entrance (a chime
// at 0.05s - a premium square plays it on landing) and a looping Idle (the
// fade-in).
const AURA_XML = `<Puppet>
  <Attachment name="ring" textureName="aura/ring.png"/>
  <Part type="Ring" bone="BoneFade" defaultAttachment="ring"/>
  <Anim type="Play" name="aura/Play">
    <Tag Type="PlaySound" Time="0.05" Filename="sound/Test_Chime.mp3"/>
  </Anim>
  <Anim type="Idle" name="aura/FadeIn"/>
</Puppet>`;
const AURA_ART = { "aura/ring.png": { w: 40, h: 20 } };
/**
 * The combo wisp: one orb, its clips telling themselves apart by how
 * opaque it is - Play a steady quarter, the exit (typed "death", in lower
 * case, as the real one is) three quarters, and Idle fading in over its 2s
 * loop, so a copy's alpha says how far round it is.
 */
const WISP_XML = `<Puppet>
  <Attachment name="orb" textureName="aura/ring.png"/>
  <Part type="Orb" bone="BoneFade" defaultAttachment="orb"/>
  <Anim type="Play" name="wisp/Play"/>
  <Anim type="Idle" name="wisp/Idle"/>
  <Anim type="death" name="wisp/Death"/>
</Puppet>`;
const steadyClip = (seconds: number, alpha: number) =>
  `<clip name="c"><node name="BoneFade">` +
  `<frame time="0" alpha="${alpha}"/><frame time="${seconds}" alpha="${alpha}"/>` +
  `</node></clip>`;
const WISP_CLIPS: Record<string, string> = {
  Play: steadyClip(0.5, 64),
  Death: steadyClip(0.5, 192),
  Idle: FADE_IN_CLIP,
};
/** The wisp, but with a Death clip that's opaque by degrees, to show it playing on. */
const RISING_EXIT_XML = WISP_XML.replace(
  `<Anim type="death" name="wisp/Death"/>`,
  `<Anim type="Death" name="aura/FadeIn"/>`,
);
/** A shield: the wisp's art and clips, with the sound on its Death's first frame that the Engineer's has. */
const SHATTER = "sound/Test_Shatter.mp3";
const SHIELD_XML = WISP_XML.replace(
  `<Anim type="death" name="wisp/Death"/>`,
  `<Anim type="Death" name="wisp/Death"><Tag Time="0.0" Type="PlaySound" Filename="${SHATTER}"/></Anim>`,
);
/** The paladin's aura: the same ring, its art 5 left of and 15 below its node, as PaladinAura01's. */
const DEFIANCE_XML = AURA_XML.replace(
  "<Puppet>",
  "<Puppet>\n  <CornerOffsetX>5</CornerOffsetX>\n  <CornerOffsetY>15</CornerOffsetY>",
);
// Zero-length clips - a single keyframe at time 0, as some shipped ones
// are. Each still clip below also carries a tag at 0.5s, past that one
// keyframe, swapping in a "late" picture: a clip with no length holds its
// opening frame, which the tag is never reached from. (Sampled at any
// time that isn't a number, it would count as reached.)
const STILL_CLIP = `<clip name="c"><node name="BoneRoot"><frame time="0"/></node></clip>`;
const stillAnim = (type: string, part: string) =>
  `<Anim type="${type}" name="x/Still">` +
  `<Tag Type="OverrideAttachment" Time="0.5" Part="${part}" Attachment="late"/></Anim>`;
const STILL_ATTACHMENT =
  '<Attachment name="late" textureName="test/late.png"/>';
const STILL_ART = { "test/late.png": { w: 10, h: 10 } };
/** A premium ring (the Defense square's) whose Idle is still. */
const STILL_AURA_XML = AURA_XML.replace(
  "<Part ",
  `${STILL_ATTACHMENT}\n  <Part `,
).replace('<Anim type="Idle" name="aura/FadeIn"/>', stillAnim("Idle", "Ring"));
/** A rack tile whose IdleFull and PickedUp are still. */
const STILL_TILE_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  ${STILL_ATTACHMENT}
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Anim type="Idle" name="test/Idle"/>
  ${stillAnim("IdleFull", "Body")}
  ${stillAnim("PickedUp", "Body")}
</Puppet>`;
/** The TF2 door, whose Idle is still. */
const STILL_DOOR_XML = DOOR_XML.replace(
  "<Part ",
  `${STILL_ATTACHMENT}\n  <Part `,
).replace('<Anim type="Idle" name="door/Idle"/>', stillAnim("Idle", "Door"));
/** The defeat burst: the celebration, but its Idle is still. */
const DEFEAT_XML = CELEBRATION_XML.replace(
  "<Part ",
  `${STILL_ATTACHMENT}\n  <Part `,
).replace('<Anim type="Idle" name="fx/FadeIn"/>', stillAnim("Idle", "Body"));
/** A cast effect with no Play, and a still Idle. */
const STILL_FX_XML = `<Puppet>
  <Attachment name="body" textureName="test/body.png"/>
  ${STILL_ATTACHMENT}
  <Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  ${stillAnim("Idle", "Body")}
</Puppet>`;
/** The picture a pose shows, by file name. */
const pictureOf = (pose: PuppetPose | undefined) =>
  pose && srcOf(pose[0]!.image).split("/").at(-1);
// A crystal's puppet: whole, cracked under HealthMiddle and broken under
// HealthWeak, the way the shipped crystals swap their parts. Like every
// shipped crystal, its footprint's bottom is 20 below its origin.
const CRYSTAL_XML = TEST_PUPPET_XML.replace(
  "<Puppet>",
  "<Puppet>\n  <CornerOffsetY>-20</CornerOffsetY>",
).replace(
  '<Part type="Body" bone="BoneRoot" defaultAttachment="body"/>',
  `<Attachment name="cracked" textureName="test/cracked.png"/>
  <Attachment name="broken" textureName="test/broken.png"/>
  <Part type="Body" bone="BoneRoot" defaultAttachment="body">
    <Replacement category="HealthMiddle" attachment="cracked"/>
    <Replacement category="HealthWeak" attachment="broken"/>
  </Part>`,
);
const CRYSTAL_ART = {
  ...PUPPET_ART,
  "test/cracked.png": { w: 10, h: 10 },
  "test/broken.png": { w: 10, h: 10 },
};
// The Barbed Crystal's puppet: thorns only under the Charge category, and
// an Attack clip that puts them on show from its first frame, the way the
// shipped one's OverrideAttachment tags do.
const BARBED_XML = TEST_PUPPET_XML.replace(
  '<Part type="Body" bone="BoneRoot" defaultAttachment="body"/>',
  `<Part type="Body" bone="BoneRoot" defaultAttachment="body"/>
  <Attachment name="thorns" textureName="test/thorns.png"/>
  <Part type="Thorns" bone="BoneRoot" defaultAttachment="">
    <Replacement category="Charge" attachment="thorns"/>
  </Part>`,
).replace(
  '<Tag Type="Attack" Time="0.5"/>',
  '<Tag Type="Attack" Time="0.5"/>' +
    '<Tag Type="OverrideAttachment" Time="0" Part="Thorns" Attachment="thorns"/>',
);
const BARBED_ART = { ...PUPPET_ART, "test/thorns.png": { w: 10, h: 10 } };
// The crystal debuff's two puppets ("back" behind the crystal, "front" over
// it). Each clip shows a picture of its own name ("backPlay"), then a
// "...Late" one from halfway through, so a frame shows which clip is up
// and which half of it.
const DEBUFF_SECONDS: Record<string, number> = {
  Play: 0.5,
  Idle: 1,
  Death: 0.4,
  Play2: 0.6,
  Idle2: 1,
  Death2: 0.3,
};
const debuffXml = (side: "back" | "front") => `<Puppet>
  ${Object.keys(DEBUFF_SECONDS)
    .flatMap((clip) => [clip, `${clip}Late`])
    .map(
      (look) =>
        `<Attachment name="${look}" textureName="debuff/${side}${look}.png"/>`,
    )
    .join("\n  ")}
  <Part type="Flames" bone="BoneRoot" defaultAttachment="Idle"/>
  ${Object.entries(DEBUFF_SECONDS)
    .map(
      ([clip, seconds]) => `<Anim type="${clip}" name="debuff/${clip}">
    <Tag Type="OverrideAttachment" Time="0" Part="Flames" Attachment="${clip}"/>
    <Tag Type="OverrideAttachment" Time="${seconds / 2}" Part="Flames" Attachment="${clip}Late"/>
  </Anim>`,
    )
    .join("\n  ")}
</Puppet>`;
const DEBUFF_ART = Object.fromEntries(
  ["back", "front"].flatMap((side) =>
    Object.keys(DEBUFF_SECONDS).flatMap((clip) =>
      [clip, `${clip}Late`].map((look) => [
        `debuff/${side}${look}.png`,
        { w: 30, h: 40 },
      ]),
    ),
  ),
);
// The impaler's throw: the test puppet's Attack, which lands at 0.5s, plus
// her yank on the rope at 1.0s (an Ability tag).
const HARPOONER_XML = TEST_PUPPET_XML.replace(
  '<Tag Type="Attack" Time="0.5"/>',
  '<Tag Type="Attack" Time="0.5"/><Tag Type="Ability" Time="1.0"/>',
);
/** The test puppet, with the necromancer's raise: an Ability clip (0.3s) that hits at 0.2s, with a sound at 0.1s. */
const NECRO_XML = TEST_PUPPET_XML.replace(
  '<Anim type="Revived" name="test/Revived"/>',
  '<Anim type="Revived" name="test/Revived"/>' +
    '<Anim type="Ability" name="test/Ability"><Tag Type="Attack" Time="0.2"/>' +
    '<Tag Type="PlaySound" Time="0.1" Filename="sound/Test_Raise.mp3"/></Anim>',
);
/** The test puppet, with the axe thrower's cut-down throw: an Ability clip (0.3s) that lands at 0.2s, spawning a loose charge-up at 0.1s and a spark on a bone at 0.15s, plus an AttackBig. */
const AXE_XML = TEST_PUPPET_XML.replace(
  '<Anim type="Revived" name="test/Revived"/>',
  '<Anim type="Revived" name="test/Revived"/>' +
    '<Anim type="Ability" name="test/Ability"><Tag Type="Attack" Time="0.2"/>' +
    '<Tag Type="SpawnEffectGroup" Time="0.1" Filename="fx/axeCharge"/>' +
    '<Tag Type="SpawnEffectGroup" Time="0.15" Bone="BoneRoot" Filename="fx/axeSpark"/></Anim>' +
    '<Anim type="AttackBig" name="test/AttackBig"><Tag Type="Attack" Time="0.5"/></Anim>',
);
/**
 * The test puppet, with the chieftain's lunge - an AttackMove (0.8s) that
 * lands at 0.4s - and his three spins (0.3s each), each landing at 0.2s,
 * drawing units in at 0.25s (an Ability tag) and spawning its own effect
 * at 0.1s.
 */
const CHIEF_XML = TEST_PUPPET_XML.replace(
  '<Anim type="Revived" name="test/Revived"/>',
  '<Anim type="Revived" name="test/Revived"/>' +
    '<Anim type="AttackMove" name="test/AttackMove"><Tag Type="Attack" Time="0.4"/></Anim>' +
    [
      ["Ability", "spin"],
      ["Ability2", "spin2"],
      ["AbilityBig", "spinBig"],
    ]
      .map(
        ([clip, fx]) =>
          `<Anim type="${clip}" name="test/${clip}"><Tag Type="Attack" Time="0.2"/>` +
          `<Tag Type="Ability" Time="0.25"/>` +
          `<Tag Type="SpawnEffectGroup" Time="0.1" Filename="fx/${fx}"/></Anim>`,
      )
      .join(""),
);
/** The test puppet, with the phantom's spawn burst on its Revived clip - a tag with no bone. */
const PHANTOM_XML = TEST_PUPPET_XML.replace(
  '<Anim type="Revived" name="test/Revived"/>',
  '<Anim type="Revived" name="test/Revived"><Tag Type="SpawnEffectGroup" Time="0.0" Filename="fx/phantomSpawn"/></Anim>',
);
/** The test puppet, but its attack lands at 0.1s and again at 0.9s - further apart than a flinch lasts. */
const VOLLEY_XML = TEST_PUPPET_XML.replace(
  '<Tag Type="Attack" Time="0.5"/>',
  '<Tag Type="Attack" Time="0.1"/><Tag Type="Attack" Time="0.9"/>',
);
/** The board's aura table: which effect, drawn behind (< 0) or in front, how high. */
const AURAS = new Map<string, AuraInfo>([
  ["KnockedOut", { effect: "aura/ko", zOrder: 1, offsetY: 15, maxCount: 0 }],
  // A ring with a Death clip, on art that tells its clips apart.
  [
    "PremiumSquareResist",
    { effect: "aura/wisp", zOrder: 1000, offsetY: 0, maxCount: 0 },
  ],
  // Glows: no Death clip, and art 5 left of and 15 below the node.
  ["Power", { effect: "aura/defiance", zOrder: 70, offsetY: 0, maxCount: 0 }],
  [
    "PowerSmall",
    { effect: "aura/defiance", zOrder: 71, offsetY: 0, maxCount: 0 },
  ],
  [
    "ComboPotionAura",
    { effect: "aura/defiance", zOrder: 72, offsetY: 0, maxCount: 0 },
  ],
  [
    "PremiumSquarePower",
    { effect: "aura/power", zOrder: 1000, offsetY: 0, maxCount: 0 },
  ],
  ["Weaken", { effect: "aura/weaken", zOrder: -1, offsetY: 30, maxCount: 0 }],
  ["Shield", { effect: "aura/shield", zOrder: 2, offsetY: 5, maxCount: 0 }],
  [
    "PremiumSquareDefense",
    { effect: "aura/still", zOrder: 1000, offsetY: 0, maxCount: 0 },
  ],
  [
    "Defiance",
    { effect: "aura/defiance", zOrder: -10, offsetY: 0, maxCount: 0 },
  ],
  [
    "Resonance",
    { effect: "aura/defiance", zOrder: -11, offsetY: 0, maxCount: 0 },
  ],
  ["Uber", { effect: "aura/uber", zOrder: 100, offsetY: 0, maxCount: 0 }],
  // The Shaolin's combo wisps: a copy per debuff, up to five.
  [
    "ComboDebuff",
    { effect: "aura/wisp", zOrder: 1000, offsetY: 0, maxCount: 5 },
  ],
  // A Death clip you can watch playing on.
  [
    "RisingExit",
    { effect: "aura/risingExit", zOrder: 801, offsetY: 0, maxCount: 0 },
  ],
  // The Engineer's shield: no MaxCount either, and its exit has a sound.
  ["Shields", { effect: "aura/shatter", zOrder: 800, offsetY: 0, maxCount: 0 }],
  // The Monk's heart: no MaxCount, on art that tells its clips apart.
  [
    "MonkDebuff",
    { effect: "aura/wisp", zOrder: 900, offsetY: 15, maxCount: 0 },
  ],
]);
/** A power square's overlay art. */
const PREMIUM_TILES = new Map<string, PremiumTileInfo>([
  // The train's switch stands on these.
  [
    "sendtrain",
    {
      overlay: "PremiumTile_TrainSwitch.png",
      activationSound: null,
      puppet: "train/switch",
    },
  ],
  [
    "power",
    { overlay: "PremiumTile_Power.png", activationSound: null, puppet: null },
  ],
]);
const PREMIUM_ART = { "PremiumTile_Power.png": { w: 90, h: 90 } };
const PROJECTILE_ART = {
  "test/arrow.png": { w: 30, h: 8 },
  "test/flash.png": { w: 16, h: 16 },
  "test/axe.png": { w: 20, h: 20 },
  "proj/grenade.png": { w: 12, h: 12 },
  "proj/grenadeUp.png": { w: 12, h: 12 },
};

/**
 * A digits-only bitmap font, served for either flyout face (`name` is
 * "damageflyout" or "healingflyout"). Its page image only loads when a test
 * passes FLYOUT_ART, so without that the numbers have no font.
 */
const fntFor = (name: string) =>
  [
    `common lineHeight=24 base=20 scaleW=128 scaleH=32 pages=1`,
    `page id=0 file="${name}-hd.png"`,
    `chars count=10`,
    ...Array.from(
      { length: 10 },
      (_, i) =>
        `char id=${48 + i} x=${i * 10} y=0 width=10 height=20 xoffset=0 yoffset=0 xadvance=11 page=0`,
    ),
  ].join("\n");
const FLYOUT_ART = {
  "damageflyout.png": { w: 128, h: 32 },
  "healingflyout.png": { w: 128, h: 32 },
};

let restore: (() => void)[] = [];
/** console.warn, stood in for each test: every missing file warns, which is expected here, not news. */
let warnings: { mock: { calls: { arguments: unknown[] }[] } };
/** Whether anything warned with a message containing `text`. */
const warned = (text: string) =>
  warnings.mock.calls.some((call) => String(call.arguments[0]).includes(text));

/**
 * Makes every fetch whose URL `breaks` fail outright (a network error, not
 * a 404) for the rest of the test - call it before board().
 */
function breakFetch(breaks: (url: string) => boolean) {
  const ours = globalThis.fetch;
  globalThis.fetch = ((input: unknown) =>
    breaks(String(input))
      ? Promise.reject(new Error("network down"))
      : ours(input as RequestInfo)) as typeof fetch;
  restore.push(() => {
    globalThis.fetch = ours;
  });
}
beforeEach(() => {
  played.length = 0;
  stopped.length = 0;
  looped.length = 0;
  fades.length = 0;
  clearStorage(); // a won challenge is remembered there
  restore = [
    // Sounds and the test puppet load; every other file - art, fonts -
    // doesn't.
    mockFetch((url) => {
      if (url.endsWith(".mp3")) return { body: url };
      if (url.endsWith("/test/sorcerer.Puppet")) return SORCERER_XML;
      if (url.endsWith("/test/TrainHazard.Puppet")) return TRAIN_XML;
      if (url.endsWith("/train/switch.Puppet")) return SWITCH_XML;
      const trainClip = /\/train\/(\w+)\.PuppetAnim$/.exec(url)?.[1];
      if (trainClip) return clipXml(TRAIN_CLIP_SECONDS[trainClip]!);
      if (url.endsWith("/test/gunner.Puppet")) return GUNNER_XML;
      if (url.endsWith("/test/tile.Puppet")) return TILE_PUPPET_XML;
      if (url.endsWith("/test/trooper.Puppet")) return TROOPER_XML;
      if (
        /\/test\/(champion|brawler|dancer|twinblade|mage|target|armored)\.Puppet$/.test(
          url,
        )
      ) {
        return CHAMPION_XML;
      }
      if (url.endsWith("/test/recruit.Puppet")) return RECRUIT_XML;
      if (url.endsWith("/test/linker.Puppet")) return LINKER_XML;
      if (url.endsWith("/test/shieldwright.Puppet")) return LINKER_XML;
      if (url.endsWith("/test/fader.Puppet")) return FADER_XML;
      if (url.endsWith("/test/idler.Puppet")) {
        return FADER_XML.replace(/ *<Anim type="IdleActive".*\n/, "");
      }
      const fade = /\/fader\/(\w+)\.PuppetAnim$/.exec(url)?.[1];
      if (fade) return FADER_CLIPS[fade];
      if (url.endsWith("/test/pilot.Puppet")) return PILOT_XML;
      if (url.endsWith("/link/glowfx.Puppet")) return GLOWFX_XML;
      if (url.endsWith("/glowfx/Idle.PuppetAnim")) return GLOWFX_CLIP;
      if (/\/link\/\w+\.PuppetAnim$/.test(url)) return LINK_CLIP;
      if (url.endsWith("/test/shinobi.Puppet")) return SORCERER_XML;
      if (url.endsWith("/test/stray.Puppet")) {
        return SORCERER_XML.replace('Bone="BoneHand"', 'Bone="BoneTail"');
      }
      if (url.endsWith("/Still.PuppetAnim")) return STILL_CLIP;
      if (url.endsWith("/aura/still.Puppet")) return STILL_AURA_XML;
      if (url.endsWith("/test/stilltile.Puppet")) return STILL_TILE_XML;
      if (url.endsWith("/Effects/DoorTF201.Puppet")) return STILL_DOOR_XML;
      if (url.endsWith("/Effects/Defeated01.Puppet")) return DEFEAT_XML;
      if (url.endsWith("/fx/frozen.Puppet")) return STILL_FX_XML;
      if (/\/test\/(volley|volleyer|twinslinger)\.Puppet$/.test(url)) {
        return VOLLEY_XML;
      }
      if (url.endsWith("/test/harpooner.Puppet")) return HARPOONER_XML;
      if (url.endsWith("/test/phantom.Puppet")) return PHANTOM_XML;
      if (/\/test\/(necromancer|stabber|sapling)\.Puppet$/.test(url)) {
        return NECRO_XML;
      }
      if (/\/test\/(chieftain|puller|reckless)\.Puppet$/.test(url)) {
        return CHIEF_XML;
      }
      if (
        /\/test\/(axethrower|executioner|witch|sifu|disciple)\.Puppet$/.test(
          url,
        )
      ) {
        return AXE_XML;
      }
      if (url.endsWith("/test/crystal.Puppet")) return CRYSTAL_XML;
      if (url.endsWith("/test/barbed.Puppet")) return BARBED_XML;
      if (url.endsWith("/Effects/CrystalDebuff01.Puppet")) {
        return debuffXml("back");
      }
      if (url.endsWith("/Effects/CrystalDebuffFront01.Puppet")) {
        return debuffXml("front");
      }
      const debuffClip = /\/debuff\/(\w+)\.PuppetAnim$/.exec(url)?.[1];
      if (debuffClip) return clipXml(DEBUFF_SECONDS[debuffClip]!);
      if (url.endsWith("/Effects/CrystalDestruction01.Puppet")) {
        return fxXml("crystalDestruction");
      }
      if (url.endsWith("/Effects/WraithSpawn01.Puppet")) {
        return fxXml("wraithSpawn");
      }
      if (url.endsWith("/Civ/Wildwood/Effects/Sprout.Puppet")) {
        return fxXml("sprout").replace("test/body.png", "test/sprout.png");
      }
      if (url.endsWith("/Civ/Wildwood/Effects/LeafSwirl.Puppet")) {
        return fxXml("leafSwirl").replace("test/body.png", "test/leaves.png");
      }
      if (url.endsWith("/Civ/Sunscour/Effects/Erupt.Puppet")) {
        return fxXml("erupt").replace("test/body.png", "test/erupt.png");
      }
      if (url.endsWith("/Civ/Sunscour/Effects/SandSwirl.Puppet")) {
        return fxXml("sandSwirl").replace("test/body.png", "test/sand.png");
      }
      if (/\/test\/(digger|drum|sc-wyrm)\.Puppet$/.test(url)) return NECRO_XML;
      if (url.endsWith("/test/oak.Puppet")) return wraithXml(1);
      if (url.endsWith("/test/sprouter.Puppet")) return CHAMPION_XML;
      if (url.endsWith("/Effects/Teleport01.Puppet")) {
        return fxXml("teleport");
      }
      if (url.endsWith("/Civ/TF2/Effects/APSpawn01.Puppet")) {
        return fxXml("apSpawn");
      }
      if (url.endsWith("/Civ/TF2/Effects/CorpseStompAP01.Puppet")) {
        return fxXml("stompAP");
      }
      if (url.endsWith("/Civ/TF2/Effects/APRegen01.Puppet")) {
        return fxXml("apRegen");
      }
      if (/\/test\/(hero|villain)\.Puppet$/.test(url)) return CELEBRANT_XML;
      if (url.endsWith("/test/monk.Puppet")) return NO_DEFEATED5_XML;
      if (url.endsWith("/test/medic.Puppet")) {
        return SORCERER_XML.replace(
          'Time="0.1" Filename="fx/glow"',
          'Time="0.1" Bone="BoneHand" Filename="fx/beam"',
        );
      }
      if (url.endsWith("/fx/smoulder.Puppet")) return SMOULDER_XML;
      // The odd healers, each with its own glow on its Ability.
      const healer = /\/test\/(warden|upgrader|binder|tinkerer)\.Puppet$/.exec(
        url,
      )?.[1];
      if (healer) return SORCERER_XML.replace("fx/glow", `fx/${healer}Glow`);
      if (url.endsWith("/test/bard.Puppet")) {
        return TEST_PUPPET_XML.replace(
          "sound/Test_Swing.mp3",
          "sound/Bard_Strum.mp3",
        );
      }
      const fx = /\/fx\/(\w+)\.Puppet$/.exec(url)?.[1];
      if (fx) return fxXml(fx);
      if (url.endsWith("/Civ/Orcs/Effects/Typhoon01.Puppet")) {
        return fxXml("typhoon");
      }
      const comboStep = /\/Civ\/Shaolin\/Effects\/Combo0(\d)\.Puppet$/.exec(
        url,
      )?.[1];
      if (comboStep) {
        return fxXml("combo").replace(
          "test/body.png",
          `test/combo${comboStep}.png`,
        );
      }
      if (url.endsWith("/Civ/Orcs/Effects/WitchCorpseExplosion01.Puppet")) {
        return fxXml("corpse");
      }
      if (url.endsWith("/Civ/Orcs/Effects/WitchCorpseExplosionBig01.Puppet")) {
        return fxXml("corpseBig");
      }
      if (url.endsWith("/sorc/Attack.PuppetAnim")) return SORCERER_ATTACK_CLIP;
      const tier = /\/test\/wraith(\d?)\.Puppet$/.exec(url)?.[1];
      if (tier !== undefined) return wraithXml(Number(tier || 1));
      if (/\/test\/(warrior|mystic)\.Puppet$/.test(url)) {
        return ragerXml("calm");
      }
      if (/\/test\/(warrior|mystic)Rage\.Puppet$/.test(url)) {
        return ragerXml("angry");
      }
      if (url.endsWith("/Civ/Orcs/Effects/CorpseStompBR01.Puppet")) {
        return fxXml("stompBR");
      }
      if (url.endsWith("/test/iconswing.Puppet")) return GLOWFX_XML;
      if (url.endsWith("/test/iconstill.Puppet")) {
        return TEST_PUPPET_XML.replace('name="test/Idle"', 'name="x/Still"');
      }
      if (url.endsWith("/test/marksman.Puppet")) return marksmanXml("Stand");
      if (url.endsWith("/test/marksmanCrouched.Puppet")) {
        return marksmanXml("Kneel");
      }
      const snipe = /\/snipe\/(\w+)\.PuppetAnim$/.exec(url)?.[1];
      if (snipe) return MARKSMAN_CLIPS[snipe];
      if (/\/test\/\w+\.Puppet$/.test(url)) return TEST_PUPPET_XML;
      if (url.endsWith("/Effects/VictoryChallenge01.Puppet")) {
        return CELEBRATION_XML;
      }
      // A won match's burst: the same, in a picture of its own.
      if (url.endsWith("/Effects/Victory01.Puppet")) {
        return CELEBRATION_XML.replace("test/body.png", "test/match.png");
      }
      const font = /\/(\w+flyout|BigNotify)-hd\.fnt$/.exec(url)?.[1];
      if (font) return fntFor(font);
      if (url.endsWith("/proj/grenade.Puppet")) return GRENADE_XML;
      if (url.endsWith("/proj/rock.Puppet")) {
        return GRENADE_XML.replace(
          '<Tag Type="PlaySound" Time="0.05" Filename="sound/Test_Fuse.mp3"/>',
          "",
        );
      }
      if (url.endsWith("/proj/bomb.Puppet")) {
        return GRENADE_XML.replace(
          "sound/Test_Fuse.mp3",
          "sound/Bomb_Fuse.mp3",
        );
      }
      if (url.endsWith("/Effects/Door01.Puppet")) return DOOR_XML;
      if (url.endsWith("/aura/defiance.Puppet")) return DEFIANCE_XML;
      if (url.endsWith("/aura/wisp.Puppet")) return WISP_XML;
      if (url.endsWith("/aura/ko.Puppet")) return WISP_XML;
      if (url.endsWith("/aura/risingExit.Puppet")) return RISING_EXIT_XML;
      if (url.endsWith("/aura/shatter.Puppet")) return SHIELD_XML;
      const wisp = /\/wisp\/(\w+)\.PuppetAnim$/.exec(url)?.[1];
      if (wisp && WISP_CLIPS[wisp]) return WISP_CLIPS[wisp];
      if (/\/aura\/\w+\.Puppet$/.test(url)) return AURA_XML;
      if (url.endsWith("/FadeIn.PuppetAnim")) return FADE_IN_CLIP;
      const clip = /\/(?:test|fx|proj|door|aura|sorc)\/(\w+)\.PuppetAnim$/.exec(
        url,
      )?.[1];
      if (clip && CLIP_SECONDS[clip] !== undefined) {
        return clipXml(CLIP_SECONDS[clip]);
      }
      return { status: 404 };
    }),
    mockImages(() => undefined),
  ];
  // Every missing file warns; that's expected here, not news.
  warnings = mock.method(
    console,
    "warn",
    () => {},
  ) as unknown as typeof warnings;
});
afterEach(() => {
  // Last in, first out: a board's own art stand-in sits on top of the one above.
  for (const undo of restore.reverse()) undo();
  mock.restoreAll();
});

/**
 * A started board, the log it writes, and every frame it draws. Its clock
 * only moves when `advance` moves it: the controller reads
 * performance.now() for the frame it draws after every click.
 */
async function board(
  preplace: PreplacedUnit[] = STANDARD,
  over: Partial<GameSettings> = {},
  puzzleOver: Partial<PuzzleData> = {},
  civs: CivInfo[] = [],
  /** Art that does load, by file name ("ActionPoints_Gem.png"), served as its -hd version at this size. Everything else still fails. */
  art: Record<string, { w: number; h: number }> = {},
  /** Unit types drawn with the test puppet (TEST_PUPPET_XML). Pass PUPPET_ART in `art` too, or its sprite has no texture. */
  puppets: string[] = [],
  /** The constructor's own options, over the board's defaults (rng: always the first choice). */
  options: {
    civName?: string;
    rng?: () => number;
    submit?: "ready" | "waiting";
    player?: number;
    opponentCivName?: string;
    colors?: (string | null)[];
    avatars?: (string | null)[];
    playerName?: string;
    opponentName?: string;
    challenge?: boolean;
  } = {},
) {
  let now = 1000;
  mock.method(performance, "now", () => now);
  restore.push(
    mockImages((url) => {
      const file = Object.keys(art).find((name) =>
        url.endsWith(`/${name.replace(/\.(png|jpg)$/, "-hd.$1")}`),
      );
      return file === undefined ? undefined : art[file];
    }),
  );
  const log: string[] = [];
  /** Per unit id, each clip it has shown in turn (a clip shown on many frames in a row counts once). */
  const clipsSeen = new Map<number, string[]>();
  /** Per unit id, each separate play of a clip, told apart by when it started - two flinches in a row are two runs. */
  const runsSeen = new Map<number, { name: string; startMs?: number }[]>();
  const ui = {
    log: (message: string) => log.push(message),
    showDialog: () => {},
    hideDialogs: () => {},
  } as unknown as DomUI;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const game = new GameController(
    canvas,
    settings(over),
    DATABASE,
    new Map(puppets.map((typeName) => [typeName, `test/${typeName}`])),
    UPGRADES,
    ANCHOR_POINTS,
    puzzle(preplace, puzzleOver),
    ui,
    "test",
    AURAS,
    PREMIUM_TILES,
    POWERUPS,
    UNIT_SOUNDS,
    PROJECTILES,
    new Map(civs.map((civ) => [civ.name, civ])),
    {
      // Every random draw takes the first choice: the first tile left in
      // the chest, the first of a set of sounds.
      rng: () => 0,
      ...options,
      // The clip each unit with art shows, every frame.
      observer: {
        unitClip: (u, clip) => {
          const seen = clipsSeen.get(u.id) ?? [];
          if (seen.at(-1) !== clip.name) seen.push(clip.name);
          clipsSeen.set(u.id, seen);
          const runs = runsSeen.get(u.id) ?? [];
          const last = runs.at(-1);
          if (last?.name !== clip.name || last.startMs !== clip.startMs) {
            runs.push({ name: clip.name, startMs: clip.startMs });
          }
          runsSeen.set(u.id, runs);
        },
      },
    },
  );
  const frames: RenderState[] = [];
  const draw = game.renderer.draw.bind(game.renderer);
  game.renderer.draw = (state) => {
    frames.push(state);
    draw(state);
  };
  /** Every outcome the board has announced to the screen, in order. */
  const outcomes: ("victory" | "defeat" | null)[] = [];
  game.onGameOver = (outcome) => outcomes.push(outcome);
  await game.start();
  const unit = (typeName: string) =>
    game.game.units.find((u) => u.typeName === typeName)!;
  /** Moves the clock on `ms` and draws the frame for then. */
  const advance = (ms: number): RenderState => {
    now += ms;
    game.render(now);
    return frames.at(-1)!;
  };
  /** The clip `u` is showing now. */
  const clip = (u: { id: number }) => clipsSeen.get(u.id)?.at(-1);
  /** Every clip `u` has shown so far, in order. */
  const clips = (u: { id: number }) => clipsSeen.get(u.id) ?? [];
  /** Every separate play of a clip `u` has shown, in order. */
  const runs = (u: { id: number }) => runsSeen.get(u.id) ?? [];
  return { game, log, frames, unit, advance, clip, clips, runs, outcomes };
}

const keys = (tiles: Iterable<string>) => [...tiles].sort();

// --- setting up the board ----------------------------------------------

test("constructor: places the puzzle's units with their stats, health and side", async () => {
  const { game, log } = await board([
    placed("knight", 2, 2),
    placed("orc", 6, 2, 1, { healthFraction: 0.5 }),
    placed("orc", 7, 1, 1, { knockedOut: true }),
    placed("ghost", 4, 4),
  ]);
  const [knight, orc, body] = game.game.units;
  equal(game.game.units.length, 3, "the unknown type isn't placed");
  deepEqual(
    [knight!.typeName, knight!.player, knight!.x, knight!.y, knight!.hp],
    ["knight", 0, 2, 2, 1000],
  );
  equal(knight!.stats, DATABASE.get("knight"));
  deepEqual([orc!.player, orc!.hp, orc!.maxHp], [1, 500, 1000]);
  deepEqual([body!.hp, body!.knockedOut], [0, true]);
  equal(game.game.koCount, 1);
  equal(game.game.ap, 5);
  ok(log.includes('(warning: no database entry for "ghost")'));
});

test("start: with no art or sound to be had, the board still comes up and draws", async () => {
  const { frames } = await board();
  ok(frames.length > 0);
  const first = frames[0]!;
  equal(first.units.length, 3);
  equal(first.boardImage, null);
  equal(first.tileRackImage, null);
  equal(first.apWheel, null);
  equal(first.poses.size, 0, "no unit art, so no sprites");
});

/** Every URL fetched from now on. */
function recordFetches(): string[] {
  const urls: string[] = [];
  const ours = globalThis.fetch;
  globalThis.fetch = ((input: unknown) => {
    urls.push(String(input));
    return ours(input as RequestInfo);
  }) as typeof fetch;
  restore.push(() => {
    globalThis.fetch = ours;
  });
  return urls;
}

test("every sound the board's units and tiles can make is loaded before play starts", async () => {
  const fetched = recordFetches();
  await board(
    STANDARD,
    {},
    { hand: ["squire", "banner", "bard", "bomber"] },
    [],
    {},
    ["bard"],
  );
  for (const file of [
    "sound/Squire_Select.mp3",
    "sound/Squire_PickUp.mp3",
    "sound/Squire_Deploy.mp3",
    "sound/Banner_Select.mp3",
    "sound/Banner_PickUp.mp3",
    "sound/Banner_Deploy.mp3",
    "sound/Bard_Strum.mp3", // its Attack clip's
    "sound/Bomb_Fuse.mp3", // its thrown grenade's
  ]) {
    ok(
      fetched.some((url) => url.endsWith(`/${file}`)),
      `${file} was loaded`,
    );
  }
});

test("every effect the board's spells and healers can set off is loaded before play starts, but none for a heal that can't do anything", async () => {
  const fetched = recordFetches();
  const healers = ["sorcerer", "warden", "binder", "tinkerer"];
  await board(STANDARD, {}, { hand: ["blast", ...healers] }, [], {}, healers);
  const loaded = (path: string) =>
    fetched.some((url) => url.endsWith(`/${path}.Puppet`));
  ok(loaded("fx/blast"), "the spell's cast effect");
  ok(loaded("fx/glow"), "a reviving healer's glow");
  ok(loaded("fx/wardenGlow"), "a shielding healer's");
  ok(loaded("fx/binderGlow"), "a healer that can't revive");
  ok(loaded("test/tinkerer"));
  equal(loaded("fx/tinkererGlow"), false, "the do-nothing heal's");
});

test("an action the settings give no price costs 1 AP", async () => {
  const { game } = await board([...CLINIC, placed("orc", 3, 2, 1)], {
    actionCosts: {},
  });
  game.handleTileClick(1, 2);
  game.handleTileClick(1, 1); // the knight walks
  equal(game.game.ap, 4);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3); // the cleric heals the archer
  equal(game.game.ap, 3);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // and hits the orc
  equal(game.game.ap, 2);
  const orc = game.game.units.find((u) => u.x === 3 && u.y === 2)!;
  ok(orc.hp < orc.maxHp);
});

// --- selecting -----------------------------------------------------------

test("clicking your own unit selects it, with the tiles it can walk to and the enemy it can hit", async () => {
  const { game, frames, unit } = await board();
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
  // Two steps in any straight-line direction, through units but not onto
  // them: the archer's and the orc's tiles are left out, the tiles past
  // them aren't.
  deepEqual(
    keys(game.moveRange),
    keys([
      "0,2",
      "1,2",
      "4,2",
      "2,0",
      "2,1",
      "2,4",
      "1,1",
      "1,3",
      "3,1",
      "3,3",
    ]),
  );
  deepEqual(game.attackTargets, [unit("orc")]);
  deepEqual(game.blockedTargets, []);
  const shown = frames.at(-1)!;
  equal(shown.selectedUnit, unit("knight"));
  deepEqual(keys(shown.moveRange), keys(game.moveRange));
  deepEqual(shown.attackTargets, [unit("orc")]);
});

test("clicking an enemy or an empty tile with nothing selected selects nothing", async () => {
  const { game } = await board();
  game.handleTileClick(3, 2);
  equal(game.selectedUnit, null);
  game.handleTileClick(5, 0);
  equal(game.selectedUnit, null);
  equal(game.moveRange.size, 0);
});

test("clicking the selected unit again drops it; clicking another of yours switches to it", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null);
  equal(game.moveRange.size, 0);
  deepEqual(game.attackTargets, []);

  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(game.selectedUnit, unit("archer"));
  // One step, and not onto the knight.
  deepEqual(keys(game.moveRange), keys(["1,3", "3,3", "2,4"]));
});

test("clicking a tile the selected unit can't reach drops the selection and moves nothing", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(8, 4);
  equal(game.selectedUnit, null);
  deepEqual([unit("knight").x, unit("knight").y], [2, 2]);
  equal(game.game.ap, 5);
});

const KNIGHT_SELECT = "sound/Knight_Select.mp3";

test("touching a unit plays its own select sound, even out of AP, when it can't be selected", async () => {
  let { game } = await board();
  game.handleTileClick(2, 2);
  equal(timesHeard(KNIGHT_SELECT), 1);
  const before = played.length;
  game.handleTileClick(3, 2); // the orc, which has none
  equal(played.length, before);

  played.length = 0;
  ({ game } = await board(STANDARD, { actionPointsPerTurn: 0 }));
  game.handleTileClick(2, 2);
  equal(timesHeard(KNIGHT_SELECT), 1);
  equal(game.selectedUnit, null);
});

// --- moving --------------------------------------------------------------

test("clicking a reachable tile moves the unit there for 1 AP, and puts it down", async () => {
  const { game, log, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  const knight = unit("knight");
  deepEqual([knight.x, knight.y], [1, 1]);
  equal(game.game.ap, 4);
  ok(log.includes("knight moves to (1,1). AP: 4"));
  equal(game.selectedUnit, null);
  deepEqual(keys(game.moveRange), []);
  // Picked up again, where it can walk is worked out from its new tile.
  game.handleTileClick(1, 1);
  equal(game.selectedUnit, knight);
  deepEqual(
    keys(game.moveRange),
    keys([
      "0,1",
      "2,1",
      "3,1",
      "1,0",
      "1,2",
      "1,3",
      "0,0",
      "0,2",
      "2,0",
      "2,2",
    ]),
  );
  // Out of the orc's reach now, so nothing to hit.
  deepEqual(game.attackTargets, []);
  ok(game.canUndo());
});

test("a move costs whatever the settings price it at", async () => {
  const { game } = await board(STANDARD, {
    actionCosts: { Move: 2, Attack: 1, Heal: 1 },
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  equal(game.game.ap, 3);
});

test("with too little AP left to move, a selected unit shows nowhere to walk but can still attack", async () => {
  const { game, unit } = await board(STANDARD, {
    actionPointsPerTurn: 1,
    actionCosts: { Move: 2, Attack: 1, Heal: 1 },
  });
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
  equal(game.moveRange.size, 0);
  deepEqual(game.attackTargets, [unit("orc")]);
  game.handleTileClick(1, 2);
  deepEqual([unit("knight").x, unit("knight").y], [2, 2], "didn't move");
});

test("spending the last AP drops the selection, and then nothing can be selected", async () => {
  const { game, unit } = await board(STANDARD, { actionPointsPerTurn: 1 });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  equal(game.game.ap, 0);
  deepEqual([unit("knight").x, unit("knight").y], [1, 1]);
  equal(game.selectedUnit, null);
  game.handleTileClick(1, 1);
  equal(game.selectedUnit, null);
});

test("clicks off the board, or once the challenge is over, do nothing", async () => {
  const { game } = await board();
  game.handleTileClick(9, 0);
  game.handleTileClick(-1, 2);
  game.handleTileClick(2, 5);
  equal(game.selectedUnit, null);
  game.game.gameOver = "defeat";
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null);
});

// --- attacking -----------------------------------------------------------

/** The damage the rules say `attacker` does to `defender` right now - worked out without touching the board. */
function damageOf(
  game: GameController,
  attacker: { id: number },
  defender: { id: number },
): number {
  return resolveAttack(game.game, attacker.id, defender.id).hits[0]!.damage;
}

test("attacking an enemy in reach deals the rules' damage for 1 AP, and drops the selection", async () => {
  const { game, log, unit } = await board();
  const knight = unit("knight");
  const orc = unit("orc");
  const damage = damageOf(game, knight, orc);
  ok(damage > 0 && damage < 1000, "a hit that leaves it standing");

  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(orc.hp, 1000 - damage);
  equal(orc.knockedOut, false);
  equal(game.game.ap, 4);
  deepEqual([knight.x, knight.y], [2, 2], "the attacker stays put");
  equal(game.selectedUnit, null);
  deepEqual(game.attackTargets, []);
  equal(game.moveRange.size, 0);
  ok(log.at(-1)!.startsWith(`knight attacks orc for ${damage}`));
  ok(log.at(-1)!.endsWith("AP: 4"));
  ok(game.canUndo());
});

test("the defender's bar drops with the damage number, 0.12s after the hit, and the yellow trail follows 0.4s later", async () => {
  const { game, frames, unit, advance } = await board();
  const orc = unit("orc");
  const damage = damageOf(game, unit("knight"), orc);
  const after = 1000 - damage;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);

  // With no art there's no swing to wait for, so the hit lands at once.
  let frame = frames.at(-1)!;
  equal(frame.displayHp.get(orc.id), 1000);
  equal(frame.effectHp.get(orc.id), 1000);
  frame = advance(119);
  equal(frame.displayHp.get(orc.id), 1000, "not yet");

  // 0.12s: the fill gets there in 0.01s.
  frame = advance(6);
  near(frame.displayHp.get(orc.id)!, 1000 - damage / 2);
  frame = advance(5);
  equal(frame.displayHp.get(orc.id), after);
  equal(frame.effectHp.get(orc.id), 1000, "the trail holds the old health");

  // 0.52s: the trail starts after it, easing out over 0.2s.
  equal(advance(390).effectHp.get(orc.id), 1000);
  near(advance(50).effectHp.get(orc.id)!, 1000 - damage * Math.sqrt(0.25));
  frame = advance(160);
  equal(
    frame.displayHp.has(orc.id),
    false,
    "done: the bar shows its real health",
  );
  equal(frame.effectHp.has(orc.id), false);
});

test("a health bar fades in with the damage number, stays a second, then fades out", async () => {
  const { game, frames, unit, advance } = await board();
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const bar = (frame: RenderState) => frame.healthBarOpacity.get(orc.id);
  equal(bar(frames.at(-1)!), undefined, "the hit has landed");
  equal(bar(advance(120)), 0, "0.12s: with the damage number");
  near(bar(advance(50))!, 0.5, "fading in over 0.1s");
  equal(bar(advance(50)), 1);
  equal(bar(advance(950)), 1, "1.05s: still up, the drain long done");
  near(bar(advance(100))!, 0.5, "fading out over its last 0.1s");
  equal(bar(advance(50)), undefined, "gone at 1.2s");
});

test("a hit that changes no health shows no health bar", async () => {
  const { game, unit, advance } = await board();
  const orc = unit("orc");
  orc.buffs.push({
    spec: {
      name: "shield",
      aura: "",
      effects: [{ kind: "barrier", value: 1 }],
      consume: "triggered",
      consumesAllOthers: false,
      unequipWithOngoingEnd: false,
      onePerCasterPerUnit: false,
      onePerCaster: false,
      diesWithCaster: false,
      overrideEquippable: false,
      sprouts: null,
      commands: false,
      hides: false,
    },
    sourceUnitId: orc.id,
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(orc.hp, 1000, "blocked");
  equal(advance(100).healthBarOpacity.has(orc.id), false);
});

test("a hit that empties the bar knocks the enemy out, and its body stays on the board", async () => {
  const { game, unit } = await board([
    placed("knight", 2, 2),
    placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
  ]);
  const orc = unit("orc");
  ok(damageOf(game, unit("knight"), orc) >= orc.hp);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual([orc.hp, orc.knockedOut], [0, true]);
  equal(game.game.koCount, 1);
  ok(game.game.units.includes(orc));
  // A body isn't something to attack again.
  game.handleTileClick(2, 2);
  deepEqual(game.attackTargets, []);
});

test("a unit that dies when knocked out leaves the board, still drawn while it fades over half a second", async () => {
  const { game, frames, unit, advance } = await board([
    placed("knight", 2, 2),
    placed("skeleton", 3, 2, 1, { healthFraction: 0.2 }),
  ]);
  const skeleton = unit("skeleton");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.units.includes(skeleton), false, "gone from the game");

  let frame = frames.at(-1)!;
  ok(frame.units.includes(skeleton), "still drawn");
  equal(frame.unitOpacity.get(skeleton.id), undefined, "not faded yet");
  // A death slows the board like a knockout: 0.8s at a tenth of the speed
  // is 0.08s of the fade.
  frame = advance(800);
  near(frame.unitOpacity.get(skeleton.id)!, 0.84);
  frame = advance(170);
  ok(frame.units.includes(skeleton));
  equal(frame.unitOpacity.get(skeleton.id), 0.5);
  frame = advance(300);
  equal(frame.units.includes(skeleton), false);
});

test("an enemy out of reach can't be attacked: clicking it just drops the selection", async () => {
  const { game, unit } = await board([
    placed("knight", 2, 2),
    placed("orc", 6, 2, 1),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(6, 2);
  equal(unit("orc").hp, 1000);
  equal(game.game.ap, 5);
  equal(game.selectedUnit, null);
  equal(game.canUndo(), false);
});

test("an attack costs whatever the settings price it at, and can't be made without the AP for it", async () => {
  let { game, unit } = await board(STANDARD, {
    actionCosts: { Move: 1, Attack: 2, Heal: 1 },
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.ap, 3);
  equal(unit("orc").hp < 1000, true);

  ({ game, unit } = await board(STANDARD, {
    actionCosts: { Move: 1, Attack: 6, Heal: 1 },
  }));
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"), "it can still be selected to move");
  deepEqual(game.attackTargets, []);
  game.handleTileClick(3, 2);
  equal(unit("orc").hp, 1000);
  equal(game.game.ap, 5);
});

// --- undo and reset ------------------------------------------------------
// Undo puts back a saved copy of the board, so units are looked up again
// afterwards rather than held across it.

const at = (u: { x: number; y: number }) => [u.x, u.y];

test("undo takes back a move: the unit goes back to its tile and the AP comes back", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  game.undo();
  deepEqual(at(unit("knight")), [2, 2]);
  equal(game.game.ap, 5);
  equal(game.selectedUnit, null);
  equal(game.moveRange.size, 0);
  equal(game.canUndo(), false);
});

test("undo takes back an attack: the defender's health and the AP come back, and its bar stops draining", async () => {
  const { game, frames, unit } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.undo();
  equal(unit("orc").hp, 1000);
  equal(game.game.ap, 5);
  const frame = frames.at(-1)!;
  equal(frame.displayHp.has(unit("orc").id), false);
  equal(frame.healthBarOpacity.size, 0);
});

test("undo stands a knocked-out enemy back up", async () => {
  const { game, unit } = await board([
    placed("knight", 2, 2),
    placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.koCount, 1);
  game.undo();
  deepEqual([unit("orc").hp, unit("orc").knockedOut], [200, false]);
  equal(game.game.koCount, 0);
});

test("undo brings back a unit that died, drawn once and solid rather than still fading", async () => {
  const { game, frames, unit } = await board([
    placed("knight", 2, 2),
    placed("skeleton", 3, 2, 1, { healthFraction: 0.2 }),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.undo();
  const skeleton = unit("skeleton");
  ok(skeleton, "back in the game");
  const frame = frames.at(-1)!;
  equal(frame.units.filter((u) => u.id === skeleton.id).length, 1);
  equal(frame.unitOpacity.has(skeleton.id), false);
});

test("undo steps back one action at a time, and does nothing once there's nothing left", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3); // the archer steps aside
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // the knight hits the orc
  equal(game.game.ap, 3);

  game.undo();
  equal(unit("orc").hp, 1000);
  deepEqual(at(unit("archer")), [1, 3], "the earlier move stands");
  equal(game.game.ap, 4);

  game.undo();
  deepEqual(at(unit("archer")), [2, 3]);
  equal(game.game.ap, 5);

  game.undo();
  deepEqual(at(unit("archer")), [2, 3]);
  equal(game.game.ap, 5);
});

test("resetting the turn takes back every action at once", async () => {
  const { game, unit } = await board();
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.resetTurn();
  deepEqual(at(unit("archer")), [2, 3]);
  equal(unit("orc").hp, 1000);
  equal(game.game.ap, 5);
  equal(game.canUndo(), false);
});

test("with nothing done yet, undo and reset change nothing", async () => {
  const { game } = await board();
  const units = game.game.units;
  game.undo();
  game.resetTurn();
  equal(game.game.units, units, "the very same units, not a restored copy");
  equal(game.game.ap, 5);
});

test("a challenge won by knocking out a knight ignores other knockouts, and wins on the last action point", async () => {
  // Knight Crossing's shape: an orc down doesn't count; the enemy knight
  // down with the turn's last AP wins rather than running out of AP.
  const { game, log, outcomes, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("orc", 2, 3, 1, { healthFraction: 0.2 }),
      placed("knight", 3, 2, 1, { healthFraction: 0.2 }),
    ],
    { actionPointsPerTurn: 2 },
    { script: WIN_ON_KNIGHT_KO },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(game.game.koCount, 1, "the orc is down");
  deepEqual(outcomes, [], "but it isn't a knight");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.ap, 0);
  // Over once the attack has finished: 0.08s of game time after its
  // swing, which is instant without art - 0.8s at the knockout's slow
  // motion.
  advance(800);
  deepEqual(outcomes, ["victory"]);
  ok(log.includes("Victory!"));
  equal(log.includes("Defeat."), false);
});

test("a challenge won by healing allies to full counts a healer's heal and a potion's, each its own action", async () => {
  // challenge517's shape: <onUnitHealed count="2" threshold="1.0">.
  const { game, log, outcomes, unit, advance } = await board(
    [
      placed("cleric", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.95 }),
      placed("knight", 1, 2, 0, { healthFraction: 0.8 }),
      placed("orc", 5, 2, 1),
    ],
    {},
    {
      hand: ["potion"],
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: {
          main: [
            node("onUnitHealed", { count: "2", threshold: "1.0" }, [
              node("sendTag", { tagName: "Winning" }),
              node("victory"),
            ]),
          ],
        },
      },
    },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(unit("archer").hp, 1000, "the cleric heals it to full");
  advance(2000);
  deepEqual(outcomes, [], "one heal of the two");
  game.handleHandClick(0);
  game.handleTileClick(1, 2);
  equal(unit("knight").hp, 1000, "the potion heals it to full");
  advance(2000);
  deepEqual(outcomes, ["victory"]);
  ok(log.includes("Victory!"));
});

test("undo takes a knockout back off the tally a script counts, so the same knockout counts again", async () => {
  const { game, outcomes, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    {},
    { script: LOSE_ON_ORC_KO },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  // Over once the attack has finished: 0.08s of game time after its
  // swing, which is instant without art - 0.8s at the knockout's slow
  // motion.
  advance(800);
  deepEqual(outcomes, ["defeat"]);
  game.undo();
  deepEqual(game.game.koCountByType, {});
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(800);
  deepEqual(outcomes, ["defeat", null, "defeat"]);
});

test("a won challenge locks the board, behind its end card; a lost one doesn't", async () => {
  const { game } = await board();
  equal(game.boardLocked, false);
  game.game.gameOver = "victory";
  equal(game.boardLocked, true);
  game.game.gameOver = "defeat";
  equal(game.boardLocked, false);
});

test("a won challenge can't be undone, but a lost one can", async () => {
  const { game } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  game.game.gameOver = "victory";
  equal(game.canUndo(), false);
  game.game.gameOver = "defeat";
  equal(game.canUndo(), true);
});

// --- the hand: readying and deploying tiles ------------------------------

/** Your deploy zone down the left edge, with the archer standing on its middle tile. */
const ZONE = [
  { x: 0, y: 0, player: 0 },
  { x: 0, y: 1, player: 0 },
  { x: 0, y: 2, player: 0 },
];
const WITH_ARCHER_IN_ZONE = [
  placed("knight", 2, 2),
  placed("archer", 0, 1),
  placed("orc", 3, 2, 1),
];

/** A board whose rack holds `hand`, with ZONE to deploy onto. */
function handBoard(hand: string[], over: Partial<GameSettings> = {}) {
  return board(WITH_ARCHER_IN_ZONE, over, { hand, deployZone: ZONE });
}

/** The middle of tile (x, y) on the 1024x768 canvas, with no board art: 9 columns, 5 rows up from the bottom edge. */
const tileCentre = (x: number, y: number): [number, number] => [
  ((x + 0.5) * 1024) / 9,
  768 - ((y + 0.5) * 768) / 5,
];

test("the puzzle's tiles fill the rack's six slots, and any more wait in the chest", async () => {
  const hand = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const { game, frames } = await handBoard(hand);
  deepEqual(game.rack, ["a", "b", "c", "d", "e", "f"]);
  deepEqual(game.chest, ["g", "h"]);
  deepEqual(frames.at(-1)!.hand, game.rack);

  const short = await handBoard(["knight"]);
  deepEqual(short.game.rack, ["knight", null, null, null, null, null]);
  deepEqual(short.game.chest, []);
});

test("clicking a unit tile on the rack readies it, lighting the free tiles of your deploy zone", async () => {
  const { game, frames } = await handBoard(["knight"]);
  game.handleTileClick(2, 2);
  game.handleHandClick(0);
  equal(game.selectedUnit, null, "readying a tile drops the board selection");
  deepEqual(keys(game.deployTargets), keys(["0,0", "0,2"]));
  deepEqual(keys(frames.at(-1)!.deployTargets), keys(["0,0", "0,2"]));
});

test("clicking the readied tile again puts it back", async () => {
  const { game } = await handBoard(["knight"]);
  game.handleHandClick(0);
  game.handleHandClick(0);
  equal(game.deployTargets.size, 0);
});

test("clicking a lit tile deploys the unit there for 1 AP, and its slot stays empty in place", async () => {
  const { game, log } = await handBoard(["knight", "archer", "orc"]);
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  const deployed = game.game.units.find((u) => u.x === 0 && u.y === 0)!;
  deepEqual(
    [deployed.typeName, deployed.player, deployed.hp],
    ["knight", 0, 1000],
  );
  deepEqual(game.rack, [null, "archer", "orc", null, null, null]);
  equal(game.game.ap, 4);
  ok(log.includes("knight deployed to (0,0). AP: 4"));
  equal(game.deployTargets.size, 0);
  equal(game.selectedUnit, null);
  ok(game.canUndo());
});

test("a deployed unit makes its entrance with its Deploy clip, popping in from 1.2x its size over 0.1s", async () => {
  const { game, advance, clips } = await board(
    WITH_ARCHER_IN_ZONE,
    {},
    { hand: ["knight"], deployZone: ZONE },
    [],
    PUPPET_ART,
    ["knight"],
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  const knight = game.game.units.find((u) => u.x === 0 && u.y === 0)!;
  near(advance(0).unitScales.get(knight.id)!, 1.2, "1.2x as it lands");
  near(advance(50).unitScales.get(knight.id)!, 1.1, "halfway back down");
  equal(advance(50).unitScales.has(knight.id), false, "its own size again");
  advance(400);
  deepEqual(clips(knight), ["Deploy", "IdleFull"], "then it rests");
});

test("a unit with no Deploy clip goes straight to rest, but still pops in", async () => {
  const { game, advance, clips } = await board(
    WITH_ARCHER_IN_ZONE,
    {},
    { hand: ["wraith"], deployZone: ZONE },
    [],
    WRAITH_ART,
    ["wraith"],
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  const wraith = game.game.units.find((u) => u.x === 0 && u.y === 0)!;
  near(advance(0).unitScales.get(wraith.id)!, 1.2);
  deepEqual(clips(wraith), ["IdleFull"]);
});

test("a wraith rising out of a body plays its Birth clip instead, with the same pop", async () => {
  const { game, advance, clips } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["wraith"], deployZone: ZONE },
    [],
    WRAITH_ART,
    ["wraith"],
  );
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  const wraith = game.game.units.find((u) => u.typeName === "wraith")!;
  near(advance(0).unitScales.get(wraith.id)!, 1.2);
  advance(700);
  deepEqual(clips(wraith), ["Birth", "IdleFull"]);
});

test("undo takes a deploy back: the unit leaves and its tile returns to the rack", async () => {
  const { game } = await handBoard(["knight"]);
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  game.undo();
  equal(
    game.game.units.some((u) => u.x === 0 && u.y === 0),
    false,
  );
  deepEqual(game.rack, ["knight", null, null, null, null, null]);
  equal(game.game.ap, 5);
});

test("clicking anywhere but a lit tile puts the readied tile back and handles the click as usual", async () => {
  const { game, unit } = await handBoard(["knight"]);
  game.handleHandClick(0);
  game.handleTileClick(5, 0); // an empty tile outside the zone
  equal(game.deployTargets.size, 0);
  equal(game.selectedUnit, null);

  game.handleHandClick(0);
  game.handleTileClick(0, 1); // the archer, standing in the zone
  equal(game.deployTargets.size, 0);
  equal(game.selectedUnit, unit("archer"));
  equal(game.rack[0], "knight", "nothing deployed");
});

test("a unit's deploy costs its own DeployCost whatever the settings price a Deploy at, and a dock item that price", async () => {
  const { game } = await handBoard(["knight", "pricey", "sword"], {
    actionCosts: { Move: 1, Attack: 1, Heal: 1, Deploy: 3 },
  });
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  equal(game.game.ap, 4, "the knight's 1");
  game.handleHandClick(1);
  game.handleTileClick(0, 2);
  equal(game.game.ap, 2, "the pricey unit's 2");
  game.handleHandClick(2);
  equal(game.deployTargets.size, 0, "the sword's 3 is more than is left");

  const priced = await handBoard(["sword"], {
    actionCosts: { Move: 1, Attack: 1, Heal: 1, Deploy: 3 },
  });
  priced.game.handleHandClick(0);
  priced.game.handleTileClick(2, 2); // onto the knight
  equal(priced.game.game.ap, 2);
});

test("without the AP for a tile's own cost, it can't be readied or dragged", async () => {
  const { game } = await handBoard(["pricey", "knight"], {
    actionPointsPerTurn: 1,
  });
  game.handleHandClick(0);
  equal(game.deployTargets.size, 0);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  equal(game.deployTargets.size, 0);
  game.handleHandClick(1);
  deepEqual(
    keys(game.deployTargets),
    keys(["0,0", "0,2"]),
    "the knight's 1 is",
  );
});

test("a free deploy (the TF2 scout's DeployCost 0) spends no AP, and can be made with none left, by tap or by drag", async () => {
  let { game, log } = await handBoard(["scout"]);
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  equal(game.game.units.find((u) => u.x === 0 && u.y === 0)?.typeName, "scout");
  equal(game.game.ap, 5);
  ok(log.includes("scout deployed to (0,0). AP: 5"));
  ok(game.canUndo(), "it's still an action to undo");
  game.undo();
  deepEqual(game.rack, ["scout", null, null, null, null, null]);

  ({ game } = await handBoard(["knight", "scout", "scout"], {
    actionPointsPerTurn: 0,
  }));
  game.handleHandClick(0);
  equal(game.deployTargets.size, 0, "the knight needs 1");
  game.handleHandClick(1);
  deepEqual(keys(game.deployTargets), keys(["0,0", "0,2"]));
  game.handleTileClick(0, 0);
  game.beginHandDrag(2, ...tileCentre(4, 4));
  deepEqual(keys(game.deployTargets), keys(["0,2"]));
  game.endHandDrag(...tileCentre(0, 2), true);
  deepEqual(
    game.game.units.filter((u) => u.typeName === "scout").map((u) => u.y),
    [0, 2],
  );
  equal(game.game.ap, 0);
});

test("a free deploy puts the +AP effect (APSpawn01) over the unit, in front and at once; a paid one doesn't", async () => {
  const fetched = recordFetches();
  const { game, advance } = await handBoard(["knight", "scout"]);
  ok(
    fetched.some((url) => url.endsWith("/Civ/TF2/Effects/APSpawn01.Puppet")),
    "loaded before play starts",
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  await new Promise((resolve) => setImmediate(resolve));
  deepEqual(advance(0).castEffects, [], "nothing for the knight");
  game.handleHandClick(1);
  game.handleTileClick(0, 2);
  await new Promise((resolve) => setImmediate(resolve));
  // Up in the same frame as the deploy: it isn't held back for the clip.
  const [plus, ...rest] = advance(0).castEffects;
  deepEqual(rest, []);
  deepEqual([plus!.x, plus!.y, plus!.layer, plus!.scale], [0, 2, "front", 1]);
});

test("a board with no free type in it doesn't load the +AP effect", async () => {
  const fetched = recordFetches();
  await handBoard(["knight"]);
  equal(
    fetched.some((url) => url.endsWith("/APSpawn01.Puppet")),
    false,
  );
});

test("the rack ignores clicks past its ends, and stops answering once the challenge is over", async () => {
  const { game } = await handBoard(["knight"]);
  game.handleHandClick(-1);
  game.handleHandClick(6);
  equal(game.deployTargets.size, 0);
  game.game.gameOver = "victory";
  game.handleHandClick(0);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  equal(game.deployTargets.size, 0);
});

test("clicking an empty rack slot does nothing, leaving a readied tile readied", async () => {
  let { game } = await handBoard(["knight"]);
  game.handleHandClick(1);
  equal(game.deployTargets.size, 0, "nothing lit");

  ({ game } = await handBoard(["knight"]));
  game.handleHandClick(0);
  game.handleHandClick(1);
  game.handleTileClick(0, 0);
  equal(
    game.game.units.find((u) => u.x === 0 && u.y === 0)?.typeName,
    "knight",
    "the knight was still the readied tile",
  );
});

test("dragging a tile onto a lit tile deploys it there", async () => {
  const { game } = await handBoard(["knight"]);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  deepEqual(keys(game.deployTargets), keys(["0,0", "0,2"]), "lit while held");
  game.updateHandDrag(...tileCentre(1, 1));
  game.endHandDrag(...tileCentre(0, 2), true);
  equal(
    game.game.units.find((u) => u.x === 0 && u.y === 2)?.typeName,
    "knight",
  );
  equal(game.rack[0], null);
});

test("dropping a dragged tile anywhere else puts it back on the rack, unreadied", async () => {
  const { game } = await handBoard(["knight"]);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  game.endHandDrag(...tileCentre(5, 3), true);
  equal(game.rack[0], "knight");
  equal(game.deployTargets.size, 0);
  equal(game.game.ap, 5);
});

test("pressing a tile without dragging readies it, and pressing it again puts it back", async () => {
  const { game } = await handBoard(["knight"]);
  game.beginHandDrag(0, 10, 10);
  game.endHandDrag(10, 10, false);
  deepEqual(keys(game.deployTargets), keys(["0,0", "0,2"]));
  game.beginHandDrag(0, 10, 10);
  game.endHandDrag(10, 10, false);
  equal(game.deployTargets.size, 0);
});

test("an empty slot can't be picked up, and moving or dropping with nothing held does nothing", async () => {
  const { game } = await handBoard(["knight"]);
  game.beginHandDrag(3, 10, 10);
  equal(game.deployTargets.size, 0);
  game.updateHandDrag(...tileCentre(0, 0));
  game.endHandDrag(...tileCentre(0, 0), true);
  equal(game.rack[0], "knight");
  equal(game.game.ap, 5);
});

test("a wraith can rise out of a body as well as the deploy zone, stomping the body as it lands", async () => {
  const { game, log, frames } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["wraith"], deployZone: ZONE },
  );
  const body = game.game.units.find((u) => u.typeName === "orc")!;
  game.handleHandClick(0);
  deepEqual(keys(game.deployTargets), keys(["0,0", "0,1", "0,2", "4,2"]));
  game.handleTileClick(4, 2);
  equal(
    game.game.units.find((u) => u.x === 4 && u.y === 2)?.typeName,
    "wraith",
  );
  equal(game.game.units.includes(body), false, "the body is gone");
  equal(game.game.stompCount, 1);
  ok(log.includes("orc is stomped!"));
  ok(heard("sound/KO_Player_Stomp.mp3"), "the stomp's thud");
  ok(frames.at(-1)!.units.includes(body), "still drawn while it fades");
});

/** Bloodrage buffs `unit` carries, by the body each came from. */
const ragesOf = (unit: Unit) =>
  unit.buffs
    .filter((b) => b.spec.name === "bloodrageBuff")
    .map((b) => b.sourceUnitId);

test("walking onto a fallen Tribe unit enrages each of its standing teammates", async () => {
  const { game, log, unit } = await board([
    placed("knight", 2, 2),
    placed("warrior", 3, 2, 1, { knockedOut: true }),
    placed("warrior", 6, 2, 1),
    placed("warrior", 6, 4, 1, { knockedOut: true }),
  ]);
  const [, body, standing, down] = game.game.units;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(unit("knight").x, 3, "walked on");
  deepEqual(ragesOf(standing!), [body!.id]);
  deepEqual(ragesOf(down!), [], "a knocked-out one gets none");
  ok(log.includes("warrior gains bloodrageBuff."));
});

test("a Tribe unit with no art at all is still enraged by the stomp, and plays nothing", async () => {
  const { game, log, advance } = await board([
    placed("knight", 2, 2),
    placed("grunt", 3, 2, 1, { knockedOut: true }),
    placed("grunt", 6, 2, 1),
  ]);
  const [, body, grunt] = game.game.units;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(2000);
  deepEqual(ragesOf(grunt!), [body!.id]);
  ok(log.includes("grunt gains bloodrageBuff."));
});

test("a unit deployed onto a fallen Tribe unit enrages its teammates too", async () => {
  const { game, log } = await board(
    [
      placed("knight", 2, 2),
      placed("warrior", 4, 2, 1, { knockedOut: true }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    { hand: ["wraith"], deployZone: ZONE },
  );
  const [, body, standing] = game.game.units;
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  deepEqual(ragesOf(standing!), [body!.id]);
  ok(log.includes("warrior gains bloodrageBuff."));
});

test("stomping your own side's fallen Tribe unit enrages nobody", async () => {
  const { game, log } = await board([
    placed("knight", 2, 2),
    placed("warrior", 3, 2, 0, { knockedOut: true }),
    placed("warrior", 1, 1),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.stompCount, 1);
  deepEqual(
    ragesOf(game.game.units.find((u) => u.typeName === "warrior")!),
    [],
  );
  ok(!log.some((line) => line.includes("bloodrageBuff")));
});

/** Which look `unit`'s warrior puppet is drawn in - "calm" or "angry" (its BloodRage upgrade). */
const rageLook = (frame: RenderState, unit: { id: number }) =>
  /rage\/(\w+)-hd\.png$/.exec(srcOf(frame.poses.get(unit.id)![0]!.image))?.[1];
/** A Tribe warrior's Bloodrage buff, as the rules engine puts it on. */
const enrage = (unit: Unit) =>
  unit.buffs.push({
    spec: DATABASE.get("warrior")!.bloodrage!,
    sourceUnitId: 99,
  });
/** The knight at (2,2) beside a fallen enemy warrior at (3,2), with that warrior's teammate at (6,2); both warriors drawn. */
const fallenTribe = (civs: CivInfo[] = []) =>
  board(
    [
      placed("knight", 2, 2),
      placed("warrior", 3, 2, 1, { knockedOut: true }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    {},
    civs,
    RAGE_ART,
    ["knight", "warrior"],
  );
test("the other side's Tribe units play GainBloodRage through as the walker lands on their fallen, then rest in their angry look", async () => {
  const { game, frames, advance, clip } = await fallenTribe();
  const teammate = game.game.units[2]!;
  equal(rageLook(frames.at(-1)!, teammate), "calm");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(290);
  ok(clip(teammate) !== "GainBloodRage", "not before the walker lands");
  advance(20); // 0.31s: landed, one tile at 0.3s
  equal(clip(teammate), "GainBloodRage");
  advance(1230); // 1.54s, just short of the 1.25s clip's end
  equal(clip(teammate), "GainBloodRage", "played through, not cut");
  equal(rageLook(frames.at(-1)!, teammate), "calm", "its old look meanwhile");
  advance(20); // 1.56s
  equal(rageLook(frames.at(-1)!, teammate), "angry");
  ok(clip(teammate) !== "GainBloodRage", "and at rest");
});

test("a wraith eating a fallen Tribe unit sets its teammates raging at the bite, and they play GainBloodRage through", async () => {
  const { game, frames, advance, clip } = await board(
    [
      placed("wraith", 2, 2),
      placed("warrior", 3, 2, 1, { knockedOut: true }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    {},
    [],
    { ...WRAITH_ART, ...RAGE_ART },
    ["wraith", "warrior"],
  );
  const teammate = game.game.units[2]!;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(690);
  ok(clip(teammate) !== "GainBloodRage", "not before the Consume's bite");
  advance(20); // 0.71s: the bite, the Consume's Attack tag at 0.7s
  equal(clip(teammate), "GainBloodRage");
  advance(1230); // 1.94s
  equal(
    clip(teammate),
    "GainBloodRage",
    "past the attack's end, still playing",
  );
  equal(rageLook(frames.at(-1)!, teammate), "calm");
  advance(20); // 1.96s: 0.7 + 1.25
  equal(rageLook(frames.at(-1)!, teammate), "angry");
});

test("a Tribe unit the witch's blast fells as it enrages it plays its fall, not GainBloodRage, and looks angry from the attack's finish", async () => {
  const { game, advance, clip, clips } = await board(
    [
      placed("witch", 1, 2),
      placed("warrior", 3, 2, 1, { knockedOut: true }),
      placed("warrior", 4, 2, 1, { healthFraction: 0.1 }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...RAGE_ART },
    ["witch", "warrior"],
  );
  const [, , felled, teammate] = game.game.units as [Unit, Unit, Unit, Unit];
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  ok(felled.knockedOut, "the blast fells it");
  // The hit at 0.2s slows the game to a tenth for 0.8s, so the attack's
  // finish - 0.38s of game time, 0.06 + the 0.3s Ability + 0.02 - comes
  // at 1.1s, and the 0.8s fall's end at 0.2 + 0.8 + 0.72 = 1.72s. In
  // 10ms frames, since one frame runs at the speed it starts at.
  const run = (ms: number) => {
    for (let t = 10; t < ms; t += 10) advance(10);
    return advance(10);
  };
  let frame = run(210);
  equal(clip(felled), "KnockedOut");
  equal(rageLook(frame, felled), "calm");
  equal(clip(teammate), "GainBloodRage", "one the blast missed still rages");
  await settle();
  frame = advance(0);
  const burstsAt = (x: number) =>
    frame.castEffects.filter((e) => e.x === x && e.y === 2).length;
  deepEqual(
    [burstsAt(4), burstsAt(6)],
    [0, 1],
    "no rage burst on the felled one: its GainBloodRage never ran a frame",
  );
  frame = run(880); // 1.09s
  equal(rageLook(frame, felled), "calm", "until the attack finishes");
  frame = run(20); // 1.11s
  equal(rageLook(frame, felled), "angry");
  equal(clip(felled), "KnockedOut", "its fall plays on");
  frame = run(620); // 1.73s
  equal(clip(felled), "KnockedOutIdle");
  equal(rageLook(frame, felled), "angry");
  deepEqual(clips(felled), ["IdleWeak", "KnockedOut", "KnockedOutIdle"]);
});

test("GainBloodRage spawns its own burst on the enraged unit", async () => {
  const { game, advance } = await fallenTribe();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(310);
  await settle();
  ok(advance(0).castEffects.some((e) => e.x === 6 && e.y === 2));
});

test("a stomped body bursts with the orcs' own effect when its side fields the orcs, whichever side that is", async () => {
  const stompedAt = async (
    preplace: PreplacedUnit[],
    civs: CivInfo[],
  ): Promise<boolean> => {
    const { game, advance } = await board(preplace, {}, {}, civs, RAGE_ART, [
      "knight",
      "warrior",
    ]);
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
    advance(310);
    await settle();
    return advance(0).castEffects.some((e) => e.x === 3 && e.y === 2);
  };
  const enemyBody = [
    placed("knight", 2, 2),
    placed("warrior", 3, 2, 1, { knockedOut: true }),
  ];
  const ownBody = [
    placed("knight", 2, 2),
    placed("warrior", 3, 2, 0, { knockedOut: true }),
  ];
  equal(await stompedAt(enemyBody, [ORCS]), true, "the other side's");
  equal(await stompedAt(ownBody, [ORCS]), true, "the player's own");
  equal(await stompedAt(enemyBody, []), false, "a side that isn't the orcs");
});

test("the orcs' stomp burst is loaded before play starts, but only on a board where a side fields the orcs", async () => {
  const fetched = recordFetches();
  await fallenTribe([ORCS]);
  const burst = "/Civ/Orcs/Effects/CorpseStompBR01.Puppet";
  equal(fetched.filter((url) => url.endsWith(burst)).length, 1);
  fetched.length = 0;
  await fallenTribe();
  equal(fetched.filter((url) => url.endsWith(burst)).length, 0);
});

// --- the TF2 stomp's action point --------------------------------------

/** `stomper` at 2,2 one tile from a body of `bodySide`'s at 3,2, with the wheel's and the effects' art, and the stomp made. */
async function stompBoard(stomper: string, bodySide = 1) {
  const b = await board(
    [
      placed(stomper, 2, 2),
      placed("orc", 3, 2, bodySide, { knockedOut: true }),
    ],
    {},
    {},
    [],
    { ...WHEEL_ART, ...PUPPET_ART },
  );
  b.game.handleTileClick(2, 2);
  b.game.handleTileClick(3, 2);
  await settle();
  return b;
}
const burstOn = (frame: RenderState, x: number, y: number) =>
  frame.castEffects.some((e) => e.x === x && e.y === y);

test("a TF2 unit stomping an enemy body earns back the walk's point; TF2's burst goes off as it lands, and a gem lights on the wheel, turned to the AP it then has", async () => {
  const { game, advance } = await stompBoard("stomper");
  equal(game.game.ap, 5, "5, less 1 for the walk, and 1 back");
  // A tile's walk: it lands at 0.3s.
  let frame = advance(290);
  equal(burstOn(frame, 3, 2), false);
  deepEqual(frame.apWheel!.effects, []);
  frame = advance(20);
  ok(burstOn(frame, 3, 2), "TF2's burst over the body");
  const [gem, ...rest] = frame.apWheel!.effects;
  deepEqual(rest, []);
  // -72 x (1 + the 6 AP the original's visuals see: the point back, the
  // walk's not yet paid); hung its CornerOffset (6, 20) back from the centre.
  deepEqual([gem!.rotationDeg, gem!.offsetUnits], [-504, { x: -6, y: 20 }]);
  ok(gem!.pose.length > 0);
  deepEqual(advance(1000).apWheel!.effects, [], "gone once its Play is over");
});

test("TF2's burst and gem load before play starts, on a board with an <APForStomp/> type and only there", async () => {
  const loaded = async (unit: string) => {
    const fetched = recordFetches();
    await board([placed(unit, 2, 2)]);
    return ["CorpseStompAP01", "APRegen01"].map((effect) =>
      fetched.some((url) => url.endsWith(`/Civ/TF2/Effects/${effect}.Puppet`)),
    );
  };
  deepEqual(await loaded("stomper"), [true, true]);
  deepEqual(await loaded("knight"), [false, false]);
});

test("a stomp that earns nothing - the player's own body, or a unit without the bonus - costs the walk's point, with no TF2 burst or gem", async () => {
  for (const [stomper, side] of [
    ["stomper", 0],
    ["knight", 1],
  ] as const) {
    const { game, advance } = await stompBoard(stomper, side);
    equal(game.game.ap, 4, `${stomper} on side ${side}'s body`);
    const frame = advance(310);
    // The plain burst has no art in these tests.
    equal(burstOn(frame, 3, 2), false);
    deepEqual(frame.apWheel!.effects, []);
  }
});

test("an attack's stomp lights the gem for the AP its visuals see, the attack's price not yet paid: consuming a body, or lunging onto one", async () => {
  const cases: [string, number, number][] = [
    ["stompeater", 2, 3],
    ["stomplunger", 1, 4],
  ];
  for (const [attacker, fromX, targetX] of cases) {
    const { game, advance } = await board(
      [
        placed(attacker, fromX, 2),
        placed("orc", 3, 2, 1, { knockedOut: true }),
        placed("orc", 4, 2, 1),
      ],
      {},
      {},
      [],
      { ...WHEEL_ART, ...PUPPET_ART },
    );
    game.handleTileClick(fromX, 2);
    game.handleTileClick(targetX, 2);
    await settle();
    equal(game.game.ap, 5, `${attacker}: the attack's point back`);
    const [gem] = advance(10).apWheel!.effects;
    equal(gem!.rotationDeg, -504, attacker);
  }
});

test("a deploy onto an enemy body earns the point at once, its gem turned for the AP before the deploy's price", async () => {
  const { game, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["stompriser"], deployZone: ZONE },
    [],
    { ...WHEEL_ART, ...PUPPET_ART },
  );
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  await settle();
  equal(game.game.ap, 5, "the deploy's point back");
  const [gem] = advance(10).apWheel!.effects;
  equal(gem!.rotationDeg, -504);
});

test("undoing a stomp before the walker lands takes back the point and the gem with it", async () => {
  const { game, advance } = await stompBoard("stomper");
  game.undo();
  equal(game.game.ap, 5);
  deepEqual(advance(310).apWheel!.effects, []);
});

test("an enraged unit's attack calms it and every teammate it spends the rage of, as the attack finishes", async () => {
  const { game, frames, advance, unit } = await board(
    [placed("warrior", 2, 2), placed("warrior", 0, 0), placed("orc", 3, 2, 1)],
    {},
    {},
    [],
    RAGE_ART,
    ["warrior"],
  );
  const [attacker, teammate] = game.game.units;
  enrage(attacker!);
  enrage(teammate!);
  advance(0);
  equal(rageLook(frames.at(-1)!, attacker!), "angry");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(unit("orc").hp, 550, "300 x 1.5 = 450");
  advance(1070);
  equal(rageLook(frames.at(-1)!, attacker!), "angry");
  equal(rageLook(frames.at(-1)!, teammate!), "angry");
  advance(20); // 1.09s: done at 0.06 + the 1s clip + 0.02
  equal(rageLook(frames.at(-1)!, attacker!), "calm");
  equal(rageLook(frames.at(-1)!, teammate!), "calm");
});

test("a unit placed enraged starts with its Bloodrage, and its angry look; a type without Bloodrage ignores it", async () => {
  const { game, frames } = await board(
    [
      placed("warrior", 2, 2, 0, { enraged: true }),
      placed("warrior", 3, 2),
      placed("knight", 4, 2, 0, { enraged: true }),
    ],
    {},
    {},
    [],
    RAGE_ART,
    ["warrior"],
  );
  const [enragedOne, calm, knight] = game.game.units;
  deepEqual(enragedOne!.buffs, [{ spec: RAGE, sourceUnitId: -1 }]);
  deepEqual(calm!.buffs, []);
  deepEqual(knight!.buffs, []);
  equal(rageLook(frames.at(-1)!, enragedOne!), "angry");
  equal(rageLook(frames.at(-1)!, calm!), "calm");
});

test("an enraged healer's heal spends its rage, and its side's, calming them as the heal finishes", async () => {
  const { game, frames, advance, unit } = await board(
    [
      placed("mystic", 2, 2),
      placed("warrior", 0, 0),
      placed("knight", 3, 2, 0, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    RAGE_ART,
    ["mystic", "warrior"],
  );
  const [mystic, warrior] = game.game.units;
  enrage(mystic!);
  enrage(warrior!);
  advance(0);
  equal(rageLook(frames.at(-1)!, mystic!), "angry");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(
    unit("knight").hp,
    950,
    "healed for 300 x 1.5 - the rage lifts the heal too",
  );
  deepEqual([mystic!.buffs, warrior!.buffs], [[], []], "spent in the rules");
  advance(360); // done at 0.06 + the 0.3s Ability + 0.01
  equal(rageLook(frames.at(-1)!, mystic!), "angry");
  equal(rageLook(frames.at(-1)!, warrior!), "angry");
  advance(20);
  equal(rageLook(frames.at(-1)!, mystic!), "calm");
  equal(rageLook(frames.at(-1)!, warrior!), "calm");
});

test("a unit deployed onto a fallen Tribe unit sets its teammates raging at once, and angry once GainBloodRage has played", async () => {
  const { game, frames, advance, clip } = await board(
    [
      placed("knight", 2, 2),
      placed("warrior", 4, 2, 1, { knockedOut: true }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    { hand: ["wraith"], deployZone: ZONE },
    [],
    RAGE_ART,
    ["warrior"],
  );
  const teammate = game.game.units[2]!;
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  advance(10);
  equal(clip(teammate), "GainBloodRage");
  advance(1230); // 1.24s
  equal(rageLook(frames.at(-1)!, teammate), "calm");
  advance(20); // 1.26s: the 1.25s clip's end
  equal(rageLook(frames.at(-1)!, teammate), "angry");
});

test("undoing the stomp takes the rage and its look away again", async () => {
  const { game, frames, advance } = await fallenTribe();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(1600);
  const enraged = game.game.units.find((u) => u.x === 6)!;
  equal(rageLook(frames.at(-1)!, enraged), "angry");
  game.undo();
  advance(0);
  const teammate = game.game.units.find((u) => u.x === 6)!;
  deepEqual(teammate.buffs, []);
  equal(rageLook(frames.at(-1)!, teammate), "calm");
});

test("a wraith rising out of a body is drawn with its spawn effect at a unit's own scale, as the original's spawner leaves it", async () => {
  const { game, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["wraith"], deployZone: ZONE },
    [],
    PUPPET_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  await new Promise((resolve) => setImmediate(resolve));
  const [spawn] = advance(10).castEffects;
  deepEqual([spawn!.x, spawn!.y, spawn!.scale], [4, 2, 1]);
});

test("readying a wraith, by tap or by drag, marks each body it can rise out of with the ability reticle", async () => {
  const { game, frames, unit } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["wraith", "knight"], deployZone: ZONE },
  );
  const body = unit("orc");
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
  game.handleHandClick(0);
  deepEqual(frames.at(-1)!.bodyDeployTargets, [body]);
  game.handleHandClick(0); // put back
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  deepEqual(frames.at(-1)!.bodyDeployTargets, [body]);
  game.endHandDrag(...tileCentre(4, 4), true);
  // A plain unit can't land on a body.
  game.handleHandClick(1);
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
});

test("readying a bamboo lights every free tile outside the deploy zones, a body's too, and puts no reticle on the body - tapped or dragged", async () => {
  const { game, frames } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["boardblocker"], deployZone: ZONE },
  );
  game.handleHandClick(0);
  ok(game.deployTargets.has("4,2"), "the body's tile");
  ok(game.deployTargets.has("5,3"), "any free tile");
  ok(!game.deployTargets.has("2,2"), "not under someone standing");
  ok(!game.deployTargets.has("0,1"), "nor in a deploy zone");
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
  game.handleHandClick(0); // put back
  game.beginHandDrag(0, ...tileCentre(4, 4));
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
});

test("a phantom standing on a deploy tile doesn't block it: a unit deployed there stomps it, for no action point back, and it fades out", async () => {
  const { game, log, frames, unit } = await board(
    [placed("knight", 2, 2), placed("phantom", 0, 1, 1)],
    {},
    { hand: ["stomper"], deployZone: ZONE },
  );
  const phantom = unit("phantom");
  const ap = game.game.ap;
  game.handleHandClick(0);
  ok(game.deployTargets.has("0,1"));
  deepEqual(frames.at(-1)!.bodyDeployTargets, [], "no reticle on it");
  game.handleTileClick(0, 1);
  deepEqual(
    game.game.units.filter((u) => u.x === 0 && u.y === 1),
    [unit("stomper")],
  );
  equal(game.game.stompCount, 1);
  equal(game.game.koCount, 0, "stomped, not knocked out");
  equal(game.game.ap, ap - 1);
  ok(log.includes("phantom is stomped!"));
  ok(heard("sound/KO_Player_Stomp.mp3"), "the stomp's thud");
  ok(frames.at(-1)!.units.includes(phantom), "still drawn while it fades");
  equal(phantom.knockedOut, true, "down, not in anyone's way");

  game.undo();
  deepEqual(
    [unit("phantom").x, unit("phantom").y, unit("phantom").knockedOut],
    [0, 1, false],
    "undo stands it back up",
  );
});

test("readying a wraith marks a phantom on its own deploy tile with the ability reticle, and not one anywhere else", async () => {
  const { game, frames } = await board(
    [
      placed("knight", 2, 2),
      placed("phantom", 0, 1, 1),
      placed("phantom", 4, 2, 1),
    ],
    {},
    { hand: ["wraith"], deployZone: ZONE },
  );
  game.handleHandClick(0);
  equal(game.deployTargets.has("4,2"), false);
  deepEqual(
    frames.at(-1)!.bodyDeployTargets.map((u) => [u.x, u.y]),
    [[0, 1]],
  );
});

test("a plain unit can land on a body in its own zone, with no reticle on it", async () => {
  const [{ x, y }] = ZONE.filter((tile) => tile.player === 0);
  const { game, frames } = await board(
    [placed("orc", x!, y!, 1, { knockedOut: true })],
    {},
    { hand: ["knight"], deployZone: ZONE },
  );
  game.handleHandClick(0);
  ok(game.deployTargets.has(`${x},${y}`));
  deepEqual(frames.at(-1)!.bodyDeployTargets, []);
});

test("a plain unit isn't offered a body to deploy onto", async () => {
  const { game } = await board(
    [placed("knight", 2, 2), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["knight"], deployZone: ZONE },
  );
  game.handleHandClick(0);
  equal(game.deployTargets.has("4,2"), false);
});

test("lifting a tile off the rack plays its pick-up sound, a unit's or an item's, and out of AP it only plays the sound", async () => {
  let { game } = await handBoard(["knight", "sword"]);
  game.beginHandDrag(0, ...tileCentre(4, 4));
  equal(timesHeard("sound/Knight_PickUp.mp3"), 1);
  game.endHandDrag(...tileCentre(4, 4), true);
  game.beginHandDrag(1, ...tileCentre(4, 4));
  equal(timesHeard("sound/Touch_Sword.mp3"), 1);

  ({ game } = await handBoard(["knight"], { actionPointsPerTurn: 0 }));
  game.beginHandDrag(0, 100, 200);
  equal(timesHeard("sound/Knight_PickUp.mp3"), 2);
  equal(game.deployTargets.size, 0);
});

test("a unit deployed onto the board plays its own deploy sound", async () => {
  const { game } = await handBoard(["knight"]);
  game.handleHandClick(0);
  equal(timesHeard("sound/Knight_Deploy.mp3"), 0);
  game.handleTileClick(0, 0);
  equal(timesHeard("sound/Knight_Deploy.mp3"), 1);
});

/** A rack of two tiles drawn with TILE_PUPPET_XML, with ZONE to deploy onto. */
function tileRack() {
  return board(
    WITH_ARCHER_IN_ZONE,
    {},
    { hand: ["tile", "tile"], deployZone: ZONE },
    [],
    TILE_ART,
    ["tile"],
  );
}
/** The picture a pose shows ("body", "blink", "selected"...), if there is a pose. */
const lookOf = (pose: PuppetPose | undefined) =>
  pose && /\/(\w+)-hd\.png$/.exec(srcOf(pose[0]!.image))?.[1];
/** What each of the rack's first two slots shows in `frame`. */
const rackLooks = (frame: RenderState) =>
  [0, 1].map((i) => lookOf(frame.handPoses.get(i)));

test("tiles resting on the rack loop their IdleFull on the board's one clock, and a readied one its Select from the moment it was picked", async () => {
  const { game, advance } = await tileRack();
  deepEqual(rackLooks(advance(0)), ["body", "body"]);
  deepEqual(rackLooks(advance(800)), ["blink", "blink"], "in step");

  game.handleHandClick(0);
  deepEqual(rackLooks(advance(0)), ["body", "blink"], "its Select starts");
  deepEqual(rackLooks(advance(250)), ["selected", "body"]);
  deepEqual(rackLooks(advance(250)), ["body", "body"], "and loops");

  game.handleHandClick(0);
  deepEqual(rackLooks(advance(300)), ["blink", "blink"], "back in step");
});

test("while the tiles are asleep each one on the rack plays its Sleep, but a readied one still plays its Select", async () => {
  const { game, advance } = await tileRack();
  game.tilesAsleep = true;
  deepEqual(rackLooks(advance(10)), ["asleep", "asleep"]);
  game.handleHandClick(0);
  deepEqual(rackLooks(advance(250)), ["selected", "asleep"]);
});

test("a dragged tile leaves its slot and follows the pointer, looping its PickedUp from the moment it was lifted", async () => {
  const { game, advance } = await tileRack();
  advance(800);
  game.beginHandDrag(0, 100, 200);
  let frame = advance(0);
  deepEqual(rackLooks(frame), [undefined, "blink"], "gone from its slot");
  deepEqual(
    [lookOf(frame.handDrag?.pose), frame.handDrag?.x, frame.handDrag?.y],
    ["body", 100, 200],
  );

  game.updateHandDrag(300, 400);
  frame = advance(250);
  deepEqual(
    [lookOf(frame.handDrag?.pose), frame.handDrag?.x, frame.handDrag?.y],
    ["picked", 300, 400],
  );
  equal(lookOf(advance(250).handDrag?.pose), "body", "and loops");

  game.endHandDrag(300, 400, true); // on the knight: back to the rack
  frame = advance(0);
  equal(frame.handDrag, null);
  deepEqual(rackLooks(frame), ["body", "body"]);
});

test("a dragged tile with no art isn't drawn at the pointer", async () => {
  const { game, frames } = await handBoard(["knight"]);
  game.beginHandDrag(0, 100, 200);
  equal(frames.at(-1)!.handDrag, null);
});

// --- item tiles: gear, potions and spells -------------------------------

const buffNames = (u: { buffs: { spec: BuffSpec }[] }) =>
  u.buffs.map((b) => b.spec.name);

test("a gear tile lights up your own units that can wear it, not the enemy's", async () => {
  const { game } = await board(STANDARD, {}, { hand: ["sword"] });
  game.handleHandClick(0);
  deepEqual(keys(game.deployTargets), keys(["2,2", "2,3"]));
});

test("equipping gear puts it on the unit for 1 AP with its sound, and undo takes it off again", async () => {
  const { game, log, unit } = await board(STANDARD, {}, { hand: ["sword"] });
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual(buffNames(unit("knight")), ["sword"]);
  equal(game.game.ap, 4);
  equal(game.rack[0], null);
  ok(log.includes("knight equips sword. AP: 4"));
  ok(heard("sound/Equip_Sword.mp3"));

  game.undo();
  deepEqual(buffNames(unit("knight")), []);
  equal(game.rack[0], "sword");
});

test("a preplaced unit starts out wearing its <equip>s, in order and self-sourced, with nothing heard or logged", async () => {
  const { unit, log } = await board([
    placed("knight", 2, 2, 0, { equip: ["sword", "armor"] }),
    placed("orc", 6, 2, 1),
  ]);
  const knight = unit("knight");
  deepEqual(
    knight.buffs.map((b) => [b.spec.name, b.sourceUnitId]),
    [
      ["sword", knight.id],
      ["armor", knight.id],
    ],
  );
  deepEqual(unit("orc").buffs, []);
  ok(!heard("sound/Equip_Sword.mp3"));
  ok(!log.some((line) => line.includes("equips")));
});

test("a preplaced one-use item leaves nothing and heals nothing: setup equips it at full health, before the healthFraction", async () => {
  const { unit } = await board([
    placed("knight", 2, 2, 0, { healthFraction: 0.5, equip: ["potion"] }),
  ]);
  deepEqual([unit("knight").hp, unit("knight").buffs], [500, []]);
});

test("a preplaced unit's max HP gear raises its HP with it - a helm and a plate put a 1000 HP knight on 1200 of 1200 - and its healthFraction is a share of that", async () => {
  const { unit } = await board([
    placed("knight", 2, 2, 0, { equip: ["resistHelm", "spikePlate"] }),
    placed("orc", 6, 2, 1, { healthFraction: 0.5, equip: ["resistHelm"] }),
  ]);
  deepEqual([unit("knight").hp, maxHpOf(unit("knight"))], [1200, 1200]);
  deepEqual([unit("orc").hp, maxHpOf(unit("orc"))], [550, 1100]);
});

test("equipping max HP gear raises the unit's HP by as much, and undo takes it off again", async () => {
  const { game, unit } = await board(STANDARD, {}, { hand: ["resistHelm"] });
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual([unit("knight").hp, maxHpOf(unit("knight"))], [1100, 1100]);
  game.undo();
  deepEqual([unit("knight").hp, maxHpOf(unit("knight"))], [1000, 1000]);
});

test("a preplaced <equip> naming no item is skipped with a warning, and a power leaves nothing", async () => {
  const { unit, log } = await board([
    placed("knight", 2, 2, 0, { equip: ["ghostgear", "inferno", "sword"] }),
  ]);
  deepEqual(buffNames(unit("knight")), ["sword"]);
  ok(log.includes('(warning: no item entry for "ghostgear")'));
});

test("a unit already wearing a piece of gear isn't offered another the same", async () => {
  const { game } = await board(STANDARD, {}, { hand: ["sword", "sword"] });
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  game.handleHandClick(1);
  deepEqual(keys(game.deployTargets), keys(["2,3"]));
});

test("a potion only goes on a hurt ally, heals it, and leaves nothing on it", async () => {
  const { game, log, unit, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 3, 2, 1),
    ],
    {},
    { hand: ["potion"] },
  );
  const archer = unit("archer");
  const healed = resolveItemHeal(game.game, archer.id, 300, 0.5).hits[0]!
    .hpAfter;
  game.handleHandClick(0);
  deepEqual(keys(game.deployTargets), keys(["2,3"]), "the knight's unhurt");
  game.handleTileClick(2, 3);
  equal(archer.hp, healed);
  ok(healed > 500);
  deepEqual(buffNames(archer), [], "used up on the spot");
  ok(log.includes("archer equips potion. AP: 4"));
  ok(heard("sound/Potion.mp3"));
  // Its bar fills from where it was, at once, the trail still under it.
  const frame = advance(200);
  equal(frame.displayHp.get(archer.id), healed);
  equal(frame.effectHp.get(archer.id), 500);
});

test("a potion stands a knocked-out ally back up", async () => {
  const { game, log, unit } = await board(
    [placed("knight", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    {},
    { hand: ["potion"] },
  );
  const archer = unit("archer");
  const revivedHp = resolveItemHeal(game.game, archer.id, 300, 0.5).hits[0]!
    .hpAfter;
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  deepEqual([archer.knockedOut, archer.hp], [false, revivedHp]);
  ok(log.includes("potion revives archer. AP: 4"));
});

test("a spell cast on the board can go anywhere, and hits the enemies where it lands but not your own units", async () => {
  const { game, log, unit } = await board(STANDARD, {}, { hand: ["inferno"] });
  game.handleHandClick(0);
  equal(game.deployTargets.size, 9 * 5);
  game.handleTileClick(3, 2);
  const lost = 1000 - unit("orc").hp;
  ok(lost > 0, "the orc is hit");
  equal(unit("knight").hp, 1000);
  equal(unit("archer").hp, 1000);
  equal(game.game.ap, 4);
  equal(game.rack[0], null);
  ok(
    log
      .at(-1)!
      .startsWith(`inferno explodes at (3,2) for ${lost} total damage`),
  );
  ok(heard("sound/Inferno.mp3"), "its sound plays as it's cast");
});

test("the dragon breathes down a line: the square it's dropped on and the three before it, each a quarter less than the next", async () => {
  const { game } = await board(
    [
      placed("knight", 0, 0),
      ...[1, 2, 3, 4, 5].map((x) => placed("orc", x, 2, 1)),
      placed("orc", 4, 3, 1),
    ],
    {},
    { hand: ["dragon"] },
  );
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  const hpAt = (x: number, y: number) =>
    game.game.units.find((u) => u.x === x && u.y === y)!.hp;
  // 600 x 0.421875, 0.5625, 0.75 and 1, each rounded to 5.
  deepEqual(
    [1, 2, 3, 4, 5].map((x) => hpAt(x, 2)),
    [745, 665, 550, 400, 1000],
  );
  equal(hpAt(4, 3), 1000, "nothing off its line");
});

test("the away player's dragon comes from their side, the right: its line, its art and its fire are all turned round", async () => {
  /** \`player\`'s dragon on 4,2: what's left of the row of six it's cast on, and its effects 0.21s in. */
  const cast = async (player: number) => {
    const { game, advance } = await board(
      [
        placed("knight", 0, 0, player),
        ...[1, 2, 3, 4, 5, 6].map((x) => placed("orc", x, 2, 1 - player)),
      ],
      {},
      { hand: ["dragon"] },
      [],
      PUPPET_ART,
    );
    game.game.activePlayer = player;
    game.handleHandClick(0);
    game.handleTileClick(4, 2);
    await settle();
    advance(210);
    await settle();
    return {
      hp: game.game.units.filter((u) => u.typeName === "orc").map((u) => u.hp),
      effects: advance(0).castEffects.map((e) => ({
        at: [e.x, e.y],
        facing: e.facing,
        x: e.offsetUnits.x,
      })),
    };
  };

  const home = await cast(0);
  deepEqual(home.hp, [745, 665, 550, 400, 1000, 1000]);
  const [homeDragon, homeFire, ...homeRest] = home.effects;
  deepEqual(homeRest, []);
  deepEqual([homeDragon!.at, homeDragon!.facing], [[4, 2], 1]);
  equal(homeFire!.facing, 1);
  equal(homeFire!.x, 20, "from its hand");

  const away = await cast(1);
  deepEqual(away.hp, [1000, 1000, 1000, 400, 550, 665]);
  const [awayDragon, awayFire, ...awayRest] = away.effects;
  deepEqual(awayRest, []);
  deepEqual([awayDragon!.at, awayDragon!.facing], [[4, 2], -1]);
  deepEqual([awayFire!.facing, awayFire!.x], [-1, -20]);
});

test("the away player's other powers go off unturned", async () => {
  const { game, advance } = await board(
    [placed("knight", 0, 0, 1)],
    {},
    { hand: ["blast"] },
  );
  game.game.activePlayer = 1;
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  await settle();
  deepEqual(
    advance(0).castEffects.map((e) => e.facing),
    [1],
  );
});

test("the inferno stomps every enemy body in its blast as its hit lands, not the caster's own, and earns no action point back", async () => {
  const { game, log, frames, advance } = await board(
    [
      placed("knight", 0, 0),
      placed("orc", 3, 2, 1, { knockedOut: true }),
      placed("orc", 5, 3, 1, { knockedOut: true }),
      placed("knight", 4, 3, 0, { knockedOut: true }),
      placed("orc", 6, 2, 1, { knockedOut: true }),
    ],
    {},
    { hand: ["inferno"] },
  );
  const [, enemyBody, cornerBody, ownBody, outside] = game.game.units as Unit[];
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  equal(game.game.units.includes(enemyBody!), false, "the enemy's body");
  equal(game.game.units.includes(cornerBody!), false, "one on a corner");
  // The cast skips the caster's own side before it looks for a body
  // (FUN_0042bb40 at 0x42c409-0x42c433, then 0x42c450).
  ok(game.game.units.includes(ownBody!), "not the caster's own");
  ok(game.game.units.includes(outside!), "not one outside the blast");
  equal(game.game.stompCount, 2);
  equal(game.game.ap, 4, "the cast's 1 off, nothing back");
  advance(690);
  equal(heard("sound/KO_Player_Stomp.mp3"), false, "not before the hit");
  ok(frames.at(-1)!.units.includes(enemyBody!), "still lying there");
  advance(20); // 0.71s
  ok(heard("sound/KO_Player_Stomp.mp3"), "the stomp's thud at the hit");
  equal(log.filter((line) => line.endsWith(" is stomped!")).length, 2);
  ok(frames.at(-1)!.units.includes(cornerBody!), "fading out");
});

test("a spell without <Vaporize/> leaves the bodies in its blast lying there", async () => {
  const { game } = await board(
    [placed("knight", 0, 0), placed("orc", 4, 2, 1, { knockedOut: true })],
    {},
    { hand: ["dragon"] },
  );
  const body = game.game.units[1]!;
  game.handleHandClick(0);
  game.handleTileClick(4, 2);
  ok(game.game.units.includes(body));
  equal(game.game.stompCount, 0);
});

test("the inferno stomping a fallen Tribe unit sets its teammates raging at the hit, and they play GainBloodRage through", async () => {
  const { game, frames, advance, clip } = await board(
    [
      placed("knight", 0, 0),
      placed("warrior", 3, 2, 1, { knockedOut: true }),
      placed("warrior", 6, 2, 1),
    ],
    {},
    { hand: ["inferno"] },
    [],
    RAGE_ART,
    ["knight", "warrior"],
  );
  const [, body, teammate] = game.game.units as Unit[];
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  deepEqual(ragesOf(teammate!), [body!.id]);
  advance(690);
  ok(clip(teammate!) !== "GainBloodRage", "not before the hit");
  advance(20); // 0.71s
  equal(clip(teammate!), "GainBloodRage");
  equal(rageLook(frames.at(-1)!, teammate!), "calm");
  advance(1230); // 1.94s
  equal(rageLook(frames.at(-1)!, teammate!), "calm", "through its 1.25s clip");
  advance(20); // 1.96s
  equal(rageLook(frames.at(-1)!, teammate!), "angry");
});

test("a spell's hit lands 0.7s after it's cast, and only then does the bar drop", async () => {
  const { game, frames, unit, advance } = await board(
    STANDARD,
    {},
    { hand: ["inferno"] },
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  const orc = unit("orc");
  const lost = 1000 - orc.hp;
  let frame = frames.at(-1)!;
  equal(frame.displayHp.get(orc.id), 1000, "not landed yet");
  equal(frame.healthBarOpacity.has(orc.id), false);
  frame = advance(699);
  equal(frame.healthBarOpacity.has(orc.id), false);
  frame = advance(1);
  equal(frame.displayHp.get(orc.id), 1000, "landing now");
  ok(frame.healthBarOpacity.has(orc.id), "a spell's bar goes with its hit");
  frame = advance(200);
  equal(frame.displayHp.get(orc.id), 1000 - lost);
  equal(frame.effectHp.get(orc.id), 1000);
});

test("the Pulverizer hits an enemy and destroys the armor it wears, nothing else", async () => {
  const { game, log, unit } = await board(
    STANDARD,
    {},
    {
      hand: ["pulverizer"],
    },
  );
  const orc = unit("orc");
  orc.buffs.push(
    { spec: POWERUPS.get("armor")!.buff!, sourceUnitId: orc.id },
    { spec: POWERUPS.get("sword")!.buff!, sourceUnitId: orc.id },
  );
  game.handleHandClick(0);
  deepEqual(keys(game.deployTargets), keys(["3,2"]), "enemies only");
  game.handleTileClick(3, 2);
  deepEqual(buffNames(orc), ["sword"]);
  ok(orc.hp < 1000);
  ok(log.includes("orc's armor is destroyed."));
});

test("the Pulverizer says nothing about armor on a target that wasn't wearing any", async () => {
  const { game, log } = await board(STANDARD, {}, { hand: ["pulverizer"] });
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  equal(
    log.some((line) => line.includes("armor is destroyed")),
    false,
  );
});

// --- Soul Harvest: a power sharing what it took ---------------------------

const CROSS_ART = { "HealingCross.png": { w: 30, h: 30 } };

test("Soul Harvest shares what it took among your units as if there were three more, crystals left out", async () => {
  const { game, log, unit } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3),
      placed("monk", 1, 1),
      placed("crystal", 0, 0),
      placed("orc", 3, 2, 1),
    ],
    {},
    { hand: ["harvest"] },
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  equal(unit("orc").hp, 600, "the blast takes 400");
  // 400 / (3 + 3) = 66, rounded to 65, onto max HP and health alike.
  for (const name of ["knight", "archer", "monk"]) {
    deepEqual([unit(name).maxHp, unit(name).hp], [1065, 1065], name);
    ok(log.includes(`${name} gains 65 HP (max 1065).`));
  }
  deepEqual([unit("crystal").maxHp, unit("crystal").hp], [1000, 1000]);
});

test("Soul Harvest grows the max HP a unit's gear gives it, and its log says so", async () => {
  const { game, log, unit } = await board(
    [
      placed("knight", 2, 2, 0, { equip: ["resistHelm"] }),
      placed("orc", 3, 2, 1),
    ],
    {},
    { hand: ["harvest"] },
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  // 400 / (1 + 3) = 100, onto the helm's 1100.
  deepEqual([maxHpOf(unit("knight")), unit("knight").hp], [1200, 1200]);
  ok(log.includes("knight gains 100 HP (max 1200)."));
});

test("a unit Soul Harvest heals fills its bar a second after the cast, then its +number and three crosses float up", async () => {
  const { game, frames, unit, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 3, 2, 1),
    ],
    {},
    { hand: ["harvest"] },
    [],
    { ...FLYOUT_ART, ...CROSS_ART },
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  const archer = unit("archer");
  // 400 / (2 + 3) = 80 each.
  deepEqual([archer.maxHp, archer.hp], [1080, 580]);
  const heals = (frame: RenderState) =>
    frame.flyouts.filter((f) => f.text.startsWith("+"));

  // The bar is a fraction: half of the new 1080 until the heal lands, then
  // up to 580. The knight, at full health, stays full the whole time.
  const knight = unit("knight");
  const barOf = (frame: RenderState, u: { id: number; hp: number }) =>
    frame.displayHp.get(u.id) ?? u.hp;
  equal(barOf(frames.at(-1)!, knight), 1080, "full from the start");
  let frame = advance(999);
  equal(barOf(frame, archer), 540, "not yet");
  equal(barOf(frame, knight), 1080);
  equal(heals(frame).length, 0);
  frame = advance(201);
  equal(barOf(frame, archer), 580, "up at once");
  equal(barOf(frame, knight), 1080);

  frame = advance(99); // 1.299s
  equal(heals(frame).length, 0);
  equal(frame.healCrosses.length, 0);
  frame = advance(1); // 1.3s
  deepEqual(
    heals(frame).map((f) => [f.text, f.x, f.y]),
    [
      ["+80", 2, 2],
      ["+80", 2, 3],
    ],
  );
  ok(pageOf(heals(frame)[0]!).endsWith("/healingflyout-hd.png"));
  ok(frame.healCrossImage, "its art loaded");
  // Each unit's first cross, just starting: 10 points below it, tiny and clear.
  deepEqual(frame.healCrosses, [
    { x: 2, y: 2, offsetPoints: { x: 0, y: -10 }, scale: 0.1, alpha: 0 },
    { x: 2, y: 3, offsetPoints: { x: 0, y: -10 }, scale: 0.1, alpha: 0 },
  ]);

  // 0.1s in: faded in, most of the way grown, 11.25 points up.
  let [first] = advance(100).healCrosses;
  near(first!.scale, 0.7);
  near(first!.alpha, 1);
  near(first!.offsetPoints.y, 1.25);

  // 0.2s in: shrinking again; the second cross is 0.05s in, to its left.
  // (Each unit's crosses come together, the knight's first.)
  frame = advance(100);
  equal(frame.healCrosses.length, 4);
  const [, second] = frame.healCrosses;
  [first] = frame.healCrosses;
  near(first!.scale, 0.82);
  near(second!.offsetPoints.x, -15);
  near(second!.offsetPoints.y, 5.625);
  near(second!.scale, 0.4);
  near(second!.alpha, 0.5);

  // 0.35s in, fading out; the third cross has started, up and right.
  frame = advance(150);
  equal(frame.healCrosses.length, 6);
  [first] = frame.healCrosses;
  near(first!.alpha, 0.5);
  near(first!.scale, 0.28);
  const third = frame.healCrosses[2]!.offsetPoints;
  near(third.x, 15);
  near(third.y, 10 + (45 * 0.05) / 0.4);
  equal(advance(50).healCrosses.length, 4, "the first ones are gone at 0.4s");
  equal(advance(300).healCrosses.length, 0, "and so are the rest");
});

test("Soul Harvest revives a knocked-out unit of yours on its share: it gets up a second after the cast", async () => {
  const { game, log, unit, clip, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { knockedOut: true }),
      placed("orc", 3, 2, 1),
    ],
    {},
    { hand: ["harvest"] },
    [],
    { ...PUPPET_ART, ...FLYOUT_ART },
    ["archer"],
  );
  equal(game.game.koCount, 1);
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  const archer = unit("archer");
  deepEqual([archer.knockedOut, archer.maxHp, archer.hp], [false, 1080, 80]);
  equal(game.game.koCount, 1, "a revive doesn't take its knockout back");
  ok(log.includes("archer is revived with 80 HP."));
  equal(advance(999).healthBarOpacity.has(archer.id), false);
  equal(clip(archer), "KnockedOutIdle");
  ok(advance(1).healthBarOpacity.has(archer.id), "its bar comes up with it");
  equal(clip(archer), "Revived");
  deepEqual(
    advance(300)
      .flyouts.filter((f) => f.x === 2 && f.y === 3)
      .map((f) => f.text),
    ["+80"],
  );
});

test("a harvest that raises no max HP leaves a unit at full health as it was: no number, no crosses", async () => {
  const { game, log, unit, advance } = await board(
    STANDARD,
    {},
    { hand: ["siphon"] },
    [],
    { ...FLYOUT_ART, ...CROSS_ART },
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  deepEqual([unit("knight").maxHp, unit("knight").hp], [1000, 1000]);
  equal(
    log.some((line) => line.includes("gains")),
    false,
  );
  const frame = advance(1500);
  equal(
    frame.flyouts.some((f) => f.text.startsWith("+")),
    false,
  );
  equal(frame.healCrosses.length, 0);
});

test("undo takes the heal crosses off with everything else", async () => {
  const { game, advance } = await board(
    STANDARD,
    {},
    { hand: ["harvest"] },
    [],
    CROSS_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  equal(advance(1300).healCrosses.length, 2);
  game.undo();
  equal(advance(10).healCrosses.length, 0);
});

/** How many heal crosses `frame` draws over the unit at `x`,`y`. */
const crossesOn = (frame: RenderState, x: number, y: number) =>
  frame.healCrosses.filter((c) => c.x === x && c.y === y).length;
/** The heal crosses `frame` draws that have only just started, by where they are. */
const crossesStarting = (frame: RenderState) =>
  frame.healCrosses
    .filter((c) => c.alpha === 0)
    .map((c) => [c.x, c.y, c.offsetPoints.x, c.offsetPoints.y]);

test("a heal puts two sets of crosses on the ally it heals: one as it lands, at the healer's first Attack tag, and one with its number 0.3s on", async () => {
  const { game, advance } = await board(
    [
      placed("sorcerer", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...CROSS_ART },
    ["sorcerer"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(advance(299).healCrosses.length, 0, "not before its Ability's 0.3s");
  deepEqual(crossesStarting(advance(1)), [[2, 3, 0, -10]]);
  // 0.6s: the first set's third cross and the second set's first start
  // together, with the first set's other two still up.
  const frame = advance(300);
  equal(frame.healCrosses.length, 4);
  deepEqual(crossesStarting(frame), [
    [2, 3, 15, 10],
    [2, 3, 0, -10],
  ]);
  equal(advance(699).healCrosses.length, 1, "the second set's last");
  equal(advance(1).healCrosses.length, 0, "gone at 1.3s");
});

test("a healer's revive puts one set of crosses on the unit, with its number 0.3s after the heal lands", async () => {
  const { game, advance } = await board(
    [placed("sorcerer", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...CROSS_ART },
    ["sorcerer"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  ok(!game.game.units[1]!.knockedOut);
  equal(advance(599).healCrosses.length, 0, "none as it lands");
  deepEqual(crossesStarting(advance(1)), [[2, 3, 0, -10]]);
  equal(advance(300).healCrosses.length, 3, "one set, all three up");
  equal(advance(400).healCrosses.length, 0);
});

test("a binding heal puts one set of crosses on its healer, with its number, and two on the ally it heals", async () => {
  const { game, advance } = await board(
    [
      placed("binder", 2, 2, 0, { healthFraction: 0.5 }),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    CROSS_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  let frame = advance(299);
  equal(crossesOn(frame, 2, 2), 0, "nothing on the healer as the heal lands");
  equal(crossesOn(frame, 2, 3), 2, "the ally's first set is under way");
  frame = advance(1);
  equal(crossesOn(frame, 2, 2), 1, "the healer's set comes with its number");
  equal(crossesOn(frame, 2, 3), 4, "as the ally's second does");
});

test("a chain heal puts both sets of crosses on every ally it reaches", async () => {
  const { game, advance } = await board(
    [
      placed("shaman", 0, 2),
      placed("archer", 1, 2, 0, { healthFraction: 0.5 }),
      placed("knight", 2, 2, 0, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    { ...CHAIN_ART, ...CROSS_ART },
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(1, 2);
  let frame = advance(10);
  deepEqual([crossesOn(frame, 1, 2), crossesOn(frame, 2, 2)], [1, 1]);
  frame = advance(290);
  deepEqual([crossesOn(frame, 1, 2), crossesOn(frame, 2, 2)], [4, 4]);
});

test("a potion puts a set of crosses on the ally it heals 0.25s after it's dropped, and another at 0.8s, 0.3s after the original's number", async () => {
  const { game, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    ],
    {},
    { hand: ["potion"] },
    [],
    CROSS_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  equal(advance(249).healCrosses.length, 0);
  deepEqual(crossesStarting(advance(1)), [[2, 3, 0, -10]]);
  deepEqual(crossesStarting(advance(550)), [[2, 3, 0, -10]]);
  equal(advance(699).healCrosses.length, 1, "the second set's last");
  equal(advance(1).healCrosses.length, 0, "gone at 1.5s");
});

test("a potion that stands a unit up gives it both sets of crosses too", async () => {
  const { game, advance } = await board(
    [placed("knight", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    {},
    { hand: ["potion"] },
    [],
    CROSS_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  ok(!game.game.units[1]!.knockedOut);
  equal(advance(249).healCrosses.length, 0);
  deepEqual(crossesStarting(advance(1)), [[2, 3, 0, -10]]);
  deepEqual(crossesStarting(advance(550)), [[2, 3, 0, -10]]);
});

/** The most heal crosses any frame draws over the next `ms`, a frame every 10ms. */
const mostCrosses = (advance: (ms: number) => RenderState, ms: number) => {
  let most = 0;
  for (let t = 0; t < ms; t += 10) {
    most = Math.max(most, advance(10).healCrosses.length);
  }
  return most;
};

test("an item on a unit at full health, or a heal that only shields, puts no crosses up", async () => {
  const item = await board(
    [placed("knight", 2, 2), placed("orc", 5, 2, 1)],
    {},
    { hand: ["comboPotion"] },
    [],
    CROSS_ART,
  );
  item.game.handleHandClick(0);
  item.game.handleTileClick(2, 2);
  ok(item.log.includes("knight equips comboPotion. AP: 4"));
  equal(mostCrosses(item.advance, 2000), 0);

  const shield = await board(
    [
      placed("warden", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 5, 2, 1),
    ],
    {},
    {},
    [],
    CROSS_ART,
  );
  shield.game.handleTileClick(2, 2);
  shield.game.handleTileClick(2, 3);
  ok(shield.log.includes("warden shields archer. AP: 4"));
  equal(mostCrosses(shield.advance, 2000), 0);
});

// --- ending the turn, the chest and the door ------------------------------

/** Eight tiles: six on the rack, "armor" and "pulverizer" waiting in the chest. */
const EIGHT = [
  "knight",
  "archer",
  "orc",
  "sword",
  "potion",
  "inferno",
  "armor",
  "pulverizer",
];
const THROW = "sound/Game_Tile_Throw_To_Rack.mp3";
const LAND = "sound/Game_Tile_Land_InRack.mp3";
const timesHeard = (file: string) =>
  played.filter((url) => url.endsWith(`/${file}`)).length;

test("ending the turn fills the rack's gaps from the chest in slot order, and gives the AP back", async () => {
  const { game, log } = await board(STANDARD, {}, { hand: EIGHT });
  game.handleHandClick(3);
  game.handleTileClick(2, 2); // the sword, on the knight
  game.handleHandClick(5);
  game.handleTileClick(7, 0); // the inferno, out of everyone's way
  equal(game.game.ap, 3);

  deepEqual(game.endTurn(), ["armor", "pulverizer"]);
  deepEqual(game.rack, [
    "knight",
    "archer",
    "orc",
    "armor",
    "potion",
    "pulverizer",
  ]);
  deepEqual(game.chest, []);
  equal(game.game.ap, 5);
  ok(log.includes("Turn ended. Drew armor, pulverizer. 0 left in the chest."));
});

test("with nothing left in the chest, ending the turn leaves the gaps, and says so", async () => {
  const { game, log } = await board(STANDARD, {}, { hand: ["sword"] });
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual(game.endTurn(), []);
  deepEqual(game.rack, [null, null, null, null, null, null]);
  equal(game.game.ap, 5);
  ok(log.includes("Turn ended. Nothing left to draw."));
});

test("ending the turn drops any selection and readied tile, and the turn behind it can't be undone", async () => {
  const { game, unit } = await board(STANDARD, {}, { hand: EIGHT });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  ok(game.canUndo());
  game.handleTileClick(1, 1); // picked up again after its move
  equal(game.selectedUnit, unit("knight"));
  game.endTurn();
  equal(game.selectedUnit, null);
  equal(game.canUndo(), false);

  game.handleHandClick(0);
  game.endTurn();
  equal(game.deployTargets.size, 0);
});

test("each drawn tile is thrown from the door in turn, with a throw sound, and lands in its slot with a landing sound", async () => {
  const { game, advance } = await board(STANDARD, {}, { hand: EIGHT });
  game.swapHandTile(0);
  game.swapHandTile(1);
  game.endTurn();
  equal(game.flyingTiles, 2);
  equal(timesHeard(THROW), 0);

  advance(499);
  equal(timesHeard(THROW), 0, "the door opens first");
  advance(1);
  equal(timesHeard(THROW), 1, "the first tile leaves at 0.5s");
  advance(140);
  equal(timesHeard(THROW), 2, "the next 0.14s behind it");
  equal(timesHeard(LAND), 0);
  advance(360);
  equal(timesHeard(LAND), 1, "the first lands 0.5s after it left");
  equal(game.flyingTiles, 1);
  advance(140);
  equal(timesHeard(LAND), 2);
  equal(game.flyingTiles, 0);
});

test("a tile in the air is drawn along its flight, in step with the tiles already on the rack, and its slot stays empty until it lands", async () => {
  const { game, advance } = await board(
    STANDARD,
    {},
    { hand: Array<string>(7).fill("tile") },
    [],
    TILE_ART,
    ["tile"],
  );
  game.swapHandTile(0);
  game.endTurn();
  let frame = advance(0);
  deepEqual(frame.tileFlights, [
    { pose: [], slot: 0, progress: 0, lift: 0, rotation: 0, scale: 1 },
  ]);
  deepEqual(rackLooks(frame), [undefined, "body"]);

  frame = advance(750); // 0.25s into its flight
  const [flight] = frame.tileFlights;
  const { progress, lift, rotation, scale } = sampleTileFlight(0.25)!;
  deepEqual(
    [
      flight!.slot,
      flight!.progress,
      flight!.lift,
      flight!.rotation,
      flight!.scale,
    ],
    [0, progress, lift, rotation, scale],
  );
  deepEqual(
    [lookOf(flight!.pose), ...rackLooks(frame)],
    ["blink", undefined, "blink"],
  );

  advance(260); // landed
  frame = advance(10);
  deepEqual(frame.tileFlights, []);
  deepEqual(rackLooks(frame), ["body", "body"]);
});

test("a tile with no art isn't drawn in the air", async () => {
  const { game, advance } = await board(STANDARD, {}, { hand: EIGHT });
  game.swapHandTile(0);
  game.endTurn();
  equal(advance(0).tileFlights.length, 1, "waiting behind the door");
  equal(advance(750).tileFlights.length, 0);
  equal(game.flyingTiles, 1, "though it is in the air");
});

/** Seven tiles: six on the rack, "armor" waiting in the chest. */
const SEVEN = [
  "sword",
  "potion",
  "knight",
  "archer",
  "orc",
  "inferno",
  "armor",
];

test("dropping a tile into the door puts it in the chest for 1 AP with the door's sound, and undo takes it back out", async () => {
  const { game, log } = await board(STANDARD, {}, { hand: SEVEN });
  equal(game.swapHandTile(0), true);
  deepEqual(game.rack, [null, "potion", "knight", "archer", "orc", "inferno"]);
  deepEqual(game.chest, ["armor", "sword"]);
  equal(game.game.ap, 4);
  ok(heard("sound/UI_Game_Chest_Tap.mp3"));
  ok(
    log.includes(
      "sword goes into the door. AP: 4 (replaced when the turn ends)",
    ),
  );

  game.undo();
  deepEqual(game.rack, [
    "sword",
    "potion",
    "knight",
    "archer",
    "orc",
    "inferno",
  ]);
  deepEqual(game.chest, ["armor"]);
  equal(game.game.ap, 5);
});

test("a swap costs whatever the settings price it at", async () => {
  const { game } = await board(
    STANDARD,
    { actionCosts: { Move: 1, Attack: 1, Heal: 1, Swap: 2 } },
    { hand: SEVEN },
  );
  game.swapHandTile(0);
  equal(game.game.ap, 3);
});

test("a tile swapped into the door can come back out when the turn ends, once nothing else is left", async () => {
  const { game } = await board(STANDARD, {}, { hand: SEVEN });
  game.swapHandTile(0);
  game.swapHandTile(1);
  // The chest now holds armor, then the sword, then the potion: the armor
  // first, as the two swapped tiles are skipped; then nothing else is left.
  deepEqual(game.endTurn(), ["armor", "sword"]);
  deepEqual(game.rack.slice(0, 2), ["armor", "sword"]);
});

/** A board whose every draw takes the last tile it may. */
const lastEachTime = { rng: () => 0.99 };

test("the turn's refill skips a tile swapped into the door that turn", async () => {
  const { game } = await board(
    STANDARD,
    {},
    { hand: SEVEN },
    [],
    {},
    [],
    lastEachTime,
  );
  game.swapHandTile(0);
  // The chest holds armor, then the sword: the last is the sword, skipped.
  deepEqual(game.endTurn(), ["armor"]);
  deepEqual(game.chest, ["sword"]);
});

test("the skip lasts the one turn: next turn's refill can draw it", async () => {
  const { game } = await board(
    STANDARD,
    {},
    { hand: SEVEN },
    [],
    {},
    [],
    lastEachTime,
  );
  game.swapHandTile(0);
  game.endTurn();
  game.swapHandTile(1);
  // The chest holds the sword (last turn's swap), then the potion (this
  // turn's): only the potion is skipped.
  deepEqual(game.endTurn(), ["sword"]);
  deepEqual(game.chest, ["potion"]);
});

test("after an opening hand's deal, the turn's refill skips what was swapped", async () => {
  const { game } = await board(
    STANDARD,
    {},
    {},
    [COUNCIL],
    {},
    [],
    lastEachTime,
  );
  game.dealOpeningHand();
  equal(game.chest.length, 1);
  const [left] = game.chest;
  game.swapHandTile(0);
  deepEqual(game.endTurn(), [left]);
});

test("a swap is refused when the chest is empty: there's nothing to swap with, so nothing is spent", async () => {
  const { game } = await board(STANDARD, {}, { hand: ["sword"] });
  equal(game.swapHandTile(0), false);
  deepEqual(game.rack, ["sword", null, null, null, null, null]);
  deepEqual(game.chest, []);
  equal(game.game.ap, 5);
  equal(game.canUndo(), false);
  equal(heard("sound/UI_Game_Chest_Tap.mp3"), false);
});

test("a swap is refused for an empty slot, without the AP for it, or once the challenge is over", async () => {
  let { game, log } = await board(STANDARD, {}, { hand: SEVEN });
  game.swapHandTile(0);
  equal(game.swapHandTile(0), false, "slot 0 is empty now");
  equal(game.game.ap, 4);

  ({ game, log } = await board(
    STANDARD,
    { actionCosts: { Move: 1, Attack: 1, Heal: 1, Swap: 6 } },
    { hand: SEVEN },
  ));
  equal(game.swapHandTile(0), false);
  equal(game.rack[0], "sword");
  ok(log.includes("Not enough AP to swap."));

  ({ game } = await board(STANDARD, {}, { hand: SEVEN }));
  game.game.gameOver = "defeat";
  equal(game.swapHandTile(0), false);
  equal(game.rack[0], "sword");
});

/** The Council's deck, for the board to recognise from its knight. */
const COUNCIL: CivInfo = {
  name: "humans",
  id: 0,
  actionsPerTurn: 5,
  emblem: "",
  symbol: "",
  deck: ["knight", "archer", "sword", "potion", "inferno", "armor", "orc"],
};

test("dealing an opening hand fills the rack from the civ's whole deck, units first, shuffles it, and starts a fresh undo history", async () => {
  const { game, log } = await board(STANDARD, {}, {}, [COUNCIL]);
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  game.dealOpeningHand();
  // settings' initialUnitWeighting (3) units - the orc ahead of the gear
  // listed before it - then any tile: knight, archer, orc, sword, potion,
  // inferno. Then the shuffle, which with a random source of 0 moves the
  // first slot's tile to the end.
  deepEqual(game.rack, [
    "archer",
    "orc",
    "sword",
    "potion",
    "inferno",
    "knight",
  ]);
  deepEqual(game.chest, ["armor"]);
  equal(game.canUndo(), false);
  equal(game.selectedUnit, null);
  ok(log.includes("Dealt 6: archer, orc, sword, potion, inferno, knight"));
});

test("the opening hand forces as many units as settings say, and none that aren't in the database", async () => {
  let { game } = await board(STANDARD, { initialUnitWeighting: 0 }, {}, [
    COUNCIL,
  ]);
  game.dealOpeningHand();
  deepEqual(game.chest, ["orc"], "no units forced: a plain fill");

  const stranger: CivInfo = { ...COUNCIL, deck: ["sword", "unheardOf"] };
  ({ game } = await board(STANDARD, {}, {}, [stranger], {}, [], {
    civName: "humans",
  }));
  game.dealOpeningHand();
  // Dealt sword, unheardOf; shuffled, empty slots too.
  deepEqual(game.rack, ["unheardOf", null, null, null, null, "sword"]);
});

test("the away player's own civ is recognised from side 1's units, not the home side's, and deals from its deck", async () => {
  const { game } = await board(
    [placed("knight", 2, 2), placed("warrior", 6, 2, 1)],
    {},
    {},
    [COUNCIL, ORCS],
    {},
    [],
    { player: 1 },
  );
  game.dealOpeningHand();
  ok(game.rack.includes("warrior"), "the orcs' deck, not the Council's");
});

test("a board told which civ it's fielding deals from that civ's deck, not the one it would recognise", async () => {
  const elves: CivInfo = {
    name: "elves",
    id: 1,
    actionsPerTurn: 5,
    emblem: "",
    symbol: "",
    deck: ["orc", "orc", "orc", "orc", "orc", "orc", "potion"],
  };
  let { game } = await board(STANDARD, {}, {}, [COUNCIL, elves], {}, [], {
    civName: "elves",
  });
  game.dealOpeningHand();
  deepEqual(game.chest, ["potion"]);

  ({ game } = await board(
    STANDARD,
    {},
    { hand: ["sword"] },
    [COUNCIL],
    {},
    [],
    {
      civName: "goblins",
    },
  ));
  game.dealOpeningHand();
  deepEqual(game.rack, ["sword", null, null, null, null, null], "no such civ");
});

test("with no random source given, the deal is drawn with Math.random", async () => {
  mock.method(Math, "random", () => 0.99);
  const { game } = await board(STANDARD, {}, {}, [COUNCIL], {}, [], {
    rng: undefined,
  });
  game.dealOpeningHand();
  // The last unit left three times (orc, archer, knight), then the last
  // tile left (armor, inferno, potion).
  deepEqual(game.rack, [
    "orc",
    "archer",
    "knight",
    "armor",
    "inferno",
    "potion",
  ]);
  deepEqual(game.chest, ["sword"]);
});

test("tiles dealt somewhere else - an online game's server - go in the dock and the chest as they come, a fresh start with no undo", async () => {
  const { game, log } = await board(STANDARD, {}, {}, [COUNCIL]);
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  const rack = ["orc", null, "potion", "sword", null, "armor"];
  const deck = ["knight", "inferno"];
  game.dealTiles(rack, deck);
  deepEqual(game.rack, rack);
  deepEqual(game.chest, deck);
  // Its own copies: changing the dock doesn't change what was handed in.
  notEqual(game.rack, rack);
  notEqual(game.chest, deck);
  equal(game.canUndo(), false);
  equal(game.selectedUnit, null);
  ok(log.includes("Dealt orc, potion, sword, armor"));
});

test("with no civ to deal from, dealing does nothing", async () => {
  const { game } = await board(STANDARD, {}, { hand: ["sword"] });
  game.dealOpeningHand();
  deepEqual(game.rack, ["sword", null, null, null, null, null]);
});

// --- the action-point wheel ----------------------------------------------

const WHEEL_ART = {
  "ActionPoints_MetalBG.png": { w: 120, h: 120 },
  "ActionPoints_Arrow.png": { w: 30, h: 40 },
  "ActionPoints_Gem.png": { w: 20, h: 50 },
  "ResetFlash.png": { w: 16, h: 16 },
};
const WHEEL_CLICK = "sound/Generic_Push_Button.mp3";

/** A board with the wheel's art, and the knight moved twice so there's something to undo. */
async function wheelBoard(puzzleOver: Partial<PuzzleData> = {}) {
  const b = await board(STANDARD, {}, puzzleOver, [], WHEEL_ART);
  b.game.handleTileClick(2, 2);
  b.game.handleTileClick(2, 1);
  b.game.handleTileClick(2, 1); // a move puts it down: picked up again
  b.game.handleTileClick(1, 1);
  return b;
}

test("the wheel shows a gem per AP; a spent one swells, then fades out over 0.4s", async () => {
  const { game, frames, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    WHEEL_ART,
  );
  const looks = () => frames.at(-1)!.apWheel!.gems;
  deepEqual(
    looks().map((g) => g.opacity),
    [1, 1, 1, 1, 1],
  );

  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  deepEqual(
    looks()[4],
    { scale: 1, opacity: 1 },
    "the spent gem, starting to swell",
  );
  advance(100);
  deepEqual(looks()[4], { scale: 2, opacity: 1 });
  advance(300);
  equal(looks()[4]!.opacity, 0, "gone");
  deepEqual(
    looks()
      .slice(0, 4)
      .map((g) => g.opacity),
    [1, 1, 1, 1],
  );
});

test("an undone action lights its gem back up, shrinking into place", async () => {
  const { game, frames, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    WHEEL_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  advance(400);
  game.undo();
  deepEqual(frames.at(-1)!.apWheel!.gems[4], { scale: 2, opacity: 1 });
  equal(advance(250).apWheel!.gems[4]!.scale, 1);
});

test("the wheel's undo arrow shows only while there's something to undo", async () => {
  const { game, frames } = await board(STANDARD, {}, {}, [], WHEEL_ART);
  equal(frames.at(-1)!.apWheel!.arrowVisible, false);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(frames.at(-1)!.apWheel!.arrowVisible, true);
  game.undo();
  equal(frames.at(-1)!.apWheel!.arrowVisible, false);
});

test("a tap on the wheel undoes the last action, with a click and a white flash that fades out", async () => {
  const { game, frames, unit, advance } = await wheelBoard();
  game.activateApWheel(false);
  deepEqual(at(unit("knight")), [2, 1], "just the second move undone");
  equal(game.game.ap, 4);
  ok(heard(WHEEL_CLICK));

  // The undo's own frame already shows it.
  equal(frames.at(-1)!.resetFlash!.opacity, 222 / 255);
  const flash = advance(50 + 62.5).resetFlash!;
  equal(
    flash.opacity,
    (222 / 255) * 0.5,
    "a quarter of the way through its fade",
  );
  equal(advance(200).resetFlash!.opacity, 0, "faded out by 0.3s");
});

test("a long press on the wheel resets the whole turn", async () => {
  const { game, unit } = await wheelBoard();
  game.activateApWheel(true);
  deepEqual(at(unit("knight")), [2, 2]);
  equal(game.game.ap, 5);
  equal(game.canUndo(), false);
});

test("with nothing to undo the wheel only clicks: no flash, nothing changes", async () => {
  const { game, advance } = await board(STANDARD, {}, {}, [], WHEEL_ART);
  game.activateApWheel(false);
  ok(heard(WHEEL_CLICK));
  equal(advance(0).resetFlash, null);
  equal(game.game.ap, 5);
});

test("once the challenge is won the wheel doesn't so much as click", async () => {
  const { game, unit } = await wheelBoard();
  game.game.gameOver = "victory";
  game.activateApWheel(false);
  equal(heard(WHEEL_CLICK), false);
  deepEqual(at(unit("knight")), [1, 1]);
});

test("a puzzle that hides the reset button has no wheel", async () => {
  const { frames } = await wheelBoard({
    script: {
      onStart: [
        { tag: "hideUI", attrs: { name: "ResetButton" }, text: "", body: [] },
      ],
    },
  });
  equal(frames.at(-1)!.apWheel, null);
});

test("without the wheel's art there's no wheel and no flash to draw", async () => {
  const { game, frames, advance } = await board();
  equal(frames.at(-1)!.apWheel, null);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  game.activateApWheel(false);
  equal(advance(0).resetFlash, null);
});

// --- units with art: poses, animations, walking and hit timing ------------

/** A board where `puppets` are drawn with the test puppet. */
function artBoard(
  preplace: PreplacedUnit[] = STANDARD,
  puppets = ["knight", "archer", "orc"],
) {
  return board(preplace, {}, {}, [], PUPPET_ART, puppets);
}
const SWING = "sound/Test_Swing.mp3";

test("a crystal looks whole at full health, cracked above half, and broken up at half or below", async () => {
  const { frames, game } = await board(
    [
      placed("crystal", 1, 0, 1),
      placed("crystal", 1, 1, 1, { healthFraction: 0.99 }),
      placed("crystal", 1, 2, 1, { healthFraction: 0.6 }),
      placed("crystal", 1, 3, 1, { healthFraction: 0.51 }),
      placed("crystal", 2, 0, 1, { healthFraction: 0.5 }),
      placed("crystal", 2, 1, 1, { healthFraction: 0.05 }),
    ],
    {},
    {},
    [],
    CRYSTAL_ART,
    ["crystal"],
  );
  const poses = frames.at(-1)!.poses;
  deepEqual(
    game.game.units.map((u) => pictureOf(poses.get(u.id))),
    [
      "body-hd.png",
      "cracked-hd.png",
      "cracked-hd.png",
      // 510 of 1000: the original holds the fraction as a float32, a hair
      // under 0.51, so it truncates to 50 percent.
      "broken-hd.png",
      "broken-hd.png",
      "broken-hd.png",
    ],
  );
});

test("a crystal's look is by the max HP its gear gives it", async () => {
  const { frames, game } = await board(
    [
      placed("crystal", 1, 0, 1, {
        equip: ["resistHelm"],
        healthFraction: 0.95,
      }),
    ],
    {},
    {},
    [],
    CRYSTAL_ART,
    ["crystal"],
  );
  // 1045 of 1100: 95 percent.
  equal(
    pictureOf(frames.at(-1)!.poses.get(game.game.units[0]!.id)),
    "cracked-hd.png",
  );
});

test("a crystal blows apart as it's knocked out: its destruction effect in front of it, from the hit", async () => {
  const fetched = recordFetches();
  const { game, frames, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("crystal", 3, 2, 1, { healthFraction: 0.2 }),
      placed("knight", 2, 3),
      placed("orc", 2, 4, 1, { healthFraction: 0.2 }),
    ],
    {},
    {},
    [],
    CRYSTAL_ART,
    ["knight", "crystal"],
  );
  ok(
    fetched.some((url) => url.endsWith("/Effects/CrystalDestruction01.Puppet")),
    "loaded before play starts",
  );
  // An orc going down sets nothing off.
  game.handleTileClick(2, 3);
  game.handleTileClick(2, 4);
  advance(3000);
  await new Promise((resolve) => setImmediate(resolve));
  deepEqual(advance(10).castEffects, []);

  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  await new Promise((resolve) => setImmediate(resolve));
  deepEqual(advance(499).castEffects, [], "not before the hit");
  const [blast] = advance(10).castEffects;
  deepEqual([blast!.x, blast!.y, blast!.layer], [3, 2, "front"]);
});

test("a crystal's look changes as its bar does, when the hit lands", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("knight", 2, 2), placed("crystal", 3, 2, 1)],
    {},
    {},
    [],
    CRYSTAL_ART,
    ["knight", "crystal"],
  );
  const crystal = unit("crystal");
  const look = () => pictureOf(frames.at(-1)!.poses.get(crystal.id));
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(crystal.hp, 700, "cracked in the rules already");
  equal(look(), "body-hd.png", "not on screen yet");
  advance(499);
  equal(look(), "body-hd.png");
  advance(1);
  equal(look(), "cracked-hd.png", "the hit lands");
  advance(1000);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // 400: broken up
  advance(500);
  equal(look(), "broken-hd.png");
});

/** A board with the human's Barbed Crystal at (1,2) and an orc in its reach at (3,2), and whether the crystal is showing its thorns. */
async function barbedBoard() {
  const b = await board(
    [placed("barbed", 1, 2), placed("orc", 3, 2, 1)],
    {},
    {},
    [],
    BARBED_ART,
    ["barbed"],
  );
  const crystal = b.unit("barbed");
  const thorny = () =>
    b.frames
      .at(-1)!
      .poses.get(crystal.id)!
      .some((part) => srcOf(part.image).endsWith("/thorns-hd.png"));
  return { ...b, crystal, thorny };
}

test("a Barbed Crystal shows its thorns while it holds its charge, keeps them through its throw, and loses them as the throw ends", async () => {
  const { game, unit, advance, crystal, thorny } = await barbedBoard();
  equal(thorny(), true, "charged");
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  equal(crystal.charge, 0, "spent in the rules at once");
  equal(thorny(), true, "the Attack clip puts them on show");
  advance(999);
  equal(thorny(), true, "to the clip's last frame");
  equal(unit("orc").hp, 700, "and the throw hit");
  advance(100);
  equal(thorny(), false, "gone once the clip ends");
});

test("a thrown Barbed Crystal has nothing to aim at for the rest of the turn", async () => {
  const { game, unit } = await barbedBoard();
  game.handleTileClick(1, 2);
  deepEqual(game.attackTargets, [unit("orc")]);
  game.handleTileClick(3, 2);
  game.handleTileClick(1, 2);
  deepEqual(game.attackTargets, []);
});

test("a Barbed Crystal grows its thorns back as the turn ends, and can throw again", async () => {
  const { game, unit, advance, thorny } = await barbedBoard();
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  advance(1100);
  equal(thorny(), false);
  game.endTurn();
  advance(0);
  equal(thorny(), true);
  game.handleTileClick(1, 2);
  deepEqual(game.attackTargets, [unit("orc")]);
});

test("undoing a Barbed Crystal's throw gives it its thorns and its throw back", async () => {
  const { game, advance, thorny } = await barbedBoard();
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  advance(1100);
  equal(thorny(), false);
  game.undo();
  advance(0);
  equal(thorny(), true);
  game.handleTileClick(1, 2);
  equal(game.attackTargets.length, 1);
});

test("a unit with art gets a pose to draw; one without art doesn't", async () => {
  const { frames, unit } = await artBoard(STANDARD, ["knight"]);
  const poses = frames.at(-1)!.poses;
  ok(poses.get(unit("knight").id)!.length > 0);
  equal(poses.has(unit("orc").id), false);
  equal(poses.has(unit("archer").id), false);
});

test("at rest a unit stands in IdleFull at full health, Idle when hurt, and IdleWeak at half or below", async () => {
  const { game, clip } = await artBoard([
    placed("knight", 1, 1),
    placed("archer", 2, 1, 0, { healthFraction: 0.6 }),
    placed("orc", 3, 1, 1, { healthFraction: 0.5 }),
    // A victory-pool unit (a crystal) only looks weak at a quarter or below.
    placed("orc", 4, 1, 1, { healthFraction: 0.4, victoryHealthPool: true }),
    placed("orc", 5, 1, 1, { healthFraction: 0.25, victoryHealthPool: true }),
  ]);
  deepEqual(
    game.game.units.map((u) => clip(u)),
    ["IdleFull", "Idle", "IdleWeak", "Idle", "IdleWeak"],
  );
});

test("at rest, full and weak are by the max HP a unit's gear gives it", async () => {
  const { game, clip } = await artBoard([
    // 1045 of 1100, and 550 of 1100.
    placed("knight", 1, 1, 0, { equip: ["resistHelm"], healthFraction: 0.95 }),
    placed("archer", 2, 1, 0, { equip: ["resistHelm"], healthFraction: 0.5 }),
  ]);
  deepEqual(
    game.game.units.map((u) => clip(u)),
    ["Idle", "IdleWeak"],
  );
});

test("a selected unit loops its IdleActive clip, and drops it the moment it's deselected", async () => {
  const { game, unit, clip, advance } = await artBoard();
  const knight = unit("knight");
  game.handleTileClick(2, 2);
  equal(clip(knight), "IdleActive");
  advance(700); // longer than the 0.5s clip
  equal(clip(knight), "IdleActive", "it loops");
  game.handleTileClick(2, 2);
  equal(clip(knight), "IdleFull");

  // ...even partway through its first play.
  game.handleTileClick(2, 2);
  advance(200);
  equal(clip(knight), "IdleActive");
  game.handleTileClick(2, 2);
  equal(clip(knight), "IdleFull");
});

test("a walking unit slides tile to tile at 0.3s a tile, playing Move and facing the way it walks", async () => {
  const { game, frames, unit, clip, advance } = await artBoard();
  const knight = unit("knight");
  game.handleTileClick(2, 2);
  game.handleTileClick(0, 2); // two tiles to the left
  let frame = frames.at(-1)!;
  deepEqual(frame.visualPositions.get(knight.id), { x: 2, y: 2 });
  equal(frame.facings.get(knight.id), -1);
  equal(clip(knight), "Move");

  frame = advance(300);
  deepEqual(frame.visualPositions.get(knight.id), { x: 1, y: 2 });
  equal(clip(knight), "Move", "the walk clip loops for the whole walk");

  frame = advance(300);
  equal(
    frame.visualPositions.has(knight.id),
    false,
    "arrived: drawn on its tile",
  );
  equal(frame.facings.get(knight.id), 1, "facing its side's way again");
  equal(clip(knight), "IdleFull");
});

test("an attack lands at its clip's hit time: only then does the defender flinch and the swing sound, its bar 0.12s later", async () => {
  const { game, frames, unit, clip, clips, advance } = await artBoard([
    placed("knight", 2, 2),
    placed("orc", 1, 2, 1), // on the knight's left
  ]);
  const knight = unit("knight");
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  let frame = frames.at(-1)!;
  equal(clip(knight), "Attack");
  equal(frame.facings.get(knight.id), -1, "turned toward the orc");
  equal(clip(orc), "IdleFull", "the hit hasn't landed");
  equal(frame.displayHp.get(orc.id), 1000);
  equal(frame.healthBarOpacity.has(orc.id), false);

  frame = advance(499);
  equal(clip(orc), "IdleFull");
  equal(heard(SWING), false);

  frame = advance(1);
  equal(clip(orc), "Damaged");
  equal(frame.healthBarOpacity.has(orc.id), false, "its bar waits");
  ok(heard(SWING), "the swing's sound, at its own tag");
  equal(advance(119).displayHp.get(orc.id), 1000);
  ok(
    advance(1).healthBarOpacity.has(orc.id),
    "0.12s on, with the damage number",
  );

  advance(480); // the 0.6s Damaged clip is over
  equal(clip(orc), "Idle", "hurt now");
  deepEqual(clips(orc), ["IdleFull", "Damaged", "Idle"]);

  frame = advance(400); // the knight's 1s Attack clip is over
  equal(clip(knight), "IdleFull");
  equal(frame.facings.get(knight.id), 1);
});

test("a knocked-out unit falls when the hit lands and then lies still, the whole board running at a tenth of its speed for 0.8s from the hit", async () => {
  const { game, unit, clip, advance } = await artBoard([
    placed("knight", 2, 2),
    placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
  ]);
  const knight = unit("knight");
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(clip(orc), "IdleWeak", "still standing until the hit lands");
  advance(500);
  equal(clip(orc), "KnockedOut");

  // 0.79s at a tenth of the speed is 0.079s: the knight's 1s swing and the
  // 0.8s fall both still going. (Stepped like real frames: a frame's speed
  // is set as it starts.)
  advance(790);
  equal(clip(knight), "Attack");
  equal(clip(orc), "KnockedOut");
  advance(20); // over, 0.081s on

  // Then full speed: the swing ends at 1s...
  advance(400);
  equal(clip(knight), "Attack");
  advance(20);
  equal(clip(knight), "IdleFull");
  // ...and the fall at 1.3s.
  advance(280);
  equal(clip(orc), "KnockedOut");
  advance(20);
  equal(clip(orc), "KnockedOutIdle");
  advance(3000);
  equal(clip(orc), "KnockedOutIdle");
});

/** The opacity `unit` is drawn at in `frame` - 1 while it isn't fading. */
const opacityIn = (frame: RenderState, unit: { id: number }) =>
  frame.unitOpacity.get(unit.id) ?? 1;

test("ending the turn takes the side's own bodies off, each playing its Death as it fades out; the other side's lie on", async () => {
  const { game, unit, clip, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("target", 4, 2, 0, { knockedOut: true }),
      placed("orc", 6, 2, 1, { knockedOut: true }),
      placed("orc", 7, 2, 1),
    ],
    {},
    {},
    [],
    PUPPET_ART,
    ["target"],
  );
  const mine = unit("target");
  const theirs = game.game.units[2]!;
  game.endTurn();
  equal(game.game.units.includes(mine), false, "gone from the game");
  ok(game.game.units.includes(theirs), "theirs waits for their turn's end");
  const frame = advance(10);
  equal(clip(mine), "Death");
  ok(
    frame.units.some((u) => u.id === mine.id),
    "still drawn",
  );
  near(opacityIn(advance(240), mine), 0.5, "halfway through its 0.5s fade");
  equal(
    advance(260).units.some((u) => u.id === mine.id),
    false,
    "and gone from the board",
  );
});

test("a turn sent leaves out the sender's bodies whose time ran out, and keeps the other side's", async () => {
  const { game } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 3, 3, 0, { knockedOut: true }),
      placed("orc", 6, 2, 1, { knockedOut: true }),
      placed("orc", 7, 2, 1),
    ],
    {},
    {},
    [],
    {},
    [],
    { submit: "ready" },
  );
  const sent = game.endTurnToSend().board as unknown as SavedBoard;
  deepEqual(
    sent.units.map((u) => [u.typeName, u.player, u.knockedOut]),
    [
      ["knight", 0, false],
      ["orc", 1, true],
      ["orc", 1, false],
    ],
  );
});

test("several knockouts in one action slow the board once, from the last one's hit", async () => {
  const { game, advance } = await board([
    placed("wizard", 0, 2),
    placed("skeleton", 2, 2, 1, { healthFraction: 0.05 }),
    placed("skeleton", 3, 2, 1, { healthFraction: 0.05 }),
  ]);
  const [first, second] = game.game.units.filter(
    (u) => u.typeName === "skeleton",
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(game.game.units.length, 1, "both chained to and gone");
  // The first fades at full speed until the chain's second hop lands, 0.15s
  // in...
  near(opacityIn(advance(150), first!), 0.7);
  // ...whose death then slows the board for 0.8s: 0.08s more of each fade.
  const frame = advance(800);
  near(opacityIn(frame, first!), 0.54);
  near(opacityIn(frame, second!), 0.84);
  near(opacityIn(advance(100), first!), 0.34, "full speed again");
});

test("a knockout while the board is slowed doesn't slow it again", async () => {
  const { game, unit, advance } = await board([
    placed("knight", 2, 2),
    placed("skeleton", 3, 2, 1, { healthFraction: 0.05 }),
    placed("wizard", 0, 4),
    placed("skeleton", 2, 4, 1, { healthFraction: 0.05 }),
    placed("skeleton", 3, 4, 1, { healthFraction: 0.05 }),
  ]);
  const struck = unit("skeleton");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // slowed for 0.8s from now
  advance(400);
  // The chain's two deaths, the second 0.15s on, come while it's slowed.
  game.handleTileClick(0, 4);
  game.handleTileClick(2, 4);
  equal(game.game.units.length, 2, "both chained to and gone");
  near(opacityIn(advance(400), struck), 0.84, "0.08s of its fade");
  near(opacityIn(advance(100), struck), 0.64, "full speed again");
});

// --- the respawn token ------------------------------------------------------

/**
 * A trooper's body on (2,2) in armor, an orc to face, and a dock of `hand`,
 * with ZONE to deploy onto. With `art`, the trooper is drawn with
 * TROOPER_XML.
 */
async function respawnBoard(
  hand: string[] = ["respawnToken", "knight"],
  art = true,
  civs: CivInfo[] = [],
  /** More types drawn with their test puppets: the revive's splashes, a knight. */
  puppets: string[] = [],
  bodyType = "trooper",
) {
  const b = await board(
    [
      placed(bodyType, 2, 2, 0, { healthFraction: 0, equip: ["armor"] }),
      placed("orc", 5, 2, 1),
    ],
    {},
    { hand, deployZone: ZONE },
    civs,
    art ? TROOPER_ART : {},
    art ? ["trooper", ...puppets] : [],
  );
  return { ...b, body: b.unit(bodyType) };
}
/** The effects on dock tiles in `frame`, once their loads have settled. */
const dockEffectsIn = (frame: RenderState) =>
  frame.castEffects.filter((e) => e.dock);
const REVIVE_SPLASHES = ["reviveBackEffect", "reviveFrontEffect"];
/** Plays the dock's slot `slot` onto (x, y). */
const play = (game: GameController, slot: number, x: number, y: number) => {
  game.handleHandClick(slot);
  game.handleTileClick(x, y);
};

test("the respawn token is free, and sends a knocked-out ally back to the dock, all it wore taken off, on its Hitpoints", async () => {
  const { game, log, body } = await respawnBoard();
  game.game.ap = 0;
  play(game, 0, 2, 2);
  equal(game.game.units.includes(body), false, "off the board");
  deepEqual(
    game.rack.slice(0, 2),
    ["trooper", "knight"],
    "in the token's slot",
  );
  equal(game.game.ap, 0, "free");
  deepEqual(
    [body.buffs, body.hp, body.knockedOut],
    [[], 805, false],
    "its 803 Hitpoints, to the 5",
  );
  ok(log.includes("respawnToken is played at (2,2). AP: 0"));
  ok(log.includes("trooper respawns into the dock."));
  ok(!log.some((line) => line.includes("explodes")));
});

test("a respawned unit waiting in the dock goes with the board sent, slot and all", async () => {
  const { game, body } = await respawnBoard();
  play(game, 0, 2, 2);
  const { board: sent, rack } = game.endTurnToSend();
  deepEqual(rack.slice(0, 2), ["trooper", "knight"]);
  deepEqual(sent.dockUnits, {
    0: [[0, asSent([body])[0]]],
    1: [],
  });
});

test("a respawned tile plays its Revived clip in the dock as it lands, sound and all, then rests", async () => {
  const { game, advance } = await respawnBoard();
  play(game, 0, 2, 2);
  equal(timesHeard("sound/Trooper_Revive.mp3"), 1);
  equal(lookOf(advance(0).handPoses.get(0)), "revived");
  equal(lookOf(advance(490).handPoses.get(0)), "revived", "0.49s in");
  notEqual(lookOf(advance(20).handPoses.get(0)), "revived", "0.51s: done");
});

test("a respawned tile gets the revive's splashes behind and in front of it, and the +AP over it, on its dock slot, at once", async () => {
  const { game, advance } = await respawnBoard(
    undefined,
    true,
    [],
    REVIVE_SPLASHES,
  );
  play(game, 0, 2, 2);
  await settle();
  const fx = dockEffectsIn(advance(0));
  deepEqual(
    fx.map((e) => [e.layer, e.dock!.slot]),
    [
      ["back", 0],
      ["front", 0],
      ["front", 0],
    ],
  );
  deepEqual(
    fx[1]!.offsetUnits,
    fx[0]!.offsetUnits,
    "the splashes share a spot",
  );
  deepEqual(fx[2]!.dock, fx[0]!.dock, "all from the tile's own point");
});

test("a respawned knight's splashes stand where a revive's do on the board: (anchor - 0.5) of its box from its node", async () => {
  const { game, advance } = await respawnBoard(
    ["respawnToken"],
    true,
    [],
    ["knight", ...REVIVE_SPLASHES],
    "knight",
  );
  play(game, 0, 2, 2);
  await settle();
  const [back, front] = dockEffectsIn(advance(0));
  // As on the board: (0.35 - 0.5) x 100 = 15 left, then the splash's own
  // CornerOffset (-50, 0).
  deepEqual(
    [back!.offsetUnits, front!.offsetUnits],
    [
      { x: 35, y: 0 },
      { x: 35, y: 0 },
    ],
  );
});

test("a respawn with no splash art still shows the +AP; a tile with no art shows nothing", async () => {
  const { game, advance } = await respawnBoard();
  play(game, 0, 2, 2);
  await settle();
  deepEqual(
    dockEffectsIn(advance(0)).map((e) => e.layer),
    ["front"],
    "the +AP alone",
  );

  const bare = await respawnBoard(undefined, false);
  play(bare.game, 0, 2, 2);
  await settle();
  deepEqual(dockEffectsIn(bare.advance(0)), []);
});

test("a respawn power's revive splashes load with the board", async () => {
  const fetched = recordFetches();
  await respawnBoard(undefined, true, [], REVIVE_SPLASHES);
  for (const entity of REVIVE_SPLASHES) {
    ok(
      fetched.some((url) => url.endsWith(`/test/${entity}.Puppet`)),
      entity,
    );
  }
});

test("a respawned tile readied while it revives shows its Select", async () => {
  const { game, advance } = await respawnBoard();
  play(game, 0, 2, 2);
  game.handleHandClick(0);
  equal(lookOf(advance(300).handPoses.get(0)), "selected");
});

test("a respawned unit deployed again comes back as itself: its bonus max HP, on the HP the respawn left it", async () => {
  const { game, body } = await respawnBoard(undefined, false);
  body.maxHp = 1100; // Soul Harvest's share
  play(game, 0, 2, 2);
  play(game, 0, 0, 0);
  const back = game.game.units.find((u) => u.typeName === "trooper")!;
  deepEqual(
    [back.x, back.y, back.maxHp, back.hp, back.knockedOut, back.buffs],
    [0, 0, 1100, 805, false, []],
    "a fresh one would be on 803 of 803",
  );
  equal(game.game.ap, 4, "the tile's own price");
  deepEqual(game.rack.slice(0, 2), [null, "knight"]);
});

test("a respawned unit goes into the dock's lowest free slot, and undo takes it all back, the tile that was there resting again", async () => {
  const { game, advance, body } = await respawnBoard([
    "trooper",
    "respawnToken",
  ]);
  play(game, 0, 0, 0); // a fresh trooper: slot 0 empties
  play(game, 1, 2, 2);
  deepEqual(game.rack.slice(0, 2), ["trooper", null], "the lowest slot free");
  game.undo();
  deepEqual(game.rack.slice(0, 2), [null, "respawnToken"]);
  const restored = game.game.units.find((u) => u.id === body.id)!;
  deepEqual(
    [restored.x, restored.y, restored.knockedOut, buffNames(restored)],
    [2, 2, true, ["armor"]],
    "the body as it lay",
  );
  game.undo();
  deepEqual(game.rack.slice(0, 2), ["trooper", "respawnToken"]);
  notEqual(lookOf(advance(0).handPoses.get(0)), "revived", "a fresh tile");
});

test("an undone deploy of a respawned unit puts it back in the dock as itself", async () => {
  const { game, body } = await respawnBoard(undefined, false);
  body.maxHp = 1100;
  play(game, 0, 2, 2);
  play(game, 0, 0, 0);
  game.undo();
  deepEqual(game.rack.slice(0, 2), ["trooper", "knight"]);
  play(game, 0, 0, 1);
  equal(game.game.units.find((u) => u.typeName === "trooper")!.maxHp, 1100);
});

test("a respawned tile swapped into the chest comes back out a fresh one: the chest only holds names", async () => {
  const { game, body } = await respawnBoard(
    [
      "respawnToken",
      "knight",
      "knight",
      "knight",
      "knight",
      "knight",
      "knight",
    ],
    false,
  );
  body.maxHp = 1100;
  play(game, 0, 2, 2);
  game.swapHandTile(0);
  game.endTurn();
  const drawn = game.rack[0]!;
  play(game, 0, 0, 0);
  equal(
    game.game.units.find((u) => u.x === 0 && u.y === 0 && u.typeName === drawn)!
      .maxHp,
    DATABASE.get(drawn)!.hitpoints,
  );
});

test("a respawned unit's tile, once played, leaves nothing behind in its slot", async () => {
  const { game, body } = await respawnBoard(
    [
      "respawnToken",
      "knight",
      "knight",
      "knight",
      "knight",
      "knight",
      "knight",
    ],
    false,
  );
  body.maxHp = 1100;
  play(game, 0, 2, 2);
  play(game, 0, 0, 0);
  game.endTurn(); // the chest's knight lands in the empty slot
  equal(game.rack[0], "knight");
  play(game, 0, 0, 1);
  equal(game.game.units.find((u) => u.x === 0 && u.y === 1)!.maxHp, 1000);
});

test("a fresh opening hand forgets the units respawned into the old one", async () => {
  const { game, body } = await respawnBoard(undefined, false, [COUNCIL]);
  body.maxHp = 1100;
  play(game, 0, 2, 2);
  game.dealOpeningHand();
  const knight = game.rack.indexOf("knight");
  ok(knight >= 0);
  play(game, knight, 0, 0);
  equal(game.game.units.find((u) => u.x === 0 && u.y === 0)!.maxHp, 1000);
});

// --- winning and losing ----------------------------------------------------

const node = (
  tag: string,
  attrs: Record<string, string> = {},
  body: ScriptNode[] = [],
): ScriptNode => ({ tag, attrs, text: "", body });

/** A script that wins the challenge on the first knockout. */
const WIN_ON_KO = {
  onStart: [node("setSection", { name: "main" })],
  sections: { main: [node("onKO", { count: "1" }, [node("victory")])] },
};
/** A script that loses it when the AP runs out, unless "Winning" was sent first. */
const LOSE_ON_NO_AP = {
  onStart: [node("setSection", { name: "main" })],
  sections: {
    main: [
      node("untilTag", { tagName: "Winning" }, [
        node("onAPRemaining", { count: "0" }, [node("defeat")]),
      ]),
    ],
  },
};
/**
 * Knight Crossing's script: knock out a knight - only a knight - to win;
 * run out of action points before that and lose.
 */
const WIN_ON_KNIGHT_KO = {
  onStart: [node("setSection", { name: "main" })],
  sections: {
    main: [
      node("onKO", { protoName: "knight" }, [
        node("sendTag", { tagName: "Winning" }),
        node("victory"),
      ]),
      ...LOSE_ON_NO_AP.sections.main,
    ],
  },
};
/** A script that loses the challenge when an orc is knocked out. */
const LOSE_ON_ORC_KO = {
  onStart: [node("setSection", { name: "main" })],
  sections: {
    main: [node("onKO", { protoName: "orc" }, [node("defeat")])],
  },
};
/** The knight, a weak orc next to it, and a second orc out of the way. */
const WINNABLE = [
  placed("knight", 2, 2),
  placed("archer", 2, 3),
  placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
  placed("orc", 7, 4, 1),
];
const THEME = "sound/Test_Theme.mp3";

test("a script's victory ends the challenge: the screen is told once, the win is saved, and the board stops taking moves", async () => {
  const { game, log, outcomes, advance } = await board(
    WINNABLE,
    {},
    { script: WIN_ON_KO },
  );
  equal(isCompleted("test"), false);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.gameOver, "victory");
  // Over once the attack has finished: 0.08s of game time after its
  // swing, which is instant without art - 0.8s at the knockout's slow
  // motion.
  advance(800);
  deepEqual(outcomes, ["victory"]);
  ok(isCompleted("test"), "remembered as beaten");
  ok(log.includes("Victory!"));

  game.handleTileClick(2, 3);
  equal(game.selectedUnit, null, "no more moves");
  equal(game.canUndo(), false);
  advance(1000);
  deepEqual(outcomes, ["victory"], "announced once, not every frame");
});

test("a revive doesn't take a knockout back from onKO: the next knockout still counts", async () => {
  // challenge521's shape: the potion stands a body up before the KOs.
  const { game, outcomes, unit, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0 }),
      placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
    ],
    {},
    { hand: ["potion"], script: WIN_ON_KO },
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  equal(unit("archer").knockedOut, false, "the potion revives it");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(unit("orc").knockedOut, true);
  advance(3000);
  deepEqual(outcomes, ["victory"]);
});

/** Two orcs a knight's hit each knocks out, and a script that wins on two knockouts. */
const twoOrcs = () =>
  board(
    [
      placed("knight", 2, 2),
      placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
      placed("knight", 2, 4),
      placed("orc", 3, 4, 1, { healthFraction: 0.2 }),
    ],
    {},
    {
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: {
          main: [node("onKO", { count: "2" }, [node("victory")])],
        },
      },
    },
  );

test("an undo puts an onKO's count back: the knockouts still down keep counting", async () => {
  const { game, outcomes, advance } = await twoOrcs();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.handleTileClick(2, 4);
  game.handleTileClick(2, 3); // a walk...
  game.undo(); // ...taken back
  game.handleTileClick(2, 4);
  game.handleTileClick(3, 4);
  advance(3000);
  deepEqual(outcomes, ["victory"], "the first orc still counted");
});

test("an undo takes the knockout it undoes off an onKO's count, so doing it again counts it once", async () => {
  const { game, outcomes, advance } = await twoOrcs();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.undo();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(3000);
  deepEqual(outcomes, [], "one knockout, counted once");
  game.handleTileClick(2, 4);
  game.handleTileClick(3, 4);
  advance(3000);
  deepEqual(outcomes, ["victory"]);
});

test("a reset of the turn starts an onKO's count again, with the knockouts it takes back", async () => {
  const { game, outcomes, advance } = await twoOrcs();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.handleTileClick(2, 4);
  game.handleTileClick(2, 3);
  game.resetTurn();
  equal(game.game.units.filter((u) => u.knockedOut).length, 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(3000);
  deepEqual(outcomes, [], "one since the reset");
  game.handleTileClick(2, 4);
  game.handleTileClick(3, 4);
  advance(3000);
  deepEqual(outcomes, ["victory"]);
});

test("a preplace whose healthFraction leaves it nothing starts as a body, still wearing its gear, and no onKO counts it", async () => {
  const { game, clip, outcomes, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("orc", 6, 2, 1, { healthFraction: 0, equip: ["sword"] }),
      placed("orc", 3, 2, 1, { healthFraction: 0.2 }),
    ],
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
    ["knight", "orc"],
  );
  const [body, standing] = game.game.units.filter((u) => u.typeName === "orc");
  deepEqual(
    [body!.hp, body!.knockedOut, buffNames(body!)],
    [0, true, ["sword"]],
  );
  equal(clip(body!), "KnockedOutIdle");
  equal(game.game.koCount, 0);
  advance(1000);
  deepEqual(outcomes, [], "not won from the start");

  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(standing!.knockedOut, true);
  equal(game.game.gameOver, "victory");
});

test("a script's defeat ends it too, and undoing the losing move puts the game back in play", async () => {
  const { game, log, outcomes, unit } = await board(
    STANDARD,
    { actionPointsPerTurn: 1 },
    { script: LOSE_ON_NO_AP },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  equal(game.game.gameOver, "defeat");
  deepEqual(outcomes, ["defeat"]);
  ok(log.includes("Defeat."));
  equal(isCompleted("test"), false, "a loss isn't saved as a win");
  ok(game.canUndo());

  game.undo();
  equal(game.game.gameOver, null);
  deepEqual(outcomes, ["defeat", null], "the screen is told it's back on");
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
});

test("a winning attack starts the ending as its attacker's sequence ends, 0.08s after its swing, with the beaten unit still falling", async () => {
  const { game, unit, clip, outcomes, advance } = await board(
    WINNABLE,
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
    ["knight", "archer", "orc"],
  );
  const beaten = game.game.units.find(
    (u) => u.typeName === "orc" && u.x === 3,
  )!;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.gameOver, "victory", "won as far as the rules go");
  deepEqual(outcomes, []);
  // The hit lands at 0.5s and slows everything to a tenth for 0.8s - 0.08s
  // of the swing - and the rest plays at full speed: the 1s swing, then
  // the 0.08s around it, while the 0.8s fall still has 0.22s to go.
  // (Stepped like real frames: a frame's speed is set as it starts.)
  advance(500);
  advance(800);
  advance(490);
  deepEqual(outcomes, [], "still finishing");
  advance(20);
  deepEqual(outcomes, ["victory"]);
  equal(clip(beaten), "KnockedOut", "still going down");
  equal(clip(unit("knight")), "Cheer");
});

test("an attacker whose knockback arcs takes 0.39s longer to finish, so its win does too", async () => {
  const { game, outcomes, advance } = await board(
    [placed("slinger", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
    ["slinger", "orc"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(500); // the hit, and its 0.08s of slow motion
  advance(800);
  advance(880); // 1.46s: the 1s swing, then 0.06s before and 0.41s after
  deepEqual(outcomes, []);
  advance(20);
  deepEqual(outcomes, ["victory"]);
});

test("a winning heal starts the ending as its healer's sequence ends, 0.07s after its Ability", async () => {
  const { game, outcomes, advance } = await board(
    [
      placed("sorcerer", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    ],
    {},
    {
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: { main: [node("onUnitHealed", {}, [node("victory")])] },
      },
    },
    [],
    PUPPET_ART,
    ["sorcerer"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(game.game.gameOver, "victory", "won as far as the rules go");
  // Its 0.3s Ability, with 0.06s before it and 0.01s after.
  advance(365);
  deepEqual(outcomes, [], "still finishing");
  advance(10);
  deepEqual(outcomes, ["victory"]);
});

test("a winning dock item starts the ending as its tile's sequence ends, 0.95s after it's dropped", async () => {
  const { game, outcomes, advance } = await board(
    [placed("knight", 2, 2, 0, { healthFraction: 0.5 })],
    {},
    {
      hand: ["potion"],
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: { main: [node("onUnitHealed", {}, [node("victory")])] },
      },
    },
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  equal(game.game.gameOver, "victory", "won as far as the rules go");
  // Its pop, hold, shrink and wait.
  advance(940);
  deepEqual(outcomes, [], "still finishing");
  advance(20);
  deepEqual(outcomes, ["victory"]);
});

test("once it's over the winners cheer and the losers slump, while a knocked-out unit stays down", async () => {
  const { game, unit, clip, advance } = await board(
    WINNABLE,
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
    ["knight", "archer", "orc"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(500); // the hit lands...
  advance(800); // ...slows the board for 0.8s...
  advance(800); // ...and the fall plays out
  const [beaten, standing] = game.game.units.filter(
    (u) => u.typeName === "orc",
  );
  equal(clip(unit("knight")), "Cheer");
  equal(clip(unit("archer")), "Cheer");
  equal(clip(standing!), "Defeated");
  equal(clip(beaten!), "KnockedOutIdle");
});

test("a win shows its celebration and starts its looping theme, which stops when the board is left", async () => {
  // Art for the celebration only, so the ending doesn't wait on a fall.
  const { game, frames, advance } = await board(
    WINNABLE,
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  // Over once the attack has finished: 0.08s of game time after its
  // swing, which is instant without art - 0.8s at the knockout's slow
  // motion.
  advance(800);
  // Its puppets are filled in once their load settles.
  await new Promise((resolve) => setImmediate(resolve));
  advance(10);
  equal(frames.at(-1)!.gameOverEffects.length, 1);
  ok(heard(THEME));
  const themeStopped = () => stopped.some((url) => url.endsWith(`/${THEME}`));
  ok(!themeStopped());

  game.dispose();
  ok(themeStopped());
});

test("a board left for another screen silences its celebration for good: a theme playing stops there and then, and one still to come never starts", async () => {
  const theme = (urls: string[]) =>
    urls.filter((url) => url.endsWith(`/${THEME}`)).length;
  /** A won board, `silence`d before its win if asked; its theme playing once its celebration's up. */
  const win = async (silence: boolean) => {
    const won = await board(
      WINNABLE,
      {},
      { script: WIN_ON_KO },
      [],
      PUPPET_ART,
    );
    if (silence) won.game.silenceGameOver();
    won.game.handleTileClick(2, 2);
    won.game.handleTileClick(3, 2);
    won.advance(800);
    await new Promise((resolve) => setImmediate(resolve));
    won.advance(10);
    equal(won.frames.at(-1)!.gameOverEffects.length, 1, "celebrating");
    return won;
  };

  played.length = 0;
  stopped.length = 0;
  const { game, advance } = await win(false);
  equal(theme(played), 1);
  equal(theme(stopped), 0);
  game.silenceGameOver();
  equal(theme(stopped), 1);
  // Not back while the celebration stays up, and not stopped twice once
  // the board goes.
  advance(3000);
  equal(theme(played), 1);
  game.dispose();
  equal(theme(stopped), 1);

  // Left before its theme's cue: it never plays.
  played.length = 0;
  const early = await win(true);
  early.advance(3000);
  equal(theme(played), 0);
  early.game.dispose();
});

test("a celebration settles into its looping Idle once its Play has run", async () => {
  const { game, advance } = await board(
    WINNABLE,
    {},
    { script: WIN_ON_KO },
    [],
    PUPPET_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  // Over once the attack has finished: 0.08s of game time after its
  // swing, which is instant without art - 0.8s at the knockout's slow
  // motion.
  advance(800);
  await new Promise((resolve) => setImmediate(resolve));
  /** How opaque the celebration is drawn `ms` from now. */
  const alphaAfter = (ms: number) =>
    advance(ms).gameOverEffects[0]!.pose[0]!.alpha;
  equal(alphaAfter(990), 1, "still in its 1s Play");
  near(alphaAfter(260), fadedTo(0.25), "0.25s into its Idle");
  near(alphaAfter(2000), fadedTo(0.25), "and round again");
});

test("undoing a lost challenge takes its ending away, theme and all", async () => {
  const { game, advance } = await board(
    STANDARD,
    { actionPointsPerTurn: 1 },
    { script: LOSE_ON_NO_AP },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  await new Promise((resolve) => setImmediate(resolve));
  equal(advance(10).gameOverEffects.length, 1, "the defeat burst is up");
  ok(heard(THEME));

  game.undo();
  equal(advance(10).gameOverEffects.length, 0);
  ok(stopped.some((url) => url.endsWith(`/${THEME}`)));
});

// --- the board's music ---------------------------------------------------------

const FIELD = "sound/Amb_Field_LP.mp3";
const PONDER = "sound/Game_Ponder_LP.mp3";
/** Whether a served address is `file`'s. */
const isFile = (file: string) => (url: string) => url.endsWith(`/${file}`);
/** Each fade `file` was given, in order: the volume it heads for, and over how many seconds. */
const fadesOf = (file: string) =>
  fades
    .filter(([volume]) => isFile(file)(volume.file))
    .map(([, to, over]) => [to, over]);

test("the board's background music loops from its first frame, once, however many frames follow", async () => {
  const { advance } = await board();
  ok(looped.some(isFile(FIELD)));
  advance(16);
  advance(16);
  equal(timesHeard(FIELD), 1);
  deepEqual(fadesOf(FIELD), []); // no fade in
});

test("the background music stops outright as a win's ending starts", async () => {
  const { game, advance } = await board(WINNABLE, {}, { script: WIN_ON_KO });
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // the knockout that wins it
  ok(!stopped.some(isFile(FIELD)), "not while the attack plays out");
  advance(800); // the attack's end, at the knockout's slow motion
  ok(stopped.some(isFile(FIELD)));
  deepEqual(fadesOf(FIELD), []); // no fade out
  advance(1000);
  equal(timesHeard(FIELD), 1);
});

test("an undo that takes a lost challenge's ending back down starts the background music again", async () => {
  const { game, advance } = await board(
    STANDARD,
    { actionPointsPerTurn: 1 },
    { script: LOSE_ON_NO_AP },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  advance(10);
  ok(stopped.some(isFile(FIELD)));
  game.undo();
  advance(10);
  equal(timesHeard(FIELD), 2);
  equal(looped.filter(isFile(FIELD)).length, 2);
});

test("selecting a unit fades the ponder loop in over 1s, and letting it go fades it out over 0.5s", async () => {
  const { game } = await board();
  game.handleTileClick(2, 2); // the knight
  ok(looped.some(isFile(PONDER)));
  deepEqual(fadesOf(PONDER), [[1, 1]]);
  game.handleTileClick(8, 0); // nowhere it can go: lets it go
  deepEqual(fadesOf(PONDER), [
    [1, 1],
    [0, 0.5],
  ]);
  ok(stopped.some(isFile(PONDER)), "stopped as its fade ends");

  // Picked again, even with the last one still fading: a fresh play.
  game.handleTileClick(2, 2);
  equal(timesHeard(PONDER), 2);
});

test("a move puts the unit down, so the ponder loop fades out with it", async () => {
  const { game } = await board();
  game.handleTileClick(2, 2); // the knight
  game.handleTileClick(1, 1); // walks
  equal(game.selectedUnit, null);
  deepEqual(fadesOf(PONDER), [
    [1, 1],
    [0, 0.5],
  ]);
});

test("going straight from one unit to another keeps the same ponder loop going", async () => {
  const { game } = await board();
  game.handleTileClick(2, 2); // the knight
  game.handleTileClick(2, 3); // the archer
  equal(game.selectedUnit?.typeName, "archer");
  equal(timesHeard(PONDER), 1);
  deepEqual(fadesOf(PONDER), [[1, 1]]);
});

test("out of AP, a touched unit isn't selected, so there's no ponder loop", async () => {
  const { game } = await board(STANDARD, { actionPointsPerTurn: 0 });
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null);
  ok(!played.some(isFile(PONDER)));
});

test("leaving the board stops both loops at once, the ponder loop without its fade", async () => {
  const { game } = await board();
  game.handleTileClick(2, 2);
  game.dispose();
  ok(stopped.some(isFile(FIELD)));
  ok(stopped.some(isFile(PONDER)));
  deepEqual(fadesOf(PONDER), [[1, 1]]);
});

test("sound turned off mid-board stops both loops, and turned back on starts them again, once", async () => {
  const { game, advance } = await board();
  game.handleTileClick(2, 2); // the knight: the ponder loop too
  try {
    setSoundOn(false);
    ok(stopped.some(isFile(FIELD)));
    ok(stopped.some(isFile(PONDER)));
    advance(16);
    equal(timesHeard(FIELD), 1, "nothing while it's off");
    setSoundOn(true);
    advance(16);
    equal(timesHeard(FIELD), 2);
    equal(timesHeard(PONDER), 2, "its unit still picked");
    advance(16);
    equal(timesHeard(FIELD), 2);
    equal(timesHeard(PONDER), 2);
  } finally {
    setSoundOn(true);
  }
});

// --- floating damage and heal numbers ---------------------------------------

/** Which font page a floating number is drawn from. */
const pageOf = (number: FlyoutDraw) => (number.page as HTMLImageElement).src;

test("a hit's damage floats up over the defender in the damage font, 0.12s after the hit lands", async () => {
  const { game, frames, unit, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    FLYOUT_ART,
  );
  const damage = damageOf(game, unit("knight"), unit("orc"));
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(frames.at(-1)!.flyouts.length, 0);
  equal(advance(119).flyouts.length, 0);

  const [number] = advance(1).flyouts;
  deepEqual([number!.text, number!.x, number!.y], [String(damage), 3, 2]);
  ok(pageOf(number!).endsWith("/damageflyout-hd.png"));
  deepEqual([number!.rise, number!.alpha], [0, 0], "starting out");
  equal(advance(850).flyouts[0]!.alpha, 1, "halfway through its 1.7s");
  equal(advance(850).flyouts.length, 0, "gone");
});

test("spikes hurt the attacker on its own record: its bar with the hit's, its number 0.2s after, and no flinch", async () => {
  const { game, frames, unit, clips, advance, log } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1, { equip: ["spikePlate"] })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...FLYOUT_ART },
    ["knight", "orc"],
  );
  const knight = unit("knight");
  const orc = unit("orc");
  const back = resolveAttack(game.game, knight.id, orc.id).spiked!.hit.damage;
  ok(back > 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const lost = 1000 - knight.hp;
  equal(lost, back);
  ok(log.includes(`knight takes ${lost} back from spikes.`));
  const numberOn = (frame: RenderState, u: Unit) =>
    frame.flyouts.filter((f) => f.x === u.x && f.y === u.y).map((f) => f.text);
  // The knight's Attack tag is at 0.5s: both bars move at 0.62s with the
  // orc's number, his own number 0.2s after that.
  let frame = advance(619);
  equal(frame.displayHp.get(knight.id), 1000, "his bar waits for the hit");
  frame = advance(2);
  deepEqual(numberOn(frame, orc).length, 1);
  ok(frame.displayHp.get(knight.id)! < 1000, "then drains with the orc's");
  deepEqual(numberOn(frame, knight), []);
  frame = advance(198);
  deepEqual(numberOn(frame, knight), [], "his number waits");
  frame = advance(2); // 0.82s, a hair over in floating point
  deepEqual(numberOn(frame, knight), [String(lost)]);
  frame = advance(1000);
  equal(frame.displayHp.get(knight.id) ?? knight.hp, knight.hp);
  ok(!clips(knight).includes("Damaged"), "he doesn't flinch");
  ok(clips(orc).includes("Damaged"));
});

test("with no clip to time it, an attacker's spike damage drains its bar 0.12s in and shows its number 0.32s in; one its shield eats says nothing", async () => {
  const { game, advance, log } = await board(
    [
      placed("knight", 2, 2),
      placed("orc", 3, 2, 1, { equip: ["spikePlate"] }),
      placed("knight", 2, 0, 0, { equip: ["shield"] }),
      placed("orc", 3, 0, 1, { equip: ["spikePlate"] }),
    ],
    {},
    {},
    [],
    FLYOUT_ART,
  );
  const [bare, shielded] = game.game.units.filter(
    (u) => u.typeName === "knight",
  );
  game.handleTileClick(bare!.x, bare!.y);
  game.handleTileClick(3, 2);
  const lost = 1000 - bare!.hp;
  equal(advance(119).displayHp.get(bare!.id), 1000);
  ok(advance(2).displayHp.get(bare!.id)! < 1000);
  const numbers = (ms: number) =>
    advance(ms)
      .flyouts.filter((f) => f.x === 2 && f.y === 2)
      .map((f) => f.text);
  deepEqual(numbers(197), []);
  deepEqual(numbers(2), [String(lost)]);

  advance(3000);
  const said = log.length;
  game.handleTileClick(shielded!.x, shielded!.y);
  game.handleTileClick(3, 0);
  equal(shielded!.hp, 1000);
  deepEqual(shielded!.buffs, []);
  ok(!log.slice(said).some((line) => line.includes("back from spikes")));
});

test("a spell's damage number shows as its hit lands", async () => {
  const { game, unit, advance } = await board(
    STANDARD,
    {},
    { hand: ["inferno"] },
    [],
    FLYOUT_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  const lost = 1000 - unit("orc").hp;
  equal(advance(699).flyouts.length, 0);
  deepEqual(
    advance(1).flyouts.map((f) => f.text),
    [String(lost)],
  );
});

test("a heal floats up in the healing font after a plus sign, as it lands", async () => {
  const { game, frames } = await board(
    [
      placed("knight", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    ],
    {},
    { hand: ["potion"] },
    [],
    FLYOUT_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  const [number] = frames.at(-1)!.flyouts;
  deepEqual([number!.text, number!.x, number!.y], ["+300", 2, 3]);
  ok(pageOf(number!).endsWith("/healingflyout-hd.png"));
});

test("a revive's number is the health the unit comes back with", async () => {
  const { game, frames, unit } = await board(
    [placed("knight", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    {},
    { hand: ["potion"] },
    [],
    FLYOUT_ART,
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 3);
  deepEqual(
    frames.at(-1)!.flyouts.map((f) => f.text),
    [`+${unit("archer").hp}`],
  );
});

test("with unit art, the number waits for the attacker's swing to land", async () => {
  const { game, unit, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    { ...PUPPET_ART, ...FLYOUT_ART },
    ["knight", "orc"],
  );
  const damage = damageOf(game, unit("knight"), unit("orc"));
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(advance(619).flyouts.length, 0);
  deepEqual(
    advance(1).flyouts.map((f) => f.text),
    [String(damage)],
    "0.5s swing + 0.12s",
  );
});

test("undo clears any number still floating", async () => {
  const { game, frames, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    FLYOUT_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(advance(200).flyouts.length, 1);
  game.undo();
  equal(frames.at(-1)!.flyouts.length, 0);
  equal(advance(100).flyouts.length, 0);
});

test("without its font, a number simply isn't drawn", async () => {
  const { game, advance } = await board();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(advance(200).flyouts.length, 0);
});

test("a hit a barrier soaks up shows no number, and says it was blocked", async () => {
  const { game, log, unit, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    FLYOUT_ART,
  );
  const orc = unit("orc");
  orc.buffs.push({
    spec: {
      name: "shield",
      aura: "",
      effects: [{ kind: "barrier", value: 1 }],
      consume: "triggered",
      consumesAllOthers: false,
      unequipWithOngoingEnd: false,
      onePerCasterPerUnit: false,
      onePerCaster: false,
      diesWithCaster: false,
      overrideEquippable: false,
      sprouts: null,
      commands: false,
      hides: false,
    },
    sourceUnitId: orc.id,
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(orc.hp, 1000);
  ok(log.some((line) => line.startsWith("knight attacks orc - blocked!")));
  ok(log.includes("orc's shield wears off."), "used up on that hit");
  equal(advance(200).flyouts.length, 0);
});

test("a floating number fades out over the last 0.16 of its life", async () => {
  const { game, advance } = await board(STANDARD, {}, {}, [], FLYOUT_ART);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(120); // it starts
  const [number] = advance(1530).flyouts; // 0.9 of the way through its 1.7s
  near(number!.alpha, 1 - (0.9 - 0.84) / 0.16);
});

// --- healing ----------------------------------------------------------------

test("a heal that restores nothing but leaves a buff shields the ally, wearing that buff's aura", async () => {
  const { game, log, frames, unit } = await board(
    [
      placed("warden", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 5, 2, 1),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["archer"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const archer = unit("archer");
  equal(archer.hp, 500);
  ok(log.includes("warden shields archer. AP: 4"));
  deepEqual(aurasOn(frames.at(-1)!, archer), [[2, 50]]);
});

test("a heal that leaves a piece of gear upgrades the ally: it plays the gear's equip clip at once, to that clip's own sound and not the gear's dock clink, as the healer plays its Ability", async () => {
  const { game, log, unit, clip, advance } = await board(
    [placed("upgrader", 2, 2), placed("recruit", 2, 3), placed("orc", 5, 2, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["upgrader", "recruit"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const recruit = unit("recruit");
  deepEqual(buffNames(recruit), ["gun"]);
  equal(recruit.buffs[0]!.sourceUnitId, unit("upgrader").id);
  ok(log.includes("upgrader upgrades recruit with gun. AP: 4"));
  equal(clip(unit("upgrader")), "Ability");
  equal(clip(recruit), "UpgradeWeapon", "not waiting on the healer");
  advance(20);
  ok(heard("sound/Test_Upgrade.mp3"));
  equal(heard("sound/Equip_Gun.mp3"), false);

  // Upgraded once, it isn't offered again.
  game.handleTileClick(2, 2);
  deepEqual(game.healTargets, []);
});

/** A linker beside a recruit at full health, a hurt archer and an orc in its reach. */
const INFIRMARY = [
  placed("linker", 2, 2),
  placed("recruit", 2, 3),
  placed("archer", 2, 1, 0, { healthFraction: 0.5 }),
  placed("orc", 4, 2, 1),
];

test("a linking heal on an ally at full health links to it instead of healing it: the ally plays its ubercharge's equip clip at once and wears its aura, and isn't offered again", async () => {
  const { game, log, unit, clip, frames } = await board(
    INFIRMARY,
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["linker", "recruit"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const recruit = unit("recruit");
  equal(unit("linker").linkedTo, recruit.id);
  deepEqual(buffNames(recruit), ["uber"]);
  equal(recruit.buffs[0]!.sourceUnitId, unit("linker").id);
  ok(log.includes("linker links to recruit. AP: 4"));
  equal(clip(unit("linker")), "Ability");
  equal(clip(recruit), "UpgradeScroll");
  deepEqual(
    aurasOn(frames.at(-1)!, recruit).map(([zOrder]) => zOrder),
    [100],
  );

  game.handleTileClick(2, 2);
  deepEqual(
    game.healTargets.map((u) => u.typeName),
    ["archer"],
    "not the recruit again",
  );
});

test("a link ends when its healer heals someone else, taking the ubercharge back, and the log says so", async () => {
  const { game, log, unit } = await board(INFIRMARY);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(unit("linker").linkedTo, null);
  deepEqual(buffNames(unit("recruit")), []);
  ok(log.includes("linker's link to recruit ends."));
  ok(log.includes("recruit's uber wears off."));
});

test("a link ends when its healer attacks", async () => {
  const { game, log } = await board(INFIRMARY);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  ok(log.includes("linker's link to recruit ends."));
});

test("a link ends when its healer's victim's spikes hurt it, though its attack alone wouldn't end it", async () => {
  const spiked = await board([
    ...INFIRMARY.slice(0, 3),
    placed("orc", 4, 2, 1, { equip: ["spikePlate"] }),
  ]);
  const plain = await board(INFIRMARY);
  for (const { game, unit } of [spiked, plain]) {
    const linker = unit("linker");
    linker.stats = {
      ...linker.stats,
      ongoing: { ...linker.stats.ongoing!, stopOnAttack: false },
    };
    game.handleTileClick(2, 2);
    game.handleTileClick(2, 3);
    game.handleTileClick(2, 2);
    game.handleTileClick(4, 2);
  }
  ok(spiked.unit("linker").hp < 1000);
  equal(spiked.unit("linker").linkedTo, null);
  ok(spiked.log.includes("linker's link to recruit ends."));
  equal(plain.unit("linker").linkedTo, plain.unit("recruit").id);
});

test("a link ends when its ally walks more than 3 squares off - not when it stays within them", async () => {
  const { game, log } = await board(INFIRMARY);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(2, 3);
  game.handleTileClick(4, 3);
  equal(log.includes("linker's link to recruit ends."), false, "3 off");
  game.handleTileClick(4, 3);
  game.handleTileClick(5, 4);
  ok(log.includes("linker's link to recruit ends."), "5 off");
});

test("a link ends when a swap carries its ally out of reach", async () => {
  const { game, log, unit } = await board([
    ...INFIRMARY,
    placed("ninja", 8, 4),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(8, 4);
  game.handleTileClick(2, 3);
  equal(unit("recruit").x, 8);
  ok(log.includes("linker's link to recruit ends."));
});

test("an enemy's link ends when a spell hurts its healer", async () => {
  const { game, log, unit } = await board(
    [placed("knight", 2, 2), placed("linker", 5, 2, 1), placed("orc", 6, 2, 1)],
    {},
    { hand: ["inferno"] },
  );
  const linker = unit("linker");
  linker.linkedTo = unit("orc").id;
  attachBuff(unit("orc"), UBER, linker.id);
  game.handleHandClick(0);
  game.handleTileClick(5, 2);
  equal(linker.linkedTo, null);
  ok(log.includes("linker's link to orc ends."));
});

/** Whether `frame` shows `unit` with the linker's "link" glow on. */
const glowing = (frame: RenderState, unit: { id: number }) =>
  (frame.poses.get(unit.id) ?? []).some((part) =>
    srcOf(part.image).endsWith("/test/glow-hd.png"),
  );

test("a link puts its beam up at once, from the linker's BoneLaunchpoint to 20 points above its ally's BoneRoot, fading in over 0.5s, its layers scrolling 0.75 and 0.5 art widths a second; the linker's link glow shows while it's up", async () => {
  const { game, unit, frames, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  const linker = unit("linker");
  const recruit = unit("recruit");
  equal(glowing(frames.at(-1)!, linker), false);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  let frame = frames.at(-1)!;
  equal(frame.linkBeams.length, 1);
  const art = (u: { id: number }) => frame.artOffsets.get(u.id)!;
  const facing = frame.facings.get(linker.id)!;
  let [beam] = frame.linkBeams;
  deepEqual(beam!.from, {
    tile: { x: 2, y: 2 },
    offsetUnits: { x: art(linker).x + 30 * facing, y: art(linker).y - 40 },
  });
  deepEqual(beam!.to, {
    tile: { x: 2, y: 3 },
    offsetUnits: { x: art(recruit).x, y: art(recruit).y - 40 },
  });
  ok(srcOf(beam!.mask).endsWith("/MedicHealFX_Mask01-hd.png"));
  deepEqual(
    beam!.layers.map((layer) => [
      srcOf(layer!.image).split("/").pop(),
      layer!.scroll,
    ]),
    [
      ["back-hd.png", 0],
      ["front-hd.png", 0],
    ],
  );
  equal(beam!.opacity, 0);
  ok(glowing(frame, linker));

  frame = advance(250);
  [beam] = frame.linkBeams;
  near(beam!.opacity, 0.5);
  near(beam!.layers[0]!.scroll, 0.75 * 0.25);
  near(beam!.layers[1]!.scroll, 0.5 * 0.25);
  frame = advance(500);
  equal(frame.linkBeams[0]!.opacity, 1);
});

test("a puppet attachment runs its Idle loop on the board's clock, from a start point drawn once for each unit", async () => {
  // A random source that never gives the same twice running.
  let draws = 0;
  const { game, unit, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
    { rng: () => (draws++ % 2 ? 0.9 : 0.5) },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const linker = unit("linker");
  const start = advance(0);
  const t0 = start.animMs / 1000;
  // Where in its loop it started: one of the two draws.
  const phase = (sparkAt(start.poses.get(linker.id)) / 20 - t0 + 1) % 1;
  ok(
    [0.5, 0.9].some((p) => Math.abs(p - phase) < 1e-6),
    String(phase),
  );
  const expected = (seconds: number) => 20 * ((phase + seconds) % 1);
  near(
    sparkAt(advance(250).poses.get(linker.id)),
    expected(t0 + 0.25),
    "a quarter of the loop on",
  );
  near(
    sparkAt(advance(500).poses.get(linker.id)),
    expected(t0 + 0.75),
    "round past the end",
  );
});

test("a dock tile's puppet attachment runs its Idle loop too, from the top - on the rack, in the air and picked up", async () => {
  const { game, advance } = await board(
    STANDARD,
    {},
    { hand: Array<string>(7).fill("pilot") },
    [],
    BEAM_ART,
    ["pilot"],
    // Nothing is drawn for a dock tile's start: this would show if it were.
    { rng: () => 0.5 },
  );
  let frame = advance(10);
  near(sparkAt(frame.handPoses.get(1)), 20 * ((frame.animMs / 1000) % 1));
  game.swapHandTile(0);
  game.endTurn();
  frame = advance(750);
  near(
    sparkAt(frame.tileFlights[0]!.pose),
    20 * ((frame.animMs / 1000) % 1),
    "in the air",
  );
  advance(500);
  game.beginHandDrag(1, 100, 200);
  frame = advance(130);
  near(
    sparkAt(frame.handDrag!.pose),
    20 * ((frame.animMs / 1000) % 1),
    "picked up",
  );
});

test("a link ended leaves its beam where it was last drawn, fading out over 0.5s and still scrolling, and the linker's glow goes at once", async () => {
  const { game, unit, frames, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const before = advance(1000).linkBeams[0]!;
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1); // heals the archer instead
  let frame = frames.at(-1)!;
  equal(glowing(frame, unit("linker")), false);
  equal(frame.linkBeams.length, 1);
  deepEqual(
    [frame.linkBeams[0]!.from, frame.linkBeams[0]!.to],
    [before.from, before.to],
  );
  equal(frame.linkBeams[0]!.opacity, 1);
  frame = advance(250);
  near(frame.linkBeams[0]!.opacity, 0.5);
  near(frame.linkBeams[0]!.layers[0]!.scroll, 0.75 * 1.25);
  equal(advance(260).linkBeams.length, 0);
});

/** An enemy medic (`linker`) at (2,2) linked to the recruit at (3,2), the beam up, with a slow shooter at (0,2) to hurt one of them. */
async function shotAtLink(
  placedUnits = [placed("linker", 2, 2, 1), placed("recruit", 3, 2, 1)],
) {
  const ctx = await board(
    [placed("slowhexer", 0, 2), ...placedUnits],
    {},
    {},
    [],
    { ...PROJECTILE_ART, ...BEAM_ART },
    ["linker", "recruit"],
  );
  const linker = ctx.unit("linker");
  const recruit = ctx.unit("recruit");
  linker.linkedTo = recruit.id;
  attachBuff(recruit, UBER, linker.id);
  const before = ctx.advance(10).linkBeams[0]!;
  return { ...ctx, linker, recruit, before };
}

test("a link a shot ends on its medic keeps its beam and glow, following, until the shot lands; only then does the beam fade, from where it was", async () => {
  const { game, advance, linker, before } = await shotAtLink();
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(linker.linkedTo, null);
  // The shot's half second in the air.
  let frame = advance(490);
  equal(frame.linkBeams.length, 1);
  equal(frame.linkBeams[0]!.opacity, 1);
  deepEqual(
    [frame.linkBeams[0]!.from, frame.linkBeams[0]!.to],
    [before.from, before.to],
  );
  near(frame.linkBeams[0]!.layers[0]!.scroll, 0.75 * 0.49);
  equal(glowing(frame, linker), true);
  // It lands: the glow goes, and the beam starts its 0.5s fade.
  frame = advance(10);
  equal(glowing(frame, linker), false);
  equal(frame.linkBeams[0]!.opacity, 1);
  near(advance(250).linkBeams[0]!.opacity, 0.5);
  equal(advance(260).linkBeams.length, 0);
});

test("a link a shot ends by knocking out the ally keeps its beam until the shot lands on the ally", async () => {
  const { game, advance, linker, recruit } = await shotAtLink([
    placed("recruit", 2, 2, 1, { healthFraction: 0.01 }),
    placed("linker", 3, 2, 1),
  ]);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(recruit.knockedOut, true);
  equal(linker.linkedTo, null);
  const frame = advance(490);
  equal(frame.linkBeams[0]!.opacity, 1);
  equal(glowing(frame, linker), true);
  // The knockout slows the clock from the hit, so the fade runs slow too.
  ok(advance(260).linkBeams[0]!.opacity < 1);
});

test("an undo before the shot that ends a link lands keeps its beam up for good", async () => {
  const { game, unit, advance, recruit } = await shotAtLink();
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  advance(100);
  game.undo();
  // The undo's units are copies of the ones before the shot.
  const linker = unit("linker");
  equal(linker.linkedTo, recruit.id);
  const frame = advance(700);
  deepEqual(
    frame.linkBeams.map((beam) => beam.opacity),
    [1],
  );
  equal(glowing(frame, linker), true);
});

test("a link a spell ends on its medic keeps its beam until the spell's hit lands, 0.7s in", async () => {
  const { game, unit, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("linker", 5, 2, 1),
      placed("recruit", 6, 2, 1),
    ],
    {},
    { hand: ["inferno"] },
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  const linker = unit("linker");
  linker.linkedTo = unit("recruit").id;
  attachBuff(unit("recruit"), UBER, linker.id);
  advance(10);
  game.handleHandClick(0);
  game.handleTileClick(5, 2);
  equal(linker.linkedTo, null);
  const frame = advance(690);
  equal(frame.linkBeams[0]!.opacity, 1);
  equal(glowing(frame, linker), true);
  advance(10);
  near(advance(250).linkBeams[0]!.opacity, 0.5);
});

test("an undo takes away a beam its link made, and brings back one its link ended, both at once", async () => {
  const { game, frames, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.undo();
  equal(frames.at(-1)!.linkBeams.length, 0);

  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  advance(1000);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  game.undo();
  const shown = frames.at(-1)!.linkBeams;
  // The one fading out, and the one back.
  deepEqual(
    shown.map((beam) => beam.opacity),
    [1, 1],
  );
  equal(advance(600).linkBeams.length, 1);
});

test("a beam follows its ally where it's drawn, walking and all", async () => {
  const { game, unit, frames, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(2, 3);
  game.handleTileClick(3, 3);
  const frame = advance(100);
  const walking = frame.visualPositions.get(unit("recruit").id);
  ok(walking && walking.x > 2 && walking.x < 3, "mid-walk");
  deepEqual(frame.linkBeams[0]!.to.tile, walking);
  equal(frames.at(-1)!.linkBeams.length, 1);
});

test("no beam for a linker with no LinkArt, nor for a link whose ally is gone, and nothing to fade out when such a link ends", async () => {
  const { game, unit, frames, advance } = await board(
    INFIRMARY,
    {},
    {},
    [],
    BEAM_ART,
    ["linker", "recruit"],
  );
  const linker = unit("linker");
  linker.stats = {
    ...linker.stats,
    ongoing: { ...linker.stats.ongoing!, linkArt: null },
  };
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(linker.linkedTo, unit("recruit").id);
  equal(frames.at(-1)!.linkBeams.length, 0);
  equal(glowing(frames.at(-1)!, linker), false);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(frames.at(-1)!.linkBeams.length, 0);

  // With its LinkArt back but no LinkArt2: one layer, its first.
  linker.stats = {
    ...linker.stats,
    ongoing: {
      ...linker.stats.ongoing!,
      linkArt: "beam/back.png",
      linkArt2: null,
    },
  };
  linker.linkedTo = unit("recruit").id;
  const [beam] = advance(10).linkBeams;
  deepEqual(
    beam!.layers.map((layer) => layer && srcOf(layer.image).split("/").pop()),
    ["back-hd.png", null],
  );
  // Linked to a unit no longer on the board.
  linker.linkedTo = 999;
  deepEqual(advance(10).linkBeams, []);
});

/** The fader, a quarter down so it rests in Idle, beside a recruit at full health. */
const FADE_ROOM = [
  placed("fader", 2, 2, 0, { healthFraction: 0.75 }),
  placed("recruit", 2, 3),
  placed("orc", 5, 2, 1),
];

test("a heal's Ability fades in over 0.15s from the clip the healer was showing, that clip running on as it fades; the beam leaves from Ability's own BoneLaunchpoint throughout", async () => {
  const { game, unit, advance } = await board(FADE_ROOM, {}, {}, [], BEAM_ART, [
    "fader",
    "recruit",
  ]);
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  advance(100); // 0.1s into IdleActive, 210 right
  game.handleTileClick(2, 3);
  let frame = advance(0);
  near(bodyAt(frame.poses.get(fader.id)), 210, "all IdleActive yet");
  frame = advance(75);
  // Half each: IdleActive run on to 0.175s (217.5), and Ability 0.075s in
  // (407.5).
  near(bodyAt(frame.poses.get(fader.id)), (217.5 + 407.5) / 2);
  const art = frame.artOffsets.get(fader.id)!;
  const facing = frame.facings.get(fader.id)!;
  const { offsetUnits } = frame.linkBeams[0]!.from;
  near(offsetUnits.x, art.x + 60 * facing, "Ability's, not the mix's");
  near(offsetUnits.y, art.y);
  near(bodyAt(advance(75).poses.get(fader.id)), 415, "all Ability");
});

test("a heal's Ability fades out over 0.15s from its last frame into whatever follows", async () => {
  const { game, unit, advance } = await board(FADE_ROOM, {}, {}, [], BEAM_ART, [
    "fader",
    "recruit",
  ]);
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  near(bodyAt(advance(300).poses.get(fader.id)), 430, "Ability's end");
  const frame = advance(75);
  // Half each: Ability's last frame, and Idle where the board's clock has it.
  const idle = (ms: number) => 100 * ((ms / 1000) % 1);
  near(bodyAt(frame.poses.get(fader.id)), (430 + idle(frame.animMs)) / 2);
  const after = advance(75);
  near(bodyAt(after.poses.get(fader.id)), idle(after.animMs), "all Idle");
});

test("a loop a heal fades out of goes round again as it fades - IdleActive in its first time through", async () => {
  const { game, unit, advance } = await board(FADE_ROOM, {}, {}, [], BEAM_ART, [
    "fader",
    "recruit",
  ]);
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  advance(480); // 0.02s from the end of IdleActive
  game.handleTileClick(2, 3);
  const weight = 1 - 0.04 / 0.15;
  // IdleActive round again to 0.02s (202), and Ability 0.04s in (404).
  near(
    bodyAt(advance(40).poses.get(fader.id)),
    202 * weight + 404 * (1 - weight),
  );
});

test("a loop a heal fades out of goes round again as it fades - IdleActive after its first time through", async () => {
  const { game, unit, advance } = await board(FADE_ROOM, {}, {}, [], BEAM_ART, [
    "fader",
    "recruit",
  ]);
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  advance(980); // 0.02s from the end of IdleActive's second time through
  game.handleTileClick(2, 3);
  const weight = 1 - 0.04 / 0.15;
  near(
    bodyAt(advance(40).poses.get(fader.id)),
    202 * weight + 404 * (1 - weight),
  );
});

test("a loop a heal fades out of goes round again as it fades - the rest clip of a healer with no IdleActive", async () => {
  const { game, unit, advance } = await board(
    [
      placed("idler", 2, 2, 0, { healthFraction: 0.75 }),
      placed("recruit", 2, 3),
      placed("orc", 5, 2, 1),
    ],
    {},
    {},
    [],
    BEAM_ART,
    ["idler", "recruit"],
  );
  const idler = unit("idler");
  game.handleTileClick(2, 2);
  const at = advance(0).animMs % 1000;
  advance((1980 - at) % 1000); // 0.02s from the end of Idle
  game.handleTileClick(2, 3);
  const weight = 1 - 0.04 / 0.15;
  // Idle round again to 0.02s (2), and Ability 0.04s in (404).
  near(
    bodyAt(advance(40).poses.get(idler.id)),
    2 * weight + 404 * (1 - weight),
  );
});

test("a clip the healer is given while its Ability fades ends the fade at once", async () => {
  const { game, unit, clip, advance } = await board(
    FADE_ROOM,
    {},
    {},
    [],
    BEAM_ART,
    ["fader", "recruit"],
  );
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  advance(300);
  advance(50);
  game.handleTileClick(2, 2);
  const frame = advance(0);
  equal(clip(fader), "IdleActive");
  near(bodyAt(frame.poses.get(fader.id)), 200, "all IdleActive, from the top");
});

test("an undo drops a heal's fade with the Ability it was fading into", async () => {
  const { game, unit, advance } = await board(FADE_ROOM, {}, {}, [], BEAM_ART, [
    "fader",
    "recruit",
  ]);
  const fader = unit("fader");
  game.handleTileClick(2, 2);
  advance(100);
  game.handleTileClick(2, 3);
  advance(50);
  game.undo();
  const frame = advance(0);
  near(
    bodyAt(frame.poses.get(fader.id)),
    100 * ((frame.animMs / 1000) % 1),
    "all Idle",
  );
});

test("a heal fades in from a rest clip its healer has no art for as the Idle drawn in its place", async () => {
  // The linker has neither IdleActive nor IdleFull, so selected at full
  // health it shows its IdleFull, which is drawn as its Idle.
  const { game, unit, advance } = await board(INFIRMARY, {}, {}, [], BEAM_ART, [
    "linker",
    "recruit",
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const pose = advance(75).poses.get(unit("linker").id)!;
  ok(pose.length > 0);
  for (const part of pose) {
    for (const op of part.ops) {
      ok(Object.values(op).every((v) => typeof v !== "number" || isFinite(v)));
    }
  }
});

test("a binding heal gives the healer a cut of what it restores, and says so", async () => {
  const { game, log, unit } = await board([
    placed("binder", 2, 2, 0, { healthFraction: 0.5 }),
    placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
    placed("orc", 5, 2, 1),
  ]);
  const expected = resolveHeal(game.game, unit("binder").id, unit("archer").id);
  ok(expected.bindingHeal > 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(unit("binder").hp, 500 + expected.bindingHeal);
  ok(
    log.includes(
      `binder heals archer for ${expected.hits[0]!.amount}, ` +
        `healing itself for ${expected.bindingHeal}. AP: 4`,
    ),
  );
});

/** A cleric with a hurt archer and an unhurt knight beside it. */
const CLINIC = [
  placed("cleric", 2, 2),
  placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
  placed("knight", 1, 2),
  placed("orc", 5, 2, 1),
];

test("a selected healer offers the hurt allies it can reach, not the unhurt ones", async () => {
  const { game, unit } = await board(CLINIC);
  game.handleTileClick(2, 2);
  deepEqual(game.healTargets, [unit("archer")]);
});

test("healing an ally restores what the rules say for 1 AP, fills its bar, and ends the healer's go", async () => {
  const { game, log, unit, advance } = await board(CLINIC);
  const archer = unit("archer");
  const healed = resolveHeal(game.game, unit("cleric").id, archer.id).hits[0]!;
  ok(healed.amount > 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(archer.hp, healed.hpAfter);
  equal(game.game.ap, 4);
  ok(log.includes(`cleric heals archer for ${healed.amount}. AP: 4`));
  equal(game.selectedUnit, null);
  ok(game.canUndo());
  const frame = advance(200);
  equal(
    frame.displayHp.get(archer.id),
    500 + healed.amount,
    "its bar fills from where it was",
  );
  equal(frame.effectHp.get(archer.id), 500);
});

test("a healer stands a knocked-out ally back up", async () => {
  const { game, log, unit } = await board([
    placed("cleric", 2, 2),
    placed("archer", 2, 3, 0, { knockedOut: true }),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  const archer = unit("archer");
  equal(archer.knockedOut, false);
  ok(archer.hp > 0);
  ok(log.includes(`cleric revives archer with ${archer.hp} HP.`));
});

test("a heal costs whatever the settings price it at, and without the AP there's nothing to heal", async () => {
  let { game } = await board(CLINIC, {
    actionCosts: { Move: 1, Attack: 1, Heal: 2 },
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(game.game.ap, 3);

  ({ game } = await board(CLINIC, {
    actionCosts: { Move: 1, Attack: 1, Heal: 6 },
  }));
  game.handleTileClick(2, 2);
  deepEqual(game.healTargets, []);
});

// --- the ninja's swap -------------------------------------------------------

const DOJO = [
  placed("ninja", 0, 0),
  placed("knight", 5, 4),
  placed("orc", 6, 4, 1),
];
const SMOKE_ART = {
  "NinjaSmoke_Top.png": { w: 40, h: 40 },
  "NinjaSmoke_Bottom.png": { w: 40, h: 40 },
};

test("a ninja can swap with an ally anywhere on the board, but not with an enemy", async () => {
  const { game, unit } = await board(DOJO);
  game.handleTileClick(0, 0);
  deepEqual(game.allyAbilityTargets, [unit("knight")]);
});

test("swapping trades the two units' tiles for 1 AP and ends the ninja's go; undo trades them back", async () => {
  const { game, log, unit } = await board(DOJO);
  game.handleTileClick(0, 0);
  game.handleTileClick(5, 4);
  deepEqual(at(unit("ninja")), [5, 4]);
  deepEqual(at(unit("knight")), [0, 0]);
  equal(game.game.ap, 4);
  ok(log.includes("ninja swaps places with knight. AP: 4"));
  equal(game.selectedUnit, null);

  game.undo();
  deepEqual(at(unit("ninja")), [0, 0]);
  deepEqual(at(unit("knight")), [5, 4]);
});

test("the swap plays out: the ninja vanishes in smoke, the ally blinks over, and each lands on its new tile", async () => {
  const { game, frames, unit, advance } = await board(
    DOJO,
    {},
    {},
    [],
    SMOKE_ART,
  );
  const ninja = unit("ninja");
  const knight = unit("knight");
  const smokeAt = (frame: RenderState) =>
    frame.smokePuffs.map((p) => `${p.layer} ${p.x},${p.y}`).sort();
  game.handleTileClick(0, 0);
  game.handleTileClick(5, 4);

  // Both still drawn where they were, though the rules have moved them.
  let frame = frames.at(-1)!;
  deepEqual(frame.visualPositions.get(ninja.id), { x: 0, y: 0 });
  deepEqual(frame.visualPositions.get(knight.id), { x: 5, y: 4 });
  equal(frame.unitOpacity.get(ninja.id), 1);
  deepEqual(smokeAt(frame), []);

  // Each moment is checked 10ms after it, clear of rounding at its edge.
  frame = advance(530); // the impact, at 0.52s: smoke where the ninja stands
  deepEqual(smokeAt(frame), ["back 0,0", "front 0,0"]);
  frame = advance(50); // 0.58s: it's vanishing, with its sound
  ok(heard(VANISH_SOUND));
  equal(heard(REAPPEAR_SOUND), false);
  ok(frame.unitOpacity.get(ninja.id)! < 1);
  frame = advance(110); // 0.69s
  equal(frame.unitOpacity.get(ninja.id), 0, "gone");
  advance(200); // 0.89s
  ok(heard(REAPPEAR_SOUND));

  frame = advance(190); // 1.08s: the ninja has landed, the knight blinked off
  equal(frame.visualPositions.has(ninja.id), false, "drawn on its new tile");
  equal(frame.unitOpacity.has(ninja.id), false);
  equal(frame.unitOpacity.get(knight.id), 0);
  deepEqual(smokeAt(frame), ["back 0,0", "back 5,4", "front 0,0", "front 5,4"]);

  frame = advance(100); // 1.18s: the knight has landed
  equal(frame.visualPositions.has(knight.id), false);
  equal(frame.unitOpacity.has(knight.id), false);
});

test("a swap costs whatever the settings price it at, and without the AP there's no one to swap with", async () => {
  let { game } = await board(DOJO, {
    actionCosts: { Move: 1, Attack: 1, Heal: 1, AllyAbility: 2 },
  });
  game.handleTileClick(0, 0);
  game.handleTileClick(5, 4);
  equal(game.game.ap, 3);

  ({ game } = await board(DOJO, {
    actionCosts: { Move: 1, Attack: 1, Heal: 1, AllyAbility: 6 },
  }));
  game.handleTileClick(0, 0);
  deepEqual(game.allyAbilityTargets, []);
});

// --- Teleporter squares ---------------------------------------------------------

/** Teleporter squares at these tiles. */
const teleporterSquares = (...tiles: [number, number][]) =>
  tiles.map(([x, y]) => ({ type: "teleporter", x, y }));

test("a unit on a Teleporter square teleports to any other: it fades out, reappears there with its Deploy clip, and Teleport01 goes off on both squares at once", async () => {
  const { game, log, unit, clip, advance } = await board(
    [placed("knight", 1, 1), placed("orc", 8, 4, 1)],
    {},
    { premiumTiles: teleporterSquares([1, 1], [7, 3]) },
    [],
    PUPPET_ART,
    ["knight"],
  );
  const knight = unit("knight");
  game.handleTileClick(1, 1);
  ok(game.moveRange.has("7,3"), "however far");
  game.handleTileClick(7, 3);
  deepEqual(at(knight), [7, 3]);
  equal(game.game.ap, 4);
  ok(log.includes("knight teleports to (7,3). AP: 4"));
  await new Promise((resolve) => setImmediate(resolve));

  let frame = advance(0);
  deepEqual(
    frame.castEffects.map((e) => [e.x, e.y, e.layer, e.offsetUnits]),
    [
      // 12 points below each square's centre, 2 units a point.
      [1, 1, "front", { x: 0, y: 24 }],
      [7, 3, "front", { x: 0, y: 24 }],
    ],
  );
  deepEqual(frame.visualPositions.get(knight.id), { x: 1, y: 1 });
  equal(frame.unitOpacity.get(knight.id), 1);
  frame = advance(250); // fading out from 0.2s
  near(frame.unitOpacity.get(knight.id)!, 0.5);
  frame = advance(51); // 0.301s: gone, and still on the square it left
  equal(frame.unitOpacity.get(knight.id), 0);
  deepEqual(frame.visualPositions.get(knight.id), { x: 1, y: 1 });
  equal(clip(knight), "IdleFull", "no walk, and nothing yet on arrival");
  frame = advance(9); // 0.31s: there, since 0.303s
  equal(frame.visualPositions.has(knight.id), false);
  equal(frame.unitOpacity.has(knight.id), false);
  equal(clip(knight), "Deploy");
});

test("a move between two Teleporter squares teleports however near they are; a step off one walks", async () => {
  const { game, unit, clips } = await board(
    [placed("knight", 1, 1), placed("archer", 4, 4), placed("orc", 8, 4, 1)],
    {},
    { premiumTiles: teleporterSquares([1, 1], [2, 1], [4, 4]) },
    [],
    PUPPET_ART,
    ["knight", "archer"],
  );
  game.handleTileClick(1, 1);
  game.handleTileClick(2, 1);
  equal(clips(unit("knight")).includes("Move"), false);
  game.handleTileClick(4, 4);
  game.handleTileClick(4, 3);
  deepEqual(clips(unit("archer")).slice(-1), ["Move"]);
});

test("a teleport stomps a body on the far square at once, as it sets off", async () => {
  const { game, unit, clip, advance } = await board(
    [
      placed("knight", 1, 1),
      placed("target", 7, 3, 1, { knockedOut: true }),
      placed("orc", 8, 4, 1),
    ],
    {},
    { premiumTiles: teleporterSquares([1, 1], [7, 3]) },
    [],
    PUPPET_ART,
    ["target"],
  );
  const body = unit("target");
  game.handleTileClick(1, 1);
  game.handleTileClick(7, 3);
  advance(10);
  equal(clip(body), "Death");
});

test("a teleport's move is over once its Deploy clip is, and 0.4s more", async () => {
  const { game, outcomes, advance } = await board(
    [placed("knight", 1, 1), placed("orc", 8, 4, 1)],
    { actionPointsPerTurn: 1 },
    {
      premiumTiles: teleporterSquares([1, 1], [7, 3]),
      script: LOSE_ON_NO_AP,
    },
    [],
    PUPPET_ART,
    ["knight"],
  );
  game.handleTileClick(1, 1);
  game.handleTileClick(7, 3);
  equal(game.game.gameOver, "defeat", "lost as far as the rules go");
  // 0.303s to get there, its 0.4s Deploy, then 0.4s.
  advance(1095);
  deepEqual(outcomes, [], "still finishing");
  advance(20);
  deepEqual(outcomes, ["defeat"]);
});

test("Teleport01 loads with the board only when it has a Teleporter square", async () => {
  const loads = async (
    premiumTiles: { type: string; x: number; y: number }[],
  ) => {
    const fetched = recordFetches();
    await board(STANDARD, {}, { premiumTiles });
    return fetched.some((url) => url.endsWith("/Effects/Teleport01.Puppet"));
  };
  equal(await loads(teleporterSquares([0, 0])), true);
  equal(await loads([{ type: "Power", x: 0, y: 0 }]), false);
});

// --- knockback --------------------------------------------------------------

test("a knockback pushes the defender a tile away from the attacker, and says so", async () => {
  const { game, log, unit } = await board([
    placed("brute", 2, 2),
    placed("orc", 3, 2, 1),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(at(unit("orc")), [4, 2]);
  ok(log.includes("orc is knocked to (4,2)."));
});

test("with art, a knocked-back unit waits on its old tile for the hit, then slides over 0.1s, easing in and out", async () => {
  const { game, frames, unit, advance } = await artBoard(
    [placed("brute", 2, 2), placed("orc", 3, 2, 1)],
    ["brute", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const x = (frame: RenderState) => frame.visualPositions.get(orc.id)!.x;
  equal(x(frames.at(-1)!), 3, "held on its old tile until the hit lands");
  equal(x(advance(500)), 3, "the hit lands");
  equal(
    x(advance(25)),
    3.125,
    "a quarter of the way in time, an eighth in distance",
  );
  equal(x(advance(75)), 4, "there");
  equal(advance(600).visualPositions.has(orc.id), false, "settled on its tile");
});

test("an arcing knockback hops its unit over, evenly, and spins it once about itself - backwards toward a smaller x", async () => {
  const { game, unit, advance } = await artBoard(
    [placed("slinger", 4, 2), placed("orc", 3, 2, 1)],
    ["slinger", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(4, 2);
  game.handleTileClick(3, 2);
  equal(advance(450).unitHops.has(orc.id), false, "not before the hit");
  advance(50); // the hit lands
  // A quarter of the way in time is a quarter of the way across, 90 up
  // (120 x 4 x 0.25 x 0.75) and a quarter turn anticlockwise.
  let frame = advance(150);
  equal(frame.visualPositions.get(orc.id)!.x, 2.75);
  deepEqual(frame.unitHops.get(orc.id), { lift: 90, spin: -Math.PI / 2 });
  frame = advance(150);
  deepEqual(frame.unitHops.get(orc.id), { lift: 120, spin: -Math.PI }, "top");
  equal(advance(2000).unitHops.has(orc.id), false, "landed");
});

test("an arcing knockback toward a larger x spins clockwise", async () => {
  const { game, unit, advance } = await artBoard(
    [placed("slinger", 2, 2), placed("orc", 3, 2, 1)],
    ["slinger", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(500);
  equal(advance(300).unitHops.get(orc.id)!.spin, Math.PI);
});

test("a plain knockback, or an arcing one landed in several hits, slides without a hop", async () => {
  for (const attacker of ["brute", "twinslinger"]) {
    const { game, unit, frames, advance } = await artBoard(
      [placed(attacker, 2, 2), placed("orc", 3, 2, 1)],
      [attacker, "orc"],
    );
    const orc = unit("orc");
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
    for (let ms = 0; ms < 2000; ms += 50) {
      equal(advance(50).unitHops.has(orc.id), false, attacker);
    }
    equal(frames.at(-1)!.visualPositions.has(orc.id), false, "it got there");
    equal(orc.x, 4);
  }
});

test("an arcing knockback takes 0.6s to land", async () => {
  const { game, unit, advance } = await artBoard(
    [placed("slinger", 2, 2), placed("orc", 3, 2, 1)],
    ["slinger", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(500);
  equal(advance(300).visualPositions.get(orc.id)!.x, 3.5, "halfway at 0.3s");
});

test("a knockback that knocks the unit out carries it to its new tile as it falls, always in 0.1s", async () => {
  // Even the slinger's arcing shove lands in 0.1s on a falling unit.
  const { game, unit, clip, advance } = await artBoard(
    [placed("slinger", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    ["slinger", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(500);
  equal(clip(orc), "KnockedOut");
  // The knockout's slow motion runs the first 0.08s of it over 0.8s.
  const frame = advance(500);
  equal(frame.visualPositions.get(orc.id)!.x, 3.5);
  equal(frame.unitHops.has(orc.id), false, "a fall doesn't hop");
  advance(300);
  equal(advance(20).visualPositions.get(orc.id)!.x, 4);
});

/** The harpooner two tiles left of `target`, both with art, the harpoon and the numbers too. */
function harpoonBoard(target: string, healthFraction = 1) {
  return board(
    [placed("harpooner", 0, 2), placed(target, 2, 2, 1, { healthFraction })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...PROJECTILE_ART, ...FLYOUT_ART },
    ["harpooner", target],
  );
}

test("a harpoon flies at the throw and hits as it lands, its number and bar 0.12s on, but the pull waits for the yank on the rope", async () => {
  const { game, unit, clip, advance } = await harpoonBoard("orc");
  const orc = unit("orc");
  const damage = damageOf(game, unit("harpooner"), orc);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  const x = (frame: RenderState) => frame.visualPositions.get(orc.id)!.x;

  // Thrown at the swing's 0.5s at the orc where it stands - not the tile
  // the pull will leave it on - two tiles at ten a second.
  const [harpoon] = advance(600).projectiles;
  deepEqual(harpoon!.to, { x: 2, y: 2 });
  equal(harpoon!.fraction, 0.5, "in the air");
  let frame = advance(100);
  deepEqual(frame.projectiles, [], "landed at 0.7s");
  // The number floats up 0.12s after the harpoon lands, and the bar
  // drops with it...
  frame = advance(120);
  equal(frame.flyouts[0]!.text, String(damage));
  ok(frame.healthBarOpacity.has(orc.id));
  // ...but the orc holds its ground, looking unhurt, until she yanks at
  // 1.0s.
  frame = advance(170);
  equal(x(frame), 2, "not pulled yet");
  equal(frame.displayHp.get(orc.id), 1000 - damage, "the bar went first");
  equal(clip(orc), "IdleFull", "standing as before the hit");
  frame = advance(10);
  equal(clip(orc), "Damaged", "the yank");
  frame = advance(25);
  equal(x(frame), 1.875, "on its way");
  equal(x(advance(75)), 1, "pulled in next to her");
});

test("a harpoon that knocks its target out drags the body in as it falls, with the yank", async () => {
  const { game, unit, clip, clips, advance } = await harpoonBoard("orc", 0.2);
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  // The slow motion goes off the spear landing at 0.7s, not the yank, so
  // 0.8s of it are over by the time the body is pulled.
  advance(700);
  advance(800);
  advance(210);
  equal(orc.knockedOut, true, "out since the hit");
  ok(!clips(orc).includes("KnockedOut"), "still standing until the yank");
  advance(10);
  equal(clip(orc), "KnockedOut");
  equal(advance(50).visualPositions.get(orc.id)!.x, 1.5);
  equal(advance(50).visualPositions.get(orc.id)!.x, 1);
});

test("a harpooned unit that dies when knocked out starts fading with the yank, not the hit", async () => {
  const { game, frames, unit, advance } = await harpoonBoard("skeleton", 0.2);
  const skeleton = unit("skeleton");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  advance(700); // the spear lands...
  advance(800); // ...and slows the board for 0.8s
  advance(210);
  equal(frames.at(-1)!.unitOpacity.get(skeleton.id), undefined, "solid");
  advance(10);
  ok(frames.at(-1)!.units.includes(skeleton), "still drawn");
  ok(advance(200).unitOpacity.get(skeleton.id)! < 1, "fading");
});

// --- projectiles ------------------------------------------------------------

/** A ranged `shooter` two tiles left of an orc, with the shots' art. */
function range(shooter: string, gap = 2) {
  return board(
    [placed(shooter, 0, 2), placed("orc", gap, 2, 1)],
    {},
    {},
    [],
    PROJECTILE_ART,
  );
}
const srcOf = (image: unknown) => (image as HTMLImageElement).src;

test("a ranged attack flies its shot to the target, and the hit lands as it arrives", async () => {
  const { game, frames, unit, advance } = await range("archer");
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  // Two tiles at ten tiles a second: 0.2s.
  let frame = frames.at(-1)!;
  const [shot] = frame.projectiles;
  deepEqual(
    [shot!.from, shot!.to],
    [
      { x: 0, y: 2 },
      { x: 2, y: 2 },
    ],
  );
  equal(shot!.fraction, 0);
  equal(shot!.orient, "direction");
  ok(srcOf(shot!.image).endsWith("/test/arrow-hd.png"));
  equal(frame.healthBarOpacity.has(orc.id), false);

  frame = advance(100);
  equal(frame.projectiles[0]!.fraction, 0.5);
  equal(frame.healthBarOpacity.has(orc.id), false, "still in the air");

  frame = advance(100);
  deepEqual(frame.projectiles, [], "arrived");
  equal(frame.healthBarOpacity.has(orc.id), false, "its bar waits");
  equal(advance(119).healthBarOpacity.has(orc.id), false);
  ok(advance(1).healthBarOpacity.has(orc.id), "hit, its bar 0.12s on");
});

test("a shot bursts its impact effect on the target when it lands", async () => {
  const { game, frames, advance } = await range("archer");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(frames.at(-1)!.castEffects, []);
  advance(210); // landed...
  // ...and its burst, added just after that frame, shows from the next.
  await new Promise((resolve) => setImmediate(resolve));
  const [burst] = advance(10).castEffects;
  deepEqual([burst!.x, burst!.y], [2, 2]);
  // Where the shot lands, 8 points (16 units) above the target's tile
  // centre, its art hung its CornerOffset (-50, 0) back from there.
  deepEqual(burst!.offsetUnits, { x: 50, y: -16 });
});

test("a slow shot is sped up so it never takes more than half a second", async () => {
  const { game, unit, advance } = await range("slowpoke");
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(advance(250).projectiles[0]!.fraction, 0.5);
  equal(advance(369).healthBarOpacity.has(orc.id), false);
  ok(
    advance(1).healthBarOpacity.has(orc.id),
    "lands at 0.5s, not 2s: its bar 0.12s on",
  );
});

test("a shot's debuff shows its aura as the shot lands, its record's time - not as it's loosed", async () => {
  const { game, unit, advance } = await board(
    [placed("slowhexer", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    { ...PROJECTILE_ART, ...PUPPET_ART, ...AURA_ART },
    ["orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(buffNames(orc), ["hexed"]);
  const layers = (frame: RenderState) =>
    aurasOn(frame, orc).map(([zOrder]) => zOrder);
  deepEqual(layers(advance(499)), [], "the shot's half second in the air");
  deepEqual(layers(advance(1)), [-1]);
});

test("a shot that breaks a link takes the ally's ubercharge aura off as it lands on the linker, the ally's record's time - not as it's loosed", async () => {
  const { game, unit, advance } = await board(
    [
      placed("slowhexer", 0, 2),
      placed("linker", 2, 2, 1),
      placed("orc", 3, 2, 1),
    ],
    {},
    {},
    [],
    { ...PROJECTILE_ART, ...PUPPET_ART, ...AURA_ART },
    ["orc"],
  );
  const linker = unit("linker");
  const orc = unit("orc");
  linker.linkedTo = orc.id;
  attachBuff(orc, UBER, linker.id);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(linker.linkedTo, null);
  deepEqual(buffNames(orc), []);
  // The orc's ubercharge alpha every 50ms: still on through the shot's
  // half second in the air (the old timing faded it from the click, at the
  // shooter's own record's time), then fading from the hit, gone 0.5s on.
  const alphas = Array.from({ length: 20 }, () => {
    const a = advance(50).auraPoses.get(orc.id);
    return a ? Math.round(a[0]!.pose[0]!.alpha * 10) / 10 : null;
  });
  deepEqual(alphas, [
    ...Array<number>(10).fill(1),
    0.9,
    0.8,
    0.7,
    0.6,
    0.5,
    0.4,
    0.3,
    0.2,
    0.1,
    null,
  ]);
});

test("a tumbling lob arcs a tile high and spins, landing in the time its arc sets, not its distance", async () => {
  // Three tiles away, but an Arc + Spin shot is timed as twice its one-tile
  // arc: two tiles, so 0.2s.
  const { game, unit, advance } = await range("lobber", 3);
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(3, 2);
  const [shot] = advance(100).projectiles;
  equal(shot!.fraction, 0.5);
  equal(shot!.liftUnits, 60, "at the top of its arc");
  equal(shot!.orient, "spin");
  equal(shot!.spinAngle, 0.1 * 2 * 2 * Math.PI, "two turns a second");
  equal(advance(219).healthBarOpacity.has(orc.id), false);
  ok(
    advance(1).healthBarOpacity.has(orc.id),
    "landed at 0.2s, its bar 0.12s on",
  );
});

test("a thrown weapon flies as its puppet's picture, and as the upgraded one once a weapon is equipped", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("grenadier", 0, 2), placed("orc", 2, 2, 1)],
    {},
    { hand: ["sword"] },
    [],
    PROJECTILE_ART,
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  ok(
    srcOf(frames.at(-1)!.projectiles[0]!.image).endsWith(
      "/proj/grenade-hd.png",
    ),
  );
  advance(300); // landed
  game.undo();

  game.handleHandClick(0);
  game.handleTileClick(0, 2); // the sword, on the grenadier
  equal(unit("grenadier").buffs.length, 1);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  ok(
    srcOf(frames.at(-1)!.projectiles[0]!.image).endsWith(
      "/proj/grenadeUp-hd.png",
    ),
  );
});

test("a thrown weapon keeps its plain picture, equipped or not, when its upgraded one has no art", async () => {
  const { game, frames } = await board(
    [placed("grenadier", 0, 2), placed("orc", 2, 2, 1)],
    {},
    { hand: ["sword"] },
    [],
    { "proj/grenade.png": { w: 12, h: 12 } },
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 2); // the sword, on the grenadier
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  ok(
    srcOf(frames.at(-1)!.projectiles[0]!.image).endsWith(
      "/proj/grenade-hd.png",
    ),
  );
});

test("a shot with nothing to draw it isn't drawn, not even as another's picture, and its hit lands at once", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("dud", 0, 2), placed("archer", 0, 4), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    PROJECTILE_ART,
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(frames.at(-1)!.projectiles, []);
  equal(advance(119).healthBarOpacity.has(unit("orc").id), false);
  ok(advance(1).healthBarOpacity.has(unit("orc").id), "its bar 0.12s on");
});

test("a thrown puppet with no sound of its own still flies", async () => {
  const { game, frames } = await board(
    [placed("rocker", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    PROJECTILE_ART,
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  ok(
    srcOf(frames.at(-1)!.projectiles[0]!.image).endsWith(
      "/proj/grenade-hd.png",
    ),
  );
});

test("a thrown weapon's own sound plays on its puppet's cue", async () => {
  const { game, advance } = await board(
    [placed("grenadier", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    PROJECTILE_ART,
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(heard("sound/Test_Fuse.mp3"), false);
  advance(60);
  ok(heard("sound/Test_Fuse.mp3"), "0.05s in");
});

test("with no art to fly, there's no shot and the hit lands at once", async () => {
  const { game, frames, unit, advance } = await board([
    placed("archer", 0, 2),
    placed("orc", 2, 2, 1),
  ]);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(frames.at(-1)!.projectiles, []);
  equal(advance(119).healthBarOpacity.has(unit("orc").id), false);
  ok(advance(1).healthBarOpacity.has(unit("orc").id), "its bar 0.12s on");
});

// --- undo and effects still playing -----------------------------------------

test("undo takes away a shot still in the air, and it never bursts on the target", async () => {
  const { game, frames, advance } = await range("archer");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(advance(100).projectiles.length, 1, "halfway there");
  game.undo();
  deepEqual(frames.at(-1)!.projectiles, []);
  advance(200);
  await new Promise((resolve) => setImmediate(resolve));
  deepEqual(advance(10).castEffects, [], "no burst where it would have landed");
});

test("undo takes away an impact burst still playing", async () => {
  const { game, frames, advance } = await range("archer");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  advance(210);
  await new Promise((resolve) => setImmediate(resolve));
  equal(advance(10).castEffects.length, 1);
  game.undo();
  deepEqual(frames.at(-1)!.castEffects, []);
});

test("undo takes away a launch flash still showing", async () => {
  const { game, frames } = await range("archer");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(frames.at(-1)!.effectFlashes.length, 1, "the bow's flash");
  game.undo();
  deepEqual(frames.at(-1)!.effectFlashes, []);
});

// --- chain lightning --------------------------------------------------------

/** A wizard two tiles from an orc, with a second orc right behind it. */
const STORM = [
  placed("wizard", 0, 2),
  placed("orc", 2, 2, 1),
  placed("orc", 3, 2, 1),
];
const CHAIN_ART = {
  "test/burst.png": { w: 20, h: 20 },
  "test/bolt1.png": { w: 64, h: 16 },
  "test/bolt2.png": { w: 64, h: 16 },
};

test("a chain attack jumps from its target to the next enemy in reach, each hit landing 0.15s after the one before", async () => {
  const { game, frames, advance } = await board(STORM);
  const [first, second] = game.game.units.filter((u) => u.typeName === "orc");
  const hits = resolveAttack(game.game, game.game.units[0]!.id, first!.id).hits;
  deepEqual(
    hits.map((h) => h.unitId),
    [first!.id, second!.id],
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  equal(first!.hp, 1000 - hits[0]!.damage);
  equal(second!.hp, 1000 - hits[1]!.damage);
  ok(hits[1]!.damage < hits[0]!.damage, "weaker down the chain");

  let frame = advance(120);
  ok(frame.healthBarOpacity.has(first!.id), "its bar, with its number");
  equal(frame.healthBarOpacity.has(second!.id), false);
  frame = advance(160);
  ok(frame.healthBarOpacity.has(second!.id), "the second hop has landed");
  // No bolt art here, so nothing is drawn - the hits still land in turn.
  deepEqual(frame.chainBolts, []);
  deepEqual(frame.effectFlashes, []);
});

test("its bolt flickers across each hop as it goes, a burst flashing on each unit it reaches", async () => {
  const { game, advance } = await board(STORM, {}, {}, [], CHAIN_ART);
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  const hop = (b: { from: { x: number }; to: { x: number } }) =>
    `${b.from.x}->${b.to.x}`;

  // Just after the cast: the first hop's first flicker, and a burst on the
  // orc it hit.
  let frame = advance(10);
  deepEqual(frame.chainBolts.map(hop), ["0->2"]);
  equal(frame.chainBolts[0]!.thickness, 1);
  ok(srcOf(frame.chainBolts[0]!.image).endsWith("/test/bolt1-hd.png"));
  deepEqual(
    frame.effectFlashes.map((f) => f.at.x),
    [2],
  );

  // 0.16s: the first hop's last flicker - flipped, and lingering - with the
  // second hop's first, thinner, bolt; a burst on each orc.
  frame = advance(150);
  deepEqual(frame.chainBolts.map(hop).sort(), ["0->2", "2->3"]);
  const [lingering, next] = [...frame.chainBolts].sort(
    (a, b) => a.from.x - b.from.x,
  );
  equal(lingering!.flipped, true);
  equal(next!.thickness, 0.8);
  deepEqual(frame.effectFlashes.map((f) => f.at.x).sort(), [2, 3]);

  frame = advance(800);
  deepEqual(frame.chainBolts, [], "all faded");
  deepEqual(frame.effectFlashes, []);
});

test("a chain that forks draws both bolts off its target, and both hits land together", async () => {
  // Shields are Down!'s layout: two dwarves diagonally beside the paladin.
  const { game, frames, advance } = await board(
    [
      placed("windblade", 3, 2),
      placed("orc", 5, 2, 1),
      placed("orc", 6, 3, 1),
      placed("orc", 6, 1, 1),
    ],
    {},
    {},
    [],
    CHAIN_ART,
  );
  const [target, below, above] = game.game.units.filter(
    (u) => u.typeName === "orc",
  );
  game.handleTileClick(3, 2);
  game.handleTileClick(5, 2);
  type At = { x: number; y: number };
  const hop = (b: { from: At; to: At }) =>
    `${b.from.x},${b.from.y}->${b.to.x},${b.to.y}`;

  let frame = advance(10);
  deepEqual(frame.chainBolts.map(hop), ["3,2->5,2"]);
  frame = advance(150); // 0.16s: one hop in
  deepEqual(frame.chainBolts.map(hop).sort(), [
    "3,2->5,2",
    "5,2->6,1",
    "5,2->6,3",
  ]);
  // The forks' hits land in the same frame, a hop after the target's.
  const landed = (u: { id: number }) =>
    frames.at(-1)!.healthBarOpacity.has(u.id);
  let ms = 160;
  while (!landed(below!) && ms < 2000) {
    ms += 10;
    advance(10);
  }
  ok(landed(above!), "the second fork with the first");
  ok(landed(target!));
  ok(ms < 160 + 150, "not a hop later still");
});

test("a chain heal stands a fallen ally back up on the way, and says so", async () => {
  const { game, log, advance } = await board(
    [
      placed("shaman", 0, 2),
      placed("archer", 1, 2, 0, { healthFraction: 0.5 }),
      placed("knight", 2, 2, 0, { knockedOut: true }),
    ],
    {},
    {},
    [],
    CHAIN_ART,
  );
  const [shaman, archer, knight] = game.game.units;
  const hits = resolveHeal(game.game, shaman!.id, archer!.id).hits;
  deepEqual(
    hits.map((h) => [h.unitId, h.revived]),
    [
      [archer!.id, false],
      [knight!.id, true],
    ],
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(1, 2);
  advance(2000);
  equal(knight!.knockedOut, false);
  equal(knight!.hp, hits[1]!.hpAfter);
  ok(
    log.includes(
      `The heal chains on to revive knight with ${hits[1]!.hpAfter} HP.`,
    ),
  );
});

test("a chain heal reaches the next hurt ally too, all of it at once, and says who it chained to", async () => {
  const { game, log, advance } = await board(
    [
      placed("shaman", 0, 2),
      placed("archer", 1, 2, 0, { healthFraction: 0.5 }),
      placed("knight", 2, 2, 0, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    CHAIN_ART,
  );
  const [shaman, archer, knight] = game.game.units;
  const hits = resolveHeal(game.game, shaman!.id, archer!.id).hits;
  deepEqual(
    hits.map((h) => h.unitId),
    [archer!.id, knight!.id],
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(1, 2);
  equal(archer!.hp, hits[0]!.hpAfter);
  equal(knight!.hp, hits[1]!.hpAfter);
  ok(log.includes(`The heal chains to knight for ${hits[1]!.amount}.`));
  // Both hops' bolts at once - a heal's chain isn't staggered.
  deepEqual(
    advance(10)
      .chainBolts.map((b) => `${b.from.x}->${b.to.x}`)
      .sort(),
    ["0->1", "1->2"],
  );
});

test("a chain attack that leeches heals its attacker as its first strike lands", async () => {
  const { game, unit, advance } = await board([
    placed("stormleech", 0, 2, 0, { healthFraction: 0.5 }),
    placed("orc", 2, 2, 1),
    placed("orc", 3, 2, 1),
  ]);
  const caster = unit("stormleech");
  const { events } = resolveAttack(game.game, caster.id, unit("orc").id);
  ok(events.some((e) => e.type === "heal" && e.unitId === caster.id));
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  ok(
    advance(100).displayHp.get(caster.id)! > 500,
    "filling before the second strike, at 0.15s",
  );
});

// --- the door ---------------------------------------------------------------

/** A point inside the door's drop box: it stands on the canvas's bottom edge, at its left. */
const DOOR_POINT: [number, number] = [43, 718];
/** Which of the door's three pictures is up: "closed", "open" or "lit". */
const doorLook = (frame: RenderState) =>
  /door\/(\w+)-hd\.png$/.exec(srcOf(frame.door!.pose[0]!.image))?.[1];

test("the door stands shut by the rack, its banner counting the tiles left in the chest", async () => {
  const { game, frames } = await board(
    STANDARD,
    {},
    { hand: SEVEN },
    [],
    DOOR_ART,
  );
  let frame = frames.at(-1)!;
  equal(doorLook(frame), "closed");
  equal(frame.door!.deckCount, 1);
  game.swapHandTile(0);
  equal(frames.at(-1)!.door!.deckCount, 2);
});

test("a tile held over the door lights it up, and it goes out when the tile is carried away", async () => {
  const { game, frames } = await board(
    STANDARD,
    {},
    { hand: SEVEN },
    [],
    DOOR_ART,
  );
  game.beginHandDrag(0, 500, 300);
  game.updateHandDrag(...DOOR_POINT);
  equal(doorLook(frames.at(-1)!), "lit");
  game.updateHandDrag(500, 300);
  equal(doorLook(frames.at(-1)!), "closed");
});

test("dropping a dragged tile on the door swaps it into the chest", async () => {
  const { game } = await board(STANDARD, {}, { hand: SEVEN }, [], DOOR_ART);
  game.beginHandDrag(0, 500, 300);
  game.endHandDrag(...DOOR_POINT, true);
  equal(game.rack[0], null);
  deepEqual(game.chest, ["armor", "sword"]);
  equal(game.game.ap, 4);
  ok(heard("sound/UI_Game_Chest_Tap.mp3"));
});

test("ending the turn swings the door open, with its creak, and it shuts again after", async () => {
  const { game, frames, advance } = await board(
    STANDARD,
    {},
    { hand: SEVEN },
    [],
    DOOR_ART,
  );
  game.swapHandTile(0);
  game.endTurn();
  equal(doorLook(frames.at(-1)!), "open");
  equal(heard("sound/Test_DoorOpen.mp3"), false);
  advance(110);
  ok(heard("sound/Test_DoorOpen.mp3"));
  equal(doorLook(advance(900)), "closed", "its 1s clip is over");
});

test("a puzzle that hides the tile chest has no door, so a tile can't be dropped into it", async () => {
  const { game, frames } = await board(
    STANDARD,
    {},
    {
      hand: SEVEN,
      script: {
        onStart: [
          { tag: "hideUI", attrs: { name: "TileChest" }, text: "", body: [] },
        ],
      },
    },
    [],
    DOOR_ART,
  );
  equal(frames.at(-1)!.door, null);
  game.beginHandDrag(0, 500, 300);
  game.endHandDrag(...DOOR_POINT, true);
  equal(game.rack[0], "sword", "back on the rack");
  deepEqual(game.chest, ["armor"]);
});

// --- premium squares and auras ---------------------------------------------

/**
 * Each aura a unit is showing, as [draw order, how far below its tile's
 * centre it hangs]. On a test unit, whose box's bottom edge is 60 below
 * (half its 120 height), with corner-less aura puppets: the power ring is
 * [1000, 60], knocked out [1, 30] (OffsetY 15 points up), Weaken [-1, 0].
 */
const aurasOn = (frame: RenderState, u: { id: number }) =>
  (frame.auraPoses.get(u.id) ?? []).map((a) => [a.zOrder, a.at.y]);
const POWER_RING = [1000, 60];
const KO_RING = [1, 30];
const CHIME = "sound/Test_Chime.mp3";

test("a premium square shows its overlay art", async () => {
  const square = { type: "Power", x: 4, y: 2 };
  let { frames } = await board(
    STANDARD,
    {},
    { premiumTiles: [square] },
    [],
    PREMIUM_ART,
  );
  let frame = frames.at(-1)!;
  deepEqual(frame.premiumTiles, [square]);
  ok(
    srcOf(frame.premiumTileImages.get("power")).endsWith(
      "/PremiumTile_Power-hd.png",
    ),
  );

  ({ frames } = await board(STANDARD, {}, { premiumTiles: [square] }));
  equal(
    frames.at(-1)!.premiumTileImages.has("power"),
    false,
    "no art, no overlay",
  );
});

test("a unit already standing on a premium square wears its ring low at its feet, with no fanfare", async () => {
  const { frames, unit, advance } = await board(
    [placed("knight", 4, 2)],
    {},
    { premiumTiles: [{ type: "Power", x: 4, y: 2 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  deepEqual(aurasOn(frames.at(-1)!, unit("knight")), [POWER_RING]);
  advance(100); // past where its entrance would chime
  equal(heard(CHIME), false);
});

test("walking onto a premium square puts the ring on as the unit arrives, with its chime", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 2)],
    {},
    { premiumTiles: [{ type: "Power", x: 2, y: 0 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 0); // two tiles: 0.6s
  deepEqual(aurasOn(advance(300), knight), [], "not while still walking");
  deepEqual(aurasOn(advance(310), knight), [POWER_RING], "there");
  equal(heard(CHIME), false);
  advance(60);
  ok(heard(CHIME), "its entrance chimes 0.05s in");
});

test("after its entrance, a premium ring falls into step with one that was already there", async () => {
  const { game, advance } = await board(
    [placed("knight", 2, 2), placed("knight", 4, 2)],
    {},
    {
      premiumTiles: [
        { type: "Power", x: 2, y: 0 },
        { type: "Power", x: 4, y: 2 },
      ],
    },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const [walker, stander] = game.game.units;
  /** How opaque each knight's ring is drawn `ms` from now. */
  const ringsAfter = (ms: number) => {
    const frame = advance(ms);
    return [walker!, stander!].map(
      (u) => frame.auraPoses.get(u.id)![0]!.pose[0]!.alpha,
    );
  };
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 0); // two tiles: 0.6s
  advance(610); // there: its 1s entrance starts
  const [entering, resting] = ringsAfter(990);
  equal(entering, 1, "still entering");
  ok(resting! < 1);
  const [walkerRing, standerRing] = ringsAfter(20);
  ok(standerRing! < 1);
  near(walkerRing!, standerRing!);
});

test("walking off a premium square takes the ring away", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 0)],
    {},
    { premiumTiles: [{ type: "Power", x: 2, y: 0 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  game.handleTileClick(2, 0);
  game.handleTileClick(2, 2);
  deepEqual(aurasOn(advance(610), knight), []);
});

test("a knocked-out unit keeps a premium square's ring until the hit lands, then shows the knocked-out ring as it falls", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    {},
    { premiumTiles: [{ type: "Power", x: 3, y: 2 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight", "orc"],
  );
  const orc = unit("orc");
  deepEqual(aurasOn(frames.at(-1)!, orc), [POWER_RING]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(
    aurasOn(frames.at(-1)!, orc),
    [POWER_RING],
    "down in the rules, not yet on screen",
  );
  deepEqual(aurasOn(advance(499), orc), [POWER_RING], "still standing there");
  deepEqual(aurasOn(advance(1), orc), [KO_RING], "the hit lands: it falls");
});

test("a unit knocked onto a premium square gets its ring, and the chime, as the hit lands", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("brute", 2, 2), placed("orc", 3, 2, 1)],
    {},
    { premiumTiles: [{ type: "Power", x: 4, y: 2 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["brute", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(at(orc), [4, 2], "on the square in the rules");
  deepEqual(aurasOn(frames.at(-1)!, orc), [], "not on screen yet");
  deepEqual(aurasOn(advance(499), orc), []);
  equal(heard(CHIME), false);
  deepEqual(aurasOn(advance(1), orc), [POWER_RING], "the hit: it slides on");
  advance(60);
  ok(heard(CHIME), "its entrance chimes 0.05s in");
});

test("a unit knocked off a premium square keeps its ring until the hit lands", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("brute", 2, 2), placed("orc", 3, 2, 1)],
    {},
    { premiumTiles: [{ type: "Power", x: 3, y: 2 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["brute", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(aurasOn(frames.at(-1)!, orc), [POWER_RING]);
  deepEqual(aurasOn(advance(499), orc), [POWER_RING]);
  deepEqual(aurasOn(advance(1), orc), [], "knocked off it");
});

test("a harpooned unit changes ring as the harpoon hits, before the yank pulls it across", async () => {
  // Off the Power square at 2,2 and onto the one at 1,2: the harpoon lands
  // at 0.7s, the yank comes at 1.0s.
  const { game, unit, advance } = await board(
    [placed("harpooner", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {
      premiumTiles: [
        { type: "Power", x: 2, y: 2 },
        { type: "Power", x: 1, y: 2 },
      ],
    },
    [],
    { ...PUPPET_ART, ...PROJECTILE_ART, ...AURA_ART },
    ["harpooner", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  advance(699);
  equal(heard(CHIME), false, "the old square's ring, no entrance yet");
  advance(1);
  const frame = advance(60);
  deepEqual(aurasOn(frame, orc), [POWER_RING]);
  ok(heard(CHIME), "the new square's entrance, from the hit");
  equal(frame.visualPositions.get(orc.id)!.x, 2, "still waiting on the yank");
});

/** A buff with an aura that the wearer's next power-using action spends - a scroll's kind. */
const SPENT_FOCUS = {
  spec: { ...buff("focus"), aura: "Weaken", consume: "onPowerAction" as const },
};

test("an attacker's aura for a buff its attack spends stays until the clip's last Attack tag, its record's time", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1)],
    {},
    // A scroll in hand loads the Weaken aura's art with the board.
    { hand: ["scroll"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  knight.buffs = [{ ...SPENT_FOCUS, sourceUnitId: knight.id }];
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(knight.buffs, [], "spent at once in the rules");
  deepEqual(aurasOn(advance(1), knight), [[-1, 0]], "still showing");
  deepEqual(aurasOn(advance(498), knight), [[-1, 0]]);
  deepEqual(aurasOn(advance(1), knight), [[-1, 0]], "fading from here");
  deepEqual(aurasOn(advance(499), knight), [[-1, 0]]);
  deepEqual(aurasOn(advance(1), knight), [], "gone 0.5s after the Attack tag");
});

test("a healer's aura for a buff its heal spends stays until the clip's first Attack tag; what the heal equips shows at once", async () => {
  const { game, unit, advance } = await board(
    [
      placed("linker", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 7, 2, 1),
    ],
    {},
    // A scroll in hand loads the Weaken aura's art with the board.
    { hand: ["scroll"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["linker"],
  );
  const linker = unit("linker");
  linker.buffs = [{ ...SPENT_FOCUS, sourceUnitId: linker.id }];
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  deepEqual(linker.buffs, []);
  // Its box is its own puppet's, so only the aura's layer is checked.
  const layers = (frame: RenderState) =>
    aurasOn(frame, linker).map(([zOrder]) => zOrder);
  deepEqual(layers(advance(1)), [-1]);
  deepEqual(layers(advance(298)), [-1]);
  deepEqual(layers(advance(1)), [-1], "0.3s: link/Ability's Attack tag");
  deepEqual(layers(advance(499)), [-1], "fading");
  deepEqual(layers(advance(1)), [], "gone 0.5s after it");
});

test("a shield moved to another ally shatters off the old one the moment the new one comes in, not as the heal lands", async () => {
  const { game, unit, advance } = await board(
    [
      placed("shieldwright", 2, 2),
      placed("knight", 2, 3, 0, { healthFraction: 0.5 }),
      placed("recruit", 2, 1, 0, { healthFraction: 0.5 }),
      placed("orc", 7, 2, 1),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["shieldwright", "knight", "recruit"],
  );
  const shields = (target: Unit, ms: number) =>
    (advance(ms).auraPoses.get(target.id) ?? [])
      .filter((a) => a.zOrder === 800)
      .map((a) => a.pose[0]!.alpha);
  const knight = unit("knight");
  const recruit = unit("recruit");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  deepEqual(buffNames(knight), ["shield"]);
  advance(3000);
  equal(timesHeard(SHATTER), 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  deepEqual(buffNames(knight), []);
  deepEqual(buffNames(recruit), ["shield"]);
  // Both on the first frame: the new one's Play (0.25), the old one's
  // Death (0.75) with its shatter - not at the healer's 0.3s Attack tag.
  deepEqual(shields(recruit, 1), [0.25]);
  deepEqual(shields(knight, 0), [0.75]);
  equal(timesHeard(SHATTER), 1);
  deepEqual(shields(knight, 520), []);
});

test("a move's stomp shows the enraged side's Bloodrage auras once the walk is over", async () => {
  const { game, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("berserker", 3, 2, 1, { knockedOut: true }),
      placed("berserker", 6, 2, 1),
    ],
    {},
    // A scroll in hand loads the Weaken aura's art with the board.
    { hand: ["scroll"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["berserker"],
  );
  const standing = game.game.units.find(
    (u) => u.typeName === "berserker" && !u.knockedOut,
  )!;
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(standing.buffs.length, 1, "enraged at once in the rules");
  deepEqual(aurasOn(advance(1), standing), []);
  deepEqual(aurasOn(advance(298), standing), []);
  deepEqual(aurasOn(advance(1), standing), [[-1, 0]], "a tile's 0.3s walk");
});

test("a sandvich takes its wearer two squares further on its next move, which uses it up: gone at once, its aura fading once it's there", async () => {
  const { game, log, unit, advance } = await board(
    [placed("knight", 2, 2)],
    {},
    { hand: ["sandvich"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual(buffNames(knight), ["sandvich"]);
  advance(1000); // the equip is over
  game.handleTileClick(2, 2);
  ok(game.moveRange.has("6,2"), "its 2 and the sandvich's 2");
  ok(!game.moveRange.has("7,2"));
  game.handleTileClick(6, 2);
  deepEqual([knight.x, knight.y], [6, 2]);
  deepEqual(buffNames(knight), [], "used up by the move");
  ok(log.includes("knight's sandvich wears off."));
  // Four tiles' walk, 1.2s, then its 0.5s fade.
  const alpha = (ms: number) =>
    advance(ms).auraPoses.get(knight.id)![0]!.pose[0]!.alpha;
  const stopped = alpha(1);
  ok(stopped > 0);
  equal(alpha(1198), stopped, "held through the walk");
  equal(alpha(1), stopped, "there: fading from just there");
  near(alpha(250), stopped / 2);
  deepEqual(aurasOn(advance(250), knight), [], "gone");
  game.handleTileClick(6, 2);
  ok(!game.moveRange.has("2,2"), "back to its own 2");
  ok(game.moveRange.has("4,2"));
});

test("a buff with an aura shows it on the unit wearing it, drawn behind it", async () => {
  const { game, frames, unit } = await board(
    STANDARD,
    {},
    { hand: ["scroll"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual(aurasOn(frames.at(-1)!, unit("knight")), [[-1, 0]]);
});

test("a preplaced item's aura shows from the first frame, though no tile of it is in the rack", async () => {
  const { frames, unit } = await board(
    [placed("knight", 2, 2, 0, { equip: ["scroll"] })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  deepEqual(aurasOn(frames[0]!, unit("knight")), [[-1, 0]]);
});

test("a paladin wears her own aura's ring under her while she stands - not her allies, not once she's down", async () => {
  const { game, frames } = await board(
    [
      placed("paladin", 2, 2),
      placed("knight", 3, 2),
      placed("paladin", 5, 2, 0, { knockedOut: true }),
      placed("paladin", 7, 2, 1),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["paladin", "knight"],
  );
  const [standing, beside, down, enemy] = game.game.units;
  const frame = frames.at(-1)!;
  // At her box's bottom edge, 60 below her tile's centre, and the ring's
  // own art 5 left of and 15 below that.
  deepEqual(aurasOn(frame, standing!), [[-10, 75]]);
  deepEqual(frame.auraPoses.get(standing!.id)![0]!.at, { x: -5, y: 75 });
  deepEqual(aurasOn(frame, beside!), [], "the ring is hers alone");
  deepEqual(aurasOn(frame, down!), [KO_RING]);
  // Facing left, the ring turns with her.
  deepEqual(frame.auraPoses.get(enemy!.id)![0]!.at, { x: 5, y: 75 });
});

test("a Shardbound unit glows while another of its side resonates beside it, and its glow waits for whoever is still on the way", async () => {
  const { game, frames, advance } = await board(
    [
      placed("shard", 2, 2),
      placed("shard", 3, 3),
      placed("shard", 7, 2),
      placed("shard", 6, 2, 1),
      placed("shard", 3, 2, 0, { knockedOut: true }),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["shard"],
  );
  const [left, corner, alone, enemy, down] = game.game.units;
  const glow = [[-11, 75]];
  const frame = frames.at(-1)!;
  deepEqual(aurasOn(frame, left!), glow);
  deepEqual(aurasOn(frame, corner!), glow);
  deepEqual(aurasOn(frame, alone!), [], "only an enemy beside it");
  deepEqual(aurasOn(frame, enemy!), []);
  deepEqual(aurasOn(frame, down!), [KO_RING]);
  // The corner one walks two squares off: both glow until it's there.
  game.handleTileClick(3, 3);
  game.handleTileClick(5, 3);
  deepEqual([corner!.x, corner!.y], [5, 3]);
  // Its walk takes 0.6s, and a glow 0.5s to fade once it's going.
  const glowing = (ms: number) => {
    const { auraPoses } = advance(ms);
    return [left, corner].map((u) => auraPoses.get(u!.id)?.length ?? 0);
  };
  deepEqual(glowing(550), [1, 1]);
  glowing(100); // there, and the frame after sees it
  glowing(1);
  deepEqual(glowing(550), [0, 0]);
});

test("a unit whose art didn't load shows no auras: there's no box to hang them from", async () => {
  const { frames, unit } = await board(
    [placed("knight", 4, 2)],
    {},
    { premiumTiles: [{ type: "Power", x: 4, y: 2 }] },
    [],
    AURA_ART,
  );
  deepEqual(aurasOn(frames.at(-1)!, unit("knight")), []);
});

// --- the crystal debuff ------------------------------------------------------

/** What `crystal`'s debuff shows in `frame`: [draw order, height, picture] for the puppet behind it, then the one in front - nothing while it's hidden. */
const debuffOn = (frame: RenderState, crystal: { id: number }) =>
  (frame.auraPoses.get(crystal.id) ?? [])
    .filter((a) => Math.abs(a.zOrder) === 10)
    .map((a) => [a.zOrder, a.at.y, lookOf(a.pose)]);
/** Both puppets on `look`'s picture: behind the crystal and over it, at its box's bottom edge - 0.22 of its 120 height below its tile's centre. */
const lit = (look: string) => [
  [-10, 0.22 * 120, `back${look}`],
  [10, 0.22 * 120, `front${look}`],
];
const ASSAULT_SQUARES = [
  { type: "VictoryDamageAdd", x: 4, y: 0 },
  { type: "VictoryDamageAdd", x: 4, y: 4 },
];
/** A board with Assault Boost squares at 4,0 and 4,4 and `preplace` on it, every unit in `puppets` drawn. */
const assaultBoard = (
  preplace: PreplacedUnit[],
  puzzleOver: Partial<PuzzleData> = {},
  puppets = ["knight", "crystal"],
  art = {},
) =>
  board(
    preplace,
    {},
    { premiumTiles: ASSAULT_SQUARES, ...puzzleOver },
    [],
    { ...CRYSTAL_ART, ...DEBUFF_ART, ...art },
    puppets,
  );
/** Two knights of yours, ready to walk onto the squares from 2,0 and 4,2; your crystal at 1,2 and the enemy's at 7,2. */
const ASSAULT = [
  placed("knight", 2, 0),
  placed("knight", 4, 2),
  placed("crystal", 1, 2),
  placed("crystal", 7, 2, 1),
];

test("a unit walking onto an Assault Boost square lights the enemy crystal halfway there: Play, then Idle over and over, behind and in front", async () => {
  const { game, advance } = await assaultBoard(ASSAULT);
  const [, , ours, theirs] = game.game.units;
  deepEqual(debuffOn(advance(0), theirs!), [], "dark to start with");
  game.handleTileClick(2, 0);
  game.handleTileClick(4, 0); // two tiles: 0.6s
  deepEqual(debuffOn(advance(290), theirs!), []);
  deepEqual(debuffOn(advance(20), theirs!), lit("Play"), "0.3s: halfway");
  deepEqual(debuffOn(advance(310), theirs!), lit("PlayLate"));
  deepEqual(debuffOn(advance(230), theirs!), lit("Idle"), "0.85s");
  deepEqual(debuffOn(advance(550), theirs!), lit("IdleLate"));
  deepEqual(debuffOn(advance(450), theirs!), lit("Idle"), "round again");
  deepEqual(debuffOn(advance(0), ours!), [], "your own crystal stays dark");
});

test("a second unit on a square plays the second level, Play2 then Idle2; stepping off brings it down with Death2, and the last one off with Death", async () => {
  const { game, advance } = await assaultBoard(ASSAULT);
  const theirs = game.game.units[3]!;
  game.handleTileClick(2, 0);
  game.handleTileClick(4, 0);
  advance(1500);
  game.handleTileClick(4, 2);
  game.handleTileClick(4, 4); // 0.6s: the change at 0.3s
  deepEqual(debuffOn(advance(310), theirs), lit("Play2"));
  deepEqual(debuffOn(advance(340), theirs), lit("Play2Late"));
  deepEqual(debuffOn(advance(300), theirs), lit("Idle2"), "0.95s");
  advance(1000);
  game.handleTileClick(4, 4); // picked up again after its move
  game.handleTileClick(4, 3); // one tile back: 0.3s, the change at 0.15s
  deepEqual(debuffOn(advance(160), theirs), lit("Death2"));
  deepEqual(debuffOn(advance(160), theirs), lit("Death2Late"));
  deepEqual(debuffOn(advance(180), theirs), lit("Idle"), "0.5s");
  advance(1000);
  game.handleTileClick(4, 0);
  game.handleTileClick(3, 0);
  deepEqual(debuffOn(advance(160), theirs), lit("Death"));
  deepEqual(debuffOn(advance(240), theirs), lit("DeathLate"));
  deepEqual(debuffOn(advance(200), theirs), [], "burnt out at 0.55s");
});

test("an action that leaves the count as it was changes nothing: the loop runs on", async () => {
  const { game, advance } = await assaultBoard([
    placed("knight", 4, 0),
    placed("knight", 4, 2),
    placed("knight", 2, 2),
    placed("crystal", 7, 2, 1),
  ]);
  const theirs = game.game.units[3]!;
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1); // nowhere near a square
  deepEqual(debuffOn(advance(600), theirs), lit("IdleLate"), "level 1");
  game.handleTileClick(4, 2);
  game.handleTileClick(4, 4); // Play2 from 0.9s, Idle2 from 1.5s
  deepEqual(debuffOn(advance(1500), theirs), lit("Idle2Late"));
  game.handleTileClick(2, 1);
  game.handleTileClick(2, 2);
  deepEqual(debuffOn(advance(300), theirs), lit("Idle2Late"), "level 2");
});

test("while a change waits, the effect stops where it was; a change made before it starts takes its place", async () => {
  const held = await assaultBoard(ASSAULT);
  let theirs = held.game.game.units[3]!;
  held.game.handleTileClick(2, 0);
  held.game.handleTileClick(4, 0);
  // Play from 0.3s, then Idle from 0.8s: 0.85s into it here.
  held.advance(1650);
  held.game.handleTileClick(4, 2);
  held.game.handleTileClick(4, 4);
  deepEqual(
    debuffOn(held.advance(200), theirs),
    lit("IdleLate"),
    "still on the second half - running, Idle would have come round",
  );
  deepEqual(debuffOn(held.advance(110), theirs), lit("Play2"));

  const replaced = await assaultBoard(ASSAULT);
  theirs = replaced.game.game.units[3]!;
  replaced.game.handleTileClick(2, 0);
  replaced.game.handleTileClick(4, 0); // level 1 at 0.3s...
  replaced.advance(100);
  replaced.game.handleTileClick(4, 2);
  replaced.game.handleTileClick(4, 4); // ...level 2 at 0.4s
  deepEqual(debuffOn(replaced.advance(250), theirs), [], "no Play at 0.3s");
  deepEqual(debuffOn(replaced.advance(60), theirs), lit("Play2"));
});

test("a unit already on a square as the board starts has the crystal lit from the first frame, with no entrance; undo and reset snap it back the same way", async () => {
  const { game, frames, advance } = await assaultBoard([
    placed("knight", 4, 0),
    placed("knight", 4, 2),
    placed("crystal", 7, 2, 1),
  ]);
  const theirs = game.game.units[2]!;
  deepEqual(debuffOn(frames.at(-1)!, theirs), lit("Idle"));
  game.handleTileClick(4, 0);
  game.handleTileClick(3, 0);
  advance(1000);
  deepEqual(debuffOn(advance(0), theirs), [], "walked off: out");
  game.undo();
  deepEqual(debuffOn(advance(10), theirs), lit("Idle"), "back, no Play");
  game.handleTileClick(4, 2);
  game.handleTileClick(4, 4);
  deepEqual(debuffOn(advance(1000), theirs), lit("Idle2"));
  game.resetTurn();
  deepEqual(debuffOn(advance(10), theirs), lit("Idle"), "no Death2");
});

test("a third unit on a square keeps the second level's look; three on them as the board starts show nothing", async () => {
  const squares = [
    ...ASSAULT_SQUARES,
    { type: "VictoryDamageAdd", x: 5, y: 0 },
  ];
  const third = await assaultBoard(
    [
      placed("knight", 4, 0),
      placed("knight", 4, 4),
      placed("knight", 5, 2),
      placed("crystal", 7, 2, 1),
    ],
    { premiumTiles: squares },
  );
  const theirs = third.game.game.units[3]!;
  deepEqual(debuffOn(third.frames.at(-1)!, theirs), lit("Idle2"));
  third.game.handleTileClick(5, 2);
  third.game.handleTileClick(5, 0);
  deepEqual(debuffOn(third.advance(400), theirs), lit("Idle2"));
  deepEqual(debuffOn(third.advance(200), theirs), lit("Idle2Late"));

  const three = await assaultBoard(
    [
      placed("knight", 4, 0),
      placed("knight", 4, 4),
      placed("knight", 5, 0),
      placed("crystal", 7, 2, 1),
    ],
    { premiumTiles: squares },
  );
  deepEqual(debuffOn(three.frames.at(-1)!, three.game.game.units[3]!), []);
});

test("knocking out the unit on the square takes it down at the attacker's last Attack tag", async () => {
  // The orc on the square lights your crystal. The volley hits at 0.1s
  // and 0.9s.
  const { game, frames, advance } = await assaultBoard(
    [
      placed("volley", 3, 0),
      placed("orc", 4, 0, 1, { healthFraction: 0.1 }),
      placed("crystal", 1, 2),
    ],
    {},
    ["volley", "crystal"],
  );
  const ours = game.game.units[2]!;
  deepEqual(debuffOn(frames.at(-1)!, ours), lit("Idle"));
  game.handleTileClick(3, 0);
  game.handleTileClick(4, 0);
  ok(game.game.units[1]!.knockedOut);
  deepEqual(debuffOn(advance(890), ours), lit("Idle"), "held where it was");
  deepEqual(debuffOn(advance(20), ours), lit("Death"), "the last tag's 0.9s");
  advance(1000); // the knockout's slow motion
  deepEqual(debuffOn(advance(1000), ours), []);
});

test("a crystal knocked out burns out as the shot breaks it, not as it's loosed", async () => {
  // Your knight on the square lights theirs; your archer finishes it.
  const { game, frames, advance } = await assaultBoard(
    [
      placed("knight", 4, 0),
      placed("archer", 5, 2),
      placed("crystal", 7, 2, 1, { healthFraction: 0.1 }),
    ],
    {},
    ["archer", "crystal"],
    PROJECTILE_ART,
  );
  const theirs = game.game.units[2]!;
  deepEqual(debuffOn(frames.at(-1)!, theirs), lit("Idle"));
  game.handleTileClick(5, 2);
  game.handleTileClick(7, 2); // looses at 0.5s, two tiles at ten a second
  ok(theirs.knockedOut);
  deepEqual(debuffOn(advance(600), theirs), lit("Idle"), "the arrow's flying");
  deepEqual(debuffOn(advance(110), theirs), lit("Death"), "it lands: 0.7s");
  advance(1000); // the knockout's slow motion
  deepEqual(debuffOn(advance(1000), theirs), []);
});

test("a deploy onto a square lights it at once", async () => {
  const { game, advance } = await assaultBoard([placed("crystal", 7, 2, 1)], {
    hand: ["knight"],
    deployZone: [{ x: 4, y: 0, player: 0 }],
  });
  game.handleHandClick(0);
  game.handleTileClick(4, 0);
  deepEqual(debuffOn(advance(10), game.game.units[0]!), lit("Play"));
});

test("a revive on a square lights it as the heal lands, at the healer's first Attack tag", async () => {
  const { game, advance } = await assaultBoard(
    [
      placed("sorcerer", 2, 0),
      placed("knight", 4, 0, 0, { knockedOut: true }),
      placed("crystal", 7, 2, 1),
    ],
    {},
    ["sorcerer", "crystal"],
  );
  const theirs = game.game.units[2]!;
  game.handleTileClick(2, 0);
  game.handleTileClick(4, 0);
  ok(!game.game.units[1]!.knockedOut);
  deepEqual(debuffOn(advance(290), theirs), []);
  deepEqual(debuffOn(advance(20), theirs), lit("Play"), "its Ability's 0.3s");
});

test("a potion standing a unit up on a square lights it 0.25s after", async () => {
  const { game, advance } = await assaultBoard(
    [
      placed("knight", 4, 0, 0, { knockedOut: true }),
      placed("crystal", 7, 2, 1),
    ],
    { hand: ["potion"] },
  );
  const theirs = game.game.units[1]!;
  game.handleHandClick(0);
  game.handleTileClick(4, 0);
  deepEqual(debuffOn(advance(240), theirs), []);
  deepEqual(debuffOn(advance(20), theirs), lit("Play"));
});

test("a spell knocking out the unit on a square takes it down 0.7s after the cast", async () => {
  const { game, frames, advance } = await assaultBoard(
    [placed("orc", 4, 0, 1, { healthFraction: 0.1 }), placed("crystal", 1, 2)],
    { hand: ["inferno"] },
  );
  const ours = game.game.units[1]!;
  deepEqual(debuffOn(frames.at(-1)!, ours), lit("Idle"));
  game.handleHandClick(0);
  game.handleTileClick(4, 0);
  ok(game.game.units[0]!.knockedOut);
  deepEqual(debuffOn(advance(690), ours), lit("Idle"));
  deepEqual(debuffOn(advance(20), ours), lit("Death"));
});

test("the crystal debuff's art is only loaded for a board with both a crystal and an Assault Boost square", async () => {
  const debuffFetches = (urls: string[]) =>
    urls.filter((url) =>
      /\/Effects\/CrystalDebuff(Front)?01\.Puppet$/.test(url),
    ).length;
  let fetched = recordFetches();
  await assaultBoard(ASSAULT);
  equal(debuffFetches(fetched), 2, "both puppets");
  fetched = recordFetches();
  await assaultBoard(ASSAULT, {
    premiumTiles: [{ type: "Power", x: 4, y: 0 }],
  });
  equal(debuffFetches(fetched), 0, "no Assault Boost square");
  fetched = recordFetches();
  await assaultBoard([placed("knight", 2, 0)]);
  equal(debuffFetches(fetched), 0, "no crystal");
});

test("a crystal with no art of its own shows no debuff", async () => {
  const { game, advance } = await assaultBoard(ASSAULT, {}, ["knight"]);
  game.handleTileClick(2, 0);
  game.handleTileClick(4, 0);
  deepEqual(debuffOn(advance(1000), game.game.units[3]!), []);
});

test("a debuff loop with no length holds its opening frame", async () => {
  // Its Idle a single keyframe, so its "...Late" picture, at 0.5s, is past
  // the end.
  const ours = globalThis.fetch;
  globalThis.fetch = ((input: unknown) =>
    String(input).endsWith("/debuff/Idle.PuppetAnim")
      ? Promise.resolve(new Response(STILL_CLIP))
      : ours(input as RequestInfo)) as typeof fetch;
  restore.push(() => {
    globalThis.fetch = ours;
  });
  const { game, advance } = await assaultBoard([
    placed("knight", 4, 0),
    placed("crystal", 7, 2, 1),
  ]);
  deepEqual(debuffOn(advance(700), game.game.units[1]!), lit("Idle"));
});

test("debuff art that won't load is warned about, and the board plays on without it", async () => {
  breakFetch((url) => url.endsWith("/Effects/CrystalDebuff01.Puppet"));
  const { game, advance } = await assaultBoard(ASSAULT);
  ok(warned("Failed to load the crystal debuff art"));
  game.handleTileClick(2, 0);
  game.handleTileClick(4, 0);
  deepEqual(debuffOn(advance(1000), game.game.units[3]!), []);
  equal(game.game.units[0]!.x, 4);
});

// --- the hint arrow ----------------------------------------------------------

const ARROW_ART = { "TutorialArrow01.png": { w: 128, h: 128 } };
/** A board whose script shows an arrow with these attributes as it starts. */
const arrowBoard = (
  attrs: Record<string, string>,
  art: Record<string, { w: number; h: number }> = ARROW_ART,
) =>
  board(
    STANDARD,
    {},
    { script: { onStart: [node("showArrow", attrs)] } },
    [],
    art,
  );

test("a script's arrow can point at a board square, the way it says", async () => {
  const { frames, advance } = await arrowBoard({
    grid: "GameBoard",
    slotX: "3",
    slotY: "1",
    orientation: "Left",
  });
  const arrow = frames.at(-1)!.arrow!;
  deepEqual(arrow.target, { kind: "tile", x: 3, y: 1 });
  equal(arrow.orientation, "Left");
  ok(srcOf(arrow.image).endsWith("/TutorialArrow01-hd.png"));
  const later = advance(250).arrow!;
  equal(later.animMs - arrow.animMs, 250, "it bobs on the board's clock");
});

test("an arrow can point at the reset wheel or at a rack slot", async () => {
  let { frames } = await arrowBoard({ uiElement: "ResetButton" });
  deepEqual(frames.at(-1)!.arrow!.target, { kind: "apWheel" });
  ({ frames } = await arrowBoard({ grid: "TileRack", slotX: "2" }));
  deepEqual(frames.at(-1)!.arrow!.target, { kind: "handSlot", slot: 2 });
});

test("a square with no row given is on the bottom row", async () => {
  const { frames } = await arrowBoard({ grid: "GameBoard", slotX: "5" });
  deepEqual(frames.at(-1)!.arrow!.target, { kind: "tile", x: 5, y: 0 });
});

test("an arrow at something the board doesn't have, or with no art to draw, isn't shown", async () => {
  let { frames } = await arrowBoard({ uiElement: "SubmitButton" });
  equal(frames.at(-1)!.arrow, null);
  ({ frames } = await arrowBoard({ grid: "GameBoard" }));
  equal(frames.at(-1)!.arrow, null, "a square with no column");
  ({ frames } = await arrowBoard({ grid: "GameBoard", slotX: "3" }, {}));
  equal(frames.at(-1)!.arrow, null, "no art");
});

test("the arrow goes when the script hides it - here, once the player has made a move", async () => {
  const { game, frames } = await board(
    STANDARD,
    {},
    {
      script: {
        onStart: [
          node("showArrow", { grid: "GameBoard", slotX: "1", slotY: "1" }),
          node("setSection", { name: "main" }),
        ],
        sections: {
          main: [
            node("untilTag", { tagName: "Moved" }, [
              node("onAPRemaining", { count: "4" }, [node("hideArrow")]),
            ]),
          ],
        },
      },
    },
    [],
    ARROW_ART,
  );
  ok(frames.at(-1)!.arrow);
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  equal(frames.at(-1)!.arrow, null);
});

// --- the buttons along the top ------------------------------------------------

const HUD_ART = Object.fromEntries(
  ["Back", "Settings", "Help", "Chat"].flatMap((name) => [
    [`UI_${name}Button.png`, { w: 136, h: 150 }],
    [`UI_${name}Button_Pressed.png`, { w: 136, h: 150 }],
  ]),
);
/** The top buttons a frame shows, each with its art's file. */
const topButtons = (frame: RenderState) =>
  frame.hudButtons.map(
    ({ button, image }) => `${button}: ${srcOf(image).split("/").at(-1)}`,
  );

test("a board has Back, Settings, Help and Chat, each showing its pressed art only while it's held", async () => {
  const { game, frames, advance } = await board(STANDARD, {}, {}, [], HUD_ART);
  const plain = [
    "back: UI_BackButton-hd.png",
    "settings: UI_SettingsButton-hd.png",
    "help: UI_HelpButton-hd.png",
    "chat: UI_ChatButton-hd.png",
  ];
  deepEqual(topButtons(frames.at(-1)!), plain);
  for (const [i, button] of (
    ["back", "settings", "help", "chat"] as const
  ).entries()) {
    game.setHudButtonPressed(button);
    deepEqual(
      topButtons(advance(0)),
      plain.map((look, j) =>
        i === j ? look.replace("-hd", "_Pressed-hd") : look,
      ),
    );
    game.setHudButtonPressed(null);
    deepEqual(topButtons(advance(0)), plain);
  }
});

test("a challenge has no Chat, and has Settings even where its script hides it", async () => {
  const { frames } = await board(
    STANDARD,
    {},
    { script: { onStart: [node("hideUI", { name: "SettingsButton" })] } },
    [],
    HUD_ART,
    [],
    { challenge: true },
  );
  deepEqual(
    frames.at(-1)!.hudButtons.map((b) => b.button),
    ["back", "settings", "help"],
  );
});

test("with no pressed art a held button keeps its normal look, and one with no art isn't there", async () => {
  let { game, advance } = await board(STANDARD, {}, {}, [], {
    "UI_BackButton.png": { w: 136, h: 150 },
  });
  game.setHudButtonPressed("back");
  deepEqual(topButtons(advance(0)), ["back: UI_BackButton-hd.png"]);

  ({ game, advance } = await board());
  deepEqual(advance(0).hudButtons, []);
});

// --- Submit, on an online game's board ----------------------------------------

const SUBMIT_ART = {
  "UI_SubmitButton.png": { w: 256, h: 180 },
  "UI_SubmitButton_Pressed.png": { w: 256, h: 180 },
  "UI_SubmitButtonDis.png": { w: 256, h: 180 },
  "UI_SubmitButtonOverlay.png": { w: 256, h: 180 },
};

/** A board with Submit and its art, and Submit's look each frame. */
async function submitBoard(
  art: Record<string, { w: number; h: number }> = SUBMIT_ART,
) {
  const b = await board(STANDARD, {}, {}, [], art, [], { submit: "ready" });
  const look = (frame: RenderState) => {
    const button = frame.submitButton!;
    return {
      image: srcOf(button.image).split("/").at(-1),
      overlay: button.overlay && {
        image: srcOf(button.overlay.image).split("/").at(-1),
        alpha: button.overlay.alpha,
      },
    };
  };
  return { ...b, look };
}

/** Next Game's art, plain and held, with Submit's. */
const NEXT_GAME_ART = {
  ...SUBMIT_ART,
  "UI/NextGameButton.png": { w: 142, h: 100 },
  "UI/NextGameButton_Pressed.png": { w: 142, h: 100 },
};
/** What Next Game shows in `frame`: its art's file, and its words. */
const nextGameLook = (frame: RenderState) =>
  frame.nextGameButton && {
    image: srcOf(frame.nextGameButton.image).split("/").at(-1),
    label: frame.nextGameButton.label,
  };

test("Next Game: on the opponent's turn it stands in Submit's place - plain, held - with its words; taken away, the greyed Submit's back", async () => {
  const { game, advance } = await board(
    STANDARD,
    {},
    {},
    [],
    NEXT_GAME_ART,
    [],
    {
      submit: "waiting",
    },
  );
  equal(game.nextGameShown, false);
  equal(advance(0).nextGameButton, null);
  game.setNextGame(true);
  equal(game.nextGameShown, true);
  let frame = advance(0);
  deepEqual(nextGameLook(frame), {
    image: "NextGameButton-hd.png",
    label: "[Next\nGame]",
  });
  equal(frame.submitButton, null, "in Submit's place");
  game.setNextGamePressed(true);
  equal(nextGameLook(advance(0))!.image, "NextGameButton_Pressed-hd.png");
  game.setNextGamePressed(false);
  equal(nextGameLook(advance(0))!.image, "NextGameButton-hd.png");
  game.setNextGame(false);
  frame = advance(0);
  equal(frame.nextGameButton, null);
  ok(srcOf(frame.submitButton!.image).endsWith("/UI_SubmitButtonDis-hd.png"));
});

test("Next Game: never on the player's own turn, nor while a turn plays back - and with no art, there's no button", async () => {
  const mine = await board(STANDARD, {}, {}, [], NEXT_GAME_ART, [], {
    submit: "ready",
  });
  mine.game.setNextGame(true);
  equal(mine.game.nextGameShown, false);
  equal(mine.advance(0).nextGameButton, null);
  ok(mine.advance(0).submitButton, "Submit, as ever");
  // Sent: now it shows.
  mine.game.endTurnToSend();
  mine.game.turnSent({ rack: [null, null, null, null, null, null], deck: [] });
  ok(mine.advance(0).nextGameButton);

  const turn = await homeTurn(twoWalks);
  const replay = await board(STANDARD, {}, {}, [], NEXT_GAME_ART, [], {
    submit: "waiting",
    player: 1,
  });
  replay.game.setNextGame(true);
  replay.game.prepareReplay(turn);
  equal(replay.advance(0).nextGameButton, null);

  const bare = await board(STANDARD, {}, {}, [], SUBMIT_ART, [], {
    submit: "waiting",
  });
  bare.game.setNextGame(true);
  equal(bare.advance(0).nextGameButton, null);
  ok(warned('Submit-button art not found: "UI/NextGameButton.png"'));

  // No held art: held, it stays as it is.
  const unheld = await board(
    STANDARD,
    {},
    {},
    [],
    { ...SUBMIT_ART, "UI/NextGameButton.png": { w: 142, h: 100 } },
    [],
    { submit: "waiting" },
  );
  unheld.game.setNextGame(true);
  unheld.game.setNextGamePressed(true);
  equal(nextGameLook(unheld.advance(0))!.image, "NextGameButton-hd.png");
});

/** Rematch's art, plain and held, and its glow, with Submit's. */
const REMATCH_ART = {
  ...SUBMIT_ART,
  "UI/RematchButton.png": { w: 142, h: 50 },
  "UI/RematchButton_Pressed.png": { w: 142, h: 50 },
  "RematchButton01Overlay.png": { w: 256, h: 90 },
};
/** What Rematch shows in `frame`: its art's file, its word, and its glow. */
const rematchLook = (frame: RenderState) =>
  frame.rematchButton && {
    image: srcOf(frame.rematchButton.image).split("/").at(-1),
    label: frame.rematchButton.label,
    glow: frame.rematchButton.overlay && {
      image: srcOf(frame.rematchButton.overlay.image).split("/").at(-1),
      alpha: frame.rematchButton.overlay.alpha,
    },
  };

test("Rematch: on an online board once it shows the game's over - plain, held - with its word, over Submit, its glow timed from when it came up", async () => {
  const { game, advance } = await board(STANDARD, {}, {}, [], REMATCH_ART, [], {
    submit: "waiting",
  });
  equal(game.rematchShown, false);
  equal(advance(0).rematchButton, null);
  advance(5000);
  game.endMatch("defeat");
  equal(game.rematchShown, true);
  let frame = advance(0);
  deepEqual(rematchLook(frame), {
    image: "RematchButton-hd.png",
    label: "[Rematch]",
    glow: { image: "RematchButton01Overlay-hd.png", alpha: 0 },
  });
  ok(frame.submitButton, "Submit's still there, under it");
  equal(rematchLook(advance(3500))!.glow!.alpha, rematchGlowAlpha(3500));
  game.setRematchPressed(true);
  equal(rematchLook(advance(0))!.image, "RematchButton_Pressed-hd.png");
  game.setRematchPressed(false);
  frame = advance(1300);
  equal(rematchLook(frame)!.image, "RematchButton-hd.png");
  equal(rematchLook(frame)!.glow!.alpha, rematchGlowAlpha(4800));
});

test("Rematch: never on a challenge's board, nor before the game's over, nor while its last turn plays back - its glow starting once that's done; with no art there's no button, and without its held art or glow it goes without", async () => {
  const challenge = await board(STANDARD, {}, {}, [], REMATCH_ART);
  challenge.game.endMatch("victory");
  equal(challenge.game.rematchShown, false);
  equal(challenge.advance(0).rematchButton, null);

  const mine = await board(STANDARD, {}, {}, [], REMATCH_ART, [], {
    submit: "ready",
  });
  equal(mine.advance(0).rematchButton, null);
  // The winning turn sent: its answer ends the match.
  mine.game.endTurnToSend();
  mine.game.turnSent({ rack: [null, null, null, null, null, null], deck: [] });
  equal(mine.game.rematchShown, false);
  mine.game.endMatch("victory");
  ok(rematchLook(mine.advance(0)));

  const turn = await homeTurn(twoWalks);
  const replay = await board(STANDARD, {}, {}, [], REMATCH_ART, [], {
    submit: "waiting",
    player: 1,
  });
  replay.game.prepareReplay(turn);
  replay.game.endMatch("defeat");
  equal(replay.game.rematchShown, false);
  equal(replay.advance(0).rematchButton, null);
  replay.advance(2000);
  replay.game.skipReplay();
  equal(replay.game.rematchShown, true);
  equal(rematchLook(replay.advance(0))!.glow!.alpha, 0);
  equal(rematchLook(replay.advance(3500))!.glow!.alpha, rematchGlowAlpha(3500));

  const bare = await board(STANDARD, {}, {}, [], SUBMIT_ART, [], {
    submit: "waiting",
  });
  bare.game.endMatch("defeat");
  equal(bare.advance(0).rematchButton, null);
  ok(warned('Submit-button art not found: "UI/RematchButton.png"'));
  ok(warned('Submit-button art not found: "RematchButton01Overlay.png"'));

  const plain = await board(
    STANDARD,
    {},
    {},
    [],
    { ...SUBMIT_ART, "UI/RematchButton.png": { w: 142, h: 50 } },
    [],
    { submit: "waiting" },
  );
  plain.game.endMatch("victory");
  plain.game.setRematchPressed(true);
  deepEqual(rematchLook(plain.advance(0)), {
    image: "RematchButton-hd.png",
    label: "[Rematch]",
    glow: null,
  });
});

test("Submit: on the player's turn, greyed until the turn's done something - then ready, held while pressed - greyed again once it's all undone, and once the turn's sent; a board without it has none", async () => {
  const { game, frames, advance, look } = await submitBoard();
  equal(game.submitState, "ready");
  equal(game.submitEnabled, false);
  equal(look(frames.at(-1)!).image, "UI_SubmitButtonDis-hd.png");
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  equal(game.submitEnabled, true);
  deepEqual(look(advance(0)), {
    image: "UI_SubmitButton-hd.png",
    overlay: null,
  });
  // Undone, it's greyed again; a swap through the door does something too.
  game.undo();
  equal(game.submitEnabled, false);
  equal(look(advance(0)).image, "UI_SubmitButtonDis-hd.png");
  game.dealTiles(["knight", null, null, null, null, null], ["orc"]);
  game.swapHandTile(0);
  equal(game.submitEnabled, true);
  game.setSubmitPressed(true);
  equal(look(advance(0)).image, "UI_SubmitButton_Pressed-hd.png");
  game.setSubmitPressed(false);
  equal(look(advance(0)).image, "UI_SubmitButton-hd.png");
  game.turnSent({ rack: [null, null, null, null, null, null], deck: [] });
  equal(game.submitState, "waiting");
  equal(game.submitEnabled, false);
  equal(look(advance(0)).image, "UI_SubmitButtonDis-hd.png");

  const plain = await board(STANDARD, {}, {}, [], SUBMIT_ART);
  equal(plain.game.submitState, null);
  equal(plain.game.submitEnabled, false);
  equal(plain.advance(0).submitButton, null);
});

test("Submit glows once the player's out of AP, pulsing down to half and back every second - but not while it's greyed, nor once the turn's sent", async () => {
  const { game, advance, look } = await submitBoard();
  // Out of AP with nothing done: greyed, so no glow.
  game.game.ap = 0;
  equal(look(advance(0)).overlay, null);
  game.game.ap = 5;
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  game.game.ap = 0;
  deepEqual(look(advance(0)).overlay, {
    image: "UI_SubmitButtonOverlay-hd.png",
    alpha: 1,
  });
  equal(look(advance(250)).overlay!.alpha, submitGlowAlpha(250));
  equal(look(advance(250)).overlay!.alpha, SUBMIT_GLOW_LOW);
  equal(look(advance(500)).overlay!.alpha, 1);
  // AP back (an undo), the glow's off - and starts afresh next time.
  game.game.ap = 1;
  equal(look(advance(300)).overlay, null);
  game.game.ap = 0;
  equal(look(advance(300)).overlay!.alpha, 1);
  game.turnSent({ rack: [null, null, null, null, null, null], deck: [] });
  equal(look(advance(0)).overlay, null);
});

test("Submit with missing art: held or greyed it keeps its plain look, it doesn't glow, and with no plain art there's no button - each missing piece warning", async () => {
  let { game, advance, look } = await submitBoard({
    "UI_SubmitButton.png": { w: 256, h: 180 },
  });
  // Greyed with no greyed art.
  equal(look(advance(0)).image, "UI_SubmitButton-hd.png");
  // Lit, out of AP and held, with no glow or held art.
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  game.game.ap = 0;
  game.setSubmitPressed(true);
  deepEqual(look(advance(0)), {
    image: "UI_SubmitButton-hd.png",
    overlay: null,
  });
  game.turnSent({ rack: [null, null, null, null, null, null], deck: [] });
  equal(look(advance(0)).image, "UI_SubmitButton-hd.png");
  for (const file of [
    "UI_SubmitButton_Pressed.png",
    "UI_SubmitButtonDis.png",
    "UI_SubmitButtonOverlay.png",
  ]) {
    ok(warned(`Submit-button art not found: "${file}"`), file);
  }
  ({ game, advance } = await submitBoard({}));
  equal(game.submitState, "ready");
  equal(advance(0).submitButton, null);
});

/**
 * A board for who's won: each side's crystal in its pool (x 0 and 8 on the
 * top row), one more of the away side's that isn't (8, 4), home's knight
 * and away's orc - the player's tiles a sword and a potion, none of which
 * keeps them in.
 */
async function winBoard(
  over: Partial<GameSettings> = {},
  options: { player?: number } = {},
) {
  const b = await board(
    [
      placed("crystal", 0, 0, 0, { victoryHealthPool: true }),
      placed("crystal", 8, 0, 1, { victoryHealthPool: true }),
      placed("crystal", 8, 4, 1),
      placed("knight", 2, 2),
      placed("orc", 3, 2, 1),
    ],
    over,
    {},
    [],
    {},
    [],
    options,
  );
  b.game.dealTiles(["sword", null, null, null, null, null], ["potion"]);
  const at = (x: number, y: number) =>
    b.game.game.units.find((u) => u.x === x && u.y === y)!;
  return {
    ...b,
    /** Takes the unit at (x, y) off the board. */
    gone: (x: number, y: number) => {
      b.game.game.units = b.game.game.units.filter((u) => u !== at(x, y));
    },
    /** Knocks out the unit at (x, y). */
    knockOut: (x: number, y: number) => {
      Object.assign(at(x, y), { hp: 0, knockedOut: true });
    },
  };
}

test("wins: nobody's won with both sides' crystals and units on the board", async () => {
  const { game } = await winBoard();
  equal(game.wins(false, 5), false);
});

test("wins: the opponent's pool gone - the crystal the board put in it, not one it didn't - the player's won, from the first turn; the player's own gone, they haven't", async () => {
  const away = await winBoard();
  away.gone(8, 0);
  equal(away.game.wins(true, 1), true);
  const home = await winBoard();
  home.gone(0, 0);
  equal(home.game.wins(false, 5), false);
});

test("wins: from the second turn, the opponent with nothing standing (knocked out doesn't count) and nothing held, by the server's word, has lost", async () => {
  const { game, knockOut } = await winBoard();
  knockOut(3, 2);
  equal(game.wins(false, 2), true);
  equal(game.wins(true, 2), false, "holding units still");
  equal(game.wins(false, 1), false, "the first turn");
});

test("wins: the player's own rack and chest keep them in - with nothing standing or held on either side, nobody's won", async () => {
  const { game, knockOut } = await winBoard();
  knockOut(3, 2);
  knockOut(2, 2);
  equal(game.wins(false, 2), false);
  game.dealTiles(["sword", null, null, null, null, null], ["knight"]);
  equal(game.wins(false, 2), true, "a knight in the chest");
  game.dealTiles(["sword", "archer", null, null, null, null], []);
  equal(game.wins(false, 2), true, "an archer in the rack");
});

test("wins: played from the away side, it's the home side's crystals and units that count against the player, and the away player's own tiles that keep them in", async () => {
  const crystals = await winBoard({}, { player: 1 });
  crystals.gone(0, 0);
  equal(crystals.game.wins(true, 1), true);
  const units = await winBoard({}, { player: 1 });
  units.knockOut(2, 2);
  units.knockOut(3, 2);
  equal(units.game.wins(false, 2), false, "nobody left either side");
  units.game.dealTiles(["orc", null, null, null, null, null], []);
  equal(units.game.wins(false, 2), true);
});

test("wins: with useVictoryHealthPool off, nobody ever does", async () => {
  const { game, gone, knockOut } = await winBoard({
    useVictoryHealthPool: false,
  });
  gone(8, 0);
  knockOut(3, 2);
  equal(game.wins(false, 2), false);
});

test("ending a turn to send it: the rack as it stands, the tiles put back through the door, and the board, with nothing left to undo", async () => {
  const { game, unit } = await board(STANDARD, {}, {}, [COUNCIL]);
  game.dealTiles(
    ["knight", "archer", "sword", "potion", "knight", null],
    ["orc", "inferno", "knight"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  game.swapHandTile(4);
  game.swapHandTile(0);
  game.handleTileClick(1, 1);
  const turn = game.endTurnToSend();
  deepEqual(turn.rack, [null, "archer", "sword", "potion", null, null]);
  // Each as often as it went back: one knight was already in the chest.
  deepEqual(turn.returned, ["knight", "knight"]);
  equal(game.canUndo(), false);
  equal(game.selectedUnit, null);
  const knight = unit("knight");
  // Each unit without its type's stats: whoever loads the board looks them up.
  const sentUnits = (turn.board as unknown as SavedBoard).units;
  ok(sentUnits.length > 0);
  ok(sentUnits.every((sent) => !("stats" in sent)));
  deepEqual(turn.board, {
    units: asSent(game.game.units),
    ap: game.game.ap,
    koCount: 0,
    koCountByType: {},
    stompCount: 0,
    gameOver: null,
    victoryPool: [],
    dockUnits: { 0: [], 1: [] },
  });
  // Its own copy: the board can change on without changing what was sent.
  knight.hp = 1;
  notEqual((turn.board.units as { hp: number }[])[0]!.hp, 1);
  notEqual(turn.rack, game.rack);
});

test("a turn sends what it did, in order, each unit named by the square it stood on: a deploy (slot, tile and square), an attack, a move, and a swap by its slot alone", async () => {
  const { game } = await board(STANDARD, {}, { deployZone: ZONE }, [COUNCIL]);
  game.dealTiles(["sword", "knight", "archer", null, null, null], ["orc"]);
  play(game, 1, 0, 1);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
  game.swapHandTile(2);
  equal(game.game.ap, 1, "all four done");
  const { actions } = game.endTurnToSend();
  const done = [
    { kind: "deploy", slot: 1, tile: "knight", at: [0, 1] },
    { kind: "attack", from: [2, 2], at: [3, 2] },
    { kind: "move", from: [2, 3], to: [1, 3] },
    { kind: "swap", slot: 2 },
  ];
  deepEqual(actions, done);
  // Sent again (a send that failed, tried again), it's the same turn.
  deepEqual(game.endTurnToSend().actions, done);
  // Its own copy: what the board does next doesn't change what was sent.
  game.handleTileClick(1, 3);
  game.handleTileClick(1, 4);
  deepEqual(actions, done);
});

test("a tile played onto a unit or the board goes with the turn by the square it was played on: gear, a power on a unit, and a spell anywhere", async () => {
  const deployed = async (game: GameController, x: number, y: number) => {
    play(game, 0, x, y);
    return game.endTurnToSend().actions;
  };
  const armed = await board(STANDARD, {}, { hand: ["sword"] });
  deepEqual(await deployed(armed.game, 2, 2), [
    { kind: "deploy", slot: 0, tile: "sword", at: [2, 2] },
  ]);
  const respawn = await respawnBoard();
  deepEqual(await deployed(respawn.game, 2, 2), [
    { kind: "deploy", slot: 0, tile: "respawnToken", at: [2, 2] },
  ]);
  const cast = await board(STANDARD, {}, { hand: ["inferno"] });
  deepEqual(await deployed(cast.game, 3, 2), [
    { kind: "deploy", slot: 0, tile: "inferno", at: [3, 2] },
  ]);
});

test("a heal and an ally ability go with the turn too, healer and caster named by their squares", async () => {
  const clinic = await board(CLINIC);
  clinic.game.handleTileClick(2, 2);
  clinic.game.handleTileClick(2, 3);
  deepEqual(clinic.game.endTurnToSend().actions, [
    { kind: "heal", from: [2, 2], at: [2, 3] },
  ]);
  const dojo = await board(DOJO);
  dojo.game.handleTileClick(0, 0);
  dojo.game.handleTileClick(5, 4);
  deepEqual(dojo.game.endTurnToSend().actions, [
    { kind: "allyAbility", from: [0, 0], at: [5, 4] },
  ]);
});

test("an undo takes its action back off the turn, an action refused adds nothing, and a board loaded starts with nothing done", async () => {
  const { game } = await board(STANDARD, {}, {}, [COUNCIL]);
  game.dealTiles(["knight", null, null, null, null, null], []);
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
  game.undo();
  // Nothing in the chest to swap with.
  equal(game.swapHandTile(0), false);
  deepEqual(game.endTurnToSend().actions, [
    { kind: "move", from: [2, 2], to: [1, 2] },
  ]);
  const saved = await savedBoard();
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
  game.loadBoard(saved);
  deepEqual(game.endTurnToSend().actions, []);
});

test("ending a turn to send it grows a Barbed Crystal's thorns back, takes the turn's combo debuffs off, and starts a unit's attack run afresh", async () => {
  const barbed = await barbedBoard();
  barbed.game.handleTileClick(1, 2);
  barbed.game.handleTileClick(3, 2);
  barbed.advance(1100);
  barbed.game.endTurnToSend();
  barbed.advance(0);
  equal(barbed.thorny(), true);

  const combo = await comboBoard();
  combo.strikeFrom(1, 2);
  combo.advance(3000);
  combo.strikeFrom(2, 3);
  combo.game.endTurnToSend();
  deepEqual(combo.ogre.buffs, []);

  const spin = await spinBoard();
  spin.shoot();
  spin.game.endTurnToSend();
  deepEqual(spin.shoot(), [100, false]);
});

test("the turn sent: the server's topped-up rack comes out of the door into the empty slots, the chest is what it dealt, and nothing's put back next time", async () => {
  const { game, advance } = await board(STANDARD, {}, {}, [COUNCIL]);
  game.dealTiles(["knight", null, "sword", null, null, null], ["orc"]);
  game.turnSent({
    rack: ["knight", "potion", "sword", "inferno", "orc", null],
    deck: ["archer"],
  });
  deepEqual(game.rack, ["knight", "potion", "sword", "inferno", "orc", null]);
  deepEqual(game.chest, ["archer"]);
  equal(game.flyingTiles, 3);
  deepEqual(
    advance(0).tileFlights.map((flight) => flight.slot),
    [1, 3, 4],
  );
  deepEqual(game.endTurnToSend().returned, []);
});

// --- an online game's sides and saved boards --------------------------------

test("the away player plays side 1, on the right: their units are the ones they select, and it's their AP", async () => {
  const { game, unit } = await board(STANDARD, {}, {}, [], {}, [], {
    player: 1,
  });
  equal(game.game.activePlayer, 1);
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, null, "the home side's knight isn't theirs");
  game.handleTileClick(3, 2);
  equal(game.selectedUnit, unit("orc"));
});

test("the away player deploys into the right-hand zone, the unit on their side", async () => {
  const { game } = await board(
    STANDARD,
    {},
    { hand: ["knight"], deployZone: ZONE },
    [],
    {},
    [],
    { player: 1 },
  );
  game.handleHandClick(0);
  deepEqual(keys(game.deployTargets), keys(["8,0", "8,1", "8,2"]));
  game.handleTileClick(8, 1);
  const deployed = game.game.units.find((u) => u.x === 8 && u.y === 1)!;
  deepEqual([deployed.typeName, deployed.player], ["knight", 1]);
});

test("the banners: You goes on the away player's own side, the right", async () => {
  const { frames } = await board(
    WITH_CRYSTAL,
    {},
    {},
    [],
    PLAYER_BANNER_ART,
    [],
    {
      player: 1,
    },
  );
  deepEqual(
    sidesOf(frames.at(-1)!).map((s) => s.name),
    ["[Opponent]", "[You]"],
  );
});

test("on the opponent's turn the board shows their side's turn, Submit waiting", async () => {
  const { game } = await board(STANDARD, {}, {}, [], {}, [], {
    submit: "waiting",
  });
  equal(game.submitState, "waiting");
  equal(game.game.activePlayer, 1);
  const away = await board(STANDARD, {}, {}, [], {}, [], {
    submit: "waiting",
    player: 1,
  });
  equal(away.game.game.activePlayer, 0);
});

test("an online game names the opponent's civ outright: a body of theirs bursts with the orcs' own effect though nothing on the board says orcs - and with a civ civs.xml doesn't know, with nothing", async () => {
  const burst = async (opponentCivName: string) => {
    const { game, advance } = await board(
      [placed("knight", 2, 2), placed("knight", 3, 2, 1, { knockedOut: true })],
      {},
      {},
      [ORCS],
      RAGE_ART,
      ["knight", "warrior"],
      { opponentCivName },
    );
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
    advance(310);
    await settle();
    return advance(0).castEffects.some((e) => e.x === 3 && e.y === 2);
  };
  equal(await burst("orcs"), true);
  equal(await burst("goblins"), false);
});

test("the away player's opponent is the home side: with no civ named, it's recognised from side 0's units, so a home body they stomp bursts with the orcs' effect", async () => {
  const { game, advance } = await board(
    [
      placed("warrior", 0, 0),
      placed("knight", 3, 2, 0, { knockedOut: true }),
      placed("knight", 2, 2, 1),
    ],
    {},
    {},
    [ORCS],
    RAGE_ART,
    ["knight", "warrior"],
    { player: 1 },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(310);
  await settle();
  ok(advance(0).castEffects.some((e) => e.x === 3 && e.y === 2));
});

test("an online opponent's whole deck is loaded before play starts - the board their last turn left can hold any of it - but a challenge's enemy plays nothing, so only its units on the board are", async () => {
  const orcs: CivInfo = { ...ORCS, deck: ["warrior", "shaman"] };
  const shamanLoaded = async (options: { opponentCivName?: string }) => {
    const fetched = recordFetches();
    await board(
      [...STANDARD, placed("warrior", 6, 2, 1)],
      {},
      {},
      [orcs],
      {},
      ["warrior", "shaman"],
      options,
    );
    return fetched.some((url) => url.endsWith("/test/shaman.Puppet"));
  };
  equal(await shamanLoaded({ opponentCivName: "orcs" }), true);
  equal(await shamanLoaded({}), false, "the warrior says orcs all the same");
});

/** A board saved by the home player's game at the end of a turn: the knight walked, and a crystal is in the away side's pool. */
async function savedBoard(): Promise<SavedBoard> {
  const { game } = await board(WITH_CRYSTAL, {}, {}, [], {}, [], {
    submit: "ready",
  });
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  return game.endTurnToSend().board as unknown as SavedBoard;
}

test("loading a saved board: its units, counts and victory pools, a fresh turn's AP on the player's own turn, and nothing to undo", async () => {
  const saved = await savedBoard();
  equal(saved.ap, 4);
  equal(saved.victoryPool.length, 1);
  const { game, frames } = await board(
    STANDARD,
    {},
    {},
    [],
    PLAYER_BANNER_ART,
    [],
    {
      submit: "ready",
      player: 1,
    },
  );
  game.loadBoard(saved);
  deepEqual(asSent(game.game.units), saved.units);
  // Each unit's stats are its type's again, looked up in the database.
  ok(game.game.units.every((u) => u.stats === DATABASE.get(u.typeName)));
  equal(game.game.ap, 5);
  equal(game.game.activePlayer, 1);
  equal(game.canUndo(), false);
  // The crystal counts in the away side's pool, as it did on the board it came from.
  const sent = game.endTurnToSend().board as unknown as SavedBoard;
  deepEqual(sent.victoryPool, saved.victoryPool);
  deepEqual(
    [sent.koCount, sent.stompCount, sent.koCountByType, sent.gameOver],
    [saved.koCount, saved.stompCount, saved.koCountByType, saved.gameOver],
  );
  ok(frames.length > 0);
});

test("a link holds on a board loaded from a saved one: the ally's ubercharge is the linker's own again, so an action that doesn't end it leaves it be", async () => {
  const home = await board(INFIRMARY, {}, {}, [], {}, [], { submit: "ready" });
  home.game.handleTileClick(2, 2);
  home.game.handleTileClick(2, 3);
  const saved = home.game.endTurnToSend().board as unknown as SavedBoard;
  // Sent by name, not as the whole buff.
  deepEqual(saved.units.find((u) => u.typeName === "recruit")!.buffs, [
    { name: "uber", sourceUnitId: home.unit("linker").id },
  ]);
  const { game, unit, log } = await board(INFIRMARY, {}, {}, [], {}, [], {
    submit: "ready",
  });
  game.loadBoard(saved);
  equal(unit("linker").linkedTo, unit("recruit").id);
  // The recruit walks two squares: still in the linker's reach.
  game.handleTileClick(2, 3);
  game.handleTileClick(4, 3);
  equal(unit("recruit").x, 4);
  equal(unit("linker").linkedTo, unit("recruit").id);
  deepEqual(buffNames(unit("recruit")), ["uber"]);
  ok(!log.includes("linker's link to recruit ends."));
});

test("a unit enraged on a board loaded from a saved one keeps its angry look: its Bloodrage is its type's own again", async () => {
  const home = await board(
    [placed("warrior", 2, 2, 0, { enraged: true })],
    {},
    {},
    [],
    RAGE_ART,
    ["warrior"],
    { submit: "ready" },
  );
  const saved = home.game.endTurnToSend().board as unknown as SavedBoard;
  const { game, frames, advance } = await board(
    [placed("warrior", 2, 2)],
    {},
    {},
    [],
    RAGE_ART,
    ["warrior"],
    { submit: "ready" },
  );
  game.loadBoard(saved);
  advance(0);
  const [warrior] = game.game.units;
  equal(warrior!.buffs[0]!.spec, RAGE);
  equal(rageLook(frames.at(-1)!, warrior!), "angry");
});

test("loading a saved board on the opponent's turn shows the AP they had left", async () => {
  const saved = { ...(await savedBoard()), ap: 2 };
  const { game } = await board(STANDARD, {}, {}, [], {}, [], {
    submit: "waiting",
  });
  game.loadBoard(saved);
  equal(game.game.ap, 2);
  equal(game.game.activePlayer, 1);
});

test("a unit deployed onto a loaded board numbers past every loaded one", async () => {
  const saved = await savedBoard();
  const high = { ...saved.units[0]!, id: 100_000, x: 6, y: 4 };
  const { game } = await board(
    STANDARD,
    {},
    { hand: ["knight"], deployZone: ZONE },
    [],
    {},
    [],
    { submit: "ready" },
  );
  game.loadBoard({ ...saved, units: [...saved.units, high] });
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  const deployed = game.game.units.find((u) => u.x === 0 && u.y === 0)!;
  ok(deployed.id > 100_000);
});

test("loading a saved board: the player's own waiting dock units go back in their dock, and the opponent's are sent back untouched", async () => {
  const saved = await savedBoard();
  const mine = { ...saved.units[0]!, id: 9001 };
  const theirs = { ...saved.units[0]!, id: 9002, player: 0 };
  const { game } = await board(STANDARD, {}, {}, [], {}, [], {
    submit: "ready",
    player: 1,
  });
  game.loadBoard({ ...saved, dockUnits: { 0: [[3, theirs]], 1: [[2, mine]] } });
  deepEqual(game.endTurnToSend().board.dockUnits, {
    0: [[3, theirs]],
    1: [[2, mine]],
  });
  // A board with no side's dock units listed has none.
  const bare = await board(STANDARD, {}, {}, [], {}, [], { submit: "ready" });
  bare.game.loadBoard({ ...saved, dockUnits: {} });
  deepEqual(bare.game.endTurnToSend().board.dockUnits, { 0: [], 1: [] });
});

test("returnedTiles: what the chest holds beyond what was dealt, each as often", () => {
  deepEqual(returnedTiles([], []), []);
  deepEqual(returnedTiles(["a", "b"], ["b", "a"]), []);
  deepEqual(returnedTiles(["a"], ["a", "a", "c"]), ["a", "c"]);
  deepEqual(returnedTiles(["a", "a"], ["c", "a"]), ["c"]);
});

test("submitGlowAlpha: full, down to half over half a second, back up over the next, and round again", () => {
  equal(SUBMIT_GLOW_HALF_SECONDS, 0.5);
  equal(SUBMIT_GLOW_LOW, 127 / 255);
  equal(submitGlowAlpha(0), 1);
  equal(submitGlowAlpha(250), 1 - (1 - 127 / 255) / 2);
  equal(submitGlowAlpha(500), 127 / 255);
  equal(submitGlowAlpha(750), 1 - (1 - 127 / 255) / 2);
  equal(submitGlowAlpha(1000), 1);
  equal(submitGlowAlpha(1500), 127 / 255);
});

test("rematchGlowAlpha: nothing for 3s, up to full over the next second, then down to half over 0.8s, back up over the next 0.8s, and round again", () => {
  equal(REMATCH_GLOW_DELAY_SECONDS, 3);
  equal(REMATCH_GLOW_FADE_IN_SECONDS, 1);
  equal(REMATCH_GLOW_HALF_SECONDS, 0.8);
  equal(REMATCH_GLOW_LOW, 127 / 255);
  equal(rematchGlowAlpha(0), 0);
  equal(rematchGlowAlpha(2999), 0);
  equal(rematchGlowAlpha(3000), 0);
  equal(rematchGlowAlpha(3250), 0.25);
  equal(rematchGlowAlpha(3500), 0.5);
  equal(rematchGlowAlpha(4000), 1);
  equal(rematchGlowAlpha(4400), 1 - (1 - 127 / 255) / 2);
  equal(rematchGlowAlpha(4800), 127 / 255);
  equal(rematchGlowAlpha(5200), 1 - (1 - 127 / 255) / 2);
  equal(rematchGlowAlpha(5600), 1);
  equal(rematchGlowAlpha(6400), 127 / 255);
});

// --- an online game's replay ------------------------------------------------

/** The replay's film strip and fast-forward, as they'd load. */
const REPLAY_ART = {
  "Replay_ReplayBar.png": { w: 734, h: 102 },
  "UI_FFButton.png": { w: 136, h: 150 },
  "UI_FFButton_Pressed.png": { w: 136, h: 150 },
};

/**
 * The home player's turn on `preplace`, as their game sends it, as the
 * game's first (begun on the fresh board): `play` does what it does.
 */
async function homeTurn(
  play: (game: GameController) => void,
  preplace: PreplacedUnit[] = STANDARD,
  puzzleOver: Partial<PuzzleData> = {},
): Promise<LastTurn> {
  const { game } = await board(preplace, {}, puzzleOver, [], {}, [], {
    submit: "ready",
  });
  play(game);
  const { board: end, actions } = game.endTurnToSend();
  return {
    seat: 0,
    start: null,
    actions: actions as TurnAction[],
    board: end as unknown as SavedBoard,
  };
}

/** The away player's board on `preplace`, their turn next, with its dock, door, wheel, Submit and replay art, and their own rack dealt. */
async function awayBoard(
  preplace: PreplacedUnit[] = STANDARD,
  puzzleOver: Partial<PuzzleData> = {},
  puppets: string[] = [],
  art: Record<string, { w: number; h: number }> = {},
) {
  const b = await board(
    preplace,
    {},
    puzzleOver,
    [],
    {
      ...REPLAY_ART,
      ...SUBMIT_ART,
      ...WHEEL_ART,
      ...DOOR_ART,
      "TileRack.png": { w: 600, h: 150 },
      ...art,
    },
    puppets,
    { submit: "ready", player: 1 },
  );
  b.game.dealTiles(["orc", null, null, null, null, null], ["orc"]);
  return b;
}

/** Home walks the knight a square, then the archer. */
const twoWalks = (game: GameController) => {
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
};

/** `units` as a turn sends them: copies, without their stats, their buffs by name (SavedUnit). */
function asSent(units: Unit[]): SavedUnit[] {
  return JSON.parse(
    JSON.stringify(
      units.map(({ stats: _stats, buffs, ...unit }) => ({
        ...unit,
        buffs: buffs.map(({ spec, sourceUnitId }) => ({
          name: spec.name,
          sourceUnitId,
        })),
      })),
    ),
  ) as SavedUnit[];
}

test("set up to play back, the board goes back to how the turn began, its player's to act on a fresh turn's AP, and the dock, its tiles, the door, the wheel and Submit make way for the film strip and fast-forward - with nothing played till it's started", async () => {
  const turn = await homeTurn(twoWalks);
  const { game, advance, unit } = await awayBoard();
  const before = advance(0);
  ok(before.tileRackImage && before.door && before.apWheel, "all there");
  ok(before.submitButton);
  equal(before.replay, null, "and no film strip");
  equal(game.replaying, false);

  game.prepareReplay(turn);
  equal(game.replaying, true);
  deepEqual([game.game.activePlayer, game.game.ap], [0, 5]);
  let frame = advance(0);
  deepEqual(
    [frame.tileRackImage, frame.door, frame.apWheel, frame.submitButton],
    [null, null, null, null],
  );
  ok(srcOf(frame.replay!.bar).endsWith("/Replay_ReplayBar-hd.png"));
  ok(srcOf(frame.replay!.fastForward).endsWith("/UI_FFButton-hd.png"));
  frame = advance(1000);
  deepEqual(at(unit("knight")), [2, 2], "where it began, still");
  ok(frame.replay);
});

test("started, the turn plays one action after another, each as the last one's over, then the board goes down as the turn left it, with the player's own rack and dock back", async () => {
  const turn = await homeTurn(twoWalks);
  const { game, advance, unit } = await awayBoard(
    STANDARD,
    {},
    ["knight", "archer"],
    PUPPET_ART,
  );
  game.prepareReplay(turn);
  game.startReplay();
  // Started again, it doesn't start over.
  game.startReplay();
  deepEqual(at(unit("knight")), [1, 2], "the first, at once");
  deepEqual(at(unit("archer")), [2, 3]);
  advance(290);
  deepEqual(at(unit("archer")), [2, 3], "the knight's still walking");
  advance(20);
  deepEqual(at(unit("archer")), [1, 3], "then the archer");
  equal(game.replaying, true);
  advance(310);
  equal(game.replaying, false, "over after the last");
  deepEqual(asSent(game.game.units), turn.board.units);
  deepEqual([game.game.activePlayer, game.game.ap], [1, 5], "their turn");
  deepEqual(game.rack, ["orc", null, null, null, null, null]);
  const frame = advance(0);
  ok(frame.tileRackImage && frame.submitButton);
  equal(frame.replay, null);
});

test("the replay's art: a piece that won't load warns and isn't drawn - fast-forward held with no pressed art stays as it is - and a board with no Submit loads none", async () => {
  await board();
  equal(warned("Replay art not found"), false, "no Submit, none tried");
  const turn = await homeTurn(twoWalks);
  const bare = await board(STANDARD, {}, {}, [], {}, [], {
    submit: "ready",
    player: 1,
  });
  for (const file of [
    "Replay_ReplayBar.png",
    "UI_FFButton.png",
    "UI_FFButton_Pressed.png",
  ]) {
    ok(warned(`Replay art not found: "${file}"`), file);
  }
  bare.game.prepareReplay(turn);
  deepEqual(bare.advance(0).replay, { bar: null, fastForward: null });

  const unpressed = await board(
    STANDARD,
    {},
    {},
    [],
    { "UI_FFButton.png": { w: 136, h: 150 } },
    [],
    { submit: "ready", player: 1 },
  );
  unpressed.game.prepareReplay(turn);
  unpressed.game.setFastForwardPressed(true);
  ok(
    srcOf(unpressed.advance(0).replay!.fastForward).endsWith(
      "/UI_FFButton-hd.png",
    ),
  );
});

test("a board that isn't playing a turn back has nothing to start, skip, or show", async () => {
  const { game, advance } = await awayBoard();
  game.startReplay();
  game.skipReplay();
  game.setFastForwardPressed(true);
  equal(game.replaying, false);
  equal(advance(0).replay, null);
});

test("fast-forward, held, shows pressed; let go, the rest of the turn isn't played: the board goes straight to how it left it", async () => {
  const turn = await homeTurn(twoWalks);
  const { game, advance, unit } = await awayBoard(
    STANDARD,
    {},
    ["knight", "archer"],
    PUPPET_ART,
  );
  game.prepareReplay(turn);
  game.startReplay();
  game.setFastForwardPressed(true);
  ok(
    srcOf(advance(0).replay!.fastForward).endsWith(
      "/UI_FFButton_Pressed-hd.png",
    ),
  );
  game.skipReplay();
  equal(game.replaying, false);
  deepEqual(at(unit("archer")), [1, 3], "there at once, not walked");
  deepEqual(asSent(game.game.units), turn.board.units);
  // The next turn played back starts with it up.
  game.prepareReplay(turn);
  ok(srcOf(advance(0).replay!.fastForward).endsWith("/UI_FFButton-hd.png"));
});

/** STANDARD, with a body of each side's lying out. */
const WITH_BODIES = [
  ...STANDARD,
  placed("target", 4, 4, 0, { knockedOut: true }),
  placed("target", 6, 0, 1, { knockedOut: true }),
];

/**
 * Home's turn on WITH_BODIES - twoWalks - with the board it began from, as
 * the server keeps it, so the board played back and the board sent share
 * their units' ids, as they do in a real game.
 */
async function bodiesTurn(): Promise<LastTurn> {
  const { game } = await board(WITH_BODIES, {}, {}, [], {}, [], {
    submit: "ready",
  });
  const start: SavedBoard = {
    units: asSent(game.game.units),
    ap: game.game.ap,
    koCount: game.game.koCount,
    koCountByType: { ...game.game.koCountByType },
    stompCount: 0,
    gameOver: null,
    victoryPool: [],
    dockUnits: { 0: [], 1: [] },
  };
  twoWalks(game);
  const { board: end, actions } = game.endTurnToSend();
  return {
    seat: 0,
    start,
    actions: actions as TurnAction[],
    board: end as unknown as SavedBoard,
  };
}

test("played back to its end, the bodies the sender's turn end took off play their Death as they fade out; the watcher's own lie on", async () => {
  const turn = await bodiesTurn();
  const { game, advance, clip } = await awayBoard(
    WITH_BODIES,
    {},
    ["target"],
    PUPPET_ART,
  );
  game.prepareReplay(turn);
  const [theirs, mine] = game.game.units.filter((u) => u.typeName === "target");
  game.startReplay();
  for (let i = 0; i < 100 && game.replaying; i++) advance(100);
  equal(game.replaying, false);
  equal(
    game.game.units.some((u) => u.id === theirs!.id),
    false,
    "gone from the game",
  );
  ok(
    game.game.units.some((u) => u.id === mine!.id),
    "the watcher's lies on",
  );
  const frame = advance(10);
  equal(clip(theirs!), "Death");
  ok(
    frame.units.some((u) => u.id === theirs!.id),
    "still drawn",
  );
  const fading = opacityIn(advance(240), theirs!);
  ok(fading > 0 && fading < 1, "fading");
  equal(
    advance(500).units.some((u) => u.id === theirs!.id),
    false,
    "and gone from the board",
  );
});

test("fast-forwarded, the bodies the sender's turn end took off still fade out from where they lie", async () => {
  const turn = await bodiesTurn();
  const { game, advance } = await awayBoard(WITH_BODIES);
  game.prepareReplay(turn);
  const theirs = game.game.units.find(
    (u) => u.typeName === "target" && u.player === 0,
  )!;
  game.startReplay();
  game.skipReplay();
  equal(game.game.units.includes(theirs), false);
  ok(
    advance(10).units.some((u) => u.id === theirs.id),
    "still drawn",
  );
  ok(opacityIn(advance(240), theirs) < 1, "fading");
});

test("a body still on the board the turn sent - a client from before bodies went - just lies on after the replay", async () => {
  const turn = await bodiesTurn();
  const { game, advance } = await awayBoard(WITH_BODIES);
  game.prepareReplay(turn);
  const body = game.game.units.find(
    (u) => u.typeName === "target" && u.player === 0,
  )!;
  turn.board.units.push(asSent([body])[0]);
  game.startReplay();
  game.skipReplay();
  ok(
    game.game.units.some((u) => u.id === body.id),
    "on the board",
  );
  equal(opacityIn(advance(250), body), 1, "and solid");
});

test("a turn that did nothing has nothing to play back: its board just goes down", async () => {
  const turn = await homeTurn(() => {});
  const { game } = await awayBoard();
  game.prepareReplay(turn);
  equal(game.replaying, false);
  deepEqual([game.game.activePlayer, game.game.ap], [1, 5]);
  deepEqual(asSent(game.game.units), turn.board.units);
});

test("the turn's own tiles are played as its player's: a unit from their slot onto their side, gear onto their unit, a spell on the board - each waiting for the last, and the player's own rack and chest left alone", async () => {
  const turn = await homeTurn(
    (game) => {
      play(game, 1, 0, 1);
      play(game, 0, 2, 2);
      play(game, 2, 3, 2);
    },
    STANDARD,
    { hand: ["sword", "knight", "inferno"], deployZone: ZONE },
  );
  const { game, advance, unit } = await awayBoard(STANDARD, {
    deployZone: ZONE,
  });
  const knightAt = (x: number, y: number) =>
    game.game.units.find((u) => u.x === x && u.y === y)!;
  game.prepareReplay(turn);
  game.startReplay();
  deepEqual([knightAt(0, 1).typeName, knightAt(0, 1).player], ["knight", 0]);
  // Their own still, all the while - their banner counts them.
  deepEqual(
    [game.rack, game.chest],
    [["orc", null, null, null, null, null], ["orc"]],
  );
  advance(0);
  deepEqual(buffNames(knightAt(2, 2)), ["sword"]);
  equal(unit("orc").hp, 1000, "the gear's still going on");
  advance(500);
  equal(unit("orc").hp, 1000, "still");
  advance(5000);
  ok(unit("orc").hp < 1000, "the spell");
  equal(game.replaying, true);
  advance(5000);
  equal(game.replaying, false);
  deepEqual(game.rack, ["orc", null, null, null, null, null]);
});

test("a unit of theirs waiting in their dock comes back out of it as theirs, as it left", async () => {
  const saved = await savedBoard();
  const respawned = { ...saved.units[0]!, id: 9001, hp: 777, player: 0 };
  const { game } = await awayBoard(WITH_CRYSTAL, { deployZone: ZONE });
  game.prepareReplay({
    seat: 0,
    start: { ...saved, dockUnits: { 0: [[1, respawned]], 1: [] } },
    actions: [{ kind: "deploy", slot: 1, tile: "knight", at: [0, 1] }],
    board: saved,
  });
  equal(game.game.ap, 5, "a fresh turn's, not the 4 the board was left on");
  game.startReplay();
  const back = game.game.units.find((u) => u.x === 0 && u.y === 1)!;
  deepEqual([back.player, back.hp], [0, 777]);
  equal(back.stats, DATABASE.get(back.typeName), "its type's stats, looked up");
});

test("a replayed attack, heal or ally ability finds its target on the square it aimed at, as a tap would", async () => {
  const attack = await homeTurn((game) => {
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
  });
  const fight = await awayBoard();
  fight.game.prepareReplay(attack);
  fight.game.startReplay();
  ok(fight.unit("orc").hp < 1000, "the orc is hit");

  const heal = await homeTurn((game) => {
    game.handleTileClick(2, 2);
    game.handleTileClick(2, 3);
  }, CLINIC);
  const clinic = await awayBoard(CLINIC);
  const hurt = clinic.unit("archer").hp;
  clinic.game.prepareReplay(heal);
  clinic.game.startReplay();
  ok(clinic.unit("archer").hp > hurt, "the archer is healed");

  const swap = await homeTurn((game) => {
    game.handleTileClick(0, 0);
    game.handleTileClick(5, 4);
  }, DOJO);
  const dojo = await awayBoard(DOJO);
  dojo.game.prepareReplay(swap);
  dojo.game.startReplay();
  deepEqual(at(dojo.unit("ninja")), [5, 4], "the ninja swaps in");
});

test("an action that doesn't fit the board warns and is skipped, and the rest still plays", async () => {
  const turn = await homeTurn((game) => {
    game.handleTileClick(2, 3);
    game.handleTileClick(1, 3);
  });
  const { game, advance, unit } = await awayBoard();
  const misfits: TurnAction[] = [
    { kind: "move", from: [6, 4], to: [6, 3] },
    { kind: "attack", from: [2, 2], at: [0, 0] },
    { kind: "deploy", slot: 0, tile: "knight", at: [4, 4] },
  ];
  game.prepareReplay({
    ...turn,
    actions: [...misfits, { kind: "swap", slot: 0 }, ...turn.actions],
  });
  game.startReplay();
  advance(0);
  advance(0);
  deepEqual(
    warnings.mock.calls
      .map((call) => call.arguments)
      .filter(([text]) => text === "A replayed action doesn't fit the board:"),
    misfits.map((misfit) => [
      "A replayed action doesn't fit the board:",
      misfit,
    ]),
  );
  advance(0);
  equal(game.game.ap, 4, "the swap's AP, and nothing else");
  advance(900);
  deepEqual(at(unit("archer")), [1, 3], "then the walk");
  equal(game.replaying, true);
  advance(0);
  equal(game.replaying, false);
});

test("a swap played back says so in the middle of the screen, with the door's sound and not which tile, and the next action waits for it to go", async () => {
  const turn = await homeTurn((game) => {
    game.handleTileClick(2, 3);
    game.handleTileClick(1, 3);
  });
  const { game, advance, unit } = await awayBoard(STANDARD, {}, [], BANNER_ART);
  game.prepareReplay({
    ...turn,
    actions: [{ kind: "swap", slot: 0 }, ...turn.actions],
  });
  equal(heard("sound/UI_Game_Chest_Tap.mp3"), false);
  game.startReplay();
  ok(heard("sound/UI_Game_Chest_Tap.mp3"));
  const [banner] = advance(0).banners;
  deepEqual(
    [banner!.text, banner!.over, banner!.dropPoints, banner!.alpha],
    ["Swapped an item!", null, 5, 1],
  );
  equal(advance(890).banners.length, 1);
  deepEqual(at(unit("archer")), [2, 3], "the walk hasn't started");
  deepEqual(advance(20).banners, []);
  deepEqual(at(unit("archer")), [1, 3]);
});

test("a swap's label is in the player's language, and skipping the replay takes it down", async () => {
  await withStrings({ "Swapped an item": "Objekt getauscht" }, async () => {
    const turn = await homeTurn((game) => {
      game.handleTileClick(2, 3);
      game.handleTileClick(1, 3);
    });
    const { game, advance } = await awayBoard(STANDARD, {}, [], BANNER_ART);
    game.prepareReplay({ ...turn, actions: [{ kind: "swap", slot: 0 }] });
    game.startReplay();
    equal(advance(0).banners[0]!.text, "Objekt getauscht!");
    game.skipReplay();
    deepEqual(advance(0).banners, []);
  });
});

test("the player swapping a tile sees no label: they know", async () => {
  const { game, advance } = await board(STANDARD, {}, {}, [], BANNER_ART);
  game.dealTiles(["knight", null, null, null, null, null], ["orc"]);
  equal(game.swapHandTile(0), true);
  deepEqual(advance(0).banners, []);
});

/**
 * Plays `turn` back on `b` for 5s in 50ms frames, and answers the first
 * frame its next action had started by (`started` says) and the last
 * frame `showing` was true of.
 */
async function pacing(
  b: Awaited<ReturnType<typeof awayBoard>>,
  turn: LastTurn,
  showing: (frame: RenderState) => boolean,
  started: () => boolean,
) {
  b.game.prepareReplay(turn);
  b.game.startReplay();
  await settle();
  let start = -1;
  let last = -1;
  for (let i = 0; i < 100; i++) {
    const frame = b.advance(50);
    if (start < 0 && started()) start = i;
    if (showing(frame)) last = i;
  }
  return { start, last };
}

/** Home's turn on STANDARD: the knight hits the orc, then the archer walks a square. */
const hitThenWalk = (game: GameController) => {
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.handleTileClick(2, 3);
  game.handleTileClick(1, 3);
};

test("the next action waits for the whole of the last: a spell on nothing at all, for the cast's own 2s", async () => {
  const turn = await homeTurn(
    (game) => {
      play(game, 0, 8, 4);
      game.handleTileClick(2, 3);
      game.handleTileClick(1, 3);
    },
    STANDARD,
    { hand: ["inferno"] },
  );
  const { game, advance, unit } = await awayBoard();
  game.prepareReplay(turn);
  game.startReplay();
  advance(1990);
  deepEqual(at(unit("archer")), [2, 3]);
  advance(10);
  deepEqual(at(unit("archer")), [1, 3]);
});

test("the next action waits for the whole of the last: a hit's health bar, up until it's gone", async () => {
  const turn = await homeTurn(hitThenWalk);
  const b = await awayBoard();
  const orc = b.unit("orc").id;
  const { start, last } = await pacing(
    b,
    turn,
    (frame) => (frame.healthBarOpacity.get(orc) ?? 0) > 0,
    () => b.game.game.units.some((u) => u.typeName === "archer" && u.x === 1),
  );
  ok(last > 0, "the bar shows");
  ok(start > last, "the walk waits for it");
  ok(start <= last + 2, "and goes as it's gone");
});

test("the next action waits for the whole of the last: a hit's damage number, floating till it's gone", async () => {
  const turn = await homeTurn(hitThenWalk);
  const b = await awayBoard(STANDARD, {}, [], FLYOUT_ART);
  const { start, last } = await pacing(
    b,
    turn,
    (frame) => frame.flyouts.length > 0,
    () => b.game.game.units.some((u) => u.typeName === "archer" && u.x === 1),
  );
  ok(last > 0, "the number floats");
  ok(start > last, "the walk waits for it");
  ok(start <= last + 2, "and goes as it's gone");
});

test("the next action waits for the whole of the last: a free deploy's +AP effect, playing till it's done", async () => {
  const freeDeploy = { hand: ["scout"], deployZone: ZONE };
  const turn = await homeTurn(
    (game) => {
      play(game, 0, 0, 2);
      game.handleTileClick(2, 2);
      game.handleTileClick(1, 2);
    },
    WITH_ARCHER_IN_ZONE,
    freeDeploy,
  );
  const b = await awayBoard(WITH_ARCHER_IN_ZONE, freeDeploy);
  const { start, last } = await pacing(
    b,
    turn,
    (frame) => frame.castEffects.length > 0,
    () => b.game.game.units.some((u) => u.typeName === "knight" && u.x === 1),
  );
  ok(last > 0, "the effect plays");
  ok(start > last, "the walk waits for it");
  ok(start <= last + 2, "and goes as it's done");
});

test("the next action waits for the whole of the last: a ninja's swap, till its smoke's blown away", async () => {
  const turn = await homeTurn((game) => {
    game.handleTileClick(0, 0);
    game.handleTileClick(5, 4);
    game.handleTileClick(0, 0);
    game.handleTileClick(1, 0);
  }, DOJO);
  const b = await awayBoard(DOJO, {}, [], SMOKE_ART);
  const { start, last } = await pacing(
    b,
    turn,
    (frame) => frame.smokePuffs.length > 0,
    () => b.game.game.units.some((u) => u.typeName === "knight" && u.x === 1),
  );
  ok(last > 0, "the smoke goes up");
  ok(start > last, "the walk waits for it");
  ok(start <= last + 2, "and goes as it's gone");
});

test("the next action waits while a body's still going down: a walk onto one waits out the stomped body's fade", async () => {
  const turn = await homeTurn(
    (game) => {
      game.handleTileClick(2, 2);
      game.handleTileClick(1, 2);
      game.handleTileClick(2, 3);
      game.handleTileClick(1, 3);
    },
    [...STANDARD, placed("orc", 1, 2, 1, { knockedOut: true })],
  );
  const { game, advance, unit } = await awayBoard([
    ...STANDARD,
    placed("orc", 1, 2, 1, { knockedOut: true }),
  ]);
  game.prepareReplay(turn);
  game.startReplay();
  // 0.3s on the walk, then 0.5s of fading.
  advance(790);
  deepEqual(at(unit("archer")), [2, 3]);
  advance(20);
  deepEqual(at(unit("archer")), [1, 3]);
});

// --- an online match's ending ------------------------------------------------

/** The units' art, and the won match's burst's. */
const MATCH_ART = { ...PUPPET_ART, "test/match.png": { w: 10, h: 10 } };

test("an online board loads a match's celebration before play starts, and a challenge's board a challenge's", async () => {
  const fetched = recordFetches();
  const loaded = (path: string) =>
    fetched.some((url) => url.endsWith(`/${path}.Puppet`));
  await board(STANDARD, {}, {}, [], {}, [], { submit: "ready" });
  ok(loaded("Effects/Victory01"), "a won match's burst");
  ok(loaded("Effects/VictoryTextProgrammatic"), "and banner");
  ok(loaded("Effects/Defeated01"), "a lost one's");
  equal(loaded("Effects/VictoryChallenge01"), false, "not a challenge's");
  fetched.length = 0;
  await board();
  ok(loaded("Effects/VictoryChallenge01"));
  equal(loaded("Effects/Victory01"), false);
});

test("a match won (endMatch): its own burst goes up with its theme and the board's music stops, the winner's units cheer and the loser's slump - and it beats no challenge, nor locks the board", async () => {
  const { game, frames, unit, clip, advance } = await board(
    WINNABLE,
    {},
    {},
    [],
    MATCH_ART,
    ["knight", "archer", "orc"],
    { submit: "waiting", player: 1 },
  );
  game.endMatch("victory");
  equal(game.game.gameOver, "victory");
  advance(10);
  // Its puppets are filled in once their load settles.
  await new Promise((resolve) => setImmediate(resolve));
  advance(10);
  equal(pictureOf(frames.at(-1)!.gameOverEffects[0]!.pose), "match-hd.png");
  ok(heard(THEME));
  ok(stopped.some(isFile(FIELD)));
  // The away side (the player's) won.
  equal(clip(unit("orc")), "Cheer");
  equal(clip(unit("knight")), "Defeated");
  equal(isCompleted("test"), false);
  equal(game.boardLocked, false);
});

test("a match lost: the defeat's burst, and it's the other side cheering", async () => {
  const { game, frames, unit, clip, advance } = await board(
    WINNABLE,
    {},
    {},
    [],
    MATCH_ART,
    ["knight", "archer", "orc"],
    { submit: "waiting", player: 1 },
  );
  game.endMatch("defeat");
  advance(10);
  await new Promise((resolve) => setImmediate(resolve));
  advance(10);
  equal(pictureOf(frames.at(-1)!.gameOverEffects[0]!.pose), "body-hd.png");
  equal(clip(unit("knight")), "Cheer");
  equal(clip(unit("orc")), "Defeated");
});

test("a finished game's ending waits for its last turn to play back, then goes up - at once if it's fast-forwarded", async () => {
  const turn = await homeTurn(twoWalks);
  const { game, advance } = await awayBoard(
    STANDARD,
    {},
    ["knight", "archer"],
    MATCH_ART,
  );
  game.prepareReplay(turn);
  game.endMatch("defeat");
  equal(game.game.gameOver, null, "not set up to play");
  game.startReplay();
  advance(310);
  equal(game.game.gameOver, null, "nor playing");
  advance(310);
  equal(game.replaying, false);
  equal(game.game.gameOver, "defeat", "but once it's played");
  // Started on the next frame, filled in once its puppets' load settles.
  advance(10);
  await new Promise((resolve) => setImmediate(resolve));
  equal(advance(10).gameOverEffects.length, 1);

  const skipped = await awayBoard();
  skipped.game.prepareReplay(turn);
  skipped.game.endMatch("victory");
  skipped.game.startReplay();
  skipped.game.skipReplay();
  equal(skipped.game.game.gameOver, "victory");
});

// --- big-attack banners ------------------------------------------------------

const BANNER_ART = { "BigNotify.png": { w: 128, h: 32 } };

/** A board where `attacker` has raged (power x3) next to an orc, ready to swing. */
async function ragingBoard(
  attacker = "knight",
  art: Record<string, { w: number; h: number }> = BANNER_ART,
) {
  const b = await board(
    [placed(attacker, 2, 2), placed("orc", 3, 2, 1)],
    {},
    { hand: ["rage"] },
    [],
    art,
  );
  b.game.handleHandClick(0);
  b.game.handleTileClick(2, 2);
  return b;
}

/** Fills the strings table with `entries` for the rest of `run`, then empties it again. */
async function withStrings(
  entries: Record<string, string>,
  run: () => Promise<void>,
) {
  const load = async (text: string) => {
    // mockFetch's own undo would put back the real fetch, not this file's.
    const ours = globalThis.fetch;
    mockFetch(() => ({ body: text }));
    try {
      await loadStrings("test.strings");
    } finally {
      globalThis.fetch = ours;
    }
  };
  await load(
    Object.entries(entries)
      .map(([key, value]) => `"${key}" = "${value}";`)
      .join("\n"),
  );
  try {
    await run();
  } finally {
    await load("");
  }
}

test("a big attack names itself over the attacker as it starts, then fades away", async () => {
  const { game, frames, advance } = await ragingBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const [banner] = frames.at(-1)!.banners;
  deepEqual(
    [banner!.text, banner!.over],
    ["<Big Attack>!", { x: 2, y: 2 }],
    "no name for it in the strings, so the stand-in",
  );
  deepEqual([banner!.dropPoints, banner!.alpha], [5, 1]);
  deepEqual(advance(1300).banners, [], "gone");
});

test("a big attack's banner uses the unit's own name for it - or its other one for a point-blank melee hit", async () => {
  await withStrings(
    {
      Entity_knight_PowerAttackDisplayName: "Sword Storm",
      Entity_duelist_AltPowerAttackDisplayName: "Point Blank",
    },
    async () => {
      let { game, frames } = await ragingBoard("knight");
      game.handleTileClick(2, 2);
      game.handleTileClick(3, 2);
      equal(frames.at(-1)!.banners[0]!.text, "Sword Storm!");

      ({ game, frames } = await ragingBoard("duelist"));
      game.handleTileClick(2, 2);
      game.handleTileClick(3, 2);
      equal(frames.at(-1)!.banners[0]!.text, "Point Blank!");
    },
  );
});

/** The spinner at 2,2 two tiles from an orc, a knight beside it, with the banner's art; `shoot` attacks the orc and says what it hit for and whether the attack was big. */
async function spinBoard() {
  const b = await board(
    [placed("spinner", 2, 2), placed("orc", 4, 2, 1), placed("knight", 0, 0)],
    {},
    {},
    [],
    BANNER_ART,
  );
  const shoot = () => {
    b.advance(2000); // the last one's banner gone
    b.game.handleTileClick(2, 2);
    b.game.handleTileClick(4, 2);
    const damage = /attacks orc for (\d+)/.exec(b.log.at(-1)!)?.[1];
    return [Number(damage), b.frames.at(-1)!.banners.length > 0];
  };
  return { ...b, shoot };
}

test("a unit's attacks in a row each add its RepeatedAttackBonus, enough here to make the second a big attack, banner and all", async () => {
  const { shoot } = await spinBoard();
  deepEqual(shoot(), [100, false]);
  deepEqual(shoot(), [165, true]);
  deepEqual(shoot(), [230, true]);
});

test("any other action between a unit's attacks, or a new turn, starts its run again; undo brings the run back", async () => {
  let { game, shoot } = await spinBoard();
  shoot();
  game.handleTileClick(0, 0);
  game.handleTileClick(0, 1); // the knight walks
  deepEqual(shoot(), [100, false], "after a move");
  shoot();
  game.endTurn();
  deepEqual(shoot(), [100, false], "on a new turn");
  ({ game, shoot } = await spinBoard());
  shoot();
  shoot();
  game.undo();
  deepEqual(shoot(), [165, true], "undoing the second leaves the first");
});

test("a backstab swings with the attacker's Ability clip, fires no shot, and hits four times as hard; from the front it's the plain swing", async () => {
  const swing = async (from: number) => {
    const { game, log, clip, unit, advance } = await board(
      [placed("stabber", from, 2), placed("orc", 2, 2, 1)],
      {},
      {},
      [],
      { ...PUPPET_ART, ...PROJECTILE_ART },
      ["stabber"],
    );
    game.handleTileClick(from, 2);
    game.handleTileClick(2, 2);
    const damage = Number(/attacks orc for (\d+)/.exec(log.at(-1)!)?.[1]);
    const swung = clip(unit("stabber"));
    // A shot would be in the air at 0.3s off the Ability clip's 0.2s Attack
    // tag, or at 0.6s off the plain swing's 0.5s one.
    const inAir = [advance(300), advance(300)].some(
      (frame) => frame.projectiles.length > 0,
    );
    return [swung, damage, inAir];
  };
  deepEqual(await swing(4), ["Ability", 800, false], "from behind");
  deepEqual(await swing(0), ["Attack", 200, true], "from the front");
});

test("an ordinary attack has no banner", async () => {
  const { game, frames } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1)],
    {},
    {},
    [],
    BANNER_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(frames.at(-1)!.banners, []);
});

test("with no banner font nothing is drawn, and undo takes a banner away", async () => {
  let { game, frames } = await ragingBoard("knight", {});
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(frames.at(-1)!.banners, [], "no font");

  ({ game, frames } = await ragingBoard());
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(frames.at(-1)!.banners.length, 1);
  game.undo();
  deepEqual(frames.at(-1)!.banners, []);
});

// --- the necromancer ---------------------------------------------------------

/** A necromancer two tiles from a knocked-out orc, with a knocked-out knight of its own nearby. */
const NECROPOLIS = [
  placed("necromancer", 1, 2),
  placed("orc", 3, 2, 1, { knockedOut: true }),
  placed("knight", 1, 3, 0, { knockedOut: true }),
];
const necroBoard = () =>
  board(NECROPOLIS, {}, {}, [], { ...PUPPET_ART, ...PROJECTILE_ART }, [
    "necromancer",
    "orc",
    "phantom",
  ]);
/** The unit standing on (x, y). */
const standingAt = (game: GameController, x: number, y: number) =>
  game.game.units.find((u) => u.x === x && u.y === y && !u.knockedOut);

test("a necromancer can take aim at a knocked-out body, the enemy's or its own side's", async () => {
  const { game } = await board(NECROPOLIS);
  game.handleTileClick(1, 2);
  deepEqual(game.attackTargets.map((u) => u.typeName).sort(), [
    "knight",
    "orc",
  ]);
});

test("raising a body stomps it and stands a phantom up in its place, on the necromancer's side", async () => {
  const { game, log, unit } = await board(NECROPOLIS);
  const body = unit("orc");
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  equal(game.game.units.includes(body), false, "stomped off the board");
  equal(game.game.stompCount, 1);
  const phantom = standingAt(game, 3, 2)!;
  deepEqual(
    [phantom.typeName, phantom.player, phantom.hp],
    ["phantom", 0, 100],
  );
  ok(log.includes("necromancer raises a phantom from orc. AP: 4"));
});

test("with art, a necromancer raises with its Ability clip and no bolt, the phantom appearing with its burst as the body goes, at the clip's Attack tag", async () => {
  const { game, frames, clip, advance } = await necroBoard();
  const necro = game.game.units.find((u) => u.typeName === "necromancer")!;
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  equal(clip(necro), "Ability", "not its attack");
  const phantom = standingAt(game, 3, 2)!;
  equal(frames.at(-1)!.unitOpacity.get(phantom.id), 0, "not there yet");
  advance(150);
  ok(heard("sound/Test_Raise.mp3"), "the clip's own sound");
  advance(40);
  equal(frames.at(-1)!.unitOpacity.get(phantom.id), 0);
  equal(heard(STOMP), false);

  advance(20); // 0.21s: the Ability clip's 0.2s Attack tag
  equal(frames.at(-1)!.unitOpacity.get(phantom.id), undefined, "shown");
  equal(clip(phantom), "Revived");
  ok(heard(STOMP), "the body taken at the same moment");
  deepEqual(frames.at(-1)!.projectiles, [], "no bolt");
  await new Promise((resolve) => setImmediate(resolve));
  const [burst] = advance(10).castEffects;
  deepEqual([burst!.x, burst!.y], [3, 2]);
  advance(500); // past the 0.5s Revived clip
  equal(clip(phantom), "IdleFull");
});

test("a raise finishes 0.07s after the Ability clip, so a stomp challenge it wins ends then", async () => {
  const { game, outcomes, advance } = await board(
    NECROPOLIS,
    {},
    {
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: { main: [node("onStomp", {}, [node("victory")])] },
      },
    },
    [],
    PUPPET_ART,
    ["necromancer"],
  );
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  equal(game.game.gameOver, "victory", "won as far as the rules go");
  advance(365); // 0.06s before the 0.3s clip, 0.01s after it: 0.37s
  deepEqual(outcomes, []);
  advance(10);
  deepEqual(outcomes, ["victory"]);
});

test("a raging necromancer still raises with its Ability clip: no big attack, no banner", async () => {
  const { game, frames, clip } = await board(
    NECROPOLIS,
    {},
    { hand: ["rage"] },
    [],
    { ...PUPPET_ART, ...BANNER_ART },
    ["necromancer"],
  );
  game.handleHandClick(0);
  game.handleTileClick(1, 2);
  const necro = game.game.units.find((u) => u.typeName === "necromancer")!;
  ok(isBigAttack(game.game, necro), "an attack now would be big");
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  equal(clip(necro), "Ability");
  deepEqual(frames.at(-1)!.banners, []);
});

test("a necromancer's bodies take the second attack reticle, a standing enemy the first", async () => {
  const { game, frames } = await board(
    [...NECROPOLIS, placed("orc", 1, 1, 1)],
    {},
    {},
    [],
    { "AttackReticle2.png": { w: 143, h: 147 } },
  );
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`).sort();
  game.handleTileClick(1, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["orc@1,1"]);
  deepEqual(at(frame.raiseTargets), ["knight@1,3", "orc@3,2"]);
  ok(srcOf(frame.raiseTargetRingImage).endsWith("/AttackReticle2-hd.png"));
});

test("a wraith's bodies keep the plain attack reticle: it consumes them, it doesn't raise them", async () => {
  const { game, frames } = await board(GRAVEYARD);
  game.handleTileClick(2, 2);
  const frame = frames.at(-1)!;
  equal(frame.attackTargets.length, 2);
  deepEqual(frame.raiseTargets, []);
});

test("an axe thrower's targets above half health take the second attack reticle, a Wounded one the first", async () => {
  const { game, frames } = await board(
    [
      placed("axethrower", 1, 2),
      placed("orc", 3, 2, 1),
      placed("orc", 1, 0, 1, { healthFraction: 0.5 }),
    ],
    {},
    {},
    [],
    { "AttackReticle2.png": { w: 143, h: 147 } },
  );
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`);
  game.handleTileClick(1, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["orc@1,0"]);
  deepEqual(at(frame.raiseTargets), ["orc@3,2"]);
});

/** An axe thrower at (1,2), with art, carrying `gear`, throws at `target` on (3,2). */
/** `attacker` at (1,2), with art, carrying `gear`, attacks `target`. */
async function strike(
  attacker: string,
  target: PreplacedUnit,
  gear: string[] = [],
) {
  const b = await board(
    [placed(attacker, 1, 2), target],
    {},
    { hand: gear },
    [],
    { ...PUPPET_ART, ...PROJECTILE_ART },
    [attacker],
  );
  gear.forEach((_, i) => {
    b.game.handleHandClick(i);
    b.game.handleTileClick(1, 2);
  });
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(target.x, target.y);
  return { ...b, striker: b.unit(attacker) };
}

/** An axe thrower at (1,2), with art, carrying `gear`, throws at `target` on (3,2). */
async function axeThrow(target: PreplacedUnit, gear: string[] = []) {
  const b = await strike("axethrower", target, gear);
  return { ...b, axe: b.striker };
}

test("an axe thrower whose throw leaves its target above half throws with its Ability clip, and its axe still flies", async () => {
  const { clip, axe, unit, frames, advance } = await axeThrow(
    placed("orc", 3, 2, 1),
  );
  equal(clip(axe), "Ability");
  equal(unit("orc").hp, 600, "the 200 bonus landed too");
  advance(210); // past the Ability clip's 0.2s Attack tag
  equal(frames.at(-1)!.projectiles.length, 1, "the axe in the air");
});

test("an axe thrower's Ability clip spawns its effects on its tile, facing its target, each once", async () => {
  const { advance } = await axeThrow(placed("orc", 3, 2, 1));
  await settle();
  deepEqual(advance(90).castEffects, [], "not before 0.1s");
  advance(20);
  await settle();
  const [charge, ...rest] = advance(0).castEffects;
  deepEqual(rest, []);
  deepEqual([charge!.x, charge!.y, charge!.facing], [1, 2, 1]);
  advance(50); // 0.16s: the spark on its bone, from the clip itself
  await settle();
  equal(advance(0).castEffects.length, 2, "and the charge-up not again");
});

test("a cut-down attacker's Ability clip effects load with the board", async () => {
  const fetched = recordFetches();
  await board([placed("axethrower", 1, 2)], {}, {}, [], PUPPET_ART, [
    "axethrower",
  ]);
  ok(fetched.some((url) => url.endsWith("/fx/axeCharge.Puppet")));
});

test("a cut-down throw that takes its target down to half still plays the Ability clip", async () => {
  const { clip, axe, unit } = await axeThrow(
    placed("orc", 3, 2, 1, { healthFraction: 0.9 }),
  );
  equal(clip(axe), "Ability");
  equal(unit("orc").hp, 500, "900 less 200 + 200");
});

test("a throw at a Wounded target gets no bonus and plays the plain clip", async () => {
  const { clip, axe, unit } = await axeThrow(
    placed("orc", 3, 2, 1, { healthFraction: 0.5 }),
  );
  equal(clip(axe), "Attack");
  equal(unit("orc").hp, 300, "500 less 200");
});

test("a raging axe thrower's cut-down throw is its AttackBig", async () => {
  const { clip, axe, game } = await axeThrow(placed("ogre", 3, 2, 1), ["rage"]);
  equal(game.game.units.find((u) => u.typeName === "ogre")!.hp, 3200);
  equal(clip(axe), "AttackBig");
});

test("a warrior's Wounded targets take the second attack reticle, a healthier one the first", async () => {
  const { game, frames } = await board(
    [
      placed("executioner", 1, 2),
      placed("orc", 2, 2, 1, { healthFraction: 0.5 }),
      placed("orc", 1, 3, 1),
    ],
    {},
    {},
    [],
    { "AttackReticle2.png": { w: 143, h: 147 } },
  );
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`);
  game.handleTileClick(1, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["orc@1,3"]);
  deepEqual(at(frame.raiseTargets), ["orc@2,2"]);
});

test("a warrior executes a Wounded unit - knocked out whatever its HP - with its Ability clip", async () => {
  const { clip, striker, unit } = await strike(
    "executioner",
    placed("orc", 2, 2, 1, { healthFraction: 0.5 }),
  );
  equal(clip(striker), "Ability");
  const orc = unit("orc");
  deepEqual([orc.hp, orc.knockedOut], [0, true]);
});

test("a warrior's swing at a healthier unit is an ordinary hit with its plain clip", async () => {
  const { clip, striker, unit } = await strike(
    "executioner",
    placed("orc", 2, 2, 1),
  );
  equal(clip(striker), "Attack");
  equal(unit("orc").hp, 700);
});

test("a warrior that knocks out a healthy unit with an ordinary hit swings its plain clip", async () => {
  const { clip, striker, unit } = await strike(
    "executioner",
    placed("phantom", 2, 2, 1),
  );
  equal(unit("phantom"), undefined, "gone: 300 into its 100");
  equal(clip(striker), "Attack");
});

test("a raging warrior's execution is its AttackBig", async () => {
  const { clip, striker, unit } = await strike(
    "executioner",
    placed("orc", 2, 2, 1, { healthFraction: 0.5 }),
    ["rage"],
  );
  equal(unit("orc").knockedOut, true);
  equal(clip(striker), "AttackBig");
});

test("an execution a 100% block stops keeps the plain clip", async () => {
  const { clip, striker, unit } = await strike(
    "executioner",
    placed("wall", 2, 2, 1, { healthFraction: 0.5 }),
  );
  deepEqual([unit("wall").hp, unit("wall").knockedOut], [500, false]);
  equal(clip(striker), "Attack");
});

test("an executing attacker's Ability clip effects load with the board", async () => {
  const fetched = recordFetches();
  await board([placed("executioner", 1, 2)], {}, {}, [], PUPPET_ART, [
    "executioner",
  ]);
  ok(fetched.some((url) => url.endsWith("/fx/axeCharge.Puppet")));
});

/** A sifu at (1,2) and a disciple at (2,3), with art, beside an ogre at (2,2) - and a combo number for each step. */
async function comboBoard() {
  const b = await board(
    [placed("sifu", 1, 2), placed("disciple", 2, 3), placed("ogre", 2, 2, 1)],
    {},
    {},
    [],
    {
      ...PUPPET_ART,
      ...Object.fromEntries(
        [2, 3, 4, 5, 6, 7].map((n) => [`test/combo${n}.png`, { w: 10, h: 10 }]),
      ),
    },
    ["sifu", "disciple"],
  );
  /** The unit on (x, y) strikes the ogre. */
  const strikeFrom = (x: number, y: number) => {
    b.game.handleTileClick(x, y);
    b.game.handleTileClick(2, 2);
  };
  return { ...b, strikeFrom, ogre: b.unit("ogre") };
}

test("a Shaolin unit striking an enemy another struck this turn combos: 200 more, its AttackBig, and the number 2 where it lands", async () => {
  const { strikeFrom, ogre, unit, clip, advance } = await comboBoard();
  strikeFrom(1, 2);
  equal(clip(unit("sifu")), "Attack", "the first strike is no combo");
  equal(ogre.hp, 3700);
  advance(3000);
  await settle();
  deepEqual(advance(10).castEffects, [], "and shows no number");

  strikeFrom(2, 3);
  equal(clip(unit("disciple")), "AttackBig");
  equal(ogre.hp, 3200, "300 + 200");
  await settle();
  deepEqual(advance(499).castEffects, [], "not before the hit");
  const [number, ...rest] = advance(10).castEffects;
  deepEqual(rest, []);
  deepEqual(
    [number!.x, number!.y, number!.layer, pictureOf(number!.pose)],
    [2, 2, "front", "combo2-hd.png"],
  );
});

test("the combo potion heals its ally, and makes its next strike a combo of 2 - its AttackBig and the number - and that strike uses it up", async () => {
  const { game, unit, clip, advance } = await board(
    [placed("sifu", 1, 2, 0, { healthFraction: 0.5 }), placed("ogre", 2, 2, 1)],
    {},
    { hand: ["comboPotion"] },
    [],
    {
      ...PUPPET_ART,
      ...Object.fromEntries(
        [2, 3, 4, 5, 6, 7].map((n) => [`test/combo${n}.png`, { w: 10, h: 10 }]),
      ),
    },
    ["sifu"],
  );
  const [sifu, ogre] = [unit("sifu"), unit("ogre")];
  game.handleHandClick(0);
  game.handleTileClick(1, 2);
  equal(sifu.hp, sifu.maxHp, "healed");
  deepEqual(buffNames(sifu), ["comboPotion"]);
  advance(3000);

  game.handleTileClick(1, 2);
  game.handleTileClick(2, 2);
  equal(clip(sifu), "AttackBig", "a first strike, but a combo of 2");
  equal(ogre.hp, 4000 - (300 + 200));
  deepEqual(buffNames(sifu), [], "used up");
  await settle();
  advance(499);
  const [number] = advance(10).castEffects;
  equal(pictureOf(number!.pose), "combo2-hd.png");
});

test("a Shaolin combo past its seventh step still strikes harder, but shows no number", async () => {
  const { strikeFrom, ogre, unit, clip, advance } = await comboBoard();
  // Seven others have struck it this turn, and it's big enough to take it.
  ogre.buffs = [90, 91, 92, 93, 94, 95, 96].map((sourceUnitId) => ({
    spec: COMBO,
    sourceUnitId,
  }));
  ogre.hp = ogre.maxHp = 20000;
  strikeFrom(1, 2);
  equal(clip(unit("sifu")), "AttackBig");
  equal(ogre.hp, 20000 - (300 + 200 * 2 ** 6));
  await settle();
  advance(510);
  await settle();
  deepEqual(advance(10).castEffects, []);
});

/** The combo board again, with the ogre drawn and the wisps' art: `wisps(ms)` moves on `ms` and says how opaque each of the ogre's wisps is - see WISP_XML. */
async function wispBoard() {
  const b = await board(
    [placed("sifu", 1, 2), placed("disciple", 2, 3), placed("ogre", 2, 2, 1)],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["sifu", "disciple", "ogre"],
  );
  const ogre = b.unit("ogre");
  const strikeFrom = (x: number, y: number) => {
    b.game.handleTileClick(x, y);
    b.game.handleTileClick(2, 2);
  };
  const wisps = (ms: number) =>
    (b.advance(ms).auraPoses.get(ogre.id) ?? []).map((a) => a.pose[0]!.alpha);
  return { ...b, ogre, strikeFrom, wisps };
}
const nearAll = (actual: number[], expected: number[]) => {
  equal(actual.length, expected.length);
  expected.forEach((e, i) => near(actual[i]!, e));
};

test("a unit the Shaolin strike wears a wisp for each combo debuff, spaced evenly round their loop - each spinning in with its Play, then into its place", async () => {
  const { strikeFrom, wisps, advance } = await wispBoard();
  deepEqual(wisps(10), [], "none yet");

  strikeFrom(1, 2);
  // It comes as the hit lands, 0.5s in (FUN_00435120 at 0x42ed9c).
  deepEqual(wisps(10), [], "not before the hit");
  deepEqual(wisps(490), [0.25], "the first spins in");
  // Halfway through the 0.15s glide from Play's end into the loop:
  // 0.075s into the loop (0.0375) mixed half and half with Play's 0.25.
  nearAll(wisps(575), [0.14375]);
  // Play's 0.5s, then 0.66s into the 2s loop.
  nearAll(wisps(585), [0.33]);
  advance(3000);
  await settle();

  strikeFrom(2, 3);
  equal(wisps(10).length, 1, "just the first, until the second hit");
  deepEqual(wisps(490), [0.25, 0.25], "both spin in again");
  // Half a loop apart: the second starts its loop 1s in.
  nearAll(wisps(1160), [0.33, 0.83]);
});

test("the wisps go with their debuffs as the turn ends, each playing its exit - its own lower-case death clip - then gone", async () => {
  const { game, strikeFrom, wisps, advance } = await wispBoard();
  strikeFrom(1, 2);
  wisps(10);
  advance(3000);
  game.endTurn();
  deepEqual(wisps(10), [0.75]);
  deepEqual(wisps(500), []);
});

/** The Monk beside two enemies, with `hearts(unit, ms)` moving on `ms` and saying how opaque each heart on `unit` is - see WISP_XML. */
async function heartBoard() {
  const b = await board(
    [placed("abbot", 2, 2), placed("ogre", 3, 2, 1), placed("orc", 2, 3, 1)],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["abbot", "ogre", "orc"],
  );
  const hearts = (target: Unit, ms: number) =>
    (b.advance(ms).auraPoses.get(target.id) ?? [])
      .filter((a) => a.zOrder === 900)
      .map((a) => a.pose[0]!.alpha);
  return { ...b, hearts };
}

test("the Monk's heart fades off its last target as his hit lands on a new one, and comes up on that", async () => {
  const { game, unit, hearts, advance } = await heartBoard();
  const [ogre, orc] = [unit("ogre"), unit("orc")];
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  hearts(ogre, 10);
  advance(3000);
  await settle();
  equal(hearts(ogre, 10).length, 1, "on its first target");

  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(hearts(ogre, 10).length, 1, "still there before the hit");
  ok(hearts(ogre, 480)[0]! < 0.75);
  equal(hearts(orc, 0).length, 0, "not on the new one yet");
  // The hit lands 0.5s in: its Death clip, at 0.75, for 0.5s, then gone.
  deepEqual(hearts(ogre, 20), [0.75]);
  deepEqual(hearts(orc, 0), [0.25], "and it spins in on the new target");
  deepEqual(hearts(ogre, 490), [0.75]);
  deepEqual(hearts(ogre, 20), []);
});

test("an undo puts the heart straight back, with no fade", async () => {
  const { game, unit, hearts, advance } = await heartBoard();
  const ogre = unit("ogre");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  hearts(ogre, 10);
  advance(3000);
  await settle();
  game.undo();
  deepEqual(hearts(ogre, 10), []);
});

test("two Monks' debuffs on one unit show one heart, and it stays while either does", async () => {
  const { unit, hearts } = await heartBoard();
  const ogre = unit("ogre");
  hearts(ogre, 10);
  ogre.buffs.push(
    { spec: MONK_DEBUFF, sourceUnitId: 98 },
    { spec: MONK_DEBUFF, sourceUnitId: 99 },
  );
  equal(hearts(ogre, 10).length, 1);
  ogre.buffs.pop();
  equal(hearts(ogre, 1000).length, 1);
});

/** The Monk beside a shielded ogre and a bare orc, with `shields(unit, ms)` moving on `ms` and saying how opaque each shield on `unit` is - see WISP_XML. */
async function shieldBoard() {
  const b = await board(
    [
      placed("abbot", 2, 2),
      placed("ogre", 3, 2, 1, { equip: ["shield"] }),
      placed("orc", 2, 3, 1),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["abbot", "ogre", "orc"],
  );
  const shields = (target: Unit, ms: number) =>
    (b.advance(ms).auraPoses.get(target.id) ?? [])
      .filter((a) => a.zOrder === 800)
      .map((a) => a.pose[0]!.alpha);
  return { ...b, shields };
}

test("a shield breaks as the hit lands: its Death clip plays through once, with its shatter, then it's gone", async () => {
  const { game, unit, shields } = await shieldBoard();
  const ogre = unit("ogre");
  equal(shields(ogre, 10).length, 1, "worn from the start");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const whole = shields(ogre, 10);
  ok(whole[0]! < 0.75, "still whole at the click");
  deepEqual(shields(ogre, 480), whole, "stopped there, until the hit");
  equal(timesHeard(SHATTER), 0);
  // The hit lands 0.5s in: its Death clip, at 0.75, for 0.5s, then gone.
  deepEqual(shields(ogre, 20), [0.75]);
  equal(timesHeard(SHATTER), 1, "shatters as it breaks");
  deepEqual(shields(ogre, 490), [0.75]);
  equal(timesHeard(SHATTER), 1, "once");
  deepEqual(shields(ogre, 20), []);
  deepEqual(shields(ogre, 1000), []);
  equal(timesHeard(SHATTER), 1);
});

test("an undo puts a broken shield straight back, with no shards, sound or entrance", async () => {
  const { game, unit, shields, advance } = await shieldBoard();
  const ogre = unit("ogre");
  shields(ogre, 10);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  shields(ogre, 10);
  advance(3000);
  await settle();
  game.undo();
  const [alpha] = shields(ogre, 10);
  ok(alpha !== undefined && alpha !== 0.25 && alpha !== 0.75, "just its Idle");
  equal(timesHeard(SHATTER), 1, "only the break itself");
});

test("a shield going on comes in with its Play, and doesn't shatter", async () => {
  const { unit, shields } = await shieldBoard();
  const orc = unit("orc");
  deepEqual(shields(orc, 10), []);
  orc.buffs.push({ spec: SHIELDS, sourceUnitId: 98 });
  deepEqual(shields(orc, 10), [0.25]);
  equal(timesHeard(SHATTER), 0);
});

/** A knight wearing `item`, beside an orc, and an orc carrying nothing but the art's reason to load. */
async function glowBoard(item: string, zOrder: number) {
  const b = await board(
    [
      placed("knight", 2, 2, 0, { equip: [item] }),
      placed("orc", 3, 2, 1),
      placed("knight", 2, 4, 0),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight", "orc"],
  );
  const [wearer, , bare] = b.game.game.units;
  const on = (u: Unit, ms: number) =>
    (b.advance(ms).auraPoses.get(u.id) ?? []).filter(
      (a) => a.zOrder === zOrder,
    );
  return { ...b, wearer: wearer!, bare: bare!, on };
}

for (const [item, aura, zOrder, squashes] of [
  ["scrollGlow", "Power", 70, true],
  ["meatGlow", "PowerSmall", 71, false],
  ["potionGlow", "ComboPotionAura", 72, true],
] as const) {
  test(`a spent ${aura} glow goes at the click, not at the hit, fading out from where it stopped`, async () => {
    const { game, wearer, on, advance } = await glowBoard(item, zOrder);
    advance(1000);
    equal(on(wearer, 10).length, 1);
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
    deepEqual(wearer.buffs, []);
    const start = on(wearer, 0);
    const alpha = start[0]!.pose[0]!.alpha;
    ok(alpha > 0);
    const halfway = on(wearer, 100);
    near(halfway[0]!.pose[0]!.alpha, alpha * 0.8);
    if (squashes) {
      deepEqual(start[0]!.squash, { x: 1, y: 1, about: { x: 5, y: -15 } });
      const { x, y } = halfway[0]!.squash!;
      near(x, 0.65);
      near(y, 2);
    } else {
      equal(halfway[0]!.squash, undefined);
    }
    const late = on(wearer, 300);
    near(late[0]!.pose[0]!.alpha, alpha * 0.2);
    if (squashes) {
      near(late[0]!.squash!.x, 0.3, "held once there");
      near(late[0]!.squash!.y, 3);
    }
    equal(on(wearer, 100).length, 0, "gone");
  });
}

test("a scroll's glow comes in squashed, back to normal over 0.15s", async () => {
  const { bare, on } = await glowBoard("scrollGlow", 70);
  deepEqual(on(bare, 10), []);
  bare.buffs.push({ spec: SCROLL_GLOW, sourceUnitId: bare.id });
  const at = (ms: number) => on(bare, ms)[0]!.squash;
  deepEqual(at(1), { x: 0.5, y: 2, about: { x: 5, y: -15 } });
  const halfway = at(75)!;
  near(halfway.x, 0.75);
  near(halfway.y, 1.5);
  equal(at(75), undefined);
});

test("a buff's aura with no Death clip stops at the click and fades from that pose as the hit lands", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1)],
    {},
    // A scroll in hand loads the Weaken aura's art with the board.
    { hand: ["scroll"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  knight.buffs = [{ ...SPENT_FOCUS, sourceUnitId: knight.id }];
  const alpha = (ms: number) =>
    advance(ms).auraPoses.get(knight.id)![0]!.pose[0]!.alpha;
  alpha(0); // Seen, playing its entrance...
  alpha(1000); // ...and on its Idle, whose alpha goes on rising.
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const stopped = alpha(1);
  ok(stopped > 0);
  equal(alpha(498), stopped, "held still through the windup");
  equal(alpha(1), stopped, "the hit: from just there");
  near(alpha(250), stopped / 2);
});

test("a hit that knocks a unit out brings its stars in with Play as it lands", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight", "orc"],
  );
  const orc = unit("orc");
  const stars = (ms: number) =>
    (advance(ms).auraPoses.get(orc.id) ?? [])
      .filter((a) => a.zOrder === 1)
      .map((a) => a.pose[0]!.alpha);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const seen = Array.from({ length: 40 }, () => stars(50));
  const first = seen.findIndex((s) => s.length > 0);
  ok(first > 0, "none before the hit");
  deepEqual(seen[first], [0.25], "Play");
  ok(seen.at(-1)![0]! !== 0.25, "then its Idle");
});

test("a stomped body's knocked-out stars play their Death, and it doesn't take up its own aura again", async () => {
  const b = await board(
    [placed("sifu", 1, 2), placed("paladin", 2, 2, 1, { knockedOut: true })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["sifu", "paladin"],
  );
  const body = b.unit("paladin");
  const onLayer = (frame: RenderState, z: number) =>
    (frame.auraPoses.get(body.id) ?? [])
      .filter((a) => a.zOrder === z)
      .map((a) => a.pose[0]!.alpha);
  equal(onLayer(b.advance(10), 1).length, 1, "first seen, just there");
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(2, 2); // walks onto it
  const frames = Array.from({ length: 30 }, () => b.advance(50));
  const stars = frames.map((f) => onLayer(f, 1));
  const exit = stars.findIndex((s) => s[0] === 0.75);
  ok(exit > 0, "there until it's stomped");
  deepEqual(stars.slice(exit, exit + 10), Array(10).fill([0.75]));
  deepEqual(stars.slice(exit + 10), Array(20 - exit).fill([]));
  deepEqual(
    frames.flatMap((f) => onLayer(f, -10)),
    [],
    "no Defiance on a body",
  );
});

test("an aura on a stomped body plays its Death clip on: the body's still carrying the buff, but its slots are clearing", async () => {
  const b = await board(
    [
      placed("sifu", 1, 2),
      placed("ogre", 2, 2, 1, { knockedOut: true, equip: ["risingCharm"] }),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["sifu", "ogre"],
  );
  const body = b.unit("ogre");
  const exit = (ms: number) =>
    (b.advance(ms).auraPoses.get(body.id) ?? [])
      .filter((a) => a.zOrder === 801)
      .map((a) => a.pose[0]?.alpha ?? 0); // Clear parts drop out of a pose.
  exit(10);
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(2, 2); // walks onto it
  equal(body.buffs.length, 1, "still on it, in the rules");
  const seen = Array.from({ length: 30 }, () => exit(50));
  const atFirst = seen.findIndex((a) => a[0] === 0);
  ok(atFirst > 0, "its Death clip, from the start");
  ok(seen[atFirst + 5]![0]! > 0, "and on through it");
});

test("a paladin knocked out fades her own ring away as the hit lands", async () => {
  const { game, unit, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("paladin", 3, 2, 1, { healthFraction: 0.1 }),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight", "paladin"],
  );
  const paladin = unit("paladin");
  const ring = (ms: number) =>
    (advance(ms).auraPoses.get(paladin.id) ?? []).filter(
      (a) => a.zOrder === -10,
    );
  equal(ring(10).length, 1);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(ring(490).length, 1, "before the hit");
  const start = ring(10);
  equal(start.length, 1, "on its way out");
  ok(ring(250)[0]!.pose[0]!.alpha < start[0]!.pose[0]!.alpha, "going");
  // A knockout slows the clock for a moment, so step on past it.
  deepEqual(Array.from({ length: 40 }, () => ring(100)).at(-1), [], "gone");
});

test("a ring stays through the walk off its square, and plays its Death as the unit lands", async () => {
  const { game, unit, advance } = await board(
    [placed("knight", 2, 0)],
    {},
    { premiumTiles: [{ type: "Resist", x: 2, y: 0 }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = unit("knight");
  const ring = (ms: number) =>
    (advance(ms).auraPoses.get(knight.id) ?? [])
      .filter((a) => a.zOrder === 1000)
      .map((a) => a.pose[0]!.alpha);
  equal(ring(10).length, 1, "on the square");
  game.handleTileClick(2, 0);
  game.handleTileClick(2, 2);
  const seen = Array.from({ length: 130 }, () => ring(10));
  const exit = seen.findIndex((r) => r[0] === 0.75);
  ok(exit > 10, "there for the walk");
  ok(seen.slice(0, exit).every((r) => r.length === 1 && r[0]! < 0.75));
  deepEqual(seen.slice(exit, exit + 49), Array(49).fill([0.75]));
  deepEqual(seen.at(exit + 51), []);
});

/** A knight at (2,0), and how opaque each ring on it is `ms` from now - see WISP_XML. */
async function ringBoard(square: { x: number; y: number }) {
  const b = await board(
    [placed("knight", 2, 0)],
    {},
    { premiumTiles: [{ type: "Resist", ...square }] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight"],
  );
  const knight = b.unit("knight");
  const ring = (ms: number) =>
    (b.advance(ms).auraPoses.get(knight.id) ?? [])
      .filter((a) => a.zOrder === 1000)
      .map((a) => a.pose[0]!.alpha);
  return { ...b, ring };
}

test("an undo cuts a ring's exit short, and puts the ring straight back", async () => {
  const { game, ring } = await ringBoard({ x: 2, y: 0 });
  ring(10);
  game.handleTileClick(2, 0);
  game.handleTileClick(2, 2);
  const seen = Array.from({ length: 80 }, () => ring(10));
  ok(
    seen.some((r) => r[0] === 0.75),
    "on its way out",
  );
  game.undo();
  const back = ring(1);
  equal(back.length, 1, "the ring, with no exit beside it");
  ok(back[0]! !== 0.75);
});

test("an undo of a walk onto a square doesn't send that square's ring off", async () => {
  const { game, ring, advance } = await ringBoard({ x: 2, y: 2 });
  deepEqual(ring(10), []);
  game.handleTileClick(2, 0);
  game.handleTileClick(2, 2);
  advance(3000);
  equal(ring(10).length, 1, "on the square");
  await settle();
  game.undo();
  deepEqual(ring(1), []);
});

test("a stomped body's wisps go as its Death starts, each playing its exit, rather than circling while it fades", async () => {
  const b = await board(
    [placed("sifu", 1, 2), placed("ogre", 2, 2, 1, { knockedOut: true })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["sifu", "ogre"],
  );
  const ogre = b.unit("ogre");
  ogre.buffs.push({ spec: COMBO, sourceUnitId: 99 });
  const wisps = (ms: number) =>
    (b.advance(ms).auraPoses.get(ogre.id) ?? [])
      .filter((a) => a.zOrder === 1000)
      .map((a) => a.pose[0]!.alpha);
  wisps(10);
  b.advance(3000);
  equal(wisps(10).length, 1, "a body wears its wisps");
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(2, 2); // walks onto it
  // 50ms at a time: circling on its loop until the stomp lands, then
  // its 0.5s exit, then nothing - while the body is still fading.
  const seen = Array.from({ length: 30 }, () => wisps(50));
  const exit = seen.findIndex((w) => w[0] === 0.75);
  ok(exit > 0, "circling until it's stomped");
  ok(seen[exit - 1]![0]! < 0.75);
  deepEqual(seen.slice(exit, exit + 10), Array(10).fill([0.75]));
  deepEqual(seen.slice(exit + 10), Array(20 - exit).fill([]));
});

test("a unit with more combo debuffs than MaxCount still shows five wisps", async () => {
  const { ogre, wisps } = await wispBoard();
  ogre.buffs = [90, 91, 92, 93, 94, 95].map((sourceUnitId) => ({
    spec: COMBO,
    sourceUnitId,
  }));
  equal(wisps(10).length, 5);
});

test("a wisp whose Idle has no length holds that clip's opening frame once it's spun in, as a still aura does", async () => {
  const ours = globalThis.fetch;
  globalThis.fetch = ((input: unknown) =>
    String(input).endsWith("/wisp/Idle.PuppetAnim")
      ? Promise.resolve(new Response(STILL_CLIP))
      : ours(input as RequestInfo)) as typeof fetch;
  restore.push(() => {
    globalThis.fetch = ours;
  });
  const { ogre, wisps } = await wispBoard();
  ogre.buffs = [90, 91].map((sourceUnitId) => ({ spec: COMBO, sourceUnitId }));
  wisps(10);
  deepEqual(wisps(1000), [1, 1]);
});

test("after an undo the wisps left just circle, with no spin-in, as the original's rebuild does", async () => {
  const { game, strikeFrom, wisps, advance } = await wispBoard();
  strikeFrom(1, 2);
  advance(3000);
  await settle();
  strikeFrom(2, 3);
  advance(3000);
  game.undo();
  const [first] = wisps(10);
  const [later] = wisps(100);
  equal(wisps(0).length, 1);
  // Play holds a steady quarter; the loop moves on.
  near(later! - first!, 0.05);
});

test("a Shaolin unit's combo debuffs come off its targets as the turn ends", async () => {
  const { game, strikeFrom, ogre, advance } = await comboBoard();
  strikeFrom(1, 2);
  advance(3000);
  strikeFrom(2, 3);
  equal(ogre.buffs.length, 2);
  game.endTurn();
  deepEqual(ogre.buffs, []);
});

test("a board with a Shaolin unit loads its combo numbers before play starts; one without doesn't", async () => {
  const combos = (urls: string[]) =>
    urls.filter((url) => url.includes("/Civ/Shaolin/Effects/Combo"));
  let fetched = recordFetches();
  await comboBoard();
  deepEqual(
    combos(fetched).map((url) => url.split("/").at(-1)),
    [2, 3, 4, 5, 6, 7].map((n) => `Combo0${n}.Puppet`),
  );
  fetched = recordFetches();
  await board([placed("executioner", 1, 2)]);
  deepEqual(combos(fetched), []);
});

test("a witch's bodies take the second attack reticle, a standing enemy the first", async () => {
  const { game, frames } = await board(
    [
      placed("witch", 1, 2),
      placed("orc", 3, 2, 1, { knockedOut: true }),
      placed("knight", 1, 4, 1),
    ],
    {},
    {},
    [],
    { "AttackReticle2.png": { w: 143, h: 147 } },
  );
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`);
  game.handleTileClick(1, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["knight@1,4"]);
  deepEqual(at(frame.raiseTargets), ["orc@3,2"]);
});

/** A witch at (1,2), with art, carrying `gear`, blows up the orc's body on (3,2), with a knight beside it on (4,2) and an ogre on (3,3). */
async function blowUp(gear: string[] = []) {
  const b = await board(
    [
      placed("witch", 1, 2),
      placed("orc", 3, 2, 1, { knockedOut: true }),
      placed("knight", 4, 2, 1),
      placed("ogre", 3, 3, 1),
    ],
    {},
    { hand: gear },
    [],
    { ...PUPPET_ART, ...PROJECTILE_ART, ...BANNER_ART },
    ["witch"],
  );
  gear.forEach((_, i) => {
    b.game.handleHandClick(i);
    b.game.handleTileClick(1, 2);
  });
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(3, 2);
  return { ...b, caster: b.unit("witch") };
}
/** The corpse explosions in `frame` - on the body's tile, `cornerY` units below its centre. */
const explosionsIn = (frame: RenderState, cornerY: number) =>
  frame.castEffects.filter(
    (e) => e.x === 3 && e.y === 2 && e.offsetUnits.y === cornerY,
  );

test("a witch blows up a body with her Ability clip and no shot: the body is stomped and each enemy around it takes half her Power", async () => {
  const { game, clip, caster, unit, advance } = await blowUp();
  equal(clip(caster), "Ability");
  equal(unit("orc"), undefined, "the body is gone");
  equal(game.game.stompCount, 1);
  deepEqual([unit("knight").hp, unit("ogre").hp], [850, 3850]);
  advance(210); // past the Ability clip's 0.2s Attack tag
  deepEqual(advance(0).projectiles, [], "no bolt");
});

test("the explosion bursts on the body as the hit lands, once for the witch and once for each unit it hit", async () => {
  const { advance } = await blowUp();
  await settle();
  deepEqual(explosionsIn(advance(190), 40), [], "not before 0.2s");
  advance(20);
  await settle();
  const bursts = explosionsIn(advance(0), 40);
  equal(bursts.length, 3, "the witch's, the knight's and the ogre's");
  deepEqual(
    bursts.map((e) => [e.layer, e.offsetUnits.x, e.facing ?? 1]),
    [
      ["front", 0, 1],
      ["front", 0, 1],
      ["front", 0, 1],
    ],
  );
});

test("a raging witch's corpse explosion is the big one, with her banner, still on her Ability clip", async () => {
  const { clip, caster, unit, advance, frames } = await blowUp(["rage"]);
  equal(clip(caster), "Ability", "not AttackBig");
  equal(unit("knight").hp, 550, "900 x 0.5");
  equal(frames.at(-1)!.banners.length, 1);
  advance(210);
  await settle();
  const frame = advance(0);
  equal(explosionsIn(frame, 40).length, 0);
  equal(explosionsIn(frame, 60).length, 3);
});

test("a witch's attack on a living unit is an ordinary one: her plain clip and her bolt, no explosion", async () => {
  const { clip, striker, advance } = await strike(
    "witch",
    placed("orc", 3, 2, 1),
  );
  equal(clip(striker), "Attack");
  advance(510); // the plain Attack lands at 0.5s
  equal(advance(0).projectiles.length, 1, "her bolt in the air");
  await settle();
  equal(explosionsIn(advance(0), 40).length, 0);
});

test("a witch's explosions and Ability clip effects load with the board", async () => {
  const fetched = recordFetches();
  await board([placed("witch", 1, 2)], {}, {}, [], PUPPET_ART, ["witch"]);
  const loaded = (path: string) =>
    fetched.some((url) => url.endsWith(`/${path}.Puppet`));
  ok(loaded("Civ/Orcs/Effects/WitchCorpseExplosion01"));
  ok(loaded("Civ/Orcs/Effects/WitchCorpseExplosionBig01"));
  ok(loaded("fx/axeCharge"));
});

test("a chieftain's lunge targets take the ability reticle, one in his reach the plain one", async () => {
  const { game, frames } = await board([
    placed("chieftain", 1, 2),
    placed("orc", 4, 2, 1),
    placed("knight", 1, 3, 1),
  ]);
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`);
  game.handleTileClick(1, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["knight@1,3"]);
  deepEqual(at(frame.lungeTargets), ["orc@4,2"]);
  deepEqual(frame.raiseTargets, []);
});

test("a chieftain with a longer reach has a target inside it take the plain reticle: that's no lunge", async () => {
  const { game, frames, unit } = await board([
    placed("chieftain", 1, 2),
    placed("orc", 3, 2, 1),
    placed("knight", 1, 4, 1),
  ]);
  const at = (units: { typeName: string }[]) => units.map((u) => u.typeName);
  unit("chieftain").buffs.push({
    spec: {
      ...buff("longer"),
      effects: [
        { kind: "modifyStat", stat: "attackRange", mode: "add", value: 1 },
      ],
    },
    sourceUnitId: 0,
  });
  game.handleTileClick(1, 2);
  deepEqual(at(frames.at(-1)!.attackTargets), ["orc", "knight"]);
  deepEqual(at(frames.at(-1)!.lungeTargets), []);
});

test("a sniper aims along his whole row: the first enemy there takes the plain reticle, not a lunge's, and one behind it shows as blocked", async () => {
  const { game, frames } = await board([
    placed("rowsniper", 0, 2),
    placed("orc", 4, 2, 1),
    placed("orc", 7, 2, 1),
    placed("orc", 5, 3, 1),
  ]);
  const at = (units: { typeName: string; x: number; y: number }[]) =>
    units.map((u) => `${u.typeName}@${u.x},${u.y}`);
  game.handleTileClick(0, 2);
  const frame = frames.at(-1)!;
  deepEqual(at(frame.attackTargets), ["orc@4,2"]);
  deepEqual(frame.lungeTargets, []);
  deepEqual(at(frame.blockedTargets), ["orc@7,2"]);
  // And the shot lands, four squares off.
  game.handleTileClick(4, 2);
  equal(game.game.units.find((u) => u.x === 4 && u.y === 2)!.hp, 700);
});

/** A chieftain on (1,2), with art, lunges at the orc on (4,2) - landing on (3,2) - with `others` on the board too. */
async function lungeAt(others: PreplacedUnit[] = [], puppets: string[] = []) {
  const b = await board(
    [placed("chieftain", 1, 2), placed("orc", 4, 2, 1), ...others],
    {},
    {},
    [],
    PUPPET_ART,
    ["chieftain", ...puppets],
  );
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(4, 2);
  return { ...b, chief: b.unit("chieftain") };
}

test("a chieftain lunges with his AttackMove: easing in from the square he left to the one beside his target, there as the blow lands", async () => {
  const { clip, chief, unit, frames, advance } = await lungeAt();
  equal(clip(chief), "AttackMove");
  deepEqual([chief.x, chief.y], [3, 2], "in the rules, there at once");
  equal(unit("orc").hp, 700, "and his blow lands from there");
  const xAt = (frame: RenderState) => frame.visualPositions.get(chief.id)!.x;
  equal(xAt(frames.at(-1)!), 1, "drawn on the square he left");
  near(xAt(advance(200)), 1 + 2 * (1 - Math.cos(Math.PI / 4)));
  near(xAt(advance(200)), 3, "on the landing square at the 0.4s hit");
});

test("a unit that's always knocked back goes on from the chieftain's lunge in his usual 0.3s - a lunge doesn't slow it", async () => {
  const b = await board(
    [placed("chieftain", 1, 2), placed("runner", 4, 2, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["chieftain", "runner"],
  );
  b.game.handleTileClick(1, 2);
  b.game.handleTileClick(4, 2);
  const runner = b.unit("runner");
  deepEqual([runner.x, runner.y], [5, 2], "in the rules, a square on");
  /** Where it's drawn: mid-shove, or on its own square once it's there. */
  const xAt = (frame: RenderState) =>
    frame.visualPositions.get(runner.id)?.x ?? runner.x;
  equal(xAt(b.advance(400)), 4, "still at the 0.4s hit");
  equal(b.clip(runner), "Damaged");
  near(xAt(b.advance(150)), 4.5, "halfway 0.15s on");
  equal(xAt(b.advance(200)), 5, "there by 0.3s on");
});

test("a chieftain with no art still lunges: beside the orc, his blow landing at once", async () => {
  const { game, unit, log } = await board([
    placed("chieftain", 1, 2),
    placed("orc", 4, 2, 1),
  ]);
  game.handleTileClick(1, 2);
  game.handleTileClick(4, 2);
  const chief = unit("chieftain");
  deepEqual([chief.x, chief.y, unit("orc").hp], [3, 2, 700]);
  ok(log.some((line) => line.startsWith("chieftain attacks orc for 300")));
});

test("a body on the square he lands on is stomped as he lands", async () => {
  const { game, advance, log } = await lungeAt([
    placed("knight", 3, 2, 1, { knockedOut: true }),
  ]);
  equal(game.game.stompCount, 1);
  equal(
    game.game.units.some((u) => u.typeName === "knight"),
    false,
    "gone from the board",
  );
  ok(log.includes("knight is stomped!"));
  advance(390);
  equal(heard(STOMP), false);
  advance(20);
  ok(heard(STOMP), "the thud as he lands, at 0.4s");
});

test("a big lunge is still his AttackMove, under his other name for it", async () => {
  await withStrings(
    {
      Entity_chieftain_PowerAttackDisplayName: "Windstorm",
      Entity_chieftain_AltPowerAttackDisplayName: "Charging Slash",
    },
    async () => {
      const { game, frames, clip, unit } = await board(
        [placed("chieftain", 1, 2), placed("orc", 4, 2, 1)],
        {},
        { hand: ["rage"] },
        [],
        { ...PUPPET_ART, ...BANNER_ART },
        ["chieftain"],
      );
      game.handleHandClick(0);
      game.handleTileClick(1, 2);
      game.handleTileClick(1, 2);
      game.handleTileClick(4, 2);
      equal(clip(unit("chieftain")), "AttackMove");
      equal(frames.at(-1)!.banners[0]!.text, "Charging Slash!");
    },
  );
});

/** A chieftain on (4,2), with art, carrying `gear`, spins at the orc beside him on (5,2), with `others` about. */
async function spinAt(
  others: PreplacedUnit[] = [],
  gear: string[] = [],
  puppets: string[] = [],
) {
  const b = await board(
    [placed("chieftain", 4, 2), placed("orc", 5, 2, 1), ...others],
    {},
    { hand: gear },
    [],
    { ...PUPPET_ART, ...BANNER_ART },
    ["chieftain", ...puppets],
  );
  gear.forEach((_, i) => {
    b.game.handleHandClick(i);
    b.game.handleTileClick(4, 2);
  });
  b.game.handleTileClick(4, 2);
  b.game.handleTileClick(5, 2);
  return { ...b, chief: b.unit("chieftain") };
}

test("the chieftain's spin hurts the squares around him - his target in full, the rest by two-thirds - and nobody two squares off", async () => {
  const { unit, clip, chief } = await spinAt([
    placed("knight", 3, 3, 1),
    placed("ogre", 6, 2, 1),
  ]);
  deepEqual(
    [unit("orc").hp, unit("knight").hp, unit("ogre").hp],
    [700, 800, 4000],
  );
  equal(clip(chief), "Ability", "two hurt: he spins");
});

test("then he draws every enemy within two squares a square in, flinching as his spin's Ability tag comes", async () => {
  const { unit, clip, frames, advance } = await spinAt(
    [placed("knight", 3, 3, 1), placed("ogre", 6, 0, 1)],
    [],
    ["ogre"],
  );
  const ogre = unit("ogre");
  deepEqual([ogre.x, ogre.y, ogre.hp], [5, 1, 4000], "in the rules, unhurt");
  const at = (frame: RenderState) => frame.visualPositions.get(ogre.id)!;
  deepEqual(at(frames.at(-1)!), { x: 6, y: 0 }, "drawn where it stood");
  advance(240);
  deepEqual(at(advance(0)), { x: 6, y: 0 }, "still, until 0.25s");
  advance(160); // 0.4s: halfway through its 0.3s magnet move
  const mid = at(advance(0));
  near(mid.x, 5.5);
  near(mid.y, 0.5);
  equal(clip(ogre), "Damaged");
});

test("a big spin draws them in over a second, not 0.3s", async () => {
  const { unit, frames, advance } = await spinAt(
    [placed("ogre", 6, 0, 1)],
    ["rage"],
    ["ogre"],
  );
  const ogre = unit("ogre");
  deepEqual([ogre.x, ogre.y], [5, 1], "in the rules, drawn in");
  /** Where it's drawn: mid-pull, or on its own square once it's there. */
  const at = (frame: RenderState) =>
    frame.visualPositions.get(ogre.id) ?? { x: ogre.x, y: ogre.y };
  deepEqual(at(frames.at(-1)!), { x: 6, y: 0 }, "drawn where it stood");
  deepEqual(at(advance(250)), { x: 6, y: 0 }, "still, until 0.25s");
  near(
    at(advance(150)).x,
    5.955,
    "at 0.4s, where 0.3s is halfway, barely started",
  );
  const mid = at(advance(350));
  near(mid.x, 5.5, "halfway at 0.75s");
  near(mid.y, 0.5);
  deepEqual(at(advance(500)), { x: 5, y: 1 }, "there at 1.25s");
});

test("which spin he plays: his plain swing for one hurt and none drawn in, his Ability when he draws one in too, Ability2 for four hurt, AbilityBig when big", async () => {
  let { clip, chief } = await spinAt();
  equal(clip(chief), "Attack", "just the orc");

  ({ clip, chief } = await spinAt([placed("ogre", 6, 0, 1)]));
  equal(clip(chief), "Ability", "one hurt, one drawn in");

  ({ clip, chief } = await spinAt([
    placed("knight", 3, 3, 1),
    placed("archer", 3, 1, 1),
    placed("ogre", 4, 3, 1),
  ]));
  equal(clip(chief), "Ability2", "four hurt");

  ({ clip, chief } = await spinAt([placed("knight", 3, 3, 1)], ["rage"]));
  equal(clip(chief), "AbilityBig");
});

test("only the other side counts as hurt: a spin that catches an ally of his too is still his plain swing", async () => {
  const { game, unit, clip } = await board(
    [placed("reckless", 4, 2), placed("orc", 5, 2, 1), placed("knight", 3, 2)],
    {},
    {},
    [],
    PUPPET_ART,
    ["reckless"],
  );
  game.handleTileClick(4, 2);
  game.handleTileClick(5, 2);
  deepEqual([unit("orc").hp, unit("knight").hp], [700, 800]);
  equal(clip(unit("reckless")), "Attack");
});

test("a unit his blow knocks back and his pull brings in again never leaves its square: it just flinches", async () => {
  const b = await board(
    [placed("chieftain", 4, 2), placed("runner", 5, 2, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["chieftain", "runner"],
  );
  b.game.handleTileClick(4, 2);
  b.game.handleTileClick(5, 2);
  const runner = b.unit("runner");
  deepEqual([runner.x, runner.y], [5, 2], "in the rules, back where it was");
  const drawn = [b.frames.at(-1)!];
  for (let ms = 0; ms < 1000; ms += 50) drawn.push(b.advance(50));
  deepEqual(
    [...new Set(drawn.map((f) => f.visualPositions.get(runner.id)?.x ?? 5))],
    [5],
  );
  ok(b.clips(runner).includes("Damaged"));
});

test("one who only draws enemies in plays his Ability when he draws one, and loads every spin's effects with the board", async () => {
  const fetched = recordFetches();
  const { game, unit, clip } = await board(
    [placed("puller", 4, 2), placed("orc", 5, 2, 1), placed("ogre", 6, 0, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["puller"],
  );
  for (const fx of ["spin", "spin2", "spinBig"]) {
    ok(
      fetched.some((url) => url.endsWith(`/fx/${fx}.Puppet`)),
      `fx/${fx} loaded`,
    );
  }
  game.handleTileClick(4, 2);
  game.handleTileClick(5, 2);
  deepEqual([unit("ogre").x, unit("ogre").y], [5, 1]);
  equal(clip(unit("puller")), "Ability");
});

test("a spin's own effect bursts on his tile, and every spin's loads with the board", async () => {
  const fetched = recordFetches();
  const { advance } = await spinAt([placed("knight", 3, 3, 1)]);
  for (const fx of ["spin", "spin2", "spinBig"]) {
    ok(
      fetched.some((url) => url.endsWith(`/fx/${fx}.Puppet`)),
      `fx/${fx} loaded`,
    );
  }
  await settle();
  deepEqual(advance(90).castEffects, [], "not before 0.1s");
  advance(20);
  await settle();
  const [burst] = advance(0).castEffects;
  deepEqual([burst!.x, burst!.y], [4, 2]);

  // Four hurt: his Ability2's.
  const four = await spinAt([
    placed("knight", 3, 3, 1),
    placed("archer", 3, 1, 1),
    placed("ogre", 4, 3, 1),
  ]);
  four.advance(110);
  await settle();
  equal(four.advance(0).castEffects.length, 1);

  // A big spin's own, from its AbilityBig.
  const big = await spinAt([placed("knight", 3, 3, 1)], ["rage"]);
  big.advance(110);
  await settle();
  equal(big.advance(0).castEffects.length, 1);
});

test("a necromancer's phantom, its clips and its spawn burst load with the board, before any is raised", async () => {
  const fetched = recordFetches();
  await necroBoard();
  ok(fetched.some((url) => url.endsWith("/test/phantom.Puppet")));
  ok(fetched.some((url) => url.endsWith("/fx/phantomSpawn.Puppet")));
});

test("undoing a raise takes the phantom away and puts the body back", async () => {
  const { game, unit, advance } = await necroBoard();
  game.handleTileClick(1, 2);
  game.handleTileClick(3, 2);
  advance(200);
  game.undo();
  equal(standingAt(game, 3, 2), undefined);
  equal(unit("orc").knockedOut, true, "the body is back");
});

// --- the wraith --------------------------------------------------------------

/** A wraith beside a knocked-out orc, with a knocked-out knight of its own behind it. */
const GRAVEYARD = [
  placed("wraith", 2, 2),
  placed("orc", 3, 2, 1, { knockedOut: true }),
  placed("knight", 1, 2, 0, { knockedOut: true }),
];
/** Which tier's picture the wraith is drawn with. */
const wraithLook = (frame: RenderState, wraith: { id: number }) =>
  Number(
    /wraith\/w(\d)-hd\.png$/.exec(
      srcOf(frame.poses.get(wraith.id)![0]!.image),
    )?.[1],
  );
const STOMP = "sound/KO_Player_Stomp.mp3";
const wraithBoard = () =>
  board(GRAVEYARD, {}, {}, [], { ...WRAITH_ART, ...PUPPET_ART }, ["wraith"]);

test("a consume's log gives the wraith's max HP with its gear on", async () => {
  const { game, log } = await board([
    placed("wraith", 2, 2, 0, { equip: ["resistHelm"] }),
    placed("orc", 3, 2, 1, { knockedOut: true }),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  ok(log.includes("wraith consumes orc (max HP 1200, Power 350). AP: 4"));
});

test("a wraith can take aim at a knocked-out body, the enemy's or its own side's", async () => {
  const { game, unit } = await board(GRAVEYARD);
  game.handleTileClick(2, 2);
  deepEqual(game.attackTargets.map((u) => u.typeName).sort(), [
    "knight",
    "orc",
  ]);
  equal(unit("knight").knockedOut, true);
});

test("consuming a body stomps it and makes the wraith stronger", async () => {
  const { game, log, unit, advance } = await board(GRAVEYARD);
  const wraith = unit("wraith");
  const body = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(game.game.units.includes(body), false, "stomped off the board");
  equal(game.game.stompCount, 1);
  equal(wraith.soulsConsumed, 1);
  equal(wraith.maxHp, 1100);
  ok(log.includes("wraith consumes orc (max HP 1100, Power 350). AP: 4"));
  advance(10);
  ok(heard(STOMP));
});

test("with art, the wraith plays Consume in its old look, then takes its next tier's look and flourishes", async () => {
  const { game, frames, unit, clip, advance } = await wraithBoard();
  const wraith = unit("wraith");
  equal(wraithLook(frames.at(-1)!, wraith), 1);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(clip(wraith), "Consume");
  equal(wraithLook(frames.at(-1)!, wraith), 1);
  equal(heard(STOMP), false);
  advance(710);
  ok(heard(STOMP), "the body is taken at the clip's 0.7s");

  let frame = advance(280); // 0.99s
  equal(clip(wraith), "Consume");
  equal(wraithLook(frame, wraith), 1, "still its old look");
  frame = advance(20); // 1.01s: the clip is over
  equal(wraithLook(frame, wraith), 2);
  equal(clip(wraith), "Ability", "the flourish");
  advance(300);
  equal(clip(wraith), "IdleFull");
});

test("a wraith at full health keeps a full bar through its consume: its max HP and health grow together", async () => {
  const { game, frames, unit, advance } = await wraithBoard();
  const wraith = unit("wraith");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(wraith.maxHp, 1100);
  const bar = (frame: RenderState) =>
    frame.displayHp.get(wraith.id) ?? wraith.hp;
  equal(bar(frames.at(-1)!), 1100, "before the body is taken");
  equal(bar(advance(700)), 1100, "as it's taken");
  equal(bar(advance(200)), 1100, "mid-way through the bar's 0.4s");
});

test("a wraith already holding three souls gains nothing more, and doesn't flourish", async () => {
  const { game, log, frames, unit, clips, advance } = await wraithBoard();
  const wraith = unit("wraith");
  wraith.soulsConsumed = 3;
  equal(wraithLook(advance(0), wraith), 4, "its top tier");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(wraith.soulsConsumed, 3);
  ok(log.includes("wraith consumes orc. AP: 4"));
  advance(1100);
  deepEqual(clips(wraith).slice(-2), ["Consume", "IdleFull"]);
  equal(wraithLook(frames.at(-1)!, wraith), 4);
});

test("undoing a consume brings the body back and the wraith's old self, at once", async () => {
  const { game, frames, unit, advance } = await wraithBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(1100);
  game.undo();
  const wraith = unit("wraith");
  deepEqual([wraith.soulsConsumed, wraith.maxHp], [0, 1000]);
  equal(unit("orc").knockedOut, true, "the body is back");
  equal(wraithLook(frames.at(-1)!, wraith), 1);
});

test("undoing back past two consumes at once shows the wraith's very first look straight away", async () => {
  const { game, frames, unit, advance } = await wraithBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // the orc's body: tier 2
  advance(1100);
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2); // the knight's body: tier 3, still mid-Consume
  game.undo();
  game.undo();
  equal(unit("wraith").soulsConsumed, 0);
  equal(wraithLook(frames.at(-1)!, unit("wraith")), 1);
});

// --- when art fails to load --------------------------------------------------
// Not just missing: the load itself goes wrong. Each piece warns and is left
// out, and the board still comes up and plays.

test("when the board's art isn't there, each piece warns that it wasn't found, and the board still comes up and plays", async () => {
  const { game, frames, unit } = await board(
    STANDARD,
    {},
    {
      boardArt: { file: "GameBoard03", gridOffsetX: 0, gridOffsetY: 0 },
      premiumTiles: [{ type: "Power", x: 4, y: 2 }],
    },
  );
  for (const text of [
    'Board art not found: "GameBoard03"',
    'Move-highlight art not found: "MovementGrid"',
    'AP wheel art not found: "ActionPoints_MetalBG.png"',
    'Hint-arrow art not found: "TutorialArrow01"',
    'Button art not found: "UI_BackButton.png"',
    'Button art not found: "UI_ChatButton_Pressed.png"',
    'Tile-rack art not found: "TileRack.png"',
    'Deploy-zone art not found: "DeployZone01"',
    'Premium-tile art not found: "PremiumTile_Power.png"',
    'Attack-target reticle art not found: "AttackReticle"',
    'Heal-target reticle art not found: "HealReticle"',
    'Ally-target reticle art not found: "AllyReticle01_OutsideRing"',
    'Raise-target reticle art not found: "AttackReticle2"',
    'Blocked-target icon art not found: "NO_Symbol"',
    'Heal-cross art not found: "HealingCross"',
    'Swap smoke art not found: "NinjaSmoke_Top"',
    'Health-bar art not found: "background"',
    'Health-bar art not found: "debuff"',
  ]) {
    ok(warned(text), text);
  }
  const frame = frames.at(-1)!;
  equal(frame.boardImage, null);
  equal(frame.apWheel, null);
  equal(frame.premiumTileImages.size, 0);
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"), "still plays");
});

test("an aura the board's aura table doesn't list just isn't shown, with nothing to warn about", async () => {
  const { frames, unit } = await board(
    [placed("knight", 4, 2), placed("orc", 7, 4, 1)],
    {},
    { premiumTiles: [{ type: "Speed", x: 4, y: 2 }] },
    [],
    AURA_ART,
  );
  equal(frames.at(-1)!.auraPoses.has(unit("knight").id), false);
  equal(warned("PremiumSquareSpeed"), false);
});

test("a premium square of a kind the settings give no overlay for is warned about", async () => {
  const { frames } = await board(
    STANDARD,
    {},
    { premiumTiles: [{ type: "Defense", x: 4, y: 2 }] },
    [],
    PREMIUM_ART,
  );
  ok(warned('No premium-tile overlay for type "defense"'));
  equal(frames.at(-1)!.premiumTileImages.size, 0);
});

test("a unit whose art fails to load is warned about, and just isn't drawn", async () => {
  breakFetch((url) => url.endsWith("/test/knight.Puppet"));
  const { game, frames, unit } = await board(STANDARD, {}, {}, [], PUPPET_ART, [
    "knight",
    "orc",
  ]);
  ok(warned('Failed to load puppet art for "knight"'));
  const poses = frames.at(-1)!.poses;
  equal(poses.has(unit("knight").id), false);
  ok(poses.has(unit("orc").id), "the rest still load");
  game.handleTileClick(2, 2);
  equal(game.selectedUnit, unit("knight"));
});

test("if a wraith's upgrade art fails, that's warned about and it keeps its first look", async () => {
  breakFetch((url) => url.endsWith("/test/wraith3.Puppet"));
  const { game, frames, unit, advance } = await wraithBoard();
  ok(warned('Failed to load upgrade art for "wraith"'));
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(1100);
  equal(unit("wraith").soulsConsumed, 1);
  equal(wraithLook(frames.at(-1)!, unit("wraith")), 1);
});

test("if an aura's art fails, that's warned about and the aura isn't drawn", async () => {
  breakFetch((url) => url.endsWith("/aura/ko.Puppet"));
  const { game, unit, advance } = await board(
    [placed("knight", 2, 2), placed("orc", 3, 2, 1, { healthFraction: 0.2 })],
    {},
    {},
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["knight", "orc"],
  );
  ok(warned('Failed to load "KnockedOut" aura puppet art'));
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  deepEqual(aurasOn(advance(500), unit("orc")), []);
});

test("if a shot's art fails, that's warned about, and the hit lands at once with nothing flying", async () => {
  breakFetch((url) => url.endsWith("/proj/grenade.Puppet"));
  const { game, frames, unit, advance } = await board(
    [placed("grenadier", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    PROJECTILE_ART,
  );
  ok(warned('Failed to load projectile art for "grenadier"'));
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(frames.at(-1)!.projectiles, []);
  equal(advance(119).healthBarOpacity.has(unit("orc").id), false);
  ok(advance(1).healthBarOpacity.has(unit("orc").id), "its bar 0.12s on");
});

test("a thrown weapon whose puppet has no picture that loads is warned about", async () => {
  const { game, frames } = await board([
    placed("grenadier", 0, 2),
    placed("orc", 2, 2, 1),
  ]);
  ok(
    warned('Projectile puppet "proj/grenade" has no default attachment image'),
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  deepEqual(frames.at(-1)!.projectiles, []);
});

test("if the door's art fails, that's warned about and there's no door", async () => {
  breakFetch((url) => url.endsWith("/Effects/Door01.Puppet"));
  const { frames } = await board(STANDARD, {}, {}, [], DOOR_ART);
  ok(warned('Failed to load door art "Effects/Door01"'));
  equal(frames.at(-1)!.door, null);
});

test("deploying a tile the unit database doesn't know is warned about, and nothing is placed", async () => {
  const { game, log } = await board(
    STANDARD,
    {},
    { hand: ["ghost"], deployZone: ZONE },
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 0);
  ok(log.includes('(warning: no database entry for "ghost")'));
  equal(
    game.game.units.some((u) => u.x === 0 && u.y === 0),
    false,
  );
  equal(game.rack[0], "ghost");
  equal(game.game.ap, 5);
  equal(game.deployTargets.size, 0);
});

// --- effects that animations spawn ------------------------------------------

/** The sorcerer with an orc two tiles off and a hurt archer beside it. */
const ARCANE = [
  placed("sorcerer", 2, 2),
  placed("orc", 4, 2, 1),
  placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
];
const ARCANE_ART = { ...PUPPET_ART, ...PROJECTILE_ART };
/** Lets an effect a frame just spawned (it's added a moment later) be drawn. */
const settle = () => new Promise((resolve) => setImmediate(resolve));
const arcaneBoard = (preplace = ARCANE, puppets = ["sorcerer"]) =>
  board(preplace, {}, {}, [], ARCANE_ART, puppets);

test("an attack's effects spawn as its clip reaches them: an untied one from the corner of the attacker's box, a bone's where that bone is", async () => {
  const { game, advance } = await arcaneBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  advance(210);
  await settle();
  let effects = advance(0).castEffects;
  equal(effects.length, 1, "the swish, at 0.2s");
  // The sorcerer's 100x120 box hangs 0.5 across and 0.35 up from the
  // tile's centre, so its corner is 50 left of and 42 below it; the swish
  // has no CornerOffset of its own.
  deepEqual(
    [effects[0]!.x, effects[0]!.y, effects[0]!.offsetUnits, effects[0]!.facing],
    [2, 2, { x: -50, y: 42 }, 1],
  );
  advance(100);
  await settle();
  effects = advance(0).castEffects;
  equal(effects.length, 2, "and the spark, at 0.3s");
  // The hand is 20 right of and 30 above the art, which stands 5 left of
  // and 30 below the tile's centre: (15, 0). The spark's own art stands its
  // CornerOffset (150, 10) back from there, as the original's anchor-(0, 0)
  // child of the sorcerer does.
  deepEqual(effects[1]!.offsetUnits, { x: -135, y: 10 }, "off the hand bone");
});

test("an effect plays its own sounds, and spawns the effects it carries", async () => {
  const { game, advance } = await arcaneBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  advance(310);
  await settle();
  advance(0);
  equal(heard("sound/Test_Spark.mp3"), false);
  advance(100); // the spark is 0.1s in
  ok(heard("sound/Test_Spark.mp3"));
  advance(110); // 0.2s in: its ember
  await settle();
  const atHand = advance(0).castEffects.filter((e) => e.offsetUnits.y === 10);
  // The ember comes off the spark's own art (its BoneRoot), and stands its
  // own CornerOffset (20, 0) back from there.
  deepEqual(
    atHand.map((e) => e.offsetUnits.x),
    [-135, -155],
    "the spark and the ember it threw off",
  );
});

test("the shot leaves from the attacker's launch point, with a flame-style launch effect aimed at the target", async () => {
  const { game, advance } = await arcaneBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  advance(510);
  await settle();
  const frame = advance(0);
  // The bone is 40 right of and 50 above the art: (-5, 30) from the centre.
  deepEqual(frame.projectiles[0]!.launchOffsetUnits, { x: 35, y: -20 });
  const flame = frame.castEffects.find((e) => e.aimAt);
  deepEqual(flame!.aimAt, { x: 4.5, y: 2.5 }, "the middle of the orc's tile");
  // On the launch point itself: it's turned about it, so its CornerOffset
  // (40, 0) hangs its art from there in render.ts, not here.
  deepEqual(flame!.offsetUnits, { x: 35, y: -20 });
  deepEqual(flame!.aimOrigin, { x: 40, y: 0 });
});

test("a resting animation's untied effect never spawns, and its sound never plays", async () => {
  const { advance } = await arcaneBoard();
  advance(500);
  await settle();
  deepEqual(advance(1000).castEffects, []);
  equal(heard("sound/Sorc_Hum.mp3"), false);
});

test("a heal shows the healer's glow from the corner of its box, once its clip reaches it", async () => {
  const { game, advance } = await arcaneBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  await settle();
  deepEqual(advance(50).castEffects, [], "not before 0.1s");
  const [glow] = advance(60).castEffects;
  deepEqual([glow!.x, glow!.y, glow!.offsetUnits], [2, 2, { x: -50, y: 42 }]);
  // The heal spawns it, and only the heal: the Ability clip passing its tag
  // doesn't spawn a second.
  await settle();
  equal(advance(0).castEffects.length, 1);
});

test("a heal effect tied to a bone of the healer's Ability spawns once, from the clip, not again for the heal", async () => {
  const { game, advance } = await arcaneBoard(
    [
      placed("medic", 2, 2),
      placed("archer", 2, 3, 0, { healthFraction: 0.5 }),
      placed("orc", 5, 2, 1),
    ],
    ["medic"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  advance(110);
  await settle();
  equal(advance(0).castEffects.length, 1);
});

test("a revive splashes the raised unit from behind and in front", async () => {
  const { game, advance } = await arcaneBoard(
    [placed("sorcerer", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    ["sorcerer", "reviveBackEffect", "reviveFrontEffect"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  await settle();
  const splashes = advance(310).castEffects.filter((e) => e.y === 3);
  deepEqual(splashes.map((e) => [e.layer, e.x, e.y]).sort(), [
    ["back", 2, 3],
    ["front", 2, 3],
  ]);
  // The archer has no art, so no box: both on its tile's centre, each
  // hung its CornerOffset (-50, 0) back from there.
  deepEqual(
    splashes.map((e) => e.offsetUnits),
    [
      { x: 50, y: 0 },
      { x: 50, y: 0 },
    ],
  );
});

test("a revive's splashes stand (anchor - 0.5) of the revived unit's box from its tile's centre, unflipped", async () => {
  const { game, advance } = await arcaneBoard(
    [placed("sorcerer", 2, 2), placed("knight", 2, 3, 0, { knockedOut: true })],
    ["sorcerer", "knight", "reviveBackEffect", "reviveFrontEffect"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  await settle();
  const splashes = advance(310).castEffects.filter((e) => e.y === 3);
  // The knight's 100x120 box hangs at (0.35, 0.5): (0.35 - 0.5) x 100 =
  // 15 left of the centre, level with it, then the splash's own (-50, 0).
  deepEqual(
    splashes.map((e) => [e.offsetUnits, e.facing ?? 1]),
    [
      [{ x: 35, y: 0 }, 1],
      [{ x: 35, y: 0 }, 1],
    ],
  );
});

test("a clip's effect off a bone the clip doesn't have starts at the unit's art origin", async () => {
  const { game, advance } = await arcaneBoard(
    [placed("stray", 2, 2), placed("orc", 3, 2, 1)],
    ["stray"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(310);
  await settle();
  const spark = advance(0).castEffects.at(-1);
  // Hung from the middle of its box (no anchor of its own), the art stands
  // 45 - 50 = 5 left of and 60 - 12 = 48 below the centre; the spark
  // hangs its CornerOffset (150, 10) back from there.
  deepEqual(spark!.offsetUnits, { x: -155, y: 58 });
});

test("attacking to the left mirrors a bone's effects and the launch point", async () => {
  const { game, advance } = await arcaneBoard([
    placed("sorcerer", 4, 2),
    placed("orc", 2, 2, 1),
  ]);
  game.handleTileClick(4, 2);
  game.handleTileClick(2, 2);
  advance(310);
  await settle();
  // Facing left, the art is mirrored about the tile's centre: it stands 5 right of
  // the centre, the hand 20 left of that, and the spark's art 150 back from
  // the hand - to its right now.
  const [swish, spark] = advance(0).castEffects;
  deepEqual(spark!.offsetUnits, { x: 135, y: 10 });
  equal(spark!.facing, -1);
  // The swish, with no bone, from the corner of the mirrored box: 50 right.
  deepEqual([swish!.offsetUnits, swish!.facing], [{ x: 50, y: 42 }, -1]);
  advance(200);
  await settle();
  deepEqual(advance(0).projectiles[0]!.launchOffsetUnits, { x: -35, y: -20 });
});

test("a unit's art stands where its type's anchor hangs its puppet's box, mirrored about the tile's centre facing left", async () => {
  const { game, advance } = await arcaneBoard(
    [
      placed("sorcerer", 2, 2),
      placed("sorcerer", 6, 2, 1),
      placed("orc", 4, 4, 1),
      placed("archer", 0, 0),
      placed("knight", 1, 0),
      placed("knight", 7, 0, 1),
    ],
    ["sorcerer", "orc", "knight"],
  );
  const [ours, theirs, orc, archer, ourKnight, theirKnight] = game.game.units;
  const offsets = advance(0).artOffsets;
  deepEqual(offsets.get(ours!.id), { x: -5, y: 30 });
  deepEqual(offsets.get(theirs!.id), { x: 5, y: 30 }, "the other side");
  // The test puppet's box (100 wide, its corner 50 left of the art) hung
  // 0.35 of the way across: the art 15 right of the centre, and facing
  // left 15 left of it - mirrored about the centre, not within the box.
  deepEqual(offsets.get(ourKnight!.id), { x: 15, y: 60 });
  deepEqual(offsets.get(theirKnight!.id), { x: -15, y: 60 }, "theirs");
  // The test puppet's box is 100x120, its corner 50 left of the art; with
  // no <AnchorPoint> its middle sits on the centre.
  const orcArt = offsets.get(orc!.id)!;
  near(orcArt.x, 0);
  equal(orcArt.y, 60);
  equal(offsets.has(archer!.id), false, "no art loaded");
});

// --- more combat detail -------------------------------------------------------

test("the dragon's breath lands 1.2s in on its own column and sooner a column off; the typhoon 0.3s in, a little later each column out", async () => {
  /** Casts `power` on (x, 2), with orcs on 3,2 and 4,2: the one in column `x` and the one a column off. */
  const cast = async (power: string, x: number) => {
    const b = await board(
      [placed("knight", 0, 0), placed("orc", 3, 2, 1), placed("orc", 4, 2, 1)],
      {},
      { hand: [power] },
    );
    const orcs = b.game.game.units.filter((u) => u.typeName === "orc");
    const onColumn = orcs.find((u) => u.x === x)!;
    const oneOff = orcs.find((u) => u !== onColumn)!;
    b.game.handleHandClick(0);
    b.game.handleTileClick(x, 2);
    const hit = (u: { id: number }) =>
      b.frames.at(-1)!.healthBarOpacity.has(u.id);
    return { ...b, onColumn, oneOff, hit };
  };

  // On 4,2: its line runs back over 3,2.
  let b = await cast("dragon", 4);
  b.advance(640);
  equal(b.hit(b.oneOff), false);
  b.advance(20); // 0.66s: 0.9 - 0.25 a column
  ok(b.hit(b.oneOff));
  b.advance(530);
  equal(b.hit(b.onColumn), false);
  b.advance(20); // 1.21s: 0.9 + 0.3 on the cast's own column
  ok(b.hit(b.onColumn));

  // The typhoon's two squares of push land first: its hits are timed by
  // the column each unit ends up in (the visuals read the unit's x after
  // the executor has moved it, 0x4302c5) - the orcs from 3,2 and 4,2 on
  // 5,2 and 6,2.
  b = await cast("typhoon", 3);
  deepEqual([b.onColumn.x, b.oneOff.x], [5, 6]);
  b.advance(410);
  equal(b.hit(b.onColumn), false);
  b.advance(20); // 0.43s: 0.3 + 0.06 x 2 columns
  ok(b.hit(b.onColumn));
  equal(b.hit(b.oneOff), false);
  b.advance(60); // 0.49s: 0.3 + 0.06 x 3
  ok(b.hit(b.oneOff));
});

test("a typhoon sweeps from row 0 of the column it's cast in, at once", async () => {
  const b = await board([placed("knight", 0, 0)], {}, { hand: ["typhoon"] });
  b.game.handleHandClick(0);
  b.game.handleTileClick(5, 3);
  await settle();
  const [sweep, ...rest] = b.advance(0).castEffects;
  deepEqual(rest, []);
  deepEqual([sweep!.x, sweep!.y, sweep!.layer], [5, 0, "front"]);
  // From the tile's centre, its art hung its own CornerOffset (10, 75)
  // back from it, unturned: the spawner's node is anchored at (0, 0).
  deepEqual([sweep!.offsetUnits, sweep!.facing ?? 1], [{ x: -10, y: 75 }, 1]);
  equal(b.advance(1010).castEffects.length, 0, "its 1s Play is over");
});

test("no other power gets the typhoon's sweep", async () => {
  const b = await board([placed("knight", 0, 0)], {}, { hand: ["inferno"] });
  b.game.handleHandClick(0);
  b.game.handleTileClick(5, 3);
  await settle();
  deepEqual(b.advance(0).castEffects, []);
});

test("the typhoon's sweep loads with the board when there's one in the hand", async () => {
  const sweeps = async (hand: string[]) => {
    const fetched = recordFetches();
    await board([placed("knight", 0, 0)], {}, { hand });
    return fetched.some((url) =>
      url.endsWith("/Civ/Orcs/Effects/Typhoon01.Puppet"),
    );
  };
  equal(await sweeps(["typhoon"]), true);
  equal(await sweeps(["dragon"]), false);
});

test("a unit a push moves without hurting it slides over a plain Damaged", async () => {
  const { game, clip, unit, advance } = await board(
    [placed("knight", 0, 0), placed("orc", 4, 2, 1)],
    {},
    { hand: ["gust"] },
    [],
    PUPPET_ART,
    ["orc"],
  );
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  const orc = unit("orc");
  deepEqual([orc.x, orc.y, orc.hp], [6, 2, 1000], "pushed two, unhurt");
  advance(450); // its hit: 0.7s for any power but the typhoon and dragon
  equal(clip(orc), "IdleFull", "not yet");
  advance(260);
  equal(clip(orc), "Damaged");
});

test("a body a push moves slides there lying down, with no flinch", async () => {
  const { game, clips, unit, advance } = await board(
    [placed("knight", 0, 0), placed("orc", 4, 2, 1, { healthFraction: 0 })],
    {},
    { hand: ["gust"] },
    [],
    PUPPET_ART,
    ["orc"],
  );
  const orc = unit("orc");
  equal(orc.knockedOut, true);
  game.handleHandClick(0);
  game.handleTileClick(2, 2);
  deepEqual([orc.x, orc.y, orc.hp, orc.knockedOut], [6, 2, 0, true]);
  let frame = advance(699); // its hit: 0.7s for any power but the typhoon and dragon
  deepEqual(frame.visualPositions.get(orc.id), { x: 4, y: 2 }, "still there");
  const sliding = advance(51).visualPositions.get(orc.id)!;
  ok(sliding.x > 4 && sliding.x < 6 && sliding.y === 2, "on its way");
  frame = advance(50);
  deepEqual(
    frame.visualPositions.get(orc.id) ?? { x: orc.x, y: orc.y },
    { x: 6, y: 2 },
    "there in 0.1s",
  );
  deepEqual(
    [...new Set(clips(orc))],
    ["KnockedOutIdle"],
    "lying the whole time, never standing or flinching",
  );
});

test("a unit a spell kills outright fades from its own column's hit, not the spell's", async () => {
  const { game, unit, advance } = await board(
    [
      placed("knight", 0, 0),
      placed("skeleton", 5, 2, 1, { healthFraction: 0.05 }),
      placed("orc", 8, 4, 1),
    ],
    {},
    { hand: ["dragon"] },
  );
  const skeleton = unit("skeleton");
  game.handleHandClick(0);
  game.handleTileClick(6, 2); // a column past it: its hit lands at 0.65s
  const opacityAfter = (ms: number) => advance(ms).unitOpacity.get(skeleton.id);
  equal(opacityAfter(640), undefined, "not hit yet");
  near(opacityAfter(60)!, 0.9, "0.05s into its 0.5s fade");
});
test("a spell's hit can leave a debuff on what it hits, shown by its aura as the hit lands, and the log says so", async () => {
  const { game, log, frames, unit, advance } = await board(
    STANDARD,
    {},
    { hand: ["hex"] },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["orc"],
  );
  game.handleHandClick(0);
  game.handleTileClick(3, 2);
  deepEqual(buffNames(unit("orc")), ["hex"]);
  ok(log.includes("orc gains hex."));
  // A cast's hit lands 0.7s in (castHitDelay); its record's auras with it
  // (FUN_00435120 at 0x4303bd).
  deepEqual(aurasOn(frames.at(-1)!, unit("orc")), [], "not before its hit");
  deepEqual(aurasOn(advance(699), unit("orc")), []);
  deepEqual(aurasOn(advance(1), unit("orc")), [[-1, 0]]);
});

test("an attack that hits twice makes its target flinch at the first hit, and resolves at the second", async () => {
  const { game, unit, clip, runs, advance } = await board(
    [placed("gunner", 2, 2), placed("orc", 3, 2, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["gunner", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(290);
  equal(clip(orc), "IdleFull", "standing until the first hit");
  let frame = advance(20);
  equal(
    frame.healthBarOpacity.has(orc.id),
    false,
    "the bar waits for the last hit",
  );
  equal(frame.displayHp.get(orc.id), 1000);
  frame = advance(300);
  equal(clip(orc), "Damaged", "0.61s: the hit that counts");
  equal(frame.healthBarOpacity.has(orc.id), false);
  ok(
    advance(120).healthBarOpacity.has(orc.id),
    "its bar 0.12s on, with its number",
  );
  const flinches = runs(orc).filter((r) => r.name === "Damaged");
  equal(flinches.length, 2, "two separate flinches");
  equal(flinches[1]!.startMs! - flinches[0]!.startMs!, 300);
});

test("an earlier hit's flinch is the defender's own, but plain Damaged on one the attack knocks out", async () => {
  const firstFlinch = async (healthFraction: number) => {
    const { game, unit, clip, advance } = await board(
      [placed("gunner", 2, 2), placed("armored", 3, 2, 1, { healthFraction })],
      {},
      {},
      [],
      PUPPET_ART,
      ["gunner", "armored"],
    );
    game.handleTileClick(2, 2);
    game.handleTileClick(3, 2);
    advance(310);
    return clip(unit("armored"));
  };
  equal(await firstFlinch(1), "DamagedUpgrade");
  equal(await firstFlinch(0.05), "Damaged", "knocked out by the second");
});

test("a revived unit lies still until the heal lands, then gets up", async () => {
  const { game, unit, clip, clips, advance } = await board(
    [placed("sorcerer", 2, 2), placed("archer", 2, 3, 0, { knockedOut: true })],
    {},
    {},
    [],
    ARCANE_ART,
    ["sorcerer", "archer"],
  );
  const archer = unit("archer");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 3);
  equal(archer.knockedOut, false, "up already, as far as the rules go");
  advance(290);
  equal(clip(archer), "KnockedOutIdle");
  advance(20); // 0.31s: the heal lands
  equal(clip(archer), "Revived");
  advance(500);
  equal(
    clip(archer),
    "IdleWeak",
    "on its feet, with the 150 HP it came back with",
  );
  deepEqual(clips(archer).slice(-3), ["KnockedOutIdle", "Revived", "IdleWeak"]);
});

test("a spell's ending starts 2s after it's cast, in game time, even after an attack", async () => {
  const { game, outcomes, advance } = await board(
    [
      placed("knight", 2, 2),
      placed("orc", 3, 2, 1),
      placed("skeleton", 5, 0, 1, { healthFraction: 0.05 }),
    ],
    {},
    {
      hand: ["dragon"],
      script: {
        onStart: [node("setSection", { name: "main" })],
        sections: {
          main: [node("onKO", { protoName: "skeleton" }, [node("victory")])],
        },
      },
    },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // an attack that doesn't win
  advance(2000);
  game.handleHandClick(0);
  game.handleTileClick(6, 0); // a column past the skeleton: its hit at 0.65s
  advance(650);
  advance(800); // its death's slow motion: 0.08s
  advance(1260); // 1.99s, its 0.5s fade long over
  deepEqual(outcomes, []);
  advance(20);
  deepEqual(outcomes, ["victory"]);
});

test("a spell's ending doesn't start when what it knocked out has landed, but at its 2s", async () => {
  const { game, outcomes, advance } = await board(
    [placed("knight", 0, 0), placed("orc", 3, 2, 1, { healthFraction: 0.05 })],
    {},
    { hand: ["dragon"], script: WIN_ON_KO },
    [],
    PUPPET_ART,
    ["knight", "orc"],
  );
  game.handleHandClick(0);
  game.handleTileClick(4, 2); // a column off: the hit lands at 0.65s
  advance(650);
  advance(800); // 0.08s of slow motion
  advance(800); // 1.53s: the 0.8s fall has landed
  deepEqual(outcomes, []);
  advance(460);
  deepEqual(outcomes, []);
  advance(20);
  deepEqual(outcomes, ["victory"]);
});

/** A board whose last action point goes on a move, losing - with a knight, `victim` next to it for an attack first, and an archer to move. */
function lastMoveBoard(victim: string, puppets: string[] = []) {
  return board(
    [
      placed("knight", 2, 2),
      placed(victim, 3, 2, 1, { healthFraction: 0.05 }),
      placed("archer", 2, 4),
    ],
    { actionPointsPerTurn: 2 },
    { script: LOSE_ON_NO_AP },
    [],
    PUPPET_ART,
    puppets,
  );
}

test("an ending set off by a move waits for a unit an attack before it killed to finish fading out", async () => {
  const { game, outcomes, advance } = await lastMoveBoard("skeleton");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // the skeleton dies, and fades from now
  game.handleTileClick(2, 4);
  game.handleTileClick(1, 4); // the last action point: lost
  equal(game.game.gameOver, "defeat");
  advance(800); // 0.08s of its fade, at its death's slow motion
  advance(410);
  deepEqual(outcomes, [], "still fading");
  advance(20);
  deepEqual(outcomes, ["defeat"], "its 0.5s fade is over");
});

test("an ending set off by a move waits for a unit an attack before it knocked out to land", async () => {
  const { game, outcomes, advance } = await lastMoveBoard("orc", [
    "knight",
    "orc",
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2); // the hit lands at 0.5s
  game.handleTileClick(2, 4);
  game.handleTileClick(1, 4);
  advance(500);
  advance(800); // 0.08s of slow motion
  advance(710); // 1.29s
  deepEqual(outcomes, [], "still falling");
  advance(20);
  deepEqual(outcomes, ["defeat"], "landed");
});

test("with no puppet to fall, a move's ending doesn't wait for an earlier knockout", async () => {
  const { game, outcomes, advance } = await lastMoveBoard("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  game.handleTileClick(2, 4);
  game.handleTileClick(1, 4);
  advance(10);
  deepEqual(outcomes, ["defeat"]);
});

test("a unit whose own hits leave a debuff shows its aura on what it strikes, even dealt from the rack", async () => {
  const { game, frames } = await board(
    [placed("knight", 4, 4), placed("orc", 1, 2, 1)],
    {},
    { hand: ["hexer"], deployZone: ZONE },
    [],
    { ...PUPPET_ART, ...AURA_ART },
    ["orc"],
  );
  game.handleHandClick(0);
  game.handleTileClick(0, 2);
  game.handleTileClick(0, 2);
  game.handleTileClick(1, 2);
  const orc = game.game.units.find((u) => u.typeName === "orc")!;
  ok(orc.hp < orc.maxHp, "the hexer hit it");
  deepEqual(aurasOn(frames.at(-1)!, orc), [[-1, 0]]);
});

test("a hit that leeches says how much it drained", async () => {
  const { game, log, unit } = await board([
    placed("wraith", 2, 2, 0, { healthFraction: 0.5 }),
    placed("orc", 3, 2, 1),
  ]);
  const { events } = resolveAttack(
    game.game,
    unit("wraith").id,
    unit("orc").id,
  );
  const leech = events.find((e) => e.type === "heal") as { amount: number };
  ok(leech.amount > 0);
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  ok(log.some((line) => line.includes(`, leeching ${leech.amount} (`)));
});

test("a unit walking right faces right", async () => {
  const { game, frames, unit } = await board(
    [placed("knight", 2, 2), placed("orc", 7, 4, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["knight"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  equal(frames.at(-1)!.facings.get(unit("knight").id), 1);
});

test("a soul-leecher with no upgrade art keeps its own look as it climbs, with nothing to warn about", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("ghoul", 2, 2), placed("orc", 3, 2, 1, { knockedOut: true })],
    {},
    {},
    [],
    PUPPET_ART,
    ["ghoul"],
  );
  const ghoul = unit("ghoul");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(ghoul.soulsConsumed, 1);
  advance(1100); // past the Consume, when a tier's art would take over
  ok(
    srcOf(frames.at(-1)!.poses.get(ghoul.id)![0]!.image).endsWith(
      "/test/body-hd.png",
    ),
  );
  equal(warned("upgrade art"), false);
});

test("with art, the ninja's swap is timed off its own Ability's impact, else the default 0.52s", async () => {
  const smokeAfter = async (ninja: string, ms: number) => {
    const { game, advance } = await board(
      [placed(ninja, 0, 0), placed("knight", 5, 4), placed("orc", 6, 4, 1)],
      {},
      {},
      [],
      { ...PUPPET_ART, ...SMOKE_ART },
      [ninja],
    );
    game.handleTileClick(0, 0);
    game.handleTileClick(5, 4);
    return advance(ms).smokePuffs.length;
  };
  equal(await smokeAfter("shinobi", 290), 0);
  equal(await smokeAfter("shinobi", 310), 2, "its Ability lands at 0.3s");
  equal(await smokeAfter("ninja", 510), 0, "its Ability has no impact tag");
  equal(await smokeAfter("ninja", 530), 2);
});

test("a big attack fires its own projectile if it has one, and none at all if its shot hides for it", async () => {
  const shotOf = async (shooter: string) => {
    const { game, frames } = await board(
      [placed(shooter, 0, 2), placed("orc", 2, 2, 1)],
      {},
      { hand: ["rage"] },
      [],
      PROJECTILE_ART,
    );
    game.handleHandClick(0);
    game.handleTileClick(0, 2);
    game.handleTileClick(0, 2);
    game.handleTileClick(2, 2);
    return frames
      .at(-1)!
      .projectiles.map((p) => srcOf(p.image).split("/").at(-1));
  };
  deepEqual(await shotOf("pyro"), ["axe-hd.png"]);
  deepEqual(await shotOf("sniper"), []);
});

// --- attack and flinch variants ------------------------------------------------

/**
 * `attacker` and an enemy `defender`, `gap` tiles to its right, both drawn
 * with their art; `gear` is equipped onto the attacker, then it attacks.
 */
async function duel(
  attacker: string,
  defender = "target",
  { gap = 1, gear = [] as string[] } = {},
) {
  const b = await board(
    [placed(attacker, 2, 2), placed(defender, 2 + gap, 2, 1)],
    {},
    { hand: gear },
    [],
    PUPPET_ART,
    [attacker, defender],
  );
  const a = b.unit(attacker);
  const d = b.unit(defender);
  gear.forEach((_, i) => {
    b.game.handleHandClick(i);
    b.game.handleTileClick(2, 2);
  });
  b.game.handleTileClick(2, 2);
  b.game.handleTileClick(2 + gap, 2);
  b.advance(10);
  return { ...b, a, d };
}

test("a unit swings its own melee clip up close and its own ranged clip from afar", async () => {
  let { clip, a } = await duel("champion");
  equal(clip(a), "AttackMelee");
  ({ clip, a } = await duel("champion", "target", { gap: 2 }));
  equal(clip(a), "AttackThrow");
});

test("a unit whose melee clip isn't an attack swings plain Attack", async () => {
  const { clip, a } = await duel("dancer");
  equal(clip(a), "Attack");
});

test("a big attack swings the big clip, the big melee one up close, if the puppet has it", async () => {
  let { clip, a } = await duel("brawler", "target", { gear: ["rage"] });
  equal(clip(a), "AttackBig");
  ({ clip, a } = await duel("champion", "target", { gear: ["rage"] }));
  equal(clip(a), "AttackBigMelee");
  ({ clip, a } = await duel("knight", "target", { gear: ["rage"] }));
  equal(clip(a), "Attack", "the test puppet has neither");
});

test("a dual-wielder carrying a weapon that can be its second swings its AttackUpgrade", async () => {
  let { clip, a } = await duel("twinblade", "target", { gear: ["twinsword"] });
  equal(clip(a), "AttackUpgrade");
  ({ clip, a } = await duel("twinblade", "target", { gear: ["sword"] }));
  equal(clip(a), "Attack", "a weapon that can't be a second");
  ({ clip, a } = await duel("brawler", "target", { gear: ["twinsword"] }));
  equal(clip(a), "Attack", "a unit that can't dual-wield");
});

test("a hit flinches DamagedMagic if magic, DamagedMagicBig if big too, DamagedUpgrade on armour, and plain Damaged otherwise or without the clip", async () => {
  const flinch = async (
    attacker: string,
    defender: string,
    gear: string[] = [],
  ) => {
    const { clip, d, advance } = await duel(attacker, defender, { gear });
    advance(500); // the hit, at 0.5s
    return clip(d);
  };
  equal(await flinch("mage", "target"), "DamagedMagic");
  equal(await flinch("mage", "target", ["rage"]), "DamagedMagicBig");
  equal(await flinch("brawler", "armored"), "DamagedUpgrade");
  equal(await flinch("brawler", "target"), "Damaged");
  equal(
    await flinch("mage", "orc"),
    "Damaged",
    "the test puppet has no DamagedMagic",
  );
});

// --- cast effects, celebrations and the clock ----------------------------------

/** Casts spell `name` at (7, 0), out of everyone's way. */
async function cast(
  name: string,
  art: Record<string, { w: number; h: number }> = {},
) {
  const b = await board(STANDARD, {}, { hand: [name] }, [], art);
  b.game.handleHandClick(0);
  b.game.handleTileClick(7, 0);
  await settle();
  return b;
}

test("a spell's cast effect plays its Play once at the tile it was cast on, then goes", async () => {
  const { advance } = await cast("blast");
  const [effect] = advance(0).castEffects;
  deepEqual([effect!.x, effect!.y], [7, 0]);
  deepEqual(effect!.offsetUnits, { x: 0, y: 0 }, "on the tile's centre");
  equal(effect!.scale, 1, "unscaled, as the original's spawner leaves it");
  equal(advance(990).castEffects.length, 1);
  equal(advance(20).castEffects.length, 0, "its 1s Play is over");
});

test("a cast effect with no Play shows its Idle from the start, for a second", async () => {
  const { advance } = await cast("smoulder", PUPPET_ART);
  const [effect] = advance(500).castEffects;
  near(effect!.pose[0]!.alpha, fadedTo(0.5));
  equal(advance(490).castEffects.length, 1);
  equal(advance(20).castEffects.length, 0);
});

test("an effect's own spawns: one from a bone its clip lacks comes out at the effect's art origin, and an untied one never", async () => {
  const { advance } = await cast("flare");
  advance(250);
  await settle();
  const effects = advance(0).castEffects;
  deepEqual(
    effects.map((e) => e.offsetUnits),
    // The flare hangs its CornerOffset (0, 5) from its tile's centre; the
    // one off its missing bone hangs its own (30, 0) from the flare's art.
    [
      { x: 0, y: 5 },
      { x: -30, y: 5 },
    ],
    "the flare, and the one off its missing bone - not the untied one",
  );
});

/** The clip `loser` slumps in when the challenge is lost with the board's random draws all `r`. */
async function defeatedWith(r: number, loser = "hero") {
  const { game, unit, clip, advance } = await board(
    [placed(loser, 2, 2), placed("villain", 6, 2, 1)],
    { actionPointsPerTurn: 1 },
    { script: LOSE_ON_NO_AP },
    [],
    CELEBRANT_ART,
    [loser, "villain"],
    { rng: () => r },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 2); // the last AP: lost
  advance(400); // past the one-tile walk
  equal(clip(unit("villain")), "Cheer", "the winners cheer");
  return clip(unit(loser));
}

test("on a defeat each beaten unit draws its Defeated clip at the original's odds: 30, 25, 20, 15 and 10 in a hundred", async () => {
  deepEqual(
    await Promise.all(
      [0, 0.3, 0.31, 0.55, 0.56, 0.75, 0.76, 0.9, 0.91, 0.99].map((r) =>
        defeatedWith(r),
      ),
    ),
    [
      "Defeated",
      "Defeated",
      "Defeated2",
      "Defeated2",
      "Defeated3",
      "Defeated3",
      "Defeated4",
      "Defeated4",
      "Defeated5",
      "Defeated5",
    ],
  );
});

test("a beaten unit without the Defeated clip it draws slumps in its plain Defeated", async () => {
  equal(await defeatedWith(0.95, "monk"), "Defeated");
  equal(await defeatedWith(0.8, "monk"), "Defeated4");
});

test("each unit starts its celebration loop at its own random point", async () => {
  const lookAfterEnding = async (rng: number) => {
    const { game, frames, unit, advance } = await board(
      [placed("hero", 2, 2), placed("villain", 6, 2, 1)],
      { actionPointsPerTurn: 1 },
      { script: LOSE_ON_NO_AP },
      [],
      CELEBRANT_ART,
      ["hero", "villain"],
      { rng: () => rng },
    );
    game.handleTileClick(2, 2);
    game.handleTileClick(1, 2);
    advance(100);
    const pose = frames.at(-1)!.poses.get(unit("villain").id)!;
    return srcOf(pose[0]!.image).split("/").at(-1);
  };
  equal(await lookAfterEnding(0), "body-hd.png", "0.1s into its cheer");
  equal(await lookAfterEnding(0.5), "cheer-hd.png", "0.6s in: half a loop on");
});

test("a frame stamped a little before the last one doesn't run the board's clock backwards", async () => {
  const { game, unit, clip, advance } = await artBoard();
  const knight = unit("knight");
  game.handleTileClick(2, 2);
  game.handleTileClick(0, 2);
  advance(-5);
  equal(clip(knight), "Move", "still walking, not back at rest");
  deepEqual(
    advance(305).visualPositions.get(knight.id),
    { x: 1, y: 2 },
    "0.3s on from the latest frame, not from the earlier one",
  );
});

// --- zero-length clips ------------------------------------------------------------

test("a premium ring whose Idle has no length holds its opening frame, standing there or once its entrance has played", async () => {
  const { game, frames, unit, advance } = await board(
    [placed("knight", 2, 2), placed("archer", 4, 2)],
    {},
    {
      premiumTiles: [
        { type: "Defense", x: 4, y: 2 },
        { type: "Defense", x: 2, y: 0 },
      ],
    },
    [],
    { ...PUPPET_ART, ...AURA_ART, ...STILL_ART },
    ["knight", "archer"],
  );
  const ring = (u: { id: number }) =>
    pictureOf(frames.at(-1)!.auraPoses.get(u.id)![0]!.pose);
  equal(ring(unit("archer")), "ring-hd.png", "already standing there");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 0);
  advance(610); // arrived
  advance(1010); // its 1s entrance is over
  equal(ring(unit("knight")), "ring-hd.png");
});

test("a rack tile whose rest and pick-up clips have no length holds their opening frame, on the rack, in the air and picked up", async () => {
  const { game, advance } = await board(
    STANDARD,
    {},
    { hand: Array<string>(7).fill("stilltile") },
    [],
    { ...PUPPET_ART, ...STILL_ART },
    ["stilltile"],
  );
  equal(pictureOf(advance(10).handPoses.get(1)), "body-hd.png", "on the rack");
  game.swapHandTile(0);
  game.endTurn();
  equal(
    pictureOf(advance(750).tileFlights[0]!.pose),
    "body-hd.png",
    "in the air",
  );
  advance(500);
  game.beginHandDrag(1, 100, 200);
  equal(pictureOf(advance(10).handDrag!.pose), "body-hd.png", "picked up");
});

test("a door whose Idle has no length holds its opening frame", async () => {
  const tf2: CivInfo = {
    name: "tf2a",
    id: 9,
    actionsPerTurn: 5,
    emblem: "",
    symbol: "",
    deck: [],
  };
  const { advance } = await board(
    STANDARD,
    {},
    {},
    [tf2],
    { ...DOOR_ART, ...STILL_ART },
    [],
    { civName: "tf2a" },
  );
  equal(pictureOf(advance(10).door!.pose), "closed-hd.png");
});

test("a celebration whose Idle has no length holds its opening frame once its Play has run", async () => {
  const { game, advance } = await board(
    STANDARD,
    { actionPointsPerTurn: 1 },
    { script: LOSE_ON_NO_AP },
    [],
    { ...PUPPET_ART, ...STILL_ART },
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(1, 1);
  await settle();
  equal(pictureOf(advance(1010).gameOverEffects[0]!.pose), "body-hd.png");
});

test("a cast effect whose only clip, its Idle, has no length holds its opening frame", async () => {
  const { advance } = await cast("frozen", { ...PUPPET_ART, ...STILL_ART });
  equal(pictureOf(advance(500).castEffects[0]!.pose), "body-hd.png");
});

// --- the last of the timing and placement details ---------------------------------

test("between two hits further apart than a flinch, the target stands again", async () => {
  const { game, unit, clip, advance } = await board(
    [placed("volley", 2, 2), placed("orc", 3, 2, 1)],
    {},
    {},
    [],
    PUPPET_ART,
    ["volley", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(110);
  equal(clip(orc), "Damaged", "the first hit, at 0.1s");
  advance(650); // 0.76s: its 0.6s flinch is over, the next hit not due
  equal(clip(orc), "IdleFull");
  advance(150);
  equal(clip(orc), "Damaged", "the second, at 0.9s");
});

test("a volley that kills slows the board from its last shot's firing, not its landing", async () => {
  const { game, frames, unit, advance } = await board(
    [
      placed("volleyer", 0, 2),
      placed("skeleton", 2, 2, 1, { healthFraction: 0.05 }),
    ],
    {},
    {},
    [],
    { ...PUPPET_ART, ...PROJECTILE_ART },
    ["volleyer"],
  );
  const skeleton = unit("skeleton");
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  // The second shot goes at 0.9s and lands 0.2s later, which is when the
  // skeleton starts to fade. The slow motion starts with the shot.
  advance(900);
  advance(800);
  equal(frames.at(-1)!.unitOpacity.get(skeleton.id), undefined, "solid");
  near(opacityIn(advance(220), skeleton), 0.8, "0.1s into its fade");
});

test("a body being walked onto lies still until its stomper arrives", async () => {
  const { game, unit, clip, advance } = await board(
    [placed("knight", 2, 2), placed("target", 4, 2, 1, { knockedOut: true })],
    {},
    {},
    [],
    PUPPET_ART,
    ["knight", "target"],
  );
  const body = unit("target");
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2); // two tiles: 0.6s
  advance(300);
  equal(clip(body), "KnockedOutIdle");
  advance(310);
  equal(clip(body), "Death");
});

test("a unit with no launch point fires its shot from its tile's centre and its flame from its art's origin", async () => {
  const { game, advance } = await board(
    [placed("flamer", 2, 2), placed("orc", 4, 2, 1)],
    {},
    {},
    [],
    ARCANE_ART,
    ["flamer"],
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  advance(510);
  await settle();
  const frame = advance(0);
  equal(frame.projectiles[0]!.launchOffsetUnits ?? null, null);
  const flame = frame.castEffects.find((e) => e.aimAt);
  // The test puppet's art, hung from the middle of its box: 60 below the
  // tile's centre.
  deepEqual(flame!.offsetUnits, { x: 0, y: 60 });
});

test("a unit with no art of its own shows no puppet launch effect, though its shot still flies", async () => {
  const { game, advance } = await board(
    [placed("flamer", 2, 2), placed("orc", 4, 2, 1)],
    {},
    {},
    [],
    ARCANE_ART,
  );
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
  await settle();
  const frame = advance(10);
  equal(frame.projectiles.length, 1);
  deepEqual(frame.castEffects, []);
});

test("a shot whose launch flash has no art flies without one", async () => {
  const { game, frames } = await board(
    [placed("archer", 0, 2), placed("orc", 2, 2, 1)],
    {},
    {},
    [],
    { "test/arrow.png": { w: 30, h: 8 } },
  );
  game.handleTileClick(0, 2);
  game.handleTileClick(2, 2);
  const frame = frames.at(-1)!;
  equal(frame.projectiles.length, 1);
  deepEqual(frame.effectFlashes, []);
});

test("a render asked for from inside a render is ignored", async () => {
  const { game, frames } = await board();
  const draw = game.renderer.draw;
  let nested = false;
  game.renderer.draw = (state) => {
    draw(state);
    if (nested) return;
    nested = true;
    game.render(performance.now());
  };
  const before = frames.length;
  game.render(performance.now());
  equal(frames.length, before + 1);
});

// --- the TF2 train ------------------------------------------------------------

/** challenge108's kind of squares: one at 1,3 sending trains down column 3, one at 8,0 down column 5. */
const SWITCHES = [
  { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
  { type: "SendTrain", x: 8, y: 0, linkTarget: 5 },
];
/** The knight beside the first square, and an orc on 100 HP on every row of column 3. */
const TRACKSIDE = [
  placed("knight", 0, 3),
  ...[0, 1, 2, 3, 4].map((y) =>
    placed("orc", 3, y, 1, { healthFraction: 0.1 }),
  ),
];
/** A board with SWITCHES and `preplace` on it, the train, its switch and every unit in `puppets` drawn. */
const trainBoard = (
  preplace: PreplacedUnit[] = TRACKSIDE,
  puzzleOver: Partial<PuzzleData> = {},
  puppets = ["TrainHazard", "knight", "orc"],
  art = {},
) =>
  board(
    preplace,
    {},
    { premiumTiles: SWITCHES, ...puzzleOver },
    [],
    { ...PUPPET_ART, ...TRAIN_ART, ...art },
    puppets,
  );
/** The knight at 0,3 walks onto the square at 1,3: a 0.3s walk. */
const walkOn = (b: Awaited<ReturnType<typeof board>>) => {
  b.game.handleTileClick(0, 3);
  b.game.handleTileClick(1, 3);
};
/** Each switch on `frame`'s board, and its picture: "off" at rest, "lit" while it plays. */
const switchLooks = (frame: RenderState) =>
  frame.switches.map((sw) => [sw.x, sw.y, pictureOf(sw.pose)]);
const TRAIN_PASS = "sound/Test_TrainPass.mp3";

test("walking onto a SendTrain square sends a train down its column, taking everyone in it off the board, and it sets off as the walk ends", async () => {
  const b = await trainBoard();
  walkOn(b);
  deepEqual(
    b.game.game.units.map((u) => u.typeName),
    ["knight"],
  );
  equal(b.game.game.koCount, 5);
  ok(b.log.includes("A train runs down column 3."));
  equal(b.advance(290).trains.length, 0, "still walking");
  const [train] = b.advance(10).trains;
  deepEqual([train!.column, train!.progress, train!.facing], [3, 0, 1]);
  equal(pictureOf(train!.pose), "run-hd.png");
  near(b.advance(750).trains[0]!.progress, 0.5);
  // Its 1s Play, then its rest loop.
  equal(pictureOf(b.advance(300).trains[0]!.pose), "rest-hd.png");
  equal(b.advance(440).trains.length, 1);
  equal(b.advance(10).trains.length, 0, "1.5s on, it's gone");
});

test("the train plays its Play's sound as it sets off, not before", async () => {
  const b = await trainBoard([placed("knight", 0, 3)]);
  walkOn(b);
  b.advance(290);
  equal(heard(TRAIN_PASS), false);
  b.advance(10);
  ok(heard(TRAIN_PASS));
});

test("the switch a train is sent from lights up as it sets off, for its 3s Play; the other stays on its Idle", async () => {
  const b = await trainBoard([placed("knight", 0, 3)]);
  const off = [
    [1, 3, "off-hd.png"],
    [8, 0, "off-hd.png"],
  ];
  const lit = [
    [1, 3, "lit-hd.png"],
    [8, 0, "off-hd.png"],
  ];
  deepEqual(switchLooks(b.advance(0)), off);
  walkOn(b);
  deepEqual(switchLooks(b.advance(290)), off);
  deepEqual(switchLooks(b.advance(10)), lit);
  deepEqual(switchLooks(b.advance(2980)), lit);
  deepEqual(switchLooks(b.advance(20)), off);
});

test("the train reaches each unit by its row: row 4, where it comes in, 0.6s after it sets off, row 0 at 1.0s", async () => {
  // Two that survive it: no knockout slows the game down.
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("orc", 3, 0, 1),
    placed("orc", 3, 4, 1),
  ]);
  const [, bottom, top] = b.game.game.units;
  const hit = (u: { id: number }) =>
    b.frames.at(-1)!.healthBarOpacity.has(u.id);
  walkOn(b);
  b.advance(890);
  equal(hit(top!), false);
  b.advance(20); // the 0.3s walk + 0.6s
  ok(hit(top!));
  equal(hit(bottom!), false);
  b.advance(380);
  equal(hit(bottom!), false);
  b.advance(20); // 0.3s + 1.0s
  ok(hit(bottom!));
});

test("a unit the train takes off the board stands as it was until the train sets off, then is frozen there - and its knockout slows the game down at its hit", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("orc", 3, 4, 1, { healthFraction: 0.1 }),
  ]);
  const orc = b.unit("orc");
  walkOn(b);
  const start = b.advance(0).animMs;
  ok(b.frames.at(-1)!.units.includes(orc), "still drawn");
  const asItWas = b.advance(301).poses.get(orc.id);
  ok(asItWas);
  equal(b.advance(500).poses.get(orc.id), asItWas, "frozen");
  // Its hit, 0.9s in, starts the slow motion.
  b.advance(100);
  near(b.advance(100).animMs - start, 911);
});

test("a body the train runs over is frozen as it lies, then carried 500 points down the screen over 1s from its hit, and is gone", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("orc", 3, 4, 1, { knockedOut: true }),
  ]);
  const body = b.unit("orc");
  walkOn(b);
  equal(b.game.game.units.includes(body), false, "stomped at once");
  equal(b.game.game.stompCount, 1);
  const lying = b.advance(301).poses.get(body.id);
  ok(lying);
  equal(b.advance(499).poses.get(body.id), lying);
  equal(b.frames.at(-1)!.unitHops.has(body.id), false, "not yet hit");
  // Hit 0.9s in; half a second later it's half way down.
  const carried = b.advance(600).unitHops.get(body.id)!;
  near(carried.lift, -500);
  equal(carried.spin, 0);
  ok(b.advance(490).units.includes(body));
  equal(b.advance(20).units.includes(body), false, "carried off");
});

test("a unit the train hits and leaves standing flinches at its hit and is pushed a square aside, back toward its own side", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("orc", 3, 2, 1, { healthFraction: 0.5 }),
  ]);
  const orc = b.unit("orc");
  walkOn(b);
  deepEqual([orc.hp, orc.x, orc.y], [100, 4, 2]);
  b.advance(1090);
  ok(b.clip(orc) !== "Damaged");
  b.advance(20); // 0.3s walk + 0.8s for row 2
  equal(b.clip(orc), "Damaged");
});

test("a train's own side is hit too, but never knocked out by it", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("knight", 3, 1, 0, { healthFraction: 0.3 }),
  ]);
  const [, friend] = b.game.game.units;
  walkOn(b);
  deepEqual([friend!.hp, friend!.knockedOut, friend!.x], [100, false, 2]);
});

test("the action isn't over until its train is: a challenge the train wins celebrates once it has passed", async () => {
  const b = await trainBoard(TRACKSIDE, { script: WIN_ON_KO });
  walkOn(b);
  equal(b.game.game.gameOver, "victory");
  const start = b.advance(0).animMs;
  let last = start;
  while (b.outcomes.length === 0) {
    last = b.frames.at(-1)!.animMs;
    b.advance(10);
  }
  ok(last - start < 1800, "not before the 0.3s walk and the 1.5s train");
  ok(b.frames.at(-1)!.animMs - start >= 1800 - 1e-6);
});

test("an attack that knocks a unit onto a SendTrain square sends the train - that unit's side's, mirrored - once the attack is done", async () => {
  const b = await trainBoard(
    [placed("brute", 7, 3), placed("orc", 6, 3, 1)],
    { premiumTiles: [{ type: "SendTrain", x: 5, y: 3, linkTarget: 3 }] },
    ["TrainHazard", "brute"],
  );
  b.game.handleTileClick(7, 3);
  b.game.handleTileClick(6, 3);
  deepEqual(at(b.unit("orc")), [5, 3]);
  ok(b.log.includes("A train runs down column 3."));
  // The attack's 0.06s lead-in, its 1s clip, its 0.02s follow-through.
  equal(b.advance(1070).trains.length, 0);
  const [train] = b.advance(20).trains;
  equal(train!.facing, -1);
});

test("a cast that sweeps a unit onto a SendTrain square sends the train once the cast is done, 2s on", async () => {
  const b = await trainBoard([placed("knight", 0, 3), placed("orc", 2, 3, 1)], {
    hand: ["gust"],
  });
  b.game.handleHandClick(0);
  b.game.handleTileClick(4, 2);
  deepEqual(at(b.unit("orc")), [1, 3]);
  equal(b.advance(1990).trains.length, 0);
  equal(b.advance(20).trains.length, 1);
});

test("two trains one action sends run one after the other", async () => {
  const b = await trainBoard(
    [
      placed("knight", 0, 1),
      placed("knight", 0, 3),
      placed("orc", 2, 1, 1),
      placed("orc", 2, 3, 1),
    ],
    {
      hand: ["gust"],
      premiumTiles: [
        { type: "SendTrain", x: 1, y: 1, linkTarget: 3 },
        { type: "SendTrain", x: 1, y: 3, linkTarget: 5 },
      ],
    },
  );
  b.game.handleHandClick(0);
  b.game.handleTileClick(4, 2);
  const columns = (frame: RenderState) => frame.trains.map((t) => t.column);
  deepEqual(columns(b.advance(2010)), [3]);
  deepEqual(columns(b.advance(1480)), [3]);
  deepEqual(columns(b.advance(20)), [5]);
});

test("a unit deployed onto a SendTrain square sends the train once its entrance is done: its Deploy clip, or the 0.1s pop without one", async () => {
  for (const [puppets, seconds] of [
    [["TrainHazard", "knight"], 0.4],
    [["TrainHazard"], 0.1],
  ] as const) {
    const b = await trainBoard(
      [],
      {
        hand: ["knight"],
        deployZone: [{ x: 1, y: 3, player: 0 }],
      },
      [...puppets],
    );
    b.game.handleHandClick(0);
    b.game.handleTileClick(1, 3);
    equal(b.advance(seconds * 1000 - 10).trains.length, 0, `${seconds}`);
    equal(b.advance(20).trains.length, 1, `${seconds}`);
  }
});

test("a train takes the link of a medic it takes off the board with it: the ally's ubercharge comes off", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("linker", 3, 1, 1, { healthFraction: 0.1 }),
    placed("orc", 4, 1, 1),
  ]);
  const medic = b.unit("linker");
  const ally = b.unit("orc");
  medic.linkedTo = ally.id;
  attachBuff(ally, UBER, medic.id);
  walkOn(b);
  deepEqual(ally.buffs, []);
});

test("an undo takes the train back with the walk that sent it", async () => {
  const b = await trainBoard();
  walkOn(b);
  b.advance(1000);
  b.game.undo();
  const frame = b.advance(0);
  equal(b.game.game.units.length, 6);
  deepEqual(frame.trains, []);
  deepEqual(switchLooks(frame), [
    [1, 3, "off-hd.png"],
    [8, 0, "off-hd.png"],
  ]);
  equal(frame.units.length, 6, "nobody's being carried off");
});

test("the crystals see a train as they see any cast, 0.7s after it sets off", async () => {
  const b = await trainBoard(
    [
      placed("knight", 0, 3),
      placed("crystal", 1, 0),
      placed("orc", 3, 0, 1, { healthFraction: 0.1 }),
    ],
    { premiumTiles: [...SWITCHES, { type: "VictoryDamageAdd", x: 3, y: 0 }] },
    ["TrainHazard", "knight", "crystal"],
    { ...CRYSTAL_ART, ...DEBUFF_ART },
  );
  const ours = b.unit("crystal");
  deepEqual(debuffOn(b.advance(0), ours), lit("Idle"));
  walkOn(b);
  deepEqual(debuffOn(b.advance(990), ours), lit("Idle"));
  deepEqual(debuffOn(b.advance(20), ours), lit("Death"));
});

test("a board with a SendTrain square loads its switch and the train with the rest; one without loads neither", async () => {
  let fetched = recordFetches();
  await trainBoard([placed("knight", 0, 3)]);
  ok(fetched.some((url) => url.endsWith("/train/switch.Puppet")));
  ok(fetched.some((url) => url.endsWith("/test/TrainHazard.Puppet")));
  fetched = recordFetches();
  await board(STANDARD, {}, {}, [], PUPPET_ART, ["TrainHazard", "knight"]);
  equal(
    fetched.some((url) => /switch|TrainHazard/.test(url)),
    false,
  );
});

test("a switch whose art won't load isn't drawn, and the train still runs", async () => {
  breakFetch((url) => url.endsWith("/train/switch.Puppet"));
  const b = await trainBoard();
  walkOn(b);
  equal(b.game.game.units.length, 1);
  const frame = b.advance(400);
  deepEqual(frame.switches, []);
  equal(frame.trains.length, 1);
});

test("a train whose art won't load isn't drawn, but it still runs", async () => {
  breakFetch((url) => url.endsWith("/test/TrainHazard.Puppet"));
  const b = await trainBoard();
  walkOn(b);
  equal(b.game.game.units.length, 1);
  const frame = b.advance(400);
  equal(frame.switches.length, 2);
  deepEqual(frame.trains, []);
});

test("a board with no switch puppet for its squares, and no train art, draws neither, and the train still runs", async () => {
  const info = PREMIUM_TILES.get("sendtrain")!;
  PREMIUM_TILES.delete("sendtrain");
  restore.push(() => PREMIUM_TILES.set("sendtrain", info));
  const b = await trainBoard(TRACKSIDE, {}, ["knight", "orc"]);
  walkOn(b);
  equal(b.game.game.units.length, 1);
  const frame = b.advance(400);
  deepEqual(frame.switches, []);
  deepEqual(frame.trains, []);
});

test("a train whose rest clip won't load holds still once its Play is over", async () => {
  breakFetch((url) => url.endsWith("/train/Rest.PuppetAnim"));
  const b = await trainBoard([placed("knight", 0, 3)]);
  walkOn(b);
  equal(pictureOf(b.advance(300).trains[0]!.pose), "run-hd.png");
  deepEqual(b.advance(1100).trains[0]!.pose, []);
});

test("a unit that dies on its own knockout is carried off by the train like the rest, not faded out", async () => {
  const b = await trainBoard([
    placed("knight", 0, 3),
    placed("skeleton", 3, 4, 1, { healthFraction: 0.1 }),
  ]);
  const skeleton = b.unit("skeleton");
  walkOn(b);
  equal(b.game.game.units.includes(skeleton), false);
  // Hit 0.9s in; its knockout's slow motion starts there, so the frame
  // that crosses it runs at full speed and the rest at a tenth.
  b.advance(899);
  const frame = b.advance(101);
  ok(frame.units.includes(skeleton));
  equal(frame.unitOpacity.has(skeleton.id), false, "not fading");
  ok(frame.unitHops.get(skeleton.id)!.lift < 0, "carried");
});

test("a board with no TrainHazard type sends nothing from its squares", async () => {
  const hazard = DATABASE.get("TrainHazard")!;
  DATABASE.delete("TrainHazard");
  restore.push(() => DATABASE.set("TrainHazard", hazard));
  const b = await trainBoard();
  walkOn(b);
  equal(b.game.game.units.length, 6);
  equal(b.advance(400).trains.length, 0);
  equal(b.log.includes("A train runs down column 3."), false);
});

test("a switch's _Color mask shows over its picture, untinted: the board builds it white", async () => {
  const b = await trainBoard([placed("knight", 0, 3)], {}, undefined, {
    "train/lit_Color.png": { w: 20, h: 40 },
  });
  walkOn(b);
  const [lamp] = b.advance(300).switches;
  equal(lamp!.pose.length, 2, "the picture, then its mask");
  equal(pictureOf(lamp!.pose), "lit-hd.png");
});

// --- the player banners --------------------------------------------------

/** The banners' own art, which does load here. */
const PLAYER_BANNER_ART = {
  "UI/PlayerBanner-iPad.png": { w: 350, h: 78 },
  "UI/PlayerBanner_Color-iPad.png": { w: 350, h: 78 },
  "VsBadge.png": { w: 101, h: 69 },
};

/** The standard board, with the orcs' crystal in their pool, right where the knight can hit it. */
const WITH_CRYSTAL = [
  ...STANDARD,
  placed("crystal", 2, 1, 1, { victoryHealthPool: true }),
];

async function bannerBoard(
  preplace: PreplacedUnit[] = WITH_CRYSTAL,
  over: Partial<GameSettings> = {},
  puzzleOver: Partial<PuzzleData> = {},
  options: Parameters<typeof board>[6] = {},
) {
  return board(preplace, over, puzzleOver, [], PLAYER_BANNER_ART, [], options);
}

/** Both sides of the banners in `frame` - left (the human's), then right. */
const sidesOf = (frame: RenderState) => frame.playerBanner!.sides;

const LOW_PEAK = 178 / 255;

test("without the ribbon's art there are no banners", async () => {
  const { frames } = await board();
  equal(frames.at(-1)!.playerBanner, null);
});

test("the banners: the human's side is You, the other Opponent, in the strings table's words, with the VS badge between", async () => {
  await withStrings({ You: "Du", Opponent: "Gegner" }, async () => {
    const { frames } = await bannerBoard();
    const banner = frames.at(-1)!.playerBanner!;
    deepEqual(
      banner.sides.map((s) => s.name),
      ["Du", "Gegner"],
    );
    ok(banner.vsBadge, "the badge loaded");
    equal(banner.banner.naturalWidth, 350);
  });
});

test("an online game's banners name the two players, each on their own side, home or away", async () => {
  const names = async (player: number) => {
    const { frames } = await bannerBoard(
      WITH_CRYSTAL,
      {},
      {},
      { player, playerName: "Ada_99", opponentName: "Bob-the-Brave" },
    );
    return sidesOf(frames.at(-1)!).map((s) => s.name);
  };
  deepEqual(await names(0), ["Ada_99", "Bob-the-Brave"]);
  deepEqual(await names(1), ["Bob-the-Brave", "Ada_99"]);
});

/** The art of the avatar every player starts with, and of another, as the banners load it. */
const AVATAR = "UI/Avatars/Knight_v0.jpg";
const AVATAR_COLOR = "UI/Avatars/Knight_v0_Color.png";
const WRAITH = "UI/Avatars/Wraith_v2.jpg";
const WRAITH_COLOR = "UI/Avatars/Wraith_v2_Color.png";

/** The banners' avatars on an online game's board - or, with no `submit`, a challenge's - with `art` there to load, each a pixel wider than the last, and the players' `avatars`. */
async function avatarsWith(
  art: string[],
  submit?: "ready" | "waiting",
  avatars?: (string | null)[],
) {
  const loaded = Object.fromEntries(
    art.map((name, i) => [name, { w: 256 + i, h: 256 }]),
  );
  const { frames } = await board(
    WITH_CRYSTAL,
    {},
    {},
    [],
    { ...PLAYER_BANNER_ART, ...loaded },
    [],
    { submit, avatars },
  );
  return sidesOf(frames.at(-1)!).map((s) => s.avatar);
}

test("an online game's banners show both players' avatars, each tinted in its player's colour, whoever's turn it is", async () => {
  await withTeamColours(async () => {
    for (const submit of ["ready", "waiting"] as const) {
      const [home, away] = await avatarsWith([AVATAR, AVATAR_COLOR], submit);
      // Neither has picked one: both have the one they started with.
      equal(home!.picture.naturalWidth, 256);
      equal(away!.picture.naturalWidth, 256);
      ok(home!.tint && away!.tint, "both tinted");
      ok(home!.tint !== away!.tint, "in their own colours");
    }
  });
});

test("each banner shows its own side's player's avatar, by the side they're on", async () => {
  await withTeamColours(async () => {
    const art = [AVATAR, AVATAR_COLOR, WRAITH, WRAITH_COLOR];
    const widths = async (avatars: (string | null)[]) =>
      (await avatarsWith(art, "ready", avatars)).map((avatar) => [
        avatar!.picture.naturalWidth,
        avatar!.tint!.width,
      ]);
    const [knight, wraith] = [
      [256, 257],
      [258, 259],
    ];
    deepEqual(await widths([null, "Wraith_v2.jpg"]), [knight, wraith]);
    deepEqual(await widths(["Wraith_v2.jpg", "Knight_v0.jpg"]), [
      wraith,
      knight,
    ]);
  });
});

test("a challenge's banners have no avatars, though the art's there", async () => {
  deepEqual(await avatarsWith([AVATAR, AVATAR_COLOR]), [null, null]);
});

test("an avatar whose colour mask won't load shows untinted; with no picture there's none, only its warning", async () => {
  await withTeamColours(async () => {
    /** The avatar warnings so far. */
    const warned = () =>
      warnings.mock.calls
        .map((call) => String(call.arguments[0]))
        .filter((message) => message.startsWith("Avatar art"));
    const [home] = await avatarsWith([AVATAR], "ready");
    equal(home!.tint, null);
    // Once for each player.
    deepEqual(
      warned(),
      Array(2).fill(`Avatar art not found: "${AVATAR_COLOR}"`),
    );
    deepEqual(await avatarsWith([AVATAR_COLOR], "ready"), [null, null]);
    deepEqual(
      warned().slice(2),
      Array(2).fill(`Avatar art not found: "${AVATAR}"`),
    );
  });
});

test("a puzzle that hides the player banner has none", async () => {
  const { frames } = await bannerBoard(
    WITH_CRYSTAL,
    {},
    {
      script: {
        onStart: [
          {
            tag: "hideUI",
            attrs: { name: "PlayerBanner" },
            text: "",
            body: [],
          },
        ],
      },
    },
  );
  equal(frames.at(-1)!.playerBanner, null);
});

/**
 * Runs `run` with both sides' palettes loaded: Blue (and Cyan) for home,
 * Red (and Teal, the same colour as Cyan) for away.
 */
async function withTeamColours(run: () => Promise<void>) {
  const colours = async (xml: string) => {
    const ours = globalThis.fetch;
    mockFetch(() => xml);
    try {
      await loadPlayerColors("colors.xml");
    } finally {
      globalThis.fetch = ours;
    }
  };
  await colours(`<PlayerColors>
    <home><color name="Blue" red="45" green="130" blue="200"/><color name="Cyan" red="0" green="225" blue="200"/></home>
    <away><color name="Red" red="234" green="50" blue="50"/><color name="Teal" red="0" green="225" blue="200"/></away>
  </PlayerColors>`);
  try {
    await run();
  } finally {
    await colours("<PlayerColors><home/><away/></PlayerColors>");
  }
}

test("each banner is tinted in its player's colour: their side's pick, or its first with none", async () => {
  await withTeamColours(async () => {
    const tints = async (colors?: (string | null)[]) => {
      const { frames, advance } = await bannerBoard(
        WITH_CRYSTAL,
        {},
        {},
        { colors },
      );
      const sides = sidesOf(frames.at(-1)!);
      equal(
        sidesOf(advance(0))[0].tint,
        sides[0].tint,
        "made once, not every frame",
      );
      return sides.map((side) => side.tint);
    };
    // A tint is the one canvas made for its mask in its colour, so two the
    // same colour are the same canvas: Cyan and Teal are.
    const [home, away] = await tints();
    ok(home && away, "both sides tinted");
    ok(home !== away, "in their own colours: Blue and Red");
    const [cyan, red] = await tints(["Cyan", null]);
    ok(cyan !== red, "the home pick, Cyan, and away's first, Red");
    const [cyanAgain, teal] = await tints(["Cyan", "Teal"]);
    equal(
      cyanAgain,
      teal,
      "each side's own pick: Cyan, and the same colour away",
    );
    const [blue, tealAgain] = await tints([null, "Teal"]);
    ok(blue !== tealAgain, "home's first, Blue, and the away pick, Teal");
  });
});

test("a banner with no colour to tint it in is the grey ribbon alone", async () => {
  const { frames } = await bannerBoard();
  deepEqual(
    sidesOf(frames.at(-1)!).map((s) => s.tint),
    [null, null],
  );
});

test("a side with a pool shows its percentage; one without shows how many units it has left", async () => {
  const { frames } = await bannerBoard(
    [
      ...STANDARD,
      placed("knight", 1, 1, 0, { knockedOut: true }), // down, so not counted
      placed("crystal", 2, 1, 1, {
        victoryHealthPool: true,
        healthFraction: 0.5,
      }),
      placed("crystal", 7, 4, 1), // not in the pool, and not a unit either
    ],
    {},
    // The rack takes six; the seventh stays in the chest. Only the heroes
    // count - not the sword, nor a tile the database doesn't know.
    {
      hand: ["knight", "sword", "ghost", "archer", "sword", "sword", "knight"],
    },
  );
  deepEqual(
    sidesOf(frames.at(-1)!).map((s) => s.number),
    // The knight and archer standing, plus a knight and an archer in the
    // rack and a knight in the chest.
    ["5", "50%"],
  );
});

test("a pool's percentage is of the max HP its units' gear gives them", async () => {
  const { frames } = await bannerBoard([
    ...STANDARD,
    placed("crystal", 2, 1, 1, {
      victoryHealthPool: true,
      equip: ["resistHelm"],
      healthFraction: 0.95,
    }),
  ]);
  // 1045 of 1100.
  equal(sidesOf(frames.at(-1)!)[1]!.number, "95%");
});

test("with the victory pool switched off, both sides count their units", async () => {
  const { frames } = await bannerBoard(WITH_CRYSTAL, {
    useVictoryHealthPool: false,
  });
  deepEqual(
    sidesOf(frames.at(-1)!).map((s) => s.number),
    ["2", "1"],
  );
});

test("a press fades in the numbers over 0.075s and every unit's health bar over 0.1s, and letting go fades them back out", async () => {
  const { game, frames, advance, unit } = await bannerBoard();
  const opacity = (frame: RenderState) => frame.playerBanner!.numberOpacity;
  const bars = (frame: RenderState) =>
    ["knight", "archer", "orc", "crystal"].map((name) =>
      frame.healthBarOpacity.get(unit(name).id),
    );
  equal(opacity(frames.at(-1)!), 0, "hidden to start with");
  deepEqual(bars(frames.at(-1)!), [undefined, undefined, undefined, undefined]);
  game.touchBegan(null, 5, 0); // an empty tile
  equal(opacity(advance(0)), 0);
  deepEqual(bars(advance(0)), [0, 0, 0, 0], "every unit's, starting from none");
  let frame = advance(37.5);
  near(opacity(frame), 0.5);
  for (const bar of bars(frame)) near(bar!, 0.375);
  equal(opacity(advance(37.5)), 1);
  deepEqual(bars(advance(25)), [1, 1, 1, 1]);
  equal(opacity(advance(1000)), 1, "up for as long as it's held");
  deepEqual(bars(frames.at(-1)!), [1, 1, 1, 1]);
  game.touchEnded(true);
  frame = advance(37.5);
  near(opacity(frame), 0.5);
  for (const bar of bars(frame)) near(bar!, 0.625);
  equal(opacity(advance(37.5)), 0);
  deepEqual(bars(advance(25)), [undefined, undefined, undefined, undefined]);
});

test("a press let go mid-fade fades back out from where it had got to", async () => {
  const { game, advance, unit } = await bannerBoard();
  game.touchBegan(null, 5, 0);
  advance(50);
  game.touchEnded(true);
  const frame = advance(37.5);
  // Out from 2/3 of the way, over 0.075s; the bar from half, over 0.1s.
  near(frame.playerBanner!.numberOpacity, 1 / 3);
  near(frame.healthBarOpacity.get(unit("knight").id)!, 0.5 * (1 - 0.375));
});

test("a tap on one of your own units leaves the numbers and the bars up until the next press ends, whatever that is", async () => {
  const { game, advance, unit } = await bannerBoard();
  const knight = unit("knight");
  const shown = (frame: RenderState) => [
    frame.playerBanner!.numberOpacity,
    frame.healthBarOpacity.get(knight.id),
  ];
  game.touchBegan(null, 2, 2);
  advance(100);
  game.touchEnded(true);
  deepEqual(shown(advance(5000)), [1, 1], "still up");
  // The next press - even another tap on the knight - only ends it.
  game.touchBegan(null, 2, 2);
  deepEqual(shown(advance(5000)), [1, 1]);
  game.touchEnded(true);
  deepEqual(shown(advance(100)), [0, undefined]);
  // And the one after that is a fresh press again.
  game.touchBegan(null, 2, 2);
  advance(100);
  game.touchEnded(true);
  deepEqual(shown(advance(5000)), [1, 1]);
});

test("a press on your own unit that drags, or is cancelled, lets go as usual", async () => {
  const { game, advance } = await bannerBoard();
  game.touchBegan(null, 2, 2);
  advance(100);
  game.touchEnded(false);
  equal(advance(100).playerBanner!.numberOpacity, 0);
});

test("only a tap on one of your own pieces leaves the touch up: a tile in the rack, a unit on the board, but no crystal, body or rack-only unit there", async () => {
  const held = async (
    on: [number | null, number, number],
    preplace: PreplacedUnit[],
    hand: string[] = [],
  ) => {
    const { game, advance } = await bannerBoard(preplace, {}, { hand });
    game.touchBegan(...on);
    advance(100);
    game.touchEnded(true);
    return advance(100).playerBanner!.numberOpacity === 1;
  };
  const ours = (name: string, over: Partial<PreplacedUnit> = {}) => [
    ...WITH_CRYSTAL,
    placed(name, 5, 0, 0, over),
  ];
  equal(await held([null, 5, 0], ours("archer")), true, "a unit of yours");
  equal(await held([null, 3, 2], WITH_CRYSTAL), false, "the enemy's");
  equal(await held([null, 5, 0], WITH_CRYSTAL), false, "an empty tile");
  equal(await held([null, 5, 0], ours("crystal")), false, "your crystal");
  equal(
    await held([null, 5, 0], ours("archer", { knockedOut: true })),
    false,
    "a body of yours",
  );
  equal(
    await held([null, 5, 0], ours("bamboo")),
    false,
    "rack-only, on the board",
  );
  equal(
    await held([0, 0, 0], WITH_CRYSTAL, ["bamboo"]),
    true,
    "rack-only, in it",
  );
  equal(
    await held([1, 0, 0], WITH_CRYSTAL, ["sword", "knight"]),
    true,
    "a unit",
  );
  equal(await held([0, 0, 0], WITH_CRYSTAL, ["sword"]), true, "an item");
  equal(
    await held([1, 0, 0], WITH_CRYSTAL, ["knight"]),
    false,
    "an empty slot",
  );
  equal(await held([0, 0, 0], WITH_CRYSTAL, ["crystal"]), false, "a crystal");
});

test("the Monk's debuff: the bar's end shows the quarter his hit took off the max, from the hit", async () => {
  const { game, advance, unit } = await artBoard(
    [placed("abbot", 2, 2), placed("orc", 3, 2, 1)],
    ["abbot", "orc"],
  );
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  // A touch puts the bars up; let go, and the attack goes in while the
  // orc's still shows.
  game.touchBegan(null, 3, 2);
  advance(50);
  game.touchEnded(true);
  game.handleTileClick(3, 2);
  // 300 off 1000 is 700, under the new 750: it keeps 700.
  equal(orc.hp, 700);
  const before = advance(60);
  ok(before.healthBarOpacity.has(orc.id));
  equal(before.healthBarLoss.has(orc.id), false, "not before the hit");
  const after = advance(700);
  equal(after.healthBarLoss.get(orc.id), 0.25, "from the hit");
});

test("the bar's striped end is HP_Debuff.png", async () => {
  const { frames } = await board(STANDARD, {}, {}, [], {
    "HP_Debuff.png": { w: 78, h: 11 },
  });
  equal(frames.at(-1)!.healthBarImages.debuff?.naturalWidth, 78);
});

test("a touch snaps every bar to its unit's health now, even mid-hit", async () => {
  const { game, advance, unit } = await bannerBoard();
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  advance(60);
  equal(advance(0).displayHp.get(orc.id), 1000, "still the pre-hit health");
  game.touchBegan(null, 5, 0);
  const frame = advance(0);
  equal(frame.displayHp.has(orc.id), false, "its health now");
  equal(frame.effectHp.has(orc.id), false, "no trail");
  equal(
    advance(500).displayHp.has(orc.id),
    false,
    "and the hit doesn't replay",
  );
});

test("a hit's bar starts from wherever the touch left it, and holds there until the hit lands", async () => {
  const { game, advance, unit } = await bannerBoard();
  const [knight, orc] = [unit("knight"), unit("orc")];
  game.handleTileClick(2, 2);
  game.touchBegan(null, 3, 2);
  advance(50);
  // Let go, and the attack goes in: the knight's bar fades on out, the
  // orc's waits for its hit at 0.5.
  game.touchEnded(true);
  game.handleTileClick(3, 2);
  let frame = advance(60);
  near(frame.healthBarOpacity.get(knight.id)!, 0.5 * (1 - 0.6));
  near(frame.healthBarOpacity.get(orc.id)!, 0.5);
  frame = advance(60);
  equal(frame.healthBarOpacity.has(knight.id), false);
  near(frame.healthBarOpacity.get(orc.id)!, 0.5, "the hit lands");
  near(advance(50).healthBarOpacity.get(orc.id)!, 0.75);
  near(advance(50).healthBarOpacity.get(orc.id)!, 1);
  near(advance(1000).healthBarOpacity.get(orc.id)!, 1);
  near(advance(50).healthBarOpacity.get(orc.id)!, 0.5);
  equal(advance(50).healthBarOpacity.has(orc.id), false);
});

test("a press while a hit's bar is up takes it over: let go, it fades out then and there", async () => {
  const { game, advance, unit } = await bannerBoard();
  const orc = unit("orc");
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  equal(advance(320).healthBarOpacity.get(orc.id), 1, "up for its hit");
  game.touchBegan(null, 5, 0);
  equal(advance(2000).healthBarOpacity.get(orc.id), 1, "up while held");
  game.touchEnded(false);
  near(advance(50).healthBarOpacity.get(orc.id)!, 0.5);
  equal(advance(50).healthBarOpacity.has(orc.id), false);
});

test("selecting a unit puts no bars up on its own", async () => {
  const { game, advance } = await bannerBoard();
  game.handleTileClick(2, 2);
  ok(game.selectedUnit);
  equal(advance(100).healthBarOpacity.size, 0);
});

test("a side's bar shows its pool, and a side with none shows full", async () => {
  const { frames } = await bannerBoard([
    ...STANDARD,
    placed("crystal", 2, 1, 1, {
      victoryHealthPool: true,
      healthFraction: 0.6,
    }),
  ]);
  const [human, orcs] = sidesOf(frames.at(-1)!);
  deepEqual([human.fill, human.trail], [1, 1]);
  near(orcs.fill, 0.6);
  near(orcs.trail, 0.6);
});

test("a hit on a crystal moves its side's bar with the damage number: the fill at once, the trail 0.4s later", async () => {
  const { game, frames, unit, advance } = await bannerBoard();
  const crystal = unit("crystal");
  const after = 1 - damageOf(game, unit("knight"), crystal) / 1000;
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  const orcs = (frame: RenderState) => sidesOf(frame)[1];

  equal(orcs(frames.at(-1)!).fill, 1, "the hit hasn't shown yet");
  equal(orcs(advance(119)).fill, 1);
  // 0.12s, with the crystal's own bar.
  const hit = advance(11);
  near(orcs(hit).fill, after);
  near(hit.displayHp.get(crystal.id)!, after * 1000);
  equal(orcs(advance(0)).trail, 1, "the trail holds");
  equal(orcs(advance(390)).trail, 1);
  near(orcs(advance(50)).trail, 1 - (1 - after) * Math.sqrt(0.25));
  const done = orcs(advance(160));
  near(done.fill, after);
  near(done.trail, after);
});

/** The orcs with two crystals in their pool, the one by the knight a hit from gone: his 300 takes its last 100. */
const NEARLY_LOST = [
  ...STANDARD,
  placed("crystal", 2, 1, 1, { victoryHealthPool: true, healthFraction: 0.1 }),
  placed("crystal", 7, 4, 1, { victoryHealthPool: true }),
];

/** The knight destroys the crystal beside him, then steps onto what's left of it, which takes it off the board. */
function destroyAndStomp(game: GameController) {
  const crystals = () => game.game.units.filter((u) => u.stats.victoryUnit);
  const before = crystals().length;
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(crystals().length, before, "destroyed, it lies where it stood");
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(crystals().length, before - 1, "stepped on, it's gone");
}

test("a destroyed crystal still counts in its side's bar and number once it's stepped on", async () => {
  const { game, advance } = await bannerBoard(NEARLY_LOST);
  const orcs = () => sidesOf(advance(0))[1];
  near(orcs().fill, 0.55);
  equal(orcs().number, "55%");
  destroyAndStomp(game);
  advance(5000);
  // 1000 of the 2000 the side started with, not of the 1000 still there.
  equal(orcs().number, "50%");
  game.endTurn();
  near(orcs().fill, 0.5, "a new turn's snap");
  near(orcs().trail, 0.5);
});

test("a side's last crystal stepped on leaves its bar empty and at 0%, and undoing it all fills it again", async () => {
  const { game, advance } = await bannerBoard(NEARLY_LOST.slice(0, -1));
  const orcs = () => sidesOf(advance(0))[1];
  destroyAndStomp(game);
  advance(5000);
  game.undo();
  deepEqual([orcs().fill, orcs().number], [0, "0%"], "back on the board");
  game.undo();
  near(orcs().fill, 0.1);
  equal(orcs().number, "10%");
  destroyAndStomp(game);
  game.endTurn();
  const { fill, trail, number } = orcs();
  deepEqual([fill, trail, number], [0, 0, "0%"]);
});

test("a saved board that's lost a crystal still counts it in its side's bar and number", async () => {
  const from = await board(NEARLY_LOST, {}, {}, [], {}, [], {
    submit: "ready",
  });
  destroyAndStomp(from.game);
  const saved = from.game.endTurnToSend().board as unknown as SavedBoard;
  const { game, advance } = await bannerBoard(
    NEARLY_LOST,
    {},
    {},
    { submit: "ready", player: 1 },
  );
  game.loadBoard(saved);
  const orcs = sidesOf(advance(0))[1];
  near(orcs.fill, 0.5);
  equal(orcs.number, "50%");
});

test("a hit on an ordinary unit leaves the bars where they are", async () => {
  const { game, advance } = await bannerBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(3, 2);
  const frame = advance(1000);
  deepEqual(
    sidesOf(frame).map((s) => [s.fill, s.trail]),
    [
      [1, 1],
      [1, 1],
    ],
  );
});

test("undo snaps a crystal's bar straight back, with no trail", async () => {
  const { game, advance } = await bannerBoard();
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  advance(200);
  game.undo();
  const orcs = sidesOf(advance(0))[1];
  deepEqual([orcs.fill, orcs.trail], [1, 1]);
});

test("a new turn snaps the bars to the pools, cutting a drain short", async () => {
  const { game, unit, advance } = await bannerBoard();
  const after = 1 - damageOf(game, unit("knight"), unit("crystal")) / 1000;
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  advance(200);
  game.endTurn();
  const orcs = sidesOf(advance(0))[1];
  near(orcs.fill, after);
  near(orcs.trail, after);
});

test("a pool below a quarter pulses its bar red from the start", async () => {
  const { frames, advance } = await bannerBoard([
    ...STANDARD,
    placed("crystal", 2, 1, 1, {
      victoryHealthPool: true,
      healthFraction: 0.2,
    }),
  ]);
  equal(sidesOf(frames.at(-1)!)[1].lowWarning, 0, "dark for its first 0.95s");
  near(sidesOf(advance(1700))[1].lowWarning, LOW_PEAK);
  equal(sidesOf(advance(0))[0].lowWarning, 0, "the side with no pool doesn't");
});

test("a hit that takes a pool below a quarter starts the pulse with the bar; an undo stops it", async () => {
  const { game, advance } = await bannerBoard([
    ...STANDARD,
    // The knight's 300 takes it from 400 to 100.
    placed("crystal", 2, 1, 1, {
      victoryHealthPool: true,
      healthFraction: 0.4,
    }),
  ]);
  game.handleTileClick(2, 2);
  game.handleTileClick(2, 1);
  equal(sidesOf(advance(120))[1].lowWarning, 0);
  near(sidesOf(advance(10))[1].fill, 0.1);
  // 0.12s + 1.7s: the first pulse's peak.
  near(sidesOf(advance(1690))[1].lowWarning, LOW_PEAK);
  game.undo();
  equal(sidesOf(advance(0))[1].lowWarning, 0);
  equal(sidesOf(advance(1700))[1].lowWarning, 0);
});

test("a pulse already running carries on through the next low hit, rather than starting over", async () => {
  const { game, advance } = await bannerBoard([
    ...STANDARD,
    // 450 of 2000: pulsing from the start.
    placed("crystal", 2, 1, 1, {
      victoryHealthPool: true,
      healthFraction: 0.35,
    }),
    placed("crystal", 6, 4, 1, {
      victoryHealthPool: true,
      healthFraction: 0.1,
    }),
  ]);
  advance(1700);
  game.handleTileClick(2, 2);
  // Down to 150 of 2000: still low. (Not a knockout, whose slow motion
  // would hold the clock back.)
  game.handleTileClick(2, 1);
  // 2.55s into the first pulse, which is fading down from its second peak;
  // a pulse started over at the hit would still be dark.
  near(sidesOf(advance(850))[1].lowWarning, lowWarningOpacity(2.55));
  ok(lowWarningOpacity(2.55) > 0);
});

// --- the unit bio ---------------------------------------------------------

/** A bio card's art, which does load here. */
const BIO_ART = {
  "HelpTooltip_BG.png": { w: 418, h: 441 },
  "HelpTooltip_Separator.png": { w: 293, h: 53 },
  "HelpTooltip_SeparatorWide.png": { w: 381, h: 53 },
  "HelpTooltip_InsetHP.png": { w: 125, h: 31 },
  "HelpTooltip_HPBar.png": { w: 114, h: 22 },
  "HelpTooltip_HP.png": { w: 56, h: 56 },
  "HelpTooltip_Bulletpoint.png": { w: 12, h: 11 },
  "UI/TooltipIcon_PhysDmg.png": { w: 44, h: 44 },
  "UI/TooltipIcon_MagicDmg.png": { w: 44, h: 45 },
  "UI/TooltipIcon_PhysDef.png": { w: 44, h: 44 },
  "UI/TooltipIcon_MagicRes.png": { w: 44, h: 43 },
  "UI/TooltipIcon_Range.png": { w: 44, h: 44 },
  "TooltipIcon_RangeTile.png": { w: 24, h: 23 },
  "UI/TooltipIcon_Movement.png": { w: 44, h: 46 },
  "TooltipIcon_MovementTile.png": { w: 24, h: 23 },
  "UI/Avatars/Paladin_v1.jpg": { w: 256, h: 256 },
  "TileRack.png": { w: 600, h: 150 },
};

/** The bio's test items: gear with a portrait, and a spell with none. */
DATABASE.set(
  "bioSword",
  stats({
    name: "bioSword",
    type: "gear",
    cls: "Gear: Weapon",
    portrait: "UI/Avatars/Sword.jpg",
  }),
);
DATABASE.set(
  "bioSpell",
  stats({ name: "bioSpell", type: "power", cls: "Spell" }),
);
POWERUPS.set("bioSword", item({ buff: buff("bioSword") }));
const BIO_ITEM_ART = { ...BIO_ART, "UI/Avatars/Sword.jpg": { w: 200, h: 200 } };

/** The bio's test units: a magic hero with a portrait, one whose portrait doesn't load, one with a row-long reach. */
DATABASE.set(
  "bioMage",
  stats({
    name: "bioMage",
    cls: "Caster",
    portrait: "UI/Avatars/Paladin_v1.jpg",
    hitpoints: 800,
    power: 200,
    defense: 15,
    resist: 10,
    maxRange: 2,
    moveRange: 3,
    damageType: "Magic",
  }),
);
DATABASE.set(
  "bioLost",
  stats({ name: "bioLost", cls: "Caster", portrait: "UI/Avatars/Lost.jpg" }),
);
DATABASE.set(
  "bioSniper",
  stats({
    name: "bioSniper",
    cls: "Shooter",
    maxRange: 2,
    bonusRange: { xMin: -7, xMax: 7, yMin: 0, yMax: 1 },
  }),
);
DATABASE.set(
  "bioCrystal",
  stats({
    name: "bioCrystal",
    cls: "Victory Unit",
    victoryUnit: true,
    hitpoints: 9000,
    power: 0,
    maxRange: 0,
    moveRange: 0,
  }),
);

function bioBoard(
  preplace: PreplacedUnit[] = STANDARD,
  puzzleOver: Partial<PuzzleData> = {},
  art: Record<string, { w: number; h: number }> = BIO_ART,
  over: Partial<GameSettings> = {},
) {
  return board(preplace, over, puzzleOver, [], art);
}

/** The bio cards in a frame: units', unless a test's looking for an item's (see itemCardIn). */
const biosIn = (frame: RenderState) =>
  frame.unitBios as (RenderState["unitBios"][number] & {
    content: UnitBioContent;
  })[];

/** The item card in a frame. */
const itemCardIn = (frame: RenderState) => {
  const [card] = frame.unitBios;
  equal(card!.content.kind, "item");
  return card!;
};

/** Presses at the middle of tile (x, y), `ms` apart: what became of the second. */
function doubleTap(
  b: Awaited<ReturnType<typeof bioBoard>>,
  x: number,
  y: number,
  ms = 100,
): boolean {
  const [px, py] = tileCentre(x, y);
  equal(b.game.doubleTapUnitBio(px, py), false, "the first press only notes");
  b.advance(ms);
  return b.game.doubleTapUnitBio(px, py);
}

// First of the bio's tests, while the close sound's still only been loaded
// by the board: sound.ts keeps what it's decoded for the whole run.
test("the close sound's ready with the board's others: it plays on the very first press", async () => {
  const b = await bioBoard();
  doubleTap(b, 2, 2);
  b.advance(200);
  played.length = 0;
  b.game.dismissUnitBio();
  deepEqual(played.length, 1);
  ok(heard("UI_Game_Question_Card_OUT.mp3"));
});

test("two presses on a piece open its bio, flying in from just right of it to the screen's middle", async () => {
  const b = await bioBoard();
  equal(biosIn(b.advance(0)).length, 0);
  equal(doubleTap(b, 2, 2), true, "the press is taken");
  const [px, py] = tileCentre(2, 2);
  const [first] = biosIn(b.advance(0));
  near(first!.x, px + 30);
  near(first!.y, py);
  equal(first!.scale, 0.5);
  equal(first!.opacity, 0);
  equal(first!.art.background.naturalWidth, 418);
  const quarter = biosIn(b.advance(150 / 4))[0]!;
  near(quarter.x, (px + 30 + 512) / 2);
  near(quarter.scale, 0.75);
  near(quarter.opacity, 0.5);
  const [settled] = biosIn(b.advance(150));
  equal(settled!.x, 512);
  near(settled!.y, 768 * 0.45);
  equal(settled!.scale, 1);
  equal(settled!.opacity, 1);
  equal(biosIn(b.advance(60000)).length, 1, "and it stays");
});

test("a bio's range is the reach the unit has now: one cut short loses its row too", async () => {
  const b = await bioBoard([placed("bioSniper", 2, 2)]);
  const reach = async () => {
    doubleTap(b, 2, 2);
    const [card] = biosIn(b.advance(200));
    b.game.dismissUnitBio();
    b.advance(1000);
    const { count, label } = card!.content.ranges!.attack;
    return [count, label.tone];
  };
  const whole = await reach();
  b.unit("bioSniper").buffs.push({
    spec: {
      ...buff("clouded"),
      effects: [
        {
          kind: "modifyStat",
          stat: "attackRange",
          mode: "decreaseTo",
          value: 1,
        },
      ],
    },
    sourceUnitId: 0,
  });
  const cut = await reach();
  deepEqual(
    [whole, cut],
    [
      [9, "plain"],
      [1, "down"],
    ],
  );
});

test("opening a bio makes no sound", async () => {
  const b = await bioBoard();
  played.length = 0;
  doubleTap(b, 2, 2);
  b.advance(200);
  deepEqual(played, []);
});

test("the two presses can be 0.4s apart, and no more", async () => {
  equal(doubleTap(await bioBoard(), 2, 2, 400), true);
  equal(doubleTap(await bioBoard(), 2, 2, 401), false);
});

test("the second press can be 15pt from the first, and no further", async () => {
  const at = async (dx: number) => {
    const b = await bioBoard();
    const [px, py] = tileCentre(2, 2);
    b.game.doubleTapUnitBio(px, py);
    b.advance(100);
    return b.game.doubleTapUnitBio(px + dx, py);
  };
  equal(await at(30), true);
  equal(await at(30.5), false);
});

test("presses too far apart in time or place start over: the next close one is the second", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.doubleTapUnitBio(px, py);
  b.advance(500);
  equal(b.game.doubleTapUnitBio(px, py), false);
  b.advance(100);
  equal(b.game.doubleTapUnitBio(px, py), true);
});

test("two presses on different pieces don't open anything, even within 15pt", async () => {
  const b = await bioBoard([placed("knight", 2, 2), placed("archer", 3, 2)]);
  const [ax, ay] = tileCentre(2, 2);
  const [bx] = tileCentre(3, 2);
  const between = (ax + bx) / 2;
  equal(b.game.doubleTapUnitBio(between - 1, ay), false, "nearer the knight");
  b.advance(100);
  equal(b.game.doubleTapUnitBio(between + 1, ay), false, "nearer the archer");
  equal(biosIn(b.advance(0)).length, 0);
});

test("a piece counts for a press within 40pt of its tile's middle, and the nearest wins", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  const onKnight = async (dy: number) => {
    b.advance(1000);
    b.game.doubleTapUnitBio(px, py + dy);
    b.advance(100);
    const opened = b.game.doubleTapUnitBio(px, py + dy);
    if (opened) {
      b.game.dismissUnitBio();
      b.advance(1000);
    }
    return opened;
  };
  equal(await onKnight(80), true, "exactly 80 pixels");
  equal(await onKnight(80.5), false);
});

test("presses away from any piece open nothing", async () => {
  const b = await bioBoard();
  equal(doubleTap(b, 8, 4), false);
  equal(biosIn(b.advance(0)).length, 0);
});

test("a press away from any piece forgets the last one", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  const [ex, ey] = tileCentre(8, 4);
  b.game.doubleTapUnitBio(px, py);
  b.advance(50);
  b.game.doubleTapUnitBio(ex, ey);
  b.advance(50);
  equal(b.game.doubleTapUnitBio(px, py), false);
});

test("an enemy opens a bio just the same as your own", async () => {
  const b = await bioBoard();
  equal(doubleTap(b, 3, 2), true);
  equal(biosIn(b.advance(0))[0]!.content.name, "orc");
});

test("a knocked-out body opens a bio too, with its HP at nothing", async () => {
  const b = await bioBoard([
    placed("knight", 2, 2),
    placed("orc", 4, 2, 1, { knockedOut: true }),
  ]);
  equal(doubleTap(b, 4, 2), true);
  const { content } = biosIn(b.advance(0))[0]!;
  equal(content.hp, "0/");
  equal(content.fill, 0);
});

test("the third press isn't another double tap: the card takes it, and the slate's wiped", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  doubleTap(b, 2, 2);
  equal(b.game.dismissUnitBio(), true);
  b.advance(200);
  equal(b.game.dismissUnitBio(), false, "gone");
  equal(b.game.doubleTapUnitBio(px, py), false, "the first of a new pair");
  b.advance(100);
  equal(b.game.doubleTapUnitBio(px, py), true);
});

test("a double tap cancels the touch: a tap's hold lets go, and the bars and numbers fade", async () => {
  const b = await board(STANDARD, {}, {}, [], {
    ...BIO_ART,
    ...PLAYER_BANNER_ART,
  });
  const [px, py] = tileCentre(2, 2);
  const knight = b.unit("knight");
  const showing = (frame: RenderState) => [
    frame.playerBanner!.numberOpacity,
    frame.healthBarOpacity.get(knight.id) ?? 0,
  ];
  b.game.doubleTapUnitBio(px, py);
  b.game.touchBegan(null, 2, 2);
  b.advance(100);
  b.game.touchEnded(true);
  deepEqual(showing(b.advance(50)), [1, 1], "held by the tap");
  equal(b.game.doubleTapUnitBio(px, py), true);
  deepEqual(showing(b.advance(200)), [0, 0], "let go");
  // And no hold's left behind: the next press shows the touch afresh.
  b.game.touchBegan(null, 5, 0);
  deepEqual(showing(b.advance(200)), [1, 1]);
  b.game.touchEnded(true);
  deepEqual(
    showing(b.advance(200)),
    [0, 0],
    "and lets go of it on its release",
  );
});

test("a double tap during a press on a piece forgets it was on one", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.doubleTapUnitBio(px, py);
  b.game.touchBegan(null, 2, 2);
  b.advance(100);
  equal(b.game.doubleTapUnitBio(px, py), true);
  b.game.touchEnded(true);
  b.advance(200);
  // A hold would swallow this press's own showing; there is none.
  b.game.touchBegan(null, 5, 0);
  equal(b.advance(200).healthBarOpacity.get(b.unit("knight").id), 1);
});

test("entering a bio drops the first tap's selection: its highlights go at once, and its IdleActive with them", async () => {
  const b = await board(STANDARD, {}, {}, [], { ...PUPPET_ART, ...BIO_ART }, [
    "knight",
  ]);
  const knight = b.unit("knight");
  const [px, py] = tileCentre(2, 2);
  b.game.doubleTapUnitBio(px, py);
  b.game.handleTileClick(2, 2);
  equal(b.game.selectedUnit, knight);
  ok(b.frames.at(-1)!.moveRange.size > 0);
  b.advance(100);
  equal(b.clip(knight), "IdleActive");
  equal(b.game.doubleTapUnitBio(px, py), true);
  equal(b.game.selectedUnit, null);
  equal(b.frames.at(-1)!.moveRange.size, 0, "redrawn with the press");
  equal(b.frames.at(-1)!.unitBios.length, 1);
  b.advance(100);
  ok(b.clip(knight) !== "IdleActive");
  b.game.dismissUnitBio();
  b.advance(1000);
  equal(b.game.selectedUnit, null, "and it doesn't come back with the card");
  ok(b.clip(knight) !== "IdleActive");
});

test("entering a bio lets the ponder loop go: it fades out with the selection, there and then", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.doubleTapUnitBio(px, py);
  b.game.handleTileClick(2, 2);
  deepEqual(fadesOf(PONDER), [[1, 1]], "looping while the knight's selected");
  b.advance(100);
  equal(b.game.doubleTapUnitBio(px, py), true);
  deepEqual(fadesOf(PONDER), [
    [1, 1],
    [0, 0.5],
  ]);
  b.advance(1000);
  equal(timesHeard(PONDER), 1, "and closing the card doesn't bring it back");
  b.game.dismissUnitBio();
  b.advance(1000);
  equal(timesHeard(PONDER), 1);
});

test("the desktop's card keeps the ponder loop going, with its selection", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(3, 2);
  b.game.handleTileClick(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(1000);
  deepEqual(fadesOf(PONDER), [[1, 1]]);
});

test("entering a bio from the rack un-readies the first tap's tile", async () => {
  const b = await bioBoard(WITH_ARCHER_IN_ZONE, {
    hand: ["bioMage"],
    deployZone: ZONE,
  });
  // Draw once, so the rack's in place to be pressed.
  b.advance(0);
  b.game.doubleTapUnitBio(262, 700);
  b.game.handleHandClick(0);
  ok(b.frames.at(-1)!.deployTargets.size > 0, "readied");
  b.advance(100);
  equal(b.game.doubleTapUnitBio(262, 700), true);
  equal(b.frames.at(-1)!.deployTargets.size, 0);
});

test("the desktop's card leaves the selection alone: you can look while you play", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(3, 2);
  b.game.handleTileClick(2, 2);
  equal(b.game.selectedUnit, b.unit("knight"));
  b.game.mouseOverUnitBio(px, py, true);
  equal(b.game.selectedUnit, b.unit("knight"));
  b.game.mouseOverUnitBio(px, py, false);
  equal(b.game.selectedUnit, b.unit("knight"));
});

test("a press takes the open card down: its sound, then 0.9 size and fading, gone at 0.15s", async () => {
  const b = await bioBoard();
  equal(b.game.dismissUnitBio(), false, "no card, nothing taken");
  doubleTap(b, 2, 2);
  b.advance(500);
  played.length = 0;
  equal(b.game.dismissUnitBio(), true);
  equal(played.length, 1);
  ok(heard("UI_Game_Question_Card_OUT.mp3"));
  const half = biosIn(b.advance(50))[0]!;
  near(half.scale, 1 - 0.1 / 3);
  near(half.opacity, 0.5);
  equal(half.x, 512, "it stays where it is");
  equal(biosIn(b.advance(100)).length, 0);
  equal(b.game.dismissUnitBio(), false);
});

test("presses while the card's going are taken too, each with its sound, and don't restart it", async () => {
  const b = await bioBoard();
  doubleTap(b, 2, 2);
  b.advance(500);
  b.game.dismissUnitBio();
  b.advance(50);
  played.length = 0;
  equal(b.game.dismissUnitBio(), true);
  equal(played.length, 1);
  near(biosIn(b.advance(25))[0]!.opacity, 0.25);
  equal(biosIn(b.advance(75)).length, 0);
});

test("a card pressed mid-flight goes down from the size it had", async () => {
  const b = await bioBoard();
  doubleTap(b, 2, 2);
  b.advance(150 / 4);
  b.game.dismissUnitBio();
  near(biosIn(b.advance(0))[0]!.scale, 0.75);
});

test("a card reads what it's told once, as it opens", async () => {
  const b = await bioBoard();
  doubleTap(b, 2, 2);
  const before = biosIn(b.advance(0))[0]!.content;
  b.unit("knight").hp = 1;
  equal(biosIn(b.advance(100))[0]!.content, before);
  equal(before.hp, "1000/");
});

test("a card tells the unit's stats in its game's own words, by its type's strings", async () => {
  await withStrings(
    {
      Entity_bioMage_DisplayName: "Wizard",
      Entity_bioMage_ClassDisplayName: "Caster Class",
      Entity_bioMage_ShortHelp: "Powerful spellcaster.",
      Magical: "Magic!",
      Physical: "Sharp!",
      "Range:": "Reach:",
    },
    async () => {
      const b = await bioBoard([placed("bioMage", 2, 2)]);
      doubleTap(b, 2, 2);
      const { content, portrait } = biosIn(b.advance(0))[0]!;
      equal(content.name, "Wizard");
      equal(content.className, "Caster Class");
      equal(content.help, "Powerful spellcaster.");
      equal(content.hp, "800/");
      deepEqual(content.maxHp, { text: "800", tone: "plain" });
      deepEqual(content.attack!.value, { text: "200 Magic!", tone: "plain" });
      equal(content.attack!.magical, true);
      deepEqual(content.defense, { text: "15%", tone: "plain" });
      deepEqual(content.resist, { text: "10%", tone: "plain" });
      equal(content.ranges!.word, "Reach:");
      equal(content.ranges!.attack.count, 2);
      equal(content.ranges!.move.count, 3);
      equal(portrait!.naturalWidth, 256);
    },
  );
});

test("a physical attacker's card says so", async () => {
  await withStrings({ Magical: "Magic!", Physical: "Sharp!" }, async () => {
    const b = await bioBoard();
    doubleTap(b, 2, 2);
    const { attack } = biosIn(b.advance(0))[0]!.content;
    equal(attack!.value.text, "300 Sharp!");
    equal(attack!.magical, false);
  });
});

test("a type with no strings falls back on its own name and class, and an empty help text", async () => {
  const b = await bioBoard([placed("bioMage", 2, 2)]);
  doubleTap(b, 2, 2);
  const { content } = biosIn(b.advance(0))[0]!;
  equal(content.name, "bioMage");
  equal(content.className, "Caster");
  equal(content.help, "");
});

test("a card shows the max HP a unit's gear gives it", async () => {
  const b = await bioBoard([
    placed("knight", 2, 2, 0, { equip: ["resistHelm", "spikePlate"] }),
  ]);
  doubleTap(b, 2, 2);
  const { content } = biosIn(b.advance(0))[0]!;
  equal(content.hp, "1200/");
  deepEqual(content.maxHp, { text: "1200", tone: "up" });
  equal(content.fill, 1);
});

test("a card shows a unit's stats as they stand, not its type's: HP lost, a buff, a square", async () => {
  const b = await bioBoard([placed("knight", 2, 2)], {
    premiumTiles: [{ type: "Speed", x: 2, y: 2 }],
  });
  const knight = b.unit("knight");
  knight.hp = 250;
  knight.maxHp = 1500;
  attachBuff(
    knight,
    {
      ...buff("mixed"),
      effects: [
        { kind: "modifyStat", stat: "power", mode: "add", value: 100 },
        { kind: "modifyStat", stat: "defense", mode: "add", value: -20 },
        { kind: "modifyStat", stat: "resist", mode: "add", value: 25 },
      ],
    },
    -1,
  );
  doubleTap(b, 2, 2);
  const { content } = biosIn(b.advance(0))[0]!;
  equal(content.hp, "250/");
  deepEqual(content.maxHp, { text: "1500", tone: "up" });
  equal(content.fill, 250 / 1500);
  deepEqual(content.attack!.value, { text: "400 [Physical]", tone: "up" });
  deepEqual(content.defense, { text: "-20%", tone: "down" });
  deepEqual(content.resist, { text: "25%", tone: "up" });
  deepEqual(content.ranges!.move, {
    count: 4,
    label: { text: "4", tone: "up" },
  });
});

test("the bonus range counts in a card's attack row: the larger of its X and Y", async () => {
  const b = await bioBoard([placed("bioSniper", 2, 2)]);
  doubleTap(b, 2, 2);
  const { ranges } = biosIn(b.advance(0))[0]!.content;
  deepEqual(ranges!.attack, { count: 9, label: { text: "9", tone: "plain" } });
});

test("a crystal's card flies from right on it, and has no attack or range rows", async () => {
  const b = await bioBoard([placed("bioCrystal", 2, 2)]);
  doubleTap(b, 2, 2);
  const [card] = biosIn(b.advance(0));
  const [px, py] = tileCentre(2, 2);
  near(card!.x, px);
  near(card!.y, py);
  equal(card!.content.attack, null);
  equal(card!.content.ranges, null);
});

test("a unit's tile in the rack opens its bio: the type's own values, flying from the slot", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioMage", "potion"] });
  // 600 wide on the 1024 canvas: slots 100 wide from x 212, ledge near the foot.
  const [x, y] = [262, 700];
  equal(b.game.doubleTapUnitBio(x, y), false);
  b.advance(100);
  equal(b.game.doubleTapUnitBio(x, y), true);
  const [card] = biosIn(b.advance(0));
  near(card!.x, 212 + 50 + 30);
  near(card!.y, 618 + 150 * (1 - 0.12));
  equal(card!.content.hp, "800/");
  equal(card!.portrait!.naturalWidth, 256);
});

test("two presses on an item in the rack open its card: its name, class, help and portrait, and none of a unit's rows", async () => {
  await withStrings(
    {
      Entity_bioSword_DisplayName: "Runemetal",
      Entity_bioSword_ClassDisplayName: "Gear: Weapon!",
      Entity_bioSword_ShortHelp: "Permanently increases an ally's Power.",
    },
    async () => {
      const b = await bioBoard(
        STANDARD,
        { hand: ["bioMage", "bioSword"] },
        BIO_ITEM_ART,
      );
      b.advance(0);
      // Slot 1's middle, on x 362. An item's lifted over the rack, to y 696.
      equal(b.game.doubleTapUnitBio(362, 700), false);
      b.advance(100);
      equal(b.game.doubleTapUnitBio(362, 700), true);
      const card = itemCardIn(b.advance(0));
      deepEqual(card.content, {
        kind: "item",
        name: "Runemetal",
        className: "Gear: Weapon!",
        help: "Permanently increases an ally's Power.",
      });
      equal(card.portrait!.naturalWidth, 200);
      near(card.x, 362 + 30, "flying in from just right of it");
      near(card.y, 696);
    },
  );
});

test("an item with no strings falls back on its own name and class, with no help", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioSword"] }, BIO_ITEM_ART);
  b.advance(0);
  b.game.mouseOverUnitBio(262, 696, true);
  deepEqual(itemCardIn(b.advance(0)).content, {
    kind: "item",
    name: "bioSword",
    className: "Gear: Weapon",
    help: "",
  });
});

test("the desktop's card works on an item too: there at once, and gone when let go", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioSword"] }, BIO_ITEM_ART);
  b.advance(0);
  played.length = 0;
  b.game.mouseOverUnitBio(262, 696, true);
  const card = itemCardIn(b.advance(0));
  equal(card.scale, 1);
  equal(card.opacity, 1);
  b.game.mouseOverUnitBio(262, 696, false);
  equal(b.advance(100).unitBios.length, 0);
  deepEqual(played, []);
});

test("an item with no portrait has a card with none", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioSpell"] });
  b.advance(0);
  b.game.mouseOverUnitBio(262, 696, true);
  const card = itemCardIn(b.advance(0));
  equal(card.portrait, null);
  equal(card.content.className, "Spell");
});

test("entering an item's card un-readies its tile", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioSword"] }, BIO_ITEM_ART);
  b.advance(0);
  b.game.doubleTapUnitBio(262, 696);
  b.game.handleHandClick(0);
  ok(b.frames.at(-1)!.deployTargets.size > 0, "readied");
  b.advance(100);
  equal(b.game.doubleTapUnitBio(262, 696), true);
  equal(b.frames.at(-1)!.deployTargets.size, 0);
});

test("on a won board an item's card stays away, like a unit's", async () => {
  const b = await bioBoard(STANDARD, { hand: ["bioSword"] }, BIO_ITEM_ART);
  b.advance(0);
  b.game.game.gameOver = "victory";
  b.game.mouseOverUnitBio(262, 696, true);
  equal(b.advance(0).unitBios.length, 0);
});

/** A board whose rack holds `hand`, drawn with the test puppet: hung from the default anchor, a tile's node stands 60 units, at 0.9 a pixel, above its art. */
async function rackBioBoard(hand: string[], preplace = STANDARD) {
  const b = await board(
    preplace,
    {},
    { hand },
    [],
    {
      ...BIO_ART,
      ...PUPPET_ART,
    },
    hand,
  );
  b.advance(0);
  return b;
}

test("a unit in the rack counts from the point it stands on, up to 40 points away: its head, over the rack's stone, too", async () => {
  // Slot 0's middle is x 262, its art's on y 750, so its node's on y 696. The
  // rack's stone only starts at y 618.
  const b = await rackBioBoard(["bioMage"]);
  b.game.mouseOverUnitBio(262, 696 - 80, true);
  equal(biosIn(b.advance(0)).length, 1, "80 pixels above");
  b.game.mouseOverUnitBio(262, 696 - 81, true);
  equal(biosIn(b.advance(200)).length, 0, "just past that");
});

test("the desktop's card for a unit in the rack hangs from the point it stands on", async () => {
  const b = await rackBioBoard(["bioMage"]);
  b.game.mouseOverUnitBio(262, 640, true);
  const [card] = biosIn(b.advance(0));
  equal(card!.content.name, "bioMage");
  near(card!.x - card!.art.background.naturalWidth / 2, 262 + 30);
});

test("two presses on a unit's head in the rack open its bio", async () => {
  const b = await rackBioBoard(["bioMage"]);
  equal(b.game.doubleTapUnitBio(262, 640), false);
  b.advance(100);
  equal(b.game.doubleTapUnitBio(262, 640), true);
  equal(biosIn(b.advance(0))[0]!.content.name, "bioMage");
});

test("between two units in the rack, the nearer one's the one meant, even off its own slot", async () => {
  const b = await rackBioBoard(["bioMage", "bioSniper"]);
  // Their nodes are on x 262 and 362.
  b.game.mouseOverUnitBio(311, 696, true);
  equal(biosIn(b.advance(0))[0]!.content.name, "bioMage");
  b.game.mouseOverUnitBio(313, 696, true);
  equal(biosIn(b.advance(200))[0]!.content.name, "bioSniper");
});

test("an empty slot beside a unit in the rack still counts as that unit, within the 40 points", async () => {
  const b = await rackBioBoard(["bioMage"]);
  b.game.mouseOverUnitBio(262 + 79, 696, true);
  equal(biosIn(b.advance(0))[0]!.content.name, "bioMage");
});

test("a unit on the board and one in the rack: the nearer one's the one meant", async () => {
  const b = await rackBioBoard(["bioMage"], [placed("bioSniper", 2, 2)]);
  // The real rack stands too far below the board to reach it: put it closer.
  const [px, py] = tileCentre(2, 2);
  b.game.renderer.handSlotPoint = () => ({ x: px + 100, y: py });
  b.game.mouseOverUnitBio(px + 49, py, true);
  equal(biosIn(b.advance(0))[0]!.content.name, "bioSniper");
  b.game.mouseOverUnitBio(px + 51, py, true);
  equal(biosIn(b.advance(200))[0]!.content.name, "bioMage");
});

test("between an item and a unit in the rack, the nearer one's card opens", async () => {
  const b = await bioBoard(
    STANDARD,
    { hand: ["bioMage", "bioSword"] },
    BIO_ITEM_ART,
  );
  b.advance(0);
  // No puppets here: the unit's on (262, 750), the lifted sword on (362, 696).
  b.game.mouseOverUnitBio(320, 720, true);
  equal(itemCardIn(b.advance(0)).content.name, "bioSword");
  b.game.mouseOverUnitBio(300, 750, true);
  const cards = b.advance(200).unitBios;
  equal(cards.at(-1)!.content.name, "bioMage");
});

test("with no rack drawn, a tile in the hand counts for nothing", async () => {
  const { "TileRack.png": _rack, ...art } = BIO_ART;
  const b = await bioBoard(STANDARD, { hand: ["bioMage"] }, art);
  b.advance(0);
  b.game.mouseOverUnitBio(262, 750, true);
  equal(biosIn(b.advance(0)).length, 0);
});

// --- the helper icons ------------------------------------------------------

const BLADE_ICON = { offsetX: -22, offsetY: 2, scale: 0.5 };
const SCROLL_ICON = { offsetX: 22, offsetY: 2, scale: 0.7 };
const ICON_UBER = buff("iconuber");
for (const name of ["iconblade", "iconswing", "iconstill", "iconunseen"]) {
  POWERUPS.set(name, item({ buff: buff(name), helperIcon: BLADE_ICON }));
}
POWERUPS.set(
  "iconscroll",
  item({ kind: "buff", buff: buff("iconscroll"), helperIcon: SCROLL_ICON }),
);
POWERUPS.set(
  "iconuber",
  item({ kind: "buff", buff: ICON_UBER, helperIcon: SCROLL_ICON }),
);
ANCHOR_POINTS.set("iconscroll", { x: 0.25, y: 0.25 });
DATABASE.set("iconLinker", {
  ...LINKER,
  name: "iconLinker",
  heal: { ...LINKER.heal!, linkedFullHealthAttach: ICON_UBER },
});

/** A knight and an enemy orc drawn with the test puppet, as are `items`, in the rack: an item's art only loads if the board can come to show it. */
function iconBoard(
  items: string[],
  preplace = [placed("knight", 2, 2), placed("orc", 6, 2, 1)],
) {
  return board(preplace, {}, { hand: items }, [], PUPPET_ART, [
    ...preplace.map((p) => p.name),
    ...items,
  ]);
}

/** Puts item `name` on `u`, with no fuss. */
function carry(u: Unit, name: string): void {
  attachBuff(u, POWERUPS.get(name)!.buff!, u.id);
}

test("nothing shows a helper icon until the board's touched: then what each unit carries fades in, and out again when let go, over 0.1s", async () => {
  const b = await iconBoard(["iconblade"]);
  const knight = b.unit("knight");
  carry(knight, "iconblade");
  let frame = b.advance(0);
  equal(frame.helperIconOpacity, 0);
  equal(frame.helperIcons.size, 0);

  b.game.touchBegan(null, 5, 0);
  equal(b.advance(0).helperIconOpacity, 0);
  frame = b.advance(50);
  near(frame.helperIconOpacity, 0.5);
  equal(frame.helperIcons.get(knight.id)!.length, 1);
  deepEqual(frame.helperIcons.get(b.unit("orc").id), [], "it carries nothing");
  equal(b.advance(50).helperIconOpacity, 1);
  equal(b.advance(1000).helperIconOpacity, 1, "up as long as it's held");

  b.game.touchEnded(true);
  frame = b.advance(50);
  near(frame.helperIconOpacity, 0.5);
  equal(frame.helperIcons.get(knight.id)!.length, 1);
  frame = b.advance(50);
  equal(frame.helperIconOpacity, 0);
  equal(frame.helperIcons.size, 0);
});

test("a preplaced item's helper icon shows too: its art loads with the board, though no tile of it is in the rack", async () => {
  const b = await board(
    [
      placed("knight", 2, 2, 0, { equip: ["iconblade"] }),
      placed("orc", 6, 2, 1),
    ],
    {},
    {},
    [],
    PUPPET_ART,
    ["knight", "orc", "iconblade"],
  );
  b.game.touchBegan(null, 5, 0);
  equal(b.advance(100).helperIcons.get(b.unit("knight").id)!.length, 1);
});

test("a press partway through the icons' fade turns them round from where they've got to", async () => {
  const b = await iconBoard(["iconblade"]);
  carry(b.unit("knight"), "iconblade");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  b.advance(50);
  b.game.touchEnded(true);
  b.advance(0);
  // From 0.5 to nothing over 0.1s, and then from there to full over 0.1s.
  near(b.advance(25).helperIconOpacity, 0.375);
  b.game.touchBegan(null, 5, 0);
  near(b.advance(50).helperIconOpacity, 0.6875);
});

test("a tap on one of your own pieces leaves the icons up, like the bars, until the next press ends", async () => {
  const b = await iconBoard(["iconblade"]);
  carry(b.unit("knight"), "iconblade");
  b.game.touchBegan(null, 2, 2);
  b.game.touchEnded(true);
  equal(b.advance(1000).helperIconOpacity, 1);
  b.game.touchBegan(null, 5, 0);
  b.game.touchEnded(true);
  b.advance(0);
  equal(b.advance(100).helperIconOpacity, 0);
});

test("a helper icon stands where its offsets put it: on the unit's mirrored side for the enemy, from each one's own box and anchor", async () => {
  const b = await iconBoard(["iconblade", "iconscroll"]);
  const knight = b.unit("knight");
  const orc = b.unit("orc");
  carry(knight, "iconblade");
  carry(knight, "iconscroll");
  carry(orc, "iconblade");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  const frame = b.advance(100);
  const [blade, scroll] = frame.helperIcons.get(knight.id)!;
  // The knight's 100x120 box is hung at 0.35, 0.5, so its corner's 35 left of
  // and 60 below the tile's centre. The blade's 44 left of the box's middle,
  // and 4 above it. Its art's 60 below its own position (default anchor, no
  // corner offset in y), halved.
  near(blade!.at.x, -35 + 50 - 44);
  near(blade!.at.y, 60 - 60 - 4 + 30);
  equal(blade!.scale, 0.5);
  // The scroll's 44 right of the middle, its art hung at 0.25: 25 right of
  // its position and 30 below it, at 0.7.
  near(scroll!.at.x, -35 + 50 + 44 + 17.5);
  near(scroll!.at.y, 60 - 60 - 4 + 21);
  equal(scroll!.scale, 0.7);
  // The orc faces left, from the default anchor: 50 right of the centre, the
  // blade 44 back from that. Its art's own offset isn't mirrored.
  const [enemy] = frame.helperIcons.get(orc.id)!;
  near(enemy!.at.x, 50 - 50 + 44);
  near(enemy!.at.y, 60 - 60 - 4 + 30);
});

test("a unit carrying two the same shows an icon for each, in the same place", async () => {
  const b = await iconBoard(["iconblade"]);
  const knight = b.unit("knight");
  carry(knight, "iconblade");
  carry(knight, "iconblade");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  const [one, two] = b.advance(100).helperIcons.get(knight.id)!;
  deepEqual(one!.at, two!.at);
});

test("an item with no icon shows none, nor one whose art isn't there", async () => {
  const b = await iconBoard(["sword"]);
  const knight = b.unit("knight");
  carry(knight, "sword");
  carry(knight, "iconunseen");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  deepEqual(b.advance(100).helperIcons.get(knight.id), []);
});

test("a unit with no puppet shows no icons", async () => {
  const b = await board([placed("knight", 2, 2)], {}, {}, [], PUPPET_ART, [
    "iconblade",
  ]);
  carry(b.unit("knight"), "iconblade");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  equal(b.advance(100).helperIcons.size, 0);
});

test("an icon goes through its item's idle, over and over", async () => {
  const b = await board(
    [placed("knight", 2, 2)],
    {},
    { hand: ["iconswing"] },
    [],
    { ...PUPPET_ART, "test/glow.png": { w: 10, h: 10 } },
    ["knight", "iconswing"],
  );
  const knight = b.unit("knight");
  carry(knight, "iconswing");
  b.game.touchBegan(null, 5, 0);
  /** How far along the icon's spark has slid. */
  const slid = (frame: RenderState) =>
    (frame.helperIcons.get(knight.id)![0]!.pose[0]!.ops[0] as { x: number }).x;
  b.advance(0);
  near(slid(b.advance(100)), 2);
  near(slid(b.advance(250)), 7, "it moves");
  near(slid(b.advance(1000)), 7, "1s later, it's where it was");
});

test("an icon whose idle doesn't last still shows", async () => {
  const b = await iconBoard(["iconstill"]);
  const knight = b.unit("knight");
  carry(knight, "iconstill");
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  equal(b.advance(100).helperIcons.get(knight.id)![0]!.pose.length, 1);
});

test("an icon wears the colours of the side carrying it", async () => {
  const colours = async (xml: string) => {
    const ours = globalThis.fetch;
    mockFetch(() => xml);
    try {
      await loadPlayerColors("colors.xml");
    } finally {
      globalThis.fetch = ours;
    }
  };
  await colours(`<PlayerColors>
    <home><color name="Blue" red="45" green="130" blue="200"/></home>
    <away><color name="Red" red="234" green="50" blue="50"/></away>
  </PlayerColors>`);
  try {
    const b = await board(
      [placed("knight", 2, 2), placed("orc", 6, 2, 1)],
      {},
      { hand: ["iconblade"] },
      [],
      { ...PUPPET_ART, "test/body_Color.png": { w: 10, h: 10 } },
      ["knight", "orc", "iconblade"],
    );
    carry(b.unit("knight"), "iconblade");
    carry(b.unit("orc"), "iconblade");
    b.game.touchBegan(null, 5, 0);
    b.advance(0);
    const frame = b.advance(100);
    const maskOf = (u: Unit) => frame.helperIcons.get(u.id)![0]!.pose[1]!.image;
    ok(maskOf(b.unit("knight")));
    notEqual(maskOf(b.unit("knight")), maskOf(b.unit("orc")));
  } finally {
    await colours("<PlayerColors><home/><away/></PlayerColors>");
  }
});

test("the away player's rack tiles wear the away side's colours, the same as their units on the board", async () => {
  const colours = async (xml: string) => {
    const ours = globalThis.fetch;
    mockFetch(() => xml);
    try {
      await loadPlayerColors("colors.xml");
    } finally {
      globalThis.fetch = ours;
    }
  };
  await colours(`<PlayerColors>
    <home><color name="Blue" red="45" green="130" blue="200"/></home>
    <away><color name="Red" red="234" green="50" blue="50"/></away>
  </PlayerColors>`);
  try {
    const b = await board(
      [placed("knight", 2, 2), placed("knight", 6, 2, 1)],
      {},
      { hand: ["knight"] },
      [],
      { ...PUPPET_ART, "test/body_Color.png": { w: 10, h: 10 } },
      ["knight"],
      { player: 1 },
    );
    const frame = b.advance(0);
    const [home, away] = b.game.game.units;
    const maskOf = (pose: PuppetPose | undefined) => pose![1]!.image;
    ok(maskOf(frame.handPoses.get(0)));
    equal(maskOf(frame.handPoses.get(0)), maskOf(frame.poses.get(away!.id)));
    notEqual(maskOf(frame.handPoses.get(0)), maskOf(frame.poses.get(home!.id)));
  } finally {
    await colours("<PlayerColors><home/><away/></PlayerColors>");
  }
});

test("an item dealt from the rack shows its icon on the next touch, and it's gone with the item", async () => {
  const b = await iconBoard(["iconblade"]);
  const knight = b.unit("knight");
  b.game.handleHandClick(0);
  b.game.handleTileClick(2, 2);
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  equal(b.advance(100).helperIcons.get(knight.id)!.length, 1);
  knight.buffs = [];
  deepEqual(b.advance(0).helperIcons.get(knight.id), []);
});

test("what a heal leaves on a unit without ever being a tile has its icon's art ready too", async () => {
  const b = await board(
    [placed("iconLinker", 2, 2), placed("knight", 3, 2)],
    {},
    {},
    [],
    PUPPET_ART,
    ["iconLinker", "knight", "iconuber"],
  );
  const knight = b.unit("knight");
  attachBuff(knight, ICON_UBER, b.unit("iconLinker").id);
  b.game.touchBegan(null, 5, 0);
  b.advance(0);
  equal(b.advance(100).helperIcons.get(knight.id)!.length, 1);
});

test("a type whose portrait doesn't load has a card with no portrait, and says so", async () => {
  const b = await bioBoard([placed("bioLost", 2, 2)]);
  ok(warned('Unit bio art not found: "UI/Avatars/Lost.jpg"'));
  doubleTap(b, 2, 2);
  equal(biosIn(b.advance(0))[0]!.portrait, null);
});

test("a type with no portrait has a card with none, and nothing's asked for", async () => {
  const fetched = recordFetches();
  const b = await bioBoard();
  ok(!fetched.some((url) => url.includes("Avatars")));
  doubleTap(b, 2, 2);
  equal(biosIn(b.advance(0))[0]!.portrait, null);
});

test("an item's portrait loads with the board's others, ready for its card", async () => {
  DATABASE.set(
    "bioItem",
    stats({ type: "gear", portrait: "UI/Avatars/LostItem.jpg" }),
  );
  await bioBoard([placed("bioLost", 2, 2)], { hand: ["bioItem"] });
  ok(warned('Unit bio art not found: "UI/Avatars/Lost.jpg"'));
  ok(warned('Unit bio art not found: "UI/Avatars/LostItem.jpg"'));
});

test("without its background there's no card, but the press is still a double tap", async () => {
  const b = await bioBoard(STANDARD, {}, {});
  ok(warned('Unit bio art not found: "HelpTooltip_BG.png"'));
  equal(doubleTap(b, 2, 2), true);
  equal(biosIn(b.advance(0)).length, 0);
  equal(b.game.dismissUnitBio(), false);
});

// --- the desktop's right button

/** The centre the desktop's 418x441 card has at top-left (x, y). */
const heldCentre = (x: number, y: number) => ({
  x: x + 209,
  y: y + 220.5,
});

test("the right button over a piece shows its card at once, beside it, silently", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  played.length = 0;
  b.game.mouseOverUnitBio(px, py, true);
  const [card] = biosIn(b.advance(0));
  // Pulled up off the bottom: 441 + 30 won't fit under it.
  const centre = heldCentre(px + 30, 768 - 441);
  near(card!.x, centre.x);
  near(card!.y, centre.y);
  equal(card!.scale, 1);
  equal(card!.opacity, 1);
  equal(card!.content.name, "knight");
  deepEqual(played, []);
});

test("the mouse moving over the same piece leaves its card be", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(100);
  b.game.mouseOverUnitBio(px + 5, py + 5, true);
  equal(biosIn(b.advance(0)).length, 1);
  equal(biosIn(b.advance(1000))[0]!.opacity, 1);
});

test("letting go of the button fades the card out over 0.1s, silently", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(100);
  played.length = 0;
  b.game.mouseOverUnitBio(px, py, false);
  near(biosIn(b.advance(50))[0]!.opacity, 0.5);
  equal(biosIn(b.advance(50)).length, 0);
  deepEqual(played, []);
});

test("moving on to another piece swaps the cards: the old one fading as the new one's up", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  const [ox, oy] = tileCentre(3, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(100);
  b.game.mouseOverUnitBio(ox, oy, true);
  const [old, fresh] = biosIn(b.advance(50));
  equal(old!.content.name, "knight");
  near(old!.opacity, 0.5);
  equal(fresh!.content.name, "orc");
  equal(fresh!.opacity, 1);
  deepEqual(
    biosIn(b.advance(50)).map((card) => card.content.name),
    ["orc"],
  );
});

test("moving off the pieces with the button still down fades the card out", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  const [ex, ey] = tileCentre(8, 4);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(100);
  b.game.mouseOverUnitBio(ex, ey, true);
  equal(biosIn(b.advance(100)).length, 0);
  b.game.mouseOverUnitBio(px, py, true);
  equal(biosIn(b.advance(0)).length, 1, "and back on, it's up again");
});

test("the mouse with no button down shows nothing", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, false);
  equal(biosIn(b.advance(0)).length, 0);
});

test("the desktop's card takes no presses: they still reach the board", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(0);
  equal(b.game.dismissUnitBio(), false);
  equal(biosIn(b.advance(1000)).length, 1);
});

test("a touch's card doesn't count as the desktop's: the mouse letting go leaves it", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  doubleTap(b, 2, 2);
  b.advance(200);
  b.game.mouseOverUnitBio(px, py, false);
  equal(biosIn(b.advance(200)).length, 1);
});

test("without its background the desktop has no card either, and survives the button", async () => {
  const b = await bioBoard(STANDARD, {}, {});
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  equal(biosIn(b.advance(0)).length, 0);
  b.game.mouseOverUnitBio(px, py, false);
  equal(biosIn(b.advance(200)).length, 0);
});

test("after a win the right button shows no unit's card", async () => {
  const b = await bioBoard();
  b.game.game.gameOver = "victory";
  equal(b.game.boardLocked, true);
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  equal(biosIn(b.advance(0)).length, 0);
});

test("a card held as the win lands fades out over 0.1s, with the button down and the mouse still, and none follows", async () => {
  const b = await bioBoard();
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(100);
  played.length = 0;
  b.game.game.gameOver = "victory";
  equal(biosIn(b.advance(0))[0]!.opacity, 1);
  near(biosIn(b.advance(50))[0]!.opacity, 0.5);
  equal(biosIn(b.advance(50)).length, 0);
  deepEqual(played, []);
  b.game.mouseOverUnitBio(px, py, true);
  equal(biosIn(b.advance(0)).length, 0);
});

test("a loss doesn't stop the right button: only a win locks the board", async () => {
  const b = await bioBoard();
  b.game.game.gameOver = "defeat";
  equal(b.game.boardLocked, false);
  const [px, py] = tileCentre(2, 2);
  b.game.mouseOverUnitBio(px, py, true);
  b.advance(0);
  equal(biosIn(b.advance(200))[0]!.opacity, 1);
});

// --- the TF2 sniper's crouch --------------------------------------------------

/**
 * `units` as an online game's turn began with them, for a replay: their ids
 * go with the turn, as they do in a real game.
 */
async function crouchTurn(
  units: PreplacedUnit[],
  play: (game: GameController) => void,
): Promise<LastTurn> {
  const { game } = await board(units, {}, {}, [], {}, [], { submit: "ready" });
  const start: SavedBoard = {
    units: asSent(game.game.units),
    ap: game.game.ap,
    koCount: 0,
    koCountByType: {},
    stompCount: 0,
    gameOver: null,
    victoryPool: [],
    dockUnits: { 0: [], 1: [] },
  };
  play(game);
  const { board: end, actions } = game.endTurnToSend();
  return {
    seat: 0,
    start,
    actions: actions as TurnAction[],
    board: end as unknown as SavedBoard,
  };
}

/** A marksman at 2,2, a knight behind it, and an orc three tiles in front, on a turn of `ap` AP; the marksman drawn, and `crouched` from the start if asked. */
async function snipeBoard({
  ap = 5,
  crouched = false,
  others = [] as PreplacedUnit[],
  puzzleOver = {} as Partial<PuzzleData>,
  puppets = ["marksman"],
  art = {} as Record<string, { w: number; h: number }>,
  online = false,
} = {}) {
  const b = await board(
    [
      placed("marksman", 2, 2, 0, { equip: crouched ? ["snipe"] : [] }),
      placed("knight", 1, 3),
      placed("orc", 5, 2, 1),
      ...others,
    ],
    { actionPointsPerTurn: ap },
    puzzleOver,
    [],
    { ...PUPPET_ART, ...art },
    puppets,
    online ? { submit: "ready" } : {},
  );
  const marksman = b.unit("marksman");
  /** Where its body is `ms` later: see MARKSMAN_CLIPS. */
  const bodyAfter = (ms: number) =>
    bodyAt(b.advance(ms).poses.get(marksman.id));
  const tap = (x: number, y: number) => b.game.handleTileClick(x, y);
  return { ...b, marksman, bodyAfter, tap };
}

test("the action that spends the last AP leaves the side's sniper crouched: it kneels once the action is done, stays down, and cross-fades into its crouched look", async () => {
  const { game, marksman, bodyAfter, tap, log } = await snipeBoard({ ap: 2 });
  tap(1, 3);
  tap(1, 4);
  deepEqual(buffNames(marksman), [], "not with AP left");
  bodyAfter(1000);
  tap(2, 2);
  tap(4, 2);
  deepEqual(buffNames(marksman), ["snipe"]);
  ok(log.includes("marksman crouches."));
  near(bodyAfter(300), 400, "still walking, 0.6s in all");
  near(bodyAfter(375), (400 + 22.5) / 2, "75ms on, half of the walk's end");
  near(bodyAfter(225), 90, "down at 0.3s");
  near(bodyAfter(640), 90, "and held to 0.95s");
  near(bodyAfter(85), (90 + 100) / 2, "75ms into its crouched idle");
  near(bodyAfter(100), 100);
  near(bodyAfter(5000), 100);

  game.undo();
  deepEqual(buffNames(marksmanOf(game)), [], "undone, it's up again");
  near(bodyAfter(10), 0);
  tap(2, 2);
  tap(4, 2);
  near(bodyAfter(1100), 90);
  game.undo();
  near(bodyAfter(10), 0, "undone while it's kneeling, too");
});
const marksmanOf = (game: GameController) =>
  game.game.units.find((u) => u.typeName === "marksman")!;

test("every other kind of action on the last AP brings the crouch too, as each is done", async () => {
  /** When the marksman starts to kneel, in ms from `act`, to the 10 below (a done time can land a hair past its ms). */
  const kneelsAfter = async (
    act: (b: Awaited<ReturnType<typeof snipeBoard>>) => void,
    hand: string[] = [],
    others: PreplacedUnit[] = [],
  ) => {
    const b = await snipeBoard({
      ap: 1,
      others,
      puzzleOver: { hand, deployZone: ZONE },
    });
    act(b);
    deepEqual(buffNames(b.marksman), ["snipe"]);
    b.advance(1);
    for (let ms = 0; ms < 5000; ms += 10) {
      if (b.clip(b.marksman) === "Ability") return ms;
      b.advance(10);
    }
    return null;
  };
  equal(await kneelsAfter((b) => play(b.game, 0, 0, 0), ["knight"]), 100);
  equal(await kneelsAfter((b) => play(b.game, 0, 1, 3), ["sword"]), 950);
  equal(await kneelsAfter((b) => play(b.game, 0, 8, 4), ["inferno"]), 2000);
  equal(
    await kneelsAfter(
      (b) => {
        b.tap(0, 0);
        b.tap(0, 1);
      },
      [],
      [
        placed("medic", 0, 0),
        placed("knight", 0, 1, 0, { healthFraction: 0.5 }),
      ],
    ),
    70,
    "a heal, with no art to play",
  );
  equal(
    await kneelsAfter(
      (b) => {
        b.tap(0, 0);
        b.tap(1, 3);
      },
      [],
      [placed("ninja", 0, 0)],
    ),
    1170,
    "a swap, once the ally is back",
  );
  equal(
    await kneelsAfter((b) => {
      b.game.dealTiles(["knight", null, null, null, null, null], ["archer"]);
      equal(b.game.swapHandTile(0), true);
    }),
    0,
    "a tile through the door",
  );
});

test("a train the last action sends goes first: the sniper kneels once it's gone", async () => {
  const b = await trainBoard(
    [placed("knight", 0, 3), placed("marksman", 6, 2)],
    {},
    ["TrainHazard", "marksman"],
  );
  b.game.game.ap = 1;
  walkOn(b);
  b.advance(1790);
  equal(b.clip(b.unit("marksman")), "IdleFull");
  b.advance(11); // 0.3s of walk, 1.5s of train
  equal(b.clip(b.unit("marksman")), "Ability");
});

test("a crouched sniper shoots kneeling, for 250 more, and stands up as its shot is done", async () => {
  const { marksman, unit, bodyAfter, tap } = await snipeBoard({
    crouched: true,
  });
  near(bodyAfter(10), 100, "crouched on the board as it's put down");
  tap(2, 2);
  tap(5, 2);
  equal(unit("orc").hp, 1000 - 350);
  deepEqual(buffNames(marksman), []);
  near(bodyAfter(500), 300, "its crouched shot");
  near(bodyAfter(575), 100, "over, and still down");
  near(bodyAfter(80), (100 + 607.5) / 2, "75ms into getting up, at 1.08s");
  near(bodyAfter(325), 640, "halfway up");
  near(bodyAfter(475), (680 + 0) / 2, "75ms after it's up, at 1.88s");
  near(bodyAfter(100), 0);
  // The next is its own 100.
  tap(2, 2);
  tap(5, 2);
  equal(unit("orc").hp, 1000 - 450);
  near(bodyAfter(500), 200, "standing");
});

test("a shot on the last AP spends the crouch and brings another: the sniper goes down again as it's done", async () => {
  const { marksman, unit, bodyAfter, tap } = await snipeBoard({
    ap: 1,
    crouched: true,
  });
  tap(2, 2);
  tap(5, 2);
  equal(unit("orc").hp, 1000 - 350);
  deepEqual(buffNames(marksman), ["snipe"]);
  near(bodyAfter(500), 300);
  near(bodyAfter(655), (100 + 22.5) / 2, "75ms into kneeling again");
  near(bodyAfter(500), 90);
  near(bodyAfter(450), (90 + 100) / 2, "75ms after it's down, at 2.03s");
  near(bodyAfter(550), 100);
});

test("a crouched sniper that walks stands up as it gets there, one that's hit once its flinch and the attack are over, and one left alone doesn't", async () => {
  const walk = await snipeBoard({ crouched: true });
  walk.tap(2, 2);
  walk.tap(4, 2);
  deepEqual(buffNames(walk.marksman), []);
  near(walk.bodyAfter(300), 400);
  near(
    walk.bodyAfter(375),
    (400 + 607.5) / 2,
    "75ms into getting up, after its 0.6s walk",
  );
  near(walk.bodyAfter(125), 620);
  near(walk.bodyAfter(900), 0);

  const hit = await snipeBoard({
    puppets: ["marksman", "knight"],
    others: [placed("marksman", 1, 4, 1, { equip: ["snipe"] })],
  });
  const theirs = hit.game.game.units.find(
    (u) => u.typeName === "marksman" && u.player === 1,
  )!;
  const theirBody = (ms: number) =>
    bodyAt(hit.advance(ms).poses.get(theirs.id));
  hit.tap(2, 2);
  hit.tap(2, 3);
  near(theirBody(1000), 100, "nothing to do with it");
  hit.tap(1, 3);
  hit.tap(1, 4);
  deepEqual(buffNames(theirs), []);
  const looks: number[] = [];
  for (let ms = 0; ms < 2500; ms += 50) {
    const at = Math.round(theirBody(50));
    if (looks.at(-1) !== at) looks.push(at);
  }
  deepEqual(looks.slice(0, 2), [100, 500], "crouched until it's hit");
  ok(
    looks.some((at) => at > 600 && at <= 680),
    "it gets up",
  );
  equal(looks.at(-1), 0, "and is up at the end");
});

test("a sniper still flinching as the attack ends gets up once it's over, one hit again before then stays down for that too, and one knocked out doesn't get up", async () => {
  /** A knight's blow at the orcs' crouched marksman, on `healthFraction` of its HP. */
  const hit = async (healthFraction: number) => {
    const b = await snipeBoard({
      puppets: ["marksman", "knight"],
      others: [
        placed("marksman", 1, 4, 1, { equip: ["snipe"], healthFraction }),
      ],
    });
    const theirs = b.game.game.units.find(
      (u) => u.typeName === "marksman" && u.player === 1,
    )!;
    b.tap(1, 3);
    b.tap(1, 4);
    return { ...b, theirs };
  };
  /** The clips it goes through in `ms`, each with when it starts. */
  const clipsOf = (b: Awaited<ReturnType<typeof hit>>, ms: number) => {
    const seen: { name: string; at: number }[] = [];
    for (let at = 10; at <= ms; at += 10) {
      b.advance(10);
      const name = b.clip(b.theirs)!;
      if (seen.at(-1)?.name !== name) seen.push({ name, at });
    }
    return seen;
  };
  deepEqual(clipsOf(await hit(1), 3000), [
    { name: "IdleFull", at: 10 },
    { name: "Damaged", at: 500 },
    { name: "Ability2", at: 1100 }, // the attack was done at 1080
    { name: "Idle", at: 1900 },
  ]);
  const felled = await hit(0.05);
  equal(felled.theirs.knockedOut, true);
  deepEqual(clipsOf(felled, 3000), [
    { name: "IdleWeak", at: 10 },
    { name: "KnockedOutIdle", at: 500 },
  ]);
  const twice = await hit(1);
  twice.advance(900);
  twice.tap(1, 3);
  twice.tap(1, 4);
  near(bodyAt(twice.advance(400).poses.get(twice.theirs.id)), 100, "down");
  deepEqual(clipsOf(twice, 3000), [
    { name: "Idle", at: 10 },
    { name: "Damaged", at: 100 },
    { name: "Ability2", at: 700 },
    { name: "IdleWeak", at: 1500 },
  ]);
});

test("a sniper getting up goes on doing it while more blows are on their way, until one lands", async () => {
  /** Struck again at each of `again`, in ms from the first blow, which has it getting up from 1100 to 1900; each blow lands 0.5s on. Its body at each of `at`, and the plays of getting up. */
  const struck = async (again: number[], at: number[]) => {
    const b = await snipeBoard({
      puppets: ["marksman", "knight"],
      others: [placed("marksman", 1, 4, 1, { equip: ["snipe"] })],
    });
    const theirs = b.game.game.units.find(
      (u) => u.typeName === "marksman" && u.player === 1,
    )!;
    const bodies: number[] = [];
    for (let ms = 0; ms <= at.at(-1)!; ms += 5) {
      const pose = b.advance(ms === 0 ? 0 : 5).poses.get(theirs.id);
      if (at.includes(ms)) bodies.push(Math.round(bodyAt(pose) * 100) / 100);
      if (ms !== 0 && !again.includes(ms)) continue;
      b.tap(1, 3);
      b.tap(1, 4);
    }
    const rises = b.runs(theirs).filter((r) => r.name === "Ability2").length;
    return { bodies, rises };
  };
  const times = [1175, 1300, 1600];
  const rising = [(500 + 607.5) / 2, 620, 650];
  deepEqual(await struck([], times), { bodies: rising, rises: 1 });
  deepEqual(await struck([1120], [...times, 1650]), {
    bodies: [...rising, 500],
    rises: 1,
  });
  // The later of the two lands at 1700.
  deepEqual(await struck([1120, 1200], [...times, 1650, 1750]), {
    bodies: [...rising, 655, 500],
    rises: 1,
  });
  // Struck during the flinch that ended it: it's standing, not getting up.
  deepEqual((await struck([1120, 1700], [1800])).bodies, [0]);
  // Up just before the blow lands at 1950, which ends the fade to rest.
  deepEqual((await struck([1450], [1925, 1975])).bodies, [
    Math.round(((680 * 5) / 6) * 100) / 100,
    500,
  ]);
});

test("a blow that shoves a sniper getting up leaves it where it is until it lands", async () => {
  const b = await snipeBoard({
    puppets: ["marksman", "brute"],
    others: [
      placed("brute", 0, 4),
      placed("marksman", 1, 4, 1, { equip: ["snipe"] }),
    ],
  });
  const theirs = b.game.game.units.find(
    (u) => u.typeName === "marksman" && u.player === 1,
  )!;
  b.tap(1, 3);
  b.tap(1, 4);
  b.advance(800); // the knight has no art, so his blow landed at once
  equal(b.clip(theirs), "Ability2");
  b.tap(0, 4);
  b.tap(1, 4);
  equal(theirs.x, 2, "in the rules, shoved");
  const frame = b.advance(100);
  equal(b.clip(theirs), "Ability2");
  deepEqual(frame.visualPositions.get(theirs.id), { x: 1, y: 4 });
});

test("a sniper a big spin draws in gets up once it's there", async () => {
  const { unit, advance, clip } = await spinAt(
    [placed("marksman", 6, 0, 1, { equip: ["snipe"] })],
    ["rage"],
    ["marksman"],
  );
  const marksman = unit("marksman");
  deepEqual(buffNames(marksman), []);
  const seen: [string, number][] = [];
  for (let ms = 10; ms < 3000; ms += 10) {
    advance(10);
    if (seen.at(-1)?.[0] !== clip(marksman)) seen.push([clip(marksman)!, ms]);
  }
  deepEqual(seen, [
    ["IdleFull", 10],
    ["Damaged", 250], // over at 850
    ["Ability2", 1250],
    ["IdleFull", 2050],
  ]);
});

test("picked up before it's got up, a sniper goes on to its selected loop from there", async () => {
  const { game, unit, tap, advance, clip, marksman } = await snipeBoard({
    crouched: true,
  });
  tap(2, 2);
  tap(5, 2);
  advance(900);
  tap(2, 2);
  equal(game.selectedUnit, marksman);
  advance(300);
  equal(clip(marksman), "Ability2");
  advance(800);
  equal(clip(marksman), "IdleActive");
  equal(unit("orc").hp, 650);
});

test("told to act again before its shot is done, the sniper goes on from its standing look", async () => {
  const { bodyAfter, tap } = await snipeBoard({ crouched: true });
  tap(2, 2);
  tap(5, 2);
  near(bodyAfter(100), 300);
  tap(2, 2);
  tap(5, 2);
  near(bodyAfter(100), 200);
  near(bodyAfter(3000), 0);
});

test("ending a turn with AP left has the sniper kneel at once - or once the last action's done - and the board sent has it crouched", async () => {
  const { game, marksman, bodyAfter, tap } = await snipeBoard({ online: true });
  tap(1, 3);
  tap(1, 4);
  const { board: sent } = game.endTurnToSend();
  const saved = (sent as unknown as SavedBoard).units;
  deepEqual(saved.find((u) => u.typeName === "marksman")!.buffs, [
    { name: "snipe", sourceUnitId: marksman.id },
  ]);
  near(bodyAfter(290), 0, "the knight's still walking");
  near(bodyAfter(310), 90);
  near(bodyAfter(1000), 100);

  // The deck rig's own end of a turn, and it's up to act right after.
  const rig = await snipeBoard();
  rig.game.endTurn();
  deepEqual(buffNames(rig.marksman), ["snipe"]);
  near(rig.bodyAfter(400), 90);
  rig.tap(2, 2);
  rig.tap(5, 2);
  near(rig.bodyAfter(100), 300, "shooting crouched already");
});

test("a free deploy while the sniper kneels lets it carry on", async () => {
  const { marksman, bodyAfter, tap, game } = await snipeBoard({
    ap: 1,
    puzzleOver: { hand: ["scout"], deployZone: ZONE },
  });
  tap(1, 3);
  tap(1, 4);
  near(bodyAfter(500), 60, "0.2s down");
  play(game, 0, 0, 0);
  deepEqual(buffNames(marksman), ["snipe"]);
  near(bodyAfter(400), 90, "and not started over");
  near(bodyAfter(1000), 100);
});

test("a crouched sniper whose shot wins goes straight to its celebration", async () => {
  const { game, marksman, tap, advance, clip } = await snipeBoard({
    crouched: true,
    others: [placed("orc", 4, 2, 1, { healthFraction: 0.1 })],
    puzzleOver: { script: WIN_ON_KO },
  });
  tap(2, 2);
  tap(4, 2);
  equal(game.game.gameOver, "victory");
  const seen = new Set<string>();
  for (let ms = 0; ms < 3000; ms += 50) {
    advance(50);
    seen.add(clip(marksman)!);
  }
  deepEqual([...seen], ["Attack", "IdleFull", "Cheer"]);
});

test("the winning blow on the last AP starts the celebration, and nobody crouches", async () => {
  const { game, marksman, tap } = await snipeBoard({
    ap: 1,
    others: [placed("orc", 2, 3, 1, { healthFraction: 0.1 })],
    puzzleOver: { script: WIN_ON_KO },
  });
  tap(1, 3);
  tap(2, 3);
  equal(game.game.gameOver, "victory");
  deepEqual(buffNames(marksman), []);
});

test("with no art, the sniper still crouches, and still spends it", async () => {
  const { marksman, tap, advance, unit } = await snipeBoard({
    puppets: [],
    online: true,
  });
  marksman.buffs.push({ spec: SNIPE, sourceUnitId: marksman.id });
  tap(2, 2);
  tap(5, 2);
  equal(unit("orc").hp, 650);
  deepEqual(buffNames(marksman), []);
  advance(3000);
});

test("played back, the sniper kneels where the sender's did: as the turn ends if AP was left, or after the action that spent the last, which the replay waits for", async () => {
  const units = [placed("marksman", 2, 2), ...STANDARD.slice(1)];
  const walk = (game: GameController, n: number) => {
    for (let i = 0; i < n; i++) {
      game.handleTileClick(2, 3 + (i % 2));
      game.handleTileClick(2, 4 - (i % 2));
    }
  };
  const watch = async (walks: number) => {
    const turn = await crouchTurn(units, (game) => walk(game, walks));
    const b = await awayBoard(units, {}, ["marksman"], PUPPET_ART);
    b.game.prepareReplay(turn);
    const marksman = b.unit("marksman");
    b.game.startReplay();
    let kneltDuring = false;
    for (let i = 0; i < 200 && b.game.replaying; i++) {
      b.advance(50);
      if (b.clip(marksman) === "Ability") kneltDuring = true;
    }
    equal(b.game.replaying, false);
    deepEqual(buffNames(b.unit("marksman")), ["snipe"]);
    b.advance(400);
    b.advance(3000);
    near(bodyAt(b.advance(10).poses.get(marksman.id)), 100);
    const knelt = b.runs(marksman).filter((r) => r.name === "Ability").length;
    return { kneltDuring, knelt };
  };
  deepEqual(await watch(1), { kneltDuring: false, knelt: 1 });
  deepEqual(await watch(5), { kneltDuring: true, knelt: 1 });
});

// --- the Wildwood -----------------------------------------------------------

const WILD_ART = {
  ...PUPPET_ART,
  ...CROSS_ART,
  "test/sprout.png": { w: 10, h: 10 },
  "test/leaves.png": { w: 10, h: 10 },
  "wraith/w1.png": { w: 10, h: 10 },
};
const WILD_PUPPETS = ["sprouter", "sapling", "oak", "vixen", "knight"];
/** The effects `frame` draws: each one's picture, tile and scale. */
const effectsIn = (frame: RenderState) =>
  frame.castEffects.map((e) => [pictureOf(e.pose), e.x, e.y, e.scale]);
/** A Wildwood hero's body at 4,4, and a Sapling at 5,1 with a hurt knight either side of it - one the enemy's - and one too far off. */
const GROVE = [
  placed("sprouter", 4, 4, 0, { knockedOut: true }),
  placed("target", 6, 4, 0, { knockedOut: true }),
  placed("sapling", 5, 1),
  placed("knight", 4, 1, 0, { healthFraction: 0.5 }),
  placed("knight", 6, 1, 1, { healthFraction: 0.5 }),
  placed("knight", 1, 1, 0, { healthFraction: 0.5 }),
  // Another hero's, with someone standing on it: nothing grows there.
  placed("sprouter", 8, 3, 0, { knockedOut: true }),
  placed("archer", 8, 3),
];
const grove = (over: Partial<PuzzleData> = {}, preplace = GROVE) =>
  board(preplace, {}, over, [], WILD_ART, WILD_PUPPETS);
const typeAt = (game: GameController, x: number, y: number) =>
  game.game.units.find((u) => u.x === x && u.y === y)?.typeName;
const hpOn = (game: GameController, x: number, y: number) =>
  game.game.units.find((u) => u.x === x && u.y === y)!.hp;

test("as a turn ends, a Sapling heals its side's neighbours, stretching as it does, with a plus-signed number for each", async () => {
  const { game, log, unit, clip, advance } = await grove();
  game.endTurn();
  deepEqual(
    [hpOn(game, 4, 1), hpOn(game, 6, 1), hpOn(game, 1, 1)],
    [600, 500, 500],
  );
  ok(log.includes("knight grows back 100 HP."));
  equal(crossesOn(advance(90), 4, 1), 0, "a moment in");
  ok(crossesOn(advance(20), 4, 1) > 0);
  equal(clip(unit("sapling")), "Ability");
});

test("as a turn ends, a Wildwood body fades and a Sapling of its side comes up where it lay; anyone else's just goes", async () => {
  const { game, log, unit, clip, advance } = await grove();
  const body = unit("sprouter");
  game.endTurn();
  equal(game.game.units.includes(body), false);
  const grown = game.game.units.find((u) => u.x === 4 && u.y === 4)!;
  deepEqual([grown.typeName, grown.player, grown.hp], ["sapling", 0, 300]);
  equal(typeAt(game, 6, 4), undefined);
  ok(log.includes("A sapling grows at (4,4)."));
  await settle();
  let frame = advance(340);
  ok(frame.units.includes(body) && opacityIn(frame, body) < 1, "fading");
  equal(opacityIn(frame, grown), 0, "not up yet");
  deepEqual(effectsIn(frame), []);
  frame = advance(20); // 0.36s
  equal(opacityIn(frame, grown), 1);
  equal(clip(grown), "Deploy");
  deepEqual(effectsIn(frame), [["sprout-hd.png", 4, 4, 1]]);
});

/** What the Wildwood's turn's end does to the watcher's board after the replay, once `tamper` has been at the board that was sent. */
async function groveReplay(tamper: (board: SavedBoard) => void = () => {}) {
  const turn = await crouchTurn(GROVE, (game) => {
    game.handleTileClick(1, 1);
    game.handleTileClick(1, 2);
  });
  tamper(turn.board);
  const b = await awayBoard(GROVE, {}, WILD_PUPPETS, WILD_ART);
  b.game.prepareReplay(turn);
  b.game.startReplay();
  for (let i = 0; i < 100 && b.game.replaying; i++) b.advance(50);
  equal(b.game.replaying, false);
  await settle();
  return b;
}

test("played back, the turn's end heals and grows on the watcher's board as it did on the sender's", async () => {
  const { game, log, clip, advance } = await groveReplay();
  deepEqual([hpOn(game, 4, 1), typeAt(game, 4, 4)], [600, "sapling"]);
  const grown = game.game.units.find((u) => u.x === 4 && u.y === 4)!;
  equal(log.filter((line) => line === "knight grows back 100 HP.").length, 1);
  ok(crossesOn(advance(110), 4, 1) > 0);
  const frame = advance(250);
  deepEqual(effectsIn(frame), [["sprout-hd.png", 4, 4, 1]]);
  equal(clip(grown), "Deploy");
});

test("played back, a heal or a Sapling the board that was sent doesn't have isn't shown", async () => {
  const { log, advance } = await groveReplay((sent) => {
    sent.units = sent.units.filter((u) => u.x !== 4 || u.y !== 4);
    sent.units.find((u) => u.x === 4 && u.y === 1)!.hp = 450;
  });
  equal(log.includes("knight grows back 100 HP."), false);
  equal(log.includes("A sapling grows at (4,4)."), false);
  deepEqual(effectsIn(advance(360)), []);
});

test("Wild Growth: every hero lying in its blast, either side's, and any it fells, becomes a Sapling of the caster's, coming up as the hit lands", async () => {
  const { game, log, unit, advance } = await grove({ hand: ["overgrowth"] }, [
    placed("sprouter", 4, 2, 0, { knockedOut: true }),
    placed("target", 5, 1, 1, { knockedOut: true }),
    placed("orc", 5, 2, 1, { healthFraction: 0.1 }),
    placed("mage", 5, 3, 1),
    placed("knight", 0, 0),
    placed("orc", 8, 4, 1),
  ]);
  const [body, felled] = [unit("target"), unit("orc")];
  game.handleHandClick(0);
  game.handleTileClick(5, 2);
  deepEqual(
    game.game.units
      .filter((u) => u.typeName === "sapling")
      .map((u) => [u.x, u.y, u.player])
      .sort(),
    [
      [4, 2, 0],
      [5, 1, 0],
      [5, 2, 0],
    ],
  );
  equal(hpOn(game, 5, 3), 800, "one it doesn't fell is only hurt");
  equal(game.game.koCount, 3, "the two that began down, and the orc");
  await settle();
  /** How many Saplings can be seen. */
  const up = () =>
    frame.units.filter(
      (u) => u.typeName === "sapling" && opacityIn(frame, u) === 1,
    ).length;
  let frame = advance(1040); // the hit at 0.7s, the Saplings 0.35s on
  equal(up(), 0);
  deepEqual(effectsIn(frame), []);
  ok(opacityIn(frame, body) < 1, "the body's fading");
  ok(frame.units.includes(felled), "and the orc's fall is still showing");
  frame = advance(20);
  equal(up(), 3);
  equal(effectsIn(frame).length, 3);
  equal(heard("sound/KO_Player_Stomp.mp3"), false, "nothing's stomped");
  equal(log.filter((line) => line.startsWith("A sapling grows")).length, 3);

  game.undo();
  equal(typeAt(game, 5, 1), "target");
  equal(game.game.units.filter((u) => u.typeName === "sapling").length, 0);
});

test("an Elder Oak grows out of its own Sapling anywhere on the board, marked with the ability reticle: its Birth clip, a bigger burst of leaves, and no stomp", async () => {
  const { game, log, frames, unit, clip, advance } = await grove({
    hand: ["oak", "knight"],
    deployZone: ZONE,
  });
  const host = unit("sapling");
  game.handleHandClick(0);
  ok(game.deployTargets.has("5,1"));
  deepEqual(frames.at(-1)!.bodyDeployTargets, [host]);
  game.handleTileClick(5, 1);
  const oak = unit("oak");
  deepEqual(at(oak), [5, 1]);
  equal(game.game.units.includes(host), false);
  await settle();
  const frame = advance(10);
  equal(clip(oak), "Birth");
  deepEqual(effectsIn(frame), [["sprout-hd.png", 5, 1, 1.6]]);
  ok(frame.units.includes(host), "the Sapling fades under it");
  equal(log.includes("sapling is stomped!"), false);
  equal(heard("sound/KO_Player_Stomp.mp3"), false);
});

test("no one else can be deployed onto a Sapling out on the board, nor an Elder Oak onto the enemy's; in its own zone it stomps one like anyone", async () => {
  const { game, log, unit, clip, advance } = await grove(
    { hand: ["oak", "knight"], deployZone: ZONE },
    [
      placed("knight", 8, 4),
      placed("sapling", 3, 3),
      placed("sapling", 5, 1, 1),
      placed("sapling", 0, 1, 1),
    ],
  );
  game.handleHandClick(1);
  equal(game.deployTargets.has("3,3"), false);
  game.handleHandClick(0);
  deepEqual(
    ["3,3", "5,1", "0,1"].map((tile) => game.deployTargets.has(tile)),
    [true, false, true],
  );
  game.handleTileClick(0, 1);
  await settle();
  advance(10);
  notEqual(clip(unit("oak")), "Birth");
  ok(log.includes("sapling is stomped!"));
});

test("a Foxglove trades places only with a Sapling, in a swirl of leaves with sounds of its own", async () => {
  const { game, unit, advance } = await grove({}, [
    placed("vixen", 0, 0),
    placed("knight", 3, 0),
    placed("sapling", 6, 3),
    placed("orc", 8, 4, 1),
  ]);
  game.handleTileClick(0, 0);
  deepEqual(game.allyAbilityTargets, [unit("sapling")]);
  game.handleTileClick(6, 3);
  deepEqual(at(unit("vixen")), [6, 3]);
  deepEqual(at(unit("sapling")), [0, 0]);
  await settle();
  let frame = advance(530);
  deepEqual(effectsIn(frame), [["leaves-hd.png", 0, 0, 1]]);
  frame = advance(550); // 1.08s
  // As it left, and one on each square as it lands.
  deepEqual(effectsIn(frame), [
    ["leaves-hd.png", 0, 0, 1],
    ["leaves-hd.png", 6, 3, 1],
    ["leaves-hd.png", 0, 0, 1],
  ]);
  deepEqual(frame.smokePuffs, []);
  ok(heard("sound/JiangHu_Bamboo_Pickup.mp3"));
  ok(heard("sound/JiangHu_Bamboo_Drop.mp3"));
  equal(heard(VANISH_SOUND) || heard(REAPPEAR_SOUND), false);
});

test("a board loads what can grow on it before anything has: a body's Sapling, a spell's, and a hit's", async () => {
  /** Which of the Sapling's puppet, its leaves and a Foxglove's a board with `preplace` and `hand` fetches as it starts. */
  const loads = async (preplace: PreplacedUnit[], hand: string[] = []) => {
    const fetched = recordFetches();
    await grove({ hand }, preplace);
    return ["sapling", "Sprout", "LeafSwirl"].filter((name) =>
      fetched.some((url) => url.endsWith(`/${name}.Puppet`)),
    );
  };
  deepEqual(await loads([placed("knight", 0, 0)]), []);
  const grows = ["sapling", "Sprout"];
  deepEqual(await loads([placed("sprouter", 0, 0)]), grows);
  deepEqual(await loads([placed("sporer", 0, 0)]), grows);
  deepEqual(await loads([placed("knight", 0, 0)], ["overgrowth"]), grows);
  deepEqual(await loads([placed("oak", 0, 0)]), ["Sprout"]);
  deepEqual(await loads([placed("vixen", 0, 0)]), ["LeafSwirl"]);
});

// --- the Sunscour -------------------------------------------------------------

const SAND_ART = {
  ...PUPPET_ART,
  "test/erupt.png": { w: 10, h: 10 },
  "test/sand.png": { w: 10, h: 10 },
};
const SAND_PUPPETS = ["digger", "drum", "sc-wyrm", "knight", "orc"];
/** The player's drum at 4,2, with an enemy beside it, one too far off, a friend and the enemy's crystal. */
const DUNES = [
  placed("drum", 4, 2),
  placed("orc", 5, 2, 1),
  placed("orc", 8, 4, 1),
  placed("knight", 3, 2),
  placed("crystal", 4, 1, 1),
];
const dunes = (preplace = DUNES, over: Partial<PuzzleData> = {}) =>
  board(preplace, {}, over, [], SAND_ART, SAND_PUPPETS);

test("with nobody to end the other turn, the player's drum goes off as theirs ends: it breaks, the wyrm comes up in the burst, and the blow lands on the enemies around it", async () => {
  const { game, log, unit, clip, advance } = await dunes();
  const planted = unit("drum");
  game.endTurn();
  const wyrm = unit("sc-wyrm");
  deepEqual([wyrm.player, wyrm.hp, ...at(wyrm)], [0, 800, 4, 2]);
  equal(game.game.units.includes(planted), false);
  deepEqual(
    [hpOn(game, 5, 2), hpOn(game, 8, 4), hpOn(game, 3, 2)],
    [750, 1000, 1000],
  );
  equal(unit("crystal").hp, unit("crystal").maxHp, "crystals are spared");
  ok(log.includes("A sc-wyrm comes up at (4,2), hitting 1."));
  await settle();
  let frame = advance(390);
  equal(opacityIn(frame, wyrm), 0, "not up yet");
  ok(frame.units.includes(planted));
  deepEqual(effectsIn(frame), []);
  frame = advance(20); // 0.41s
  equal(opacityIn(frame, wyrm), 1);
  equal(clip(wyrm), "Deploy");
  deepEqual(effectsIn(frame), [["erupt-hd.png", 4, 2, 1]]);
  const orc = game.game.units.find((u) => u.x === 5 && u.y === 2)!;
  notEqual(clip(orc), "Damaged", "the blow's still to come");
  advance(450); // 0.86s
  equal(clip(orc), "Damaged");
});

test("online, a drum waits for the opponent: it's still there on the board its planter sends, and goes off at the end of theirs, played back", async () => {
  const sent = await crouchTurn(DUNES, (game) => {
    game.handleTileClick(3, 2);
    game.handleTileClick(3, 3);
  });
  ok(sent.board.units.some((u) => u.typeName === "drum"));

  // The watcher's drum, over the opponent's turn.
  const theirs = DUNES.map((u) => ({ ...u, player: 1 - u.player! }));
  const watch = async (tamper: (board: SavedBoard) => void = () => {}) => {
    const turn = await crouchTurn(theirs, (game) => {
      game.handleTileClick(8, 4);
      game.handleTileClick(8, 3);
    });
    tamper(turn.board);
    const b = await awayBoard(theirs, {}, SAND_PUPPETS, SAND_ART);
    b.game.prepareReplay(turn);
    b.game.startReplay();
    for (let i = 0; i < 100 && b.game.replaying; i++) b.advance(50);
    equal(b.game.replaying, false);
    await settle();
    return b;
  };
  const { game, log, unit, clip, advance } = await watch();
  const wyrm = unit("sc-wyrm");
  deepEqual([wyrm.player, ...at(wyrm)], [1, 4, 2]);
  equal(hpOn(game, 5, 2), 750);
  ok(log.includes("A sc-wyrm comes up at (4,2), hitting 1."));
  const frame = advance(410);
  deepEqual(effectsIn(frame), [["erupt-hd.png", 4, 2, 1]]);
  equal(clip(wyrm), "Deploy");

  // One the board that was sent doesn't have isn't shown.
  const without = await watch((board) => {
    board.units = board.units.filter((u) => u.typeName !== "sc-wyrm");
  });
  equal(
    without.log.some((line) => line.includes("comes up")),
    false,
  );
  deepEqual(effectsIn(without.advance(410)), []);
});

test("a drum can be planted only beside the unit it's bound to", async () => {
  const { game, unit } = await dunes([placed("digger", 4, 2)], {
    hand: ["drum"],
  });
  game.handleHandClick(0);
  deepEqual([...game.deployTargets].sort(), ["3,2", "4,1", "4,3", "5,2"]);
  game.handleTileClick(5, 2);
  deepEqual(at(unit("drum")), [5, 2]);
});

test("a Siltblade digs in as the turn ends, in its Ability clip, keeping its own look", async () => {
  const { game, log, unit, clip, advance } = await dunes([
    placed("digger", 4, 2),
  ]);
  game.endTurn();
  deepEqual(buffNames(unit("digger")), ["buried"]);
  ok(log.includes("digger digs in."));
  advance(10);
  equal(clip(unit("digger")), "Ability");
});

test("a Sunscour hero can strike its own side's crystal, and its eyes burn for it", async () => {
  const { game, unit } = await dunes([
    placed("digger", 4, 2),
    placed("crystal", 5, 2),
    placed("orc", 8, 4, 1),
  ]);
  const crystal = unit("crystal");
  const before = crystal.hp;
  game.handleTileClick(4, 2);
  deepEqual(game.attackTargets, [crystal]);
  game.handleTileClick(5, 2);
  ok(crystal.hp < before);
  deepEqual(buffNames(unit("digger")), ["glint"]);
});

/** The whisperer at 2,2 hits the enemy cleric at 4,2, which has a hurt friend at 5,2. */
const COURT = [
  placed("whisperer", 2, 2),
  placed("cleric", 4, 2, 1),
  placed("orc", 5, 2, 1, { healthFraction: 0.5 }),
];
const whisper = (game: GameController) => {
  game.handleTileClick(2, 2);
  game.handleTileClick(4, 2);
};

test("an enemy the Whisperer hits is the player's to pick up: it can move or strike its own side, once, but not heal them", async () => {
  const { game, unit } = await dunes(COURT);
  const [cleric, orc] = [unit("cleric"), unit("orc")];
  game.handleTileClick(4, 2);
  equal(game.selectedUnit, null, "not before");
  whisper(game);
  deepEqual(buffNames(cleric), ["hold"]);
  game.handleTileClick(4, 2);
  equal(game.selectedUnit, cleric);
  ok(game.moveRange.size > 0);
  deepEqual(game.attackTargets, [orc]);
  deepEqual([game.healTargets, game.allyAbilityTargets], [[], []]);
  const { hp } = orc;
  const { ap } = game.game;
  game.handleTileClick(5, 2);
  ok(orc.hp < hp);
  equal(game.game.ap, ap - 1);
  deepEqual([cleric.player, buffNames(cleric)], [1, []]);
  game.handleTileClick(4, 2);
  equal(game.selectedUnit, null, "and it's let go");

  game.undo();
  const again = unit("cleric");
  deepEqual(buffNames(again), ["hold"], "undone, it's held again");
  game.handleTileClick(4, 2);
  game.handleTileClick(4, 3);
  deepEqual(at(again), [4, 3]);
  deepEqual(buffNames(again), []);
});

test("played back, a held unit moves and strikes as it was made to", async () => {
  const turn = await crouchTurn(COURT, (game) => {
    whisper(game);
    game.handleTileClick(4, 2);
    game.handleTileClick(5, 2);
    whisper(game);
    game.handleTileClick(4, 2);
    game.handleTileClick(4, 3);
  });
  equal(turn.actions.length, 4);
  const warned: unknown[] = [];
  mock.method(console, "warn", (message: unknown) => warned.push(message));
  const b = await awayBoard(COURT);
  b.game.prepareReplay(turn);
  b.game.startReplay();
  let struck = false;
  for (let i = 0; i < 400 && b.game.replaying; i++) {
    b.advance(50);
    if (b.game.replaying && b.unit("orc").hp < 500) struck = true;
  }
  equal(b.game.replaying, false);
  ok(struck, "during the replay, not just on the board it ends on");
  deepEqual(at(b.unit("cleric")), [4, 3]);
  equal(
    warned.some((message) => String(message).includes("replayed")),
    false,
  );
});

test("a Kiterider trades places only with its wyrm, in a swirl of sand with sounds of its own", async () => {
  const { game, unit, advance } = await dunes([
    placed("rider", 0, 0),
    placed("knight", 3, 0),
    placed("sc-wyrm", 6, 3),
    placed("orc", 8, 4, 1),
  ]);
  game.handleTileClick(0, 0);
  deepEqual(game.allyAbilityTargets, [unit("sc-wyrm")]);
  game.handleTileClick(6, 3);
  deepEqual(
    [at(unit("rider")), at(unit("sc-wyrm"))],
    [
      [6, 3],
      [0, 0],
    ],
  );
  await settle();
  deepEqual(effectsIn(advance(530)), [["sand-hd.png", 0, 0, 1]]);
  advance(550);
  ok(heard("sound/Civ_Ninja_Deploy_SmokeBomb_Vanish.mp3"));
  ok(heard("sound/DWF_Teleport_Core.mp3"));
  equal(heard("sound/JiangHu_Bamboo_Pickup.mp3"), false);
});

test("a board loads a drum's wyrm and its burst before it goes off", async () => {
  const fetched = recordFetches();
  await dunes([placed("knight", 0, 0)], { hand: ["drum"] });
  for (const name of ["sc-wyrm", "Erupt"]) {
    ok(
      fetched.some((url) => url.endsWith(`/${name}.Puppet`)),
      name,
    );
  }
});
