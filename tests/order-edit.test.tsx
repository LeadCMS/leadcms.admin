import { Route, Routes } from "react-router-dom";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { OrdersModule } from "@features/orders/orders-module";
import { renderWithProviders, screen } from "./test-utils";
import { reply } from "./mock-api";

// The whole module renders before the failing request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

test("shows the error when the order cannot be loaded (#165)", async () => {
  renderWithProviders(
    <SidebarProvider>
      <ModuleWrapperProvider>
        <Routes>
          <Route path="/orders/*" element={<OrdersModule />} />
        </Routes>
      </ModuleWrapperProvider>
    </SidebarProvider>,
    {
      route: "/orders/1/edit",
      api: { "GET /api/orders/1": reply(500, { title: "Database is down" }) },
    }
  );

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});
