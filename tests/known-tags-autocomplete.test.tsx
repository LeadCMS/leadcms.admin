import { useState } from "react";
import { KnownTagsAutocomplete } from "@components/known-tags-autocomplete";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

function Harness({
  onChange,
  onInputKeyDown,
  onPendingInputChange,
}: {
  onPendingInputChange?: (text: string) => void;
  onChange?: (value: string[]) => void;
  onInputKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}) {
  const [value, setValue] = useState<string[]>([]);
  return (
    <KnownTagsAutocomplete
      entityType="contacts"
      label="Tags"
      placeholder="Add tag"
      value={value}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
      onInputKeyDown={onInputKeyDown}
      onPendingInputChange={onPendingInputChange}
    />
  );
}

test("loads known tags from the API when opened and lets the user pick one", async () => {
  const user = userEvent.setup();
  const { api } = renderWithProviders(<Harness />, {
    api: { "GET /api/contacts/tags": ["vip", "newsletter", "vip"] },
  });

  await user.click(screen.getByLabelText("Tags"));

  expect(await screen.findByRole("option", { name: "newsletter" })).toBeInTheDocument();
  expect(api.calls("GET", "/api/contacts/tags")).toHaveLength(1);

  await user.click(screen.getByRole("option", { name: "vip" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "vip" })).toBeInTheDocument());
});

const lastCall = (fn: jest.Mock) => fn.mock.calls.at(-1)?.[0];

test("commits typed text as a tag when the input blurs (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(<Harness onChange={onChange} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  const input = screen.getByLabelText("Tags");
  await user.type(input, "new-tag");
  await user.tab();

  await waitFor(() => expect(lastCall(onChange)).toEqual(["new-tag"]));
  expect(screen.getByRole("button", { name: "new-tag" })).toBeInTheDocument();
  expect(input).toHaveValue("");
});

test("does not duplicate a tag committed with Enter and then blurred (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(<Harness onChange={onChange} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  await user.type(screen.getByLabelText("Tags"), "new-tag{Enter}");
  await user.tab();

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(lastCall(onChange)).toEqual(["new-tag"]);
  expect(screen.getAllByRole("button", { name: "new-tag" })).toHaveLength(1);
});

test("commits typed text, not the highlighted option, on blur with list open (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(<Harness onChange={onChange} />, {
    api: { "GET /api/contacts/tags": ["vip", "newsletter"] },
  });

  await user.type(screen.getByLabelText("Tags"), "new");
  expect(await screen.findByRole("option", { name: "newsletter" })).toBeInTheDocument();
  await user.keyboard("{ArrowDown}");
  await user.tab();

  await waitFor(() => expect(lastCall(onChange)).toEqual(["new"]));
  expect(screen.queryByRole("button", { name: "newsletter" })).not.toBeInTheDocument();
});

test("adds nothing when whitespace-only input blurs (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(<Harness onChange={onChange} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  await user.type(screen.getByLabelText("Tags"), "   ");
  await user.tab();

  expect(onChange).not.toHaveBeenCalled();
});

test("commits typed text on Ctrl+Enter before calling onInputKeyDown (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  const changesSeenByKeyDown: number[] = [];
  const onInputKeyDown = jest.fn((e: React.KeyboardEvent) => {
    if (e.key === "Enter") changesSeenByKeyDown.push(onChange.mock.calls.length);
  });
  renderWithProviders(<Harness onChange={onChange} onInputKeyDown={onInputKeyDown} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  const input = screen.getByLabelText("Tags");
  await user.type(input, "new-tag");
  await user.keyboard("{Control>}{Enter}{/Control}");

  expect(lastCall(onChange)).toEqual(["new-tag"]);
  expect(onInputKeyDown).toHaveBeenCalledWith(
    expect.objectContaining({ key: "Enter", ctrlKey: true })
  );
  expect(changesSeenByKeyDown).toEqual([1]);
  expect(input).toHaveValue("");
  expect(screen.getAllByRole("button", { name: "new-tag" })).toHaveLength(1);

  await user.tab();
  expect(onChange).toHaveBeenCalledTimes(1);
});

test("commits typed text on Cmd+Enter (#201)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(<Harness onChange={onChange} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  await user.type(screen.getByLabelText("Tags"), "new-tag");
  await user.keyboard("{Meta>}{Enter}{/Meta}");

  expect(lastCall(onChange)).toEqual(["new-tag"]);
});

test("a click on a Confirm-style button sees the tag committed by the blur (#201)", async () => {
  const user = userEvent.setup();
  const onConfirm = jest.fn();
  function WithConfirm() {
    const [value, setValue] = useState<string[]>([]);
    return (
      <>
        <KnownTagsAutocomplete
          entityType="contacts"
          label="Tags"
          placeholder="Add tag"
          value={value}
          onChange={setValue}
        />
        <button type="button" onClick={() => onConfirm(value)}>
          Confirm
        </button>
      </>
    );
  }
  renderWithProviders(<WithConfirm />, { api: { "GET /api/contacts/tags": ["vip"] } });

  await user.type(screen.getByLabelText("Tags"), "new-tag");
  await user.click(screen.getByRole("button", { name: "Confirm" }));

  expect(onConfirm).toHaveBeenCalledWith(["new-tag"]);
});

test("reports the pending input text and clears it after a commit (#201)", async () => {
  const user = userEvent.setup();
  const onPendingInputChange = jest.fn();
  renderWithProviders(<Harness onPendingInputChange={onPendingInputChange} />, {
    api: { "GET /api/contacts/tags": ["vip"] },
  });

  await user.type(screen.getByLabelText("Tags"), "ab");
  expect(lastCall(onPendingInputChange)).toBe("ab");

  await user.tab();
  expect(lastCall(onPendingInputChange)).toBe("");
});
