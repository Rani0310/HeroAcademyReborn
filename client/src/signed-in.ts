// The page the sign-in server sends the player back to, signed-in.html.
// It passes the result (the address's code, state or error) to the game's
// window over a BroadcastChannel (see account.ts), then closes itself. A
// channel rather than window.opener, so it works when the browser opened the
// sign-in as a tab instead of a window, as phones do.
import { SIGN_IN_CHANNEL, type SignInReply } from "./account.js";

export function relaySignIn(
  search: string = location.search,
  channel: {
    postMessage(reply: SignInReply): void;
    close(): void;
  } = new BroadcastChannel(SIGN_IN_CHANNEL),
  close: () => void = () => window.close(),
): void {
  const params = new URLSearchParams(search);
  channel.postMessage({
    state: params.get("state"),
    code: params.get("code"),
    error: params.get("error"),
  });
  channel.close();
  close();
}
