import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { LinksModule } from "@features/links";
import { renderWithProviders, screen, userEvent, waitFor, within } from "./test-utils";
import { MockApi, reply } from "./mock-api";

const links = Array.from({ length: 30 }, (_, i) => ({
  id: 30 - i,
  uid: `link-${30 - i}`,
  name: `Link ${30 - i}`,
  destination: `https://example.com/${30 - i}`,
}));

function renderLinksTable() {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/links/*" element={<LinksModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/links",
      api: {
        "GET /api/config": {},
        "GET /api/countries": [],
        "GET /api/continents": [],
        "GET /api/links": reply(200, links, { "x-total-count": "30" }),
      },
    }
  );
}

/** Limit and skip of the latest list request. */
function lastListPaging(api: MockApi) {
  const calls = api.calls("GET", "/api/links");
  const query = calls[calls.length - 1].url.searchParams;
  return { limit: query.get("filter[limit]"), skip: query.get("filter[skip]") };
}

test("requests the chosen page size and starts again from the first page (#120)", async () => {
  const user = userEvent.setup();
  const { api } = renderLinksTable();

  await waitFor(() => expect(lastListPaging(api)).toEqual({ limit: "25", skip: "0" }));

  await user.click(screen.getByLabelText(/next page/i));
  await waitFor(() => expect(lastListPaging(api)).toEqual({ limit: "25", skip: "25" }));

  await user.click(screen.getByRole("combobox", { name: /rows per page/i }));
  await user.click(within(screen.getByRole("listbox")).getByRole("option", { name: "10" }));
  await waitFor(() => expect(lastListPaging(api)).toEqual({ limit: "10", skip: "0" }));

  await user.click(screen.getByLabelText(/next page/i));
  await waitFor(() => expect(lastListPaging(api)).toEqual({ limit: "10", skip: "10" }));
});
