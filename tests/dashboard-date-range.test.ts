import dayjs from "dayjs";
import { getQuery } from "@features/dashboard/date-range";

describe("dashboard custom date range", () => {
  // The date picker reports an invalid Dayjs while a year is being typed ("2", "20", "202").
  const typing = dayjs("invalid");
  const valid = dayjs("2025-03-01T00:00:00.000Z");

  it("getQuery returns null for a custom range with an invalid start or end (#167)", () => {
    expect(getQuery("custom", "Week", typing, valid)).toBeNull();
    expect(getQuery("custom", "Week", valid, typing)).toBeNull();
  });

  it("getQuery returns null for a date outside the range the pickers accept (#167)", () => {
    // Year 232 is a valid date, but the pickers flag it and core cannot compute with it.
    expect(getQuery("custom", "Week", dayjs("0232-01-15"), valid)).toBeNull();
    expect(getQuery("custom", "Week", valid, dayjs("2222-11-11"))).toBeNull();
  });

  it("getQuery returns null for a custom range with a missing start or end (#167)", () => {
    expect(getQuery("custom", "Week", null, valid)).toBeNull();
    expect(getQuery("custom", "Week", valid, null)).toBeNull();
  });

  it("getQuery builds the query for a valid custom range (#167)", () => {
    expect(getQuery("custom", "Week", valid, dayjs("2025-04-01T00:00:00.000Z"))).toEqual({
      From: "2025-03-01T00:00:00.000Z",
      To: "2025-04-01T00:00:00.000Z",
      GroupBy: "Week",
    });
  });
});
