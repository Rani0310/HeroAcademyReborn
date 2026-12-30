import { test, afterEach } from "node:test";
import { equal, deepEqual, ok, rejects } from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  loadDatabase,
  loadBuffs,
  loadPowerups,
  loadUnitSounds,
  loadAuras,
  loadCivs,
  loadPremiumTileInfo,
  loadPuppetPaths,
  loadPuppetUpgrades,
  loadAnchorPoints,
  DEFAULT_ANCHOR_POINT,
  loadProjectiles,
  loadSettings,
  loadPuzzle,
  loadGameBoards,
  loadChallengeCategories,
  DEFAULT_REVIVE_MULTIPLIER,
} from "../data-loader.js";
import { mockFetch } from "./test-utils.js";

let restore: (() => void) | undefined;
afterEach(() => restore?.());

// --- database.xml: units + buffs ------------------------------------------

const DB = `<database>
  <entity name="knight">
    <Type>unit</Type><Class>melee</Class><Portrait>UI/Avatars/Knight_v1.jpg</Portrait>
    <LargePortrait>UI/HUM-RaceStats_Knight-hd.png</LargePortrait>
    <Hitpoints>240</Hitpoints><Defense>20</Defense><Resist>10</Resist><Power>200</Power>
    <MoveRange>3</MoveRange><MinRange>2</MinRange><MaxRange>2</MaxRange><AOERadius>1</AOERadius>
    <RoleBonus>1.5</RoleBonus><PremiumBonus>1.2</PremiumBonus><BigAttackMultiplierThreshold>1.6</BigAttackMultiplierThreshold><MaxCharge>3</MaxCharge><DeployCost>0</DeployCost><DamageType>magical</DamageType><ActionCost>2</ActionCost>
    <CanHeal bindingHeal="0.5" AllowFullHealthTarget="true" allowCrystalHealing="true" AttachHealProto="poison"/>
    <CanRevive hpMultiplier="0.25"/><HealRangeMultiplier>1.5</HealRangeMultiplier><DiesOnKnockOut/><SoulLeech/><Bloodrage></Bloodrage><APForStomp/><AutoKnockback/><ComboCapable/>
    <Puppet>Civ/Human/Knight/Knight</Puppet>
    <SelectSound>sound/Game_Select_Character.mp3</SelectSound>
    <PickUpSound>sound/Game_Pickup_CharacterTile_Generic.mp3</PickUpSound>
    <DeploySound>sound/Game_Place_CharacterTile.mp3</DeploySound>
    <AttackInfo knockback="1" rangedOnlyKnockback="" leechPercentage="0.5" radialKnockback="true"
                arcingKnockback="true" MagnetRange="2" Intercept="4" whirlwind=""
                AOEDamageConservation="0.25" ignoresBlockers="" pierceMultiplier="0.5"
                chainRadius="2" chainJumps="3" chainFalloff="0.6" chainHealOnly="" chainSplitCount="2"
                meleeDamageMultiplier="0.5" rangedDamageMultiplier="0.75"
                meleeAnim="AttackMelee" rangedAnim="AttackThrow"
                AOEOnlyAtRange="true" AOEReplaceWithBlockers="true"
                corpseExplosion="0.5" cutdownBonus="200" assaultBoost="1.25" AOEAttach="true" execute="" RepeatedAttackBonus="50" BackstabMultiplier="4"
                ChargeCost="2">
      <AttachProto>poison</AttachProto>
      <AttachProto>ghostbuff</AttachProto>
    </AttackInfo>
  </entity>

  <entity name="bare">
    <Puppet>   </Puppet>
  </entity>

  <entity name="healonly">
    <CanHeal AttachHealProto="ghostbuff"/>
  </entity>

  <entity name="upgraderlike">
    <CanHeal AttachHealProto="bareGear"/>
  </entity>

  <entity name="mediclike">
    <CanHeal AllowFullHealthLinkedTarget="false" LinkedFullHealthAttachProtoID="uberlike"/>
    <Ongoing Heal="true" Range="3" StopOnMove="false" DontStopOnLinkTarget="true" LinkArt="beam/back.png" LinkArt2=""/>
  </entity>
  <entity name="bareongoing"><Ongoing/></entity>
  <entity name="uberlike"><Type>buff</Type><BuffInfo><UnequipWithOngoingEnd/></BuffInfo></entity>

  <entity name="reviveonly">
    <CanRevive/>
  </entity>

  <entity name="chainonly">
    <AttackInfo chainJumps="2"/>
  </entity>

  <entity name="ninjalike">
    <KeepsPlayerInGame/>
    <AllyAbility>TeleportSwap
      <SwapWithAlly/>
      <RangeModifier>100</RangeModifier>
      <Cost>0</Cost>
      <RequiredTargetState>DeployedToGameBoard</RequiredTargetState>
    </AllyAbility>
  </entity>

  <entity name="bareability"><AllyAbility/><SelectableOnlyOnTileRack/></entity>

  <entity name="wraithlike">
    <Puppet>Civ/DarkElf/Wraith/DE-Wraith1<Upgrade>Civ/DarkElf/Wraith/DE-Wraith2</Upgrade>
      <Upgrade> </Upgrade><Upgrade>Civ/DarkElf/Wraith/DE-Wraith3</Upgrade>
    </Puppet>
    <DeployToEntityState>KnockedOut</DeployToEntityState>
  </entity>

  <entity name="bamboolike"><DeployInfo DisallowDeployZone="">GameBoard</DeployInfo><DeployToEntityState>KnockedOut</DeployToEntityState></entity>

  <entity name="phantomlike"><CanBeDeployedTo/></entity>

  <entity name="crystallike"><CantTeleportWith/><Inanimate/><VictoryUnit/><NotEquippable/><NotKnockbackable/><NotHealable/><IgnoresEquipClassRestrictions/><CanDualWield/><NotSelectable/></entity>

  <entity name="paladinlike">
    <BuffInfo Range="1">
      <Aura>Defiance</Aura>
      <Effect type="modifyStat" target="Defense" relativity="absolute">5</Effect>
    </BuffInfo>
  </entity>
  <entity name="spylike"><BuffInfo><Effect type="untargettableAtRangeIfAlive" /></BuffInfo></entity>

  <entity name="necrolike"><RaiseDead> archerlike </RaiseDead></entity>
  <entity name="monklike"><RaiseDead PreserveTargetType="true">wraithlike</RaiseDead></entity>
  <entity name="nameless"><RaiseDead>nosuchthing</RaiseDead></entity>

  <entity name="archerlike">
    <ProjectileInfo>
      <Art>Projectile_Arrow.png</Art>
      <MoveType>Arc</MoveType>
      <ArcHeight>10.0f</ArcHeight>
      <OrientType>Direction</OrientType>
      <Speed>450.0</Speed>
      <ImpactEffect>Effects/Impact01</ImpactEffect>
      <HideForBigAttack/>
    </ProjectileInfo>
  </entity>

  <entity name="rocketlike">
    <ProjectileInfo>
      <Puppet>Civ/Dwarf/Bazooka</Puppet>
      <MoveType>Weird</MoveType>
      <OrientType>Weird</OrientType>
      <Speed>300.0</Speed>
      <AccelerationRate>850.0f</AccelerationRate>
      <SpinSpeed>1.95</SpinSpeed>
    </ProjectileInfo>
  </entity>

  <entity name="bareprojectile">
    <ProjectileInfo>
      <Art>Blank.png</Art>
    </ProjectileInfo>
  </entity>

  <entity name="pyrolike">
    <ProjectileInfo>
      <Art>BlankTexture.png</Art>
      <MoveType>Direct</MoveType>
      <Speed>200.0</Speed>
      <LaunchArt>Civ/TF2/Effects/PyroImpact.Puppet</LaunchArt>
    </ProjectileInfo>
    <ProjectileInfoBig>
      <Puppet>Civ/TF2/Effects/PyroFireball</Puppet>
      <MoveType>Direct</MoveType>
      <Speed>200.0</Speed>
    </ProjectileInfoBig>
    <CanTargetStealthedUnits/>
  </entity>

  <entity name="chainlike">
    <ProjectileInfo>
      <Art>Projectile_LightningBlam.png</Art>
      <Art2>Projectile_LightningBlam2.png</Art2>
      <LaunchArt>Projectile_Lightning.png</LaunchArt>
      <LaunchArt2>Projectile_Lightning2.png</LaunchArt2>
      <MoveType>Chain</MoveType>
      <Speed>100.0</Speed>
    </ProjectileInfo>
  </entity>

  <entity name="poison">
    <Type>buff</Type>
    <BuffInfo>
      <Aura>Weaken</Aura>
      <ConsumeType>Triggered</ConsumeType>
      <Effect type="barrier">3</Effect>
      <Effect type="barrier">0</Effect>
      <Effect type="modifyStat" target="Power" relativity="absolute">-50</Effect>
      <Effect type="modifyStat" target="Defense" relativity="multiply">0.5</Effect>
      <Effect type="modifyStat" target="Resist" relativity="absolute">5</Effect>
      <Effect type="modifyStat" target="Power" relativity="multiply">not-a-number</Effect>
      <Effect type="modifyStat" target="Speed" relativity="absolute">1</Effect>
      <Effect type="modifyStat" target="Power" relativity="sideways">1</Effect>
      <Effect type="modifyStat" relativity="absolute">1</Effect>
      <Effect type="mystery">x</Effect>
    </BuffInfo>
  </entity>

  <entity name="plainbuff"><Type>buff</Type></entity>
  <entity name="buffNoConsume"><Type>buff</Type><BuffInfo><Aura>Shields</Aura></BuffInfo></entity>
  <entity name="b_pua"><Type>buff</Type><BuffInfo><ConsumeType>PowerUsingAction</ConsumeType></BuffInfo></entity>
  <entity name="b_dmg"><Type>buff</Type><BuffInfo><ConsumeType>Damaged</ConsumeType></BuffInfo></entity>
  <entity name="b_dmgp"><Type>buff</Type><BuffInfo><ConsumeType>DamagedPhysical</ConsumeType></BuffInfo></entity>
  <entity name="bloodrageBuff"><Type>buff</Type><BuffInfo><ConsumeType>PowerUsingAction</ConsumeType><ConsumesAllOthers/></BuffInfo></entity>
  <entity name="comboDebuff"><Type>buff</Type><BuffInfo><Effect type="Combo"/><ConsumeType>EndOfTurn</ConsumeType><OnePerCasterPerUnit/></BuffInfo><OverrideEquippableFlag/></entity>
  <entity name="armorlike"><Type>buff</Type><BuffInfo><Effect type="modifyStat" target="MaxHitpoints" relativity="multiply">1.1</Effect></BuffInfo></entity>
  <entity name="monklike"><Type>buff</Type><BuffInfo><Effect type="modifyStat" target="MaxHitpoints" relativity="multiply">0.75</Effect><OnePerCaster/></BuffInfo></entity>
  <entity name="shieldlike"><Type>buff</Type><BuffInfo><Effect type="barrier">1</Effect><ConsumeType>Triggered</ConsumeType><OnePerCaster/><DiesWithCaster/></BuffInfo></entity>
  <entity name="comboPotionlike"><Type>buff</Type><BuffInfo><Effect type="heal" target="Hitpoints" relativity="absolute">1000</Effect><Effect type="SuperCombo"/><ConsumeType>Attack</ConsumeType><Aura>ComboPotionAura</Aura></BuffInfo></entity>
  <entity name="spikelike"><Type>gear</Type><BuffInfo><Effect type="modifyStat" target="MaxHitpoints" relativity="multiply">1.1</Effect><Effect type="modifyStat" target="Spikes" relativity="absolute">33</Effect></BuffInfo></entity>
  <entity name="sandvichlike"><Type>buff</Type><BuffInfo><Effect type="modifyStat" target="MoveRange" relativity="absolute">2</Effect><Effect type="heal" target="Hitpoints" relativity="absolute">500</Effect><ConsumeType>Move</ConsumeType><Aura>SpeedLines</Aura></BuffInfo></entity>

  <entity name="weapon">
    <Type>gear</Type>
    <HelperIconInfo offsetX="-22.0" offsetY="2.0" scale="0.5"/>
    <DeployInfo relation="ally">Unit</DeployInfo>
    <EquipAnim>UpgradeWeapon</EquipAnim>
    <EquipCategory>weapon</EquipCategory>
    <DeploySound>sound/Game_Equip_Sword.mp3</DeploySound>
    <SelectSound>sound/Game_Select_Character.mp3</SelectSound>
    <PickUpSound>sound/Touch_Sword.mp3</PickUpSound>
    <BuffInfo>
      <Effect type="modifyStat" target="Power" relativity="multiply">1.5</Effect>
    </BuffInfo>
  </entity>

  <entity name="inferno">
    <Type>power</Type>
    <Power>350</Power><AOERadius>1</AOERadius><DamageType>Magic</DamageType>
    <DeployInfo>GameBoard</DeployInfo>
    <DeployEffect>Effects/FX-Inferno</DeployEffect>
    <AttackInfo knockback="2"><AttachProto>poison</AttachProto></AttackInfo>
    <Vaporize/>
  </entity>

  <entity name="dragonlike">
    <Type>power</Type>
    <Power>600</Power>
    <AttackInfo AOEDamageConservation="0.75"/>
    <AOERadius>0</AOERadius>
    <BonusRange XMin="-3" XMax="0" Y="0"/>
    <DeployInfo>GameBoard</DeployInfo>
    <AsymmetricTargeting/>
  </entity>

  <entity name="shatter">
    <Type>power</Type>
    <Class>Spell</Class>
    <DeployInfo victoryUnit="true" relation="enemy">Unit</DeployInfo>
    <AttackInfo AOEOnlyAgainstCrystals="true" DestroyInventoryClass="Gear: Armor"/>
  </entity>

  <entity name="harvestlike">
    <Type>power</Type>
    <Power>100</Power><AOERadius>1</AOERadius><DamageType>Magic</DamageType>
    <DeployInfo>GameBoard</DeployInfo>
    <TransferToAllies>1.0</TransferToAllies>
    <SoulLeech/>
    <CanRevive hpMultiplier="0.75"/>
  </entity>

  <entity name="siphonlike">
    <Type>power</Type>
    <DeployInfo>GameBoard</DeployInfo>
    <TransferToAllies>0.5</TransferToAllies>
  </entity>

  <entity name="potionlike">
    <Type>buff</Type>
    <DeployInfo damaged="" relation="ally">Unit</DeployInfo>
    <CanRevive hpMultiplier="0.1"/>
    <OverrideEquippableFlag/>
    <ReplaceEquip/>
    <BuffInfo>
      <Effect type="heal" target="Charge">1</Effect>
      <Effect type="heal" target="Hitpoints">1000</Effect>
      <ConsumeType>Use</ConsumeType>
    </BuffInfo>
  </entity>

  <entity name="respawnlike">
    <Type>power</Type>
    <DeployCost>0</DeployCost>
    <DeployInfo victoryUnit="false" dead="" relation="ally">Unit</DeployInfo>
    <CanRevive RespawnRevive="" hpMultiplier="1.0"/>
  </entity>

  <entity name="drink">
    <Type>buff</Type>
    <BuffInfo><Effect type="heal" target="Hitpoints">700</Effect></BuffInfo>
  </entity>

  <entity name="stackable">
    <Type>buff</Type>
    <DeployInfo allowDead="">Unit</DeployInfo>
    <MultiEquip/>
    <CanRevive/>
    <BuffInfo><Effect type="heal" target="Hitpoints">lots</Effect></BuffInfo>
  </entity>

  <entity name="bareGear"><Type>gear</Type></entity>
  <entity name="scroll"><Type>gear</Type><DeployInfo>DeployZone</DeployInfo></entity>
</database>`;

test("loadBuffs: parses buff and gear entities, skipping the rest, with per-field fallbacks", async () => {
  restore = mockFetch({ "db.xml": DB });
  const buffs = await loadBuffs("db.xml");

  ok(!buffs.has("knight")); // a unit skipped
  // Gear too: a heal can staple one on (the TF2 engineer's tf2-gun).
  deepEqual(buffs.get("bareGear"), {
    name: "bareGear",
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
  deepEqual(buffs.get("poison"), {
    name: "poison",
    aura: "Weaken",
    consume: "triggered",
    effects: [
      { kind: "barrier", value: 3 },
      { kind: "barrier", value: 0 },
      { kind: "modifyStat", stat: "power", mode: "add", value: -50 },
      { kind: "modifyStat", stat: "defense", mode: "multiply", value: 0.5 },
      { kind: "modifyStat", stat: "resist", mode: "add", value: 5 },
      // non-numeric text -> parseFloat NaN -> the `|| 0` fallback
      { kind: "modifyStat", stat: "power", mode: "multiply", value: 0 },
    ],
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
  // BuffInfo missing entirely
  deepEqual(buffs.get("plainbuff"), {
    name: "plainbuff",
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
  // BuffInfo present, no ConsumeType
  equal(buffs.get("buffNoConsume")!.consume, "never");
  // every ConsumeType mapping
  equal(buffs.get("b_pua")!.consume, "onPowerAction");
  equal(buffs.get("b_dmg")!.consume, "onDamaged");
  equal(buffs.get("b_dmgp")!.consume, "onDamagedPhysical");
  // <ConsumesAllOthers/> (only bloodrageBuff has it)
  equal(buffs.get("bloodrageBuff")!.consumesAllOthers, true);
  // The Shaolin's combo debuff: its Combo effect, gone at the turn's end,
  // one per caster per unit.
  const combo = buffs.get("comboDebuff")!;
  deepEqual(combo.effects, [{ kind: "combo" }]);
  equal(combo.consume, "endOfTurn");
  equal(combo.onePerCasterPerUnit, true);
  // The combo potion: its SuperCombo (the heal is the item's, not the
  // buff's), used up by its carrier's next attack.
  const potion = buffs.get("comboPotionlike")!;
  deepEqual(potion.effects, [{ kind: "superCombo" }]);
  equal(potion.consume, "onAttack");
  // The sandvich: +2 MoveRange, used up by its carrier's next move.
  const sandvich = buffs.get("sandvichlike")!;
  deepEqual(sandvich.effects, [
    { kind: "modifyStat", stat: "moveRange", mode: "add", value: 2 },
  ]);
  equal(sandvich.consume, "onMove");
  // The spike armor: its max HP, and Spikes 33.
  deepEqual(buffs.get("spikelike")!.effects, [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 1.1 },
    { kind: "modifyStat", stat: "spikes", mode: "add", value: 33 },
  ]);
  // <OnePerCaster/>: the Monk's debuff, and only where it's written.
  equal(buffs.get("monklike")!.onePerCaster, true);
  equal(buffs.get("comboDebuff")!.onePerCaster, false);
  // <DiesWithCaster/>: the engineer's shield, and only where it's written.
  equal(buffs.get("shieldlike")!.diesWithCaster, true);
  equal(buffs.get("monklike")!.diesWithCaster, false);
  // <OverrideEquippableFlag/>, outside the <BuffInfo>: the combo debuff can
  // go on a crystal, the Monk's can't.
  equal(buffs.get("comboDebuff")!.overrideEquippable, true);
  equal(buffs.get("monklike")!.overrideEquippable, false);
  // Gear's max HP: armor's MaxHitpoints x1.1.
  deepEqual(buffs.get("armorlike")!.effects, [
    { kind: "modifyStat", stat: "maxHitpoints", mode: "multiply", value: 1.1 },
  ]);
});

test("loadDatabase: an <Ongoing> heal - the TF2 medic's link - with what it leaves out starting as a type does, and what its link gives", async () => {
  restore = mockFetch({ "db.xml": DB });
  const buffs = await loadBuffs("db.xml");
  const db = await loadDatabase("db.xml", buffs);
  equal(buffs.get("uberlike")!.unequipWithOngoingEnd, true);
  deepEqual(db.get("mediclike")!.ongoing, {
    heal: true,
    range: 3,
    stopOnMove: false,
    stopOnAttack: true,
    stopOnDamage: true,
    dontStopOnLinkTarget: true,
    linkArt: "beam/back.png",
    linkArt2: null, // empty counts as left out
  });
  const heal = db.get("mediclike")!.heal!;
  ok(buffs.get("uberlike"));
  equal(heal.linkedFullHealthAttach, buffs.get("uberlike"));
  equal(heal.allowFullHealthLinkedTarget, false);
  deepEqual(db.get("bareongoing")!.ongoing, {
    heal: false,
    range: 0,
    stopOnMove: true,
    stopOnAttack: true,
    stopOnDamage: true,
    dontStopOnLinkTarget: false,
    linkArt: null,
    linkArt2: null,
  });
  equal(db.get("knight")!.ongoing, null);
});

test("loadDatabase: a <Bloodrage> unit gets nothing when there's no bloodrageBuff to give it", async () => {
  restore = mockFetch({ "db.xml": DB });
  const db = await loadDatabase("db.xml", new Map());
  equal(db.get("knight")!.bloodrage, null);
});

test("loadDatabase: a <BonusRange> box - XMin/XMax/YMin/YMax, then X and Y as -n..n over them - and the train hazard's AutoStomp/Vaporize", async () => {
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="TrainHazard"><BonusRange X="0" Y="2"/><AutoStomp/><Vaporize/></entity>
      <entity name="sniper"><BonusRange X="7"/></entity>
      <entity name="dragon"><BonusRange XMin="-3" XMax="0" Y="0"/></entity>
      <entity name="lopsided"><BonusRange XMin="1" XMax="4" YMin="-1" YMax="2" Y="3"/></entity>
      <entity name="plain"/>
    </database>`,
  });
  const db = await loadDatabase("db.xml", new Map());
  const box = (name: string) => db.get(name)!.bonusRange;

  deepEqual(box("TrainHazard"), { xMin: 0, xMax: 0, yMin: -2, yMax: 2 });
  deepEqual(box("sniper"), { xMin: -7, xMax: 7, yMin: 0, yMax: 0 });
  deepEqual(box("dragon"), { xMin: -3, xMax: 0, yMin: 0, yMax: 0 });
  // The short form wins over the long one it overlaps.
  deepEqual(box("lopsided"), { xMin: 1, xMax: 4, yMin: -3, yMax: 3 });
  deepEqual(box("plain"), { xMin: 0, xMax: 0, yMin: 0, yMax: 0 });
  equal(db.get("TrainHazard")!.autoStomp, true);
  equal(db.get("TrainHazard")!.vaporize, true);
  equal(db.get("plain")!.autoStomp, false);
  equal(db.get("plain")!.vaporize, false);
});

test("the Shardbound's own: <Resonance>, a reach that's raised or cut to a cap, and RangedSpikes", async () => {
  const effect = (target: string, relativity: string, value: number) =>
    `<Effect type="modifyStat" target="${target}" relativity="${relativity}">${value}</Effect>`;
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="gear"><Type>gear</Type><BuffInfo>
        ${effect("AttackRange", "absolute", 1)}
        ${effect("AttackRange", "decreaseTo", 1)}
        ${effect("RangedSpikes", "absolute", 50)}
        ${effect("RangedSpikes", "sideways", 50)}
        <Effect type="modifyStat" target="RangedSpikes">50</Effect>
      </BuffInfo></entity>
      <entity name="resonator"><Resonance strength="2"/></entity>
      <entity name="guard"><Resonance/></entity>
      <entity name="plain"/>
    </database>`,
  });
  const buffs = await loadBuffs("db.xml");
  // One bending its stat no way there is isn't kept.
  deepEqual(buffs.get("gear")!.effects, [
    { kind: "modifyStat", stat: "attackRange", mode: "add", value: 1 },
    { kind: "modifyStat", stat: "attackRange", mode: "decreaseTo", value: 1 },
    { kind: "modifyStat", stat: "rangedSpikes", mode: "add", value: 50 },
  ]);
  const db = await loadDatabase("db.xml", buffs);
  equal(db.get("resonator")!.resonance, 2);
  equal(db.get("guard")!.resonance, 1);
  equal(db.get("plain")!.resonance, 0);
});

test("the Wildwood's own: <Sprouts> on a unit, a buff and a power, <Regrowth> as a unit's and as a stat, <DeployOnto>, <OnlyType> and an aura's IncludesSelf", async () => {
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="hero"><Sprouts>sapling</Sprouts><BuffInfo Range="1" IncludesSelf="true"/></entity>
      <entity name="lost"><Sprouts>nosuchthing</Sprouts></entity>
      <entity name="oak"><DeployOnto>sapling</DeployOnto></entity>
      <entity name="fox"><AllyAbility><SwapWithAlly/><OnlyType>sapling</OnlyType></AllyAbility></entity>
      <entity name="sapling"><Hitpoints>300</Hitpoints><Regrowth>100</Regrowth></entity>
      <entity name="spores"><Type>buff</Type><BuffInfo><Sprouts>sapling</Sprouts></BuffInfo></entity>
      <entity name="cloak"><Type>gear</Type><BuffInfo>
        <Effect type="modifyStat" target="Regrowth" relativity="absolute">100</Effect>
      </BuffInfo></entity>
      <entity name="growth"><Type>power</Type><Sprouts>sapling</Sprouts></entity>
      <entity name="blast"><Type>power</Type></entity>
    </database>`,
  });
  const buffs = await loadBuffs("db.xml");
  const db = await loadDatabase("db.xml", buffs);
  const grown = { typeName: "sapling", stats: db.get("sapling")! };
  deepEqual(db.get("hero")!.sprouts, grown);
  equal(db.get("lost")!.sprouts, null, "no type of that name");
  equal(db.get("oak")!.sprouts, null);
  deepEqual(buffs.get("spores")!.sprouts, grown);
  equal(buffs.get("cloak")!.sprouts, null);
  deepEqual(buffs.get("cloak")!.effects, [
    { kind: "modifyStat", stat: "regrowth", mode: "add", value: 100 },
  ]);
  deepEqual([grown.stats.regrowth, db.get("hero")!.regrowth], [100, 0]);
  equal(db.get("oak")!.deploysOntoType, "sapling");
  equal(db.get("hero")!.deploysOntoType, null);
  equal(db.get("fox")!.allyAbility!.onlyType, "sapling");
  equal(db.get("hero")!.aura!.includesSelf, true);
  const powerups = await loadPowerups("db.xml", buffs);
  equal(powerups.get("growth")!.sprouts, "sapling");
  equal(powerups.get("blast")!.sprouts, null);
});

test("the Sunscour's own: <Glint>, <Hatches>, <DeployNear>, and a buff's <Commands/> and cloak", async () => {
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="hero"><Glint>glint</Glint></entity>
      <entity name="drum"><Hatches>wyrm</Hatches><DeployNear range="3">drummer</DeployNear></entity>
      <entity name="close"><DeployNear>drummer</DeployNear></entity>
      <entity name="wyrm"><Hitpoints>800</Hitpoints></entity>
      <entity name="lost"><Glint>nothing</Glint><Hatches>nothing</Hatches></entity>
      <entity name="glint"><Type>buff</Type><BuffInfo/></entity>
      <entity name="hold"><Type>buff</Type><BuffInfo><Commands/></BuffInfo></entity>
      <entity name="buried"><Type>buff</Type><BuffInfo><Effect type="untargettableAtRangeIfAlive"/></BuffInfo></entity>
    </database>`,
  });
  const buffs = await loadBuffs("db.xml");
  const db = await loadDatabase("db.xml", buffs);
  equal(db.get("hero")!.glint, buffs.get("glint"));
  equal(db.get("lost")!.glint, null);
  equal(db.get("drum")!.glint, null);
  deepEqual(db.get("drum")!.hatches, {
    typeName: "wyrm",
    stats: db.get("wyrm")!,
  });
  equal(db.get("lost")!.hatches, null);
  deepEqual(db.get("drum")!.deploysNear, { typeName: "drummer", range: 3 });
  deepEqual(db.get("close")!.deploysNear, { typeName: "drummer", range: 1 });
  equal(db.get("hero")!.deploysNear, null);
  deepEqual(
    ["glint", "hold", "buried"].map((name) => {
      const { commands, hides } = buffs.get(name)!;
      return [commands, hides];
    }),
    [
      [false, false],
      [true, false],
      [false, true],
    ],
  );
});

test("the TF2 sniper's crouch: <AutoAttach> gives its unit the buff itself, at its own turn's end only, and <UpgradesPuppet/> marks the buff that changes its look", async () => {
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="snipe"><Type>buff</Type><BuffInfo>
        <Effect type="modifyStat" target="UnmodifiedPower" relativity="absolute">250</Effect>
        <UpgradesPuppet/><ConsumeType>ActionOrMoveOrDamage</ConsumeType>
      </BuffInfo></entity>
      <entity name="plainbuff"><Type>buff</Type><BuffInfo/></entity>
      <entity name="spell"><Type>power</Type></entity>
      <entity name="sniper"><AutoAttach attachProto="snipe" endOfMyTurn="true" endOfOpponentTurn="false"/></entity>
      <entity name="theirs"><AutoAttach attachProto="snipe" endOfMyTurn="false" endOfOpponentTurn="true"/></entity>
      <entity name="lost"><AutoAttach attachProto="nothing" endOfMyTurn="true"/></entity>
      <entity name="plain"/>
    </database>`,
  });
  const buffs = await loadBuffs("db.xml");
  const snipe = buffs.get("snipe")!;
  deepEqual(snipe.effects, [
    { kind: "modifyStat", stat: "unmodifiedPower", mode: "add", value: 250 },
  ]);
  equal(snipe.consume, "onActionMoveOrDamage");

  const db = await loadDatabase("db.xml", buffs);
  equal(db.get("sniper")!.autoAttach, snipe);
  equal(db.get("theirs")!.autoAttach, null);
  equal(db.get("lost")!.autoAttach, null);
  equal(db.get("plain")!.autoAttach, null);

  const powerups = await loadPowerups("db.xml", buffs);
  equal(powerups.get("snipe")!.upgradesPuppet, true);
  equal(powerups.get("plainbuff")!.upgradesPuppet, false);
  equal(powerups.get("spell")!.upgradesPuppet, false);
});

test("loadDatabase: reads stats, resolves AttachProto buffs, applies fallbacks", async () => {
  restore = mockFetch({ "db.xml": DB });
  const buffs = await loadBuffs("db.xml");
  const db = await loadDatabase("db.xml", buffs);

  const knight = db.get("knight")!;
  equal(knight.type, "unit");
  equal(knight.cls, "melee");
  equal(knight.portrait, "UI/Avatars/Knight_v1.jpg");
  equal(knight.largePortrait, "UI/HUM-RaceStats_Knight-hd.png");
  equal(knight.hitpoints, 240);
  equal(knight.minRange, 2);
  equal(knight.premiumBonus, 1.2);
  equal(knight.bigAttackMultiplierThreshold, 1.6);
  equal(knight.maxCharge, 3);
  equal(knight.deployCost, 0);
  equal(knight.damageType, "magical");
  equal(knight.actionCost, 2);
  equal(knight.diesOnKnockOut, true);
  equal(knight.soulLeech, true);
  equal(knight.apForStomp, true);
  equal(knight.autoKnockback, true);
  equal(knight.comboCapable, true);
  // <Bloodrage> means the bloodrageBuff spec itself.
  equal(knight.bloodrage, buffs.get("bloodrageBuff"));
  deepEqual(knight.heal, {
    reviveFraction: 0.25,
    bindingHeal: 0.5,
    rangeMultiplier: 1.5,
    allowFullHealthTarget: true,
    allowCrystalHealing: true,
    attachOnHeal: [buffs.get("poison")],
    linkedFullHealthAttach: null,
    allowFullHealthLinkedTarget: true,
  });
  deepEqual(knight.attack, {
    knockback: 1,
    rangedOnlyKnockback: true, // the attribute's presence alone, value unread
    leechPct: 0.5,
    radialKnockback: true,
    arcingKnockback: true,
    magnetRange: 2,
    intercept: 4,
    whirlwind: true,
    aoeDamageConservation: 0.25,
    aoeUsesGridDistance: false, // attribute absent -> flag() false branch
    aoeFriendlyFire: false,
    ignoresBlockers: true, // the tag's presence alone, value unread
    pierceMultiplier: 0.5,
    aoeOnlyAgainstCrystals: false,
    aoeOnlyAtRange: true,
    aoeReplaceWithBlockers: true,
    corpseExplosion: 0.5,
    cutdownBonus: 200,
    assaultBoost: 1.25,
    aoeAttach: true,
    execute: true, // the attribute's presence alone, value unread
    repeatedAttackBonus: 50,
    backstabMultiplier: 4,
    chargeCost: 2,
    attachOnHit: [buffs.get("poison")], // "ghostbuff" is unknown -> dropped
    chain: { radius: 2, jumps: 3, falloff: 0.6, healOnly: true, splitCount: 2 },
    meleeDamageMultiplier: 0.5,
    rangedDamageMultiplier: 0.75,
    meleeAnim: "AttackMelee",
    rangedAnim: "AttackThrow",
  });

  // chainJumps set, radius/falloff absent -> their fallbacks
  // An AttackInfo that leaves them out: a splash at full strength, no
  // corpse explosion.
  equal(db.get("chainonly")!.attack.aoeDamageConservation, 1);
  equal(db.get("chainonly")!.attack.corpseExplosion, 0);
  equal(db.get("chainonly")!.attack.cutdownBonus, 0);
  equal(db.get("chainonly")!.attack.assaultBoost, 1);
  equal(db.get("chainonly")!.attack.aoeAttach, false);
  equal(db.get("chainonly")!.attack.execute, false);
  equal(db.get("chainonly")!.attack.chargeCost, 0);
  deepEqual(db.get("chainonly")!.attack.chain, {
    radius: 1,
    jumps: 2,
    falloff: 1,
    healOnly: false,
    splitCount: 1, // the AttackInfo constructor's
  });

  // Heal-only-by-flag fallbacks: a bare <CanHeal/> can't revive, has no
  // binding heal, a x1 range multiplier, and an unknown AttachHealProto
  // drops; a bare <CanRevive/> heals nothing but revives at full HP.
  deepEqual(db.get("healonly")!.heal, {
    reviveFraction: 0,
    bindingHeal: 0,
    rangeMultiplier: 1,
    allowFullHealthTarget: false,
    allowCrystalHealing: false,
    attachOnHeal: [],
    linkedFullHealthAttach: null,
    allowFullHealthLinkedTarget: true,
  });
  // One naming gear - the TF2 engineer's tf2-gun - resolves to it.
  const gear = buffs.get("bareGear");
  ok(gear);
  deepEqual(db.get("upgraderlike")!.heal!.attachOnHeal, [gear]);
  deepEqual(db.get("reviveonly")!.heal, {
    reviveFraction: 1,
    bindingHeal: 0,
    rangeMultiplier: 1,
    allowFullHealthTarget: false,
    allowCrystalHealing: false,
    attachOnHeal: [],
    linkedFullHealthAttach: null,
    allowFullHealthLinkedTarget: true,
  });

  // The ninja's TeleportSwap; a bare <AllyAbility/> neither swaps nor
  // reaches past MaxRange.
  deepEqual(db.get("ninjalike")!.allyAbility, {
    swapWithAlly: true,
    rangeModifier: 100,
    onlyType: null,
  });
  deepEqual(db.get("bareability")!.allyAbility, {
    swapWithAlly: false,
    rangeModifier: 0,
    onlyType: null,
  });
  // A hero keeps its player in the game; a crystal doesn't.
  equal(db.get("ninjalike")!.keepsPlayerInGame, true);
  equal(db.get("crystallike")!.keepsPlayerInGame, false);
  // A crystal can't be picked up at all; the bamboo-like one only in the
  // rack.
  equal(db.get("crystallike")!.notSelectable, true);
  equal(db.get("crystallike")!.selectableOnlyOnTileRack, false);
  equal(db.get("bareability")!.notSelectable, false);
  equal(db.get("bareability")!.selectableOnlyOnTileRack, true);
  const crystal = db.get("crystallike")!;
  equal(crystal.cantTeleportWith, true);
  equal(crystal.inanimate, true);
  equal(crystal.victoryUnit, true);
  equal(crystal.notEquippable, true);
  equal(crystal.notKnockbackable, true);
  equal(crystal.notHealable, true);
  equal(crystal.ignoresEquipClassRestrictions, true);
  equal(crystal.canDualWield, true);
  // A unit's own <BuffInfo> is its aura, reaching Range squares - 0 when
  // the attribute's left out.
  deepEqual(db.get("paladinlike")!.aura, {
    spec: {
      name: "paladinlike",
      aura: "Defiance",
      effects: [{ kind: "modifyStat", stat: "defense", mode: "add", value: 5 }],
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
    },
    range: 1,
    includesSelf: false,
  });
  equal(db.get("spylike")!.aura!.range, 0);
  // The cloak in a unit's own <BuffInfo>, and the pyro's tag to see past
  // it.
  equal(db.get("spylike")!.untargettableAtRangeIfAlive, true);
  equal(db.get("pyrolike")!.canTargetStealthedUnits, true);

  const bare = db.get("bare")!;
  equal(bare.type, "unit"); // <Type> missing -> fallback
  equal(bare.cls, ""); // <Class> missing -> fallback
  equal(bare.portrait, ""); // <Portrait> missing -> none
  equal(bare.largePortrait, ""); // <LargePortrait> missing -> none
  equal(bare.damageType, "physical"); // <DamageType> missing -> fallback
  equal(bare.minRange, 1); // childInt fallback
  equal(bare.premiumBonus, 1); // <PremiumBonus> missing -> x1
  equal(bare.bigAttackMultiplierThreshold, 2.5); // missing -> the constructor's 2.5
  equal(bare.maxCharge, 0); // missing -> the constructor's 0
  equal(bare.deployCost, 1); // missing -> the constructor's 1
  equal(bare.apForStomp, false);
  equal(bare.heal, null);
  equal(bare.allyAbility, null);
  equal(bare.cantTeleportWith, false);
  equal(bare.inanimate, false);
  equal(bare.victoryUnit, false);
  equal(bare.keepsPlayerInGame, false);
  equal(bare.notSelectable, false);
  equal(bare.selectableOnlyOnTileRack, false);
  equal(bare.notEquippable, false);
  equal(bare.notKnockbackable, false);
  equal(bare.notHealable, false);
  equal(bare.autoKnockback, false);
  equal(bare.comboCapable, false);
  equal(bare.aura, null);
  equal(bare.bloodrage, null);
  equal(bare.canDualWield, false);
  equal(bare.ignoresEquipClassRestrictions, false);
  equal(bare.soulLeech, false);
  equal(bare.raiseDead, null);
  // <RaiseDead> names a type, resolved once every entity is in - even one
  // further down the file; PreserveTargetType raises the body's own type
  // over any name; a name that isn't a type raises nothing.
  deepEqual(db.get("necrolike")!.raiseDead, {
    raises: { typeName: "archerlike", stats: db.get("archerlike") },
  });
  equal(db.get("necrolike")!.raiseDead!.raises!.stats, db.get("archerlike"));
  deepEqual(db.get("monklike")!.raiseDead, { raises: null });
  equal(db.get("nameless")!.raiseDead, null);
  equal(bare.deploysOntoBodies, false);
  equal(db.get("wraithlike")!.deploysOntoBodies, true);
  equal(bare.deploysOnBoard, false);
  equal(bare.canBeDeployedTo, false);
  equal(bare.untargettableAtRangeIfAlive, false);
  equal(bare.canTargetStealthedUnits, false);
  equal(db.get("phantomlike")!.canBeDeployedTo, true);
  equal(db.get("wraithlike")!.deploysOnBoard, false);
  equal(db.get("bamboolike")!.deploysOnBoard, true);
  equal(db.get("bamboolike")!.deploysOntoBodies, true);
  deepEqual(bare.attack, {
    knockback: 0,
    rangedOnlyKnockback: false,
    leechPct: 0,
    radialKnockback: false,
    arcingKnockback: false,
    magnetRange: 0,
    intercept: 0,
    whirlwind: false,
    aoeDamageConservation: 1, // the AttackInfo constructor's
    aoeUsesGridDistance: false,
    aoeFriendlyFire: false,
    ignoresBlockers: false,
    pierceMultiplier: 0, // likewise
    aoeOnlyAgainstCrystals: false,
    aoeOnlyAtRange: false,
    aoeReplaceWithBlockers: false,
    corpseExplosion: 0,
    cutdownBonus: 0,
    assaultBoost: 1, // the AttackInfo constructor's
    aoeAttach: false,
    execute: false,
    repeatedAttackBonus: 0,
    backstabMultiplier: 0,
    chargeCost: 0,
    attachOnHit: [],
    chain: null, // no AttackInfo -> chainJumps defaults 0 -> null
    meleeDamageMultiplier: 1,
    rangedDamageMultiplier: 1,
    meleeAnim: undefined,
    rangedAnim: undefined,
  });
});

test("loadPowerups: gear/buff/power entities reduced to deploy target + effect, units skipped", async () => {
  restore = mockFetch({ "db.xml": DB });
  const buffs = await loadBuffs("db.xml");
  const powerups = await loadPowerups("db.xml", buffs);

  ok(!powerups.has("knight")); // plain unit skipped

  const weapon = powerups.get("weapon")!;
  equal(weapon.deployTarget, "unit");
  equal(weapon.deployRelation, "ally");
  deepEqual(weapon.helperIcon, { offsetX: -22, offsetY: 2, scale: 0.5 });
  equal(weapon.equipAnim, "UpgradeWeapon");
  equal(weapon.equipCategory, "weapon");
  equal(weapon.deployEffect, null);
  equal(weapon.deploySound, "sound/Game_Equip_Sword.mp3");
  equal(weapon.selectSound, "sound/Game_Select_Character.mp3");
  equal(weapon.pickUpSound, "sound/Touch_Sword.mp3");
  equal(weapon.power, 0);
  deepEqual(weapon.buff?.effects, [
    { kind: "modifyStat", stat: "power", mode: "multiply", value: 1.5 },
  ]);
  // The very buff loadBuffs made of it, not a copy.
  equal(weapon.buff, buffs.get("weapon"));

  const inferno = powerups.get("inferno")!;
  equal(inferno.helperIcon, null);
  equal(inferno.deployTarget, "gameBoard");
  equal(inferno.deployRelation, null);
  equal(inferno.power, 350);
  equal(inferno.aoeRadius, 1);
  equal(inferno.damageType, "Magic");
  equal(inferno.deployEffect, "Effects/FX-Inferno");
  equal(inferno.deploySound, null); // no <DeploySound> in this fixture
  equal(inferno.buff, null); // a "power" has no BuffInfo of its own
  deepEqual(inferno.attack.attachOnHit, [buffs.get("poison")]);
  equal(inferno.attack.knockback, 2);
  deepEqual(inferno.bonusRange, { xMin: 0, xMax: 0, yMin: 0, yMax: 0 });

  // The dragon's line: the three squares before the one aimed at.
  const dragon = powerups.get("dragonlike")!;
  deepEqual(dragon.bonusRange, { xMin: -3, xMax: 0, yMin: 0, yMax: 0 });
  equal(dragon.attack.aoeDamageConservation, 0.75);
  // It comes from its caster's side; no other power does.
  equal(dragon.asymmetricTargeting, true);
  equal(powerups.get("harvestlike")!.asymmetricTargeting, false);

  const shatter = powerups.get("shatter")!;
  equal(shatter.kind, "power");
  equal(shatter.itemClass, "Spell");
  equal(shatter.deployTarget, "unit");
  equal(shatter.deployRelation, "enemy");
  equal(shatter.deployTargetState, "alive");
  equal(shatter.deployCrystals, true);
  equal(shatter.destroysGearClass, "Gear: Armor");
  equal(shatter.attack.aoeOnlyAgainstCrystals, true);

  // A power that shares what its blast took with the caster's side (Soul
  // Harvest): its SoulLeech raises max HP, its CanRevive revives. Without
  // CanRevive the original's own default multiplier, 0.2.
  deepEqual(powerups.get("harvestlike")!.transferToAllies, {
    fraction: 1,
    raisesMaxHp: true,
    reviveMultiplier: 0.75,
  });
  deepEqual(powerups.get("siphonlike")!.transferToAllies, {
    fraction: 0.5,
    raisesMaxHp: false,
    reviveMultiplier: DEFAULT_REVIVE_MULTIPLIER,
  });
  equal(DEFAULT_REVIVE_MULTIPLIER, 0.2);
  equal(inferno.transferToAllies, null);

  // The gear/buff conditions, and what a consumable restores.
  equal(weapon.kind, "gear");
  equal(weapon.heal, null);
  equal(weapon.consumedOnUse, false);
  equal(weapon.equipsOverExisting, false);
  equal(weapon.overrideEquippable, false);
  equal(inferno.destroysGearClass, null); // AttackInfo without the attribute
  equal(inferno.consumedOnUse, false); // no BuffInfo at all
  const potion = powerups.get("potionlike")!;
  equal(potion.kind, "buff");
  equal(potion.deployDamaged, true);
  equal(potion.deployCrystals, false);
  equal(potion.overrideEquippable, true);
  equal(potion.equipsOverExisting, true);
  equal(potion.consumedOnUse, true);
  deepEqual(potion.heal, { amount: 1000, reviveFraction: 0.1 });
  // The TF2 respawn token: free, and it respawns. A power without either
  // costs 1, and a CanRevive alone (Soul Harvest's) doesn't respawn.
  const respawn = powerups.get("respawnlike")!;
  deepEqual(
    [respawn.deployTargetState, respawn.deployCost, respawn.respawn],
    ["dead", 0, true],
  );
  deepEqual([inferno.deployCost, inferno.respawn], [1, false]);
  equal(powerups.get("harvestlike")!.respawn, false);
  // <Vaporize/>: the inferno's blast stomps the bodies in it; the dragon's doesn't.
  deepEqual(
    [inferno.vaporize, powerups.get("dragonlike")!.vaporize],
    [true, false],
  );
  const stackable = powerups.get("stackable")!;
  equal(stackable.deployTargetState, "any");
  equal(stackable.equipsOverExisting, true);
  deepEqual(stackable.heal, { amount: 0, reviveFraction: 1 });
  deepEqual(powerups.get("drink")!.heal, { amount: 700, reviveFraction: 0 });

  // <Type>buff</Type> entities are powerups too, not just gear/power.
  ok(powerups.has("poison"));

  // No <DeployInfo> at all -> defaults matching a plain unit tile's own
  // (deploy-zone-only) behavior, same as before <DeployInfo> was read.
  const bareGear = powerups.get("bareGear")!;
  equal(bareGear.deployTarget, "deployZone");
  equal(bareGear.deployRelation, null);
  equal(bareGear.deployTargetState, "alive");
  equal(bareGear.deployDamaged, false);
  equal(bareGear.deployCrystals, false);
  equal(bareGear.itemClass, "");
  equal(bareGear.equipAnim, null);
  equal(bareGear.equipCategory, null);
  equal(bareGear.selectSound, null);
  equal(bareGear.pickUpSound, null);
  deepEqual(bareGear.buff, {
    name: "bareGear",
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

  // <DeployInfo>DeployZone</DeployInfo> spelled out explicitly (as some
  // shipped gear does) reads the same as omitting the tag entirely.
  equal(powerups.get("scroll")!.deployTarget, "deployZone");
});

test("loadUnitSounds: reads plain units' own select/pickup/deploy sounds, skips non-units, defaults per-field fallbacks", async () => {
  restore = mockFetch({ "db.xml": DB });
  const sounds = await loadUnitSounds("db.xml");

  deepEqual(sounds.get("knight"), {
    selectSound: "sound/Game_Select_Character.mp3",
    pickUpSound: "sound/Game_Pickup_CharacterTile_Generic.mp3",
    deploySound: "sound/Game_Place_CharacterTile.mp3",
  });
  // <Type> missing -> defaults to "unit", same fallback loadDatabase uses.
  deepEqual(sounds.get("bare"), {
    selectSound: null,
    pickUpSound: null,
    deploySound: null,
  });
  // Non-unit types are skipped entirely - their sounds live on PowerupInfo.
  ok(!sounds.has("weapon"));
  ok(!sounds.has("inferno"));
  ok(!sounds.has("poison"));
});

// --- settings.xml -------------------------------------------------------

test("loadSettings: reads board + AP economy and the action-cost table", async () => {
  restore = mockFetch({
    "s.xml": `<settings>
      <boardWidth>11</boardWidth><boardHeight>7</boardHeight>
      <actionPointsPerTurn>6</actionPointsPerTurn>
      <knockoutDeathThreshold>2</knockoutDeathThreshold>
      <defaultActionCost type="move">1</defaultActionCost>
      <defaultActionCost type="spawn">3</defaultActionCost>
      <premiumTile type="Power"><amount>100</amount></premiumTile>
      <premiumTile type="Speed"><amount>2</amount></premiumTile>
      <useVictoryHealthPool>false</useVictoryHealthPool>
      <initialUnitWeighting>2</initialUnitWeighting>
    </settings>`,
  });
  deepEqual(await loadSettings("s.xml"), {
    boardWidth: 11,
    boardHeight: 7,
    actionPointsPerTurn: 6,
    actionCosts: { move: 1, spawn: 3 },
    knockoutDeathThreshold: 2,
    premiumTileAmounts: { power: 100, speed: 2 },
    useVictoryHealthPool: false,
    initialUnitWeighting: 2,
  });
});

test("loadSettings: falls back to defaults when the file is bare", async () => {
  restore = mockFetch({ "s.xml": "<settings/>" });
  deepEqual(await loadSettings("s.xml"), {
    boardWidth: 9,
    boardHeight: 5,
    actionPointsPerTurn: 5,
    actionCosts: {},
    knockoutDeathThreshold: 1,
    premiumTileAmounts: {},
    // The original's default for a missing tag (0x4a87e9).
    useVictoryHealthPool: true,
    // The original's default for a missing tag (0x4a87f6).
    initialUnitWeighting: 3,
  });
});

// --- settings.xml <Aura> table ---------------------------------------------

test("loadAuras: keyed by type, skips typeless rows, fills missing fields", async () => {
  restore = mockFetch({
    "s.xml": `<settings>
      <Aura type="Weaken"><Effect>Effects/Weaken01</Effect><ZOrder>-1</ZOrder><OffsetY>12</OffsetY></Aura>
      <Aura type="ComboDebuff"><MaxCount>5</MaxCount><Effect>Civ/Shaolin/Effects/ComboWisp</Effect></Aura>
      <Aura type="Shields"/>
      <Aura/>
    </settings>`,
  });
  const auras = await loadAuras("s.xml");
  equal(auras.size, 3);
  deepEqual(auras.get("Weaken"), {
    effect: "Effects/Weaken01",
    zOrder: -1,
    offsetY: 12,
    maxCount: 0,
  });
  equal(auras.get("ComboDebuff")!.maxCount, 5);
  deepEqual(auras.get("Shields"), {
    effect: "",
    zOrder: 0,
    offsetY: 0,
    maxCount: 0,
  });
});

test("loadPremiumTileInfo: type lowercased -> overlay + activation sound, skips incomplete rows", async () => {
  restore = mockFetch({
    "s.xml": `<settings>
      <premiumTile type="Power"><amount>100</amount><gridSlotOverlay>PremiumTile_Sword.png</gridSlotOverlay><activationSound>sound/Game_Land_Sword.mp3</activationSound></premiumTile>
      <premiumTile type="Resist"><gridSlotOverlay>PremiumTile_Resist.png</gridSlotOverlay></premiumTile>
      <premiumTile type="NoOverlay"><amount>1</amount></premiumTile>
      <premiumTile><gridSlotOverlay>PremiumTile_Orphan.png</gridSlotOverlay></premiumTile>
      <premiumTile type="SendTrain"><gridSlotOverlay>PremiumTile_TrainSwitch.png</gridSlotOverlay><puppet>Effects/Train/TrainSwitch01</puppet></premiumTile>
    </settings>`,
  });
  const info = await loadPremiumTileInfo("s.xml");
  equal(info.size, 3);
  deepEqual(info.get("power"), {
    overlay: "PremiumTile_Sword.png",
    activationSound: "sound/Game_Land_Sword.mp3",
    puppet: null,
  });
  // No <activationSound> on this one -> null, not skipped.
  deepEqual(info.get("resist"), {
    overlay: "PremiumTile_Resist.png",
    activationSound: null,
    puppet: null,
  });
  // The train's switch stands on its squares.
  deepEqual(info.get("sendtrain"), {
    overlay: "PremiumTile_TrainSwitch.png",
    activationSound: null,
    puppet: "Effects/Train/TrainSwitch01",
  });
});

// --- civs.xml --------------------------------------------------------------

test("loadCivs: per-faction info, its emblem and symbol, deck allocation, and an actionsPerTurn fallback", async () => {
  restore = mockFetch({
    "c.xml": `<civs>
      <civ name="humans" ID="0">
        <actionsPerTurn>5</actionsPerTurn>
        <largeEmblemImage>UI/Hum-Emblem-hd.png</largeEmblemImage>
        <emblemImage>UI/HUM-Symbol-hd.png</emblemImage>
        <tileAllocation>
          <tile name="knight">2</tile>
          <tile name="ninja">1</tile>
        </tileAllocation>
      </civ>
      <civ name="orcs" ID="1"/>
    </civs>`,
  });
  const civs = await loadCivs("c.xml");
  deepEqual(civs.get("humans"), {
    name: "humans",
    id: 0,
    actionsPerTurn: 5,
    emblem: "UI/Hum-Emblem-hd.png",
    symbol: "UI/HUM-Symbol-hd.png",
    deck: ["knight", "knight", "ninja"],
  });
  // No <tileAllocation> at all -> an empty deck, not a failure; no emblem
  // or symbol, none.
  deepEqual(civs.get("orcs"), {
    name: "orcs",
    id: 1,
    actionsPerTurn: 5,
    emblem: "",
    symbol: "",
    deck: [],
  });
});

// --- database.xml <Puppet> paths -----------------------------------------

test("loadPuppetPaths: only entities with non-empty <Puppet> own-text", async () => {
  restore = mockFetch({ "db.xml": DB });
  const paths = await loadPuppetPaths("db.xml");
  equal(paths.get("knight"), "Civ/Human/Knight/Knight");
  ok(!paths.has("bare")); // <Puppet> is whitespace-only
  ok(!paths.has("poison")); // no <Puppet> at all
  // The nested <Upgrade> paths aren't part of the base path.
  equal(paths.get("wraithlike"), "Civ/DarkElf/Wraith/DE-Wraith1");
});

test("loadPuppetUpgrades: each entity's <Upgrade> paths in tier order, blank ones dropped", async () => {
  restore = mockFetch({ "db.xml": DB });
  const upgrades = await loadPuppetUpgrades("db.xml");
  deepEqual(
    [...upgrades],
    [
      [
        "wraithlike",
        ["Civ/DarkElf/Wraith/DE-Wraith2", "Civ/DarkElf/Wraith/DE-Wraith3"],
      ],
    ],
  );
});

test("loadAnchorPoints: each entity's <AnchorPoint>, an attribute left out keeping the default", async () => {
  restore = mockFetch({
    "db.xml": `<database>
      <entity name="crystal"><AnchorPoint x="0.5" y="0.22"/></entity>
      <entity name="engineer"><AnchorPoint x="0.35" y="0.22"/></entity>
      <entity name="lopsided"><AnchorPoint y="0.3"/></entity>
      <entity name="unanchored"><Puppet>Civ/X</Puppet></entity>
    </database>`,
  });
  const anchors = await loadAnchorPoints("db.xml");
  deepEqual(
    [...anchors],
    [
      ["crystal", { x: 0.5, y: 0.22 }],
      ["engineer", { x: 0.35, y: 0.22 }],
      ["lopsided", { x: 0.5, y: 0.3 }],
    ],
  );
  // The original's EntityTypeInfo starts every type at the box's middle.
  deepEqual(DEFAULT_ANCHOR_POINT, { x: 0.5, y: 0.5 });
});

test("loadProjectiles: reads <ProjectileInfo>, skips entities without one, falls back on unknown move/orient types", async () => {
  restore = mockFetch({ "db.xml": DB });
  const projectiles = await loadProjectiles("db.xml");

  ok(!projectiles.has("knight")); // no <ProjectileInfo> at all

  deepEqual(projectiles.get("archerlike"), {
    art: "Projectile_Arrow.png",
    puppetPath: null,
    moveType: "arc",
    orient: "direction",
    speed: 450,
    accelerationRate: 0,
    arcHeight: 10, // "10.0f" -> parseFloat stops at the trailing "f"
    spinRevsPerSec: 0,
    impactEffect: "Effects/Impact01",
    art2: null,
    launchArt: null,
    launchArt2: null,
    hideForBigAttack: true,
    big: null,
  });

  deepEqual(projectiles.get("rocketlike"), {
    art: null,
    puppetPath: "Civ/Dwarf/Bazooka",
    moveType: "direct", // "Weird" is unrecognized -> default
    orient: "direction", // ditto
    speed: 300,
    accelerationRate: 850,
    arcHeight: 0,
    spinRevsPerSec: 1.95,
    impactEffect: null,
    art2: null,
    launchArt: null,
    launchArt2: null,
    hideForBigAttack: false,
    big: null,
  });

  // <MoveType>/<OrientType> missing entirely (not just unrecognized) -
  // same defaults as an unrecognized value.
  deepEqual(projectiles.get("bareprojectile"), {
    art: "Blank.png",
    puppetPath: null,
    moveType: "direct",
    orient: "direction",
    speed: 0,
    accelerationRate: 0,
    arcHeight: 0,
    spinRevsPerSec: 0,
    impactEffect: null,
    art2: null,
    launchArt: null,
    launchArt2: null,
    hideForBigAttack: false,
    big: null,
  });

  // A Chain one carries its burst/bolt frames in Art/Art2/LaunchArt/LaunchArt2.
  deepEqual(projectiles.get("chainlike"), {
    art: "Projectile_LightningBlam.png",
    puppetPath: null,
    moveType: "chain",
    orient: "direction",
    speed: 100,
    accelerationRate: 0,
    arcHeight: 0,
    spinRevsPerSec: 0,
    impactEffect: null,
    art2: "Projectile_LightningBlam2.png",
    launchArt: "Projectile_Lightning.png",
    launchArt2: "Projectile_Lightning2.png",
    hideForBigAttack: false,
    big: null,
  });
});

// --- puzzle / challenge XML --------------------------------------------

test("loadProjectiles: a <ProjectileInfoBig> rides along as the spec's big one", async () => {
  restore = mockFetch({ "db.xml": DB });
  const pyro = (await loadProjectiles("db.xml")).get("pyrolike")!;

  equal(pyro.art, "BlankTexture.png");
  equal(pyro.launchArt, "Civ/TF2/Effects/PyroImpact.Puppet");
  deepEqual(pyro.big, {
    art: null,
    puppetPath: "Civ/TF2/Effects/PyroFireball",
    moveType: "direct",
    orient: "direction",
    speed: 200,
    accelerationRate: 0,
    arcHeight: 0,
    spinRevsPerSec: 0,
    impactEffect: null,
    art2: null,
    launchArt: null,
    launchArt2: null,
    hideForBigAttack: false,
    big: null,
  });
});

test("loadPuzzle: board art, preplaced units, premium tiles, teams, and script", async () => {
  restore = mockFetch({
    "p.xml": `<puzzle>
      <includeTeam>humans</includeTeam>
      <includeTeam>orcs</includeTeam>
      <board>
        <Art gridOffsetX="-2.0" gridOffsetY="1.5">GameBoard02.pvr</Art>
        <preplace name="knight" x="4" y="0" player="1">
          <equip>armor</equip>
          <equip> weapon </equip>
          <equip></equip>
          <equip>resistHelm</equip>
        </preplace>
        <preplace name="witch" x="3" y="2" player="0" healthFraction="0.2" knockedOut="true" enraged="true"/>
        <preplace name="Crystal" x="0" y="2" player="0" victoryHealthPool="true"/>
        <premiumTiles><premiumTile type="Power" x="4" y="2"/><premiumTile type="SendTrain" x="1" y="3" linkTarget="3"/></premiumTiles>
        <deployZone>
          <tile x="3" y="1"/>
          <tile x="3" y="3"/>
          <tile x="6" y="2" player="1"/>
        </deployZone>
      </board>
      <tileAllocation randomize="false">
        <tile name="scroll">1</tile>
        <tile name="meat">2</tile>
        <tile name="weapon"></tile>
      </tileAllocation>
      <script>
        <onStart><showDialog closeTag="OK1">Challenge_Goal</showDialog></onStart>
        <onNamedTag tagName="OK1"><hideAllDialogs/></onNamedTag>
        <onNamedTag tagName="OK2"><victory/></onNamedTag>
        <section name="GoWin"><onKO protoName="Crystal"><victory/></onKO></section>
        <section name="GoLose"><defeat/></section>
        <ignoredElement/>
      </script>
    </puzzle>`,
  });

  const p = await loadPuzzle("p.xml");
  deepEqual(p.includeTeams, ["humans", "orcs"]);
  deepEqual(p.boardArt, {
    file: "GameBoard02",
    gridOffsetX: -2,
    gridOffsetY: 1.5,
  });
  deepEqual(p.preplace, [
    {
      name: "knight",
      x: 4,
      y: 0,
      player: 1,
      healthFraction: 1,
      knockedOut: false,
      enraged: false,
      victoryHealthPool: false,
      // In order, trimmed, the empty one left out.
      equip: ["armor", "weapon", "resistHelm"],
    },
    {
      name: "witch",
      x: 3,
      y: 2,
      player: 0,
      healthFraction: 0.2,
      knockedOut: true,
      enraged: true,
      victoryHealthPool: false,
      equip: [],
    },
    {
      name: "Crystal",
      x: 0,
      y: 2,
      player: 0,
      healthFraction: 1,
      knockedOut: false,
      enraged: false,
      victoryHealthPool: true,
      equip: [],
    },
  ]);
  // A SendTrain square's linkTarget comes along; no other square has one.
  deepEqual(p.premiumTiles, [
    { type: "Power", x: 4, y: 2 },
    { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
  ]);
  // parseHand: <tile> rows flattened in order, count > 1 expanded, missing
  // count treated as 1
  deepEqual(p.hand, ["scroll", "meat", "meat", "weapon"]);
  // deployZone: <tile x= y= player=/> rows in order, player defaulting to 0
  deepEqual(p.deployZone, [
    { x: 3, y: 1, player: 0 },
    { x: 3, y: 3, player: 0 },
    { x: 6, y: 2, player: 1 },
  ]);

  // parseScript / parseNodeList
  deepEqual(p.script.onStart, [
    {
      tag: "showDialog",
      attrs: { closeTag: "OK1" },
      text: "Challenge_Goal",
      body: [],
    },
  ]);
  equal(p.script.namedTagHandlers?.length, 2);
  deepEqual(p.script.sections?.GoWin, [
    {
      tag: "onKO",
      attrs: { protoName: "Crystal" },
      text: "",
      body: [{ tag: "victory", attrs: {}, text: "", body: [] }],
    },
  ]);
  ok(p.script.sections?.GoLose);
});

test("loadPuzzle: no <Art>, no <premiumTiles> wrapper, extension-less art path", async () => {
  restore = mockFetch({
    "p.xml": `<puzzle>
      <board>
        <Art>plainname</Art>
        <preplace name="knight" x="1" y="1" player="0"/>
        <premiumTile type="Def" x="0" y="0"/>
      </board>
      <script><onStart/></script>
    </puzzle>`,
  });
  const p = await loadPuzzle("p.xml");
  deepEqual(p.boardArt, { file: "plainname", gridOffsetX: 0, gridOffsetY: 0 });
  deepEqual(p.includeTeams, []);
  // premiumTile read directly off <board> when there's no <premiumTiles> wrapper
  deepEqual(p.premiumTiles, [{ type: "Def", x: 0, y: 0 }]);
  // no <tileAllocation> block -> empty hand
  deepEqual(p.hand, []);
  // no <deployZone> block -> empty deploy zone
  deepEqual(p.deployZone, []);
  deepEqual(p.script, { onStart: [] });
});

test("loadPuzzle: a board with no <Art> at all yields null boardArt", async () => {
  restore = mockFetch({
    "p.xml": `<puzzle><board><preplace name="k" x="0" y="0" player="0"/></board><script/></puzzle>`,
  });
  const p = await loadPuzzle("p.xml");
  equal(p.boardArt, null);
});

// --- gameboards.xml: the boards a match is played on ----------------------

test("loadGameBoards: every <board> in the file's order, each read as a puzzle's board is", async () => {
  restore = mockFetch({
    "gameboards.xml": `<gameboards>
      <board>
        <Art gridOffsetX="-3.0" gridOffsetY="1.0">GameBoard03.pvr</Art>
        <deployZone><tile x="0" y="1"/><tile x="0" y="3"/></deployZone>
        <premiumTiles>
          <premiumTile type="Power" x="2" y="3"/>
          <!-- <premiumTile type="Speed" x="3" y="0"/> -->
          <premiumTile type="SendTrain" x="1" y="3" linkTarget="3"/>
        </premiumTiles>
        <preplace name="MediumCrystal" x="2" y="0" player ="0" victoryHealthPool="true"/>
        <preplace name="MediumCrystal" x="6" y="4" player ="1" victoryHealthPool="true"/>
      </board>
      <board>
        <Art>DwarfGameBoard.pvr</Art>
      </board>
    </gameboards>`,
  });

  const crystal = {
    name: "MediumCrystal",
    healthFraction: 1,
    knockedOut: false,
    enraged: false,
    victoryHealthPool: true,
    equip: [],
  };
  deepEqual(await loadGameBoards("gameboards.xml"), [
    {
      boardArt: { file: "GameBoard03", gridOffsetX: -3, gridOffsetY: 1 },
      // The file lists the first player's zone only - GameController
      // mirrors it for the other side.
      deployZone: [
        { x: 0, y: 1, player: 0 },
        { x: 0, y: 3, player: 0 },
      ],
      // A commented-out square stays out.
      premiumTiles: [
        { type: "Power", x: 2, y: 3 },
        { type: "SendTrain", x: 1, y: 3, linkTarget: 3 },
      ],
      preplace: [
        { ...crystal, x: 2, y: 0, player: 0 },
        { ...crystal, x: 6, y: 4, player: 1 },
      ],
    },
    {
      boardArt: { file: "DwarfGameBoard", gridOffsetX: 0, gridOffsetY: 0 },
      deployZone: [],
      premiumTiles: [],
      preplace: [],
    },
  ]);
});

test("loadGameBoards: the shipped file's seven boards, each with both sides' crystals and a deploy zone", async () => {
  const file = "HeroAcademySteam/data/gameboards.xml";
  restore = mockFetch({
    [file]: readFileSync(
      decodeURIComponent(new URL(`../../../${file}`, import.meta.url).pathname),
      "utf8",
    ),
  });

  const boards = await loadGameBoards(file);
  deepEqual(
    boards.map((board) => board.boardArt?.file),
    [
      "GameBoard03",
      "GameBoard02",
      "GameBoard",
      "DwarfGameBoard",
      "OrcGameBoard",
      "GameBoard_TF2",
      "GameBoard_Shaolin",
    ],
  );
  for (const [index, board] of boards.entries()) {
    // Every unit on a match board is a crystal in its side's victory pool,
    // and both sides have the same number.
    const side = (player: number) =>
      board.preplace.filter((p) => p.player === player);
    ok(
      board.preplace.every((p) => /Crystal$/.test(p.name)),
      `board ${index}`,
    );
    ok(
      board.preplace.every((p) => p.victoryHealthPool),
      `board ${index}`,
    );
    ok(side(0).length > 0, `board ${index}`);
    equal(side(0).length, side(1).length, `board ${index}`);
    equal(board.deployZone.length, 2, `board ${index}`);
  }
  // The Dwarf board's Speed and VictoryDamageSubtract squares are
  // commented out in the file.
  deepEqual(
    boards[3]!.premiumTiles.map((tile) => tile.type),
    [
      "Power",
      "VictoryDamageAdd",
      "VictoryDamageAdd",
      "Teleporter",
      "Teleporter",
    ],
  );
});

// --- challengesCategories.xml: the challenge menu's divisions -------------

// Shaped like the iOS file the menu reads: plain packs, then the one that
// was sold separately. No run-together categories - that is the Steam copy.
const CATEGORIES = `<category name="Challenges">
  <category name="Meet the Council" icon="Textures/easyPuzzleIcon.png">
    <puzzle filename="challenge086"/>
    <puzzle filename="challenge081"/>
  </category>
  <category name="Empty Pack"/>
  <category name="Super Challenge Pack" SKU="HA_CHALLENGEPACK_1" inventoryID="CHALLENGEPACK_1">
    <puzzle filename="challenge524"/>
  </category>
</category>`;

const TUTORIALS = `<category name="Tutorials">
  <puzzle filename="puzzle001"/>
  <puzzle filename="puzzle002"/>
</category>`;

test("loadChallengeCategories: tutorials first, then each pack in file order", async () => {
  restore = mockFetch({ "cats.xml": CATEGORIES, "tut.xml": TUTORIALS });

  deepEqual(await loadChallengeCategories("cats.xml", "tut.xml"), [
    {
      id: "tutorials",
      name: "Tutorials",
      puzzleIds: ["puzzle001", "puzzle002"],
      bonus: false,
      tutorial: true,
    },
    {
      id: "meet-the-council",
      name: "Meet the Council",
      // the file's own ordering, not sorted by filename
      puzzleIds: ["challenge086", "challenge081"],
      bonus: false,
      tutorial: false,
    },
    {
      id: "empty-pack",
      name: "Empty Pack",
      puzzleIds: [],
      bonus: false,
      tutorial: false,
    },
    // a SKU is the only thing marking a pack as sold rather than shipped
    {
      id: "super-challenge-pack",
      name: "Super Challenge Pack",
      puzzleIds: ["challenge524"],
      bonus: true,
      tutorial: false,
    },
  ]);
});

test("loadChallengeCategories: throws naming the attribute a division is missing", async () => {
  restore = mockFetch({
    "cats.xml": `<category name="Challenges"><category/></category>`,
    "tut.xml": TUTORIALS,
  });
  await rejects(
    () => loadChallengeCategories("cats.xml", "tut.xml"),
    /<category> is missing required attribute "name"/,
  );
});
