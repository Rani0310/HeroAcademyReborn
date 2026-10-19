import { test } from "node:test";
import { equal, match } from "node:assert/strict";
import { readFileSync } from "node:fs";

/** The repo's root, where the pages are (this file runs from client/dist/test/). */
const ROOT = new URL("../../../", import.meta.url);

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
    const html = readFileSync(
      decodeURIComponent(new URL(page, ROOT).pathname),
      "utf8",
    );
    match(
      html,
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
