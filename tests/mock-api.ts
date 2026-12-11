/**
 * API mocking seam: the generated client (src/lib/network/swagger-client.ts) calls the global
 * `fetch` at request time, and RequestProvider's wrapper normalises errors on top. Mocking fetch
 * therefore keeps the real client, URL building, query-string and error normalisation under test.
 *
 *   const api = mockApi({ "GET /api/contacts/tags": ["a", "b"] });
 *   ... render ...
 *   expect(api.calls("GET", "/api/contacts/tags")).toHaveLength(1);
 *
 * Route value: a JSON body (answered with HTTP 200) or `reply(status, body, headers?)` for any
 * other status or for response headers (e.g. `reply(200, rows, { "x-total-count": "30" })`).
 * Keys are "METHOD /path" (query string ignored).
 * Unmatched requests get HTTP 599 and, unless `mockApi(routes, { allowUnmocked: true })` opts out,
 * are recorded so tests/setup.ts fails the test in afterEach: missing mocks are never silent.
 *
 * The original `fetch` is captured once and restored by `restoreApi()`, which tests/setup.ts calls
 * after every test, so mocks never chain and tests never see each other's calls.
 */
/** A route answered with an explicit HTTP status; build it with `reply(status, body, headers?)`. */
class StatusReply {
  constructor(
    readonly status: number,
    readonly body?: unknown,
    readonly headers: Record<string, string> = {}
  ) {}
}
export const reply = (status: number, body?: unknown, headers?: Record<string, string>) =>
  new StatusReply(status, body, headers);

/** Values are a JSON body (sent as HTTP 200) or `reply(status, body, headers?)`. */
export type ApiRoutes = Record<string, unknown>;
type ApiCall = { method: string; url: URL; init: RequestInit };

export interface MockApi {
  calls: (method?: string, path?: string) => ApiCall[];
}

const originalFetch = globalThis.fetch;

/** Puts the real `fetch` back. Called automatically after each test (see tests/setup.ts). */
export function restoreApi() {
  globalThis.fetch = originalFetch;
}

let unmocked: string[] = [];

/** Returns and clears the unmocked calls ("METHOD /path") recorded since the last take. */
export function takeUnmockedCalls(): string[] {
  const taken = unmocked;
  unmocked = [];
  return taken;
}

export function mockApi(
  routes: ApiRoutes = {},
  options: { allowUnmocked?: boolean } = {}
): MockApi {
  const log: ApiCall[] = [];

  const fn = jest.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const req = typeof Request !== "undefined" && input instanceof Request ? input : undefined;
    const url = new URL(req ? req.url : String(input), "http://localhost");
    const method = (init.method ?? req?.method ?? "GET").toUpperCase();
    log.push({ method, url, init });

    const key = `${method} ${url.pathname}`;
    const route = routes[key];
    if (route === undefined) {
      if (!options.allowUnmocked) unmocked.push(key);
      return jsonResponse(599, { title: `Unmocked API call: ${key}` });
    }
    return route instanceof StatusReply
      ? jsonResponse(route.status, route.body, route.headers)
      : jsonResponse(200, route);
  });

  globalThis.fetch = fn as unknown as typeof fetch;
  return {
    calls: (method, path) =>
      log.filter(
        (c) => (!method || c.method === method.toUpperCase()) && (!path || c.url.pathname === path)
      ),
  };
}

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  // Minimal Response: jsdom (jest 29) does not expose fetch/Response, the client only needs these.
  const text = body === undefined ? "" : JSON.stringify(body);
  const make = (): any => ({
    ok: status >= 200 && status < 300,
    status,
    statusText: String(status),
    headers: new Map([
      ["content-type", "application/json"],
      ...Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v] as [string, string]),
    ]) as any,
    json: async () => JSON.parse(text || "null"),
    text: async () => text,
    clone: () => make(),
  });
  return make();
}
