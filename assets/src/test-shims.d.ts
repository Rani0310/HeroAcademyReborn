// Ambient types for Node's built-in test runner, strict assert, and jsdom -
// same reasoning as rules/src/node-test-shims.d.ts: no @types/node, and the
// tests touch only a small slice of these APIs.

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
  export function throws(
    fn: () => unknown,
    expected?: unknown,
    message?: string,
  ): void;
}

declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string, options?: Record<string, unknown>);
    window: Window & typeof globalThis;
  }
}
