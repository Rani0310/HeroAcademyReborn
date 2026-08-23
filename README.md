# Hero Academy remake — playable prototype

A working vertical slice: loads a real challenge XML file, renders the
board, and lets you select/move/attack dark elf units against the
preplaced human targets, tracking AP and KOs per the puzzle's win/loss
script. See `re/README.md` for the reverse-engineering this is built on.

## Run it

TypeScript across two npm workspaces (`rules/`, `client/`), compiled with
`tsc` - no bundler; the browser resolves `@heroacademy/rules` via a native
import map in `challenge.html`, everything else is plain relative ES
module imports.

```
cd HeroAcademy          # repo root
npm install
npm run build -w rules
npm run build -w client
python3 serve.py
```

Then open http://localhost:8420/ in a browser.

Use `serve.py`, not plain `python3 -m http.server` - the latter serves
the _entire_ repo (including `re/`'s notes and everything else under
`Payload/itactics.app/`) to anyone who requests it, and binds to every
network interface by default, not just this machine. `serve.py` is a
small stdlib-only wrapper that only serves the compiled output
(`client/dist/`, `rules/dist/`) plus the exact data files `config.ts`
fetches (see "Where the data comes from" below), and only accepts
connections from localhost.

## Where the data comes from

`client/src/config.ts` points straight at `Payload/itactics.app/` for
`database.xml`, `settings.xml`, and puzzle files - there's no copy and
no symlink. `Payload/itactics.app/` is the original extracted app
bundle; this project treats it as a read-only assets/resources folder
rather than duplicating anything out of it. One canonical file, no risk
of the game and the source data drifting out of sync.

## Screens

- `index.html` - home screen, recreated from the original's actual art
  assets (`MainMenuScreen_TF2.png`, `HeroAcademyLogo.png`, the menu
  button graphics, etc. - all fetched straight from `Payload/itactics.app/`,
  same no-duplication approach as the data files). Only "Challenges" is
  wired to anything; "Play!"/"Customize"/"Training" show a "not built
  yet" toast.
- `challenge.html` - the actual playable board (what used to be at
  `index.html`).

## Code layout

Two npm workspaces:

`rules/` - the pure combat/turn engine, meant to be shared by the
client, a future AI, and a future server. Never imports from `client/`.

| File         | Owns                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| `types.ts`   | `UnitStats`/`GameSettings`/`GridPos`                                       |
| `state.ts`   | `Board`/`Unit`/`GameState` (plain data) + `createUnit`/`cloneState`/etc.    |
| `queries.ts` | Movement range, attack range/LOS, damage - pure functions, no DOM          |
| `moves.ts`   | Atomic `Move` type + `generateMoves`/`applyMove` for a symmetric 2-player turn (reserved for an eventual `ai/`/`server/` - the puzzle client below doesn't use it, see its own doc comment for why) |

`client/` - rendering, DOM, and the puzzle-script DSL. Imports `rules/`
for everything combat-related.

| File                 | Owns                                                                |
| -------------------- | -------------------------------------------------------------------- |
| `config.ts`          | Every path/constant, in one place                                   |
| `types.ts`            | Puzzle-content types (script DSL, preplace, civ info)                |
| `xml-utils.ts`       | Generic XML-reading helpers                                         |
| `data-loader.ts`     | Turns the XML files into plain JS objects                           |
| `puzzle-engine.ts`   | Interprets the challenge's trigger/result script                    |
| `render.ts`          | Draws a `RenderState` onto a `<canvas>` - reads state, never changes it |
| `dom-ui.ts`          | The only file that touches `document.getElementById` etc.           |
| `game-controller.ts` | Composes `rules/`'s `GameState` with UI-only state (selection, undo history); the only place that _changes_ game state |
| `main.ts`            | Bootstraps: load data, build the controller, wire up DOM events     |

`main.ts` is deliberately short - if you want to see how the whole app
fits together, start there and follow the imports outward.

## What works

- Loads and parses the real `database.xml`, `settings.xml`, and a
  puzzle file (`config.js`'s `ACTIVE_PUZZLE`, currently `challenge000`)
  - nothing about unit stats or the puzzle setup is hardcoded.
- 9x5 board (from `settings.xml`), units placed exactly per the
  challenge's `<preplace>` list, including `healthFraction`.
- Click a dark elf unit (player 0) to select it: shows its move range
  (BFS over unoccupied tiles) and attack targets (Manhattan range +
  real line-of-sight, blocked by occupied tiles) - see `rules.js`,
  ported from the decompiled algorithms in `re/README.md`.
- Move, then the unit stays selected so you can immediately follow up
  with an attack (matches the original's AP-pool design - move and
  attack are independent 1-AP actions, not a single per-unit action).
- Damage, KO detection/removal, KO counting, AP deduction.
- The puzzle's script DSL is interpreted, not hardcoded:
  `onStart` (welcome dialog), `onNamedTag`, `onKO count=N` (victory),
  `onAPRemaining count=N` (defeat hint), `onUndo` - see
  `puzzle-engine.js`. Adding another challenge XML mostly means
  extending the tag vocabulary it handles, not rewriting it.
- Undo (snapshot-based, not a move-reversal stack).
- Completion tracking (`progress.js`, localStorage-backed): beating
  `challenge000` marks it complete, and the Challenges menu shows the real
  checked/unchecked marker (`PuzzleMarker-checked-hd.png` /
  `-unchecked-hd.png`) accordingly. The 6 "Meet the X" rows always show
  unchecked - there's no per-civ series to complete yet, so that's the
  honest state, not a placeholder standing in for real progress.

## What's a placeholder, not reverse-engineered

- **`resolveDamage()` in `rules.js`**: `max(1, Power - Defense)`. The
  original's real formula was not recovered (`re/README.md` open
  question #1) - this is a simple stand-in so challenges are playable
  now. Swap it out if/when the real formula is found.
- **Dialog text** (`strings.js`): the original's localized strings live
  in a compiled binary `Localizable.strings` we couldn't read as text,
  so challenge dialog copy is placeholder text keyed by the same string
  keys the XML references.
- **Art**: units are colored circles with a 2-letter label + HP bar,
  not the original sprites/animations (`.Puppet`/`.PuppetAnim` XML -
  plain text, not reversed, just not wired up to rendering yet).

## Only challenge000 is wired up

The puzzle DSL interpreter only handles the subset of tags
challenge000 uses (`onStart`, `onNamedTag`, `onKO`, `untilTag` /
`onAPRemaining` / `onUndo`, `hideUI`, `hideAllDialogs`, `showDialog`,
`setSection`, `sendTag`, `victory`, `defeat`, `showArrow`, `hideArrow`).
The full DSL vocabulary is 33 tags (documented in `re/README.md`) -
other puzzles will hit unhandled ones (logged, not crashed) until
`puzzle-engine.js` grows to cover them. Switching puzzles is
`ACTIVE_PUZZLE` in `config.js`.

## Long-term shape

Staying a web app for now - it can run offline once loaded (all game
logic is client-side; a server would only be needed for login/
multiplayer/save-sync later, not for playing a challenge) and reaches
any device from one codebase. A native-feeling desktop build later
means wrapping this in Tauri or Capacitor, not a rewrite.

## Natural next steps

1. Multi-select support for other puzzles' preplace/deploy variety.
2. Deploy mechanic (placing tiles from a hand) - not implemented at all
   yet, only pre-placed units and move/attack.
3. Wire in more puzzle DSL tags as more challenges get tried.
4. Real unit art (parse `.Puppet` XML, even just static poses to start).
5. Find the real damage formula (see `re/README.md`) and swap it in.
