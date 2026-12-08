import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { AccountsModule } from "@features/accounts/accounts-module";
import { renderWithProviders, screen } from "./test-utils";

function renderAccountView(name: string) {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/accounts/*" element={<AccountsModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/accounts/3/view",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/accounts/3": { id: 3, name, siteUrl: "https://acme.example.com" },
      },
    }
  );
}

test("shows the account as it is stored when it is opened a second time (#193)", async () => {
  const first = renderAccountView("Acme");
  expect(await screen.findByRole("heading", { name: "Acme" })).toBeInTheDocument();
  first.unmount();

  const second = renderAccountView("Acme Ltd");

  expect(await screen.findByRole("heading", { name: "Acme Ltd" })).toBeInTheDocument();
  expect(second.api.calls("GET", "/api/accounts/3")).toHaveLength(1);
});
