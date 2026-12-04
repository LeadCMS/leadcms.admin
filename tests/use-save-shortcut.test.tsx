import { useRef, useState } from "react";
import { KnownTagsAutocomplete } from "@components/known-tags-autocomplete";
import { useSaveShortcut } from "@hooks";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

function Harness({
  onSave,
  enabled = true,
  readFromClosure = false,
}: {
  onSave: (tags: string[]) => void;
  enabled?: boolean;
  // Real forms read their state from the render closure, not from a ref.
  readFromClosure?: boolean;
}) {
  const [tags, setTags] = useState<string[]>([]);
  const tagsRef = useRef(tags);
  tagsRef.current = tags;
  // Mimics a form whose save handler reads the current state when it runs.
  useSaveShortcut(() => onSave(readFromClosure ? tags : tagsRef.current), enabled);
  return (
    <div>
      <button type="button">Other</button>
      <KnownTagsAutocomplete
        entityType="contacts"
        label="Tags"
        placeholder="Add tag"
        value={tags}
        onChange={setTags}
      />
    </div>
  );
}

const render = (props: React.ComponentProps<typeof Harness>) =>
  renderWithProviders(<Harness {...props} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

test("Ctrl+S saves a typed tag that was not committed with Enter (#201)", async () => {
  const user = userEvent.setup();
  const onSave = jest.fn();
  render({ onSave });

  await user.type(screen.getByLabelText("Tags"), "new-tag");
  await user.keyboard("{Control>}s{/Control}");

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(onSave).toHaveBeenCalledWith(["new-tag"]);
});

test("Ctrl+S calls the newest onSave, not the one from the first render (#201)", async () => {
  const user = userEvent.setup();
  const onSave = jest.fn();
  render({ onSave, readFromClosure: true });

  await user.type(screen.getByLabelText("Tags"), "new-tag");
  await user.keyboard("{Control>}s{/Control}");

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(onSave).toHaveBeenCalledWith(["new-tag"]);
});

test("Ctrl+S with nothing typed calls onSave exactly once (#201)", async () => {
  const user = userEvent.setup();
  const onSave = jest.fn();
  render({ onSave });

  await user.click(screen.getByLabelText("Tags"));
  await user.keyboard("{Control>}s{/Control}");

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave).toHaveBeenCalledWith([]);
});

test("Ctrl+S works while a non-input element has focus (#201)", async () => {
  const user = userEvent.setup();
  const onSave = jest.fn();
  render({ onSave });

  await user.click(screen.getByRole("button", { name: "Other" }));
  await user.keyboard("{Control>}s{/Control}");

  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
});

test("Ctrl+S does nothing when the shortcut is disabled (#201)", async () => {
  const user = userEvent.setup();
  const onSave = jest.fn();
  render({ onSave, enabled: false });

  await user.type(screen.getByLabelText("Tags"), "new-tag");
  await user.keyboard("{Control>}s{/Control}");

  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(onSave).not.toHaveBeenCalled();
});
