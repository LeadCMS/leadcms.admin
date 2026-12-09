import type { Dayjs } from "dayjs";

// ISO string of a valid date, null for a missing or invalid one. A date picker reports an invalid
// date while a value is being typed, and toISOString() throws a RangeError on it.
export const toIsoOrNull = (d: Dayjs | Date | null | undefined): string | null => {
  const date = d && "toDate" in d ? d.toDate() : d;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
};
