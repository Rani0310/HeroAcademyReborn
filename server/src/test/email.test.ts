import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { BREVO_URL, brevoSender, logEmail } from "../email.js";

const EMAIL = {
  to: "ada@example.com",
  subject: "Hello",
  text: "Hello Ada.\nBye.",
};
const SETTINGS = { apiKey: "key-1", from: "game@example.com" };

describe("brevoSender", () => {
  it("posts the email to Brevo, as plain text from the game's address", async () => {
    const calls: { url: unknown; init: RequestInit }[] = [];
    const send = brevoSender(SETTINGS, async (url, init) => {
      calls.push({ url, init: init! });
      return new Response('{"messageId":"<1@relay>"}', { status: 201 });
    });
    await send(EMAIL);
    assert.equal(calls.length, 1);
    const [{ url, init }] = calls;
    assert.equal(url, BREVO_URL);
    assert.equal(init.method, "POST");
    assert.deepEqual(init.headers, {
      "api-key": "key-1",
      "content-type": "application/json",
    });
    assert.deepEqual(JSON.parse(init.body as string), {
      sender: { name: "Hero Academy", email: "game@example.com" },
      to: [{ email: "ada@example.com" }],
      subject: "Hello",
      textContent: "Hello Ada.\nBye.",
    });
    assert.ok(init.signal, "gives up in the end");
  });

  it("fails with what Brevo said when it won't send it", async () => {
    const send = brevoSender(
      SETTINGS,
      async () =>
        new Response('{"code":"not_enough_credits"}', { status: 400 }),
    );
    await assert.rejects(
      send(EMAIL),
      new Error('Brevo answered 400: {"code":"not_enough_credits"}'),
    );
  });

  it("fails when Brevo can't be reached", async () => {
    const send = brevoSender(SETTINGS, () =>
      Promise.reject(new TypeError("fetch failed")),
    );
    await assert.rejects(send(EMAIL), /fetch failed/);
  });
});

describe("logEmail", () => {
  afterEach(() => mock.restoreAll());

  it("writes the email to the log", async () => {
    const log = mock.method(console, "log", () => {});
    await logEmail(EMAIL);
    assert.deepEqual(
      log.mock.calls.map((call) => call.arguments),
      [["Email to ada@example.com: Hello\nHello Ada.\nBye."]],
    );
  });
});
