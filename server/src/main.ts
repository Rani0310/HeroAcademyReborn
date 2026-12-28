// Starts the server: read the settings, bring the database up to date,
// then listen. `npm start` calls `main(process.env)`; nothing runs on import.
import { EventEmitter, once } from "node:events";
import type { AddressInfo } from "node:net";
import { createApp } from "./app.js";
import { readConfig } from "./config.js";
import { openDatabase } from "./database.js";
import { brevoSender, logEmail } from "./email.js";
import { readGameData } from "./game-data.js";
import { createGamesApi, startGameSweeps } from "./games-api.js";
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
  // Before the database: a deploy missing the game's data files stops here.
  const data = await readGameData();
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

  const provider = createProvider(config, db);
  // Where a change to a game is told to its players' waits: by the games
  // API's requests, and by the sweeps when one times out.
  const changes = new EventEmitter().setMaxListeners(0);
  const games = createGamesApi({
    provider,
    db,
    // The sites the game's sign-in returns to are the game's own.
    origins: config.redirectUris.map((uri) => new URL(uri).origin),
    data,
    changes,
  });
  const server = createApp(
    provider,
    db,
    games,
    config.email ? brevoSender(config.email) : logEmail,
  );
  server.listen(config.port);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  console.log(`Sign-in server listening on port ${port} as ${config.issuer}`);
  // From the start too: a server woken after sleeping (Render's free one
  // does) has the games tidied up before anyone looks.
  const stopSweeps = startGameSweeps({ db, changes });

  let closing: Promise<void> | undefined;
  const close = (): Promise<void> => {
    closing ??= (async () => {
      process.off("SIGTERM", close);
      process.off("SIGINT", close);
      server.close();
      await once(server, "close");
      await stopSweeps();
      await db.close();
    })();
    return closing;
  };
  // Render sends SIGTERM before replacing the server with a new deploy.
  process.on("SIGTERM", close);
  process.on("SIGINT", close);
  return { port, close };
}
