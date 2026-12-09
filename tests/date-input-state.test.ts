import dayjs from "dayjs";
import { getDateInputState } from "@components/date-input/date-input-state";

describe("getDateInputState", () => {
  it("is empty when every section is blank, whatever the picker reported (#144)", () => {
    expect(getDateInputState(["", "", ""], null)).toBe("empty");
    expect(getDateInputState(["", "", "", "", ""], null)).toBe("empty");
  });

  it("is invalid when a section is blank, though the picker reports null (#144)", () => {
    expect(getDateInputState(["06", "", "2026"], null)).toBe("invalid");
    expect(getDateInputState(["", "", "2026"], null)).toBe("invalid");
    expect(getDateInputState(["06", "15", "2026", "", "30"], null)).toBe("invalid");
  });

  it("is invalid while a year is being typed (#145)", () => {
    expect(getDateInputState(["06", "15", "0002"], dayjs("2026-06-15").year(2))).toBe("invalid");
    expect(getDateInputState(["06", "15", "0202"], dayjs("2026-06-15").year(202))).toBe("invalid");
  });

  it("is invalid outside the range the pickers accept (#144)", () => {
    expect(getDateInputState(["06", "15", "1800"], dayjs("1800-06-15"))).toBe("invalid");
    expect(getDateInputState(["06", "15", "2100"], dayjs("2100-06-15"))).toBe("invalid");
  });

  it("is valid for a whole date within the range (#144)", () => {
    expect(getDateInputState(["01", "01", "1900"], dayjs("1900-01-01"))).toBe("valid");
    expect(getDateInputState(["06", "15", "2026"], dayjs("2026-06-15"))).toBe("valid");
    expect(getDateInputState(["06", "15", "2026", "10", "30"], dayjs("2026-06-15T10:30"))).toBe(
      "valid"
    );
  });
});
