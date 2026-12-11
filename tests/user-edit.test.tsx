import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { UserModule } from "@features/users";
import { renderWithProviders, screen } from "./test-utils";
import { reply } from "./mock-api";

// The whole module renders before the failing request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

test("shows the error when the user cannot be loaded (#165)", async () => {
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
      route: "/users/4/edit",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/settings/system": {},
        "GET /api/users/4": reply(500, { title: "Database is down" }),
      },
    }
  );

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});
