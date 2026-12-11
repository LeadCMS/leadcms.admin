import { EnumEdit } from "@components/generic-components/edit-components/enum-edit";
import { DictionaryEdit } from "@components/generic-components/edit-components/dictionary-edit";
import { DictItem } from "@components/generic-components";
import { renderWithProviders, screen, userEvent } from "./test-utils";

const base = { key: "field", label: "Field", disabled: false, required: false, value: null };
const enumOptions = ["Draft", "Final"];
const dictOptions: DictItem[] = [{ value: 1, displayText: "First" }];

// The edit components take `key` as a plain prop, so they are called as functions rather than
// spread into JSX (React reserves `key` there), inside a fragment that makes their node an element.
test("a hovered enum option is not selected by a click outside (#148)", async () => {
  const user = userEvent.setup();
  const onChangeValue = jest.fn();
  renderWithProviders(<>{EnumEdit({ ...base, valueOptions: enumOptions, onChangeValue })}</>);

  await user.click(screen.getByLabelText("Field"));
  await user.hover(await screen.findByRole("option", { name: "Draft" }));
  await user.click(document.body);

  expect(onChangeValue).not.toHaveBeenCalled();
});

test("free text typed into an enum field is kept when the input blurs (#148)", async () => {
  const user = userEvent.setup();
  const onChangeValue = jest.fn();
  renderWithProviders(<>{EnumEdit({ ...base, valueOptions: enumOptions, onChangeValue })}</>);

  await user.type(screen.getByLabelText("Field"), "Custom");
  await user.click(document.body);

  expect(onChangeValue).toHaveBeenLastCalledWith("Custom");
});

test("a hovered dictionary option is not selected by a click outside (#148)", async () => {
  const user = userEvent.setup();
  const onChangeValue = jest.fn();
  renderWithProviders(<>{DictionaryEdit({ ...base, valueOptions: dictOptions, onChangeValue })}</>);

  await user.click(screen.getByLabelText("Field"));
  await user.hover(await screen.findByRole("option", { name: "First" }));
  await user.click(document.body);

  expect(onChangeValue).not.toHaveBeenCalled();
});
