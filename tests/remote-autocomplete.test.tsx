import { useState } from "react";
import { RemoteAutocomplete } from "@components/remote-autocomplete";
import { RemoteValues } from "@components/remote-autocomplete/types";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

type Value = string | string[] | null;

function Harness({
  multiple,
  type,
  initial,
  onChange,
}: {
  multiple: boolean;
  type: RemoteValues;
  initial: Value;
  onChange: (value: Value) => void;
}) {
  const [value, setValue] = useState<Value>(initial);
  return (
    <RemoteAutocomplete
      type={type}
      label="Field"
      placeholder="Select"
      freeSolo
      multiple={multiple}
      value={value}
      error={false}
      helperText={undefined}
      onChange={(_event, next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

const categories = { "GET /api/content/categories": ["News", "Guides"] };
const tags = { "GET /api/content/tags": ["news", "guides"] };

test("a category hovered in the open list is not selected by a click outside (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple={false} type={RemoteValues.CATEGORIES} initial="" onChange={onChange} />,
    { api: categories }
  );

  const input = screen.getByLabelText("Field");
  await user.click(input);
  await user.hover(await screen.findByRole("option", { name: "News" }));
  await user.click(document.body);

  expect(onChange).not.toHaveBeenCalled();
  expect(input).toHaveValue("");
});

test("a tag hovered in the open list is not added by a click outside (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple type={RemoteValues.TAGS} initial={[]} onChange={onChange} />,
    { api: tags }
  );

  await user.click(screen.getByLabelText("Field"));
  await user.hover(await screen.findByRole("option", { name: "news" }));
  await user.click(document.body);

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "news" })).not.toBeInTheDocument();
});

test("a category typed as free text is kept when the input blurs (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple={false} type={RemoteValues.CATEGORIES} initial="" onChange={onChange} />,
    { api: categories }
  );

  const input = screen.getByLabelText("Field");
  await user.type(input, "Brand new");
  await user.click(document.body);

  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("Brand new"));
  expect(input).toHaveValue("Brand new");
});

test("free text, not the highlighted option, is committed with the list open (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple={false} type={RemoteValues.CATEGORIES} initial="" onChange={onChange} />,
    { api: categories }
  );

  await user.type(screen.getByLabelText("Field"), "Ne");
  await user.hover(await screen.findByRole("option", { name: "News" }));
  await user.click(document.body);

  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("Ne"));
});

test("a tag typed as free text is added when the input blurs, once (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple type={RemoteValues.TAGS} initial={["news"]} onChange={onChange} />,
    { api: tags }
  );

  const input = screen.getByLabelText("Field");
  await user.type(input, "fresh");
  await user.click(document.body);

  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(["news", "fresh"]));
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "fresh" })).toBeInTheDocument();
  expect(input).toHaveValue("");
});

test("an option highlighted with the arrow keys is selected on blur (#148)", async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  renderWithProviders(
    <Harness multiple={false} type={RemoteValues.CATEGORIES} initial="" onChange={onChange} />,
    { api: categories }
  );

  await user.click(screen.getByLabelText("Field"));
  expect(await screen.findByRole("option", { name: "News" })).toBeInTheDocument();
  await user.keyboard("{ArrowDown}");
  await user.tab();

  await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("News"));
});
