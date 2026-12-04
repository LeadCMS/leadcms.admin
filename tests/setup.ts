import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { restoreApi, takeUnmockedCalls } from "./mock-api";

// jsdom lacks these; some deps (react-router, marked, msal) expect them.
Object.assign(globalThis, { TextEncoder, TextDecoder });

// jsdom has no layout engine: polyfill the browser APIs MUI / dnd-kit / recharts / data-grid
// call.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
(globalThis as any).ResizeObserver ??= NoopObserver;
(globalThis as any).IntersectionObserver ??= NoopObserver;
window.scrollTo = (() => undefined) as typeof window.scrollTo;
Element.prototype.scrollIntoView ??= () => undefined;
URL.createObjectURL ??= () => "blob:test";
URL.revokeObjectURL ??= () => undefined;

// react@18.3.0 is pinned and lacks React.act, so RTL 16 falls back to react-dom/test-utils and
// warns. jsdom has no layout, so MUI Popper's anchorEl check (getBoundingClientRect is all
// zeros) warns too.
const NOISE = [
  "ReactDOMTestUtils.act",
  "MUI: The `anchorEl` prop provided to the component is invalid",
];
for (const level of ["error", "warn"] as const) {
  const orig = console[level];
  console[level] = (...args: unknown[]) => {
    const text = args.map(String).join(" ");
    if (NOISE.some((n) => text.includes(n))) return;
    orig(...args);
  };
}

// Isolate tests: real fetch back, no leaked auth token, no leftover spies.
// Then fail the test if it made API calls that no route mocked (opt out: allowUnmocked).
afterEach(() => {
  const unmocked = takeUnmockedCalls();
  restoreApi();
  localStorage.clear();
  jest.restoreAllMocks();
  if (unmocked.length) throw new Error("Unmocked API calls:\n" + unmocked.join("\n"));
});
