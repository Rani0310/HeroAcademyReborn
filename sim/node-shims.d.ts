// Just enough ambient typing for `tsc --noEmit` to check the sim without
// pulling in @types/node / @types/jsdom (the rules package keeps the same
// zero-dependency stance - see rules/src/test/node-test-shims.d.ts). The
// code itself runs on Node's built-in TypeScript stripping; this file is
// only for the editor / typecheck pass.

interface ImportMeta {
  url: string;
}

declare const console: {
  log(...args: unknown[]): void;
  error(...args: unknown[]): void;
  warn(...args: unknown[]): void;
};

declare const process: {
  argv: string[];
  exit(code?: number): never;
};

// DOM types used through jsdom's parser.
type Document = {
  documentElement: Element;
  querySelector(s: string): Element | null;
};
interface Element {
  tagName: string;
  textContent: string | null;
  children: Element[];
  getAttribute(name: string): string | null;
  querySelector(s: string): Element | null;
}
declare const URL: {
  new (input: string, base?: string): { href: string };
};

declare module "node:fs/promises" {
  export function readFile(path: string, encoding: string): Promise<string>;
  export function readdir(path: string): Promise<string[]>;
}
declare module "node:path" {
  export function join(...parts: string[]): string;
  export function basename(path: string, ext?: string): string;
}
declare module "node:url" {
  export function fileURLToPath(url: string | { href: string }): string;
}
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    window: {
      DOMParser: {
        new (): {
          parseFromString(text: string, type: string): Document;
        };
      };
    };
  }
}
