import { Route, Routes, useLocation } from "react-router-dom";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { LinksModule } from "@features/links";
import { GenericForm } from "@components/generic-components/generic-form";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";
import { ApiRoutes, reply } from "./mock-api";

function CurrentPath() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

function renderLinksModule(route: string, api: ApiRoutes) {
  return renderWithProviders(
    <SidebarProvider>
      <ModuleWrapperProvider>
        <Routes>
          <Route path="/links/*" element={<LinksModule />} />
        </Routes>
        <CurrentPath />
      </ModuleWrapperProvider>
    </SidebarProvider>,
    { route, api: { "GET /api/links": [], ...api } }
  );
}

afterEach(() => window.history.replaceState(null, "", "/"));

const uidTaken = reply(409, { title: "A link with this UID already exists." });

test("shows the error of a rejected create and keeps the form values (#107)", async () => {
  const user = userEvent.setup();
  const { api } = renderLinksModule("/links/add", { "POST /api/links": uidTaken });

  await user.type(await screen.findByLabelText(/^Uid/), "taken");
  await user.type(screen.getByLabelText(/^Destination/), "https://example.com/107");
  await user.type(screen.getByLabelText(/^Name/), "Duplicate");
  await user.click(screen.getByRole("button", { name: /^save$/i }));

  await waitFor(() => expect(api.calls("POST", "/api/links")).toHaveLength(1));
  expect(await screen.findByText("A link with this UID already exists.")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Uid/)).toHaveValue("taken");
  expect(screen.getByLabelText(/^Destination/)).toHaveValue("https://example.com/107");
  expect(screen.getByTestId("path")).toHaveTextContent("/links/add");
});

test("shows the error of a rejected update and keeps the form values (#107)", async () => {
  const user = userEvent.setup();
  const { api } = renderLinksModule("/links/1/edit", {
    "GET /api/links/1": {
      id: 1,
      uid: "original",
      destination: "https://example.com/107",
      name: "Existing",
    },
    "PATCH /api/links/1": uidTaken,
  });

  const uid = await screen.findByLabelText(/^Uid/);
  await waitFor(() => expect(uid).toHaveValue("original"));
  await user.clear(uid);
  await user.type(uid, "taken");
  await user.click(screen.getByRole("button", { name: /^save$/i }));

  await waitFor(() => expect(api.calls("PATCH", "/api/links/1")).toHaveLength(1));
  expect(await screen.findByText("A link with this UID already exists.")).toBeInTheDocument();
  expect(screen.getByLabelText(/^Uid/)).toHaveValue("taken");
  expect(screen.getByTestId("path")).toHaveTextContent("/links/1/edit");
});

test("shows no question mark icon beside the form heading (#113)", async () => {
  // GenericForm reads the module name for its heading and icon from window.location.
  window.history.replaceState(null, "", "/links/add");
  renderLinksModule("/links/add", {});

  const heading = await screen.findByText("Add Links Details");
  expect(heading.parentElement?.querySelector("svg.lucide-circle-help")).toBeNull();
});

test("a date-time field keeps the form while a date is being typed (#167)", async () => {
  const user = userEvent.setup();
  // A date picker reports an invalid date while a value is being typed.
  const errors: string[] = [];
  const onError = (e: ErrorEvent) => {
    errors.push(String(e.error?.message ?? e.message));
    e.preventDefault();
  };
  window.addEventListener("error", onError);
  const schema = {
    type: "object",
    properties: {
      startsAt: { hide: false, type: "string", format: "date-time", title: "Starts At" },
    },
  };
  const never = () => new Promise<never>(() => {});
  renderWithProviders(
    <SidebarProvider>
      <ModuleWrapperProvider>
        <GenericForm
          editable
          mode="create"
          getItemId={() => undefined}
          getItemFn={never}
          updateItemFn={never}
          createItemFn={never}
          detailsSchema={schema}
          updateSchema={schema}
          createSchema={schema}
        />
      </ModuleWrapperProvider>
    </SidebarProvider>
  );

  const sections = await screen.findAllByRole("spinbutton");
  await user.click(sections[0]);
  await user.keyboard("1");
  await user.keyboard("{ArrowRight}2");
  await user.keyboard("{ArrowRight}2");

  window.removeEventListener("error", onError);
  expect(errors).toEqual([]);
  expect(sections[0]).toHaveTextContent("01");
  // The partial year is kept in the field and not dropped by the form.
  expect(sections[2]).toHaveTextContent("0002");
});
