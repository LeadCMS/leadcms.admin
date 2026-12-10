import { timezones } from "./constants";

const UTC_OFFSET_LABEL_PREFIX = /^\(UTC[^)]*\)\s*/;

/**
 * Formats a timezone offset in minutes as the prefix of an option label.
 * e.g. 180 → "(UTC+03:00)", -210 → "(UTC-03:30)", 0 → "(UTC+00:00)"
 */
const formatOffsetPrefix = (offsetMinutes: number): string => {
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, "0");
  const minutes = String(abs % 60).padStart(2, "0");
  return `(UTC${sign}${hours}:${minutes})`;
};

/**
 * One option per distinct UTC offset, in the order of first appearance in the
 * timezones constant. Core stores only the offset, so zones sharing it are
 * merged into one label: "(UTC+03:00) Baghdad / Moscow, St. Petersburg / Nairobi".
 */
export const timezoneOptions: { value: number; label: string }[] = (() => {
  const names = new Map<number, string[]>();
  for (const tz of timezones) {
    const name = tz.label.replace(UTC_OFFSET_LABEL_PREFIX, "");
    const group = names.get(tz.value);
    if (group) group.push(name);
    else names.set(tz.value, [name]);
  }
  return [...names].map(([value, zoneNames]) => ({
    value,
    label: `${formatOffsetPrefix(value)} ${zoneNames.join(" / ")}`,
  }));
})();

/**
 * Formats a timezone offset in minutes to a short UTC string.
 * e.g. 330 → "UTC+5:30", -300 → "UTC-5", 0 → "UTC+0"
 */
export const formatTimezoneShort = (offsetMinutes: number | null | undefined): string => {
  if (offsetMinutes == null) return "";
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return minutes ? `UTC${sign}${hours}:${String(minutes).padStart(2, "0")}` : `UTC${sign}${hours}`;
};

/**
 * Returns the label of the offset's option in timezoneOptions,
 * falling back to the short format.
 * e.g. 330 → "(UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi / Sri Jayawardenepura"
 */
export const formatTimezoneLong = (offsetMinutes: number | null | undefined): string => {
  if (offsetMinutes == null) return "";
  const tz = timezoneOptions.find((t) => t.value === offsetMinutes);
  return tz?.label || formatTimezoneShort(offsetMinutes);
};

/**
 * Returns both short and long timezone labels for a given
 * offset in minutes.
 */
export const getTimezoneInfo = (offsetMinutes: number | null | undefined) => ({
  short: formatTimezoneShort(offsetMinutes),
  long: formatTimezoneLong(offsetMinutes),
});
