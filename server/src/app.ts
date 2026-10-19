// The server's HTTP front door: a health check for Render, and everything
// else to the sign-in server.
import { createServer, type Server, type ServerResponse } from "node:http";
import type Provider from "oidc-provider";
import type { Database } from "./database.js";

/**
 * Render calls this before sending players to a newly deployed server,
 * and keeps the old one running until it answers 200.
 */
export const HEALTH_PATH = "/health";

export function createApp(provider: Provider, db: Database): Server {
  const signIn = provider.callback();
  return createServer((request, response) => {
    if (request.url === HEALTH_PATH) {
      void reportHealth(db, response);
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
