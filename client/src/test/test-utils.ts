// Shared helpers for the client test suite. Excluded from coverage (see
// package.json's test:coverage script) - it's test scaffolding, not shipped
// code.

type FetchReply =
  | string
  | {
      body?: string;
      /** Raw bytes for `response.arrayBuffer()`, for the non-UTF-8 files
       * (Localizable.strings is UTF-16LE - see strings.ts). Defaults to
       * `body` encoded as UTF-8. */
      bytes?: Uint8Array;
      status?: number;
      ok?: boolean;
      contentType?: string;
    };
type FetchRoutes =
  Record<string, FetchReply> | ((url: string) => FetchReply | undefined);

const realFetch = globalThis.fetch;

/**
 * Replaces `globalThis.fetch` with a stub driven by `routes` (a url->reply
 * map, or a function). Unmatched urls reject, mirroring a network error.
 * Returns a restore function; call it in an afterEach.
 */
export function mockFetch(routes: FetchRoutes): () => void {
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    const reply = typeof routes === "function" ? routes(url) : routes[url];
    if (reply === undefined) throw new Error(`mockFetch: no route for ${url}`);
    const {
      body = "",
      bytes,
      status = 200,
      ok = status >= 200 && status < 300,
    } = typeof reply === "string" ? { body: reply, bytes: undefined } : reply;
    return {
      ok,
      status,
      statusText: STATUS_TEXT[status] ?? "",
      async text() {
        return body;
      },
      async json() {
        return JSON.parse(body);
      },
      async arrayBuffer() {
        return (bytes ?? new TextEncoder().encode(body)).buffer;
      },
    } as Response;
  }) as typeof fetch;

  return () => {
    globalThis.fetch = realFetch;
  };
}

const STATUS_TEXT: Record<number, string> = {
  200: "OK",
  404: "Not Found",
  500: "Internal Server Error",
};

/** Encodes `text` the way the game's .strings files are stored: UTF-16LE, BOM first. */
export function utf16leBytes(text: string): Uint8Array {
  const withBom = `\ufeff${text}`;
  const bytes = new Uint8Array(withBom.length * 2);
  for (let i = 0; i < withBom.length; i++) {
    const code = withBom.charCodeAt(i);
    bytes[i * 2] = code & 0xff;
    bytes[i * 2 + 1] = code >> 8;
  }
  return bytes;
}

/** Parses an XML string into a Document the way xml-utils.fetchXML would. */
export function xmlDoc(xml: string): Document {
  return new DOMParser().parseFromString(xml, "application/xml");
}

/**
 * Replaces `globalThis.Image` so `new Image()` + `img.src = url` resolves
 * synchronously-ish: `loadable` urls fire `onload` (with the given natural
 * size), everything else fires `onerror`. jsdom does not fetch image
 * resources, so the real Image never fires either callback in tests.
 * Returns a restore function.
 */
export function mockImages(
  loadable:
    | Record<string, { w: number; h: number }>
    | ((url: string) => { w: number; h: number } | undefined),
): () => void {
  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 0;
    naturalHeight = 0;
    // A loaded <img>'s width/height are its natural size too, and drawing
    // code reads those (puppet-loader.ts's poseAt, player-colors.ts's
    // tintedMask).
    width = 0;
    height = 0;
    /** Whether decode() has finished - see puppet-loader.ts's loadImage. */
    decoded = false;
    #src = "";
    decode(): Promise<void> {
      return Promise.resolve().then(() => {
        this.decoded = true;
      });
    }
    get src() {
      return this.#src;
    }
    set src(url: string) {
      this.#src = url;
      const hit =
        typeof loadable === "function" ? loadable(url) : loadable[url];
      queueMicrotask(() => {
        if (hit) {
          this.naturalWidth = this.width = hit.w;
          this.naturalHeight = this.height = hit.h;
          this.onload?.();
        } else {
          this.onerror?.();
        }
      });
    }
  }
  const prev = Object.getOwnPropertyDescriptor(globalThis, "Image");
  Object.defineProperty(globalThis, "Image", {
    configurable: true,
    writable: true,
    value: FakeImage as unknown as typeof Image,
  });
  return () => {
    if (prev) Object.defineProperty(globalThis, "Image", prev);
    else delete (globalThis as { Image?: unknown }).Image;
  };
}

/** Resets document.body to `html` (default empty) between tests. */
export function setBody(html = ""): void {
  document.body.innerHTML = html;
}

/**
 * Sets `location.search` without navigating (jsdom won't follow navigation).
 * Pass "" to clear it. Restores automatically? No - call setSearch("") in an
 * afterEach if a later test depends on a clean URL.
 */
export function setSearch(query: string): void {
  const q = query && !query.startsWith("?") ? `?${query}` : query;
  window.history.replaceState(null, "", `${location.pathname}${q}`);
}

/** Clears localStorage; safe to call even if a prior test stubbed it. */
export function clearStorage(): void {
  try {
    localStorage.clear();
  } catch {
    // a test may have replaced localStorage with a throwing stub
  }
}

/**
 * Swaps `globalThis.localStorage` for one whose every access throws, the way
 * Safari private browsing / blocked-storage settings do. jsdom's real
 * localStorage is a proxy whose methods can't be reliably stubbed in place,
 * so the whole object is replaced. Returns a restore function.
 */
export function breakStorage(): () => void {
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const thrower = new Proxy(
    {},
    {
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    },
  );
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: thrower,
  });
  return () => {
    if (real) Object.defineProperty(globalThis, "localStorage", real);
  };
}
