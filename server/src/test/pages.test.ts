import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  messagePage,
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

  it("are sent uncached, unframeable, and unable to load anything but their own styles", () => {
    assert.deepEqual(PAGE_HEADERS, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      "x-frame-options": "DENY",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    });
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
    assert.equal(nasty.split(ESCAPED).length - 1, 5);
  });
});

describe("signUpPage", () => {
  it("asks for an email, a nickname and a new password", () => {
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
    assert.match(html, /at least 8 characters/);
    assert.match(html, /<a href="\/interaction\/abc">Sign in<\/a>/);
    assert.match(html, /action="\/interaction\/abc\/cancel"/);
    assert.doesNotMatch(html, /class="problem"/);
  });

  it("shows each problem under its own field", () => {
    const html = signUpPage({
      uid: "u",
      email: "",
      nickname: "",
      problems: { email: "E!", nickname: "N!", password: "P!" },
    });
    const order = [
      'name="email"',
      "E!",
      'name="nickname"',
      "N!",
      'name="password"',
      "P!",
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
      problems: { email: NASTY, nickname: NASTY, password: NASTY },
    });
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
