import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

export type ChequeType = "issued" | "received";
export type ChequeStatus = "pending" | "cleared" | "transferred" | "cancelled" | string;
export type ExpenseType = "جاری" | "سرمایه";

export type JalaliDatePayload = {
  year: number;
  month: number;
  day: number;
};

export type Cheque = {
  id: number;
  type?: ChequeType;
  cheque_number?: string;
  bank_name?: string;
  payee?: string;
  amount?: number | string;
  title?: string | null;
  expense_type?: ExpenseType | string | null;
  note?: string | null;
  status?: ChequeStatus;
  issue_date?: string | null;
  due_date?: string | null;
  clear_date?: string | null;
  issue_date_jalali?: string | null;
  due_date_jalali?: string | null;
  clear_date_jalali?: string | null;
  shop_account_id?: number | null;
  transferred_at?: string | null;
  transferred_to_beneficiary_id?: number | null;
  transferred_to_invoice_id?: number | null;
  transferred_to_expense_id?: number | null;
  transfer_note?: string | null;
  created_at?: string;
};

export const CHEQUE_TYPE_OPTIONS = [
  { value: "issued" as const, label: "صادره" },
  { value: "received" as const, label: "دریافتی" },
];

export const CHEQUE_STATUS_OPTIONS = [
  { value: "all", label: "همه" },
  { value: "pending", label: "در انتظار" },
  { value: "cleared", label: "وصول‌شده" },
  { value: "transferred", label: "ظهرنویسی‌شده" },
];

export const EXPENSE_TYPE_OPTIONS = [
  { value: "جاری" as const, label: "جاری" },
  { value: "سرمایه" as const, label: "سرمایه" },
];

export const TIME_FILTER_OPTIONS = [
  { value: "all", label: "همه" },
  { value: "today", label: "امروز" },
  { value: "week", label: "هفته" },
  { value: "month", label: "ماه" },
  { value: "year", label: "سال" },
] as const;

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("fa-IR").format(Math.floor(n || 0));
}

export function parseAmount(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? "")
    .replace(/,/g, "")
    .replace(/٬/g, "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatInputWithSeparator(value: string): string {
  const raw = String(value ?? "");
  const withoutFraction = raw.replace(/[.\u066B][0-9۰-۹٠-٩]*$/, "");
  const digitsOnly = withoutFraction.replace(/[^\d۰-۹٠-٩]/g, "");
  if (!digitsOnly) return "";
  return formatNumber(parseAmount(digitsOnly));
}

export function dateObjectToPayload(d: DateObject | null | undefined): JalaliDatePayload | null {
  if (!d || Array.isArray(d)) return null;
  return {
    year: d.year,
    month: d.month.number,
    day: d.day,
  };
}

export function createJalaliDateObject(
  year: number,
  month: number,
  day = 1,
): DateObject {
  return new DateObject({
    year,
    month,
    day,
    calendar: persian,
    locale: persian_fa,
  });
}

export function todayJalaliDateObject(): DateObject {
  return new DateObject({ calendar: persian, locale: persian_fa });
}

/** تلاش برای ساخت DateObject از رشتهٔ جلالی مثل 1404/06/01 یا فیلدهای جدا */
export function parseJalaliDateString(value?: string | null): DateObject | null {
  if (!value) return null;
  const match = String(value).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if (!match) return null;
  return createJalaliDateObject(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  );
}

export function extractChequeList(res: unknown): Cheque[] {
  if (!res) return [];
  if (Array.isArray(res)) return res as Cheque[];
  const obj = res as { data?: unknown; cheques?: unknown };
  if (Array.isArray(obj.data)) return obj.data as Cheque[];
  if (Array.isArray(obj.cheques)) return obj.cheques as Cheque[];
  return [];
}

export function extractCheque(res: unknown): Cheque | null {
  if (!res || typeof res !== "object") return null;
  const obj = res as Record<string, unknown>;
  const candidates = [obj, obj.data, obj.cheque];
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const id = (candidate as Cheque).id;
    const numericId = typeof id === "number" ? id : Number(id);
    if (Number.isFinite(numericId) && numericId > 0) {
      return { ...(candidate as Cheque), id: numericId };
    }
  }
  return null;
}

export function buildChequesUrl(opts: {
  type: ChequeType | "all";
  status: string;
  filter: string;
  chequeNumber: string;
  upcoming: boolean;
  upcomingDays: number;
}): string {
  if (opts.upcoming) {
    const params = new URLSearchParams();
    params.set("days", String(opts.upcomingDays || 7));
    if (opts.type !== "all") params.set("type", opts.type);
    return `/api/cheques/upcoming?${params.toString()}`;
  }

  const params = new URLSearchParams();
  if (opts.type !== "all") params.set("type", opts.type);
  if (opts.status && opts.status !== "all") params.set("status", opts.status);
  if (opts.filter && opts.filter !== "all") params.set("filter", opts.filter);
  if (opts.chequeNumber.trim()) params.set("cheque_number", opts.chequeNumber.trim());

  const qs = params.toString();
  return qs ? `/api/cheques?${qs}` : "/api/cheques";
}

export function buildAvailableChequesForSaleUrl(): string {
  return "/api/cheques?available_for_sale=1&type=received&status=pending";
}

export function buildAvailableChequesForTransferUrl(maxAmount?: number): string {
  const params = new URLSearchParams({
    available_for_transfer: "1",
    type: "received",
    status: "pending",
    per_page: "50",
  });
  if (maxAmount != null && maxAmount > 0) {
    params.set("max_amount", String(Math.round(maxAmount)));
  }
  return `/api/cheques?${params.toString()}`;
}

export function filterChequesMatchingAmount(cheques: Cheque[], amount: number): Cheque[] {
  if (amount <= 0) return [];
  return cheques.filter((c) => parseAmount(c.amount) === amount);
}

/** رقم‌های پایانی موبایل برای تطبیق با فیلدهای چک */
export function chequePhoneDigits(phone: string | null | undefined): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let digits = String(phone ?? "")
    .replace(/[۰-۹]/g, (c) => String(persian.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(arabic.indexOf(c)))
    .replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length >= 12) digits = digits.slice(-10);
  if (digits.startsWith("0") && digits.length >= 11) digits = digits.slice(-10);
  if (digits.length === 10 && digits.startsWith("9")) return digits;
  return digits.slice(-10);
}

/** آیا چک به این شماره مشتری مربوط است؟ (پرداخت‌کننده / عنوان / یادداشت) */
export function chequeMatchesCustomerPhone(
  cheque: Cheque,
  customerPhone: string | null | undefined,
): boolean {
  const needle = chequePhoneDigits(customerPhone);
  if (needle.length < 10) return false;
  const haystack = [cheque.payee, cheque.title, cheque.note, cheque.bank_name]
    .map((part) => chequePhoneDigits(String(part ?? "")))
    .join(" ");
  if (haystack.includes(needle)) return true;
  const raw = [cheque.payee, cheque.title, cheque.note]
    .map((part) => String(part ?? ""))
    .join(" ");
  return raw.includes(needle) || raw.includes(`0${needle}`);
}

/**
 * چک‌های قابل انتخاب در فروش:
 * اگر شماره مشتری باشد → چک‌های همان مشتری (هر مبلغی؛ بزرگ‌تر از فاکتور هم مجاز).
 * بدون شماره → فقط چک‌هایی که مبلغ‌شان ≤ قابل‌پرداخت است.
 */
export function filterChequesForSale(
  cheques: Cheque[],
  payableAmount: number,
  customerPhone?: string | null,
): Cheque[] {
  const withAmount = cheques.filter((c) => parseAmount(c.amount) > 0);
  const phone = String(customerPhone ?? "").trim();
  if (phone && chequePhoneDigits(phone).length >= 10) {
    return withAmount.filter((c) => chequeMatchesCustomerPhone(c, phone));
  }
  if (payableAmount <= 0) return [];
  return withAmount.filter((c) => parseAmount(c.amount) <= payableAmount + 0.02);
}

export function formatChequeOptionLabel(cheque: Cheque): string {
  const parts = [
    cheque.cheque_number ? `چک ${cheque.cheque_number}` : null,
    cheque.bank_name,
    cheque.payee,
    cheque.due_date_jalali ? `سررسید ${cheque.due_date_jalali}` : null,
    `${formatNumber(parseAmount(cheque.amount))} تومان`,
  ].filter(Boolean);
  return parts.join(" — ");
}

export function chequeTypeLabel(type?: string | null): string {
  if (type === "issued") return "صادره";
  if (type === "received") return "دریافتی";
  return type || "—";
}

export function chequeStatusLabel(status?: string | null): string {
  if (status === "pending") return "در انتظار";
  if (status === "cleared") return "وصول‌شده";
  if (status === "transferred") return "ظهرنویسی‌شده";
  if (status === "cancelled") return "باطل‌شده";
  return status || "—";
}

export function isChequePending(cheque: Cheque): boolean {
  return !cheque.status || cheque.status === "pending";
}

export function isChequeCleared(cheque: Cheque): boolean {
  return cheque.status === "cleared";
}

export function isChequeTransferred(cheque: Cheque): boolean {
  return cheque.status === "transferred";
}
