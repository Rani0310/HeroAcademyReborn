// Ambient types for the few Node modules the challenge harness reads the
// game data off disk with - the client has no @types/node (see
// test/test-shims.d.ts, which declares node:test and node:assert/strict).
// Widen these as the harness starts needing more.

declare module "node:fs" {
  export function readFileSync(path: string): Uint8Array;
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): { isFile(): boolean };
  export function openSync(path: string, flags: "r"): number;
  export function readSync(
    fd: number,
    buffer: Uint8Array,
    offset: number,
    length: number,
    position: number,
  ): number;
  export function closeSync(fd: number): void;
}

declare module "node:child_process" {
  export function spawnSync(
    command: string,
    args: string[],
    options: { input?: string; encoding: "utf8" },
  ): {
    status: number | null;
    stdout: string;
    stderr: string;
    error?: Error;
  };
}

declare module "node:url" {
  export function fileURLToPath(url: URL | string): string;
}
