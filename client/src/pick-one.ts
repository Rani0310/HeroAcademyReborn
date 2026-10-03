// A random pick from a short list. Split out of game-controller.ts.

import type { Rng } from "@heroacademy/rules";

/** One of `options` at random - the throw/land sound sets, so repeats don't sound mechanical, or a loser's Defeated variant. */
export function pickOne<T>(options: readonly T[], rng: Rng): T {
  return options[
    Math.min(Math.floor(rng() * options.length), options.length - 1)
  ] as T;
}
