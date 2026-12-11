import { CsvImport } from "@components/spreadsheet-import";
import { getModelByName } from "@lib/network/swagger-models";
import { convertImportRows, createArrayCellsRowHook } from "utils/import-file-helper";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

let lastRowHook: any;

jest.mock("react-spreadsheet-import", () => ({
  ReactSpreadsheetImport: ({ onSubmit, rowHook }: any) => {
    lastRowHook = rowHook;
    return (
      <button
        onClick={() =>
          onSubmit({
            validData: [
              { refNo: "R-1", currency: "USD", tags: "vip, wholesale,, " },
              { refNo: "R-2", tags: "" },
            ],
            invalidData: [],
            all: [],
          })
        }
      >
        Submit rows
      </button>
    );
  },
}));

const orderImportModel = () => getModelByName("order");

describe("convertImportRows", () => {
  it("splits the cells of array fields on commas, trims them and drops empties (#204)", () => {
    const rows = convertImportRows(orderImportModel(), [
      { refNo: "R-1", tags: "vip, wholesale,, " },
      { refNo: "R-2", tags: "" },
      { refNo: "R-3" },
    ]);

    expect(rows[0]).toEqual({ refNo: "R-1", tags: ["vip", "wholesale"] });
    expect(rows[1].tags).toBeUndefined();
    expect(rows[2].tags).toBeUndefined();
  });

  it("sends a cell with nothing left after the split as undefined (#204)", () => {
    const rows = convertImportRows(orderImportModel(), [
      { refNo: "R-1", tags: " , " },
      { refNo: "R-2", tags: "," },
    ]);

    expect(rows[0].tags).toBeUndefined();
    expect(rows[1].tags).toBeUndefined();
  });

  it("leaves the cells of arrays of objects alone (#204)", () => {
    const model = {
      dnsRecords: { type: "array", items: { $ref: "#/components/schemas/DnsRecord" } },
    };

    expect(convertImportRows(model, [{ dnsRecords: "a,b" }])[0].dnsRecords).toBe("a,b");
  });

  it("leaves the cells of other fields as they are (#204)", () => {
    const rows = convertImportRows(orderImportModel(), [{ refNo: "a,b", exchangeRate: "1" }]);

    expect(rows[0]).toEqual({ refNo: "a,b", exchangeRate: "1" });
  });
});

describe("createArrayCellsRowHook", () => {
  const hook = () => createArrayCellsRowHook(orderImportModel());

  it("shows the cell as it will be split and says how many parts it makes (#204)", () => {
    const addError = jest.fn();

    const row = hook()({ refNo: "R-1", tags: "vip, wholesale,, " }, addError, []);

    expect(row).toEqual({ refNo: "R-1", tags: "vip,wholesale" });
    expect(addError).toHaveBeenCalledTimes(1);
    expect(addError).toHaveBeenCalledWith(
      "tags",
      expect.objectContaining({ level: "info", message: expect.stringContaining("vip, wholesale") })
    );
  });

  it("keeps a cell with one part and adds no note (#204)", async () => {
    const addError = jest.fn();

    const row = await hook()({ refNo: "R-1", tags: " vip " }, addError, []);

    expect(row.tags).toBe("vip");
    expect(addError).not.toHaveBeenCalled();
  });

  it("shows a cell that splits into nothing as empty, the way it is sent (#204)", () => {
    const addError = jest.fn();

    const row = hook()({ refNo: "R-1", tags: " , " }, addError, []);

    expect(row).toEqual({ refNo: "R-1", tags: "" });
    expect(addError).not.toHaveBeenCalled();
  });

  it("does not touch an empty cell or the other fields (#204)", () => {
    const addError = jest.fn();

    expect(hook()({ refNo: "a,b", tags: "" }, addError, [])).toEqual({ refNo: "a,b", tags: "" });
    expect(hook()({ refNo: "a,b" }, addError, [])).toEqual({ refNo: "a,b" });
    expect(addError).not.toHaveBeenCalled();
  });
});

describe("CsvImport", () => {
  it("gives the spreadsheet the row hook for the array cells (#204)", async () => {
    renderWithProviders(
      <CsvImport
        isOpen
        onClose={jest.fn()}
        onUpload={jest.fn()}
        object={orderImportModel()}
        endRoute="orders"
      />
    );

    await screen.findByText("Submit rows");

    expect(lastRowHook({ tags: "a, b" }, jest.fn(), []).tags).toBe("a,b");
  });

  it("passes the Tags cell to onUpload as an array (#204)", async () => {
    const onUpload = jest.fn();
    renderWithProviders(
      <CsvImport
        isOpen
        onClose={jest.fn()}
        onUpload={onUpload}
        object={orderImportModel()}
        endRoute="orders"
      />
    );

    await userEvent.click(await screen.findByText("Submit rows"));

    await waitFor(() => expect(onUpload).toHaveBeenCalled());
    const rows = onUpload.mock.calls[0][0].validData;
    expect(rows[0].tags).toEqual(["vip", "wholesale"]);
    expect(rows[1].tags).toBeUndefined();
  });
});
