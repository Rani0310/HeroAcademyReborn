import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ART, ART_PATH } from "../art.js";
import {
  codePage,
  escapeHtml,
  forgotPage,
  messagePage,
  newPasswordPage,
  PAGE_HEADERS,
  signInPage,
  signUpPage,
} from "../pages.js";

const NASTY = `"><script>alert('x')</script>&`;
const ESCAPED =
  "&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;&amp;";

describe("escapeHtml", () => {
  it("escapes everything that could end text or an attribute", () => {
    assert.equal(escapeHtml(NASTY), ESCAPED);
    assert.equal(escapeHtml("plain text 123"), "plain text 123");
  });
});

describe("the pages", () => {
  const pages = [
    signInPage({ uid: "u1", email: "" }),
    signUpPage({ uid: "u1", email: "", nickname: "" }),
    forgotPage({ uid: "u1", email: "" }),
    codePage({ uid: "u1", email: "" }),
    newPasswordPage({ uid: "u1", email: "" }),
    messagePage("Title", "Message"),
  ];

  it("are complete HTML documents, sized for phones", () => {
    for (const html of pages) {
      assert.match(html, /^<!doctype html>/);
      assert.match(
        html,
        /<meta name="viewport" content="width=device-width, initial-scale=1">/,
      );
    }
  });

  it("have no script at all", () => {
    for (const html of pages) assert.doesNotMatch(html, /<script/i);
  });

  it("are sent uncached, unframeable, and unable to load anything but their styles and this server's art", () => {
    assert.deepEqual(PAGE_HEADERS, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    });
  });

  it("use the game's art, all of it, and only art this server serves", () => {
    for (const html of pages) {
      const used = [...html.matchAll(/url\("([^"]+)"\)/g)].map(
        ([, address]) => address,
      );
      assert.deepEqual(
        [...new Set(used)].sort(),
        Object.keys(ART)
          .map((name) => `${ART_PATH}${name}`)
          .sort(),
      );
    }
  });

  it("keep the background and header still, the form scrolling behind the header", () => {
    for (const html of pages) {
      assert.match(html, /body \{ margin: 0; height: 100%; overflow: hidden;/);
      // The bar over the form, which fills the height between the rails'
      // inner edges and scrolls behind the bar, starting clear of it.
      assert.match(
        html,
        /header \{ position: fixed; z-index: 3; top: 0; left: 0; right: 0; height: 98px;\n    background: url\("\/art\/HeaderBar-hd\.png"\) center top \/ 1024px 98px no-repeat; \}/,
      );
      assert.match(
        html,
        /\.scroll \{ position: fixed; z-index: 1; inset: 0 max\(32px, 50% - 480px\); overflow-y: auto;\n    padding-top: 98px; box-sizing: border-box;/,
      );
      assert.match(
        html,
        /<\/header>\n<div class="scroll">\n<main>[\s\S]*<\/main>\n<\/div>\n<\/body>/,
      );
    }
  });

  it("frame the form with the original's side rails, as the phones draw them, at the edges of the game's 1024 (or a narrower window's), under the header", () => {
    for (const html of pages) {
      // 32 wide from y 74, over the form and under the bar, showing the
      // inner 32 of the 64-pixel art at its own size.
      assert.match(
        html,
        /body::before, body::after \{ content: ""; position: fixed; z-index: 2; top: 74px;\n    width: 32px; height: 694px;\n    background: url\("\/art\/HeaderSiderBar-hd\.png"\) right top \/ 64px 694px no-repeat; \}/,
      );
      assert.match(html, /body::before \{ left: max\(0px, 50% - 512px\); \}/);
      assert.match(
        html,
        /body::after \{ right: max\(0px, 50% - 512px\); transform: scaleX\(-1\); \}/,
      );
    }
  });

  it("letter everything in the game's fonts: Blambot Heavy for headings and buttons, Blambot Light at 36 for the rest", () => {
    for (const html of pages) {
      const fonts = [...html.matchAll(/font: ([^;]+);/g)].map(
        ([, font]) => font,
      );
      assert.deepEqual(fonts, [
        '36px/1 "Blambot Light", sans-serif',
        '38px "Blambot Heavy", sans-serif',
        '36px "Blambot Light", sans-serif',
        '32px "Blambot Heavy", sans-serif',
        "inherit",
      ]);
      assert.doesNotMatch(html, /Helvetica|Arial/);
    }
  });

  it("put a short heading on the header bar's plate, and the full title in the browser's", () => {
    const signIn = signInPage({ uid: "u", email: "" });
    assert.match(signIn, /<title>Sign in to Hero Academy<\/title>/);
    assert.match(signIn, /<header><h1>Sign In<\/h1><\/header>/);
    const signUp = signUpPage({ uid: "u", email: "", nickname: "" });
    assert.match(signUp, /<title>Create your Hero Academy account<\/title>/);
    assert.match(signUp, /<header><h1>Create Account<\/h1><\/header>/);
  });
});

describe("signInPage", () => {
  const html = signInPage({ uid: "abc_123", email: "ada@example.com" });

  it("posts the email and password to this sign-in's address", () => {
    assert.match(
      html,
      /<form method="post" action="\/interaction\/abc_123\/sign-in">/,
    );
    assert.match(
      html,
      /<input id="email" name="email" type="email" autocomplete="username" required value="ada@example.com">/,
    );
    assert.match(
      html,
      /<input id="password" name="password" type="password" autocomplete="current-password" required>/,
    );
  });

  it("links to resetting a forgotten password", () => {
    assert.match(
      html,
      /<a href="\/interaction\/abc_123\/forgot">Forgot your password\?<\/a>/,
    );
  });

  it("links to signing up, and offers to cancel", () => {
    assert.match(
      html,
      /<a href="\/interaction\/abc_123\/sign-up">Create an account<\/a>/,
    );
    assert.match(
      html,
      /<form class="cancel" method="post" action="\/interaction\/abc_123\/cancel">/,
    );
  });

  it("shows a problem only when there is one", () => {
    assert.doesNotMatch(html, /class="problem"/);
    const withProblem = signInPage({ uid: "u", email: "", problem: "Nope." });
    assert.match(withProblem, /<p class="problem">Nope\.<\/p>/);
  });

  it("escapes everything it's given", () => {
    const nasty = signInPage({ uid: NASTY, email: NASTY, problem: NASTY });
    assert.doesNotMatch(nasty, /<script/);
    assert.equal(nasty.split(ESCAPED).length - 1, 6);
  });
});

describe("signUpPage", () => {
  it("asks for an email, a nickname and a new password, typed twice", () => {
    const html = signUpPage({
      uid: "abc",
      email: "ada@example.com",
      nickname: "Ada_99",
    });
    assert.match(
      html,
      /<form method="post" action="\/interaction\/abc\/sign-up">/,
    );
    assert.match(
      html,
      /name="email" type="email" autocomplete="username" required value="ada@example.com"/,
    );
    assert.match(
      html,
      /name="nickname" autocomplete="nickname" required maxlength="16" value="Ada_99"/,
    );
    assert.match(
      html,
      /name="password" type="password" autocomplete="new-password" required minlength="8">/,
    );
    assert.match(
      html,
      /<label for="confirm-password">Confirm password<\/label>\n<input id="confirm-password" name="confirm-password" type="password" autocomplete="new-password" required minlength="8">/,
    );
    assert.ok(
      html.indexOf('name="password"') < html.indexOf('name="confirm-password"'),
      "confirmed below the password",
    );
    assert.match(html, /at least 8 characters/);
    assert.match(html, /<a href="\/interaction\/abc\/sign-in">Sign in<\/a>/);
    assert.match(html, /action="\/interaction\/abc\/cancel"/);
    assert.doesNotMatch(html, /class="problem"/);
  });

  it("shows each problem under its own field", () => {
    const html = signUpPage({
      uid: "u",
      email: "",
      nickname: "",
      problems: {
        email: "E!",
        nickname: "N!",
        password: "P!",
        confirmPassword: "C!",
      },
    });
    const order = [
      'name="email"',
      "E!",
      'name="nickname"',
      "N!",
      'name="password"',
      "P!",
      'name="confirm-password"',
      "C!",
    ].map((text) => html.indexOf(text));
    assert.ok(order.every((at) => at >= 0));
    assert.deepEqual(
      order,
      [...order].sort((a, b) => a - b),
    );
  });

  it("escapes everything it's given", () => {
    const html = signUpPage({
      uid: NASTY,
      email: NASTY,
      nickname: NASTY,
      problems: {
        email: NASTY,
        nickname: NASTY,
        password: NASTY,
        confirmPassword: NASTY,
      },
    });
    assert.doesNotMatch(html, /<script/);
  });
});

describe("forgotPage", () => {
  it("asks for the email, at this sign-in's address", () => {
    const html = forgotPage({ uid: "abc", email: "ada@example.com" });
    assert.match(
      html,
      /<form method="post" action="\/interaction\/abc\/forgot">/,
    );
    assert.match(
      html,
      /name="email" type="email" autocomplete="username" required value="ada@example.com"/,
    );
    assert.match(html, /<a href="\/interaction\/abc\/sign-in">/);
    assert.match(html, /action="\/interaction\/abc\/cancel"/);
    assert.doesNotMatch(html, /class="problem"/);
  });

  it("shows a problem, and escapes everything it's given", () => {
    const html = forgotPage({ uid: NASTY, email: NASTY, problem: NASTY });
    assert.ok(html.includes(`<p class="problem">${ESCAPED}</p>`));
    assert.doesNotMatch(html, /<script/);
  });
});

describe("codePage", () => {
  const html = codePage({ uid: "abc", email: "ada@example.com" });

  it("asks for the code alone, for the email it went to", () => {
    assert.match(
      html,
      /<form method="post" action="\/interaction\/abc\/code">/,
    );
    assert.match(
      html,
      /<input name="email" type="hidden" value="ada@example.com">/,
    );
    assert.match(
      html,
      /name="code" inputmode="numeric" autocomplete="one-time-code" required>/,
    );
    assert.doesNotMatch(html, /type="password"/);
    assert.match(html, /<a href="\/interaction\/abc\/forgot">/);
    assert.match(html, /action="\/interaction\/abc\/cancel"/);
    assert.doesNotMatch(html, /class="problem"/);
  });

  it("says where the code went without saying there's an account, and to look in spam", () => {
    assert.match(html, /If ada@example\.com has an account, we've emailed it/);
    assert.match(
      html,
      /6-digit code\. Can't see it\? Check your spam folder\./,
    );
    assert.match(html, /Codes work for 15 minutes\. You can have 5 a day\./);
  });

  it("shows a problem, and escapes everything it's given", () => {
    const nasty = codePage({ uid: NASTY, email: NASTY, problem: NASTY });
    assert.ok(nasty.includes(`<p class="problem">${ESCAPED}</p>`));
    assert.doesNotMatch(nasty, /<script/);
  });
});

describe("newPasswordPage", () => {
  it("asks for a new password typed twice", () => {
    const html = newPasswordPage({ uid: "abc", email: "ada@example.com" });
    assert.match(
      html,
      /<form method="post" action="\/interaction\/abc\/reset">/,
    );
    assert.match(
      html,
      /<input name="email" type="hidden" autocomplete="username" value="ada@example.com">/,
    );
    for (const name of ["password", "confirm-password"]) {
      assert.ok(
        html.includes(
          `name="${name}" type="password" autocomplete="new-password" required minlength="8">`,
        ),
        name,
      );
    }
    assert.match(html, /<a href="\/interaction\/abc\/sign-in">/);
    assert.match(html, /action="\/interaction\/abc\/cancel"/);
    assert.doesNotMatch(html, /class="problem"/);
  });

  it("shows each problem under its own field, escaping everything it's given", () => {
    const html = newPasswordPage({
      uid: NASTY,
      email: NASTY,
      problems: { password: "P!", confirmPassword: "C!" },
    });
    const order = [
      'name="password"',
      "P!",
      'name="confirm-password"',
      "C!",
    ].map((text) => html.indexOf(text));
    assert.ok(order.every((at) => at >= 0));
    assert.deepEqual(
      order,
      [...order].sort((a, b) => a - b),
    );
    assert.doesNotMatch(html, /<script/);
  });
});

describe("messagePage", () => {
  it("shows its title and message, escaped", () => {
    const html = messagePage("Oops & <b>", NASTY);
    assert.match(html, /<title>Oops &amp; &lt;b&gt;<\/title>/);
    assert.match(html, /<h1>Oops &amp; &lt;b&gt;<\/h1>/);
    assert.ok(html.includes(`<p>${ESCAPED}</p>`));
  });
});
