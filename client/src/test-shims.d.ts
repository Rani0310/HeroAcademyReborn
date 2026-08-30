// Ambient types for Node's built-in test runner, strict assert, and jsdom -
// same reasoning as rules/src/node-test-shims.d.ts: the client already has
// no @types/node, and its tests only touch a small slice of these APIs.
// Widen the declarations here as tests start needing more.

declare module "node:test" {
  type TestFn = () => void | Promise<void>;
  type Hook = (fn: TestFn) => void;

  export function test(name: string, fn: TestFn): void;
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: TestFn): void;
  export const beforeEach: Hook;
  export const afterEach: Hook;
  export const before: Hook;
  export const after: Hook;

  interface MockFnController {
    mock: {
      calls: Array<{ arguments: unknown[]; result: unknown }>;
      callCount(): number;
      resetCalls(): void;
    };
  }
  type Mocked<F> = F & MockFnController;

  interface ModuleMock {
    restore(): void;
  }
  interface MockModuleOptions {
    namedExports?: Record<string, unknown>;
    defaultExport?: unknown;
    cache?: boolean;
  }

  export const mock: {
    fn<F extends (...args: never[]) => unknown>(impl?: F): Mocked<F>;
    method(
      object: object,
      methodName: string,
      impl?: (...args: never[]) => unknown,
    ): void;
    module(specifier: string, options?: MockModuleOptions): ModuleMock;
    reset(): void;
    restoreAll(): void;
  };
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
  export function notDeepEqual(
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
  export function rejects(
    fn: (() => Promise<unknown>) | Promise<unknown>,
    expected?: unknown,
    message?: string,
  ): Promise<void>;
  export function match(value: string, regexp: RegExp, message?: string): void;
}

declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string, options?: Record<string, unknown>);
    window: Window & typeof globalThis & { close(): void };
  }
}
