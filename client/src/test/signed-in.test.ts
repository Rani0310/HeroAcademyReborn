import { test } from "node:test";
import { deepEqual } from "node:assert/strict";

import { SIGN_IN_CHANNEL, signIn, type SignInReply } from "../account.js";
import { relaySignIn } from "../signed-in.js";
import { setSearch } from "./test-utils.js";

test("relaySignIn passes the address's state and code on, then stops and closes the window", () => {
  const events: unknown[] = [];
  relaySignIn(
    "?code=c-1&state=s-1&iss=https%3A%2F%2Fauth.example.com",
    {
      postMessage: (reply: SignInReply) => events.push(reply),
      close: () => events.push("channel closed"),
    },
    () => events.push("window closed"),
  );
  deepEqual(events, [
    { state: "s-1", code: "c-1", error: null },
    "channel closed",
    "window closed",
  ]);
});

test("relaySignIn passes on the server's error, such as the player pressing Cancel", () => {
  const replies: SignInReply[] = [];
  relaySignIn(
    "?error=access_denied&error_description=The+player+cancelled+signing+in.&state=s-1",
    { postMessage: (reply) => replies.push(reply), close() {} },
    () => {},
  );
  deepEqual(replies, [{ state: "s-1", code: null, error: "access_denied" }]);
});

test("a reply relayed from signed-in.html reaches the game's waiting sign-in over a real BroadcastChannel", async () => {
  const opened = { location: { href: "" }, closed: false };
  const pending = signIn(
    {
      openWindow: () => opened,
      listen: () => new BroadcastChannel(SIGN_IN_CHANNEL),
      fetch: (async (url: string) =>
        url.endsWith("/token")
          ? Response.json({
              access_token: "at-1",
              refresh_token: "rt-1",
              expires_in: 3600,
            })
          : Response.json({ sub: "id-1", nickname: "Ada_99" })) as typeof fetch,
      server: "https://auth.example.com",
      returnAddress: "https://play.example.com/signed-in.html",
      now: () => 0,
    },
    "sign-in",
  );
  while (opened.location.href === "") {
    await new Promise((resolve) => setImmediate(resolve));
  }
  const state = new URL(opened.location.href).searchParams.get("state");

  // As the sign-in window does, on its own channel.
  relaySignIn(
    `?code=c-1&state=${state}`,
    new BroadcastChannel(SIGN_IN_CHANNEL),
    () => {},
  );

  deepEqual(await pending, {
    ok: true,
    player: { id: "id-1", nickname: "Ada_99" },
    tokens: { access: "at-1", refresh: "rt-1", expiresAt: 3600_000 },
  });
});

test("relaySignIn() as signed-in.html calls it: reads the address, posts on the sign-in channel, closes the window", async () => {
  setSearch("?code=c-1&state=s-1");
  const heard: SignInReply[] = [];
  const game = new BroadcastChannel(SIGN_IN_CHANNEL);
  game.onmessage = (event) => heard.push(event.data as SignInReply);
  const realClose = window.close;
  let closed = 0;
  window.close = () => {
    closed++;
  };
  try {
    relaySignIn();
    while (heard.length === 0) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    deepEqual(heard, [{ state: "s-1", code: "c-1", error: null }]);
    deepEqual(closed, 1);
  } finally {
    window.close = realClose;
    game.close();
    setSearch("");
  }
});
