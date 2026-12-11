import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { OrdersModule } from "@features/orders/orders-module";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

const contact = { id: 5, email: "ann@example.com", firstName: "Ann", lastName: "Lee" };
const items = [
  { id: 1, orderId: 7, productName: "Item A", quantity: 1, unitPrice: 10, currency: "USD" },
  { id: 2, orderId: 7, productName: "Item B", quantity: 1, unitPrice: 20, currency: "USD" },
];

const orderWith = (id: number, orderNumber: string) => ({
  id,
  contactId: 5,
  orderNumber,
  refNo: `REF-${id}`,
  currency: "USD",
  exchangeRate: 1,
  status: "Pending",
  testOrder: false,
  tags: [],
});

function renderOrderView(id: number, orderNumber: string, currencies = ["USD"]) {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/orders/*" element={<OrdersModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: `/orders/${id}/view/items`,
      api: {
        "GET /api/config": { entities: [] },
        [`GET /api/orders/${id}`]: orderWith(id, orderNumber),
        "GET /api/order-items": items,
        "GET /api/orders/currencies": currencies,
        "GET /api/contacts/5": contact,
      },
    }
  );
}

afterEach(() => window.history.replaceState(null, "", "/"));

test("loads items, currencies and contact when the order is opened again (#193)", async () => {
  const first = renderOrderView(7, "A-1");
  expect(await screen.findByText(/Customer: Ann Lee/)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("tab", { name: /Items\s*2/ })).toBeInTheDocument());
  expect(await screen.findByText("Item A")).toBeInTheDocument();
  expect(first.api.calls("GET", "/api/order-items")).toHaveLength(1);
  first.unmount();

  const second = renderOrderView(7, "A-1");

  expect(await screen.findByText(/Customer: Ann Lee/)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("tab", { name: /Items\s*2/ })).toBeInTheDocument());
  expect(second.api.calls("GET", "/api/orders/7")).toHaveLength(1);
  expect(second.api.calls("GET", "/api/order-items")).toHaveLength(1);
  expect(second.api.calls("GET", "/api/orders/currencies")).toHaveLength(1);
  expect(await screen.findByText("Item A")).toBeInTheDocument();
  expect(screen.getByText("Item B")).toBeInTheDocument();
});

test("shows the order as it is stored when it is opened a second time (#193)", async () => {
  const first = renderOrderView(8, "B-1");
  expect(await screen.findByRole("heading", { name: "Order #B-1" })).toBeInTheDocument();
  first.unmount();

  renderOrderView(8, "B-2");

  expect(await screen.findByRole("heading", { name: "Order #B-2" })).toBeInTheDocument();
  // let the items, currencies and contact requests of the order settle
  expect(await screen.findByText(/Customer: Ann Lee/)).toBeInTheDocument();
});

test("a hovered currency of the item dialog is not selected on outside click (#148)", async () => {
  const user = userEvent.setup();
  renderOrderView(9, "C-1", ["USD", "EUR"]);
  await user.click(await screen.findByRole("button", { name: /add item/i }));

  const currency = await screen.findByRole("combobox", { name: "Currency" });
  const before = (currency as HTMLInputElement).value;
  await user.click(currency);
  await user.hover(await screen.findByRole("option", { name: "EUR" }));
  await user.click(document.body);

  expect(currency).toHaveValue(before);
  expect(before).not.toBe("EUR");
});
