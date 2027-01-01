# Hero Academy reverse-engineering notes

Target: `Payload/itactics.app/itactics`, armv7 Mach-O, Hero Academy v1.4.7
(bundle `com.robotentertainment.itactics`), built with Xcode 6.1 / iOS 8.1 SDK.
Objective-C + UIKit shell (menus, `.nib` files) around a C++ engine
(`libstdc++`-linked) that renders the board via cocos2d-x. Goal of this
project: reimplement the game to run on modern hardware, starting with
local single-player (challenges/puzzles), multiplayer server later.

## Reopening the analysis

The Ghidra project lives in `re/ghidra_project/` (gitignored — 577MB,
regeneratable). To rerun any script:

```
GHIDRA=~/Documents/ghidra_12.1.3_PUBLIC/support/analyzeHeadless
"$GHIDRA" re/ghidra_project HeroAcademy \
  -process itactics -noanalysis \
  -scriptPath re/scripts \
  -postScript <ScriptName>.java
```

`-noanalysis` skips re-running the (slow, ~10min) full auto-analysis, which
is already done and saved in the project. Function creations, renames, etc.
from prior script runs persist in the project database.

If the project directory is ever lost, regenerate it with a plain `-import`
(no `-process`) of `Payload/itactics.app/itactics`, then rerun the scripts
in `re/scripts/` in this order: `DumpFunctionIndex.java` (baseline),
`MapClassVtables.java` (vtable recovery), then whichever `Decompile*.java`
scripts are needed.

**Java source gotcha**: when writing new scripts, never embed a literal
`\0` escape in a Java string — it was observed to produce a genuine raw NUL
byte in the written file (cause unconfirmed, possibly a content-pipeline
issue), which corrupts the file for every text tool and fails javac with
"illegal character". Build NUL-terminated byte patterns via array
default-initialization instead (see `MapClassVtables.java`).

## Key technique: recovering C++ classes without symbols

The binary is stripped (`nm` shows 4 defined symbols total), but Objective-C
runtime metadata survives fully intact, and C++ RTTI type-name strings
survive as data even though their symbol-table entries are gone.

- **Objective-C**: `otool -ov` (or install `class-dump`) recovers all 524
  ObjC classes with full method signatures directly — Ghidra's default
  auto-analysis (Objective-C Message Analyzer / Type Metadata Analyzer)
  also names these correctly out of the box.
- **C++**: Ghidra's official `RecoverClassesFromRTTIScript.java` /
  `RTTIGccClassRecoverer` does NOT work here — its `isGcc()` compiler
  detection checks for a PE/ELF `.comment` section containing literal
  `"GCC:"` bytes, which a Clang-built Mach-O binary will never have, so it
  silently bails (`createRecoveredClasses()` returns 0 typeinfos found).
  Rather than patch that prototype-status script's internals further,
  `re/scripts/MapClassVtables.java` walks the Itanium C++ ABI layout
  directly:
  1. Search memory for the mangled RTTI name string. **Important**: this
     is the length-prefixed mangled form, e.g. class `GameBoard` (9 chars)
     is stored as literal bytes `"9GameBoard"`, not `"GameBoard"` alone.
  2. Ghidra has never typed these bytes as pointers, so its cross-reference
     database is empty here — `getReferencesTo()` finds nothing even
     though the raw bytes numerically encode a real pointer. Do a raw
     4-byte little-endian value scan instead (`findPointersTo` in the
     script) to find what points at the name string → that's the
     `typeinfo` struct's name field (typeinfo address = that field's
     address − 4).
  3. Raw-scan again for pointers to the typeinfo struct → those are each
     class's vtable's typeinfo slot; the vtable's function pointers start
     immediately after it.
  4. Vtable entries are ARM/Thumb function pointers with the low bit set
     (interworking convention) — mask bit 0 before use. Most were never
     auto-discovered by Ghidra (nothing pointed at them through a typed
     reference), so `disassemble()` + `createFunction()` on demand.

  This recovered real vtables (and therefore real, decompilable functions)
  for 18 core engine classes — see `re/findings/class_vtables.txt`.
  `re/findings/cpp_classnames.txt` has ~119 validated class names total
  (extracted via `strings` + a length-prefix check), most not yet mapped
  to vtables.

  **Caveat**: several small classes (`ActionResultInfo`, `CandidateAction`,
  `Database`, `BuffEffect`, `AuraEffect`, `DeployZone`, `DeployInfo`,
  `ProtoEntity`, `ProtoGameBoard`, `ProtoAttackInfo`, `AllyAbilityInfo`)
  turned out to have _only_ a virtual destructor in their vtable — no
  other virtual methods. Their real behavior is in non-virtual member
  functions, which this vtable-walk technique cannot find. Not yet solved;
  see Open questions below.

## Architecture map (confirmed so far)

- **Third-party noise in the ObjC layer** (safe to ignore/replace, not
  reverse-engineer): `ASI*` (ASIHTTPRequest), `Mobclix*`/`Axonix*`/`GAD*`
  (three different ad SDKs), `Flurry*` (analytics), Facebook SDK, `SBJ*`
  (SBJson). Roughly a third of the 524 ObjC classes.
- **First-party engine (C++)**: `GameBoard`, `Entity`, `EntityGrid`,
  `Game`, `Player`, `CandidateAction`, `ActionResultInfo`,
  `ActionLinkEntities`, `Database`, `RNG`, plus data/config classes
  (`Proto*`, `DeployZone`, `DeployInfo`, `BuffEffect`, `AuraEffect`,
  `AllyAbilityInfo`).
- **Puzzle/challenge scripting layer**: `Puzzle*Trigger` / `Puzzle*Result`
  classes + `PuzzleDialogManager` (60 virtual methods — the orchestrator).
  This is an event-driven tutorial/scripting DSL; the XML vocabulary
  (`onKO`, `onAPRemaining`, `onUnitAttacked`, `showDialog`, `sendTag`,
  `victory`, etc. — 33 tags total, enumerated in
  `re/findings/undef_syms.txt`'s sibling analysis) maps 1:1 onto these
  class names. It's an _observer_ layer watching real gameplay events for
  tutorial purposes, not itself the rules engine.
  - **`onKO`** (`PuzzleKOTrigger`, confirmed 2026-10-04; vtable `0x524cdc`
    found through its RTTI type descriptor `0x59bb44`). Parse (`0x4a4010`)
    stores `protoName` at `+0x14` and `count` at `+0x34`, which defaults
    to -1 when absent, and zeroes its own counter `+0x30`. On each
    knockout (`0x4a4190`), a trigger with a `protoName` ignores a unit
    whose type isn't named that. Otherwise the counter goes up, and the
    trigger fires when `count` is -1 (every matching knockout) or the
    counter equals `count`. Slot 2 (`0x4a4200`) zeroes the counter, and
    slot 12 (`0x4a4210`, its onUndo) calls slot 2. Setting a section
    resets its triggers. Any undo or reset of the turn does too: the
    undo buttons' handler (`0x47ebe3`) calls `FUN_0049fac0`, which gives
    every section slot 12, and an active section (`0x4a3060`, `+0x30`)
    passes it to each trigger. So after an undo the knockouts still on
    the board stop counting, and a board that needs all its enemies down
    can only be won from a full reset of the turn. The undo itself
    (`FUN_00457a90`) snaps each undone action back, newest first
    (`FUN_0042af30` at `0x457dae`). It re-runs none of the actions kept,
    and the handler zeroes the counters after it returns, so nothing
    counts them again. 18 shipped scripts use `protoName` ("Crystal",
    "knight", "wizard"), all to win, and puzzle005 has a bare `<onKO>`.

    Ported in `client/src/puzzle-engine.ts` (2026-11-11): each `<onKO>`
    has its own count. It's zeroed when its section is set, and goes up
    for each knockout since the last check, read off the rise in the
    rules' `koCount`/`koCountByType`, which only count up (a revive takes
    nothing back). It fires when the count equals `count`, or on every
    knockout without one. Bodies the board starts with are left out (the
    baseline is taken in `start()`).

    **Not copied: the undo's reset** (the user's call, 2026-11-12, after
    Easily Distracted, challenge518, wouldn't end once a stray teleport had
    been taken back). It reads as a bug the original never fixed. The
    remake's undo puts each `<onKO>` and `<onUnitHealed>` count back to
    what it was before the action it takes back. The controller keeps
    `PuzzleEngine.saveCounts()` in every undo step and hands it to
    `restoreCounts()`. A reset of the turn puts back the turn's first, and
    a section being set still starts them again.

    Nothing but a reset takes the counter down: a revive (a heal, the potion,
    Soul Harvest) doesn't undo a knockout. The remake's rules used to
    take one off `koCount` for each revive, so on challenge521 "Get Up!"
    the potion and the shaman's chain (three revives) left it at -3, and
    the three winning knockouts only brought it back to 0. Fixed
    2026-11-11: `koCount` only counts up, as `koCountByType` already did.
  - **`onUnitHealed`** (`PuzzleHealTrigger`, confirmed 2026-11-11; vtable
    `0x524bec`, RTTI type descriptor `0x59bbd4`). Six Super Challenge
    Pack boards win with it (504, 508, 512, 513, 517, 528), all with
    `threshold="1.0"`, and with a `count` (number of heroes) or a
    `protoName` (the chieftain, the heavy).
    - Parse (`0x4a3a30`): `protoName` into `+0x14`, `threshold` (atof)
      into float `+0x30` (0.0 if absent), `count` (atoi) into `+0x38`
      (-1 if absent), counter `+0x34` zeroed.
    - Count (vtable slot 5, `0x4a3c50`), handed each action: for every
      record (`action+0x50`) whose HP fraction after (`+0x14`) is above
      its fraction before (`+0x10`) and at least `threshold`, of type
      `protoName` if one is set, the counter goes up, and the trigger
      fires when `count` is -1 or the counter equals it. Either side's
      units count.
    - The fractions are HP over max HP with gear (`FUN_0044dbf0`). A
      record's before is taken as the record is made (the constructor
      `0x429eb0` calls `FUN_0042a050`, `0x42a0cb`), the first time the
      action touches the unit; its after once the action is done
      (`FUN_0042d270`, `0x42d324`, every record). A deploy's record is
      made before the unit is placed, but a unit starts on its full
      Hitpoints (`FUN_00443300`, `0x443354`), so a deploy is full to full
      and never counts.
    - Who hands it actions: `FUN_0049f7b0(action)`, from the action
      visuals' sequencing (`0x42a962`, `0x42aa60`) and `FUN_00457720`
      (`0x457d59`). It also raises onKO (slot 6) for a record that went
      from above 0 to 0 or below, and onStomp (slot 7) for one with the
      stomp flag (`+0x34`), then gives the action to every section's
      slot 5 (`PuzzleSectionTrigger` vtable `0x524a84`; `0x4a2e30`
      passes it on to the section's triggers when it's active).
    - Reset (slot 2, `0x4a3c40`, counter to 0). Two callers: a section
      being set, which resets every trigger in it (`FUN_0049d360` calls
      the section's slot 2, `0x4a2d50`, unless it's already active), and
      undo: the heal and KO triggers' onUndo (slot 12, `0x4a4210`) is
      their reset. The original's undo restores a snapshot (`FUN_0042af30`)
      rather than replaying the turn, so an undo forgets every heal
      counted before it, not just the one it takes back.

    Ported in `client/src/puzzle-engine.ts`: each check (one per action)
    compares every unit's HP fraction with the last check's. Unlike the
    original, an undo puts its count back to before the undone action
    rather than zeroing it, the same as onKO's (see above).
- **Backend**: `TurnProcessor.cfg` shows the original game talked to a
  RabbitMQ/AMQP backend (`localhost:5672`, exchange/queue
  `HA_TurnProcessor`) for authoritative turn resolution — this was an
  online, server-authoritative async-multiplayer game. That backend is
  presumably dead. Deferred per current plan (local-only first).
- **Rendering**: cocos2d-x board (`GameScene`, `ConfirmLayer`,
  `MessageLayer`, etc. — C++ RTTI names, not ObjC) bridged to the engine
  via explicit `Cocos*Link` classes (`CocosEntityLink`,
  `CocosGameBoardLink`, `CocosTileChestLink`, etc.) — clean separation
  between rules engine and presentation, worth mirroring in the rebuild.
  Native UIKit is used only for surrounding menus (`.nib` files).
- **Animation**: `.Puppet` / `.PuppetAnim` files (in `Gear/`, `Effects/`)
  are **plain XML**, not a binary format — no reversing needed, just
  parsing. Matches `PuppetInstance`/`PuppetTag*` engine classes.

## Combat/targeting system (from decompiling `GameBoard`'s largest methods)

Decompiled output: `re/findings/decompiled_core.c` (small classes, mostly
destructor boilerplate — dead end, see caveat above),
`re/findings/decompiled_ranked.c` (top 25 functions by size across all
mapped classes — the real payload), `re/findings/decompiled_helpers.c`
(range/validity predicates called from the above).

- `FUN_000f44cc` (GameBoard, 3458 bytes — by far the largest function
  found) computes and highlights valid **deployment** tiles: a `switch` on
  the hand-tile's deploy-type/role, each case looping over every board
  tile (`param[9] × param[10]` = board width × height fields), calling a
  role-specific validity predicate, then setting highlight color to white
  `(0xff,0xff,0xff)` and tagging the tile with a state code. The `default:`
  case literally prints `"UNIMPLEMENTED DEPLOY TYPE"` to `cout` —
  confirms the switch is over hand-tile category (unit / equipment /
  potion / scroll, matching `civs.xml`'s `tileAllocation` categories).
- **Movement range is precomputed, not computed live per tile.**
  `FUN_000f2ce8` + a small `std::vector`-accessor cluster
  (`FUN_000f6600`/`f660c`/`f6624`/`f663c`) read from a cached list of
  reachable-tile indices — implies a BFS/Dijkstra pathfinding pass run
  once per selection, cached, then just iterated for highlighting.
- **Attack range = Manhattan distance + a real line-of-sight raycast.**
  `FUN_0010b54c` (~450 lines, the largest helper) computes `abs(dx)`,
  `abs(dy)` against range stats; `FUN_0010c05c` walks the straight line
  between attacker and target one grid cell at a time (`FUN_000f6a8c` as
  the loop-continue test on a 2-field coordinate struct, direction
  normalized via `sign(dx)=dx/abs(dx)` through `_abs`/`__divsi3`,
  step-by-step via `FUN_000f6678`), checking each intermediate tile's
  `IsOccupied` flag (`FUN_001003cc`) as an obstruction. This is a genuine
  LOS check, not just a range formula.
- **Abilities/buffs are looked up by string name** against a global
  registry (`PTR_DAT_0074c178`, via `FUN_000b2294(registry, name)`), with
  the result cached in a function-local static (`__cxa_guard_acquire`
  idiom). Confirmed names so far: `"shield"`, `"spottingBuff"` (likely a
  stealth/fog-of-war vision mechanic), `"Structure"` (entity-type check).
  More are almost certainly findable by searching for the same
  `__ZNSsC1EPKcRKSaIcE(dest, "<name>", allocator)` construction pattern.
- **Hardcoded special case for `"tf2a-engineer"`** in deploy-validity
  logic (`FUN_0010ad2c`) — the TF2-crossover Engineer unit has bespoke
  placement rules, presumably for its buildable structure. Confirms the
  engine has per-unit special cases beyond the general rule set — worth
  grepping for more such string-gated special cases before assuming the
  data-driven rules in `database.xml`/`civs.xml` are the whole story.
- **Candidate-action generation/caching pattern**: `FUN_000f56dc` /
  `FUN_000f5d40` both iterate all board entities (via GameBoard's own
  vtable slots `+0x4c` = count, `+0x50` = get-at-index), run a predicate
  per entity, and get-or-create a cached wrapper object (`FUN_0014d86c`
  cache lookup, `__Znwm(0xd8)` + `FUN_0013e01c` constructor if missing) —
  this is where `CandidateAction` objects actually get created despite
  that class's own vtable being just a destructor pair. One variant takes
  a team filter, the other doesn't (likely deploy vs. attack candidate
  generation).
- **Highlight state encodes _why_, not just _that_.** `FUN_0011bd3c`
  returns a small code (0/1/4 observed) fed into
  `FUN_0011bcf8(entity, flag, mode)`, which does the actual tile-state
  write — move-range, in-range-no-LOS, and in-range-with-LOS are visually
  and semantically distinct, not one boolean.

## Steam build (`HeroAcademySteam/`, x86 Windows PE)

A second target: `HeroAcademySteam/HeroAcademy.exe`, found via internet
archive and committed by the user. Same cross-platform C++ core as the iOS
build (`database.xml`/`settings.xml`/`civs.xml`/every `Puzzles/*.xml` are
**byte-identical** between the two — confirmed via `diff`), but x86 decompiles
far more cleanly than ARM Thumb, and this build ships `libcocos2d.dll`,
CEF (an embedded `html/` menu UI in plain JS — checked, no game logic there,
menu chrome only), and, critically, a **plain-text** `Localizable.strings`
(`itactics/en.lproj/`) — the iOS copy of this exact file is a compiled binary
plist we couldn't read; this one isn't. It shipped as UTF-16LE (genstrings'
output), which plain `grep` misses; the repo's copies (every language's) are
converted to UTF-8, text unchanged, so a plain `grep` works on them now. Real challenge
dialog text is now in `remake/src/strings.js` instead of guessed placeholders.

### It's SteamStub-DRM-wrapped — unpack before analyzing

`HeroAcademy.exe` as distributed is wrapped in Valve's SteamStub DRM: the
real code is encrypted on disk and only decrypted in memory at runtime.
Static disassembly of the wrapped exe produces syntactically-valid but
semantically-nonsensical x86 (`INT1`, `RETF`, huge random immediates,
even at the program's own entry point) — Ghidra's full auto-analysis only
found 328 functions in a 5MB binary, which is implausibly low. Tell-tale
signs, if this comes up again: an executable section named `.bind` (not a
standard MSVC output section), and garbage disassembly _at the entry point
specifically_ (developer-applied protection is never applied there; a whole-
file wrapper always is).

**Fix**: [Steamless](https://github.com/atom0s/Steamless) (open-source,
actively maintained, the standard tool for this). It's .NET Framework 4.5.2,
not modern cross-platform `dotnet` — run the CLI build under Mono:

```
brew install mono
# download+unzip a Steamless release, then, since Steamless.API.dll and the
# Variant*.dll plugins ship in Plugins/ but the CLI's default assembly
# resolution doesn't look there:
cp Plugins/*.dll .
mono Steamless.CLI.exe /path/to/HeroAcademy.exe
```

Auto-detected as **SteamStub Variant 2.1**, unpacked cleanly in one shot,
confirmed `.bind` section removed. Output is 4.47MB (down from 5.03MB —
the wrapper wrapper/loader code and embedded `SteamDRMP.dll` payload are
gone). Verified independently after unpacking, not just trusted from
Steamless's own success message: entry point disassembles to a normal MSVC
prologue (GS stack-cookie setup, SEH frame registration) and full
auto-analysis now finds **3,916** functions (vs. 328 before) — same order
of magnitude as expected for a binary this size. The persisted unpacked
copy is `re/HeroAcademy.unpacked.exe`; project is
`re/ghidra_project_steam_unpacked/` (gitignored, regenerate via a plain
`-import` of that exe if lost — original packed-binary project,
`re/ghidra_project_steam/`, is kept too but not useful for decompilation).

### MSVC RTTI recovery (the x86 analog of the ARM technique above)

Ghidra's official `RecoverClassesFromRTTIScript.java` doesn't work here
either, but for a different and more mundane reason than the ARM case: its
internal `CreateTypeDescriptorBackgroundCmd` throws `"TypeDescriptor data
type model is only valid for Visual Studio windows PE"` on every single
candidate — on a binary Ghidra itself identifies as `compilerSpecID=windows`,
`executableFormat=Portable Executable (PE)`. Reproduces identically on both
the packed and unpacked exe, so it's an independent Ghidra bug/limitation,
not a packing artifact. Didn't debug further since the manual approach
(below) already works.

The error log is actually useful, though: it names every `TypeDescriptor`
address it tried and failed to format (682 of them,
`re/scripts/ReadTypeDescriptors.java` extracts the list from the log
directly). MSVC 32-bit RTTI layout, walked manually exactly like the ARM
Itanium case:

1. `TypeDescriptor` = `pVFTable(4) + spare(4) + mangledName` (NUL-terminated
   `.?AV<Name>@@`-style string right after the 8-byte header — a _different_
   mangling scheme than Itanium's length-prefix one, see
   `re/scripts/ReadTypeDescriptors.java` + the standalone Python demangler
   used to clean these up, `demangle_msvc.py` — reimplemented rather than
   fighting Ghidra's `MicrosoftDemangler` API, which threw on every one of
   the 680 successfully-read names for unclear reasons). Recovered
   **674 unique class names** this way — `re/findings/steam_classnames_unique.txt`
   (raw mangled + address: `steam_classnames.txt`; demangled + address:
   `steam_classnames_demangled.txt`).
2. Unlike Itanium (vtable slot points _directly_ to the typeinfo object),
   MSVC has one more hop: vtable[-1] points to an `RTTICompleteObjectLocator`
   (`signature, offset, cdOffset, pTypeDescriptor, pClassDescriptor` — all
   4-byte fields), whose `pTypeDescriptor` (locator+12) points to the
   `TypeDescriptor`. Both hops are absolute VAs on 32-bit (not RVAs — that's
   more of an x64 thing), so the same raw-4-byte-scan (`findPointersTo`)
   technique from the ARM work applies unchanged, just with different
   offsets. `re/scripts/MsvcVtableWalk.java`: TypeDescriptor address →
   (scan for pointer, −12) → locator address → (scan for pointer, +4) →
   real vtable start. No thumb-bit masking needed (plain x86 addresses).
   Results: `re/findings/steam_vtables.txt`.

This recovered **all our previously-known engine classes** plus new ones
not seen on the ARM side: `Graveyard`, `TileChest`, `TileRack` are
confirmed `EntityGrid` subclasses (siblings of `GameBoard`) via the
`boost::serialization` `void_caster_primitive<X, EntityGrid>` casting
templates that got pulled in as a side effect of demangling. Also confirms
the multiplayer wire format: `ServerTurn` and `ServerGameCommand` are
serialized via `boost::archive::binary_oarchive` — this is almost certainly
what actually goes over the AMQP connection to `HA_TurnProcessor`
(see `TurnProcessor.cfg` above).

### What decompiling the recovered vtables found

`re/scripts/SteamRankDecompile.java` (rank-by-size + decompile-all, same
pattern as the ARM `RankAndDecompile.java`) against `GameBoard`, `Entity`,
`CandidateAction`, `ActionResultInfo`'s vtables → `re/findings/steam_decompiled.c`

- `steam_function_ranking.txt`. Same **virtual = presentation, non-virtual =
  rules** pattern as the ARM binary holds here too (confirmed independently on
  a completely different compiler/architecture, which makes it a real
  architectural fact about the codebase, not a decompilation artifact):
  `CandidateAction` and `ActionResultInfo` are still destructor-only in their
  vtables even on this build, and `GameBoard`/`Entity`'s largest _virtual_
  methods are cocos2d-x animation/selection-feedback code (`CCScaleTo`,
  `CCEaseOut`, touch-to-scene coordinate conversion), not combat math.

Two genuine new rules-engine findings, both non-virtual helpers reached via
a shared `GameBoard` vtable+0x54 "is this tile a valid candidate" callback:

- **AOE splash targeting** (`FUN_00453320`): iterates a bounding box from
  `center − radius` to `bound + radius`, rows outer (y ascending) and
  columns inner (x ascending), and gates each tile on
  `abs(dx) + abs(dy) <= radius` _only when_ its boolean parameter is set —
  otherwise every tile in the box qualifies. That boolean is
  `AttackInfo + 0x52`, `AOEUsesGridDistance` (confirmed 2026-09-26 from the
  chain gather's call, see below): a full square by default, a Manhattan
  diamond for `voidmonk`/the shaman. Passing tiles get pushed into a
  `std::vector` via the callback's result. (An earlier version of this note
  had the flag the wrong way round.)
- **Line-of-sight path collection** (`FUN_00453500`): walks from one point
  to another (whichever is greater lexicographically becomes the end,
  suggesting order-independence), same per-tile callback + vector collection
  pattern. Not what decides whether a shot is blocked. That's
  `FUN_0044f440`, see "Ranged attack blocking" below.

### Damage formula: fully recovered — Defense/Resist are percentages

**Resolved 2026-09-23 from raw x87 disassembly** (`/usr/bin/objdump -d
--x86-asm-syntax=intel` on `re/HeroAcademy.unpacked.exe`, no Ghidra needed).
The analysis further down is kept as history, but two of its conclusions
were wrong, both for the same reason the heal formula was first missed
(the decompiled C drops x87 arithmetic):

- The mitigation constant at `0x52c1a8` is **not 2.0**. The instruction is
  `fmul qword ptr [0x52c1a8]` — a _double_, bytes `00 00 00 40 e1 7a 84 3f`
  = `0.009999999776` (`0.01f` widened). Its low 4 bytes happen to read as
  the float `2.0`, which is where the earlier "direct memory read" went
  wrong. So `FUN_0044d5d0`/`FUN_0044d7c0` return
  `min(1.0, stat * 0.01)` as a float32 — the fraction of damage blocked.
- `param_2` (the incoming damage) is **not overwritten** in
  `FUN_00448a70`. The real sequence at `00448aba`:
  `fild [ebp+8]` (incoming) / `call 44d5d0` / `fld1; fsubrp` (1 - m) /
  `fmul [ebp-0x34]` / `call 4f30a0` (`_ftol2_sse`, truncates). `DE E1` is
  FSUBRP ST(1),ST(0) per the Intel manual, i.e. `1 - m`, not `m - 1`.

The whole attack path, `FUN_004460d0` (the unit-attack resolver; the
`FUN_0042bb40` site at `0042c5db` is the raw-Power spell/power path):

```
P        = FUN_0044d140 (effective power): base Power
           + trunc(100 * PremiumBonus) on a Power square      (FUN_0048b1e0, additive)
           -> each buff's effects in order, trunc after each   (FUN_0048ce00)
           -> round to the nearest 5: floor(P/5 + 0.5) * 5
incoming = trunc(P * float32(meleeOrRanged * aoeFalloff * chainFactor
                  * backstab * pierce * crystalMult) + intBonus)
if incoming < 1: no damage
stat     = Defense|Resist + buffs + auras + trunc(20 * PremiumBonus) on its square
damage   = trunc(incoming * (1 - float32(min(1, stat * 0.01))))   (+ crystal assault flat add)
HP lost  = nearest multiple of 5 of damage, capped at the HP left    (FUN_004490e0)
```

**Every HP change lands on a multiple of 5** (found 2026-09-23 after the
user saw the original's wizard chain do 200 / 150 / **110**, where the
formula above gives 112). All nine HP-changing call sites go through the
pool mutator `FUN_004490e0`: damage (`FUN_00448a70` passes `-damage`), heal,
binding heal, revive, leech, spells and max-HP changes. It does
`floor(delta / 5 + 0.5) * -5.0` (the constant at `0x52c5e0` is **-5.0**) and
clamps the result to `[0, maxHP]`. Its setter `FUN_00449180` rounds the new
HP to 5 again. A puzzle's `healthFraction` start (`FUN_00477630`) is
`trunc(maxHP * fraction)` rounded the same way, and knocks the unit out at 0. Leech (`0044768f`) is `trunc(sum of HP actually removed * leechPercentage *
FUN_0044e260)`. That last factor is TeamBonus, 1.0 for everything shipped.
Crystals (`+0x199 & 4`) and `<Inanimate/>` targets (`+0x19e & 8`) don't
count toward the sum (`0x447353`-`0x447371`; iOS `0x110a06`-`0x110a5e`, the
same two flags at `+0xa9` and `+0xae`), so an attack on a crystal leeches
nothing. Ported 2026-12-26 (`rules/src/combat.ts` `resolveHits`'
`leechable`).

`stat` is never floored, so negative Defense/Resist amplifies damage —
which is what `poisonerDebuff`/`physicalWeaknessDebuff` (-50) and
`tf2-jarate` (-175, i.e. x2.75) are for. Premium-tile enum (string table at
`0048a730`): Power 0, Defense 1, Score 2, ScoreMultiplier 3,
VictoryDamageAdd 4, VictoryDamageSubtract 5, Speed 6, Teleporter 7,
CrystalSpikes 8, Resist 9, SendTrain 10. `EntityTypeInfo`'s constructor
(`0048ea29`) defaults PremiumBonus 1.0, TeamBonus 1.0, HealRangeMultiplier
1.0, **RoleBonus 0.0** (the client loader defaults RoleBonus to 1.0; no
shipped healer lacks the tag, so it doesn't bite yet).

`AttackInfo` offsets (tag -> store, from the parser `FUN_0048dd80`):
melee/rangedDamageMultiplier `0x4`/`0x8`, knockback `0x14`, pierceMultiplier
`0x20`, chainRadius/Jumps/Falloff `0x2c`/`0x30`/`0x34`, leechPercentage
`0x40`, assaultBoost `0x44`, cutdownBonus `0x48`, AOEDamageConservation
`0x4c`, execute `0x74` (sets the flat bonus to 1,000,000), whirlwind `0x75` (flat AoE falloff
instead of conservation^distance), enragePowerBoost/Threshold `0x78`/`0x7c`,
RepeatedAttackBonus `0xa4`, BackstabMultiplier `0xac`. The chain factor per
hop is `(RoleBonus * 0.1 + 1) * chainFalloff`. Implemented in
`rules/src/queries.ts` `mitigate()` / `buffs.ts` `effectiveStat()` /
`combat.ts` `resolveHits()`; the conditional bonuses (assault, enrage)
are not yet. Cutdown and execute are (next two sections), and so are
auras, pierce, repeated attacks and backstabs (their own sections).

### The axe thrower's cut-down bonus (confirmed 2026-10-12)

The axe thrower's ShortHelp says "Deals 200 extra damage to enemies above
50% health. (25% for crystals)". Read from raw disassembly, the binary
agrees:

- **Data.** `<AttackInfo cutdownBonus="200"/>` is read with `strtol`
  (`0x48e2bb`) into AttackInfo `+0x48`, an int. Only the axe thrower has one.
- **When.** For each unit an attack hits, the resolver `FUN_004460d0` asks
  `FUN_0044e610(-1.0)` about that unit (`[ebp-0xbc]`, the unit hit, not the
  one aimed at) at `0x446d20`. That's the same Wounded test as the rest pose
  (see "Hit reactions and big attacks"). It compares float32 HP over max HP
  (`FUN_0044dbf0`: base Hitpoints plus Hitpoints buffs) with 0.5
  (`0x51f190`). The limit is 0.25 (`0x52c1cc`) for an `<Inanimate/>` type
  (type-info `0x19e` bit 3) or a puzzle unit placed with
  `victoryHealthPool="true"`. The result is "Wounded" when the fraction is
  at or below the limit. When the answer is **no**, `0x446d43` adds `+0x48`
  to the hit's flat int bonus `[ebp-0xdc]`. So the bonus needs strictly
  more than half: a unit at exactly 50% gets nothing. The flag it also sets
  (`[ebp-0xc9]`) only bumps a stats counter when the attacker's type is
  named "axethrower" (`0x447261`). It isn't gameplay.
- **How much.** The flat bonus joins at `0x446ee8`: `fild P; fmul
product; fiadd flat; _ftol2_sse`. That is, `incoming = trunc(P ×
float32(multipliers) + flat)`. Neither the ranged multiplier nor a
  splash's share scales it, and Defense/Resist then mitigate it with the
  rest.
- **Other terms in the same flat bonus**: the warrior's execute (next
  section), the Shaolin's combo (see "The Shaolin's Combination Strike"),
  and one not ported yet: `FUN_0044bde0(attacker)`, which walks the
  attacker's buffs. Not read.

- **The ring.** The attack-target ring picker `FUN_0044b530` gives a
  target the second reticle (frame 1, `AttackReticle2`, red with gold
  inside) when the attacker's `+0x48` is above 0 and `FUN_0044e610(-1)`
  says the target is **not** Wounded (`0x44b5e1`). That's exactly when the
  bonus would land. Execute (`0x44b60d`) gives it to a target that **is**
  Wounded.
- **The clip.** The action visuals (`FUN_0042d720`) run four record
  checks at `0x42e0a1`: `FUN_00435d10` (a raise), `FUN_00435df0`
  (execute), `FUN_00435eb0` (cutdown) and `FUN_00435f70`. `FUN_00435eb0`
  is true when the attacker's `+0x48` is above 0 and any hit record other
  than the attacker's own is for a unit `FUN_0044e610(record+0x10)` says
  isn't Wounded. At `0x42e481`, cutdown or execute plays AttackBig (10) for
  a big attack and **Ability** (22) otherwise. The ranged flag stays set,
  so the axe still flies. The axe thrower's Ability01 hits at 1.0s, plays
  `ORC_AxeThrower_Attack.mp3`, and spawns
  `Civ/Orcs/Effects/FX-AxThrowerAbility01` (no bone) at 0.208s.
  - **Whose HP: before the hit** (corrected 2026-10-12). Every throw that
    gets the bonus plays Ability, including one that takes a unit down to
    exactly half. The user saw this in the original. A record's `+0x10`
    starts at -1.0 (constructor `FUN_00429eb0`, which means "measure the
    HP live"). The visuals are built after the executor has changed the
    board: `0x456d2d` executes, `FUN_00456d70` queues the action, then
    `FUN_00457720` builds its visuals (`0x4577d8`). So a -1 would mean the
    HP after the hit. But a target's record holds its HP fraction from
    before the hit:
    - The resolver's achievement check at `0x44716c` compares the target
      record's `+0x10` with 1.0, which means nothing for a -1.
    - `FUN_00448870` writes a unit's fraction (computed inline, not
      through `FUN_0044dfb0`) and its position (`+0x18`/`+0x1c`) into its
      record. The executor calls it for the actor (`0x42bf76`), and the
      one-square mover calls it at `0x4489d7`. The call that fills a struck
      target's record isn't traced yet.

    An earlier reading said "after the hit". It came from checking only
    the instructions right after each record lookup (`FUN_004314e0`), which
    missed `FUN_00448870`'s write 16 instructions later.

  - Two things the README's "Hit reactions" notes left open turn out to be
    the attacker's own record. `[record+0x30]` is its effective Power
    before the attack (`0x4461c2`). Bit 4 of its bit set (`+0x80`) is set
    by the ComboCapable branch (`0x446deb`).

Meet the Tribe 1/7, "He Stands Alone" (challenge043), shows it. The knight
on a Defense square (stat 40) at 980/1000 takes 240 (400 less 40%), then
240 again (740 is 74%), then 120 (500 is exactly half). The first two
throws play the Ability clip; the third, with no bonus, is the plain
throw. Cutdown alone doesn't make the board winnable. After two throws the
knight is Wounded at 500, which is exactly when the warrior's execute can
finish it.

Ported in `rules/src/queries.ts` `isWounded()` and `combat.ts`
`resolveHits()` (its `cutdownBonus` param, passed by `resolveAttack()`
only). `client/src/data-loader.ts` reads the attribute. The ring and the
clip are in `client/src/game-controller.ts`: `render()`'s `secondRing`,
and `#attack`'s `cutsDown`. `#attack` also spawns the Ability clip's
bone-less effects, and `#preloadEffects` loads them. The rules use
`<Inanimate/>` alone for the 0.25 limit: every `victoryHealthPool` unit
in the shipped puzzles is a crystal (124 preplaces), and those are all
Inanimate. Max HP is the getter's, gear included (rules' `maxHpOf`; see
"Gear's max HP").

### The warrior's execute (confirmed 2026-10-12)

The warrior's ShortHelp says "Can instantly K.O. any Wounded (at or below
50% health) enemy unit. (25% for crystals)". It's the cut-down bonus's
mirror image, on the same Wounded test (`FUN_0044e610`), and the binary
agrees with the text, "at or below" included:

- **Data.** `<AttackInfo execute=""/>` sets AttackInfo `+0x74` to 1 by
  the attribute's mere presence (`0x48e439`); the value is never read.
  Only the warrior has it.
- **Damage** (`FUN_004460d0` at `0x446c5d`). For each unit an attack hits:
  if `+0x74` is set and the unit **is** Wounded, the hit's flat bonus
  `[ebp-0xdc]` is set to 1,000,000 (`0xf4240`, `0x446c90`) before the
  cut-down add. It joins `P × multipliers` before the trunc, so Defense
  and Resist mitigate it like the rest. Only a shield (which eats a hit
  whole) or a 100% block stops the knockout: even 99% Defense lets
  10,001 through. The HP lost is capped at what the unit had, so the
  number shows its remaining HP. The type-name check that follows
  (`0x446ca6`, "warrior") only feeds stats counters and an achievement.
- **The ring** (`FUN_0044b530` at `0x44b60d`): the second reticle on a
  Wounded target.
- **The clip** (`FUN_00435df0`, picked at `0x42e481` like cutdown's).
  It's true when the attacker has `+0x74` and a hit record went from
  state 2 (standing, `+0x8`) to 9 or 10 (knocked out or gone, `+0xc`) on
  a unit whose saved pre-hit fraction (`+0x10`) is Wounded. That plays
  Ability, or AttackBig for a big attack. So a hit a shield or 100%
  Defense survives keeps the plain swing. So does a knockout by an
  ordinary hit on a healthier unit.
- **The warrior's Ability** is `Civ/Orcs/Warrior/Execution01`: 2.43s,
  hits at 0.3s, 0.6s and 1.7s, `ORC_Warrior_Attack.mp3` at 0.2s, and no
  effects. The usual multi-hit schedule applies: a flinch per hit, the
  fall at the last.

"He Stands Alone" (challenge043) needs it. Two axes take the knight to
exactly 500/1000. The warrior then deploys at 2,1 or 2,3, steps next to
the knight (3,2, 4,1 or 4,3), and executes it for 500. A search of every
action order finds 24 winning orders, all this line.

Ported in `rules/src/combat.ts` `resolveHits()` (its `execute` param and
`EXECUTE_BONUS`, passed by `resolveAttack()` only) and
`client/src/data-loader.ts`. The ring, the clip and the effect preload
are in `client/src/game-controller.ts`, beside cutdown's (`executes` in
`render()` and in `#attack`).

### The Shaolin's Combination Strike (confirmed 2026-11-05)

The Shaolin team bonus. Its help text: "Each unique unit that damages an
opponent in the same turn deals successively higher damage." Read from raw
disassembly:

- **Data.** All five Shaolin units have `<ComboCapable/>` (type-info
  `0x19e` bit 1) and an `<AttachProto>comboDebuff</AttachProto>` on their
  attack. `comboDebuff` is a buff with `<Effect type="Combo"/>` (effect
  type 12), `ConsumeType EndOfTurn`, `<OnePerCasterPerUnit/>` and
  `<MultiEquip/>`.
- **The debuff goes on** with the attack's other AttachProtos
  (`0x446f65`-`0x446fb6`), only to the aimed-at unit, after its damage is
  worked out. `FUN_0044cc70` makes it for the **attacker's** player
  (`FUN_00456b70` → `FUN_00443300` stores it at `+0x2c`), and puts the
  attacker's id in its source, `+0x58` (`0x44cd25`). The attach check
  `FUN_0044b8d0(target, proto, attacker)` refuses a second one from the
  same caster (`OnePerCasterPerUnit`, BuffInfo `+0x21`,
  `0x44b9ad`-`0x44b9c3`). A different caster's goes on only for a type
  with a flag in `0x19c & 6` (`0x44babe`). comboDebuff's `<MultiEquip/>`
  is the likely one; the tag-to-bit mapping isn't traced.
- **The count** (`FUN_0044cf10(attacker, target)`). It walks the target's
  buffs and keeps those whose BuffInfo has an effect of type 12. It pushes
  each one's source into a list (a plain `push_back`, `FUN_004363f0`). The
  count is that list's length, but **0** when the attacker's own id is in
  it (`0x44d106`-`0x44d117`). It adds 1 when the attacker carries a type-13
  (SuperCombo) buff (`FUN_0044bb70(attacker, 0xd)`, the combo potion), then
  1 more. So `n` is one more than the other Shaolin units that have already
  struck the target this turn, and a unit's second strike on the same
  target is `n = 1`.
- **Damage** (`FUN_004460d0` at `0x446d65`, inside the per-hit loop, for
  the unit hit, a chain link included). When `n > 1`, the hit's flat bonus
  `[ebp-0xdc]` gets `trunc(float32(2^(n-2)) × 200)`. `_CIpow` is called
  with 2.0 (`0x52c168`), and 200.0 is a double at `0x52c1e0`. That gives
  +200, +400, +800 and so on. It joins `P × multipliers` before the trunc,
  like cutdown's, so it's mitigated but not scaled.
- **Records.** The hit unit's record gets `n` at `+0xcc` (`0x446dc9`;
  the serializer's `mComboChainLength`). When `n > 1` the attacker's
  record gets bit 4 of its bit set (`0x446deb`), which forces a **big
  attack** (see "Hit reactions and big attacks"). A Shadow at its base 100
  Power throws "Impending Doom!" on a combo of 2.
- **The number.** The attack visuals' per-record loop calls
  `FUN_00435630(record, delay)` at `0x42edbe`, right after GainBloodRage's
  `FUN_00435280`, at the same delay, which is the record's hit time. For
  `2 <= n <= 7` it streams `n` onto `"Civ/Shaolin/Effects/Combo0"`
  (`0x51d730`), and the plain spawner `FUN_00434ff0` puts that puppet at
  the unit's position, z 2000. `Combo02`-`Combo07` each show their number
  (`Combo_Two`...`Combo_Seven`) over slashes, on the one `Combo` clip.
  `ComboKO.Puppet` sits beside them, but nothing in the binary names it.
- **It wears off** at the end of the attacker's own turn. `FUN_0044c870`
  removes an EndOfTurn buff whose `+0x2c` is the player ending the turn
  (see "Bloodrage"). Only `comboDebuff` is EndOfTurn.

"Teamwork Counts" (challenge120) is built on it. The knight wears its
preplaced armor, weapon and resist helm (Defense 40, Resist 20, and
1200/1200 HP; see "A puzzle's preplaced gear" and "Gear's max HP").
Played through the harness (2026-11-08), the Windblade first (120), then
the Poisoner (combo 2, 320, Plague Dart), then the Monk (combo 3, Kung Fu
Fighting) leave it on 100. The Monk has to go first: his hit and his
debuff take it to 950 (see "The Monk's debuff"), the Poisoner's combo 2
to 630, and the Windblade's combo 3 (660 through the Poisoner's −50) knocks
it out on the last AP. A rules search finds 8 such lines without the
rack's scroll, all Monk, Poisoner, Windblade, and one wins through the
harness. The original deals no scroll there (see "The Monk's debuff").

Ported in `rules/src/combat.ts` (`comboCount()`, `comboBonus()`, the
OnePerCasterPerUnit check and `Hit.combo` in `resolveHits()`),
`rules/src/queries.ts` `isBigAttack()`'s `hits`, `rules/src/buffs.ts`
`dropEndOfTurnBuffs()` (run at the turn's end by `moves.ts` and the
client's `endTurn`), `client/src/data-loader.ts`, and
`client/src/game-controller.ts` (`comboEffect()`, spawned in `#attack`,
preloaded in `#preloadEffects`).

**The Windblade's AOEAttach** (confirmed 2026-11-08). Her
`<AttackInfo ... AOEAttach="true">` is a bool (FUN_0041d1c0) into AttackInfo
`+0x70` (`0x48e5a0`-`0x48e5b7`). The resolver's attach loop puts an
attack's AttachProtos on a hit unit when it's the one aimed at
(`[ebp-0xa1]`) or the attack has `+0x70` (`0x446f6c`-`0x446f7f`). So every
unit her chain hits takes her combo debuff: a wisp each, and one more step
of combo for the next Shaolin to strike any of them. She's the only unit
with it. A shield still eats her hit whole, debuff and all. Ported as
`AttackSpec.aoeAttach` (`client/src/data-loader.ts`; `rules/src/combat.ts`
`resolveHits`). On Shields are Down her first blow breaks the three
shields; her second leaves a wisp on each.

**The wisps** (confirmed 2026-11-07). A unit carrying combo debuffs has an
orb circling it for each one: the `ComboDebuff` aura (type 25,
`0x4271a7`), `<MaxCount>5</MaxCount>`. Read from raw disassembly:

- **One node per debuff, all the same puppet.** The aura slot builder
  (`FUN_0043d5a0`) makes `MaxCount` nodes of the row's one effect,
  `ComboWisp` (a single orb), hidden, at the aura's place (`0x43d6b6`-
  `0x43d829`). `ComboWisp02`-`05`, with two to five orbs each, are never
  loaded.
- **The count.** `FUN_0043d920(slot, animate, delay, ..., count)` gives up
  on a count above MaxCount or the same as now (`0x43d930`-`0x43d93c`).
  Adding a buff of the aura calls it with the slot's count + 1 (`0x43f4e6`),
  at the hit's delay.
- **Spaced round the loop.** Node `i` of `count` runs `Idle` from `i /
count` of the way through (`0x43da05`, the clip action's start fraction,
  `FUN_00497870` → `0x497b70`). Idle turns the orb's master bone a full
  circle in 1.5s, so the orbs are evenly spaced.
- **A change, animated.** Every node still shown stops and replays `Play`
  (0x1e, 0.5s: the orb spirals in from 120° and half size, fading up) from
  its start. As that action ends it hands over to `Idle` at the node's
  `i / count` phase, looping, with a 0.15s cross-fade (`0x497bb0`). Every
  node no longer shown plays `Death` (0x15, the wisp's lower-case `death`,
  matched by `_stricmp` in `FUN_00404120`) from its start, then hides
  (`0x43db62`-`0x43dba5`). The board's resets (`0x42b489`, `0x44b4b0`) pass
  0, so a turn's end sends them all out this way.
- **Unanimated** (a view rebuilt): each shown node just loops `Idle` at its
  phase (`0x43dab4`).

Ported in `client/src/game-controller.ts` (`countedAuraPoses`,
`#countedAuras`, drawn with the unit's auras, and cleared by an undo to
give the unanimated rebuild), `client/src/data-loader.ts`
(`AuraInfo.maxCount`) and assets' `findAnim` (clip types matched ignoring
case). They come and go at each unit's part of the action, as every aura
does (below).

**When an action's auras change** (confirmed 2026-11-07). Every unit an
action touches has a record, and `FUN_00435120(record, delay)` brings that
unit's auras into line with it at the delay. The ComboDebuff count comes
from the record's `+0xc8`, and every other aura from the record's set at
`+0x4c`: shown if there, hidden if not (types 0, 8 and 26 hide at once).
The premium rings (types 2-5, 14, 24) are left to their own code. Each of
`FUN_0042d720`'s cases calls it with its own record time:

| Case      | Call       | Delay                                                                                                                                                                                     |
| --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deploy    | `0x42d944` | 0                                                                                                                                                                                         |
| Move      | `0x42def8` | the whole walk (`[esp+0x2c]`, set at `0x42dd85`)                                                                                                                                          |
| Attack    | `0x42ed9c` | each record's hit: the clip's last Attack tag, plus a lone shot's travel (`0x42ecf8`) or a chain hop's depth × 0.15 (`0x42ebce`). The attacker's own record is the bare tag (`0x42e9b5`). |
| Heal      | `0x42f662` | the clip's first Attack tag (`0x42f5dc`)                                                                                                                                                  |
| Equip     | `0x42ffaa` | 0                                                                                                                                                                                         |
| CastPower | `0x4303bd` | each record's hit                                                                                                                                                                         |

A heal also puts on what it equips at once (`FUN_0043fae0` at `0x42f6df`,
the Equip case's routine), so that aura shows before the rest.

Ported in `client/src/game-controller.ts`: each action snapshots every
unit's buffs before it applies (`#buffsNow`), and afterwards
`#holdAuras` keeps each unit showing that snapshot until its delay. The
delays come from what the remake already times each unit's hit reaction
with. The aura drawing reads `#shownBuffs`. The remake used to show every
change at the click: a hex's Weaken, a combo wisp, a spent scroll's glow
going.

**The combo potion** (confirmed 2026-11-07). A dock item for an ally:
`<Effect type="heal">1000</Effect>`, `<Effect type="SuperCombo"/>`,
`<ConsumeType>Attack</ConsumeType>`, its `ComboPotionAura` and a helper
icon.

- **The heal** happens as it goes on, like any consumable's.
- **The +1.** Its carrier's strikes count one further along a combo (the
  `FUN_0044bb70(attacker, 0xd)` above). So its first strike on a unit is
  a 2, with the +200, the big attack and the number. A repeat strike on a
  unit it has already hit is a 2 too.
- **When it's used up.** The parser numbers the ConsumeTypes in table
  order (`0x48ca94`-`0x48cc64`): Use 0, Action 1, Damaged 2, Triggered 3,
  PowerUsingAction 4, ZeroShields 5, DamagedPhysical 6, ActionOrMove 7,
  ActionOrDamage 8, ActionOrMoveOrDamage 9, EndOfTurn 10, EndOfEnemyTurn
  11, Move 12, Attack 13. The carrier's buff burn `FUN_0044e890(a, b)`
  always takes 1, 7, 8 and 9. It takes 4 only with `a`, and 13 only with
  `b` (`0x44e939`-`0x44e988`). The attack resolver passes `b` = 1
  (`0x447b14`); the heal (`0x4485b0`) and the ally ability (`0x448845`)
  pass 0. So the potion goes with its carrier's next attack, whatever
  that attack hits, a raise or a consume included.

Ported in `rules/src/combat.ts` (`comboCount`'s potion, and
`resolveAttack` spending a `consume: "onAttack"` buff) and
`client/src/data-loader.ts` (`SuperCombo`, `ConsumeType Attack`). Not
ported: ConsumeType Action and its mixes 7 and 8, which the Windblade's
`swordGirlDebuff` uses; the remake still reads them as never wearing off.
ActionOrMoveOrDamage (9) is: see "The TF2 sniper's crouch".

### A puzzle's preplaced gear (confirmed 2026-11-05)

A `<preplace>` can list `<equip>` children: Teamwork Counts' knight wears
armor, a weapon and a resist helm, and Shields are Down!'s three enemies
each a shield. Read from raw disassembly:

- **Parsing** (`0x4912a3`-`0x491300`). The preplace parser walks the
  element's children. For each `equip` (`0x523ccc`) with non-empty text,
  it appends that text to a string list at the record's `+0x30`. An empty
  `<equip></equip>` is skipped (`0x4912dc`). Two Super Challenge Pack
  boards (527, 529) have one.
- **Setup** (`FUN_00477630`). After making the unit and placing it, it
  copies that list (`FUN_00479180`, `0x477827`). For each name it looks
  the type up (`FUN_0043a9b0`), makes one for the unit's player
  (`FUN_00456b70`), and equips it with `FUN_0044bef0(unit, item, 0)`
  (`0x47787d`). That's the in-game equip routine, given no action, so
  there's no record and nothing to see or hear. A name that matches no
  type is skipped. Only after the gear does it apply `healthFraction`
  (`0x4778ac`), against the max HP with the gear on.
- **What that means.** Each item is on at full health. A heal item heals
  nothing, so a one-use one (`ConsumeType Use`) leaves nothing on the
  unit. The rest leave their buff, just as a dock item does.

Ported in `client/src/data-loader.ts` (`PreplacedUnit.equip`) and the
`GameController` constructor. It equips each item's buff with rules'
`equipGear`, sourced to the unit itself as a dock item's is, so max HP
gear tops the unit up (see "Gear's max HP"). Then it applies the
`healthFraction` (`applyStartingHealth`). Its helper icon art
(`#loadPuppets`) and its aura (`#auraNamesInUse`) load with the board,
since no tile of it need be in the rack. Not ported: `FUN_0044bef0`'s
replacing of same-category gear, which no shipped preplace needs.

### A puzzle's knocked-out starts (confirmed 2026-11-06)

A `<preplace>` with `healthFraction="0.0"` starts as a body. Thread the
Needle's (123) soldier, Finish Them's (124) chieftain and The Runaround's
(126) five bodies to stomp are all set this way, as are many in the Super
Challenge Pack. Read from raw disassembly of `FUN_00477630`, after the
gear:

- **The share** (`0x4778ac`-`0x477922`). Only a fraction below 1 does
  anything (`fcomp` with 1.0, `test ah, 0x41`). The share is
  `trunc(maxHP × fraction)`, against the max HP with the gear on
  (`FUN_0044dbf0`). It's skipped if it's above the max or already the HP.
  Otherwise the HP becomes the share rounded to 5 (`/5.0`, `+0.5`, floor,
  `×5.0`).
- **The knockout** (`0x477920`). At 0 or below, it calls the knockout
  routine `FUN_00448ee0`, the one damage uses. That routine sets state 9
  (`0x449099`) and zeroes the unit's charges (`+0x54`, `0x449075`). It
  takes no buffs off, so the gear stays on the body. It isn't the death
  routine `FUN_0044f810`, so a `<DiesOnKnockOut/>` type (phantom, bamboo)
  stays as a body too.
- **No trigger counts it.** All 75 shipped `<onKO>`s and `<onStomp>`s are
  inside a `<section>`, so each counts from when the script sets that
  section: the parse (`0x4a4010`) zeroes the counter, after setup is over.
  The boards are built for that. Finish Them's `<onKO count="4">` is for
  the four of its five enemies still standing. Challenge 526's
  `<onKO count="3">` starts with all five enemies down.

Ported in `rules/src/state.ts` (`createUnit`): such a unit starts with
0 HP, knocked out. The `GameController` constructor doesn't add it to
`koCount`, and the triggers only count knockouts after the board is set
up anyway. The
remake used to keep these units standing at 1 HP. The heal sandbox boards
now start their units on `0.005`, which leaves each on 5 HP. Not ported:
zeroing the charges, which none of the remake's knockouts do yet. Only the
SpikyMediumCrystal has any.

### Gear's max HP (confirmed 2026-11-08)

Seven shipped items raise max HP with `<Effect type="modifyStat"
target="MaxHitpoints">`: armor, resistHelm, runicThreading, spikePlate,
blastPlate and tf2-hat ×1.1, and manaVial +50. The Monk's `monkDebuff`
lowers it ×0.75. Teamwork Counts' (120) knight starts in armor and a
resist helm, so it's 1200/1200. Read from raw disassembly:

- **The getter** (`FUN_0044dbf0(unit, onlyGains)`). For each gear or buff
  the unit carries (type 1 or 2, `0x44dc98`), it applies that item's buff
  (`+0x1fc`) to the type's own Hitpoints (`+0x134`) through `FUN_0048ce00`
  and truncates (`0x44dcdb`). It adds the difference from the Hitpoints to
  a sum. With `onlyGains` set, a difference of 0 or below is skipped
  (`0x44dce2`-`0x44dcf3`). The result is round5 of the sum plus the
  max-HP bonus `+0x60` (`0x44dd22`-`0x44dd52`). Each piece works off the
  bare Hitpoints, so two ×1.1s on a 1000 HP knight are 100 each, not 210.
- **Equipping** (`FUN_0044bef0`, `0x44c03c`-`0x44c089`). After it attaches
  the buff, the routine works out that item's difference the same way. If
  it's above 0, it hands it to the HP pool `FUN_004490e0`, which rounds it
  to 5 and caps at the new max. So gear put on a unit at full health
  leaves it at full health, and a hurt unit gains the same amount. A loss
  doesn't touch the HP. A preplace's gear goes through the same routine
  before its `healthFraction` (see "A puzzle's preplaced gear").
- **Who reads it.** 66 calls in 25 functions; 62 pass `onlyGains` 0.
  Among them: the HP pool's
  cap (`FUN_004490e0`), so every heal, revive and leech; the heal target
  test (`FUN_004450d0`) and the full-health test (`FUN_0044eb30`); the
  Wounded test (`FUN_0044e610`); the HP fraction (`FUN_0044dfb0`) behind
  the rest pose and the health category; the victory pool
  (`FUN_0042a050`); the resolver (`FUN_004460d0`), for the corpse
  explosion; and setup (`FUN_00477630`). The bio card's max HP row is the
  getter too (see "The unit bio"). The other 4 (`0x42a0ef`, `0x42a37f`,
  `0x42d34b`, `0x43f6e9`) are the health bar's: see "The Monk's debuff".

Ported in `rules/src/state.ts` (`maxHpGain`, `maxHpOf`,
`applyStartingHealth`) and `rules/src/buffs.ts` (`equipGear`), with
`Unit.maxHp` kept as the type's Hitpoints plus `+0x60`. Every rules and
client reader of max HP now uses `maxHpOf`, except where a unit is newly
raised and carries nothing. The challenge harness checks HP against it
too. `client/src/data-loader.ts`
reads `MaxHitpoints` as the `maxHitpoints` stat. The dock's equip and a
preplace's gear both use `equipGear`. The manaVial's +50 is on now too,
since it stays on its unit (no ConsumeType). Losses count too, since
2026-11-08 (`maxHpOf(unit, onlyGains)`; see "The Monk's debuff").

### The Monk's debuff (confirmed 2026-11-08)

The Shaolin Monk's hit puts on `monkDebuff`: max HP ×0.75, `<OnePerCaster/>`.
It's the one shipped loss of max HP. The user's footage of the original
shows the Monk's hit on Teamwork Counts' knight as 250, with the end of his
bar striped. Read from raw disassembly:

- **The loss.** The getter applies ×0.75 to the type's own Hitpoints, so
  it takes a quarter of those off: the knight's 1200 becomes 950.
- **The hit, then the equip.** The resolver calls the damage function
  (`FUN_00448a70`, `0x446ef6`) before the AttachProto loop
  (`FUN_0044cc70`, `0x446fb6`), so the Monk's 120 lands against the old
  max: 1080. `FUN_0044cc70` then equips the debuff through
  `FUN_0044bef0`. Its max-HP step only calls the pool for a gain
  (`0x44c07e`), but for any item of type buff (2; gear is 1, parsed at
  `0x490ba1`-`0x490bbf`) it goes on to apply the buff's `heal` effects
  (type 1) to the HP and hands the difference to the pool, 0 or not
  (`0x44c0ac`-`0x44c106`). The pool clamps to the max with the debuff now
  on, so the knight drops to 950: 250 in all, the number the action's
  record shows.
- **The pool.** `FUN_004490e0(unit, change)` rounds the change to 5
  (`×−5.0` at `0x52c5e0` makes the damage function's call negative), adds
  it, and clamps to 0..max (flag 0) (`0x449137`-`0x449165`). The damage
  function calls it only for damage above 0 (`0x448e81`), and returns the
  HP taken, which is what the leech counts. So a hit on a unit above its
  max (its armor just destroyed, say) brings it down to the max at least.
- **One per caster.** OnePerCaster is BuffInfo `+0x20` (`0x48cd44`).
  Before the equip, `FUN_0044cc70` calls the board's vfunc `+0xdc`
  (`FUN_00478a10`, vtable `0x5211d4`) with the proto, the caster and −1. It
  runs `FUN_0044c7b0(unit, proto, caster, 0)` on every unit, which takes
  the first matching buff from that caster off (`0x44c7f8`-`0x44c858`), so
  a hit on another unit moves it. A hit on a unit already wearing one, his
  or another Monk's, never gets this far (see "When a hit's debuff goes
  on").
- **The bar** (`FUN_00486eb0(percent, animate, delay, maxPercent)`). The
  four flag-1 calls store max(flag 0) ÷ max(flag 1) as `maxPercent`. The
  fill is `percent × min(maxPercent, 100) × 0.01` (`0x486f0f`-`0x486f3a`):
  HP over the max without the loss, so 950 fills 79% of the knight's bar.
  The `HP_Debuff.png` progress timer (`+0x110`, z 5, scaled to the main
  fill's size, filling the other way, `0x486d4c`-`0x486e81`) is set to
  `100 − maxPercent` with the same delay (`FUN_004871f0`,
  `0x487098`-`0x4870c0`): the lost 21% striped at the bar's end.

Ported in `rules/src/state.ts` (`maxHpOf` counts losses; `onlyGains` for
the bar) and `rules/src/combat.ts` `resolveHits`: the pool's cap on a hit
that does damage, OnePerCaster's removal, and the clamp to the max once
the hit's buffs are on (`buffsAfter`). `BuffSpec.onePerCaster`
(`rules/src/types.ts`) is read by `client/src/data-loader.ts`. The bar is
filled against `maxHpOf(unit, true)` and the loss drawn in
`HP_Debuff.png` from the far end (`client/src/render.ts`
`#drawHealthBar`, `RenderState.healthBarLoss`). The controller works the
loss out from the buffs each unit shows (`#shownBuffs`), so it comes with
the hit, as the aura does. The bio card's max HP row shows 950 in the
lowered tone.

**The heart leaving** (2026-11-08). `FUN_00435120` hides an aura that's
left a unit's record through `FUN_0043f500` -> `FUN_0043d920(slot, animate,
delay, 1, 0)`. A node going out runs `Sequence(Delay(delay), ...)` into its
puppet's `Death` clip if it has one (type 0x15, `0x43db8c`), which for the
heart (`Civ/Shaolin/Effects/DebuffHP`) is `DebuffFade`, and otherwise a 0.5s
fade (`0x43dbb9`). So when the Monk hits a new target, his heart on the old
one fades as the hit lands. The old target has a record because
`FUN_00478a10` makes one for each unit it takes the buff off. Ported by
running `MonkDebuff` through `countedAuraPoses` with one slot (`auraSlots`
in `client/src/game-controller.ts`), so it also replays Play as it comes.
That routine serves every aura (see "How every aura comes and goes").

**A shield breaking** (2026-11-08). `Shields` is aura type 7 (`0x42701b`),
not one of the types `FUN_00435120` hides at once, so it goes the same way
as the heart, at the hit's delay: `Sequence(Delay(delay), Death clip,
Delay(clip's length), Hide)` (`0x43db62`-`0x43dba5`). The Death clip of
`Civ/Dwarf/Effects/EngineerShield01` is `EngineerShieldDeath01`, 0.75s of
the shield flying apart into its shards, with
`sound/DWF_Engineer_Shield_Shatter.mp3` tagged at 0.0. On a chain each one
breaks at its own hop.

**How every aura comes and goes** (2026-11-08). `FUN_00435120` brings all
27 slots into line with the record, and the slot's own change is always
`FUN_0043d920`. The Death reaction clears all 27 the same way (`0x44aa13`).
The types, from the name table that ends at `0x4271ae` (its first, 0, is
Power, and its last, 26, ComboPotionAura):

| Type | Aura                                                                  | Type  | Aura                                             |
| ---- | --------------------------------------------------------------------- | ----- | ------------------------------------------------ |
| 0    | Power                                                                 | 13    | PremiumSquareCrystalSpikes                       |
| 1    | KnockedOut                                                            | 14    | PremiumSquareResist                              |
| 2-5  | PremiumSquare Power, Defense, VictoryDamageSubtract, VictoryDamageAdd | 15    | Defiance                                         |
| 6    | Weaken                                                                | 16    | UberchargeInvincibility                          |
| 7    | Shields                                                               | 17    | JarateDebuff                                     |
| 8    | PowerSmall                                                            | 18    | Ubercharge                                       |
| 9    | SpottingBuff                                                          | 19    | Highlight                                        |
| 10   | Beer                                                                  | 20    | SpeedLines                                       |
| 11   | Bloodrage                                                             | 21-23 | Poisoner, SwordGirl, Monk debuffs                |
| 12   | ArmorDebuff                                                           | 24-26 | PremiumSquareSpeed, ComboDebuff, ComboPotionAura |

A change, at its delay:

- **Stops at the call.** `stopAllActions` runs on every node of the slot
  when the change is scheduled (`0x43d970`), at the action's start. So an
  aura about to change holds still until its delay is up.
- **Coming:** `Sequence(Delay, Show, Spawn(ScaleTo(0.15, 1), Play))`,
  handing over to Idle.
- **Going, with a Death clip:** that clip, then Hide. KnockedOut, Beer,
  ArmorDebuff, UberchargeInvincibility (with its own shatter sound),
  Jarate, Ubercharge, the three Shaolin debuffs, the combo wisps and the
  rings have one.
- **Going, without one:** `Spawn(FadeTo(0.5, 0), ScaleTo(0.2, 1))`, then
  Hide, from the pose it stopped on (`0x43dbb9`). Power, Weaken, PowerSmall,
  SpottingBuff, Bloodrage, Defiance, SpeedLines, ComboPotionAura.
- **Types 0 and 26** (a scroll's and combo potion's glow) squash:
  `setScaleX(0.5)`, `setScaleY(2)` before they come, ScaleTo 1 over 0.15s
  (`0x43d995`), and out to 0.3 x 3 over 0.2s as they go (`0x43dbf9`).
- **Types 0, 8 and 26** hide with a delay of 0, so a spent scroll, meat
  or potion's glow goes at the click (`0x435233`-`0x435250`). Every other
  change keeps the record's delay.

An action's record holds a bit for each aura: bit 1 (KnockedOut) for a
unit in state 9, each buff's aura, and its type's own aura (Defiance) only
in state 2, standing (`0x42a163`-`0x42a27c`). So a knockout brings the
stars in with Play and fades the paladin's own ring out, each at the hit.

**The rings** run through `FUN_0043f530` and `FUN_0043f5c0`, but into the
same `FUN_0043d920`, so they play Death too. Moving, both the old square's
exit and the new one's entrance are scheduled for the end of the walk
(`0x42de42`, `0x42de62`, the delay at `[esp+0x2c]`): the unit keeps its old
ring all the way, and swaps as it lands. The remake used to drop it at the
click.

Ported in `client/src/game-controller.ts`: `countedAuraPoses`, the aura
loop in `render` (`AURAS_GONE_AT_ONCE`, `SQUASHED_AURAS`, `auraSquash`,
`CountedAura.frozenMs`/`leaving`), `#premiumRingExits`, and `AuraDraw.squash`
in `render.ts`.

Not ported:

- `0x43ecd2`: the view builder gives a unit's own aura an animated show, so
  a paladin's ring plays Play when her view is built on the active side.
- Holding still for a knockout's or revive's stars and the paladin's own
  ring: they hold only for buffs.
- `0x43f448`: a crystal (`<VictoryUnit/>`, `+0x199 & 4`, `0x490286`) only
  ever shows slots 7, 12, 19 and 25: shields, armor debuff, highlight and
  combo wisps. The remake draws any buff's aura on one.
- The clamp in the other equips: the dock's and a heal's buffs. No unit
  is above its max when they go on, as the debuff brings it down itself.
- OnePerCaster in the heal's attach (`0x448073`) and the knockout
  routine (`0x44fb19`, all casters). Nothing shipped goes on that way.
- `FUN_0044c630`'s clamp (`0x44c6c4`-`0x44c6ee`). When an item whose
  type has Hitpoints above 0 comes off, HP drops to the new max.
- A heal chain link above its max. The original's pool would bring it
  down to the max; the remake skips any link it would take HP from.

**The scroll.** Teamwork Counts' `<tile name="scroll">0</tile>` is a
count, as 125's `dragon` 2 is. The per-tile parser reads it with `strtol`
(`FUN_004ada80`), and the deck builder `FUN_004aea20` skips a row of 0 or
less (`0x4aeb9e`). So the original's rack is empty there. The remake's
loader turns 0 into 1 (`parseHand`); not fixed yet. It's the only count
of 0 in the shipped data.

### When a hit's debuff goes on (read 2026-12-24, both builds 2026-12-25)

For each AttachProto of the attack, the resolver (Steam `0x446f65`-`0x446fce`,
iOS `0x110278`-`0x110346`):

1. Skips it if the unit isn't the one aimed at (unless AOEAttach), or wore
   a `shield` when hit. It doesn't look at the damage done.
2. Runs the slot check itself (`FUN_0044b8d0` at `0x446f96`; iOS `0x114bc8`
   at `0x1102f2`). An equipped item (state 7) of the same type refuses the
   new one, whoever put it there, unless the new one's type has
   `ReplaceEquip` or `MultiEquip` (`+0x19c & 6`). A refusal skips the rest.
3. Calls the attach (`FUN_0044cc70`; iOS `0x114d80`). OnePerCaster's removal
   is in there, so it happens only once the slot check has passed.
4. That equips it through `FUN_0044bef0`, whose check `FUN_0044b7d0` refuses
   a `NotEquippable` unit (the crystals, the phantom, the bamboo) unless the
   item has `OverrideEquippableFlag` (`0x44b818`-`0x44b82b`; iOS
   `0x10b38e`-`0x10b39e`), and a knocked-out one.

| Debuff | A second on the same unit | On a crystal |
| --- | --- | --- |
| `physicalWeaknessDebuff` (Annihilator) | refused | goes on |
| `comboDebuff` | one per caster (MultiEquip) | goes on |
| `poisonerDebuff` | replaces (and any damage uses it up) | refused |
| `weakenBuff` (Priestess) | refused | refused |
| `monkDebuff` | refused, from any Monk | refused |

The flags are the Steam `database.xml`'s: the iOS copy of that file isn't in
the repo. The rule was read in both builds.

Checked by running the originals' code in the Unicorn CPU emulator:
`re/scripts/emulate_debuffs_steam.py` runs steps 2-4, and
`re/scripts/emulate_debuffs_ios.py` the slot check. Each lists what it
stands in for; damage and HP aren't run.

Ported 2026-12-25, the whole table (`rules/src/combat.ts` `resolveHits`).
So a Monk's hit on a unit wearing a Monk's debuff is damage only, and
knocking that unit out leaves the debuff on the body.

A hit that does no damage still puts its debuffs on (step 1), ported the
same day. Nothing between the damage function and the loop looks at the
damage (`0x446ef6`-`0x446f65`; iOS `0x110140`-`0x110278`). Such a hit also
uses up the Damaged and DamagedPhysical buffs (`0x448e4d`-`0x448e57`; iOS
`0x114a6e`-`0x114a7c`), unless it was below 1 before Defense/Resist
(`0x448ab1`). Behind a `shield` it does neither, but it spends the shield:
the damage function doesn't look at what Defense/Resist left before it
takes it off (`0x448b9e`-`0x448bfe`; iOS `0x1145a6`-`0x1145f4`), only at that same "below 1" check.

### A hit that knocks its unit out puts nothing on it (confirmed 2026-11-08)

The user's checks of the original: The Runaround's (126) poisoner knocks
out the heavy (110 HP) and the medic (80) and leaves neither its poison
nor a combo wisp. Join Us's (121) ninja keeps the one wisp the poisoner
gave it when the shadow knocks it out: no second.

- The damage comes first (`FUN_00448a70`, `0x446ef6`) and knocks the unit
  out (state 9) before the AttachProto loop (`0x446fb6`).
- Each one goes on through `FUN_0044bef0`, which starts with the can-equip
  check `FUN_0044b7d0`. For a unit that isn't standing (`FUN_0044e5f0`:
  state 9 or 10) it refuses anything whose type lacks `+0x198 & 4`
  (`0x44b8a6`-`0x44b8b5`), which `<CanRevive>` sets (`0x490175`). No
  attack's AttachProto has it.
- OnePerCaster's removal comes before the equip (`0x44cd37`), so the
  Monk's knocking-out hit still takes his debuff off its last wearer.
- The Priestess's `weakenBuff` too, checked 2026-12-25 after a report that
  ours should go on. `re/scripts/emulate_knockout_debuffs.py` runs both
  builds' own code from the hit's damage to its debuff, for all five
  debuffs: the damage knocks the unit out (iOS `0x114360` ... `0x117c1c`),
  then the equip check refuses the debuff (iOS `0x10b32c`, at
  `0x10b4ee`-`0x10b502`). The same hit on a unit it leaves standing puts it
  on, and so does the knocking-out one with `<CanRevive>` added to the
  debuff. The flags are the Steam `database.xml`'s for both.
- What the unit already wears stays: the knockout takes no buffs off, and
  the KnockedOut reaction (`0x44a6b8`) hides no auras. Only a Death does
  (see the stomp section).

No shipped power attaches anything (the cast case of `FUN_0042bb40` has no
attach call), so a cast's `attachOnHit` follows the same rule only for the
remake's own tests. Ported in `rules/src/combat.ts` `resolveHits`.

Not explained yet: the user saw Teamwork Counts' knight and Shields are
Down's paladin lose their wisps as they went down. Both of those knockouts
win the board; Join Us's doesn't. The win (`FUN_004a0710`) ends the game
(`FUN_0045bad0`), refreshes the HUD and starts the celebration
(`FUN_00482260`, which skips knocked-out units). None of those ends the
turn (`FUN_0045a030`, the EndOfTurn drop) or touches auras.

Probably explained, 2026-12-26, not ported: the EndOfTurn drop also runs at
the end of the action that spends the last AP (the executor's tail,
`0x42cc45`-`0x42cc5d`, beside the sniper's crouch below), not only at the
turn's end. A winning blow on the last AP would take the wisps with it. The
remake drops them only as the turn ends.

### Crystal squares and the engineer's PremiumBonus (confirmed 2026-10-07)

Read from raw disassembly. The engineer's ShortHelp says "Higher bonus
from premium squares", and that's all its PremiumBonus (1.4) is. Every
float load of it (`EntityTypeInfo+0x15c`: `0x44d1e2`, `0x44d76a`,
`0x44d95a`, `0x44deb6`, `0x45bd89`/`0x45bdb3`, `0x47894b`) feeds the
premium helper below. The one other load, `0x43d5ff`, only compares it
with 1.0 to pick between two strings. The Assault Boost square
(`VictoryDamageAdd`, "Increases the damage that ALL of your units do to
enemy Crystals by 300") is what makes it matter in Meet the Dwarves 1/7
(challenge023): two engineers on the two squares add 2 × 420, and the
grenadier's 320 from the Power square then takes the 1125 crystal (1160).
Two ordinary 1.2 dwarves would only reach 1040.

- **The square helper** `FUN_0048b1e0(type, &sum, premiumBonus)`, with the
  board's premium list in ecx and the position in eax: finds a premium
  tile of `type` at the position (tile `+0x4` x, `+0x8` y, `+0xc` type),
  then settings.xml's entry for that type (list at `0x5a0904`), and does
  `sum += trunc(amount * premiumBonus)` (`fild`/`fmul dword`/`_ftol2_sse`
  at `0x48b2b5`). It returns false only when there's no tile of that type
  there. Speed (type 6) is different: `sum += amount`, plus, when
  PremiumBonus > 1, `trunc((premiumBonus - 1) / 0.2 + 0.5)` more
  (`0x48b277`; doubles `1.0`, `0.2`, `0.5` at `0x52c178`/`0x52c210`/
  `0x52c130`), so a dwarf gets +1 move and an engineer +2. The remake
  doesn't do that Speed part yet.
- **The crystal bonus** `FUN_0045bd10(player)`: starts at 0 and walks the
  board's units (`+0x40`..`+0x44`), skipping knocked-out (state `+0x30` 9)
  and gone (10) ones. A unit of `player` (`+0x2c`) adds what it gets from
  a `VictoryDamageAdd` (4) square under it; anyone else adds what they get
  from a `VictoryDamageSubtract` (5) one (amount -200). Each uses its own
  PremiumBonus (`EntityTypeInfo+0x15c`, a float32).
- **Where it lands.** The attack resolver calls it with the acting player
  only when the target is a crystal (`FUN_0044eae0`, `0x446a6e`-`0x446a8f`),
  and passes `trunc(V * aoeShare * chainFactor * crystalMult)`
  (`0x446eb7`-`0x446ed5`) as the damage function's 4th argument. Not the
  melee/ranged multiplier, pierce or backstab. `FUN_00448a70` adds it after
  Defense/Resist, before the shield check, and does nothing at all if the
  incoming hit is below 1. A total of 0 or less does no damage. When V > 0
  it also calls `FUN_00402b70(0)` with id 6, which only appends to a global
  id list (bookkeeping, not gameplay).
- **Spells too** (traced 2026-11-11, from challenge529 "Traitors"). The
  cast path (`FUN_0042bb40`) works out V for each unit its blast hits,
  starting from 0 (`[ebp-0x74]`, `0x42c4c3`):
  - **For whom.** V is for the player whose turn it is: `[ebp-0x6c]` is
    the game's (`0x59edb8`) players list `+0x30` at index `+0x28`
    (`0x42bbf9`-`0x42bc19`), and `FUN_0045bd10` takes its `+0xc`
    (`0x42c511`). For a dock power that's the caster. A train can be the
    other side's.
  - **Who gets it.** It depends on the power's AttackInfo `+0x53`, which
    is `AOEOnlyAgainstCrystals` (the parser stores it there,
    `0x48e354`-`0x48e367`):
    - **With it (the Pulverizer):** every unit in the blast gets V when
      the unit aimed at (`[ebp-0x94]`) is a crystal (`FUN_0044eae0`,
      `0x42c4d5`-`0x42c4f7`). That's the spies beside the crystal, not
      just the crystal.
    - **Without it:** each unit gets V only if it's a crystal itself
      (`0x42c4f9`).
  - **How much.** `trunc(V × share)` goes in as the damage function's 4th
    argument (`0x42c5bf`-`0x42c5db`), with the same share as the Power.
    So, as with attacks, it's added after Defense and Resist.

  On challenge529 the TF2 engineer that stomps the heavy is standing on
  the 2,2 square (300), so the Pulverizer on the MediumCrystal does
  600 + 300 to the crystal and 199 + 99 (300 after rounding) to each spy
  beside it, felling the two spies on 260 and winning. Without the bonus
  they're left on 60.

- **Not settled: 419 or 420.** PremiumBonus is a float32, and 1.4 as a
  float32 is 1.39999998. With the x87 at double precision (MSVC's default),
  `trunc(300 * 1.4f)` is 419 and `trunc(20 * 1.4f)` is 27. At single
  precision, or with float maths on iOS, they're 420 and 28. The remake
  works in doubles and gets 420 and 28. Rounding to 5 hides the difference
  in challenge023 (320 + 419 + 419 = 1158 and 320 + 840 = 1160 both land
  on 1160), but an engineer on a Defense square would show it.

Implemented in `rules/src/buffs.ts` `crystalDamageBonus()` (the walk) and
`premiumTileAmount()` (the helper), and `combat.ts` `resolveHits()`, with
the casts' in `resolveAreaCast()` (`crystalBonusForAll` for the Pulverizer
on a crystal).

### The assault boost (confirmed 2026-11-07)

The TF2 demoman's `<AttackInfo assaultBoost="1.25">` ("Bonus damage
against crystals") multiplies his hits on a crystal. The sniper's `0.5`
halves his. Read from raw disassembly of the resolver (`FUN_004460d0`):

- **The field.** AttackInfo `+0x44`, parsed by name (`0x5233b8`, used at
  `0x48e298`). The constructor sets it to 1.0 (`0x48dc34`), as it does
  chainFalloff and AOEDamageConservation, so a unit without one hits a
  crystal at ×1.
- **Who it's for** (`0x446a5a`-`0x446abd`). For each victim the factor
  `[ebp-0xc4]` starts at 1.0. It becomes the attacker's assaultBoost only
  for a victim in its owner's victory pool (`FUN_0044eae0`) that is also
  the unit aimed at. For a standing victim, the flag `[ebp-0xa1]` is set
  to that at `0x4465c7` and isn't touched again before `0x446aa5`. A
  crystal caught in the blast takes no boost.
- **What it scales.** It goes into the hit's float product with its
  share, pierce, chain falloff and melee/ranged multiplier (`0x446ea6`),
  and into the crystal squares' bonus with the share and chain falloff
  (`0x446ecf`).

Thread the Needle (challenge123) needs it. A search of every 5-AP line on
the rules engine finds one win, in either crystal order:

1. The poisoner knocks the demoman out at 3,3.
2. The Shadow raises him for your side (`<RaiseDead PreserveTargetType="true">`).
3. He moves onto the Speed square at 4,2 (+2 move).
4. From there he walks four squares to the soldier's body on 8,2. That
   stomp gives the walk's point back (`<APForStomp/>`), and 8,2 is a Power
   square.
5. He blows up each crystal in turn: (300 + 300 from the monk's Assault
   Boost square) × 1.25 = 750, against their 720.

Without the boost each blast is 600, and there's no win. Ported in
`rules/src/combat.ts` `resolveHits` (`AttackSpec.assaultBoost`, read by
the client loader).

On Teamwork, Please (challenge103) the sniper's 0.5 halves his shot at
the 400 HP crystal to 100. The medic has to take it, and 14 lines the
remake's earlier search found, with the sniper's shot finishing the
crystal, don't win.

### The crystal debuff (confirmed 2026-10-07)

The purple flames on a crystal while the other side holds Assault Boost
squares. Read from raw disassembly.

- **The puppets.** The unit-puppet builder `FUN_0043e260` gives any type
  with the crystal flag (`+0x199 & 4`) two extra puppets, named in the
  binary rather than the data: `Effects/CrystalDebuffFront01` (`0x51ed14`,
  view `+0xac`, added at ZOrder 10) and `Effects/CrystalDebuff01`
  (`0x51ed34`, view `+0xb0`, ZOrder -10). Both go at
  `(contentWidth * anchorX, 0)` of the crystal's node (`0x43eabe`-`0x43eaee`),
  its anchor x on its bottom edge. The pose composer draws a puppet's parts
  at their position less its CornerOffset (see "Puppet scale"), so that's
  CornerOffsetY (-20 for every crystal) below the crystal puppet's origin,
  and straight under it (0.5 x SizeX 100 + CornerOffsetX -50 = 0). The
  crystal's own `<ScaleX>`/`<ScaleY>` don't reach them. Then the builder
  sets level 0 (3 for a dead crystal), instantly.
- **The level.** `FUN_0045bdf0(player)` counts `player`'s units not in
  state 9/10 standing on a `VictoryDamageAdd` (4) square. Each player's
  crystals take the other player's count (`FUN_00481d20`: players[1]'s
  get count(0), players[0]'s count(1)); `FUN_00481dd0` applies it to every
  crystal in a player's victory list, 0 for one in state 9/10. Every
  action record stores the counts before (`+0x7c`/`+0x80`) and after
  (`+0x84`/`+0x88`) it runs (`FUN_0042bb40`, `0x42bcc0`/`0x42cde5`).
- **Setting it**, `FUN_0043f850(level, animate, delay)`, which stores the
  level at view `+0xb4` either way. Anim types: Idle 0, Death 0x15, Play
  0x1e, Play2 0x24, Idle2 0x25, Death2 0x26 (`FUN_00404120`).
  - Instant: stopAllActions on both, then level 1 loops Idle, level 2
    loops Idle2, anything else `setVisible(false)`. So three or more units
    on the squares at once show nothing.
  - Animated, only on a change: up to 1 plays Play then loops Idle; down
    to 1 (from more), Death2 then Idle; up to 2, Play2 then Idle2; down to
    anything else (0), Death then CCHide. Going up to 3 or more changes
    nothing (the level-2 look stays). The change runs as
    `Sequence(DelayTime(delay), Show, clip [, Hide])` after stopAllActions
    on both puppets, so whatever showed stops where it is for the delay.
- **When.** `FUN_0042d720`'s cases (jump table `0x431360`, indexed by
  action type - 2) apply the record's after-counts, animated:
  Deploy at 0 (`0x42db94`); Move at half the walk, `trunc(sqrt(dx² + dy²))
  - 0.3 / 2` (`0x42dd5e`-`0x42de97`); Attack at the attacker clip's last
Attack tag, 0.4 if none, without a shot's travel (`0x42e6bf`,
`0x42f2e2`); Heal at the clip's first Attack tag, 0.52 if none
(`0x42f5dc`, `0x42f833`); Equip at 0.25 (`0x42ffe5`); CastPower at 0.7
(`0x4309d8`). The ally-ability and swap cases never call it. A crystal
knocked out sets 0, animated, at its hit's delay (`FUN_00432490`at`0x4329b5`). Instant refreshes: the board's setup (`GameScene::setGame`,
`0x47d7bf`), the undo/reset buttons (`0x47ebae`), the undo snap
(`FUN_0042af30`, `0x42baa6`) and turn start (`0x48413d`).
- No sounds or spawned effects: none of its clips has a tag.

Ported in `rules/src/buffs.ts` (`assaultSquareCount`) and
`client/src/game-controller.ts` (`CrystalDebuff`, `#setCrystalDebuff`,
`#syncCrystalDebuffs`, the two puppets drawn as auras at ZOrder ±10). Not
ported: the turn-start refresh (the remake has no turn handover), the
move's truncated distance (the remake walks `hypot * 0.3`, and the
debuff follows its walk), and the 0.4/0.52 defaults (the remake times
those hits at 0 when a clip has no tag).

### Chain lightning targeting (confirmed 2026-09-26)

`re/findings/steam_chain_gather.c` / `steam_chain_helpers.c`, scripts
`DecompileChainTargeting.java` / `DecompileChainGather.java` /
`DecompileChainHelpers.java`. The attack resolver (`FUN_004460d0`) takes
the chain branch when `chainRadius` (`0x2c`) and `chainJumps` (`0x30`) are
both ≥ 1 and `chainHealOnly` (`0x38`) is clear, and asks
`FUN_0044eb30(&out, primary, attacker, chainJumps)` for the hit list. That
function records the current unit, then, if jumps remain, gathers every
entity within `chainRadius` of it through the board's radius gather
(`FUN_00453320`, full square unless `AOEUsesGridDistance`), insertion-sorts
the ones not already in the list with the comparator `FUN_0044f0e0`,
recurses into the first `chainSplitCount` (`0x3c`, default **1** - only the
Shaolin sword sets it) with one jump fewer. The comparator:

1. rejects the unit itself, anything not on the current unit's side (so an
   attack chains through enemies and a heal through allies; an
   `AttackableByAll` unit - the bamboo - crosses over), and in attack mode
   anything knocked out (entity state 9/10);
2. ranks by **Manhattan distance** from the unit last struck;
3. breaks ties by the **angle** (`cocos2d::ccpAngle`) between the attack's
   heading, attacker → primary target (fixed for the whole chain), and the
   hop, last struck → candidate - the smaller wins, so the bolt carries on
   the way it was thrown rather than doubling back;
4. an exact tie is inserted ahead of what it ties with, so the gather's
   later tile wins (higher y, then higher x).

Heal mode (the shaman; read in full and ported 2026-10-14). The
comparator is in heal mode when the unit last struck is on the
caster's side and not `AttackableByAll`. Then:

- **Who can be a link.** Instead of rejecting knocked-out units, it asks the
  can-heal check `FUN_004450d0(candidate, 0, 0)`. That needs the caster's
  side, not the caster itself, and one of: CanRevive (`+0x198 & 4`) for a
  knocked-out unit; missing HP; or something else to give (AllowFullHealth
  `+0x19a & 4`, an AttachHealProto it hasn't got, or a cleanse). So a
  fallen ally is a link, and so is a full-health one for the shaman, which
  has AllowFullHealthTarget.
- **Ranking, ahead of distance and angle.** A knocked-out link beats a
  standing one, then a hurt one (HP fraction < 1.0, `0x52c140`) beats a
  full-health one (`0x44f1f4`-`0x44f245`).
- **The gather** carries on from a knocked-out ally (`LAB_0044ecb9`: only an
  enemy has to be standing). As it unwinds, each level drops a full-health
  unit left at the end of the list (after the recursion, and
  `FUN_0044f3e0` at the last link), the target included. So the list
  never ends on one.
- **The heal** (`FUN_00447cd0`). With `chainRadius` and `chainJumps` both
  above 0, it gathers from the target, knocked out or not (`0x447e50`-
  `0x447efc`), and keeps that order. For every unit it then:
  - skips one that fails `FUN_004450d0`;
  - puts on the AttachHealProto before working out the amount;
  - computes trunc(effective Power × RoleBonus × falloff^index), with the
    falloff multiplied in float32;
  - revives a knocked-out unit on that × hpMultiplier (`FUN_00448600`), or
    heals the rest by it.

  Nothing stops it early. The `je 0x4484de` after `0x4483e4` follows a
  `sub [ebp-0x68], eax`, so it fires when a HealingDrain budget runs out,
  and that budget is -1 for every shipped healer (`0x447f19`). An earlier
  note here read it as stopping at the first 0; that was wrong. The spend
  flag (see "Bloodrage") is whether the **last** unit handled got
  anything. The binding heal is trunc(total × BindingHeal), and the total
  (`[ebp-0x48]`) includes revives.

On `sandbox-bloodrage`, an enraged shaman (heal 600, radius 2 by grid
distance, 2 jumps, falloff 0.5):

- **Aimed at the hurt axe thrower:** the list is [axe thrower, the fallen
  warrior at (0,4)]. It heals +480 and revives the warrior at
  600 × 0.5 × 0.25 = 75. The remake heals the axe thrower only.
- **Aimed at the fallen warrior:** the gather finds [warrior, axe thrower,
  warrior (1,1) at full health] and drops the full one off the end. It
  revives at 150 and heals the axe thrower +300.
- **The witch at (0,1), at full health,** is a target too. Her chain
  reaches the axe thrower through the full warrior, which heals it +150.

Ported in `combat.ts` `chainArc` (heal mode through a `canHeal` predicate,
`healRank`) and `heal.ts` `resolveHeal` (the chain from any target, the
trim, revives along it, `lastAmount` for the spend, the binding total). The
client logs a chained revive. Not ported: `AttackableByAll` crossing over,
cleanse as a reason to heal, and putting AttachHealProto on a revived unit.

Damage falls off by list position: the
per-hop factor above raised to the target's index in the hit list (the
resolver's `local_f8`), which for the wizard is just `0.75^n`. Found because
challenge083 (Wizard Dance) is only winnable if the last hop from (5,3)
goes to (6,2), 45° off the bolt's heading, not (4,2) at 135°; the engine's
earlier lowest-unit-id tie-break made it unwinnable.

**The split** (confirmed 2026-11-06). The Windblade's
`chainSplitCount="2"` (`chainJumps="1"`, `chainFalloff="0.5"`) forks her
blade off its target to the two best enemies beside it. Read from raw
disassembly of `FUN_0044eb30`:

- **The gather.** Each entry in the list is 0x14 bytes: the unit, then
  the entry it came from (`+0xc`) and its depth, `chainJumps` less the
  jumps left (`+0x10`). Reaching a unit that's listed already only
  rewrites those two, and the gather still carries on from it.
- **The fork** (`0x44eee8`-`0x44ef3d`). With any candidates, it takes one
  jump off (`0x44ef05`). Then it recurses into the first
  `min(chainSplitCount, candidates)` of the sorted candidates (`+0x3c`,
  `0x44ef0b`), one after the other, so the list is depth first. What a
  unit can choose from is fixed when it's reached. A unit an earlier
  branch lists in the meantime is still recursed into.
- **The damage** goes by list position, as above. The resolver's loop
  index `[ebp-0xf4]` (set at `0x446569`, stepped at `0x447575`) is how
  many times the factor is multiplied in (`0x446b95`). That factor is
  `(FUN_0044e160 × 0.1 + 1.0) × chainFalloff` (`0x446b84`-`0x446ba1`).
  `FUN_0044e160` is the attacker's RoleBonus, 0.0 for the wizard and, by
  the type constructor's default, for the Windblade, so the factor is just
  the falloff. Her second fork takes a quarter.
- **The visuals.** The resolver copies each entry's parent and depth into
  the hit's record (`+0xbc`/`+0xc0`, `0x447522`-`0x447536`); the target's
  parent is the attacker (`0x4462c8`). A chain hit's delay is depth ×
  0.15s (`0x42ebb3`, `0x52c2a8`). The bolt routine `FUN_004339d0` looks up
  each unit's record (`FUN_004314a0`, `0x433c7d`) and draws its bolt from
  the record's parent (`+0xbc`, `0x433c88`), starting depth × 0.15s in for
  an attack (`0x433e4a`-`0x433e64`; a heal's all start at once). Its taper
  still goes by place in the list, the hops left over the whole count
  (`0x433dd4`). So both of her forks come off the paladin together, the
  second a little thinner, as a screenshot of the original shows.

On Shields are Down! (challenge122) her first blow, at the paladin on 5,2,
forks to the grenadier on 6,3 and the bazooka on 6,1. They tie on distance
and angle, so the higher row is listed first. All three shields break. The
remake used to follow one path, and the bazooka kept its shield.

Ported in `rules/src/combat.ts` `chainArc` (`ChainSpec.splitCount`, read
by the client loader, and each link's `Hit.chainLink`), and the client's
`#attack`/`#spawnChain` and `chain-visuals.ts` `chainSchedule`, which
draw each bolt from its parent and time each hop and hit by its depth.
The remake used to draw each bolt from the unit listed before it, a hop
later each time.

### Ranged attack blocking (confirmed 2026-09-26)

Allies never block a shot; only enemies do. The attack/heal targeting check
`FUN_00444aa0` (the heal path calls it too) has three blocking modes, each a
global byte set from a `settings.xml` tag by the loader at `004a8efb`:
`restrictedTargeting` (`0x5a09e4`, same row/column only),
`rangedAttackBlocking` (`0x5a09e5`, a straight step-by-step walk where
_any_ live unit blocks) and `rangedAttackBlockingVersion2` (`0x5a09e6`).
Shipped `settings.xml` has the first two commented out and only v2 on. The
remake's earlier line walk was effectively v1, which is why the Cluster Bomb
wizard (challenge082) couldn't hit the void monk past its own knight.

v2 skips the check when the attack's `pierceMultiplier` (`0x20`) is > 0 or
`ignoresBlockers` (`0x24`, set on the tag's presence alone) is on. Otherwise
it asks `FUN_0044f440`: over every tile in the bounding box between
attacker and target, endpoints excluded, is there an entity that is
(a) not knocked out (state 9/10), (b) on a **different team** from the
attacker and (c) not wearing a buff with effect type 8, where the enum
follows the string table at `0x522dbc`: modifyStat 0, heal 1, redirect 2,
physicalEvasion 3, rangeIncrease 4, addShields 5, barrier 6,
terminateAOE 7 (the chain gather's `FUN_0044bb70(..,7)`), untargettable 8,
untargettableAtRangeIfAlive 9, attachProtoToLinkedUnits 10, UnequipProto 11,
Combo 12, SuperCombo 13. Such a tile blocks when
`ccpAngle(tile - attacker, target - tile)` is under the double at `0x52c2e0`,
0.78539848, which is π/4 plus 5 float ulps, so a 45° bend still blocks. A block
returns false (`00445096`) and sets the caller's out-flag for the "blocked"
icon. Ported as `rules/src/queries.ts` `hasLineOfSight()`. The untargettable
exemption isn't ported; only the TF2 spy's buff has it.

### A heal's reach (confirmed 2026-11-12)

Seen in the original by the user on Order Matters (528): the priestess
lights the impaler and the heavy for her heal past the void monks in
between, where the remake didn't. Read from raw disassembly:

- **The heal check** `FUN_004450d0(target, checkRange, ...)` measures only
  the reach when asked to (`0x4453a2`-`0x4453d2`):
  trunc(MaxRange (`FUN_0044dff0`) × HealRangeMultiplier (`+0x170`))
  against the Manhattan distance (`FUN_0044e6e0`). Then it checks
  HealingDrain (`+0x164`). It reads no MinRange (`+0x148`), and it makes
  no blocker test.
- **The blocker test** `FUN_0044f440` has two callers: the attack check
  `FUN_00444aa0` (`0x44508d`) and the attack's victim gather
  `FUN_00445cd0` (`0x445f3a`).
- **Who asks the heal check.** The action dispatcher tries the attack
  check first and then the heal check (`0x444a07`, `0x444a31`). The target
  highlighter (`0x478533`), the shaman's chain (`0x44f1b2`), the heal
  resolver (`0x447fd3`) and the cast case (`0x42c0cd`) also call it, and
  none of them adds a blocker test. So nothing standing in between
  blocks a heal, an enemy no more than an ally.

Fixed in `rules/src/heal.ts` `computeHealTargets` (it used to apply the
attack's `hasLineOfSight`). Not changed: it still applies the healer's
MinRange, which the original doesn't, but no shipped healer has one
above 1.

### The sandvich (confirmed 2026-11-12)

`tf2-sandwich` is a dock buff for an ally: `<Effect type="heal">500`, a
`modifyStat` on `MoveRange` +2 (absolute), `<ConsumeType>Move</ConsumeType>`
and the `SpeedLines` aura (settings.xml: `Civ/TF2/Effects/SandvichSpeed01`).
Its help says "Heals an ally for 500 health and adds 2 range to next
movement." Read from raw disassembly:

- **The target.** The effect parser numbers `modifyStat` targets in
  table order (`0x48c54c`-`0x48c75b`, stored at the effect's `+0x8`):
  Hitpoints 0, MaxHitpoints 1, Power 2, Defense 3, Resist 4, Charge 5,
  RoleBonus 6, TeamBonus 7, PremiumBonus 8, Shields 9, PhysicalWeakness
  10, Spikes 11, RangedSpikes 12, SplashReduction 13, NonVictoryDamage 14,
  MoveRange 16, UnmodifiedPower 17, AttackRange 18. There's no 15.
- **The move range.** The getter `FUN_0044de70` starts from the type's
  MoveRange (`+0x144`). It adds the Speed square through `FUN_0048b1e0`
  (premium type 6, `0x44decb`), then runs each buff the unit carries (the
  item's class 1 or 2) through `FUN_0048ce00` on target 16
  (`0x44ded0`-`0x44df89`), truncating after each. It asks no auras. The
  move check `FUN_00445430` compares the Manhattan distance against it
  (`0x44547f`).
- **When it's used up.** ConsumeType Move is 12 (see "The combo potion").
  `FUN_0044e9b0(unit, forced)` takes a buff's item (class 2) off when its
  type is ActionOrMove 7 or ActionOrMoveOrDamage 9, or Move 12 when
  `forced` is 0 (`0x44ea66`-`0x44ea85`). The move action `FUN_00448870`
  moves the unit and then calls it with 0 (`0x4488f7`). The knockback
  `FUN_00450b20` calls it with 1 (`0x450d25`). So the sandvich goes with
  its carrier's next move of its own, teleports included, and a push
  leaves it on. It's the move it's used up on that gets the +2: the check
  comes first.
- **Its aura** goes with the rest of the move's auras once the walk is
  over (`0x42def8`).

Ported in `rules/src/queries.ts` (`effectiveMoveRange`),
`rules/src/moves.ts` (`applyMoveVerbose` spending a `consume: "onMove"`
buff), the client's `game-controller.ts` (`#move`, the same) and
`client/src/data-loader.ts` (target `MoveRange`, ConsumeType `Move`). Not
ported: ActionOrMove (7). ActionOrMoveOrDamage (9) is only the TF2
sniper's (see "The TF2 sniper's crouch").

### Spike armor (confirmed 2026-11-12)

`spikePlate` is gear: MaxHitpoints ×1.1 and a `modifyStat` on `Spikes`
+33 (absolute). Its help says "Deals 33% of damage back to attackers and
increases health by 10%." Hit Me, Heal Me (517) preplaces it on an enemy
warrior, and Placement is Key (525) on the player's own chieftain. Read
from raw disassembly:

- **The share.** `FUN_0044dad0(unit)` starts from 0 and runs each buff the
  unit carries (the item's class 1 or 2) through `FUN_0048ce00` on target
  11, Spikes (`0x44db7a`), truncating after each. It returns
  min(1, that × the double at `0x52c1a8`), stored as a float32. That
  double is the same 0.01f mitigation uses, so 33 gives
  0.32999998, and 100 HP taken sends back 32, not 33. No auras, and no
  type's own.
- **Who sends it.** It has one caller: the attack resolver `FUN_004460d0`,
  in its per-victim loop (`0x44747e`). After each victim's damage,
  debuffs and knockback, it adds trunc(share × the HP the damage routine
  took, `[ebp-0xc8]`) to `[ebp-0xf0]` (`0x44749c`-`0x4474a7`). So every
  unit the attack hits sends back its own share, a blast's or a chain's
  too, with its buffs as that hit left them. A victim knocked out by it
  still does, since the knockout takes no gear off. A crystal victim adds
  the CrystalSpikes premium's share the same way (board vtable `0xd4`,
  `0x4474b1`-`0x4474f0`). A cast (`FUN_0042bb40`) never asks.
- **Where it goes** (`0x447675`-`0x447731`). The leech and the spikes
  settle as one figure: trunc(TeamBonus × HP sum × leechPercentage), less
  the spikes' total.
  - Above 0, the attacker heals it through the HP pool.
  - Below 0, an attacker on less than 100 HP takes nothing (`0x4476eb`).
    Otherwise it takes the rest, at most what leaves it on 100, through the
    damage routine `FUN_00448a70` with its own DamageType (`+0x160`).
    That's an ordinary hit on it: its own Defense or Resist takes their
    share, a shield or Ubercharge stops it, its Damaged buffs wear off, and
    a StopOnDamage link of its own ends.
- **What it looks like.** The attacker's record carries the HP change.
  The attack's reaction loop plays no reaction clip for the actor's own
  record (`0x42ee77`), so the attacker doesn't flinch. Its health bar
  moves at the record's delay + 0.12s, like every record's
  (`FUN_00435070`, `0x42f1f0`-`0x42f214`). That's with the victim's bar,
  so the damage shows with the hit, as the user saw in the original
  (2026-11-12). Only its damage number waits another 0.2s (`0x52c210`),
  added when the record is the actor's (`0x42f05b`-`0x42f061`).

Ported in `rules/src/queries.ts` (`spikesFraction`), `rules/src/combat.ts`
(`resolveHits`' `spikesBack`, and `resolveAttack` settling it with the
leech into `AttackResult.spiked`, its own hit through `resolveHits`,
`SPIKES_FLOOR_HP`), `rules/src/moves.ts` (the link check sees it),
`client/src/data-loader.ts` (target `Spikes`) and the client's `#attack`.
The client plays the attacker's damage at the clip's last Attack tag, the
time the remake already gives the attacker's record. Its bar moves 0.12s
on, with the victim's, and its number `ACTOR_FLYOUT_EXTRA_SECONDS` after
that (`#playEventReactions`' `numberLag`; at first the bar waited with
the number, which the user saw as late). It plays no flinch
(`#playEventReactions`' `flinches: false`). Not ported:

- the CrystalSpikes premium square, which no shipped board has;
- RangedSpikes (target 12, the unused `blastPlate`'s 50), which this getter
  doesn't read;
- an attacker that its own spikes knock out. Only negative Defense could
  amplify the damage that far. The original plays it no fall either.

### The TF2 sniper's row (confirmed 2026-10-25)

The sniper's help says "Can target enemies anywhere in his row". He has
MaxRange 1 and `<BonusRange X="7"/>`, which the parser reads as XMin -7,
XMax 7 (see "The TF2 train"). Read from raw disassembly of the
targeting check `FUN_00444aa0`:

- **Within MaxRange.** A target no more than `FUN_0044dff0`'s range away
  (Manhattan, `0x444e26`) is in reach. That range is the type's MaxRange
  (`+0x14c`) plus any `rangeIncrease` buff the attacker carries. Only
  `rangeBuff` has one, and nothing hands it out.
- **Along a line.** Beyond that, the check sets a flag (`[ebp-0x31]`,
  `0x444ec0`-`0x444f77`) for a target in the attacker's own row that's no
  more than MaxRange + XMax to its right or MaxRange - XMin to its left,
  or in its own column within MaxRange + YMax above or MaxRange - YMin
  below. The box isn't mirrored for player 1 here. For the sniper that's
  8 squares either way: his whole row, and nothing off it.
- **Or else** a lunge (`FUN_00445a70`), or one of two spotting rules
  (`usesSpotter` at AttackInfo `+0x26` with a `spottingBuff` target,
  `FUN_00445ba0` with `SpotTargetRange` at `+0x28`). No shipped unit uses
  either spotting tag.
- **No MinRange.** Nothing in the check reads MinRange (`+0x148`). Only
  the crystals and the bamboo, which never attack, have one above 1.
- **Then line of sight** as for any shot (see "Ranged attack blocking"):
  an enemy in between blocks him, an ally doesn't. A target that passes
  the reach test and fails line of sight gets the "blocked" icon
  (`0x445096`).
- **The reticle.** `FUN_0044b530` gives a target beyond MaxRange the
  ability reticle (frame 4) only while it's within the attack's Intercept
  (`+0x1c`, `0x44b5bd`): the chieftain's lunge targets. The sniper has no
  Intercept, so his targets along the row take the plain one.

Ported in `rules/src/queries.ts` `inAttackReach()` (used by
`computeAttackTargets()`, keeping the remake's MinRange floor under
both), `client/src/sides.ts` `computeBlockedTargets()` and the reticle
choice in `client/src/game-controller.ts`. Heals don't go through this
check at all (see "A heal's reach" below). His `assaultBoost` has its own
section ("The assault boost"), and so does his crouch, next.

### The TF2 sniper's crouch (confirmed 2026-12-26)

"Crouched attacks do bonus damage." `tf2a-sniper` has `<AutoAttach
attachProto="tf2a-snipeBuff" endOfMyTurn="true" endOfOpponentTurn="false"/>`
and a second puppet, `TF2-SniperCrouched`, as its `<Upgrade>`. The buff is a
`modifyStat` on `UnmodifiedPower`, +250 absolute, with `<UpgradesPuppet/>`
and ConsumeType ActionOrMoveOrDamage. Read from raw disassembly of the Steam
build:

- **The tag** is parsed at `0x49074b`-`0x4907cc`: the buff at EntityTypeInfo
  `+0x1e8`, `endOfMyTurn` `+0x1ec`, `endOfOpponentTurn` `+0x1ed`.
- **When it goes on.** In two places:
  - The action that spends the last AP. The executor's tail
    (`0x42cc12`-`0x42cc42`) runs `FUN_004570c0` on each unit when the
    action cost something. It attaches while the player's AP is 1 and the
    action's cost is 1, and the AP is only taken after the executor returns
    (`0x44418b`). So he's down before the turn is sent, and an undo of that
    action takes it back.
  - The turn's end, `FUN_0045a030`, for a turn ended with AP left:
    `FUN_0045a510`, after the bodies expire and the charges refill and
    before the EndOfTurn drop.

  Either way not on a unit that still has it (`FUN_0044bb10`), nor a
  knocked-out one, so it never stacks.
- **The 250.** `FUN_0044bde0` sums effect target 17 over the unit's buffs,
  from 0. Its only caller is the attack resolver (`0x446d51`), which adds it
  to the hit's flat bonus, with the axe thrower's cut-down and the Shaolin's
  combo, for each unit hit. So the scroll's x3, the melee/ranged multiplier
  and his `assaultBoost` don't scale it: 300 on a crystal, not 175. The
  target's Defense does take its share. It isn't in his Power, so it doesn't
  make a big attack.
- **When it comes off** (ConsumeType 9):
  - his own attack, whatever it hits (`FUN_0044e890`; a heal or an ally
    ability would too, but he has neither);
  - his own move, or a push that moves him (`FUN_0044e9b0`, `0x4488f7` and
    `0x450d25`);
  - a hit on him, even one his Defense takes all of, but not one a shield
    eats (`FUN_00448a70`, `0x448e30`-`0x448e60`).
- **Going down.** The attach is an Equip action nested in the one before it,
  played once that one is done (`0x42a96d`). `FUN_0043fae0` plays the
  buff's `EquipAnim`, `Ability` (0.667s), on the standing puppet with a
  0.15s blend in (`0x43fb5a`). Its `<BlendAnimFromEquip>` is empty (-1), so
  nothing follows and he holds the last frame until the equip is done, 0.95s
  in all. Then `FUN_0042ab20` swaps in the crouched puppet with a 0.15s
  blend to its Idle.
- **Getting up.** The action that spends it plays on the crouched puppet,
  whose Attack and AttackBig are `AtkKneeling01`. He takes the standing one
  as that action finishes, with the same 0.15s blend, and gets up on it:
  the buff's `UnequipAnim`, `Ability2` (`AbilityKneeling01`, 0.667s, his
  hips rising from 33 to 42). The buff-removal routine stores the type of
  what it takes off in the unit's record (`FUN_0044c630`, `0x44c6a5` →
  `+0x94`), and `FUN_0042ab20` plays that type's `UnequipAnim` right after
  the swap (`0x42abeb` → `FUN_00440010`), with a 0.15s blend in.
  - Every way of losing the crouch goes through that routine, so he gets up
    after his own shot or walk as after a hit or a push. A unit in state 9
    (knocked out) doesn't (`0x44006a`).
  - `BlendAnimFromEquip` is empty (-1), so nothing follows the clip
    (`0x497bbf`), and it isn't a loop: he holds its last frame until
    something else gives him a clip.
  - Corrected 2026-12-27: this said the clip never plays. The user saw it
    in the original.

The remake differs in four places:

- A flinch or a shove still going as the action finishes plays out first,
  and he gets up after it. The original cuts it short.
  A blow that comes while he's getting up leaves him at it until it lands
  (`UnitAnim.playsOn`).
- Once up, he blends back into his idle rather than holding the last frame.
- When the action that ends the crouch also ends the game, he goes straight
  to his celebration.
- An action that wins a challenge on the last AP doesn't bring the crouch,
  because the celebration starts then. How the original orders the two
  isn't traced.

Ported in `rules/src/buffs.ts` (`attachTurnEndBuffs`, `unmodifiedPower`,
`consumeMoveBuffs`), `rules/src/combat.ts` (`resolveHits`, `resolveAttack`,
`pushedOut`), `rules/src/moves.ts` (the turn's end), the client's
`data-loader.ts` (`AutoAttach`, `UpgradesPuppet`, target `UnmodifiedPower`)
and `game-controller.ts` (`#finishAction`, `#crouch`, `#kneel`,
`#changeLook`). Not ported: `endOfOpponentTurn`, which no shipped unit sets.

### The TF2 pyro's pierce (confirmed 2026-10-26)

The pyro's `<AttackInfo pierceMultiplier="1.0" ignoresBlockers=""
piercesPast=""/>` makes its flame burn through a line. The AttackInfo
parser stores `pierceMultiplier` at `+0x20` (`0x48e133`), `ignoresBlockers`
at `+0x24` and `piercesPast` at `+0x25` (`0x48e156`, `0x48e172`). The
constructor writes the word `0x100` at `+0x24` (`0x48dc23`), so
`piercesPast` starts on, and the attribute can only set it again: every
pierce reaches past its target. Read from raw disassembly:

- **The gather.** The victim gather `FUN_00445cd0` only pierces when the
  attack has no blast radius (`0x445e74`). With `pierceMultiplier > 0`
  (`0x445fc0`) and the target in the attacker's row or column
  (`0x445fea`-`0x445ff8`), it takes a line from the attacker. With
  `piercesPast`, the line ends at the far end of the attacker's reach that
  way: MaxRange (`+0x14c`), plus the BonusRange's `XMax` (`+0x188`) along a
  row or `YMax` (`+0x190`) along a column, in either direction
  (`0x44600d`-`0x446077`). Without it, the line would end at the target.
  Aimed anywhere else, the gather takes the target alone (`0x4460a0`).
- **The line.** The board's slot 27, `FUN_00453500(list, from, to, 1)`,
  walks the squares between the two points, lowest first, ends included,
  and lists whoever stands on each. That includes the attacker, and the
  target is left where it falls in the order rather than moved to the
  front.
- **Who burns.** The resolver (`FUN_004460d0`) drops anyone on the
  attacker's own side (`FUN_0044e840` at `0x44696d`) and any body that
  isn't the target (`0x4465ce`). Each other unit takes `pierceMultiplier`
  (`0x446b45`-`0x446b57`) times the usual share,
  `AOEDamageConservation` to the power of its distance in squares from
  the target (`FUN_0044e760`). It also loses a `SplashReduction` stat
  (`FUN_0044d9b0`, stat 13), which no shipped buff has.
- **Not done:** the hit's travel for a pierced unit is measured from the
  attacker (`0x42ec1f`, see "Projectile motion"). The client still times
  every hit of an attack the same.

In Skirmish (challenge102), the soldier's rocket knocks the priestess
back into line with the void monk. The pyro steps into 4,2, and with the
jarate on the monk its flame takes them both. Its first winning line
was found by searching every five-action line with the rules' move
generator.

### The TF2 spy's backstab (confirmed 2026-10-28)

The spy's `<AttackInfo BackstabMultiplier="4"/>` (the only one in the
data) hits four times as hard from behind. The parser reads it as a
float into AttackInfo `+0xac` (`0x48e572`); the default is 0.

- **When.** The resolver (`FUN_004460d0` at `0x446e02`-`0x446e74`) checks
  each unit it hits. All of these must hold:
  - the multiplier is above 0;
  - the victim isn't in its owner's victory pool (`FUN_0044eae0`, a
    crystal);
  - the victim's type isn't `<Inanimate/>` (`+0x19e & 0x8`, set at
    `0x48ff19`: crystals, the dispenser, the sentry and the bamboo);
  - the attacker stands past the victim the way its own side faces. For
    player 0 that's a greater x than the victim's; for player 1 a smaller
    one. Only x is compared, so a hit from straight above or below isn't a
    backstab, and one from a row off still is.
- **How much.** The multiplier goes into the float product of the hit's
  factors (`0x446ea0`), with the share and the melee or ranged
  multiplier. Power times that, truncated, is what reaches Defense. So
  the spy's 200 becomes 800 before mitigation.
- **The clip.** The resolver also flags the action's record (`+0xb5`).
  The attack visuals check that flag along with a raise's (`0x42e474`)
  and send it to the same branch (`0x42e57c`). That branch plays anim 22,
  the Ability clip, and clears the ranged flag. So a backstab swings
  with the spy's Ability, his `AtkBackStab01` (hit at 1.65s, with
  `TF2_Spy_BackStab.mp3`), whether or not it's a big attack, and fires
  no shot.

Ported in `rules/src/combat.ts` (`isBackstab`, `resolveHits`,
`AttackResult.backstab`) and the client's `#attack`.

Both spy challenges win through the game controller:

- **Get Him! (104).** The soldier's rocket knocks the void monk back to
  4,3. The spy, moved to 5,3, stabs it from behind.
- **Stabbing Time (106).** The pyro, from 3,2, flames the knight twice,
  and each one runs on through the archer at 5,2 and knocks it out. The
  spy is deployed onto the archer's body (5,2 is in the deploy zone). The
  deploy stomps it, so the TF2 action point refunds it. He then backstabs
  the knight's last 520.

Deploying onto a body in your own zone is open to any unit: the deploy
check `FUN_00445610` passes a knocked-out occupant (`0x4456e9`) to the
zone check like an empty square. The wraith's `DeployToEntityState` only
adds bodies outside the zone. The client's `unitDeployTiles` already did
this.

### The TF2 soldier's ranged-only knockback (confirmed 2026-10-29)

The soldier's `<AttackInfo knockback="1" rangedOnlyKnockback=""/>` (the
only one in the data) shoves what his rocket hits, but not what his blow
from beside it hits.

- **The flag.** The parser sets AttackInfo `+0x71` when the attribute is
  there at all (`0x48e3e5`), whatever its value, like `whirlwind` and
  `execute`.
- **The check.** The knockback applier (`FUN_00450b20` at
  `0x450b6b`-`0x450b83`) reads it for each unit it would move. With the
  flag set, it calls `FUN_0044e6e0` with that unit and the attacker, and
  `1` for a Manhattan distance (`0` would ask for the larger of the two
  offsets). At a distance of 1 or less, the knockback is off for that
  unit. The applier's other path, for an `<AutoKnockback/>` type (see
  the scout's section below), is OR'd with this one and doesn't read the
  flag, so a scout is still moved.

Ported in `rules/src/combat.ts` `resolveHits()`
(`AttackSpec.rangedOnlyKnockback`) and `client/src/data-loader.ts`. Test
board: `sandbox.html` → "TF2 knockback" (`Puzzles/sandbox-knockback.xml`).

On Skirmish (102), the soldier can walk onto the priestess's body at 4,2
and strike the impaler at 4,3 from beside it. The impaler falls where it
stands, and the soldier can walk onto its body too, winning that action
point back.

### The TF2 scout's auto knockback (confirmed 2026-10-29)

The scout's `<AutoKnockback/>` (the only one in the data) gets it knocked
back by any attack, whatever the attacker's own knockback. The tag sets
the type flag `+0x19d & 2` (`0x49013b`).

- **The test.** The knockback applier (`FUN_00450b20`) moves a unit if
  either of two things holds (`0x450b5f`-`0x450bb3`), and the unit's type
  isn't NotKnockbackable:
  - the hit's own knockback: the attacker's isn't 0, the resolver didn't
    pass its MagnetRange flag (`0x44738c`), and it isn't a ranged-only
    knockback struck from beside;
  - an AutoKnockback type whose state isn't 9 (knocked out) or 10. The
    damage call that comes first (`FUN_00448a70`, through `FUN_004490e0`
    and `FUN_00449180`) knocks a unit out at 0 HP (`FUN_00448ee0`, state 9
    at `0x449099`), so this only moves a scout the hit leaves standing.
- **How.** Only the hit's own knockback can pull: the direction is turned
  round for a negative knockback only when the first test holds. The
  distance is the attacker's knockback's size, at least 1 for an
  AutoKnockback type. So a spy's blow (no knockback) knocks a scout a
  square away, and the chieftain's (-1, and a MagnetRange) does too.
- **Which way** (`FUN_00450a60`): away from the attacker, or for a radial
  blast away from the impact square. For an AutoKnockback type with no
  way out from there (it was the target), it's away from the attacker
  after all.
- **Only for an attack's hits.** The resolver calls this for each hit that
  took HP (`local_cc > 0`, `0x4473a4`). A cast's push (`FUN_00436030`) runs
  only for a power whose own knockback is above 0 (`0x42c755`), when the
  first test already holds for everyone.
- **The chieftain's pull.** `FUN_0044fd00` gathers the enemies around him
  from the board after his hits, so a scout his blow knocked back is
  gathered from where it landed, and pulled back. Each pull rewrites the
  unit's from and to in the action's record (`FUN_004314e0` finds the
  existing entry), so the record shows only the pull.
- **After a lunge** there's no pull. The scout's knockback takes 1s when
  the chieftain's attack is big, as his big spin's pull does (see the
  chieftain's lunge).

Ported in `rules/src/combat.ts` (`resolveHits()`, `magnetPull()`;
`UnitStats.autoKnockback`), `client/src/data-loader.ts` and
`client/src/hit-reaction.ts` (`shoveSeconds`, `BIG_MAGNET_SHOVE_SECONDS`). The
client draws a unit moved twice in one action as one move, from where it
stood to where it ends, as the original's record and `CCMoveTo` do
(`game-controller.ts` `#playEventReactions`). Test board: `sandbox.html` →
"TF2 knockback" (`Puzzles/sandbox-knockback.xml`).

That only a hit that took HP shoves goes for every attack's knockback, not
just the scout's: a hit a barrier ate, or too weak to get through
Defense, moves nobody (`resolveHits()`, `damage > 0`).

### The TF2 heavy's spin-up (confirmed 2026-10-27)

The heavy's `<AttackInfo RepeatedAttackBonus="50"/>` makes each attack in
a row hit harder. The parser reads it as an int into AttackInfo `+0xa4`
(`0x48e52c`). It's used in the effective-Power function `FUN_0044d140`.
That function works in this order:

1. Base Power, plus 50 per soul.
2. The premium square.
3. Buffs.
4. Auras (`FUN_00447b90`).
5. The enrage multiplier (`+0x78`/`+0x7c`).
6. Two blast and HP terms no shipped unit uses (`+0x58`, `+0x80`).
7. **The repeat bonus** (`0x44d4fd`-`0x44d569`).
8. Rounding to 5.

- **The run.** The game keeps the turn's actions in a list (`+0x50`/`+0x54`,
  the current one at `+0x60`). The function finds the current action and
  walks back from the one before it. It counts actions that are attacks
  (type 4, `+0x20`) by this same unit (`+0x1c` against the unit's
  `+0x24`), and stops at the first that isn't. Any other action breaks the
  run, whoever makes it. With no current action in the list (a preview),
  it counts back from the list's end.
- **The bonus.** Power gains RepeatedAttackBonus x that count, before the
  rounding.
- **Big attacks** compare that effective Power with the threshold. So the
  heavy's second shot in a row under the medic's ubercharge (100 x 1.5 +
  50 = 200, over 1.6 x 100) is his big attack, "Cry More".

In Line Them Up (challenge105) it goes like this:

- The ubercharged heavy at 4,4 shoots the third wizard. His splash also
  hits the second and the fourth for 150.
- His second shot, at the second wizard, is "Cry More" for 200. It knocks
  out the first three wizards.
- The demoman walks onto two of the bodies, each walk refunded by the TF2
  stomp's action point. From 5,2 he lobs at the last two.

A search of every line with the rules found 60 wins, all opening with
those three actions.

Ported in `rules/src/state.ts` (`GameState.attackStreak`, `noteAction`),
`buffs.ts` (`effectiveStat`) and `moves.ts`. In the client, every action
but an attack ends the run when it starts (`#pushHistory`). An attack adds
itself once it's resolved. Ending the turn ends the run, and undo restores
it. One simplification: the original would also count a heal made right
after the healer's own attacks, but no shipped healer has the bonus.

### The TF2 stomp's action point (confirmed 2026-10-26)

Every TF2 unit has `<APForStomp/>`, the team bonus ("stomping gives an
AP"). The parser sets EntityTypeInfo `+0x19d` bit `0x40` (`0x48fea9`).
Read from raw disassembly:

- **The grant.** It sits in the stomp itself, `FUN_0044f810(this=body,
flag, stomper)`, after the Bloodrage loop (`0x44fb8a`-`0x44fbee`).
  These conditions must all hold:
  - there is a stomper (its second argument);
  - it's on the other side from the body (`+0x2c`);
  - its type has the bit;
  - the body isn't in its owner's victory-pool list (`FUN_0044eae0`, the
    same crystal test the Bloodrage loop makes inline at `0x44f97a`);
  - the body's type doesn't die when knocked out (`+0x199 & 0x10`), so an
    attack that kills a phantom outright earns nothing.

  Then `FUN_00487fe0(player, 1)` adds 1 to the stomper's player's AP
  (`+0x18`), with no cap, and refreshes the wheel if that player is
  active. Every stomp with a stomper goes through it: a walk or deploy
  onto a body, an attack aimed at one, a lunge's landing. A train's
  stomps have the TrainHazard as stomper, which lacks the bit.

- **The burst.** The stomp burst spawner `FUN_00434d60` makes the same
  checks first (`0x434dbb`-`0x434e06`). On them it spawns
  `Civ/TF2/Effects/CorpseStompAP01` (`0x51d6a0`) in place of
  `Effects/CorpseStomp01` or the orcs' burst. That puppet carries its own
  "+AP" (`AP_Plus` on `BoneArcMain`).
- **The wheel.** When the stomper's side is the local player
  (`0x434e3a`), `FUN_00483a50(delay)` builds
  `Civ/TF2/Effects/APRegen01` (`0x521d98`) as a child of the AP wheel
  (scene `+0x14c`, the wheel button the gems hang from) at its centre,
  z 10 over the gems. It's turned `-72 - 72 x AP` degrees (the doubles
  at `0x52c5f0` and `0x52c5f8`). The AP is read as the visuals are built,
  which is before the action's own price comes off: `FUN_00444030` runs
  the action (`FUN_00456ce0`: the executor, then `FUN_00457720`, which
  builds an idle board's visuals at once) and only then takes the price
  off (`0x444223` for a move). So it sees the stomp's point but not the
  walk's cost, and that turns its gem onto the slot of the point just
  regained. It's hidden until the stomp's delay, then plays its Play
  once: `Sequence(Delay, Show, Play)`. The clip is 1.04s and every part
  ends at alpha 0. Nothing else calls `FUN_00483a50`, so the scout's free
  deploy lights no gem. The iOS build agrees: its one use of the
  `APRegen01` name (`0xe03b6`) is in a function called only from its
  stomp burst (`0x14c4d0`, just after `CorpseStompAP01`), and its two
  uses of `APSpawn01` are plain effects on the board. Checked against
  both games by the user (2026-10-27).

Ported in `rules/src/stomp.ts` (`apForStomp`; `stompUnder` adds it) and
`combat.ts` (`AttackResult.apForStomp`). The client's `#stomp` picks the
burst, and `#showApRegen` draws the gem on the wheel (`ApWheelDraw.effects`),
turned for the AP plus the action's price. Its art hangs its CornerOffset
back from the centre, the effect factory's corner anchoring. The client
plays only the player's own actions, so it doesn't check whose stomp it
is. Checked headless on Skirmish: the pyro walking onto the priestess's
body at 1 AP keeps its 1 AP, and the gem lights over the first slot.

### Stomping (confirmed 2026-09-26)

Read from raw disassembly (`objdump` on `re/HeroAcademy.unpacked.exe`);
headless Ghidra wouldn't load scripts in that session. Entity state `+0x30`
is 2 for a unit standing on the board, 9 for a KO'd body and 10 for one
that's gone for good.

- **Who can stomp what.** The move check `FUN_00445430(unit, pos)` needs the
  mover in state 2 and `pos` within its move range (Manhattan distance, or
  teleporter to teleporter). If anything occupies `pos`, it must pass
  `FUN_00445a30`: state 9 and the body's own type has CanStomp,
  `+0x19c & 0x80`. That bit is on by default and cleared by `<CannotStomp/>`,
  which no shipped unit uses. **There's no team check**, so a unit stomps its
  own side's bodies as readily as the enemy's.
- **When it happens.** The action executor `FUN_0042bb40` (Deploy is case 2,
  Move is case 3) looks up the entity on the destination tile. If there is
  one, it calls `FUN_0044f810(this=body, 1, actor)` before moving the unit
  there, so deploying onto a body stomps it too. `FUN_0044f810` sets state 10,
  flags the body's visual record (`+0x34`) as stomped, and, with
  `useVictoryHealthPool` (`0x5a0958`) on, damages the body owner's pool by
  `victoryDamageOnCorpseStomp` (`0x5a095c`). Shipped `settings.xml` doesn't
  set that, so the damage is 0. It also puts `bloodrageBuff` on the body's
  standing teammates whose type has `Bloodrage` (`+0x19c & 0x10`, the orcs'
  team bonus), but only when the stomper is on the other side (see
  "Bloodrage").
- **Visuals** (`0042df0e`). If the record is flagged stomped, the body plays
  anim type 21, `Death` (`FUN_004496e0`; for every civ but JiangHu that's the
  same pose as `KnockedOutIdle`). The anim player's Death case (`0044a90c`,
  via the byte table at `0044af28`) runs
  `CCSequence(CCDelayTime(delay), CCSpawn(CCFadeOut(0.5), Death clip))` on
  the body's node, where 0.5 is the float at `0x51f190`, and clears its 27
  aura slots at the same delay. So the body fades out linearly over half a
  second from the moment it's stomped. Then `FUN_00434d60` spawns
  `Effects/CorpseStomp01` on it. The two exceptions are an orcs body
  (`Civ/Orcs/Effects/CorpseStompBR01`) and an enemy stomped by an
  `<APForStomp/>` unit (TF2: `Civ/TF2/Effects/CorpseStompAP01`, plus the AP;
  see "The TF2 stomp's action point").
  A callback (`00434c10`) plays `sound/KO_Player_Stomp.mp3`.
- **Other callers of `FUN_0044f810`.** The attack resolver `FUN_004460d0`
  stomps a KO'd _primary target_ (an attack on a body), and it destroys a unit
  the moment it's KO'd if its type has `DiesOnKnockOut` (`+0x199 & 0x10`; the
  phantom and the bamboo). In the attack visuals (the Attack case of
  `FUN_0042d720`), a hit's reaction anim comes from its record's before/after
  states (`+0x8`/`+0xc`): into state 9 plays anim 19 `KnockedOut`, ending in
  state 10 plays anim 21 `Death` (`0042edf8`). So a dying phantom plays its
  Death clip, which is its `KO01` fall, and fades out over 0.5s from the
  impact. It gets no stomp burst: that branch (`0042ed00`) also needs the
  record's `+0x28` to be 0, which a damaging hit's isn't.
  `FUN_0042bb40` also stomps under `<AutoStomp/>` units (`+0x19a & 1`, the
  train hazard).
- **Bodies expiring.** `knockoutDeathThreshold` (`0x5a08dc`, 1 in
  settings.xml) is compared at `0045a21f` in `FUN_0045a160`, presumably
  where an unrevived body finally goes. Not read yet.

Ported: moving or deploying onto a body (`rules/src/stomp.ts` `stompAt()`,
called by `applyMove` and by the client's `#move`/`#deploy`), the Death clip
and 0.5s fade, the default burst and sound, the puzzle `<onStomp count="..">`
trigger, and `DiesOnKnockOut` (`rules/src/combat.ts` `applyHits()`, with a
`death` event). The Death's clearing of the aura slots is ported too
(2026-11-08, `GameController` `render()`): a fading body shows no auras
from its fade's start, so its combo wisps play their exit then. A body
that's only knocked out keeps its auras, wisps included: the KnockedOut
case (`0x44a6b8`) hides none, and the record still counts its combo
debuffs (`FUN_0044bce0`, `0x42d6cd`). Attacking a body is ported for the wraith only (next
section). Not ported: `CannotStomp`, the orcs/TF2 variants and bonuses,
raising or exploding a body, and body expiry. The train's `AutoStomp`
and `Vaporize` are ported (see "The TF2 train").

### Teleporter squares (confirmed 2026-11-11)

Settings.xml's `<premiumTile type="Teleporter">` (premium type 7) has the
tooltip "move instantly to any other Teleporter square". Boards 501, 503,
506, 509, 513, 514, 517 and 518 have them, and so does a versus board in
`gameboards.xml`. Read from raw disassembly:

- **Where a unit can go.** The move check `FUN_00445430(unit in eax, pos in
ebx)` first wants the unit standing (state 2). Then it takes either:
  - `pos` within the move range by Manhattan distance (`FUN_0044de70`); or
  - the unit's own square and `pos` both premium type 7 (`FUN_0048b180`
    looks each up, `+0xc` is the type), with a move range above 0
    (`0x4454bf`-`0x4454e8`). The distance doesn't matter.
    Either way the board's `0xd8` refusal and the stomp check
    (`FUN_00445a30`) follow, as for any move.
- **What a teleport looks like.** The Move case of the action visuals
  (`0x42dc80`) checks the move's from-square (`+0x2c`) and to-square
  (`+0x3c`) for type 7. If both are, it calls `FUN_00431670` instead of
  playing the Move clip (`0x42dde8`). So a move between two adjacent
  Teleporter squares teleports too. `FUN_00431670`:
  - sets the unit's z for the far square and runs this on its node:
    `CCScaleTo(0.2, 1)` (a wait), `CCFadeOut(0.1)`, `CCMoveTo(0.001)` off
    the board to (1000, 1000), `CCMoveTo(0.001)` onto the far square,
    `CCFadeIn(0.001)`, its Deploy clip (anim type 6, through
    `FUN_00497870`, so no entrance pop), `CCDelayTime(0.4)`, then the "done"
    call (`0x4316ef`) that finishes the move;
  - spawns `Effects/Teleport01` (`0x51d454`) through `FUN_00434ff0` at once,
    on both squares: 12 points (`0x52c268`) below each one's centre (board
    vtable `0x38`), at the unit's z + 10. Its Play has
    `DWF_Teleport_Core.mp3` at 0;
  - writes its delay, 0, back as the move's time (`0x431943`). The rest of
    the Move case times things to that: the crystals at half of it, the
    auras (`FUN_00435120`), and a stomped body's Death, burst and callback.
    So all of those happen as the teleport starts.
- `TeleportActivate01`, `TeleportBeam01` and `PremiumTile_Teleport`'s
  `<activationSound>` aren't named in the binary. The square's overlay is
  the generic `<gridSlotOverlay>`.

Ported in `rules/src/queries.ts` (`isTeleporterSquare`, `computeMoveRange`)
and the client's `game-controller.ts` (`TELEPORTER_SCHEDULE`,
`TELEPORTER_DONE_SECONDS`, `TELEPORT_EFFECT`, `#move`, and `Teleport01` in
the effect preload on a board with a Teleporter square).

**The board's `0xd8` check** (traced 2026-11-11) is `GameBoard`'s slot
`0xd8` (vtable `0x5211d4`), `FUN_00478990(side, square)`: whether the square
is in `side`'s deploy zone. It reads the tile list the puzzle parser keeps
from `<deployZone>` (board record `+0x24`, `0x4916f4`-`0x491727`; `+0x20`
holds the premium squares) and compares x and y only, so a tile's own
`player` would be ignored (no shipped one has one). For side 1 it mirrors
x first (`width - x - 1`, `0x4789ba`). A deploy asks about the deployer's
own side (`0x4458a5`), so side 0 is the zone as listed and side 1 its
mirror. The move check asks about `1 - player` (`0x445506`): **no unit can
move onto the other side's deploy zone**, teleport or walk. 50 shipped
puzzles list a zone, so on each the player's units can't step onto its
mirror (column 8 for a column-0 zone). The attack-target check
(`FUN_00444aa0`) asks the same about a knocked-out target, in two places
(traced 2026-12-18):

- **An ordinary attacker** (`0x444bc4`-`0x444c05`) may aim at a body on
  the other side (`FUN_0044e840`), in state 9, no more than one square off
  (`FUN_0044e6e0`, Manhattan), if it lies in the other side's deploy zone.
  It can't walk there to stomp the body, so its attack does it, through
  the resolver's usual stomp (`0x4465fa`). Ported in
  `computeAttackTargets` (`rules/src/queries.ts`).
- **A raiser** (`0x444c53`-`0x444c9d`) may aim at a body there only if the
  type it raises has `<CanBeDeployedTo/>` (`+0x199 & 0x40`, only the
  phantom). So a necromancer can, and a Shaolin shadow, which raises the
  body's own type, can't. It returns no target there (`0x444c9d`), so the
  shadow can't stomp one from beside it either. A wraith or a witch raises
  nothing (the type lookup gives null, `0x444c51`) and isn't barred. Ported
  in `computeAttackTargets` too (`raiseBarred`).

The move ban was ported 2026-12-18: `GameState.deployZone` holds both sides' zones
(the client mirrors side 0's, `sides.ts` `withMirroredOpponentZone`), and
`inOtherSidesZone` (`rules/src/state.ts`) keeps `computeMoveRange` off the
other side's zone, walk or teleport, and stops a standing unit's push
before it (see "What a push may enter").

### Where a bamboo goes, and which bodies get a deploy ring (confirmed 2026-11-08)

`FUN_00477d10`, which lights a readied tile's targets, switches on the
type's `<DeployInfo>` kind (`[+0x214]+4`, parsed at `0x43c15d`-`0x43c20b`:
DeployZone 0, Unit 1, GameBoard 2, RemoteDeploy 3; jump table `0x4786b0`).

- **The ring.** Only the DeployZone case rings bodies: for a type with
  `DeployToEntityState` (`+0x1f0` not −1, `0x477eb8`), each body the tile
  check `FUN_00445610` passes gets the ability reticle (`FUN_0044b500`,
  `0x477f4d`). That's the wraith. The GameBoard case for a unit
  (`0x47804c`-`0x4780a6`) lights the tiles and marks nothing, so the
  bamboo, which also has `DeployToEntityState`, rings no body. The user's
  picture of The Runaround (126) in the original shows this.
- **The tiles.** The tile check's kind 2 branch (`0x445848`) passes any
  tile nobody's standing on, except, with `DisallowDeployZone` (`DeployInfo
+0xc & 0x40`, `0x43c3a6`), one in either side's deploy zone. A body whose
  state matches `DeployToEntityState` passes earlier (`0x4456e2`) unless
  it's a crystal's or in the other side's zone. So a bamboo in its own zone
  can only go on a body there.

The bamboo is the only unit deployed this way. Ported as
`UnitStats.deploysOnBoard` (`client/src/data-loader.ts`), read by
`unitDeployTiles` (`client/src/deploy-targets.ts`) and `GameController`'s
`bodyDeployTargets`.

**Onto a phantom** (traced 2026-12-18). `<CanBeDeployedTo/>` (type
`+0x199 & 0x40`, `0x4456f8`, only the phantom) lets any unit be deployed
onto a standing one, with no check of its side. The usual rule for the
tile still follows: your own deploy zone, or anywhere outside both zones
for a bamboo. The Deploy case then stomps it like a body (`FUN_0044f810`,
which never checks the state): a stomp, not a knockout, as its HP never
changes, and no action point for TF2, as it `DiesOnKnockOut`
(`0x44fbc9`). A wraith landing on one plays Birth, which goes by the stomp
flag (`0x42d958`), and a readied wraith rings one on its own deploy tile,
as the ring loop takes any unit on a tile that passes. Ported as
`UnitStats.canBeDeployedTo`, read by `unitDeployTiles` and `stompUnder`
(`rules/src/stomp.ts`).

### Wraith consume (confirmed 2026-09-29)

Raw disassembly again. `<SoulLeech/>` sets EntityTypeInfo `+0x199 & 0x8`
(parser `0x4902a2`). Four places read it: the targeting check, the attack
resolver, the attack visuals, and Soul Harvest's cast (`0x42c91b`, a
different effect: see "Soul Harvest" below).

- **Targeting** (`FUN_00444aa0`). Normally a knocked-out target fails. It
  passes at `0x444b97` when the attacker's type has SoulLeech. The same
  gate also lets through `RaiseDead` (`+0x16c`, the necromancer) and a
  positive AttackInfo `+0x5c` (corpse explosion). The body must be
  stompable (`FUN_00445a30`, state 9 + CanStomp). It can be on either side:
  the "not an enemy" branch at `0x444c12` only asks that an ally be knocked
  out. A crystal's body fails at `0x444c2e`. Range and blocking are then
  checked as for any attack. Nothing here reads the consume count, so a
  wraith that has hit its cap can still consume.
- **Resolution** (`FUN_004460d0`). A knocked-out primary target isn't hit.
  It goes to `FUN_0044f810(1, attacker)`, the stomp, and a non-crystal one
  is counted (`[ebp-0x10c]`). The leech step then runs, gated only on
  `leechPercentage > 0`: leech = trunc(damage to non-crystals × leech% ×
  `FUN_0044e260`). For a SoulLeech attacker it then calls
  `FUN_00450d40(count, attacker, &leech)` at `0x4476c9`, the only caller.
  That function, when the unit's consume counter `+0x64` is below 3, takes
  `n = min(count, 3 - counter)`, adds `100n` to the unit's max-HP bonus
  `+0x60`, adds `100n` to the leech, and adds `n` to the counter. The
  counter reaching 3 fires achievement 0x20. The leech then goes through
  the HP pool mutator `FUN_004490e0`, which rounds to 5 and caps at max HP.
  The max-HP getter `FUN_0044dbf0` returns round5(base + gear + `+0x60`), so
  the cap already includes the new 100. The resolver's closing buff burn
  (`FUN_0044e890(local_148, 1)`) always runs, but `local_148`
  (`[ebp-0x144]`) is only set as a hit's damage is worked out
  (`0x446f0e`), and only that flag burns PowerUsingAction buffs. So a
  consume, which hits no unit, keeps them (traced 2026-10-14; see
  "Bloodrage").
- **Power** (`FUN_0044d140` at `0x44d1aa`). Base Power + 50 × counter,
  then the premium square, then buffs. The big-attack test still compares
  against the type's bare Power.
- **Persistence**. The KO routine `FUN_00448ee0` touches neither `+0x60`
  nor `+0x64`, so the gains survive a knockout and a revive.
- **Visuals** (`FUN_0042d720`). At `0x42e525`, a SoulLeech attacker whose
  primary record's before-state is 9 plays anim type 34 (`0x22`,
  `Consume`, from the string table in `FUN_00404120`) instead of its attack
  clip. The wraith's Consume01 clip carries its own sound
  (`DE-Wraith_Consume.mp3`), its `Effects/FX-WraithConsume01` puff and one
  `Attack` tag at 0.7s. The body's record is flagged stomped with no HP
  change, so the branch at `0x42ed00` gives it the usual stomp: Death clip,
  0.5s fade, `CorpseStomp01` burst and thud at the hit time.
- **Growing** (the puppet tiers). The `<Upgrade>` paths nested in a
  `<Puppet>` are parsed at `0x490c20` into a list at EntityTypeInfo
  `+0x2b8`. `FUN_00434af0(entity, level)` shows the base puppet (`+0x128`)
  at level 0, upgrade `level - 1` above that, and changes nothing past the
  end of the list. The level is `FUN_0044f650`: the consume counter
  `+0x64`, plus one for each carried buff whose BuffInfo `+0x24`
  (`<UpgradesPuppet/>`, only on two TF2 buffs) is set, plus one while it
  carries `bloodrageBuff` (`FUN_0044fe60`). The attack visuals compare the
  attacker record's level before and after (`+0x60`/`+0x64`, `0x42e36a`).
  When it rose, they stop the unit's actions and run
  `CCSequence(Consume clip, CCCallFuncND(0x434b80, new level))`
  (`0x42e3dd`-`0x42e433`). The callback swaps the puppet and plays anim
  type 22, `Ability`. So the wraith keeps its old look until the Consume
  clip ends. The four tiers share every clip and tag. They differ in
  armour/glow attachments and in `<ScaleX>`/`<ScaleY>`: 0.85, 0.9, 0.95
  and 1.0 (see below).
- **Deploying a wraith onto a body** (`DeployToEntityState KnockedOut`,
  EntityTypeInfo `+0x1f0`, default -1; the state enum is `FUN_00454c20`,
  KnockedOut = 9). The tile check `FUN_00445610` returns true at
  `0x4456e2` as soon as the occupant is in that state, isn't a crystal,
  and the tile isn't in the other side's deploy zone. It skips the
  deploy-zone check that follows, so a wraith can land on almost any body
  on the board. The deploy then stomps the body as any deploy onto one
  does: the body plays Death, with 0.2 (`0x519ebc`) passed to
  `FUN_004496e0` in what looks like its delay slot (not traced further),
  plus the stomp burst. When that happened and the unit's type is literally named
  `wraith` (`0x42da06`), the wraith plays anim type 35, `Birth`, with
  `Effects/WraithSpawn01` in front of it, instead of anim 6, `Deploy`
  (`0x42da9e`-`0x42dadf`). It grants nothing: it never reaches
  `FUN_00450d40`.

Ported in `rules/src/soul-leech.ts` (the constants and the cap),
`rules/src/queries.ts` `computeAttackTargets()` (bodies as targets),
`rules/src/combat.ts` `resolveAttack()`/`applyAttackResult()` (stomp, max
HP, heal), `rules/src/buffs.ts` `effectiveStat()` (Power), and the client:
`#attack` (Consume clip, stomp visuals, the tier swap after the clip and
the Ability that follows), `#puppetLevel` (the tier), `deploy-targets.ts` `unitDeployTiles()` and `#deploy` (Birth and
WraithSpawn01). Not ported: the
possible 0.2s Death delay on a deploy stomp (the remake stomps at once), the
plain `Deploy` clip for every other unit, and leech's `FUN_0044e260`
multiplier.

### Soul Harvest (confirmed 2026-10-05)

Soul Harvest (`arealeech`) is a power: Power 100, AOERadius 1, Magic, with
`<TransferToAllies>1.0`, `<SoulLeech/>` and `<CanRevive hpMultiplier="1.0"/>`.
Its blast is an ordinary cast. What the caster's side gets comes after it,
in the cast case of the action executor (`FUN_0042bb40`,
`0x42c80f`-`0x42ca1f`).

- **The pool.** While the blast lands, each unit's HP loss (the return of
  the damage function `FUN_00448a70`) is summed into `[ebp-0x98]`, unless
  the unit is a crystal (`+0x199 & 4`) or `<Inanimate/>` (`+0x19e & 8`)
  (`0x42c5ef`-`0x42c60a`). That's the same sum the attack leech uses. If
  TransferToAllies (EntityTypeInfo `+0x168`) and the sum are both above 0,
  the pool is trunc(sum × TransferToAllies) (`0x42c84e`).
- **Who shares it.** Every unit on the board (`FUN_00457680` kind 1, the
  board's list) owned by the caster (`+0x2c`) that isn't a crystal
  (`0x42c8c5`-`0x42c8ed`). There's no state check, so knocked-out allies
  count. Units still in the dock don't.
- **The share.** `idiv (U + 3)` (`0x42c943`), then floor(x / 5 + 0.5) × 5
  (`0x42c950`-`0x42c973`): **H = round5(trunc(pool / (U + 3)))**. That is
  the wiki's formula, "H = 1/(3+U) x D, rounded to the nearest 5". The
  division truncates first, which changes nothing in the wiki's two worked
  examples (400 / 6 = 66 gives 65; 780 / 10 = 78 gives 80). A pool or
  share of 0 changes nobody.
- **Each ally.** With the power's SoulLeech (`+0x199 & 8`), H goes onto the
  unit's max-HP bonus `+0x60` (the wraith's consume uses the same field)
  and the record's `+0x35` is set (`mMaxHealthChanged`, which is only
  serialized, never drawn). Then a knocked-out unit goes to `FUN_00448600`
  with `+0x174`, the power's CanRevive multiplier (the constructor default
  is 0.2, `0x48ead8`). That revives it on trunc(H × multiplier), through
  the HP pool mutator, and stands it up (state 2) if that's above 0. Any
  other unit is healed by H (`FUN_004490e0`), capped at the max HP that
  just grew by H. So a unit at full health still gains all of it, which is
  why the number always shows in full.
- **What it looks like.** The cast visuals give a record whose `+0x28` is
  positive a 1.0s delay (`0x4302b7`), not the blast's 0.7. A revived unit
  plays anim 24, `Revived` (before-state 9, `0x4305f6`). A healed one gets
  an idle refresh (`FUN_004492a0`). Neither gets the ReviveBack/Front
  effects: those come from `FUN_00431e90`, which this case runs only for
  after-state 1. Then `FUN_00434280` gets the HP change.
- **Every heal number** goes through `FUN_00434280` (`0x434280`). A
  negative change goes to the damage flyout `FUN_00482b30`, which shows
  minus the change, with no sign. A positive one is shown 0.3s later
  (`0x4342da`) by `FUN_00482e80`, which streams `"+"` and then the amount
  into a `healingflyout` label (`0x482f6e`). iOS 1.4.7 does the same
  (`0xdf256`-`0xdf272`), and the heal action calls it too (`0x42f773`).
  The user confirmed it in the original (2026-10-05): a heal, Soul Harvest
  and the wraith's consume all show a "+". `FUN_00434280` then runs
  `FUN_00431a00` at that same moment.
  - If the unit is the action's actor and its AttackInfo leechPercentage is
    above 0, this spawns `Effects/SoulLeech01` (`0x431abc`).
  - Otherwise it spawns three `HealingCross.png` sprites at the unit's
    position + (0,-10), (-15,0) and (15,10) points. Each starts at opacity
    0 and scale 0.1, then runs `Sequence(Delay(0.15 × i), Spawn(MoveBy(0.4,
(0,45)), Sequence(FadeIn 0.1, Delay 0.2, FadeOut 0.1),
Sequence(ScaleTo(0.15, 1), ScaleTo(0.25, 0.1))))`
    (`0x431b07`-`0x431e5a`). These are the green plus signs. Cross i's
    delay is the time handed in plus 0.15 × i (`0x431e2e`-`0x431e3b`).
  - It does nothing for a type with no AttackInfo (`+0x204` null,
    `0x431a51`). That never applies to a unit: the entity parser gives
    every `unit` and `power` type a default one as it reads `<Type>`
    (`0x48f345`-`0x48f376`, type enum from `FUN_00490b70`: unit 0, gear 1,
    buff 2, power 3, projectile 4, effect 5), tag or no tag. So the cleric
    and the crystals, which have no `<AttackInfo>`, still get crosses.
- **Who calls `FUN_00431a00`** (confirmed 2026-11-11). Besides
  `FUN_00434280` (`0x4342fe`), three cases of the action visuals
  (`FUN_0042d720`) call it themselves. So most heals get
  two sets of crosses, the second 0.3s after the first:
  - **Heal** (`0x42f645`-`0x42f87e`), for each record. A change of 0 (a
    shield, an upgrade, a link) gets nothing (`0x42f6e8`). The healer's own
    record (`0x42f6ee`, `[esp+0x40]` is the actor, `0x42d7a0`), a binding
    heal, gets only its number. A revived unit (before-state 9) gets
    Revived and the ReviveBack/Front effects, then its number
    (`0x42f736`). Anyone else gets an idle refresh, a set at `t`
    (`0x42f75e`), then its number. `t` is the heal clip's first Attack
    tag, 0.52s if none (`0x52c680`, `0x42f5dc`). The number at `t` brings
    the second set at `t` + 0.3.
  - **Equip** (`0x42fee0`-`0x42ffaa`), for a gain only (`0x42fefd`). The
    number is given at 0.5s (`0x51f190`, `0x42ff33`), then a set at 0.25s
    (`0x52c1cc`, `0x42ff94`), revived or not. So sets at 0.25s and 0.8s.
  - **Attack** (`0x42f13d`-`0x42f17b`), for a gain. The number at
    T = the record's time + 0.15 + 0.12 (`0x42f144`, `0x42f152`), then a
    call at T. Every gain an attack makes in the shipped data is a
    leeching attacker's own (the wraith's consume too: its
    leechPercentage is 0.333), so both calls give SoulLeech01, not
    crosses.
  - **Move** (`0x42df8c`) and **CastPower** (`0x4306a1`) only call
    `FUN_00434280`: one set, with the number.

Ported in `rules/src/combat.ts` `resolveAreaCast()`/`transferToAllies()`/
`applyAreaCastResult()`, `client/src/data-loader.ts`
`parseTransferToAllies()`, and the client: `#castPower` (the 1.0s and 0.3s,
the log), `#playEventReactions` ("+" on every green number, and its
`healFlyoutDelayOf`), `#spawnHealCrosses` and `render.ts`
`#drawHealCrosses()`. The Heal and Equip cases' crosses are ported in
`#heal` and `#equip` (`EQUIP_HEAL_CROSS_SECONDS`), 2026-11-11.

- **The health bar** is a fraction: `FUN_00435070` hands the bar
  (`FUN_00486eb0`) HP fraction × 100. So a unit at full health stays full when its
  max HP and HP grow together. The rules send a `maxHp` event ahead of the
  heal, from both Soul Harvest and the wraith's consume. The client starts
  that unit's bar from its old fraction of the new max (the user caught the
  bar dipping, then refilling).

Checked in the client on challenge003, casting at (7,2). It catches 8
knights at 100 HP each and the enemy crystal: 800 counts, and U is 3 (the
necromancer and two void monks; their crystal doesn't count). 800 / 6
gives **+135** on each, the number the user saw in the original.

Not ported:

- the 0.3s lag on other heal numbers (a cleric's, a potion's, the leech),
  and the potion's number at 0.5s (the remake shows it at once; only its
  crosses wait);
- SoulLeech01 on a leeching attacker;
- a heal clip with no Attack tag landing at 0.52s (the remake uses 0);
- friendly fire mixed with a transfer, which no shipped power has.

The crosses are drawn over every unit, as the front smoke puffs are. The
original adds each to the board at its unit's z + 1.

**The wraith's consume is +100, in both builds.** The user saw +150 on
Nom Nom Nom (challenge005), and the wiki says 150. Checked:

- Steam `FUN_00450d40`: `imul ecx, ecx, 0x64`.
- iOS 1.4.7: the same function at `0x115b04` (`movs r1, #0x64; muls`, then
  the max-HP adder at `0x115d58`).
- The resolver's stomp path (`0x4465fa`) jumps past the damage sum, and
  its only other way on (`[ebp-0xcb]`) is set for raisers.
- The max-HP getter `FUN_0044dbf0` is round5(base + gear + `+0x60`).
- The heal number is the pool's actual change (`FUN_004490e0` returns
  new − old), and `FUN_00434280` shows it unchanged.
- The data is the same in both: the iOS bundle's `database.xml` was
  byte-identical to Steam's, which is why the 2026-09-15 dedup dropped it
  and left only its symlink.

On that board the wraith is at 800/800 with nothing to hurt it, so every
build we have shows +100 there. Where +150 comes from is still open.

### Health bars: when they show (confirmed 2026-10-05)

A unit's bar is its own node, built by `0x486770` with `FUN_004868a0`. It
holds:

- the main fill (`+0x108`), a CCProgressTimer;
- the yellow trail (`+0x10c`, `UI/Health-EffectBar.png`);
- the low-health warning, the background, and the `HP_Debuff.png` timer.

`FUN_00486eb0(percent, animate, delay, maxPercent)` updates it. The
reactions reach it through `FUN_00435070`, which passes HP fraction × 100,
animate = 1, and the moment the change lands.

- **How long it shows.** When animating, the bar node runs
  `Sequence(Delay(delay), Show, FadeTo(0.1, 255), Delay(1.0), FadeTo(0.1,
0), Hide)` (`0x486f43`-`0x486fcd`). It fades in as the change lands,
  stays a second, and fades out: 1.2s in all. A new change stops it
  (`stopAllActions`) and starts over. The HUD's two player bars
  (`0x47ffd2`, flag `+0x11c` set at `0x480091`) run a plain `Show` in place
  of the fade-out, so they stay up. That flag also gates their low-health
  warning (below 25%, `FUN_004870f0`).
- **How it fills.** After the delay the main fill snaps to the new value
  (`ProgressFromTo(0.01)`). The trail waits 0.4s more, then catches up over
  0.2s with an ease-out of rate 2 (`0x486fcf`-`0x487075`).
- **When each action calls it** (the four `FUN_00435070` callers):
  - the attack case, for each record whose HP changed, 0.12s after the
    hit, with the damage number (`0x42f1f0`-`0x42f214`); a change of 0
    skips it (`0x42f027`);
  - the heal case, at the heal's time (`0x42f809`);
  - the equip case (a potion), 0.5s after it's played, for a gain only
    (`0x42ff03`);
  - the cast case, at that record's cast delay (`0x43073b`).

  `FUN_0043f690` sets a bar with animate = 0, which doesn't show it.

Ported in `client/src/game-controller.ts`:

- the 1.2s show with its fades (`HEALTH_BAR_SHOWN_SECONDS`,
  `#healthBarShownMs`, and the bar opacity in `render.ts`); a hit that
  changes no HP shows no bar;
- the fill and the trail (`HEALTH_BAR_FILL_SECONDS`,
  `HEALTH_BAR_TRAIL_DELAY_SECONDS`, `HEALTH_BAR_TRAIL_SECONDS`, sampled in
  `render()`);
- an attack's bar with its damage number (`#playEventReactions` starts a
  damage event's bar at `flyoutDelayOf`). That includes a unit the
  impaler yanks later. The unit's look still changes with its reaction
  (`#healthBarAnims`' `lookMs`, read by `#poseHp`).

Checked in the client on challenge005: the wraith's 250 on the 600-HP
knight. The number and the bar appear together, and the fill drops to 350
at once. The trail holds at 600 for 0.4s, then eases down over 0.2s, and
the bar has faded 1.2s after it appeared.

Not ported: the potion's 0.5s.

### The buttons along the top (confirmed 2026-12-19)

iOS's GameScene has four, two either side of the banners, each 136x150 -hd
art with a `_Pressed` twin, anchored by its centre, all 18 points down. `W`
is 512 points on an iPad and 480 on a phone of the time; the positions match
the user's screenshot of each.

| button           | art                 | centre       | built at  |
| ---------------- | ------------------- | ------------ | --------- |
| Back             | `UI_BackButton`     | (22, H−18)   | `0xd0ef2` |
| Settings (+158)  | `UI_SettingsButton` | (64, H−18)   | `0xd09b8` |
| Help (+15c)      | `UI_HelpButton`     | (W−65, H−18) | `0xd0c6a` |
| Chat (+160)      | `UI_ChatButton`     | (W−23, H−18) | `0xd119c` |

- **Where they show.** All four are built on every board, with nothing asked
  first. A script's `<hideUI name="SettingsButton"/>` takes Settings away
  (`0xe1ce8`), as nearly every puzzle does. No script hides the others;
  `puzzle002` points its arrow at `HelpButton` (`0xe1d8a`).
- **What they're for**, by the tooltips beside their art in the binary:
  "Settings: Tap to open a menu with various in-game options.", "Info: Tap
  this to get extra help about an on-screen unit, premium square, or interface
  element" (the "?" help mode below), "Back to Games", and "Chat: Tap to send
  messages to your opponent and read their replies!". Chat carries a
  `UI/NotificationBadge.png` at its corner.
- **Steam** has only Settings, and a cancel button.
- **In the remake** a challenge shows Settings whatever its script says, and
  no Chat, there being nobody to talk to (the user's choice, 2026-12-19);
  every other board has all four. Back leaves, and Settings opens the
  in-game menu (below); Help and Chat say they aren't built yet.
  `puzzle002`'s arrow at Help isn't drawn until it does.

### The in-game menu (iOS, traced 2026-12-22)

Settings' press (`0xd472c`) makes a `SettingsLayer` (`0x1958a4` ->
`0x1947cc`, RTTI `13SettingsLayer`, a `CCLayerColor`) and adds it to the
scene at z 10000. The user's screenshot of the original shows Replay,
Resign, Training, Sound: OFF, Partial Undo: ON and Close.

- **The layer.** Screen-sized, colour (255, 255, 255, 255) but blended
  `GL_ZERO, GL_ONE` (`+0x154`/`+0x158`), so it draws nothing. Its touch
  handler (`0x195ca0`) answers yes to every touch, so nothing behind it
  gets one. It runs a 0.15s `CCFadeIn` on itself as it opens (`0x194fe8`).
- **The fade.** `UI/FullScreenFade.png`, centred, scaled to 1.05 times the
  screen on each axis (the 1.05 at `0x195304`/`0x195344`), at z -10.
- **The buttons**, in this order, each a `CCMenuItemImage` of
  `UI/Button-280.png` and `UI/Button-280-Glow.png` (the builder
  `0x195380`; Sound and Partial Undo are built inline the same way):
  1. Replay, or "Replay (Resets Actions)" when the game's vtable `+0x50`
     says the player has acted this turn. Always there.
  2. Resign, when the game isn't over (`0xe2708`, `+0xa50`) and the local
     player's server record (`0x3f0d8`, looked up by the game's id) has
     status 1. Otherwise Rematch, after Training. A challenge has no
     server record, so it would get Rematch.
  3. Training.
  4. Sound: ON / OFF, from the same setting as the main menu's Settings
     (`0x19d6b8`).
  5. Partial Undo: ON / OFF, from `iTactics_PartialUndo`, which is off
     unless set (`0x1957f4`).
  6. Close.
- **The stack.** A `CCMenu` of them, `alignItemsVerticallyWithPadding(-3)`
  (`0x194fb8`), at the menu's default place, the screen's centre. So the
  562x86 -hd buttons stand 80 pixels apart, overlapping by 6.
- **The labels.** The game's label (`0x21af10`): the text in a 254x26
  point box, centred (alignment 1), in Localized.cfg's headerFont, at 26
  points shrinking to 10. No colour is set, so white. Each is the button's
  child at its centre less 1 point (lower on screen).
- **Resign** (traced 2026-12-28; iOS `0xdd1fa`, Steam `0x47ecf0`) asks
  first, on the bare base popup "Submit Victory!" uses (`0x172de0`, Steam
  `0x439650`): the large button says "Resign" and sounds
  `Game_Resign.mp3`, and Cancel sounds `Game_Cancel_Submission.mp3`. It's
  sent behind "Resigning..." (iOS `0xdd2fc`, Steam `0x479650`). Once it's
  through (Steam `0x47f170`) the game's over and the board shows a defeat;
  if it fails, a popup says "Failed to resign.\nPlease try again later."
  The end reasons are strings from the server (Steam `0x40d640`), 4 being
  "resigned": the games list's "you gave up against". The other player's
  own status is 2, "you defeated", and they're told "Congratulations",
  "%@ resigned!" (iOS `0x29d50c`-`0x29d592`), or in Steam by a
  notification (`0x4b3404`).
- **The presses.** Every one plays `sound/Generic_Push_Button.mp3`. Sound
  turns the setting over first (`0x19d674`), then plays it, then relabels
  (`0x1956f0`). Close and Replay fade the layer out over 0.15s and then
  remove it (`0x195bb8`: `CCFadeOut`, then a call to remove it). Resign
  and Rematch remove it at once (`0x1fdc64`) and then act. Training
  (`0x25e758`) leaves it up.

**In the remake** (`index.html`'s `#game-menu`, `dom-ui.ts`'s
`showGameMenu`, `bootstrap.ts`'s `openGameMenu`): an online game shows
Replay, then Resign while it's going, or Rematch once it's over. A
challenge shows only Training, Sound, Partial Undo and Close. That's the
user's choice (2026-12-22), since Replay could only reset the turn there,
and Rematch means nothing. Resign, Sound, Rematch and Close
work: Resign as the original's, but that a failure is told on the same
popup, to try again, and the other player isn't told who resigned (the
user's choice, 2026-12-28): the game's board just shows their victory. An
invitation not accepted yet has no board to resign on: its row of the games
list cancels it, with no winner (the user's rules, 2026-12-28 and 29). The rest say
they aren't built yet and leave the menu up. Partial Undo always
reads OFF, as the home screen's Settings does. The whole menu fades in and
out, the fade included. Whether the original's fade reaches its children
(a `CCLayerColor`'s cascading opacity) isn't confirmed on a device.

### The player banners (confirmed 2026-10-31)

The blue and red ribbons across the top of the board, with the VS badge
between them. Read from the Steam exe and cross-checked in the iOS binary
(the same builder at `0xd6be0`, the same constants), then measured against
the user's iPhone screenshot: every position below matched it to within a
point.

**Who builds what.** `GameScene::init` (`FUN_0047a1d0`) makes the art;
`FUN_0047fa40` (called from `setGame`, `FUN_0047d020`) makes the labels and
the bars. All of them are children of the scene, which is also what the
units hang off. So the banners (z 5) sit _under_ the units
(`10 × (rows − row) + 10`), as the screenshot shows: a top-row orc's head is
drawn over the banner's bottom edge. The damage numbers (z 2000) are over
everything.

All positions are cocos points from the screen's centre (`W/2`) and top
(`H`); the remake doubles them into the -hd pixels of the iPad's 512-point
(1024-pixel) screen, and scales that whole strip, buttons and all, to its own
960-pixel canvas. Drawn at two canvas pixels to the point instead, the large
ribbon would run under the buttons beside it.

| piece                   | art / text                             | where           | anchor                  | z   |
| ----------------------- | -------------------------------------- | --------------- | ----------------------- | --- |
| left banner (`+0x24c`)  | `UI/PlayerBanner.png`, **flipped X**   | (W/2, H−20)     | (1, 0.5)                | 5   |
| right banner (`+0x250`) | `UI/PlayerBanner.png`                  | (W/2, H−20)     | (0, 0.5)                | 5   |
| VS badge (`+0x248`)     | `VsBadge.png`                          | (W/2, H−16)     | centre                  | 6   |
| left name (`+0x120`)    | "You"                                  | (W/2−105, H−20) | (0, 0.5), left-aligned  | 6   |
| right name (`+0x124`)   | "Opponent"                             | (W/2+106, H−20) | (1, 0.5), right-aligned | 6   |
| left bar (`+0x138`)     | `UI/Health-*.png`, fills left to right | (W/2−107, H−4)  | (0, 1)                  | 7   |
| right bar (`+0x13c`)    | the same, fills right to left          | (W/2+108, H−4)  | (1, 1)                  | 7   |
| left number (`+0x12c`)  | "100%"                                 | (W/2−25, H−8)   | (1, 0.5)                | 8   |
| right number (`+0x128`) | "100%"                                 | (W/2+28, H−8)   | (0, 0.5)                | 8   |

- **Layout mode.** `[0x59e8bc]` is 2 for the large (iPad) layout, picked
  from the window size unless `forceLayoutMedium` is set (`0x4ba4d0`). It
  swaps in `UI/PlayerBanner-iPad.png` (350 wide) and moves the avatars 8
  points out and down (`0x47fd02`-`0x47fd3f`), at scale 0.375 rather than
  0.25; the names, bars, numbers and badge stay put. The remake's banners
  are the large layout (the user's choice, 2026-12-19). That ribbon has no
  -hd twin and needs none: at 350×78 it's as tall as `PlayerBanner-hd.png`
  (318×78), two pixels to the point already.
- **Sides.** Player 0 is always on the left, player 1 on the right; the
  layout above is per side and never changes. What follows the local
  player (`game+0x28`, `FUN_004810f0`) is which label object says "You":
  `+0x120`, `+0x12c` and `+0x138` are built on the local player's side. In
  a challenge the human is player 0.
- **Colour.** Each banner has a `_Color` child sprite (anchor (0, 0), so
  it lies exactly over its banner, flipped with it) drawn _over_ the grey
  banner. It is created blue (50, 50, 235) and red (234, 50, 50), then
  tinted with the player's own colour at the end of `FUN_0047fa40`
  (`FUN_0045c020`/`FUN_0045c0a0`, falling back to the first entry of
  PlayerColors.xml's home and away lists). The mask's face is
  semi-transparent white (alpha about 178), so the grey shows through.
- **Names.** `CCLabelTTF` in a box of 84×16 points, size 16, with a
  minimum size of 8: the DLL's text renderer (`0x100467b0`) steps the size
  down one pixel at a time until the text fits the box's width. White,
  with `DropShadowInfo(1, 1, 0.75, 0, 1.5)`: offset (1, 1) points times the
  content scale, alpha 0.75, brightness 0, blur 1.5 (field order from the
  DLL's getters, `0x10001bf0`-`0x10001c20`). The font is the `DetailsFont`
  setting, which `en.lproj/Localized.cfg` sets to `BlambotFXProLightBB`. In
  a game flagged `+0xa84` bit 4 (a challenge) `setGame` sets the text to
  the localized "You" and "Opponent" (`0x47d324`, `0x47d34e`); otherwise
  the players' names. The localized strings are `"You"` and `"Opponent"`.
- **Numbers.** `CCLabelTTF`, size 22, `HeaderFont`
  (`BlambotFXProHeavyLowerCapsBB`), colour (240, 240, 240),
  `DropShadowInfo(0.9, 1.7, 0.75, 0, 0.5)`, created at **opacity 0**. The
  text (`FUN_00480f00`) is either:
  - with `useVictoryHealthPool` on (settings.xml: true; also the default,
    `0x4a87e9`) and the player's pool holding any max HP
    (`FUN_00488330`): the pool fraction as a percentage,
    trunc(100 × f + 0.5), then "%". A fraction above 0 never shows 0%:
    it shows 1%.
  - otherwise, with `splitTileChest` on (settings.xml has it): how many
    units the player still has (`FUN_00488260`): standing units on the
    board, in the rack (`player+0x1c`) and in the player's own chest
    (`player+0x3c`). Counted by `FUN_00454880`: not knocked out (state 9)
    or gone (state 10), and the type has `<KeepsPlayerInGame/>` (type flag
    `+0x198` bit 0, `0x48fc1d`). Every hero has it; the crystals, the
    dispenser, the sentry, the train and the bamboo don't. Without
    `splitTileChest` it shows `player+0x14`.
    The text is rewritten with a fraction of −1 ("work it out now") from
    the action executor, the attack resolver and several other state
    changes, so it follows the live game state.
- **When the numbers show.** While the screen is touched, and after a
  tap on one of your own pieces until the next touch ends (see "The touch
  and the tap hold" below). `FUN_0047ced0` stops both labels' actions and
  runs `FadeTo(0.075, 255)`; `FUN_0047cf80` runs `FadeTo(0.075, 0)`. The
  fade-in is skipped once `Game` vfunc `+0x38` is true (`+0xa84` bit 0,
  set by vfunc `+0x28` just after the turn's undo snap: a submitted turn).
  The same two calls fade every unit's health bar in and out too.
- **The bars** are the unit health bar class (`FUN_004868a0`) on
  `UI/Health-MainBar.png`, `CCProgressTimer` type 2 (left to right) or 3
  (right to left). The HUD flag `+0x11c` (`0x480091`) makes them stay up
  rather than fade, and turns on their low warning. They are set from:
  - `FUN_00435070`, the unit bar update: when the unit's type is
    `<VictoryUnit/>` (`+0x199` bit 2), its owner's HUD bar moves too, with
    the same animate flag and delay, to the pool fraction the action
    record stores for that player (`record + 0x70 + 4 × player`). Same
    motion as a unit bar: the fill snaps at the delay, the trail follows
    0.4s later over 0.2s. A second crystal hit in the same action restarts
    it (`stopAllActions`), so the last one's delay wins. Each move starts
    from the bar's value when it's scheduled.
  - `FUN_00481180`, a snap with no animation to the live pool fraction:
    `setGame` (`0x47d79a`), the undo and reset buttons (`0x47eb99`), turn
    start (`0x48412a`) and the script's UI show/hide (`0x4852a8`). The
    undo snap (`FUN_0042af30`, `0x42ba85`) sets the stored fractions the
    same way.
  - A crystal off the board still counts its full max HP. Both sums walk the
    player's list of ids (`+0x28`..`+0x2c`) and look each up in the entity
    table (`Game+0x40`), and neither looks at its state. A destroyed crystal
    that's stepped on only goes to state 10 (`FUN_0044f810`); the table's
    entries are nulled only when the game itself is torn down (`0x45595b`).
    So losing one of three equal crystals leaves the bar at two thirds for
    good. The remake takes a stomped unit out of `units`, so it adds up the
    max HP as the puzzle is set up instead (`#victoryPoolMaxHp`).
  - A player with no pool gets 0 / 0: NaN. The DLL's `clampf`
    (`0x1004e200`) turns NaN into the maximum, so that bar is full.
- **Low warning** (`FUN_004870f0`), HUD bars only: below 25% (`fcomp 25`
  at `0x486ec5` then `test ah, 5`: exactly 25 and NaN both miss) the red
  `UI/Health-LowWarning.png`, which sits under the fill and the trail
  (children at z −2, −1 and 0 of the fill, with the background at −3), runs
  `Sequence(Delay(delay), Show, Repeat(Sequence(EaseSineInOut(FadeTo(0.95,
0)), EaseSineInOut(FadeTo(0.75, 178)))))` from opacity 0, unless it's
  already pulsing. So the empty part of the bar pulses red. At 25% or more it
  stops at once, drops to opacity 0, and hides after the delay. The unit
  bars never get it.
- **`<hideUI name="PlayerBanner"/>`** (puzzle001 and puzzle002) hides all
  of it: names, numbers, bars, both banners, their colour, the badge
  (`0x485190`).
- **Not in a challenge.** A profile avatar (`+0x150`/`+0x154`) only appears
  when the player's game entry has an avatar path (`0x4801e2`; the
  fallback at `0x5908a8` is an empty string): an `ArialRoundedMTBold`
  button at (W/2−123, H−17) / (W/2+124, H−17), scale 0.25 (0.375 on iPad),
  mirrored for the right side (`0x480433`-`0x480489`: scale X × −1), at
  z 6, its `_Color` companion tinted in the player's own colour
  (`0x4295a0`). The picture is 128 points, its black frame its own, so it's
  32 across, or 48 on iPad, at (W/2−131, H−25) / (W/2+132, H−25). Pressing
  it shows the player's profile. A hidden "x1" `BigNotify.fnt` label sits
  at (W/2−130, H−29) / (W/2+120, H−29).

Ported in `client/src/player-banner.ts` (the number's text, the unit count,
the pool fraction and NaN-as-full, the low threshold and pulse, the names'
shrink-to-fit, the fades), `client/src/render.ts`
(`#drawPlayerBanners`, the layout constants `BANNER_*`), and
`client/src/game-controller.ts` (`#playerBannerDraw`, `touchBegan` /
`touchEnded`, `#snapPoolBars` at setup, undo/reset and a new turn,
`#movePoolBarWith` from each unit bar move, `#setLowWarning`). The pool is
the puzzle's `victoryHealthPool="true"` units (`#victoryPoolUnitIds`).
`<KeepsPlayerInGame/>` and `<useVictoryHealthPool>` are parsed into the
rules' `UnitStats` and `GameSettings`.

Checked in headless Chromium on challenge082 against the user's iPhone
screenshot: every piece lands where it does there.

An online game's board shows both players' nicknames and avatars.

Not ported: the player card a tap on an avatar opens (a tap goes straight
to "The reinforcements list" below), the "x1" label,
`splitTileChest` (the remake always gives each player their own chest, as
the shipped setting does), the refresh from the script's show/hide, and
the submitted-turn check.

### The reinforcements list (both builds, traced 2026-12-27)

What each player has still to play, rack and door together. The original
has it for **both** players: the opponent's avatar opens theirs as the
player's own opens their own. It's the `ReinforcementsLayer` class (Steam
builder `0x4a4850`; iOS `0x337638`, its C1 wrapper `0x338420`), and the two
builds match.

**Opening it.** The avatars on the banners are buttons with two callbacks.
Only an online game has them; a challenge has no avatars, so no list.

- **A tap** (`+0x140`) opens the player's card (Steam `0x488550`): name,
  avatar, "Team: %S", "Round #:", and a Reinforcements button with a chest
  and the count, which opens the list (`0x489900`) with
  `UI_Game_UI_Select_Generic.mp3` (`0x488f2c`).
- **A hold of 0.6s** (`+0x148`; `0x429338`, the 0.6 at `0x52c250`; iOS
  `0xfb1da`) opens the list directly, with no sound.
- Whose it is: Steam's callback `0x47f8d0` is the local player's (wired at
  `0x48029a`) and `0x47f980` the other player's (wired at `0x4809c8`). iOS:
  `0xde2ac` (near `0xd73a0`) and `0xde3c8` (near `0xd7d5a`, the player
  through `0x3b2f8`).

Tapping the door doesn't open it: that's a hint about swapping
(`0x47ec30`).

**What's in it.** The rack (`player + 0x1c`) and the chest
(`player + 0x3c`) in one list, sorted by type id (`0x4a5330`), which is
`database.xml`'s order. One picture a tile, no counts. Nothing separates
the two, so an opponent's list never says which tiles they hold. The
picture is the type's `<LargePortrait>` (type `+0xd0`, a 150x150 `-hd`
image), at scale 0.8 and z 10, flipped for player 1 (`player + 0xc`).

**Layout**, in points on the panel (W 344, H 297), up from its bottom left:

- `UI/ReinforcementsBackground.jpg` (688x594 `-hd` pixels), centred on the
  screen. The board behind isn't dimmed.
- Title "Reinforcements: <name>": a 130x27 box anchored (0, 0.5) at
  (10, H-22), centred in it, `DetailsFont` at 16 shrinking to 12, drop
  shadow (1, 1), 0.85, blur 3. The iOS label fit is the unit bio's.
- `UI_CancelButton`, centred at (W-23, H-22).
- `HelpTooltip_Separator`, anchored (0, 0.5) at (0, H-38).
- Tiles from (38, H-64), six to a row, 54 across and 49 down. A whole team
  is 24 to 28 tiles, so five rows are the most there can be.

**Motion.** It opens from scale 0.9 to 1 with a fade in, 0.15s each, both
in `CCEaseOut` at rate 2 (the square root). The X closes it with
`UI_PlayerCard_Dismiss.mp3` (`0x4a4a60`): `ScaleTo(0.15, 0.9)` and
`FadeOut(0.1)`, removed after 0.2s (`0x4a5260`). It sits at z 10000 and
swallows every touch; only the X closes it.

Ported in `client/src/reinforcements.ts` (what's listed), `bootstrap.ts`
(`avatarPress`, `openReinforcements`), `dom-ui.ts` (`showReinforcements`,
the title's fit), `render.ts` (`pixelToAvatar`) and `index.html`'s
`#reinforcements`. The server sends the opponent's tiles as one sorted list
(`opponentTiles`), not saying which are in hand, so the client can't show or
leak more than the original does.

Deliberate difference: there's no player card yet, so a tap opens the list
directly, with the sound of the card's button. Checked in headless Chromium
from both seats, but not against a real device.

### The touch and the tap hold (confirmed 2026-11-02)

A finger on the board shows the banners' numbers and every unit's health
bar. Let go, and they fade back out, unless the touch was a tap on one of
your own pieces: then they stay up until the next touch ends. That's what
makes them look tied to a selected unit, though nothing in it looks at the
selection. The user saw both on the original before this was read out.

**Who gets the touch.** `Game` is a targeted touch delegate (its second
vtable, at `Game + 0x1c`, holds `0x456300` began, `0x456740` moved,
`0x456890` ended, `0x456900` cancelled), registered at `0x4561ee` with
priority 3 and swallowing the touches it claims, so the scene's own
handlers (`0x47c7a0` began, `0x47cc10` ended) never see those. A touch
`Game` doesn't claim goes to the scene, which shows it on the press
(`FUN_0047ced0`) and stops on the release (`FUN_0047cf80`).

**Game's touch began** (`0x456300`; fields below are from the delegate,
`Game + 0x1c`):

1. Holding (`+0xa74` = 1, state `+0xa78` = 3, a piece in `+0xa60`): clear
   `+0xa74` and claim the touch. Nothing new is shown; it's still up.
2. Otherwise, find the nearest piece in its list (`+0xa50`) that
   `FUN_004433d0` passes, within 40 points (distance squared ≤ 1600, from
   the piece's node position). If its own touch began claims it (Entity's,
   `0x443790`, does whenever `FUN_004433d0` passes), it becomes `+0xa60`.
   Failing that, a touch on the player's chest (vfunc `+0x30`) shows the
   "Drop units or items into\nthe door to swap!" hint (`0x47ec30`), unless
   the turn is submitted. It doesn't list what's in it: that's "The
   reinforcements list" below. Either way the touch is
   shown (`FUN_0047ced0`, `0x456560`), and with a piece the state is 1.

**Moved** (`0x456740`): past the drag distance, the state becomes 2 and
the move goes to the piece. **Ended** (`0x456890`): in state 1 (a piece,
not dragged), the state becomes 3 with `+0xa74` = 1 and nothing else
happens, so the touch stays shown. Otherwise the state goes back to 0, the
touch stops showing (`FUN_0047cf80`), and the piece gets the release (its
`0x443c00`, which acts there). **Cancelled** (`0x456900`): state 0, stop
showing, and the piece gets the cancel.

So after a tap on a piece, the next touch is the held piece's, wherever it
lands, and its release ends the hold, whether it was a tap, a drag, or on
another piece.

**What counts as a piece** (`FUN_004433d0`): an entity of the local
player's that is

- selectable: not `<NotSelectable/>` (type flag `+0x198` bit 4, set by
  default and cleared at `0x4901de`; the crystals), and with
  `<SelectableOnlyOnTileRack/>` (bit 5, `0x4901fa`; the bamboo) only in
  the rack (`+0x44` location kind 1);
- not gone (state 10), and not knocked out (state 9) unless its type has
  `<CanRespawn/>` (`+0x19d` bit 4), which no shipped type does;
- not in state 0 or 7 (7 is an equipped item);
- in a game where it's the local player's turn (`FUN_0045a780`; always,
  in a challenge: `+0xa84` bit 4), and not a submitted turn.

**The unit bars** (`FUN_00477960`, `FUN_00477ac0`, over every cell of the
board). For each unit with a bar (a knocked-out body keeps its view, so
its empty bar shows too): set the bar to the unit's live HP with no
animation (`FUN_0043f690`, which goes through `FUN_00486eb0` with animate
0: that stops the bar, its fill and its trail first, so a hit still in
flight snaps to where it ends), stop the bar's actions, show it, and
`FadeTo(0.1, 255)`. The release does the same, then
`Sequence(FadeTo(0.1, 0), Hide)`. Since each of these and each HP change's
show (`FUN_00486eb0`) stop whatever the bar was doing, whichever ran last
wins, and each fades from the opacity the bar has then. A bar starts at
opacity 0, hidden (`0x43e8f9`). So a tap that attacks lets go of the touch
just before the hit's show starts: the target's bar, still up, holds there
until the hit lands, while the others fade.

**The helper icons.** The same calls show the icon of everything each unit
carries (`FUN_0043fcb0`, for each attachment in the unit's list) and hide them
again (`FUN_0043ffb0`, `FUN_00440180`). Sixteen types have one, from
`<HelperIconInfo offsetX offsetY scale>` (type `+0x210`, loaded at `0x48fa1f`):
the gear and buffs (armor, weapon, resistHelm, scroll, beer, manaVial, meat,
runicThreading, spikePlate, blastPlate, comboPotion) and the TF2 items. The
potion has none: it's used up at once.

- **What it is.** The item's own view, the puppet it had on the rack, taken
  off its parent (`removeFromParentAndCleanup(false)`, `0x43fe5d`) and added to
  the unit's puppet node at z 2000 (`0x43fe76`), over the bar's 1000
  (`0x43e8bc`).
- **Where.** The middle of the unit's box (`0x43fd38`-`0x43fd60`, 0.5 at
  `0x52c130`), for any type with a puppet (type `+0x128`, an index into the
  puppet table at `0x59f408`, `0x48f5a7`; a flat sprite would use its anchor
  instead, `0x43fd9b`), plus the offsets, in points (`0x43fe90`-`0x43fe9c`).
  The shipped ones make a column each side: x -22 for gear and 22 for buffs,
  y 2, -15 and -32 going down the unit.
- **How big.** The icon's scale (`0x43fef2`): 0.5, or 0.7 for the scroll,
  the ubercharge and the respawn token.
- **Facing.** The item's node keeps its own `<AnchorPoint>`. A player 1 unit's
  node is flipped, which mirrors the icon's place, and a player 1 item's node
  is flipped by the same builder (`0x43e2ef`, `0x43e458`). The flips cancel, so
  the art isn't mirrored.
- **Fading.** Show is `setVisible(1)`, the place and scale, then
  `FadeTo(0.1, 255)` (`0x43ff06`). Hide is `Sequence(FadeTo(0.1, 0), Hide)`
  (`0x4401da`).

Ported in `client/src/game-controller.ts`: `touchBegan` / `touchEnded`
(the hold, from `#touchOnPiece` and `#touchHeld`), `#touchablePiece`,
`#showTouch` (the numbers, the helper icons, and each unit's bar snapped and
faded), `#helperIconDraws`, and `HealthBarShow` / `healthBarOpacity` (whichever
ran last wins, from the opacity then). The icons' place is
`client/src/puppet-loader.ts`'s `helperIconOffset`, read through
`PowerupInfo.helperIcon`, drawn by `render.ts`'s `#drawUnit`. `bootstrap.ts` calls them for a press on the board or the
dock, a tap being a release that never moved past its drag distance and
wasn't cancelled. `<NotSelectable/>` and `<SelectableOnlyOnTileRack/>` are
parsed into the rules' `UnitStats`. The remake used to show every unit's
bar while a unit was selected; that's gone.

Nobody has compared the helper icons with a real device yet.

Not ported: the icons' show and hide running side by side, since neither stops
the other (a press within 0.1s of a release can leave them hidden in the
original; the remake turns them round from their opacity); an icon shown only
from the next touch after it's equipped (the remake draws what's carried now,
so one equipped as a touch ends shows during that 0.1s fade); the 40-point
nearest-piece pick for a touch (a press counts as on a piece by the remake's
own tile and dock-slot hit tests, the same ones its selection uses); the
original's drag distance
(`0x456740`, from `FUN_00437c00`; the remake's `DRAG_THRESHOLD_PX` of 6 is
by eye); the held piece taking the next touch wherever it lands (the
remake handles that touch as a fresh one); the chest; and the
submitted-turn check.

### The board after a win (confirmed 2026-11-02)

Once a challenge is won, nothing on the board answers a touch: not a unit,
the rack, the wheel or the back button, and holding the board shows no
bars. The user saw it on the original first.

- **What does it.** `<victory/>` and `<defeat/>` are both
  `PuzzleVictoryResult` (vtable `0x52483c`, its run at `FUN_004a0710`;
  `+0x8` says which). It ends the game (`FUN_0045bad0`: each player's
  `+0x18` cleared, Game `+0xa68` = 1), refreshes the HUD (`FUN_00481210`),
  sets Game `+0xa84` bit 3, starts the celebration (`FUN_00482260`), and
  builds the end card: a `PuzzleCompleteLayer` (`0x49ca20`, vtable
  `0x5241f4`) with "Next Challenge" or "Next Tutorial" for a win, "Retry"
  for a loss, added to the scene at z 10001 (`0x4a0913`).
- **Why nothing else gets a touch.** The layer's content size is the whole
  window (`getWinSize`, `0x49caa3`). It registers through Button's
  `registerWithTouchDispatcher` (`0x4879f0`): a targeted delegate at
  priority 0 that swallows. Its touch began is `return true` (`0x4899c0`),
  so it claims every touch. The DLL's `forceAddHandler` (`0x1005e690`)
  inserts a handler after those with a strictly lower priority only
  (`0x1005e6c8`), so a newer one goes ahead of every older one of the same
  priority. The card is ahead of the HUD's Buttons (priority 0, made at
  setup; the user saw the back button and the wheel stop answering) and of
  Game's board handler (priority 3, `0x4561ee`), and the scene's standard
  delegate only sees touches no targeted one swallowed. A touch already claimed before the card came
  keeps going to whoever claimed it.
- **Not from the game-over flag.** Game's touch handlers and
  `FUN_004433d0` never read `+0xa68`, and the turn check
  (`FUN_0045a780`) always passes in a challenge (`+0xa84` bit 4, set when
  a challenge's Game is made at `0x4b5ea3`). Game's touch delegate stays
  registered (`removeDelegate` only runs from vfunc `+0x18` with `true`,
  when the scene drops the game, `0x479b11`/`0x47c59a`).

Ported as `GameController.boardLocked` (true once `gameOver` is
`"victory"`); `bootstrap.ts` starts no press on the canvas while it's true,
the desktop's unit bio stays down (the user's call: see "The unit bio"),
and the end card's choices are their own DOM buttons. A press already
under way finishes as usual. The wheel and undo already refused after a
win (`activateApWheel`, `canUndo`).

Not ported: the same lock after a loss. The original's loss card (with
"Retry") locks the board the same way, but the remake has no loss card
yet, and locking without one would leave no way off the board.

### The replay (confirmed 2026-11-16, Steam build)

A turn is a list of actions, played the same way live and in a replay.
`Game` (0xb08 bytes, ctor `0x4552d0`, vtable `0x52082c`, the current one
at `[0x59edb8]`, the board scene at `[0x59edbc]`) keeps the turn's
actions in a vector at `+0x50`. A live action (`0x456ce0`) resolves
(`FUN_0042bb40`), is appended there (`0x456d70`), sets flag bit 2 of
`+0xa84` ("acted this turn") and runs the stepper (`0x457720`). The
stepper hands the next unfinished action to the visuals (`0x42d720`);
`Game`'s update (vtable +0x10, `0x456c50`) ticks each action and steps
again when one finishes. Nothing waits between actions: the next starts
when the last one's visuals end. That vector is what goes to the server
(the boost-serialized `ServerTurn`/`ServerGameCommand`, with
`CandidateAction`s and their `ActionResultInfo`s; the `RNG` is
serialized too).

`+0xa84` flags: bit 0 replaying (vtable +0x38, `0x455140`); bit 2 acted
this turn (vtable +0x3c, `0x455150`); bit 3 set from a load parameter
(`0x4b3a06`); bit 4 makes "is it my turn" always yes (`0x45a780`), a
local game's.

- **When it plays.** Opening a game's board (the scene's set-game,
  `0x47d7xx`) rewinds it to the start of the recorded turn (vtable
  +0x2c, `0x457a90`: each action, newest first, set to state 2 and
  undone) and sets the scene's `+0x271`. As the scene comes in
  (`0x47c600`), with `+0x271` set and bit 4 clear, it starts the replay
  (vtable +0x28, `0x457920`); if there was nothing recorded, the turn
  just starts (`0x459740`). So every opening of a game's board plays its
  last recorded turn.
- **Starting** (`0x457920`): not while one is playing; drops any action
  under way; if `+0x50` has actions, the scene goes into replay mode
  (`0x483ea0`), the board rewinds (vtable +0x2c), bit 0 is set and the
  stepper runs.
- **Replay mode** (`0x483ea0`, `setVisible` is vtable +0x78): hides
  Submit (`+0x140`), Rematch (`+0x144`) and its overlay (`+0x220`), Next
  Game (`+0x148`), the AP wheel (`+0x14c`) and `+0x280`; locks the local
  player's rack and the door (`+0x60 = 1`, `0x452240(0)`); shows the film
  strip, `Replay_ReplayBar.png` (`+0x224`, at (245, 25) points, made at
  `0x47bb61`), and the fast-forward button, `UI_FFButton.png` /
  `UI_FFButton_Pressed.png` (`+0x228`, at (76, 26) points - the AP
  wheel's spot, (75, 26) - press sound `Generic_Push_Button.mp3`), unless
  `Game+0xa68` is set.
- **Fast-forward** (the button's handler `0x47ec10` -> `0x47e930`, shared
  with the AP wheel's tap): while replaying, it skips (vtable +0x30,
  `0x457dd0`: the scene stops what's playing, `0x4846d0`, then the replay
  ends); otherwise the same tap is the wheel's reset of the turn
  ("ResetTurn", "Actions Remaining").
- **Ending** (vtable +0x34, `0x457e00`): clears bit 0, starts the turn
  (`0x459740`), and the scene leaves replay mode (`0x484040`).
- **The in-game menu** (`0x4a78f8`): Replay, Resign, Rematch and
  the sound toggle. Replay reads "Replay (Resets Actions)" once the player
  has acted this turn (bit 2) and plain "Replay" otherwise; it closes the
  menu and starts the replay (`0x4a8370` -> `0x47e890`).
- **Stats.** "Replay", "SkipReplay" and "ResetTurn" are Steam user stats
  (`0x4b3d10`: `SteamUserStats()` read, plus one, stored); the iOS build
  has the same names. Not ported.
- **Unused art.** `Replay_Aura` and `Replay_Pause` are in the data but
  neither binary names them.

The remake records its own actions instead of the original's
(`TurnAction` in `client/src/game-controller.ts`): the unit an action
used named by the square it stood on, a deploy by its slot, tile and
square, a swap through the door by its slot alone. The server keeps
the last turn's actions with the board it began as. The board plays
them back (`prepareReplay` as it loads, `startReplay` once its screen
has slid all the way in, the original's set-game and enter-transition)
through the same code the player's own actions take, each starting once
all the last one set off has played out (`#settled`): its own done
(`#actionEndsMs`, the original's "done" call) and everything it set off -
clips, falls, damage and heal numbers, health bars, effects, smoke. That
is later than the original, which starts the next action at the done
while the last one's reactions may still be playing: the user asked for
each action to play in full (2026-11-16).

**A swap through the door** (action type 10, visuals case `0x43112c`,
traced 2026-12-26) plays the door's `UI_Game_Chest_Tap.mp3` either way,
then asks `Game` vfunc `+0x38`. Live, the tile goes into the door.
Replaying, so for whoever watches the turn back, it shows "Swapped an
item" (a strings-file key, never naming the tile) with the big attack
banner's own routine, `FUN_00483570`: the same `BigNotify.fnt` label, "!"
and motion, but over the middle of the screen (half of `getWinSize`) and
for a duration of 0.75 (`0x51f768`) instead of 1. It slides for 0.375s,
holds for 0.375s and fades over 0.15s, and the action's done callback
(`0x4367f0`) is in the label's sequence, so the next action waits for it.
The iOS build is the same (`0x146e7c`-`0x146fb4`, calling `0xdfaa4`).
Ported (`#playSwap` in `client/src/game-controller.ts`).

### Pushes (iOS build, traced 2026-11-16 and 2026-11-17)

The original heard of its games changing through Apple's push
notifications, handled by `-[itacticsAppDelegate handleNotification:foreground:]`
(imp `0x2a6391`). It reads the push's game id and robot id (`strtoll`),
then looks at the navigation controller's visible view controller:

- **A board** (`CocosViewController`) showing the push's game (the
  current game id at `0x7d6fb8`, with the flag at `0x7fe67c` bit 0
  clear) calls `gotoGame` (`0x26130c`): the game opens again, so its last
  turn plays back.
- **The games list** (`GamesViewController`) stores the push's game id
  in a global (`0x7eaefc`, its 64-bit `+0xc/+0x10`, set by `0x29f17c`)
  and leaves it there; the list's own timer picks it up (below).
- **The main menu** (`MainMenuViewController`) presses its own Games
  button (`gamesButtonPressed`).

**The games list's timer.** `viewDidAppear:` starts a repeating 5-second
`NSTimer` (`0x2995d8`: `scheduledTimerWithTimeInterval:5.0 ...
selector:checkForPushNotification repeats:YES`, kept in
`mPushNotificationTimer`), and `viewDidDisappear:` invalidates it.
`checkForPushNotification` (`0x2998f5`):

1. If `mWasScrolled` (ivar `0xbc`, set to 1 by every
   `scrollViewDidScroll:`) is 1, it clears it and does nothing else.
2. Otherwise, if the stored game id is above 0, it clears it and calls
   `refreshButtonPressed` on the main thread, which calls
   `getGamesFromServer`: the list fetched afresh.

So a game changing shows up on the games list at the next tick, up to 5s
after the push, and never straight after the player has scrolled it.

**The list's other fetches** (all `getGamesFromServer`):

- every `viewWillAppear:` (`0x299314`), unconditionally;
- pull-to-refresh: `GamesListTableView` (`startPossiblePullRefresh`,
  `showPossiblePullRefreshRelease`, `stopPossiblePullRefresh`, `refresh:`)
  shows "Pull to refresh...", then "Release to refresh...", then
  "Loading..." with a spinner, and calls its delegate's
  `pullToRefreshTriggered` (`0x29d391`). Its look and thresholds aren't
  traced yet;
- `enterForeground:` (`0x29eba9`), if the list is on screen, no progress
  HUD is up (`mProgressHUD`, `0xb4`), and `mLastUpdateTime` (`0xb8`) is at
  least 5s ago.

There's no refresh button on the list: `UI_RefreshButton-hd.png` is used
by `ChatViewController` and `WebViewController`.

The remake has no pushes. While a player's signed in, the app keeps one
wait open on the games server (`GET /games?after=<version>`, see the
README's "Games") and tells whatever's showing as their games change:
the games list keeps them for its next look, on the original's timer and
with its scroll skip (`games.ts`, `TOLD_GAMES_TICK_MS`), and shows them
with no fetch; a board opens its game again once the opponent's turn is
in, or gives way to the games list once the game's over; and a board on
the opponent's turn asks again whether Next Game has somewhere to go. Not
ported: the main menu opening the games list by itself when one of them
changes, pull-to-refresh, and the fetch on coming back to the app.

### The opening rack, and what a refill skips (Steam build, traced 2026-12-20/21)

A match's first rack holds at least `<initialUnitWeighting>` units (settings.xml, 3),
in random slots. Every refill skips the tiles swapped away that turn.

- **The setting**: read at `0x4a8e88` into `0x5a098c`, default 3 (`0x4a87f6`).
- **The fill** (`FUN_004592c0(player, initial, _)`, board in `edx`): the
  six game-setup calls (`0x4b2633` .. `0x4b601e`) pass `initial` 1, the
  end-of-turn refill (`0x45a0fb`) 0. With `initial` set and the game not a
  challenge (`Game+0xa8c < 0`), the forced count starts at `0x5a098c`.
- **Each draw**, while the rack has an empty slot: the deck's vtable
  `+0xd4` (`0x4aefe0`, deck vtable `0x5259a4`) with filter 0 while the
  forced count lasts (decremented every draw), -1 after. It walks the
  shuffled deck from the top and takes the first tile whose definition's
  `+0x8` matches the filter (-1 any), skipping ids on a skip list. `+0x8`
  is `<Type>`: unit 0, gear 1, buff 2, power 3 (parser `0x490b70`).
- **Where it goes**: the rack's free-slot finder (`0x452a40` ->
  `0x452aa0`) scans from slot 0, so the forced units go in slots 0-2 first.
- **Then the rack is shuffled**: with `initial` set and not a challenge,
  the fill ends by shuffling the player's rack (`0x4596a8` ->
  `FUN_00454910`): a Fisher-Yates over its slots, from the last down, each
  swapped (container vtable `+0xa0`) with a slot picked uniformly from 0
  to itself (`0x4a5880`, the game's Mersenne Twister). So the forced units
  end up in random slots.
- **A failed draw**: forced, it just uses up that forced draw. Free, the
  skip list is cleared and the draw tried again, if the list held
  anything; else the fill stops.
- **The skip list** (`0x5a1f38`), rebuilt at every fill (`0x459392`):
  - **Swapped tiles, every fill** (`0x4593b8`): each action in `Game+0x50`
    (the turn's actions, see "The replay") of type 10, Swap
    (`FUN_004517a0`'s numbering), puts its `+0x1c` on the list: the tile's
    id, as the action setter `0x42ace0` records it (`+0x1c` the entity,
    `+0x20` the type; the Swap command is built at `0x44441e`). The list
    is emptied by a game reset (`0x455999`) and by the first action of a
    turn (`0x456d3b`, while "acted this turn" is clear), so at the
    end-of-turn refill (`0x45a0fb`) it holds that turn's own actions. A
    turn with no action leaves the replayed opponent's turn in it, whose
    swapped tiles aren't in this deck.
  - **Bamboo, opening deal only**: every deck tile whose type is the one
    named "bamboo" (`0x51f76c`), though bamboo is a `<Type>unit</Type>`.
  - So a tile swapped away doesn't come back out in that turn's refill,
    and no bamboo is in an opening rack, unless a free draw finds nothing
    else (then the list is cleared and the draw tried again).
- **The swap itself** (resolver `FUN_0042bb40`, jump table `0x42d248`,
  Swap's case `0x42cb47`): the tile goes from the rack into the deck's
  first empty slot (the player's `+0x3c` when `0x5a09e7`, else
  `Game+0x98`), and the whole deck is shuffled (`0x42cb86` ->
  `FUN_00454910`). The deck's fill shuffles it the same way (`0x4aee1f`,
  when its setup's `+0x24` bit 0 is set). So the deck is always in random
  order, and a uniform pick among the tiles a draw may take matches it.
- **Remake**: rules' `dealOpeningRack` (deck.ts), used by the client's
  `dealOpeningHand` and the server's `dealOpening`. It makes one uniform
  pick among the tiles a draw may take, then shuffles the rack
  (`shuffleRack`, the same Fisher-Yates). Rules' `refillHand` takes the
  turn's swapped tiles (`swapped`) and leaves one copy of each out of
  every draw, with the same fallback; the client's `endTurn` works them
  out from the chest as the turn began (`returnedTiles`), and the server's
  `takeTurn` passes the turn's `returned`.

### Winning a match (Steam build, traced 2026-11-17)

How a two-player game decides who's won, from the Steam exe, with the
Submit popup checked in the iOS build too. A challenge's ending is its
script's (`<victory/>` and `<defeat/>`, see "The board after a win"); a
match's is this check's.

- **The check** (`FUN_0045ba00(game, &reason)`): only with
  `useVictoryHealthPool` on (`0x5a0958`; off, it answers -1, nobody, at
  once). For each player, a pool's current HP at or below 0 means they've
  lost: the winner is the other player (`player+0xc == 0 ? 1 : 0`), reason
  1. Both at 0 at once, the loop's last player (seat 1) is the last to set
  it, so seat 0 wins. With no pool lost, it asks the units check; a winner
  from that is reason 2. Otherwise -1.
- **A pool's HP** (`FUN_004882e0`) adds up the current HP (`+0x38`) of
  each entity in the player's pool list (`+0x28`..`+0x2c`) that's still in
  the game's entity table; its max (`FUN_00488330`) adds up their max HP
  (`FUN_0044dbf0`). Neither looks at knocked-out state. So a side whose
  crystals are all gone has a pool of 0.
- **The units check** (`FUN_0045a7d0`): no winner while the turn counter
  (`Game+0xa80`: 1 at setup, `0x4553c2`, and one more as each turn ends,
  `0x45a0ef`) is at most 1 - or at most 2 once the turn's been ended
  (`+0xa84` bit 1, set by the end of a turn, `0x45a030`). Either way, no
  one wins on units during, or straight after, the game's first turn.
  With a shared chest (`0x5a09e7`, `splitTileChest`, off) holding tiles
  (`Game+0x98`, its count at vfunc `+0x64`), nobody can. Otherwise it
  counts the players who still have units (`FUN_004881b0`): exactly one,
  and they've won; none or both, nobody has.
- **Still having units** (`FUN_004881b0`): a unit that keeps its player in
  (type flag `+0x198` bit 0, `<KeepsPlayerInGame/>`), neither knocked out
  (state 9) nor gone (10), in the player's rack (`+0x1c`), on the board
  (`game+0x9c`), or - with split chests - in their own chest (`+0x3c`).
  The rack and board go through `FUN_00454880`, the banner's counter.
- **Submit** (`FUN_0047daf0`): in a match (not `+0xa84` bit 4), a winner
  that's the local player (`0x47db84`) brings up `0x439650` (a 0x130-byte
  popup, not the 0x138-byte submit popup `0x4ac6e0`) with "Submit
  Victory!", `Game_Submit_Round` and `Game_Cancel_Submission`, confirming
  to the same send as Submit Turn (`0x47dc90`). In the iOS build that's
  `0xd452c` -> `0x172de0`, which passes everything straight to the base
  popup `0x171f90`: the large `Button-290` labelled "Submit Victory!" and
  Cancel, with none of the submit popup's message line.
- **Telling the server** (`0x47de5c`, after the end of the turn): the end
  reason sent is none for no winner, 2 when the winner is the local
  player, 3 otherwise - the games list's "you defeated" and "you were
  defeated by".
- **The celebration** (`FUN_00482260(won, 0)`, won from `0x459db0`)
  starts once the server's answer to the send has the local player's
  status (`+0x1c`) at 2 (`0x47e030`, setting `+0xa84` bit 3); as a replay
  ends (`0x4841ca`) on a game that's over (`+0xa68`, or the server's game
  `+0xa0`); and when a Resign goes through (`0x47f170`: `+0xa68` = 1, the
  HUD refreshed, a defeat; a failure says "Failed to resign."). Traced
  2026-11-18:
  - **Won** (`0x459db0`) is the server's word, not the board's: the
    server game's record for the local player has end reason (`+0x20`)
    2, "you defeated". (For 5 it compares player names; not read
    further.)
  - **What it does.** It stops the background music (behind the setting
    at `0x59f25c`). It makes the puppets if there are none yet
    (`0x481f30(won, challenge, tutorial)`, where "challenge" is
    `Game+0xa8c` and `+0xa88` both at least 0). A won tutorial gets
    `Effects/TutorialEnd01` with `TutorialEndTextProgrammatic`. A won
    challenge gets `VictoryChallenge01` with
    `VictoryTextProgrammaticChallenge`. A won match gets `Victory01` with
    `VictoryTextProgrammatic`. Any loss gets `Defeated01` with
    `DefeatedTextProgrammatic`. The iOS build has the same six names in
    the same order (`0xd96be`-`0xd9a30`).
  - **Where they go.** The burst sits at half the window's size, the
    banner is its child at z 10, and the burst goes on the scene at
    z 1000. Neither takes touches: the puppet builder (`0x49a710`, and
    its `0x498a80` and `0x498e80`) registers no touch delegate. Both are
    made visible and play their Play (anim 0x1e) from the start.
  - **Taunts.** From a long enough match (turn counter `+0xa80` at least
    the setting at `0x59f310`), outside a challenge, it awards taunts: 2
    for a win and 1 for a loss, or the settings at `0x59f308` and
    `0x59f30c`. It shows "You were awarded 1 taunt!" or "You were
    awarded %d taunts!" (a `BigNotify.fnt` label or a TTF one, scaling in
    elastically as it fades in) on the burst at z 11000.
  - **The units.** Every unit on the board (`game+0x9c`) and in the local
    player's rack (`+0x1c`) is posed, except one knocked out (9), gone
    (10) or with type flag `+0x199` bit 4. The winner's seat (won ? the
    local player : the other) cheers (anim 0x29), and the rest get a
    Defeated variant (`0x449220`, 0x2a).
  - **The 5s call.** With `+0xa84` bit 8 it runs a 5s `CCCallFunc` to
    `0x482b20`, which is a bare `ret`.
- **A finished game is nobody's turn.** The turn check (`0x45a780`) in a
  match asks `0x40ec90`, which wants the local player's server status 1;
  a finished game's is 2. So the HUD (`0x481210`) greys Submit, or shows
  Next Game when another game is on the player's turn, and shows Rematch
  (`+0x144`) once the status is neither 0 nor 1, or `+0xa68` is set. The
  end of every turn (`0x45a030` -> `0x45a880`) sets `+0xa68` once
  there's a winner, and a replay's end (`0x48414c`) hides the AP wheel
  while `+0xa68` is set. Not traced: whether that flag is set for a
  finished game opened later. Game vtable `+0x24`, which the replay's
  end (`0x457e00`) calls while it's clear, is undo (`0x4577f0`), not
  the end of a turn.
- `FUN_0045a880`, which the end of a turn calls with the winner, builds an
  analytics record ("P0 health", "P1 health", "Winner", "Tiles
  remaining"). Not ported.

Ported in `rules/src/winner.ts` (`winnerOf`): the check, the pool, the
units check and the turn guard. The remake's server asks it of every turn
sent (`server/src/games.ts`, `takeTurn`), from the board's units and
both players' racks and decks as it keeps them, and ends the game won
(rather than taking an end reason from the client); a side's pool there
is its crystals (`<VictoryUnit/>`), which is the same on every shipped
board. The board asks it before sending (`GameController.wins`), told by
the server only whether the opponent still holds a unit. The celebration
is `GameController.endMatch` (the match's puppets in
`MATCH_OVER_EFFECT_PUPPETS`, the rest a challenge's ending), told by
the server's answer to the winning turn, or by a finished game's
`outcome` and `winner` as its replay ends; such a game opens on
nobody's turn. Not ported: the shared-chest guard (every game deals
split chests), the taunt award, posing the rack's units and hiding the
wheel. Resign is with the in-game menu above, Rematch below.

### Rematch (both builds, traced 2026-11-18)

- **The button.** GameScene's setup makes it on every game's board
  (Steam `0x47a7f8`, iOS `0xd15ae`): the same Button class as Next Game
  (Steam `0x428ad0`, iOS `0xfa614`), with `UI/RematchButton.png` plain
  and `UI/RematchButton_Pressed.png` held, the label "Rematch"
  (`0x521490`; iOS `0xd15ca`, through the string table) in the HeaderFont
  at 32 points, in (210, 220, 210) (`0x47a884`; iOS `0xd16c2`), and label
  insets of 1 point each side and 4 top and bottom (`0x47a7ba`, the 1.0
  and the 4.0 at `0x52c490`; iOS `0xd15f4`) - Next Game's are 4 and 7. It
  sits at (winWidth - 41, 65) points, over Submit's (winWidth - 41, 25)
  (the 41.0 at `0x52c6b8` and the 65.0 at `0x52c6b4`; iOS `0xd1578` and
  `0xd15a4`), on the scene at z 1001 (`0x47a8d3`; iOS `0xd1704`), above
  the celebration's burst at z 1000. Its press sound is
  `Generic_Push_Button.mp3` (`0x47a874`; iOS `0xd16b2`). It starts hidden
  and disabled. Next Game (iOS `0xd1988`) is at z 1001 too, so it's over
  the burst as well; Submit is at z 1 (Steam `0x47a4ac`).
- **The glow.** `RematchButton01Overlay.png` (256x90 at -hd, in `data/`
  itself, not `data/UI/`), a plain sprite at Rematch's position on z 1002
  (`0x47a913`; iOS `0xd174e`), hidden.
- **When it shows.** The HUD update (Steam `0x481210`, iOS `0xd9014`),
  when it isn't the player's turn to act: Rematch shows unless the game
  is a local one (`+0xa84` bit 4), once there's a winner (`+0xa68`) or the
  player's own status is neither 0 nor 1 - a finished game's - and is
  enabled as it does. A replay hides it, and its glow, until it ends
  (`0x483ea0`).
- **The glow's timing.** Each HUD update with Rematch up stops the glow's
  actions, sets it to opacity 0, and runs `Sequence(DelayTime(3), Show,
  FadeTo(1, 255), Repeat(Sequence(FadeTo(0.8, 127), FadeTo(0.8, 255)),
  100000))` (`0x4814b0`-`0x48155e`, the 3.0 at `0x52c218` and the 0.8 at
  `0x52c274`; iOS `0xd9396`-`0xd9476`, the 0.8 at `0xd94a0`): nothing for
  3s, a second's fade in, then a pulse to half and back every 1.6s. With
  Rematch down it's hidden. The HUD update runs on the board's set-game
  (`0x47d7a5`), the send's answer (`0x47e082`), the wheel and
  fast-forward (`0x47ebb5`), a Resign (`0x47f1f7`), the end of a replay
  (`0x484131`), the script's UI show and hide (`0x48535e`), a challenge's
  result (`0x4a077a`) and `0x481c9b` - so on a finished board, once
  after the winning turn's answer, or once its replay's over.
- **The press** (Steam `0x47f450`, iOS `0xd4ff4`): with a game, and not
  at the cap on games going (Steam `0x4b4b80`, iOS `0x2627bc`: "Too Many
  Games", "You may only have %d active games at a time.  Finish off some
  of your opponents first!"), it opens the rematch screen for the game's
  id. iOS `gotoRematchScreen` (`0x25ed04`) pushes a SelectTeamViewController
  with `mGameID` and `mType` 5 onto the navigation controller, over the
  board; Steam calls the menus' `showTeamSelect('0', '<opponent>',
  false)` (`0x4b2200`), whose rematch flag only changes what's sent.
- **The picker, type 5** (`viewDidLoad`, `0x2bfc2e`-`0x2c0012`): Create!
  reads "Rematch!", Cancel stays, the NavBar title is "Rematch", and the
  heading "Invite %@ to play again" names the opponent from the game
  record (with their avatar). The games line is a new game's (types 1-3
  blank it, `0x2c0b38`; type 4 counts the others). Create! puts up
  "Creating" and runs createGameWorker (the `tbh` at `0x2bcc56`: types 0,
  3 and 5 alike); Cancel is backButtonPressed (`0x2bcfc0`; only type 4
  declines), which pops back to the board.
- **The request** (iOS `createGameRematch`, `0x2600f4`, from
  createGameWorker's type 5 at `0x2bd2e0`): the game's opponent and the
  team picked, sent as any new game is (`0x2f8c14`: `invAccount`,
  `civName`, ...) with `wasRematch` 1 and `rematchGameID` the old game's
  id (`0x2f8f6e`, `0x2f8f96`; a custom game sends 0 and 0, `0x25fa70`).
  Its answers are a new game's (gameCreated, failedRequest, notLoggedIn,
  invalidPlayer, duplicatePlayer, tooManyGames); gameCreated goes back to
  the games list, where the new game is. Neither field comes back in a
  game record.
- **Elsewhere.** The in-game menu (iOS `0x1947cc`, Steam `0x4a78f8`) has a
  Rematch too. iOS's GameCompleteAlertViewController (`0x28d24c`) - shown
  by gotoGame (`0x29cb1c`) for a declined game that never got past its
  first turn (player status 4, turn count under 2), and by
  processStatusChangeNotifications (`0x29d460`) - says "Declined", "%@
  declined your invitation.", "Congratulations" / "%@ resigned!", "You
  beat %@!", "You lost" / "%@ defeated you.", and has its own Rematch
  (rematchButtonPressed `0x28e870`, "Failed to create rematch" / "Try
  again later"), View and Dismiss.
- **The win/lose theme under the picker** (iOS, traced 2026-11-19). The
  picker covering the board runs the board's `viewDidDisappear:`, which
  ends in `unloadAllSounds` (`0x19d6dc` → `0x1e65d8`: `[[SimpleAudioEngine
  sharedEngine] unloadAllSounds]`, imp `0x1e9224`), whose only call is
  the sound engine's `releaseAllBuffers` (imp `0x1df850`). That runs
  `unloadBuffer:nonPlayingOnly:` over every buffer with nonPlayingOnly
  YES (`0x1df8a6`), so a sound still playing is left alone. The theme is
  one of those sounds (the celebration puppet's looping PlaySound tag), so
  it plays on under the picker, and stops only when the board goes with
  its puppet (a looping tag's sound is kept on the puppet to stop when
  it goes - see "Hit reactions and big attacks"). Not confirmed on a
  device.

Ported: the button, its place over the celebration, its glow and its
press (`GameController.rematchShown` and `#rematchButtonDraw`, render.ts's
`#drawRematchButton`), shown once the board shows the game's ending -
after the winning turn's answer, or once a finished game's replay is
done. The picker's rematch form is select-team.ts's `rematch`, at its own
address (`screen=rematch`, with the game's id and the opponent's
nickname, as a new game's carries the nickname); its back is the game's
board. The request is `POST /games` with `rematchOf`, which the server
checks is a finished game between the same two players, and keeps
(`rematch_of`). Not ported: the cap on games going, the in-game menu's
Rematch, and the game-complete alert. Different on purpose (the user's
choice, 2026-11-19): a board left for another screen, whether covered by
the picker or going back, stops its win/lose theme there and then, and
plays no more of its celebration's sounds even if it comes back on top
(`GameController.silenceGameOver`, called from the board screen's
`onHide`).

### Random opponents (both builds, traced 2026-12-19)

- **Create Game's Random Opponent** (iOS `randomButtonPressed`,
  `0x2bbb74`) is `gotoSelectTeam:1`, which asks the server nothing: it
  pushes a SelectTeamViewController with `mType` 1.
- **The games list's Quick Game** (iOS `quickGameButtonPressed`,
  `0x29e330`): the press sound, the too-many-games check (`0x2627bc`, its
  alert in the picker's place), then the same picker pushed straight over
  the games list, so Cancel goes back there.
- **The picker, type 1** (`viewDidLoad`, `0x2bf5f2`-`0x2bf84a`): Create!
  reads "Search!", Cancel stays, the NavBar title is "New Game", and the
  heading "Find a random opponent". The games line is blank (types 1-3,
  `0x2c0b38`), and with no avatar name to go by (`0x2c0336`) the
  opponent's picture is `UnknownAvatar-hd.jpg`, not colourised
  (`0x2c0590`). In every type the opponent's picture is mirrored, so the two
  players face each other (`CGAffineTransformMakeScale(-1, 1)`,
  `0x2c0042`-`0x2c00b2`).
- **Search!** (`createButtonPressed`, `0x2bceae`) puts up "Searching" and
  runs `matchmakeWorker` (`0x2be198`). The request (`0x2fb074`,
  Match/matchmake) sends `device`, `authKey`, `civName` (Random already
  settled, `getCivSelection:`), `ver`, `t`, `h` and `ap` (the
  `iTactics_FirstTurnAP` setting). The answer is a `Game` with its `id`,
  a `Success` of `Queued`, or an `Error` of `NotLoggedIn` or
  `AlreadyQueued`; anything else is a failure.
- **What each does:**
  - A game: `matchmadeGameCreated` (`0x2be088`) goes back to the games
    list, not animated, then calls "createGameMatchmade" (`0x25ee28`),
    which opens the game's board (gotoGame, `0x25f2b0`).
  - Queued, or already queued: an alert titled "Queued" - "You are now
    waiting for an opponent." (`0x2be3f4`) or "You are already waiting
    for a random opponent." (`0x2be588`) - with tag 1, so dismissing it
    goes back to the games list (`alertView:didDismissWithButtonIndex:`,
    `0x2be114`).
  - A failure: an "Error" alert, "Failed to queue you for matchmaking.
    Please try again later." (`0x2be71c`), tag 0: it stays on the picker.
- **Steam** is the same: `requestGame` calls `cef.uiapp.matchmake(team)`
  and goes to the games list, with the same three alerts.
- **One wait at a time**: `AlreadyQueued` and its alert, in both builds,
  mean the server turned down a second.
- Nothing found in either client shows a wait on the games list, or ends
  one: the list is the server's games and a few fixed rows (`refresh:`,
  `0x29f574`). `GamesList-SearchBadge-hd.png` ships, but no code names it;
  and a row whose game has no opponent's record would be drawn without a
  name, avatar or symbol (`0x29ad92`), which guards against one missing
  and doesn't show that the server sent such games.
- How the server matched players, and who went first, went with it.

Ported: create-game.ts, select-team.ts's null `opponent`, app.ts's
`searchForOpponent` (without the Queued alert, the user's call,
2026-12-20), and
`findOpponent` in server/src/games.ts, which matches the longest wait
with the next to ask, who moves first (as an invited player does). Ours,
not the original's, by the user's call (2026-12-19): any number of waits at
once, each a row of the games list, and cancelling one (2026-12-20), which
neither client has a request or a button for.

### Game timeouts (iOS build, looked at 2026-11-17)

- **No time limit on the client.** Neither build counts how long a turn
  has waited. There's no "timed out" string, and no day counter: the
  "%ld days left" in the iOS binary is Chartboost's. If games ran out of
  time, that happened on Robot's server, which is gone, so how long it
  gave is unknown.
- **What the remake does instead** (the user's choices, 2026-11-17): a
  player has 7 days to take their turn, counted from the last turn, or from
  when the game was made before the first, so an unanswered invitation
  counts too. When the time runs out, the game ends `timed-out`. If a turn
  was ever taken, the player whose turn it was gives it up ("you gave up
  against") and the other wins it ("you defeated"). If no turn was taken,
  no one wins (the user's rule, 2026-11-20), and both rows read "timed out
  with", words of our own since the original has no such ending. The
  server clears out a finished game 30 days after it ended.
- **The row's time line** (`0x29b770`-`0x29ba3c`) comes only from the
  server's `last_turn_datetime` (game record `+0xc`, parsed at
  `0x2eec18`): "Completed: %@" when the game is over (a status of 2),
  "Last move: %@" when it isn't, and "Last move: none yet" whenever there's
  no last turn, finished or not. The remake does the same, so a game that
  ended with no turns still says "none yet" (the user's choice,
  2026-11-20).
  The server checks every 6 hours and when it starts (`sweepGames` in
  server/src/games.ts, `startGameSweeps` in games-api.ts).

### The unit bio (confirmed 2026-11-02)

The card of a unit's name, class, stats and help text: `TooltipLayer`. Read
from the Steam exe and cross-checked in the iOS binary (the same builder at
`0x103xxx`, the same constants). Nobody has compared it with a real device
yet: the two screenshots the user first brought turned out to be Dan-DH's
Fan Academy, not the original (its `heroCard.ts` and `unitCards.ts` have the
comma in "spellcaster, damages", the `" %"`, no number after the squares).
Its long press and right-click are its own too. So the numbers below are
the binaries', and differ from those screenshots on purpose.

**Opening it: touch.** iOS's touch began (`0x3b440`, `Game + 0x1c`'s first
slot, ahead of the hold logic above) keeps the last press's piece (`+0xaac`),
where (`+0xab0`) and when (`+0xab8`, seconds). A new press:

1. With a piece kept: if it's within **0.4s** (`0x3b4ac`), **15 points**
   (`0x3b4e2`) and the nearest piece is the same one, that piece opens its
   card (vfunc `+0x10`), the touch is cancelled (vfunc `+0x2c`, the
   `0x456900` above, which also zeroes `+0xab8`, so the pair's used up), and
   the press is claimed.
2. Otherwise, the nearest piece and this press are kept instead (none, if
   there's none near), and the press goes on as usual.

There's no hold timer: `+0xab8` has no other reader, and the binary has no
`UILongPress` anything. Steam's touch began (`0x456300`) doesn't have the
check at all. It still stamps the time (`0x456530`), and nothing reads it.

**Opening it: mouse.** libcocos2d's `WindowProc` (`0x10044cd0`) sends
`WM_MOUSEMOVE`, `WM_RBUTTONDOWN` and `WM_RBUTTONUP` to `rawMoved(x, y,
GetAsyncKeyState(VK_RBUTTON) != 0)` (`0x10044f90`, `0x10045150`; VK_RBUTTON
is the `push 2`). The dispatcher (`0x1005dda0`) calls every delegate's slot
`+0x28`, none of which swallows, so the end card doesn't stop it. A left
button only ever makes a touch. Game's slot is `0x456950`, which finds the
nearest piece and calls `FUN_00485740`: while the right button's down and the
turn isn't submitted (Game vfunc `+0x38`), the piece under the mouse has a
card. Same piece, nothing changes; another piece, the old card fades out and
the new one's up at once; let go or leave the pieces, it fades out. A setting
called `MouseoverTooltips` is registered (`0x507160`), but nothing reads it.

**The nearest piece** (`FUN_00456590`): distance squared to the piece's node
(vfunc `+8`, `0x440df0`) of at most 1600, so 40 points, closest wins; a
premium square loses to anything else. Knocked-out bodies stay on the list:
only state 10, gone, takes a piece off (`FUN_0044f810`).

**The two cards** (`FUN_004af550`, a flag at `+0x120`):

|               | touch (modal)                                                                   | mouse                          |
| ------------- | ------------------------------------------------------------------------------- | ------------------------------ |
| made by       | vfunc `+0xc`, `0x4afc10`                                                        | `FUN_00485890`                 |
| scene z       | 10000                                                                           | 40000                          |
| anchor        | centre                                                                          | top-left                       |
| at            | from the piece to (W/2, 0.55 H)                                                 | see below                      |
| in            | `CCMoveTo`, `CCScaleTo(1)` from 0.5, `CCFadeIn`: 0.15s, each `CCEaseOut` rate 2 | at once                        |
| takes touches | all, priority −20, swallowing (`0x4af9b4`)                                      | none                           |
| out           | `CCScaleTo(0.15, 0.9)` + `CCFadeOut(0.1)`, then removed (`0x4af8f0`)            | `CCFadeOut(0.1)`, then removed |
| sound         | going only: `UI_Game_Question_Card_OUT` (`0x4afa1e`), every press               | none                           |

- The touch's card starts at vfunc `+4` (`0x440d90`): the node plus 15 points
  to the right, unless the type's `<VictoryUnit/>`.
- The mouse's card has its top-left corner 15 points right of and below the
  node (`0x4859e7`), not the mouse. Off the right edge it's pushed flush with
  it; off the bottom it rests on it; off both, it goes `card + 15` to the
  piece's left, on the bottom (`0x485a38`-`0x485ab8`).
- A press during the touch card's way out still takes the press and plays
  the sound; its 0.15s isn't restarted.
- Fading a card fades all of it: this build's `CCSprite::setOpacity`
  (`0x100485c0`) passes down to its children.

**The contents** (`FUN_00440e20`, called once as the card's made). Points
from the card's top-left, whose art (`HelpTooltip_BG`, 418×441 -hd) is 209
wide. The original counts up: each `y` here is its `H - y`. Every label is
`DetailsFont` (`0x59ee80`, set at `0x4050ef`), which `Localized.cfg` makes
`BlambotFXProLightBB`, white unless it says otherwise. Sizes are
`labelWithString`'s box, size and minimum; a minimum shrinks it to fit its
box (see "The label fit").

| piece                       | art / text                                                               | where                                   | anchor  |
| --------------------------- | ------------------------------------------------------------------------ | --------------------------------------- | ------- |
| portrait                    | `<Portrait>`, scale 0.3906                                               | (7, 7)                                  | (0, 0)  |
| title                       | `Entity_x_DisplayName`, (142×26, 26, min 12), centred, (255,255,220)     | (P+7+(209−7−P)/2, 18)                   | centre  |
| class                       | `Entity_x_ClassDisplayName`, (142×18, 14, min 8), centred, (220,220,220) | the same x, 37                          | centre  |
| rule                        | `HelpTooltip_Separator`                                                  | (w/2+P+7, 50)                           | centre  |
| HP inset                    | `HelpTooltip_InsetHP`                                                    | (w/2+45, 67)                            | centre  |
| HP bar                      | `HelpTooltip_HPBar`, progress type 2                                     | the inset's middle                      | centre  |
| heart                       | `HelpTooltip_HP`                                                         | (7, 67)                                 | (0, .5) |
| bullet                      | `HelpTooltip_Bulletpoint`                                                | (35, 67)                                | (0, .5) |
| HP                          | "800/", (40×20, 16), right-aligned                                       | box centred (inset x + inset w, 67)     | centre  |
| max HP                      | "800", (40×20, 16), left-aligned                                         | that +40                                | centre  |
| attack icon                 | `UI/TooltipIcon_PhysDmg` or `MagicDmg`                                   | (7, 87)                                 | (0, .5) |
| attack                      | "200 Magical", (200×20, 16), left-aligned                                | (45, 87)                                | (0, .5) |
| Defense icon, bullet, label | `UI/TooltipIcon_PhysDef`, "0%"                                           | 7, 35, 45                               | (0, .5) |
| Resist icon, bullet, label  | `UI/TooltipIcon_MagicRes`, "10%"                                         | 107, 135, 145                           | (0, .5) |
| "Range:"                    | (58×20, 16, min 8), right-aligned                                        | (67, y)                                 | (1, .5) |
| range icon                  | `UI/TooltipIcon_Range`                                                   | (72, y−8.5)                             | (0, .5) |
| its squares                 | `TooltipIcon_RangeTile`, one per count                                   | (93 + i·w, y−8.5)                       | (0, .5) |
| its count                   | (12, no box)                                                             | 5 past the last square, or 93 with none | (0, .5) |
| move icon, squares, count   | `UI/TooltipIcon_Movement`, `TooltipIcon_MovementTile`                    | the same, y+8.5                         | (0, .5) |
| wide rule                   | `HelpTooltip_SeparatorWide`                                              | (w/2+7, footer)                         | centre  |
| help                        | `Entity_x_ShortHelp`, (180×60, 12), left-aligned, wraps                  | (17, footer)                            | (0, 1)  |

`P` is the portrait's drawn width, 50 with none. The label boxes centre their
text down them (`kAlignLeft` etc. are 0x31-0x33, `0x10043c1b`). Two drop
shadows: the title's `DropShadowInfo(0.9, 0.9, 0.75, 0, 1.5)`, every other
label's `(0.4, 0.6, 0.75, 0, 1.5)`.

**The rows that come and go**, moving the ones after up:

- The attack row needs Power (live or the type's) above 0 and live reach
  (`FUN_0044dff0`) above 0. It's at 87, then Defense at 107; without it,
  Defense is at 87.
- The range rows (y = Defense + 30) need squares and the type's own reach, or
  live and the type's own movement. The footer's y + 20 with them, Defense +
  20 without.
- The attack row's squares and count add the larger of `<BonusRange>` XMax
  and YMax (`+0x188`, `+0x190`), so a TF2 sniper's 7 shows. Its tone doesn't
  count those.

**Tones.** Next to its type's own value, a raised stat is (50,255,50) and a
lowered one (255,100,100): max HP (`FUN_0044dbf0` / `+0x134`), Power
(`FUN_0044d140` / `+0x140`), Defense (`FUN_0044d5d0` / `+0x138`, ±0.005 as
fractions), Resist (`FUN_0044d7c0` / `+0x13c`), reach (`+0x14c`), movement
(`FUN_0044de70` / `+0x144`). The current HP is never toned.

**An item's card** (confirmed 2026-11-03, against the user's two screenshots
of the original on iOS: Soul Harvest and Runemetal, from challenge003's rack).
Any type that isn't a unit (type `+8`, `0x441300`) leaves the builder at the
header's rule, `0x441305`, for one more label (`0x442f6f`-`0x443161`, for kinds
1 to 3; iOS `0x106ba0`-`0x106e28`):

| piece | art / text                                                        | where    | anchor |
| ----- | ----------------------------------------------------------------- | -------- | ------ |
| help  | `Entity_x_ShortHelp`, (180×(H−67−10), 16), `kAlignTopLeft`, wraps | (17, 67) | (0, 1) |

No HP, no stats, no wide rule. `H` is the card's height. 67 is the same value
the HP row uses (iOS's literal at `0x103384`, stored at `0x103704`, ahead of
the branch at `0x103e2c`). The portrait, title, class and rule are a unit's,
but item portraits are 200×200 against a unit's 256×256, so at the same 0.3906
each is smaller, and the header's text is centred in more of the card. The same
gestures open it, and it clears the selection the same way.

Measured against those screenshots, relative to the card's top, the remake's
title, class and help text land within 1-2 pixels, with the same line breaks.

**The label fit** (iOS). A label with a minimum asks
`fontSizeForRect:fontName:desiredSize:minSize:outHeight:autoScale:` (`0x2b9bec`)
for its size (`0x230986`). First the label's box loses the drop shadow's offset
each way (`0x23089a`-`0x2308e8`; the getters at `0x231ee0` and `0x231ef0` read
it, and the offset's already times the content scale). Then, from the size asked
for, a pixel at a time down to the minimum, it measures the text word-wrapped to
that width (`sizeWithFont:constrainedToSize:lineBreakMode:`, `0x2b9c9c`), and
takes the first that's no taller than the box.

That's why a title is smaller than its 26 says. The box is 52 pixels less 1.8,
and the font's hhea is 0.75 up, 0.25 down. UIKit's measure isn't in the binary,
but rounding each up separately gives 52 at 52 and 51, 51 at 50 and 50 at 49, so
49 is the first to clear 50.2. The user's screenshots show exactly 49: "Soul
Harvest" is 213 pixels wide there and here. The class (28 in 36 less 1.2) and
"Range:" (32 in 40 less 1.2) have room, and don't change. A title long enough to
wrap comes down until it's back on one line, or two lines fit.

Steam fits by width alone (`0x100467b0`, above), so its titles may stay at 26.
The remake follows iOS: it's what the user's screenshots are of.

**A change from the original, at the user's asking (2026-11-02).** The
original's touch cancel leaves the first tap's selection up, so the unit goes
on looping its IdleActive and its sound behind the card. Here, entering the
touch's card clears it: the selected unit, or a readied rack tile. It doesn't
come back with the card closing. The desktop's card takes no presses, so
it leaves the selection alone.

**Another, at the user's asking (2026-11-02).** The Steam build's right button
goes on showing cards after a win: the end card can't swallow it, and
`PuzzleVictoryResult` changes neither of the handler's gates (the check at
the top of `0x456950`, which reads Game `+0x18`, and Game vfunc `+0x38`, which
reads `+0xa84` bit 0; the win only sets bit 3). Here, once
`GameController.boardLocked` is true, no piece has a card, and one held as the
win lands fades out as usual, with the button still down.

Ported in `client/src/unit-bio.ts` (the gesture's numbers, the rows and their
tones, the label fit, the motion, the mouse card's corner), `client/src/render.ts`
(`#drawUnitBio`, the `BIO_*` layout), `client/src/game-controller.ts`
(`dismissUnitBio`, `doubleTapUnitBio`, `mouseOverUnitBio`, `#bioPieceAt`) and
`client/src/bootstrap.ts`, which keeps a mouse's right press away from the
board and the browser's menu off it. A mouse press has no double tap, as on
Steam. Rack tiles open their type's own values, from anywhere within the 40
points of where they stand, the nearest piece taking the pick. `serve.py` allows
the three item portraits that are PNGs, by name.

Not ported:

- **The "?" help mode.** `TooltipManager` (`UI_Tooltip*.png` over each piece,
  a tap on one opening its card with `UI_Game_Question_Card_IN`), toggled by
  iOS's Help button (`0xd48ca`). Steam has dropped the way in.
- **Other tooltips.** Premium squares (`PremiumTile_*_TooltipTitle`) and the
  HUD pieces (`0x4852a4`) are on the same list, kind 1 and others.
- **The mouse's hover highlight** (`0x43d920`, from `FUN_00485740`), with no
  button down.
- **The submitted-turn check** on the mouse's card.
- **The rack's real point.** Both the rack's tiles and the board's units count
  by the 40 points, nearest wins, as in `FUN_00456590`. The board's count from
  each tile's middle, not from a walking unit's node mid-walk. The rack's count
  from where the remake's own rack layout stands them (`HAND_TILE_*`, by eye),
  each one's art offset back from there (`Renderer.handSlotPoint`): the
  original's own slot positions (the rack is built at `0x4af24f`) aren't traced.

### Raising the dead (confirmed 2026-10-05)

The necromancer has `<RaiseDead>phantom</RaiseDead>`, and a Shaolin unit has
`<RaiseDead PreserveTargetType="true">`. The loader (`0x48f7d7`) stores the
named type's index at EntityTypeInfo `+0x16c` (-1 for none, the
constructor's default) and `PreserveTargetType` as `+0x19e` bit 0.

- **Targeting** (`FUN_00444aa0`). A raiser gets the same pass as SoulLeech
  (see "Wraith consume"), at `0x444b6c`: `+0x16c` of 0 or more, or
  `PreserveTargetType`. So it can aim at any stompable body, either side's,
  except a crystal's, in range.
- **Resolution** (`FUN_004460d0`, `0x4465e0`-`0x4466e2`). The body is
  stomped (`FUN_0044f810`) and counted, as for any attack on a body. Then:
  - `FUN_00456b70(type, attacker's player)` makes a unit of the raised
    type. With `PreserveTargetType` that's the body's own type
    (`0x44662d`).
  - The board places it where the body lay (its vtable `+0x94`) and sets it
    standing (state 2).
  - `FUN_00449180(100)` sets its HP to 100, rounded to 5. It does nothing
    when the type's max HP is below 100, so such a unit stays at full HP.
  - `FUN_004314e0` adds a hit record for it with before-state 10 (gone)
    and no HP change.
  - The resolver then compares the type with "phantom", "ninja", "wraith",
    "bazooka" and "chieftain". Not traced; it looks like bookkeeping.
- **The raiser's clip** (`FUN_0042d720`). `FUN_00435d10` reports whether
  the action raised something: the acting unit is a raiser, and one of the
  records is its raised type with before-state 10. When it did, the visuals
  play anim type 22, Ability, instead of an attack clip, and clear the
  ranged flag (`0x42e57c`). So there's no big attack, no banner
  (`0x42f2fb`) and no shot. The hit times come from that clip's Attack
  tags. The necromancer's Ability01 is 1.25s long, plays
  `DE-Phantom_Spawn.mp3` at 0.35s and has its Attack tag at 0.75s.
- **The phantom** (`0x42e9bf`-`0x42eaf8`). A record of the attacker's
  raised type with before-state 10 hides the unit's node, puts it on its
  tile, and runs
  `CCSequence(CCDelayTime(t), CCShow, PuppetAnimAction(Revived))`. `t` is
  the clip's last Attack tag time (`[esp+0x2c]`). Revived settles into the
  rest clip with a 0.15s blend. The phantom's Revived clip is its Birth01,
  whose tag spawns `Effects/FX-PhantomSpawn01` with no bone. The body gets
  the usual stomp at the record's own delay (`[esp+0x14]`, which would
  include a shot's travel, but a raise fires none). So with the
  necromancer, the phantom appears and the body goes down together, 0.75s
  in.
- **When it finishes**. The Ability clip goes through the reaction
  player's Ability case (`0x44aa27`): a 0.05s `CCScaleTo`, the 0.01s turn
  to face, the clip, the 0.01s turn back, then the `CCDelayTime` its
  prologue made, then the "done" call. That delay is 0, or 0.2s
  (`0x519ebc`) when the Game's vtable `0x38` says so (not traced; 0 in a
  local game is assumed). So a raise finishes 0.07s after the Ability
  clip, which matters when its stomp wins a stomp challenge.

Ported in `rules/src/types.ts` (`RaiseDeadSpec`), `rules/src/combat.ts`
(`raiseFrom`, `RAISED_HP`, the `raise` event, `AttackResult.raised`),
`rules/src/queries.ts` (`computeAttackTargets`), the client's
`data-loader.ts` (`raiseDeadSpec`) and `game-controller.ts` (the
Ability clip with no big attack or shot, `ABILITY_FOLLOW_THROUGH_SECONDS`,
`#raisedAppearMs`, the Revived clip's spawn effect, the raised type in the
preload set, and the body's stomp at the record's delay). Not ported:
the original's default hit time for a clip with no Attack tags, 0.4s
(`0x51f070`, stored at `0x42e5f8`); the remake uses 0 there.

### Target rings on bodies, and the spawner's scale (confirmed 2026-10-05)

The target highlighter (`FUN_00477d10`) sets each target's ring with
`FUN_0043f210`, swapping one sprite's frame. The frames are 0
`AttackReticle`, 1 `AttackReticle2` (the red ring with a gold one inside),
2 the blocked icon, 3 `HealReticle`, and 4 `AllyReticle01_OutsideRing`
(the binary's "abilityReticle"). The names are loaded at `0x47b801`.

- **Attack targets**: `FUN_0044b530` picks the frame (`0x47840d`).
  - Frame 1 for:
    - a raiser (`+0x16c`, or `PreserveTargetType`) aimed at a knocked-out
      unit (`0x44b64d`);
    - a corpse-explosion attacker (AttackInfo `+0x5c`) aimed at one;
    - two AttackInfo bonuses (`+0x48`, `+0x74`) against a target the weak
      test `FUN_0044e610` passes.
  - Frame 4 for two special reaches (beyond normal range within AttackInfo
    `+0x1c`, or `FUN_00445ba0`).
  - Frame 0 for everything else, including a wraith's consume.
- **Deploying onto a body**: when the unit deploy check `FUN_00445610`
  passes for a tile with a body on it, the body gets frame 4 (`0x477f4d`),
  the ring the ninja's swap targets get (`0x478647`).
- **The spawner's scale**: `FUN_00434ff0` creates the effect by name
  (`FUN_00434ef0`), adds it to the scene, hides it, then calls only
  setPosition and setFlipX on it (CCNode vtable `0x48` and `0x3c` in this
  cocos2d build, read from `libcocos2d.dll`'s `CCNode` vtable). It never
  sets a scale. It also spawns the wraith's `WraithSpawn01` (`0x42dadf`),
  so the remake draws that at the same half scale as a power's cast effect.
  It also spawns `CorpseStomp01`, `CrystalDestruction01`, `Teleport01`,
  `SoulLeech01`, `GearUpgrade01` and the TF2, orc and dwarf effects listed
  at its callers. The remake still draws the stomp burst and the crystal's
  destruction at a unit's scale, which is likely twice too big.

Ported in the client's `game-controller.ts` (`raiseTargets`,
`bodyDeployTargets`, `#raiseTargetRingImage`, `BOARD_EFFECT_SCALE`) and
`render.ts` (`#drawTargetIcons`). The cutdown frame-1 case is ported too
(see "The axe thrower's cut-down bonus"). Not ported: the other frame-1
and frame-4 cases beyond the raise and the deploy onto a body.

**Where the reticle sits, and how it moves** (read 2026-10-12). Every
frame is one sprite, the unit view's `+0x30`. The view builder makes it
from the attack reticle (`0x43e914`) and adds it to the unit's puppet node
(z 1000), at the node's anchor point raised 10 points (`0x52c21c`,
`0x43e92f`). So it's centred 10 points above the unit's position, its tile
centre. The remake's by-eye height (0.55 of a tile above a feet point 0.35
below the centre) happened to give the same 20 units. It's now the binary's
constant (`render.ts` `TARGET_ICON_LIFT_POINTS`).

`FUN_0043f210` also animates the reticle. Neither motion is ported: the
remake's spin, pulse and sizes (`ATTACK_TARGET_RING_SCALE`,
`_SPIN_SPEED`, `BLOCKED_TARGET_*`) are still by eye.

- The blocked frame (2) gets a pulse, a `RepeatForever` of two 0.5s scale
  steps, one of them to 1.1 (`0x52c228`).
- Every other frame gets a `RepeatForever` turn of 90° every 3s
  (`0x52c224`, `0x52c218`).

**TeleportSwap smoke puffs.** Each puff is put 12 points (`0x52c268`)
below the tile's position, as the board gives it for a unit standing there
(vtable `0x38`, `0x430dd2`): the tile centre. The remake had read "the
tile's position" as a by-eye feet point. It now uses the centre
(`render.ts` `#drawSmokePuff`).

### A unit's entrance as it's deployed (confirmed 2026-10-10)

- **Which clip.** The Deploy case of the action visuals (`FUN_0042d720`, jump
  table `0x431360` entry 0 at `0x42d82e`) moves the unit's node onto its tile
  point, plays its `<DeploySound>`, stomps any body there, and then plays
  anim type 6, `Deploy`, at once (`0x42db1b`, through `FUN_00449820`). A
  wraith landing on a body plays type 35, `Birth`, instead, with
  `Effects/WraithSpawn01` (`0x42da06`). A type whose `<DeployCost>` (`+0x180`,
  default 1) is 0 also gets `Civ/TF2/Effects/APSpawn01` (`0x42db2c`).
- **Anim type ids** come from `FUN_00404120`'s name table: Idle 0, IdleActive
  2, IdleFull 3, Select 4, Place 5, Deploy 6, PickedUp 7, Move 8, Attack 9, ...
  Birth 35 (decoded in full there). No shipped puppet declares `Place`.
- **The pop.** `FUN_00449820` switches on the anim type (byte table
  `0x44af28`, handlers `0x44aefc`). Place, Deploy and Birth share
  `0x449a83`, which sets the node's scale to 1.2 (`0x449aa2`, `0x52c288`) and
  runs the clip alongside `CCScaleTo(0.1, 1.0)` (`0x449bc2`, `0x519e90`),
  which is linear, and an eased `CCMoveTo(0.075)` onto the tile point. The
  node scales about its anchor, which sits on the unit's position.

Ported in `client/src/puppet-loader.ts` (the `Deploy` clip),
`game-controller.ts` `#deploy` and `DEPLOY_POP_SCALE`/`DEPLOY_POP_SECONDS`,
and `render.ts` `#drawUnit` (`RenderState.unitScales`).

### What a deploy costs (confirmed 2026-10-25)

- **The type's own `<DeployCost>`.** The parser reads it into
  EntityTypeInfo `+0x180` (`0x48ff58`, tag name at `0x523804`); the
  constructor's default is 1 (`0x48eb02`). The action dispatcher
  `FUN_00444720` returns the action and its price. For a Deploy (2) and a
  CastPower (8) the price is that `+0x180` (`0x4448e8`, `0x44489a`,
  `0x444802`).
- **The settings' Deploy price is never read.** settings.xml's
  `defaultActionCost`s go into a table at `0x5a0960`, indexed by action
  (`FUN_004517a0`: Return 0, Place 1, Deploy 2, Move 3, Attack 4, Heal 5,
  Equip 6, UseItem 7, CastPower 8, AllyAbility 9, Swap 10; the parser
  stores at `0x4a8e68`). Deploy's slot `0x5a0968`, Place's and UseItem's
  are only ever zeroed at start-up (`0x4a885b`). CastPower's slot is set
  as the price first, then replaced by the power's DeployCost once its
  target checks pass (`0x4447e4`).
- **Affordable when AP ≥ the price.** The caller `FUN_00444030` turns
  the action into Return when the player's AP (`+0x18`) is below it
  (`0x4440cc`), and otherwise takes the price off (`0x444180`). So a free
  type can be placed with no AP left, and costs nothing.
- **Picking a tile up** isn't gated on AP: the gate before the target
  highlighter (`FUN_004433d0`, from `0x4439b2`) checks only whose turn it
  is.
- **Two entities are free**: `tf2a-scout` ("gain an AP when deployed")
  and `tf2-RespawnToken` (a power). Every free type's Deploy visuals also
  spawn `Civ/TF2/Effects/APSpawn01` (`0x51d2b4`), a "+AP" (AP_Plus on
  BoneArcMain, the CorpseStompAP01 clip, 1.5s), by the same call as the
  wraith's `WraithSpawn01`: z + 10, at once, after the entrance clip
  (`0x42db2c`-`0x42db71`).

Ported in `client/src/data-loader.ts` (`UnitStats.deployCost`) and
`game-controller.ts` (`#deployCost`, `#canDeploy`, `AP_SPAWN_EFFECT`). A
unit tile can be readied, and placed, when the AP covers its own cost.
A power pays its own DeployCost (`PowerupInfo.deployCost`, 2026-11-12),
which is 1 for every power except the respawn token. Not ported: gear and
buffs still pay settings.xml's Deploy price (1), where the original
charges Equip's (also 1, `0x444979`). The remake still won't let a tile
be picked up without the AP to place it.

### The TF2 respawn token (confirmed 2026-11-12)

`tf2-RespawnToken` is a power: `<DeployCost>0`, `<DeployInfo
victoryUnit="false" dead="" relation="ally">Unit`, `<DeployEffect>`
`Civ/TF2/Effects/FX-Respawn`, and `<CanRevive RespawnRevive=""
hpMultiplier="1.0"/>`. Used by The Fast Lane (515), Game Over, Man!
(522) and Order Matters (528). Read from raw disassembly:

- **The flags.** `<CanRevive>` sets type flag `+0x198` bit 4 and reads
  `hpMultiplier` into `+0x174`. A `RespawnRevive` attribute on it also
  sets `+0x19d` bit 8 (`0x490163`-`0x4901a6`). `<CanRespawn/>` is a
  different flag, `+0x19d` bit 0x10, which lets a knocked-out piece be
  selected. No shipped type has it. The respawn never reads
  `hpMultiplier`.
- **The price and the target.** It's free (see "What a deploy costs")
  and goes on a knocked-out ally that isn't a crystal (see "Where dock
  items can be played").
- **The token leaves first.** The CastPower case takes the power out of
  its own container before anything else (`[ebp-0x34]` slot `0x80`,
  `0x42c18b`), so its dock slot is free from then on.
- **The respawn** (the cast case of `FUN_0042bb40`, `0x42c35e`-`0x42c404`).
  For each unit in the blast, before the KO and damage paths, a power
  with both flags (`0x42c367`, `0x42c37a`) does this. There's no state
  check, so a standing unit would go too. The token's blast is its one
  square, though, and it can only be aimed at a body.
  - A unit of the other side is skipped outright unless the power has
    AOEFriendlyFire (`[AttackInfo+0x54]`), so nothing is hit or stomped.
  - Its record (`FUN_004314e0`) stores in `+0x94` the first piece of gear
    it carries with an `EquipCategory` (`+0x288`) (`FUN_0044f730`). Buffs
    (`<Type>` 2) are skipped.
  - Everything it carries comes off, gear and buffs, each through the
    buff-removal routine (`FUN_0044c930` → `FUN_0044c630`), so a
    ConsumesAllOthers buff takes the rest of its side's with it.
  - Its HP is set to its type's Hitpoints (`FUN_00449180` with type
    `+0x134`). That rounds to 5, and does nothing if the value is above
    the max HP (`FUN_0044dbf0`, now without gear but keeping the bonus at
    `+0x60`) or is already the HP. Its state isn't touched.
  - It moves into its player's dock: the board's slot `0x98`
    (`0x454150`) with the player's rack (`player+0x1c`, found by
    `FUN_0044eab0`). The rack takes it only with a free slot (`+0x60`,
    `+0x40` = `0x452a40`, which scans from slot 0), and its on-add hook
    (`+0xac`, `0x4af4d0`) sets its state to 1, an ordinary tile. With no
    slot free the move fails, and it stays where it lay, stripped, on
    its new HP.
- **What it looks like.** The power's DeploySound, and its DeployEffect on
  the square aimed at, as for any power. The cast visuals then handle a
  record whose state is now 1 (`0x4304e4`). Unless the turn has been
  submitted (Game vfunc `+0x38`, `+0xa84` bit 0, never in a challenge;
  then it's `Death`), all at no delay:
  - the unit's view is moved to its dock slot (the rack's `+0x38`, the
    view's `+0x48`);
  - it plays anim 24, `Revived` (`0x430550`), whose `Game_Revive.mp3` tag
    is at 0 in every shipped clip;
  - `FUN_00431e90` puts the revive's back and front splashes on it;
  - `Civ/TF2/Effects/APSpawn01`, the "+AP" puff, is spawned 10 above it
    (`0x43059f`).

  When the action finishes, `FUN_0042ab20` gives the record's `+0x94`
  gear to `FUN_00440010`. That plays the gear's `UnequipAnim` (`+0x290`)
  unless the unit is in state 9, and resets its equip-category look.
  The only shipped `UnequipAnim` is on the sniper's `snipeBuff` (see "The
  TF2 sniper's crouch"). `FUN_0044c630` puts a buff's type in `+0x94` too,
  as it takes one off.
- **Afterwards** it's a tile like any other, deployed for its own price.
  It's the same entity, so it keeps its bonus max HP and consumed souls.
  The record's after fraction (`FUN_0042d270`) is now its full HP over
  its max, 1.0 without a bonus, so `onUnitHealed` counts a respawn as a
  heal to full.

Ported in `rules/src/combat.ts` (`AreaCastSpec.respawn`, `respawnCast`,
`applyAreaCastResult`), `client/src/data-loader.ts` (`PowerupInfo.respawn`,
`deployCost`) and `game-controller.ts`: `#castPower` puts the unit in the
lowest free slot, `#dockUnits` keeps its identity for the redeploy and
for undo, and the dock tile plays `Revived` with its sound
(`#dockRevivals`). `#dockRespawned` puts the revive's splashes and the
"+AP" on the dock tile (2026-11-12, from the user's picture of the
original): an effect placement's `dock` hangs it from the slot's piece
(`render.ts` `handSlotPoint`) at the dock's tile size, drawn with the
dock's tiles (`#drawDockEffects`), behind or over them by layer. The dock's
tile size is still the by-eye `HAND_TILE_SIZE_FRACTION`, so the effects are
as far off as the tiles. Not ported:

- `onUnitHealed` counting a respawn (the remake's heal check only sees
  units on the board; none of the three boards' heal triggers can reach
  it);
- the remake's chest holds type names only, so a respawned tile swapped
  into it comes back out a fresh unit.

### Puppet scale (confirmed 2026-09-29)

The puppet parser reads `<ScaleX>` and `<ScaleY>` into puppet `+0xf0`/`+0xf4`
(`0x493a2f`-`0x493a8d`). The pose composer multiplies every part's scale
and position by them (`0x499ed6`-`0x499f6a`), before it subtracts the
corner offset, so they size the whole puppet about its origin. Only 15
shipped puppets set them: the wraith's tiers, the small (0.6), medium
(0.8) and barbed (0.8) crystals, and six effects, including the wraith's
consume puff at 2.0. The remake had never applied them. It now does, in
`client/src/puppet-loader.ts` `poseAt()`/`bonePointAt()`/`cornerPointAt()`.

### BoneRoot is just another bone (confirmed 2026-10-10)

The user saw the annihilator's and grenadier's impact explosions drawn too
big. The remake applied a clip's `BoneRoot` key to every part before the
part's own bone (ported from PuppetViewerV3.java). The original doesn't:

- The puppet's update (`FUN_004998b0`) samples each part's own bone only,
  from the current clip and the one it's blending out of (`0x499c85`,
  `0x499cdf`, both through `FUN_004961f0`, which samples one track and clamps
  its scale), and lays the part sprite out from that key and its attachment
  alone (`0x499ecf`-`0x499f78`; colour at `0x49a10d`). Nothing sets the
  puppet node's own transform, and the clip action (`0x497870`, vtable
  `0x523ec0`) only starts clips (`FUN_00499410`). A part on `BoneRoot` uses
  `BoneRoot`'s key; every other part ignores it.
- The data agrees: the authoring tool baked the root into every bone's keys.
  A clip keying `BoneRoot` at scale 2 keys its other bones at 2 (every
  shipped effect with a root of 2, `Annihilator01` among them); the knight's
  `Select01` keys its root at 1.25 and its shadow at 1.25² = 1.563; the spy's
  cloak and the wraith's `Birth01` fade the root and every bone together; and
  `ChestIdleClosed01` keys its root at alpha 0 with the chest itself opaque.

Applying the root on top drew 45 effects (root 2.0 and others) at the wrong
size and the units' `Select` clips at 1.25² of their size, and squared every
root fade. Two by-eye halvings had been compensating: `BOARD_EFFECT_SCALE`
0.5 on power blasts and the wraith's spawn (the inferno's root is 2.0) and
the celebration's half scale (its roots are all 2.0), and projectile puppets
were flattened to one image for the same reason. Fixed in assets'
`attachmentTransformOps` (no root argument), `client/src/puppet-loader.ts`
`poseAt`/`bonePointAt`/`cornerPoint`; the halvings are gone (the spawner,
`FUN_00434ff0`, never scales an effect), so the dragon power's and the TF2
respawn's effects, whose roots aren't scaled, are now twice their old size.

Found, not ported: the original places an attachment at the bone's position
plus its offset rotated by the bone (`0x499f22`-`0x499f78`), without scaling
that offset by the bone's scale; the remake scales it. On the explosions'
bones (scale 2) their fireball puffs sit twice as far from their bones.

### Hit impact effects (confirmed 2026-10-11, ported 2026-12-31)

Found while checking the gunner's big attack (five shots) against the user's
memory of it. The attack visuals (`FUN_0042d720`) call `FUN_004345b0` once
per unit hit, not once per shot, except for an attacker that hit itself
(`0x42efc3`-`0x42efea`):

- **Who:** every record in the attack's reaction loop but the attacker's,
  a raised unit's and a stomped body's that lost no HP. Only the attack
  case calls it, so a power's blast never shows one. A corpse explosion's
  victims get it on top of the witch's own explosion (`0x42ef69`).
- **Ranged:** the flag at `[esp+0x5c]` that also decides whether a shot is
  fired (`0x42e1c2`-`0x42e1ec`), cleared for a raise, a corpse explosion
  and a backstab (`0x42e584`). Its distance runs from the action's own
  copy of the attacker's position (`+0x2c`), which `FUN_0042ace0` takes as
  the action is made (`0x42ad6e`), before a lunge moves him. So a lunge
  counts as ranged, and the chieftain's shows the shared `ImpactRanged`.
- **Delay:** `[esp+0x14]`, the same delay the damage number adds its 0.12s
  to (`0x42f04b`). For a single hit that's the hit plus the shot's travel.
  For several hits it's the last Attack tag without the travel, because
  `0x42ecf2` adds the travel to the first gap instead.
- **Which effect:** the category is `ImpactMagic` for a magic attacker,
  `ImpactRanged` for a ranged hit and `Impact` otherwise, each `+1` when
  the attack is big (enum from the parser `FUN_00487420`: Impact 0,
  ImpactBig 1, ImpactMagic 2, ImpactMagicBig 3, ImpactRanged 4,
  ImpactRangedBig 5). The attacker's type's `<EffectOverride
category=...>` for it wins (list at type `+0x298`, lookup
  `FUN_00490e90`). Otherwise it's the default from `FUN_004874b0`:
  `Effects/FX-Impact01`, `FX-ImpactBig01`, `FX-ImpactMagic01`,
  `FX-ImpactMagicBig01`, `FX-ImpactRanged01` or `FX-ImpactRangedBig01`.
- **Override attributes** (parser `0x490540`): `timeOffset` (`+0x20`, added
  to the delay), `offsetZ` (`+0x24`, default 1), `rotate` (`+0x28`, default
  true) and `damagedOnly` (`+0x29`, default true). The defaults behave as
  damaged-only too.
- **When it's skipped:** when the effect is damaged-only, unless the unit's
  HP went down.
- **Where:** a child of the hit unit's parent, at the unit's z + offsetZ,
  8 points (`0x52c558`) above the unit's position.
- **Rotation:** with `rotate`, every puppet in the group is turned to
  180° - atan2(dy, dx) in degrees (`0x52c530`, `0x52c290`), from the
  attacker to the hit unit, so it faces along the shot.

So the gunner's big attack shows one `FX-ImpactShotgun01` on each unit it
hurts, at its last shot (2.08s), not five. These are on top of a
projectile's own `ImpactEffect` (the annihilator's and grenadier's
explosions).

Ported: `data-loader.ts` `loadImpactEffects`, `hit-reaction.ts`
`impactCategory` and `impactEffectFor`, `game-controller.ts`
`#spawnImpacts`, and the turn in `render.ts` `#effectAngle`. `offsetZ` is
the burst's depth, as below. One thing differs:

- The chieftain's `FX-WhirlwindPull01` is the one burst that isn't
  damaged-only. The remake puts it on every unit he hit or pulled. The
  original also puts it on each teammate whose Bloodrage the attack
  spends: taking the buff off makes a record for the unit
  (`FUN_00478a10`, board slot `+0xdc`; iOS `0xf56dc`), and the loop skips
  only the attacker (`0x42efc3`; iOS `0x1422ec`). The remake leaves those
  out on purpose: a pulling wind over a unit that isn't pulled looks odd.

The same check confirmed the multi-hit reactions (`FUN_0044af60`): its
replays are `FUN_004979a0`, a zero-length `CCActionInterval` that only
starts the clip. So each earlier flinch starts right at its own hit, tag
plus travel, without waiting out the one before. A survivor flinches once
per hit, the last time with its slide and bar. A unit knocked out or
killed plays plain `Damaged` at each earlier hit, then its fall or death at
the last. The remake does exactly this.

### Melee slashes (confirmed and ported 2026-12-31)

The swipe in front of a unit's melee blow: `FUN_00433700`, called from the
attack visuals at `0x42e882` (iOS `0x14ee5c`, from `0x1411f8`). Both builds
do the same.

- **Who:** an attacker whose type has `<ShowMeleeSlashEffect/>` (type-info
  `0x19c` bit 3, `0x42e823`), on an attack that doesn't count as ranged (the
  flag at `[esp+0x5c]`, `0x42e77b`). Fifteen types have it: knight, archer,
  ninja, paladin, grenadier, engineer, voidmonk, impaler, wraith, phantom,
  warrior, chieftain, tf2a-scout, tf2a-demoman and sh-monk. A chieftain's
  lunge counts as ranged, so it has none. A wraith's consume goes through
  the same call and its clip has a hit at 0.7s, so it has one.
- **When:** one at each Attack tag of the attacker's clip
  (`0x42e857`-`0x42e89a`), whatever the blow does.
- **Which:** `Effects/MeleeSlash01` (`0x51d564`), or
  `Effects/MeleeSlashBig01` (`0x51d54c`) for a big attack. Each plays its
  Play clip (`0x1e`), except that every one but the last plays its Ability
  (`0x16`) if it has one (`0x4338dc`-`0x433916`). Only the big one does:
  `MeleeSlashBigMultiHit01`, shorter.
- **Where:** a child of the attacker's node (z 100), at that node's anchor
  point, so on the attacker's position.
- **Facing:** always flipped (setFlipX 1, `0x433838`). The art sweeps left,
  so it goes right from an unflipped unit, and left from a player 1 unit,
  whose own flip cancels it.

Ported: `meleeSlash` in `rules/src/types.ts` and the client's
`data-loader.ts`, and `game-controller.ts` `#spawnSlashes`.

### How deep an effect is drawn (confirmed and ported 2026-12-31)

An effect belongs to a row of the board, as a unit does: one in a nearer row
covers it. A unit's node is at z `10 × (rows − row) + 10` (`FUN_004543f0`),
so a row is 10 apart. Most effects go on the same board node (`[0x59edbc]`)
through `FUN_00434ff0`, which takes their z in `eax`. At the same z, the one
added later is on top. Against the z of the unit they belong to:

- **0, over their own unit only:** `GearUpgrade01` (`0x42fe57`). So are the
  children of a unit's node: the effects its clip's tags spawn (`0x4997e2`)
  and the melee slash.
- **+1:** a stomp's burst (`0x42d9ac`, `0x42df5e`, `0x42ed5e`, `0x4304cd`)
  and the front splash of a revive (`0x4321c1`). Its back one is -1
  (`0x432065`).
- **+ `offsetZ`:** a hit's burst (`0x434748`): 1, or the witch's -10.
- **+10, level with the next row's units and over them:** `WraithSpawn01`
  (`0x42dad7`), `APSpawn01` (`0x42db69`, the dock's `0x43058f`), the witch's
  corpse explosion (`0x42efab`), `Teleport01` (`0x4318d1`, `0x431930`),
  `CrystalDestruction01` (`0x4329ef`) and `SpikeDamage01` (`0x42f121`, not
  ported).
- **Over every unit:** a power's cast, in a holder at z 1000 (`0x430854`),
  the typhoon (500), and a shot with its launch effect, at the highest unit
  z + 1000 (`0x432cab`, `0x4333ca`). The shot's `ImpactEffect` is 10 above
  the shot (`0x43334b`).

Ported: `CastEffectDraw.z` in `render.ts`, with `ROW_Z` and `OVER_UNITS`,
and the depth each caller in `game-controller.ts` hands
`#loadAndPushCastEffect`. The heal crosses aren't in this: they're still
over every unit, where the original has them at +1.

### The AoE builder and the gunner's shotgun (confirmed 2026-10-11)

The user found challenge026 (Shotgun Fun) unwinnable. An attack's blast
comes from `FUN_00445cd0(out, attacker, targetIndex, flag)`:

- **Centre:** the target, or the attacker for a whirlwind (`+0x75`).
- **Radius:** the type's `AOERadius` (`+0x150`), then zeroed in four cases:
  - `AOEOnlyAtRange` (AttackInfo `+0x50`) and the target within one square
    of the attacker, Manhattan (`0x445d9c`, `0x445dde`). That's the gunner,
    grenadier, TF2 demoman and heavy.
  - `corpseExplosion` (`+0x5c`, the witch's 0.5) and a target that isn't a
    body, or no `corpseExplosion` and a target that is
    (`0x445de7`-`0x445e24`): only a corpse explosion blasts from a body.
  - the target wearing a `terminateAOE` buff (`FUN_0044bb70(.., 7)`).
  - `RepeatedAOEBonus` (`+0xa8`) adds to it under the flag; no shipped unit
    sets it.
- **Gather:** the board gathers the area (vtable `+0x68`, with
  `AOEUsesGridDistance` `+0x52`), and the target is swapped to the front.
- **`AOEReplaceWithBlockers`** (`+0x51`, gunner and TF2 heavy,
  `0x445edb`): every entry not on the attacker's side is put to the blocker
  query `FUN_0044f440`. One it finds blocked is dropped, and the blocker is
  added at the end when it's exactly one square (Chebyshev, `FUN_0044e6e0`
  flag 0) from the target and not in the list already. The loop rereads the
  list's size, so an added blocker is checked in turn.
  - `FUN_0044f440` walks its box a row at a time and moves on to the next
    row at a row's first blocker, so it returns the first blocker of the
    last row that has one (`0x44f5cb`).
  - In a radius-1 square every enemy next to the target is in the blast
    already, so for the gunner and heavy it only ever drops units: an enemy
    behind another is spared.
- **Conservation:** the AttackInfo constructor (`FUN_0048dba0`) sets
  `AOEDamageConservation` to 1.0. The gunner, heavy and witch leave it out,
  and the remake's loader had used 0, so the gunner's splash did nothing.

On challenge026 the gunner at 2,2 shooting the cleric at 4,2 hits it and
the wizard at 4,1 for 200, sparing the archer at 5,2 behind the cleric.
Walked round to 5,1, the same shot catches all three. The full search now
finds 16 winning orders, every one of them through 5,1.

Ported in `rules/src/combat.ts` `blastNeighbours`, `queries.ts`
`blockerOf` and `client/src/data-loader.ts`. Not ported: `terminateAOE`
(the buff loader drops that effect), `RepeatedAOEBonus`. The corpse
explosion and the whirlwind centre are ported too (see "The witch's corpse
explosion" and "The chieftain's spin").

### Where a unit's auras hang (confirmed 2026-10-11)

The user saw the paladin's ring too big and in the wrong spot. Every
settings.xml `<Aura>` gets a slot on each unit view: `FUN_0043eed0` loops
the aura table and builds each with `FUN_0043d5a0`, which:

- **Picks the art:** `<UpgradedEffect>` for a type whose PremiumBonus
  (`+0x15c`) is over 1 (when the row has one), else `<Effect>`.
- **Adds it to the unit's puppet node** at the row's ZOrder
  (`addChild`, `0x43d7bc`), hidden.
- **Places it** at (contentWidth × anchorX, OffsetY) of that node
  (`0x43d7d1`-`0x43d81a`): on the bottom edge of the unit's box, straight
  under its position. OffsetY is a plain `strtod` (`FUN_00427420`), so it's
  in points, two puppet units each.
- **Gives it no anchor of its own:** the puppet constructor (`FUN_0049a710`,
  `FUN_00498a80`) never sets one, so the node keeps (0, 0), and the art
  stands its own -CornerOffset from that point. As the unit node's child,
  it turns with the unit.

So an aura's art origin is (-CornerOffsetX, anchorY × SizeY - 2 × OffsetY +
CornerOffsetY) from the tile's centre, +y down, x mirrored facing left. The
crystal debuff follows the same rule with OffsetY 0. The remake had hung
every aura off the unit's art origin, lifted by a by-eye 15 (and the premium
rings dropped by a by-eye 20). That put the paladin's ring 30 px too high,
around her knees instead of at her feet. Under the original's rule the KO
ring and crystal debuff don't move:

| Aura                     | Change      |
| ------------------------ | ----------- |
| Premium-square rings     | 5 lower     |
| Weaken / Power / Shields | 12–15 lower |
| Beer                     | 72 higher   |
| Shaolin debuffs          | 115 lower   |

Ported in `client/src/puppet-loader.ts` (`auraOffset`), `game-controller.ts`
(`#auraOffset`, `AuraDraw.at`) and `render.ts`. A unit whose art didn't load
now shows no auras.

Found, not ported: **key tint.** The anim parser reads `tintRed/Green/Blue`
(`0x49c99e`-`0x49c9f4`, /255, default 0). The pose composer adds them to the
puppet's colour (black by default, `0x519e34`) and hands the result to
`setTintColor` on each part sprite (vtable `+0x11c`, `0x49a2a2`), a method
that only this build's libcocos2d has. `CCSprite::draw` (`0x10047da0`) then
draws the sprite a second time additively (`glBlendFunc(GL_ONE, GL_ONE)`,
`GL_COMBINE` modulating the texture's alpha by tint × opacity), so a tint
lights the part up in that colour. PaladinAura01 keys a gold tint (132, 123, 66) at rest, fading to black as the ring swells 4× over its last two
seconds. 362 clips key a tint, among them every unit's Damaged, KO and
Revived. The remake draws none of it, so its Defiance ring is a pale cream
glow rather than a gold one.

### The paladin's aura (confirmed 2026-10-11)

The paladin's entity carries its own `<BuffInfo Range="1">`: aura `Defiance`,
Defense +5 and Resist +5 (absolute), Power ×1.05. The Power, Defense and
Resist getters apply the unit's own buffs, then call `FUN_00447b90`. It walks
every unit in the game, and a unit's type BuffInfo (`+0x1fc`) counts when:

- the unit is not the one being asked about, so she never buffs herself;
- it's on the same player's side;
- it isn't knocked out or dead (states 9 and 10);
- its distance is within the BuffInfo's `+0x1c`, `Range` (0 when left out,
  `0x48fb43`). The distance is `FUN_0044e6e0` with flag 0, the larger of
  |dx| and |dy|, so diagonals count as 1 (flag 1 is the sum).

Each one that counts applies its effects through `0x48ce00` with a 1.0
multiplier, truncated after each. No RoleBonus, and two paladins stack. So
an ally beside her gets +5 Defense, +5 Resist and 5% more Power (330 → 346,
shown as 345); an ally with 50 Power gets 52.5, truncated to 52, so still 50.

The unit view shows the type's own aura under it while it isn't knocked out
(`0x43ec97`): `Defiance` in settings.xml is `Civ/Dwarf/Effects/PaladinAura01`,
ZOrder -10, under the paladin herself, not on the allies she buffs.

The only other unit with a type BuffInfo is the TF2 spy
(`untargettableAtRangeIfAlive`, no `Range`, no aura), which reaches nobody.

Ported in `rules/src/buffs.ts` `effectiveStat()` (`stats.aura`),
`client/src/data-loader.ts` (`parseUnitAura`) and `game-controller.ts` (the
ring, and loading its art).

### The witch's corpse explosion (confirmed 2026-10-12)

The witch's ShortHelp says "Explodes fallen heroes at range to damage
nearby enemies". `<AttackInfo corpseExplosion="0.5"/>` is AttackInfo
`+0x5c`, a float. Read from raw disassembly:

- **Targets.** The targeting check `FUN_00444aa0` lets a body through for
  three kinds of attacker: a raiser (`0x444b6c`), a SoulLeech unit
  (`0x444b97`), and one with `+0x5c` above 0 (`0x444ba5`). They then share
  the same path: either side's body, not a crystal's (`0x444c2e`), in
  range and in sight.
- **The ring** (`FUN_0044b530` at `0x44b62e`): frame 1, the yellow ring,
  on a body.
- **The body** is stomped like any body an attack is aimed at
  (`0x4465ce`-`0x4465fa`, `FUN_0044f810`). Other bodies in the blast are
  skipped.
- **The blast** is centred on the body, `AOERadius` 1 (a full square),
  the witch's enemies only, at full strength (`AOEDamageConservation`
  1.0). Its Power is set at `0x4463f8`-`0x446467` when the aimed-at unit
  is knocked out: `trunc(P × corpseExplosion × float32(body's max HP ÷
its type's Hitpoints))`, with P the witch's effective Power. So her 200
  is 100 off an ordinary body, and more off one whose max HP had grown (a
  wraith's). Resist then mitigates it as usual.
- **The clip.** `FUN_00435f70` (`0x42e0c0`) is true when the attacker has
  `+0x5c` and a record went from state 9 to 10 (a body gone). At
  `0x42e45c` that takes the raise's branch: Ability (22), and the ranged
  flag cleared, so no shot. The big-attack flag stays, and the banner
  (`0x42f2fb`) only stops for a raise, so a big corpse explosion still
  names itself ("Toil and Trouble") and big-flinches its victims. The
  witch's `Ability01`: 1.46s, `Orc_Witch_Corpse.mp3` at 0, a bone-less
  `FX-WitchAbility01` at 0.708s, the hit at 1.16s.
- **The burst** (`0x42ef69`): in the reaction loop, for every record but
  the stomped body's (`0x42ed00` skips that one, a missing view at
  `0x42e9aa` skips others), the plain spawner `FUN_00434ff0` puts
  `Civ/Orcs/Effects/WitchCorpseExplosion01` (`WitchCorpseExplosionBig01`
  for a big attack, `0x42efa5`) at the body's node (the action's target,
  `[action+0x44]`, `0x42dffa`). It goes 10 above the body's z-order, at
  that record's delay. That's one burst for the witch's own record and one
  for each unit the blast hit, stacked on the body. Both puppets are 1.17s
  Plays with CornerOffsetY 40 and no sound.

Ported in `rules/src/queries.ts` (`computeAttackTargets`) and
`rules/src/combat.ts` (`resolveAttack`'s Power, `blastNeighbours`' gate),
and `client/src/game-controller.ts` (`render()`'s `secondRing`; `#attack`'s
`exploding`, the bursts, and the preload in `#preloadEffects`).

### The chieftain's lunge (confirmed 2026-10-13)

The chieftain's ShortHelp: "AOE fighter who can pull surrounding enemies
close, or charge out to distant enemies"; his big attack's alternate name
is "Charging Slash". The charge is `<AttackInfo Intercept="4"/>`. The
parser (`FUN_0048dd80`) stores `knockback` at AttackInfo `+0x14`,
`MagnetRange` `+0x18`, `Intercept` `+0x1c`, `pierceMultiplier` `+0x20`,
`ignoresBlockers` `+0x24`, `piercesPast` `+0x25`, `usesSpotter` `+0x26`
and a spotter's target range `+0x28`. Only the chieftain has an Intercept.
Read from raw disassembly:

- **Targets** (`FUN_00444aa0`). A target beyond the attacker's max range
  (`FUN_0044dff0`, `0x444e1d`) is still taken if `FUN_00445a70` allows a
  lunge (`0x444e94`). That needs:
  - the target in the attacker's **row**;
  - Manhattan distance above max range and at most `+0x1c`;
  - the square beside the target on the attacker's side
    (`target x ∓ 1`) holding no standing unit (`FUN_0044e5f0`). A standing
    unit there is reported as a blocker.

  Nothing in between is checked here. The usual blocker check still runs
  after (`0x44505e`, on because settings.xml has
  `<rangedAttackBlockingVersion2/>`; `restrictedTargeting` and
  `rangedAttackBlocking`, `0x5a09e4`/`e5`, are off). So an enemy in the
  way blocks a lunge and an ally doesn't. The other out-of-range reach,
  `FUN_00445ba0`, is the TF2 spotter's (`+0x28`).

- **The ring** (`FUN_0044b530`, `0x44b5bd`): frame 4, the gold ability
  reticle, for a target beyond max range and within `+0x1c`. It's checked
  before any other ring.
- **The lunge** (`FUN_004460d0` at `0x4461e7`): with Intercept, a target
  beyond max range and in his row, `FUN_00448960` moves him to the square
  beside it. A body there is stomped first (`FUN_0044f810`), then
  `FUN_00448870` moves him and records where he started. Everything after
  works from the new square: his effective Power (`0x4463f3`, so a Power
  square he lands on counts), the melee check (`0x44623b`), and the pull's
  origin. The landing stomp isn't counted as a soul (that's `0x446611`,
  only for an aimed-at body).
- **Only the target is hit** (corrected 2026-10-13; the user saw it in the
  original). After the chain check, the resolver tests the lunged flag
  (`[ebp-0xbe]`, `0x446369`). When it's set, it clears the hit list and
  puts the target in it alone (`0x446372`-`0x446385`), skipping the AoE
  builder `FUN_00445cd0`. So a lunge never splashes, while the same
  chieftain striking a unit in reach does. The same flag skips his pull
  after a lunge (`0x44758b`, see the spin below).
- **The clip** (`FUN_0042d720` at `0x42e49b`): an Intercept attacker whose
  record shows he moved plays anim type 50, `AttackMove` (`0x40457d`), big
  attack or not. A big lunge's banner uses `AltPowerAttackDisplayName`.
  The reaction player (`FUN_00449820`, the attack case `0x44a019`) runs
  `CCEaseSineIn(CCMoveTo(t, landing square))` on him. For `AttackMove`,
  `t` is the clip's first Attack tag (`0x44a0e4`); otherwise it's an int
  × 0.15. The chieftain's `AttackMove01` is 0.77s: `ORC_Chieftain_Dash.mp3`
  at 0.1s, `ORC_Cheiftain_CloseAttack.mp3` at 0.45s, the hit at 0.5s. So
  he slides for half a second, slow at first, and arrives as the blow
  lands.
- **What he knocks back** (`FUN_00431590`): a knockback from an attacker
  with a MagnetRange takes 1s (`fld1`, `0x43160f`) when his attack is a big
  one, else 0.3s. `FUN_00435c60` asks the clip chooser `FUN_004492a0`
  which clip his attack (anim type 9) plays, and checks for AttackBig (10)
  or AttackBigMelee (39): the chooser's big-attack test, the one rules'
  `isBigAttack` ports. A lunge doesn't come into it. So a big spin draws
  its enemies in over a second. Ported in `hit-reaction.ts`
  `shoveSeconds`.

On "Clear a Path" (challenge042) the chieftain on 2,0 lunges at the
weakened knight on 4,0, landing on 3,0, for 160.

Ported in `rules/src/queries.ts` (`lungeLanding()`, `computeAttackTargets`)
and `rules/src/combat.ts` (`resolveAttack`'s `striker`/`view`,
`AttackResult.lunge`, the `lunge` event, `applyAttackResult`), and the
client: `puppet-loader.ts` (`AttackMove`), `hit-reaction.ts`
(`lungeProgress`), `render.ts` (`lungeTargets`), and `game-controller.ts`
(`#attack`, `#currentAnim`).

### The chieftain's spin (confirmed 2026-10-13)

The user saw the original's chieftain hurt only the eight squares around
him, and draw enemies in toward him. His `<AttackInfo>` has `aoeRadius="1"`,
`whirlwind` (`+0x75`), `AOEDamageConservation="0.66667"` (`+0x4c`),
`knockback="-1"` (`+0x14`) and `MagnetRange="2"` (`+0x18`). Read from raw
disassembly:

- **The blast is centred on him** (`FUN_00445cd0` at `0x445d24`): with the
  whirlwind flag, the AoE builder gathers around the attacker's square, not
  the target's. With radius 1 that's the eight squares around him, so
  nobody two squares off is hit.
- **The damage share** (`FUN_0044e760`): the aimed-at unit takes 1.0. With
  the whirlwind flag (`0x44e795`) every other unit takes the flat
  conservation (`+0x4c`, two-thirds), however far it stands. Without it the
  share falls off with distance.
- **His blow shoves nobody itself** (`0x44738c`). Each hit's knockback
  call (`FUN_00450a60`, then `FUN_00450b20`) gets a flag set when the
  attacker's MagnetRange is above 0. With it set, only AutoKnockback types
  (`0x19d` bit 2, a TF2 unit) are moved.
- **Then the pull** (`FUN_0044fd00`, called at `0x447596` after every hit
  has landed). It's skipped when he lunged (`[ebp-0xbe]`, `0x44758b`).
  - It gathers the enemies within MagnetRange of him through board vtable
    `0x68`, using the `+0x52` grid-distance flag, as the AoE builder does.
    The gather order is y ascending, then x.
  - It moves each one by his knockback, one at a time. A negative knockback
    is toward him and a positive one away, on each axis by the sign of the
    offset, so diagonals move diagonally.
  - A unit stops at the board's edge or at another unit, including one an
    earlier pull just moved. A KO'd body blocks like a standing unit
    (corrected 2026-12-24; see "What a push may enter").
  - Crystals (NotKnockbackable) never move, and a unit his hits killed
    outright is skipped.
- **The clip** (`FUN_0042d720` at `0x42e4c1`-`0x42e516`). It counts the
  other side's records that took damage (`0x42e10f`) and that moved
  (`0x42e128`).
  - With the whirlwind flag and more than one hurt, he plays `AbilityBig`
    (anim id `0x31`) for a big attack. Otherwise he plays `Ability` for
    fewer than four hurt, or `Ability2` (`0x30`) for four or more.
  - Otherwise, with a MagnetRange and anyone moved, it's `AbilityBig` if
    big, else `Ability`.
  - Otherwise it's his usual melee clip.
- **His clips**:
  - `AtkWhirlwind01` (1.42s): the hit at 0.70s, the Ability tag at 0.6s,
    `FX-Whirlwind01`/`02` at 0.45s, `ORC_Cheiftain_Whirlwind.mp3` and
    `Orc_Cheiftain_Whirlwind_2.mp3`.
  - `AtkWhirlwind03` (2.0s): hits at 0.70, 0.90 and 1.10s,
    `FX-WhirlwindAbilityBig01` at 0s and `FX-Whirlwind03` at 0.45s.

  The pulled units react at the clip's Ability tag, sliding over 0.3s with
  a `Damaged` flinch.

Ported in `rules/src/combat.ts` (`blastNeighbours`' centre, `resolveHits`'
knockback off for a MagnetRange attacker, `magnetPull()`,
`AttackResult.pulled`, the `knockback` events, `applyAttackResult`), the
loader's `whirlwind`, and the client: `puppet-loader.ts` (`Ability2`,
`AbilityBig`), and `game-controller.ts` (`#attack`'s clip choice and its
effects, `#preloadEffects`).

### The Barbed Crystal's charge (confirmed 2026-10-13)

The Barbed Crystal (`SpikyMediumCrystal`, in challenge040 and the orc
board in `gameboards.xml`) has `<MaxCharge>1</MaxCharge>` and
`<AttackInfo ChargeCost="1"/>`. The game's own help text is "You can attack
once per turn with this crystal". Its puppet shows its thorns and bright
vines only under the `Charge` category: each part's default is the gray
vine or nothing. Read from raw disassembly:

- **Where it lives.** MaxCharge is EntityTypeInfo `+0x17c`, default 0
  (`0x48eaf6`). ChargeCost is AttackInfo `+0xa0`, default 0 (constructor
  `FUN_0048dba0`, `0x48dcbd`). A unit's charges are entity `+0x54`, set to
  MaxCharge when it's made (`FUN_00443300`, `0x443365`).
- **Attacking.** The targeting check `FUN_00444aa0` refuses every target
  while ChargeCost is more than the unit's charges (`0x444af4`). The
  resolver `FUN_004460d0` bails on the same test and otherwise subtracts
  the cost (`0x4461c5`-`0x4461e4`), before anything else happens. A unit
  with no ChargeCost never needs a charge. The TF2 dispenser has
  `ChargeCost="1"` but no MaxCharge, so it can never attack.
- **Growing back.** `FUN_0045a700` sets every entity of player `+0x28` that
  is on the board and not in state 9 or 10 (KO'd, gone) back to its type's
  MaxCharge (`0x45a743`). Its only caller is `FUN_0045a030`, the routine
  that ends a turn. Its only caller is `0x47dc90`, the callback behind the
  Submit confirmation ("You have unspent action points!",
  `Game_Submit_Round.mp3` / `Game_Cancel_Submission.mp3`). That routine also
  ages that player's own bodies against `knockoutDeathThreshold`
  (`FUN_0045a160`) and deals that player's tiles (`FUN_004592c0`). So a
  crystal's thorns come back as its own side's turn ends. A challenge
  hides Submit, so within one there's no regrowth.
- **The look.** `FUN_0043f740(n)` turns the puppet's `Charge` category on
  for `n > 0` and off otherwise. The category is looked up by name
  (`0x51ed4c`, cached at `0x5a3200`). It has three callers:
  - the unit view builder (`0x43ea21`), from the entity's charges;
  - the undo snap (`0x42b643`);
  - the Attack case of the action visuals (`0x42edd1`), called at once with
    no delay, from the charges the attacker's record saved after the action
    (`+0x9c`, filled from `+0x54` at `0x42d6c4`).

  The refill itself doesn't call it. The view only picks the new charge up
  when it's next built, which in the original is the next time the game is
  opened. So as the throw starts, the crystal loses `Charge`. Its `Atk01`
  clip's thirteen time-0 OverrideAttachment tags put the bright vines and
  thorns back on for the clip, and they're gone when the clip ends.

Ported in `rules/src` (`UnitStats.maxCharge`, `AttackSpec.chargeCost`,
`Unit.charge` from `createUnit`, `computeAttackTargets`' check,
`applyAttackResult`'s spend, `moves.ts` `refillCharges` at a turn's end),
the loader, and `game-controller.ts` (`#poseCategories`' `Charge`,
`endTurn`'s refill). The `charge` dock item ("Charge Up": `<Effect
type="heal" target="Charge">`) isn't in any shipped deck and isn't ported.

### Bloodrage (confirmed 2026-10-14)

The orcs' team bonus. Its help text: "After a Tribe unit is stomped, the
next attack by any single Tribe unit is increased by 50%. This consumes the
bonus." Every Tribe unit but the crystals has `<Bloodrage>` (type
`+0x19c & 0x10`). `bloodrageBuff` is Power ×1.5 with `ConsumeType
PowerUsingAction` and `<ConsumesAllOthers/>`. Read from raw disassembly:

- **Who gets it** (the stomp routine `FUN_0044f810`, `0x44f953`-`0x44fb84`).
  It needs a stomper. Every caller passes one: the actor of a Deploy or
  Move, the attacker for an attack on a body, a phantom dying, or a lunge's
  landing. The stomper must be on the **other** side from the body
  (`0x44f99e`), so stomping your own side's fallen sets nothing off. A body
  in its player's crystal list sets nothing off either (`0x44f97a`). Then
  every board entity on the body's side whose type has Bloodrage, standing
  (not state 9 or 10) and not a crystal (`FUN_0044eae0`) gets a new
  instance. The instance's source (`+0x58`) is the body. Nothing checks for
  one already there, so they stack.
- **Which buff.** It's `bloodrageBuff`, looked up by name (`0x51f214`).
  When the body's type has `<TriggersStrongerBloodrage/>` (`+0x19d & 1`,
  `0x49011f`) it's `bloodrageStrongBuff` instead, but no shipped entity has
  that tag. Before attaching, a buff with BuffInfo `+0x20` (OnePerCaster)
  first has every instance on the board removed (board vtable `+0xdc`).
  Neither bloodrage buff sets it.
- **BuffInfo flags** (parser at `0x48cd31`-`0x48cdab`): `+0x20`
  OnePerCaster, `+0x21` OnePerCasterPerUnit, `+0x22` DiesWithCaster,
  `+0x23` ConsumesAllOthers, `+0x24` UpgradesPuppet.
- **Using it up.** The buff-removal routine (`0x44c630`-`0x44c7a4`) checks
  each buff it takes off. If the buff's type has ConsumesAllOthers and it
  belongs to the player whose turn it is, it calls board vtable
  `+0xdc(type, -1, player)`, which removes every other instance of that
  type the player has. So the first Tribe unit to attack with it spends
  every Tribe unit's Bloodrage.
- **It never wears off by itself.** No routine times it out. These are
  the only things that remove a buff:
  - **Turn end** (`FUN_00478d40`, then `FUN_0044c870(player)`) removes only
    ConsumeType 10 (EndOfTurn) on that player's buffs and 11
    (EndOfEnemyTurn) on the other side's. Bloodrage is 4,
    PowerUsingAction.
  - **Moves** burn 12 (Move), 7 and 9 (`0x44ea69`-`0x44ea85`).
  - **Ally abilities** call the consume routine with (0, 0)
    (`0x44884b`).
  - **A knockout** (`0x449059`, board vtable `0x5211d4` `+0xe0` =
    `FUN_00478bb0`) only removes buffs with DiesWithCaster that the fallen
    unit put on others (`FUN_0044c7b0(board, -1, unit, 1)`, which checks
    BuffInfo `+0x22`). The unit keeps its own buffs while down, and after
    a revive. Bloodrage's source is the stomped body, but it has no
    DiesWithCaster, so the body going doesn't take it.
- **What does remove it:**
  - **Spending it.** `FUN_0044e890(a, b)` burns PowerUsingAction only with
    `a` set. The attack resolver sets that flag only once a hit's damage is
    worked out (`[ebp-0x144]`, `0x446f0e`), so an attack that hits no unit
    doesn't spend it. A heal sets it per unit (`[ebp-0x4c]` = amount ≠ 0,
    `0x4483e4`), each overwriting the last, so it spends when the last unit
    it handled got something. Then ConsumesAllOthers takes the rest of the side's, as
    above.
  - **An enemy Taoist's hit** (`<AttackInfo ClearEnemyBuffs="">`,
    AttackInfo `+0xb0`). If a barrier didn't stop it (`0x4469ea`),
    `FUN_0044c980` removes every buff of kind 2 (`<Type>buff</Type>`, not
    gear) on the target whose source is on the target's own side, or,
    with no source, which belongs to that side (`FUN_0044ca20`). That
    includes Bloodrage. It also sets before-flag bit 3, which is what
    spawns `Civ/Shaolin/Effects/Cleanse`. This is the Taoist's turn, so
    ConsumesAllOthers doesn't fire and only the hit unit loses it.
  - **The carrier leaving the board for good.**
- **The look.** Each Tribe unit's `<Puppet>` nests an `<Upgrade>`
  BloodRage puppet, with the same clips and an enraged face. The puppet
  level (`FUN_0044f650`) gets +1 while the unit carries `bloodrageBuff`
  (`FUN_0044fe60`); `FUN_00434af0(view, level)` shows upgrade `level - 1`.
- **Records.** Every unit an action touches gets a record. A Bloodrage
  teammate's is made in the stomp routine (`0x44fa33`), before its buff
  goes on. Two snapshots fill it. Before (`0x42a27c`-`0x42a2b9`):
  `+0x60` souls, `+0x6c` flags with bit 0 meaning it carries Bloodrage,
  and `+0xac` level. After (`0x42d68d`-`0x42d6c7`): `+0x64`, `+0x80` bit 0
  and `+0xb0`.
- **GainBloodRage.** `FUN_00435280(record, delay)` plays anim `0x2f`,
  GainBloodRage, on a unit whose flags went from not carrying to carrying
  (`0x43530e`-`0x43534f`). The action visuals call it for each record at
  that record's delay (it also spawns `Civ/Shaolin/Effects/Cleanse` for
  before-bit 3):
  - Deploy: 0 (`0x42d953`).
  - Move: the walk, trunc(distance) × 0.3 (`0x42dd78`, `0x42df09`), the
    same delay as the stomp.
  - Attack: the record's hit delay (`0x42edad`), the same as the body's
    stomp.

  Every unit's `GainBloodRage01` (1.25s; the axe thrower's 1.42s) spawns
  `Civ/Orcs/Effects/FX-GainBloodRage` with no bone, and plays `ORC_Rage`.

- **The swap.** When an action finishes (its actor's "done" call,
  `FUN_0042a920`, sets state 6), `FUN_0042ab20` checks every record. Where
  `+0xac` differs from `+0xb0`, it puts the unit back to Idle (or
  KnockedOutIdle) with a 0.15s blend (`FUN_00499410`) and swaps in the
  puppet for the new level. Read literally, that cuts a GainBloodRage still
  playing. A Move finishes 0.085s after its walk ends (the reaction
  player's Move case, `0x449c9d`: an eased 0.075s step, the walk at 0.3s a
  tile with a ±5° wobble, a 0.01s turn back, the prologue's
  `CCDelayTime`), and a Deploy about 0.575s in (`0x449a83`). So the clip
  would barely show.
  - **The remake plays GainBloodRage through instead** (the user's call,
    2026-10-14, after seeing it cut short), keeping the old look until the
    clip ends. The art backs that: each normal Tribe puppet's
    GainBloodRage turns its own face to the Enrage pictures with
    OverrideAttachment tags at 0.25s (the warrior's `EyesEnrage` and
    `HeadEnrage`), so playing it through on the old puppet hands over
    seamlessly to the BloodRage one.
  - **Enraged and felled by the same hit** (traced 2026-11-11, from
    challenge511 "Congregate, Detonate", where the witch's blast fells the
    body's teammates beside it). Stomping the body enrages them while
    they still stand, and the blast then knocks them out. The attack's
    reaction loop handles each record in this order: GainBloodRage
    (`FUN_00435280`, `0x42edad`), which checks nothing about state, and
    then the hit reaction at the same delay (`0x42ef64`, anim `0x13` for
    a unit that went from standing to state 9, `0x42ede0`-`0x42edeb`).
    Each one is a `CCSequence` of the delay and a puppet-anim action
    (vtable `0x523ec0`, built by `FUN_00497870`, whose start at
    `0x497b70` calls `FUN_00499410`). Both start on the same tick, so the
    fall replaces GainBloodRage. The look swaps only at the action's
    finish, in `FUN_0042ab20` (the only other caller of `FUN_00434af0` in
    an action's visuals is the wraith's Consume, `0x42e3dd`), which puts
    a state-9 record to KnockedOutIdle (anim `0x14`, `0x42abc6`) with a
    0.15s blend. The BloodRage puppets' falls have their own faces (the
    warrior's KO01 shows `EyesEnrageDead`). On challenge511 the witch's
    action finishes 0.32s into the warrior's 0.67s fall, so the original
    cuts the fall there.
    - **The remake plays the fall** (`#showBloodrage` skips GainBloodRage
      for a unit that's knocked out) and swaps the look at the action's
      finish, as the original does, but lets the fall play on through the
      swap rather than cutting it, as with GainBloodRage above.
    - **The replaced GainBloodRage fires none of its tags**, so there's
      no `FX-GainBloodRage` burst and no `ORC_Rage` (confirmed
      2026-11-11, as the user remembered it). Three reasons:
      - **Both clips start on the same tick and the same node.** The
        default case of `FUN_00449820` (`0x44ae52`, taken by anim `0x2f`)
        runs `CCSequence(CCDelayTime(delay), anim action)` on the view's
        node. The KO case (`0x44a6b8`, anims `0x13`/`0x14`) runs
        `CCSequence(CCDelayTime(delay), CCSpawn(slide, fall),
KnockedOutIdle)` (`0x44a775`-`0x44a790`) on the same node, with
        the same delay.
      - **Starting a clip fires nothing.** The anim action's per-frame
        update (vtable `0x523ec0` slot 3, `0x45c810`) is an empty
        `ret 4`. Its start (`0x497b70`) calls `FUN_00499410`, which sets
        the clip's time to 0 and updates the instance by 0 (`0x4994fb`,
        vtable `0x523f5c` +0xc, `FUN_004998b0`). That update runs the tags
        between the old and new time (`FUN_00499510`, `0x499a53`). Its
        collector `FUN_00498650` keeps a tag only when
        `from ≤ time < to` (`0x498694`-`0x4986c2`: a tag at `to` is
        skipped), so from 0 to 0 runs none.
      - **Tags come only from the current clip** (`+0x110`/`+0x114`). A
        clip's Time 0 tags run on the instance's next real update, and
        by then the fall has replaced GainBloodRage. The blend keeps the
        old clip only for its pose (`+0x11c`).

      The remake fires neither, and the felled-rager test checks there's
      no burst.

    - **Found, not fixed:** read the same way, the loop also puts a hit
      unit's flinch (its Damaged reaction, through the same `0x42ef64`
      call) over GainBloodRage for a teammate the blast hurts but doesn't
      fell. The remake still plays GainBloodRage there.
  - **Calming has no clip of its own.** No Tribe puppet has one (the
    game's anim-name list ends at `Idle2`, with GainBloodRage the only
    rage clip), and `bloodrageBuff` has no `<UnequipAnim>` (`+0x290`, which
    `FUN_00440010` would play at the action's finish). A calmed unit just
    goes back to its normal puppet as the action finishes: an attack's or
    a heal's `#actionEndsMs` (for a heal, its lead-in + Ability clip +
    `ABILITY_FOLLOW_THROUGH_SECONDS`).
- **The stomp burst.** `FUN_00434d60` uses
  `Civ/Orcs/Effects/CorpseStompBR01` when the body's owner's civ (player
  `+0x10`) is the one named `orcs` (`0x51d698`, `0x434e7b`-`0x434ea5`).
  Otherwise it uses `Effects/CorpseStomp01`, after the TF2 APForStomp case.
- **Open question.** Read the same way, the snap would also cut the
  wraith's Ability flourish after a Consume that climbed a tier: the
  attack's done call follows the Consume clip by about 0.02s. The remake
  plays the flourish in full, and now GainBloodRage too.

Ported in `rules/src`: `BuffSpec.consumesAllOthers`, `UnitStats.bloodrage`,
`stomp.ts` (`bloodrageFor`, and `stompUnder` for moves and deploys),
`resolveAttack` (an attack's stomp sets it off, and `consumedAlongside`
handles ConsumesAllOthers), and `applyMove`. Also the loader. In
`game-controller.ts`:

- `#puppetLevel` and `#unitPuppet`, plus loading the upgrade puppets for
  `<Bloodrage>` types;
- `#showBloodrage`, called from `#move`, `#deploy`, `#attack` and
  `#heal`;
- `playsUnanchoredEffects` for GainBloodRage's burst, and `#stomp`'s
  `ORC_STOMP_EFFECT`. The other side's civ comes from its units, as the
  player's does (`inferCiv`).

Spending (ported 2026-10-14): `combat.ts` `powerActionBuffs` and
`dropBuffs`, with `resolveAttack` spending only when `hits` isn't empty.
`heal.ts` `resolveHeal` spends when the last unit it handled got something
(`HealResult.consumed`), and `applyHealResult` drops them. The client's
`#heal` shows the calming at the heal's finish (lead-in, Ability clip,
`ABILITY_FOLLOW_THROUGH_SECONDS`). Bloodrage multiplies the heal too, since
a heal's size is effective Power.

Test board: `sandbox.html` → "Bloodrage" (`Puzzles/sandbox-bloodrage.xml`)
has one setup for each way to enrage the enemy (walk, attack, deploy onto
a body) and to spend your own (attack, heal, and a no-hit corpse explosion
that keeps it). Your side starts enraged through `<preplace
enraged="true">`. That attribute is ours, not the original's: with no
opponent playing, nothing else can enrage the player's side.

Not ported: the Taoist's ClearEnemyBuffs; a dying `DiesOnKnockOut` unit
enraging its teammates, which never happens with shipped data; and TF2's
`CorpseStompAP01`.

### The TF2 engineer's upgrade (confirmed 2026-10-24)

"Defensive hero with a basic ranged attack. Upgrades allies' weapons." The
upgrade is the engineer's heal. It has `<CanHeal AttachHealProto="tf2-gun"/>`
and `RoleBonus` 0, so it restores nothing. What it does is equip `tf2-gun`,
a `<Type>gear</Type>` entity: `EquipCategory` weapon, `EquipAnim`
UpgradeWeapon, `CanDualWield`, Power ×1.3. The ability is the binary's
generic heal-with-a-proto path; nothing in it names the engineer.

**Loading.** The stat loader stores `AttachHealProto` as an entity-type id
at `EntityTypeInfo+0x12c` (0x48fc75). It gets there through the name lookup
`FUN_0043a9b0`, which takes any entity type, so gear resolves like a buff.
Nearby fields: `LinkedFullHealthAttachProtoID` `+0x130`,
`allowCrystalHealing` `+0x19a & 0x2`, `AllowFullHealthTarget`
`+0x19a & 0x4`, `AllowFullHealthLinkedTarget` `+0x19b`,
`HealStructuresOnly` `+0x19d & 0x20`. `NotHealable` clears `+0x198 & 0x40`.

**Who it can target** (`FUN_004450d0`, the heal's target check):

1. An ally that isn't the healer.
2. Healable. A `NotHealable` target is only allowed on a crystal for an
   `allowCrystalHealing` healer, or on a `Structure` for a
   `HealStructuresOnly` one. The crystals and the TF2 Sentry and Dispenser
   are all `NotHealable`.
3. Standing. A knocked-out target needs `CanRevive`.
4. Within `trunc(HealRangeMultiplier × MaxRange)`, Manhattan: 2 for the
   engineer.
5. A reason. Any one of these counts:
   - `AllowFullHealthTarget`.
   - The proto can still go on: at 0x44524c, `FUN_0044bb10` finds no item of
     that type in state 7 on the target, from any source.
   - Something to cleanse.
   - The target is hurt and `RoleBonus > 0`.

For the engineer that leaves any standing ally in reach that doesn't already
carry a `tf2-gun`. Two engineers can't stack upgrades.

**What it does** (`FUN_00447cd0`, 0x44802d–0x4480a3). For each target it
makes a new entity of the proto for the healer's player (`FUN_00456b70`),
sets its source (`+0x58`) to the healer, and equips it with `FUN_0044bef0`,
the routine dock items use. That routine runs the dock's equip check
`FUN_0044b7d0` first and attaches nothing if the check fails. The check
covers:

- equippable, unless the item has `OverrideEquippableFlag`;
- relation;
- the slot check `FUN_0044b8d0`: no second item of the same type, and no
  gear of the same `EquipCategory` unless the unit has
  `IgnoresEquipClassRestrictions` or the item `ReplaceEquip`/`MultiEquip`.

Buffs and gear both end at 0x44c3a0 in state 7. The string checks for
'shield' (0x51f0c4) and 'tf2-gun' (0x51f15c) right after only feed Steam
stats and achievements: 0x22, and a 0x32 counter that awards 0x31 at three
upgrades. The heal amount is 0, so no number floats up and the heal spends
none of the engineer's buffs.

**What shows** (`FUN_0042d720`'s Heal case at 0x42f46a; the jump table at
0x431360 is indexed by action type − 2):

- The healer plays Ability (`0x16`), or Ability2 (`0x30`) when the record's
  `+0xc4` is set. The heal lands at that clip's first Attack tag, or 0.52s
  (0x52c680) if it has none.
- `FUN_0044bef0` sets bit 1 of a target record's bitset at `+0x80`. For each
  such record, `FUN_0043fae0(node, 1)` runs at once, with no delay (0x42f6df).
  It:
  - plays the item's `EquipAnim` (`+0x28c`), or its `BlendAnimFromEquip`
    (`+0x294`);
  - sets the puppet's `EquipCategory` (`+0x288`) parts through
    `FUN_0049a830`;
  - sets the view's dual-wield flag (`+0x18c`) when the unit and the item are
    both `CanDualWield`;
  - shows the item's aura, if it has one.
- The Equip case (0x42f8ff) calls the same `FUN_0043fae0`, after playing the
  item's `DeploySound` (`+0x2c8`, read at 0x42f951 and played through
  `FUN_0044f5f0`). The Heal case never plays it.

In the game: the engineer plays Ability01. It builds
`Civ/TF2/Dispenser/FX-Dispenser01` beside him (a bone-less tag), plays
`TF2_Engineer_Build.mp3`, and lands at 0.95s. Meanwhile the ally plays its
UpgradeWeapon from the first frame (every TF2 unit's has
`TF2_WeaponUpgrade.mp3`) and shows its upgraded weapon.
`Game_Equip_Sword.mp3` never plays.

Two other reads of `+0x12c` aren't part of this ability. On undo, 0x42b6f9
has `FUN_00440010` take a healer type's proto visual down. 0x4782ad compares
a type's proto with 'shield', so it only matters for the dwarf engineer.
Every other `+0x12c` hit in the game code is a different object, the
HUD/score global at `0x59edbc`.

**Ported:**

- client `loadBuffs` loads gear too, so `attachOnHeal` resolves `tf2-gun`;
- rules `resolveHeal` skips a proto the unit already carries, which also
  keeps that ally out of `computeHealTargets`;
- client `#heal` plays each attached item's `EquipAnim` at once, without its
  `DeploySound`.

challenge100 "It Takes Two" is winnable with it. Deploy the soldier at 1,2,
have the engineer upgrade it, walk it to 3,2, and shoot twice: 625 → 315 →
knocked out. Without the upgrade the second shot leaves the knight on 5.

**Not ported:**

- The rest of `FUN_0044b7d0` on this path: `NotEquippable`, and an
  `EquipCategory` clash. A clash can only happen with the dock's `weapon` on
  a TF2 board (challenge527).
- `FUN_004450d0`'s `HealStructuresOnly` rules (a healer that may only aim at
  a `Structure`, and may aim at a `NotHealable` one). No shipped healer has
  the tag. The `NotHealable` gate itself, with its `allowCrystalHealing`
  exception for crystals, is ported in `rules/src/heal.ts`
  (`canHealTarget`), so the TF2 medic can't link to his crystal on
  Teamwork, Please (103) while the dwarf engineer still shields his.

### The TF2 medic's link (confirmed 2026-10-24)

"Heals and revives allies; can link to a full-health ally to increase that
ally's power." The medic's heal links when aimed at an ally at full health.
The data behind it:

- `<Ongoing Heal="true" Range="3" StopOnAttack="true" StopOnMove="false"
DontStopOnLinkTarget="true" OngoingMultiplier="0.0" LinkArt=... LinkArt2=...>`
- `<CanHeal AllowFullHealthTarget="true" AllowFullHealthLinkedTarget="false"
bindingHeal="0.5" LinkedFullHealthAttachProtoID="tf2-ubercharge">`
- `tf2-ubercharge` is a buff: Power ×1.5, aura `Ubercharge` (settings.xml:
  `Civ/TF2/Effects/Kritzkrieg`, z 100), `<UnequipWithOngoingEnd/>`,
  `<MultiEquip/>`, EquipAnim UpgradeScroll. The help string's "×3" and
  "invincibility" aren't in the data.

**Fields.** `<Ongoing>` is parsed at 0x490674. Its fields on
`EntityTypeInfo`:

| Offset   | Field                | Type   | Default |
| -------- | -------------------- | ------ | ------- |
| `+0x19f` | Attack               | bool   | false   |
| `+0x1a0` | Heal                 | bool   | false   |
| `+0x1a4` | Range                | int    | 0       |
| `+0x1a8` | StopOnMove           | bool   | true    |
| `+0x1a9` | StopOnAttack         | bool   | true    |
| `+0x1aa` | StopOnDamage         | bool   | true    |
| `+0x1ab` | DontStopOnLinkTarget | bool   | false   |
| `+0x1ac` | LinkArt              | string |         |
| `+0x1c8` | LinkArt2             | string |         |
| `+0x1e4` | OngoingMultiplier    | float  | 1.0     |

The defaults come from the type constructor at 0x48eb26–0x48eb55
(`+0x1a8 = 0x10101`). Related fields:

- `LinkedFullHealthAttachProtoID` is `+0x130`.
- `AllowFullHealthLinkedTarget` is `+0x19b`, default 1 (0x48ea87).
- BuffInfo `+0x25` is `UnequipWithOngoingEnd` (0x48cdc4).
- The link itself lives on the unit: entity `+0x6c`, the linked unit's index,
  or −1 for none.

Bool attributes go through `FUN_0041d1c0`: "true" (any case) or "1" is
true, "false" or "0" is false, and anything else leaves the default.

**Making the link** (`FUN_0044ff40`). For a heal, the action executor checks
`FUN_004450d0(target, range)`. Then, unless the record is an Ongoing tick
(`+0xc4`), it calls `FUN_0044ff40` (0x42c0e8), and if that returns true the
ordinary heal `FUN_00447cd0` never runs. `FUN_0044ff40`:

1. Returns false unless the type has Ongoing Heal.
2. Returns false when there is a proto and the target is below full health
   (0x44ffe4). A hurt ally is just healed.
3. Ends the old link: `FUN_00450960`, see below.
4. Sets `+0x6c` to the target.
5. With a proto and a target at full health, makes a new proto entity for
   the healer's side, sets its source to the healer, and equips it through
   `FUN_0044bef0`. That's the dock's equip routine; `MultiEquip` lifts the
   one-per-unit check.
6. Marks the healer's record (`+0xa0` made, `+0xa4` old, `+0xa8` new) and the
   action record (`+0xac` healer, `+0xb0` target). The rest is an achievement.

It heals nothing and spends nothing.

**Who can be aimed at.** `FUN_004450d0` at 0x4452e0: when the healer lacks
`AllowFullHealthLinkedTarget` and the target is its own linked unit, the
heal needs its "hurt and `RoleBonus` > 0" reason. So the medic can heal its
linked ally once that ally is hurt, but can't link to it again.

**Ending the link.** `FUN_00456de0` runs after every action (0x42cc07). For
each unit with an Ongoing Attack or Heal whose linked unit exists (a unit
killed outright leaves the link dangling, 0x456f4d), the link ends when:

- the two are more than Range apart, Manhattan (0x456fb9);
- either is knocked out (state 9 or 10);
- the linker acted, unless the action record shows it made this very link
  (0x456ff0), and either:
  - StopOnAttack is set and the action was an attack or heal (types 4 and 5),
    except one aimed at the linked unit when DontStopOnLinkTarget is set; or
  - StopOnMove is set and the action was a move (type 3);
- the linked unit doesn't carry the proto from the linker (`FUN_0044bb10`
  with the linker as source, 0x457055).

Ending it removes the proto sourced by the linker (`FUN_0044c7b0`), then
calls `FUN_00450960`. That removes every `UnequipWithOngoingEnd` buff the
linked unit carries from the linker, sets `+0x6c` to −1 and marks the
record (`+0xa1`).

The damage routine `FUN_00448a70` also calls `FUN_00450960` when a linker
with StopOnDamage takes damage (0x448eb0). Nothing ends a link at turn end.

**Ongoing ticks.** When the turn ends (record `+0xc8`), `FUN_004570c0`
queues an extra heal from each linker to its linked unit, with `+0xc4` set.
`FUN_00447cd0` returns at once for such a heal when OngoingMultiplier is 0
(0x447d4b), so for the medic a tick does nothing.

**Visuals.** At the end of every action's visuals (`FUN_0042d720` at
0x42dbe8), at once:

- A record with `+0xa1` has its beam removed (`FUN_00440630`): a 0.5s fade
  out, and the linker's `link` puppet category off.
- A record with `+0xa0` gets one built (`FUN_00440220(view, linked,
animate)`):
  - Two nodes of a scrolling-strip class (ctor `FUN_00486250`, vtable
    0x52214c), textured LinkArt and LinkArt2, are added to the board scene at
    z 100 and 101.
  - Their scroll speeds (`+0x1e0`) are 0.75 and 0.5 texture widths per
    second; `update` (0x486450) does `offset -= speed × dt`.
  - Each has a colour from `FUN_00450d90`.
  - Each runs a follow action (`FUN_00403a60`, vtable 0x51aa7c, update
    0x403dd0). Every frame it puts the strip's centre at the midpoint
    between the linker's `BoneLaunchpoint` and 20 pt above the linked unit's
    `BoneRoot` (each mirrored by its view's facing), rotates it to
    `−atan2(dy, dx)`, and sets `scaleX = (length + 2 × 10) / texture width`,
    `scaleY = 1`.
  - The draw (0x486470) repeats the texture along u through a texture matrix,
    `u' = (node +0x20) × u + offset`, with `GL_REPEAT` on S. `libcocos2d.dll`'s
    accessors confirm `CCNode +0x20` is scaleX (`getScaleX` at 0x100034b0;
    `+0x1c` rotation, `+0x24` scaleY, `+0x60` content size, `+0x68` content
    size in pixels). So the texture tiles at its own width and flows from the
    medic to the ally.
  - The draw is multitextured. Unit 0 is the scrolling art, combined as
    `texture RGB × primary alpha` (`GL_COMBINE`, `OPERAND1_RGB =
GL_SRC_ALPHA`). Unit 1 is `Effects/Textures/MedicHealFX_Mask01.png`,
    which the class's own init loads (0x522120, `FUN_00486360`), stretched
    over the whole strip with fixed UVs and modulated in. The mask is white
    with an alpha fade at all four edges.
  - The primary colour is the side colour (`FUN_00450d90`: player 0
    (50, 50, 235) and player 1 (235, 50, 50) by default) premultiplied by
    opacity. The combine only uses its alpha, so the beam keeps its art's own
    colours; only the fades reach the screen.
  - `FUN_00486360` also does `scheduleUpdateWithPriority(1)`. The scroll is
    an update, not an action, so it keeps running through the fade-out.
  - z 100 and 101 sit over every unit. The board's own z for a unit is
    `FUN_004543f0` (GameBoard vtable `+0xa8`): `10 × (rows − row) + 10`,
    60 at most. The board scene's `+0xec` is plain `CCNode::addChild(node,
z)`.
  - It fades in over 0.5s, and turns on the linker's `link` puppet category:
    the medic's `TF2-Medic_MuzzleFX` on `BoneLaunchpoint`.
- The linked unit gets the equip visuals (`FUN_0043fae0`, as for the
  engineer): its UpgradeScroll clip at once, whose own tag plays
  `TF2_Ubercharge.mp3`, and the Ubercharge aura.

**Ported:**

- rules `OngoingSpec`, `HealSpec.linkedFullHealthAttach` and
  `.allowFullHealthLinkedTarget`, `BuffSpec.unequipWithOngoingEnd`, and
  `Unit.linkedTo`;
- heal.ts `resolveLink` (from `resolveHeal`), the linked-target rule in
  `canHealTarget`, and `endBrokenLinks` (`FUN_00456de0`, with StopOnDamage
  read off the action's damage events), run after every action by moves.ts
  and by the client;
- `BuffRemoval.sourceUnitId`, so one medic's link never takes another's
  ubercharge;
- the client's log lines, the ubercharge's UpgradeScroll clip and aura
  (preloaded through `#auraNamesInUse`).

challenge100 "It Takes Two" now wins the way its name says. Deploy the
soldier at 1,2, the medic links to it, the engineer upgrades it, it steps
onto the Power square and fires once:
`trunc(trunc((300 + 100) × 1.5) × 1.3) = 780`, less the Resist square's 20%
= 624, which rounds to 625: the knight's exact HP.

**The beam, ported** (2026-10-25):

- `OngoingSpec.linkArt`/`linkArt2`;
- the controller's `#linkBeamDraws`, which builds each beam from the units'
  current clips and drawn positions every frame;
- `#showLinks`, which fades a beam in when an action makes its link, and
  freezes and fades it out when an action ends it;
- undo or board start shows a beam at once, as the original's unanimated
  calls (0x42b655, 0x42b672, 0x43ece2) do;
- the `link` category while a beam is up;
- render.ts `#drawLinkBeams`: the art tiled on an offscreen strip, the mask
  applied with `destination-in`, then drawn turned into place at the
  beam's opacity, after the units and target icons and before front cast
  effects.

The remake measures the strip at the midpoint's tile scale, as it does the
chain bolts. It draws no beam for a link whose ally was killed outright,
where the original would leave its beam frozen.

**Not ported:** the Ongoing tick, which does nothing for the medic; Ongoing
Attack, which no unit has; and the proto removal on a check-ended link
(`FUN_0044c7b0`), which only matters for a proto without
`UnequipWithOngoingEnd`.

### Puppet attachments (confirmed 2026-10-25)

An `<Attachment>` can name a whole puppet instead of a texture:
`puppetName='Civ/TF2/Effects/MedicMuzzle'`. Three shipped puppets do:

- the TF2 medic's `TF2-Medic_MuzzleFX`, its link glow, on `BoneLaunchpoint`
  under the `link` category;
- the pyro's `TF2-Pyro_MuzzleFX`, the default on `BoneFlameFX`;
- the spy's `TF2-Spy_HazeFX`, the default on `BoneHazeFX`.

The puppet parser stores the name at attachment `+0x38` (0x4929f1). When it
builds an attachment's node, `FUN_00498890` looks the name up as a puppet
(`FUN_0049be60`, the same lookup `<Puppet>` uses) and makes a puppet node
for it through the node factory `FUN_0049a710`, white, at `+0x14`
(0x4989cb). The factory itself starts no clip: the puppet constructor
leaves the clip at −1 (0x498b04), and the update `FUN_004998b0` skips the
animation while it's below 0.

The part builder `FUN_00499090` starts one. As it adds each attachment's
nodes to their part (0x499334), it plays the attachment puppet's Idle
(clip type 0), looping, from a random point:
`FUN_00499410(fraction, loop 1, blend 0.15)` (0x499385). The fraction is the
game's Mersenne Twister draw (`FUN_004a5900`, uint32 × 2⁻³²), and
`FUN_00499410` turns it into a time with `duration × fraction` (0x4994e9).
The puppet is carried by its part like a sprite would be, and shown or
hidden with it (`FUN_004989f0`).

(The first reading of this, the same day, missed the part builder's call
and drew these at rest. The user saw the pyro's sparks drawn too high and
standing still, where the original's flicker at the pilot light.)

- **MedicMuzzle** is the cleric's staff glow and glint textures, which are
  green, pulsing (glint scale 1.0 → 1.28).
- **PyroMuzzle** is two charge-up sparks. Its Idle keys their bones about 11
  units down and flickers their scale between 0.4 and 0.85, so together they
  read as one flame at the lower pilot light. The pyro's clips keep
  `BoneFlameFX` at full scale, so it's always lit.
- **SpyHaze01** is five cloak wisps. The spy's Idle and Attack clips scale
  `BoneHazeFX` to 0, hiding them there.

Ported:

- assets `Attachment.puppetName`;
- client puppet-loader's `AnimatedPuppet.puppets`, loaded alongside the
  textures;
- `poseAt` drawing such a puppet running its Idle on a loop (`loopingIdle`)
  inside its part's transform, with the origin at the attachment's point and
  at the part's alpha, on an `AttachmentClock` (seconds plus a start
  fraction);
- the controller's `#attachmentClock`: the board's animation clock, with
  one start fraction drawn from the board's random source per board unit,
  and from the top for dock tiles (rack, dragged, thrown).

Not ported: a nested puppet's `CornerOffset` and `Size` (none of the three
has one), and a puppet attachment inside a puppet attachment (none exists).

### Which attachment a part shows: gear and clip overrides (confirmed 2026-11-07)

Found after the user saw the knight's resistHelm (`EquipCategory`
`trinket`) drawn wrong: his face and his open helmet showing with the helm's
plume. `puppetLogic/PuppetViewerV3.java` already did it right. Read from raw
disassembly:

- **Names become ids.** The part parser (`0x492f96`-`0x49311e`) turns each
  attachment name into an id with `FUN_0049c060`, a global table
  (`0x59f454`) that makes a new entry for a name it hasn't seen. An empty
  name gets no id. A part's empty `defaultAttachment` is left unset
  (`0x492faa`), and a `<Replacement>` with an empty `attachment` gets -1
  (`0x4930c3`-`0x4930c8`). Each replacement is stored on the part as a
  (category id, attachment id) pair (`0x4930fe`-`0x49311e`).
- **Gear.** The instance's active categories are a list at `+0x16c`:
  `FUN_0049a830` adds one, `0x49a880` removes one, and both re-resolve the
  parts (`FUN_00499090`). A part takes the first replacement whose
  category is active, or else its default (`FUN_004931d0`).
- **Clip overrides beat gear.** `FUN_00499090` first looks for the part in
  the instance's override list (`+0x14c`, (part, attachment) pairs, newest
  first, `0x49912c`-`0x499145`), and uses that attachment if there is one
  (`0x499390`).
- **An override uses the gear too.** When an `OverrideAttachment` tag fires
  (`0x4997fa`-`0x49982e`), its attachment comes from `FUN_00497f50(tag,
+0x16c)`: the first of the tag's own `<Replacement>`s whose category is
  active, or else the tag's `Attachment`. So a unit wearing the resistHelm
  keeps it through every clip's face. The knight's Damaged wince is the
  helm's squint, and his knockout is the helm's dead eyes.
- **No attachment, no sprite.** If the resolved id isn't the part's current
  one, the old sprite goes (`0x4991c4`-`0x49920f`). A new one is made only
  for an id of 0 or more (`0x499214`). An empty name's -1 hides the part.
  So the resistHelm's `Hat` → `""` takes his open helmet off under the
  visor.
- **An override lasts its clip.** Each one's index is noted at `+0x15c`
  (`0x499833`-`0x499843`). When the next clip starts (`0x4994f2`),
  `FUN_0049a7b0` retires them all (`FUN_0049a440`), which re-resolves the
  parts.
- **Parse-time rules.** An `OverrideAttachment` tag with an empty
  `Attachment` fails to parse (`0x497d41`-`0x497d88`), and a tag's empty
  `<Replacement>` becomes a `\xff` sentinel name (`FUN_00498750`). No
  shipped puppet has either. Of the shipped empty names, 16 are part
  replacements, like the knight's `Hat`. No shipped puppet names an
  attachment it doesn't have.

Ported in `client/src/puppet-loader.ts`: `poseAt` resolves each override
tag through its own replacements with the unit's categories
(`activeOverrides`), the loader preloads those replacements' art, and an
attachment resolved to `""` draws nothing. The remake used to resolve
overrides with no categories, and to draw a part's default in place of
`""`. It also drew the default when the art for the attachment it should
show failed to load. The original has no such fallback, and no shipped
puppet relies on one, so that's gone too (2026-11-07): a missing picture
leaves the part blank, with the loader's warning saying why.

### Clip cross-fades (confirmed 2026-10-25)

The user saw the TF2 medic's gun tip jump as he ubercharged an ally, where
it moves smoothly in a walk.

- **Playing a clip** (`FUN_00499410(fraction, loop, blend)` on the puppet
  node, vtable 0x523f5c). A blend above 0 (0x49944f) keeps the clip that
  was playing to fade out of:
  - its type goes to `+0x11c`, its time to `+0x120` and its loop flag to
    `+0x12c`;
  - the blend length goes to both `+0x124` and `+0x128` (time left).
  - A blend of 0 or less sets `+0x11c` to −1 (0x49948c), ending any fade
    still running.
- **The fade** (the update, `FUN_004998b0`):
  - The faded-out clip's time keeps advancing, looping by its flag.
  - `+0x128` counts down, and the fade ends at 0.
  - Each bone samples both clips (`FUN_004961f0` into `esp+0x38` and
    `esp+0x6c`). The sample is nine floats: rotation, x, y, scale x/y,
    alpha and an RGB tint (`FUN_00495df0`).
  - Then, with `w = +0x128 / +0x124`, each float is mixed as
    `current × (1 − w) + previous × w` (0x499ce4-0x499ebe). These are
    plain lerps, rotation included, with no short way round.
  - The current sample is reset to identity for each bone (0x499c11), but
    the previous one only once per update (0x499b84). So a bone the previous
    clip has no track for takes the bone before it's key. Only JH_Taoist's
    Defeated03 leaves bones unkeyed in shipped data.
- **Who blends.** The puppet-anim action (ctors `FUN_00497870`,
  `FUN_004979a0`; vtable 0x523ec0) plays its clip with the blend it's given
  (`FUN_00497b70`, 0x497b99). Its stop plays the return clip (the rest
  clip) looping with 0.15 (`FUN_00497bb0`, 0x497bc1).
  - 38 of its 59 construction sites pass 0.15 (`0x519e40`). Of the other
    21, all the ones decoded pass 0.
  - The heal's Ability goes through `FUN_00449820`'s Ability case (handler
    7 of the byte table at 0x44af28, shared by types 22 and 48). That case
    builds the action with blend 0.15 (0x44aa8c) and the rest clip from
    `FUN_00449220(0, 1)` as its return.
- **The beam doesn't blend.** The link beam's follow action (0x403dd0)
  reads the linker's `BoneLaunchpoint` with the bone query `FUN_0049a910`
  for the current clip at its current time (`eax = −1`, time −1;
  0x403e5e). That samples `+0x110` at `+0x118` alone. So while the gun
  and its muzzle glow fade between clips, the beam's start is already on
  the new clip's bone.
  - Headless on It Takes Two: the medic's Ability01 holds the launchpoint
    at (55.7, 43.0), and Idle01 has it at (47.3, 57.2).
  - As Ability ends, the glow glides between them over 0.15 s, while the
    beam's start moves at once.

Ported, for the heal's Ability only:

- puppet-loader's `ClipBlend` and `poseAt`'s `blend`, mixing each bone's key
  (`mixKeys`);
- the controller's `CLIP_BLEND_SECONDS`, `UnitAnim.blend` (set by `#heal`),
  `#clipFades` and `#clipBlendAt`.
  - The fade in starts from what was showing when the heal starts.
  - The fade out runs from Ability's last frame into whatever follows.
  - A faded-out loop goes round, and a one-shot holds its last frame.
  - Any clip played on the unit after the fade began ends it, and so does
    an undo.
- The beam keeps reading the raw bone (`bonePointAt`).

Not ported:

- the 0.15 s fade on every other clip the original plays through the
  action (attacks, flinches, walks, select, equips, revives...);
- the RGB tint, which the remake doesn't model;
- the previous-bone carry-over for an unkeyed bone. The remake mixes in
  the identity key instead.

### On-hit debuffs and who can be shoved (confirmed 2026-10-11)

The user saw the annihilator's debuff land on its whole blast and its
knockback move a crystal.

- **An attack's `<AttachProto>` goes only on the unit it was aimed at.** The
  AttackInfo parser (`FUN_0048dd80`) keeps them as a list at `+0x60`. The
  resolver (`FUN_004460d0`) flags each hit unit that is the attack's own
  target (`0x4465c7`, against `[ebp-0xd4]`) and attaches the list only to
  that one (`0x446f6c`), unless the AttackInfo's `+0x70` is set. The
  constructor zeroes it (`0x48dca3`) and no tag sets it, so for every shipped
  attack it's the target alone. That's the annihilator's blast and the
  Shaolin swordsman's chain. Area casts (powers) go through a different path,
  not checked, and still attach to everything they hit.
- **`<NotKnockbackable/>` units are never shoved.** The tag clears the type's
  `+0x198 & 0x80` (`0x490232`), which the knockback applier (`FUN_00450b20`)
  needs (`0x450bb3`), for every attack and cast. That's the crystals, the TF2
  dispenser and sentry, the train and the bamboo.

Ported in `rules/src/combat.ts` `resolveHits()` (`attachTargetId`,
`stats.notKnockbackable`) and `client/src/data-loader.ts`.

### Where an effect spawned at a bone stands (confirmed 2026-10-10)

The user saw the annihilator's back-blast coming out the front. A clip's
`SpawnEffectGroup` tag with a `Bone` is fired by the puppet itself
(`FUN_004998b0`): it takes the bone's point in its own node space (the
bone query `FUN_0049a910`, which subtracts the spawner's CornerOffset, at
`0x49979b`), adds the tag's offset (`0x49b810`) and hands it to
`FUN_0043c6d0` (`0x4997f3`), which builds the effect and adds it to the
_spawning puppet_ (`addChild`, z 1000, `0x43c777`) at that point. The effect is
a plain CCNode (`0x498aaa`) whose anchor nothing sets, so (0, 0): its art
stands its own CornerOffset back from the point, in the spawner's space, so
it turns with the unit. `AnnihilatorBackBlast01` and `SoldierBackBlast01` set
CornerOffsetX 150, so they land 150 units behind the launch point, out the
back. Ported in `game-controller.ts` (`EffectPlacement.fromBone`, applied in
`#loadAndPushCastEffect`).

Puppets that leave out Size/CornerOffset get 0 for all four (`0x49328e`-
`0x4932ab`); the parser defaulted to 100/120/-50/0, which would have pushed
the TF2 muzzle effects (no CornerOffset tags) 50 units forward, and stood
`TrainHazard` 26.4 below its tile's centre. Now 0 (`assets/src/parse.ts`).

**Every other effect hangs its CornerOffset the same way** (read
2026-10-12). Only the point it hangs from differs:

- **The plain spawner** `FUN_00434ff0` takes its point as an argument
  (`[ebp+8]`), plus a delay and a flip. Its callers pass a unit node's
  `getPosition()` (CCNode vtable `0x44`), which is the unit's tile centre.
  That covers the stomp bursts (`0x434e2f`-`0x434edb`), the crystal's
  destruction (`0x4329f7`) and the wraith's spawn (`0x42dadf`), plus the
  TF2 AP spawn, witch corpse explosion, spike damage, gear upgrade, soul
  leech, Shaolin cleanse and combo. The teleport and the typhoon ask the
  board for a tile's centre instead (vtable `0x38`).
- **A power's `<DeployEffect>`** goes through `FUN_0043c6d0` into a holder
  node (`FUN_00434c90`, z 1000), at the cast tile's centre (vtable `0x38`,
  `0x430852`, point handed over at `0x43096c`).
- **A clip tag with no bone** goes through the same bone query as one with
  a bone (`FUN_00499510` at `0x49979b`). But the query returns (0, 0) at
  once for bone index -1 (`0x49a9e0` → `0x49aa77`), without the CornerOffset
  subtraction a real bone gets. A child's (0, 0) is its parent's content-box
  corner, so the effect hangs from the spawning unit's box corner: its
  tile centre less (AnchorX × SizeX, AnchorY × SizeY), mirrored for a unit
  facing left. The data agrees: these effects are drawn in a 100×120 box
  with CornerOffsetX about -50 (Heal01 -50, AxThrowerAbility01 -45,
  PhantomSpawn01 -48, WitchAbility01 -50, WhirlwindSwirl01 -35), which
  brings them back to the middle of the unit's box. The TF2 heavy's hearts
  (`FX-HeavyHearts01`, at 0s of his UpgradeWeapon, UpgradeArmor and
  UpgradeTrinket clips) are one of these, ported 2026-12-31
  (`UNANCHORED_EFFECT_ANIMS`). No other unit's gear clip has one.

- **A projectile's `<ImpactEffect>`** goes through the plain spawner at
  the spot the shot lands on: the target's position + 8 points
  (`0x52c558`, `0x432ced`). It plays after the launch delay plus the
  flight, unflipped (`0x433350`).
- **A revive's back and front splashes** (`FUN_00431e90`) both stand at
  the revived unit's position + (anchor − 0.5) × its box:
  `getAnchorPoint` (CCNode vtable `0x7c`), minus 0.5 (`0x52c130`), times
  `getContentSize` (`0x88`), plus `getPosition`. With the usual anchor low
  in the box, that's below the centre (33.6 units for (0.5, 0.22)). Facing
  doesn't enter into it, and neither splash is flipped.
- **A bone the clip has no track for** leaves the bone query at no offset:
  the track sampler returns at once for -1 (`0x4961f6`), and then the
  CornerOffset is taken off (`0x49aa4e`). So the effect starts at the
  spawning puppet's art origin. That covers a unit's clip tag, an effect's
  own spawn (the flare), and launch art from a clip with no
  `BoneLaunchpoint` (no shipped unit's).

Ported 2026-10-12. Every effect now hangs its CornerOffset from one of
these points, measured from its tile's centre. The by-eye feet point
(`render.ts` `#feetPoint`) is gone. In the remake:

- `game-controller.ts` `#loadAndPushCastEffect` hangs every effect except
  an aimed one;
- `#tagPoint` gives the point for a clip tag (bone, box corner or art
  origin);
- `IMPACT_EFFECT_AT` is the impact point;
- `puppet-loader.ts` has `boxCorner()` and `reviveSplashPoint()`.

A puppet launch effect from a unit with no art of its own isn't shown;
there's no box to place it from.

### Where a unit stands on its tile (confirmed 2026-10-08)

The user saw crystals sitting too low. Read from raw disassembly of the
unit-view builder `FUN_0043e260` and the puppet node.

- **The node's position** is the board's tile point, unchanged: the
  entity asks the board for it (vtable slot 14, `FUN_00452880`, with the
  x squeeze on, `0x44a6ce`) and moves the node there with an eased
  `CCMoveTo(0.1s)` (`0x4497f0`); the builder sets it at `0x43ed5f`. That's
  the tile's centre (see "Board tile→screen positioning").
- **The node is the puppet's box**: `setContentSize(SizeX, SizeY)`
  (`0x498ee2`), in points. The parser halves Size and CornerOffset
  (`0x4938c1`-`0x493a21`) and the anim parser halves every bone translation
  (`0x49c9f4`), so one puppet unit is half a point: one -hd pixel.
- **The anchor** is the type's `+0x1f4` (`setAnchorPoint` at `0x43e480`):
  database.xml's `<AnchorPoint>` (`0x48fa56`), over a default of (0.5, 0.5)
  set by the type's constructor (`0x48eb5e`). Every shipped unit has one:
  (0.5, 0.22) for most, x 0.3-0.43 for some, y 0.35 for the wraith and
  shadow.
- **The art inside the box**: the pose composer lays every part out at its
  bone point minus the corner offset (`0x499f50`/`0x499f78`; the bone query
  at `0x49aa4e` does the same), so the art's origin sits -CornerOffset into
  the box.
- **Facing.** A player 1 unit (`0x43e2ef`) drawn with a puppet gets
  `setFlip(true)` (`0x43e458`), whose setScaleX override (`0x49a6d0`) makes
  scaleX -|scaleX| (`0x52c160` = -1.0), and keeps its anchor
  (`0x43e477`-`0x43e48c`). libcocos2d.dll's `nodeToParentTransform`
  (`0x10004970`) scales about the node's scale anchor point (`+0xfc`, (0, 0)
  unless set; the game sets it only on a puppet's part sprites, `0x499f8f`,
  `0x49a0a6`), so the art mirrors about the unit's position. The builder's other branches, for a type
  drawn as one flat sprite, also move the anchor to (1 - x, y)
  (`0x43e5f3`-`0x43e63a`, `0x43e718`-`0x43e75c`): a sprite's flip mirrors its
  texture in place. The remake first took that rule for puppets too, and
  the user saw every unit on the other side standing off its tile. No
  mid-game turn of a unit was found.
- **Rack tiles too** (2026-12-30). `FUN_0043e260` is the one view class's
  build method (vtable `0x51f450`, slot 1) and flips on the owner (`+0x2c`)
  alone, not on where the piece is. The rack's hook for a tile added
  (`0x454410`) has the tile build its view through it, and turns nothing
  back. So player 1's rack faces left, units and items alike. The remake
  had drawn every rack facing right. Now `render.ts`'s `handFacing`, for
  resting, thrown and dragged tiles. The revive's splashes and the "+AP" on
  a respawned tile stay unflipped (`0x4305a4` passes no flip).

So the art's origin stands (-CornerOffsetX - anchorX × SizeX, -CornerOffsetY -
anchorY × SizeY) puppet units from the tile's centre, +y up; facing left,
x is negated. A board crystal's is 6.4 below
the centre (CornerOffsetY -20, 0.22 × 120 = 26.4); most units' 26.4 below,
the knight's 30.8. The remake had stood every origin 0.85 of the way down
the tile instead, by eye. Checked against the user's screenshot of the
original (a crystal on the middle row): its pedestal ends 0.08 of a tile
above the tile's front line and its gem tops out 0.22 above the back line.
The remake now gives 0.085 and 0.21 on challenge003 (it gave 0.19 and 0.07
below).

Ported in `client/src/puppet-loader.ts` `artOffset()`, `data-loader.ts`
`loadAnchorPoints()`, `game-controller.ts` `#artOffset()` (bone points now
count from the tile's centre too, so muzzle flashes and launch points
follow the art) and `render.ts` `#drawUnit`. Found, not ported:

- **Scale.** The remake still draws a puppet at `ts / PUPPET_UNITS_PER_TILE`
  pixels per unit, by eye, shrinking with depth. The original draws one -hd
  pixel per unit on every row. Its depth factor (`0x452510`) is only used by
  board geometry (every caller is in `0x451da0`-`0x453f6b`), and no unit-node
  scale was found.
- **The health bar** is a child of the puppet node at (anchor, +38 points)
  (`0x43e876`, `0x52c420` = 38.0): 76 -hd pixels above the tile's centre for
  every unit. The remake's by-eye bar lands within a few pixels of that.
- **Parser defaults.** A puppet with no Size/CornerOffset tags gets 0 for
  all four (`0x49328e`-`0x4932ab`), not `assets/src/parse.ts`'s 100/120/-50/0.
  Of the units, only `TrainHazard` lacks them.

### Cast powers: who they hit, and when (confirmed 2026-09-26)

**Who.** The action executor's CastPower case (`FUN_0042bb40` case 8,
`re/findings/steam_ally_ability_big_0042bb40.c` around line 327) gathers
the blast from the power tile's `AOERadius` (`+0x150`). It then skips any
unit on the power's own team (the caster's) unless the power's AttackInfo
has `AOEFriendlyFire` (`+0x54`) or the target's type is `AttackableByAll`
(`+0x19d & 0x80`, the bamboo). No shipped power sets `AOEFriendlyFire`; only
the `TrainHazard` does. Ported in `rules/src/combat.ts` `resolveAreaCast()`,
except `AttackableByAll`, which the rules don't model.

**When.** The CastPower visuals (`FUN_0042d720`'s action type 8, from
`0042fff8`) compare the power's type name against three strings
(`0043000c`...`00430139`) and give each hit record its own delay in seconds
from the cast (`004302a0`-`004303ae`), passed to the damage and reaction
calls (`FUN_00435120`/`FUN_00435280`):

- `typhoon`: 0.3 + 0.06 × |unit x − cast x|, with the unit's x after its
  push (`0x4302c5` reads it after the executor has moved everyone; see
  "The typhoon" below)
- `TrainHazard`: 0.8 + 0.1 × (cast y − unit y)
- `dragon`: max(0, 0.9 − 0.25 × |dx|), plus 0.3 when dx = 0
- any other power: 0.7 (`0x51d360`)
- a record whose `+0x28` is positive: 1.0. That field is minus the damage,
  so a positive one is a heal.

Ported in `client/src/game-controller.ts` `castHitDelay()`, and the train
case in `trainHitDelay()` (see "The TF2 train"). The heal case is `#castPower`'s
`CAST_HEAL_SECONDS` (see "Soul Harvest").

### The dragon's line (confirmed 2026-11-06)

The Shaolin dragon (Power 600, Magic, `AOERadius` 0) breathes down a row:
`<BonusRange XMin="-3" XMax="0" Y="0"/>`, `<AsymmetricTargeting/>` and
`<AttackInfo AOEDamageConservation="0.75"/>`. Read from raw disassembly of
the CastPower case (`FUN_0042bb40` case 8):

- **The box.** Before its gather (board vtable `0x68`, `FUN_00453320`,
  called at `0x42c2ca`), the case passes the power type's BonusRange as two
  corners, `(XMin, YMin)` and `(XMax, YMax)` (`0x42c268`-`0x42c29f`). That's
  the same path the train's column takes (see "The TF2 train").
- **Turned round for player 1.** `<AsymmetricTargeting/>` sets type flag
  `+0x19e & 4` (`0x48fefd`, string `0x5237d8`). With it, and the power's
  player (`+0x2c`) 1, the corners become `(-XMax, YMin)` and
  `(-XMin, YMax)` (`0x42c216`-`0x42c266`). So player 0's dragon covers the
  square aimed at and the three to its left; player 1's, the three to its
  right.
- **Its art too** (confirmed 2026-12-27). The flag's one other reader, the
  cast visuals, makes the same two checks (`0x4308ca`-`0x4308dc`) and hands
  the result to `FUN_0043c6d0` as its fifth argument (`0x43095c`), which
  calls setFlipX with it on the effect's node (vtable `0x3c`,
  `0x43c791`-`0x43c79c`). The dragon's breath is spawned as that node's
  child, so it's mirrored with it. Player 1's dragon comes from the right.
- **The share** (`FUN_0044e760`, called at `0x42c53e` with the unit's
  square and the square aimed at). 1.0 on the square itself. Otherwise,
  for a type without `whirlwind` (`+0x75`), it's the conservation (`+0x4c`)
  multiplied in once per square of distance. The distance is the larger of
  `|dx|` and `|dy|` (`0x44e7bd`-`0x44e7d7`), in float32 steps. For the
  dragon that's 600, 450, 337 and 253 down the line, before Resist and the
  rounding to 5. Every other power but the Pulverizer leaves conservation
  at 1. The Pulverizer's radius-1 splash is only ever 1 square off, so its
  share is the flat ⅓ the remake already gave it.

Ported in `rules/src/combat.ts` (`AreaCastSpec.aoeDamageConservation`,
`asymmetricTargeting`, the box in `resolveAreaCast`), and
`client/src/data-loader.ts` (`PowerupInfo.bonusRange`) into the
GameController's `#castPower`. The remake used to give a dock power no
box, so the dragon hit only the square it was dropped on. The timing was
already ported (see "When" above). Player 1's side of it came on 2026-12-27
(`PowerupInfo.asymmetricTargeting`), after online games let the away player
cast: until then their dragon came from the left and hit the squares to the
left.

On Dragon Breath (challenge125) this wins with all five AP: the dragon on
6,2 (priestess and impaler down, the necromancer at 5,2 on 350), the dragon
on 7,3 (priestess and impaler down, the necromancer at 5,3 on 145), the
poisoner on the necromancer at 5,2, the sword on the one at 5,3 (its hit
carries on to 5,2 for the combo), and the monk on the impaler at 2,2.

### The typhoon: a cast's push, and its sweep (confirmed 2026-10-12)

The Tribe's typhoon (`<Power>0</Power>`, `AOERadius` 10, `knockback="2"`,
Magic) says "Knocks all enemies left or right two squares. The direction
of knockback depends on where the spell is targeted." Read from raw
disassembly:

- **Any power with knockback above 0 pushes this way**, not just the
  typhoon: the executor's CastPower case runs `FUN_00436030` after every
  hit (`FUN_0042bb40` at `0x42c755`, gated on the power's AttackInfo
  `+0x14` being above 0). The TF2 bomb cart (Power 100, knockback 2) is
  the only other one. A cast never pushes radially.
- **Who.** Every unit the cast landed on. The per-target loop adds each
  one to a list (`0x5a31a8`, `0x42c70a`) after its damage, whatever a
  shield did with the hit. A body already lying in the blast goes on the
  list too (corrected 2026-11-12, from the user's line on Hero Soldier,
  challenge509). For a unit in state 9 the loop (`0x42c450`) only checks
  for a stomp: Vaporize (`+0x199 & 0x80`), or AutoStomp on the square
  aimed at. A body it doesn't stomp jumps straight to `0x42c6f9`, which
  lists it. So the typhoon pushes bodies, and on 509 the witch's body,
  which the soldier's rocket left on 4,2, goes onto the 6,2 Teleporter
  square.
- **Order.** An exchange sort on |x − cast x|, farthest first (`0x4360c7`).
  Each push lands before the next, so a unit can slide into the square the
  one ahead of it just left. Ties never interact: same distance means a
  different row, or the other side.
- **Direction** (`0x4361e1`-`0x43620d`): straight left or right, dy 0.
  - Left of the cast column: left. Right of it: right.
  - In the cast column: right if the cast is on column 0, left if on the
    last column, otherwise toward the unit's own side (player 0 left,
    anyone else right).
- **How far** (`FUN_00450b20`): up to the power's knockback, a square at a
  time, stopping before a square the unit can't enter (the board's check,
  vtable `0x8c`; see "What a push may enter"). A type without the knockbackable flag
  (`+0x198 & 0x80`, cleared by `<NotKnockbackable/>`: the crystals) never
  moves. The resolver then writes each unit's new square into its hit
  record (`+0x20`/`+0x24`).
- **The sweep.** The CastPower visuals compare the power's name with
  "typhoon" (`0x43000c`). After the per-unit reactions they spawn
  `Civ/Orcs/Effects/Typhoon01` through `FUN_00433980` (`0x430822`), at
  the cast's column on **row 0**, z 500, no delay, no flip, through the
  plain spawner `FUN_00434ff0`. The data's `<DeployEffect>` for the
  typhoon is commented out; this is its only visual. `Typhoon01` is a 1.2s
  Play (a spout plus eight waves) with no sound. The cast's sound is its
  `<DeploySound>`, `ORC_Horn_Deploy.mp3`.
- **Where the sweep stands** (corrected 2026-10-12, after the user's
  side-by-side showed it too high). `FUN_00433980` asks the board view for
  the tile's point through vtable slot 14 (`+0x38`) with flag 1. That's
  the unit-position call, `FUN_00452880` with the x squeeze, so it returns
  the tile's centre. `FUN_00434ef0` builds the node with `FUN_0049a710`,
  the same factory a bone-spawned effect uses (`0x43c75e`). Nothing sets
  its anchor, so it's (0, 0), and the art hangs its own CornerOffset back
  from the point: for `Typhoon01` (CornerOffset 0, 75), 75 units below the
  centre of the bottom-row tile. The remake first drew it at its old by-eye
  feet point (0.85 down the tile) with no CornerOffset.
- **The units.** A typhoon does no damage. A pushed unit plays plain
  Damaged as it slides (a no-HP hit on a moved unit, `FUN_00429d90`), in
  0.1s, at its hit time. A pushed body plays KnockedOutIdle (anim `0x14`)
  instead, when its record's state is 9 (`0x43063f`-`0x430665`). That's
  the reaction player's KO case, so it moves in a fall's 0.1s
  (`0x44a6e0`) and lies still. An unpushed one does nothing.

On "Pain Train" (challenge046) a typhoon cast at 2,3 pushes the four
dwarves on row 3 from columns 3-6 to 5-8. The grenadier slides at about
0.48s and the engineer at about 0.66s.

Ported in `rules/src/combat.ts` (`sweepAside()`, called by
`resolveAreaCast()` in place of the old radial push, and its
`pushedBodies` since 2026-11-12) and `client/src/game-controller.ts`
(`TYPHOON_EFFECT`, spawned in `#castPower` and loaded in
`#preloadEffects`; `#flinches` gives an unhurt pushed unit Damaged;
`#playEventReactions` slides a pushed body in KnockedOutIdle, and
`#currentAnim` keeps it lying until then).

**What a push may enter** (traced 2026-11-12). Every push goes through the
knockback applier `FUN_00450b20`: an attack's knockback, the chieftain's
pull, the scout's AutoKnockback and a cast's sweep. It walks a square at a
time and asks the board's slot `0x8c` (`FUN_00478810`, vtable `0x5211d4`)
about each square, stopping before the first it refuses (`0x450c5b`).
`FUN_00478810(unit, square)`:

- **First, for everyone** (`0x478824`): `FUN_00452fc0` refuses a square
  off the board, or one whose grid cell holds a unit other than the one
  being pushed (slot `0x58`, `FUN_004531d0`, the cell array at board
  `+0x14`). Bodies are in that grid: the move check finds a body to stomp
  through slot `0x54`, which reads the same cell through `0x58`. So **a
  body blocks a push**, standing or lying, the same as a standing unit
  does.
- **Then by the pushed unit's state** (jump table `0x4788b4`/`0x4788c4`):
  - state 9, a body: allowed. So a body goes into any empty square.
  - states 2-5: the move check `FUN_00445430`. It refuses anything but
    state 2. It refuses a square farther from where the unit stands than
    its move range, unless it's a Teleporter-to-Teleporter step. It
    refuses the other side's deploy zone (slot `0xd8`, the same ban moves
    have). No shipped knockbackable unit has a MoveRange under 2, so the
    range never cuts a shipped push short, but the deploy-zone ban can.
  - state 1 (the dock): the deploy-tile check `FUN_00445610`.
  - states 6-8: refused.

Ported in full in `rules/src/combat.ts`: `resolveShove`, `magnetPull` and
`sweepAside` all stop before a body (2026-12-24), whichever side it's on
and whether the unit pushed is standing or a body itself. A push never
stomps: a stomp takes the unit out of the grid (slot `0x80`, called by
`FUN_0044f810` at `0x44f86e`), and a knockout (`FUN_00448ee0`) doesn't. So
a unit already stomped or killed outright is in nobody's way. The
deploy-zone ban (2026-12-18) stops a unit still standing before the other
side's zone, and a body (one the hit knocked out first, state 9 at
`0x449099` before the knockback at `0x4473a4`) is pushed in without it.

### The TF2 train (confirmed 2026-10-25)

The TF2 board has two tracks, down columns 3 and 5. A SendTrain premium
square (type 10, "Send a deadly train plowing through the enemy's
forces") sends a train down the column its `linkTarget` names. The puzzle
parser reads `linkTarget` into the premium tile record's `+0x10`
(`0x48af2b`). Read from raw disassembly:

- **What sends it.** After every action, the executor goes through the
  action's records (`FUN_0042bb40`, `0x42cb8e`-`0x42cc00`). It skips this
  when the action is itself a train (record `+0xc4`), so a train never sets
  off another. It hands each record to `FUN_00435780` with the unit's
  square now (`+0x20`, refreshed from the entity at `0x42cbd5`) and the
  square the record noted when the action first touched the unit (`+0x18`,
  copied from the unit by `FUN_0042a050` as the record constructor
  `0x429eb0` makes the record; a deployed unit's record is made before it's
  placed, so it starts off the board). If the unit now stands on a type-10 square and the two squares
  differ, a train goes. That covers a walk, a shove, a pull, a lunge, a
  swap, a cast's sweep, a deploy and a raise. There's no state check, so a
  body swept onto a square sends one too. Each square is read at that
  unit's turn in the loop, after any earlier train.
- **Whose.** `FUN_00435780` makes a `TrainHazard` entity (looked up by
  that name, `0x43588d`) for the side of the unit on the square
  (`0x4358b8`, `FUN_00456b70`). It runs a CastPower action (type 8,
  `FUN_0042ace0`) by it at (linkTarget, 2) through the executor there and
  then, and queues the record for its visuals.
- **The blast.** It's the CastPower case like any power's. The hazard's
  `<BonusRange X="0" Y="2"/>` is its column. The parser reads `XMin`,
  `XMax`, `YMin` and `YMax` into `+0x184`..`+0x190`, then `X` as -X..X and
  `Y` as -Y..Y (`0x48ffcb`-`0x490025`; all 0 by default, `0x48eb0e`).
  The board's gather (`FUN_00453320`) covers rows yMin - radius to yMax +
  radius and columns xMin - radius to xMax + radius around the square
  aimed at, so it's rows 0-4 of the column, in row order. The TF2 sniper's
  `X="7"` is his row, for attack targeting (see "The TF2 sniper's row").
- **The hits.** Power 400 x the share (`FUN_0044e760`; conservation 1, so
  everyone takes all of it), physical. `AOEFriendlyFire` lets it reach the
  train's own side, but for a unit on the caster's team the case clamps the
  hit, before Defense, to `max(0, min(hit, HP - 100))` (`0x42c58d`-
  `0x42c5b3`). Friendly fire never knocks out its own side.
- **The stomps.** `<Vaporize/>` (`+0x199 & 0x80`) stomps every body in the
  blast (`0x42c469`). `<AutoStomp/>` (`+0x19a & 1`) stomps a body on the
  square aimed at (`0x42c478`) and every unit the hit knocks out
  (`0x42c625`). Both go through `FUN_0044f810` with the train as stomper,
  so they count as stomps and set off Bloodrage for the side that loses
  the body.
- **The push.** knockback="1": the typhoon's sweep (`FUN_00436030`, see
  above), so a survivor in the column goes back toward its own side.
- **Links.** The train runs before the action's own link check
  (`0x42cbec`, then `0x42cc07`), so a medic it damages or takes off the
  board loses its link.

The visuals (`FUN_00435980`, from the CastPower visuals' TrainHazard case
at `0x430194`):

- **The train.** Its node is put at z 1 (`reorderChild` at `0x4359c0`),
  under the squares' overlays (z 8) and every unit. The board gives the
  points of rows 4 and 0 of the column (vtable `0x38`). The train starts
  1.75 times that span behind row 4 (`0x52c2f0`) and runs in a straight
  line to 1.5 past row 0 (`0x52c2e8`): `Sequence(Delay 0, Show,
Spawn(Play clip, blend 0.15, CCMoveTo(1.5s)), Hide, done)`. Row 0 is
  nearest the camera, so it comes in at the top and leaves at the bottom,
  headlight first. Its Play is `Train01` (a 1s jiggle, with
  `TF2_TrainPass.mp3` at 0), then its rest clip, the same frames. Player
  1's train is mirrored by the unit view builder.
- **The switch.** Each SendTrain square has settings.xml's `<puppet>`
  (`Effects/Train/TrainSwitch01`, settings record `+0x44`, `0x48ab6b`)
  built on it at board build: on the tile's point less 14 points
  (`0x52c608`, `0x4765a0`), at the tile's unit z (vtable `0xa8`), white
  (`0x519e70`), looping its Idle, which hides the beacon. As a train sets
  off, `FUN_004774d0` plays the square's Play at once: the beacon spins
  and flashes for 3s.
- **The hits** land 0.8 + 0.1 x (2 - row) after the train sets off
  (`0x430302`, using the row the record noted): 0.6s for row 4, 1.0s for
  row 0, about when the train passes (0.62s and 0.97s).
- **Who it takes off the board** (a record ending in state 10, `0x430425`)
  plays no fall, fade or stomp burst. The visuals stop every action on its
  node as the train sets off (`0x43043d`), freezing its pose, then run
  `Sequence(Delay(hit), CCMoveBy(1.0, (0, -500)))` (`0x43046b`,
  `0x52c66c`): it's carried 500 points down the screen, off the board from
  any row. A knockout still starts the slow motion (`0x4307f7`); a body
  vaporized doesn't. The crystals update 0.7s in, as for any cast
  (`0x4309c0`).
- **When.** The train's record is queued behind the action's (the board
  plays one record at a time), so it sets off as the action's visuals are
  done. A move is done when its walk is: in the original the puppet's
  eased `CCMoveTo(0.3 x trunc(distance))`, then its rest clip and the
  0/0.2s Game-flag delay (`0x449e21`). The remake's walk is
  `MOVE_SECONDS_PER_TILE` x distance, not truncated or eased, and the train
  starts when it ends. A deploy is done when its entrance clip is
  (`0x449c45`). The train's record is done as it ends (1.5s), and the
  next queued one starts then.

`Effects/Train/TrainArm01` (a crossing arm with an `Activate` clip) is in
the data, but neither binary names it or has an `Activate` anim type: it's
unused.

On "Choo Choo" (challenge108) a scout deployed at 0,3 steps onto 1,3: the
train down column 3 takes all five medics. The heavy moves to 2,3 and fires
at 5,3, the scout runs to 4,4 and then onto 8,4, and the train down column
5 takes the four heavies left and the body, for 10 KOs. That's 5 AP only
with the scout's free deploy (`<DeployCost>0`, "gain an AP when
deployed", see "What a deploy costs"), and the remake now wins it.

Ported in `rules/src/train.ts` (`sendTrains`, called by `applyMoveVerbose`
before `endBrokenLinks`), `rules/src/combat.ts` (`resolveAreaCast`'s
`bonusRange`/`autoStomp`/`vaporize` and `CAST_ALLY_HP_FLOOR`),
`client/src/data-loader.ts` (BonusRange, the flags, `<puppet>`,
`linkTarget`), `client/src/game-controller.ts` (`#sendTrains` after a move,
an attack, a cast and a deploy; `#trainRuns`, `#switchPlays`,
`#trainDrags`) and `client/src/render.ts` (`TrainDraw`, `SwitchDraw`). Not
ported: a swap onto a square sends its train in the rules but not on
screen (its "done" isn't traced, and no shipped board puts the ninja near
one). The remake sizes the train by the tile it's over, as it does every
puppet; the original draws it at one -hd pixel per unit.

### Where dock items can be played (confirmed 2026-09-26)

**`<DeployInfo>`** is parsed by `FUN_0043c0a0` into a record at
`EntityTypeInfo+0x214`:

- `+0x4` is the kind: 0 DeployZone, 1 Unit, 2 GameBoard, 3 RemoteDeploy
  (default −1).
- `+0x8` is the relation: 1 ally, 2 enemy, 0 either (the default).
- `+0xc` holds flags:
  - bit 0: must be alive (set by default, cleared by `allowDead`)
  - bit 1: must be dead (`dead`, which also clears bit 0)
  - bit 2: `damaged`
  - bit 3: crystals allowed (`victoryUnit`, read as true/false, off by default)
  - bit 4: `allowVictoryUnitSpotOverride` (let a `spottingBuff`'d crystal through)
  - bit 5: `TEMP_TF2_structureRemoteDeploy`
  - bit 6: `DisallowDeployZone`

**The type flags these checks read**, mapped from the stat loader:

- `+0x199`: `& 0x2` equippable (cleared by `NotEquippable`), `& 0x4`
  `VictoryUnit`, `& 0x20` `CanDualWield`, `& 0x40` `CanBeDeployedTo`.
- `+0x19c`: `& 0x1` `OverrideEquippableFlag`, `& 0x2` `ReplaceEquip`,
  `& 0x4` `MultiEquip`, `& 0x40` `IgnoresEquipClassRestrictions`.
- `+0x1f0`: `DeployToEntityState`.

**Which check applies.** The action dispatcher `FUN_00444720` picks one by
the dragged item's type (`EntityTypeInfo+0x8`: 0 unit, 1 gear, 2 buff,
3 power):

- **Power**: only `FUN_004458e0`. For a GameBoard power it accepts every
  tile, occupied or not. For a Unit power it needs a unit on the tile, of
  the right relation, not a crystal (`FUN_0044eae0`, "in its player's victory
  list") unless bit 3 is set, and alive or dead per bits 0/1
  (`FUN_0044e5f0` is "state isn't 9 or 10"). That's the Pulverizer (any
  standing enemy or enemy crystal) and the TF2 respawn token (a knocked-out
  ally, not a crystal).
- **Gear or buff dropped on a unit**: the equip check `FUN_0044b7d0`.
  1. The target must be equippable, or the item must have
     `OverrideEquippableFlag`.
  2. The relation must match. For an ally item with `damaged`, the target
     must be below full HP (`FUN_0044dfb0` ≠ 1.0).
  3. The slot check `FUN_0044b8d0` must pass. It refuses if the unit already
     carries an equipped item of the same type, or (gear only) of the same
     `EquipCategory` string, unless the unit is
     `IgnoresEquipClassRestrictions`. Either refusal is lifted if the item
     has `ReplaceEquip` or `MultiEquip`.
  4. A knocked-out target is only allowed if the item has `CanRevive`.
  5. The target must be a unit.
- **A unit, or a board-placed unit like the bamboo**: the tile check
  `FUN_00445610`. The tile must be empty or hold a knocked-out body. A tile
  holding a `CanBeDeployedTo` unit (the phantom) also qualifies, and so does
  one holding a unit in the item's `DeployToEntityState` (the wraith onto a
  knocked-out unit) as long as it isn't a crystal or in the other side's
  deploy zone. After that: DeployZone kind means your own deploy zone, and
  GameBoard kind means any tile, except either side's deploy zone with
  `DisallowDeployZone` (the bamboo).

**The Pulverizer**'s effect comes from its data: 600 physical,
`AOEOnlyAgainstCrystals` (the executor zeroes the radius unless the target
is a crystal), `AOEDamageConservation` ⅓ for the splash, and
`DestroyInventoryClass="Gear: Armor"` (matched against the item `<Class>`). Aimed at a
crystal, its whole blast also takes the crystal squares' bonus (see
"Spells too" under the crystal squares).

Ported in `client/src/deploy-targets.ts` (targeting), `rules/src/combat.ts`
(`resolveAreaCast`'s `primaryTarget`) and `rules/src/heal.ts`
(`resolveItemHeal`, for the consumables' `<Effect type="heal">`; the potion
revives at 1000 × 0.1). The wraith's deploy onto a body is ported too
(see "Wraith consume"), and so is the TF2 respawn token (see "The TF2
respawn token"). Not ported: the other unit-deploy extras (phantom,
bamboo), `RemoteDeploy`, and the spotting-buff crystal override.

### Hit reactions and big attacks (confirmed 2026-09-27)

Raw x87 disassembly of the action-visuals builder `FUN_0042d720` and the
anim resolver `FUN_004492a0`, not the Ghidra C. Anim type ids are from the
string table in `FUN_00404120` (`steam_idle_anim_decompiled.c`): Attack 9,
AttackBig 10, AttackMelee 11, AttackThrow 14, Damaged 15, DamagedUpgrade
16, DamagedMagic 17, DamagedMagicBig 18, AttackBigMelee 39. There is no
physical "DamagedBig", and the choice never looks at the target's HP.

- **Big attack** (`0x44945d`, and the same test inline at `0x42e2a0`):
  `effective Power >= base Power × BigAttackMultiplierThreshold`. Effective
  Power is `FUN_0044d140`. The threshold is a float32 at type-info `0x194`,
  1.6 on the nine TF2 units and 2.5 by default (`0x52c22c`, stored by the
  EntityTypeInfo constructor at `0x48eb08`). Bit 4 of a bit set on the
  action (words at `[action+0x80]`, size `[action+0x90]`) also forces a big
  attack, and `[action+0x30] > 0` replaces effective Power. Both are on
  the attacker's own hit record (2026-10-12, see "The axe thrower's
  cut-down bonus"). `+0x30` is its Power before the attack, and bit 4 is
  set by the Shaolin ComboCapable branch.
- **Attacker's clip** (`0x42e546`): `rangedAnim` for a ranged hit,
  `meleeAnim` for a melee one, else Attack, then `FUN_004492a0`. When the
  attack is big, its Attack/AttackMelee case (`0x449422`) turns Attack into
  AttackBig, and AttackMelee into AttackBigMelee if the puppet has one or
  AttackBig if not. AttackThrow falls to the default case and is never
  big. When the attack isn't big, the same case returns AttackUpgrade (13)
  for a dual-wielding unit. It tests byte `0x18c` of the unit (reached
  through its `+0x18` sub-object's vtable slot 2, `0x4e1460`, which just
  returns `[this+4]`). Equipping gear (`FUN_0043fae0`) sets that byte, and
  unequipping it (`FUN_00440010`) clears it, when both the unit's type and
  the gear's type carry `<CanDualWield/>` (type-info `0x199` bit `0x20`).
  In the shipped data that's the ninja and the gunner - the only two
  puppets with an AttackUpgrade clip - and the `weapon` and `tf2-gun` gear.
- **Projectile** (`0x42e75f`-`0x42e7a6`): only a hit that counts as ranged fires
  one - farther than one tile, or adjacent from a unit with `MaxRange > 1`
  and no `meleeAnim` (the same flag that picks `rangedAnim` above). A big
  attack uses `<ProjectileInfoBig>` (type-info `0x20c`) when the unit has
  one - only the TF2 pyro, a fireball - and fires nothing when the
  projectile has `<HideForBigAttack/>` (ProjectileInfo `0xe0`; the archer
  and the impaler).
- **Flinch** (`0x42edff`), for a unit whose HP went down: if the attacker's
  DamageType (`0x160`) is magic, it plays DamagedMagic, or DamagedMagicBig
  when the attack was big. Otherwise `FUN_0044d5d0` (the physical blocked
  fraction, `min(1, Defense × 0.01)`) is compared against the float32 `1e-6`
  at `0x519ed8`: at or above it plays DamagedUpgrade, below it plays
  Damaged. A hit that took no HP plays Damaged (KnockedOutIdle on a body)
  only if `FUN_00429d90` passes. It compares the record's two positions at
  `+0x18`/`+0x20`, so most likely it means the unit was moved. Otherwise
  it plays nothing.
- **Hits and the damage number**: every `<Tag Type="Attack">` in the
  attacker's clip is a hit. `FUN_00498590(clip, 4)` collects them
  (`0x42e699`) and `FUN_004366c0`, a vector insert at the front, stores the
  gaps between them first to last (`0x5a13cc`). The ranged branch fires a
  projectile at each (`FUN_00432a10`, `0x42e7ac`), so the gunner's big
  attack is five shots. A copy of the list (`FUN_004362a0`, into
  `0x5a13bc`) times the target's reactions. With more than one hit,
  `FUN_0044af60` (`0x42eebf`) chains a delay and a replay of the chosen
  flinch per hit - plain Damaged when the last is a KO or death fall - and
  the knockback, final reaction and the `HealthFull` look update
  (`FUN_0043d580` -> `FUN_0049acf0`, with `trunc(HP fraction x 100)`) wait
  for the last. The projectile's travel is added to the first gap there
  (`0x42ecf2`), or, for a single hit, to its delay (`0x42ecf8`). The
  damage number is `FUN_00482b30`: it takes the next of the HUD's 10
  pooled `damageflyout` labels (`+0x164`, round-robin at `+0x18c`) and
  shows the HP change after that delay + 0.12s (`0x52c688`, `0x42f051`;
  another 0.2s if the attacker hit itself). With several hits the delay is
  just the last tag's time, without the travel.
- **Knockback travel** (`FUN_00449820`, the reaction player's clip-type
  switch): a knocked-back unit moves as it reacts, not after.
  - A flinch (types `0xf`-`0x12`, `0x44a49a`) runs
    `Sequence(Delay(hit), Spawn(move, flinch clip, bar update))`, so the
    flinch, its sound and the move start together. The move is
    `CCEaseInOut(CCMoveTo(t), 2)` (`0x4497f0`, rate at `0x52c12c`).
  - `t` comes from `FUN_00431590` and the attacker's AttackInfo
    (type-info `0x204`): 0.1s (`0x519e90`) normally and for a cast with no
    attacker; 0.6s (`0x52c250`) with `arcingKnockback` (`0x73`); with a
    `MagnetRange` (`0x18`) 0.3s (`0x519e50`), or 1s when the attacker
    moved in the same action (`FUN_00435c60`, the chieftain's Intercept).
  - A single-hit arcing knockback is instead a
    `Spawn(CCJumpTo(t, 60pt high, 1 jump), CCRotateBy(±360°))`: the unit
    hops and spins once (`0x44a588`). The multi-hit path (`FUN_0044af60`)
    uses the eased move for every attacker. The jump moves it across
    evenly while lifting it 4·60·f·(1 - f) points. The turn is +360°
    (clockwise) toward a tile with a larger x and -360° otherwise
    (`0x44a558`), about the node's position (the custom
    `nodeToParentTransform` rotates by -θ there, `0x10004ab1`), so its
    health bar and auras, children of the node, go round with it. Ported
    2026-10-11 (`hit-reaction.ts` `arcingHop`, `RenderState.unitHops`):
    before, the remake only eased the annihilator's survivors across.
  - A KO fall (`0x13`/`0x14`, `0x44a6b8`) always moves in 0.1s. A death
    (`0x15`) doesn't move at all: it fades where it stood.
  - **When a moved unit reacts: the Ability tag** (confirmed 2026-10-04).
    The tag parser `FUN_0049c650` knows a sixth tag type, `Ability` (type
    5, getter `0x49c640`). Next to the `Attack` tags, the attack visuals
    gather the played clip's `Ability` tags (`FUN_00498590(clip, 5)` at
    `0x42e70f`) and keep the first one's time (`[esp+0x60]`, -1 when
    there's none). Its one reader is `0x42eedd`: for a hit record whose
    two positions differ (`FUN_00429d90` at `0x42eed2`, i.e. the unit was
    knocked back) and an Ability time of 0 or more, the reaction
    (`FUN_00449820`: the flinch or fall, the move, and the `HealthFull`
    look update in its `Spawn`) is delayed by that time instead of the
    hit's. The damage number (`FUN_00482b30`, hit + 0.12s) and the health
    bar (`FUN_00435070`, see "Health bars: when they show") keep the hit's
    time. That's the
    impaler's yank on her rope: her Attack lands at 0.6s but has
    `<Tag Type="Ability" Time="1.0"/>` (2.0s on AttackBig), which is when
    her throw sound and her `HeadYell01` face pull the target in. The
    chieftain (0.6s) and the Shaolin poisoner (1.0s, no knockback) have
    them too. The multi-hit branch (`FUN_0044af60`, `0x42eebf`) is taken
    first and ignores it; no clip with Ability tags that the remake plays
    has more than one hit. Ported in `client/src/puppet-loader.ts`
    (`abilityTagTimes`) and `#playEventReactions`' `shoveDelay`.
  - **The damage number's tile.** `FUN_00482b30` is handed the defender
    node's `getPosition()` (vtable `+0x44`, `0x42f057`) as the visuals are
    built, before any knockback move has run, so the number shows on the
    tile the unit was struck on. The remake puts it on the unit's new tile
    instead. Not changed yet: the challenge suite's numbers are labelled
    by the unit standing on their tile.
  - **A moved unit's premium ring** (confirmed 2026-10-04). The only live
    path that sets a premium-square ring is `FUN_0043f5c0(on, ?, delay)`,
    which looks up the premium tile at a position (`FUN_0048b180`) and
    maps its type to aura slot 2, 3, 4, 5, `0xe` or `0x18`. For a hit
    record, `FUN_0043f530(record, delay)` takes the ring at the old tile
    (`+0x18`) off when the unit moved, then puts the new tile's (`+0x20`)
    on, or takes it off for a unit now in state 9/10. The attack visuals
    call it at `0x42f016` with the hit's delay (`[esp+0x14]`), not the
    Ability-tag time. So a knocked-back unit's ring and its entrance chime
    change as the hit lands and the unit starts to slide: 0.1s before it
    lands, and for the impaler, at the harpoon's hit, before her yank pulls
    it across. A knocked-out unit keeps its ring until then too. The same
    switch in `FUN_0042af30` is only the undo/reset snap (`FUN_00457a90`).
    Ported in `client/src/game-controller.ts` (`#premiumRingHeldUntilMs`).
- **Clip playback speed**: 1:1. The action that plays a puppet clip
  (`FUN_00497870`) is a `CCActionInterval` whose `initWithDuration` is the
  clip's own length (`FUN_00493ab0`'s `+0x10`), with a 0.15 stored beside
  it (`0x519e40`, probably a blend time). So a clip's keyframes, `Attack`
  tags and `PlaySound` tags all run on real seconds, and a big attack's one
  long sound doesn't have to line up with its hits: the orc warrior's
  `ORC_Warrior_Special.mp3` packs its clashes into its first ~1.2s while
  the clip's seven hit tags run from 0.5s to 2.5s, in the original too.
  The data also gives the TF2 engineer's wrench `AttackBigMelee` the
  shotgun's `TF2_Engineer_Attack_Main.mp3`, and its shotgun `AttackBig`
  the dwarf engineer's `DWF_Engineer_BigAttack.mp3`.
- **How a `PlaySound` tag plays**: the puppet's tag player `FUN_00499510`
  collects the tags crossed this frame (`FUN_00498650`) and switches on
  each one's type (PlaySound 1, SpawnEffectGroup 3, Attack 4). A
  PlaySound goes, by name, to `FUN_004aaf20` (`positional="true"`, panned
  by screen x in `FUN_004ab060`; no shipped tag sets it) or `FUN_004aae40`;
  only a `loop` one is kept on the puppet (`+0x13c`) to stop when the
  puppet goes. The tag reads `positional` and `loop` (`0x49803c`) with the
  engine's bool reader (`0x41d1c0`): `true` in any case or `1`. Both
  players first look the name up among the sound sets (`FUN_004aba10`, the
  map at `0x5a0a04`) and play the name as a file when it isn't one.
- **Sound sets** (`sound/SoundSets.xml`, 17 sets): a name like
  `Game_Damage_Opponent`, `ORC_Damage`, `Damage_Crystal` or
  `Mx_Stinger_Taunt_Random` stands for a set of files. Every non-file name
  a puppet tag uses is one, except the poisoner's `SHL_Death.mp3`, which
  plays as a file that doesn't exist. The parser `FUN_004ab450` reads each
  `<Sound>`'s `filename`, `weight` (an int), `volume`/`volumeMin`/`volumeMax`
  and `pitch`/`pitchMin`/`pitchMax`: `volume` sets both ends of the range
  and the Min/Max attributes override either end, `pitch` likewise. A
  variant starts at weight 1 and volume and pitch 1 (`0x4ab7c6`); a set's
  `minTimeBetweenPlays` starts at 0 (`0x4abb36`). The chooser
  `FUN_004ab8f0` plays nothing if the set last played less than
  `minTimeBetweenPlays` seconds ago (`timeGetTime`, real time), otherwise
  picks a variant in proportion to its weight. `FUN_004ab510`/
  `FUN_004ab5f0` then play it at a volume and pitch picked at random from
  its ranges (`setEffectVolume`, `setEffectPitch`). Pitch is the OpenAL
  source's, so it changes speed as well.
- **Preloading and the loading screen**: the audio engine preloads its
  sounds unless the "disable preloading sounds" preference (string at
  `0x51da4c`, read at `0x506a82`) sets `setDoNotPreloadSounds`
  (`0x4d80ed`). Startup also preloads a handful of effects by name
  (`0x40537c`) and the music (`preloadBackgroundMusic`). While a game
  loads, the window shows `html/UI/LoadingScreen_Full.png`, a
  window-sized hourglass over a translucent black vignette, which
  `0x4db841` loads into the texture cache.
- **Effect puppets' sounds**: the explosions (`BazookaImpact01`,
  `Grenadier01`/`02`, `Annihilator01`/`02`, `DemoExplosion01`/`02`,
  `SoldierExplosion01`), the doors, the premium-square rings, the
  win/lose celebrations and the orc axe projectile all carry their own
  PlaySound tags, played like a unit's. The premium ring's Play clip is
  the landing sound. settings.xml's `<activationSound>` (type-info `+0x60`)
  is read by the loader (`0x48abde`) and freed by the destructor
  (`FUN_0048a5f0`), and nothing else touches it.
- **Tile throw and land sounds**: the refill's per-tile callbacks
  `FUN_00455170` and `FUN_00459be0` play the sets `Game_Tile_Throw_To_Rack`
  and `Game_Tile_Land_InRack`, then re-pitch them to `1 + 0.1n` and
  `1 + 0.07n`. They're scheduled from `FUN_00459740`, which walks the
  rack's children in order and throws each new tile at
  `delay + 0.3 + 0.15n` seconds. `n` starts at the rack node's child count
  and drops by one per tile thrown (`0x4598b3`, `0x459b3c`), so the last
  slot flies first, at the lowest pitch. The rack's child count isn't
  pinned down yet.
- **Big attack banner** (`FUN_0042d720` from `0x42f2f0`, drawn by
  `FUN_00483570`): a big attack - not an ability action (`FUN_00435d10`) -
  shows its name over the attacker as it starts. The loader stores
  `Entity_<name>_PowerAttackDisplayName` at type-info `0x250` and
  `AltPowerAttackDisplayName` at `0x26c` (`0x490995`/`0x490a4d`; `0x234`
  is `ShortHelp`, `0x288` `ClassDisplayName`). The alternate name is used
  for a melee hit from a unit whose `meleeDamageMultiplier` isn't 1 (the
  archer's "Wasted Scroll") or when an `<AttackInfo Intercept>` attacker
  (`0x1c`, the chieftain) moved. The text is the name plus `!`, or
  `<Big Attack>!` if it's empty, in a `CCLabelBMFont` of `BigNotify.fnt`
  tinted `(255, 255, 110)`. It goes on the flyouts' layer at z 1000,
  centred 5 points below the attacker's position and kept 6 points inside
  the screen. Its sequence, with the duration 1.0 passed in: show, a
  `CCMoveBy (0, -15)` over 0.5s under `CCEaseExponentialOut`, 0.5s hold,
  `CCFadeTo 0` over 0.2s, remove. Units with no name in the strings file
  (the crystals, spider, TF2 buildings, train, bamboo) are assumed to look
  up an empty string.
- **Rest pose** (`FUN_004492a0`'s Idle case, `0x449306`): the HP fraction
  (`FUN_0044dfb0`, HP over max HP as a float32) goes to `FUN_0044e610`,
  which answers "weak" at or below 0.5 (`0x51f190`), or 0.25 (`0x52c1cc`)
  for an `<Inanimate/>` type (type-info `0x19e` bit 3) or a puzzle unit
  placed with `victoryHealthPool="true"` (the preplace parser stores it at
  `+0x28`, and puzzle setup `FUN_00477630` adds the unit to its player's
  list, checked by `FUN_0044eae0`). Weak plays IdleWeak, a fraction of 1 or
  more plays IdleFull, and anything between plays Idle.

Ported in `rules/src/queries.ts` (`isBigAttack`),
`client/src/hit-reaction.ts` and `client/src/game-controller.ts` (the
ranged flag, `<ProjectileInfoBig>`, `HideForBigAttack`, the multi-hit
schedule, the rest-pose thresholds) and `client/src/big-attack-banner.ts`
(the banner; the chieftain's charge isn't modelled, so it never takes its
alternate name). Not confirmed: whether the chain bolt is gated on the ranged
flag too (every chain unit passes it, so it doesn't matter for the shipped
data), whether the big-attack and flinch checks read the state before or
after the hit applies (the port reads it before), and what the original
plays for a puppet with no clip for the chosen type. The crystals and the bamboo only
ship Damaged, and the port falls back to it.

### Crystals, defeat clips and when the ending starts (confirmed 2026-10-04)

- **Health looks**: `FUN_0049acf0(puppet, percent)` gives a puppet one
  health category. It is `HealthFull` at 100, `HealthMiddle` above 50,
  and `HealthWeak` at 50 or below. `percent` is `trunc(HP fraction x 100)`,
  with the fraction held as a float32, so 51% of a crystal's 9000 comes
  out at 50 and looks broken. The bar update (`FUN_0043d580`) sets it, and
  so does making the puppet (`FUN_0043e260`). Only the crystals and the
  bamboo blocker have `<Replacement category="Health...">` parts. The
  large crystal swaps its gem for a cracked one at HealthMiddle. At
  HealthWeak it drops the gem and its sparkles and shows seven break
  pieces instead.
- **Defeat clips**: the anim resolver's Defeated case (`FUN_004492a0`,
  `0x449594`) draws a random float32 and steps down float32 cut-offs.
  Above 0.9 it plays Defeated5, above 0.75 Defeated4, above 0.55 Defeated3,
  above 0.3 Defeated2, and otherwise Defeated. That's 10/15/20/25/30 in a
  hundred from Defeated5 down, not one in five each, so Defeated5 is the
  rarest. Winners cheer without a draw.
- **Crystal destruction**: `FUN_00432490` handles the crystal-hit visuals.
  The attack visuals call it (`0x42f244`) for a VictoryUnit that was hit,
  with the hit's delay. On a knockout it spawns
  `Effects/CrystalDestruction01` in front of the crystal (`0x4329f2`). On
  every hit it also throws CrystalShard particles, which the remake doesn't
  draw yet.
- **When the ending starts** (confirmed 2026-10-05): an action's
  knockouts only reach the puzzle triggers when its record finishes, and
  a record finishes when its acting entity says it's done.
  - The "done" call is a `CCCallFuncND` with selector `0x4367f0`, the
    entity as its data, and the Game (global `[0x59edb8]`, or the
    entity's `+0x20`) as its target. It calls the Game's slot 4
    (`FUN_00456c50`, vtable `0x52082c`). That goes through the pending
    records (`+0x50`) and hands each to `FUN_0042a920`, which finishes the
    one whose acting entity's id (`+0x1c`) matches the entity's `+0x24`.
    Finishing marks it done (`+0x78` = 6), passes it to `FUN_0049f7b0`
    (the triggers' onKO slot `+0x18` and onStomp `+0x1c`), then starts the
    next queued record's visuals. A trigger's results run at once.
  - **An attack**: the reaction player's attack case (`FUN_00449820` at
    `0x44a019`) runs the attacker's whole sequence. In order: a 0.05s
    `CCScaleTo` (`0x52c1c8`) spawned with an instant pose set; a 0.01s
    turn to face the target (`FUN_00449720`, `CCScaleTo` of `0x519ee4`);
    the attack clip spawned with an eased move (distance x 0.15s, 0 for an
    attacker that stays put); a 0.01s turn back; a `CCDelayTime` of 0.01s,
    or 0.4s (`0x51f070`) for an `arcingKnockback` attacker; then the "done"
    call. That's the clip plus 0.08s from the action's start, or plus
    0.47s. When the clip's action stops (`0x497bb0`), the attacker drops
    into its rest clip (`+0x34`, 0.15s blend), so it shows IdleFull for
    those last moments before it cheers.
  - **A power cast**: the cast case runs `CCDelayTime(2.0)` then the "done"
    call on the cast's own tile (`0x4301a8`), however its hits land. The
    train hazard (`TrainHazard`) goes through `FUN_00435980` instead.
  - **A heal**: the healer's Ability goes through the reaction player's
    Ability case (`0x44aa27`), which builds its "done" call at `0x44aa47`
    and puts it at the end of the sequence decoded in the raise's notes
    ("When it finishes"): the 0.05s scale, the 0.01s turn, the Ability clip,
    the 0.01s turn back, the prologue's delay (taken as 0). So an
    `onUnitHealed` win starts 0.07s after the healer's Ability clip, however
    long the crosses and number keep floating.
  - **A dock item's equip** (confirmed 2026-11-11): executor case 6
    (`0x42c159`) equips it with `FUN_0044bef0`. Whatever the item, that
    ends by setting the item entity's state (`+0x30`) to 7 unless it is
    already 7 or 10 (`0x44c3a0`-`0x44c3dd`). That includes a one-use buff
    (ConsumeType Use, 0), which `FUN_0044c630` takes off its unit first
    (`0x44c38c`). The Equip case of the visuals then branches on that state
    (`0x42fa2d`), running a sequence on the item's tile node whose last
    step is the "done" call:
    - Not gone (7), the branch a local equip takes (`0x42fc6b`): the tile
      moves to the unit's position. Then `CCScaleTo(0.1, 1.2)`,
      `CCDelayTime(0.2)`, `CCSpawn(CCScaleTo(0.15, 0), CCFadeTo(0.15, 0))`,
      `CCDelayTime(0.5)` and the "done" call (`0x42fcaa`). That's 0.95s.
      A gear item (`<Type>gear</Type>`, type `+0x8` = 1) also gets
      `Effects/GearUpgrade01` (`0x42fe57`).
    - Gone (10, `0x42fa3a`): the tile moves onto the unit's node, centred
      at z + 1000. Then `CCDelayTime(0.1)`, a 0.5s
      `CCSpawn(CCEaseOut(CCFadeOut(0.5), 2), CCScaleTo(0.5, 1.2))`,
      `CCDelayTime(0.5)` and the "done" call (`0x42fbae`). That's 1.1s. The
      only writers of state 10 are `FUN_0044f810` (bodies), the cast case
      (`0x42ca57`) and `Graveyard`'s slot 43 (`0x4861a0`); none of them
      runs in an equip.
    - The `<Type>` parser (`0x490b70`) numbers unit 0, gear 1, buff 2,
      power 3. `FUN_0044bef0` takes its heal and consume path only for a
      buff (`0x44c091`).
  - All of this runs on the scheduler, so a knockout's slow motion
    (below) stretches it.
  - `<victory/>` is `FUN_004a0710` -> `FUN_00482260`. That stops the
    music, makes the celebration puppets if needed (`FUN_00481f30`) and
    starts both on Play. In the same call it sets every unit that isn't
    knocked out or gone, and doesn't have type flag `+0x199` bit 4, to
    Cheer (the winner's) or a Defeated variant, with a 0.15s blend and a
    random start. Nothing waits. The only delay, a 5s `CCCallFunc`
    (`0x482b20`), is behind a game flag (`+0xa84` bit 8).
  - So a void monk's or necromancer's winning blow leaves a crystal about
    a third of a second into its 2.46s KO, a little over a second after
    the hit counting the slow motion.
  - Not traced: when a move or deploy finishes (they have their own "done"
    calls, at `0x449cd4` and `0x449c06`).
  - The remake still starts the attack clip as the action starts. The
    original starts it 0.06s in, after the scale and the turn, while the
    hits still count from the action's start.
- **Knockout slow motion**: the game runs at a tenth of its speed for 0.8
  real seconds from the hit, then at full speed again. The attack and
  cast-power cases of `FUN_0042d720` (`0x42f29d`, `0x4307f7`) call
  `FUN_00484520(0.1, 0.8, delay)` for every hit record whose after-state
  (`+0xc`) is 9 (knocked out) or 10 (gone), so a dying phantom counts. A
  corpse stomp's record takes the burst branch and skips it, and the
  cast case skips a unit that was already a body (`+0x8` of 9).
  - `FUN_00484520(scale, seconds, delay)` does nothing while a slow-down
    is on (the flag at `+0x27c` of the object at `0x59edbc`) or for a scale
    of 0. Otherwise it stores the scale at `+0x274` and scale x seconds at
    `+0x278` and schedules `0x484580` after `delay`.
  - `0x484580` sets the flag and writes the scale into the shared
    `CCScheduler`'s `m_fTimeScale` (`+0x14`). That setter is inline in this
    cocos2d, which is why no import names it. Then it schedules
    `0x4845e0` after scale x seconds, which puts the time scale back to 1
    and clears the flag.
  - `CCScheduler::tick` (`0x10066120` in `libcocos2d.dll`) multiplies the
    frame's time by `+0x14` before running every timer and action, so
    everything slows: puppets, moves, delays, the celebration, and the
    reset timer itself. Its 0.08 scaled seconds take 0.8 real ones. Only
    starting and leaving a game (`0x4b3b5e`, `0x4b60f1`) also set it to 1.
    The victory doesn't.
  - `delay` is the record's one delay (`[esp+0x14]`). That's the hit's own
    time, plus the projectile's travel for a single hit, plus the chain
    hop. For a volley it's the last tag without the travel, and for the
    impaler it's the spear landing, not the yank.
  - Calls before the slow-down starts reschedule its pending timer.
    `CCScheduler::scheduleSelector` only replaces an already-scheduled
    timer's interval (`0x10064732`), keeping its elapsed time, so the last
    knockout of an action decides when it starts. A knockout during the
    slow-down adds nothing.

  Ported in `client/src/game-controller.ts` (`KO_TIME_SCALE`,
  `KO_SLOW_MOTION_SECONDS`, `#slowDown`) and `client/src/hit-reaction.ts`
  (`HitSchedule.delay`). Before this, the remake ran the board at half
  speed for the whole length of the fall, which stretched a crystal's
  2.46s KO to almost 5s. Not confirmed: the remake orders a blast's hits
  as the rules list them, which may differ from the original's records
  when a cast's columns land at different times.

Ported in `client/src/game-controller.ts` (`healthCategory`,
`defeatedAnim`, `CRYSTAL_DESTRUCTION_EFFECT`, `#actionEndsMs`,
`ATTACK_LEAD_IN_SECONDS`, `ATTACK_FOLLOW_THROUGH_SECONDS`,
`CAST_ACTION_SECONDS`; a heal's from 2026-11-11, with
`ABILITY_FOLLOW_THROUGH_SECONDS`, and a dock item's, `EQUIP_ACTION_SECONDS`).
Any other action still waits for every fall and fade to finish, as before.
`GearUpgrade01` is ported too (2026-12-31, `GEAR_EQUIP_EFFECT`): the Equip
case spawns it through `FUN_00434ff0` with no delay and no flip, at the
unit's position and its own z (`0x42fe14`-`0x42fe57`).
A heal that staples gear on (the TF2 engineer's) goes through the Heal case,
which has no sparkle. Test board: `sandbox.html` → "Gear upgrades"
(`Puzzles/sandbox-gear.xml`). Not ported: the item tile's own pop and shrink.

### iOS screen navigation (confirmed 2026-09-27)

From `Payload/itactics.app/itactics` (1.4.7, ARMv7, decrypted: `cryptid 0`;
built with the iOS 8.1 SDK, `MinimumOSVersion` 6.0). The binary is
stripped, so plain functions are named here by the log strings they print.
It builds each selector's address from a `movw`/`movt` pair plus
`add rX, pc`, which `otool -tV` doesn't resolve. Resolving those against
`__objc_selrefs`/`__objc_classrefs`/`__cfstring` (file offset = address

- 0x4000) shows which method makes each call. The menus and the board are
  screens on the app delegate's `mNavigationController`, a stock
  `UINavigationController`:

- The main menu's buttons push their screens with `animated:YES`
  (`gamesButtonPressed` at `0x2afb06`; `challengesButtonPressed` pushes a
  `TutorialViewController` titled "Challenges", flag set at `0x2b0960`).
- In that list, a row pushes a sub-list (another `TutorialViewController`)
  or a locked pack's store page (`ChallengePackDetailsViewController`). A
  puzzle row calls the "createGamePuzzle" function at `0x260570` with
  `animated` 1 (`0x31c412`), which pushes a new `CocosViewController`, the
  board. The first-run tutorial also passes 1 (`0x3370c8`); a call from
  the game itself passes 0 (`0xde040`), so a board replacing a board
  doesn't slide.
- The board's back, `-[CocosViewController goBack]`, pops with
  `animated:YES` (`0x27e546`); `-[itacticsAppDelegate gotoMainMenu]` pops
  to the menu with `animated:YES` (`0x2a6b5e`).
- Before pushing a board, "createGamePuzzle" and "gotoGame" (`0x25f2b0`)
  call `0x260a48`, which takes any board already on the stack off with
  `animated:NO`.
- An online game opens differently: `-[GamesViewController gotoGame]`
  presents it modally, transition style 0 (cover vertical, rising from the
  bottom).
- Nothing in the game replaces the stock animation. The only
  `navigationController:animationControllerForOperation:...` and
  `setAnimationTransition:forView:cache:` users are in the bundled ad code
  (Axonix), and its `CATransition` uses are fades on images and buttons. So
  what a push or pop looks like is drawn by iOS itself, and depends on the
  iOS version the app ran on.

### iOS board loading (confirmed 2026-09-28)

How the iPad app gets from the challenge list into a board, and what it
shows meanwhile. Same binary and method as "iOS screen navigation".

- **From the challenge list, no indicator: the board is built, then it
  slides in.** "createGamePuzzle" (`0x260570`) builds the game (a new
  game object, the puzzle loaded into it) synchronously, clears any board
  on the stack (`0x260a48`), makes a `CocosViewController`, gives it the
  scene-building function (`setCreateSceneFunc:` just stores it) and
  pushes it animated. Pushing loads the controller's view, and its
  `viewDidLoad` reads the stored function out of the controller
  (`0x27e1ee`), calls it (`0x27e1f8`) and hands the new scene to cocos2d's
  director (`0x20106c`), all before the slide starts. The board's art and
  puppets load then, blocking (cocos2d's texture loads are synchronous), so
  the tap freezes the list for a moment and a finished board slides in.
  `viewDidLoad` also hides the navigation bar and adds the app's one
  shared `EAGLView`; `viewWillAppear:`/`viewDidAppear:` only log.
- **Next and Retry swap boards in place, behind a "Loading Game..."
  indicator.** Two near-identical functions, `0x336054` (the challenge
  index + 1: Next) and `0x33610c` (the same index: Retry), read the
  current division and index (`0xe2854`, `0xe2844`) and call `0xddf64`.
  That shows the board screen's progress indicator
  (`showProgressHUDWhileExecuting:target:message:doneAction:`, through the
  helper `0x261984`) with "Loading Game..." (localised through
  `0x27ffe8`). Its work step `0xde004` does nothing - it's there so the
  indicator is up before the heavy part. Its done action `0xde014` calls
  "createGamePuzzle" with `animated` 0, so the old board is taken off and
  the new one put on without a slide.
- **The indicator** is `MBProgressHUD` (an early, 0.4-era version), with
  Robot's changes. `-[MBProgressHUD initWithFrame:]` sets opacity 0.8,
  margin 23 (stock 20), `dimBackground` YES (stock NO), offsets, grace and
  minimum show time 0, and the label font from Robot's added
  `+getDefaultLabelFont`. `-[itacticsAppDelegate initGameComplete]` sets
  that to `[UIFont fontForHeightWithName:@"BlambotFXProHeavyLowerCapsBB"
height:40]` (`0x2a60a2`). `fontForHeightWithName:height:` is Robot's
  `UIFont (RobotAdditions)` (`0x2d70f8`): with `autoScale` off it takes the
  largest size, stepping down from the height by 0.5, whose `lineHeight`
  fits. The font's hhea metrics (ascender 750, descender -250, no gap, 1000
  units) make its line height equal its size, so it's Blambot at 40pt.
  - `drawRect:` (`0x2b58a8`) dims the whole screen with a radial gradient,
    clear at the centre to black at 75% (`0x722ba0`: locations 0/1,
    colours 0,0,0,0 and 0,0,0,0.75) at a radius of the view's smaller
    side, drawn on past it. It doesn't draw the stock dark rounded box:
    it draws `data/UI/LoadingBarParchment.png` in a 263x125 rectangle,
    centred (`round((w - 263) / 2)`, `round((h - 125) / 2)`).
  - The spinner is iOS's own large white one
    (`initWithActivityIndicatorStyle:` 0, `0x2b283c`).
  - `layoutSubviews` (`0x2b360c`) makes the label white with a black
    shadow offset (1, 1) (`0x2b3b98`-`0x2b3c2a`). It caps the label's
    width at 263 - 2 x margin = 217 (`0x2b39ee`), with
    `adjustsFontSizeToFitWidth` on, so the text shrinks to fit. The
    spinner and label stack as in the stock layout (4pt between them), the
    pair centred on the screen.
  - It fades in and out over 0.3s (`showUsingAnimation:`,
    `hideUsingAnimation:`).

### iOS end-of-challenge card (confirmed 2026-09-29)

The card a finished challenge brings up, from the same binary and method
as "iOS screen navigation". An iPhone screenshot of the original
(960x640, a win in the Council pack) matches every number below.

- **What it offers.** The function that builds it (`0x322e4c`, which also
  logs `ChallengeCompleted_Category_`/`ChallengeFailed_Category_`) reads
  the current division and index (`0xe2854`, `0xe2844`) and the
  division's length (`0xa8d14`). On a win, the large button is labelled
  "Next Tutorial" when the division is the tutorials and "Next Challenge"
  otherwise (both through `0x27ffe8`); on a loss it's "Retry". Each goes
  through `0x336230` to the card's constructor `0x335868(label, won,
hasNext, showBack, isLast, flag)`, with `hasNext` = index < length - 1
  and `isLast` = index == length - 1 (a loss passes won 0, hasNext 1,
  isLast 0).
- **The buttons.** The base popup (`0x171f90`) makes a large button,
  `UI/Button-290.png` with `UI/Button-290-Glow.png`, and a "Cancel"
  `UI/Button-186.png`; the card takes the Cancel one away (`0x335adc`).
  With no next challenge (`hasNext` 0) it takes the large one away too
  (`0x335b18`). Then, if `showBack` or `isLast`, it adds a small
  `Button-186` labelled "Continue" when `isLast`, else "Back" (`0x335b76`).
  So a win with more to come shows Next + Back, the division's last shows
  only Continue, and a loss shows Retry + Back. Back and Continue do the
  same thing (`0x335dac`); the last flag, when set, swaps in a different
  action (`0x3361c0`, which clears the board off the stack and calls on to
  `0x25df60`/`0x25dea4`), not yet traced.
- **Sounds (confirmed 2026-10-16).** The button class plays the press sound
  stored at its `+0x164` on release, if one is set (`0xfb4b8`-`0xfb4d8`,
  through the player `0x19ce0c`); `0xfac08` sets it. The base popup sets
  its large button's from its 7th argument and Cancel's from its 8th, when
  they're non-null (`0x172b58`, `0x172b78`). The card passes
  `sound/Game_Submit_Round.mp3` for the large button (`0x3358e4`) and null
  for Cancel. So Next Challenge, Next Tutorial and Retry all play
  Game_Submit_Round. The small Back/Continue buttons are built by
  `0xfa614` with no call to `0xfac08`, and nothing on their path plays
  anything, so they're silent.
- **Placement.** The card is screen-sized and centred. The large button
  goes at the middle of the screen less 50 points in y (`0x335a34`,
  cocos2d's y is up, so below the middle), the small one at less 100
  (`0x335ed2`), both centred across. With the `-hd` art at its own size,
  that's 100 and 200 pixels below the middle - the screenshot's buttons
  centre at about 420 and 520 of its 640.
- **Labels.** `0xfa614` builds each button: its label is the app's default
  font (Blambot, the global at `0x74c174`), 32 points on the large button
  (`0x1721b0`) and 26 on the small (`0x335c4a`), in the button less 6
  points each side (`0x172192`: the 6.0 insets), centred. The screenshot's
  text is plain rgb(250, 250, 250), with no shadow or outline.
- **Pressed.** The button class (vtable `0x74e9d0`) swaps its sprite to the
  `-Glow` art while a touch is on it (`0xfac70`, reached from `0xfb314`),
  back to the plain art when the touch slides off (`0xfad38`), and fires
  on release if it's still on it (`0xfb3c4`). A scale-pop mode (`+0x138`,
  1.5x) exists but is off for these.
- **The "Victory!" above it.** The celebration puppets are placed at half
  the window's size (`0xd9ad4`-`0xd9b38`, after the loads at `0xd9728`/
  `0xd98a0`), so they're centred - but the challenge versions,
  `VictoryChallenge01` and `VictoryTextProgrammaticChallenge`, carry
  `<CornerOffsetY>-130</CornerOffsetY>` where the match and defeat
  versions have 0, and that's what lifts the banner clear of the card.
  Putting the CornerOffset point on the centre, run through the clips'
  BoneRoot (scale 2.0, so 260 puppet units), puts the lettering's centre
  135 of 640 hd pixels above the middle, as in the screenshot (the remake
  lands within 2 pixels of that, scaled). Where the binary applies the
  offset (it's parsed at `0x13ad7c`/`0x13adb2` into the puppet data's
  +228/+232) isn't traced; the root-scaled reading is the one that fits,
  and without the root scale it would sit only half as high.

### iOS challenge-list press sounds (confirmed 2026-10-15)

Which sound each press on the challenge list plays, from the same binary
and method as "iOS screen navigation". Every one goes through the same
player, `0x19ce0c(filename, 0)`.

- **Back.** The list's `NavBar` makes its back button a `BackButton2`
  (classref at `0x2b7c4c`, in `-[NavBar setup]`). `-[BackButton2 setup]`
  stores `sound/UI_Front_End_Back_Option.mp3` as its pressed sound
  (`0x26e3a2`) and hooks `playPressedSound` to control event `0x40`,
  touch-up-inside (`0x26e3c4`), so it plays on release. `BackButton`'s
  setup stores the same file (`0x26dbfa`).
- **The bar's other button.** Where the remake has Help, the original's bar
  has News (`data/UI_NewsButton-hd.png`, `0x2b8278`); `-[NavBar
newsButtonPressed]` plays `sound/Generic_Push_Button.mp3` (`0x2b8dc8`).
- **Rows.** `-[TutorialViewController tableView:didSelectRowAtIndexPath:]`
  plays `sound/Generic_Push_Button.mp3` before anything else (`0x31c046`),
  so every row sounds the same: a division, a puzzle, or a locked pack.
- For comparison, `-[MainMenuButton setup]` stores
  `sound/UI_Front_End_Select.mp3` (`0x2aacce`), the home menu's press.

### iOS Customize screen (confirmed 2026-12-27)

`StoreViewController`, from its nib and `viewDidLoad` (`0x2c58e1`), in the
same binary.

- **Buttons.** `StoreViewController.nib` has four `MainMenuButton`s,
  178x43 points in its 480x320 view, centred at x 387 and y 155.5, 197.5,
  239.5 and 281.5. Their autoresizing mask is 9 (flexible left and top),
  which holds them to the bottom right corner; `viewDidLoad` only calls
  `hackyIpadScale:`, so on the iPad each is 32 points right and 64 down,
  then doubled: 356x86 at x 660, y 396, 480, 564 and 648.
- **Which.** 1.4.7's are Heroic Teams, Super Challenges, Avatars and Uniform
  Color. The launch trailer's (0:48) are Heroic Teams, Avatars, Uniform
  Color and Taunts, in the same four places; the remake has the trailer's.
- **`MainMenuButton`.** `setup` (`0x2aa88d`): `Button-178-MainMenu-hd.png`;
  a white title in the font 28 points high, scaled up on the iPad, shrunk
  to fit if it's too long, with a black shadow of (1, 1) scaled the same
  way; title insets 10 left and right and 4 below. The top inset is read
  at run time and wasn't traced: the remake centres the title, as the
  trailer shows it. `Button-178-MainMenuGlow-hd.png` is a view over the
  whole button, title included, shown only while it's pressed.
- **The bar.** A plain `NavBar` with `HeaderBar-hd.png` as its art, titled
  "Customize": back, and the News button every `NavBar` makes. Uniform
  Colors (`TeamColorViewController`) has a `NavBar` too.

### iOS bar title (confirmed 2026-12-27)

`-[NavBar setup]` (`0x2b7e1a`) makes its title a `TitleLabel`, 284x25 points
at y 5, and `-[TitleLabel setup]` (`0x2ce099`) letters it, from
`initWithFrame:`, so before the bar's frames are doubled for the iPad:

- **Font.** `headerFont` (BlambotFXProHeavyLowerCapsBB) as high as the label's
  frame, `autoScale:YES`: 25 points, 50 pixels on the iPad. No letter
  spacing. `NavBar` turns on `adjustsFontSizeToFitWidth`, so a longer title
  shrinks.
- **Colour.** 0.2 grey, with a 0.8 grey shadow offset (0.5, 0.5), scaled
  (`0x2d92d0`) to 1 pixel each way.
- **The trailer's is larger.** Against the same plate art, the launch
  trailer's titles (0:48, 0:53) measure about a tenth wider than this. The
  trailer is an earlier build; the remake follows the 1.4.7 binary.

### iOS Uniform Colors screen (confirmed 2026-12-27)

`TeamColorViewController`, from its nib, `viewDidLoad` (`0x2cb4e9`),
`addSwatches:yPos:outButtonArray:` (`0x2cb0f1`) and `CurrentAvatarView`
(`initWithFrame:` `0x281435`), in the same binary. Checked against the launch
trailer (0:53).

- **To the iPad.** Every view in the nib is held to the top left, and
  `viewDidLoad` calls `hackyIpadScale:YES withShift:YES`, which doubles each
  subview's frame and then moves it 32 right (`0x2d87b8`), past the side rail
  `addSideRails` puts there. What `viewDidLoad` makes itself gets the same
  sum by hand. So a frame at (x, y) points is at (2x + 32, 2y).
- **The frames**, in points: "Custom Color" 176x30 at (173, 46), the
  description 212x37 at (154, 76), `SymbolColor-hd.png` 32x32 at (114, 63),
  the buy button 128x90 at (356, 29) (`BoughtSymbol-hd.png` once bought),
  `TextDivider-hd.png` stretched to 354x8 at (105, 124) and (105, 220), "Home
  Color" and "Away Color" 81x60 at (108, 140) and (108, 236), and
  `ColorBox-hd.png` 222x86 at (238, 133) and (238, 229).
- **The swatches.** Five `SwatchButton`s a side, 50x80, 54 apart from x 189,
  at y 139 and 235: the swatch 50x50 at the top, its socket 25x25 at
  (13, 53).
- **The lettering.** All 0.75 grey. The title is `headerFont` 34 high and the
  description `detailsFont` 12 high; the two side labels are `headerFont` at
  the largest size from 30 down to 8 that fits their frame, on as many lines
  as it takes. Title and labels have a black shadow of (1, 1). All are
  doubled on the iPad.
- **`CurrentAvatarView`**, 72x103 at (23, 47), over the card painted on
  `Avatar-ColorSelector-hd.jpg`: the avatar 72x72, in the home color
  (`setMShowAvatarInAwayColor:NO`), and "Current Avatar" under it, 72x28 at
  y 75, black `detailsFont` 16 high.
- **Ours differs in one place.** The art's left strip is painted to meet the
  iPad's rails, which are 64 wide, and ours are the phones' 32, so 32 of bare
  wall showed beside the avatar's card. The art and the card are 32 further
  left than the sums above put them, which leaves the card 7 from the rail, as
  on both the iPad and the phone (the trailer shows the phone's screen). The
  panel is where the iPad has it.
- **Ours differs in one place.** The art's left strip is painted to meet the
  iPad's rails, which are 64 wide, and ours are the phones' 32, so 32 of bare
  wall showed beside the avatar's card. The art and the card are 32 further
  left than the sums above put them, which leaves the card 7 from the rail, as
  on both the iPad and the phone (the trailer shows the phone's screen). The
  panel is where the iPad has it.

### iOS Avatars screens (confirmed 2026-12-28)

`AvatarStoreViewController`, the list of packs, and
`AvatarPackDetailsViewController`, one pack's avatars, from their nibs and
code in the same binary. The second was checked against the launch trailer
(0:49). The first is the avatar on the games list's destination too
(`-[GamesListTableView avatarPressed]`, `0x295be0`).

- **The list.** `viewDidLoad` (`0x26d240`): `UIBackground-hd.jpg`, a `NavBar`
  titled "Avatars", the side rails, and the nib's table, 460x289 points
  centred on (240, 175.5), which stretches with the view (mask 29): 920 wide
  at x 52 on the iPad, from y 74 to the bottom. Its contents start 8 points
  down and its rows are 71 high. There's one for each pack in
  `AvatarPacks.xml`, in its order - but for one marked `HideUntilOwned` that
  the player doesn't own - and a last one, "Coming Soon...", with
  `ComingSoon-RaceIcon-hd.png`, no buy button, and nothing to open.
- **A row**, `AvatarStoreTableViewCell`, in points: `BarButton-hd.png`
  350x71 at x 30, `BarButtonSelect-hd.png` over it while it's pressed; the
  pack's icon 55x55 centred on (66.5, 34.5), not tinted;
  `SymbolAvatar-hd.png` 32x32 centred on (114, 35); the name 224x27 at
  (131, 3), white `headerFont` 26 high with a black shadow of (1, 1); the
  description 224x34 at (131, 29), 0.25 grey `detailsFont` 12 high; and the
  buy button 128x90 centred on (415, 35), `BoughtSymbol-hd.png` once owned.
- **A pack.** `viewDidLoad` (`0x269f08`) and `setPack:color:` (`0x268a7c`):
  `Avatar-ColorSelector-hd.jpg`, titled "Select Avatar", with the same
  `CurrentAvatarView` in the same place as Uniform Colors, and doubled and
  shifted as that is. The name is 271x29 centred on (244.5, 64.5), 0.75 grey
  `headerFont` 34 high; the buy button 128x90 centred on (423, 65); the long
  description 334x31 centred on (281, 304.5), 0.75 grey `detailsFont` 12
  high, held to the bottom right (mask 9). The words are the string table's,
  `AvatarPack_<inventoryID>_DisplayName`, `_Description` and
  `_LongDescription`; the XML's own are wrong for some packs.
- **Its avatars.** `getAvatarSize`: 100 points, 4 apart, or as much as fits
  a row into 360 points, rounded down in pixels - 137 pixels for five. The
  row is centred in the 360 points from x 105, and half way down the view
  (y 400 of the iPad's 768). Over five go in two rows, the first of half of
  them rounded down, both at the longer row's size, 30 points between.
- **`AvatarButton`.** The avatar, tinted in the player's home colour
  (`autoColorizedImageNamed:color:`), and 3 points under it a 25-point
  socket (`PipIndicator setState:`): `Socket-Filled` on the player's own,
  `Socket-Empty` on the others, `Socket-Disabled` on a pack they don't own.
  The pick is kept under `LocalPlayerAvatar`. Neither it nor a row makes a
  sound when pressed.
- **The trailer's differs.** It has the avatar symbol left of the
  description, which 1.4.7's nib has dropped, and the description higher:
  both centred on y 276 of the phone's 320 points, not 304.5. The remake has
  the trailer's, held to the bottom as the nib's is, so centred on y 680 of
  768.
- **Ours differs too** in that every pack is owned, there being no store, so
  every row and pack has the check; and a press on either plays
  `UI_Front_End_Select.mp3`, as the remake's other Customize presses do.
- **Not ported.** `AVATARS_TF2_VANITY`'s avatars "will place special hats on
  your Hero Academy TF2 units" (its long description).

### iOS board music (confirmed 2026-10-16)

The board's two loops, from the same binary and method as "iOS screen
navigation". The sound manager is the singleton `0x1e5f00`; `0xc1c88` is
its "sound on" check, which gates everything here.

- **Background: `sound/Amb_Field_LP.mp3`.** The board layer's `onEnter`
  (`0xd53b4`, vtable slot `0x74e338`, next to its `onExit` `0xd545c`)
  plays it through `0x1e60a4`, which is `SimpleAudioEngine
playBackgroundMusic:loop:` with loop on (`0xd544e`), if the layer has a
  game (`+0x118`) and the game isn't already over (`0xe2708` reads the
  game's `+0xa50`, which `0x40dd8` sets from the end-of-challenge builder
  `0x322e4c`). Nothing sets the music volume below 1 while sound is on
  (`0x19d598`/`0x19d610` are the sound preference's on and off, at 1.0 and
  0).
- **It stops as the game ends.** `0x322e4c` marks the game over, calls
  `0xd9014`, then `0xdb334`, which stops the background music outright
  (`0xdb46a`, through `0x1e6170`, `stopBackgroundMusic`). Leaving a board
  mid-game doesn't stop it: `-[CocosViewController goBack]` only pops, and
  `viewDidDisappear:` calls `0xc0a0c`, which ends in `unloadAllSounds`
  (`0x19d6dc` → `0x1e65d8`), effects only. So in the original it may play
  on over the challenge list until something else replaces it - not
  confirmed on a device.
- **Ponder: `sound/Game_Ponder_LP.mp3`.** A unit's `setSelected`
  (`0x1086dc`: `+0x34` is the flag, `+0x30` the entity's kind, `+0x20` its
  game, `+0x74` "this one started the loop") plays the kind's definition
  sound - `+0x140` for kind 2, `+0x144` otherwise, through `0x1088c4` -
  and, for kind 2, starts the loop through the game's `0x41104`. That
  plays its select sound and the others their pick-up sound, so kind 2 is
  a unit on the board. `0x41104` counts starts (`+0xa80`); on the first it
  plays the file looped (`0x19ce3c`, handle in `+0xa7c`), sets its volume
  to 0 (`0x1e6d6c`), cancels any fade on it (`0x1e6ef4`) and fades it to
  1.0 over 1.0s (`0x1e7020`). Deselecting a unit that started it calls
  `0x411c4`, which counts down and, at zero, fades it to 0 over 0.5s
  (`0x1e6fc4`, its stop-at-the-end flag 0, so the source is left playing
  silently) and forgets the handle. Which comes first when selection goes
  straight from one unit to another isn't traced.
- **Fades.** `0x1e69e4(sound, seconds, target, stopAtEnd)` makes the
  record: rate = (target - current volume) / seconds (`0x1e6ab4`). The
  update (`0x1e6c18`) adds rate x dt each frame; past the target it either
  stops the sound (`stopAtEnd`, `0x1e663c`, `stopEffect:`) or holds it at
  the target.

### Highlight fades (2026-09-26, partly inferred)

The playable-tile glow is `MovementGrid.png`, loaded once in `FUN_00475a40`
into a custom sprite class (0x220 bytes, built by `FUN_00475050`) that
draws its quads itself: `glColorPointer`/`glDrawArrays` in `FUN_00475100`.
Nothing in that class animates its colour, and no repeating fade or trig
drives it anywhere in the binary. The only repeating fade is the tutorial
arrow's (`FUN_0049ed80`), sin/cos appear only in bone-rotation math, and
`fmod` is only used to loop clip time.

What does fade is the target-highlighting code. `FUN_00477d10`, which works
out targets from `DeployInfo`, shows a highlight on each target through
`FUN_004772d0` (`CCFadeIn` 0.2s while playing its Idle clip) and hides it
through `FUN_004773d0` (`CCFadeOut` 0.2s). It also fades its spinning attack
reticle in and out over 0.2s (from `0x47860b`, `0x478795`). The remake
applies that 0.2s fade in and out to the tile glow (`client/src/tile-glow.ts`),
matching how the original looks. That the tile glow itself fades is
inferred, not read.

Also in the data: settings.xml's `Highlight` aura is
`Effects/MouseoverFlare`, drawn behind a unit. Its Idle clip is a 1s loop
(alpha 255 → 128 → 255, glow scale 1 → 0.845 → 1) and its Death clip is a
0.125s fade-out. When the original attaches it hasn't been traced yet.

The AttackInfo constructor (`FUN_0048dba0`) also defaults
`AOEDamageConservation` (`0x4c`) to **1.0**. The client loader now does too
(2026-10-11, see "The AoE builder and the gunner's shotgun").

The "search function names" approach was a dead end (2 hits, both
boost-serialization boilerplate), and `ActionResultInfo`/`CandidateAction`
are destructor-only in their vtables on both binaries — consistent with
the **virtual = presentation, non-virtual = rules** pattern. What broke
this open was going a different route entirely: finding real _call sites_
of the non-virtual constructors (see "small classes" technique below),
then, critically, using the fact that `database.xml`'s stat tag names
(`Power`, `Defense`, `Resist`, `Hitpoints`, ...) exist as literal ASCII
strings in `.rdata` — cross-referencing those strings pinpoints the exact
struct-loading code, which pins down the _exact byte offset_ of every
stat on the runtime entity-type record. From there, searching the whole
`.text` section for any function that touches two or more of those known
offsets turns "find the formula" into a mechanical grep instead of a
guessing game.

**Small-classes technique (the key that unlocked this):** rather than
searching for references to a class's _vtable pointer_ (which only ever
finds the constructor/destructor themselves, since only they write it),
search for callers of the constructor _function address_. Constructors
are never virtual, so every real construction site is a direct `CALL`
instruction elsewhere in the binary — and the code right after that call
is almost always what populates the object with real data.
`re/scripts/FindCtorCallSites.java` does this for `CandidateAction`'s and
`ActionResultInfo`'s constructors; `re/scripts/DecompileCtorCallers.java`
decompiles the hits. One of `CandidateAction`'s five call sites and all
of `ActionResultInfo`'s non-serialization call sites led, within one more
hop, to the actual resolution code.

**EntityTypeInfo struct layout** (confirmed via
`re/scripts/DumpFunctionWithStrings.java` walking `FUN_0048f220`, the
~6.4KB `database.xml` per-unit-type loader — a linear `if (tag ==
"Name") store-at-offset` chain, one branch per XML tag, so the offset
next to each tag name is unambiguous):

| Offset  | Field     | Offset  | Field                                                                                         |
| ------- | --------- | ------- | --------------------------------------------------------------------------------------------- |
| `0x134` | Hitpoints | `0x154` | RoleBonus                                                                                     |
| `0x138` | Defense   | `0x158` | TeamBonus                                                                                     |
| `0x13c` | Resist    | `0x15c` | PremiumBonus                                                                                  |
| `0x140` | Power     | `0x160` | DamageType (0=physical, 1=magic; string-compared against `"physical"`/`"Magic"` at load time) |
| `0x144` | MoveRange | `0x170` | HealRangeMultiplier                                                                           |
| `0x148` | MinRange  | `0x17c` | MaxCharge                                                                                     |
| `0x14c` | MaxRange  | `0x180` | DeployCost                                                                                    |
| `0x150` | AOERadius | `0x194` | BigAttackMultiplierThreshold                                                                  |

Real value ranges pulled straight from `database.xml` (not the binary):
Power ∈ {0,100,200,250,300,350,400,600}, Defense ∈ {0,10,20,30},
Resist ∈ {0,10,20}, Hitpoints ∈ {100..9000} — all stored as whole-number
floats, no fractional values anywhere in the actual data.

**Combat-resolution pipeline** (`re/findings/steam_damage_candidates.c`,
`steam_formula.c`, `steam_mitigation.c`, `steam_final_pieces.txt`), traced
from `FUN_0042bb40` (the per-target resolver called out of
`CandidateAction`'s execution switch — reached from `FUN_00435780`, one of
the confirmed `CandidateAction` constructor call sites):

1. For each target entity in the action's affected-tile list (gathered via
   the same AOE-callback mechanism as `FUN_00453320`), `FUN_0042bb40`
   reads the target's `DamageType` (offset `0x160`) and calls
   `FUN_00448a70`, a `__thiscall` dispatcher.
2. `FUN_00448a70` branches on `DamageType`: **0 (physical) →
   `FUN_0044d5d0`; 1 (magic) → `FUN_0044d7c0`.** Both are structurally
   identical, one reading `Defense` (`0x138`) and the other `Resist`
   (`0x13c`) — a genuinely separate mitigation stat per damage type,
   confirming the `DamageType`/`Resist` split is load-bearing, not
   cosmetic.
3. Each mitigation function starts from the raw stat value, lets an
   active buff/effect on the target _override_ it outright (checked via
   the same generic effect-list walk seen everywhere else — effect
   subtype 1 or 2 forces a fixed baseline), then returns
   `min(1.0, (int)statValue * 2.0)` — a hard-coded `2.0` global constant
   (`_DAT_0052c1a8`), confirmed by direct memory read.
4. Back in `FUN_00448a70`, before any of that result is used: two named
   buffs are checked as absolute negation gates — **`"shield"`** and
   **`"tf2-UberchargeInvincibility"`** (literal ASCII strings in the
   binary, looked up by name exactly like the ARM-side findings) — either
   one zeroes the result outright. A further loop over the target's
   active effects can add flat bonuses, redirect/reflect the result to
   another entity (a recursive `FUN_00448a70` call), or fully cancel it,
   before anything is applied.
5. The final integer gets applied via `FUN_004490e0`, confirmed to be a
   generic "add signed delta to a stat, clamped to `[0, max]`" pool
   mutator (reads current value at instance offset `0x38`, clamps against
   a `FUN_0044dbf0(entity, 0)` max-value getter, commits via
   `FUN_00449180`) — used for **both damage (negative delta) and healing
   (positive delta)**, which also explains the "same team → different
   code path" branch spotted earlier in `FUN_0042bb40`: ally-targeting
   actions are healing, routed through the exact same
   mitigation-then-apply pipeline as attacks.

**Where `Power` actually goes — resolved by dropping to raw disassembly**
(`re/scripts/DisasmPowerRegion.java` → `re/findings/steam_power_region_disasm.txt`,
addresses `0x0042c4f4`–`0x0042c64e` inside `FUN_0042bb40`; the decompiled-C
view of this same span was genuinely misleading — Ghidra's x87-stack
reconstruction shows `Power` being read into an _integer_ local right
before an unrelated-looking call, which turns out to be an artifact of
`FILD` (load-integer-as-float) not being obvious in the decompiler's
output). The real sequence, straight from the instructions:

1. `FUN_0044e760(attacker, targetPos)` computes a base float `F`
   (position/context-dependent — likely the AOE-falloff or animation
   value, not yet fully traced).
2. **The "big attack" mechanic is real and lives exactly here**: if a
   context value from `FUN_0044d9b0(target)` exceeds the global threshold
   at `0x51f764`, `F` gets multiplied by `FUN_0044d9b0(target)` again —
   this is almost certainly what `BigAttackMultiplierThreshold`
   (`0x194`) ultimately gates, even though this specific comparison reads
   a global rather than the per-unit-type field directly (the per-type
   value likely flows into the global earlier in setup, not yet traced).
3. `Power` is loaded via `FILD [attackerType + 0x140]` (int→float) and
   **multiplied directly by `F`**: `EBX = (int)(Power × F)`. This is
   unambiguous — `FMUL float ptr [EBP-0x50]` right after the `FILD`.
4. If attacker and target share a team (healing, not attacking), `EBX`
   gets clamped against `(target's current HP) − 100`, floored at 0 —
   an overheal cap.
5. `FUN_00448a70` is then called with **`ECX` (this) = target/defender**,
   **`param_2 = EBX` (the `Power × F` value from step 3)**, **`param_3` =
   the _attacker's_ `DamageType`**, **`param_4`** = a second, separately
   computed `otherValue × F`.
6. Inside `FUN_00448a70`, `param_2 < 1` is checked as a **precondition
   gate** (no effect at all if `Power × F` rounds to 0), but then, on
   both the physical and magic branches, **`param_2` is unconditionally
   overwritten** by the `Defense`/`Resist`-derived mitigation factor from
   step-3-of-the-earlier-list (`min(1.0, (int)stat × 2.0)`) before
   `param_4` is added and the shield/invincibility/effect-loop gates run.

So `Power × F` genuinely does gate _whether_ the effect can apply at all,
but does **not** appear to flow numerically into the magnitude that ends
up applied to HP via `FUN_004490e0` — that magnitude comes from the
mitigation factor plus flat bonuses instead. Two explanations remain
open, and static analysis alone can't distinguish them with confidence:
(a) `FUN_00448a70`/`FUN_004490e0` is a **secondary status-effect
resolver** (shield/invincibility/reflect are exactly what it spends most
of its body on) riding along on the same target-iteration loop as the
_real_ HP-damage application, which happens somewhere else in
`FUN_0042bb40`'s ~950 lines not yet fully read; or (b) this really is the
whole story and Hero Academy's actual per-hit mitigation is closer to a
binary block/no-block per damage type than a smooth Power-minus-Defense
curve, with most of the visible "damage variance" between unit matchups
coming from `Power` only via the gate in step 6 and from the `F`
multiplier (falloff/big-attack) rather than a subtraction against
`Defense`. Settling this needs either (i) reading the remaining ~700
unread lines of `FUN_0042bb40` for a second, more direct HP-mutating call
site, or (ii) a dynamic trace (breakpoint on `FUN_0042bb40`/`FUN_00448a70`
in a real running match, real unit stats, watch actual register/FPU
values) — genuinely the first point in this whole investigation where
static reading has hit diminishing returns rather than just needing one
more xref hop. See open question #1.

**Update on (i):** read the rest of `FUN_0042bb40` (`re/scripts/CountCallers.java`
confirms it's only one of 6 total callers of `FUN_004490e0` binary-wide).
It does call `FUN_004490e0` a second time, directly (not through
`FUN_00448a70`), around source line 541 of
`re/findings/steam_damage_candidates.c` — but that call site is gated on
`TransferToAllies` (offset `0x168`, confirmed via the same tag-xref
technique) being nonzero on the attacker, and distributes a value to the
attacker's _own team_ (a "hits landed → team-wide bonus" proc), scaled by
how many targets were hit in the main loop, not by `Power` directly. So
this isn't a second primary-damage path — it's a separate side-effect
system layered on top, and it actually reinforces explanation (b): the
per-target loop through `FUN_00448a70` really does appear to be the
_only_ place a target's HP changes as a direct result of an attack, and
the amount is mitigation-derived (coarse, buff-overridable) rather than a
smooth function of `Power`. `Power` (and the falloff/big-attack `F`
multiplier) look like they mainly function as a **threshold gate** —
whether the hit registers at all — rather than a magnitude that scales
into the HP delta. That's consistent with the puzzle DSL and remake state
already tracking `koCount` as a first-class concept (see `model.js`)
rather than only HP totals: this game's combat resolution may genuinely
be closer to "did this hit land" (binary-ish, per damage type, gated by
Power/falloff/buffs) than to a subtractive damage-number model, which
would be a real design fact worth keeping in mind for the remake, not
just a gap in the RE. Still not 100%-confirmed without a dynamic trace,
but no longer just an artifact of unread code.

**One more static check worth recording**: decompiled the actual parse
helper (`FUN_0041d130`, called for every numeric tag —
`re/scripts/DecompileParseHelper.java` → `re/findings/steam_parse_helpers.c`)
instead of continuing to infer its behavior from callers. It's a thin
wrapper over the C runtime `strtol(text, NULL, 10)`, storing the raw
parsed integer directly — **no scaling, no divide-by-100**. So `Defense`
of `20` in `database.xml` is stored as the literal integer `20`, and the
`FILD` seen converting `Power` to float earlier is the general pattern
for _every_ numeric stat, not special-cased — meaning `(int)Defense` in
the mitigation formula really is operating on the raw `20`, not a
fraction. Real `Defense`/`Resist` values across the whole roster are only
ever `{0, 10, 20, 30}` (confirmed straight from `database.xml`) — every
non-zero value saturates `min(1.0, (int)stat × 2.0)` identically, which
would make `10` vs. `20` vs. `30` mechanically indistinguishable under
the reading above. That's suspicious enough (why would the data model
three tiers that collapse to one?) that it's a specific, concrete thing
to check on a dynamic trace: watch the actual float in `ST0`/`XMM0` right
after the call to `FUN_0044d5d0` for real hits against defense-`10`,
`-20`, and `-30` targets, and see whether they genuinely come out equal.

**Ready-made real-data test matrix** for whoever runs the dynamic trace
(all values straight from `database.xml`, chosen so `Power` is held
constant at `200` and only `Defense` varies, isolating exactly the
open question above):

| Unit                                            | Power | Defense | Resist | HP         | DamageType |
| ----------------------------------------------- | ----- | ------- | ------ | ---------- | ---------- |
| `sh-sword` / `chieftain` / `engineer` / `ninja` | 200   | 0       | 0      | varies     | physical   |
| `paladin`                                       | 200   | 10      | 10     | 900        | physical   |
| `knight` / `warrior`                            | 200   | 20      | 0      | 1000 / 800 | physical   |
| `voidmonk`                                      | 200   | 20      | 20     | 800        | physical   |
| `spider`                                        | 200   | 30      | 0      | 1200       | physical   |

All are melee (`MinRange`/`MaxRange` = 1), so any matchup where one of
these attacks another just needs adjacent placement in a real
match/skirmish — no need to hand-craft a custom scenario.

### Heal magnitude: fully confirmed — `effective Power × RoleBonus × chain falloff`, and a revive is a fraction of _that_, not of max HP

Unlike the damage arithmetic above, healing came out conclusively. The way
in was to stop looking for the formula and instead **enumerate every read of
`RoleBonus`** (`EntityTypeInfo + 0x154`, per the struct table): scanning all
instructions for a `0x154` displacement gives 62 hits in 28 functions, but
only two are float loads of the field itself
(`re/scripts/DecompileHealPath.java` → `re/findings/steam_rolebonus_xrefs.txt`):

| Address    | Function       | Role                                                           |
| ---------- | -------------- | -------------------------------------------------------------- |
| `0044823b` | `FUN_00447cd0` | on the combat resolver's path (`FUN_0042bb40` calls it)        |
| `0044e173` | `FUN_0044e160` | a plain getter, called only from `FUN_004450d0`/`FUN_004460d0` |

The first one is the heal. Raw x87 at `00448250`
(`re/findings/steam_heal_region_disasm.txt`), which the decompiled C loses
entirely:

```asm
0044823b  FLD  float ptr [EAX + 0x154]   ; RoleBonus
00448244  FSTP float ptr [EBP + -0x5c]
00448248  CALL 0x0044d140                ; -> effective Power (int, in EAX)
00448250  FILD dword ptr [EBP + -0x38]   ; that power
00448253  FMUL float ptr [EBP + -0x5c]   ; × RoleBonus
00448256  FMUL float ptr [EBP + -0x40]   ; × the chain-falloff accumulator
00448259  CALL 0x004f30a0                ; -> int
```

`FUN_0044d140` is an **effective**-power getter, not a raw field read: base
`Power` (`0x140`), plus a per-instance gear term (`+ entity[0x64] × 50`),
then `PremiumBonus` (`0x15c`) applied via `FUN_0048b1e0`, then a walk of the
entity's active-effect list — i.e. gear, premium square and buffs, exactly
the set a remake's `effectiveStat()` would fold in.

The `[EBP-0x40]` factor is built by the loop just above at `00448225`, which
raises `AttackInfo + 0x34` to the power of a hop counter — the chain
falloff, compounding per jump (the shaman's `chainHealOnly` chain).

**Revive** (`FUN_00448600`, reached when the action type at `entity + 0x30`
is 9 or 10, i.e. the target is knocked out) then scales _that already-computed
heal amount_:

```asm
00448613  FILD dword ptr [EBP + 0x8]     ; the heal amount from above
00448616  FMUL float ptr [EBP + 0xc]     ; × CanRevive hpMultiplier (0x174)
00448621  CALL 0x004490e0                ; apply to the HP pool
```

`0x174` is confirmed as `CanRevive`'s `hpMultiplier` by dumping the
stat-loader's own tag→offset chain (`DumpStatParserAndHealApply.java` →
`steam_stat_offsets.txt`, which also newly pins `Power` `0x140`, `RoleBonus`
`0x154`, `HealingDrain` `0x164`, `HealRangeMultiplier` `0x170`).

So a revive is a fraction of the healer's own heal, **not** of the target's
max HP — a cleric raises a unit at `600 × 0.66667 = 400` while every other
healer manages `400 × 0.25 = 100`, which is precisely the gap the Council
team bonus ("Clerics have stronger healing and revive") describes. If the
product isn't positive the original skips its state change, so the unit
stays down. Both paths end at `FUN_004490e0`, the clamped `[0, max]` pool
mutator, so overheal needs no separate cap. That mutator also rounds the
amount to the nearest multiple of 5 (see "Damage formula"), and the
products above are truncated (`_ftol2`), not rounded.

**The `(HP − 100)` clamp noted earlier is a red herring for the shipped
game.** It is gated on `EntityTypeInfo + 0x164 > 0`, and that field is
`HealingDrain`, which **no entity in `database.xml` sets** — the whole branch
is unreachable with the shipped data.

### Projectile motion: full `ProjectileInfo` field layout + base/Arc-Spin formulas confirmed; only the accelerating-rocket sqrt case still unread

Started from the remake's own client-side work: implementing arrow/bullet/
grenade flight for ranged attacks (`client/src/projectile-motion.ts`) with
no ground truth to tune against, since nothing about projectile motion had
been reverse-engineered before this. Same "chase struct-offset xrefs
through the decompiler" technique the damage formula used (see above),
applied to `ProjectileInfo` instead of `EntityTypeInfo`.

**Starting point** - already established (not new): `ProjectileInfo`'s
XML-parsing constructor is called from `steam_stat_loader_annotated.asm`
(~line 517-562), storing the resulting ~0xe4 (228)-byte struct at entity-
type-record offsets `0x208` (`ProjectileInfo`) / `0x20c`
(`ProjectileInfoBig`). `re/findings/steam_damage_candidates.c`'s existing
full decompile of `FUN_0042d720` (already pulled for the damage-formula
hunt, since it also touches `Power`/`DamageType`) turned out to _also_
contain the projectile consumer, unnoticed until now - around line 1770-1810
of that file:

```c
if (iVar6 != 0) {                                    // iVar6 = ProjectileInfo* (from +0x208/+0x20c)
  local_240 = (double)CONCAT44(local_240._4_4_, *(float *)(iVar6 + 200));
  if (0.0 < *(float *)(iVar6 + 200)) {                // Speed > 0
    fVar38 = (float10)FUN_00433680((CCFiniteTimeAction *)local_218);  // local_218 = ccpDistance(...)
    fVar39 = (float)fVar38;                           // -> a duration, in seconds
    ...
  }
}
```

immediately preceded (line ~1783) by `fVar39 = cocos2d::ccpDistance(...)`
computing an on-screen distance between two points, and immediately
followed by that duration feeding `cocos2d::CCDelayTime::actionWithDuration`
inside a `CCSequence`/`CCShow`/`CCNode::runAction` chain. **This settles an
open architectural question**: there is no dedicated "live projectile"
entity being simulated frame-by-frame (confirmed separately - grepped every
class-name list in `re/findings/` for `Missile|Bullet|Projectile-`-style
names and found none beyond `ProjectileInfo` itself and unrelated puzzle-
hint-arrow UI classes). The motion is driven by a **generic cocos2d timed
node action** parameterized by a duration computed once up front from
distance - i.e. exactly the "distance → travel time → interpolate position
over that time" shape this project's own hand-built `projectile-motion.ts`
already uses, just via cocos2d's action system instead of a per-frame loop.

**Decompiled the two missing links directly** (`re/scripts/
DecompileProjectileTargets.java`, run via `analyzeHeadless` against the
existing `re/ghidra_project_steam_unpacked/` project - no new tooling
needed, same pattern as `DecompileDamageCandidates.java`; output in
`re/findings/steam_projectile_candidates.c`):

`FUN_00433680` - the distance→duration function itself:

```c
float10 __thiscall FUN_00433680(int param_1,float param_2)
{
  float10 fVar1;
  if ((*(int *)(param_1 + 0xd4) == 2) && (*(int *)(param_1 + 0xd0) == 0)) {
    param_2 = *(float *)(param_1 + 0xdc) + *(float *)(param_1 + 0xdc);
  }
  if (0.0 < *(float *)(param_1 + 0xcc)) {
    fVar1 = (float10)_CIsqrt(param_1);
    return (float10)(float)fVar1;
  }
  return (float10)(param_2 / *(float *)(param_1 + 200));
}
```

`param_1` is the `ProjectileInfo*` (thiscall), `param_2` the distance from
the caller above.

**Every field offset is now fully confirmed** by reading the actual
compared string literals directly out of program memory (`re/scripts/
DisasmProjectileTagChecks.java` dumped the raw disassembly of
`FUN_0048d520`, which - unlike its own decompile - still shows each
`MOV EDX,<addr>` immediate feeding every `FUN_0041d090`/`FUN_0041d0e0`
comparison; `re/scripts/DumpProjectileTagStrings.java` then read the bytes
at each of those addresses. Output: `re/findings/steam_projectile_tag_disasm.asm`
and `re/findings/steam_projectile_tag_strings.txt`):

| Offset       | Type      | Field              | Value mapping                  |
| ------------ | --------- | ------------------ | ------------------------------ |
| `0x04`       | string    | `Art`              |                                |
| `0x20`       | string    | `Art2`             |                                |
| `0x3c`       | string    | `LaunchArt`        |                                |
| `0x58`       | string    | `LaunchArt2`       |                                |
| `0x74`       | string    | `Puppet`           |                                |
| `0x90`       | string    | `ImpactEffect`     |                                |
| `0xac`       | string    | `ImpactEffectBig`  |                                |
| `0xc8` (200) | float     | `Speed`            |                                |
| `0xcc`       | float     | `AccelerationRate` |                                |
| `0xd0`       | int       | `MoveType`         | `0`=Arc, `1`=Direct, `2`=Chain |
| `0xd4`       | int       | `OrientType`       | `1`=Direction, `2`=Spin        |
| `0xd8`       | float     | `SpinSpeed`        |                                |
| `0xdc`       | float     | `ArcHeight`        |                                |
| `0xe0`       | byte flag | `HideForBigAttack` |                                |

Two corrections to what looked like reasonable guesses before reading the
actual strings: **`MoveType`'s enum order is Arc=0, Direct=1, Chain=2** (not
the "Direct is the fallback/fewest-checks value" assumption made before
confirming it), and **`0xd8`/`0xdc` are the reverse of the initial guess**
(`SpinSpeed`/`ArcHeight`, not `ArcHeight`/`SpinSpeed`).

That resolves `FUN_00433680`'s special case completely:

```c
if ((*(int *)(param_1 + 0xd4) == 2) && (*(int *)(param_1 + 0xd0) == 0)) {
  param_2 = *(float *)(param_1 + 0xdc) + *(float *)(param_1 + 0xdc);
}
```

is `if (OrientType == Spin && MoveType == Arc) { distance = 2 × ArcHeight; }`

- i.e. **a tumbling lobbed projectile (Spin + Arc - exactly `axethrower`,
  `grenadier`, and `tf2a-demoman`, the only three units that combine both)
  ignores the real attacker→target distance entirely** and substitutes
  `2 × ArcHeight` before either dividing by `Speed` or (if `AccelerationRate`
  is set - none of these three have one) taking the sqrt path. Concretely,
  with real `database.xml` values: `axethrower` (`ArcHeight=10`, `Speed=90`)
  always takes `20/90 ≈ 0.22s` to land, and `grenadier`/`tf2a-demoman`
  (`ArcHeight=50`, `Speed=200`, identical between the two - already noted as
  sharing motion constants before this was decompiled) always take
  `100/200 = 0.5s` - **regardless of how far the target actually is**. This
  reads as real physics, not a bug: for a lobbed object under gravity, time-
  of-flight is a function of how high it's thrown, not how far - the engine
  appears to be modeling exactly that, at least for this one combination of
  flags.

**Still not fully pinned**: the exact argument to `_CIsqrt` in the
`AccelerationRate > 0` branch (`bazooka`/`tf2a-soldier`, both `MoveType=
Direct`/`OrientType=Direction`, so the distance-override above never
applies to them) - `_CIsqrt` operates on whatever's already on the x87 FPU
stack, which the decompiler doesn't reconstruct as a visible C expression.
The shape strongly suggests from-rest kinematics (`distance = 0.5·a·t² →
t = sqrt(2·distance/a)`, ignoring `Speed` entirely once accelerating)
rather than this project's own `projectile-motion.ts` assumption of a
nonzero initial velocity (`v0=Speed` plus acceleration), but that's still
an inference from the branch structure, not a read value. Closing it needs
a dynamic trace: breakpoint `FUN_00433680` for a real `bazooka` attack and
read the FPU-stack value going into `_CIsqrt` directly - not attempted yet.

**Not yet applied to the client** (`client/src/projectile-motion.ts`/
`game-controller.ts`'s `PROJECTILE_UNITS_PER_TILE`/`PROJECTILE_MAX_TRAVEL_SECONDS`
constants) - the base `distance/Speed` case already matches by construction,
but the confirmed Arc+Spin distance-override and the still-inferred
accelerating-sqrt case are both real behavior differences from what's
shipped today, if anyone wants to chase exact-original fidelity over the
current tuned/capped feel.

### Chain bolts and launch art: `Art2`/`LaunchArt`/`LaunchArt2` consumers found

Read from the unpacked exe's disassembly (`objdump -d --x86-asm-syntax=intel`,
IAT slots resolved to their libcocos2d imports). Implemented in
`client/src/chain-visuals.ts`, with every constant cited to its address.

**Launch art: the tail of the projectile spawner `FUN_00432a10`.** Its
register args are `cl` = big-attack flag, `edx` = the action record
(attacker index `+0x1c`, attacker/target grid pos `+0x2c`/`+0x3c`, target
index `+0x44`), and one stack float, the launch delay. It uses
`ProjectileInfoBig` (`+0x20c`) when the flag is set and one exists,
otherwise `ProjectileInfo` (`+0x208`). The impact effect is
`ImpactEffectBig` on a big attack when set, otherwise `ImpactEffect`. When
`LaunchArt` is non-empty:

- **A `.png` path:** a sprite added above both units (z + 1000), anchored
  at (0, 0), at the attacker's node position, rotated
  `45° − atan2(grid dy, dx)`. It starts hidden at scale 0.5. After the
  launch delay it runs `Show`, then `ScaleTo(0.15s, 1)` with ease-out
  alongside `Delay(0.2)` + `FadeOut(0.2)`, then `Hide`.
- **Otherwise (a `.Puppet`, the pyro's `PyroImpact`):** an effect puppet
  at `BoneLaunchpoint`, rotated `180° − angle(launch → target)`. It's
  snapped horizontal when both units share a row. Through the client's
  puppet renderer the 180° points the flame backwards, so the client aims
  it without the offset; why it differs isn't traced.

**Chain: `FUN_004339d0`**, called from `FUN_0042d720` at `0x42f41d`/
`0x42f8c3` instead of the spawner (which skips `MoveType == 2`). The base
delay is the last type-4 tag in the attack clip (0.4s if none); the
projectile launch times are the type-5 tags. For each target, from the unit
recorded as its chain source:

- **Bolt:** endpoints are both units' positions + 8 points up. The sprite
  sits at the midpoint, rotated `−atan2`, `scaleX = distance × 0.01`,
  `scaleY = (remaining/total) × 0.4 + 0.6`.
- **Flicker:** 3 flickers (10 on a big attack), 0.05s apart, alternating
  `LaunchArt`/`LaunchArt2`, and turned 180° every second pair. Each one
  fades in over 0.01s, then out over 0.075s (0.5s for the last).
- **Burst:** `Art` at the target, at that same taper scale. It fades in
  over 0.01s, then fades out over 0.4s while `ScaleBy(1.75)`. A big attack
  adds `Art2` 0.2s later.
- **Hop delay:** `+ hop × 0.15s`, but only when the target's unit field
  `+0x2c` (the owning player, per `steam_chain_gather.c`) differs from the
  caster's. So attack chains stagger and heal chains fire all at once.

### Board tile→screen positioning: formula shape + row-perspective constants confirmed, tileSize/boardPos not yet pinned down (superseded practically by direct art measurement)

Started from the remake's own known gap (`render.ts` cover-fits each
puzzle's `<board><Art>` image instead of actually aligning the grid to
it — see the main `README.md`'s "What's a placeholder" section). Same
"search for the literal XML attribute name string" technique the damage
formula work used, applied to `"gridOffsetX"`/`"gridOffsetY"` on the
Steam binary (`re/scripts/GridOffsetInvestigate.java`,
`GridOffsetInvestigate2.java`).

**Confirmed:**

- `FUN_004914c0` is `ProtoGameBoard`'s XML-load method (branches on `"Art"`
  / `"premiumTiles"` / `"preplace"`, matching `Payload/itactics.app/Puzzles/*.xml`'s
  actual `<board>` structure exactly). `gridOffsetX`/`gridOffsetY` are each
  parsed via plain `strtod` (no scaling), combined into one `CCPoint`, and
  stored as a single field directly on the `ProtoGameBoard` instance:
  **offset `0x38` = x, `0x3c` = y**. Called from two sites —
  `FUN_004a91a0` (loads `Payload/itactics.app/gameboards.xml`'s standalone
  `<board>` list) and `FUN_00491a90` (a puzzle file's own `<board>`,
  stored on the parent proto-puzzle object at its own offset `0x40`) —
  both just store the parsed `ProtoGameBoard*`, no math happens at parse
  time.
- The live `GameBoard`'s tile→world-position method is `FUN_00452880`
  (x86 Steam; vtable slot `[14]` per `re/findings/steam_vtables.txt`).
  Decompiled shape (`param_3`/`param_3[1]` = tile x/y, bounds-checked
  against `param_1[10]`/`param_1[0xb]` = board width/height):
  ```
  worldX = boardPos.x + tileSize.x * tileX
  worldY = boardPos.y + tileSize.y * tileY - rowCorrection(tileY)
  ```
  where `boardPos` comes from `FUN_0043d4b0` (a plain `getPosition()`
  delegating to an internal presentation object, vtable slot `0xc`),
  `tileSize` comes from `FUN_00454840` (likewise delegates out, vtable
  slot `0x14` — **not a compile-time constant, and not a cocos2d `.tmx`
  tile map**: no `.tmx` file or `CCTMX*` string exists anywhere in either
  binary, so tile pixel size is set programmatically per-board, not data
  file-driven), and `rowCorrection(tileY)` is a genuine, unexpected find:
  `FUN_00454040` sums `Σ(i=0..tileY-1) (i + k) * rowStep` (a triangular/
  quadratic term, not a flat per-row offset) — i.e. **row spacing is
  non-uniform and grows with depth**, a real pseudo-perspective effect,
  not a rendering bug or a remake-side placeholder to fix. This lines up
  with what the real board art actually looks like (the floor in
  `GameBoard03.png` visibly converges toward a horizon rather than tiling
  as flat squares) — a genuine architectural fact about how the original
  renders boards, confirmed independently of the remake's own screenshots.
- **Correction to the constant above**: `_DAT_0052c130` is actually an
  8-byte MSVC `double` (`0.5`), not the 4-byte `float` (`0.0`) it first
  looked like — the decompiled `(float)_DAT_0052c130` cast was the tell in
  hindsight (a plain literal like `0.5` in C++ source defaults to
  `double`, then gets cast down at the use site). Re-reading it as a
  double gives the real value: **`0.5`, a genuine half-tile center-anchor
  offset on _both_ x and y** (`re/scripts/DumpDouble.java`). Same fix
  applied to `rowCorrection`'s `k` term (also `0.5`) and its `rowStep`
  multiplier `_DAT_0052c1d8` (`2.8`) — with real numbers, `rowCorrection`
  collapses to a clean closed form: `Σ(i=0..n-1)(i+0.5) = n²/2` exactly,
  so `rowCorrection(tileY) = 2.8 × tileY²/2 = 1.4 × tileY²`. Lesson for
  next time: any `(float)_DAT_xxx` cast in decompiled MSVC output is a
  signal to check the 8-byte reading before trusting the 4-byte one.

**Not yet closed:**

- `gridOffsetX`/`gridOffsetY` (`ProtoGameBoard` offset `0x38`/`0x3c`) are
  parsed and stored, but the hop from there to `boardPos` (what
  `FUN_0043d4b0` actually returns) isn't traced yet — i.e. confirmed
  _that_ gridOffset is real parsed data flowing into the proto object,
  not yet confirmed _how_ it becomes the live `GameBoard`'s on-screen
  position. Next step: find where a `ProtoGameBoard*` (from
  `ProtoPuzzle`/`ProtoGame` offset `0x40`, or `gameboards.xml`'s own list)
  gets consumed by whatever constructs/positions the live `GameBoard` —
  look for a non-virtual `GameBoard::initWithProto`-shaped method taking
  a `ProtoGameBoard*`, not just callers of the parse function itself
  (which only shows storage, not consumption).
- `tileSize` (`FUN_00454840`) still delegates through an object this
  hasn't been traced back to (its vtable slot `0x14`) — `rowStep`/`k` are
  now dumped (see the correction above), but `tileSize` itself may
  genuinely vary per board rather than being one global constant, and
  `boardPos` (`FUN_0043d4b0`) is in the same boat.
- Followed the puzzle-load call chain one layer deeper
  (`re/scripts/GridOffsetInvestigate4.java`, `DecompileOne2.java`):
  `FUN_00491a90` (the puzzle `<board>` branch) is called from exactly one
  site, `FUN_004aa620` — confirmed to be the direct analog of this
  remake's own `loadPuzzle()`: it literally builds the string
  `"Puzzles/" + <name>`, fetches and parses that XML, and constructs the
  `ProtoPuzzle`. Its own single caller is `FUN_004aa290`. This confirms
  the parse/storage chain end-to-end but still hasn't reached the
  different code path (triggered when a puzzle actually _starts_, not
  when it's loaded) that would read `ProtoGameBoard`'s stored
  `gridOffset` and build a live, positioned `GameBoard` from it — that's
  deeper in screen-transition/game-state-machine code, structurally
  different from the parsing/math code this whole investigation has been
  in so far.
- **Superseded for the remake's practical purposes**: rather than keep
  chasing `tileSize`/`boardPos` through unfamiliar state-machine code,
  `client/src/render.ts`'s `BOARD_CALIBRATION` sidesteps the question
  entirely by measuring the real board-art PNGs' own drawn tile-grid
  boundaries directly (pixel edge-tracing + visual confirmation - see the
  main `README.md`'s "Board grid calibration"), and confirmed the same
  quadrilateral fits every board-art file. That's measured from the art,
  not reverse-engineered from the engine, so it doesn't close this
  investigation - the engine's own exact `gridOffset`→`boardPos` hop is
  still an open question if it's ever worth resurrecting (e.g. if a board
  art file surfaces that doesn't match the shared calibration).
- Not yet cross-checked against the ARM (iOS) binary at all — this
  investigation only ran on the Steam x86 build so far, same as the
  early damage-formula work before it moved to Steam.

## Open questions / next steps

1. **Damage formula: RESOLVED 2026-09-23, statically** — see "Damage
   formula: fully recovered" under the Steam build section. No dynamic
   trace needed. The rest of this entry is history. It superseded the ARM-side
   dead end described below (kept as history/context, since the "virtual
   = presentation, non-virtual = rules" pattern and the "search for
   damage-sounding names" dead end it describes both cross-validated
   cleanly on the Steam binary too). **Next step is dynamic, not static —
   see `re/WINDOWS_DYNAMIC_TRACE.md`** for the full breakpoint/address
   plan (confirmed ASLR is off, image base `0x00400000`, so every address
   found so far applies directly in a live debugger) and a ready-made
   real-unit test matrix to trace through x32dbg on Windows.

   Everything decompiled on the ARM side was about
   legality/targeting, not resolution. A string search for
   `Hitpoints`/`Defense`/`Power`/`Damage`/`Combo`/`crit` found the
   literals (they're XML tag names) but almost no code references them —
   they're likely parsed via a generic reflection-style property table
   rather than the direct-lookup pattern used for ability names, so this
   needs a different approach: e.g. decompile the `Entity` constructor to
   find the struct offset for `Hitpoints`, then search for arithmetic
   (subtraction) on that specific offset across the binary; or trace
   forward from wherever a highlighted/candidate action actually gets
   submitted (haven't found the "submit action" handler yet either).
   Note: `Entity`'s own virtual methods (`FUN_00108d04`, `FUN_0010948c`,
   both decompiled) turned out to be animation/sound _state-dispatch_
   (picking a clip/pitch based on entity state), not math — this seems to
   be a consistent pattern (**virtual = presentation dispatch per
   subclass, non-virtual = shared rules math**), meaning vtable-walking
   has likely hit its ceiling for finding combat math specifically.

   **Update**: found `Entity`'s constructor/destructor pair by searching
   Ghidra's _own_ xref database (not the raw byte-scanner) for references
   to its three vtable-start addresses — `getReferencesTo()` found them
   fine here (2 hits each, all inside the same two functions), because
   these are `MOVW`/`MOVT`-materialized constants that Ghidra's "ARM
   Constant Reference Analyzer" (runs as part of standard auto-analysis)
   already understood and recorded, unlike the RTTI data pointers, which
   needed the manual raw-scan technique. **Lesson for next time: try
   `getReferencesTo()` before reaching for the raw byte-scanner** — it
   only fails for the RTTI typeinfo/vtable _data_ structures specifically,
   because nothing ever typed those bytes as pointers.

   `FUN_00107f18` (ctor) / `FUN_001080f8` (dtor) are now confirmed as
   `Entity`'s base constructor/destructor (`re/findings/entity_constructors.c`).
   The constructor only default-initializes generic bookkeeping fields —
   a type/category id (param_2, stored at offset 0x8), position-like
   coordinate pairs (offsets 0x9-0xa and 0x16-0x17, defaulted to -1,-1
   via the same coordinate-constructor helper identified earlier), an
   owned resource pointer at 0x14 (released in the destructor via a
   vtable call — likely the `Cocos*Link` presentation-layer object), and
   assorted flags/handles. **No `Hitpoints`/`Defense`/`Power` field is
   initialized here at all** — confirms combat stats live on a _derived_
   class (probably something like a `Unit` class between `Entity` and the
   concrete civ-specific types), not on `Entity` itself. That derived
   class's name/vtable is not yet identified — next step is to search the
   ~119 known class names (`re/findings/cpp_classnames.txt`) not yet
   vtable-mapped for a plausible candidate, or find _its_ constructor the
   same way now that the technique is proven to work end-to-end.

   **Checked**: no `Unit`/`Hero`/`Character`/`Combat`/`Stat` class exists
   among the known 119 C++ names. Combined with the constructor storing
   its `param_2` "type" tag at offset `0x8`, the more likely shape is that
   **`Entity` _is_ the unit class**, and stats get loaded via a distinct
   non-virtual second-phase init method (something like
   `Entity::LoadFromProto(ProtoEntity*)`) called right after construction
   at the unit-spawn call site — not via subclassing. To find it: locate
   callers of `FUN_00107f18` (Entity's ctor, at `0x00107f18`) via
   `getReferencesTo()` (now proven reliable), read the spawn call site,
   and look for what gets called on the new instance immediately after
   construction. That's the concrete next step.

2. ~~Small "destructor-only" classes need their non-virtual methods found
   by a different technique.~~ **Done, on the Steam binary**: search for
   callers of the constructor _function address_ directly (not references
   to the vtable pointer, which only ever finds the ctor/dtor themselves)
   — see `re/scripts/FindCtorCallSites.java` and "Small-classes technique"
   under the Steam build section above. This is what led to the whole
   damage-pipeline trace. Not yet redone on the ARM binary specifically,
   but the technique should transfer directly (same logic: constructors
   are never virtual, so `getReferencesTo()` on the ctor's own entry point
   finds real call sites instead of just the ctor/dtor pair).
3. Only 18 of ~119 known C++ class names have been vtable-mapped so far.
   `MapClassVtables.java`'s `targets` array can just be extended and
   rerun — it's fast (~15s) now that the technique is validated.
4. Full puzzle DSL tag vocabulary (33 tags, cross-validated against a real
   challenge file) is in the conversation history that produced this repo
   state but not yet saved to a file here — worth extracting properly:
   `grep -ohE "<[A-Za-z][A-Za-z0-9]*" Payload/itactics.app/Puzzles/*.xml`.
5. **Board tile→screen positioning** (see "Board tile→screen positioning"
   under the Steam build section above): formula shape, the row-perspective
   constants (`1.4 × tileY²`, half-tile center anchor), and the
   `ProtoGameBoard.gridOffset` storage location are all confirmed; still
   open is (a) where `gridOffsetX`/`gridOffsetY` flow from `ProtoGameBoard`
   into the live `GameBoard`'s actual on-screen position, and (b) the real
   `tileSize` value (delegates through an untraced object, vtable slot
   `0x14`). The puzzle-load call chain is traced one more layer deeper now
   (`FUN_00491a90` → `FUN_004aa620`, confirmed as this remake's own
   `loadPuzzle()` equivalent) but hasn't yet crossed into the
   screen-transition/game-state code where a puzzle's board actually gets
   built and positioned - that's a structurally different area than the
   parsing/math code this has stayed in so far. Low priority now: the
   remake's own `render.ts` sidesteps this by measuring the real board-art
   PNGs' drawn grid directly instead (`BOARD_CALIBRATION`) - only worth
   resuming if a board art file ever turns up that doesn't fit the shared
   calibration.
6. **Resolved 2026-09-27** - the threshold is in the anim resolver
   `FUN_004492a0`'s Idle case: see "Hit reactions and big attacks" above.
   It was missed below because that resolver is reached through
   `FUN_00449220`'s callers without being one of them itself. Kept for the
   record: **IdleWeak/IdleFull hp threshold: AnimType enum confirmed, the actual
   hp-fraction compare not found; static analysis hit a wall.** The
   remake wires a unit's rest pose to `IdleFull` at full hp / `Idle`
   otherwise (`client/src/game-controller.ts`'s `#currentAnim`), but has
   no threshold for `IdleWeak` yet. `re/scripts/FindIdleAnimXrefs.java`
   found `FUN_00404120` (`re/findings/steam_idle_anim_decompiled.c`), the
   AnimName string→enum table every `.Puppet`'s `Anim type='...'` resolves
   through: `Idle=0, IdleWeak=1, IdleActive=2, IdleFull=3, ...,
Damaged=0xf, ..., KnockedOut=0x13, KnockedOutIdle=0x14, Death=0x15`
   (full table in that file). `FUN_00449220(animType, flag)` is the
   runtime "set current AnimType" sink - confirmed via
   `FUN_0042d720` (the ~15KB per-entity per-frame presentation-update
   function), which calls it with a dynamically-computed reaction type
   (`0xf`/`0x10`/`0x13`/`0x14`/`0x15`) gated on a "just got hit"/KO check,
   _not_ an hp-fraction compare - so that block only picks between
   Damaged-family and KnockedOut reactions, never `IdleWeak`/`IdleFull`.
   `re/scripts/FindAnimTypeSetters.java` found all 14 functions calling
   `FUN_00449220` binary-wide (`steam_animtype_setter_callers*.txt/.c`) -
   read every one; all are one-shot reaction/effect/queue playback (buff
   procs, taunt-award popups, combat-log replay, upgrade-effect spawns),
   none hp-gated. `re/scripts/DecompileEntityVirtuals.java` also
   decompiled every `Entity` vtable slot (`steam_entity_virtuals_decompiled.c`)
   - only one (`FUN_00443c60`) touches `FUN_00449220`, and it's a
     knocked-out-flag check (`Idle` vs `KnockedOutIdle`), not
     `IdleWeak`/`IdleFull`. Also checked: none of `FUN_0044dbf0`'s (the
     `entity, 0` max-hp getter used by the confirmed HP-bar-fill code, see
     "Damage formula" instance offset `0x38`) 30 direct callers compute an
     hp-fraction outside health-bar-width contexts either. Conclusion: the
     hp% gate for `IdleWeak`/`IdleFull` either lives in code not reached by
     any of these xref chains (e.g. a raw field-store the entity's
     presentation tick reads back, rather than a fresh call through
     `FUN_00449220` every time hp changes), or - can't be ruled out without
     a dynamic trace - isn't actually wired up as a live hp-driven mechanic
     in this build at all. **Next step is dynamic, not static**, same
     conclusion as the damage-formula investigation: breakpoint
     `FUN_00449220` (or watch instance offset `0x38`/current-AnimType field
     writes) in a live match via x32dbg, drop a unit's hp with real hits,
     and see exactly when/whether the visible idle pose actually changes -
     see `re/WINDOWS_DYNAMIC_TRACE.md` for the breakpoint-setup pattern
     (same image base, same "no ASLR" setup) to adapt.

## Licensing note

Original art/audio/text are Robot Entertainment's copyrighted work — fine
to use as a private behavioral reference while building, but a
distributed remake needs its own assets and name.
