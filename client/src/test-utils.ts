// Shared helpers for the client test suite. Excluded from coverage (see
// package.json's test:coverage script) - it's test scaffolding, not shipped
// code.

type FetchReply =
  | string
  | { body?: string; status?: number; ok?: boolean; contentType?: string };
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
      status = 200,
      ok = status >= 200 && status < 300,
    } = typeof reply === "string" ? { body: reply } : reply;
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

/** Parses an XML string into a Document the way xml-utils.fetchXML would. */
export function xmlDoc(xml: string): Document {
  return new DOMParser().parseFromString(xml, "application/xml");
}

/** Resets document.body to `html` (default empty) between tests. */
export function setBody(html = ""): void {
  document.body.innerHTML = html;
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
