// The app's stack of screens, the way the iPad app keeps its menus and board
// on a UINavigationController (see re/README.md "iOS screen navigation"):
// opening a screen pushes it, sliding it in from the right as the one it
// came from slides off to the left, and going back pops it, running the
// same slide the other way to bring back the one underneath - kept just as
// it was left, scrolled to the same row. Replacing swaps the top screen for
// another with no slide, the way the iPad app's Next Challenge swaps boards.
// Every screen is a history entry, so the browser's back and forward
// buttons move through the stack exactly as the screens' own back buttons
// do.
import { parentRoute, routeUrl } from "./routes.js";
import type { Route } from "./routes.js";

/** A screen on the stack. */
export interface Screen {
  element: HTMLElement;
  /** Called as it becomes the screen on top, before any slide. */
  onShow?(): void;
  /** Called once it's all the way on as the screen on top: after its slide, or straight after onShow with none. */
  onShown?(): void;
  /** Called as it stops being the screen on top - covered, or leaving - before any slide. */
  onHide?(): void;
  /** Called once it has left the stack for good. */
  dispose?(): void;
}

export type SlideDirection = "push" | "pop";

/**
 * Animates a change of screen, resolving once it's done: a push slides `to`
 * in over `from`, a pop slides `from` off to uncover `to`.
 */
export type Slide = (
  from: HTMLElement,
  to: HTMLElement,
  direction: SlideDirection,
) => Promise<void>;

/** The parts of `window.history` the stack drives. */
export interface StackHistory {
  readonly state: unknown;
  pushState(data: unknown, unused: string, url: string): void;
  replaceState(data: unknown, unused: string, url: string): void;
  back(): void;
  go(delta: number): void;
}

/** What each of the stack's history entries carries: how deep in the stack it is, and its screen. */
export interface StackState {
  depth: number;
  route: Route;
}

function isStackState(data: unknown): data is StackState {
  const state = data as Partial<StackState> | null;
  return (
    typeof state?.depth === "number" &&
    typeof state.route === "object" &&
    state.route !== null
  );
}

interface Entry {
  depth: number;
  route: Route;
  screen: Screen;
}

/**
 * How long a slide takes. The iPad's navigation animation belongs to iOS,
 * not the app, so there's nothing to read it out of (see re/README.md "iOS
 * screen navigation"): this and SLIDE_EASING are matched by eye.
 */
export const SLIDE_SECONDS = 0.5;
const SLIDE_EASING = "ease-in-out";
const OFF_LEFT = { transform: "translateX(-100%)" };
const IN_PLACE = { transform: "translateX(0)" };
const OFF_RIGHT = { transform: "translateX(100%)" };

/**
 * The slide the app uses, iOS 5 and 6's push and pop: the two screens side
 * by side, moving together as one strip - a push brings the new one in from
 * the right as it pushes the old one out to the left, and a pop runs the
 * strip back the other way. Neither covers the other at any point.
 */
export const iosSlide: Slide = async (from, to, direction) => {
  const options = { duration: SLIDE_SECONDS * 1000, easing: SLIDE_EASING };
  const push = direction === "push";
  await Promise.all([
    from.animate([IN_PLACE, push ? OFF_LEFT : OFF_RIGHT], options).finished,
    to.animate([push ? OFF_RIGHT : OFF_LEFT, IN_PLACE], options).finished,
  ]);
};

export class ScreenStack {
  readonly #frame: HTMLElement;
  readonly #create: (route: Route) => Screen | Promise<Screen>;
  readonly #slide: Slide;
  readonly #history: StackHistory;
  #entries: Entry[] = [];
  /** Changes run one at a time, each once the last has finished sliding. */
  #queue: Promise<void> = Promise.resolve();

  /**
   * @param frame what the screens are shown in, one on top of another
   * @param create makes a route's screen, not yet on the page
   */
  constructor(
    frame: HTMLElement,
    create: (route: Route) => Screen | Promise<Screen>,
    slide: Slide,
    history: StackHistory,
  ) {
    this.#frame = frame;
    this.#create = create;
    this.#slide = slide;
    this.#history = history;
  }

  /** The route of the screen on top. */
  get route(): Route | undefined {
    return this.#entries.at(-1)?.route;
  }

  /**
   * Shows `route`'s screen as the page's first. It keeps the depth its
   * history entry already has, if a reload found one, so back and forward
   * from there still run in the right direction.
   */
  start(route: Route): Promise<void> {
    return this.#enqueue(async () => {
      const screen = await this.#create(route);
      const current = this.#history.state;
      const depth = isStackState(current) ? current.depth : 0;
      this.#frame.append(screen.element);
      this.#entries = [{ depth, route, screen }];
      this.#history.replaceState({ depth, route }, "", routeUrl(route));
      screen.onShow?.();
      screen.onShown?.();
    });
  }

  /** Opens `route`'s screen on top, as a new history entry. */
  push(route: Route): Promise<void> {
    return this.#enqueue(async () => {
      const depth = this.#top.depth + 1;
      this.#history.pushState({ depth, route }, "", routeUrl(route));
      await this.#pushScreen(depth, route);
    });
  }

  /**
   * Swaps the top screen for `route`'s, with no slide, in the same history
   * entry. This is the iPad app's Next Challenge: it takes the board off
   * its stack and puts the next one on, neither animated (see re/README.md
   * "iOS board loading"), so back from the new board goes wherever back
   * from the old one would have.
   */
  replace(route: Route): Promise<void> {
    return this.#enqueue(async () => {
      const top = this.#top;
      const screen = await this.#create(route);
      this.#frame.append(screen.element);
      top.screen.onHide?.();
      screen.onShow?.();
      screen.onShown?.();
      this.#drop(top);
      this.#entries[this.#entries.length - 1] = {
        depth: top.depth,
        route,
        screen,
      };
      this.#history.replaceState(
        { depth: top.depth, route },
        "",
        routeUrl(route),
      );
    });
  }

  /**
   * The top screen's back button. With a screen under it, that's the
   * browser's own back, whose popstate does the rest (see popState). With
   * none - the page was opened straight onto this screen - it goes up to the
   * screen above this one in the menus (routes.ts's parentRoute), made
   * afresh and slid back in as a pop, in this same history entry.
   */
  back(): Promise<void> {
    return this.#enqueue(async () => {
      if (this.#entries.length > 1) {
        this.#history.back();
        return;
      }
      const parent = parentRoute(this.#top.route);
      if (parent) await this.#popToFresh(parent);
    });
  }

  /**
   * Goes back to `route`'s screen, however far down the stack it is: the
   * iPad app's goBackToGamesList: once a game is made. On the stack, that's
   * the browser's own back that far, whose popstate does the rest. Not on
   * it (the page was opened on a screen above it), it's made afresh and
   * slid in as a pop, in this same history entry, as back() does with
   * nothing under the top screen.
   */
  backTo(route: Route): Promise<void> {
    return this.#enqueue(async () => {
      const top = this.#top;
      // The nearest one under the top.
      const target = this.#entries
        .slice(0, -1)
        .reverse()
        .find((entry) => entry.route.screen === route.screen);
      if (target) this.#history.go(target.depth - top.depth);
      else await this.#popToFresh(route);
    });
  }

  /**
   * Replaces the whole stack with `route`'s screen, made afresh and slid in
   * as a pop, in the top screen's history entry. Every screen it replaces
   * leaves the page - the covered ones under the top too, or they'd stay
   * on it, still running (a board's victory theme playing on).
   */
  async #popToFresh(route: Route): Promise<void> {
    const top = this.#top;
    const screen = await this.#create(route);
    this.#frame.insertBefore(screen.element, top.screen.element);
    top.screen.onHide?.();
    screen.onShow?.();
    await this.#animate(top.screen.element, screen.element, "pop");
    screen.onShown?.();
    for (const entry of this.#entries) this.#drop(entry);
    this.#entries = [{ depth: top.depth, route, screen }];
    this.#history.replaceState(
      { depth: top.depth, route },
      "",
      routeUrl(route),
    );
  }

  /**
   * The browser went to another of the stack's history entries - back or
   * forward, however far. Deeper is a push; shallower pops everything above
   * it, making it afresh if it isn't on the stack (a forward jump skipped
   * it).
   */
  popState(data: unknown): Promise<void> {
    return this.#enqueue(async () => {
      if (!isStackState(data)) return;
      const top = this.#top;
      if (data.depth > top.depth) {
        await this.#pushScreen(data.depth, data.route);
      } else if (data.depth < top.depth) {
        await this.#popTo(data.depth, data.route);
      }
    });
  }

  get #top(): Entry {
    return this.#entries[this.#entries.length - 1]!;
  }

  #enqueue(change: () => Promise<void>): Promise<void> {
    const run = this.#queue.then(change);
    this.#queue = run.catch(() => {});
    return run;
  }

  async #pushScreen(depth: number, route: Route): Promise<void> {
    const from = this.#top;
    const screen = await this.#create(route);
    this.#frame.append(screen.element);
    this.#entries.push({ depth, route, screen });
    from.screen.onHide?.();
    screen.onShow?.();
    await this.#animate(from.screen.element, screen.element, "push");
    screen.onShown?.();
    // Kept, as it was, for coming back to - just out of sight and out of reach.
    from.screen.element.classList.add("covered");
  }

  async #popTo(depth: number, route: Route): Promise<void> {
    const top = this.#top;
    let target = this.#entries.find((entry) => entry.depth === depth);
    if (!target) {
      const above = this.#entries.find((entry) => entry.depth > depth)!;
      target = { depth, route, screen: await this.#create(route) };
      this.#frame.insertBefore(target.screen.element, above.screen.element);
      this.#entries.splice(this.#entries.indexOf(above), 0, target);
    }
    target.screen.element.classList.remove("covered");
    top.screen.onHide?.();
    target.screen.onShow?.();
    await this.#animate(top.screen.element, target.screen.element, "pop");
    target.screen.onShown?.();
    for (const entry of this.#entries.filter((e) => e.depth > depth)) {
      this.#drop(entry);
    }
    this.#entries = this.#entries.filter((entry) => entry.depth <= depth);
  }

  /** Runs a slide, with the screens deaf to input until it's done. */
  async #animate(
    from: HTMLElement,
    to: HTMLElement,
    direction: SlideDirection,
  ): Promise<void> {
    this.#frame.classList.add("sliding");
    try {
      await this.#slide(from, to, direction);
    } finally {
      this.#frame.classList.remove("sliding");
    }
  }

  #drop(entry: Entry): void {
    entry.screen.element.remove();
    entry.screen.dispose?.();
  }
}
