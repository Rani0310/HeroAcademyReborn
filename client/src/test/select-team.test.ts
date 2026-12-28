import { test, afterEach, beforeEach, mock } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createSelectTeamScreen,
  currentGamesText,
  otherGamesText,
  emblemScale,
  FLICK_SPEED,
  NOT_BUILT,
  PAGE,
  RANDOM_EMBLEM,
  randomIndex,
  SETTLE_MS,
  type SelectTeamOptions,
  type Team,
} from "../select-team.js";
import { setBody } from "./test-utils.js";

/** The repo's root, where index.html is (this file runs from client/dist/test/). */
const ROOT = new URL("../../../", import.meta.url);

/** index.html's own #select-team-template. */
function realTemplate(): string {
  const html = readFileSync(
    decodeURIComponent(new URL("index.html", ROOT).pathname),
    "utf8",
  );
  const start = html.indexOf('<template id="select-team-template">');
  return html.slice(start, html.indexOf("</template>", start) + 11);
}

const TEAMS: Team[] = [
  ["humans", "Council", "Hum"],
  ["darkelves", "Dark Elves", "DE"],
  ["dwarves", "Dwarves", "DW"],
  ["orcs", "The Tribe", "OR"],
  ["tf2a", "Team Fortress 2", "TF2a"],
  ["shaolin", "Shaolin", "SH"],
].map(([name, displayName, emblem]) => ({
  name: name!,
  displayName: displayName!,
  emblem: `HeroAcademySteam/data/UI/${emblem}-Emblem-hd.png`,
}));

// A toast fades on a timer: these keep it from outliving its test.
beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout"] });
});

afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

/** The picker with stand-ins: frames run when the test says, on its own clock. */
/** The picture each of the two avatars has been given, left then right. */
const pictures = (find: (selector: string) => HTMLElement) =>
  [".left", ".right"].map((side) =>
    find(`.select-team-avatar${side}`).style.getPropertyValue("--avatar"),
  );

/** The colour each avatar is tinted (index.html's --team-colour), left then right; "" for index.html's own. */
const tints = (find: <T extends HTMLElement>(selector: string) => T) =>
  [".select-team-avatar.left", ".select-team-avatar.right"].map((selector) =>
    find(selector).style.getPropertyValue("--team-colour"),
  );

function picker(
  options: Partial<SelectTeamOptions> = {},
  create: (team: string) => Promise<string | undefined> = async () => undefined,
  decline: () => Promise<string | undefined> = async () => undefined,
) {
  setBody(realTemplate());
  const frames: ((now: number) => void)[] = [];
  let time = 1000;
  const sounds: string[] = [];
  const created: string[] = [];
  let backed = 0;
  let declined = 0;
  const screen = createSelectTeamScreen(
    document.getElementById("select-team-template") as HTMLTemplateElement,
    {
      opponent: "Bob",
      teams: TEAMS,
      currentGames: Promise.resolve(0),
      random: () => 0,
      frame: (draw) => frames.push(draw),
      now: () => time,
      ...options,
    },
    {
      back: () => backed++,
      create: (team) => {
        created.push(team);
        return create(team);
      },
      decline: () => {
        declined++;
        return decline();
      },
    },
    (sound) => sounds.push(sound),
  );
  document.body.append(screen.element);
  const find = <T extends HTMLElement>(selector: string) =>
    screen.element.querySelector<T>(selector)!;
  const strip = find(".select-team-strip");
  strip.setPointerCapture = () => {};
  /** A pointer event at `x`, on the strip or on `target` inside it. */
  const pointer = (
    type: string,
    x: number,
    { target = strip, ...init }: PointerEventInit & { target?: Element } = {},
  ) => {
    target.dispatchEvent(
      new PointerEvent(type, {
        clientX: x,
        pointerId: 1,
        bubbles: true,
        ...init,
      }),
    );
  };
  /** Runs every frame asked for, at `at` milliseconds - and the ones they ask for, at their own times. */
  const runFrames = (...times: number[]) => {
    for (const at of times) {
      const due = frames.splice(0);
      for (const draw of due) draw(at);
    }
  };
  /** Runs a settle to its end. */
  const settle = () => runFrames(0, SETTLE_MS);
  const emblems = () => [
    ...screen.element.querySelectorAll<HTMLImageElement>(".select-team-emblem"),
  ];
  const scales = () =>
    emblems().map((emblem) =>
      Number(/scale\(([^)]+)\)/.exec(emblem.style.transform)![1]),
    );
  return {
    screen,
    find,
    strip,
    pointer,
    frames,
    runFrames,
    settle,
    emblems,
    scales,
    sounds,
    created,
    backed: () => backed,
    declined: () => declined,
    setTime: (t: number) => (time = t),
    name: () => find(".select-team-name").textContent,
    trackLeft: () => find(".select-team-track").style.left,
    toast: () => find(".toast").textContent,
    flush: () => new Promise((resolve) => setImmediate(resolve)),
  };
}

const near = (actual: number, expected: number) =>
  ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);

test("randomIndex: Random's place is the team count halved, rounded down (getRandomCivListIndex)", () => {
  deepEqual([0, 1, 2, 3, 6, 7].map(randomIndex), [0, 0, 1, 1, 3, 3]);
});

test("emblemScale: 1.4 in the middle, down to 0.8 by 90 pixels away either side, and no smaller (updateInfo:)", () => {
  near(emblemScale(0), 1.4);
  near(emblemScale(90), 0.8);
  near(emblemScale(-90), 0.8);
  near(emblemScale(500), 0.8);
  // Halfway out: (1/2)^2.5 of the way from 1.4 to 0.8.
  near(emblemScale(45), 1.4 - 0.6 * 0.5 ** 2.5);
  near(emblemScale(-45), emblemScale(45));
});

test("currentGamesText: the original's lines for none, one and more", () => {
  equal(currentGamesText(0, "Bob"), "You have no active games with Bob.");
  equal(currentGamesText(1, "Bob"), "You have one active game with Bob.");
  equal(currentGamesText(4, "Bob"), "Active games with Bob: 4");
});

test("otherGamesText: an invitation's line counts the other games, leaving out the one it's for", () => {
  equal(otherGamesText(0, "Bob"), "You have no other active games with Bob.");
  equal(otherGamesText(1, "Bob"), "You have no other active games with Bob.");
  equal(otherGamesText(2, "Bob"), "You have one other active game with Bob.");
  equal(otherGamesText(5, "Bob"), "Other active games with Bob: 4");
});

test("an invitation: titled Invitation, headed with who invited, Accept! and Decline, and the other games counted", async () => {
  const { screen, find, flush } = picker({
    invitation: true,
    // This invitation and one other.
    currentGames: Promise.resolve(2),
    // The player answering, then the inviter.
    players: [
      {
        avatar: "Spy_v1.jpg",
        color: { name: "Green", r: 60, g: 150, b: 0 },
      },
      { avatar: null, color: { name: "Cyan", r: 0, g: 225, b: 200 } },
    ],
  });
  equal(find(".navbar-title").textContent, "Invitation");
  // Each player's avatar, in their colour.
  deepEqual(tints(find), ["rgb(60, 150, 0)", "rgb(0, 225, 200)"]);
  deepEqual(pictures(find), [
    'url("HeroAcademySteam/data/UI/Avatars/Spy_v1-hd.jpg")',
    'url("HeroAcademySteam/data/UI/Avatars/Knight_v0-hd.jpg")',
  ]);
  equal(
    find(".select-team-heading").textContent,
    "Bob has invited you to play",
  );
  equal(find(".select-team-subheading").textContent, "Select a Team!");
  equal(find(".select-team-create").textContent, "Accept!");
  equal(find(".select-team-cancel").textContent, "Decline");
  await flush();
  equal(
    find(".select-team-current-games").textContent,
    "You have one other active game with Bob.",
  );
  screen.dispose!();
});

test("a rematch: titled Rematch, headed to invite the opponent again, Rematch! and Cancel, the games counted as a new game's - whose Rematch! takes the team picked, and whose Cancel goes back", async () => {
  const { screen, find, created, backed, flush } = picker({
    rematch: true,
    currentGames: Promise.resolve(1),
  });
  equal(find(".navbar-title").textContent, "Rematch");
  // The one asking is home, blue, as for a new game (index.html).
  deepEqual(tints(find), ["", ""]);
  equal(find(".select-team-heading").textContent, "Invite Bob to play again");
  equal(find(".select-team-subheading").textContent, "Select a Team!");
  equal(find(".select-team-create").textContent, "Rematch!");
  equal(find(".select-team-cancel").textContent, "Cancel");
  await flush();
  equal(
    find(".select-team-current-games").textContent,
    "You have one active game with Bob.",
  );
  find(".select-team-create").click();
  await flush();
  deepEqual(created, [TEAMS[0]!.name]);
  find(".select-team-cancel").click();
  equal(backed(), 1);
  screen.dispose!();
});

test("a random opponent: titled New Game, headed Find a random opponent, Search! and Cancel, and no games line - whose Search! takes the team picked, and whose Cancel goes back", async () => {
  const { screen, find, flush, created, backed, declined } = picker({
    opponent: null,
    currentGames: Promise.resolve(3),
    // The opponent isn't known.
    players: [
      {
        avatar: "Spy_v1.jpg",
        color: { name: "Cyan", r: 0, g: 225, b: 200 },
      },
      null,
    ],
  });
  deepEqual(pictures(find), [
    'url("HeroAcademySteam/data/UI/Avatars/Spy_v1-hd.jpg")',
    "",
  ]);
  deepEqual(tints(find), ["rgb(0, 225, 200)", ""]);
  equal(find(".navbar-title").textContent, "New Game");
  equal(find(".select-team-heading").textContent, "Find a random opponent");
  equal(find(".select-team-create").textContent, "Search!");
  equal(find(".select-team-cancel").textContent, "Cancel");
  // Which gives them the unknown avatar (index.html).
  ok(screen.element.classList.contains("random-opponent"));
  await flush();
  equal(find(".select-team-current-games").textContent, "");
  find(".select-team-create").click();
  deepEqual(created, ["humans"]);
  find(".select-team-cancel").click();
  equal(backed(), 1);
  equal(declined(), 0);
  screen.dispose!();

  // Against anyone named, their avatar's the usual one.
  const named = picker();
  equal(named.screen.element.classList.contains("random-opponent"), false);
  named.screen.dispose!();
});

test("an invitation's Accept! takes the team picked, as Create! does", async () => {
  const { screen, find, created, flush } = picker({ invitation: true });
  find(".select-team-create").click();
  await flush();
  deepEqual(created, [TEAMS[0]!.name]);
  screen.dispose!();
});

test("an invitation's Decline turns it down - silently, and once at a time - rather than going back, and says what went wrong", async () => {
  let answer!: (message?: string) => void;
  const { screen, find, declined, backed, sounds, toast, flush } = picker(
    { invitation: true },
    async () => undefined,
    () => new Promise((resolve) => (answer = resolve)),
  );
  find(".select-team-cancel").click();
  find(".select-team-cancel").click();
  equal(declined(), 1);
  equal(backed(), 0);
  deepEqual(sounds, []);
  answer("Failed to connect to the server.\nPlease try again later.");
  await flush();
  equal(toast(), "Failed to connect to the server.\nPlease try again later.");
  find(".select-team-cancel").click();
  equal(declined(), 2);
  answer();
  await flush();
  equal(backed(), 0);
  screen.dispose!();
});

test("the picker: headed for the opponent, the teams' emblems in civs.xml's order with Random in the middle, starting on Random", () => {
  const { screen, find, emblems, scales, name, trackLeft } = picker();
  equal(find(".navbar-title").textContent, "New Game");
  // Home Blue on the left, away Red on the right (index.html).
  deepEqual(tints(find), ["", ""]);
  equal(find(".select-team-heading").textContent, "Start game with Bob");
  equal(find(".select-team-subheading").textContent, "Select a Team!");
  deepEqual(
    emblems().map((emblem) => emblem.getAttribute("src")),
    [
      TEAMS[0]!.emblem,
      TEAMS[1]!.emblem,
      TEAMS[2]!.emblem,
      RANDOM_EMBLEM,
      TEAMS[3]!.emblem,
      TEAMS[4]!.emblem,
      TEAMS[5]!.emblem,
    ],
  );
  equal(RANDOM_EMBLEM, "HeroAcademySteam/data/UI/Random-Emblem-hd.png");
  // Each page 170 across; Random's (the fourth) in the scroll view's own
  // page, 370 in.
  deepEqual(
    [...screen.element.querySelectorAll<HTMLElement>(".select-team-page")].map(
      (page) => page.style.left,
    ),
    [0, 1, 2, 3, 4, 5, 6].map((i) => `calc(${i * 170} * var(--u))`),
  );
  equal(PAGE, 170);
  equal(trackLeft(), `calc(${370 - 3 * 170} * var(--u))`);
  deepEqual(scales(), [0.8, 0.8, 0.8, 1.4, 0.8, 0.8, 0.8].map(Number));
  equal(name(), "Random");
  ok(
    find<HTMLButtonElement>(".select-team-team-page").disabled,
    "no team page for Random",
  );
  ok(
    find<HTMLButtonElement>(".select-team-bought").disabled,
    "every team is bought",
  );
  screen.dispose!();
});

test("the picker: the current-games line, once the player's games are in, or nothing if they can't be", async () => {
  const two = picker({ currentGames: Promise.resolve(2) });
  equal(two.find(".select-team-current-games").textContent, "");
  await two.flush();
  equal(
    two.find(".select-team-current-games").textContent,
    "Active games with Bob: 2",
  );
  two.screen.dispose!();
  const unknown = picker({ currentGames: Promise.resolve(null) });
  await unknown.flush();
  equal(unknown.find(".select-team-current-games").textContent, "");
  unknown.screen.dispose!();
});

test("a tap on an emblem brings it to the middle, easing out over the settle, and picks its team", () => {
  const { screen, pointer, emblems, runFrames, name, trackLeft, scales, find } =
    picker();
  pointer("pointerdown", 100, { target: emblems()[1]! });
  pointer("pointerup", 102, { target: emblems()[1]! });
  equal(name(), "Random", "nothing moves until the frames run");
  runFrames(0);
  equal(trackLeft(), `calc(${370 - 3 * 170} * var(--u))`);
  runFrames(SETTLE_MS / 2);
  // An ease-out: 1 - (1/2)^3 of the way at halfway.
  const offset = 3 * 170 + (170 - 3 * 170) * (1 - 0.5 ** 3);
  equal(trackLeft(), `calc(${370 - offset} * var(--u))`);
  runFrames(SETTLE_MS);
  equal(trackLeft(), `calc(${370 - 170} * var(--u))`);
  equal(name(), "Dark Elves");
  near(scales()[1]!, 1.4);
  ok(!find<HTMLButtonElement>(".select-team-team-page").disabled);
  runFrames(SETTLE_MS * 2);
  equal(trackLeft(), `calc(${370 - 170} * var(--u))`, "done: no more frames");
  screen.dispose!();
});

test("a tap off the emblems moves nothing", () => {
  const { screen, pointer, frames, find } = picker();
  pointer("pointerdown", 100, { target: find(".select-team-track") });
  pointer("pointerup", 100, { target: find(".select-team-track") });
  deepEqual(frames, []);
  screen.dispose!();
});

test("a drag moves the strip with the pointer, once past a 6-pixel nudge, and settles on the nearest page", () => {
  const { screen, pointer, settle, name, trackLeft } = picker();
  pointer("pointerdown", 500);
  pointer("pointermove", 494);
  equal(trackLeft(), `calc(${370 - 510} * var(--u))`, "a nudge isn't a drag");
  pointer("pointermove", 450);
  equal(trackLeft(), `calc(${370 - 560} * var(--u))`);
  equal(name(), "Random", "still nearest Random");
  pointer("pointermove", 400);
  equal(trackLeft(), `calc(${370 - 610} * var(--u))`);
  equal(name(), "The Tribe", "past halfway: the next team");
  pointer("pointerup", 400);
  settle();
  equal(trackLeft(), `calc(${370 - 4 * 170} * var(--u))`);
  screen.dispose!();
});

test("a drag stops at either end of the strip", () => {
  const { screen, pointer, settle, name, trackLeft } = picker();
  pointer("pointerdown", 0);
  pointer("pointermove", 2000);
  equal(trackLeft(), `calc(370 * var(--u))`);
  equal(name(), "Council");
  pointer("pointerup", 2000);
  settle();
  pointer("pointerdown", 2000);
  pointer("pointermove", -2000);
  equal(trackLeft(), `calc(${370 - 6 * 170} * var(--u))`);
  equal(name(), "Shaolin");
  screen.dispose!();
});

test("a flick goes on one page from where the drag began, either way, however short the drag", () => {
  const left = picker();
  left.pointer("pointerdown", 500);
  left.setTime(1010);
  left.pointer("pointermove", 490 - FLICK_SPEED * 10);
  left.pointer("pointerup", 490 - FLICK_SPEED * 10);
  left.settle();
  equal(left.name(), "The Tribe");
  left.screen.dispose!();

  const right = picker();
  right.pointer("pointerdown", 500);
  right.setTime(1010);
  right.pointer("pointermove", 510 + FLICK_SPEED * 10);
  right.pointer("pointerup", 510 + FLICK_SPEED * 10);
  right.settle();
  equal(right.name(), "Dwarves");
  right.screen.dispose!();

  // Slower than a flick: the nearest page, Random still.
  const slow = picker();
  slow.pointer("pointerdown", 500);
  slow.setTime(1100);
  slow.pointer("pointermove", 460);
  slow.pointer("pointerup", 460);
  slow.settle();
  equal(slow.name(), "Random");
  slow.screen.dispose!();
});

test("a flick off the end stays on the last page", () => {
  const { screen, pointer, setTime, settle, name, trackLeft } = picker();
  pointer("pointerdown", 0);
  pointer("pointermove", 2000);
  pointer("pointerup", 2000);
  settle();
  pointer("pointerdown", 500);
  setTime(1010);
  pointer("pointermove", 520);
  pointer("pointerup", 520);
  settle();
  equal(name(), "Council");
  equal(trackLeft(), `calc(370 * var(--u))`);
  screen.dispose!();
});

test("a cancelled press settles like a release; another pointer, or a move with no press, does nothing", () => {
  const { screen, pointer, settle, name, frames } = picker();
  pointer("pointermove", 100);
  pointer("pointerdown", 500);
  pointer("pointermove", 300, { pointerId: 2 });
  pointer("pointerup", 300, { pointerId: 2 });
  deepEqual(frames, []);
  equal(name(), "Random");
  pointer("pointermove", 300);
  pointer("pointercancel", 300);
  settle();
  // 200 pixels on from Random: The Tribe is the nearer.
  equal(name(), "The Tribe");
  screen.dispose!();
});

test("a press stops a settle where it is", () => {
  const { screen, pointer, emblems, runFrames, frames, trackLeft } = picker();
  pointer("pointerdown", 100, { target: emblems()[0]! });
  pointer("pointerup", 100, { target: emblems()[0]! });
  runFrames(0, SETTLE_MS / 2);
  const left = trackLeft();
  pointer("pointerdown", 100);
  runFrames(SETTLE_MS);
  equal(trackLeft(), left);
  deepEqual(frames, []);
  screen.dispose!();
});

test("Create! starts the game with the team picked; Random's is picked at random among the teams", async () => {
  const random = picker({ random: () => 0.99 });
  random.find(".select-team-create").click();
  deepEqual(random.created, ["shaolin"]);
  random.screen.dispose!();

  const first = picker({ random: () => 0 });
  first.find(".select-team-create").click();
  deepEqual(first.created, ["humans"]);
  first.screen.dispose!();

  const picked = picker();
  picked.pointer("pointerdown", 100, { target: picked.emblems()[1]! });
  picked.pointer("pointerup", 100, { target: picked.emblems()[1]! });
  picked.settle();
  picked.find(".select-team-create").click();
  deepEqual(picked.created, ["darkelves"]);
  picked.screen.dispose!();
});

test("Create!: says what went wrong, and only asks once at a time", async () => {
  let answer!: (message: string | undefined) => void;
  const { screen, find, created, toast, flush } = picker(
    {},
    () => new Promise((resolve) => (answer = resolve)),
  );
  find(".select-team-create").click();
  find(".select-team-create").click();
  equal(created.length, 1);
  answer("Invalid player name.");
  await flush();
  equal(toast(), "Invalid player name.");
  find(".select-team-create").click();
  equal(created.length, 2);
  answer(undefined);
  await flush();
  screen.dispose!();
});

test("Cancel goes back, silently; the header's back goes back with its sound; News and a team's page aren't built yet", () => {
  const { screen, find, pointer, emblems, settle, sounds, backed, toast } =
    picker();
  find(".select-team-cancel").click();
  equal(backed(), 1);
  deepEqual(sounds, []);
  find(".navbar-back").click();
  equal(backed(), 2);
  deepEqual(sounds, ["sound/UI_Front_End_Back_Option.mp3"]);
  find(".navbar-news").click();
  equal(toast(), "News isn't built yet.");
  pointer("pointerdown", 100, { target: emblems()[0]! });
  pointer("pointerup", 100, { target: emblems()[0]! });
  settle();
  find(".select-team-team-page").click();
  equal(toast(), "Team pages aren't built yet.");
  deepEqual(sounds, [
    "sound/UI_Front_End_Back_Option.mp3",
    "sound/Generic_Push_Button.mp3",
  ]);
  deepEqual([...NOT_BUILT.keys()], ["news", "team-page"]);
  screen.dispose!();
});

test("dispose stops a settle and a toast's fade", () => {
  const { screen, pointer, emblems, runFrames, trackLeft, find } = picker();
  pointer("pointerdown", 100, { target: emblems()[0]! });
  pointer("pointerup", 100, { target: emblems()[0]! });
  find(".navbar-news").click();
  screen.dispose!();
  runFrames(0, SETTLE_MS);
  equal(trackLeft(), `calc(${370 - 510} * var(--u))`);
  mock.timers.runAll();
  equal(find(".toast").classList.contains("visible"), true);
});

test("by default: the browser's frames and clock, and Math.random for Random", () => {
  const frames: FrameRequestCallback[] = [];
  mock.method(
    globalThis,
    "requestAnimationFrame",
    (draw: FrameRequestCallback) => {
      frames.push(draw);
      return frames.length;
    },
  );
  let clock = 0;
  mock.method(performance, "now", () => clock);
  mock.method(Math, "random", () => 0.5);
  const { screen, pointer, find, created, name } = picker({
    frame: undefined,
    now: undefined,
    random: undefined,
  });
  // The clock times the flick.
  pointer("pointerdown", 500);
  clock = 10;
  pointer("pointermove", 480);
  pointer("pointerup", 480);
  equal(frames.length, 1);
  frames.shift()!(0);
  frames.shift()!(SETTLE_MS);
  equal(name(), "The Tribe");
  // Back to Random, then Create! picks with Math.random: the fourth team.
  pointer("pointerdown", 500);
  clock = 1000;
  pointer("pointermove", 600);
  pointer("pointerup", 600);
  frames.shift()!(0);
  frames.shift()!(SETTLE_MS);
  equal(name(), "Random");
  find(".select-team-create").click();
  deepEqual(created, ["orcs"]);
  screen.dispose!();
});
