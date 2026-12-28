// Central place for every path/constant the rest of the app needs.
// Data files are never copied - they're fetched directly from the
// original extracted app bundle, which we treat as a read-only assets
// folder for this project. This is the Steam extraction (same root
// puppet-loader.ts already uses for all character/board art) - it's
// byte-identical to the iOS one for database.xml/civs.xml/settings.xml/
// every puzzle, so there's no reason to keep two copies of the game data;
// only the iOS-exclusive home/challenge-select screen chrome (Steam never
// shipped equivalent art for those two screens) still comes from
// Payload/itactics.app - see home.ts/challenges.ts/index.html.
const ASSET_ROOT = "HeroAcademySteam/data";

// The localized text lives outside data/, next to the Steam build's
// executable rather than with the game data - see strings.ts for why this
// build's copy is the readable one.
const STRINGS_ROOT = "HeroAcademySteam/itactics/en.lproj";

// The iOS extraction. "Steam is canonical" above is really a rule about not
// keeping two copies of a file that is byte-identical in both - and
// challengesCategories.xml is the one file where the two builds genuinely
// differ, so that rule has nothing to say about it. Steam has no storefront,
// so its copy folds the paid pack into "Meet the Shaolin" and the tutorials
// into "Meet the Council", leaving two run-together categories under one
// `"<A> & <B>"` name each (and, in doing so, an unescaped `&` that makes the
// whole file invalid XML - see re/README.md). The iOS copy ships the seven
// packs separately, exactly as the menu wants them.
const IOS_PUZZLE_ROOT = "Payload/itactics.app/Puzzles";

export const PATHS = {
  database: `${ASSET_ROOT}/database.xml`,
  civs: `${ASSET_ROOT}/civs.xml`,
  settings: `${ASSET_ROOT}/settings.xml`,
  // The five home and five away uniform colours a player's units can be
  // drawn in - see player-colors.ts.
  playerColors: `${ASSET_ROOT}/PlayerColors.xml`,
  // The avatars a player can pick, in their packs - see avatars.ts.
  avatarPacks: `${ASSET_ROOT}/AvatarPacks.xml`,
  // The named, randomised sounds a puppet tag or the game can ask for by
  // name ("Game_Damage_Opponent", "Damage_Crystal", ...) - see sound.ts.
  soundSets: `${ASSET_ROOT}/sound/SoundSets.xml`,
  // The hourglass the Steam build fills its window with while a game loads
  // (the exe loads it at 0x4db841) - from its html/ UI folder, not data/.
  // Only the dev rigs show it now; the app's board loads behind the iPad's
  // indicator instead (loading-hud.ts). See bootstrap.ts's
  // showLoadingScreen.
  loadingScreen: "HeroAcademySteam/html/UI/LoadingScreen_Full.png",
  strings: `${STRINGS_ROOT}/Localizable.strings`,
  puzzle: (name: string) => `${ASSET_ROOT}/Puzzles/${name}.xml`,
  // The boards a two-player match is played on - see data-loader.ts's
  // loadGameBoards. The Steam copy: the iOS one is a symlink into a data/
  // folder the extraction doesn't have.
  gameboards: `${ASSET_ROOT}/gameboards.xml`,
  // Any other file under data/ a data file names by its path there (a
  // team's emblem, from civs.xml).
  data: (path: string) => `${ASSET_ROOT}/${path}`,
  // Which challenges belong to which pack ("Meet the Dark Elves", ...) and
  // in what order - the challenge menu's whole structure, see challenges.ts.
  // The iOS copy, for the reason IOS_PUZZLE_ROOT gives.
  challengeCategories: `${IOS_PUZZLE_ROOT}/challengesCategories.xml`,
  // The tutorial series, its own category in its own file (neither build's
  // challengesCategories.xml lists it as a pack of its own). Steam's copy
  // here, not iOS's: they differ by one entry, and Steam's is the superset
  // (it adds puzzleX, which exists as a puzzle file).
  tutorialCategories: `${ASSET_ROOT}/Puzzles/tutorialsCategories.xml`,
};

// Which puzzle a board opens when its address has no `id` - a bare
// challenge.html link predating multi-challenge support (which now forwards
// to the board screen, see routes.ts), or a dev rig's page opened with no
// `?id=`. See challenge-list.html for picking a specific one.
export const DEFAULT_PUZZLE = "challenge000";

/**
 * The puzzle a dev rig's page should load: sandbox.html?id=sandbox-humans's
 * "sandbox-humans", or DEFAULT_PUZZLE for a bare link (the app's board gets
 * its puzzle from its route instead - see routes.ts). This is the one place
 * a rig reads the URL - everything downstream (data-loader.ts's loadPuzzle,
 * progress.ts's completion key) just takes the resulting id as a plain
 * string, the same as when only challenge000 existed.
 */
export function activePuzzleId(): string {
  return new URLSearchParams(location.search).get("id") ?? DEFAULT_PUZZLE;
}

// The player index the person playing controls (challenge000 preplaces
// the dark elf side as player 0 - see re/README.md for the DSL this
// comes from).
export const HUMAN_PLAYER = 0;

// The sign-in server (server/ in this repo), and the page it sends players
// back to, next to index.html. Each server only accepts return addresses
// listed in its GAME_REDIRECT_URIS.
export const LOCAL_ACCOUNTS_SERVER = "http://localhost:8430";
export const LIVE_ACCOUNTS_SERVER = "https://heroacademy-server.onrender.com";
export const SIGN_IN_RETURN_PAGE = "signed-in.html";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * The sign-in server for a game served from `hostname` (the page's own
 * `location.hostname`): the one running on this machine (`npm start -w
 * server`) for a game opened from this machine, the live one otherwise.
 * Only ever the page's own host decides, never anything a link can put in
 * the address, so no link can send a player's sign-in somewhere else.
 */
export function accountsServer(hostname: string): string {
  return LOCAL_HOSTS.has(hostname)
    ? LOCAL_ACCOUNTS_SERVER
    : LIVE_ACCOUNTS_SERVER;
}
