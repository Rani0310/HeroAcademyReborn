import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAX_TRIES, TRY_WINDOW_MS, TryLimit } from "../try-limit.js";

describe("TryLimit", () => {
  /** A limit on a clock the test moves. */
  function limited() {
    const clock = { now: 1_000 };
    return { clock, limit: new TryLimit(() => clock.now) };
  }
  const takeAll = (limit: TryLimit, email: string) => {
    for (let n = 0; n < MAX_TRIES; n++) assert.equal(limit.take(email), true);
  };

  it(`allows ${MAX_TRIES} tries at an email, however it's typed, and no more`, () => {
    const { limit } = limited();
    takeAll(limit, "ada@example.com");
    assert.equal(limit.take("ada@example.com"), false);
    assert.equal(limit.take(" ADA@Example.com "), false);
    assert.equal(limit.take("grace@example.com"), true);
  });

  it("allows more once the time since the first is up, however many were refused meanwhile", () => {
    const { clock, limit } = limited();
    takeAll(limit, "ada@example.com");
    clock.now += TRY_WINDOW_MS - 1;
    assert.equal(limit.take("ada@example.com"), false);
    clock.now += 1;
    takeAll(limit, "ada@example.com");
    assert.equal(limit.take("ada@example.com"), false);
  });

  it("starts an email afresh when told to forget it", () => {
    const { limit } = limited();
    takeAll(limit, "ada@example.com");
    limit.forget("Ada@example.com ");
    takeAll(limit, "ada@example.com");
  });

  it("holds on to no email past its time, and to the rest", () => {
    const { clock, limit } = limited();
    limit.take("a@example.com");
    limit.take("b@example.com");
    clock.now += TRY_WINDOW_MS / 2;
    limit.take("c@example.com");
    assert.equal(limit.size, 3);
    clock.now += TRY_WINDOW_MS / 2;
    limit.take("d@example.com");
    assert.equal(limit.size, 2);
  });

  it("goes by the real clock unless told otherwise", () => {
    assert.equal(new TryLimit().take("ada@example.com"), true);
  });
});
