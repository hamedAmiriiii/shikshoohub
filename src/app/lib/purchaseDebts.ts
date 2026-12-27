export type PurchaseDebtStatus = "pending" | "settled" | "all";

export type PurchaseDebtorRow = {
  phone: string;
  name?: string | null;
  customer_name?: string | null;
  debt_count: number;
  total_debt_amount?: number;
  purchases?: PurchaseDebtInvoice[];
};

export type PurchaseDebtPayment = {
  id?: number;
  card_amount?: number;
  cash_amount?: number;
  cheque_amount?: number;
  payroll_deduction_amount?: number;
  employee_payroll_item_id?: number | null;
  cheque_id?: number | null;
  cheque_number?: string | null;
  amount?: number;
  note?: string | null;
  settlement_batch_id?: string | null;
  paid_at?: string | null;
  shop_account_id?: number | null;
  shop_account_name?: string | null;
};

export type PurchaseDebtPaymentBatch = {
  settlement_batch_id: string;
  paid_at?: string | null;
  card_amount?: number;
  cash_amount?: number;
  cheque_amount?: number;
  payroll_deduction_amount?: number;
  amount?: number;
  note?: string | null;
  shop_account_id?: number | null;
  shop_account_name?: string | null;
  purchase_ids?: number[];
  invoice_count?: number;
};

export type PurchaseDebtProduct = {
  id?: number;
  product_id?: number;
  name?: string;
  product_name?: string;
  quantity?: number;
  sale_price?: number;
  unit_price?: number;
  line_total?: number;
  size?: string | null;
  color?: string | null;
};

export type PurchaseDebtInvoice = {
  id: number;
  purchase_id?: number;
  is_manual?: boolean;
  can_delete?: boolean;
  phone?: string;
  name?: string | null;
  customer_name?: string | null;
  status?: string;
  payment_type?: string;
  payment_type_label?: string;
  total_amount?: number;
  payable_amount?: number;
  invoice_payable_amount?: number;
  paid_amount?: number;
  remaining_amount?: number;
  debt_amount?: number;
  amount?: number;
  discount_amount?: number;
  credit_used?: number;
  created_at?: string;
  settled_at?: string | null;
  debt_settled_at?: string | null;
  is_debt_settled?: boolean;
  products?: PurchaseDebtProduct[];
  items?: PurchaseDebtProduct[];
  debt_payments?: PurchaseDebtPayment[];
};

export type PurchaseDebtsGridMeta = {
  total_debtors?: number;
  total_debt_amount?: number;
  total_debt_count?: number;
};

export type PurchaseDebtsGridResponse = {
  data?: PurchaseDebtorRow[];
  meta?: PurchaseDebtsGridMeta;
  total?: number;
};

function normalizeDebtInvoice(raw: Record<string, unknown>): PurchaseDebtInvoice {
  const invoice = { ...(raw as PurchaseDebtInvoice) };
  if (!invoice.status) {
    if (invoice.is_debt_settled === true) invoice.status = "settled";
    else if (invoice.is_debt_settled === false) invoice.status = "pending";
  }
  return invoice;
}

export function extractDebtorList(res: unknown): PurchaseDebtorRow[] {
  if (!res || typeof res !== "object") return [];
  const obj = res as Record<string, unknown>;
  if (Array.isArray(obj.data)) {
    return (obj.data as Record<string, unknown>[]).map((row) => ({
      phone: String(row.phone ?? ""),
      name: typeof row.name === "string" && row.name.trim() ? row.name : (typeof row.customer_name === "string" ? row.customer_name : null),
      customer_name: typeof row.customer_name === "string" ? row.customer_name : (typeof row.name === "string" ? row.name : null),
      debt_count: Number(row.debt_count) || 0,
      total_debt_amount: getDebtorTotalAmount(row),
      purchases: Array.isArray(row.purchases)
        ? row.purchases.map((p) => normalizeDebtInvoice(p as Record<string, unknown>))
        : undefined,
    }));
  }
  if (Array.isArray(obj)) return obj as PurchaseDebtorRow[];
  return [];
}

function getDebtorTotalAmount(row: Record<string, unknown>): number {
  if (typeof row.total_debt_amount === "number") return row.total_debt_amount;
  if (Array.isArray(row.purchases)) {
    return row.purchases.reduce((sum, item) => {
      const invoice = normalizeDebtInvoice(item as Record<string, unknown>);
      return sum + getDebtInvoiceAmount(invoice);
    }, 0);
  }
  return 0;
}

export function extractDebtGridMeta(res: unknown): PurchaseDebtsGridMeta {
  if (!res || typeof res !== "object") return {};
  const obj = res as Record<string, unknown>;
  if (obj.meta && typeof obj.meta === "object") return obj.meta as PurchaseDebtsGridMeta;
  return {};
}

export function extractDebtInvoiceList(res: unknown): PurchaseDebtInvoice[] {
  if (!res || typeof res !== "object") return [];
  const obj = res as Record<string, unknown>;

  let list: unknown[] = [];
  if (Array.isArray(obj.purchases)) {
    list = obj.purchases;
  } else if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) {
    const data = obj.data as Record<string, unknown>;
    if (Array.isArray(data.purchases)) list = data.purchases;
  } else if (Array.isArray(obj.data)) {
    list = obj.data;
  } else if (Array.isArray(obj)) {
    list = obj;
  }

  return list.map((item) => normalizeDebtInvoice(item as Record<string, unknown>));
}

export function extractDebtPaymentBatches(res: unknown): PurchaseDebtPaymentBatch[] {
  if (!res || typeof res !== "object") return [];
  const obj = res as Record<string, unknown>;
  const raw = Array.isArray(obj.payment_batches) ? obj.payment_batches : [];
  return raw
    .map((item) => {
      const row = item as Record<string, unknown>;
      const batchId = String(row.settlement_batch_id ?? "").trim();
      if (!batchId) return null;
      return {
        settlement_batch_id: batchId,
        paid_at: typeof row.paid_at === "string" ? row.paid_at : null,
        card_amount: Number(row.card_amount || 0),
        cash_amount: Number(row.cash_amount || 0),
        cheque_amount: Number(row.cheque_amount || 0),
        payroll_deduction_amount: Number(row.payroll_deduction_amount || 0),
        amount: Number(row.amount || 0),
        note: typeof row.note === "string" ? row.note : null,
        shop_account_id: row.shop_account_id != null ? Number(row.shop_account_id) : null,
        shop_account_name: typeof row.shop_account_name === "string" ? row.shop_account_name : null,
        purchase_ids: Array.isArray(row.purchase_ids)
          ? row.purchase_ids.map((id) => Number(id)).filter((id) => id > 0)
          : [],
        invoice_count: Number(row.invoice_count || 0),
      } satisfies PurchaseDebtPaymentBatch;
    })
    .filter((row): row is PurchaseDebtPaymentBatch => row != null);
}

export function paymentMethodLabel(card = 0, cash = 0, cheque = 0, payrollDeduction = 0): string {
  if (payrollDeduction > 0 && card <= 0 && cash <= 0 && cheque <= 0) return "کسر از حقوق";
  if (cheque > 0 && card <= 0 && cash <= 0) return "چک";
  if (card > 0 && cash > 0) return "ترکیبی";
  if (card > 0) return "کارت";
  return "نقد";
}

export function getDebtInvoiceId(invoice: PurchaseDebtInvoice): number {
  return invoice.purchase_id ?? invoice.id;
}

export function getDebtInvoiceAmount(invoice: PurchaseDebtInvoice): number {
  if (typeof invoice.remaining_amount === "number") return invoice.remaining_amount;
  if (typeof invoice.payable_amount === "number") return invoice.payable_amount;
  if (typeof invoice.debt_amount === "number") return invoice.debt_amount;
  if (typeof invoice.total_amount === "number") return invoice.total_amount;
  if (typeof invoice.amount === "number") return invoice.amount;
  return 0;
}

export function getDebtInvoicePaidAmount(invoice: PurchaseDebtInvoice): number {
  if (typeof invoice.paid_amount === "number") return invoice.paid_amount;
  if (Array.isArray(invoice.debt_payments)) {
    return invoice.debt_payments.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  }
  return 0;
}

export function getDebtInvoiceOriginalAmount(invoice: PurchaseDebtInvoice): number {
  if (typeof invoice.invoice_payable_amount === "number") return invoice.invoice_payable_amount;
  if (typeof invoice.total_amount === "number") return invoice.total_amount;
  return getDebtInvoiceAmount(invoice);
}

export function getDebtorDisplayName(row: PurchaseDebtorRow | PurchaseDebtInvoice | { name?: string | null; customer_name?: string | null }): string {
  const name = (row.customer_name || row.name || "").trim();
  return name;
}

export function getDebtInvoiceProducts(invoice: PurchaseDebtInvoice): PurchaseDebtProduct[] {
  return invoice.products || invoice.items || [];
}

export function getDebtProductName(product: PurchaseDebtProduct): string {
  return product.product_name || product.name || "—";
}

export function isDebtInvoicePending(invoice: PurchaseDebtInvoice): boolean {
  if (invoice.is_debt_settled === true) return false;
  if (invoice.is_debt_settled === false) return true;
  return invoice.status !== "settled";
}

export function formatDebtStatus(invoice: PurchaseDebtInvoice | string | undefined): string {
  if (!invoice) return "—";
  if (typeof invoice === "string") {
    if (invoice === "pending") return "تسویه‌نشده";
    if (invoice === "settled") return "تسویه‌شده";
    return invoice;
  }
  if (invoice.is_debt_settled === true) return "تسویه‌شده";
  if (getDebtInvoicePaidAmount(invoice) > 0) return "پرداخت ناقص";
  if (invoice.is_debt_settled === false) return "تسویه‌نشده";
  if (invoice.status === "pending") return "تسویه‌نشده";
  if (invoice.status === "settled") return "تسویه‌شده";
  return invoice.payment_type_label || invoice.status || "—";
}
