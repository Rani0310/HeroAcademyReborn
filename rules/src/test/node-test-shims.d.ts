// Minimal ambient types for Node's built-in test runner and strict assert,
// so this package can have a test suite without pulling in @types/node
// (nothing else here needs it). Covers only the surface the tests call -
// widen it if a test needs more.

declare module "node:test" {
  type TestFn = () => void | Promise<void>;
  export function test(name: string, fn: TestFn): void;
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: TestFn): void;
}

declare module "node:assert/strict" {
  export function equal(
    actual: unknown,
    expected: unknown,
    message?: string,
  ): void;
  export function notEqual(
    actual: unknown,
    expected: unknown,
    message?: string,
  ): void;
  export function deepEqual(
    actual: unknown,
    expected: unknown,
    message?: string,
  ): void;
  export function ok(value: unknown, message?: string): void;
  /** `error` a RegExp checks the thrown message; a string is just the assertion's own message, as in Node. */
  export function throws(
    fn: () => unknown,
    error?: RegExp | string,
    message?: string,
  ): void;
}
