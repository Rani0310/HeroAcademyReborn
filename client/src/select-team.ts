// The team picker for a new game: the original's SelectTeamViewController,
// which Create Game opens once it has found the opponent. The layout is
// index.html's (#select-team-template, .select-team-* styles).
//
// The teams' emblems sit side by side on a strip the player drags sideways,
// one 85-point page each (170 pixels on the iPad), and the one in the
// middle is the one picked. Random sits in the middle of the list
// (getRandomCivListIndex: the team count halved), and the strip starts on
// it. As the strip moves, each emblem is scaled by how far its page is from
// the strip's offset, the selected team's name follows, and Team Page goes
// half-transparent and dead for Random (updateInfo:). Create! starts the
// game with the picked team, or a team picked at random for Random
// (getCivSelection:).
import { showAvatar } from "./avatars.js";
import type { PlayerColor } from "./player-colors.js";
import type { Screen } from "./screen-stack.js";
import { toaster } from "./toast.js";

/** A team, as the picker shows it. */
export interface Team {
  /** Its civs.xml name ("humans"), what the server is told. */
  name: string;
  /** What the player sees ("Council"): the string table's Civ_<name>_DisplayName. */
  displayName: string;
  /** Its emblem's address: civs.xml's largeEmblemImage, under data/. */
  emblem: string;
}

/** Random's emblem. */
export const RANDOM_EMBLEM = "HeroAcademySteam/data/UI/Random-Emblem-hd.png";
/** A page of the strip: the scroll view's 85 points, doubled on the iPad. */
export const PAGE = 170;
/** Where the scroll view's own page starts on the strip (its nib x of 185 points, doubled). */
const VIEW_LEFT = 370;

const SOUNDS = {
  back: "sound/UI_Front_End_Back_Option.mp3",
  press: "sound/Generic_Push_Button.mp3",
};

/** What the buttons with nothing behind them yet say. */
export const NOT_BUILT = new Map([
  ["news", "News isn't built yet."],
  ["team-page", "Team pages aren't built yet."],
]);

/** Random's place among `count` teams: the team count halved, rounded down. */
export function randomIndex(count: number): number {
  return Math.trunc(count / 2);
}

/**
 * How big updateInfo: draws an emblem whose page is `distance` pixels from
 * the strip's offset: 1.4 at the middle, easing to 0.8 by 90 pixels away
 * and staying there (min(d / 90, 1) raised to 2.5, between 1.4 and 0.8).
 */
export function emblemScale(distance: number): number {
  const t = Math.min(Math.abs(distance) / 90, 1);
  return 1.4 + (0.8 - 1.4) * t ** 2.5;
}

/**
 * The line under the strip (mCurrentGamesLabel) for a new game: how many
 * games the player already has going with `opponent`.
 */
export function currentGamesText(count: number, opponent: string): string {
  if (count === 0) return `You have no active games with ${opponent}.`;
  if (count === 1) return `You have one active game with ${opponent}.`;
  return `Active games with ${opponent}: ${count}`;
}

/**
 * The same line for an invitation, which is itself one of the `count`
 * games the player has going with `opponent`: the others.
 */
export function otherGamesText(count: number, opponent: string): string {
  const others = Math.max(count - 1, 0);
  if (others === 0) return `You have no other active games with ${opponent}.`;
  if (others === 1) return `You have one other active game with ${opponent}.`;
  return `Other active games with ${opponent}: ${others}`;
}

/**
 * How long the strip takes to settle on a page once let go, and how fast a
 * release has to be moving to count as a flick on to the next page. UIKit's
 * paging scroll view does this itself, so there are no numbers of the
 * game's to read: these are a stand-in for it.
 */
export const SETTLE_MS = 300;
export const FLICK_SPEED = 0.5;

export interface SelectTeamOptions {
  /**
   * Who the game's against, or null to find a random opponent (the
   * original's type 1): headed "Find a random opponent", with Search! and
   * Cancel, the opponent's avatar unknown and no games line. A named one
   * with `invitation` or `rematch`.
   */
  opponent: string | null;
  /**
   * Whether this is `opponent`'s invitation to answer (the original's type
   * 4) rather than a new game: titled "Invitation", headed "<opponent> has
   * invited you to play", with Accept! and Decline, and the games line
   * counting the others.
   */
  invitation?: boolean;
  /**
   * Whether it's a rematch with `opponent` (the original's type 5) rather
   * than a new game: titled "Rematch", headed "Invite <opponent> to play
   * again", with Rematch! and Cancel; the games line as a new game's. Not
   * with `invitation`.
   */
  rematch?: boolean;
  /**
   * The two players as their avatars show them, when their picks are known:
   * the player on the left, the opponent on the right - an invitation's
   * are in its two players' picks for their seats - or null for a random
   * opponent, who isn't known (a picture of its own, index.html). Without
   * them, both are the avatar every player starts with, the left in the
   * home side's Blue and the right in the away side's Red (index.html).
   */
  players?: readonly [PickerPlayer, PickerPlayer | null];
  /** civs.xml's teams, in its order. */
  teams: Team[];
  /** How many games the player already has going with the opponent, once known (null if it can't be, or for a random one). */
  currentGames: Promise<number | null>;
  /** Where Random's pick comes from: Math.random by default. */
  random?: () => number;
  /** Asks for a frame, as requestAnimationFrame does: by default, that. */
  frame?: (draw: (now: number) => void) => void;
  /** The time in milliseconds, for how fast a drag is going: performance.now by default. */
  now?: () => number;
}

/** A player as the team picker shows them: their avatar (null for the one every player starts with), in their colour. */
export interface PickerPlayer {
  avatar: string | null;
  color: PlayerColor;
}

export interface SelectTeamActions {
  back(): void;
  /**
   * Create! (or, for an invitation, Accept!, and for a random opponent,
   * Search!): starts the game with `team` (a civs.xml name). The app shows
   * the "Creating" (or "Accepting", or "Searching") indicator meanwhile, and leaves for the games list once it's done; it
   * answers with what to tell the player if it wasn't.
   */
  create(team: string): Promise<string | undefined>;
  /**
   * Decline, an invitation's: turns it down, behind "Declining", and
   * leaves for the games list; it answers with what to tell the player if
   * it couldn't.
   */
  decline?(): Promise<string | undefined>;
}

/** Builds the team picker from index.html's #select-team-template. */
export function createSelectTeamScreen(
  template: HTMLTemplateElement,
  options: SelectTeamOptions,
  actions: SelectTeamActions,
  pressSound: (name: string) => void,
): Screen {
  const { opponent, teams } = options;
  const random = options.random ?? Math.random;
  const frame = options.frame ?? ((draw) => requestAnimationFrame(draw));
  const now = options.now ?? (() => performance.now());
  const element = template.content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    element.querySelector<T>(selector)!;
  const toast = toaster(find(".toast"));

  options.players?.forEach((player, i) => {
    if (player === null) return;
    const box = find(
      i === 0 ? ".select-team-avatar.left" : ".select-team-avatar.right",
    );
    showAvatar(box, player.avatar);
    const { r, g, b } = player.color;
    box.style.setProperty("--team-colour", `rgb(${r}, ${g}, ${b})`);
  });

  const invitation = options.invitation ?? false;
  if (invitation) {
    // viewDidLoad's type 4: the NavBar's title and the buttons' labels too.
    find(".navbar-title").textContent = "Invitation";
    find(".select-team-heading").textContent =
      `${opponent} has invited you to play`;
    find(".select-team-create").textContent = "Accept!";
    find(".select-team-cancel").textContent = "Decline";
  } else if (options.rematch) {
    // Type 5: Create! reads Rematch!, and Cancel stays.
    find(".navbar-title").textContent = "Rematch";
    find(".select-team-heading").textContent =
      `Invite ${opponent} to play again`;
    find(".select-team-create").textContent = "Rematch!";
  } else if (opponent === null) {
    // Type 1: titled as any new game, and their avatar unknown (index.html).
    element.classList.add("random-opponent");
    find(".select-team-heading").textContent = "Find a random opponent";
    find(".select-team-create").textContent = "Search!";
  } else {
    find(".select-team-heading").textContent = `Start game with ${opponent}`;
  }
  const currentGames = find(".select-team-current-games");
  void options.currentGames.then((count) => {
    currentGames.textContent =
      count === null || opponent === null
        ? ""
        : (invitation ? otherGamesText : currentGamesText)(count, opponent);
  });

  // The strip's pages: the teams, with Random in the middle.
  const middle = randomIndex(teams.length);
  const pages: (Team | null)[] = [
    ...teams.slice(0, middle),
    null,
    ...teams.slice(middle),
  ];
  const strip = find(".select-team-strip");
  const track = find(".select-team-track");
  const emblems = pages.map((team, i) => {
    const page = document.createElement("div");
    page.className = "select-team-page";
    page.style.left = `calc(${i * PAGE} * var(--u))`;
    page.dataset.page = String(i);
    const emblem = document.createElement("img");
    emblem.className = "select-team-emblem";
    emblem.alt = "";
    emblem.src = team ? team.emblem : RANDOM_EMBLEM;
    page.append(emblem);
    track.append(page);
    return emblem;
  });

  const name = find(".select-team-name");
  const teamPage = find<HTMLButtonElement>(".select-team-team-page");
  let offset = middle * PAGE;
  /** The page in the middle: the one picked. */
  const selected = () =>
    Math.min(Math.max(Math.round(offset / PAGE), 0), pages.length - 1);

  /** Moves the strip to `to` and shows what that picks: updateInfo:. */
  const moveTo = (to: number) => {
    offset = to;
    track.style.left = `calc(${VIEW_LEFT - offset} * var(--u))`;
    emblems.forEach((emblem, i) => {
      emblem.style.transform = `scale(${emblemScale(offset - i * PAGE)})`;
    });
    const team = pages[selected()];
    name.textContent = team ? team.displayName : "Random";
    teamPage.disabled = team === null;
  };
  moveTo(offset);

  // Settling on a page, a frame at a time.
  let settling: { from: number; to: number; start: number | null } | null =
    null;
  const settleOn = (page: number) => {
    const to = Math.min(Math.max(page, 0), pages.length - 1) * PAGE;
    settling = { from: offset, to, start: null };
    const step = (now: number) => {
      if (!settling) return;
      settling.start ??= now;
      const t = Math.min((now - settling.start) / SETTLE_MS, 1);
      // Easing out, as a scroll view's settle does.
      moveTo(
        settling.from + (settling.to - settling.from) * (1 - (1 - t) ** 3),
      );
      if (t < 1) frame(step);
      else settling = null;
    };
    frame(step);
  };

  // Dragging the strip, through the overlay over it (the original's
  // ScrollViewOverlayHack hands its touches to the scroll view).
  let drag: {
    pointer: number;
    x: number;
    from: number;
    moved: boolean;
    lastX: number;
    lastTime: number;
    speed: number;
  } | null = null;
  /** Pixels on the page per design pixel: the strip is 910 wide. */
  const scale = () => strip.getBoundingClientRect().width / 910 || 1;
  strip.addEventListener("pointerdown", (event) => {
    settling = null;
    strip.setPointerCapture(event.pointerId);
    drag = {
      pointer: event.pointerId,
      x: event.clientX,
      from: offset,
      moved: false,
      lastX: event.clientX,
      lastTime: now(),
      speed: 0,
    };
  });
  strip.addEventListener("pointermove", (event) => {
    if (drag?.pointer !== event.pointerId) return;
    const dx = (event.clientX - drag.x) / scale();
    if (Math.abs(dx) > 6) drag.moved = true;
    const time = now();
    const elapsed = time - drag.lastTime;
    if (elapsed > 0) {
      drag.speed = (event.clientX - drag.lastX) / scale() / elapsed;
    }
    drag.lastX = event.clientX;
    drag.lastTime = time;
    if (drag.moved) {
      moveTo(Math.min(Math.max(drag.from - dx, 0), (pages.length - 1) * PAGE));
    }
  });
  const release = (event: PointerEvent) => {
    if (drag?.pointer !== event.pointerId) return;
    const { moved, from, speed } = drag;
    drag = null;
    if (!moved) {
      // A tap on an emblem brings it to the middle (teamScrollViewTapped:).
      const page = (event.target as HTMLElement).closest<HTMLElement>(
        ".select-team-page",
      );
      if (page) settleOn(Number(page.dataset.page));
      return;
    }
    // A flick goes on a page from where the drag began; otherwise the
    // nearest page.
    const start = Math.round(from / PAGE);
    if (speed <= -FLICK_SPEED) settleOn(start + 1);
    else if (speed >= FLICK_SPEED) settleOn(start - 1);
    else settleOn(Math.round(offset / PAGE));
  };
  strip.addEventListener("pointerup", release);
  strip.addEventListener("pointercancel", release);

  find(".navbar-back").addEventListener("click", () => {
    pressSound(SOUNDS.back);
    actions.back();
  });
  find(".navbar-news").addEventListener("click", () => {
    pressSound(SOUNDS.press);
    toast.show(NOT_BUILT.get("news")!);
  });
  // Cancel does what the back button does (cancelButtonPressed calls
  // backButtonPressed, which only pops the screen), but makes no sound: the
  // back sound is the header button's own, and the original gives its
  // MediumButtons none. An invitation's is Decline, which turns it down
  // (declineGameWorker), with no question asked first.
  let declining = false;
  find(".select-team-cancel").addEventListener("click", () => {
    if (!invitation) {
      actions.back();
      return;
    }
    if (declining) return;
    declining = true;
    void actions.decline!().then((message) => {
      declining = false;
      if (message !== undefined) toast.show(message);
    });
  });
  teamPage.addEventListener("click", () => {
    toast.show(NOT_BUILT.get("team-page")!);
  });

  let creating = false;
  find(".select-team-create").addEventListener("click", () => {
    if (creating) return;
    creating = true;
    const team =
      pages[selected()] ?? teams[Math.floor(random() * teams.length)]!;
    void actions.create(team.name).then((message) => {
      creating = false;
      if (message !== undefined) toast.show(message);
    });
  });

  return {
    element,
    dispose: () => {
      settling = null;
      toast.dispose();
    },
  };
}
