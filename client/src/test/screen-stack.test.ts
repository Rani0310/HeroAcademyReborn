import { test, afterEach } from "node:test";
import { deepEqual, equal, ok, rejects } from "node:assert/strict";

import {
  SLIDE_SECONDS,
  ScreenStack,
  iosSlide,
  type Screen,
  type Slide,
  type StackHistory,
} from "../screen-stack.js";
import type { Route } from "../routes.js";

const HOME: Route = { screen: "home" };
const MENU: Route = { screen: "challenges", pack: null };
const PACK: Route = { screen: "challenges", pack: "tutorials" };
const BOARD: Route = {
  screen: "board",
  pack: "tutorials",
  puzzle: "puzzle001",
};
const NEXT: Route = { screen: "board", pack: "tutorials", puzzle: "puzzle002" };

/** A name for a route's screen, to tell them apart in assertions. */
const nameOf = (route: Route) =>
  route.screen === "home"
    ? "home"
    : route.screen === "games" ||
        route.screen === "settings" ||
        route.screen === "create-game" ||
        route.screen === "random-opponent"
      ? route.screen
      : route.screen === "board"
        ? route.puzzle
        : route.screen === "match"
          ? `match ${route.board}`
          : route.screen === "new-game"
            ? `new game with ${route.opponent}`
            : route.screen === "game" || route.screen === "invitation"
              ? `${route.screen} ${route.id}`
              : route.screen === "rematch"
                ? `rematch of ${route.id}`
                : route.screen === "customize"
                  ? `customize ${route.section ?? "menu"}`
                  : (route.pack ?? "menu");

/** Records what the stack asks of the browser's history. */
class FakeHistory implements StackHistory {
  state: unknown = null;
  calls: string[] = [];
  pushState(data: unknown, _unused: string, url: string) {
    this.state = data;
    this.calls.push(`push ${url}`);
  }
  replaceState(data: unknown, _unused: string, url: string) {
    this.state = data;
    this.calls.push(`replace ${url}`);
  }
  back() {
    this.calls.push("back");
  }
  go(delta: number) {
    this.calls.push(`go ${delta}`);
  }
}

/** A stack over a fresh frame, recording every screen made, disposed and slid. */
function setup(slide?: Slide) {
  const frame = document.createElement("div");
  const history = new FakeHistory();
  const disposed: string[] = [];
  const slides: string[] = [];
  /** Each screen shown, all the way shown and hidden, and each slide, in order. */
  const turns: string[] = [];
  const stack = new ScreenStack(
    frame,
    (route): Screen => {
      const element = document.createElement("div");
      element.dataset.name = nameOf(route);
      return {
        element,
        onShow: () => turns.push(`show ${nameOf(route)}`),
        onShown: () => turns.push(`shown ${nameOf(route)}`),
        onHide: () => turns.push(`hide ${nameOf(route)}`),
        dispose: () => disposed.push(nameOf(route)),
      };
    },
    slide ??
      (async (from, to, direction) => {
        ok(frame.classList.contains("sliding")); // deaf to input meanwhile
        slides.push(`${direction} ${from.dataset.name}->${to.dataset.name}`);
        turns.push("slide");
      }),
    history,
  );
  /** The frame's screens, bottom to top, with the covered ones marked. */
  const shown = () =>
    [...frame.children].map(
      (el) =>
        (el as HTMLElement).dataset.name +
        (el.classList.contains("covered") ? " (covered)" : ""),
    );
  return { frame, history, disposed, slides, turns, stack, shown };
}

test("start: shows the first screen as the only one, at depth 0", async () => {
  const { history, stack, shown, turns } = setup();
  await stack.start(HOME);
  deepEqual(shown(), ["home"]);
  // No slide to wait for: it's all the way on at once.
  deepEqual(turns, ["show home", "shown home"]);
  deepEqual(history.state, { depth: 0, route: HOME });
  deepEqual(history.calls, ["replace index.html"]);
  deepEqual(stack.route, HOME);
});

test("start: a reload keeps the depth its history entry already had", async () => {
  const { history, stack } = setup();
  history.state = { depth: 2, route: PACK };
  await stack.start(PACK);
  deepEqual(history.state, { depth: 2, route: PACK });
});

test("push: slides the new screen in, as a new history entry, keeping the old one out of sight", async () => {
  const { frame, history, slides, stack, shown, turns } = setup();
  await stack.start(HOME);
  await stack.push(MENU);
  deepEqual(shown(), ["home (covered)", "menu"]);
  deepEqual(slides, ["push home->menu"]);
  // All the way on once it's slid in.
  deepEqual(turns, [
    "show home",
    "shown home",
    "hide home",
    "show menu",
    "slide",
    "shown menu",
  ]);
  deepEqual(history.state, { depth: 1, route: MENU });
  equal(history.calls.at(-1), "push index.html?screen=challenges");
  ok(!frame.classList.contains("sliding"));
  deepEqual(stack.route, MENU);
});

test("replace: swaps the top screen with no slide, in the same history entry", async () => {
  const { disposed, history, slides, stack, shown, turns } = setup();
  await stack.start(PACK);
  await stack.push(BOARD);
  await stack.replace(NEXT);
  deepEqual(shown(), ["tutorials (covered)", "puzzle002"]);
  deepEqual(slides, ["push tutorials->puzzle001"]); // and nothing for the swap
  deepEqual(turns.slice(-3), [
    "hide puzzle001",
    "show puzzle002",
    "shown puzzle002",
  ]);
  deepEqual(disposed, ["puzzle001"]);
  deepEqual(history.state, { depth: 1, route: NEXT });
  equal(
    history.calls.at(-1),
    "replace index.html?screen=board&pack=tutorials&id=puzzle002",
  );
  deepEqual(stack.route, NEXT);
});

test("replace: back from the new screen goes where back from the old one would have", async () => {
  const { disposed, history, stack, shown } = setup();
  await stack.start(PACK);
  await stack.push(BOARD);
  await stack.replace(NEXT);
  await stack.back();
  equal(history.calls.at(-1), "back");
  await stack.popState({ depth: 0, route: PACK });
  deepEqual(shown(), ["tutorials"]);
  deepEqual(disposed, ["puzzle001", "puzzle002"]);
});

test("back: with a screen underneath, it's the browser's back - and its popstate pops the screen", async () => {
  const { disposed, history, slides, stack, shown, turns } = setup();
  await stack.start(HOME);
  await stack.push(MENU);
  await stack.back();
  equal(history.calls.at(-1), "back");
  deepEqual(shown(), ["home (covered)", "menu"]); // nothing moves until popstate

  await stack.popState({ depth: 0, route: HOME });
  deepEqual(slides.at(-1), "pop menu->home");
  deepEqual(shown(), ["home"]);
  deepEqual(disposed, ["menu"]);
  deepEqual(turns.slice(-4), ["hide menu", "show home", "slide", "shown home"]);
  deepEqual(stack.route, HOME);
});

test("back: opened straight onto a screen, it goes up to the one above it, in the same history entry", async () => {
  const { disposed, history, slides, stack, shown, turns } = setup();
  await stack.start(PACK);
  await stack.back();
  deepEqual(slides, ["pop tutorials->menu"]);
  deepEqual(turns, [
    "show tutorials",
    "shown tutorials",
    "hide tutorials",
    "show menu",
    "slide",
    "shown menu",
  ]);
  deepEqual(shown(), ["menu"]);
  deepEqual(disposed, ["tutorials"]);
  deepEqual(history.state, { depth: 0, route: MENU });
  equal(history.calls.at(-1), "replace index.html?screen=challenges");
});

test("back: the home screen has nowhere to go", async () => {
  const { history, slides, stack, shown } = setup();
  await stack.start(HOME);
  await stack.back();
  deepEqual(shown(), ["home"]);
  deepEqual(slides, []);
  deepEqual(history.calls, ["replace index.html"]);
});

test("backTo: a screen further down is the browser's back that far - and its popstate pops everything above it", async () => {
  const { disposed, history, slides, stack, shown } = setup();
  await stack.start(HOME);
  await stack.push(MENU);
  await stack.push(PACK);
  await stack.push(BOARD);
  await stack.backTo(HOME);
  equal(history.calls.at(-1), "go -3");
  // Nothing moves until popstate.
  deepEqual(shown(), [
    "home (covered)",
    "menu (covered)",
    "tutorials (covered)",
    "puzzle001",
  ]);

  await stack.popState({ depth: 0, route: HOME });
  deepEqual(slides.at(-1), "pop puzzle001->home");
  deepEqual(shown(), ["home"]);
  deepEqual(disposed, ["menu", "tutorials", "puzzle001"]);
});

test("backTo: matches by screen, the nearest under the top, and never the top itself", async () => {
  const { history, stack } = setup();
  await stack.start(HOME);
  await stack.push(MENU);
  await stack.push(PACK);
  await stack.push(BOARD);
  // MENU and PACK are both challenges screens: PACK is the nearer.
  await stack.backTo({ screen: "challenges", pack: "anything" });
  equal(history.calls.at(-1), "go -1");
  // The top is a challenges screen too, but going back never stays put.
  const second = setup();
  await second.stack.start(MENU);
  await second.stack.push(PACK);
  await second.stack.backTo(MENU);
  equal(second.history.calls.at(-1), "go -1");
});

test("backTo: a screen that isn't on the stack is made afresh and slid in as a pop, in the same history entry", async () => {
  const { disposed, history, slides, stack, shown, turns } = setup();
  await stack.start(BOARD);
  await stack.backTo(MENU);
  deepEqual(slides, ["pop puzzle001->menu"]);
  deepEqual(turns, [
    "show puzzle001",
    "shown puzzle001",
    "hide puzzle001",
    "show menu",
    "slide",
    "shown menu",
  ]);
  deepEqual(shown(), ["menu"]);
  deepEqual(disposed, ["puzzle001"]);
  deepEqual(history.state, { depth: 0, route: MENU });
  equal(history.calls.at(-1), "replace index.html?screen=challenges");
});

test("backTo: made afresh, it replaces the covered screens under the top too - none is left on the page", async () => {
  const { disposed, history, slides, stack, shown } = setup();
  await stack.start(BOARD);
  await stack.push(NEXT);
  await stack.backTo(MENU);
  deepEqual(slides.at(-1), "pop puzzle002->menu");
  deepEqual(shown(), ["menu"]);
  deepEqual(disposed, ["puzzle001", "puzzle002"]);
  deepEqual(history.state, { depth: 1, route: MENU });
  deepEqual(stack.route, MENU);
});

test("popState: the browser's forward slides the screen back in, without a new history entry", async () => {
  const { history, slides, stack, shown } = setup();
  await stack.start(HOME);
  await stack.popState({ depth: 1, route: MENU });
  deepEqual(slides, ["push home->menu"]);
  deepEqual(shown(), ["home (covered)", "menu"]);
  deepEqual(history.calls, ["replace index.html"]);
});

test("popState: a jump back past several screens pops them all at once", async () => {
  const { disposed, slides, stack, shown } = setup();
  await stack.start(HOME);
  await stack.push(MENU);
  await stack.push(PACK);
  await stack.popState({ depth: 0, route: HOME });
  deepEqual(slides.at(-1), "pop tutorials->home");
  deepEqual(shown(), ["home"]);
  deepEqual(disposed, ["menu", "tutorials"]);
});

test("popState: back to an entry that isn't on the stack makes its screen afresh, underneath", async () => {
  const { history, slides, stack, shown } = setup();
  history.state = { depth: 2, route: PACK }; // a reload, two screens deep
  await stack.start(PACK);
  await stack.popState({ depth: 1, route: MENU });
  deepEqual(slides, ["pop tutorials->menu"]);
  deepEqual(shown(), ["menu"]);
});

test("popState: anything that isn't one of the stack's entries, or is the current one, changes nothing", async () => {
  const { slides, stack, shown } = setup();
  await stack.start(HOME);
  await stack.popState(null);
  await stack.popState({ depth: "one" });
  await stack.popState({ depth: 1, route: null });
  await stack.popState({ depth: 1, route: "home" });
  await stack.popState({ depth: 0, route: HOME });
  deepEqual(shown(), ["home"]);
  deepEqual(slides, []);
});

test("changes wait their turn: a second push starts once the first has finished sliding", async () => {
  let finish!: () => void;
  const order: string[] = [];
  const { stack, shown } = setup(async (_from, to) => {
    order.push(`start ${to.dataset.name}`);
    if (to.dataset.name === "menu") {
      await new Promise<void>((resolve) => (finish = resolve));
    }
    order.push(`end ${to.dataset.name}`);
  });
  await stack.start(HOME);
  const first = stack.push(MENU);
  const second = stack.push(PACK);
  await new Promise((resolve) => setImmediate(resolve));
  deepEqual(order, ["start menu"]);
  finish();
  await Promise.all([first, second]);
  deepEqual(order, [
    "start menu",
    "end menu",
    "start tutorials",
    "end tutorials",
  ]);
  deepEqual(shown(), ["home (covered)", "menu (covered)", "tutorials"]);
});

test("a slide that fails still hands the screens back to input, and the next change still runs", async () => {
  let fail = true;
  const { frame, stack, shown } = setup(async () => {
    if (fail) throw new Error("no animation");
  });
  await stack.start(HOME);
  await rejects(stack.push(MENU), /no animation/);
  ok(!frame.classList.contains("sliding"));
  fail = false;
  await stack.push(PACK);
  deepEqual(stack.route, PACK);
  equal(shown().at(-1), "tutorials");
});

test("route: nothing until the first screen is shown", () => {
  equal(setup().stack.route, undefined);
});

test("a screen with nothing to do as it's shown, hidden or dropped still moves through the stack", async () => {
  const frame = document.createElement("div");
  const stack = new ScreenStack(
    frame,
    () => ({ element: document.createElement("div") }),
    async () => {},
    new FakeHistory(),
  );
  await stack.start(PACK);
  await stack.back(); // up to the divisions
  await stack.push(PACK);
  await stack.popState({ depth: 0, route: MENU });
  equal(frame.children.length, 1);
});

// --- iosSlide -------------------------------------------------------------

const realAnimate = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "animate",
);
afterEach(() => {
  if (realAnimate) {
    Object.defineProperty(HTMLElement.prototype, "animate", realAnimate);
  } else {
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  }
});

/** Swaps in an animate() that finishes at once, recording each element's keyframes. */
function captureAnimations(): Map<
  string,
  { frames: unknown; options: unknown }
> {
  const seen = new Map<string, { frames: unknown; options: unknown }>();
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value(this: HTMLElement, frames: unknown, options: unknown) {
      seen.set(this.dataset.name!, { frames, options });
      return { finished: Promise.resolve() };
    },
  });
  return seen;
}

const named = (name: string) => {
  const el = document.createElement("div");
  el.dataset.name = name;
  return el;
};

test("iosSlide: a push moves both screens left as one strip - the new one in from the right, the old one out", async () => {
  const seen = captureAnimations();
  await iosSlide(named("old"), named("new"), "push");
  deepEqual(seen.get("new")!.frames, [
    { transform: "translateX(100%)" },
    { transform: "translateX(0)" },
  ]);
  deepEqual(seen.get("old")!.frames, [
    { transform: "translateX(0)" },
    { transform: "translateX(-100%)" },
  ]);
  deepEqual(seen.get("new")!.options, {
    duration: SLIDE_SECONDS * 1000,
    easing: "ease-in-out",
  });
});

test("iosSlide: a pop runs the strip back the other way", async () => {
  const seen = captureAnimations();
  await iosSlide(named("top"), named("under"), "pop");
  deepEqual(seen.get("top")!.frames, [
    { transform: "translateX(0)" },
    { transform: "translateX(100%)" },
  ]);
  deepEqual(seen.get("under")!.frames, [
    { transform: "translateX(-100%)" },
    { transform: "translateX(0)" },
  ]);
});
