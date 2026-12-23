# Unused assets in the shipped Hero Academy

This catalogues what the shipped game defines or ships but never uses: content cut before release, placeholders that were never removed, and files left over from development. `tf2-bombcart` was the first find of this kind. It is here for the record and as a starting point if any of it is ever brought back.

Swept on 2026-12-23 with [`re/scripts/unused_assets.py`](../scripts/unused_assets.py), then checked by hand. The appendix at the end, which lists every file, is generated. To refresh it after a data change:

```
python3 -I re/scripts/unused_assets.py                  # summary + sanity checks (exit 1 if they fail)
python3 -I re/scripts/unused_assets.py --update-report  # rewrite the appendix below
python3 -I re/scripts/unused_assets.py --json OUT       # everything, for further digging
```

## What "unused" means here

The script builds a graph of what names what. It covers every file in `HeroAcademySteam/data`, the Steam `html/` menus, the Steam `itactics/` string tables, and the iOS bundle `Payload/itactics.app`. It reads:

- **Data files:** database.xml entities, civs.xml teams, sound sets, puppets (`textureName`, `puppetName`, `<Anim name>`, tag `Filename`s), effect groups, boards, challenges, category files, settings, avatar and taunt packs, fonts, html, css and js, cfgs and plists.
- **Binaries:** every string in `HeroAcademy.exe` (packed and `re/HeroAcademy.unpacked.exe`), `libcocos2d.dll`, `libCocosDenshion.dll`, the iOS `itactics` binary and every `.nib`.

Code that builds names is counted too:

- path prefixes the code completes: `Civ/Shaolin/Effects/Combo0` + n;
- printf patterns;
- script concatenation: `'heroacademy://UI/LeaderboardsWinIcon_' + team + '.png'`;
- `_Color` tint masks loaded beside their texture;
- `-hd`/SD pairs;
- config files opened by bare name (`Game` → `Game.cfg`).

The game reaches anything it can get to from what it loads for certain: every team in civs.xml, every board, every challenge listed in a category file, Training, the packs, settings, the menu pages, and every name the binaries hold. Everything else is in this catalogue.

**Certainty.** A file listed here is named by nothing the game loads. For each one the script also searches every binary and data file for its bare name, even inside a longer string. For 658 of the 1,784 files the name occurs nowhere at all. For the rest, every hit was a same-named file in another folder (`Idle02` exists for many units), or an unused file naming another unused file. 20 files picked at random were re-checked by hand with full-path greps: none was used.

**Limits.**
- The Steam exe was not traced for every computed name, only for the ones it holds as strings. A name put together from pieces the sweep didn't recognise would look unused. Where that seems possible, the entry says so.
- The iOS copy on disk is partial. About 1,060 of its paths are symlinks into a `data/` folder, and many of the targets aren't present. So the iOS side is checked only for the files actually there.
- Files this project added are left out: `data/Extracted/`, the `sandbox-*` rigs, the `reborn*` challenges and the Discord button art.

## Summary

| What | Count | Size |
|---|---|---|
| Records (entities, sound sets) nothing uses | 16 | n/a |
| Files used only by those records | 10 | 0.1 MiB |
| Files named only by other unused files | 800 | 11.9 MiB |
| Files named only inside comments | 4 | 0.3 MiB |
| Files named by nothing at all | 970 | 21.9 MiB |
| **Unused files in all** | **1,784** | **34.2 MiB** |
| Attachments inside live puppets that never show | 82 | 34 textures |
| Anim types in puppets the exe never asks for | 54 uses, 8 types | n/a |
| String-table keys nothing reads (Steam / iOS) | 47 / 41 | n/a |

Not counted as assets: 71 runtime and packaging files (DLLs, CEF locales, `chrome.pak`, code signature, launch images), and 33 files of third-party SDK bundles (Quincy, Hockey, FBDialog).

## Notable finds

1. **TF2 Engineer buildings.** `tf2-Sentry` and `tf2-Dispenser` are full unit entities with stats and strings ("Deploy near any Crystal or Engineer…"). They use a `RemoteDeploy` deploy mode that the exe parses, but no team deals them. The Sentry has its own puppet, made of flat placeholder sprites animated with `Civ/Dwarf/TEMP` clips.
2. **`tf2-bombcart`.** A 100-power, radius-10, knockback-2 magic spell, wearing the Orc Warhorn's puppet and sounds.
3. **A second TF2 team, "tf2b".** The live team is `tf2a`. A "B" emblem (`UI/TF2b-Emblem`), its symbol, and a TF2 board without the train tracks (`GameBoard_TF2b`) ship unused.
4. **The Shaolin's first puppet set, `Civ/JiangHu`.** 761 files, 11 MiB: five complete `JH_*` puppets with their own textures and anims, plus five `REF*` reference sheets. The live Shaolin puppets (`Chn-*`) only kept the `JiangHu_` sound names.
5. **A cut Windblade debuff.** `swordGirlDebuff` cuts a target's attack range to 1. The engine still has its aura and the Steam achievement ID `WINDBLADE_REDUCE_RANGE`, but nothing attaches it. A patch note left in the iOS bundle (`Notes`) says: "her innate ability now is just her split-chain attack". The achievement `POISONER_REDUCE_MOVEMENT` likewise names a Poisoner effect that the same note says was replaced.
6. **Cut gear and units.** `tf2-hat` (+10% HP, +20 resist, "Increases coolness by 50%"). `blastPlate` "Reflective Armor", whose string says "(no longer in use)". `spider`, a 1200 HP fighter whose puppet line `Civ/ProtoMonster/Spider/Spider` is commented out. `charge` "Charge Up".
7. **Three early buffs** with their own icons: `redirectBuff`, `physicalEvasionBuff` (smoke bomb) and `rangeBuff` (aim assist).
8. **Two premium squares no board places.** `CrystalSpikes`, and `VictoryDamageSubtract` (the heal square), which shows up only in a commented-out line of board 3.
9. **An old scoring mode.** settings.xml still has `<scoring>` points, `scoreTile` and `scoreToWin`, and the art ships: `PremiumTile_Points`, `PremiumTile_ScoreMultiplier`, `PremiumTile_ControlPoint`(`Color`), `Avatar_ScoreShield`.
10. **Two challenges in no category:** `challenge00B` and `challenge101` (TF2 vs Dark Elves).
11. **Unused buttons and modes:** `UI_PassPlayButton` (pass and play) and `UI_TrainButton`, with pressed states.
12. **Old art kept beside the new:** flat gear icons (`Sword`, `Shield`, `Potion`, `Scroll`), the original crystals (`Crystal-Med01`, `Crystal-Sm01` and their bases and shards), and the original Crystal puppet. There are also flat per-class TF2 sprites (`TF2_*_Blu/Red`), apparently placeholders from before the TF2 puppets were made.
13. **Developer leftovers in the iOS bundle:**
    - `Notes` (the patch note above);
    - `TurnProcessor.cfg` and `.dev`: RabbitMQ settings for the turn server, `localhost` / `i-dev-rabbitmq01`;
    - `itacticsfree-Info.plist`, for an unreleased "itactics free" build with its own Facebook URL scheme;
    - `tempTextPackDir/`: 271 TexturePacker input files;
    - `foo.sh` (a header-moving script);
    - the OAuthConsumer library's `README` and `OATestServer.rb`;
    - Windows `Localized_win32.cfg` files in `ja.lproj` and `ru.lproj`.
14. **Steam developer leftovers:**
    - `Game_linux.cfg`: a Linux config in a Windows-only release;
    - `AvatarPacks.xml.bak`, the only file still naming the `_v2`/`_v3` avatar portraits;
    - `es.lproj/test.strings`;
    - `MainWindow.xib`;
    - Mac and Windows junk: `.DS_Store`, `Thumbs.db`, `.com.apple.timemachine.supported`;
    - iPhone and App Store icons, including `512_AppStore_Icon dev.png`;
    - `fakeCustomize.png` / `fakeTeamDE.png`, mock-ups in the Steam menus.

## 1. Records nothing uses

These are definitions inside a data file that nothing deals, spawns, attaches or plays. Line numbers are in `HeroAcademySteam/data/database.xml` unless noted. "Engine support" says whether the binaries know the tags these records rely on, which hints at how much work a revival would take.

### tf2-bombcart (power), line 1610

```xml
<entity name="tf2-bombcart">
   <Type>power</Type> <Class>Spell</Class>
   <Puppet>Civ/Orcs/Gear/Warhorn</Puppet>
   <Power>100</Power> <AOERadius>10</AOERadius> <AttackInfo knockback="2"/>
   <DamageType>Magic</DamageType> <DeployInfo>GameBoard</DeployInfo>
   <!--DeployEffect>Effects/FX-Inferno</DeployEffect-->
   <DeploySound>sound/ORC_Horn_Deploy.mp3</DeploySound>
   <PickUpSound>sound/ORC_Horn_Pickup.mp3</PickUpSound>
</entity>
```

A whole-board blast (radius 10 covers the 9x5 board) that knocks back 2, using placeholder Orc art and sound. It has no portrait and no strings. The Inferno deploy effect is commented out. Engine support: everything it uses is the same as `typhoon` and `inferno`.

### tf2-Sentry and tf2-Dispenser (units, class Structure), lines 1718 and 1694

- **Sentry:** 2000 HP, MoveRange 0, MaxRange 3, Power 200, physical damage. It is `NotHealable`, `NotKnockbackable`, `CantTeleportWith`, `NotEquippable` and `Inanimate`, and deploys with `<DeployInfo relation="ally" TEMP_TF2_structureRemoteDeploy="">RemoteDeploy</DeployInfo>`.
- **Dispenser:** the same frame, but MaxRange 1, Magic damage, `<AttackInfo ChargeCost="1"/>`, and `<CanHeal AttachHealProto="tf2-gun" AllowFullHealthTarget="true"/>`. It heals allies and equips them with the TF2 ammo upgrade.
- **Strings:** both are written: "Sentry Turret", "Deploy near any Crystal or Engineer. Use it to attack enemies."; "Dispenser", "…Use it to heal allies and equip them…".
- **Portraits:** both borrow the Barbed Crystal's.
- **Engine support:** both binaries hold `RemoteDeploy`, `Structure`, `ChargeCost`, `AttachHealProto` and `AllowFullHealthTarget`. The `TEMP_TF2_…` attribute is in neither, so it is only a note to self.
- **Art:**
  - The Sentry puppet `Civ/TF2/Sentry/TF2-Sentry.Puppet` uses the flat sprites `Civ/TF2/TF2_Sentry_Blu/Red` and the 14 generic clips in `Civ/Dwarf/TEMP/`. That makes it the only user of that folder.
  - The Dispenser puppet is **live**: the Engineer's upgrade spawns `Civ/TF2/Dispenser/FX-Dispenser01`. Only the unit entity is unused.
- **Remake:** `tf2-Sentry` appears only in one rules test (winner.test.ts).

### tf2-hat (gear, trinket), line 1569

Uses the Helmet puppet and helm portrait. Effects: MaxHitpoints ×1.1 and Resist +20, equipped with `UpgradeTrinket`. Strings: "Hat", "Increases coolness by 50%." Its sibling `tf2-gun` is live: the Engineer attaches it.

### blastPlate "Reflective Armor" (gear), line 1146

Uses the Orc SpikeArmor puppet and the Dark Elf Soulstone portrait. Effects: MaxHitpoints ×1.1 and `RangedSpikes` 50, with `EquipCategory` `blastarmor`. Its own ShortHelp reads "(no longer in use)". Engine support: `RangedSpikes` is parsed. `Civ/Orcs/Gear/BlastArmor.Puppet` ships, but nothing points to it.

### spider (unit, Fighter), line 574

1200 HP, Defense 30, Power 200, knockback 1, move 2, range 1. Its puppet line `<!--Puppet>Civ/ProtoMonster/Spider/Spider</Puppet-->` is commented out, and no `ProtoMonster` folder ships. It uses generic tile sounds. Strings: "Spider", "Armored spider who soaks up damage."

### charge "Charge Up" (buff), line 300

`<Effect type="heal" target="Charge">1</Effect>`, consumed on use, with art `Charge.png`, which doesn't ship. String: "Grants 1 charge to an ally." It pairs with the Dispenser's `ChargeCost`: a charge economy for structures.

### swordGirlDebuff (buff), line 2005

```xml
<Effect type="modifyStat" target="AttackRange" relativity="decreaseTo">1</Effect>
<Aura>SwordGirlDebuff</Aura> <ConsumeType>Action</ConsumeType> <ReplaceEquip/>
```

`monkDebuff` and `poisonerDebuff` are attached by their units (`<AttachProto>`), but `sh-sword` attaches nothing. The settings aura `SwordGirlDebuff` and its visuals stay live in the engine. The patch note in the iOS bundle explains why: "Windblade: her innate ability now is just her split-chain attack", and "Poisoner now debuffs Defense and Resist… instead of movement". The Steam achievement IDs `WINDBLADE_REDUCE_RANGE` and `POISONER_REDUCE_MOVEMENT` still name the old effects. Whether they can still be earned wasn't traced.

### redirectBuff, physicalEvasionBuff, rangeBuff (buffs), lines 320 / 328 / 336

Three early buffs, each with its own icon at the top of the data folder:

- `redirect` 1.0, consumed when damaged (`Redirect.png`);
- `physicalEvasion` 1.0, triggered (`SmokeBomb.png`);
- `rangeIncrease` +2, consumed on action (`AimAssist.png`).

Engine support: the exe parses all three effect types. The remake's rules note that `rangeIncrease` appears only on this unused buff.

### arrow (projectile), line 316, and impactPhysical (effect), line 600

`arrow` is a bare projectile whose art is `Inferno.png`. Archers use `<ProjectileInfo>` instead. `impactPhysical` wraps `Effects/Impact01`, which the impact effect groups use directly. Both are early scaffolding.

### Sound sets Test2, Test3, Barbed_Crystal (`sound/SoundSets.xml` lines 67, 72, 103)

`Test2` and `Test3` replay the character-select sound at test volumes and pitches. `Barbed_Crystal` would play `Crystal_Barbed_Damage_1/2.mp3`, but the Barbed Crystal's puppet plays other sounds.

### Not records, but defined and never used

- **Premium squares** in settings.xml:
  - `CrystalSpikes` (amount 50, using the Speed square's art) is on no board.
  - `VictoryDamageSubtract` (-200, `PremiumTile_Heal.png`) is only in a comment on gameboards.xml board 3, next to two commented-out `Speed` squares. The Shaolin board and challenge123 do place `Speed`.
  - The remake's rules handle both.
- **Points scoring:** `<scoring>` (deploy 1, damage 2, knockout 3, … `scoreTile` 6) and `<scoreToWin>0</scoreToWin>` look like a points victory. With `scoreToWin` at 0 and `useVictoryHealthPool` on, crystals decide the game instead. The score-square art ships unused (section 3).
- **Commented-out settings:** `<restrictedTargeting/>` and `<rangedAttackBlocking/>` (`rangedAttackBlockingVersion2` replaced the latter). Game.cfg keeps `//ForceGameBoard=6`.
- **Challenges:** `challenge00B` (one deploy square, one Power square) and `challenge101` (TF2 vs Dark Elves) are in neither category file. `puzzleX` is listed only in Steam's `tutorialsCategories.xml`, so it is live there (it is the only user of `fireball`).

## 2. Files used only by unused records

There are 10, all listed in the appendix:

- the three early buff icons;
- the Sentry puppet;
- `Crystal_Barbed_Damage_1/2.mp3`;
- `Orc_Sword_Select.mp3`, the pick-up sound of `blastPlate` only.

## 3. Orphan files, by family

The appendix has every file. Here they are grouped by what they are.

### The JiangHu puppets (`Civ/JiangHu/`, 761 files, 11 MiB)

JiangHu (江湖) was the Shaolin team's working name. Each of Monk, Poisoner, Shadow, Sword and Taoist has a full `JH_*.Puppet` with its own anims (Atk, AtkBig, Cheer, Damaged, Morph, Select, Zzz…) and textures. There is also a small (162x147) `REF<unit>-hd.png` reference image for each unit, and a duplicated `Taoist/Textures/Textures/` folder. Nothing outside the folder names any of it. The live `Civ/Shaolin/*/Chn-*.Puppet` files use their own textures and only reuse the `sound/JiangHu_*` effects. Four `JiangHu_` sounds are named by nothing at all: `JiangHu_Ghost_Move`, `JiangHu_PowerUp_Sword`, `JiangHu_SwordGirl_Spawn` and `JiangHu_release_to_move`. `JiangHu_SwordGirl_Attack` is named only by `JH_Sword`.

### Placeholder animation sets

- `Civ/TEMP/`: 14 generic clips (Atk, AtkBig, Damaged, Deploy, Idle, IdleActive, IdleWeak, KO, KOIdle, Move, PickedUp, Revived, Select, Taunt), named by nothing.
- `Civ/Dwarf/TEMP/`: the same set plus `Ongoing01`, used only by the unused Sentry puppet. Its `Taunt01` is named by nothing.

### Unit animations no puppet maps (69 files)

- **An older movement and attack set:** WalkUp/WalkDown, AtkUp/AtkDown, Run01, Walk02, IdleCombat01, Atk02/03, Hit02. This is on Fighter, Cleric and Wizard, plus AtkDown on the Heretic.
- **Spare cheers and taunts:** Cheer01–03 and Attention, on most Council, Dark Elf, Tribe and TF2 units. Taunt02/03 and Bored01 on the TF2 Demo, Medic and Sniper. The exe has `Taunt2` and `Taunt3` types, so these would play if the puppets mapped them.
- **Other clips:**
  - `KnockedOutIdle01` on Cleric, Fighter, Ninja and Wizard, beside the KO idle clips the puppets do map.
  - Wizard `Death01`.
  - Ninja `AtkThrowDouble01` / `AtkUpgradeDouble01`.
  - Warrior `Ability01`, Chieftain `AbilityBig01`.
  - Spy `Deploy01`, `IdleActive01`, `IdleWeak01`, `Move01`: the cloak variants replaced them.
  - Heavy and Medic `UpgradeArmor01`, Sniper `AtkBig01`.
  - Heretic `tmp.PuppetAnim`.
- **Unused puppets:**
  - `DE-Wraith.Puppet`, the pre-upgrade single Wraith. The game uses `DE-Wraith1`–`4`, and only this one names `DE-Wraith_Death.mp3` and `Civ_DarkElf_Attack_Blade_1.mp3`.
  - `Civ/Human/Crystal/Crystal.Puppet`, the original crystal.
  - `Gear/DW-Potion.Puppet`, a Dwarf potion. The Dwarves' live item is beer.
  - `Civ/Orcs/Gear/BlastArmor.Puppet`.

### Effects nothing plays (141 files)

- **Status overlays:** BeAtk, BeDef, BeHot, BePoi, UpDef, UpHot and Morph (anims plus HD-only texture frame runs), and `AtkMeleeBig01` with its 6 frames. They look like buff and debuff indicators from before the aura system.
- **Angled Impaler blasts:** `PiercingAtkBig` at D27, D45, D63, D90 and U27, U45, U63, U90. The live attack has no angled variants.
- **Unused one-offs:**
  - `Barrier01` with `Bubbleshield_01`;
  - `Chest01` (Open, Close and IdleOpen clips; the exe uses only `Chest01.png`);
  - `TeleportActivate01.puppet` (lower-case extension) with `TeleportBeam01` and `Teleport_Beam`;
  - `BazookaImpact01`;
  - `ClericHeal01` / `HereticHeal01` and their effect groups;
  - `FX-CorpseStomp01`, `FX-DrillCrystal01`, `ArmorDebuffFade/Idle01`;
  - `DefeatedTextEnglish01` / `VictoryTextEnglish01`: baked English banners that the `…Programmatic` ones replaced;
  - `Effects/Test.EffectGroup`, named only in a comment.
- **Shaolin:**
  - `ComboWisp02`–`05`, numbered variants of the wisp puppet. Nothing names them: settings.xml names only `ComboWisp`, and the remake repeats that one.
  - `ComboKO`, `DebuffMove` / `DebuffFadeMove` (the old movement debuff), `MoveDebuff_Arrow.png`.
- **TF2:**
  - `TrainArm01` with the crossing-arm art, `TF2_TrainCrossingArmColor` and `TF2_TrainSwitchColor`;
  - `FX-DemoExplosion01`, `FX-PyroImpact`, `KritzkriegActivate`, plus `TF2-RaceStats_Kritzkrieg` in UI: a Kritzkrieg medigun was planned;
  - `DemoBackBlastSmoke`, `MedicImpact`;
  - `Minigum_Impact1–4` (sic), `TF2CorpseStomp_RedRays`.
- **Loose textures:** `RayStar`, `RayStreak`, `Rings`, `Splatter`, `WhiteSlash_04`, `GearUp_Smoke01/02`, `MonkFX_Shockwave01/03`, `SoulLeechFX_Health`, `SoulLeechFX_ImpactShockwave`.

### TF2 flat sprites

`Civ/TF2/TF2_<Class>_Blu/Red` exist for all nine classes plus SpyCloak, Dispenser and Sentry. Only the unused Sentry puppet names any of them. They look like the placeholders the classes used before their puppets existed, and `TF2-Soldier_RocketLauncher` and `TF2-Spy_TorsoBottom` are similar strays. One caveat: no TF2 sprite sheet ships, so the sweep couldn't rule out a built name for rack tiles. Nothing in either binary suggests one.

### Old art at the top of the data folder (139 files)

- **Gear and crystals:** flat icons `Sword`, `Shield`, `Potion`, `Scroll` (with `_Color` masks); `Crystal-Med01`, `Crystal-Sm01` and their `_Base`, `_Color` and `Crystal_Blue/RedShard`.
- **Board UI:**
  - arrows `AttackArrow`, `HealArrow`, `MovementArrow`;
  - `MovementGridYellow`, `AllyReticle01_InsideRing`;
  - `HP_Background`, `HP_Gray`;
  - `Replay_Aura`, `Replay_Pause`;
  - `RematchButton01` (+ pressed), `ChestBanner`, `NewChatsBadge`;
  - help tooltips `HelpTooltip_AttackRangeIndicator`, `_MoveRangeIndicator`, `_EquipSword`, `_Resist`, `_Shield`, `_Sword`.
- **Projectiles:** `ArrowProjectile`, `FireballProjectile`, `ShurikenProjectile`, `Shadow_Projectile`, `Projectile_LightningBlam2`, `BigRangedAttack06`, `NecroFX_DeathboltBig`, `Inferno_DE`.
- **Smoke:** `NinjaSmoke_Puff01–04`, `DeploySmoke_Poof`.
- **Score mode:** `PremiumTile_Points`, `PremiumTile_ScoreMultiplier`, `PremiumTile_ControlPoint(Color)`.
- **Menu buttons:** `UI_PassPlayButton`, `UI_TrainButton`, `UI_FacebookButton_Pressed`, `UI_TwitterButton_Pressed`, `UI_NewsButtonOverlay`.
- **Other:** `GameBoard_TF2b` (no tracks), the `SmallMessage` font (`.fnt` + page), `Shadow.png` (units use `Shadow01`), and the iOS icon set.

### UI art (103 files)

- **Games list and social:** `GamesList-ChatBadge`, `-InviteBadge`, `-SearchBadge`, `Button-GamesList-Glow`, `ChatBubbleBlue`, `SocialAvatarBackground`, `SocialConnect_Pressed`.
- **News:** `NewsIcon_Dwarf`, `_News`, `_Tips`, `_UpdateNotes`.
- **Store:** `SocketGold-Empty/Filled`, `PuzzlePack_Image`, `PuzzleBarPaid_Pressed`, and `UI_BuyTeam`(`_Pressed`), shipped with a doubled `-hd-hd` suffix.
- **Teams:** `TF2b-Emblem` / `TF2b-Symbol` (find 3), `Orc-RaceStats_Bloodrage`, `TF2-RaceStats_Kritzkrieg`, `Dwf-Ale`, `Dwf-Shatter_Tile`.
- **Screens:** `TeamSelect` (+ accept highlight), `WelcomeLetter`, the `WelcomePage_*` title bars and buttons, `TutorialScreen_BG`, `IconColorScreen`, `TooltipIcon_Health`, `DownArrow`, `RematchButton-Dn`.
- **Strays:** a copy of `CreditsPortraits_Wally` in `UI/` (the credits page uses `Credits/`).
- **Avatars:**
  - board-help avatars `Avatar_TileRack`, `_ScoreShield`, `_CrystalDebuff`, `_TrainTracks`, `_Training`, `_1stGame`, `_CreateGame`, `_ORC-Bloodrage`;
  - the earlier portraits `Knight_v2`, `Cleric_v2`, `Necro_v2`, `Phantom_v3`, `Priestess_v3`, `VoidMonk_v3` (with colour masks), named only by `AvatarPacks.xml.bak`.

### Sounds (45 files)

- **Generic early sounds:** `Unit_Attack`, `Unit_Damage`, `Unit_Death`, `Generic_Equip`.
- **Early per-team attacks:** `Civ_Cleric_Attack`, `Civ_DarkElf_Attack_Blade_2`, `_Bow_1`, `_Spell_2/3`, `Civ_Human_Ninja_AttackBig`, `DE-VoidMonk_Attack`, `ORC_Chieftain_BigAttack`, `Orc_Thorn_Fire`.
- **Dwarves:** `DWF_Annihilator_MegaAttack` (Annihilator was the Bazooka's earlier name; its texture folder is still `Civ/Dwarf/Annihilator`), `DWF_Grenadier_Attack_Throw_01`, `DWF_Gunner_Attack_Rifle_01`, `DWF_Paladin_Heal`, `DWF_Item_Beer_LP`, `DWF_Item_Beer_Use`.
- **Ninja smoke variants:** `Civ_Ninja_Deploy_SmokeBomb`, `_Option` (the exe plays `_Vanish` and `_Option2`).
- **Board and menu sounds:**
  - `Game_Crystal_Shields_Up/Down`, `Game_Rollover_Attack_Point`, `Game_CheckBox_Click`;
  - `UI_Game_Deploy_Tile`, `UI_Game_Gain_Point`, `UI_Game_Item_Spin`, `UI_Game_PlaceUnit_GameBoard`, `UI_Game_PlaceUnit_TileTrack`, `UI_Game_Turn_Over`, `UI_Game_Chest_Tap_bk`;
  - `UI_Front_End_Add_Game`, `UI_Front_End_RefreshGame`.
- **`YourMove.caf`:** probably the push-notification sound, which the server names, not the client. Unverified.

### Steam menu leftovers (`html/`, 104 files, 8.2 MiB)

- Images in `html/UI/` that no page, stylesheet or script names: chat backgrounds and bubbles, GamesList bars and glows, Loading screens, MenuNav buttons for Email, FB and Challenges, MoTD backgrounds, NewsPage art, scrollbars, `PremiumAvatar_Frame`, `TeamsPage_*Symbol`, and `UI_CancelButton`.
- Early Windows `.bmp` exports: team symbols including `RandomSymbol` (a random-team pick), and `CouncilSymbol_Small - Copy.bmp`.
- In `html/` itself: `fakeCustomize.png`, `fakeTeamDE.png`, `MainMenuScreen_Steam.png`, `TeamSelectBackground.png`, `loading.png`, `ha_steam.css`, and the About/Credits css.
- Three jQuery files appear only in commented-out `<script>` tags.

### Development leftovers

- **Steam:** `Game_linux.cfg`, `AvatarPacks.xml.bak`, `itactics/es.lproj/test.strings`, `itactics/en.lproj/MainWindow.xib`, `Civ/Human/Archer/Textures/Thumbs.db`, `.DS_Store` ×5, `Civ/.com.apple.timemachine.supported`, `512_AppStore_Icon dev.png` and the iPhone, iPad and Spotlight icons.
- **iOS:** `Notes`, `TurnProcessor.cfg(.dev)`, `itacticsfree-Info.plist`, `foo.sh`, the OAuthConsumer `README`, `LICENSE.txt` and `OATestServer.rb`, `data/tempTextPackDir/` (Shaolin TexturePacker inputs, superseded by `sheet_Shaolin`), and `GamesListTableViewCell.nib`, the one nib no class loads.

## 4. Inside live puppets

### Attachments that never show (82)

These are defined in a live puppet, but no Part, Replacement or OverrideAttachment tag uses them:

- **Wraith:** `DE-Wraith1`–`4` each carry three face textures that are never shown (EyesBigAngry, EyesInjured, EyesWink).
- **Expressions:**
  - Fighter: EyesAngry, EyesShout01, HeadGrin, HeadSmile01, HeadSmirk01;
  - Grenadier: EyesHurt, EyesSad, EyesSurprised;
  - Impaler HeadBigSmile01; Necro LShoulderUpgrade01;
  - AxeThrower EyesSad and RArmSpike; Warrior (bloodrage) HeadHappy and EyesHappy;
  - Monk EyesHappy, Shadow EyesHurt, Sword EyesHurt;
  - Demo and Engie sad and hurt faces, Pyro `TF2-Pyro_Head`, Sniper EyesDead, Soldier HeadSad, Spy EyesHurt.
- **Other parts:**
  - `Crystal-LgDmg01` / `03` damage states on all three crystal sizes (only 02 is used);
  - `Combo03`'s Combo_Slash4/5;
  - `AxCharge01`'s BigRangedAttack01;
  - Victory01's shockwave and VictoryChallenge01's star.

The exe has none of these names, so it can't swap them in by code. That leaves 34 textures that only these hidden attachments would show.

### Anim types the exe never asks for

The exe's anim-type table (ids 0–51, see the TF2 audit notes) has no entry for these types, so their clips never play:

| Type | Where |
|---|---|
| `Empower` | 11 puppets (all Council, Heretic, both Chieftains, …) |
| `Attention` | 33 puppets |
| `KnockBackResist` | Fighter |
| `Activate` | TrainArm01 |
| `Open`, `Close`, `IdleOpen` | Chest01 (the exe holds `Open`/`Close` strings, but Chest01 itself is unused) |
| `death` (lower case) | ComboWisp and ComboWisp02–05 |

## 5. Strings nothing reads

The keys of the unused records are all present, and both platforms carry them:

- `Entity_spider_*`, `Entity_blastPlate_*`, `Entity_charge_*`, `Entity_tf2-hat_*`, `Entity_tf2-Dispenser_*`, `Entity_tf2-Sentry_*`.
- No strings exist for `tf2-bombcart` or the three early buffs.

Beyond those, 29 keys in the Steam table and 23 in the iOS one have no reader in any binary, data file or menu script. They are mostly from cut flows:

- **Tutorial lines:** `Tutorial_3_09A` / `09B` and `Tutorial_6_07A`. The puzzles use the unsuffixed keys.
- **Tutorial defeat and user flow:** `Tutorial_GenericDefeat` (+ `_PC`), `User_Flow_Play_PC`, `User_Flow_Challenges_PC`. The iOS binary reads the non-`_PC` ones.
- **Account flow:** "Create Hero Academy Account", "Use Existing Hero Academy Account", "Log in!", "Reset Password", "Please enter your Hero Academy email address to continue.", "Please confirm your email address is correct:", "Type a Username...".
- **Matchmaking cancel flow, Steam table only:** "Stop looking for an opponent?", "Cancel Game", "Keep Waiting", "Canceling", "Too late to cancel: an opponent has already joined!", and "%@ is fighting on too many fronts!…". The iOS table doesn't have them.
- **Other UI:**
  - "Second player received a Bonus Action";
  - "Invite!", "CREATE GAME", "%s's Turn";
  - "More detailed information";
  - the App Store blurb "Heroes have gathered from all over the world…".

The Leaderboard, Compact Layout and Avatar Color keys look unread, but the Steam menus' scripts build them by concatenation, so they count as used.

## 6. Platform-only files

The iOS files that aren't in the Steam data are almost all iOS plumbing: 40 nibs, launch images, `Icon*.png`, Info.plists, `PkgInfo` and the signature. Beyond that, iOS has:

- sprite sheets for Council, Dark Elves, Dwarves and Shaolin. Steam ships only the Orc sheet, plus the loose textures the sheets pack;
- `TurnProcessor.cfg(.dev)`;
- the leftovers in section 3.

Steam alone ships `html/` (the CEF menus) and `Game_linux.cfg`. The iOS copy on disk is partial (see Limits), so a full diff the other way isn't possible.

## Appendix: every unused file

Grouped by tier and then by folder, with an SD/-hd pair on one line. "Named by" gives the unused record or file that is the only thing naming it. Big folders are folded.

<!-- BEGIN GENERATED APPENDIX -->

<!-- Generated by re/scripts/unused_assets.py --md; do not edit by hand. -->

### Used only by unused records (10 files, 0.1 MiB)

**Steam `(top level)`: 6 files, 68 KiB**

- `AimAssist.png` (+ -hd) - named by `rangeBuff`
- `Redirect.png` (+ -hd) - named by `redirectBuff`
- `SmokeBomb.png` (+ -hd) - named by `physicalEvasionBuff`

**Steam `Civ/TF2/Sentry`: 1 file, 8 KiB**

- `TF2-Sentry.Puppet` - named by `tf2-Sentry`

**Steam `sound`: 3 files, 68 KiB**

- `Crystal_Barbed_Damage_1.mp3` - named by `Barbed_Crystal`
- `Crystal_Barbed_Damage_2.mp3` - named by `Barbed_Crystal`
- `Orc_Sword_Select.mp3` - named by `blastPlate`

### Named only by other unused files (800 files, 11.9 MiB)

**Steam `(top level)`: 10 files, 183 KiB**

- `Bubbleshield_01.png` (+ -hd) - named by `Effects/Barrier01.Puppet`
- `Crystal-Med01_Color.png` (+ -hd) - named by `Crystal-Med01-hd.png`, `Crystal-Med01.png`
- `Crystal-Sm01_Color.png` (+ -hd) - named by `Crystal-Sm01-hd.png`, `Crystal-Sm01.png`
- `Scroll_Color.png` (+ -hd) - named by `Scroll-hd.png`, `Scroll.png`
- `SmallMessage.png` (+ -hd) - named by `SmallMessage-hd.fnt`, `SmallMessage.fnt`

<details><summary>Steam <code>Civ/Dwarf/TEMP</code>: 14 files, 33 KiB</summary>

- `Atk01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `AtkBig01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Damaged01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Deploy01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `IdleActive01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `KO01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `KOIdle01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Move01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Ongoing01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `PickedUp01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `Select01.PuppetAnim` - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`

</details>

**Steam `Civ/Human/Crystal`: 1 file, 0 KiB**

- `Idle.PuppetAnim` - named by `Civ/Human/Crystal/Crystal.Puppet`

<details><summary>Steam <code>Civ/JiangHu/Monk</code>: 29 files, 1094 KiB</summary>

- `Atk01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `AtkBig01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Cheer01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Damaged01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `DamagedMagic01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `DamagedMagicBig01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `DamagedUpgrade01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Defeated01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Defeated02.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Defeated03.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Defeated04.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Defeated05.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Deploy01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `IdleActive01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `KO01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `KOIdle01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Move01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `PickedUp01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Select01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Taunt01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `TauntReaction01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `UpgradeArmor01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `UpgradeScroll01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `UpgradeTrinket01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `UpgradeWeapon01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Zzz01.PuppetAnim` - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Monk/Textures</code>: 78 files, 416 KiB</summary>

- `Chn-Monk_EyesBasic.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_EyesDead.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_EyesHurt.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_EyesMad.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_EyesSmile.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_EyesWince01.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Eyesfrown.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HeadBase.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HeadGrimace01.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HeadTaunt01.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HeadWince01.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Headcheer.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Headdead.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Headhurt.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Headmad.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Headshout.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherBody.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherBody_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_HigherBody-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_HigherBody.png`
- `Chn-Monk_HigherLArm.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherLHand.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherRHand.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherYaobu.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_HigherYaobu_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_HigherYaobu-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_HigherYaobu.png`
- `Chn-Monk_LArm.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_LHand.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_LLeg.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_RHand.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_RHand_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_RHand-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_RHand.png`
- `Chn-Monk_RHand_up.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_RHand_up_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_RHand_up-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_RHand_up.png`
- `Chn-Monk_RLeg.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_Weapoon.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_WeapoonWood.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_body.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_body_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_body-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_body.png`
- `Chn-Monk_haircard.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_nianzhu.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_yaobu.png` (+ -hd) - named by `Civ/JiangHu/Monk/JH_Monk.Puppet`
- `Chn-Monk_yaobu_color.png` (+ -hd) - named by `Civ/JiangHu/Monk/Textures/Chn-Monk_yaobu-hd.png`, `Civ/JiangHu/Monk/Textures/Chn-Monk_yaobu.png`

</details>

<details><summary>Steam <code>Civ/JiangHu/Poisoner</code>: 39 files, 2244 KiB</summary>

- `AtkMelee01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `AtkMeleeBig01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Atkrange01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `AtkrangeBig01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Attention01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `BeAtk01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `BeDef01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `BeHot01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `BePoi01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Bored01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Cheer01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Cheer02.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Death01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Defeated01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Defeated02.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Defeated03.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Defeated04.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Drag01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Hit01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `HitMagic01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `HitMagicBig01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `HitUpgrade01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `IdleDeath01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `IdleSelected01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Move01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Select01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Taunt01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Taunt02.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Taunt03.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `TauntReaction01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `UpPoi01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `UpgradeArmor01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `UpgradeScroll01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `UpgradeTriket01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `UpgradeWeapon01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Zzz01.PuppetAnim` - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Poisoner/Textures</code>: 111 files, 469 KiB</summary>

- `Chn-Poisone_shadow.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_Aftponytail01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesAngry01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesBasic01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesCheer01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesDead01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesInjured01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesSleep01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesSmile01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesTaught01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_EyesWince01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_Foreponytail01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadAngry01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadBase01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadCheer01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadFrown01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadInjured01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadShout01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadSmile01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadTaught01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HeadWince01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherHead01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherLArm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherLArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherLArm01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherLArm01.png`
- `Chn-Poisoner_HigherLForearm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherRArm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherRArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherRArm01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherRArm01.png`
- `Chn-Poisoner_HigherRForearm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherTorsoBottom01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherTorsoBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherTorsoBottom01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherTorsoBottom01.png`
- `Chn-Poisoner_HigherTorsoTop01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_HigherTorsoTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherTorsoTop01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_HigherTorsoTop01.png`
- `Chn-Poisoner_HigherVeil01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LArm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LArm01_color.png` - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_LArm01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_LArm01.png`
- `Chn-Poisoner_LForearm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LHigherWeapon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LHigherWeaponRibbon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LHigherWeaponRibbon02.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LLeg01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_LWeapon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_Midponytail01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_PoisonBottles01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RArm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_RArm01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_RArm01.png`
- `Chn-Poisoner_RForearm01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RHigherWeapon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RHigherWeaponRibbon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RHigherWeaponRibbon02.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RLeg01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_RWeapon01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_TorsoBottom01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_TorsoBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_TorsoBottom01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_TorsoBottom01.png`
- `Chn-Poisoner_TorsoTop01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`
- `Chn-Poisoner_TorsoTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_TorsoTop01-hd.png`, `Civ/JiangHu/Poisoner/Textures/Chn-Poisoner_TorsoTop01.png`
- `Chn-Poisoner_Veil01.png` (+ -hd) - named by `Civ/JiangHu/Poisoner/JH_Poisoner.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Shadow</code>: 32 files, 1617 KiB</summary>

- `Atk01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Attention01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Bored01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Cheer01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Cheer02.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Death01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Defeated01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Defeated02.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Defeated03.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Defeated04.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Drag01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Hit01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `HitMagic01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `HitMagicBig01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `HitUpgrade01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `IdleDeath01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `IdleSelected01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Morph01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Move01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Select01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Taunt01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Taunt02.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Taunt03.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `TauntReaction01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `UpgradeArmor01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `UpgradeScroll01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `UpgradeTriket01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `UpgradeWeapon01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Zzz01.PuppetAnim` - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Shadow/Textures</code>: 65 files, 287 KiB</summary>

- `Chn-Poisoner_LShoulder01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Poisoner_RShoulder01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_EyesBasic01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_EyesDead01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_EyesFrown01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_EyesInjured01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_Hat01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HatAccessory01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HeadBase01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherHat01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherLForearm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherLForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherLForearm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherLForearm01.png`
- `Chn-Shadow_HigherRForearm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherRForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherRForearm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherRForearm01.png`
- `Chn-Shadow_HigherTorsoBottom01.png` (-hd only) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherTorsoBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherTorsoBottom01-hd.png`
- `Chn-Shadow_HigherTorsoTop01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_HigherTorsoTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherTorsoTop01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_HigherTorsoTop01.png`
- `Chn-Shadow_LArm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_LArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_LArm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_LArm01.png`
- `Chn-Shadow_LForearm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_LForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_LForearm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_LForearm01.png`
- `Chn-Shadow_Necklace01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_RArm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_RArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_RArm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_RArm01.png`
- `Chn-Shadow_RForearm01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_RForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_RForearm01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_RForearm01.png`
- `Chn-Shadow_Spell01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_TorsoBottom01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_TorsoBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_TorsoBottom01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_TorsoBottom01.png`
- `Chn-Shadow_TorsoTop01.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`
- `Chn-Shadow_TorsoTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Shadow/Textures/Chn-Shadow_TorsoTop01-hd.png`, `Civ/JiangHu/Shadow/Textures/Chn-Shadow_TorsoTop01.png`
- `Chn-Shadow_shadow.png` (+ -hd) - named by `Civ/JiangHu/Shadow/JH_Shadow.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Sword</code>: 39 files, 1310 KiB</summary>

- `AtkMelee01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `AtkMeleeBig01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Atkrange01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `AtkrangeBig01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Attention01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `BeAtk01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `BeDef01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `BeHot01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `BePoi01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Bored01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Cheer01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Cheer02.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Death01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Defeated01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Defeated02.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Defeated03.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Defeated04.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Drag01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Hit01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `HitMagic01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `HitMagicBig01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `HitUpgrade01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `IdleActive01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `IdleDeath01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Move01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Select01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Taunt01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Taunt02.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Taunt03.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `TauntReaction01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `UpAtk01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `UpgradeArmor01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `UpgradeScroll01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `UpgradeTrinket01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `UpgradeWeapon01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Zzz01.PuppetAnim` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Sword/Textures</code>: 99 files, 200 KiB</summary>

- `Chn-Sword_DSkirt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_DSkirt01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_DSkirt01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_DSkirt01.png`
- `Chn-Sword_EyesAngry01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesBase01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesClose01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesDead01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesFrown01.png` (-hd only) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesInjured01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesSmile01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesTauntBeaten01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_EyesWince01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadBeaten01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadInjuerd01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadShout01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadSmile01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadTaunt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HeadWince01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherDSkirt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherDSkirt01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherDSkirt01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherDSkirt01.png`
- `Chn-Sword_HigherLArm01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherLArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherLArm01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherLArm01.png`
- `Chn-Sword_HigherLHand.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherLHand_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherLHand-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherLHand.png`
- `Chn-Sword_HigherMSkirt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherMSkirt01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherMSkirt01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherMSkirt01.png`
- `Chn-Sword_HigherRArm01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherRArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherRArm01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_HigherRArm01.png`
- `Chn-Sword_HigherRHand01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_HigherWeapon01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_Higherbody01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_Higherbody01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_Higherbody01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_Higherbody01.png`
- `Chn-Sword_LArm01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_LArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_LArm01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_LArm01.png`
- `Chn-Sword_LHand01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_LHand01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_LHand01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_LHand01.png`
- `Chn-Sword_LLeg01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_MSkirt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_MSkirt01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_MSkirt01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_MSkirt01.png`
- `Chn-Sword_RArm01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_RArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_RArm01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_RArm01.png`
- `Chn-Sword_RHand01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_RHand01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_RHand01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_RHand01.png`
- `Chn-Sword_RLeg01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_Shadow01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_Weapon01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_belt01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_body01.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_body01_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_body01-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_body01.png`
- `Chn-Sword_helmet.png` (+ -hd) - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`
- `Chn-Sword_helmet_color.png` (+ -hd) - named by `Civ/JiangHu/Sword/Textures/Chn-Sword_helmet-hd.png`, `Civ/JiangHu/Sword/Textures/Chn-Sword_helmet.png`

</details>

<details><summary>Steam <code>Civ/JiangHu/Taoist</code>: 37 files, 2258 KiB</summary>

- `Atk01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `AtkBig01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Attention01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `BeAtk01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `BeDef01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `BeHot01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `BePoi01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Bored01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Cheer01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Cheer02.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Death01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Defeated01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Defeated02.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Defeated03.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Defeated04.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Drag01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Hit01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `HitMagic01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `HitMagicBig01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `HitUpgrade01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Idle01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `IdleDeath01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `IdleSelected01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `IdleWeak01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Move01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Revived01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Select01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Taunt01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Taunt02.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Taunt03.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `TauntReaction01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `UpHot01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `UpgradeArmor01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `UpgradeScroll01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `UpgradeTriket01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `UpgradeWeapon01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Zzz01.PuppetAnim` - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`

</details>

<details><summary>Steam <code>Civ/JiangHu/Taoist/Textures</code>: 99 files, 509 KiB</summary>

- `Chn-Taoist_Aftfochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesAngry01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesBasic01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesCheer01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesDead01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesInjured01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesShout01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesSmile01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesTaunt01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_EyesWorried01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_Forebeard01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_Forefochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_GossipMirror01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_Hat01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadAngry01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadBase01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadCheer01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadDead01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadInjured01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadShout01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadSmile01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadTaunt01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HeadWince01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherAftfochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherForefochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherLForearm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherLForearm01_color.png` (-hd only) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherLForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherLForearm01.png`
- `Chn-Taoist_HigherMidfochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherMidfochen02.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherRForearm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherRForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRForearm01.png`
- `Chn-Taoist_HigherRobeBottom01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherRobeBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRobeBottom01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRobeBottom01.png`
- `Chn-Taoist_HigherRobeTop01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_HigherRobeTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRobeTop01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_HigherRobeTop01.png`
- `Chn-Taoist_HigherWoodHandle01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_LArm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_LArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_LArm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_LArm01.png`
- `Chn-Taoist_LForearm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_LLeg01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_Midfochen01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_Midfochen02.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_RArm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_RArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Chn-Taoist_RArm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Chn-Taoist_RArm01.png`
- `Chn-Taoist_RForearm01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_RLeg01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_RobeBottom01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_RobeTop01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_WoodHandle01.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`
- `Chn-Taoist_shadow.png` (+ -hd) - named by `Civ/JiangHu/Taoist/JH_Taoist.Puppet`

</details>

**Steam `Civ/JiangHu/Taoist/Textures/Textures`: 20 files, 81 KiB**

- `Chn-Taoist_HigherLForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherLForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherLForearm01.png`
- `Chn-Taoist_HigherRForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRForearm01.png`
- `Chn-Taoist_HigherRobeBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRobeBottom01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRobeBottom01.png`
- `Chn-Taoist_HigherRobeTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRobeTop01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_HigherRobeTop01.png`
- `Chn-Taoist_LArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_LArm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_LArm01.png`
- `Chn-Taoist_LForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_LForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_LForearm01.png`
- `Chn-Taoist_RArm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RArm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RArm01.png`
- `Chn-Taoist_RForearm01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RForearm01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RForearm01.png`
- `Chn-Taoist_RobeBottom01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RobeBottom01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RobeBottom01.png`
- `Chn-Taoist_RobeTop01_color.png` (+ -hd) - named by `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RobeTop01-hd.png`, `Civ/JiangHu/Taoist/Textures/Textures/Chn-Taoist_RobeTop01.png`

<details><summary>Steam <code>Civ/Shaolin/Effects</code>: 15 files, 225 KiB</summary>

- `ComboKO.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboKO.Puppet`
- `ComboWisp02.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp02.Puppet`
- `ComboWisp03.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp03.Puppet`
- `ComboWisp04.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp04.Puppet`
- `ComboWisp05.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp05.Puppet`
- `ComboWispDeath02.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp02.Puppet`
- `ComboWispDeath03.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp03.Puppet`
- `ComboWispDeath04.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp04.Puppet`
- `ComboWispDeath05.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp05.Puppet`
- `ComboWispIdle02.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp02.Puppet`
- `ComboWispIdle03.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp03.Puppet`
- `ComboWispIdle04.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp04.Puppet`
- `ComboWispIdle05.PuppetAnim` - named by `Civ/Shaolin/Effects/ComboWisp05.Puppet`
- `DebuffFadeMove.PuppetAnim` - named by `Civ/Shaolin/Effects/DebuffMove.Puppet`
- `DebuffMove.PuppetAnim` - named by `Civ/Shaolin/Effects/DebuffMove.Puppet`

</details>

**Steam `Civ/TF2`: 4 files, 41 KiB**

- `TF2_Sentry_Blu.png` (+ -hd) - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`
- `TF2_Sentry_Red.png` (+ -hd) - named by `Civ/TF2/Sentry/TF2-Sentry.Puppet`

**Steam `Civ/TF2/Spy/Textures`: 2 files, 6 KiB**

- `TF2-Spy_TorsoBottom_Color.png` (+ -hd) - named by `Civ/TF2/Spy/Textures/TF2-Spy_TorsoBottom-hd.png`, `Civ/TF2/Spy/Textures/TF2-Spy_TorsoBottom.png`

**Steam `Effects`: 9 files, 221 KiB**

- `BazookaImpact01.PuppetAnim` - named by `Effects/BazookaImpact01.Puppet`
- `ChestIdleClosed01.PuppetAnim` - named by `Effects/Chest01.Puppet`
- `ChestIdleOpen01.PuppetAnim` - named by `Effects/Chest01.Puppet`
- `ChestOpen01.PuppetAnim` - named by `Effects/Chest01.Puppet`
- `ClericHeal01.Puppet` - named by `Effects/FX-ClericHeal01.EffectGroup`
- `ClericHeal01.PuppetAnim` - named by `Effects/ClericHeal01.Puppet`, `Effects/FX-ClericHeal01.EffectGroup`
- `HereticHeal01.Puppet` - named by `Effects/FX-HereticHeal01.EffectGroup`
- `HereticHeal01.PuppetAnim` - named by `Effects/FX-HereticHeal01.EffectGroup`, `Effects/HereticHeal01.Puppet`
- `TeleportBeam01.PuppetAnim` - named by `Effects/TeleportActivate01.puppet`

**Steam `Effects/Textures`: 6 files, 189 KiB**

- `DefeatedFX_DefeatedText.png` (+ -hd) - named by `Effects/DefeatedTextEnglish01.Puppet`
- `Teleport_Beam.png` (+ -hd) - named by `Effects/TeleportActivate01.puppet`
- `VictoryFX_Text01.png` (+ -hd) - named by `Effects/VictoryTextEnglish01.Puppet`

**Steam `Effects/Train`: 6 files, 29 KiB**

- `TF2_TrainCrossingArm.png` (+ -hd) - named by `Effects/Train/TrainArm01.Puppet`
- `TF2_TrainCrossingArm_BaseFront.png` (+ -hd) - named by `Effects/Train/TrainArm01.Puppet`
- `TrainArm01.PuppetAnim` - named by `Effects/Train/TrainArm01.Puppet`
- `TrainArmIdle01.PuppetAnim` - named by `Effects/Train/TrainArm01.Puppet`

**Steam `UI`: 2 files, 9 KiB**

- `Dwf-Shatter_Tile_Color.png` (+ -hd) - named by `UI/Dwf-Shatter_Tile-hd.png`, `UI/Dwf-Shatter_Tile.png`

**Steam `UI/Avatars`: 24 files, 469 KiB**

- `Cleric_v2.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `Cleric_v2_Color.png` (+ -hd) - named by `UI/Avatars/Cleric_v2-hd.jpg`, `UI/Avatars/Cleric_v2.jpg`
- `Knight_v2.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `Knight_v2_Color.png` (+ -hd) - named by `UI/Avatars/Knight_v2-hd.jpg`, `UI/Avatars/Knight_v2.jpg`
- `Necro_v2.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `Necro_v2_Color.png` (+ -hd) - named by `UI/Avatars/Necro_v2-hd.jpg`, `UI/Avatars/Necro_v2.jpg`
- `Phantom_v3.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `Phantom_v3_Color.png` (+ -hd) - named by `UI/Avatars/Phantom_v3-hd.jpg`, `UI/Avatars/Phantom_v3.jpg`
- `Priestess_v3.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `Priestess_v3_Color.png` (+ -hd) - named by `UI/Avatars/Priestess_v3-hd.jpg`, `UI/Avatars/Priestess_v3.jpg`
- `VoidMonk_v3.jpg` (+ -hd) - named by `AvatarPacks.xml.bak`
- `VoidMonk_v3_Color.png` (+ -hd) - named by `UI/Avatars/VoidMonk_v3-hd.jpg`, `UI/Avatars/VoidMonk_v3.jpg`

**Steam `sound`: 3 files, 38 KiB**

- `Civ_DarkElf_Attack_Blade_1.mp3` - named by `Civ/DarkElf/Wraith/DE-Wraith.Puppet`
- `DE-Wraith_Death.mp3` - named by `Civ/DarkElf/Wraith/DE-Wraith.Puppet`
- `JiangHu_SwordGirl_Attack.mp3` - named by `Civ/JiangHu/Sword/JH_Sword.Puppet`

**iOS `tempTextPackDir/Civ/Shaolin/BambooBlocker/Textures`: 2 files, 8 KiB**

- `BambooBlocker_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/BambooBlocker/Textures/BambooBlocker-hd.png`
- `BambooBlocker_Cut_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/BambooBlocker/Textures/BambooBlocker_Cut-hd.png`

**iOS `tempTextPackDir/Civ/Shaolin/Monk/Textures`: 8 files, 32 KiB**

- `Chn-Monk_LArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_LArmUpgrade-hd.png`
- `Chn-Monk_LArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_LArm-hd.png`
- `Chn-Monk_LShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_LShoulder-hd.png`
- `Chn-Monk_RShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_RShoulderUpgrade-hd.png`
- `Chn-Monk_TorsoBottomUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_TorsoBottomUpgrade-hd.png`
- `Chn-Monk_TorsoBottom_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_TorsoBottom-hd.png`
- `Chn-Monk_TorsoTopUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_TorsoTopUpgrade-hd.png`
- `Chn-Monk_TorsoTop_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Monk/Textures/Chn-Monk_TorsoTop-hd.png`

**iOS `tempTextPackDir/Civ/Shaolin/Poisoner/Textures`: 8 files, 31 KiB**

- `Chn-Poisoner_LShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_LShoulderUpgrade-hd.png`
- `Chn-Poisoner_LShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_LShoulder-hd.png`
- `Chn-Poisoner_RShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_RShoulderUpgrade-hd.png`
- `Chn-Poisoner_RShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_RShoulder-hd.png`
- `Chn-Poisoner_TorsoBottomUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_TorsoBottomUpgrade-hd.png`
- `Chn-Poisoner_TorsoBottom_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_TorsoBottom-hd.png`
- `Chn-Poisoner_TorsoTopUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_TorsoTopUpgrade-hd.png`
- `Chn-Poisoner_TorsoTop_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Poisoner/Textures/Chn-Poisoner_TorsoTop-hd.png`

**iOS `tempTextPackDir/Civ/Shaolin/Shadow/Textures`: 12 files, 53 KiB**

- `Chn-Shadow_LArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_LArmUpgrade-hd.png`
- `Chn-Shadow_LArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_LArm-hd.png`
- `Chn-Shadow_LShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_LShoulderUpgrade-hd.png`
- `Chn-Shadow_LShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_LShoulder-hd.png`
- `Chn-Shadow_RArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_RArmUpgrade-hd.png`
- `Chn-Shadow_RArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_RArm-hd.png`
- `Chn-Shadow_RShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_RShoulderUpgrade-hd.png`
- `Chn-Shadow_RShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_RShoulder-hd.png`
- `Chn-Shadow_TorsoBottomUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_TorsoBottomUpgrade-hd.png`
- `Chn-Shadow_TorsoBottom_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_TorsoBottom-hd.png`
- `Chn-Shadow_TorsoTopUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_TorsoTopUpgrade-hd.png`
- `Chn-Shadow_TorsoTop_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Shadow/Textures/Chn-Shadow_TorsoTop-hd.png`

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Sword/Textures</code>: 13 files, 52 KiB</summary>

- `Chn-Sword_Helm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_Helm-hd.png`
- `Chn-Sword_LArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_LArmUpgrade-hd.png`
- `Chn-Sword_LArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_LArm-hd.png`
- `Chn-Sword_LShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_LShoulderUpgrade-hd.png`
- `Chn-Sword_LShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_LShoulder-hd.png`
- `Chn-Sword_RArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_RArmUpgrade-hd.png`
- `Chn-Sword_RArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_RArm-hd.png`
- `Chn-Sword_RShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_RShoulderUpgrade-hd.png`
- `Chn-Sword_RShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_RShoulder-hd.png`
- `Chn-Sword_TorsoBottomUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_TorsoBottomUpgrade-hd.png`
- `Chn-Sword_TorsoBottom_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_TorsoBottom-hd.png`
- `Chn-Sword_TorsoTopUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_TorsoTopUpgrade-hd.png`
- `Chn-Sword_TorsoTop_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Sword/Textures/Chn-Sword_TorsoTop-hd.png`

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Taoist/Textures</code>: 13 files, 58 KiB</summary>

- `Chn-Taoist_LArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_LArmUpgrade-hd.png`
- `Chn-Taoist_LArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_LArm-hd.png`
- `Chn-Taoist_LShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_LShoulder-hd.png`
- `Chn-Taoist_RArmUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_RArmUpgrade-hd.png`
- `Chn-Taoist_RArm_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_RArm-hd.png`
- `Chn-Taoist_RShoulderUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_RShoulderUpgrade-hd.png`
- `Chn-Taoist_RShoulder_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_RShoulder-hd.png`
- `Chn-Taoist_TorsoBottomUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_TorsoBottomUpgrade-hd.png`
- `Chn-Taoist_TorsoBottom_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_TorsoBottom-hd.png`
- `Chn-Taoist_TorsoTopUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_TorsoTopUpgrade-hd.png`
- `Chn-Taoist_TorsoTop_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_TorsoTop-hd.png`
- `Chn-Taoist_WeaponUpgrade_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_WeaponUpgrade-hd.png`
- `Chn-Taoist_Weapon_Color.png` (-hd only) - named by `tempTextPackDir/Civ/Shaolin/Taoist/Textures/Chn-Taoist_Weapon-hd.png`

</details>

### Named only inside comments (4 files, 0.3 MiB)

**Steam `(Steam folder) html`: 3 files, 327 KiB**

- `jquery-1.7.2.min.js`
- `jquery-ui-1.8.21.custom.css`
- `jquery-ui-1.8.21.custom.min.js`

**Steam `Effects`: 1 file, 0 KiB**

- `Test.EffectGroup`

### Named by nothing at all (970 files, 21.9 MiB)

**Steam `(Steam folder) (top level)`: 1 file, 12 KiB**

- `.DS_Store`

**Steam `(Steam folder) html`: 10 files, 3642 KiB**

- `.DS_Store`
- `BarButton-Mini.png`
- `MainBorder.png`
- `MainMenuScreen_Steam.png`
- `MidBar-Mini.png`
- `TeamSelectBackground.png`
- `fakeCustomize.png`
- `fakeTeamDE.png`
- `ha_steam.css`
- `loading.png`

**Steam `(Steam folder) html/About`: 1 file, 0 KiB**

- `About.css`

**Steam `(Steam folder) html/Credits`: 1 file, 0 KiB**

- `Credits.css`

<details><summary>Steam <code>(Steam folder) html/UI</code>: 89 files, 4463 KiB</summary>

- `BuyBtn-Backdrop-Med.png`
- `BuyTeamBanner_Lge.png`
- `BuyTeamBanner_Med.png`
- `ChatHeading.png` (-hd only)
- `Chat_Background.png`
- `Chat_LeftChatBubble.png`
- `Chat_RightChatBubble.png`
- `Chatbox.png` (-hd only)
- `CloseButton-Dn.png`
- `CloseButton-Up.png`
- `CouncilSymbol.bmp`
- `CouncilSymbol_Small - Copy.bmp`
- `CouncilSymbol_Small.bmp`
- `DarkElfSymbol.bmp`
- `DarkElfSymbol_Small.bmp`
- `DialogBox.bmp`
- `DialogBox.png`
- `DwarfSymbol.bmp`
- `DwarfSymbol_Small.bmp`
- `GameList_Lge.png`
- `GameList_Med.png`
- `GameScreen.png` (-hd only)
- `GamesList-BotBar-Glow.png` (-hd only)
- `GamesList-BotBar.png` (-hd only)
- `GamesList-Glow_Lge.png`
- `GamesList-Glow_Med.png`
- `GamesList-Up_Med.png`
- `GamesListTop-BotBar.png`
- `GamesList_Med.png`
- `HA_LogoIcon.png`
- `HeroAcademyLogo.bmp`
- `Info.png`
- `LoadingScreen.png`
- `Loading_Lge.png`
- `Loading_Med.png`
- `MenuNav-Email-Dn_Lge.png`
- `MenuNav-Email-Dn_Med.png`
- `MenuNav-Email-Up_Lge.png`
- `MenuNav-Email-Up_Med.png`
- `MenuNav-FB-Dn_Lge.png`
- `MenuNav-FB-Dn_Med.png`
- `MenuNav-FB-Up_Lge.png`
- `MenuNav-FB-Up_Med.png`
- `MenuNav-Glow_Lge.png`
- `MenuNav-Glow_Med.png`
- `MenuNavChallenges-Dn_Lge.png`
- `MenuNavChallenges-Dn_Med.png`
- `MenuNavChallenges-Up_Lge.png`
- `MenuNavChallenges-Up_Med.png`
- `MoTD_Default_Med.jpg`
- `MoTD_Med.jpg`
- `NavButton-Dn_Mini.png`
- `NewsPageBg_Med.png`
- `NewsPage_Border.png`
- `PremiumAvatar_Frame.png`
- `RandomSymbol.bmp`
- `RandomSymbol_Small.bmp`
- `ScrollThumb.png` (+ -hd)
- `Scrollbar-Bot.png` (+ -hd)
- `Scrollbar-Mid.png` (+ -hd)
- `Scrollbar-Top.png` (+ -hd)
- `ShaolinSymbol.bmp`
- `ShaolinSymbol_Small.bmp`
- `SubmitButton-Dn.bmp`
- `SubmitButton-Up.bmp`
- `TF2Symbol.bmp`
- `TF2Symbol_Small.bmp`
- `TeamsPage_CouncilSymbol.png`
- `TeamsPage_DarkElfSymbol.png`
- `TeamsPage_DwarfSymbol.png`
- `TeamsPage_TribeSymbol.png`
- `TribeSymbol.bmp`
- `TribeSymbol_Small.bmp`
- `UI_CancelButton.bmp`
- `UI_CancelButton.png`
- `UI_CancelButton_Highlight.bmp`
- `UI_CancelButton_Highlight.png`
- `WelcomePageBg_Lge.jpg`
- `WelcomePageBg_Med.jpg`
- `WelcomePage_AccountButton-Dn.png`
- `WelcomePage_AccountButton-Up.png`
- `WelcomePage_TitleBar_Lge.png`
- `WelcomePage_TitleBar_Med.png`
- `rc_menu_background.bmp`
- `rc_menu_separator.bmp`

</details>

**Steam `(Steam folder) itactics/en.lproj`: 1 file, 7 KiB**

- `MainWindow.xib`

**Steam `(Steam folder) itactics/es.lproj`: 1 file, 51 KiB**

- `test.strings`

<details><summary>Steam <code>(top level)</code>: 123 files, 3180 KiB</summary>

- `.DS_Store`
- `114_iPhone4_AppIcon.png`
- `29_iPad_SettingsIcon.png`
- `29_iPhone_SpotlightIcon.png`
- `50_iPad_SpotlightIcon.png`
- `512_AppStore_Icon dev.png`
- `512_AppStore_Icon.png`
- `57_iPhone_AppIcon.png`
- `58_iPhone4_SpotlightIcon.png`
- `AllyReticle01_InsideRing.png` (+ -hd)
- `ArrowProjectile.png` (+ -hd)
- `AttackArrow.png` (+ -hd)
- `AvatarPacks.xml.bak`
- `BigRangedAttack06.png`
- `ChestBanner.png` (+ -hd)
- `Crystal-Med01.png` (+ -hd)
- `Crystal-Med_Base.png` (+ -hd)
- `Crystal-Sm01.png` (+ -hd)
- `Crystal-Sm_Base.png` (+ -hd)
- `Crystal_BlueShard.png` (+ -hd)
- `Crystal_RedShard.png` (+ -hd)
- `DeploySmoke_Poof.png` (+ -hd)
- `FireballProjectile.png` (+ -hd)
- `GameBoard_TF2b.png` (+ -hd)
- `Game_linux.cfg`
- `HP_Background.png` (+ -hd)
- `HP_Gray.png` (+ -hd)
- `HealArrow.png` (+ -hd)
- `HelpTooltip_AttackRangeIndicator.png` (+ -hd)
- `HelpTooltip_EquipSword.png` (+ -hd)
- `HelpTooltip_MoveRangeIndicator.png` (+ -hd)
- `HelpTooltip_Resist.png` (+ -hd)
- `HelpTooltip_Shield.png` (+ -hd)
- `HelpTooltip_Sword.png` (+ -hd)
- `Inferno_DE.png` (+ -hd)
- `MovementArrow.png` (+ -hd)
- `MovementGridYellow.png` (+ -hd)
- `NecroFX_DeathboltBig.png` (+ -hd)
- `NewChatsBadge.png` (+ -hd)
- `NinjaSmoke_Puff01.png` (+ -hd)
- `NinjaSmoke_Puff02.png` (+ -hd)
- `NinjaSmoke_Puff03.png` (+ -hd)
- `NinjaSmoke_Puff04.png` (+ -hd)
- `Potion.png` (+ -hd)
- `PremiumTile_ControlPoint.png` (+ -hd)
- `PremiumTile_ControlPointColor.png` (+ -hd)
- `PremiumTile_Points.png` (+ -hd)
- `PremiumTile_ScoreMultiplier.png` (+ -hd)
- `Projectile_LightningBlam2.png` (+ -hd)
- `RematchButton01.png` (+ -hd)
- `RematchButton01_Pressed.png` (+ -hd)
- `Replay_Aura.png` (+ -hd)
- `Replay_Pause.png`
- `Ring2.png` (+ -hd)
- `Scroll.png` (+ -hd)
- `Shadow.png` (+ -hd)
- `Shadow_Projectile.png` (+ -hd)
- `Shield.png` (+ -hd)
- `ShurikenProjectile.png` (+ -hd)
- `SmallMessage.fnt` (+ -hd)
- `Sword.png` (+ -hd)
- `UI_FacebookButton_Pressed.png` (+ -hd)
- `UI_NewsButtonOverlay.png` (+ -hd)
- `UI_PassPlayButton.png` (+ -hd)
- `UI_PassPlayButton_Pressed.png` (+ -hd)
- `UI_TrainButton.png` (+ -hd)
- `UI_TrainButton_Pressed.png` (+ -hd)
- `UI_TwitterButton_Pressed.png` (+ -hd)

</details>

**Steam `Civ`: 2 files, 8 KiB**

- `.DS_Store`
- `.com.apple.timemachine.supported`

**Steam `Civ/DarkElf/Heretic`: 4 files, 130 KiB**

- `AtkDown01.PuppetAnim`
- `Attention.PuppetAnim`
- `Cheer02.PuppetAnim`
- `tmp.PuppetAnim`

**Steam `Civ/DarkElf/Necro`: 1 file, 52 KiB**

- `Cheer02.PuppetAnim`

**Steam `Civ/DarkElf/VoidMonk`: 2 files, 73 KiB**

- `Cheer02.PuppetAnim`
- `Cheer03.PuppetAnim`

**Steam `Civ/DarkElf/Wraith`: 1 file, 20 KiB**

- `DE-Wraith.Puppet`

**Steam `Civ/Dwarf`: 1 file, 8 KiB**

- `.DS_Store`

**Steam `Civ/Dwarf/Annihilator`: 1 file, 10 KiB**

- `.DS_Store`

**Steam `Civ/Dwarf/Effects`: 3 files, 33 KiB**

- `ArmorDebuffFade01.PuppetAnim`
- `ArmorDebuffIdle01.PuppetAnim`
- `FX-DrillCrystal01.EffectGroup`

**Steam `Civ/Dwarf/TEMP`: 1 file, 12 KiB**

- `Taunt01.PuppetAnim`

**Steam `Civ/Human/Archer`: 1 file, 53 KiB**

- `Idle02.PuppetAnim`

**Steam `Civ/Human/Archer/Textures`: 1 file, 18 KiB**

- `Thumbs.db`

**Steam `Civ/Human/Cleric`: 9 files, 292 KiB**

- `AtkDown01.PuppetAnim`
- `AtkUp01.PuppetAnim`
- `Attention.PuppetAnim`
- `Cheer01.PuppetAnim`
- `Cheer02.PuppetAnim`
- `Idle02.PuppetAnim`
- `KnockedOutIdle01.PuppetAnim`
- `WalkDown01.PuppetAnim`
- `WalkUp01.PuppetAnim`

**Steam `Civ/Human/Crystal`: 1 file, 4 KiB**

- `Crystal.Puppet`

<details><summary>Steam <code>Civ/Human/Fighter</code>: 14 files, 258 KiB</summary>

- `Atk02.PuppetAnim`
- `Atk03.PuppetAnim`
- `AtkDown01.PuppetAnim`
- `AtkUp01.PuppetAnim`
- `Cheer01.PuppetAnim`
- `Cheer03.PuppetAnim`
- `Hit02.PuppetAnim`
- `Idle02.PuppetAnim`
- `IdleCombat01.PuppetAnim`
- `KnockedOutIdle01.PuppetAnim`
- `Run01.PuppetAnim`
- `Walk02.PuppetAnim`
- `WalkDown01.PuppetAnim`
- `WalkUp01.PuppetAnim`

</details>

**Steam `Civ/Human/Ninja`: 5 files, 190 KiB**

- `AtkThrowDouble01.PuppetAnim`
- `AtkUpgradeDouble01.PuppetAnim`
- `Cheer01.PuppetAnim`
- `Cheer02.PuppetAnim`
- `KnockedOutIdle01.PuppetAnim`

**Steam `Civ/Human/Wizard`: 7 files, 289 KiB**

- `AtkDown01.PuppetAnim`
- `AtkUp01.PuppetAnim`
- `Cheer01.PuppetAnim`
- `Death01.PuppetAnim`
- `KnockedOutIdle01.PuppetAnim`
- `WalkDown01.PuppetAnim`
- `WalkUp01.PuppetAnim`

**Steam `Civ/JiangHu/Monk`: 1 file, 18 KiB**

- `JH_Monk.Puppet`

**Steam `Civ/JiangHu/Monk/Textures`: 3 files, 44 KiB**

- `Chn-Monk_shadow.png` (+ -hd)
- `REFmonk.png` (-hd only)

**Steam `Civ/JiangHu/Poisoner`: 1 file, 24 KiB**

- `JH_Poisoner.Puppet`

**Steam `Civ/JiangHu/Poisoner/Textures`: 2 files, 22 KiB**

- `Chn-Poisoner_LArm01_color-hd .png`
- `REFpoisoner.png` (-hd only)

**Steam `Civ/JiangHu/Shadow`: 1 file, 13 KiB**

- `JH_Shadow.Puppet`

**Steam `Civ/JiangHu/Shadow/Textures`: 6 files, 42 KiB**

- `Chn-Shadow_HigherLArm01_color.png` (+ -hd)
- `Chn-Shadow_HigherRArm01_color.png` (+ -hd)
- `Chn-Shadow_HigherTorsoBottom01-.png`
- `REFshadow.png` (-hd only)

**Steam `Civ/JiangHu/Sword`: 1 file, 20 KiB**

- `JH_Sword.Puppet`

**Steam `Civ/JiangHu/Sword/Textures`: 6 files, 35 KiB**

- `Chn-Sword_EyesFrow01n.png`
- `Chn-Sword_HeadAngry01.png` (+ -hd)
- `Chn-Sword_HigherRHand01-color.png` (+ -hd)
- `REFsword.png` (-hd only)

**Steam `Civ/JiangHu/Taoist`: 1 file, 22 KiB**

- `JH_Taoist.Puppet`

**Steam `Civ/JiangHu/Taoist/Textures`: 1 file, 25 KiB**

- `REFtaoist.png` (-hd only)

<details><summary>Steam <code>Civ/JiangHu/Taoist/Textures/Textures</code>: 90 files, 470 KiB</summary>

- `Chn-Taoist_Aftfochen01.png` (+ -hd)
- `Chn-Taoist_EyesAngry01.png` (+ -hd)
- `Chn-Taoist_EyesBasic01.png` (+ -hd)
- `Chn-Taoist_EyesCheer01.png` (+ -hd)
- `Chn-Taoist_EyesDead01.png` (+ -hd)
- `Chn-Taoist_EyesInjured01.png` (+ -hd)
- `Chn-Taoist_EyesShout01.png` (+ -hd)
- `Chn-Taoist_EyesSmile01.png` (+ -hd)
- `Chn-Taoist_EyesTaunt01.png` (+ -hd)
- `Chn-Taoist_EyesWorried01.png` (+ -hd)
- `Chn-Taoist_Forebeard01.png` (+ -hd)
- `Chn-Taoist_Forefochen01.png` (+ -hd)
- `Chn-Taoist_GossipMirror01.png` (+ -hd)
- `Chn-Taoist_Hat01.png` (+ -hd)
- `Chn-Taoist_HeadAngry01.png` (+ -hd)
- `Chn-Taoist_HeadBase01.png` (+ -hd)
- `Chn-Taoist_HeadCheer01.png` (+ -hd)
- `Chn-Taoist_HeadDead01.png` (+ -hd)
- `Chn-Taoist_HeadInjured01.png` (+ -hd)
- `Chn-Taoist_HeadShout01.png` (+ -hd)
- `Chn-Taoist_HeadSmile01.png` (+ -hd)
- `Chn-Taoist_HeadTaunt01.png` (+ -hd)
- `Chn-Taoist_HeadWince01.png` (+ -hd)
- `Chn-Taoist_HigherAftfochen01.png` (+ -hd)
- `Chn-Taoist_HigherForefochen01.png` (+ -hd)
- `Chn-Taoist_HigherLArm01_color.png` (+ -hd)
- `Chn-Taoist_HigherLForearm01.png` (+ -hd)
- `Chn-Taoist_HigherMidfochen01.png` (+ -hd)
- `Chn-Taoist_HigherMidfochen02.png` (+ -hd)
- `Chn-Taoist_HigherRArm01_color.png` (+ -hd)
- `Chn-Taoist_HigherRForearm01.png` (+ -hd)
- `Chn-Taoist_HigherRobeBottom01.png` (+ -hd)
- `Chn-Taoist_HigherRobeTop01.png` (+ -hd)
- `Chn-Taoist_HigherWoodHandle01.png` (+ -hd)
- `Chn-Taoist_LArm01.png` (+ -hd)
- `Chn-Taoist_LForearm01.png` (+ -hd)
- `Chn-Taoist_LLeg01.png` (+ -hd)
- `Chn-Taoist_Midfochen01.png` (+ -hd)
- `Chn-Taoist_Midfochen02.png` (+ -hd)
- `Chn-Taoist_RArm01.png` (+ -hd)
- `Chn-Taoist_RForearm01.png` (+ -hd)
- `Chn-Taoist_RLeg01.png` (+ -hd)
- `Chn-Taoist_RobeBottom01.png` (+ -hd)
- `Chn-Taoist_RobeTop01.png` (+ -hd)
- `Chn-Taoist_WoodHandle01.png` (+ -hd)

</details>

**Steam `Civ/Orcs/Chieftain`: 2 files, 157 KiB**

- `AbilityBig01.PuppetAnim`
- `Cheer02.PuppetAnim`

**Steam `Civ/Orcs/Gear`: 1 file, 1 KiB**

- `BlastArmor.Puppet`

**Steam `Civ/Orcs/Shaman`: 2 files, 60 KiB**

- `Cheer01.PuppetAnim`
- `Cheer02.PuppetAnim`

**Steam `Civ/Orcs/Warrior`: 3 files, 126 KiB**

- `Ability01.PuppetAnim`
- `Cheer02.PuppetAnim`
- `Cheer03.PuppetAnim`

**Steam `Civ/Orcs/Witch`: 1 file, 52 KiB**

- `Cheer02.PuppetAnim`

**Steam `Civ/Shaolin`: 1 file, 3 KiB**

- `MoveDebuff_Arrow.png`

**Steam `Civ/Shaolin/Effects`: 6 files, 6 KiB**

- `ComboKO.Puppet`
- `ComboWisp02.Puppet`
- `ComboWisp03.Puppet`
- `ComboWisp04.Puppet`
- `ComboWisp05.Puppet`
- `DebuffMove.Puppet`

<details><summary>Steam <code>Civ/TEMP</code>: 14 files, 43 KiB</summary>

- `Atk01.PuppetAnim`
- `AtkBig01.PuppetAnim`
- `Damaged01.PuppetAnim`
- `Deploy01.PuppetAnim`
- `Idle01.PuppetAnim`
- `IdleActive01.PuppetAnim`
- `IdleWeak01.PuppetAnim`
- `KO01.PuppetAnim`
- `KOIdle01.PuppetAnim`
- `Move01.PuppetAnim`
- `PickedUp01.PuppetAnim`
- `Revived01.PuppetAnim`
- `Select01.PuppetAnim`
- `Taunt01.PuppetAnim`

</details>

<details><summary>Steam <code>Civ/TF2</code>: 54 files, 641 KiB</summary>

- `Minigum_Impact1.png` (+ -hd)
- `Minigum_Impact2.png` (+ -hd)
- `Minigum_Impact3.png` (+ -hd)
- `Minigum_Impact4.png` (+ -hd)
- `TF2CorpseStomp_RedRays.png` (+ -hd)
- `TF2_Demo_Blu.png` (+ -hd)
- `TF2_Demo_Red.png` (+ -hd)
- `TF2_Dispenser_Blu.png` (+ -hd)
- `TF2_Dispenser_Red.png` (+ -hd)
- `TF2_Engie_Blu.png` (+ -hd)
- `TF2_Engie_Red.png` (+ -hd)
- `TF2_Heavy_Blu.png` (+ -hd)
- `TF2_Heavy_Red.png` (+ -hd)
- `TF2_Medic_Blu.png` (+ -hd)
- `TF2_Medic_Red.png` (+ -hd)
- `TF2_Pyro_Blu.png` (+ -hd)
- `TF2_Pyro_Red.png` (+ -hd)
- `TF2_Scout_Blu.png` (+ -hd)
- `TF2_Scout_Red.png` (+ -hd)
- `TF2_Sniper_Blu.png` (+ -hd)
- `TF2_Sniper_Red.png` (+ -hd)
- `TF2_Soldier_Blu.png` (+ -hd)
- `TF2_Soldier_Red.png` (+ -hd)
- `TF2_SpyCloak_Blu.png` (+ -hd)
- `TF2_SpyCloak_Red.png` (+ -hd)
- `TF2_Spy_Blu.png` (+ -hd)
- `TF2_Spy_Red.png` (+ -hd)

</details>

**Steam `Civ/TF2/Demo`: 2 files, 102 KiB**

- `Taunt02.PuppetAnim`
- `Taunt03.PuppetAnim`

**Steam `Civ/TF2/Effects`: 3 files, 18 KiB**

- `FX-DemoExplosion01.EffectGroup`
- `FX-PyroImpact.EffectGroup`
- `KritzkriegActivate.PuppetAnim`

**Steam `Civ/TF2/Effects/Textures`: 4 files, 40 KiB**

- `DemoBackBlastSmoke.png` (+ -hd)
- `MedicImpact.png` (+ -hd)

**Steam `Civ/TF2/Heavy`: 1 file, 34 KiB**

- `UpgradeArmor01.PuppetAnim`

**Steam `Civ/TF2/Medic`: 7 files, 351 KiB**

- `Attention01.PuppetAnim`
- `Bored01.PuppetAnim`
- `Cheer02.PuppetAnim`
- `Cheer03.PuppetAnim`
- `Taunt02.PuppetAnim`
- `Taunt03.PuppetAnim`
- `UpgradeArmor01.PuppetAnim`

**Steam `Civ/TF2/Sniper`: 3 files, 150 KiB**

- `AtkBig01.PuppetAnim`
- `Taunt02.PuppetAnim`
- `Taunt03.PuppetAnim`

**Steam `Civ/TF2/Soldier`: 2 files, 18 KiB**

- `TF2-Soldier_RocketLauncher.png` (+ -hd)

**Steam `Civ/TF2/Spy`: 4 files, 147 KiB**

- `Deploy01.PuppetAnim`
- `IdleActive01.PuppetAnim`
- `IdleWeak01.PuppetAnim`
- `Move01.PuppetAnim`

**Steam `Civ/TF2/Spy/Textures`: 2 files, 6 KiB**

- `TF2-Spy_TorsoBottom.png` (+ -hd)

<details><summary>Steam <code>Effects</code>: 30 files, 205 KiB</summary>

- `AtkMeleeBig01.PuppetAnim`
- `Barrier01.Puppet`
- `BazookaImpact01.Puppet`
- `BeAtk01.PuppetAnim`
- `BeDef01.PuppetAnim`
- `BeHot01.PuppetAnim`
- `BePoi01.PuppetAnim`
- `Chest01.Puppet`
- `ChestClosed01.PuppetAnim`
- `DefeatedTextEnglish01.Puppet`
- `FX-ClericHeal01.EffectGroup`
- `FX-CorpseStomp01.EffectGroup`
- `FX-HereticHeal01.EffectGroup`
- `Morph01.PuppetAnim`
- `PiercingAtkBigD2701.PuppetAnim`
- `PiercingAtkBigD4501.PuppetAnim`
- `PiercingAtkBigD6301.PuppetAnim`
- `PiercingAtkBigD9001.PuppetAnim`
- `PiercingAtkBigU2701.PuppetAnim`
- `PiercingAtkBigU4501.PuppetAnim`
- `PiercingAtkBigU6301.PuppetAnim`
- `PiercingAtkBigU9001.PuppetAnim`
- `RayStreak.png` (+ -hd)
- `Rings.png` (+ -hd)
- `TeleportActivate01.puppet`
- `UpDef01.PuppetAnim`
- `UpHot01.PuppetAnim`
- `VictoryTextEnglish01.Puppet`

</details>

<details><summary>Steam <code>Effects/Textures</code>: 84 files, 1335 KiB</summary>

- `AtkMeleeBig01.png` (-hd only)
- `AtkMeleeBig02.png` (-hd only)
- `AtkMeleeBig03.png` (-hd only)
- `AtkMeleeBig04.png` (-hd only)
- `AtkMeleeBig05.png` (-hd only)
- `AtkMeleeBig06.png` (-hd only)
- `BeAtk01.png` (-hd only)
- `BeAtk02.png` (-hd only)
- `BeAtk03.png` (-hd only)
- `BeAtk04.png` (-hd only)
- `BeAtk05.png` (-hd only)
- `BeAtk06.png` (-hd only)
- `BeAtk07.png` (-hd only)
- `BeAtk08.png` (-hd only)
- `BeAtk09.png` (-hd only)
- `BeDef01.png` (-hd only)
- `BeDef02.png` (-hd only)
- `BeDef03.png` (-hd only)
- `BeDef04.png` (-hd only)
- `BeDef05.png` (-hd only)
- `BeDef06.png` (-hd only)
- `BeDef07.png` (-hd only)
- `BeDef08.png` (-hd only)
- `BeDef09.png` (-hd only)
- `BeHot01.png` (-hd only)
- `BeHot02.png` (-hd only)
- `BeHot03.png` (-hd only)
- `BeHot04.png` (-hd only)
- `BeHot05.png` (-hd only)
- `BeHot06.png` (-hd only)
- `BeHot07.png` (-hd only)
- `BeHot08.png` (-hd only)
- `BeHot09.png` (-hd only)
- `BePoi01.png` (-hd only)
- `BePoi02.png` (-hd only)
- `BePoi03.png` (-hd only)
- `BePoi04.png` (-hd only)
- `BePoi05.png` (-hd only)
- `BePoi06.png` (-hd only)
- `BePoi07.png` (-hd only)
- `BePoi08.png` (-hd only)
- `BePoi09.png` (-hd only)
- `GearUp_Smoke01.png` (+ -hd)
- `GearUp_Smoke02.png` (+ -hd)
- `MonkFX_Shockwave01.png` (+ -hd)
- `MonkFX_Shockwave03.png` (+ -hd)
- `Morph01.png` (-hd only)
- `Morph02.png` (-hd only)
- `Morph03.png` (-hd only)
- `Morph04.png` (-hd only)
- `Morph05.png` (-hd only)
- `Morph06.png` (-hd only)
- `Morph07.png` (-hd only)
- `RayStar.png` (+ -hd)
- `RayStreak.png`
- `SoulLeechFX_Health.png` (+ -hd)
- `SoulLeechFX_ImpactShockwave.png` (+ -hd)
- `Splatter.png`
- `UpDef01.png` (-hd only)
- `UpDef02.png` (-hd only)
- `UpDef03.png` (-hd only)
- `UpDef04.png` (-hd only)
- `UpDef05.png` (-hd only)
- `UpDef06.png` (-hd only)
- `UpDef07.png` (-hd only)
- `UpDef08.png` (-hd only)
- `UpHot01.png` (-hd only)
- `UpHot02.png` (-hd only)
- `UpHot03.png` (-hd only)
- `UpHot04.png` (-hd only)
- `UpHot05.png` (-hd only)
- `UpHot06.png` (-hd only)
- `UpHot07.png` (-hd only)
- `UpHot08.png` (-hd only)
- `UpHot09.png` (-hd only)
- `WhiteSlash_04.png` (+ -hd)

</details>

**Steam `Effects/Train`: 5 files, 25 KiB**

- `TF2_TrainCrossingArmColor.png` (+ -hd)
- `TF2_TrainSwitchColor.png` (+ -hd)
- `TrainArm01.Puppet`

**Steam `Gear`: 1 file, 1 KiB**

- `DW-Potion.Puppet`

**Steam `Puzzles`: 2 files, 4 KiB**

- `challenge00B.xml`
- `challenge101.xml`

<details><summary>Steam <code>UI</code>: 61 files, 1824 KiB</summary>

- `Button-GamesList-Glow.png` (+ -hd)
- `ChatBubbleBlue.png`
- `CreditsPortraits_Wally.png`
- `DownArrow.png` (+ -hd)
- `Dwf-Ale.png` (+ -hd)
- `Dwf-Shatter_Tile.png` (+ -hd)
- `GamesList-ChatBadge.png` (+ -hd)
- `GamesList-InviteBadge.png` (+ -hd)
- `GamesList-SearchBadge.png` (+ -hd)
- `IconColorScreen.png` (+ -hd)
- `NewsIcon_Dwarf.png`
- `NewsIcon_News.png`
- `NewsIcon_Tips.png`
- `NewsIcon_UpdateNotes.png`
- `Orc-RaceStats_Bloodrage.png` (+ -hd)
- `PuzzleBarPaid_Pressed.png` (+ -hd)
- `PuzzlePack_Image.png` (+ -hd)
- `RematchButton-Dn.png` (-hd only)
- `SocialAvatarBackground.png` (+ -hd)
- `SocialConnect_Pressed.png` (+ -hd)
- `SocketGold-Empty.png` (+ -hd)
- `SocketGold-Filled.png` (+ -hd)
- `TF2-RaceStats_Kritzkrieg.png` (+ -hd)
- `TF2b-Emblem.png` (+ -hd)
- `TF2b-Symbol.png` (+ -hd)
- `TeamSelect.png` (+ -hd)
- `TeamSelect_AcceptButtonHighlight.png` (+ -hd)
- `TooltipIcon_Health.png` (+ -hd)
- `TutorialScreen_BG.png` (+ -hd)
- `UI_BuyTeam-hd.png` (-hd only)
- `UI_BuyTeam.png` (-hd only)
- `UI_BuyTeam_Pressed-hd.png` (-hd only)
- `UI_BuyTeam_Pressed.png` (-hd only)
- `WelcomeLetter.jpg` (+ -hd)
- `WelcomePage_AccountButton-Dn.png`
- `WelcomePage_AccountButton-Up.png`
- `WelcomePage_TitleBar_Lge.png`
- `WelcomePage_TitleBar_Med.png`

</details>

**Steam `UI/Avatars`: 16 files, 826 KiB**

- `Avatar_1stGame.jpg` (+ -hd)
- `Avatar_CreateGame.jpg` (+ -hd)
- `Avatar_CrystalDebuff.jpg` (+ -hd)
- `Avatar_ORC-Bloodrage.png` (+ -hd)
- `Avatar_ScoreShield.png` (+ -hd)
- `Avatar_TileRack.png` (+ -hd)
- `Avatar_TrainTracks.jpg` (+ -hd)
- `Avatar_Training.jpg` (+ -hd)

<details><summary>Steam <code>sound</code>: 39 files, 862 KiB</summary>

- `Civ_Cleric_Attack.mp3`
- `Civ_DarkElf_Attack_Blade_2.mp3`
- `Civ_DarkElf_Attack_Bow_1.mp3`
- `Civ_DarkElf_Attack_Spell_2.mp3`
- `Civ_DarkElf_Attack_Spell_3.mp3`
- `Civ_Human_Ninja_AttackBig.mp3`
- `Civ_Ninja_Deploy_SmokeBomb.mp3`
- `Civ_Ninja_Deploy_SmokeBomb_Option.mp3`
- `DE-VoidMonk_Attack.mp3`
- `DWF_Annihilator_MegaAttack.mp3`
- `DWF_Grenadier_Attack_Throw_01.mp3`
- `DWF_Gunner_Attack_Rifle_01.mp3`
- `DWF_Item_Beer_LP.mp3`
- `DWF_Item_Beer_Use.mp3`
- `DWF_Paladin_Heal.mp3`
- `Game_CheckBox_Click.mp3`
- `Game_Crystal_Shields_Down.mp3`
- `Game_Crystal_Shields_Up.mp3`
- `Game_Rollover_Attack_Point.mp3`
- `Generic_Equip.mp3`
- `JiangHu_Ghost_Move.mp3`
- `JiangHu_PowerUp_Sword.mp3`
- `JiangHu_SwordGirl_Spawn.mp3`
- `JiangHu_release_to_move.mp3`
- `ORC_Chieftain_BigAttack.mp3`
- `Orc_Thorn_Fire.mp3`
- `UI_Front_End_Add_Game.mp3`
- `UI_Front_End_RefreshGame.mp3`
- `UI_Game_Chest_Tap_bk.mp3`
- `UI_Game_Deploy_Tile.mp3`
- `UI_Game_Gain_Point.mp3`
- `UI_Game_Item_Spin.mp3`
- `UI_Game_PlaceUnit_GameBoard.mp3`
- `UI_Game_PlaceUnit_TileTrack.mp3`
- `UI_Game_Turn_Over.mp3`
- `Unit_Attack.mp3`
- `Unit_Damage.mp3`
- `Unit_Death.mp3`
- `YourMove.caf`

</details>

**iOS `(iOS bundle) (top level)`: 7 files, 11 KiB**

- `GamesListTableViewCell.nib`
- `LICENSE.txt`
- `Notes`
- `OATestServer.rb`
- `README`
- `foo.sh`
- `itacticsfree-Info.plist`

**iOS `(iOS bundle) en.lproj`: 2 files, 1 KiB**

- `MainWindow-iPad.nib`
- `MainWindow.nib`

**iOS `(top level)`: 2 files, 0 KiB**

- `TurnProcessor.cfg`
- `TurnProcessor.cfg.dev`

**iOS `tempTextPackDir/Civ/Shaolin`: 3 files, 34 KiB**

- `DragonPearl.png` (-hd only)
- `PremiumTile_Movement.png` (-hd only)
- `ShaolinPotion.png` (-hd only)

**iOS `tempTextPackDir/Civ/Shaolin/BambooBlocker/Textures`: 4 files, 42 KiB**

- `BambooBlocker.png` (-hd only)
- `BambooBlocker_Cut.png` (-hd only)
- `BambooBlocker_Leaf.png` (-hd only)
- `BambooBlocker_Shadow.png` (-hd only)

**iOS `tempTextPackDir/Civ/Shaolin/Dragon/Textures`: 10 files, 274 KiB**

- `Dragon_ArmBack.png` (-hd only)
- `Dragon_ArmFront.png` (-hd only)
- `Dragon_Body1.png` (-hd only)
- `Dragon_Body2.png` (-hd only)
- `Dragon_Body3.png` (-hd only)
- `Dragon_HeadBottom.png` (-hd only)
- `Dragon_HeadTop.png` (-hd only)
- `Dragon_LegBack.png` (-hd only)
- `Dragon_LegFront.png` (-hd only)
- `Dragon_Tail.png` (-hd only)

**iOS `tempTextPackDir/Civ/Shaolin/Effects`: 1 file, 6 KiB**

- `Combo_Wisp.png` (-hd only)

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Effects/Textures</code>: 45 files, 597 KiB</summary>

- `ComboPotion_01.png` (-hd only)
- `ComboPotion_02.png` (-hd only)
- `ComboPotion_03.png` (-hd only)
- `Combo_Five.png` (-hd only)
- `Combo_Four.png` (-hd only)
- `Combo_KO.png` (-hd only)
- `Combo_Seven.png` (-hd only)
- `Combo_Six.png` (-hd only)
- `Combo_Slash1.png` (-hd only)
- `Combo_Slash2.png` (-hd only)
- `Combo_Slash3.png` (-hd only)
- `Combo_Slash4.png` (-hd only)
- `Combo_Slash5.png` (-hd only)
- `Combo_SlashKO.png` (-hd only)
- `Combo_Three.png` (-hd only)
- `Combo_Two.png` (-hd only)
- `Dragon_FlameBreath1.png` (-hd only)
- `Dragon_FlameBreath2.png` (-hd only)
- `Dragon_FlameBreath3.png` (-hd only)
- `Dragon_FlameBreath4.png` (-hd only)
- `Dragon_FlameBreath5.png` (-hd only)
- `Dragon_FlameBreath6.png` (-hd only)
- `Dragon_FlameBreath7.png` (-hd only)
- `HPDebuff_Arrow.png` (-hd only)
- `HPDebuff_Heart.png` (-hd only)
- `HPDebuff_PurpleGlow.png` (-hd only)
- `MoveDebuff_Arrow.png` (-hd only)
- `MoveDebuff_Footprints.png` (-hd only)
- `MoveDebuff_PurpleGlow.png` (-hd only)
- `PoisonFX_Cloud.png` (-hd only)
- `Poison_Arrow.png` (-hd only)
- `Poison_HelmBroken1.png` (-hd only)
- `Poison_HelmBroken2.png` (-hd only)
- `Poison_PurpleGlow.png` (-hd only)
- `Poison_ShieldBroken1.png` (-hd only)
- `Poison_ShieldBroken2.png` (-hd only)
- `RangeDebuff_Arrow.png` (-hd only)
- `RangeDebuff_PurpleGlow.png` (-hd only)
- `RangeDebuff_Reticle.png` (-hd only)
- `Swordwoman_Swipe.png` (-hd only)
- `Swordwoman_WindSlash.png` (-hd only)
- `TaoistCleanse01.png` (-hd only)
- `TaoistCleanse02.png` (-hd only)
- `TaoistCleanse03.png` (-hd only)
- `TaoistCleanse04.png` (-hd only)

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Monk/Textures</code>: 32 files, 186 KiB</summary>

- `Chn-Monk_EyesAngry.png` (-hd only)
- `Chn-Monk_EyesClosed.png` (-hd only)
- `Chn-Monk_EyesDead.png` (-hd only)
- `Chn-Monk_EyesHappy.png` (-hd only)
- `Chn-Monk_EyesHurt.png` (-hd only)
- `Chn-Monk_EyesNormal.png` (-hd only)
- `Chn-Monk_EyesSad.png` (-hd only)
- `Chn-Monk_HeadAngry.png` (-hd only)
- `Chn-Monk_HeadDead.png` (-hd only)
- `Chn-Monk_HeadHappy.png` (-hd only)
- `Chn-Monk_HeadHurt.png` (-hd only)
- `Chn-Monk_HeadNormal.png` (-hd only)
- `Chn-Monk_HeadTaunt.png` (-hd only)
- `Chn-Monk_HeadWince.png` (-hd only)
- `Chn-Monk_Helm.png` (-hd only)
- `Chn-Monk_LArm.png` (-hd only)
- `Chn-Monk_LArmUpgrade.png` (-hd only)
- `Chn-Monk_LLeg.png` (-hd only)
- `Chn-Monk_LShoulder.png` (-hd only)
- `Chn-Monk_Necklace.png` (-hd only)
- `Chn-Monk_RArm.png` (-hd only)
- `Chn-Monk_RArmUpgrade.png` (-hd only)
- `Chn-Monk_RLeg.png` (-hd only)
- `Chn-Monk_RShoulder.png` (-hd only)
- `Chn-Monk_RShoulderUpgrade.png` (-hd only)
- `Chn-Monk_Staff.png` (-hd only)
- `Chn-Monk_StaffUpgrade.png` (-hd only)
- `Chn-Monk_TorsoBottom.png` (-hd only)
- `Chn-Monk_TorsoBottomUpgrade.png` (-hd only)
- `Chn-Monk_TorsoTop.png` (-hd only)
- `Chn-Monk_TorsoTopUpgrade.png` (-hd only)
- `_MonkRef.png` (-hd only)

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Poisoner/Textures</code>: 33 files, 184 KiB</summary>

- `Chn-Poisoner_EyesAngry.png` (-hd only)
- `Chn-Poisoner_EyesClosed.png` (-hd only)
- `Chn-Poisoner_EyesDead.png` (-hd only)
- `Chn-Poisoner_EyesNormal.png` (-hd only)
- `Chn-Poisoner_EyesSad.png` (-hd only)
- `Chn-Poisoner_HairbandUpgrade.png` (-hd only)
- `Chn-Poisoner_HeadAngry.png` (-hd only)
- `Chn-Poisoner_HeadHappy.png` (-hd only)
- `Chn-Poisoner_HeadHurt.png` (-hd only)
- `Chn-Poisoner_HeadNormal.png` (-hd only)
- `Chn-Poisoner_HeadSad.png` (-hd only)
- `Chn-Poisoner_HeadTaunt.png` (-hd only)
- `Chn-Poisoner_HeadWince.png` (-hd only)
- `Chn-Poisoner_Knife.png` (-hd only)
- `Chn-Poisoner_KnifeUpgrade.png` (-hd only)
- `Chn-Poisoner_LArm.png` (-hd only)
- `Chn-Poisoner_LArmUpgrade.png` (-hd only)
- `Chn-Poisoner_LLeg.png` (-hd only)
- `Chn-Poisoner_LShoulder.png` (-hd only)
- `Chn-Poisoner_LShoulderUpgrade.png` (-hd only)
- `Chn-Poisoner_Ponytail.png` (-hd only)
- `Chn-Poisoner_RArm.png` (-hd only)
- `Chn-Poisoner_RArmUpgrade.png` (-hd only)
- `Chn-Poisoner_RLeg.png` (-hd only)
- `Chn-Poisoner_RShoulder.png` (-hd only)
- `Chn-Poisoner_RShoulderUpgrade.png` (-hd only)
- `Chn-Poisoner_TorsoBottom.png` (-hd only)
- `Chn-Poisoner_TorsoBottomUpgrade.png` (-hd only)
- `Chn-Poisoner_TorsoTop.png` (-hd only)
- `Chn-Poisoner_TorsoTopUpgrade.png` (-hd only)
- `Chn-Poisoner_Veil.png` (-hd only)
- `Chn-Poisoner_VeilUpgrade.png` (-hd only)
- `_PoisonerRef.png` (-hd only)

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Shadow/Textures</code>: 26 files, 162 KiB</summary>

- `Chn-Shadow_EyesAngry.png` (-hd only)
- `Chn-Shadow_EyesClosed.png` (-hd only)
- `Chn-Shadow_EyesDead.png` (-hd only)
- `Chn-Shadow_EyesHappy.png` (-hd only)
- `Chn-Shadow_EyesHurt.png` (-hd only)
- `Chn-Shadow_EyesNormal.png` (-hd only)
- `Chn-Shadow_EyesSad.png` (-hd only)
- `Chn-Shadow_Hat.png` (-hd only)
- `Chn-Shadow_HatPaper.png` (-hd only)
- `Chn-Shadow_HatTail.png` (-hd only)
- `Chn-Shadow_HatUpgrade.png` (-hd only)
- `Chn-Shadow_HeadHurt.png` (-hd only)
- `Chn-Shadow_HeadNormal.png` (-hd only)
- `Chn-Shadow_LArm.png` (-hd only)
- `Chn-Shadow_LArmUpgrade.png` (-hd only)
- `Chn-Shadow_LShoulder.png` (-hd only)
- `Chn-Shadow_LShoulderUpgrade.png` (-hd only)
- `Chn-Shadow_RArm.png` (-hd only)
- `Chn-Shadow_RArmUpgrade.png` (-hd only)
- `Chn-Shadow_RShoulder.png` (-hd only)
- `Chn-Shadow_RShoulderUpgrade.png` (-hd only)
- `Chn-Shadow_TorsoBottom.png` (-hd only)
- `Chn-Shadow_TorsoBottomUpgrade.png` (-hd only)
- `Chn-Shadow_TorsoTop.png` (-hd only)
- `Chn-Shadow_TorsoTopUpgrade.png` (-hd only)
- `_ShadowRef.png` (-hd only)

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Sword/Textures</code>: 31 files, 189 KiB</summary>

- `Chn-Sword_EyesAngry.png` (-hd only)
- `Chn-Sword_EyesClosed.png` (-hd only)
- `Chn-Sword_EyesDead.png` (-hd only)
- `Chn-Sword_EyesHurt.png` (-hd only)
- `Chn-Sword_EyesNormal.png` (-hd only)
- `Chn-Sword_EyesSad.png` (-hd only)
- `Chn-Sword_HeadAngry.png` (-hd only)
- `Chn-Sword_HeadHappy.png` (-hd only)
- `Chn-Sword_HeadHurt.png` (-hd only)
- `Chn-Sword_HeadNormal.png` (-hd only)
- `Chn-Sword_HeadSad.png` (-hd only)
- `Chn-Sword_HeadTaunt.png` (-hd only)
- `Chn-Sword_HeadWince.png` (-hd only)
- `Chn-Sword_Helm.png` (-hd only)
- `Chn-Sword_LArm.png` (-hd only)
- `Chn-Sword_LArmUpgrade.png` (-hd only)
- `Chn-Sword_LLeg.png` (-hd only)
- `Chn-Sword_LShoulder.png` (-hd only)
- `Chn-Sword_LShoulderUpgrade.png` (-hd only)
- `Chn-Sword_RArm.png` (-hd only)
- `Chn-Sword_RArmUpgrade.png` (-hd only)
- `Chn-Sword_RLeg.png` (-hd only)
- `Chn-Sword_RShoulder.png` (-hd only)
- `Chn-Sword_RShoulderUpgrade.png` (-hd only)
- `Chn-Sword_TorsoBottom.png` (-hd only)
- `Chn-Sword_TorsoBottomUpgrade.png` (-hd only)
- `Chn-Sword_TorsoTop.png` (-hd only)
- `Chn-Sword_TorsoTopUpgrade.png` (-hd only)
- `Chn-Sword_Weapon.png` (-hd only)
- `Chn-Sword_WeaponUpgrade.png` (-hd only)
- `_SwordwomanRef.png` (-hd only)

</details>

<details><summary>iOS <code>tempTextPackDir/Civ/Shaolin/Taoist/Textures</code>: 30 files, 167 KiB</summary>

- `Chn-Taoist_EyesAngry.png` (-hd only)
- `Chn-Taoist_EyesClosed.png` (-hd only)
- `Chn-Taoist_EyesDead.png` (-hd only)
- `Chn-Taoist_EyesHappy.png` (-hd only)
- `Chn-Taoist_EyesHurt.png` (-hd only)
- `Chn-Taoist_EyesNormal.png` (-hd only)
- `Chn-Taoist_EyesSad.png` (-hd only)
- `Chn-Taoist_Hat.png` (-hd only)
- `Chn-Taoist_HeadAngry.png` (-hd only)
- `Chn-Taoist_HeadHappy.png` (-hd only)
- `Chn-Taoist_HeadHurt.png` (-hd only)
- `Chn-Taoist_HeadNormal.png` (-hd only)
- `Chn-Taoist_HeadSad.png` (-hd only)
- `Chn-Taoist_HeadTaunt.png` (-hd only)
- `Chn-Taoist_LArm.png` (-hd only)
- `Chn-Taoist_LArmUpgrade.png` (-hd only)
- `Chn-Taoist_LLeg.png` (-hd only)
- `Chn-Taoist_LShoulder.png` (-hd only)
- `Chn-Taoist_Mirror.png` (-hd only)
- `Chn-Taoist_RArm.png` (-hd only)
- `Chn-Taoist_RArmUpgrade.png` (-hd only)
- `Chn-Taoist_RLeg.png` (-hd only)
- `Chn-Taoist_RShoulder.png` (-hd only)
- `Chn-Taoist_RShoulderUpgrade.png` (-hd only)
- `Chn-Taoist_TorsoBottom.png` (-hd only)
- `Chn-Taoist_TorsoBottomUpgrade.png` (-hd only)
- `Chn-Taoist_TorsoTop.png` (-hd only)
- `Chn-Taoist_TorsoTopUpgrade.png` (-hd only)
- `Chn-Taoist_Weapon.png` (-hd only)
- `Chn-Taoist_WeaponUpgrade.png` (-hd only)

</details>
