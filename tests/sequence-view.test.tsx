import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { SequencesModule } from "@features/sequences/sequences-module";
import { renderWithProviders, screen, waitFor } from "./test-utils";

const PAGE_LOAD = { timeout: 5000 };

const renderEnrollments = () =>
  renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/sequences/*" element={<SequencesModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/sequences/7/view?tab=enrollments",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/sequences/7": {
          id: 7,
          name: "Manual sequence",
          status: "Active",
          enrollment: { modes: ["manual"] },
          steps: [],
        },
        "GET /api/sequences/7/statistics": {},
        "GET /api/sequences/7/enrollments": [],
        "GET /api/sequences/7/deliveries": [],
        "GET /api/sequences/7/contacts": [],
        "GET /api/countries": [],
        "GET /api/continents": [],
        "GET /api/contacts": [{ id: 1, email: "ann@example.com", firstName: "Ann" }],
      },
    }
  );

const contactQueries = (api: ReturnType<typeof renderEnrollments>["api"]) =>
  api.calls("GET", "/api/contacts").map((call) => call.url.searchParams.get("query"));

test("the Enroll Contacts dialog lists contacts with no search text (#209)", async () => {
  const { api } = renderEnrollments();

  await userEvent.click(await screen.findByRole("button", { name: /enroll contacts/i }, PAGE_LOAD));

  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  await waitFor(() => expect(contactQueries(api).length).toBeGreaterThan(0));
  expect(contactQueries(api)[0]).toBe(
    "&filter[limit]=50&filter[order]=createdAt desc&filter[skip]=0"
  );
});

test("the Enroll Contacts dialog puts the search text before the filters (#209)", async () => {
  const { api } = renderEnrollments();

  await userEvent.click(await screen.findByRole("button", { name: /enroll contacts/i }, PAGE_LOAD));
  await userEvent.type(await screen.findByRole("combobox", { name: /contacts/i }), "ann");

  await waitFor(
    () =>
      expect(contactQueries(api)).toContain(
        "ann&filter[limit]=50&filter[order]=createdAt desc&filter[skip]=0"
      ),
    PAGE_LOAD
  );
});

test("the delivery total count request starts with an empty search text (#209)", async () => {
  const { api } = renderEnrollments();

  await waitFor(
    () =>
      expect(
        api
          .calls("GET", "/api/sequences/7/deliveries")
          .map((call) => call.url.searchParams.get("query"))
      ).toContain("&filter[include]=Contact&filter[include]=EmailLog&filter[limit]=1"),
    PAGE_LOAD
  );
});
