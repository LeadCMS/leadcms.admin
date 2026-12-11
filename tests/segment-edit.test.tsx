import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { SegmentsModule } from "@features/segments/segments-module";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";
import { reply } from "./mock-api";

// The whole module renders before the failing request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

test("shows the error when the segment cannot be loaded (#165)", async () => {
  renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/segments/*" element={<SegmentsModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/segments/4/edit",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/segments/4": reply(500, { title: "Database is down" }),
      },
    }
  );

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});

function renderSegments(route: string, api: Record<string, unknown>) {
  const common = {
    "GET /api/countries": [],
    "GET /api/continents": [],
    "POST /api/segments/preview": { count: 0, contacts: [] },
  };
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/segments/*" element={<SegmentsModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    { route, api: { ...common, ...api } }
  );
}

const staticSegment = {
  id: 4,
  name: "VIP",
  description: null,
  type: "Static",
  contactIds: [1],
  contactCount: 1,
  definition: null,
};

test("the segment type cannot be changed in Edit (#207)", async () => {
  renderSegments("/segments/4/edit", {
    "GET /api/config": { entities: [] },
    "GET /api/segments/4": staticSegment,
    "GET /api/contacts": reply(200, [], { "x-total-count": "0" }),
    "PATCH /api/segments/4": staticSegment,
  });

  const typeSelect = await screen.findByRole("combobox", { name: /Segment Type/ }, PAGE_LOAD);
  expect(typeSelect).toHaveAttribute("aria-disabled", "true");
  expect(
    screen.getByText("The type cannot be changed after the segment is created.")
  ).toBeInTheDocument();

  // Opening it must not offer a way to switch to Dynamic.
  await userEvent.click(typeSelect);
  expect(screen.queryByRole("option", { name: /Dynamic/ })).not.toBeInTheDocument();
});

test("the segment type can be chosen in Add (#207)", async () => {
  renderSegments("/segments/add", {
    "GET /api/config": { entities: [] },
    "GET /api/contacts": [],
  });

  const typeSelect = await screen.findByRole("combobox", { name: /Segment Type/ }, PAGE_LOAD);
  expect(typeSelect).not.toHaveAttribute("aria-disabled", "true");
  await userEvent.click(typeSelect);
  await waitFor(() => expect(screen.getByRole("option", { name: /Static/ })).toBeInTheDocument());
});

test("Save refreshes the Contacts table and drops the stale-membership hint (#195)", async () => {
  const saved = { ...staticSegment, contactIds: [], contactCount: 0 };
  const { api } = renderSegments("/segments/4/edit", {
    "GET /api/config": { entities: [] },
    "GET /api/segments/4": staticSegment,
    "GET /api/contacts": reply(200, [], { "x-total-count": "0" }),
    "PATCH /api/segments/4": saved,
  });
  const contactsRequests = () =>
    api
      .calls("GET", "/api/contacts")
      .filter((call) => call.url.searchParams.get("segmentId") === "4");

  await userEvent.click(await screen.findByRole("button", { name: "Clear Selection" }, PAGE_LOAD));
  await userEvent.click(screen.getByRole("tab", { name: /Contacts/ }));

  const hint = "This table reflects the saved segment membership. Save changes to refresh it.";
  expect(await screen.findByText(hint)).toBeInTheDocument();
  await waitFor(() => expect(contactsRequests()).toHaveLength(1));

  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(api.calls("PATCH", "/api/segments/4")).toHaveLength(1));
  await waitFor(() => expect(contactsRequests()).toHaveLength(2));
  await waitFor(() => expect(screen.queryByText(hint)).not.toBeInTheDocument());
});
