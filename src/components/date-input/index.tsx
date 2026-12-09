import { useEffect, useRef, useState } from "react";
import type { TextFieldProps } from "@mui/material";
import { DateField, DatePicker, DateTimePicker } from "@mui/x-date-pickers";
import type { FieldRef } from "@mui/x-date-pickers/models";
import dayjs, { type Dayjs } from "dayjs";
import { MAX_DATE, MIN_DATE, toIsoOrNull } from "@utils/date";
import { getDateInputState, isAcceptedDate } from "./date-input-state";

const toDayjsOrNull = (value: string | null | undefined) => (value ? dayjs(value) : null);

export interface DateInputProps {
  label: string;
  // ISO string of the date the form holds
  value?: string | null;
  // Called with a whole date within the range, or with null when the field is cleared
  onChange: (value: string | null) => void;
  // date: a date picker; dateTime: a date and time picker; field: a date field without a calendar
  kind?: "date" | "dateTime" | "field";
  format?: string;
  disabled?: boolean;
  // Adds a Clear button to the calendar
  clearable?: boolean;
  textField?: Pick<TextFieldProps, "fullWidth" | "size" | "helperText">;
}

// A date picker that tells the form only about a whole, valid date or a cleared field. While the
// user types, the field holds dates the form must not get: a year typed digit by digit (2, 20,
// 202), a section deleted to be typed again, a date outside the range. The picker keeps its own
// value meanwhile (a controlled picker that gets such a date back resets the section being typed),
// and once the user leaves the field, or opens or closes the calendar, a date left unfinished is
// replaced by the one the form holds.
export const DateInput = ({
  label,
  value,
  onChange,
  kind = "date",
  format,
  disabled,
  clearable,
  textField,
}: DateInputProps) => {
  const [draft, setDraft] = useState<Dayjs | null>(toDayjsOrNull(value));
  // Bumped to start the field afresh, for a field whose sections cannot be reset by a new value
  const [fieldKey, setFieldKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  // The sections (day, month, year...) as typed: the reported value cannot tell a deleted section
  // from a cleared field, both are null
  const fieldRef = useRef<FieldRef<Dayjs | null>>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const valueRef = useRef(value);
  valueRef.current = value;
  const openRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  // The form value changed from outside (loaded, saved, reset): show it
  useEffect(() => {
    if (toIsoOrNull(draftRef.current) !== (value ?? null)) setDraft(toDayjsOrNull(value));
  }, [value]);

  // The form value is updated here, not only on render, so a value committed twice in one tick is
  // reported once.
  const commit = (next: string | null) => {
    if (next === (valueRef.current ?? null)) return;
    valueRef.current = next;
    onChange(next);
  };

  const getState = () =>
    getDateInputState(
      fieldRef.current?.getSections().map((section) => section.value) ?? [],
      draftRef.current
    );

  // Leaving the field: a cleared field is committed, an unfinished date gives way to the form's
  const settle = ({ restart }: { restart: boolean }) => {
    const state = getState();
    if (state === "empty") commit(null);
    if (state !== "invalid") return;
    const restored = toDayjsOrNull(valueRef.current);
    if (restored) {
      // a new value makes the field show its sections again
      setDraft(restored);
    } else if (restart) {
      // the field's value is null already, so only a new field drops the typed sections
      setDraft(null);
      setFieldKey((key) => key + 1);
    }
  };

  const handleChange = (next: Dayjs | null) => {
    setDraft(next);
    // null comes both for a cleared field and for a deleted section, and only the first deleted
    // section reports it: a cleared field is found by handleKeyUp, an unfinished date waits for
    // leaving the field
    if (isAcceptedDate(next)) commit(toIsoOrNull(next));
  };

  // The sections are updated by the time a key is released, also when the picker reported nothing
  // for the last deleted section: the form must not keep the old date of a field that shows none
  // (saving does not move the focus out of the field)
  const handleKeyUp = () => {
    if (getState() === "empty") commit(null);
  };

  const handleBlur = (event: React.FocusEvent) => {
    // focus moving between sections, to the calendar button or into the open calendar
    if (openRef.current || containerRef.current?.contains(event.relatedTarget as Node | null)) {
      return;
    }
    settle({ restart: true });
  };

  const common = {
    label,
    format,
    disabled,
    value: draft,
    minDate: MIN_DATE,
    maxDate: MAX_DATE,
    onChange: handleChange,
  };

  const pickerProps = {
    ...common,
    // a Clear in the calendar would do nothing for an unfinished date (its value is null already)
    onOpen: () => {
      openRef.current = true;
      settle({ restart: false });
    },
    // The calendar reports a picked day, or Clear, in the same tick as its closing, before the
    // field shows it: settling waits for the next tick to see the field as it is then
    onClose: () => {
      openRef.current = false;
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(() => settle({ restart: true }));
    },
    slotProps: {
      field: { unstableFieldRef: fieldRef },
      textField,
      ...(clearable && { actionBar: { actions: ["clear" as const] } }),
    },
  };

  return (
    <div ref={containerRef} onBlur={handleBlur} onKeyUp={handleKeyUp}>
      {kind === "field" && (
        <DateField key={fieldKey} {...common} {...textField} unstableFieldRef={fieldRef} />
      )}
      {kind === "date" && <DatePicker key={fieldKey} {...pickerProps} />}
      {kind === "dateTime" && <DateTimePicker key={fieldKey} {...pickerProps} />}
    </div>
  );
};
