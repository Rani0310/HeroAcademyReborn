// The sign-in server's own pages: sign in, sign up, reset a password, and
// a page for when something goes wrong. Plain HTML forms with no script. Anything a player
// or a request supplied goes through escapeHtml before it's written in.
import type { PasswordProblems, SignUpProblems } from "./accounts.js";
import { MIN_PASSWORD_LENGTH } from "./accounts.js";
import { ART, ART_PATH } from "./art.js";
import {
  CODE_DIGITS,
  CODE_LIFETIME_MINUTES,
  MAX_CODES_A_DAY,
} from "./password-resets.js";

/**
 * Sent with every page. Nothing is cached (a page can hold an email), no
 * other site can frame it (so a fake page can't trick a player into
 * clicking through it), and nothing loads but its own inline styles and
 * the game art and font this server serves (art.ts). No script at all.
 */
export const PAGE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'",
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

/** The address of one of the game's art files (art.ts). */
const art = (name: keyof typeof ART) => `${ART_PATH}${name}`;

// The look of the original's account screens (UserLoginGetEmailViewController
// and the rest): the menus' background, a header bar, the side rails, a
// white email field, the welcome page's account button art
// (WelcomePage_AccountButton), and the original's cursor. The header bar is
// the challenge menu's (HeaderBar-hd.png), not NavBar's Header-hd.png that
// the original's account screens have: that one's shadow is cut away at its
// ends for the iPad's wider rails, and doesn't meet these thin ones. Its sizes are taken at 1 unit = 1 pixel, the form column being
// 408 units. The -hd art is drawn at its own pixel size, never scaled to
// the window (the background 1024x768, the bar 1024x98), centred so a
// narrow window crops its edges; below the art is the game's flat surround.
//
// The side rails are addSideRails's: HeaderSiderBar-hd.png down each edge
// of the 1024x768 the background and bar are drawn in, from y 74, under
// the header bar's shadow. A window narrower than that has them at its own edges instead, framing
// what it shows of it. As on the phones, each is 16 points (32 here) wide,
// showing the inner 32 of the 64-pixel art at its own size (content mode
// Right, clipped); the right one is mirrored. The form scrolls between
// them.
//
// As on the challenge menu, the background and header stay where they are
// and only the form scrolls (.scroll), so a form taller than the window
// never runs off the art. The header sits over the form, not above it: the
// bar art is opaque down to y 75, then a drop shadow fading out by y 98, so
// the form scrolls behind it and dims into the shadow rather than being cut
// off at a hard edge. The scrolling area fills the window, its top padding
// keeping the form clear of the bar at rest.
//
// The lettering is the game's: the heading and buttons in Blambot Heavy,
// and everything else in Blambot Light at 18 points (36 here), the font
// the original's account screens give their text and their email field
// (-[UserLoginGetEmailViewController viewDidLoad]'s fontForHeightWithName:
// BlambotFXProLightBB height:18 autoScale:YES, doubled on the iPad).
const STYLE = `
  @font-face { font-family: "Blambot Heavy";
    src: url("${art("BlambotFXProHeavyLowerCapsBB.ttf")}") format("truetype"); }
  @font-face { font-family: "Blambot Light";
    src: url("${art("BlambotFXProLightBB.ttf")}") format("truetype"); }
  html { height: 100%; cursor: url("${art("Cursor.png")}") 0 0, auto; }
  *, *::before, *::after { cursor: inherit; }
  body { margin: 0; height: 100%; overflow: hidden; color: #fff;
    background: url("${art("UIBackground-hd.jpg")}") center top / 1024px 768px no-repeat,
      rgb(70, 69, 63);
    font: 36px/1 "Blambot Light", sans-serif;
    text-shadow: 0 -1px 0 rgba(0, 0, 0, 0.45); }
  header { position: fixed; z-index: 3; top: 0; left: 0; right: 0; height: 98px;
    background: url("${art("HeaderBar-hd.png")}") center top / 1024px 98px no-repeat; }
  body::before, body::after { content: ""; position: fixed; z-index: 2; top: 74px;
    width: 32px; height: 694px;
    background: url("${art("HeaderSiderBar-hd.png")}") right top / 64px 694px no-repeat; }
  body::before { left: max(0px, 50% - 512px); }
  body::after { right: max(0px, 50% - 512px); transform: scaleX(-1); }
  .scroll { position: fixed; z-index: 1; inset: 0 max(32px, 50% - 480px); overflow-y: auto;
    padding-top: 98px; box-sizing: border-box; scrollbar-width: thin;
    scrollbar-color: rgba(0, 0, 0, 0.35) transparent; }
  h1 { width: min(824px, 100%); height: 66px; margin: 0 auto;
    display: flex; align-items: center; justify-content: center;
    font: 38px "Blambot Heavy", sans-serif; letter-spacing: 0.03em;
    color: #333; text-shadow: none; white-space: nowrap; }
  main { width: min(408px, 100% - 32px); margin: 12px auto 32px; }
  label { display: block; margin: 20px 0 8px; }
  input { display: block; box-sizing: border-box; width: 100%; height: 72px; padding: 0 12px;
    border: 1px solid #d3d3d3; border-radius: 14px; outline: none; appearance: none;
    background: #fff; color: #111; font: 36px "Blambot Light", sans-serif;
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.38); }
  input:focus { border-color: #7d9eae;
    box-shadow: 0 0 0 2px rgba(126, 174, 202, 0.45), 0 1px 2px rgba(0, 0, 0, 0.38); }
  form:not(.cancel) button { display: block; width: 100%; max-width: 382px; aspect-ratio: 382 / 80;
    margin: 34px auto 0; padding: 0; border: none; outline: none; appearance: none;
    background: url("${art("WelcomePage_AccountButton-Up.png")}") 0 0 / 100% 100% no-repeat;
    color: #f5f7f8; font: 32px "Blambot Heavy", sans-serif; letter-spacing: 0.015em;
    text-shadow: 0 2px 0 #344651, 0 3px 3px rgba(0, 0, 0, 0.5); }
  form:not(.cancel) button:active {
    background-image: url("${art("WelcomePage_AccountButton-Dn.png")}"); }
  form.cancel { text-align: center; }
  form.cancel button { padding: 0; border: none; background: none; color: #fff;
    font: inherit; text-shadow: inherit; text-decoration: underline; }
  p { text-align: center; overflow-wrap: anywhere; }
  .problem { margin: 8px 0 0; color: #ffc4b0; text-align: left; }
  a { color: #fff; }
`;

/**
 * A whole page: `title` in the browser's title bar, and `heading` (short
 * enough for the header's plate) on the page.
 */
function page(title: string, heading: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<header><h1>${escapeHtml(heading)}</h1></header>
<div class="scroll">
<main>
${body}
</main>
</div>
</body>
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
    "Sign In",
    `<form method="post" action="/interaction/${uid}/sign-in">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${escapeHtml(options.email)}">
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
${problem(options.problem)}
<button type="submit">Sign in</button>
</form>
<p><a href="/interaction/${uid}/forgot">Forgot your password?</a></p>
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
    "Create Account",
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
<label for="confirm-password">Confirm password</label>
<input id="confirm-password" name="confirm-password" type="password" autocomplete="new-password" required minlength="${MIN_PASSWORD_LENGTH}">
${problem(problems.confirmPassword)}
<button type="submit">Create account</button>
</form>
<p>Already have an account? <a href="/interaction/${uid}/sign-in">Sign in</a></p>
${cancelForm(options.uid)}`,
  );
}

/** Asks for the email of the account whose password is forgotten. */
export function forgotPage(options: {
  uid: string;
  email: string;
  problem?: string;
}): string {
  const uid = escapeHtml(options.uid);
  return page(
    "Reset your Hero Academy password",
    "Reset Password",
    `<form method="post" action="/interaction/${uid}/forgot">
<p>We'll email you a code to reset your password with.</p>
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${escapeHtml(options.email)}">
${problem(options.problem)}
<button type="submit">Send code</button>
</form>
<p><a href="/interaction/${uid}/sign-in">Back to signing in</a></p>
${cancelForm(options.uid)}`,
  );
}

/** Asks for the code emailed. */
export function codePage(options: {
  uid: string;
  email: string;
  problem?: string;
}): string {
  const uid = escapeHtml(options.uid);
  const email = escapeHtml(options.email);
  return page(
    "Reset your Hero Academy password",
    "Enter Code",
    `<form method="post" action="/interaction/${uid}/code">
<p>If ${email} has an account, we've emailed it a ${CODE_DIGITS}-digit code. Can't see it? Check your spam folder.</p>
<input name="email" type="hidden" value="${email}">
<label for="code">Code</label>
<input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" required>
${problem(options.problem)}
<button type="submit">Continue</button>
</form>
<p><a href="/interaction/${uid}/forgot">Send another code</a></p>
<p>Codes work for ${CODE_LIFETIME_MINUTES} minutes. You can have ${MAX_CODES_A_DAY} a day.</p>
${cancelForm(options.uid)}`,
  );
}

/** Asks for a new password, once the code's been got right. */
export function newPasswordPage(options: {
  uid: string;
  email: string;
  problems?: PasswordProblems;
}): string {
  const uid = escapeHtml(options.uid);
  const problems = options.problems ?? {};
  return page(
    "Reset your Hero Academy password",
    "New Password",
    `<form method="post" action="/interaction/${uid}/reset">
<input name="email" type="hidden" autocomplete="username" value="${escapeHtml(options.email)}">
<label for="password">New password (at least ${MIN_PASSWORD_LENGTH} characters)</label>
<input id="password" name="password" type="password" autocomplete="new-password" required minlength="${MIN_PASSWORD_LENGTH}">
${problem(problems.password)}
<label for="confirm-password">Confirm new password</label>
<input id="confirm-password" name="confirm-password" type="password" autocomplete="new-password" required minlength="${MIN_PASSWORD_LENGTH}">
${problem(problems.confirmPassword)}
<button type="submit">Reset password</button>
</form>
<p><a href="/interaction/${uid}/sign-in">Back to signing in</a></p>
${cancelForm(options.uid)}`,
  );
}

/** A page that only says something: when a sign-in has expired or failed. */
export function messagePage(title: string, message: string): string {
  return page(title, title, `<p>${escapeHtml(message)}</p>`);
}
