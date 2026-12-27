export async function downloadAccountingExcel(input: {
  fileName: string;
  sheetName: string;
  rows: Array<Array<string | number>>;
  extraSheets?: Array<{ name: string; rows: Array<Array<string | number>> }>;
}) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  book.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(input.rows), input.sheetName.slice(0, 31));
  for (const sheet of input.extraSheets || []) {
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(sheet.rows), sheet.name.slice(0, 31));
  }
  XLSX.writeFile(book, input.fileName);
}

export function downloadAccountingCsv(fileName: string, rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => {
    const text = String(value ?? "");
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const body = rows.map((row) => row.map(escape).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
