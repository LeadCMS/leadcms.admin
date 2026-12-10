import { Route, Routes, useLocation } from "react-router-dom";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { ContentList } from "@features/content/content-list";
import { renderWithProviders, screen, userEvent, within } from "./test-utils";

const mockConfig = {
  entities: [],
  languages: [
    { code: "en", name: "English" },
    { code: "de", name: "German" },
  ],
};

jest.mock("@providers/config-provider", () => ({
  ...jest.requireActual("@providers/config-provider"),
  useConfig: () => ({ config: mockConfig }),
}));

// The infinite scroll only renders its children; scrolling is not under test.
jest.mock("react-infinite-scroll-component", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// The whole list renders before the request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

const LocationProbe = () => <div data-testid="location">{useLocation().pathname}</div>;

function renderList(translations: Record<string, number>) {
  return renderWithProviders(
    <SidebarProvider>
      <ModuleWrapperProvider>
        <Routes>
          <Route path="/content" element={<ContentList />} />
          <Route path="*" element={null} />
        </Routes>
        <LocationProbe />
      </ModuleWrapperProvider>
    </SidebarProvider>,
    {
      route: "/content",
      api: {
        "GET /api/countries": {},
        "GET /api/continents": {},
        "GET /api/content/with-statistics": {
          content: [
            {
              id: 1,
              title: "Spring sale",
              slug: "landing",
              type: "landing",
              language: "en",
              author: "Admin",
              translations,
            },
          ],
        },
      },
    }
  );
}

// The card shows the title twice (on the cover and in the body).
const findCard = async () =>
  (await screen.findAllByText("Spring sale", undefined, PAGE_LOAD))[0].closest(
    ".MuiCard-root"
  ) as HTMLElement;

test("a language chip on a content card opens that translation (#175)", async () => {
  const user = userEvent.setup();
  renderList({ en: 1, de: 2 });

  await user.click(within(await findCard()).getByText("DE"));

  expect(screen.getByTestId("location")).toHaveTextContent("/content/2/edit");
});

test("the Translate dialog of a content card stays open on picking a language (#182)", async () => {
  const user = userEvent.setup();
  renderList({ en: 1 });

  await user.click(within(await findCard()).getByRole("button", { name: "More" }));
  await user.click(await screen.findByRole("menuitem", { name: /Translate/ }));
  const dialog = await screen.findByRole("dialog");
  await user.click(within(dialog).getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: "German" }));

  expect(screen.getByTestId("location")).toHaveTextContent(/^\/content$/);
  expect(dialog).toBeInTheDocument();
  expect(within(dialog).getByRole("combobox")).toHaveTextContent("German");
});
