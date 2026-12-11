type GridFormatterParam = { value?: Date | string | null };

const getDateValue = (input: GridFormatterParam | Date | string | null) => {
  if (input instanceof Date || typeof input === "string") {
    return input;
  }
  return input?.value ?? null;
};

const DateValueFormatter = (input: GridFormatterParam | Date | string | null) => {
  const value = getDateValue(input);
  if (!value) return "-";

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
};

export default DateValueFormatter;
