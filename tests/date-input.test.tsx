import { useState } from "react";
import { DateInput } from "@components/date-input";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

// A form around the field: it shows what it holds, and has another field to move the focus to.
const Form = ({
  initial,
  onChange,
}: {
  initial: string | null | undefined;
  onChange: jest.Mock;
}) => {
  const [value, setValue] = useState<string | null | undefined>(initial);
  return (
    <>
      <DateInput
        label="Published At"
        clearable
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <input aria-label="Other" />
      <output aria-label="Form value">{value ?? "none"}</output>
    </>
  );
};

const setup = (initial: string | null | undefined) => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  renderWithProviders(<Form initial={initial} onChange={onChange} />);
  const section = (name: RegExp) => screen.getByRole("spinbutton", { name });
  const fieldText = () =>
    screen
      .getAllByRole("spinbutton")
      .map((s) => s.textContent)
      .join("/");
  const leave = () => user.click(screen.getByLabelText("Other"));
  return { onChange, user, section, fieldText, leave };
};

const SAVED = "2025-03-01T00:00:00.000Z";

test("a year typed digit by digit shows its digits, the form gets the date (#145)", async () => {
  const { onChange, user, section, fieldText } = setup(null);
  await user.click(section(/month/i));
  await user.keyboard("0615");
  const steps: string[] = [];
  for (const digit of "2026") {
    await user.keyboard(digit);
    steps.push(fieldText());
  }
  expect(steps).toEqual(["06/15/0002", "06/15/0020", "06/15/0202", "06/15/2026"]);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(new Date(onChange.mock.calls[0][0]).getFullYear()).toBe(2026);
});

test("a deleted section is put back on leaving, the form keeps its date (#144)", async () => {
  const { onChange, user, section, fieldText, leave } = setup(SAVED);
  const before = fieldText();
  await user.click(section(/day/i));
  await user.keyboard("{Backspace}");
  expect(fieldText()).not.toBe(before);
  await leave();
  await waitFor(() => expect(fieldText()).toBe(before));
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Form value")).toHaveTextContent(SAVED);
});

test("a year being typed is put back when the field is left (#145)", async () => {
  const { onChange, user, section, fieldText, leave } = setup(SAVED);
  const before = fieldText();
  await user.click(section(/year/i));
  await user.keyboard("{Backspace}2");
  await leave();
  await waitFor(() => expect(fieldText()).toBe(before));
  expect(onChange).not.toHaveBeenCalled();
});

test("a date outside the range never reaches the form and is put back (#144)", async () => {
  const { onChange, user, section, fieldText, leave } = setup(SAVED);
  const before = fieldText();
  await user.click(section(/year/i));
  await user.keyboard("1800");
  await leave();
  await waitFor(() => expect(fieldText()).toBe(before));
  expect(onChange).not.toHaveBeenCalled();
});

test("a field without a saved date is emptied when left half-typed (#144)", async () => {
  const { onChange, user, section, fieldText, leave } = setup(null);
  const empty = fieldText();
  await user.click(section(/month/i));
  await user.keyboard("06");
  await leave();
  await waitFor(() => expect(fieldText()).toBe(empty));
  expect(onChange).not.toHaveBeenCalled();
});

test("a field emptied section by section clears the date (#144)", async () => {
  const { onChange, user, section, leave } = setup(SAVED);
  for (const name of [/day/i, /month/i, /year/i]) {
    await user.click(section(name));
    await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
  }
  await leave();
  await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  expect(screen.getByLabelText("Form value")).toHaveTextContent("none");
});

test("a field emptied section by section clears the date without leaving it (#144)", async () => {
  const { onChange, user, section } = setup(SAVED);
  for (const name of [/day/i, /month/i, /year/i]) {
    await user.click(section(name));
    await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
  }
  await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  expect(screen.getByLabelText("Form value")).toHaveTextContent("none");
});

test("a day picked in the calendar over a half-typed field is kept (#144)", async () => {
  const { onChange, user, section } = setup(null);
  await user.click(section(/month/i));
  await user.keyboard("06");
  const monthSection = section(/month/i);
  await user.click(screen.getByRole("button", { name: /choose date/i }));
  const day = await screen.findByRole("gridcell", { name: "15" });
  await user.click(day);
  await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
  const picked = new Date(onChange.mock.calls[0][0]);
  expect(picked.getDate()).toBe(15);
  await waitFor(() => expect(screen.getByLabelText("Form value")).not.toHaveTextContent("none"));
  const dayAfter = screen.getByRole("spinbutton", { name: /day/i, hidden: true });
  expect(dayAfter).toHaveTextContent("15");
  // the field was not started afresh
  expect(monthSection).toBeInTheDocument();
  expect(onChange).toHaveBeenCalledTimes(1);
});

test("an undefined value is not changed by focusing and leaving the field (#144)", async () => {
  const { onChange, user, section, leave } = setup(undefined);
  await user.click(section(/month/i));
  await leave();
  expect(onChange).not.toHaveBeenCalled();
});

test("Clear in the calendar after a deleted section clears the date (#144)", async () => {
  const { onChange, user, section } = setup(SAVED);
  await user.click(section(/month/i));
  await user.keyboard("{Backspace}");
  await user.click(screen.getByRole("button", { name: /choose date/i }));
  await user.click(await screen.findByRole("button", { name: /^clear$/i }));
  await waitFor(() => expect(onChange).toHaveBeenCalledWith(null));
  expect(screen.getByLabelText("Form value")).toHaveTextContent("none");
  // (the closing calendar still hides the rest of the page from the accessibility tree)
  const sections = screen.getAllByRole("spinbutton", { hidden: true });
  await waitFor(() => expect(sections.map((s) => s.textContent).join("/")).toBe("MM/DD/YYYY"));
});
