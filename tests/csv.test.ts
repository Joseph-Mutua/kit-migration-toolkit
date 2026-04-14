import { describe, expect, it } from "vitest";
import { parseCsvText } from "../src/csv/parser.js";
import { stringifyCsv } from "../src/csv/writer.js";

describe("CSV IO", () => {
  it("parses quoted cells and records physical row numbers", () => {
    const rows = parseCsvText('EMAIL,FNAME,TAGS\nanna@example.test,Anna,"AI,newsletter"\n');
    expect(rows).toEqual([
      {
        rowNumber: 2,
        raw: { EMAIL: "anna@example.test", FNAME: "Anna", TAGS: "AI,newsletter" },
      },
    ]);
  });

  it("round-trips commas, quotes, and newlines", () => {
    const output = stringifyCsv(["email", "note"], [
      { email: "a@example.test", note: 'comma, quote " and\nnewline' },
    ]);
    expect(parseCsvText(output)[0]?.raw).toEqual({
      email: "a@example.test",
      note: 'comma, quote " and\nnewline',
    });
  });
});

