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
  turned out to have *only* a virtual destructor in their vtable — no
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
  class names. It's an *observer* layer watching real gameplay events for
  tutorial purposes, not itself the rules engine.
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
- **Highlight state encodes *why*, not just *that*.** `FUN_0011bd3c`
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
plist we couldn't read; this one isn't. Full extracted copy:
`re/findings/Localizable_en.strings.txt` (1623 entries). Real challenge
dialog text is now in `remake/src/strings.js` instead of guessed placeholders.

### It's SteamStub-DRM-wrapped — unpack before analyzing

`HeroAcademy.exe` as distributed is wrapped in Valve's SteamStub DRM: the
real code is encrypted on disk and only decrypted in memory at runtime.
Static disassembly of the wrapped exe produces syntactically-valid but
semantically-nonsensical x86 (`INT1`, `RETF`, huge random immediates,
even at the program's own entry point) — Ghidra's full auto-analysis only
found 328 functions in a 5MB binary, which is implausibly low. Tell-tale
signs, if this comes up again: an executable section named `.bind` (not a
standard MSVC output section), and garbage disassembly *at the entry point
specifically* (developer-applied protection is never applied there; a whole-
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
   `.?AV<Name>@@`-style string right after the 8-byte header — a *different*
   mangling scheme than Itanium's length-prefix one, see
   `re/scripts/ReadTypeDescriptors.java` + the standalone Python demangler
   used to clean these up, `demangle_msvc.py` — reimplemented rather than
   fighting Ghidra's `MicrosoftDemangler` API, which threw on every one of
   the 680 successfully-read names for unclear reasons). Recovered
   **674 unique class names** this way — `re/findings/steam_classnames_unique.txt`
   (raw mangled + address: `steam_classnames.txt`; demangled + address:
   `steam_classnames_demangled.txt`).
2. Unlike Itanium (vtable slot points *directly* to the typeinfo object),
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
+ `steam_function_ranking.txt`. Same **virtual = presentation, non-virtual =
rules** pattern as the ARM binary holds here too (confirmed independently on
a completely different compiler/architecture, which makes it a real
architectural fact about the codebase, not a decompilation artifact):
`CandidateAction` and `ActionResultInfo` are still destructor-only in their
vtables even on this build, and `GameBoard`/`Entity`'s largest *virtual*
methods are cocos2d-x animation/selection-feedback code (`CCScaleTo`,
`CCEaseOut`, touch-to-scene coordinate conversion), not combat math.

Two genuine new rules-engine findings, both non-virtual helpers reached via
a shared `GameBoard` vtable+0x54 "is this tile a valid candidate" callback:

- **AOE splash targeting** (`FUN_00453320`): iterates a bounding box from
  `center − radius` to `bound + radius`, gates each tile on
  `abs(dx) + abs(dy) <= radius` *unless* a boolean parameter is set (in
  which case every tile in the box qualifies, no distance check) — this is
  almost certainly the `AOEUsesGridDistance` flag from `database.xml`
  (`voidmonk` has `AOEUsesGridDistance="true"`) made concrete: grid
  (Manhattan) falloff vs. a full square blast. Passing tiles get pushed
  into a `std::vector` via the callback's result.
- **Line-of-sight path collection** (`FUN_00453500`): walks from one point
  to another (whichever is greater lexicographically becomes the end,
  suggesting order-independence), same per-tile callback + vector collection
  pattern. This is the same algorithm `rules.js`'s `hasLineOfSight()`
  approximates by other means (a supercover line walk) — not yet
  cross-checked in detail against this real version; worth doing if AOE or
  ranged-attack LOS edge cases ever look wrong in the remake.

### Damage formula: still not found, but not for lack of a better tool now

Tried the same "search function names for damage/attack/combat/etc."
approach that doesn't apply well to ARM (x86 has real demangled names for
templates) — only 2 hits, both `KnockOutFadeInfo` boost-serialization
boilerplate, nothing named like a damage calculator. `ActionResultInfo`
(the class whose *name* most strongly suggests it holds a resolved combat
outcome) is still destructor-only here, same as ARM. The likely real
location is a non-virtual method reached from wherever a candidate action
actually gets submitted/confirmed — not yet located on either binary. See
open question #1 below; the Steam binary doesn't close this out by itself,
but it's a much better environment to keep digging in (real decompiler
output, real library type names, real strings) whenever that continues.

## Open questions / next steps

1. **Damage formula not yet found.** Everything decompiled so far is about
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
   both decompiled) turned out to be animation/sound *state-dispatch*
   (picking a clip/pitch based on entity state), not math — this seems to
   be a consistent pattern (**virtual = presentation dispatch per
   subclass, non-virtual = shared rules math**), meaning vtable-walking
   has likely hit its ceiling for finding combat math specifically.

   **Update**: found `Entity`'s constructor/destructor pair by searching
   Ghidra's *own* xref database (not the raw byte-scanner) for references
   to its three vtable-start addresses — `getReferencesTo()` found them
   fine here (2 hits each, all inside the same two functions), because
   these are `MOVW`/`MOVT`-materialized constants that Ghidra's "ARM
   Constant Reference Analyzer" (runs as part of standard auto-analysis)
   already understood and recorded, unlike the RTTI data pointers, which
   needed the manual raw-scan technique. **Lesson for next time: try
   `getReferencesTo()` before reaching for the raw byte-scanner** — it
   only fails for the RTTI typeinfo/vtable *data* structures specifically,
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
   initialized here at all** — confirms combat stats live on a *derived*
   class (probably something like a `Unit` class between `Entity` and the
   concrete civ-specific types), not on `Entity` itself. That derived
   class's name/vtable is not yet identified — next step is to search the
   ~119 known class names (`re/findings/cpp_classnames.txt`) not yet
   vtable-mapped for a plausible candidate, or find *its* constructor the
   same way now that the technique is proven to work end-to-end.

   **Checked**: no `Unit`/`Hero`/`Character`/`Combat`/`Stat` class exists
   among the known 119 C++ names. Combined with the constructor storing
   its `param_2` "type" tag at offset `0x8`, the more likely shape is that
   **`Entity` *is* the unit class**, and stats get loaded via a distinct
   non-virtual second-phase init method (something like
   `Entity::LoadFromProto(ProtoEntity*)`) called right after construction
   at the unit-spawn call site — not via subclassing. To find it: locate
   callers of `FUN_00107f18` (Entity's ctor, at `0x00107f18`) via
   `getReferencesTo()` (now proven reliable), read the spawn call site,
   and look for what gets called on the new instance immediately after
   construction. That's the concrete next step.
2. Small "destructor-only" classes (`ActionResultInfo`, `CandidateAction`,
   etc.) need their non-virtual methods found by a different technique —
   likely locating their constructors via `operator new(sizeof(class))`
   call-site patterns (this is what the official Ghidra RTTI script
   attempts internally) and walking forward/backward from there.
3. Only 18 of ~119 known C++ class names have been vtable-mapped so far.
   `MapClassVtables.java`'s `targets` array can just be extended and
   rerun — it's fast (~15s) now that the technique is validated.
4. Full puzzle DSL tag vocabulary (33 tags, cross-validated against a real
   challenge file) is in the conversation history that produced this repo
   state but not yet saved to a file here — worth extracting properly:
   `grep -ohE "<[A-Za-z][A-Za-z0-9]*" Payload/itactics.app/Puzzles/*.xml`.

## Licensing note

Original art/audio/text are Robot Entertainment's copyrighted work — fine
to use as a private behavioral reference while building, but a
distributed remake needs its own assets and name.
