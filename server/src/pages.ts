// The sign-in server's own pages: sign in, sign up, and a page for when
// something goes wrong. Plain HTML forms with no script. Anything a player
// or a request supplied goes through escapeHtml before it's written in.
import type { SignUpProblems } from "./accounts.js";
import { MIN_PASSWORD_LENGTH } from "./accounts.js";

/**
 * Sent with every page. Nothing is cached (a page can hold an email), no
 * other site can frame it (so a fake page can't trick a player into
 * clicking through it), and nothing but its own inline styles may load.
 */
export const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** `text`, safe to put inside HTML or a quoted attribute. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

const STYLE = `
  body { margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #3b2e27; color: #f4ece4; font: 16px/1.4 system-ui, sans-serif; }
  main { width: min(360px, 100% - 32px); padding: 24px; border-radius: 12px; background: #5a463b; }
  h1 { margin: 0 0 16px; font-size: 22px; }
  label { display: block; margin: 12px 0 4px; }
  input { box-sizing: border-box; width: 100%; padding: 10px; border: 0; border-radius: 6px; font: inherit; }
  button { margin-top: 16px; width: 100%; padding: 10px; border: 0; border-radius: 6px;
    background: #6f97ad; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
  form.cancel button { background: transparent; color: #f4ece4; text-decoration: underline; }
  .problem { margin: 4px 0 0; color: #ffc4b0; }
  a { color: #bfe0f2; }
`;

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body><main>
<h1>${escapeHtml(title)}</h1>
${body}
</main></body>
</html>`;
}

function problem(text: string | undefined): string {
  return text ? `<p class="problem">${escapeHtml(text)}</p>` : "";
}

/** Gives up on signing in, sending the player back to the game. */
function cancelForm(uid: string): string {
  return `<form class="cancel" method="post" action="/interaction/${escapeHtml(uid)}/cancel">
<button type="submit">Cancel</button>
</form>`;
}

export function signInPage(options: {
  uid: string;
  email: string;
  problem?: string;
}): string {
  const uid = escapeHtml(options.uid);
  return page(
    "Sign in to Hero Academy",
    `<form method="post" action="/interaction/${uid}/sign-in">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${escapeHtml(options.email)}">
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
${problem(options.problem)}
<button type="submit">Sign in</button>
</form>
<p>New to Hero Academy? <a href="/interaction/${uid}/sign-up">Create an account</a></p>
${cancelForm(options.uid)}`,
  );
}

export function signUpPage(options: {
  uid: string;
  email: string;
  nickname: string;
  problems?: SignUpProblems;
}): string {
  const uid = escapeHtml(options.uid);
  const problems = options.problems ?? {};
  return page(
    "Create your Hero Academy account",
    `<form method="post" action="/interaction/${uid}/sign-up">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${escapeHtml(options.email)}">
${problem(problems.email)}
<label for="nickname">Nickname (other players see this)</label>
<input id="nickname" name="nickname" autocomplete="nickname" required maxlength="16" value="${escapeHtml(options.nickname)}">
${problem(problems.nickname)}
<label for="password">Password (at least ${MIN_PASSWORD_LENGTH} characters)</label>
<input id="password" name="password" type="password" autocomplete="new-password" required minlength="${MIN_PASSWORD_LENGTH}">
${problem(problems.password)}
<button type="submit">Create account</button>
</form>
<p>Already have an account? <a href="/interaction/${uid}">Sign in</a></p>
${cancelForm(options.uid)}`,
  );
}

/** A page that only says something: when a sign-in has expired or failed. */
export function messagePage(title: string, message: string): string {
  return page(title, `<p>${escapeHtml(message)}</p>`);
}
