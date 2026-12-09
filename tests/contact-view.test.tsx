import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { ContactsModule } from "@features/contacts/contacts-module";
import { renderWithProviders, screen } from "./test-utils";

// ContactsModule loads the view with React.lazy; import it here so that the
// first findAllByText does not wait for the modules to be compiled.
beforeAll(async () => {
  await import("@features/contacts/view");
  await import("@features/contacts/view/details");
});

function renderContactView(jobTitle: string) {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/contacts/*" element={<ContactsModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/contacts/9/view",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/contacts/9": {
          id: 9,
          email: "ann@example.com",
          firstName: "Ann",
          lastName: "Lee",
          jobTitle,
        },
      },
    }
  );
}

test("shows the contact as it is stored when it is opened a second time (#193)", async () => {
  const first = renderContactView("Old title");
  expect((await screen.findAllByText("Old title")).length).toBeGreaterThan(0);
  first.unmount();

  const second = renderContactView("New title");

  expect((await screen.findAllByText("New title")).length).toBeGreaterThan(0);
  expect(second.api.calls("GET", "/api/contacts/9")).toHaveLength(1);
});
