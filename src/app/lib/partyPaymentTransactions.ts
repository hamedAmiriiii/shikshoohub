export type PartyPaymentSide = "all" | "debtor" | "creditor";

export type PartyPaymentTransaction = {
  id: string;
  side: "debtor" | "creditor";
  side_label?: string;
  method: string;
  method_label?: string;
  amount: number;
  cash_amount?: number;
  card_amount?: number;
  cheque_amount?: number;
  paid_at?: string | null;
  paid_at_jalali?: string | null;
  phone?: string | null;
  party_name?: string | null;
  title: string;
  invoice_count?: number;
  purchase_ids?: number[];
  document_ids?: number[];
  settlement_batch_id?: string | null;
  is_batch?: boolean;
  shop_account_id?: number | null;
  shop_account_name?: string | null;
  cheque_id?: number | null;
  cheque_number?: string | null;
  note?: string | null;
  href?: string | null;
};

export type PartyPaymentTransactionsMeta = {
  total?: number;
  page?: number;
  per_page?: number;
  last_page?: number;
  side?: string;
  debtor_count?: number;
  creditor_count?: number;
  debtor_amount?: number;
  creditor_amount?: number;
};

export function extractPartyPaymentTransactions(res: unknown): PartyPaymentTransaction[] {
  if (!res || typeof res !== "object") return [];
  const obj = res as Record<string, unknown>;
  const list = Array.isArray(obj.data) ? obj.data : Array.isArray(obj) ? obj : [];
  return list.map((item) => {
    const row = item as Record<string, unknown>;
    return {
      id: String(row.id ?? ""),
      side: row.side === "creditor" ? "creditor" : "debtor",
      side_label: typeof row.side_label === "string" ? row.side_label : undefined,
      method: String(row.method ?? ""),
      method_label: typeof row.method_label === "string" ? row.method_label : undefined,
      amount: Number(row.amount || 0),
      cash_amount: Number(row.cash_amount || 0),
      card_amount: Number(row.card_amount || 0),
      cheque_amount: Number(row.cheque_amount || 0),
      paid_at: typeof row.paid_at === "string" ? row.paid_at : null,
      paid_at_jalali: typeof row.paid_at_jalali === "string" ? row.paid_at_jalali : null,
      phone: typeof row.phone === "string" ? row.phone : null,
      party_name: typeof row.party_name === "string" ? row.party_name : null,
      title: String(row.title ?? ""),
      invoice_count: Number(row.invoice_count || 0),
      purchase_ids: Array.isArray(row.purchase_ids)
        ? row.purchase_ids.map((id) => Number(id)).filter((id) => id > 0)
        : [],
      document_ids: Array.isArray(row.document_ids)
        ? row.document_ids.map((id) => Number(id)).filter((id) => id > 0)
        : [],
      settlement_batch_id:
        typeof row.settlement_batch_id === "string" ? row.settlement_batch_id : null,
      is_batch: Boolean(row.is_batch),
      shop_account_id: row.shop_account_id != null ? Number(row.shop_account_id) : null,
      shop_account_name:
        typeof row.shop_account_name === "string" ? row.shop_account_name : null,
      cheque_id: row.cheque_id != null ? Number(row.cheque_id) : null,
      cheque_number: typeof row.cheque_number === "string" ? row.cheque_number : null,
      note: typeof row.note === "string" ? row.note : null,
      href: typeof row.href === "string" ? row.href : null,
    } satisfies PartyPaymentTransaction;
  });
}

export function extractPartyPaymentMeta(res: unknown): PartyPaymentTransactionsMeta {
  if (!res || typeof res !== "object") return {};
  const obj = res as Record<string, unknown>;
  if (!obj.meta || typeof obj.meta !== "object") return {};
  return obj.meta as PartyPaymentTransactionsMeta;
}
