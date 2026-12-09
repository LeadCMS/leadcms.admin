import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { EmailTemplatesModule } from "@features/email-templates";
import { renderWithProviders, screen } from "./test-utils";
import { ApiRoutes, reply } from "./mock-api";

// The whole module renders before the failing request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

// EmailTemplatesModule loads the editor with React.lazy; import it here so that the
// first findByText does not wait for the editor modules to be compiled.
beforeAll(async () => {
  await import("@features/email-templates/edit");
});

function renderEmailTemplates(route: string, api: ApiRoutes) {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/email-templates/*" element={<EmailTemplatesModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    { route, api: { "GET /api/config": { entities: [] }, "GET /api/email-groups": [], ...api } }
  );
}

test("shows the error when the email template cannot be loaded (#165)", async () => {
  renderEmailTemplates("/email-templates/5/edit", {
    "GET /api/email-templates/5": reply(500, { title: "Database is down" }),
  });

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});

test("shows the error when the email template to duplicate cannot be loaded (#165)", async () => {
  renderEmailTemplates("/email-templates/7/duplicate", {
    "GET /api/email-templates/7": reply(500, { title: "Database is down" }),
  });

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});
