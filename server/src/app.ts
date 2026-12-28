// The server's HTTP front door: a health check for Render, the game art
// the sign-in pages use, the sign-in pages, the games API, and everything
// else to the sign-in server.
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type Provider from "oidc-provider";
import type { Database } from "./database.js";
import { ART_PATH, createArt } from "./art.js";
import type { SendEmail } from "./email.js";
import { isApiRequest } from "./games-api.js";
import { createInteractions } from "./interactions.js";
import { messagePage, PAGE_HEADERS } from "./pages.js";

/**
 * Render calls this before sending players to a newly deployed server,
 * and keeps the old one running until it answers 200.
 */
export const HEALTH_PATH = "/health";
const INTERACTIONS = "/interaction/";

export function createApp(
  provider: Provider,
  db: Database,
  /** The games API (games-api.ts), for /games, /matchmaking, /players/ and what's under them. */
  games: (request: IncomingMessage, response: ServerResponse) => Promise<void>,
  sendEmail: SendEmail,
): Server {
  const signIn = provider.callback();
  const interactions = createInteractions(provider, db, sendEmail);
  const art = createArt();
  return createServer((request, response) => {
    if (request.url === HEALTH_PATH) {
      void reportHealth(db, response);
      return;
    }
    if (request.url!.startsWith(ART_PATH)) {
      void art(request.url!, response);
      return;
    }
    if (isApiRequest(request.url!)) {
      void games(request, response);
      return;
    }
    if (request.url!.startsWith(INTERACTIONS)) {
      interactions(request, response).catch((error: unknown) => {
        // Something unexpected (the database went away, the player closed
        // the page mid-upload): log it and say so. Every sign-in step sends
        // its response as its very last act, so nothing has been sent yet.
        console.error("Sign-in page failed:", error);
        response.writeHead(500, PAGE_HEADERS);
        response.end(
          messagePage(
            "Something went wrong",
            "Please go back to the game and try again.",
          ),
        );
      });
      return;
    }
    signIn(request, response);
  });
}

/** Healthy means the database answers. */
async function reportHealth(
  db: Database,
  response: ServerResponse,
): Promise<void> {
  let healthy = true;
  try {
    await db.query("SELECT 1");
  } catch {
    healthy = false;
  }
  response.writeHead(healthy ? 200 : 503, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify({ ok: healthy }));
}
