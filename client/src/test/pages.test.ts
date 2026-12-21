import { test } from "node:test";
import { deepEqual, doesNotMatch, equal, match, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

import { rowArt, UNKNOWN_SYMBOL } from "../games.js";

/** The repo's root, where the pages are (this file runs from client/dist/test/). */
const ROOT = new URL("../../../", import.meta.url);

/** A file at the repo root, as text. */
const readRoot = (file: string) =>
  readFileSync(decodeURIComponent(new URL(file, ROOT).pathname), "utf8");

/** A page at the repo root, parsed. */
const parseRoot = (page: string) =>
  new DOMParser().parseFromString(readRoot(page), "text/html");

/**
 * Whether serve.py would serve `path`, asked of serve.py itself (as the
 * challenge harness does) so there's no second copy of its allowlist. -B
 * keeps it from writing a __pycache__ into the repo.
 */
function served(path: string): boolean {
  const script = [
    "import sys",
    "sys.path.insert(0, sys.argv[1])",
    "import serve",
    "print(serve.is_allowed(sys.argv[2]))",
  ].join("\n");
  const run = spawnSync(
    "python3",
    ["-B", "-c", script, decodeURIComponent(ROOT.pathname), path],
    { encoding: "utf8" },
  );
  equal(run.status, 0, run.stderr);
  return run.stdout.trim() === "True";
}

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
      (rule) => rule.selectorText?.replace(/\s+/g, " ") === selector,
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
 * Where a button's plate is in its art (a repo path): the box round every
 * pixel that's mostly opaque and not its shadow's black, edges inclusive.
 * Reads the PNG itself - 8-bit RGBA, not interlaced, as the button art is.
 */
function plate(file: string) {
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

test("the Legal link is a small inactive home menu button beside the gear, as tall and level with it, on art serve.py serves", () => {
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

  // Its plate level with the gear's, and one slot along the gear's row -
  // the original's 68x75-point buttons there are 44 points apart (centres
  // 28, 72 and 116), doubled on the iPad - as far into it as the gear's.
  const inner = (value: string) =>
    value.match(/^calc\((.+) \* var\(--u\)\)$/)![1]!;
  const gearLeft = inner(theirs(".home-settings", "left"));
  const gearTop = inner(theirs(".home-settings", "top"));
  equal(
    css(LEGAL, "left"),
    `calc((${gearLeft} + 44 * 2 + ${gear.left} - ${ours.left} * ${scale}) * var(--u))`,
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
