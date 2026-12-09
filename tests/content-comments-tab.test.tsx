import { ContentCommentsTab } from "@features/content/content-edit/components/content-comments-tab";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { renderWithProviders, screen, userEvent, waitFor, within } from "./test-utils";

// marked is an ES module that Jest does not transform; the body is not under test.
jest.mock("@utils/comment-body-renderer", () => ({
  renderCommentBodyHtml: (body?: string | null) => body ?? "",
}));

const comment = {
  id: 3,
  body: "Great post",
  authorName: "Ann",
  authorEmail: "ann@example.com",
  status: "Approved",
  answerStatus: "Unanswered",
  language: "en-US",
  publishedAt: "2025-03-01T10:00:00Z",
  createdAt: "2025-03-01T09:00:00Z",
  commentableType: "Content",
  commentableId: 1,
};

test("Content tab: Save keeps the date of a half-typed Published At (#167, #144)", async () => {
  const user = userEvent.setup();
  const { api } = renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <ContentCommentsTab contentId={1} />
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/content/1/edit",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/countries": [],
        "GET /api/continents": [],
        "GET /api/content/1/comments": [comment],
        "PATCH /api/comments/3": comment,
        "GET /api/comments/3": comment,
      },
    }
  );

  await user.click(await screen.findByRole("button", { name: /^edit$/i }));
  const dialog = await screen.findByRole("dialog");
  const year = within(dialog).getByRole("spinbutton", { name: /year/i });
  await user.click(year);
  await user.keyboard("{Backspace}2");
  await user.click(within(dialog).getByRole("button", { name: /save changes/i }));

  // Leaving the field put the saved date back, so that is what is sent
  await waitFor(() => expect(api.calls("PATCH", "/api/comments/3")).toHaveLength(1));
  const [patch] = api.calls("PATCH", "/api/comments/3");
  expect(Date.parse(JSON.parse(String(patch.init.body)).publishedAt)).toBe(
    Date.parse(comment.publishedAt)
  );
});
