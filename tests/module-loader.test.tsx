import { Route, Routes, useLocation } from "react-router-dom";
import { ModuleLoader, MODULE_NAMES } from "@features/module-loader";
import { MENU_CONFIG } from "@utils/menu-config";
import { renderWithProviders, screen } from "./test-utils";

// Every module the loader can render, with the path that `import()` loads it from. Each one is
// replaced by a stub that shows its own name, so a test sees which module (if any) was rendered.
const stub = (name: string) => {
  const Stub = () => <div data-testid="module">{name}</div>;
  Stub.displayName = `Stub(${name})`;
  return Stub;
};

jest.mock("features/content", () => ({ ContentModule: stub("content") }));
jest.mock("features/dashboard", () => ({ DashboardModule: stub("dashboard") }));
jest.mock("features/contacts/contacts-module", () => ({ ContactsModule: stub("contacts") }));
jest.mock("features/accounts/accounts-module", () => ({ AccountsModule: stub("accounts") }));
jest.mock("features/orders/orders-module", () => ({ OrdersModule: stub("orders") }));
jest.mock("features/domains/domains-module", () => ({ DomainsModule: stub("domains") }));
jest.mock("@features/links", () => ({ LinksModule: stub("links") }));
jest.mock("@features/comments", () => ({ CommentsModule: stub("comments") }));
jest.mock("@features/unsubscribes", () => ({ UnsubscribesModule: stub("unsubscribes") }));
jest.mock("@features/users", () => ({ UserModule: stub("users") }));
jest.mock("@features/about", () => ({ AboutModule: stub("about") }));
jest.mock("@features/segments/segments-module", () => ({ SegmentsModule: stub("segments") }));
jest.mock("@features/email-templates", () => ({ EmailTemplatesModule: stub("email-templates") }));
jest.mock("@features/activity-log", () => ({ ActivityLogModule: stub("activity-logs") }));
jest.mock("@features/media/media-module", () => ({ __esModule: true, default: stub("media") }));
jest.mock("@features/settings/settings-module", () => ({ SettingsModule: stub("settings") }));
jest.mock("@features/tasks", () => ({ TasksModule: stub("tasks") }));
jest.mock("@features/deployments", () => ({ DeploymentsModule: stub("deployments") }));
jest.mock("@features/campaigns/campaigns-module", () => ({ CampaignsModule: stub("campaigns") }));
jest.mock("@features/sequences/sequences-module", () => ({ SequencesModule: stub("sequences") }));
jest.mock("@features/redirects", () => ({ RedirectsModule: stub("redirects") }));

const Location = () => {
  const { pathname } = useLocation();
  return <div data-testid="location">{pathname}</div>;
};

// The routes of AuthenticatedLayout that lead to the loader.
const renderAt = (route: string) =>
  renderWithProviders(
    <>
      <Location />
      <Routes>
        <Route path="/" element={<ModuleLoader />} />
        <Route path="/:moduleName/*" element={<ModuleLoader />} />
      </Routes>
    </>,
    { route }
  );

const renderedModules = async () =>
  (await screen.findAllByTestId("module")).map((m) => m.textContent);
const currentPath = () => screen.getByTestId("location").textContent;

describe("ModuleLoader", () => {
  test.each(MODULE_NAMES)("renders the %s module at its route and stays there", async (name) => {
    renderAt(`/${name}`);

    expect(await renderedModules()).toEqual([name]);
    expect(currentPath()).toBe(`/${name}`);
  });

  test.each(MODULE_NAMES)("keeps a sub-route of the %s module", async (name) => {
    renderAt(`/${name}/12/edit`);

    expect(await renderedModules()).toEqual([name]);
    expect(currentPath()).toBe(`/${name}/12/edit`);
  });

  // That every CoreModule has a module is checked by the types of MODULE_TABLE in the loader
  // (`satisfies`), which ts-jest reports once its diagnostics are on.
  test("lists content and not deals", () => {
    expect(MODULE_NAMES).toContain("content");
    expect(MODULE_NAMES).not.toContain("deals");
  });

  test("redirects the root to the default route (/content)", async () => {
    renderAt("/");

    expect(await renderedModules()).toEqual(["content"]);
    expect(currentPath()).toBe("/content");
  });

  // A module name that no module answers to: the sidebar once linked to /deals.
  test.each(["/deals", "/deals/1/edit", "/no-such-module", "/Content"])(
    "redirects %s to the default route instead of rendering nothing (#191)",
    async (route) => {
      renderAt(route);

      expect(await renderedModules()).toEqual(["content"]);
      expect(currentPath()).toBe("/content");
    }
  );

  test("does not redirect in a loop from the default route", async () => {
    renderAt("/content");

    expect(await renderedModules()).toEqual(["content"]);
    expect(currentPath()).toBe("/content");
  });

  test("does not treat an inherited object key as a module (#191)", async () => {
    renderAt("/constructor");

    expect(await renderedModules()).toEqual(["content"]);
    expect(currentPath()).toBe("/content");
  });
});

describe("Sidebar menu", () => {
  const items = MENU_CONFIG.flatMap((section) => section.items);

  test("has items", () => {
    expect(items.length).toBeGreaterThan(0);
  });

  test("has no Deals item, there is no Deals module (#191)", () => {
    expect(items.map((i) => i.id)).not.toContain("deals");
    expect(items.map((i) => i.route)).not.toContain("/deals");
  });

  test.each(items.map((i) => [i.id, i.route]))(
    "the %s item (%s) opens a module, not a redirect (#191)",
    async (_id, route) => {
      renderAt(route);

      const shown = await renderedModules();
      expect(shown).toHaveLength(1);
      expect(currentPath()).toBe(route);
    }
  );
});
