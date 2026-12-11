import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { UserModule } from "@features/users";
import { renderWithProviders, screen, userEvent, waitFor, within } from "./test-utils";
import { reply } from "./mock-api";

const PAGE_LOAD = { timeout: 5000 };

const users = [
  { id: "1", displayName: "Alice", email: "alice@example.com", userName: "alice" },
  { id: "2", displayName: "Charlie", email: "charlie@example.com", userName: "charlie" },
];

const renderUserList = () =>
  renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/users/*" element={<UserModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/users",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/settings/system": {},
        "GET /api/countries": [],
        "GET /api/continents": [],
        "GET /api/users": reply(200, users, { "x-total-count": "2" }),
      },
    }
  );

const lastQuery = (api: ReturnType<typeof renderUserList>["api"]) =>
  decodeURIComponent(api.calls("GET", "/api/users").at(-1)?.url.search ?? "");

const found = <T,>(item: T | undefined): T => {
  if (item === undefined) throw new Error("Element not found");
  return item;
};

beforeEach(() => localStorage.clear());

test("sorts by the display name when the Display header is clicked (#118)", async () => {
  const { api } = renderUserList();

  await userEvent.click(await screen.findByText("Display", undefined, PAGE_LOAD));

  await waitFor(() => expect(lastQuery(api)).toContain("filter[order]=displayName asc"));
  expect(lastQuery(api)).not.toContain("firstName");
});

test("filters by the display name when Display contains is added (#118)", async () => {
  const { api } = renderUserList();
  await screen.findByText("Charlie", undefined, PAGE_LOAD);
  // jsdom has no layout, so the toolbar actions collapse into the "more" menu.
  await userEvent.click(
    found(screen.getAllByRole("button").find((b) => b.querySelector(".lucide-ellipsis")))
  );
  await userEvent.click(
    found((await screen.findAllByRole("menuitem")).find((m) => m.querySelector(".lucide-funnel")))
  );
  await userEvent.type(within(await screen.findByRole("dialog")).getByRole("textbox"), "charlie");
  await userEvent.click(found(screen.getAllByRole("button", { name: "Add Filter" }).at(-1)));

  await waitFor(() =>
    expect(lastQuery(api)).toContain("filter[where][displayName][contains]=*charlie*")
  );
  expect(lastQuery(api)).not.toContain("firstName");
});

test("ignores a saved grid layout that still uses the old Display field (#118)", async () => {
  localStorage.setItem(
    "UsersGrid",
    JSON.stringify({
      searchTerm: "",
      sortColumn: "firstName",
      sortOrder: "asc",
      whereFilters: [{ whereField: "firstName", whereOperator: "contains", whereFieldValue: "c" }],
      columnOrder: ["firstName", "userName"],
    })
  );
  const { api } = renderUserList();

  expect(await screen.findByText("Charlie", undefined, PAGE_LOAD)).toBeInTheDocument();
  expect(lastQuery(api)).not.toContain("firstName");
});
