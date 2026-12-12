/** قرارداد خدمات حسابداری فروشگاه — هم‌نسخه با AccountingServiceContractService::VERSION */
export const ACCOUNTING_SERVICE_CONTRACT_VERSION = "1";

export type AccountingServiceOfferStatus =
  | "requested"
  | "configured"
  | "signed"
  | "cancelled";

export type AccountingServiceClause = {
  title: string;
  body: string;
  highlight?: boolean;
};

export type AccountingServiceOfferItem = {
  id?: number;
  addon_id?: number | null;
  title: string;
  price_rial: number;
  price_toman?: number;
  sort_order?: number;
};

export type AccountingServiceOffer = {
  id: number;
  atelier_id: number;
  shop_name?: string | null;
  status: AccountingServiceOfferStatus | string;
  status_label?: string;
  base_fee_rial?: number | null;
  base_fee_toman?: number | null;
  monthly_fee_rial?: number;
  monthly_fee_toman?: number;
  service_starts_on?: string | null;
  service_starts_on_jalali?: string | null;
  service_ends_on?: string | null;
  service_ends_on_jalali?: string | null;
  payment_day?: number;
  contract_number?: number | null;
  employer_name?: string | null;
  employer_national_id?: string | null;
  employer_address?: string | null;
  employer_phone?: string | null;
  admin_note?: string | null;
  requested_at?: string | null;
  configured_at?: string | null;
  items?: AccountingServiceOfferItem[];
  clauses?: AccountingServiceClause[];
  can_sign?: boolean;
  signed_at?: string | null;
  contract_id?: number | null;
  provider?: {
    name: string;
    address: string;
    phone: string;
    bank_name: string;
    card: string;
  };
};

export type AccountingServiceInvoice = {
  id: number;
  contract_id: number;
  period_key: string;
  period_label?: string | null;
  amount_rial: number;
  amount_toman: number;
  due_on?: string | null;
  due_on_jalali?: string | null;
  status: string;
  payable: boolean;
  paid_at?: string | null;
};

export type AccountingServiceAddon = {
  id: number;
  title: string;
  price_rial: number;
  price_toman: number;
  is_active: boolean;
  sort_order: number;
};

export type AccountingServiceShopState = {
  has_offer: boolean;
  offer: AccountingServiceOffer | null;
  contract: {
    id: number;
    contract_number: number;
    monthly_fee_rial: number;
    monthly_fee_toman: number;
    service_starts_on?: string | null;
    service_starts_on_jalali?: string | null;
    service_ends_on?: string | null;
    service_ends_on_jalali?: string | null;
    payment_day: number;
    signed_at?: string | null;
    status: string;
    snapshot?: Record<string, unknown> | null;
  } | null;
  invoices: AccountingServiceInvoice[];
  can_request: boolean;
  party_defaults?: Record<string, string | null>;
};

export function formatAccountingToman(rialOrToman: number, fromRial = false): string {
  const toman = fromRial ? Math.floor(Math.max(0, rialOrToman) / 10) : Math.max(0, Math.round(rialOrToman));
  return `${new Intl.NumberFormat("fa-IR").format(toman)} تومان`;
}

export function offerStatusColor(status: string): "default" | "warning" | "info" | "success" | "error" {
  switch (status) {
    case "requested":
      return "warning";
    case "configured":
      return "info";
    case "signed":
      return "success";
    case "cancelled":
      return "error";
    default:
      return "default";
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** بندهای قرارداد از پیشنهاد یا اسنپ‌شات امضا */
export function resolveAccountingContractClauses(
  offer?: AccountingServiceOffer | null,
  snapshot?: Record<string, unknown> | null,
): AccountingServiceClause[] {
  if (offer?.clauses?.length) return offer.clauses;
  const raw = snapshot?.clauses;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      if (!row || typeof row !== "object") return null;
      const item = row as Record<string, unknown>;
      const title = typeof item.title === "string" ? item.title : "";
      const body = typeof item.body === "string" ? item.body : "";
      if (!title && !body) return null;
      return {
        title,
        body,
        highlight: Boolean(item.highlight),
      } satisfies AccountingServiceClause;
    })
    .filter((row): row is AccountingServiceClause => Boolean(row));
}

export type AccountingContractPrintInput = {
  contractNumber?: number | string | null;
  shopName?: string | null;
  employerName?: string | null;
  monthlyFeeRial?: number | null;
  serviceStartsOnJalali?: string | null;
  serviceEndsOnJalali?: string | null;
  signedAt?: string | null;
  clauses: AccountingServiceClause[];
};

/** خروجی پرینت / ذخیره PDF از دیالوگ چاپ مرورگر */
export function printAccountingServiceContract(input: AccountingContractPrintInput): void {
  if (typeof window === "undefined") return;
  if (!input.clauses.length) return;

  const numberLabel = input.contractNumber != null && input.contractNumber !== ""
    ? String(input.contractNumber)
    : "—";
  const metaParts = [
    input.shopName ? `فروشگاه: ${input.shopName}` : null,
    input.employerName ? `کارفرما: ${input.employerName}` : null,
    input.monthlyFeeRial != null
      ? `حق‌الزحمه ماهانه: ${formatAccountingToman(input.monthlyFeeRial, true)}`
      : null,
    input.serviceStartsOnJalali
      ? `شروع: ${input.serviceStartsOnJalali}${input.serviceEndsOnJalali ? ` تا ${input.serviceEndsOnJalali}` : ""}`
      : null,
    input.signedAt ? `امضا: ${input.signedAt}` : null,
  ].filter(Boolean);

  const clausesHtml = input.clauses
    .map((clause) => {
      const highlight = clause.highlight
        ? "border:1px solid #f0b429;background:#fff8e8;padding:10px 12px;border-radius:8px;"
        : "";
      return `<section style="margin:0 0 14px;${highlight}">
  <h2 style="font-size:13.5px;margin:0 0 6px;font-weight:800;">${escapeHtml(clause.title)}</h2>
  <p style="margin:0;font-size:12.5px;line-height:2;text-align:justify;white-space:pre-wrap;">${escapeHtml(clause.body)}</p>
</section>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>قرارداد حسابداری ${escapeHtml(numberLabel)}</title>
  <style>
    body { font-family: Tahoma, "Segoe UI", Arial, sans-serif; color: #111; padding: 18px 22px; margin: 0; }
    .header { border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 16px; }
    .header h1 { font-size: 18px; margin: 0 0 6px; }
    .meta { font-size: 12px; color: #444; line-height: 1.9; }
    .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 28px; page-break-inside: avoid; }
    .sign .box { border-top: 1px solid #999; padding-top: 10px; font-size: 12px; min-height: 72px; }
    .hint { margin-top: 18px; font-size: 11px; color: #666; }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>قرارداد خدمات حسابداری فروشگاه — وبینو</h1>
    <div class="meta">
      <div>شماره قرارداد: <b>${escapeHtml(numberLabel)}</b></div>
      ${metaParts.map((line) => `<div>${escapeHtml(String(line))}</div>`).join("")}
    </div>
  </div>
  ${clausesHtml}
  <div class="sign">
    <div class="box">
      <div><b>طرف اول — مجری (وبینو)</b></div>
      <div>نام نماینده: ................................</div>
      <div>امضا و مهر:</div>
    </div>
    <div class="box">
      <div><b>طرف دوم — کارفرما</b></div>
      <div>نام: ${escapeHtml(input.employerName || "................................")}</div>
      <div>امضا / تأیید دیجیتال:</div>
    </div>
  </div>
  <p class="hint">برای ذخیره PDF از پنجره چاپ، مقصد را «Save as PDF» / «ذخیره به‌صورت PDF» انتخاب کنید.</p>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:900px;height:700px;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      iframe.remove();
      return;
    }
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    frameWindow.focus();
    frameWindow.print();
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}
