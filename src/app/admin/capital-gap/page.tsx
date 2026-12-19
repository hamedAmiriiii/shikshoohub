"use client";

import { useCallback, useEffect, useState } from "react";
import { Box, CircularProgress, Typography, Tooltip } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { adminPageSx } from "@/app/admin/theme/adminTheme";

type CapitalGapReport = {
  invoices_payable: number;
  sales_total: number;
  credit_used: number;
  customer_debt_uncollected: number;
  sales_usable: number;
  capital_gap: number;
  invoices_paid_from_shop: number;
  supplier_ap_open: number;
  meta?: {
    formula?: {
      sales_usable?: string;
      capital_gap?: string;
    };
  };
};

const formatNumber = (num: number) => new Intl.NumberFormat("fa-IR").format(Math.round(num || 0));

const panelSx = {
  bgcolor: "var(--admin-surface)",
  border: "1px solid var(--admin-border)",
  borderRadius: "14px",
} as const;

function Row({
  label,
  amount,
  hint,
  strong,
  accent,
  muted,
}: {
  label: string;
  amount: number;
  hint?: string;
  strong?: boolean;
  accent?: boolean;
  muted?: boolean;
}) {
  const color = accent
    ? "var(--admin-accent)"
    : muted
      ? "var(--admin-text-muted)"
      : "var(--admin-text)";

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 1.5,
        py: strong ? 1.1 : 0.85,
        borderBottom: "1px solid var(--admin-divider)",
        "&:last-of-type": { borderBottom: "none" },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: strong ? 14 : 13,
            fontWeight: strong ? 800 : 600,
            color: "var(--admin-text)",
          }}
        >
          {label}
        </Typography>
        {hint ? (
          <Tooltip
            title={hint}
            arrow
            slotProps={{
              tooltip: {
                sx: {
                  bgcolor: "var(--admin-surface-alt)",
                  color: "var(--admin-text)",
                  border: "1px solid var(--admin-border)",
                  fontSize: 12,
                },
              },
            }}
          >
            <InfoOutlinedIcon sx={{ fontSize: 15, color: "var(--admin-text-muted)", cursor: "help" }} />
          </Tooltip>
        ) : null}
      </Box>
      <Typography
        sx={{
          fontSize: strong ? 16 : 13.5,
          fontWeight: strong ? 800 : 700,
          color,
          whiteSpace: "nowrap",
          direction: "ltr",
        }}
      >
        {formatNumber(amount)}
      </Typography>
    </Box>
  );
}

export default function CapitalGapPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CapitalGapReport | null>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    const token = tokenCode();
    try {
      const res = await apiRequestError("Get", {}, {}, "/api/financial-report/capital-gap", true, true, token);
      if (res.hasError) {
        let message = "خطا در دریافت گزارش شکاف سرمایه";
        try {
          message = JSON.parse(res.errorText)?.message || message;
        } catch {
          /* ignore */
        }
        toast.error(message);
        setData(null);
        return;
      }
      setData(res as CapitalGapReport);
    } catch {
      toast.error("خطا در دریافت گزارش شکاف سرمایه");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  return (
    <Box sx={{ ...adminPageSx, direction: "rtl", pb: "100px" }}>
      <Box sx={{ mb: 2 }}>
        <Typography sx={{ color: "var(--admin-text)", fontSize: 16, fontWeight: 800 }}>
          شکاف سرمایه
        </Typography>
        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12.5, mt: 0.4, lineHeight: 1.6 }}>
          مقایسه کل فاکتور خرید با فروش قابل‌استفاده؛ نشان می‌دهد چقدر سرمایه در موجودی، نسیه بستانکاران یا شکاف
          مانده است.
        </Typography>
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : !data ? (
        <Box sx={{ ...panelSx, p: 3, textAlign: "center" }}>
          <Typography sx={{ color: "var(--admin-text-muted)" }}>داده‌ای برای نمایش نیست</Typography>
        </Box>
      ) : (
        <Box sx={{ display: "grid", gap: 1.5, maxWidth: 720 }}>
          <Box sx={{ ...panelSx, p: { xs: 1.5, md: 2 } }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text-muted)", mb: 0.5 }}>
              جریان فروش و فاکتور
            </Typography>
            <Row label="کل فاکتور خرید" amount={data.invoices_payable} strong hint="جمع مبلغ قابل‌پرداخت فاکتورهای خرید (با VAT و تخفیف)" />
            <Row label="فروش کل" amount={data.sales_total} />
            <Row label="− اعتبار" amount={data.credit_used} muted hint="اعتبار مصرف‌شده روی فروش‌ها" />
            <Row label="− نسیه مشتری باز" amount={data.customer_debt_uncollected} muted hint="مانده نسیه فروش‌هایی که هنوز وصول نشده" />
            <Row
              label="فروش قابل‌استفاده"
              amount={data.sales_usable}
              strong
              accent
              hint={data.meta?.formula?.sales_usable || "فروش کل − اعتبار − نسیه مشتری باز"}
            />
            <Row
              label="شکاف سرمایه"
              amount={data.capital_gap}
              strong
              hint={data.meta?.formula?.capital_gap || "کل فاکتور خرید − فروش قابل‌استفاده"}
            />
          </Box>

          <Box sx={{ ...panelSx, p: { xs: 1.5, md: 2 } }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text-muted)", mb: 0.5 }}>
              پرداخت فاکتور و بستانکاران
            </Typography>
            <Row
              label="فاکتور پرداخت از مغازه"
              amount={data.invoices_paid_from_shop}
              hint="مبالغ تسویه‌شده فاکتور خرید از حساب‌های فروشگاه"
            />
            <Row
              label="بدهی باز بستانکاران"
              amount={data.supplier_ap_open}
              strong
              hint="نسیهٔ تسویه‌نشده روی فاکتورهای خرید"
            />
          </Box>

          <Box
            sx={{
              ...panelSx,
              p: 1.5,
              bgcolor: "var(--admin-surface-alt)",
            }}
          >
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", lineHeight: 1.7 }}>
              اعداد به تومان و برای کل دورهٔ فروشگاه است. شکاف سرمایه مثبت یعنی فاکتور خرید از فروش نقدشونده بیشتر
              بوده (موجودی، نسیه مشتری، یا منابع دیگر).
            </Typography>
          </Box>
        </Box>
      )}

      <ToastContainer autoClose={3000} style={{ marginBottom: "76px", borderRadius: "15px" }} position="bottom-right" />
    </Box>
  );
}
