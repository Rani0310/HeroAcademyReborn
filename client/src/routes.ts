// Where each screen of the app lives. The menus are screens of one page,
// index.html (see app.ts), each at its own address on it, so a reload, a
// bookmark and the browser's back and forward buttons all land on the
// screen they should. The board is still its own page, challenge.html.

/** A screen of the app, and what it shows. */
export type Route =
  | { screen: "home" }
  /** The challenge menu: the divisions, or with `pack`, one division's challenges. */
  | { screen: "challenges"; pack: string | null };

/** The screen `search` (a `location.search`) addresses. Anything unrecognised is the home screen. */
export function routeFromSearch(search: string): Route {
  const params = new URLSearchParams(search);
  if (params.get("screen") === "challenges") {
    return { screen: "challenges", pack: params.get("pack") };
  }
  return { screen: "home" };
}

/** The address of `route`'s screen. */
export function routeUrl(route: Route): string {
  if (route.screen === "home") return "index.html";
  const pack =
    route.pack === null ? "" : `&pack=${encodeURIComponent(route.pack)}`;
  return `index.html?screen=challenges${pack}`;
}

/**
 * The screen `route`'s back button leads to: a division goes up to the list
 * of divisions, that list to the home screen, and the home screen has none.
 */
export function parentRoute(route: Route): Route | null {
  if (route.screen === "home") return null;
  return route.pack === null
    ? { screen: "home" }
    : { screen: "challenges", pack: null };
}

/** The address of a challenge's board. */
export function challengeUrl(puzzleId: string): string {
  return `challenge.html?id=${encodeURIComponent(puzzleId)}`;
}
