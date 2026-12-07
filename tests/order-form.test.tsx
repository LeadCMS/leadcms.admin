import { Route, Routes } from "react-router-dom";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { OrdersModule } from "@features/orders/orders-module";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

const order = {
  id: 1,
  contactId: 5,
  refNo: "REF-1",
  currency: "USD",
  exchangeRate: 1,
  status: "Pending",
  testOrder: false,
  tags: [],
  data: null,
};

function renderOrderEdit() {
  return renderWithProviders(
    <SidebarProvider>
      <ModuleWrapperProvider>
        <Routes>
          <Route path="/orders/*" element={<OrdersModule />} />
        </Routes>
      </ModuleWrapperProvider>
    </SidebarProvider>,
    {
      route: "/orders/1/edit",
      api: {
        "GET /api/orders/1": order,
        "GET /api/orders/currencies": ["USD"],
        "GET /api/contacts": [{ id: 5, firstName: "Ann", lastName: "Lee" }],
        "GET /api/contacts/5": { id: 5, firstName: "Ann", lastName: "Lee" },
        "PATCH /api/orders/1": order,
      },
    }
  );
}

afterEach(() => window.history.replaceState(null, "", "/"));

async function openData() {
  const user = userEvent.setup();
  const view = renderOrderEdit();
  const refNo = await screen.findByLabelText(/^Ref No/);
  await waitFor(() => expect(refNo).toHaveValue("REF-1"));
  await user.click(screen.getByText("Other"));
  const data = await screen.findByLabelText(/^Data/);
  return { user, data, api: view.api };
}

const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: /^save$/i }));

test("rejects a Data value that is not JSON and sends no request (#192, #202)", async () => {
  const { user, data, api } = await openData();

  await user.type(data, "not json");
  await save(user);

  expect(await screen.findByText("Data must be valid JSON")).toBeInTheDocument();
  expect(api.calls("PATCH", "/api/orders/1")).toHaveLength(0);
});

test.each([["123"], ['"text"'], [""]])(
  "sends an order with the Data value %j (#192, #202)",
  async (value) => {
    const { user, data, api } = await openData();

    if (value) await user.type(data, value);
    await save(user);

    await waitFor(() => expect(api.calls("PATCH", "/api/orders/1")).toHaveLength(1));
    expect(screen.queryByText("Data must be valid JSON")).not.toBeInTheDocument();
  }
);

test("sends an order with a JSON object as Data (#192, #202)", async () => {
  const { user, data, api } = await openData();

  await user.click(data);
  await user.paste('{"a":1}');
  await save(user);

  await waitFor(() => expect(api.calls("PATCH", "/api/orders/1")).toHaveLength(1));
  expect(screen.queryByText("Data must be valid JSON")).not.toBeInTheDocument();
});

test("sends Data as null after the typed value was erased (#192, #202)", async () => {
  const { user, data, api } = await openData();

  await user.type(data, "123");
  await user.clear(data);
  await save(user);

  await waitFor(() => expect(api.calls("PATCH", "/api/orders/1")).toHaveLength(1));
  const body = JSON.parse(String(api.calls("PATCH", "/api/orders/1")[0].init.body));
  expect(body.data).toBeNull();
});
