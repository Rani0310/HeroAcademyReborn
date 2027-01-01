import { test } from "node:test";
import { deepEqual, doesNotMatch, equal, match, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

import { avatarArt, DEFAULT_AVATAR, hdArt } from "../avatars.js";
import { rowArt, UNKNOWN_SYMBOL } from "../games.js";
import { TILE_RACK_SLOT_COUNT } from "../render.js";

/** The repo's root, where the pages are (this file runs from client/dist/test/). */
const ROOT = new URL("../../../", import.meta.url);

/** A file at the repo root, as text. */
const readRoot = (file: string) =>
  readFileSync(decodeURIComponent(new URL(file, ROOT).pathname), "utf8");

/** A page at the repo root, parsed. */
const parseRoot = (page: string) =>
  new DOMParser().parseFromString(readRoot(page), "text/html");

/**
 * Those of `paths` serve.py wouldn't serve, asked of serve.py itself (as
 * the challenge harness does) so there's no second copy of its allowlist.
 * -B keeps it from writing a __pycache__ into the repo.
 */
function unserved(paths: string[]): string[] {
  const script = [
    "import sys",
    "sys.path.insert(0, sys.argv[1])",
    "import serve",
    "print('\\n'.join(p for p in sys.argv[2:] if not serve.is_allowed(p)))",
  ].join("\n");
  const run = spawnSync(
    "python3",
    ["-B", "-c", script, decodeURIComponent(ROOT.pathname), ...paths],
    { encoding: "utf8" },
  );
  equal(run.status, 0, run.stderr);
  return run.stdout.split("\n").filter((path) => path !== "");
}

/** Whether serve.py would serve `path`. */
const served = (path: string) => unserved([path]).length === 0;

/** Each page, the entry module it starts, and the function that starts it. */
const PAGES = [
  { page: "index.html", entry: "app-main", start: "appMain" },
  { page: "sandbox.html", entry: "main", start: "main" },
  { page: "heal-sandbox.html", entry: "main", start: "main" },
  {
    page: "deck-sandbox.html",
    entry: "deck-sandbox",
    start: "startDeckSandbox",
  },
  { page: "signed-in.html", entry: "signed-in", start: "relaySignIn" },
];

for (const { page, entry, start } of PAGES) {
  test(`${page} starts ${entry}.ts's ${start} as it loads`, async () => {
    match(
      readRoot(page),
      new RegExp(
        `<script type="module">\\s*` +
          `import \\{ ${start} \\} from "\\./client/dist/${entry}\\.js";\\s*` +
          `${start}\\(\\);\\s*` +
          `</script>`,
      ),
    );
    const module = (await import(`../${entry}.js`)) as Record<string, unknown>;
    equal(typeof module[start], "function");
  });
}

// --- the sandboxes' boards -------------------------------------------------

/** A data file's XML, parsed. */
const parseData = (file: string) =>
  new DOMParser().parseFromString(
    readRoot(`HeroAcademySteam/data/${file}`),
    "text/xml",
  );

/** The names `selector` picks out of `doc`. */
const namesIn = (doc: Document, selector: string) =>
  [...doc.querySelectorAll(selector)].map((el) => el.getAttribute("name")!);

for (const page of ["sandbox.html", "heal-sandbox.html"]) {
  test(`every board ${page}'s picker offers is a puzzle file serve.py serves, of units and items database.xml has`, () => {
    const entities = new Set(namesIn(parseData("database.xml"), "entity"));
    const ids = [
      ...parseRoot(page).querySelectorAll("#team-picker option"),
    ].map((option) => option.getAttribute("value")!);
    ok(ids.length > 0);
    deepEqual(
      unserved(ids.map((id) => `HeroAcademySteam/data/Puzzles/${id}.xml`)),
      [],
    );
    for (const id of ids) {
      const names = namesIn(
        parseData(`Puzzles/${id}.xml`),
        "preplace, tileAllocation tile",
      );
      ok(names.length > 0, id);
      deepEqual(
        names.filter((name) => !entities.has(name)),
        [],
        id,
      );
    }
  });
}

test("the gear board puts every piece of gear in reach but the unused tf2-hat: six in the dock, which holds no more, and the gun from its engineer, beside a heavy", () => {
  const board = parseData("Puzzles/sandbox-gear.xml");
  const dock = namesIn(board, "tileAllocation tile");
  equal(dock.length, TILE_RACK_SLOT_COUNT);
  const gear = [...parseData("database.xml").querySelectorAll("entity")]
    .filter((el) => el.querySelector("Type")?.textContent === "gear")
    .map((el) => el.getAttribute("name")!);
  deepEqual([...dock, "tf2-gun", "tf2-hat"].sort(), gear.sort());
  const at = (name: string) =>
    [...board.querySelectorAll(`preplace[name="${name}"][player="0"]`)].map(
      (el) => [Number(el.getAttribute("x")), Number(el.getAttribute("y"))],
    );
  const [[x, y]] = at("tf2a-engineer") as [[number, number]];
  ok(
    at("tf2a-heavy").some(
      ([hx, hy]) => Math.abs(hx! - x) + Math.abs(hy! - y) === 1,
    ),
  );
});

// --- the legal notice ----------------------------------------------------

/** LEGAL.md's blocks - headings, paragraphs, list items - as plain text. */
function markdownBlocks(markdown: string): string[] {
  return markdown
    .split(/\n\s*\n/)
    .flatMap((block) => block.split(/\n(?=- )/))
    .map((block) =>
      block
        .replace(/^(#+|-) /, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replaceAll("`", "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((block) => block !== "");
}

/** The same blocks of legal.html's <main>, as plain text. */
function pageBlocks(page: Document): string[] {
  return [...page.querySelectorAll("main h1, main h2, main p, main li")].map(
    (block) => block.textContent!.replace(/\s+/g, " ").trim(),
  );
}

test("the home screen's Legal link opens legal.html, which serve.py serves", () => {
  const home = parseRoot("index.html").getElementById(
    "home-template",
  ) as HTMLTemplateElement;
  const link = home.content.querySelector(".legal-link") as HTMLAnchorElement;
  equal(link.textContent, "Legal");
  equal(link.getAttribute("href"), "legal.html");
  ok(served("legal.html"));
});

/**
 * A property's value in index.html's style rules for a selector, whitespace
 * collapsed (in the selector too, for a grouped one), or "" when none of
 * them sets it. Where several rules have the selector, it's the last one
 * that sets the property, as the cascade takes it. jsdom parses a <style>
 * only in a live document, so the page's styles are put in this one's long
 * enough to read.
 */
function indexCss(): (selector: string, property: string) => string {
  const style = document.createElement("style");
  style.textContent = [...parseRoot("index.html").querySelectorAll("style")]
    .map((sheet) => sheet.textContent)
    .join("\n");
  document.head.append(style);
  const rules = [...style.sheet!.cssRules] as CSSStyleRule[];
  style.remove();
  return (selector, property) => {
    const matching = rules.filter(
      (rule) =>
        rule.selectorText?.replace(/\s+/g, " ") === selector ||
        rule.selectorText?.split(/,\s*/).includes(selector),
    );
    if (matching.length === 0) {
      throw new Error(`index.html has no ${selector} rule`);
    }
    const values = matching.map((rule) =>
      rule.style.getPropertyValue(property).replace(/\s+/g, " "),
    );
    return values.filter((value) => value !== "").pop() ?? "";
  };
}

test("nothing on index.html can be highlighted - by the cursor, Ctrl+A or a phone's long press - but the text box a player types into", () => {
  const css = indexCss();
  for (const property of ["user-select", "-webkit-user-select"]) {
    equal(css("html", property), "none", property);
    equal(css("input", property), "text", property);
  }
  // jsdom drops -webkit-touch-callout, iOS's long-press menu, so it's read
  // from the page's own text, inside the html rule that turns selection off.
  match(
    readRoot("index.html"),
    /html \{[^}]*user-select: none;[^}]*-webkit-touch-callout: none;[^}]*\}/,
  );
  // The exception covers every field a player can type in: there's no
  // other kind on the page.
  // The screens are <template>s, so their contents are searched too.
  const page = parseRoot("index.html");
  const parts = [
    page,
    ...[...page.querySelectorAll("template")].map((t) => t.content),
  ];
  const all = (selector: string) =>
    parts.flatMap((part) => [...part.querySelectorAll(selector)]);
  ok(all("input").length > 0);
  deepEqual(all("textarea, [contenteditable]"), []);
});

test("index.html declares the player banners' two fonts, by the names render.ts draws them in, from files serve.py serves", () => {
  const css = [...parseRoot("index.html").querySelectorAll("style")]
    .map((sheet) => sheet.textContent)
    .join("\n");
  const faces = new Map(
    [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => [
      /font-family:\s*"([^"]+)"/.exec(body!)![1]!,
      /src:\s*url\("([^"]+)"\)/.exec(body!)![1]!,
    ]),
  );
  for (const family of [
    "BlambotFXProLightBB",
    "BlambotFXProHeavyLowerCapsBB",
  ]) {
    const file = faces.get(family) ?? "";
    ok(file, `${family} is declared`);
    ok(served(file), `${file} is served`);
  }
});

test("every font index.html's styles ask for is one it declares, or the system's own", () => {
  const css = [...parseRoot("index.html").querySelectorAll("style")]
    .map((sheet) => sheet.textContent)
    .join("\n");
  const declared = new Set(
    [...css.matchAll(/@font-face\s*\{[^}]*font-family:\s*"([^"]+)"/g)].map(
      ([, family]) => family!,
    ),
  );
  // A name asked for but never declared silently falls back to the next
  // in the list - how the games list's labels came to be in sans-serif.
  const wanted = [
    ...css
      .replace(/@font-face\s*\{[^}]*\}/g, "")
      .matchAll(/font-family:\s*([^;]+);/g),
  ].flatMap(([, list]) =>
    [...list!.matchAll(/"([^"]+)"/g)].map(([, family]) => family!),
  );
  ok(wanted.length > 0);
  deepEqual(
    wanted.filter((family) => !declared.has(family)),
    [],
  );
});

test("the team picker's art, and every team's emblem civs.xml names, are files serve.py serves", () => {
  const civs = readRoot("HeroAcademySteam/data/civs.xml");
  const emblems = [...civs.matchAll(/<largeEmblemImage>([^<]+)</g)].map(
    ([, path]) => `HeroAcademySteam/data/${path!}`,
  );
  equal(emblems.length, 6);
  for (const file of [
    ...emblems,
    "HeroAcademySteam/data/UI/Random-Emblem-hd.png",
    "HeroAcademySteam/data/UI/TeamSelectDarkBar-hd.png",
    "HeroAcademySteam/data/UI/TeamSelectMiddleBar-hd.png",
    "HeroAcademySteam/data/UI/TeamSelect_Gradient-hd.png",
    "HeroAcademySteam/data/UI/TeamSelect_Highlight-hd.png",
    "HeroAcademySteam/data/UI/BuyButton-hd.png",
    "HeroAcademySteam/data/UI/BuyButtonPressed-hd.png",
    "HeroAcademySteam/data/UI/BoughtSymbol-hd.png",
    "HeroAcademySteam/data/UI/Button-Cancel-186-hd.png",
    "HeroAcademySteam/data/UI/Button-Cancel-186-Glow-hd.png",
    "HeroAcademySteam/data/UI/Avatars/UnknownAvatar-hd.jpg",
    "HeroAcademySteam/data/UI/Avatars/Knight_v0-hd.jpg",
    "HeroAcademySteam/data/UI/Avatars/Knight_v0_Color-hd.png",
  ]) {
    ok(served(file), `${file} is served`);
  }
});

test("the team picker's two avatars face each other, as the original's do: the opponent's is mirrored, a random one's too, and the player's isn't", () => {
  const css = indexCss();
  equal(css(".select-team-avatar.right", "transform"), "scaleX(-1)");
  const random =
    ".select-team-screen.random-opponent .select-team-avatar.right";
  equal(css(random, "transform"), "");
  equal(css(".select-team-avatar", "transform"), "");
  equal(css(".select-team-avatar.left", "transform"), "");
});

test("the team picker shows a random opponent as the original's unknown avatar, as it's drawn: not coloured as a player's is", () => {
  const css = indexCss();
  const right = ".select-team-screen.random-opponent .select-team-avatar.right";
  match(css(right, "background-image"), /Avatars\/UnknownAvatar-hd\.jpg/);
  equal(css(`${right}::after`, "content"), "none");
});

test("a games-list row waiting for a random opponent has the original's unknown avatar, as it's drawn: not coloured as a player's is", () => {
  const css = indexCss();
  const unknown = ".games-opponent-avatar.unknown";
  match(css(unknown, "background-image"), /Avatars\/UnknownAvatar-hd\.jpg/);
  equal(css(`${unknown}::after`, "content"), "none");
});

test("the games list's cancel panel is hidden until it's asked for, then covers the whole screen, dimming the list enough to read over", () => {
  const css = indexCss();
  equal(css(".games-cancel", "display"), "none");
  equal(css(".games-cancel.visible", "display"), "block");
  equal(css(".games-cancel", "inset"), "0px");
  equal(css(".games-cancel", "background-color"), "rgba(0, 0, 0, 0.75)");
  const template =
    parseRoot("index.html").querySelector<HTMLTemplateElement>(
      "#games-template",
    )!;
  for (const [selector, action] of [
    [".games-cancel .games-cancel-game", "cancel-game"],
    [".games-cancel .games-cancel-keep", "keep-waiting"],
  ] as const) {
    const button = template.content.querySelector<HTMLElement>(selector)!;
    equal(button.dataset.action, action);
  }
  ok(template.content.querySelector(".games-cancel-message > *"));
});

test("every games-list row art games.ts can pick has its rule in index.html's styles, and it and the rest of the list's art are files serve.py serves", () => {
  const css = [...parseRoot("index.html").querySelectorAll("style")]
    .map((sheet) => sheet.textContent)
    .join("\n");
  const arts = new Set<string>();
  for (const shape of ["single", "top", "mid", "bottom"] as const) {
    for (const yourTurn of [true, false]) {
      for (const kind of [
        "game",
        "first-game",
        "start-game",
        "customize",
      ] as const) {
        arts.add(rowArt(shape, yourTurn, kind));
      }
    }
  }
  equal(arts.size, 16);
  for (const art of arts) {
    const file = `HeroAcademySteam/data/UI/GamesList-${art}-hd.png`;
    match(
      css,
      new RegExp(
        `\\.games-cell\\[data-art="${art}"\\] \\{\\s*background-image: url\\("${file}"\\);`,
      ),
      art,
    );
    ok(readRoot(file), file);
    ok(served(file), `${file} is served`);
  }
  const civs = readRoot("HeroAcademySteam/data/civs.xml");
  const symbols = [...civs.matchAll(/<emblemImage>([^<]+)</g)].map(
    ([, path]) => `HeroAcademySteam/data/${path!}`,
  );
  equal(symbols.length, 6);
  for (const file of [
    ...symbols,
    UNKNOWN_SYMBOL,
    "HeroAcademySteam/data/UI/GamesListTab-1Row-hd.png",
    "HeroAcademySteam/data/UI/Avatars/Avatar_Customize-hd.jpg",
    "HeroAcademySteam/data/UI/Avatars/Knight_v0-hd.jpg",
  ]) {
    ok(served(file), `${file} is served`);
  }
});

test("Submit's art, its confirmation's fade and buttons, and its sounds are files serve.py serves", () => {
  for (const file of [
    "HeroAcademySteam/data/UI_SubmitButton-hd.png",
    "HeroAcademySteam/data/UI_SubmitButton_Pressed-hd.png",
    "HeroAcademySteam/data/UI_SubmitButtonDis-hd.png",
    "HeroAcademySteam/data/UI_SubmitButtonOverlay-hd.png",
    "HeroAcademySteam/data/UI/FullScreenFade-hd.png",
    "HeroAcademySteam/data/UI/Button-290-hd.png",
    "HeroAcademySteam/data/UI/Button-290-Glow-hd.png",
    "HeroAcademySteam/data/UI/Button-186-hd.png",
    "HeroAcademySteam/data/UI/Button-186-Glow-hd.png",
    "HeroAcademySteam/data/sound/UI_Front_End_Begin_Battle.mp3",
    "HeroAcademySteam/data/sound/Game_Submit_Round.mp3",
    "HeroAcademySteam/data/sound/Game_Cancel_Submission.mp3",
  ]) {
    ok(readRoot(file) !== undefined, file);
    ok(served(file), `${file} is served`);
  }
});

/**
 * A button's art (a repo path) as plain RGBA pixels. Reads the PNG itself -
 * 8-bit RGBA, not interlaced, as the button art is.
 */
function art(file: string) {
  const png = readFileSync(decodeURIComponent(new URL(file, ROOT).pathname));
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  deepEqual([png[24], png[25], png[28]], [8, 6, 0], `${file}'s format`);
  const chunks: Uint8Array[] = [];
  for (let at = 8; at < png.length; at += 12 + view.getUint32(at)) {
    if (String.fromCharCode(...png.subarray(at + 4, at + 8)) === "IDAT") {
      chunks.push(png.subarray(at + 8, at + 8 + view.getUint32(at)));
    }
  }
  const joined = new Uint8Array(
    chunks.reduce((n, chunk) => n + chunk.length, 0),
  );
  chunks.reduce(
    (offset, chunk) => (joined.set(chunk, offset), offset + chunk.length),
    0,
  );
  const data = inflateSync(joined);

  // Undo each row's filter (PNG spec 9.2) into plain RGBA.
  const stride = width * 4;
  const pixels = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = data[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      const [pa, pb, pc] = [b - c, a - c, a + b - 2 * c].map(Math.abs);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const predictor = [0, a, b, (a + b) >> 1, paeth][filter];
      pixels[y * stride + x] = data[y * (stride + 1) + 1 + x] + predictor;
    }
  }
  return { width, height, pixels };
}

/**
 * Where a button's plate is in its art (a repo path): the box round every
 * pixel that's mostly opaque and not its shadow's black, edges inclusive.
 */
function plate(file: string) {
  const { width, height, pixels } = art(file);
  const stride = width * 4;
  const box = { left: width, top: height, right: -1, bottom: -1 };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, alpha] = pixels.subarray(y * stride + x * 4);
      if (alpha > 128 && Math.max(r, g, b) > 16) {
        box.left = Math.min(box.left, x);
        box.top = Math.min(box.top, y);
        box.right = Math.max(box.right, x);
        box.bottom = Math.max(box.bottom, y);
      }
    }
  }
  return box;
}

test("plate finds a button's plate in its art, leaving out the shadow round it", () => {
  // The gear has a soft black shadow all round; the menu buttons' art only
  // below, with clear pixels at the ends.
  deepEqual(plate("HeroAcademySteam/data/UI_SettingsButton-hd.png"), {
    left: 37,
    top: 43,
    right: 98,
    bottom: 104,
  });
  deepEqual(plate("HeroAcademySteam/data/UI/Button-178-MainMenu-hd.png"), {
    left: 12,
    top: 11,
    right: 344,
    bottom: 74,
  });
});

/**
 * How many of its pixels lower a pressed button's art (a repo path) has its
 * icon than the unpressed art: the shift that best lines up the edges - the
 * steps in brightness - down columns across the unpressed art's plate. The
 * two are told apart by colour (the pressed art is lit), not by where their
 * edges are, so it's those steps that are compared, each column's scaled
 * to the same size.
 */
function dip(unpressedFile: string, pressedFile: string): number {
  const unpressed = art(unpressedFile);
  const pressed = art(pressedFile);
  const box = plate(unpressedFile);
  const most = Math.round((box.bottom - box.top + 1) / 10);
  const rows = box.bottom - box.top + 1 - 2 * most;
  const columns = [0.2, 0.35, 0.5, 0.65, 0.8].map((at) =>
    Math.round(box.left + at * (box.right - box.left)),
  );
  const edges = (image: ReturnType<typeof art>, x: number, top: number) => {
    const brightness = (y: number) => {
      const at = (y * image.width + x) * 4;
      return image.pixels[at]! + image.pixels[at + 1]! + image.pixels[at + 2]!;
    };
    const steps = Array.from({ length: rows }, (_, row) =>
      Math.abs(brightness(top + row + 1) - brightness(top + row)),
    );
    const mean = steps.reduce((sum, step) => sum + step) / rows;
    const centred = steps.map((step) => step - mean);
    const size = Math.hypot(...centred);
    return centred.map((step) => step / size);
  };
  let best = { shift: 0, match: -Infinity };
  for (let shift = -most; shift <= most; shift++) {
    let match = 0;
    for (const x of columns) {
      const ours = edges(unpressed, x, box.top + most);
      const theirs = edges(pressed, x, box.top + most + shift);
      match += ours.reduce((sum, step, row) => sum + step * theirs[row]!, 0);
    }
    if (match > best.match) best = { shift, match };
  }
  return best.shift;
}

test("dip finds how far a button's icon moves down when it's pressed", () => {
  // The gear's cog is 2 of its pixels lower in its pressed art, and an art
  // is where it is.
  const gear = "HeroAcademySteam/data/UI_SettingsButton-hd.png";
  equal(dip(gear, "HeroAcademySteam/data/UI_SettingsButton_Pressed-hd.png"), 2);
  equal(dip(gear, gear), 0);
});

test("the Legal link is a small inactive home menu button two slots along from the gear, past the Discord button, as tall and level with it, on art serve.py serves", () => {
  const css = indexCss();
  const LEGAL = ".home-screen .legal-link";
  const LEGAL_HOVER = ".home-screen .legal-link:hover::after";
  const MENU_HOVER =
    ".menu-button.inactive:hover::after, .menu-button.active:hover::after";
  /** What one of the screen's other rules sets `property` to - never "". */
  const theirs = (selector: string, property: string) => {
    const value = css(selector, property);
    ok(value, `${selector} sets ${property}`);
    return value;
  };

  // The menu buttons' lettering and hover...
  const SAME: [string, string, string[]][] = [
    [
      LEGAL,
      ".menu-button span",
      ["font-family", "font-size", "letter-spacing"],
    ],
    [LEGAL, ".menu-button.inactive span", ["color", "text-shadow"]],
    [LEGAL_HOVER, MENU_HOVER, ["content", "position", "background"]],
  ];
  for (const [ours, menus, properties] of SAME) {
    for (const property of properties) {
      equal(
        css(ours, property),
        theirs(menus, property),
        `${ours}'s ${property}`,
      );
    }
  }

  // ...and their art, at the scale that makes its plate as tall as the
  // gear's: its ends whole as the borders - 20 of the art's pixels, the
  // original MainMenuButton's 10pt title insets - with only the shading
  // between them narrowed, and the hover lighting the borders too.
  const file = (rule: string) =>
    theirs(rule, "background-image").match(/^url\("(.+)"\)$/)![1]!;
  const art = theirs(".menu-button.inactive", "background-image");
  const ours = plate(file(".menu-button.inactive"));
  const gear = plate(file(".home-settings"));
  const [, artHeight] = theirs(".menu-button", "aspect-ratio").match(
    /^\d+ \/ (\d+)$/,
  )!;
  const scale = `${gear.bottom - gear.top + 1} / ${ours.bottom - ours.top + 1}`;
  equal(css(LEGAL, "height"), `calc(${artHeight} * ${scale} * var(--u))`);
  equal(css(LEGAL, "border-image"), `${art} 0 20 fill stretch`);
  equal(css(LEGAL, "border-width"), `0 calc(20 * ${scale} * var(--u))`);
  equal(css(LEGAL_HOVER, "inset"), `0 calc(-20 * ${scale} * var(--u))`);
  ok(served(file(".menu-button.inactive")));

  // A little room either side of "Legal" - the user's pick from mockups.
  equal(css(LEGAL, "padding"), "0 calc(24 * var(--u))");

  // Its plate level with the gear's, and two slots along the gear's row,
  // past the Discord button - the original's 68x75-point buttons there are
  // 44 points apart (centres 28, 72 and 116), doubled on the iPad - as far
  // into it as the gear's.
  const inner = (value: string) =>
    value.match(/^calc\((.+) \* var\(--u\)\)$/)![1]!;
  const gearLeft = inner(theirs(".home-settings", "left"));
  const gearTop = inner(theirs(".home-settings", "top"));
  equal(
    css(LEGAL, "left"),
    `calc((${gearLeft} + 44 * 2 * 2 + ${gear.left} - ${ours.left} * ${scale}) * var(--u))`,
  );
  equal(
    css(LEGAL, "top"),
    `calc((${gearTop} + ${gear.top} - ${ours.top} * ${scale}) * var(--u))`,
  );

  // Above the gear, whose art's clear edges reach over its left end.
  ok(
    Number(css(LEGAL, "z-index")) > Number(theirs(".home-settings", "z-index")),
  );
});

test("the home screen's Discord button opens legal.html's Discord invite in a tab of its own", () => {
  const home = parseRoot("index.html").getElementById(
    "home-template",
  ) as HTMLTemplateElement;
  const link = home.content.querySelector(".home-discord") as HTMLAnchorElement;
  const invites = [...parseRoot("legal.html").querySelectorAll("a")]
    .map((a) => a.getAttribute("href")!)
    .filter((href) => href.startsWith("https://discord.gg/"));
  equal(invites.length, 1);
  equal(link.getAttribute("href"), invites[0]);
  equal(link.getAttribute("target"), "_blank");
  equal(link.getAttribute("rel"), "noopener");
  equal(link.getAttribute("aria-label"), "Discord");
  equal(link.textContent, "");
});

/** A PNG's pixel size, from its header. */
function artSize(file: string) {
  const png = readFileSync(decodeURIComponent(new URL(file, ROOT).pathname));
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

test("the Discord button is drawn as the gear is, one slot along, on art serve.py serves", () => {
  const css = indexCss();
  const DISCORD = ".home-discord";
  const ART = ".home-discord::before";
  const PRESSED = ".home-discord:active::before";
  const file = (rule: string) =>
    css(rule, "background-image").match(/^url\("(.+)"\)$/)![1]!;
  const inner = (value: string) =>
    value.match(/^calc\((.+) \* var\(--u\)\)$/)![1]!;

  // Only the plate takes taps: the element is the gear's plate's box, one
  // slot (44 points, doubled on the iPad) along the gear's row...
  const gearArt = file(".home-settings");
  const gear = plate(gearArt);
  const gearSize = gear.bottom - gear.top + 1;
  equal(gear.right - gear.left + 1, gearSize, "the gear's plate is square");
  equal(
    css(DISCORD, "left"),
    `calc((${inner(css(".home-settings", "left"))} + 44 * 2 + ${gear.left}) * var(--u))`,
  );
  equal(
    css(DISCORD, "top"),
    `calc((${inner(css(".home-settings", "top"))} + ${gear.top}) * var(--u))`,
  );
  equal(css(DISCORD, "width"), `calc(${gearSize} * var(--u))`);
  equal(css(DISCORD, "height"), `calc(${gearSize} * var(--u))`);
  equal(css(DISCORD, "position"), "absolute");
  equal(
    css(DISCORD, "z-index"),
    css(".home-settings", "z-index"),
    "level with the gear, under the Legal link",
  );

  // ...and the art is drawn round it at its own size, as the gear's is: the
  // gear's size, with its plate just where the gear's is. It lets taps
  // through to the gear and Legal link beside it.
  const drawn = file(ART);
  const { width, height } = artSize(drawn);
  deepEqual({ width, height }, artSize(gearArt));
  deepEqual(plate(drawn), gear);
  equal(css(ART, "content"), '""');
  equal(css(ART, "position"), "absolute");
  equal(css(ART, "left"), `calc(-${gear.left} * var(--u))`);
  equal(css(ART, "top"), `calc(-${gear.top} * var(--u))`);
  equal(css(ART, "width"), `calc(${width} * var(--u))`);
  equal(css(ART, "height"), `calc(${height} * var(--u))`);
  equal(css(ART, "background-size"), "100% 100%");
  equal(css(ART, "background-repeat"), "no-repeat");
  equal(css(ART, "pointer-events"), "none");

  // The pressed art swaps in over the same box and dips as the gear's
  // does, by itself - like every other button's, not moved by CSS.
  const pressed = file(PRESSED);
  deepEqual(artSize(pressed), artSize(drawn));
  const gearDip = dip(gearArt, file(".home-settings:active"));
  ok(gearDip > 0, "the gear dips when pressed");
  equal(dip(drawn, pressed), gearDip);
  for (const property of ["left", "top", "transform"]) {
    equal(css(PRESSED, property), "", `pressed, it isn't moved: ${property}`);
  }
  for (const each of [drawn, pressed]) ok(served(each), `${each} is served`);
});

test("legal.html links back to the game, above the notice and below it", () => {
  const backs = [...parseRoot("legal.html").querySelectorAll("a.back")];
  deepEqual(
    backs.map((back) => back.getAttribute("href")),
    ["index.html", "index.html"],
  );
});

test("legal.html says exactly what LEGAL.md says, block for block", () => {
  deepEqual(
    pageBlocks(parseRoot("legal.html")),
    markdownBlocks(readRoot("LEGAL.md")),
  );
});

test("legal.html loads none of the original game's files", () => {
  const page = parseRoot("legal.html");
  const urls = [
    ...[...page.querySelectorAll("[src], [href]")].map(
      (element) => element.getAttribute("src") ?? element.getAttribute("href")!,
    ),
    ...[...page.querySelectorAll("style")].flatMap((style) =>
      [...style.textContent!.matchAll(/url\(([^)]*)\)/g)].map((url) => url[1]),
    ),
  ];
  ok(urls.length > 0);
  for (const url of urls) doesNotMatch(url, /Payload\/|HeroAcademySteam\//);
});

test("LICENSE is the GNU AGPL v3's own text, unchanged - what GitHub matches to name the license", () => {
  equal(
    createHash("sha256").update(readRoot("LICENSE")).digest("hex"),
    "0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0",
  );
});

test("the games, Settings, Create Game, New Game and Customize screens have the one bar between them - its title, back and news, and the rails", () => {
  const css = indexCss();
  /** A calc() of numbers and --u, in design pixels. */
  const pixels = (selector: string, property: string) => {
    const value = css(selector, property);
    if (/^0(px)?$/.test(value)) return 0;
    const sum = value.match(/^calc\(([\d\s()+*/-]+) \* var\(--u\)\)$/);
    ok(sum, `${selector}'s ${property}: ${value}`);
    return Number(new Function(`return ${sum![1]}`)());
  };
  const frame = (selector: string) =>
    ["left", "top", "width", "height"].map((side) => pixels(selector, side));
  const file = (selector: string) =>
    css(selector, "background-image").match(/^url\("(.+)"\)$/)![1]!;

  const index = parseRoot("index.html");
  for (const screen of [
    "games",
    "settings",
    "create-game",
    "select-team",
    "customize",
  ]) {
    const { content } = index.querySelector<HTMLTemplateElement>(
      `#${screen}-template`,
    )!;
    const count = (selector: string) =>
      content.querySelectorAll(selector).length;
    equal(count(".navbar"), 1, screen);
    equal(count(".navbar > .navbar-title"), 1, screen);
    for (const [button, label] of [
      ["back", "Back"],
      ["news", "News"],
    ]) {
      equal(
        count(
          `.navbar > button.navbar-button.navbar-${button}[aria-label="${label}"]`,
        ),
        1,
        `${screen}'s ${button}`,
      );
    }
    equal(count(".navbar-rail"), 2, screen);
    equal(count(".navbar-rail.right"), 1, screen);
  }
  // The games screen's other two are the bar's buttons as well.
  for (const button of ["create", "quick"]) {
    ok(
      index
        .querySelector<HTMLTemplateElement>("#games-template")!
        .content.querySelector(`.navbar > .navbar-button.games-${button}`),
      button,
    );
  }

  // One rule each, whatever the screen: no screen's own on top, and none
  // drawing the bar's art for itself.
  const page = readRoot("index.html");
  const styles = parseRoot("index.html").querySelector("style")!.textContent!;
  const bar = [...styles.replace(/\/\*[^]*?\*\//g, "").matchAll(/([^{};]+)\{/g)]
    .map(([, selector]) => selector!.trim())
    .filter((selector) => selector.includes(".navbar"));
  deepEqual(bar, [
    ".navbar",
    ".navbar-title",
    ".navbar-button",
    ".navbar-button::before",
    ".navbar-back",
    ".navbar-back::before",
    ".navbar-back:active::before",
    ".navbar-news",
    ".navbar-news::before",
    ".navbar-news:active::before",
    ".navbar-rail",
    ".navbar-rail.right",
  ]);
  for (const art of ["UI_NewsButton-hd.png", "HeaderSiderBar-hd.png"]) {
    equal(page.split(`${art}")`).length - 1, 1, art);
  }

  // Along the top, its art at its own size, over what scrolls below it.
  deepEqual(frame(".navbar"), [0, 0, 1024, 98]);
  deepEqual(artSize(file(".navbar")), { width: 1024, height: 98 });
  equal(css(".navbar", "position"), "absolute");
  ok(
    Number(css(".navbar", "z-index")) > Number(css(".navbar-rail", "z-index")),
  );

  // NavBar's title label, 284x25 points at (98, 5) of its 480x320, doubled
  // and centred.
  deepEqual(frame(".navbar-title"), [228, 10, 568, 50]);
  equal(css(".navbar-title", "position"), "absolute");
  // Lettered as its TitleLabel: as high as the label, 25 points doubled,
  // dark grey with a hard pale shadow, and no letter spacing.
  equal(pixels(".navbar-title", "font-size"), 50);
  match(css(".navbar-title", "font-family"), /^"?Blambot Heavy"?/);
  equal(css(".navbar-title", "letter-spacing"), "");
  equal(css(".navbar-title", "color"), "rgb(51, 51, 51)");
  equal(
    css(".navbar-title", "text-shadow"),
    "calc(1 * var(--u)) calc(1 * var(--u)) 0 #ccc",
  );

  // A button is its plate, 65x65 at (36, 42) of its art, which is drawn
  // round it at its own size and takes no press.
  const BUTTON = ".navbar-button";
  equal(css(BUTTON, "position"), "absolute");
  equal(pixels(BUTTON, "top"), 4);
  equal(pixels(BUTTON, "margin-left"), 36);
  equal(pixels(BUTTON, "width"), 65);
  equal(pixels(BUTTON, "height"), 65);
  deepEqual(frame(`${BUTTON}::before`), [-36, -42, 136, 150]);
  equal(css(`${BUTTON}::before`, "content"), '""');
  equal(css(`${BUTTON}::before`, "position"), "absolute");
  equal(css(`${BUTTON}::before`, "pointer-events"), "none");
  equal(pixels(".navbar-back", "left"), -4);
  equal(pixels(".navbar-news", "left"), 81);
  for (const [button, art] of [
    ["back", "UI_BackButton"],
    ["news", "UI_NewsButton"],
  ]) {
    for (const [state, name] of [
      ["::before", `${art}-hd.png`],
      [":active::before", `${art}_Pressed-hd.png`],
    ]) {
      const drawn = file(`.navbar-${button}${state}`);
      equal(drawn, `HeroAcademySteam/data/${name}`);
      deepEqual(artSize(drawn), { width: 136, height: 150 });
      ok(served(drawn), `${drawn} is served`);
    }
  }

  // The rails: the inner 32 of the art's 64 down each side, the right one
  // mirrored.
  const RAIL = ".navbar-rail";
  equal(css(RAIL, "position"), "absolute");
  equal(pixels(RAIL, "top"), 74);
  equal(pixels(RAIL, "width"), 32);
  equal(pixels(RAIL, "height"), 694);
  equal(css(RAIL, "background-position"), "right top");
  equal(
    css(RAIL, "background-size"),
    "calc(64 * var(--u)) calc(694 * var(--u))",
  );
  deepEqual(artSize(file(RAIL)), { width: 64, height: 694 });
  equal(pixels(`${RAIL}.right`, "left"), 992);
  equal(css(`${RAIL}.right`, "transform"), "scaleX(-1)");
  for (const drawn of [file(".navbar"), file(RAIL)]) {
    ok(served(drawn), `${drawn} is served`);
  }
});

test("the Customize sections are the original's MainMenuButtons where its StoreViewController.nib has them on the iPad, their art at its own size", () => {
  const css = indexCss();
  /** A calc() of numbers and --u, in design pixels. */
  const pixels = (selector: string, property: string) => {
    const sum = css(selector, property).match(
      /^calc\(([\d\s()+*]+) \* var\(--u\)\)$/,
    );
    ok(sum, `${selector}'s ${property}`);
    return Number(new Function(`return ${sum![1]}`)());
  };
  const LIST = ".customize-sections";
  const SECTION = ".customize-section";
  // The nib's frames, bottom-right held as its 480x320 grows to 512x384,
  // doubled: (298, 134), 42 apart.
  equal(pixels(LIST, "left"), 660);
  equal(pixels(LIST, "top"), 396);
  equal(css(LIST, "display"), "grid");
  equal(pixels(LIST, "grid-auto-rows"), 84);
  const file = (rule: string) =>
    css(rule, "background-image").match(/^url\("(.+)"\)$/)![1]!;
  const drawn = {
    width: pixels(SECTION, "width"),
    height: pixels(SECTION, "height"),
  };
  deepEqual(artSize(file(SECTION)), drawn);
  equal(file(SECTION), file(".menu-button.inactive"));

  // Pressed, the glow lies over the whole button.
  const GLOW = ".customize-section:active::after";
  match(file(GLOW), /\/Button-178-MainMenuGlow-hd\.png$/);
  deepEqual(artSize(file(GLOW)), drawn);
  equal(css(GLOW, "content"), '""');
  equal(css(GLOW, "position"), "absolute");
  equal(css(GLOW, "inset"), "0px");
  equal(css(SECTION, "position"), "relative");

  // The lettering: white, 28 points high doubled, its shadow hard black.
  equal(pixels(SECTION, "font-size"), 56);
  match(css(SECTION, "font-family"), /^"?Blambot Heavy"?/);
  equal(css(SECTION, "color"), "rgb(255, 255, 255)");
  equal(
    css(SECTION, "text-shadow"),
    "calc(2 * var(--u)) calc(2 * var(--u)) 0 #000",
  );
});

test("Uniform Colors is laid out as the original's TeamColorViewController is on the iPad", () => {
  const css = indexCss();
  /** A calc() of numbers and --u, in design pixels. */
  const sum = (value: string, what: string) => {
    if (/^0(px)?$/.test(value)) return 0;
    const inner = value.match(/^calc\(([\d\s()+*-]+) \* var\(--u\)\)$/);
    ok(inner, `${what}: ${value}`);
    return Number(new Function(`return ${inner![1]}`)());
  };
  const frame = (selector: string) =>
    ["left", "top", "width", "height"].map((property) =>
      sum(css(selector, property), `${selector}'s ${property}`),
    );
  const file = (selector: string) =>
    css(selector, "background-image").match(/^url\("(.+)"\)$/)![1]!;

  // The strip the avatar's card is painted on meets the rail, half as wide as
  // the iPad's 64: the art is moved left by the difference, and the card with
  // it, so no bare wall shows between them.
  const RAIL = sum(css(".navbar-rail", "width"), "rail");
  const [artLeft, artTop] = css(
    ".customize-screen.customize-interior",
    "background-position",
  ).split(/(?<=\)) /);
  equal(sum(artLeft!, "the art's left"), RAIL - 64);
  equal(sum(artTop!, "the art's top"), 0);

  // Placed on the screen: a nib frame doubled, and 32 right of that, but for
  // the card, which stays on the art.
  const ON_SCREEN: Record<string, number[]> = {
    ".customize-avatar-card": [78 + RAIL - 64, 94, 144, 206],
    ".customize-panel-title": [378, 92, 352, 60],
    ".customize-panel-icon": [260, 126, 64, 64],
    ".customize-panel-owned": [744, 58, 256, 180],
    ".customize-panel-blurb": [340, 152, 424, 74],
    ".customize-color-row": [242, 248, 708, 192],
  };
  // Placed in what holds them: the card, a row, or a swatch.
  const INSIDE: Record<string, number[]> = {
    ".customize-avatar-caption": [0, 150, 144, 56],
    ".customize-row-label": [6, 32, 162, 120],
    ".customize-swatch-group.boxed": [266, 18, 444, 172],
    ".customize-chip": [0, 0, 100, 100],
    ".customize-socket": [26, 106, 50, 50],
  };
  for (const [selector, expected] of Object.entries({
    ...ON_SCREEN,
    ...INSIDE,
  })) {
    deepEqual(frame(selector), expected, selector);
    // The box is a swatch group, and placed by that rule.
    const placed = selector.replace(".boxed", "");
    equal(css(placed, "position"), "absolute", selector);
  }
  equal(css(".customize-color-panel", "position"), "absolute");
  equal(css(".customize-color-panel", "inset"), "0px");
  // The away side's row is the home side's, lower down.
  equal(sum(css('.customize-color-row[data-row="1"]', "top"), "away"), 440);

  // The avatar fills the card's width, over its caption.
  equal(sum(css(".customize-avatar", "width"), "avatar"), 144);
  equal(sum(css(".customize-avatar", "height"), "avatar"), 144);

  // The divider, across the whole panel along the top of each row.
  const DIVIDER = ".customize-color-row::before";
  match(file(DIVIDER), /\/TextDivider-hd\.png$/);
  equal(css(DIVIDER, "content"), '""');
  equal(css(DIVIDER, "width"), "100%");
  equal(sum(css(DIVIDER, "height"), "divider"), 16);

  // The swatches, 108 apart whichever side of the box's edge they're on:
  // the first at x 410 and y 278, the four in the box from 518.
  const GROUP = ".customize-swatch-group";
  const at = (selector: string, property: string) =>
    sum(css(selector, property), `${selector}'s ${property}`);
  equal(at(".customize-swatch", "width"), 100);
  equal(at(".customize-swatch", "height"), 160);
  equal(css(".customize-swatch", "position"), "relative");
  equal(at(GROUP, "gap"), 8);
  equal(242 + at(GROUP, "left"), 410);
  equal(248 + at(GROUP, "top"), 278);
  const BOX = `${GROUP}.boxed`;
  equal(css(BOX, "box-sizing"), "border-box");
  equal(242 + at(BOX, "left") + at(BOX, "padding-left"), 518);
  equal(248 + at(BOX, "top") + at(BOX, "padding-top"), 278);

  // Art at its own size.
  for (const selector of [
    BOX,
    ".customize-chip",
    ".customize-socket",
    '.customize-swatch[aria-checked="true"] .customize-socket',
  ]) {
    const [, , width, height] = frame(
      selector.endsWith(" .customize-socket") ? ".customize-socket" : selector,
    );
    deepEqual(artSize(file(selector)), { width, height }, selector);
  }
  const template = parseRoot("index.html").querySelector<HTMLTemplateElement>(
    "#customize-template",
  )!;
  for (const name of ["icon", "owned"]) {
    const selector = `.customize-panel-${name}`;
    const [, , width, height] = frame(selector);
    const img = template.content.querySelector(
      `.customize-color-panel ${selector}`,
    )!;
    deepEqual(artSize(img.getAttribute("src")!), { width, height }, selector);
  }

  // The lettering: its font, its size and its colour.
  const GREY = "rgb(191, 191, 191)";
  for (const [selector, font, size, color] of [
    [".customize-panel-title", "Blambot Heavy", 68, GREY],
    [".customize-row-label", "Blambot Heavy", 60, GREY],
    [".customize-panel-blurb", "BlambotFXProLightBB", 24, GREY],
    [".customize-avatar-caption", "BlambotFXProLightBB", 32, "rgb(0, 0, 0)"],
  ] as const) {
    match(css(selector, "font-family"), new RegExp(`^"?${font}"?,`), selector);
    equal(at(selector, "font-size"), size, selector);
    equal(css(selector, "color"), color, selector);
    equal(css(selector, "text-align") || "center", "center", selector);
  }
  for (const selector of [".customize-panel-title", ".customize-row-label"]) {
    equal(
      css(selector, "text-shadow"),
      "calc(2 * var(--u)) calc(2 * var(--u)) 0 #000",
    );
  }

  // The side rails, hidden until a level that has them shows them.
  equal(template.content.querySelectorAll(".navbar-rail[hidden]").length, 2);
  equal(template.content.querySelectorAll(".navbar-rail").length, 2);
});

test("the packs of avatars, and a pack's own, are laid out as the original's AvatarStoreViewController and AvatarPackDetailsViewController are on the iPad", () => {
  const css = indexCss();
  /** A calc() of numbers and --u, in design pixels. */
  const px = (selector: string, property: string) => {
    const value = css(selector, property);
    if (/^0(px)?$/.test(value)) return 0;
    const inner = value.match(/^calc\((-?[\d\s()+*/.-]+) \* var\(--u\)\)$/);
    ok(inner, `${selector}'s ${property}: ${value}`);
    return Number(new Function(`return ${inner![1]}`)());
  };
  const frame = (selector: string) =>
    ["left", "top", "width", "height"].map((property) =>
      px(selector, property),
    );
  // The list, down to the bottom of the screen, its rows 16 down in it.
  const [left, top, width, height] = frame(".customize-pack-list");
  deepEqual([left, width], [52, 920]);
  ok(Math.abs(top! - 74.4) < 0.01 && Math.abs(top! + height! - 768) < 0.01);
  equal(css(".customize-pack-list", "overflow-y"), "auto");
  equal(px(".customize-pack-list::before", "height"), 16);
  equal(px(".customize-pack", "margin-left"), 60);

  // What's in a row, from its bar's corner; and a pack's own screen.
  const template = parseRoot("index.html").querySelector<HTMLTemplateElement>(
    "#customize-template",
  )!.content;
  const FRAMES: Record<string, number[]> = {
    ".customize-pack-icon": [18, 14, 110, 110],
    ".customize-pack-symbol": [136, 38, 64, 64],
    ".customize-pack-name": [202, 6, 448, 54],
    ".customize-pack-description": [202, 58, 448, 68],
    ".customize-pack-owned": [642, -20, 256, 180],
    ".customize-pack-title": [250, 100, 542, 58],
    ".customize-pack-check": [750, 40, 256, 180],
    ".customize-pack-foot": [248, 648, 64, 64],
    ".customize-pack-blurb": [320, 649, 580, 62],
  };
  for (const [selector, expected] of Object.entries(FRAMES)) {
    deepEqual(frame(selector), expected, selector);
    equal(css(selector, "position"), "absolute", selector);
  }

  // Art at its own size.
  const art = (selector: string) =>
    css(selector, "background-image").match(/^url\("(.+)"\)$/)![1]!;
  const size = (selector: string) => ({
    width: px(selector, "width"),
    height: px(selector, "height"),
  });
  deepEqual(artSize(art(".customize-pack")), size(".customize-pack"));
  deepEqual(
    artSize(art(".customize-pack:active:enabled::after")),
    size(".customize-pack"),
  );
  for (const socket of [
    ".customize-pick-socket",
    '.customize-pick[aria-checked="true"] .customize-pick-socket',
  ]) {
    deepEqual(artSize(art(socket)), size(".customize-pick-socket"), socket);
  }
  const rowTemplate = template.querySelector<HTMLTemplateElement>(
    ".customize-pack-template",
  )!.content;
  for (const [selector, holder] of [
    [".customize-pack-symbol", rowTemplate],
    [".customize-pack-owned", rowTemplate],
    [".customize-pack-check", template],
    [".customize-pack-foot", template],
  ] as const) {
    const src = holder.querySelector(selector)!.getAttribute("src")!;
    deepEqual(artSize(src), size(selector), selector);
  }
  // The ring reaches over the next row, whose presses it must leave alone;
  // the last row, with nothing to have, has none.
  equal(css(".customize-pack-owned", "pointer-events"), "none");
  equal(
    css(".customize-pack:disabled .customize-pack-owned", "display"),
    "none",
  );

  // The avatars: centred on y 400 between x 242 and 962, 8 apart, the rows
  // 60, each avatar with its socket 6 under it.
  deepEqual(
    ["left", "top", "width"].map((property) =>
      px(".customize-picks", property),
    ),
    [242, 400, 720],
  );
  equal(css(".customize-picks", "transform"), "translateY(-50%)");
  equal(px(".customize-picks", "row-gap"), 60);
  equal(px(".customize-pick-row", "gap"), 8);
  equal(px(".customize-pick", "gap"), 6);

  // The lettering.
  for (const [selector, font, points, color] of [
    [".customize-pack-name", "Blambot Heavy", 52, "rgb(255, 255, 255)"],
    [
      ".customize-pack-description",
      "BlambotFXProLightBB",
      24,
      "rgb(64, 64, 64)",
    ],
    [".customize-pack-title", "Blambot Heavy", 68, "rgb(191, 191, 191)"],
    [".customize-pack-blurb", "BlambotFXProLightBB", 24, "rgb(191, 191, 191)"],
  ] as const) {
    match(css(selector, "font-family"), new RegExp(`^"?${font}"?,`), selector);
    equal(px(selector, "font-size"), points, selector);
    equal(css(selector, "color"), color, selector);
  }
});

test("every avatar box draws the avatar it's given, the one every player starts with until then", () => {
  const css = indexCss();
  const drawn = avatarArt(DEFAULT_AVATAR);
  for (const [name, path] of [
    ["--avatar", drawn.picture],
    ["--avatar-color", drawn.color],
  ] as const) {
    equal(
      css(":root", name).trim().replaceAll('"', ""),
      `url(HeroAcademySteam/data/${hdArt(path)})`,
    );
  }
  for (const box of [
    "customize-avatar",
    "customize-pick-avatar",
    "games-avatar",
    "games-opponent-avatar",
    "select-team-avatar",
  ]) {
    equal(css(`.${box}`, "background-image"), "var(--avatar)", box);
    const tint = `.${box}::after`;
    match(
      css(tint, "background"),
      /^var\(--avatar-color\) 0 0 \/ 100% 100%, var\(--team-colour\)$/,
    );
    equal(css(tint, "background-blend-mode"), "multiply", box);
    for (const mask of ["mask", "-webkit-mask"]) {
      match(css(tint, mask), /^var\(--avatar-color\)/, `${box} ${mask}`);
    }
  }
});

test("every avatar in AvatarPacks.xml, with its colour companion, and every pack's picture, are files serve.py serves, and every pack is worded", () => {
  const strings = readRoot(
    "HeroAcademySteam/itactics/en.lproj/Localizable.strings",
  );
  const packs = [
    ...new DOMParser()
      .parseFromString(
        readRoot("HeroAcademySteam/data/AvatarPacks.xml"),
        "application/xml",
      )
      .querySelectorAll("AvatarPack"),
  ];
  equal(packs.length, 22);
  const file = (path: string) => `HeroAcademySteam/data/${hdArt(path)}`;
  const files = ["HeroAcademySteam/data/AvatarPacks.xml"];
  let avatars = 0;
  for (const pack of packs) {
    const id = pack.querySelector("inventoryID")!.textContent!.trim();
    for (const key of ["DisplayName", "Description", "LongDescription"]) {
      ok(strings.includes(`"AvatarPack_${id}_${key}" = "`), `${id} ${key}`);
    }
    files.push(file(pack.querySelector("icon")!.textContent!.trim()));
    for (const avatar of pack.querySelectorAll("avatar")) {
      const { picture, color } = avatarArt(avatar.textContent!.trim());
      files.push(file(picture), file(color));
      avatars++;
    }
  }
  equal(avatars, 108);
  for (const one of files) ok(readRoot(one), one);
  deepEqual(unserved(files), []);
});

test("the Customize screens' art - every file their rules, template and customize.ts name - is files serve.py serves", () => {
  const index = readRoot("index.html");
  const start = index.indexOf("/* --- Customize ---");
  const rules = index.slice(start, index.indexOf("/* --- ", start + 1));
  const template = parseRoot("index.html").querySelector<HTMLTemplateElement>(
    "#customize-template",
  )!;
  const files = [
    ...[...rules.matchAll(/url\("([^"]+)"\)/g)].map(([, file]) => file!),
    ...[...template.content.querySelectorAll("img[src]")].map((img) =>
      img.getAttribute("src")!,
    ),
    // Its own templates' too.
    ...[
      ...template.content
        .querySelector<HTMLTemplateElement>(".customize-pack-template")!
        .content.querySelectorAll("img[src]"),
    ].map((img) => img.getAttribute("src")!),
    // customize.ts's swatch fill, and "Coming Soon..."'s picture.
    "HeroAcademySteam/data/UI/ColorSwatch_Color-hd.png",
    "HeroAcademySteam/data/UI/ComingSoon-RaceIcon-hd.png",
  ];
  equal(files.length, 22);
  for (const file of files) {
    ok(readRoot(file), file);
    ok(served(file), `${file} is served`);
  }
});
