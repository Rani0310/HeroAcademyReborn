// Starts the server: read the settings, bring the database up to date,
// then listen. `npm start` calls `main(process.env)`; nothing runs on import.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createApp } from "./app.js";
import { readConfig } from "./config.js";
import { openDatabase } from "./database.js";
import { migrate } from "./migrations.js";
import { createProvider } from "./provider.js";

export interface RunningServer {
  /** The port it's listening on (useful when started on port 0). */
  port: number;
  /** Stops taking requests, lets those in flight finish, then disconnects. */
  close(): Promise<void>;
}

export async function main(
  env: Record<string, string | undefined>,
): Promise<RunningServer> {
  const config = readConfig(env);
  const db = openDatabase(config.databaseUrl);
  try {
    const applied = await migrate(db);
    if (applied.length > 0) {
      console.log(`Database updated (steps ${applied.join(", ")}).`);
    }
  } catch (error) {
    await db.close();
    throw error;
  }

  const server = createApp(createProvider(config, db), db);
  server.listen(config.port);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  console.log(`Sign-in server listening on port ${port} as ${config.issuer}`);

  let closing: Promise<void> | undefined;
  const close = (): Promise<void> => {
    closing ??= (async () => {
      process.off("SIGTERM", close);
      process.off("SIGINT", close);
      server.close();
      await once(server, "close");
      await db.close();
    })();
    return closing;
  };
  // Render sends SIGTERM before replacing the server with a new deploy.
  process.on("SIGTERM", close);
  process.on("SIGINT", close);
  return { port, close };
}
