// The sign-in steps oidc-provider hands over to us. When the game asks to
// sign a player in, the provider sends the browser to /interaction/<uid>
// with a cookie tying that browser to the sign-in. Here the player signs in
// or signs up (or resets their password, which signs them in), and the
// result goes back to the provider, which carries on to the game.
import type { IncomingMessage, ServerResponse } from "node:http";
import type Provider from "oidc-provider";
import { errors, type Interaction } from "oidc-provider";
import {
  checkNewPassword,
  createAccount,
  looksLikeEmail,
  signIn,
} from "./accounts.js";
import type { Database } from "./database.js";
import type { SendEmail } from "./email.js";
import {
  codePage,
  forgotPage,
  messagePage,
  newPasswordPage,
  PAGE_HEADERS,
  signInPage,
  signUpPage,
} from "./pages.js";
import { checkCode, finishReset, startReset } from "./password-resets.js";
import { TryLimit, TRY_WINDOW_MS } from "./try-limit.js";

/** Forms are a few short fields; anything bigger isn't one of ours. */
export const MAX_FORM_BYTES = 16 * 1024;

const ROUTE =
  /^\/interaction\/([\w-]+)(?:\/(sign-in|sign-up|forgot|code|reset|cancel))?$/;

/** Each "METHOD action" the sign-in addresses answer ("GET " is the sign-in itself). */
const STEPS = new Set([
  "GET ",
  "GET sign-in",
  "GET sign-up",
  "GET forgot",
  "POST sign-in",
  "POST sign-up",
  "POST forgot",
  "POST code",
  "POST reset",
  "POST cancel",
]);

const EXPIRED =
  "This sign-in has expired, or was started in a different browser. Go back to the game and try again.";

const TOO_MANY_TRIES = `Too many tries with that email. Wait ${TRY_WINDOW_MS / 60_000} minutes, or reset your password.`;

class FormTooLarge extends Error {}

export type InteractionHandler = (
  request: IncomingMessage,
  response: ServerResponse,
) => Promise<void>;

export function createInteractions(
  provider: Provider,
  db: Database,
  sendEmail: SendEmail,
): InteractionHandler {
  const tries = new TryLimit();

  /**
   * Finishes the provider's login step as `accountId`. That answers a
   * request to sign up (prompt=create) too, whether the player signed up
   * or, having an account already, signed in instead.
   */
  const signInAs = (
    request: IncomingMessage,
    response: ServerResponse,
    accountId: string,
  ) =>
    provider.interactionFinished(
      request,
      response,
      { login: { accountId }, create: {} },
      { mergeWithLastSubmission: false },
    );

  /**
   * The game is our own app, so a player is never asked whether it may
   * have what it asks for: whatever's missing from the grant is added.
   */
  async function approve(
    request: IncomingMessage,
    response: ServerResponse,
    details: Interaction,
  ): Promise<void> {
    const grant = details.grantId
      ? (await provider.Grant.find(details.grantId))!
      : new provider.Grant({
          accountId: details.session!.accountId,
          clientId: details.params.client_id as string,
        });
    // With this server's settings, a scope is the only thing consent can be
    // missing: the claims parameter is off and there are no resource servers.
    grant.addOIDCScope(details.prompt.details.missingOIDCScope as string[]);
    const grantId = await grant.save();
    await provider.interactionFinished(
      request,
      response,
      { consent: { grantId } },
      { mergeWithLastSubmission: true },
    );
  }

  return async (request, response) => {
    const route = ROUTE.exec(new URL(request.url!, "http://local").pathname);
    if (!route) {
      sendPage(
        response,
        404,
        messagePage("Not found", "There's no page here."),
      );
      return;
    }
    const [, uid, action = ""] = route;
    // What each address answers: the pages are fetched, the forms posted.
    const step = `${request.method} ${action}`;
    if (!STEPS.has(step)) {
      sendPage(
        response,
        405,
        messagePage("Not allowed", "That isn't how this page is used."),
      );
      return;
    }

    // The browser's cookie says which sign-in it's in the middle of; the
    // provider doesn't look at the address. Anything but "no such sign-in"
    // (the database being down, say) is a real failure, for the caller.
    let details: Interaction | undefined;
    try {
      details = await provider.interactionDetails(request, response);
    } catch (error) {
      if (!(error instanceof errors.SessionNotFound)) throw error;
    }
    if (details?.uid !== uid) {
      sendPage(response, 400, messagePage("Sign-in expired", EXPIRED));
      return;
    }
    // An email to fill in, when the sign-in was started with one.
    const hint =
      typeof details.params.login_hint === "string"
        ? details.params.login_hint
        : "";

    if (step === "GET ") {
      // Where the provider sends the player: whichever step is next.
      if (details.prompt.name === "create") {
        sendPage(response, 200, signUpPage({ uid, email: hint, nickname: "" }));
      } else if (details.prompt.name === "login") {
        sendPage(response, 200, signInPage({ uid, email: hint }));
      } else {
        await approve(request, response, details);
      }
      return;
    }
    if (step === "GET sign-in") {
      sendPage(response, 200, signInPage({ uid, email: hint }));
      return;
    }
    if (step === "GET sign-up") {
      sendPage(response, 200, signUpPage({ uid, email: hint, nickname: "" }));
      return;
    }
    if (step === "GET forgot") {
      sendPage(response, 200, forgotPage({ uid, email: hint }));
      return;
    }
    if (step === "POST cancel") {
      await provider.interactionFinished(
        request,
        response,
        {
          error: "access_denied",
          error_description: "The player cancelled signing in.",
        },
        { mergeWithLastSubmission: false },
      );
      return;
    }

    let form: URLSearchParams;
    try {
      form = await readForm(request);
    } catch (error) {
      if (!(error instanceof FormTooLarge)) throw error;
      response.setHeader("connection", "close");
      sendPage(
        response,
        413,
        messagePage("Too much", "That form was far too big."),
      );
      return;
    }
    const email = form.get("email") ?? "";
    const password = form.get("password") ?? "";

    if (step === "POST sign-in") {
      if (!tries.take(email)) {
        sendPage(
          response,
          429,
          signInPage({ uid, email, problem: TOO_MANY_TRIES }),
        );
        return;
      }
      const account = await signIn(db, email, password);
      if (account) {
        tries.forget(email);
        await signInAs(request, response, account.id);
      } else {
        // The same words whether the email or the password was wrong, so
        // the page doesn't reveal who has an account.
        sendPage(
          response,
          401,
          signInPage({
            uid,
            email,
            problem: "That email and password don't match an account.",
          }),
        );
      }
      return;
    }

    if (step === "POST forgot") {
      if (!looksLikeEmail(email.trim())) {
        sendPage(
          response,
          400,
          forgotPage({
            uid,
            email,
            problem: "That doesn't look like an email address.",
          }),
        );
        return;
      }
      const code = await startReset(db, email);
      // The page doesn't wait for the email to go, or say whether it did:
      // either would reveal who has an account.
      if (code) {
        sendEmail(code).catch((error: unknown) => {
          console.error("Couldn't send a password reset email:", error);
        });
      }
      sendPage(response, 200, codePage({ uid, email: email.trim() }));
      return;
    }

    if (step === "POST code") {
      const code = form.get("code") ?? "";
      if (await checkCode(db, { email, code, uid })) {
        sendPage(response, 200, newPasswordPage({ uid, email }));
      } else {
        sendPage(
          response,
          400,
          codePage({
            uid,
            email,
            problem:
              "That code isn't right, or it's run out. Check it, or send another.",
          }),
        );
      }
      return;
    }

    const confirmPassword = form.get("confirm-password") ?? "";

    if (step === "POST reset") {
      const problems = checkNewPassword(password, confirmPassword);
      if (Object.keys(problems).length > 0) {
        sendPage(response, 400, newPasswordPage({ uid, email, problems }));
        return;
      }
      const reset = await finishReset(db, {
        email,
        uid,
        password,
        // The sign-in under way can't finish without this browser's session.
        keepSession: details.session?.uid,
      });
      if (!reset) {
        // No code got right in this sign-in, or too long ago.
        sendPage(
          response,
          400,
          forgotPage({
            uid,
            email,
            problem: "That took too long. Please send another code.",
          }),
        );
        return;
      }
      for (const grantId of reset.grantIds) {
        await provider.AccessToken.revokeByGrantId(grantId);
      }
      tries.forget(email);
      await signInAs(request, response, reset.accountId);
      return;
    }

    // POST sign-up
    const nickname = form.get("nickname") ?? "";
    const result = await createAccount(db, {
      email,
      nickname,
      password,
      confirmPassword,
    });
    if (result.ok) {
      await signInAs(request, response, result.account.id);
    } else {
      sendPage(
        response,
        400,
        signUpPage({ uid, email, nickname, problems: result.problems }),
      );
    }
  };
}

function sendPage(
  response: ServerResponse,
  status: number,
  html: string,
): void {
  response.writeHead(status, PAGE_HEADERS);
  response.end(html);
}

/** Reads a submitted form, refusing anything over MAX_FORM_BYTES. */
async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_FORM_BYTES) throw new FormTooLarge();
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}
