import { parseExcelFile } from "@/app/lib/productExcelImport";

export type StocktakeWarehouseKey =
  | "product"
  | "raw"
  | "produced_final"
  | "produced_semi"
  | "consumable";

export type StocktakeExcelRow = {
  warehouse: StocktakeWarehouseKey;
  id: number;
  name: string;
  warehouseLabel: string;
  unitLabel: string;
  systemQty: number;
  actualQty: number | null;
};

export type StocktakeApplyItem = {
  warehouse: StocktakeWarehouseKey;
  id: number;
  actual_qty: number;
  name?: string;
  systemQty?: number;
  delta?: number;
};

const WAREHOUSE_KEYS: StocktakeWarehouseKey[] = [
  "product",
  "raw",
  "produced_final",
  "produced_semi",
  "consumable",
];

const HEADER = {
  warehouseKey: "کد انبار",
  id: "شناسه",
  name: "نام",
  warehouse: "انبار",
  unit: "واحد",
  systemQty: "موجودی سیستم",
  actualQty: "موجودی واقعی",
} as const;

function normalizeHeader(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function parseNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/,/g, "")
    .replace(/٫/g, ".")
    .replace(/[^\d.-]/g, "");
  if (!normalized || normalized === "-" || normalized === ".") return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function isWarehouseKey(value: string): value is StocktakeWarehouseKey {
  return WAREHOUSE_KEYS.includes(value as StocktakeWarehouseKey);
}

export async function downloadStocktakeExcel(input: {
  rows: Array<{
    warehouse: StocktakeWarehouseKey;
    id: number;
    name: string;
    warehouseLabel: string;
    unitLabel: string;
    qty: number;
  }>;
  hideStock: boolean;
  fileName?: string;
}): Promise<void> {
  const XLSX = await import("xlsx");
  const header = [
    HEADER.warehouseKey,
    HEADER.id,
    HEADER.name,
    HEADER.warehouse,
    HEADER.unit,
    HEADER.systemQty,
    HEADER.actualQty,
  ];
  const data = input.rows.map((row) => [
    row.warehouse,
    row.id,
    row.name,
    row.warehouseLabel,
    row.unitLabel,
    input.hideStock ? "" : row.qty,
    "",
  ]);
  const sheet = XLSX.utils.aoa_to_sheet([header, ...data]);
  sheet["!cols"] = [
    { wch: 16 },
    { wch: 10 },
    { wch: 28 },
    { wch: 24 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
  ];
  const book = XLSX.utils.book_new();
  book.Workbook = book.Workbook || {};
  book.Workbook.Views = [{ RTL: true }];
  XLSX.utils.book_append_sheet(book, sheet, "انبارداری");
  XLSX.writeFile(book, input.fileName || `انبارداری-${Date.now()}.xlsx`);
}

export async function parseStocktakeExcel(file: File): Promise<StocktakeApplyItem[]> {
  const parsed = await parseExcelFile(file);
  const headerMap = new Map(parsed.headers.map((h) => [normalizeHeader(h), h]));

  const warehouseCol = headerMap.get(HEADER.warehouseKey) || headerMap.get("warehouse") || headerMap.get("کد انبار");
  const idCol = headerMap.get(HEADER.id) || headerMap.get("id") || headerMap.get("شناسه");
  const actualCol =
    headerMap.get(HEADER.actualQty) ||
    headerMap.get("actual_qty") ||
    headerMap.get("موجودی واقعی");
  const nameCol = headerMap.get(HEADER.name) || headerMap.get("نام");
  const systemCol =
    headerMap.get(HEADER.systemQty) ||
    headerMap.get("system_qty") ||
    headerMap.get("موجودی سیستم");

  if (!warehouseCol || !idCol || !actualCol) {
    throw new Error(
      `ستون‌های لازم یافت نشد. باید «${HEADER.warehouseKey}»، «${HEADER.id}» و «${HEADER.actualQty}» باشد.`,
    );
  }

  const items: StocktakeApplyItem[] = [];
  for (const row of parsed.rows) {
    const warehouseRaw = String(row[warehouseCol] ?? "").trim();
    const id = parseNumber(row[idCol]);
    const actual = parseNumber(row[actualCol]);
    if (!warehouseRaw && id == null && actual == null) continue;
    if (!isWarehouseKey(warehouseRaw)) {
      throw new Error(`کد انبار نامعتبر: ${warehouseRaw || "—"}`);
    }
    if (id == null || id <= 0 || !Number.isInteger(id)) {
      throw new Error(`شناسه نامعتبر برای ${warehouseRaw}`);
    }
    if (actual == null) continue;
    if (actual < 0) {
      throw new Error(`موجودی واقعی منفی برای شناسه ${id}`);
    }

    const systemQty = systemCol ? parseNumber(row[systemCol]) : null;
    items.push({
      warehouse: warehouseRaw,
      id,
      actual_qty: actual,
      name: nameCol ? String(row[nameCol] ?? "").trim() || undefined : undefined,
      systemQty: systemQty ?? undefined,
      delta: systemQty != null ? actual - systemQty : undefined,
    });
  }

  if (items.length === 0) {
    throw new Error("هیچ ردیفی با موجودی واقعی پر نشده است.");
  }

  return items;
}
