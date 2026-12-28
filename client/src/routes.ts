// Where each screen of the app lives. The menus and the board are screens
// of one page, index.html (see app.ts), each at its own address on it, so a
// reload, a bookmark and the browser's back and forward buttons all land on
// the screen they should.
import { DEFAULT_PUZZLE } from "./config.js";

/** A screen of the app, and what it shows. */
export type Route =
  | { screen: "home" }
  /** The signed-in player's games: where Play leads once they're signed in. */
  | { screen: "games" }
  /** Create Game: how to find an opponent (the original's SelectGameTypeViewController). */
  | { screen: "create-game" }
  /** The team picker for a new game against `opponent` (the original's SelectTeamViewController). */
  | { screen: "new-game"; opponent: string }
  /** The team picker for a game against a random opponent (the same screen, its type 1). */
  | { screen: "random-opponent" }
  /** One of the player's games on the games server, its board opened (the original's gotoGame). */
  | { screen: "game"; id: string }
  /** The team picker answering the invitation to game `id` (the original's gotoAcceptScreen). */
  | { screen: "invitation"; id: string }
  /**
   * The team picker for a rematch of the finished game `id` against
   * `opponent`, from its board's Rematch (the original's
   * gotoRematchScreen).
   */
  | { screen: "rematch"; id: string; opponent: string }
  /** Settings, behind the home screen's gear: the account, and the game's options. */
  | { screen: "settings" }
  /**
   * Customize (the original's StoreViewController): its four sections, or
   * with `section`, one of them - "color", Uniform Colors.
   */
  | { screen: "customize"; section: "color" | null }
  /**
   * Customize's Avatars: the packs they come in (the original's
   * AvatarStoreViewController), or with `pack`, one of them, its avatars to
   * pick from (AvatarPackDetailsViewController), by its AvatarPacks.xml
   * inventoryID.
   */
  | { screen: "customize"; section: "avatars"; pack: string | null }
  /** The challenge menu: the divisions, or with `pack`, one division's challenges. */
  | { screen: "challenges"; pack: string | null }
  /**
   * A challenge's board. `pack` is the division it was picked from, which
   * its back button returns to - null for a puzzle reached some other way
   * (an old challenge.html link, a dev rig's puzzle), whose back goes to
   * the list of divisions instead.
   */
  | { screen: "board"; pack: string | null; puzzle: string }
  /**
   * A two-player match on gameboards.xml's board `board` (0-based, in the
   * file's order), the player fielding the civs.xml team named `team`.
   * Only reached by its address for now: the Create Game screens that
   * lead to it aren't built yet.
   */
  | { screen: "match"; board: number; team: string };

/** The team a match's address fields when it names none: civs.xml's first. */
export const DEFAULT_MATCH_TEAM = "humans";

/** The screen `search` (a `location.search`) addresses. Anything unrecognised is the home screen. */
export function routeFromSearch(search: string): Route {
  const params = new URLSearchParams(search);
  const screen = params.get("screen");
  if (screen === "games") return { screen: "games" };
  if (screen === "create-game") return { screen: "create-game" };
  if (screen === "random-opponent") return { screen: "random-opponent" };
  const opponent = params.get("opponent");
  if (screen === "new-game" && opponent !== null) {
    return { screen: "new-game", opponent };
  }
  const id = params.get("id");
  if ((screen === "game" || screen === "invitation") && id !== null) {
    return { screen, id };
  }
  if (screen === "rematch" && id !== null && opponent !== null) {
    return { screen, id, opponent };
  }
  if (screen === "settings") return { screen: "settings" };
  if (screen === "customize") {
    if (params.get("section") === "avatars") {
      return {
        screen: "customize",
        section: "avatars",
        pack: params.get("pack"),
      };
    }
    // Any other section (a typo, a stale bookmark) is the menu, rather
    // than a screen with nothing on it.
    return {
      screen: "customize",
      section: params.get("section") === "color" ? "color" : null,
    };
  }
  if (screen === "challenges") {
    return { screen: "challenges", pack: params.get("pack") };
  }
  if (screen === "board") {
    // A board with no `id` is the puzzle a bare challenge.html link always
    // opened - see config.ts's DEFAULT_PUZZLE.
    return {
      screen: "board",
      pack: params.get("pack"),
      puzzle: params.get("id") ?? DEFAULT_PUZZLE,
    };
  }
  if (screen === "match") {
    // A board number that isn't one shows up as the board screen's "Failed
    // to load" message, rather than quietly playing some other board.
    return {
      screen: "match",
      board: Number(params.get("board") ?? 0),
      team: params.get("team") ?? DEFAULT_MATCH_TEAM,
    };
  }
  return { screen: "home" };
}

/** The address of `route`'s screen. */
export function routeUrl(route: Route): string {
  if (route.screen === "home") return "index.html";
  if (route.screen === "games") return "index.html?screen=games";
  if (route.screen === "create-game") return "index.html?screen=create-game";
  if (route.screen === "random-opponent") {
    return "index.html?screen=random-opponent";
  }
  if (route.screen === "new-game") {
    return `index.html?screen=new-game&opponent=${encodeURIComponent(route.opponent)}`;
  }
  if (route.screen === "game" || route.screen === "invitation") {
    return `index.html?screen=${route.screen}&id=${encodeURIComponent(route.id)}`;
  }
  if (route.screen === "rematch") {
    return `index.html?screen=rematch&id=${encodeURIComponent(route.id)}&opponent=${encodeURIComponent(route.opponent)}`;
  }
  if (route.screen === "settings") return "index.html?screen=settings";
  if (route.screen === "customize") {
    return route.section === null
      ? "index.html?screen=customize"
      : `index.html?screen=customize&section=${route.section}` +
          (route.section === "avatars" && route.pack !== null
            ? `&pack=${encodeURIComponent(route.pack)}`
            : "");
  }
  if (route.screen === "match") {
    return `index.html?screen=match&board=${route.board}&team=${encodeURIComponent(route.team)}`;
  }
  const pack =
    route.pack === null ? "" : `&pack=${encodeURIComponent(route.pack)}`;
  if (route.screen === "board") {
    return `index.html?screen=board${pack}&id=${encodeURIComponent(route.puzzle)}`;
  }
  return `index.html?screen=challenges${pack}`;
}

/**
 * The screen `route`'s back button leads to: a board goes back to the
 * division it's in, a division up to the list of divisions, that list (and
 * the games and settings screens, and a match) to the home screen, and the
 * home screen has none. A pack of avatars goes back to the packs, a
 * Customize section to the Customize menu, and that menu to the home screen - though, opened from the games
 * list's Customize Your Team, its back pops back there. Create Game, a game's board and an invitation go
 * back to the games, the team picker (for a named opponent or a random
 * one) to Create Game, and a rematch's to the board of the game it's a rematch of (the original pushes it over
 * that board, and its Cancel pops back to it).
 */
export function parentRoute(route: Route): Route | null {
  if (route.screen === "home") return null;
  if (route.screen === "rematch") return { screen: "game", id: route.id };
  if (
    route.screen === "create-game" ||
    route.screen === "game" ||
    route.screen === "invitation"
  ) {
    return { screen: "games" };
  }
  if (route.screen === "new-game" || route.screen === "random-opponent") {
    return { screen: "create-game" };
  }
  if (
    route.screen === "games" ||
    route.screen === "settings" ||
    route.screen === "match"
  ) {
    return { screen: "home" };
  }
  if (route.screen === "board") {
    return { screen: "challenges", pack: route.pack };
  }
  if (route.screen === "customize") {
    if (route.section === "avatars" && route.pack !== null) {
      return { screen: "customize", section: "avatars", pack: null };
    }
    return route.section === null
      ? { screen: "home" }
      : { screen: "customize", section: null };
  }
  return route.pack === null
    ? { screen: "home" }
    : { screen: "challenges", pack: null };
}
