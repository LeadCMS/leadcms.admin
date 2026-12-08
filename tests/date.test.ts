import dayjs from "dayjs";
import { toIsoOrNull } from "@utils/date";

describe("toIsoOrNull", () => {
  it("returns null for an invalid Dayjs or an Invalid Date instead of throwing (#167)", () => {
    expect(toIsoOrNull(dayjs("invalid"))).toBeNull();
    expect(toIsoOrNull(new Date(NaN))).toBeNull();
  });

  it("returns null for a missing date (#167)", () => {
    expect(toIsoOrNull(null)).toBeNull();
    expect(toIsoOrNull(undefined)).toBeNull();
  });

  it("returns the ISO string of a valid Dayjs or Date (#167)", () => {
    expect(toIsoOrNull(dayjs("2025-03-01T00:00:00.000Z"))).toBe("2025-03-01T00:00:00.000Z");
    expect(toIsoOrNull(new Date("2025-03-01T00:00:00.000Z"))).toBe("2025-03-01T00:00:00.000Z");
  });
});
