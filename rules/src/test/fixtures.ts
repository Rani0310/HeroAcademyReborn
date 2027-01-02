// Test fixtures: compact builders for UnitStats / GameSettings / GameState
// with sensible defaults, so a test only spells out the fields it cares
// about. Not part of the package's public API (not re-exported from
// index.ts) - it just happens to live under src/ so tsc compiles it
// alongside the *.test.ts files.

import type {
  UnitStats,
  AttackSpec,
  HealSpec,
  OngoingSpec,
  AllyAbilitySpec,
  GameSettings,
  BuffSpec,
} from "../types.js";
import type { Board, GameState, Unit } from "../state.js";
import { createUnit } from "../state.js";

export { createUnit };

export function buffSpec(over: Partial<BuffSpec> = {}): BuffSpec {
  return {
    name: "testBuff",
    aura: "",
    effects: [],
    consume: "never",
    consumesAllOthers: false,
    unequipWithOngoingEnd: false,
    onePerCasterPerUnit: false,
    onePerCaster: false,
    diesWithCaster: false,
    overrideEquippable: false,
    gear: false,
    ...over,
  };
}

/** Gear like the shipped armor: max HP x1.1 (`<Effect type="modifyStat" target="MaxHitpoints" relativity="multiply">1.1</Effect>`), 100 on a 1000 HP unit. */
export function armorSpec(over: Partial<BuffSpec> = {}): BuffSpec {
  return buffSpec({
    name: "armor",
    effects: [
      {
        kind: "modifyStat",
        stat: "maxHitpoints",
        mode: "multiply",
        value: 1.1,
      },
    ],
    ...over,
  });
}

export function healSpec(over: Partial<HealSpec> = {}): HealSpec {
  return {
    reviveFraction: 0,
    bindingHeal: 0,
    rangeMultiplier: 1,
    allowFullHealthTarget: false,
    allowCrystalHealing: false,
    attachOnHeal: [],
    linkedFullHealthAttach: null,
    allowFullHealthLinkedTarget: true,
    canCleanse: false,
    ...over,
  };
}

/** The TF2 medic's `<Ongoing>` unless overridden. */
export function ongoingSpec(over: Partial<OngoingSpec> = {}): OngoingSpec {
  return {
    heal: true,
    range: 3,
    stopOnMove: false,
    stopOnAttack: true,
    stopOnDamage: true,
    dontStopOnLinkTarget: true,
    linkArt: null,
    linkArt2: null,
    ...over,
  };
}

/** The ninja's TeleportSwap unless overridden. */
export function allyAbilitySpec(
  over: Partial<AllyAbilitySpec> = {},
): AllyAbilitySpec {
  return { swapWithAlly: true, rangeModifier: 100, ...over };
}

/** Like `Partial<UnitStats>`, but `attack` can be a partial too. */
type UnitStatsOverrides = Partial<Omit<UnitStats, "attack">> & {
  attack?: Partial<AttackSpec>;
};

export function unitStats(over: UnitStatsOverrides = {}): UnitStats {
  const { attack: attackOver, ...rest } = over;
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
    attackableByAll: false,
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
    ...rest,
    attack: {
      knockback: 0,
      rangedOnlyKnockback: false,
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
      aoeAttach: false,
      clearEnemyBuffs: false,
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
      ...attackOver,
    },
  };
}

export function gameSettings(over: Partial<GameSettings> = {}): GameSettings {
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

export function gameState(
  units: Unit[],
  over: Partial<GameState> = {},
): GameState {
  const settings = over.settings ?? gameSettings();
  const board: Board = over.board ?? {
    width: settings.boardWidth,
    height: settings.boardHeight,
  };
  return {
    board,
    settings,
    premiumTiles: [],
    trainHazard: null,
    deployZone: [],
    units,
    activePlayer: 0,
    ap: settings.actionPointsPerTurn,
    koCount: 0,
    koCountByType: {},
    stompCount: 0,
    attackStreak: null,
    gameOver: null,
    ...over,
  };
}

/** The Dark Elves' Soulstone, `runicThreading`: max HP x1.1, and leech x2. */
export const soulstoneSpec = buffSpec({
  name: "runicThreading",
  effects: [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 1.1 },
    { kind: "modifyStat", stat: "teamBonus", mode: "multiply", value: 2 },
  ],
});

/** The TF2 sniper's crouch, `tf2a-snipeBuff`. */
export const snipeBuff = buffSpec({
  name: "tf2a-snipeBuff",
  effects: [
    { kind: "modifyStat", stat: "unmodifiedPower", mode: "add", value: 250 },
  ],
  consume: "onActionMoveOrDamage",
});
