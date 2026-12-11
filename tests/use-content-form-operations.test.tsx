import { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { AppProviders, ROUTER_FUTURE } from "@providers/app-providers";
import { useContentFormOperations } from "@features/content/content-edit/hooks";
import { mockApi, reply } from "./mock-api";
import { act, renderHook, waitFor } from "./test-utils";

// marked is an ES module that Jest does not transform; the comment body is not under test.
jest.mock("@utils/comment-body-renderer", () => ({
  renderCommentBodyHtml: (body?: string | null) => body ?? "",
}));

let location = "";
const LocationProbe = () => {
  const current = useLocation();
  location = current.pathname;
  return null;
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <AppProviders>
    <MemoryRouter initialEntries={["/content/new"]} future={ROUTER_FUTURE}>
      <ConfigProvider>
        <ModuleWrapperProvider>
          <LocationProbe />
          {children}
        </ModuleWrapperProvider>
      </ConfigProvider>
    </MemoryRouter>
  </AppProviders>
);

const newContent = {
  title: "A new page",
  description: "A description that is long enough to pass",
  body: "Body of the new page",
  slug: "a-new-page",
  type: "page",
  author: "Admin",
  language: "en",
  category: "Docs",
};

async function saveNew(mode: "stay" | "close") {
  localStorage.setItem("token", "test-token");
  const api = mockApi({
    "GET /api/config": { entities: [] },
    "POST /api/content": reply(201, { id: 5, ...newContent }),
  });
  const { result } = renderHook(() => useContentFormOperations(undefined, false, []), { wrapper });
  await act(async () => {
    await result.current.formik.setValues({ ...result.current.formik.values, ...newContent });
  });
  act(() => result.current.setNextSaveMode(mode));
  await act(async () => {
    await result.current.formik.submitForm();
  });
  return { api, result };
}

test("Save of new content moves to the edit route of the created item (#196)", async () => {
  const { api } = await saveNew("stay");

  expect(api.calls("POST", "/api/content")).toHaveLength(1);
  await waitFor(() => expect(location).toBe("/content/5/edit"));
});

test("Save and Close of new content goes to the list, not to the edit route (#196)", async () => {
  const { api } = await saveNew("close");

  expect(api.calls("POST", "/api/content")).toHaveLength(1);
  await waitFor(() => expect(location).toBe("/content"));
});
