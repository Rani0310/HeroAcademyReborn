// Shared type definitions for the rules engine. Mirrors the JSDoc types in
// ../../src/types.js, narrowed to what combat/turn logic actually needs -
// puzzle-script types (ScriptNode, PuzzleData, etc.) stay in src/ since
// they're puzzle-content concerns, not core rules.

/** The base stats a buff can bend. Kept to the three combat stats for now. */
export type StatKey = "power" | "defense" | "resist";

/**
 * What a buff's `modifyStat` can bend: a combat stat, the unit's max HP
 * (`target="MaxHitpoints"`, the gear's ×1.1s - see state.ts maxHpOf), or
 * how far it moves (`target="MoveRange"`, effect target 16 - the
 * sandvich's +2; see queries.ts effectiveMoveRange), or how much of a
 * hit it sends back (`target="Spikes"`, effect target 11 - the spike
 * armor's 33; see queries.ts spikesFraction), and `unmodifiedPower` is
 * damage its attacks add on top of their Power (`target="UnmodifiedPower"`,
 * effect target 17 - the sniper's crouch's 250; see buffs.ts
 * unmodifiedPower).
 *
 * The last two are only on things the original cut (`swordGirlDebuff`,
 * `blastPlate`), and the remake's Shardbound use them: `attackRange`
 * (`target="AttackRange"`) is how far its attacks reach (see queries.ts
 * attackRange), and `rangedSpikes` (`target="RangedSpikes"`) is `spikes`
 * for a hit from more than one square away (see queries.ts spikesFraction).
 * `regrowth` (`target="Regrowth"`), the remake's for its Wildwood, is HP the
 * wearer gets back as its side's turn ends (see growth.ts regrowthOf).
 */
export type BuffStatKey =
  | StatKey
  | "maxHitpoints"
  | "moveRange"
  | "spikes"
  | "unmodifiedPower"
  | "attackRange"
  | "rangedSpikes"
  | "regrowth";

/**
 * One line of a buff's effect. `modifyStat` bends a base stat (all `add`
 * effects sum onto the base, then all `multiply` effects compound, and a
 * `decreaseTo` caps it at its value); a
 * `barrier` absorbs the next hit outright; a `combo` (effect type 12,
 * only `comboDebuff`'s) marks its wearer as hit by its caster this turn,
 * for the Shaolin's Combination Strike, and a `superCombo` (type 13, only
 * the combo potion's) puts its wearer's strikes one further along it (see
 * combat.ts comboCount). Buff `<Effect>` types the engine can't model yet
 * (redirect, physicalEvasion, ...) are dropped at load time, so this union
 * stays small.
 */
export type BuffEffect =
  | {
      kind: "modifyStat";
      stat: BuffStatKey;
      mode: "add" | "multiply" | "decreaseTo";
      value: number;
    }
  | { kind: "barrier"; value: number }
  | { kind: "combo" }
  | { kind: "superCombo" };

/**
 * When a buff wears off, from `<ConsumeType>`:
 * - `triggered` - when it absorbs a hit (barrier / shield)
 * - `onPowerAction` - after the wearer makes an attack (weaken, scroll)
 * - `onDamaged` / `onDamagedPhysical` - when the wearer next takes
 *   (physical) damage (poisoner, physicalWeaknessDebuff)
 * - `endOfTurn` - when the turn it was put on in ends (comboDebuff; see
 *   buffs.ts dropEndOfTurnBuffs)
 * - `onAttack` - after the wearer's next attack, whatever it hits (the
 *   combo potion; see combat.ts resolveAttack)
 * - `onMove` - after the wearer's next move of its own, not a knockback
 *   (the sandvich; see moves.ts applyMoveVerbose)
 * - `onActionMoveOrDamage` - after the wearer's next attack, whatever it
 *   hits, or when it's next moved, by itself or a push, or hurt (the
 *   sniper's crouch, `ActionOrMoveOrDamage`, 9). The original's heal and
 *   ally ability spend it too (FUN_0044e890), which the one unit that ever
 *   carries it can't use
 * - `never` - stays until removed some other way (or the ConsumeType
 *   isn't one the engine handles yet)
 */
export type BuffConsume =
  | "triggered"
  | "onPowerAction"
  | "onDamaged"
  | "onDamagedPhysical"
  | "endOfTurn"
  | "onAttack"
  | "onMove"
  | "onActionMoveOrDamage"
  | "never";

/**
 * A `<Type>buff</Type>` entity from database.xml, reduced to its
 * `<BuffInfo>`. Immutable reference data - instances on a unit are
 * `ActiveBuff` (see state.ts), which just points at one of these.
 */
export interface BuffSpec {
  name: string;
  /** The `<Aura>` tag - identity/visual grouping, e.g. "Weaken", "Shields". */
  aura: string;
  effects: BuffEffect[];
  consume: BuffConsume;
  /**
   * `<ConsumesAllOthers/>` (BuffInfo `+0x23`, only `bloodrageBuff`): once
   * one is used up on the side whose turn it is, every other one that side
   * carries goes with it - the buff-removal routine at 0x44c77f. So one
   * Tribe unit's enraged attack spends the whole team's Bloodrage.
   */
  consumesAllOthers: boolean;
  /**
   * `<UnequipWithOngoingEnd/>` (BuffInfo `+0x25`, only `tf2-ubercharge`):
   * it comes off the unit when the link that put it there ends - see
   * heal.ts endBrokenLinks.
   */
  unequipWithOngoingEnd: boolean;
  /**
   * `<OnePerCasterPerUnit/>` (BuffInfo `+0x21`, only `comboDebuff`): a unit
   * already wearing one its caster put there can't be given another by
   * the same caster - the attach check FUN_0044b8d0 refuses it
   * (0x44b9ad-0x44b9c3, 0x44bab5). Other casters' still go on.
   */
  onePerCasterPerUnit: boolean;
  /**
   * `<OnePerCaster/>` (BuffInfo `+0x20`, parsed at 0x48cd44; monkDebuff,
   * and the shield and spottingBuff items): its caster has one out at a
   * time. An attack's hit that puts one on (the Monk's debuff) takes the
   * caster's last one off every unit first (FUN_0044cc70 at 0x44cd37) -
   * unless its unit already wears one, which refuses it outright - and
   * so does the heal's attach (0x448073; the dwarf engineer's shield). The
   * knockout routine (0x44fb19) checks it too, but nothing shipped goes on
   * that way; the dock's equip doesn't.
   */
  onePerCaster: boolean;
  /**
   * `<DiesWithCaster/>` (BuffInfo `+0x22`, parsed at 0x48cd79; the shield
   * and spottingBuff items): it comes off whoever wears it when its caster
   * is knocked out. The knockout routine (FUN_00448ee0 at 0x449067) has the
   * board (vtable +0xe0, FUN_00478bb0) take one off every unit through
   * FUN_0044c7b0 with its DiesWithCaster-only flag set (0x478c7b). A unit
   * stomped or killed off the board without a knockout doesn't take it.
   */
  diesWithCaster: boolean;
  /**
   * `<OverrideEquippableFlag/>` (the entity's own tag, not `<BuffInfo>`'s):
   * an attack can put it on a unit whose type is `notEquippable` - the
   * combo and Annihilator debuffs can go on a crystal, the Monk's,
   * Poisoner's and Priestess's can't (FUN_0044b7d0 at 0x44b818-0x44b82b).
   */
  overrideEquippable: boolean;
  /**
   * `<Sprouts>` in a `<BuffInfo>`, only the Wildwood's `ww-sporeDebuff` (the
   * remake's own): a unit that falls with it on and is left lying grows
   * into this for the other side - see growth.ts growthOf. Null for every
   * other buff.
   */
  sprouts: SproutSpec | null;
  /**
   * `<Commands/>` in a `<BuffInfo>`, only the Sunscour's `sc-hold` (the
   * remake's own): the side whose turn it is can have an enemy that wears it
   * act once, a move or an attack, which takes it off - see sands.ts.
   */
  commands: boolean;
  /**
   * An `<Effect type="untargettableAtRangeIfAlive"/>` in a buff, only the
   * Sunscour's `sc-buried`: its wearer is hidden as the TF2 spy is (see
   * UnitStats.untargettableAtRangeIfAlive). The original tests a target's
   * buffs for it too (0x444cb9), though no shipped buff has it.
   */
  hides: boolean;
}

/** What a body grows into: the Wildwood's Sapling (see growth.ts). */
export interface SproutSpec {
  typeName: string;
  stats: UnitStats;
}

/** What comes up through a drum: the Sunscour's wyrm (see sands.ts). */
export interface HatchSpec {
  typeName: string;
  stats: UnitStats;
}

/**
 * A unit's `<Ongoing Heal="true" ...>` (only the TF2 medic's): its heal
 * links it to an ally at full health instead of healing it, and the link
 * holds until one of these ends it (see heal.ts). Its `OngoingMultiplier`
 * scales a heal the link repeats at each turn's end, which the medic's 0.0
 * makes nothing, so it isn't read.
 */
export interface OngoingSpec {
  /** `Heal` (`+0x1a0`): it's a heal that links. False also when the tag is there without it. */
  heal: boolean;
  /** `Range` (`+0x1a4`, default 0): the most squares apart, Manhattan, the two can stand. */
  range: number;
  /** `StopOnMove` (`+0x1a8`, default true): the linker moving ends it. */
  stopOnMove: boolean;
  /** `StopOnAttack` (`+0x1a9`, default true): the linker attacking or healing ends it. */
  stopOnAttack: boolean;
  /** `StopOnDamage` (`+0x1aa`, default true): the linker taking damage ends it. */
  stopOnDamage: boolean;
  /** `DontStopOnLinkTarget` (`+0x1ab`, default false): except an attack or heal aimed at the linked unit itself. */
  dontStopOnLinkTarget: boolean;
  /**
   * `LinkArt` (`+0x1ac`) and `LinkArt2` (`+0x1c8`): the textures of the
   * beam drawn along the link, its back layer and its front one (the
   * medic's `Effects/Textures/MedicHealFX_4xBeam01.png`/`02.png`). Null
   * when left out; with no `LinkArt` there's no beam at all (0x4402a3).
   * Only the client's drawing reads them.
   */
  linkArt: string | null;
  linkArt2: string | null;
}

/**
 * Chain-lightning parameters from `<AttackInfo chainRadius=".." chainJumps=".."
 * chainFalloff="..">` (wizard). After the primary hit, the bolt jumps to
 * the nearest not-yet-struck enemy within `radius` of the last unit it
 * struck, `jumps` more times, each hit dealing `falloff` times the
 * previous one's. Reuses `aoeUsesGridDistance` for the radius metric.
 */
export interface ChainSpec {
  radius: number;
  jumps: number;
  falloff: number;
  /**
   * When true the chain only arcs through the caster's allies, and only
   * for a heal - an attack on an enemy doesn't chain at all. From
   * `<AttackInfo chainHealOnly="">` (shaman).
   */
  healOnly: boolean;
  /**
   * How many of the best next links each link carries on to, from
   * `<AttackInfo chainSplitCount="..">` (`+0x3c`): 1 by default, a single
   * path. The Windblade's 2 forks her blade off her target to the two
   * enemies beside it (see combat.ts chainArc).
   */
  splitCount: number;
}

/**
 * A unit's healing/reviving ability, from its `<CanHeal>` / `<CanRevive>` /
 * `<HealRangeMultiplier>` tags. Null on `UnitStats.heal` for a unit that
 * can do neither. A heal is a separate action from an attack (see the
 * `heal` move in moves.ts) aimed at an ally within
 * `maxRange * rangeMultiplier` tiles.
 */
export interface HealSpec {
  /**
   * Fraction of max HP a revived ally comes back with, from
   * `<CanRevive hpMultiplier="0.25">`. 0 for a unit that can heal but not
   * revive.
   */
  reviveFraction: number;
  /**
   * Fraction of the HP it just restored that the healer gains too, from
   * `<CanHeal bindingHeal="0.5">` (paladin, tf2a-medic). 0 for none.
   */
  bindingHeal: number;
  /**
   * How much farther than its attack range the unit can heal, from
   * `<HealRangeMultiplier>` (priestess 1.5, paladin 2, ...). Heal range is
   * `floor(maxRange * rangeMultiplier)`.
   */
  rangeMultiplier: number;
  /** True when the heal may be aimed at an ally already at full HP, from `<CanHeal AllowFullHealthTarget="true">` (shaman). */
  allowFullHealthTarget: boolean;
  /**
   * `<CanHeal allowCrystalHealing="true">` (`+0x19a & 0x2`, 0x48fca5; the
   * dwarf engineer's): the heal may be aimed at its side's crystal, though
   * the crystal is `<NotHealable/>` (FUN_004450d0 at 0x445172-0x44518f) -
   * how the engineer shields it.
   */
  allowCrystalHealing: boolean;
  /**
   * What this heal staples onto every ally it lands on, from
   * `<CanHeal AttachHealProto="...">`: a buff (the dwarf engineer's
   * `shield`) or a piece of gear (the TF2 engineer's `tf2-gun`, its weapon
   * upgrade - Power x1.3). Resolved from names to real specs at load time,
   * like `AttackSpec.attachOnHit`. An ally can be targeted at full HP for
   * it - it's the point - but not one that already carries it.
   */
  attachOnHeal: BuffSpec[];
  /**
   * `<CanHeal LinkedFullHealthAttachProtoID="...">` (`+0x130`, the TF2
   * medic's `tf2-ubercharge`): what a linking heal (see `OngoingSpec`)
   * staples onto the ally it links to. Null for none.
   */
  linkedFullHealthAttach: BuffSpec | null;
  /**
   * `<CanHeal AllowFullHealthLinkedTarget>` (`+0x19b`, default true; the
   * medic's is false): whether the unit it's linked to can be aimed at
   * again while there's no HP to restore it.
   */
  allowFullHealthLinkedTarget: boolean;
}

/**
 * A unit's `<AllyAbility>`: an action aimed at one of its own side's units
 * instead of an enemy - the original's action type 9, charged at
 * settings.xml's `<defaultActionCost type='AllyAbility'>` (1 AP). The only
 * one in the shipped data is the ninja's TeleportSwap ("He can teleport to
 * allies"). Null on `UnitStats.allyAbility` for every other unit.
 *
 * The original's parser (FUN_0048d060) also reads a `<Cost>` (a charge
 * resource, not AP - the ninja's is 0), a `<RequiredTargetState>` (the
 * ninja's is DeployedToGameBoard, i.e. standing, not knocked out) and an
 * `<AttachProto>` buff to staple on the target (the ninja has none). None of
 * those vary across the shipped data, so they're built into the targeting
 * rules in ally-ability.ts rather than carried here.
 */
export interface AllyAbilitySpec {
  /**
   * `<SwapWithAlly/>`: the caster and its target trade tiles. The original
   * then also refuses a target whose type has `<CantTeleportWith/>` (see
   * `UnitStats.cantTeleportWith`).
   */
  swapWithAlly: boolean;
  /**
   * `<RangeModifier>`: how many tiles past the caster's own MaxRange it can
   * reach. The ninja's 100 covers the whole board.
   */
  rangeModifier: number;
  /**
   * `<OnlyType>`: the one type it can be aimed at, or null for any. Only
   * the Wildwood's Foxglove has it (the remake's own): she trades places
   * with a Sapling.
   */
  onlyType: string | null;
}

/**
 * The ability-carrying half of an `<entity>`'s `<AttackInfo>` block in
 * database.xml. Every unit has one of these; a plain melee attacker's is
 * all zeros/false. Only the mechanics wired into the combat pipeline so far are
 * modeled here - `re/README.md` has the full attribute vocabulary still
 * to be ported (AOE split/chain-heal, BackstabMultiplier, ...).
 */
export interface AttackSpec {
  /**
   * Tiles the target is shoved along the attacker->target line on hit:
   * `+n` pushes it away, `-n` pulls it toward the attacker, `0` leaves it
   * put. From `<AttackInfo knockback="1">` (knight, spider, bazooka) and
   * `knockback="-1"` (impaler, a pull).
   */
  knockback: number;
  /**
   * `<AttackInfo rangedOnlyKnockback=""/>` (tf2a-soldier), AttackInfo
   * `0x71`, set by the attribute's presence (0x48e3e5): his `knockback`
   * only moves a unit at least two squares from him, so a blow from beside
   * it leaves it where it is (FUN_00450b20 at 0x450b6b-0x450b83, the
   * Manhattan distance from FUN_0044e6e0).
   */
  rangedOnlyKnockback: boolean;
  /**
   * Fraction of damage dealt that heals the attacker back, `0..1`. From
   * `<AttackInfo leechPercentage="0.333">` - every Dark Elf unit.
   */
  leechPct: number;
  /**
   * When true, a hit's knockback pushes every unit caught in the blast
   * directly away from the impact tile (the target's tile) rather than
   * away from the attacker - an AoE shove that scatters things outward.
   * The unit standing on the impact tile itself has no outward direction
   * and stays put. From `<AttackInfo radialKnockback="true">` (bazooka).
   */
  radialKnockback: boolean;
  /**
   * How a knocked-back target travels, not where it lands: the original
   * throws it in a spinning hop over 0.6s instead of the usual 0.1s shove
   * (FUN_00431590, AttackInfo `0x73`). From
   * `<AttackInfo arcingKnockback="true">` (bazooka, tf2a-soldier).
   */
  arcingKnockback: boolean;
  /**
   * `<AttackInfo MagnetRange="2">` (chieftain), AttackInfo `0x18`. After
   * his hits land, every enemy within this many squares of him is moved by
   * his `knockback` (-1: a square toward him) - see combat.ts magnetPull -
   * and his blow itself moves nobody. The client times the move at 0.3s
   * (FUN_00431590).
   */
  magnetRange: number;
  /**
   * `<AttackInfo Intercept="4">` (the chieftain), AttackInfo `0x1c`: he can
   * lunge at a standing enemy in his own row beyond his reach and up to
   * this many squares away, landing beside it and attacking from there -
   * see queries.ts lungeLanding. 0 for every other unit.
   */
  intercept: number;
  /**
   * `<AttackInfo whirlwind=""/>` (the chieftain), AttackInfo `0x75`, set by
   * the attribute's presence (0x48e455): his blast is centred on him rather
   * than his target (FUN_00445cd0 at 0x445d24), the target taking the full
   * hit and every other unit a flat `aoeDamageConservation`
   * (FUN_0044e760 at 0x44e795).
   */
  whirlwind: boolean;
  /**
   * Damage multiplier for every AoE-splash target other than the one
   * directly hit, `0..1`. From `<AttackInfo AOEDamageConservation="0.5">`
   * (grenadier, voidmonk, bazooka). 1 when it's left out, as the
   * AttackInfo constructor sets it (FUN_0048dba0): the gunner's and the
   * TF2 heavy's splash hits as hard as their shot.
   */
  aoeDamageConservation: number;
  /**
   * When true the blast is a Manhattan diamond (`|dx| + |dy| <= radius`);
   * when false (the default) it's a full square - diagonals included, so
   * radius 1 is the entire 3x3 around the impact tile. From
   * `<AttackInfo AOEUsesGridDistance="true">` (voidmonk) - see
   * re/README.md's FUN_00453320 note. The radius itself is
   * `UnitStats.aoeRadius`.
   */
  aoeUsesGridDistance: boolean;
  /**
   * When true, AoE splash also catches the attacker's own allies. From
   * `<AttackInfo AOEFriendlyFire="true">`. Off by default: splash hits
   * enemies only.
   */
  aoeFriendlyFire: boolean;
  /**
   * When true, enemies standing in the way don't block this unit's shots -
   * it lobs over them (see queries.ts hasLineOfSight). From
   * `<AttackInfo ignoresBlockers="true">` (grenadier, TF2 demoman). The
   * original sets it on the tag's mere presence, value unread, so the TF2
   * pyro's `ignoresBlockers=""` counts too.
   */
  ignoresBlockers: boolean;
  /**
   * `<AttackInfo pierceMultiplier>` (AttackInfo `+0x20`, 0 by default; only
   * the TF2 pyro sets it, to 1.0). Above 0, an attack with no blast radius
   * aimed along the attacker's row or column carries on past its target,
   * hitting every enemy on that line at this share - see combat.ts's
   * pierceLine.
   */
  pierceMultiplier: number;
  /**
   * When true, a blast aimed at a unit only spreads past it when that unit
   * is a crystal - otherwise it hits the target alone. From
   * `<AttackInfo AOEOnlyAgainstCrystals="true">` (the Pulverizer). The
   * action executor zeroes the radius for a non-crystal target
   * (FUN_0042bb40 case 8).
   */
  aoeOnlyAgainstCrystals: boolean;
  /**
   * When true, the blast only spreads from a target the attacker isn't
   * standing next to - up close it hits the target alone. From
   * `<AttackInfo AOEOnlyAtRange="true">` (gunner, grenadier, TF2 demoman
   * and heavy), AttackInfo `0x50`: the AoE builder FUN_00445cd0 zeroes
   * the radius for a target within one square, Manhattan (0x445d9c,
   * 0x445dde).
   */
  aoeOnlyAtRange: boolean;
  /**
   * When true, a splashed enemy the attacker has no clear shot at is
   * spared, and whatever blocks it is hit instead - if that stands next to
   * the target (diagonals too) and isn't caught already. From
   * `<AttackInfo AOEReplaceWithBlockers="true">` (gunner, TF2 heavy),
   * AttackInfo `0x51`: FUN_00445cd0 asks the blocker query (see
   * queries.ts blockerOf) about every enemy in the blast (0x445edb).
   */
  aoeReplaceWithBlockers: boolean;
  /**
   * `<AttackInfo corpseExplosion="0.5">` (the witch), AttackInfo `0x5c`.
   * Only its gate is used so far: an attack with one spreads no blast from
   * a living target (FUN_00445cd0, 0x445de7). 0 for every other unit.
   */
  corpseExplosion: number;
  /**
   * Flat damage added to a hit on a unit that isn't Wounded (see
   * queries.ts isWounded): "Deals 200 extra damage to enemies above 50%
   * health. (25% for crystals)". From `<AttackInfo cutdownBonus="200"/>`
   * (the axe thrower), AttackInfo `0x48`, read with strtol. The resolver
   * FUN_004460d0 adds it to the hit's flat bonus at 0x446d43, which joins
   * `power x multipliers` before the trunc - so neither the ranged
   * multiplier nor a splash's share scales it, and Defense/Resist then
   * mitigate it with the rest. 0 for every other unit.
   */
  cutdownBonus: number;
  /**
   * What a hit on the crystal the attack is aimed at is multiplied by: the
   * TF2 demoman's 1.25 ("Bonus damage against crystals"), the sniper's 0.5.
   * From `<AttackInfo assaultBoost="..">`, AttackInfo `+0x44`, 1.0 by
   * default (0x48dc34). The resolver takes it only for a victim in its
   * owner's victory pool that's the unit aimed at (0x446a6e-0x446abd), not
   * a crystal caught in the splash, and multiplies it into both the hit
   * and the crystal squares' bonus (0x446ea6, 0x446ecf).
   */
  assaultBoost: number;
  /**
   * `<AttackInfo AOEAttach="true">` (AttackInfo `+0x70`, parsed at
   * 0x48e5b0; only the Shaolin Windblade): its AttachProtos go on every
   * unit it hits - each link of her chain gets her combo debuff - not just
   * the one it's aimed at (the resolver's attach loop, 0x446f6c-0x446f7f).
   */
  aoeAttach: boolean;
  /**
   * Knocks out a Wounded unit outright (see queries.ts isWounded): "Can
   * instantly K.O. any Wounded (at or below 50% health) enemy unit. (25%
   * for crystals)". From `<AttackInfo execute=""/>` (the warrior),
   * AttackInfo `0x74`, set by the tag's mere presence (0x48e439). The
   * resolver sets the hit's flat bonus to EXECUTE_BONUS for such a target
   * (0x446c90), before Defense/Resist, so only a shield or a 100% block
   * stops it.
   */
  execute: boolean;
  /**
   * `<AttackInfo RepeatedAttackBonus>` (AttackInfo `+0xa4`, an int, read at
   * 0x48e52c; only the TF2 heavy sets it, to 50): Power added for each
   * attack the unit made in a row just before this action - see
   * GameState.attackStreak and buffs.ts's effectiveStat.
   */
  repeatedAttackBonus: number;
  /**
   * `<AttackInfo BackstabMultiplier>` (AttackInfo `+0xac`, a float read at
   * 0x48e572, 0 by default; only the TF2 spy sets it, to 4): what a hit
   * from behind is multiplied by - see combat.ts's isBackstab.
   */
  backstabMultiplier: number;
  /**
   * Charges an attack spends from the unit's own (see state.ts
   * Unit.charge), from `<AttackInfo ChargeCost="1"/>` (the Barbed Crystal
   * and the TF2 dispenser), AttackInfo `+0xa0`. The targeting check
   * FUN_00444aa0 turns every target away while it's more than the unit
   * holds (0x444af4), and the resolver takes it off (0x4461e2). 0 for
   * every other unit (the AttackInfo constructor's default, 0x48dcbd), so
   * they never need one. The dispenser holds none (no `<MaxCharge>`), so it
   * never attacks.
   */
  chargeCost: number;
  /**
   * Buffs stapled onto every unit this attack damages, from
   * `<AttackInfo><AttachProto>weakenBuff</AttachProto></AttackInfo>`
   * (priestess applies weaken, bazooka applies physicalWeaknessDebuff).
   * Resolved from names to real specs at load time, so the combat engine
   * needs no buff registry at runtime. Usually empty.
   */
  attachOnHit: BuffSpec[];
  /**
   * Chain-lightning behaviour (wizard), or null for the vast majority of
   * units that don't chain. Mutually exclusive with AoE in practice - a
   * unit has `aoeRadius > 0` or `chain`, not both.
   */
  chain: ChainSpec | null;
  /**
   * Damage multiplier applied when this attack lands at melee range
   * (adjacent, Manhattan distance 1) rather than farther out, from
   * `<AttackInfo meleeDamageMultiplier="0.5">` (archer - a bow user forced
   * into melee hits softer) or `="2.0"` (ninja - a blade user's stab hits
   * harder up close than its ranged throw). 1 (no change) for a unit with
   * no such attribute, including every melee-only unit (minRange ==
   * maxRange == 1, so it's always "at melee range" anyway, at its one
   * normal strength).
   */
  meleeDamageMultiplier: number;
  /**
   * The mirror of `meleeDamageMultiplier` for a hit that lands beyond
   * melee range, from `<AttackInfo rangedDamageMultiplier="0.66667">`
   * (gunner's shotgun hits softer at range than up close). 1 for a unit
   * with no such attribute.
   */
  rangedDamageMultiplier: number;
  /**
   * Which AnimName (see puppet-loader.ts) the client should play instead of
   * plain "Attack" when this hit lands at melee range, from
   * `<AttackInfo meleeAnim="AttackMelee">` - most dual-range units' close-
   * range flourish, carrying its own PlaySound cue. undefined for a unit
   * with no override (every melee-only unit, plus a few dual-range ones
   * that explicitly reuse "Attack" for melee - see rangedAnim).
   */
  meleeAnim: string | undefined;
  /**
   * The mirror of `meleeAnim` for a hit that lands beyond melee range, from
   * `<AttackInfo rangedAnim="AttackThrow">` (ninja's throwing-star clip,
   * played instead of its default melee "Attack" stab). undefined for a
   * unit with no override - which includes every dual-range unit that only
   * swaps anims for the melee case (archer, grenadier, ...); "Attack"
   * doubles as their ranged clip too.
   */
  rangedAnim: string | undefined;
}

/** One `<entity>` block from database.xml - a unit type's base stats. */
/** What a `<RaiseDead>` unit raises from a body - see UnitStats.raiseDead. */
export interface RaiseDeadSpec {
  /**
   * The type raised: the necromancer's phantom, the tag's text. Null for
   * `PreserveTargetType="true"` (a Shaolin unit's), which raises the body's
   * own type.
   */
  raises: { typeName: string; stats: UnitStats } | null;
}

/** A `<BonusRange>` box: offsets from a square, inclusive (see UnitStats.bonusRange). */
export interface BonusRange {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface UnitStats {
  name: string;
  type: string;
  cls: string;
  /** `<Portrait>`: the art on the type's bio card, "" for none. EntityTypeInfo `+0xb4`. */
  portrait: string;
  /** `<LargePortrait>`: the type's picture in the reinforcements list, "" for none. EntityTypeInfo `+0xd0`. */
  largePortrait: string;
  hitpoints: number;
  /**
   * Percent of physical damage blocked (20 = 20%) - Dragonscale's `+20`
   * reads "Adds 20% Defense" in the original's own help text. See
   * mitigate() in queries.ts.
   */
  defense: number;
  /** Percent of magic damage blocked, same scale as `defense`. */
  resist: number;
  power: number;
  moveRange: number;
  minRange: number;
  maxRange: number;
  aoeRadius: number;
  /**
   * `<BonusRange>`: a box of squares, as offsets from the square aimed at,
   * that a cast by this type reaches on top of its `aoeRadius` - each edge
   * pushed out by the radius (the board's gather, FUN_00453320). EntityTypeInfo
   * `+0x184` XMin, `+0x188` XMax, `+0x18c` YMin, `+0x190` YMax, all 0 by
   * default (0x48eb0e). The parser reads `XMin`/`XMax`/`YMin`/`YMax`, then
   * `X="n"` as -n..n and `Y="n"` as -n..n (0x48ffcb). The train hazard's
   * `Y="2"` is its whole column. A unit's own box widens its attack along
   * its row and column (queries.ts inAttackReach): the TF2 sniper's `X="7"`
   * is his whole row.
   */
  bonusRange: BonusRange;
  /**
   * `<AutoStomp/>` (`+0x19a & 1`): a cast by this type stomps every unit it
   * knocks out on the spot, and a body lying on the square it's aimed at
   * (FUN_0042bb40 at 0x42c478 and 0x42c625) - the train hazard.
   */
  autoStomp: boolean;
  /**
   * `<Vaporize/>` (`+0x199 & 0x80`): a cast by this type stomps every body
   * in its blast (FUN_0042bb40 at 0x42c469) - the train hazard.
   */
  vaporize: boolean;
  roleBonus: number;
  /**
   * Scales every premium square's `<amount>` for this unit, from
   * `<PremiumBonus>` - 1.2 for most Dwarves (1.4 engineer), so their Power
   * square gives +120 rather than +100. 1 when absent, the original's
   * EntityTypeInfo constructor default.
   */
  premiumBonus: number;
  /**
   * How many times its base Power this unit's effective Power has to reach
   * for its attack to be a big one (see isBigAttack in queries.ts), from
   * `<BigAttackMultiplierThreshold>` - 1.6 for the TF2 team. 2.5 when
   * absent, the original's EntityTypeInfo constructor default (0x52c22c,
   * stored at 0x48eb08).
   */
  bigAttackMultiplierThreshold: number;
  /**
   * The charges this unit holds when full (see state.ts Unit.charge), from
   * `<MaxCharge>`: 1 for the Barbed Crystal, which "can attack once per
   * turn". EntityTypeInfo `+0x17c`; 0 when absent (0x48eaf6).
   */
  maxCharge: number;
  /**
   * The AP a Deploy of this type costs, from `<DeployCost>`: 0 for the TF2
   * scout ("gain an AP when deployed") and the respawn token. EntityTypeInfo
   * `+0x180`; 1 when absent (0x48eb02). The original's action dispatcher
   * (FUN_00444720) prices a Deploy and a CastPower by it, never by
   * settings.xml's Deploy entry, which nothing reads.
   */
  deployCost: number;
  damageType: string;
  attack: AttackSpec;
  actionCost: number;
  /** Healing/reviving ability, or null for a unit that has neither. */
  heal: HealSpec | null;
  /** Ability aimed at an ally (the ninja's TeleportSwap), or null for a unit without one. */
  allyAbility: AllyAbilitySpec | null;
  diesOnKnockOut: boolean;
  /**
   * `<APForStomp/>`, the TF2 team's bonus (EntityTypeInfo `+0x19d` bit
   * 0x40, set at 0x48fea9): stomping one of the other side's bodies earns
   * its side an action point - see stomp.ts's apForStomp.
   */
  apForStomp: boolean;
  /**
   * `<SoulLeech/>` on a unit (the wraith): it can aim its attack at a
   * knocked-out body, ally or enemy, and consume it - see combat.ts's
   * resolveAttack and re/README.md "Wraith consume". The Soul Harvest power
   * carries the same tag for its own, different effect, which isn't ported.
   */
  soulLeech: boolean;
  /**
   * `<DeployToEntityState>KnockedOut</DeployToEntityState>` (the wraith): it
   * can also be deployed straight onto a knocked-out body anywhere on the
   * board, stomping it - see the client's deploy-targets.ts.
   */
  deploysOntoBodies: boolean;
  /**
   * `<DeployInfo>GameBoard</DeployInfo>` on a unit (only the Shaolin
   * bamboo, which also has DisallowDeployZone): deployed on any free tile
   * outside the deploy zones rather than in one - see the client's
   * deploy-targets.ts. It marks no body with the ability reticle:
   * FUN_00477d10's GameBoard case just lights tiles (0x47804c-0x4780a6).
   */
  deploysOnBoard: boolean;
  /**
   * `<CanBeDeployedTo/>` (EntityTypeInfo `+0x199 & 0x40`, only the
   * phantom): standing, it doesn't keep its tile from a unit deployed
   * there, either side's, which stomps it as it lands - see stomp.ts's
   * stompUnder and the client's deploy-targets.ts.
   */
  canBeDeployedTo: boolean;
  /**
   * An `<Effect type="untargettableAtRangeIfAlive"/>` in the unit's own
   * `<BuffInfo>` (effect type 9, `0x48c46f`) - the TF2 spy's cloak: while
   * it stands, no attack can aim at it from more than one square away
   * (Manhattan), unless the attacker `canTargetStealthedUnits` - see
   * queries.ts computeAttackTargets.
   */
  untargettableAtRangeIfAlive: boolean;
  /**
   * `<CanTargetStealthedUnits/>` (type flag `+0x19d & 0x4`, `0x490157`):
   * its attacks see through `untargettableAtRangeIfAlive` - the TF2 pyro.
   */
  canTargetStealthedUnits: boolean;
  /**
   * `<RaiseDead>` (the necromancer): it can aim its attack at a
   * knocked-out body, ally or enemy, and raise a unit for its own side
   * where the body lay - see combat.ts's resolveAttack and re/README.md
   * "Raising the dead". Null for a unit without it.
   */
  raiseDead: RaiseDeadSpec | null;
  /**
   * `<CantTeleportWith/>`: a swap can't be aimed at this unit - the crystals,
   * the TF2 dispenser/sentry, the train and the bamboo. The ninja can't
   * trade places with its own crystal.
   */
  cantTeleportWith: boolean;
  /**
   * `<Inanimate/>`: a crystal, the TF2 dispenser/sentry, the bamboo. It
   * counts as Wounded at a quarter of its HP rather than half (see
   * queries.ts isWounded), so the client drops it into its IdleWeak pose
   * there too (see game-controller.ts's IDLE_WEAK_HP_FRACTION).
   */
  inanimate: boolean;
  /** `<VictoryUnit/>`: a crystal. Dock items can't target one unless their `<DeployInfo victoryUnit="true">` allows it (the Pulverizer does). */
  victoryUnit: boolean;
  /** `<KeepsPlayerInGame/>` (type flag `+0x198` bit 0): every hero has it; the crystals, the TF2 buildings, the train and the bamboo don't. The player banner's unit count only counts these (see re/README.md "The player banners"). */
  keepsPlayerInGame: boolean;
  /** `<NotSelectable/>` (clears type flag `+0x198` bit 4, `0x4901de`): a touch can't pick it up (`FUN_004433d0`). The crystals. */
  notSelectable: boolean;
  /** `<SelectableOnlyOnTileRack/>` (type flag `+0x198` bit 5, `0x4901fa`): a touch picks it up in the rack, but not on the board (`FUN_004433d0`). The bamboo. */
  selectableOnlyOnTileRack: boolean;
  /** `<NotEquippable/>`: gear and buffs can't go on it, from the dock or an attack's hit, unless they have `<OverrideEquippableFlag/>` - the crystals, the phantom, the TF2 buildings, the bamboo. */
  notEquippable: boolean;
  /**
   * A `<BuffInfo Range="n">` on the unit's own entity: an aura its living
   * allies within `range` squares - counted the long way, diagonals as 1 -
   * get on their stats, the paladin's Defiance. It never reaches the unit
   * itself, and stops while it's knocked out (FUN_00447b90). Null when the
   * entity has no `<BuffInfo>`. With `includesSelf` (`IncludesSelf="true"`,
   * the remake's, for the Wildwood's Thornhart) the unit gets it too.
   */
  aura: { spec: BuffSpec; range: number; includesSelf: boolean } | null;
  /**
   * The buff this unit gets when the other side stomps a teammate's body
   * (see stomp.ts bloodrageFor): `bloodrageBuff`, for a type with
   * `<Bloodrage>` (`+0x19c & 0x10`, every Tribe unit but the crystals) -
   * the orcs' team bonus. Null for every other type.
   */
  bloodrage: BuffSpec | null;
  /** `<NotKnockbackable/>`: no hit ever shoves it - the crystals, the TF2 buildings, the train, the bamboo. The tag clears a type flag (`+0x198 & 0x80`, 0x490232) the knockback applier needs (FUN_00450b20 at 0x450bb3). */
  notKnockbackable: boolean;
  /**
   * `<NotHealable/>`: no heal may be aimed at it - the crystals, the TF2
   * dispenser and sentry, the train, the bamboo - except a crystal, by a
   * healer with `HealSpec.allowCrystalHealing`. The tag clears a type flag
   * (`+0x198 & 0x40`, 0x490216) the heal's target check reads
   * (FUN_004450d0 at 0x445169-0x4451bb).
   */
  notHealable: boolean;
  /**
   * `<AutoKnockback/>` (the TF2 scout), `+0x19d & 2` (0x49013b): any
   * attack's hit that leaves it standing moves it, at least a square and
   * always away, even when the attacker's own knockback wouldn't - none,
   * a MagnetRange, or a ranged-only one from beside (FUN_00450b20's second
   * test, 0x450b8b-0x450ba3; a unit the hit knocks out is in state 9 by
   * then, 0x449099). In a radial blast it isn't left on the impact square:
   * with no way out from there it's moved away from the attacker
   * (FUN_00450a60).
   */
  autoKnockback: boolean;
  /**
   * `<CanDualWield/>`: on a unit (the ninja, the gunner) and on a weapon
   * (`weapon`, `tf2-gun`). A unit that has it, carrying gear that has it,
   * swings with its AttackUpgrade clip (see the client's hit-reaction.ts).
   */
  canDualWield: boolean;
  /** `<IgnoresEquipClassRestrictions/>` (the orc chieftain, the Shaolin units): it can carry two pieces of gear of the same `<EquipCategory>`. */
  ignoresEquipClassRestrictions: boolean;
  /** `<Ongoing>`: the TF2 medic's link (see `OngoingSpec`). Null for every other type. */
  ongoing: OngoingSpec | null;
  /**
   * `<ComboCapable/>` (type-info `0x19e` bit 1): the five Shaolin units.
   * Its hits get the team's Combination Strike bonus (see combat.ts
   * comboCount).
   */
  comboCapable: boolean;
  /**
   * `<AutoAttach attachProto="..." endOfMyTurn="true">` (`+0x1e8`/`+0x1ec`,
   * parsed at 0x49074b; only the TF2 sniper's `tf2a-snipeBuff`): the buff
   * the unit gives itself as its own side's turn ends - see buffs.ts
   * attachTurnEndBuffs. Null for every other type. No shipped unit sets
   * `endOfOpponentTurn`, so that isn't modelled.
   */
  autoAttach: BuffSpec | null;
  /**
   * `<Resonance strength="1"/>`: Resonance, the Shardbound's team bonus -
   * the remake's own team, so there's no original behind it. A unit with it
   * gets Defense and Resist for each of its side's standing units beside it
   * that has it too, and for each of its side's crystals (see buffs.ts
   * resonanceBonus). This is how many units it counts as to the others: the
   * Resonator is 2. 0 for a unit without it.
   */
  resonance: number;
  /**
   * `<Sprouts>ww-sapling</Sprouts>`: Second Growth, the Wildwood's team
   * bonus - the remake's own too. Left lying until its body goes, the unit
   * leaves this on its square, for its own side (see growth.ts). Null for a
   * unit without it.
   */
  sprouts: SproutSpec | null;
  /**
   * `<Regrowth>`: the HP every other unit of its side beside it gets back as
   * that side's turn ends (see growth.ts regrowthOf) - the Wildwood's
   * Sapling and Elder Oak. 0 for a unit without it.
   */
  regrowth: number;
  /**
   * `<DeployOnto>ww-sapling</DeployOnto>`: the type of its own side's unit it
   * can also be deployed onto, anywhere on the board, taking its place - the
   * Wildwood's Elder Oak, out of a Sapling. The type must be
   * `canBeDeployedTo`, which has the deploy stomp it. See the client's
   * deploy-targets.ts. Null for a unit without it.
   */
  deploysOntoType: string | null;
  /**
   * `<Glint>sc-glint</Glint>`: Glint, the Sunscour's team bonus - the
   * remake's own. An attack of the unit's that hurts a crystal, either
   * side's, leaves it with this buff, and it can aim at its own side's
   * crystals (see sands.ts). Null for a unit without it.
   */
  glint: BuffSpec | null;
  /**
   * `<Hatches>sc-wyrm</Hatches>`: what comes up through this unit as the
   * other side's turn ends, its own Power hitting whoever of theirs is
   * around it - the Sunscour's Buried Drum (see sands.ts hatch). Null for a
   * unit without it.
   */
  hatches: HatchSpec | null;
  /**
   * `<DeployNear range="3">sc-drummer</DeployNear>`: it can only be deployed
   * within `range` squares (Manhattan) of a standing unit of its side's of
   * that type - the Buried Drum, by the Drummer who plants it. See the
   * client's deploy-targets.ts. Null for a unit without it.
   */
  deploysNear: { typeName: string; range: number } | null;
}

export interface GameSettings {
  boardWidth: number;
  boardHeight: number;
  actionPointsPerTurn: number;
  /** Keyed by action type, e.g. actionCosts.Move, actionCosts.Attack. */
  actionCosts: Record<string, number>;
  knockoutDeathThreshold: number;
  /**
   * Premium/special-square bonus magnitudes from settings.xml's
   * `<premiumTile type="..."><amount>`, keyed by the type lowercased
   * ("power" 100, "defense" 20, "resist" 20, "speed" 2, ...). Power,
   * Defense and Resist squares add `amount * premiumBonus` to that stat
   * (see buffs.ts) - Defense/Resist being percentages already, that's the
   * tooltip's "+20%". Speed is +amount move range. VictoryDamageAdd/
   * Subtract add `amount * premiumBonus` to every hit on an enemy crystal
   * (see buffs.ts's crystalDamageBonus). Types with no gameplay hook here
   * (teleporter, crystalspikes, sendtrain) are still listed but unused.
   */
  premiumTileAmounts: Record<string, number>;
  /** `<useVictoryHealthPool>` (`0x5a0958`): a side's crystals are one shared health pool. The shipped file has it on, and so does the original when the tag is missing. */
  useVictoryHealthPool: boolean;
  /** `<initialUnitWeighting>` (`0x5a098c`): how many units are forced into each player's opening rack (deck.ts's dealOpeningRack). The shipped file has 3, and so does the original when the tag is missing (0x4a87f6). */
  initialUnitWeighting: number;
}

/** A grid coordinate - used for board tiles and as a lightweight (x,y) pair elsewhere. */
export interface GridPos {
  x: number;
  y: number;
}
