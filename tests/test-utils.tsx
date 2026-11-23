import { ReactElement } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppProviders, ROUTER_FUTURE } from "@providers/app-providers";
import { mockApi, ApiRoutes, MockApi } from "./mock-api";

export interface RenderWithProvidersOptions extends Omit<RenderOptions, "wrapper"> {
  /**
   * Routes for the mocked API (see tests/mock-api.ts). Unmocked calls return HTTP 599 and fail the
   * test.
   */
  api?: ApiRoutes;
  /** Do not fail the test on unmocked API calls (they still get HTTP 599). Default false. */
  allowUnmocked?: boolean;
  /** Initial router entries. Default "/". */
  route?: string;
  /** Value stored under localStorage "token" so useAuthState() sees a logged-in user. */
  token?: string | null;
}

/**
 * Renders `ui` inside the app's real providers (the shared AppProviders used by src/app.tsx, minus
 * the pieces that need a browser-level auth/redirect flow: ConfigProvider/AuthProvider/UserProvider
 * gating and BrowserRouter -> MemoryRouter). RequestProvider is real, so
 * `useRequestContext().client` is the real generated client talking to the mocked fetch.
 */
export function renderWithProviders(ui: ReactElement, options: RenderWithProvidersOptions = {}) {
  const { api = {}, allowUnmocked = false, route = "/", token = "test-token", ...rtl } = options;
  if (token) localStorage.setItem("token", token);
  const mock: MockApi = mockApi(api, { allowUnmocked });

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <AppProviders>
      <MemoryRouter initialEntries={[route]} future={ROUTER_FUTURE}>
        {children}
      </MemoryRouter>
    </AppProviders>
  );

  return { ...render(ui, { wrapper: Wrapper, ...rtl }), api: mock };
}

export * from "@testing-library/react";
export { default as userEvent } from "@testing-library/user-event";
