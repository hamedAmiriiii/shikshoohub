export const MAX_SALE_DISCOUNT_PERCENT_KEY = "max_sale_discount_percent";
export const MAX_SALE_DISCOUNT_PERCENT_DEFAULT = 15;
export const MAX_SALE_DISCOUNT_PERCENT_CACHE_KEY = "maxSaleDiscountPercent";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function parseMaxSaleDiscountPercent(value: unknown): number {
  if (value === null || value === undefined || value === "") {
    return MAX_SALE_DISCOUNT_PERCENT_DEFAULT;
  }
  const normalized = String(value)
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/٫/g, ".")
    .trim();
  const percent = Number(normalized);
  if (!Number.isFinite(percent)) return MAX_SALE_DISCOUNT_PERCENT_DEFAULT;
  return Math.round(Math.max(0, Math.min(100, percent)) * 100) / 100;
}

export function normalizeDiscountPercentInput(raw: string): string {
  return String(raw ?? "")
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/٫/g, ".")
    .replace(/,/g, ".")
    .replace(/[^\d.]/g, "")
    .replace(/(\..*)\./g, "$1");
}

export function maxSaleDiscountAmount(total: number, maxPercent: number): number {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safePercent = parseMaxSaleDiscountPercent(maxPercent);
  return Math.floor((safeTotal * safePercent) / 100);
}

export function saleDiscountLimitMessage(
  total: number,
  maxPercent: number,
  formatNumber: (num: number) => string,
): string {
  const maxAmount = maxSaleDiscountAmount(total, maxPercent);
  return `مبلغ تخفیف نمی‌تواند بیشتر از ${formatNumber(maxAmount)} تومان (${formatDiscountPercentLabel(maxPercent)}٪ مبلغ کل) باشد`;
}

export function formatDiscountPercentLabel(percent: number): string {
  const value = parseMaxSaleDiscountPercent(percent);
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(value);
}

export function readCachedMaxSaleDiscountPercent(): number {
  if (typeof window === "undefined") return MAX_SALE_DISCOUNT_PERCENT_DEFAULT;
  try {
    return parseMaxSaleDiscountPercent(window.localStorage.getItem(MAX_SALE_DISCOUNT_PERCENT_CACHE_KEY));
  } catch {
    return MAX_SALE_DISCOUNT_PERCENT_DEFAULT;
  }
}

export function cacheMaxSaleDiscountPercent(percent: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      MAX_SALE_DISCOUNT_PERCENT_CACHE_KEY,
      String(parseMaxSaleDiscountPercent(percent)),
    );
  } catch {
    /* ignore quota */
  }
}
