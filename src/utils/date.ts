import dayjs, { type Dayjs } from "dayjs";

// ISO string of a valid date, null for a missing or invalid one. A date picker reports an invalid
// date while a value is being typed, and toISOString() throws a RangeError on it.
export const toIsoOrNull = (d: Dayjs | Date | null | undefined): string | null => {
  const date = d && "toDate" in d ? d.toDate() : d;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
};

// The range the date pickers accept (their default, see LocalizationProvider of MUI X): a date
// outside it is shown with an error, but dayjs still reports it as valid. The one place for the
// bounds, for the pickers (minDate, maxDate) and for the checks on what is saved or queried.
export const MIN_DATE = dayjs("1900-01-01");
export const MAX_DATE = dayjs("2099-12-31");

export const isWithinDateRange = (d: Dayjs): boolean =>
  !d.isBefore(MIN_DATE, "day") && !d.isAfter(MAX_DATE, "day");
