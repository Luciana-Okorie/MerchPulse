export type CsvPreview = {
  validRows: number;
  duplicates: number;
  rejectedRows: number;
  netAmount: number;
  errors: string[];
};

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseCsvRow(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);
  return rows;
}

export function previewFinancialCsv(text: string): CsvPreview {
  const rows = parseCsvRow(text.replace(/^\uFEFF/, ""));
  if (rows.length < 2) throw new Error("CSV must include a header and at least one data row.");

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const dateIndex = headers.indexOf("date");
  const categoryIndex = headers.indexOf("category");
  const amountIndex = headers.indexOf("amount");
  const referenceIndex = headers.indexOf("reference");
  if (dateIndex < 0 || categoryIndex < 0 || amountIndex < 0) {
    throw new Error("CSV requires date, category, and amount columns. Reference is optional.");
  }

  const seen = new Set<string>();
  const result: CsvPreview = { validRows: 0, duplicates: 0, rejectedRows: 0, netAmount: 0, errors: [] };
  for (const [index, row] of rows.slice(1).entries()) {
    const rowNumber = index + 2;
    const date = row[dateIndex] ?? "";
    const category = row[categoryIndex] ?? "";
    const amountText = row[amountIndex] ?? "";
    const amount = Number(amountText);
    if (row.length !== headers.length || !isValidDate(date) || !category || !amountText || !Number.isFinite(amount)) {
      result.rejectedRows += 1;
      if (result.errors.length < 5) result.errors.push(`Row ${rowNumber}: invalid date, category, or amount.`);
      continue;
    }

    const reference = referenceIndex < 0 ? "" : row[referenceIndex] ?? "";
    const key = reference ? `reference:${reference}` : `row:${date}|${category}|${amountText}`;
    if (seen.has(key)) {
      result.duplicates += 1;
      continue;
    }
    seen.add(key);
    result.validRows += 1;
    result.netAmount += amount;
  }

  return result;
}
