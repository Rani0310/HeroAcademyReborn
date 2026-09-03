# sim — headless AI-vs-AI match runner

Plays a whole game on top of `@heroacademy/rules`: build a match state
from one of the shipped puzzle boards, then let a heuristic AI take both
sides until someone is wiped out.

```
node sim/run.ts                      # random board (random seed)
node sim/run.ts --seed=42            # reproducible
node sim/run.ts --board=challenge044 --verbose
node sim/run.ts --list               # every board the sim can run
```

Flags: `--seed=N` `--board=<name|path>` `--max-plies=N` `--beam=N`
`--aggression=N` `--verbose` `--list`

Runs directly on Node's built-in TypeScript stripping (needs Node ≥ 22.6;
tested on 26). No build step. `npm --prefix sim run typecheck` for the
`tsc` pass (uses `node-shims.d.ts` so it needs no `@types/node`).

## What it does and doesn't model

The rules engine has the turn loop (5 AP, Move / Attack as 1-AP atomic
actions, alternating players), movement/LoS/range, and the full combat
pipeline (damage, mitigation by defense/resist, knockback, leech, AoE,
chain, barriers, on-hit buffs). The sim drives all of that.

It does **not** have what a real Hero Academy game also needs, because
the engine doesn't yet:

- **Win condition** — the engine never sets `gameOver` (real HA: lose
  your last "keeps player in game" tile, or both crystals fall). The sim
  substitutes plain **team-kill**: you lose when you have no standing
  units. Any `Crystal` preplaced on a board is fielded as an ordinary
  (immobile, non-attacking) unit, so it just has to be killed too.
- **Hand / deploy / items / spells** — no tile bag, no deploy action, no
  equipment or potions. Boards are whatever `<preplace>` puts down.
- **Healing / revive** — `canHeal` / `canRevive` exist as flags but
  there's no heal action, so clerics/priestesses only ever attack.
- **Real damage numbers** — `mitigate()` is a placeholder
  (`power − defense`, clamped to 1); see `rules/src/queries.ts`.

So this is a legitimate exercise of the rules engine, not a faithful
game of Hero Academy. Many shipped boards start with one side pre-damaged
(they were puzzles for the human to win), so P0 wins most seeds; that's
the board set, not a bug.

## Layout

| file              |                                                                                                                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `run.ts`          | CLI: arg parsing, board pick, printing                                                                                                                                                        |
| `game.ts`         | `buildState` + `runGame` loop + team-kill win condition                                                                                                                                       |
| `ai.ts`           | beam search over the AP budget, `evaluate` heuristic                                                                                                                                          |
| `data.ts`         | load settings / buffs / database / a puzzle's board block                                                                                                                                     |
| `xml.ts`          | jsdom-backed XML readers (Node port of `client/xml-utils`)                                                                                                                                    |
| `rng.ts`          | seeded mulberry32                                                                                                                                                                             |
| `versus-check.ts` | headless smoke test of the client's versus-mode pieces (`client/dist/{gameboards,rosters,ai}.js`) on the real `gameboards.xml` — `node sim/versus-check.ts --games=8` (build `client/` first) |
