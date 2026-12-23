import assert from "node:assert/strict";
import test from "node:test";
import { previewFinancialCsv } from "./csv";

test("CSV preview totals valid rows and detects repeated references", () => {
  const preview = previewFinancialCsv(
    "date,category,amount,reference\r\n2026-01-02,Sales,125.50,ord-1\r\n2026-01-02,Sales,125.50,ord-1\r\n2026-01-03,Fees,-5,fee-1",
  );
  assert.equal(preview.validRows, 2);
  assert.equal(preview.duplicates, 1);
  assert.equal(preview.rejectedRows, 0);
  assert.equal(preview.netAmount, 120.5);
});

test("CSV preview rejects invalid dates, malformed rows, and missing headers", () => {
  const preview = previewFinancialCsv("date,category,amount\n2026-02-31,Sales,12\n2026-03-01,Fees\n");
  assert.equal(preview.validRows, 0);
  assert.equal(preview.rejectedRows, 2);
  assert.throws(() => previewFinancialCsv("name,total\nStore,12"), /requires date, category, and amount/);
});

test("CSV parsing handles quoted commas and escaped quotes", () => {
  const preview = previewFinancialCsv('date,category,amount,reference\n2026-01-01,"Shipping, express",12,"r""1"');
  assert.equal(preview.validRows, 1);
  assert.equal(preview.netAmount, 12);
});
