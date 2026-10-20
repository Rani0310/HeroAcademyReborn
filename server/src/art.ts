// The game's own art, for the sign-in pages: a fixed few files served
// straight out of the repo's copy of the original game. Only these are
// served, and only by name: nothing a request says is ever turned into a
// path.
import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";

/** Where pages ask for art: /art/<name>. */
export const ART_PATH = "/art/";

/** Each published name, the file in the repo it's read from, and its type. */
export const ART: Readonly<Record<string, { file: string; type: string }>> = {
  "UIBackground-hd.jpg": {
    file: "HeroAcademySteam/data/UI/UIBackground-hd.jpg",
    type: "image/jpeg",
  },
  "HeaderBar-hd.png": {
    file: "HeroAcademySteam/data/UI/HeaderBar-hd.png",
    type: "image/png",
  },
  "HeaderSiderBar-hd.png": {
    file: "HeroAcademySteam/data/UI/HeaderSiderBar-hd.png",
    type: "image/png",
  },
  "WelcomePage_AccountButton-Up.png": {
    file: "HeroAcademySteam/data/UI/WelcomePage_AccountButton-Up.png",
    type: "image/png",
  },
  "WelcomePage_AccountButton-Dn.png": {
    file: "HeroAcademySteam/data/UI/WelcomePage_AccountButton-Dn.png",
    type: "image/png",
  },
  "Cursor.png": {
    file: "HeroAcademySteam/data/Extracted/Cursor.png",
    type: "image/png",
  },
  "BlambotFXProHeavyLowerCapsBB.ttf": {
    file: "Payload/itactics.app/BlambotFXProHeavyLowerCapsBB.ttf",
    type: "font/ttf",
  },
  "BlambotFXProLightBB.ttf": {
    file: "Payload/itactics.app/BlambotFXProLightBB.ttf",
    type: "font/ttf",
  },
};

/** The repo's root, from server/dist/ (the deploy has the whole repo). */
export const REPO_ROOT = new URL("../../", import.meta.url);

/**
 * Serves /art/<name> requests from `root` (the repo by default). Files are
 * read once, then kept. A file missing from the deploy is logged and
 * answered 404, like any other name not on the list.
 */
export function createArt(
  root: URL = REPO_ROOT,
): (url: string, response: ServerResponse) => Promise<void> {
  const loaded = new Map<string, Buffer>();
  return async (url, response) => {
    // Names are plain; anything else (a query, an escape) just isn't one.
    const name = url.slice(ART_PATH.length);
    const art = Object.hasOwn(ART, name) ? ART[name] : undefined;
    let bytes = art && loaded.get(name);
    if (art && !bytes) {
      try {
        bytes = await readFile(new URL(art.file, root));
        loaded.set(name, bytes);
      } catch (error) {
        console.error(`Art missing from the deploy: ${art.file}`, error);
      }
    }
    if (!art || !bytes) {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "content-type": art.type,
      "content-length": bytes.length,
      // It never changes between deploys of the same art.
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    });
    response.end(bytes);
  };
}
