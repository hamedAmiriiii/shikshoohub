"use client";

import { Box, Typography } from "@mui/material";
import DocumentPaymentFields from "@/app/admin/DocumentPaymentFields";
import { formatAmountNumber } from "@/app/lib/amountInput";
import {
  buildDocumentPaymentPayload,
  type DocumentPaymentFormState,
} from "@/app/lib/documentPayments";

export function invoicePayableAmount(invoice?: {
  amount?: number | string | null;
  vat_amount?: number | string | null;
  discount_amount?: number | string | null;
  payable_amount?: number | string | null;
} | null): number {
  if (!invoice) return 0;
  const payable = Number(invoice.payable_amount);
  if (Number.isFinite(payable)) return Math.max(0, Math.round(payable));
  const base = Number(invoice.amount) || 0;
  const vat = Number(invoice.vat_amount) || 0;
  const discount = Number(invoice.discount_amount) || 0;
  return Math.max(0, Math.round(base + vat - discount));
}

export function payableChange(nextPayable: number, previousPayable: number): number {
  return Math.round(nextPayable) - Math.round(previousPayable);
}

export function buildPayableDeltaPayload(
  form: DocumentPaymentFormState,
  delta: number,
): { payload: Record<string, unknown>; error?: undefined } | { payload?: undefined; error: string } {
  const payment = buildDocumentPaymentPayload(form, delta);
  if (payment.error || !payment.payload) {
    return { error: payment.error || "روش پرداخت مانده را مشخص کنید" };
  }
  return { payload: { ...payment.payload, settle_delta: true } };
}

export default function InvoicePayableChangeFields({
  previousPayable,
  nextPayable,
  value,
  onChange,
  disabled,
  accountName,
}: {
  previousPayable: number;
  nextPayable: number;
  value: DocumentPaymentFormState;
  onChange: (next: DocumentPaymentFormState) => void;
  disabled?: boolean;
  accountName?: string;
}) {
  const delta = payableChange(nextPayable, previousPayable);
  if (delta === 0) return null;

  if (delta > 0) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, mt: 0.5 }}>
        <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 700 }}>
          مبلغ فاکتور {formatAmountNumber(delta)} تومان زیاد شد
        </Typography>
        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
          مانده را مشخص کنید: نقد از کدام حساب، چک، یا نسیه. پرداخت‌های قبلی فاکتور دست نمی‌خورند.
        </Typography>
        <DocumentPaymentFields
          compact
          value={value}
          onChange={onChange}
          totalAmount={delta}
          disabled={disabled}
        />
      </Box>
    );
  }

  const refund = Math.abs(delta);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4, mt: 0.5 }}>
      <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 700 }}>
        مبلغ فاکتور {formatAmountNumber(refund)} تومان کم شد
      </Typography>
      <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
        اول نسیه اصلاح می‌شود. اگر قبلاً از حساب پرداخت شده باشد، همان مبلغ به
        {accountName ? ` حساب «${accountName}»` : " همان حساب"} برمی‌گردد.
      </Typography>
    </Box>
  );
}
