import { Route, Routes } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { ContentModule } from "@features/content";
import { renderWithProviders, screen, userEvent } from "./test-utils";
import { ApiRoutes, reply } from "./mock-api";

// The whole module renders before the failing request is answered; with parallel Jest workers
// that can take longer than the default second of findBy.
const PAGE_LOAD = { timeout: 5000 };

// marked is an ES module that Jest does not transform; the comment body is not under test.
jest.mock("@utils/comment-body-renderer", () => ({
  renderCommentBodyHtml: (body?: string | null) => body ?? "",
}));

// The MDX editor pulls in a stylesheet module that Jest does not transform; it is not under test.
jest.mock("@components/mdx-editor-new", () => ({ __esModule: true, default: () => null }));

// ContentModule loads the editor with React.lazy; import it here so that the
// first findByText does not wait for the editor modules to be compiled.
beforeAll(async () => {
  await import("@features/content/content-edit");
});

function renderContent(route: string, api: ApiRoutes) {
  return renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <Routes>
            <Route path="/content/*" element={<ContentModule />} />
          </Routes>
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route,
      api: { "GET /api/config": { entities: [] }, "GET /api/content-types": [], ...api },
    }
  );
}

test("shows the load error when the content to duplicate cannot be loaded (#165)", async () => {
  renderContent("/content/7/duplicate", {
    "GET /api/content/7": reply(500, { title: "Database is down" }),
  });

  expect(
    await screen.findByText("Failed to load content", undefined, PAGE_LOAD)
  ).toBeInTheDocument();
});

test("shows the error when the MDX components of a type cannot be loaded (#165)", async () => {
  renderContent("/content/new", {
    "GET /api/content-types": [{ uid: "blog", format: "MDX", name: "Blog" }],
    "GET /api/content/mdx-components/blog": reply(500, { title: "Database is down" }),
  });

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});

const mdxFailure = {
  "GET /api/content/mdx-components/blog": reply(500, { title: "Database is down" }),
};
const pageAndBlog = [
  { uid: "page", format: "HTML", name: "Page", contentCount: 5 },
  { uid: "blog", format: "MDX", name: "Blog" },
];

test("shows the error when the MDX components of a newly chosen type fail (#165)", async () => {
  const user = userEvent.setup();
  renderContent("/content/new", { "GET /api/content-types": pageAndBlog, ...mdxFailure });

  await user.click(await screen.findByRole("combobox", { name: "Content Type" }, PAGE_LOAD));
  await user.click(await screen.findByRole("option", { name: /Blog/ }));

  expect(await screen.findByText("Database is down", undefined, PAGE_LOAD)).toBeInTheDocument();
});
