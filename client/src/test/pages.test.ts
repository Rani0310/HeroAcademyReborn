import { test } from "node:test";
import { deepEqual, doesNotMatch, equal, match, ok } from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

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
 * A property's value in one of index.html's style rules, whitespace
 * collapsed (in the selector too, for a grouped one), or "" when the rule
 * doesn't set it. jsdom parses a <style> only in a live document, so the
 * page's styles are put in this one's long enough to read.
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
    const rule = rules.find(
      (rule) => rule.selectorText?.replace(/\s+/g, " ") === selector,
    );
    if (!rule) throw new Error(`index.html has no ${selector} rule`);
    return rule.style.getPropertyValue(property).replace(/\s+/g, " ");
  };
}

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
  for (const family of ["BlambotFXProLightBB", "BlambotFXProHeavyLowerCapsBB"]) {
    const file = faces.get(family) ?? "";
    ok(file, `${family} is declared`);
    ok(served(file), `${file} is served`);
  }
});

test("the Legal link is a small inactive home menu button in the bottom-left corner, on art serve.py serves", () => {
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

  // ...and their art at the menu's scale (307 wide of the art's 356): its
  // ends whole as the borders - 20 of the art's pixels, the original
  // MainMenuButton's 10pt title insets - with only the shading between them
  // narrowed, and the hover lighting the borders too.
  const art = theirs(".menu-button.inactive", "background-image");
  const [, menuWidth] = theirs(".home-screen .menu", "width").match(
    /^calc\((\d+) \* var\(--u\)\)$/,
  )!;
  const [, artWidth, artHeight] = theirs(".menu-button", "aspect-ratio").match(
    /^(\d+) \/ (\d+)$/,
  )!;
  const scale = `${menuWidth} / ${artWidth}`;
  equal(css(LEGAL, "height"), `calc(${artHeight} * ${scale} * var(--u))`);
  equal(css(LEGAL, "border-image"), `${art} 0 20 fill stretch`);
  equal(css(LEGAL, "border-width"), `0 calc(20 * ${scale} * var(--u))`);
  equal(css(LEGAL_HOVER, "inset"), `0 calc(-20 * ${scale} * var(--u))`);
  ok(served(art.match(/^url\("(.+)"\)$/)![1]));

  // A little room either side of "Legal" - the user's pick from mockups.
  equal(css(LEGAL, "padding"), "0 calc(24 * var(--u))");

  // The logo's margins, mirrored into the bottom-left corner.
  equal(css(LEGAL, "left"), theirs(".home-screen .logo", "right"));
  equal(css(LEGAL, "bottom"), theirs(".home-screen .logo", "top"));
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
