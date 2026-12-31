// How many games a player can have going at once. The original's client
// counts the player's games not over yet - those on their turn and those
// on the opponent's, invitations included (iOS 0x2f8a04) - against a cap
// of 40 (0x263670), and with it reached, puts up its "Too Many Games"
// alert (0x2627bc) in place of Create Game, Quick Game or Rematch; its
// server answered a new game past it with TooManyGamesAlready. The
// remake's server refuses that new game, and its games list checks before
// Create Game, both from here; the client words the alert from the
// original's string table.

/** The most games a player can have going at once: the original's 40, raised by the user to 50 (2026-12-17), then 100 (2026-12-30). */
export const MAX_ACTIVE_GAMES = 100;
