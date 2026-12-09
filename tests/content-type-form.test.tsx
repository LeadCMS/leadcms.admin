import { ContentTypeForm } from "@features/content/content-types/content-type-form";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";
import { ApiRoutes, reply } from "./mock-api";

function renderForm(api: ApiRoutes) {
  const onSave = jest.fn();
  const onClose = jest.fn();
  const view = renderWithProviders(<ContentTypeForm open onClose={onClose} onSave={onSave} />, {
    api,
  });
  return { ...view, onSave, onClose };
}

test("shows that a content type with this ID exists and keeps the dialog open (#165)", async () => {
  const user = userEvent.setup();
  const { api, onSave, onClose } = renderForm({
    "POST /api/content-types": reply(409, { title: "Conflict", status: 409 }),
  });

  await user.type(screen.getByLabelText("Content Type Name"), "Landing");
  await user.click(screen.getByRole("button", { name: "Create" }));

  await waitFor(() => expect(api.calls("POST", "/api/content-types")).toHaveLength(1));
  expect(await screen.findByText("A content type with this ID already exists")).toBeInTheDocument();
  expect(screen.getByLabelText("Content Type Name")).toHaveValue("Landing");
  expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
  expect(onSave).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
});

test("clears the message that the ID exists once the name is edited (#165)", async () => {
  const user = userEvent.setup();
  renderForm({
    "POST /api/content-types": reply(409, { title: "Conflict", status: 409 }),
  });

  const name = screen.getByLabelText("Content Type Name");
  await user.type(name, "Landing");
  await user.click(screen.getByRole("button", { name: "Create" }));
  expect(await screen.findByText("A content type with this ID already exists")).toBeInTheDocument();

  await user.type(name, " Page");

  expect(screen.queryByText("A content type with this ID already exists")).not.toBeInTheDocument();
  expect(screen.getByText("ID: landing-page")).toBeInTheDocument();
});

test("shows the error of any other rejected create (#165)", async () => {
  const user = userEvent.setup();
  const { onSave } = renderForm({
    "POST /api/content-types": reply(500, { title: "Database is down" }),
  });

  await user.type(screen.getByLabelText("Content Type Name"), "Pricing");
  await user.click(screen.getByRole("button", { name: "Create" }));

  expect(await screen.findByText("Database is down")).toBeInTheDocument();
  expect(screen.getByLabelText("Content Type Name")).toHaveValue("Pricing");
  expect(onSave).not.toHaveBeenCalled();
});
