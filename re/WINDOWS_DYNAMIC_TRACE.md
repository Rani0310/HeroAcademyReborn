# Dynamic trace plan: pinning down the real damage formula

This picks up where static analysis (Ghidra, on macOS) left off. Full
background is in `re/README.md` under "Damage formula" (Steam build
section) — this file is the actionable, self-contained brief for the
dynamic half of the investigation, meant to be usable from a fresh
Claude Code session on the Windows machine with no other context.

## The one open question

Everything about *how* damage resolves has been mapped statically:
`FUN_0042bb40` reads `Power`, multiplies it by a context-dependent
falloff/big-attack factor, then calls `FUN_00448a70`, which dispatches on
`DamageType` to `FUN_0044d5d0` (physical, reads `Defense`) or
`FUN_0044d7c0` (magic, reads `Resist`), each returning
`min(1.0, (int)stat × 2.0)`. The `Power`-derived value is then
**discarded**, replaced by that mitigation-factor value, before being
applied to HP.

Real `Defense`/`Resist` values in the actual game data are only ever
`{0, 10, 20, 30}` — every non-zero value saturates the formula above
identically, which would make the three non-zero tiers mechanically
indistinguishable. That's suspicious enough to be worth direct
verification: **watch the real floating-point value that comes out of
`FUN_0044d5d0`/`FUN_0044d7c0` for actual hits against defense-10, -20,
and -30 targets, and see whether they really are equal.** If they're not,
something in the static trace was misread and needs revisiting; if they
are, that's a genuine (if surprising) confirmed game-design fact.

## Setup

Confirmed via PE header inspection (no debugger needed for this part):
**ASLR/DYNAMICBASE is off** on both the original and Steamless-unpacked
`HeroAcademy.exe`, image base `0x00400000` in both cases — so every
address below can be used directly in the debugger with no rebasing
math, as long as you're debugging one of these same two files.

1. Get the repo (or at minimum `HeroAcademySteam/` and `re/`) onto the
   Windows machine.
2. Install [x64dbg](https://x64dbg.com/) — it ships both `x32dbg.exe`
   and `x64dbg.exe`; **use `x32dbg.exe`**, this is a 32-bit target.
3. Try running `re/HeroAcademy.unpacked.exe` directly first (simplest —
   guaranteed identical to what was analyzed). If it won't launch
   standalone (some Steamworks titles need `steam_api.dll` + the Steam
   client running even offline), launch the original
   `HeroAcademySteam/HeroAcademy.exe` through Steam instead and attach
   x32dbg to the running process — SteamStub decrypts in place at the
   same `0x00400000` base, so the same addresses still apply.
4. Start a real match or challenge with two units adjacent to each
   other, using the test matrix below.

## Breakpoints

All addresses are RVAs from image base `0x00400000` (i.e. use them
exactly as written — e.g. set a breakpoint at `0042bb40`).

| Address | Function | What to do there |
|---|---|---|
| `0042bb40` | `FUN_0042bb40` — per-target action resolver | Optional outer bookmark; not required if the two below are enough. |
| `0042c577` | `MOV ECX,[EAX+0x140]` — Power read | Confirms you're mid-resolution for the attack you just triggered. |
| `0042c5db` | `CALL FUN_00448a70` | **Log `EBX` here** (this is `(int)(Power × F)`, the value about to be passed in and then, per the static trace, discarded). |
| `0044d5d0` | `FUN_0044d5d0` (physical mitigation) | Step through to its `RET`; **log the FPU return value (`ST0`)** — this is the actual mitigation factor for a physical hit. |
| `0044d7c0` | `FUN_0044d7c0` (magic mitigation) | Same, for magic hits. |
| `00448a70` | `FUN_00448a70` return point (right after `CALL FUN_0044d5d0`/`FUN_0044d7c0` inside it, before `param_2 = param_4 + param_2`) | **Log `EAX`/`param_2`** — the value right after mitigation replaces the incoming amount. |
| `004490e0` | `FUN_004490e0` — clamped pool apply | **Log the incoming parameter** (the actual signed delta about to be applied) and, before/after single-stepping past it, **log `[ESI+0x38]` or `[target+0x38]`** (current HP field) to see the real before/after HP. |

x64dbg's conditional/logging breakpoints (right-click a breakpoint →
"Edit breakpoint" → log expression, or use the command bar:
`bp 0044d5d0`, `SetBreakpointCondition`, `log "Defense mitigation: {ST0}"`)
can capture all of this without manually single-stepping every hit —
worth setting those up once, then just triggering several real attacks
in a row and reading the log.

## Real-data test matrix

All values straight from `database.xml`, `Power` held constant at `200`
so only `Defense` varies — isolating exactly the open question above.
All are melee range (adjacent placement):

| Unit | Power | Defense | Resist | HP | DamageType |
|---|---|---|---|---|---|
| `sh-sword` / `chieftain` / `engineer` / `ninja` | 200 | 0 | 0 | varies | physical |
| `paladin` | 200 | 10 | 10 | 900 | physical |
| `knight` / `warrior` | 200 | 20 | 0 | 1000 / 800 | physical |
| `voidmonk` | 200 | 20 | 20 | 800 | physical |
| `spider` | 200 | 30 | 0 | 1200 | physical |

Attack each of these with the same attacker (constant `Power=200`,
`DamageType=physical`) and record, per hit:
- defender's `Defense`
- `EBX` at `0042c5db` (pre-mitigation value)
- `ST0` at `FUN_0044d5d0`'s return (the mitigation factor)
- `EAX`/`param_2` at the point noted inside `FUN_00448a70`
- defender's actual HP before and after (from the UI, or from
  `[target+0x38]` directly)

A magic-damage pass (attacker with `DamageType=magic`, e.g. `wizard`,
against targets with `Resist` 0/10/20) through `FUN_0044d7c0` would
confirm the same pattern holds for the parallel path.

## Reporting back

Bring back (or paste into a continued session): the logged values above
for at least 3-4 real hits spanning the Defense tiers, plus whatever the
actual on-screen HP change was for each. That's enough to either
reconstruct the exact formula directly from real input/output pairs, or
confirm the "coarse mitigation" reading from the static trace and move
on to updating `remake/src/rules.js`'s `resolveDamage()` for real.
