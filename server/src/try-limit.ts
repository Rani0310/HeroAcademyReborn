// How often a password can be guessed at. Kept in memory, so a restart
// forgets it: Render runs one copy of the server, and a guesser can't make
// it restart.

/** How many tries an email gets within TRY_WINDOW_MS of the first. */
export const MAX_TRIES = 10;
export const TRY_WINDOW_MS = 15 * 60 * 1000;

export class TryLimit {
  /** Each email tried, oldest first, with how often and since when. */
  readonly #tried = new Map<string, { tries: number; since: number }>();
  readonly #now: () => number;

  constructor(now: () => number = Date.now) {
    this.#now = now;
  }

  /** How many emails are being counted right now. */
  get size(): number {
    return this.#tried.size;
  }

  /**
   * Counts a try at `email`, whether or not it has an account, and says
   * whether it's allowed. Counted before the password's checked, so
   * guesses sent all at once can't slip through together.
   */
  take(email: string): boolean {
    const now = this.#now();
    // Those whose time is up are at the front, first tried longest ago.
    for (const [other, { since }] of this.#tried) {
      if (now - since < TRY_WINDOW_MS) break;
      this.#tried.delete(other);
    }
    const key = keyOf(email);
    const tried = this.#tried.get(key) ?? { tries: 0, since: now };
    this.#tried.set(key, tried);
    if (tried.tries >= MAX_TRIES) return false;
    tried.tries++;
    return true;
  }

  /** Starts `email` afresh: its player got in. */
  forget(email: string): void {
    this.#tried.delete(keyOf(email));
  }
}

/** Accounts are found by email ignoring its case and the space around it. */
function keyOf(email: string): string {
  return email.trim().toLowerCase();
}
