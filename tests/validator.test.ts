import { DtoField } from "@components/generic-components";
import { validate } from "@components/generic-components/edit-components/validator";

const field = (overrides: Partial<DtoField>): DtoField => ({
  editable: true,
  required: false,
  hide: false,
  name: "name",
  label: "Name",
  type: "string",
  ...overrides,
});

describe("validate", () => {
  it("reports an empty and an over-long value for a field with both limits (#111, #123)", () => {
    const fields = [field({ nullable: true, minLength: 1, maxLength: 255 })];

    expect(validate(fields, { name: "" }).errors?.name).toBeDefined();
    expect(validate(fields, { name: "x".repeat(256) }).errors?.name).toBeDefined();
    expect(validate(fields, { name: "x".repeat(255) }).errors).toBeUndefined();
    expect(validate(fields, { name: "a" }).errors).toBeUndefined();
  });

  it("keeps a nullable string with limits nullable (#111, #123)", () => {
    const fields = [field({ nullable: true, minLength: 1, maxLength: 255 })];

    expect(validate(fields, { name: null }).errors).toBeUndefined();
  });

  it("checks the pattern together with the limits (#111, #123)", () => {
    const fields = [field({ minLength: 1, maxLength: 5, pattern: "^[a-z]+$" })];

    expect(validate(fields, { name: "" }).errors?.name).toBeDefined();
    expect(validate(fields, { name: "abcdef" }).errors?.name).toBeDefined();
    expect(validate(fields, { name: "ab1" }).errors?.name).toBeDefined();
    expect(validate(fields, { name: "abc" }).errors).toBeUndefined();
  });
});
