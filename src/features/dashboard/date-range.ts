import dayjs, { type Dayjs } from "dayjs";
import { toIsoOrNull } from "@utils/date";

// The range the date pickers accept (their default). Core cannot compute with a date far outside it
// ("un-representable DateTime"), so a custom range is not requested for such a date.
export const MIN_DATE = dayjs("1900-01-01");
export const MAX_DATE = dayjs("2099-12-31");

const toQueryIso = (d: Dayjs | null) =>
  d && !d.isBefore(MIN_DATE, "day") && !d.isAfter(MAX_DATE, "day") ? toIsoOrNull(d) : null;

export type TimeRange =
  | "24h"
  | "7d"
  | "30d"
  | "90d"
  | "6m"
  | "1y"
  | "2y"
  | "3y"
  | "5y"
  | "10y"
  | "all"
  | "custom";
export type GroupBy = "Day" | "Week" | "Month" | "Quarter" | "Year";

const nowIso = () => new Date().toISOString();
const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};
export const getQuery = (
  range: TimeRange,
  groupBy: GroupBy,
  from: Dayjs | null,
  to: Dayjs | null
) => {
  if (range === "custom") {
    const fromIso = toQueryIso(from);
    const toIso = toQueryIso(to);
    if (!fromIso || !toIso) return null;
    return { From: fromIso, To: toIso, GroupBy: groupBy };
  }
  switch (range) {
    case "24h":
      return { From: addDays(-1), To: nowIso(), GroupBy: groupBy };
    case "7d":
      return { From: addDays(-7), To: nowIso(), GroupBy: groupBy };
    case "30d":
      return { From: addDays(-30), To: nowIso(), GroupBy: groupBy };
    case "90d":
      return { From: addDays(-90), To: nowIso(), GroupBy: groupBy };
    case "6m":
      return { From: addDays(-182), To: nowIso(), GroupBy: groupBy };
    case "1y":
      return { From: addDays(-365), To: nowIso(), GroupBy: groupBy };
    case "2y":
      return { From: addDays(-365 * 2), To: nowIso(), GroupBy: groupBy };
    case "3y":
      return { From: addDays(-365 * 3), To: nowIso(), GroupBy: groupBy };
    case "5y":
      return { From: addDays(-365 * 5), To: nowIso(), GroupBy: groupBy };
    case "10y":
      return { From: addDays(-365 * 10), To: nowIso(), GroupBy: groupBy };
    case "all":
      // Approximate "All Time" as last 35 years per requirement
      return { From: addDays(-365 * 35), To: nowIso(), GroupBy: groupBy };
  }
  return null;
};
