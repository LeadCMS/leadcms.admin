import { timezones } from "../src/utils/constants";
import { formatTimezoneLong, timezoneOptions } from "../src/utils/timezone-helpers";

const zoneName = (label: string) => label.replace(/^\(UTC[^)]*\)\s*/, "");

test("Timezones: the options have one entry per distinct offset (#188)", () => {
  const distinct = new Set(timezones.map((t) => t.value));
  expect(timezoneOptions).toHaveLength(distinct.size);
  expect(new Set(timezoneOptions.map((o) => o.value)).size).toBe(timezoneOptions.length);
});

test("Timezones: every zone name appears in the label of its offset (#188)", () => {
  for (const tz of timezones) {
    const option = timezoneOptions.find((o) => o.value === tz.value);
    expect(option?.label).toContain(zoneName(tz.label));
  }
});

test("Timezones: every label starts with its offset as (UTC±hh:mm) (#188)", () => {
  expect(timezoneOptions.find((o) => o.value === 0)?.label).toMatch(/^\(UTC\+00:00\) /);
  for (const option of timezoneOptions) {
    const sign = option.value >= 0 ? "+" : "-";
    const abs = Math.abs(option.value);
    const hh = String(Math.floor(abs / 60)).padStart(2, "0");
    const mm = String(abs % 60).padStart(2, "0");
    expect(option.label.startsWith(`(UTC${sign}${hh}:${mm}) `)).toBe(true);
  }
});

test("Timezones: the long format of 180 names Moscow (#188)", () => {
  expect(formatTimezoneLong(180)).toContain("Moscow");
});
