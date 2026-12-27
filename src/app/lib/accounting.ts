import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import tokenCode from "@/app/coponent/tokenCode";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import DateObject from "react-date-object";
import { todayJalaliDateObject } from "@/app/lib/cheques";

export type AccountingLevel = "group" | "kol" | "moein" | "tafsili" | string;
export type AccountingNature = "debit" | "credit" | string;
export type AccountingKind =
  | "asset"
  | "liability"
  | "equity"
  | "revenue"
  | "cogs"
  | "expense"
  | string;
export type AccountingLinkedType = "shop_account" | "till" | null | string;
export type AccountingVoucherStatus = "posted" | "reversed" | string;

export type AccountingAccount = {
  id: number;
  parent_id: number | null;
  code: string;
  name: string;
  level: AccountingLevel;
  level_label: string;
  nature: AccountingNature;
  nature_label: string;
  kind: AccountingKind;
  is_system: boolean;
  linked_type: AccountingLinkedType;
  linked_id: number | null;
  is_active: boolean;
  children: AccountingAccount[];
};

export type AccountingVoucherLine = {
  id: number;
  account_id: number;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  description: string;
  sort_order: number;
};

export type AccountingVoucher = {
  id: number;
  number: number;
  date: string;
  description: string;
  source_type: string;
  source_id: number | null;
  status: AccountingVoucherStatus;
  status_label: string;
  reverses_voucher_id: number | null;
  debit_total: number;
  credit_total: number;
  lines: AccountingVoucherLine[];
  locked: boolean;
};

export type AccountingPeriod = {
  from: string | null;
  to: string | null;
  closed: boolean;
  close_voucher_id: number | null;
  label: string;
};

export type AccountingPeriodsInfo = {
  periods: AccountingPeriod[];
  closed_through: string | null;
  today: string;
  can_edit_closed: boolean;
};

export type AccountingAuditLogEntry = {
  id: number;
  action: string;
  action_label: string;
  user_name: string | null;
  voucher_id: number | null;
  voucher_number: number | null;
  related_voucher_id: number | null;
  related_voucher_number: number | null;
  in_closed_period: boolean;
  closed_through: string | null;
  reason: string | null;
  created_at: string | null;
};

export type AccountingAuditLogList = {
  data: AccountingAuditLogEntry[];
  current_page: number;
  last_page: number;
  total: number;
};

export type AccountingVoucherList = {
  data: AccountingVoucher[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
};

export type AccountingVoucherLineInput = {
  account_id?: number;
  account_code?: string;
  debit: number;
  credit: number;
  description?: string;
};

export type TrialBalanceRow = {
  account_id: number;
  code: string;
  name: string;
  level: AccountingLevel;
  nature: AccountingNature;
  kind: AccountingKind;
  debit_turnover: number;
  credit_turnover: number;
  debit_balance: number;
  credit_balance: number;
};

export type TrialBalanceReport = {
  from: string | null;
  to: string | null;
  rows: TrialBalanceRow[];
  totals: {
    debit_turnover: number;
    credit_turnover: number;
    debit_balance: number;
    credit_balance: number;
  };
  balanced: boolean;
};

export type LedgerRow = {
  line_id: number;
  voucher_id: number;
  number: number;
  date: string;
  description: string;
  line_description: string;
  source_type: string;
  is_reversal: boolean;
  debit: number;
  credit: number;
  running: number;
  running_debit: number;
  running_credit: number;
};

export type LedgerReport = {
  account: {
    account_id: number;
    code: string;
    name: string;
    nature: AccountingNature;
  };
  from: string | null;
  to: string | null;
  opening: {
    debit: number;
    credit: number;
    debit_balance: number;
    credit_balance: number;
  };
  rows: LedgerRow[];
  period: { debit: number; credit: number };
  closing: {
    debit: number;
    credit: number;
    debit_balance: number;
    credit_balance: number;
  };
};

export type ProfitLossDetail = {
  account_id: number;
  code: string;
  name: string;
  bucket: string;
  amount: number;
};

export type ProfitLossReport = {
  from: string | null;
  to: string | null;
  sales: number;
  discounts: number;
  cogs: number;
  gross_profit: number;
  operating_expense: number;
  payroll: number;
  loyalty: number;
  other_income: number;
  net_profit: number;
  income_details: ProfitLossDetail[];
  expense_details: ProfitLossDetail[];
  note: string;
};

export type BalanceSheetRow = {
  code: string;
  name?: string;
  debit_balance?: number;
  credit_balance?: number;
};

export type CashCompareRow = {
  code: string;
  name?: string;
  linked_type?: string | null;
  shop_account_id?: number | null;
  ledger_balance: number;
  operational_balance: number | null;
  difference: number | null;
  note: string | null;
};

export type BalanceSheetReport = {
  as_of: string | null;
  assets: { rows: BalanceSheetRow[]; total: number };
  liabilities: { rows: BalanceSheetRow[]; total: number };
  equity: { rows: BalanceSheetRow[]; total: number };
  current_profit: number;
  current_profit_label: string;
  equation: {
    assets: number;
    liabilities_equity_profit: number;
    balanced: boolean;
  };
  cash_compare: CashCompareRow[];
  note: string;
};

export type OpeningResult = {
  ok: boolean;
  already_posted: boolean;
  message: string;
  data: AccountingVoucher | null;
  statusCode: number;
};

export const ACCOUNTING_SOURCE_TYPES = [
  { value: "", label: "همه منابع" },
  { value: "manual", label: "دستی" },
  { value: "purchase", label: "فروش" },
  { value: "installment_pay", label: "وصول قسط" },
  { value: "debt_settle", label: "تسویه نسیه" },
  { value: "debt_payment", label: "پرداخت نسیه فروش" },
  { value: "payroll_payment", label: "پرداخت حقوق" },
  { value: "cheque_clear", label: "وصول چک" },
  { value: "recon_deposit", label: "تطبیق روزانه" },
  { value: "account_transfer", label: "شارژ تنخواه" },
  { value: "opening", label: "افتتاحیه" },
  { value: "year_close", label: "بستن دوره" },
  { value: "year_close_adjust", label: "تکمیل بستن دوره" },
  { value: "prior_year_adjust", label: "تعدیلات سنواتی" },
  { value: "balance_adjust", label: "اصلاح مانده حساب" },
  { value: "invoice", label: "فاکتور خرید" },
  { value: "expense", label: "هزینه" },
  { value: "document_payment", label: "تسویه فاکتور/هزینه" },
  { value: "production", label: "تولید" },
  { value: "purchase_return", label: "برگشت فروش" },
  { value: "income", label: "چک دریافتنی" },
  { value: "manual_trade", label: "خرید و فروش دستی" },
  { value: "partner_settlement", label: "تقسیم سود شرکا" },
  { value: "partner_capital", label: "سرمایه شرکا" },
] as const;

const OPERATIONAL_SOURCE_TYPES = new Set([
  "purchase",
  "installment_pay",
  "debt_settle",
  "debt_payment",
  "payroll_payment",
  "cheque_clear",
  "recon_deposit",
  "account_transfer",
  "opening",
  "invoice",
  "expense",
  "document_payment",
  "production",
  "purchase_return",
  "income",
  "manual_trade",
  "partner_settlement",
  "partner_capital",
]);

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asBool(value: unknown, fallback = false): boolean {
  if (value === true || value === 1 || value === "1" || value === "true") return true;
  if (value === false || value === 0 || value === "0" || value === "false") return false;
  return fallback;
}

function authToken(): string {
  return tokenCode() || "";
}

function throwApiError(res: unknown, fallback: string): never {
  throw new Error(getApiErrorMessage(res, fallback));
}

function unwrapData(res: unknown): unknown {
  const obj = asRecord(res);
  if (!obj) return res;
  if (obj.hasError) throwApiError(obj, "خطای حسابداری");
  return obj.data ?? res;
}

export function formatAccountingMoney(value: number | null | undefined): string {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "۰";
  return new Intl.NumberFormat("fa-IR").format(Math.round(n));
}

export function jalaliYmd(d: DateObject | null | undefined): string {
  if (!d) return "";
  const month = d.month?.number ?? Number(d.month);
  return `${d.year}-${String(month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

export function todayJalaliYmd(): string {
  return jalaliYmd(todayJalaliDateObject());
}

export function accountingSourceLabel(sourceType?: string | null): string {
  const found = ACCOUNTING_SOURCE_TYPES.find((item) => item.value === sourceType);
  return found?.label || sourceType || "—";
}

export function accountingVoucherStatusLabel(voucher: AccountingVoucher): string {
  if (voucher.status === "reversed") return voucher.status_label || "برگشت‌خورده";
  if (voucher.status === "posted" && voucher.reverses_voucher_id != null) {
    return "برگشت";
  }
  return voucher.status_label || "ثبت‌شده";
}

export function isReversalVoucher(voucher: AccountingVoucher): boolean {
  return voucher.status === "posted" && voucher.reverses_voucher_id != null;
}

export function canReverseVoucherFromUi(voucher: AccountingVoucher): boolean {
  return (
    voucher.status === "posted" &&
    voucher.reverses_voucher_id == null &&
    voucher.source_type === "manual"
  );
}

const AUDITOR_EDITABLE_SOURCE_TYPES = new Set(["manual", "prior_year_adjust"]);

/** حسابرس این سند را مستقیم برگشت می‌زند؛ سند سیستمی فقط سند اصلاحی می‌گیرد. */
export function canAuditorReverseVoucher(voucher: AccountingVoucher): boolean {
  return (
    voucher.status === "posted" &&
    voucher.reverses_voucher_id == null &&
    AUDITOR_EDITABLE_SOURCE_TYPES.has(voucher.source_type)
  );
}

export function canAuditorCorrectVoucher(voucher: AccountingVoucher): boolean {
  return canAuditorReverseVoucher(voucher) && voucher.source_type === "manual";
}

export function isOperationalVoucher(voucher: Pick<AccountingVoucher, "source_type">): boolean {
  return OPERATIONAL_SOURCE_TYPES.has(voucher.source_type);
}

export function voucherSourceHref(voucher: Pick<AccountingVoucher, "source_type">): string | null {
  switch (voucher.source_type) {
    case "purchase":
      return "/admin/purchas";
    case "invoice":
      return "/admin/invoices";
    case "expense":
      return "/admin/expenses";
    case "document_payment":
      return "/admin/invoices";
    case "cheque_clear":
    case "income":
      return "/admin/cheques";
    case "recon_deposit":
      return "/admin/daily-reconciliation";
    case "account_transfer":
      return "/admin/petty-cash";
    case "installment_pay":
      return "/admin/installments";
    case "debt_settle":
    case "debt_payment":
      return "/admin/purchase-debts";
    case "production":
      return "/admin/production";
    case "purchase_return":
      return "/admin/returned-products";
    case "manual_trade":
      return "/admin/manual-trades";
    case "partner_settlement":
    case "partner_capital":
      return "/admin/partners";
    case "year_close":
    case "year_close_adjust":
      return "/admin/accounting/period-close";
    case "balance_adjust":
      return "/admin/shop-accounts";
    case "opening":
      return "/admin/accounting";
    default:
      return null;
  }
}

export function flattenAccounts(nodes: AccountingAccount[]): AccountingAccount[] {
  const out: AccountingAccount[] = [];
  const walk = (list: AccountingAccount[]) => {
    for (const node of list) {
      out.push(node);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(nodes);
  return out;
}

/** حساب نهایی (بدون زیرحساب فعال) که می‌شود روی آن سند دستی زد. */
export function postingAccounts(nodes: AccountingAccount[]): AccountingAccount[] {
  return flattenAccounts(nodes).filter(
    (item) =>
      item.is_active &&
      item.level !== "group" &&
      !(item.children || []).some((child) => child.is_active),
  );
}

/** سطحی که زیرحساب جدید زیر این حساب خواهد داشت. */
export function childLevelOf(account: Pick<AccountingAccount, "level">): "kol" | "moein" | "tafsili" {
  if (account.level === "group") return "kol";
  if (account.level === "kol") return "moein";
  return "tafsili";
}

export function accountLevelLabel(level: string): string {
  if (level === "group") return "گروه";
  if (level === "kol") return "کل";
  if (level === "moein") return "معین";
  return "تفصیلی";
}

function parseAccount(raw: unknown): AccountingAccount | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const id = asNumber(obj.id, 0);
  if (!id) return null;
  const childrenRaw = Array.isArray(obj.children) ? obj.children : [];
  return {
    id,
    parent_id: obj.parent_id == null ? null : asNumber(obj.parent_id, 0) || null,
    code: asString(obj.code),
    name: asString(obj.name),
    level: asString(obj.level),
    level_label: asString(obj.level_label),
    nature: asString(obj.nature),
    nature_label: asString(obj.nature_label),
    kind: asString(obj.kind),
    is_system: asBool(obj.is_system, false),
    linked_type: obj.linked_type == null ? null : asString(obj.linked_type),
    linked_id: obj.linked_id == null ? null : asNumber(obj.linked_id, 0) || null,
    is_active: asBool(obj.is_active, true),
    children: childrenRaw
      .map(parseAccount)
      .filter((item): item is AccountingAccount => item != null),
  };
}

function parseLine(raw: unknown, index = 0): AccountingVoucherLine | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  return {
    id: asNumber(obj.id, index + 1),
    account_id: asNumber(obj.account_id),
    account_code: asString(obj.account_code),
    account_name: asString(obj.account_name),
    debit: asNumber(obj.debit),
    credit: asNumber(obj.credit),
    description: asString(obj.description),
    sort_order: asNumber(obj.sort_order, index + 1),
  };
}

function parseVoucher(raw: unknown): AccountingVoucher | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const id = asNumber(obj.id, 0);
  if (!id) return null;
  const linesRaw = Array.isArray(obj.lines) ? obj.lines : [];
  return {
    id,
    number: asNumber(obj.number),
    date: asString(obj.date),
    description: asString(obj.description),
    source_type: asString(obj.source_type, "manual"),
    source_id: obj.source_id == null ? null : asNumber(obj.source_id, 0) || null,
    status: asString(obj.status, "posted"),
    status_label: asString(obj.status_label),
    reverses_voucher_id:
      obj.reverses_voucher_id == null ? null : asNumber(obj.reverses_voucher_id, 0) || null,
    debit_total: asNumber(obj.debit_total),
    credit_total: asNumber(obj.credit_total),
    lines: linesRaw
      .map((line, index) => parseLine(line, index))
      .filter((item): item is AccountingVoucherLine => item != null),
    locked: asBool(obj.locked, false),
  };
}

export async function fetchAccountingAccounts(options?: {
  includeInactive?: boolean;
}): Promise<AccountingAccount[]> {
  const params: Record<string, string> = {};
  if (options?.includeInactive) params.include_inactive = "1";
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/accounts",
    authToken(),
    params,
  );
  const payload = unwrapData(res);
  const list = Array.isArray(payload) ? payload : Array.isArray(asRecord(payload)?.data)
    ? (asRecord(payload)!.data as unknown[])
    : [];
  return list.map(parseAccount).filter((item): item is AccountingAccount => item != null);
}

export type ExpenseAccountBucket = "opex" | "capex";

export type ExpenseAccountOption = {
  id: number;
  code: string;
  name: string;
  kind?: string;
  /** opex = هزینه جاری؛ capex = سرمایه / اموال */
  bucket?: ExpenseAccountBucket;
};

/** حساب‌های نهایی درخت که ثبت هزینه می‌تواند به آن‌ها وصل شود. خرید کالا در این فهرست نیست. */
export async function fetchExpenseAccounts(): Promise<ExpenseAccountOption[]> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/expense-accounts", authToken());
  const payload = unwrapData(res);
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(asRecord(payload)?.data)
      ? (asRecord(payload)!.data as unknown[])
      : [];
  return list
    .map((raw) => {
      const obj = asRecord(raw);
      if (!obj) return null;
      const id = asNumber(obj.id, 0);
      if (!id) return null;
      const code = asString(obj.code);
      const kind = asString(obj.kind);
      const bucketRaw = asString(obj.bucket);
      const bucket: ExpenseAccountBucket =
        bucketRaw === "capex" || bucketRaw === "opex"
          ? bucketRaw
          : kind === "asset"
            ? "capex"
            : "opex";
      return { id, code, name: asString(obj.name), kind: kind || undefined, bucket };
    })
    .filter((item): item is ExpenseAccountOption => item != null);
}

export async function fetchNextAccountCode(
  parentId: number,
): Promise<{ code: string; level: string; level_label: string }> {
  const res = await FetchWithJwtClient(
    "GET",
    `/api/accounting/accounts/${parentId}/next-code`,
    authToken(),
  );
  const obj = asRecord(unwrapData(res)) ?? {};
  return {
    code: asString(obj.code),
    level: asString(obj.level),
    level_label: asString(obj.level_label),
  };
}

export async function createAccountingAccount(body: {
  parent_id: number;
  code: string;
  name: string;
}): Promise<AccountingAccount> {
  const res = await FetchWithJwtClient("POST", "/api/accounting/accounts", authToken(), {}, {
    body: JSON.stringify(body),
  });
  const payload = unwrapData(res);
  const parsed = parseAccount(payload);
  if (!parsed) throwApiError(res, "حساب ایجاد شد ولی پاسخ نامعتبر بود.");
  return parsed;
}

export async function updateAccountingAccount(
  id: number,
  body: { name?: string; is_active?: boolean },
): Promise<AccountingAccount> {
  const res = await FetchWithJwtClient(
    "PUT",
    `/api/accounting/accounts/${id}`,
    authToken(),
    {},
    { body: JSON.stringify(body) },
  );
  const payload = unwrapData(res);
  const parsed = parseAccount(payload);
  if (!parsed) throwApiError(res, "حساب به‌روز شد ولی پاسخ نامعتبر بود.");
  return parsed;
}

export async function fetchAccountingVouchers(options?: {
  page?: number;
  perPage?: number;
  sourceType?: string;
  status?: string;
  from?: string;
  to?: string;
  accountId?: number;
  amount?: string;
  q?: string;
}): Promise<AccountingVoucherList> {
  const params: Record<string, string | number> = {
    per_page: options?.perPage ?? 20,
    page: options?.page ?? 1,
  };
  if (options?.sourceType) params.source_type = options.sourceType;
  if (options?.status) params.status = options.status;
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  if (options?.accountId) params.account_id = options.accountId;
  if (options?.amount) params.amount = options.amount;
  if (options?.q) params.q = options.q;
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/vouchers",
    authToken(),
    params,
  );
  const obj = asRecord(res);
  if (obj?.hasError) throwApiError(obj, "خطا در دریافت اسناد");
  const nested = asRecord(obj?.data);
  const listRaw = Array.isArray(obj?.data)
    ? obj!.data
    : Array.isArray(nested?.data)
      ? nested!.data
      : [];
  return {
    data: listRaw
      .map(parseVoucher)
      .filter((item): item is AccountingVoucher => item != null),
    current_page: asNumber(obj?.current_page ?? nested?.current_page, 1),
    last_page: asNumber(obj?.last_page ?? nested?.last_page, 1),
    total: asNumber(obj?.total ?? nested?.total, 0),
    per_page: asNumber(obj?.per_page ?? nested?.per_page, 20),
  };
}

export async function fetchAccountingVoucher(id: number): Promise<AccountingVoucher> {
  const res = await FetchWithJwtClient(
    "GET",
    `/api/accounting/vouchers/${id}`,
    authToken(),
  );
  const parsed = parseVoucher(unwrapData(res));
  if (!parsed) throwApiError(res, "سند یافت نشد");
  return parsed;
}

export async function createAccountingVoucher(body: {
  date?: string;
  description?: string;
  source_type?: string;
  source_id?: number;
  lines: AccountingVoucherLineInput[];
}): Promise<AccountingVoucher> {
  const res = await FetchWithJwtClient("POST", "/api/accounting/vouchers", authToken(), {}, {
    body: JSON.stringify(body),
  });
  const parsed = parseVoucher(unwrapData(res));
  if (!parsed) throwApiError(res, "سند ثبت شد ولی پاسخ نامعتبر بود.");
  return parsed;
}

export async function reverseAccountingVoucher(id: number): Promise<AccountingVoucher> {
  const res = await FetchWithJwtClient(
    "POST",
    `/api/accounting/vouchers/${id}/reverse`,
    authToken(),
  );
  const parsed = parseVoucher(unwrapData(res));
  if (!parsed) throwApiError(res, "برگشت سند انجام شد ولی پاسخ نامعتبر بود.");
  return parsed;
}

/**
 * اسنادی که از عملیات ساخته می‌شوند فقط با «برگشت عملیات» قابل برگشت‌اند
 * (مدرک اصلی هم به وضعیت قبل برمی‌گردد).
 */
const OPERATION_REVERSAL_LABELS: Record<string, string> = {
  document_payment: "برگشت تسویه",
  debt_payment: "برگشت پرداخت نسیه",
  debt_settle: "برگشت تسویه نسیه",
  cheque_clear: "برگشت وصول چک",
};

const OPERATION_REVERSAL_HINTS: Record<string, string> = {
  document_payment:
    "اگر این تسویه اشتباه ثبت شده، سند برگشت می‌خورد، مبلغ به موجودی حساب فروشگاه برمی‌گردد و بدهی نسیهٔ فاکتور/هزینه دوباره باز می‌شود.",
  debt_payment:
    "اگر این وصول نسیه اشتباه ثبت شده، سند برگشت می‌خورد، مبلغ از حساب فروشگاه کم می‌شود و بدهی مشتری دوباره باز می‌شود.",
  debt_settle:
    "اگر این تسویهٔ نسیه اشتباه ثبت شده، سند برگشت می‌خورد، مبلغ از حساب کم می‌شود و بدهی مشتری دوباره باز می‌شود.",
  cheque_clear:
    "اگر وصول این چک اشتباه ثبت شده، سند برگشت می‌خورد، چک به «در انتظار وصول» برمی‌گردد و مبلغ از موجودی حساب اصلاح می‌شود (فاکتور، فروش یا هزینهٔ مربوط دوباره پرداخت‌نشده می‌شود).",
};

export function canReverseOperationVoucher(voucher: AccountingVoucher): boolean {
  return (
    voucher.status === "posted" &&
    voucher.reverses_voucher_id == null &&
    voucher.source_type in OPERATION_REVERSAL_LABELS
  );
}

export function operationReversalLabel(voucher: Pick<AccountingVoucher, "source_type">): string {
  return OPERATION_REVERSAL_LABELS[voucher.source_type] || "برگشت عملیات";
}

export function operationReversalHint(voucher: Pick<AccountingVoucher, "source_type">): string {
  return OPERATION_REVERSAL_HINTS[voucher.source_type] || "";
}

export async function reverseOperationVoucher(
  id: number,
): Promise<{ message: string; reversalVoucherId: number | null }> {
  const res = await FetchWithJwtClient(
    "POST",
    `/api/accounting/vouchers/${id}/reverse-operation`,
    authToken(),
  );
  const obj = asRecord(res);
  if (!obj || obj.hasError) throwApiError(res, "برگشت تسویه ناموفق بود.");
  const data = asRecord(obj.data);
  const reversalId = data ? asNumber(data.id, 0) : 0;
  return {
    message: asString(obj.message, "تسویه برگشت خورد."),
    reversalVoucherId: reversalId > 0 ? reversalId : null,
  };
}

export async function fetchAccountingPeriods(): Promise<AccountingPeriodsInfo> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/periods", authToken());
  const obj = asRecord(unwrapData(res)) ?? {};
  const periods = Array.isArray(obj.periods) ? obj.periods : [];
  return {
    periods: periods.map((raw) => {
      const p = asRecord(raw) ?? {};
      return {
        from: p.from == null ? null : asString(p.from),
        to: p.to == null ? null : asString(p.to),
        closed: asBool(p.closed, false),
        close_voucher_id: p.close_voucher_id == null ? null : asNumber(p.close_voucher_id, 0) || null,
        label: asString(p.label),
      };
    }),
    closed_through: obj.closed_through == null ? null : asString(obj.closed_through),
    today: asString(obj.today),
    can_edit_closed: asBool(obj.can_edit_closed, false),
  };
}

export type AuditorVoucherBody = {
  date?: string;
  description?: string;
  reason?: string;
  lines: AccountingVoucherLineInput[];
};

async function postAuditorVoucher(path: string, body: AuditorVoucherBody | { reason?: string }, fallback: string) {
  const res = await FetchWithJwtClient("POST", path, authToken(), {}, { body: JSON.stringify(body) });
  const parsed = parseVoucher(unwrapData(res));
  if (!parsed) throwApiError(res, fallback);
  return parsed;
}

export function auditorCreateVoucher(body: AuditorVoucherBody): Promise<AccountingVoucher> {
  return postAuditorVoucher("/api/accounting/auditor/vouchers", body, "سند ثبت شد ولی پاسخ نامعتبر بود.");
}

export function auditorCorrectVoucher(id: number, body: AuditorVoucherBody): Promise<AccountingVoucher> {
  return postAuditorVoucher(
    `/api/accounting/auditor/vouchers/${id}/correct`,
    body,
    "اصلاح انجام شد ولی پاسخ نامعتبر بود.",
  );
}

export function auditorReverseVoucher(id: number, reason?: string): Promise<AccountingVoucher> {
  return postAuditorVoucher(
    `/api/accounting/auditor/vouchers/${id}/reverse`,
    { reason },
    "برگشت سند انجام شد ولی پاسخ نامعتبر بود.",
  );
}

export function auditorPriorYearAdjust(body: AuditorVoucherBody): Promise<AccountingVoucher> {
  return postAuditorVoucher(
    "/api/accounting/auditor/prior-year-adjust",
    body,
    "تعدیلات سنواتی ثبت شد ولی پاسخ نامعتبر بود.",
  );
}

function parseAuditLogEntry(raw: unknown): AccountingAuditLogEntry | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const id = asNumber(obj.id, 0);
  if (!id) return null;
  const optNumber = (value: unknown) => (value == null ? null : asNumber(value, 0) || null);
  return {
    id,
    action: asString(obj.action),
    action_label: asString(obj.action_label),
    user_name: obj.user_name == null ? null : asString(obj.user_name),
    voucher_id: optNumber(obj.voucher_id),
    voucher_number: optNumber(obj.voucher_number),
    related_voucher_id: optNumber(obj.related_voucher_id),
    related_voucher_number: optNumber(obj.related_voucher_number),
    in_closed_period: asBool(obj.in_closed_period, false),
    closed_through: obj.closed_through == null ? null : asString(obj.closed_through),
    reason: obj.reason == null ? null : asString(obj.reason),
    created_at: obj.created_at == null ? null : asString(obj.created_at),
  };
}

export async function fetchAccountingAuditLog(options?: {
  page?: number;
  voucherId?: number;
  closedOnly?: boolean;
}): Promise<AccountingAuditLogList> {
  const params: Record<string, string | number> = { page: options?.page ?? 1, per_page: 20 };
  if (options?.voucherId) params.voucher_id = options.voucherId;
  if (options?.closedOnly) params.closed_only = 1;
  const res = await FetchWithJwtClient("GET", "/api/accounting/audit-log", authToken(), params);
  const obj = asRecord(res);
  if (obj?.hasError) throwApiError(obj, "خطا در دریافت لاگ حسابرس");
  const nested = asRecord(obj?.data);
  const listRaw = Array.isArray(obj?.data) ? obj!.data : Array.isArray(nested?.data) ? nested!.data : [];
  return {
    data: (listRaw as unknown[])
      .map(parseAuditLogEntry)
      .filter((item): item is AccountingAuditLogEntry => item != null),
    current_page: asNumber(obj?.current_page ?? nested?.current_page, 1),
    last_page: asNumber(obj?.last_page ?? nested?.last_page, 1),
    total: asNumber(obj?.total ?? nested?.total, 0),
  };
}

function parseTrialBalance(raw: unknown): TrialBalanceReport {
  const obj = asRecord(raw) ?? {};
  const totals = asRecord(obj.totals) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        account_id: asNumber(r.account_id),
        code: asString(r.code),
        name: asString(r.name),
        level: asString(r.level),
        nature: asString(r.nature),
        kind: asString(r.kind),
        debit_turnover: asNumber(r.debit_turnover),
        credit_turnover: asNumber(r.credit_turnover),
        debit_balance: asNumber(r.debit_balance),
        credit_balance: asNumber(r.credit_balance),
      };
    }),
    totals: {
      debit_turnover: asNumber(totals.debit_turnover),
      credit_turnover: asNumber(totals.credit_turnover),
      debit_balance: asNumber(totals.debit_balance),
      credit_balance: asNumber(totals.credit_balance),
    },
    balanced: asBool(obj.balanced, true),
  };
}

export async function fetchTrialBalance(options?: {
  from?: string;
  to?: string;
  includeZero?: boolean;
}): Promise<TrialBalanceReport> {
  const params: Record<string, string> = {};
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  if (options?.includeZero) params.include_zero = "1";
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/trial-balance",
    authToken(),
    params,
  );
  return parseTrialBalance(unwrapData(res));
}

function parseLedger(raw: unknown): LedgerReport {
  const obj = asRecord(raw) ?? {};
  const account = asRecord(obj.account) ?? {};
  const opening = asRecord(obj.opening) ?? {};
  const period = asRecord(obj.period) ?? {};
  const closing = asRecord(obj.closing) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    account: {
      account_id: asNumber(account.account_id),
      code: asString(account.code),
      name: asString(account.name),
      nature: asString(account.nature),
    },
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    opening: {
      debit: asNumber(opening.debit),
      credit: asNumber(opening.credit),
      debit_balance: asNumber(opening.debit_balance),
      credit_balance: asNumber(opening.credit_balance),
    },
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        line_id: asNumber(r.line_id),
        voucher_id: asNumber(r.voucher_id),
        number: asNumber(r.number),
        date: asString(r.date),
        description: asString(r.description),
        line_description: asString(r.line_description),
        source_type: asString(r.source_type),
        is_reversal: asBool(r.is_reversal),
        debit: asNumber(r.debit),
        credit: asNumber(r.credit),
        running: asNumber(r.running),
        running_debit: asNumber(r.running_debit),
        running_credit: asNumber(r.running_credit),
      };
    }),
    period: {
      debit: asNumber(period.debit),
      credit: asNumber(period.credit),
    },
    closing: {
      debit: asNumber(closing.debit),
      credit: asNumber(closing.credit),
      debit_balance: asNumber(closing.debit_balance),
      credit_balance: asNumber(closing.credit_balance),
    },
  };
}

export async function fetchLedger(options: {
  accountId: number;
  from?: string;
  to?: string;
}): Promise<LedgerReport> {
  const params: Record<string, string | number> = { account_id: options.accountId };
  if (options.from) params.from = options.from;
  if (options.to) params.to = options.to;
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/ledger",
    authToken(),
    params,
  );
  return parseLedger(unwrapData(res));
}

export async function fetchProfitLoss(options?: {
  from?: string;
  to?: string;
}): Promise<ProfitLossReport> {
  const params: Record<string, string> = {};
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/profit-loss",
    authToken(),
    params,
  );
  const obj = asRecord(unwrapData(res)) ?? {};
  return {
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    sales: asNumber(obj.sales),
    discounts: asNumber(obj.discounts),
    cogs: asNumber(obj.cogs),
    gross_profit: asNumber(obj.gross_profit),
    operating_expense: asNumber(obj.operating_expense),
    payroll: asNumber(obj.payroll),
    loyalty: asNumber(obj.loyalty),
    other_income: asNumber(obj.other_income),
    net_profit: asNumber(obj.net_profit),
    income_details: parseProfitLossDetails(obj.income_details),
    expense_details: parseProfitLossDetails(obj.expense_details),
    note: asString(obj.note),
  };
}

function parseProfitLossDetails(raw: unknown): ProfitLossDetail[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((row) => {
    const item = asRecord(row) ?? {};
    return {
      account_id: asNumber(item.account_id),
      code: asString(item.code),
      name: asString(item.name),
      bucket: asString(item.bucket),
      amount: asNumber(item.amount),
    };
  });
}

function parseBalanceSection(raw: unknown): { rows: BalanceSheetRow[]; total: number } {
  const obj = asRecord(raw) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    total: asNumber(obj.total),
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        code: asString(r.code),
        name: asString(r.name) || undefined,
        debit_balance: r.debit_balance == null ? undefined : asNumber(r.debit_balance),
        credit_balance: r.credit_balance == null ? undefined : asNumber(r.credit_balance),
      };
    }),
  };
}

export type VatReportRow = {
  id: number;
  kind: "invoice" | "expense" | string;
  kind_label: string;
  number: number | null;
  date: string;
  title: string;
  party_name: string | null;
  party_phone: string | null;
  base_amount: number;
  discount_amount: number;
  vat_mode: string;
  vat_percent: number | null;
  vat_amount: number;
  payable_amount: number;
  payment_status: string;
  payment_status_label: string;
  href: string;
};

export type VatReport = {
  from: string | null;
  to: string | null;
  enabled: boolean;
  purchase_vat_enabled: boolean;
  sale_vat_enabled: boolean;
  sale_vat_rate: number;
  rows: VatReportRow[];
  totals: {
    input_invoices: number;
    input_expenses: number;
    input_documents: number;
    input_ledger: number;
    output_ledger: number;
    net_payable: number;
  };
  accounts: {
    input: { code: string; name: string; debit: number; credit: number; net: number };
    output: { code: string; name: string; debit: number; credit: number; net: number };
  };
  note: string;
};

function parseVatReport(raw: unknown): VatReport {
  const obj = asRecord(raw) ?? {};
  const totals = asRecord(obj.totals) ?? {};
  const accounts = asRecord(obj.accounts) ?? {};
  const input = asRecord(accounts.input) ?? {};
  const output = asRecord(accounts.output) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    enabled: asBool(obj.enabled, false),
    purchase_vat_enabled: asBool(obj.purchase_vat_enabled, asBool(obj.enabled, false)),
    sale_vat_enabled: asBool(obj.sale_vat_enabled, false),
    sale_vat_rate: asNumber(obj.sale_vat_rate, 10),
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        id: asNumber(r.id),
        kind: asString(r.kind),
        kind_label: asString(r.kind_label),
        number: r.number == null ? null : asNumber(r.number),
        date: asString(r.date),
        title: asString(r.title),
        party_name: r.party_name == null || r.party_name === "" ? null : asString(r.party_name),
        party_phone: r.party_phone == null || r.party_phone === "" ? null : asString(r.party_phone),
        base_amount: asNumber(r.base_amount),
        discount_amount: asNumber(r.discount_amount),
        vat_mode: asString(r.vat_mode),
        vat_percent: r.vat_percent == null ? null : asNumber(r.vat_percent),
        vat_amount: asNumber(r.vat_amount),
        payable_amount: asNumber(r.payable_amount),
        payment_status: asString(r.payment_status),
        payment_status_label: asString(r.payment_status_label),
        href: asString(r.href, "/admin/invoices"),
      };
    }),
    totals: {
      input_invoices: asNumber(totals.input_invoices),
      input_expenses: asNumber(totals.input_expenses),
      input_documents: asNumber(totals.input_documents),
      input_ledger: asNumber(totals.input_ledger),
      output_ledger: asNumber(totals.output_ledger),
      net_payable: asNumber(totals.net_payable),
    },
    accounts: {
      input: {
        code: asString(input.code, "11501"),
        name: asString(input.name, "ارزش افزوده خرید"),
        debit: asNumber(input.debit),
        credit: asNumber(input.credit),
        net: asNumber(input.net),
      },
      output: {
        code: asString(output.code, "21301"),
        name: asString(output.name, "ارزش افزوده فروش"),
        debit: asNumber(output.debit),
        credit: asNumber(output.credit),
        net: asNumber(output.net),
      },
    },
    note: asString(obj.note),
  };
}

export type JournalLine = {
  line_id: number;
  account_id: number;
  account_code: string;
  account_name: string;
  description: string;
  debit: number;
  credit: number;
};

export type JournalVoucher = {
  voucher_id: number;
  number: number;
  date: string;
  description: string;
  source_type: string;
  status: string;
  is_reversal: boolean;
  debit: number;
  credit: number;
  lines: JournalLine[];
};

export type JournalReport = {
  from: string | null;
  to: string | null;
  rows: JournalVoucher[];
  totals: { debit: number; credit: number; voucher_count: number };
  balanced: boolean;
  page: number;
  per_page: number;
  last_page: number;
  truncated: boolean;
};

export type ElectronicLedgerRow = {
  row: number;
  date: string;
  kol_code: string;
  kol_name: string;
  moein_code: string;
  moein_name: string;
  description: string;
  debit: number;
  credit: number;
};

export type ElectronicLedgerReport = {
  from: string | null;
  to: string | null;
  unit: string;
  columns: string[];
  rows: ElectronicLedgerRow[];
  totals: { debit: number; credit: number; row_count: number; source_line_count: number };
  balanced: boolean;
  truncated: boolean;
  download_allowed: boolean;
  rounding_adjusted: number;
  unbalanced_vouchers: number[];
  note: string;
};

export type TaxReadinessItem = {
  key: string;
  title: string;
  ok: boolean;
  severity: "required" | "warning" | "info" | string;
  detail: string;
  href: string;
};

export type TaxReadinessReport = {
  ready: boolean;
  required_open: number;
  year_start: string;
  items: TaxReadinessItem[];
  note: string;
};

function parseJournal(raw: unknown): JournalReport {
  const obj = asRecord(raw) ?? {};
  const totals = asRecord(obj.totals) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      const lines = Array.isArray(r.lines) ? r.lines : [];
      return {
        voucher_id: asNumber(r.voucher_id),
        number: asNumber(r.number),
        date: asString(r.date),
        description: asString(r.description),
        source_type: asString(r.source_type),
        status: asString(r.status),
        is_reversal: asBool(r.is_reversal),
        debit: asNumber(r.debit),
        credit: asNumber(r.credit),
        lines: lines.map((line) => {
          const l = asRecord(line) ?? {};
          return {
            line_id: asNumber(l.line_id),
            account_id: asNumber(l.account_id),
            account_code: asString(l.account_code),
            account_name: asString(l.account_name),
            description: asString(l.description),
            debit: asNumber(l.debit),
            credit: asNumber(l.credit),
          };
        }),
      };
    }),
    totals: {
      debit: asNumber(totals.debit),
      credit: asNumber(totals.credit),
      voucher_count: asNumber(totals.voucher_count),
    },
    balanced: asBool(obj.balanced, true),
    page: asNumber(obj.page, 1),
    per_page: asNumber(obj.per_page, 50),
    last_page: asNumber(obj.last_page, 1),
    truncated: asBool(obj.truncated),
  };
}

export async function fetchJournal(options?: {
  from?: string;
  to?: string;
  page?: number;
  perPage?: number;
  exportAll?: boolean;
}): Promise<JournalReport> {
  const params: Record<string, string | number> = {};
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  if (options?.page) params.page = options.page;
  if (options?.perPage) params.per_page = options.perPage;
  if (options?.exportAll) params.export = 1;
  const res = await FetchWithJwtClient("GET", "/api/accounting/journal", authToken(), params);
  return parseJournal(unwrapData(res));
}

export async function fetchElectronicLedger(options?: {
  from?: string;
  to?: string;
}): Promise<ElectronicLedgerReport> {
  const params: Record<string, string> = {};
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  const res = await FetchWithJwtClient("GET", "/api/accounting/electronic-ledger", authToken(), params);
  const obj = asRecord(unwrapData(res)) ?? {};
  const totals = asRecord(obj.totals) ?? {};
  const rows = Array.isArray(obj.rows) ? obj.rows : [];
  return {
    from: obj.from == null ? null : asString(obj.from),
    to: obj.to == null ? null : asString(obj.to),
    unit: asString(obj.unit, "rial"),
    columns: Array.isArray(obj.columns) ? obj.columns.map((item) => asString(item)) : [],
    rows: rows.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        row: asNumber(r.row),
        date: asString(r.date),
        kol_code: asString(r.kol_code),
        kol_name: asString(r.kol_name),
        moein_code: asString(r.moein_code),
        moein_name: asString(r.moein_name),
        description: asString(r.description),
        debit: asNumber(r.debit),
        credit: asNumber(r.credit),
      };
    }),
    totals: {
      debit: asNumber(totals.debit),
      credit: asNumber(totals.credit),
      row_count: asNumber(totals.row_count),
      source_line_count: asNumber(totals.source_line_count),
    },
    balanced: asBool(obj.balanced, false),
    truncated: asBool(obj.truncated),
    download_allowed: asBool(obj.download_allowed),
    rounding_adjusted: asNumber(obj.rounding_adjusted),
    unbalanced_vouchers: Array.isArray(obj.unbalanced_vouchers)
      ? obj.unbalanced_vouchers.map((item) => asNumber(item)).filter((item) => item > 0)
      : [],
    note: asString(obj.note),
  };
}

export async function fetchTaxReadiness(): Promise<TaxReadinessReport> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/tax-readiness", authToken());
  const obj = asRecord(unwrapData(res)) ?? {};
  const items = Array.isArray(obj.items) ? obj.items : [];
  return {
    ready: asBool(obj.ready),
    required_open: asNumber(obj.required_open),
    year_start: asString(obj.year_start),
    items: items.map((item) => {
      const r = asRecord(item) ?? {};
      return {
        key: asString(r.key),
        title: asString(r.title),
        ok: asBool(r.ok),
        severity: asString(r.severity, "info"),
        detail: asString(r.detail),
        href: asString(r.href, "/admin/accounting"),
      };
    }),
    note: asString(obj.note),
  };
}

export async function fetchVatReport(options?: {
  from?: string;
  to?: string;
}): Promise<VatReport> {
  const params: Record<string, string> = {};
  if (options?.from) params.from = options.from;
  if (options?.to) params.to = options.to;
  const res = await FetchWithJwtClient("GET", "/api/accounting/vat", authToken(), params);
  return parseVatReport(unwrapData(res));
}

export async function fetchBalanceSheet(options?: {
  asOf?: string;
}): Promise<BalanceSheetReport> {
  const params: Record<string, string> = {};
  if (options?.asOf) params.as_of = options.asOf;
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/balance-sheet",
    authToken(),
    params,
  );
  const obj = asRecord(unwrapData(res)) ?? {};
  const equation = asRecord(obj.equation) ?? {};
  const compare = Array.isArray(obj.cash_compare) ? obj.cash_compare : [];
  return {
    as_of: obj.as_of == null ? null : asString(obj.as_of),
    assets: parseBalanceSection(obj.assets),
    liabilities: parseBalanceSection(obj.liabilities),
    equity: parseBalanceSection(obj.equity),
    current_profit: asNumber(obj.current_profit),
    current_profit_label: asString(obj.current_profit_label, "سود جاری"),
    equation: {
      assets: asNumber(equation.assets),
      liabilities_equity_profit: asNumber(equation.liabilities_equity_profit),
      balanced: asBool(equation.balanced, true),
    },
    cash_compare: compare.map((row) => {
      const r = asRecord(row) ?? {};
      return {
        code: asString(r.code),
        name: asString(r.name) || undefined,
        linked_type: r.linked_type == null ? null : asString(r.linked_type),
        shop_account_id:
          r.shop_account_id == null ? null : asNumber(r.shop_account_id, 0) || null,
        ledger_balance: asNumber(r.ledger_balance),
        operational_balance:
          r.operational_balance == null ? null : asNumber(r.operational_balance),
        difference: r.difference == null ? null : asNumber(r.difference),
        note: r.note == null ? null : asString(r.note),
      };
    }),
    note: asString(obj.note),
  };
}

export type OpeningStatus = {
  posted: boolean;
  cash_matches: boolean;
  settled: boolean;
};

export async function fetchAccountingOpeningStatus(): Promise<OpeningStatus> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/opening", authToken());
  const obj = asRecord(unwrapData(res)) ?? {};
  return {
    posted: asBool(obj.posted),
    cash_matches: asBool(obj.cash_matches),
    settled: asBool(obj.settled),
  };
}

export async function postAccountingOpening(date?: string): Promise<OpeningResult> {
  const res = await FetchWithJwtClient(
    "POST",
    "/api/accounting/opening",
    authToken(),
    {},
    { body: JSON.stringify(date ? { date } : {}) },
  );
  const obj = asRecord(res) ?? {};
  if (obj.hasError) throwApiError(obj, "خطا در ثبت افتتاحیه");
  const nested = asRecord(obj.data);
  const voucherRaw = nested && (nested.id != null || nested.number != null) ? nested : obj.data;
  return {
    ok: asBool(obj.ok, true),
    already_posted: asBool(obj.already_posted, false),
    message: asString(obj.message, "انجام شد."),
    data: parseVoucher(voucherRaw),
    statusCode: asNumber(obj.statusCode, 200),
  };
}

export type PeriodCloseMode = "year" | "mid";

export type PeriodCloseStep = {
  key: string;
  title: string;
  ok: boolean;
  detail: string;
  hint: string | null;
};

export type PeriodCloseLine = {
  account_id: number;
  account_code: string;
  account_name: string;
  debit: number;
  credit: number;
  description: string;
};

export type PeriodClosePreview = {
  mode: PeriodCloseMode;
  year: number;
  as_of: string;
  period_from: string | null;
  closed_through: string | null;
  can_close: boolean;
  already_posted: boolean;
  steps: PeriodCloseStep[];
  trial_balance: {
    balanced: boolean;
    totals: TrialBalanceReport["totals"];
  };
  profit_loss: ProfitLossReport;
  lines: PeriodCloseLine[];
  voucher: AccountingVoucher | null;
  note: string;
};

export type PeriodCloseStatus = {
  closed_through: string | null;
  latest: AccountingVoucher | null;
  history: AccountingVoucher[];
  default_year: number;
  today: string;
  jalali_year_end: string;
};

export type PeriodCloseResult = {
  ok: boolean;
  already_posted: boolean;
  message: string;
  data: AccountingVoucher | null;
  preview: PeriodClosePreview | null;
  statusCode: number;
};

function parsePeriodStep(raw: unknown): PeriodCloseStep {
  const obj = asRecord(raw) ?? {};
  return {
    key: asString(obj.key),
    title: asString(obj.title),
    ok: asBool(obj.ok, false),
    detail: asString(obj.detail),
    hint: obj.hint == null || obj.hint === "" ? null : asString(obj.hint),
  };
}

function parsePeriodLine(raw: unknown): PeriodCloseLine {
  const obj = asRecord(raw) ?? {};
  return {
    account_id: asNumber(obj.account_id),
    account_code: asString(obj.account_code),
    account_name: asString(obj.account_name),
    debit: asNumber(obj.debit),
    credit: asNumber(obj.credit),
    description: asString(obj.description),
  };
}

function parsePeriodPreview(raw: unknown): PeriodClosePreview | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const tb = asRecord(obj.trial_balance) ?? {};
  const totals = asRecord(tb.totals) ?? {};
  const pnl = asRecord(obj.profit_loss) ?? {};
  const steps = Array.isArray(obj.steps) ? obj.steps.map(parsePeriodStep) : [];
  const lines = Array.isArray(obj.lines) ? obj.lines.map(parsePeriodLine) : [];
  return {
    mode: asString(obj.mode, "year") === "mid" ? "mid" : "year",
    year: asNumber(obj.year),
    as_of: asString(obj.as_of),
    period_from: obj.period_from == null ? null : asString(obj.period_from),
    closed_through: obj.closed_through == null ? null : asString(obj.closed_through),
    can_close: asBool(obj.can_close, false),
    already_posted: asBool(obj.already_posted, false),
    steps,
    trial_balance: {
      balanced: asBool(tb.balanced, false),
      totals: {
        debit_turnover: asNumber(totals.debit_turnover),
        credit_turnover: asNumber(totals.credit_turnover),
        debit_balance: asNumber(totals.debit_balance),
        credit_balance: asNumber(totals.credit_balance),
      },
    },
    profit_loss: {
      from: pnl.from == null ? null : asString(pnl.from),
      to: pnl.to == null ? null : asString(pnl.to),
      sales: asNumber(pnl.sales),
      discounts: asNumber(pnl.discounts),
      cogs: asNumber(pnl.cogs),
      gross_profit: asNumber(pnl.gross_profit),
      operating_expense: asNumber(pnl.operating_expense),
      payroll: asNumber(pnl.payroll),
      loyalty: asNumber(pnl.loyalty),
      other_income: asNumber(pnl.other_income),
      net_profit: asNumber(pnl.net_profit),
      income_details: parseProfitLossDetails(pnl.income_details),
      expense_details: parseProfitLossDetails(pnl.expense_details),
      note: asString(pnl.note),
    },
    lines,
    voucher: parseVoucher(obj.voucher),
    note: asString(obj.note),
  };
}

export async function fetchPeriodCloseStatus(): Promise<PeriodCloseStatus> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/period-close", authToken());
  const obj = asRecord(unwrapData(res)) ?? {};
  const history = Array.isArray(obj.history) ? obj.history : [];
  return {
    closed_through: obj.closed_through == null ? null : asString(obj.closed_through),
    latest: parseVoucher(obj.latest),
    history: history.map(parseVoucher).filter((item): item is AccountingVoucher => item != null),
    default_year: asNumber(obj.default_year),
    today: asString(obj.today),
    jalali_year_end: asString(obj.jalali_year_end),
  };
}

export async function fetchPeriodClosePreview(options: {
  mode: PeriodCloseMode;
  year?: number;
  asOf?: string;
}): Promise<PeriodClosePreview> {
  const params: Record<string, string> = { mode: options.mode };
  if (options.year) params.year = String(options.year);
  if (options.asOf) params.as_of = options.asOf;
  const res = await FetchWithJwtClient(
    "GET",
    "/api/accounting/period-close/preview",
    authToken(),
    params,
  );
  const parsed = parsePeriodPreview(unwrapData(res));
  if (!parsed) throw new Error("پاسخ پیش‌نمایش بستن دوره نامعتبر است.");
  return parsed;
}

export async function postPeriodClose(options: {
  mode: PeriodCloseMode;
  year?: number;
  asOf?: string;
}): Promise<PeriodCloseResult> {
  const body: Record<string, unknown> = { mode: options.mode };
  if (options.year) body.year = options.year;
  if (options.asOf) body.as_of = options.asOf;
  const res = await FetchWithJwtClient(
    "POST",
    "/api/accounting/period-close",
    authToken(),
    {},
    { body: JSON.stringify(body) },
  );
  const obj = asRecord(res) ?? {};
  if (obj.hasError) throwApiError(obj, "خطا در بستن دوره");
  return {
    ok: asBool(obj.ok, true),
    already_posted: asBool(obj.already_posted, false),
    message: asString(obj.message, "انجام شد."),
    data: parseVoucher(obj.data),
    preview: parsePeriodPreview(obj.preview),
    statusCode: asNumber(obj.statusCode, 200),
  };
}

export async function reopenPeriodClose(): Promise<{ message: string; data: AccountingVoucher | null }> {
  const res = await FetchWithJwtClient(
    "POST",
    "/api/accounting/period-close/reopen",
    authToken(),
    {},
    { body: JSON.stringify({}) },
  );
  const obj = asRecord(res) ?? {};
  if (obj.hasError) throwApiError(obj, "خطا در بازگشایی دوره");
  return {
    message: asString(obj.message, "بازگشایی شد."),
    data: parseVoucher(obj.data),
  };
}

export type AccountingPostingMapRow = {
  event_key: string;
  group: string;
  group_label: string;
  label: string;
  description: string;
  default_code: string;
  is_custom: boolean;
  account_id: number | null;
  account: {
    id: number;
    code: string;
    name: string;
    level: string;
    kind: string;
    is_active: boolean;
  } | null;
};

export type AccountingPostingMapsResponse = {
  table_ready: boolean;
  data: AccountingPostingMapRow[];
};

function parsePostingMapRow(raw: unknown): AccountingPostingMapRow | null {
  const obj = asRecord(raw);
  if (!obj) return null;
  const eventKey = asString(obj.event_key);
  if (!eventKey) return null;
  const accountRaw = asRecord(obj.account);
  return {
    event_key: eventKey,
    group: asString(obj.group),
    group_label: asString(obj.group_label),
    label: asString(obj.label),
    description: asString(obj.description),
    default_code: asString(obj.default_code),
    is_custom: asBool(obj.is_custom, false),
    account_id: obj.account_id == null ? null : asNumber(obj.account_id, 0) || null,
    account: accountRaw
      ? {
          id: asNumber(accountRaw.id, 0),
          code: asString(accountRaw.code),
          name: asString(accountRaw.name),
          level: asString(accountRaw.level),
          kind: asString(accountRaw.kind),
          is_active: asBool(accountRaw.is_active, true),
        }
      : null,
  };
}

export async function fetchAccountingPostingMaps(): Promise<AccountingPostingMapsResponse> {
  const res = await FetchWithJwtClient("GET", "/api/accounting/posting-maps", authToken());
  const obj = asRecord(res) ?? {};
  if (obj.hasError) throwApiError(obj, "خطا در دریافت نگاشت حساب‌ها");
  const list = Array.isArray(obj.data) ? obj.data : [];
  return {
    table_ready: asBool(obj.table_ready, true),
    data: list.map(parsePostingMapRow).filter((item): item is AccountingPostingMapRow => item != null),
  };
}

export async function updateAccountingPostingMap(
  eventKey: string,
  accountId: number | null,
): Promise<AccountingPostingMapRow> {
  const res = await FetchWithJwtClient(
    "PUT",
    `/api/accounting/posting-maps/${encodeURIComponent(eventKey)}`,
    authToken(),
    {},
    { body: JSON.stringify({ account_id: accountId }) },
  );
  const obj = asRecord(res) ?? {};
  if (obj.hasError) throwApiError(obj, "خطا در ذخیره نگاشت");
  const parsed = parsePostingMapRow(obj.data);
  if (!parsed) throwApiError(obj, "ذخیره شد ولی پاسخ نامعتبر بود.");
  return parsed;
}
