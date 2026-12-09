import Settings from "@features/settings";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

// A date picker reports an invalid date while a value is being typed.
test("Settings: typing a Last Successful Deployment date keeps the page (#167)", async () => {
  const user = userEvent.setup();
  const errors: string[] = [];
  const onError = (e: ErrorEvent) => {
    errors.push(String(e.error?.message ?? e.message));
    e.preventDefault();
  };
  window.addEventListener("error", onError);

  renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Settings />
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/settings?tab=deployment",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/settings/system": [
          { key: "Deployment.LastSuccessDate", value: "2025-03-01T10:00:00Z", type: "string" },
        ],
        "GET /api/media/formats": [],
      },
    }
  );

  const sections = await screen.findAllByRole("spinbutton");
  expect(sections[2]).toHaveTextContent("2025");
  await user.click(sections[2]);
  await user.keyboard("{Backspace}2");

  window.removeEventListener("error", onError);
  expect(errors).toEqual([]);
  expect(screen.getByText("Last Deployment")).toBeInTheDocument();
  // The field shows what is being typed instead of dropping it.
  expect(sections[2]).toHaveTextContent("0002");
});

test("Settings: Save with a half-typed date saves the date it had (#167, #144)", async () => {
  const user = userEvent.setup();
  const { api } = renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Settings />
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/settings?tab=deployment",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/settings/system": [
          { key: "Deployment.LastSuccessDate", value: "2025-03-01T10:00:00Z", type: "string" },
        ],
        "GET /api/media/formats": [],
        "POST /api/settings/import": { failed: 0 },
      },
    }
  );

  const sections = await screen.findAllByRole("spinbutton");
  await user.click(sections[2]);
  await user.keyboard("{Backspace}2");
  await user.click(screen.getByRole("button", { name: /save settings/i }));

  // Leaving the field put the saved date back, so that is what is sent
  await waitFor(() => expect(api.calls("POST", "/api/settings/import")).toHaveLength(1));
  const [post] = api.calls("POST", "/api/settings/import");
  const sent = JSON.parse(String(post.init.body)) as { key: string; value: string }[];
  const sentDate = sent.find((s) => s.key === "Deployment.LastSuccessDate")?.value ?? "";
  expect(Date.parse(sentDate)).toBe(Date.parse("2025-03-01T10:00:00Z"));
});
