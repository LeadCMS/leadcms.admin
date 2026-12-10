import type { RowHook } from "react-spreadsheet-import/types/types";

interface Validation {
  rule: string;
  errorMessage: string;
  level: string;
}

const alternativeMatches: Record<string, string[]> = {
  firstName: ["first name", "first"],
  lastName: ["last name", "last"],
  email: ["email address"],
  companyName: ["Office", "Work"],
  address1: ["address 1"],
  address2: ["address 2"],
  zip: ["zip code"],
  createdByIp: ["ip address", "ip", "ipaddress", "IP Address", "IP"],
  phone: ["Telephone no", "Telephone number", "Phone number"],
  website: ["website address"],
  country: ["country name"],
  timezone: ["time zone", "TimezoneOffset"],
  language: ["lang", "language name", "language code"],
  createdAt: ["created at", "created date", "Date", "Created Time", "Created"],
  updatedAt: ["updated at", "updated date", "Updated Time", "Updated"],
};

const getAlternatives = (key: string, title: string) => {
  const alternatives = alternativeMatches[key] ? alternativeMatches[key].slice() : [];

  alternatives.push(key);
  if (title) {
    alternatives.push(title);
  }

  return alternatives;
};

const buildValidations = (key: string, property: any) => {
  const validations: Validation[] = [];
  const required = property.nullable === true ? false : true;
  const isUnique = property["x-unique"];

  if (required) {
    validations.push({
      rule: "required",
      errorMessage: `${property.title ?? key} is required`,
      level: "error",
    });
  }

  if (isUnique) {
    validations.push({
      rule: "unique",
      errorMessage: `${property.title ?? key} must contain unique values`,
      level: "error",
    });
  }

  return validations;
};

const typeMapping: Record<string, string> = {
  string: "input",
  integer: "input",
  boolean: "checkbox",
  enum: "select",
  array: "input",
};

export const getImportFields = (importModel: any) => {
  const importContactFields = Object.keys(importModel)
    .map((key) => {
      const property = importModel[key];

      if (!property.type) {
        return; // skip the field if property.type is undefined
      }

      const importType = typeMapping[property.type] ? typeMapping[property.type] : "input";
      let example = property.example ? property.example : "string";

      if (example instanceof Array || example instanceof Object) {
        example = JSON.stringify(example);
      }

      const alternatives = getAlternatives(key, property.title);
      const title = property.title ? property.title : key;
      const validations = buildValidations(key, property);

      return {
        key,
        label: title,
        alternateMatches: alternatives,
        fieldType: {
          type: importType,
        },
        example: example,
        validations: validations,
      };
    })
    .filter(Boolean);

  return importContactFields;
};

const getArrayKeys = (importModel: any): string[] =>
  Object.keys(importModel ?? {}).filter(
    (key) => importModel[key]?.type === "array" && importModel[key]?.items?.type === "string"
  );

const splitArrayCell = (cell: string) =>
  cell
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/**
 * A spreadsheet cell is always a string, but an array of strings in the import model (for example
 * `tags`) must reach the API as an array: split the cell on commas, trim the parts and drop the
 * empty ones. A cell with nothing left becomes `undefined`.
 */
export const convertImportRows = (importModel: any, rows: Record<string, any>[]) => {
  const arrayKeys = getArrayKeys(importModel);

  if (arrayKeys.length === 0) {
    return rows;
  }

  return rows.map((row) => {
    const converted = { ...row };

    arrayKeys.forEach((key) => {
      const cell = row[key];

      if (typeof cell !== "string") {
        return;
      }

      const items = splitArrayCell(cell);

      converted[key] = items.length > 0 ? items : undefined;
    });

    return converted;
  });
};

/**
 * Row hook for the "Validate data" step: shows an array cell the way `convertImportRows` will split
 * it (`"vip, wholesale,, "` becomes `"vip,wholesale"`, a cell with nothing left becomes `""`) and,
 * when it makes several parts, says so in a note.
 */
export const createArrayCellsRowHook = (importModel: any): RowHook<string> => {
  const arrayKeys = getArrayKeys(importModel);

  return (row, addError) => {
    const result = { ...row };

    arrayKeys.forEach((key) => {
      const cell = row[key];

      if (typeof cell !== "string") {
        return;
      }

      const items = splitArrayCell(cell);

      result[key] = items.join(",");

      if (items.length === 0) {
        return;
      }

      if (items.length > 1) {
        addError(key, {
          message: `Will be imported as ${items.length} values: ${items.join(", ")}`,
          level: "info",
        });
      }
    });

    return result;
  };
};
