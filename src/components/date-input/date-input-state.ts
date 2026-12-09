import type { Dayjs } from "dayjs";
import { isWithinDateRange } from "@utils/date";

// What the field holds, judged by the text of its sections (day, month, year, hours...) and the
// value the picker reported for them:
// - empty: every section is blank, the user cleared the date;
// - valid: a whole date within the range the pickers accept, the form may keep it;
// - invalid: some sections are blank (the picker reports null then, as for an empty field), or the
//   date is outside the range, or a year is still being typed (2, 20, 202).
export type DateInputState = "empty" | "valid" | "invalid";

// A date the form may keep
export const isAcceptedDate = (value: Dayjs | null): value is Dayjs =>
  !!value && value.isValid() && isWithinDateRange(value);

export const getDateInputState = (sections: string[], value: Dayjs | null): DateInputState => {
  if (sections.every((section) => section === "")) return "empty";
  return isAcceptedDate(value) ? "valid" : "invalid";
};
