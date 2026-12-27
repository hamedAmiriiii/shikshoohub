"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { adminPageSx } from "@/app/admin/theme/adminTheme";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";
import { todayJalaliDateObject } from "@/app/lib/cheques";

type CapitalGapRow = {
  index: number;
  key: string;
  label: string;
  amount: number;
  strong?: boolean;
  muted?: boolean;
  accent?: boolean;
};

type CapitalGapReport = {
  expenses_current?: number;
  expenses_capital?: number;
  expenses_total?: number;
  invoices_payable: number;
  spend_total?: number;
  sales_total: number;
  returns_total?: number;
  credit_used: number;
  customer_debt_uncollected: number;
  sales_usable: number;
  initial_capital_approx?: number;
  equity_311?: number;
  capital_gap: number;
  invoices_paid_from_shop: number;
  supplier_ap_open: number;
  rows?: CapitalGapRow[];
  meta?: {
    scope?: string;
    period_label?: string;
    jalali_year?: number | null;
    jalali_month?: number | null;
    formula?: Record<string, string>;
  };
};

type ScopeMode = "all" | "month";

const formatNumber = (num: number) => new Intl.NumberFormat("fa-IR").format(Math.round(num || 0));

const MONTHS = [
  { value: 1, label: "فروردین" },
  { value: 2, label: "اردیبهشت" },
  { value: 3, label: "خرداد" },
  { value: 4, label: "تیر" },
  { value: 5, label: "مرداد" },
  { value: 6, label: "شهریور" },
  { value: 7, label: "مهر" },
  { value: 8, label: "آبان" },
  { value: 9, label: "آذر" },
  { value: 10, label: "دی" },
  { value: 11, label: "بهمن" },
  { value: 12, label: "اسفند" },
];

const panelSx = {
  bgcolor: "var(--admin-surface)",
  border: "1px solid var(--admin-border)",
  borderRadius: "14px",
} as const;

const filterChipSx = (active: boolean) => ({
  minWidth: 88,
  height: 36,
  borderRadius: "10px",
  fontWeight: 700,
  fontSize: 13,
  border: "1px solid var(--admin-border)",
  bgcolor: active ? "var(--admin-accent)" : "var(--admin-surface)",
  color: active ? "#fff" : "var(--admin-text)",
  "&:hover": {
    bgcolor: active ? "var(--admin-accent)" : "var(--admin-surface-alt)",
  },
});

function buildFallbackRows(data: CapitalGapReport): CapitalGapRow[] {
  return [
    { index: 1, key: "expenses_current", label: "هزینه‌های جاری", amount: data.expenses_current || 0 },
    { index: 2, key: "expenses_capital", label: "هزینه‌های سرمایه", amount: data.expenses_capital || 0 },
    { index: 3, key: "expenses_total", label: "جمع هزینه‌ها", amount: data.expenses_total || 0, strong: true },
    { index: 4, key: "invoices_payable", label: "فاکتور خرید (با VAT)", amount: data.invoices_payable || 0 },
    {
      index: 5,
      key: "spend_total",
      label: "جمع کل خرج (هزینه + فاکتور)",
      amount: data.spend_total ?? (data.expenses_total || 0) + (data.invoices_payable || 0),
      strong: true,
    },
    { index: 6, key: "sales_total", label: "فروش کل", amount: data.sales_total || 0 },
    { index: 7, key: "returns_total", label: "− برگشت فروش", amount: data.returns_total || 0, muted: true },
    { index: 8, key: "credit_used", label: "− اعتبار مصرف‌شده", amount: data.credit_used || 0, muted: true },
    {
      index: 9,
      key: "customer_debt_uncollected",
      label: "− نسیه مشتری باز",
      amount: data.customer_debt_uncollected || 0,
      muted: true,
    },
    {
      index: 10,
      key: "sales_usable",
      label: "فروش قابل‌استفاده",
      amount: data.sales_usable || 0,
      strong: true,
      accent: true,
    },
    {
      index: 11,
      key: "initial_capital_approx",
      label: "سرمایه تقریبی (خرج − فروش)",
      amount:
        data.initial_capital_approx ??
        (data.spend_total ?? (data.expenses_total || 0) + (data.invoices_payable || 0)) - (data.sales_usable || 0),
      strong: true,
    },
    { index: 12, key: "equity_311", label: "سرمایه ثبت‌شده دفتر (۳۱۱)", amount: data.equity_311 || 0, strong: true },
    {
      index: 13,
      key: "supplier_ap_open",
      label: "بدهی واقعی باز بستانکاران",
      amount: data.supplier_ap_open || 0,
    },
  ];
}

export default function CapitalGapPage() {
  const today = useMemo(() => todayJalaliDateObject(), []);
  const currentJalaliYear = Number(today.year) || 1404;
  const currentJalaliMonth =
    typeof today.month === "object" && today.month && "number" in today.month
      ? Number((today.month as { number: number }).number)
      : Number(today.month) || 1;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CapitalGapReport | null>(null);
  const [scope, setScope] = useState<ScopeMode>("all");
  const [jalaliYear, setJalaliYear] = useState<number>(currentJalaliYear);
  const [jalaliMonth, setJalaliMonth] = useState<number>(currentJalaliMonth);

  const yearOptions = useMemo(() => {
    return [currentJalaliYear, currentJalaliYear - 1, currentJalaliYear - 2, currentJalaliYear - 3].filter(
      (n) => n >= 1400
    );
  }, [currentJalaliYear]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    const token = tokenCode();
    const qs =
      scope === "month"
        ? `?scope=month&jalali_year=${jalaliYear}&jalali_month=${jalaliMonth}`
        : "?scope=all";
    try {
      const res = await apiRequestError(
        "Get",
        {},
        {},
        `/api/financial-report/capital-gap${qs}`,
        true,
        true,
        token
      );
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
  }, [scope, jalaliYear, jalaliMonth]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const rows = data?.rows?.length ? data.rows : data ? buildFallbackRows(data) : [];

  return (
    <Box sx={{ ...adminPageSx, direction: "rtl", pb: "100px" }}>
      <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", gap: 1, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "var(--admin-text)", fontSize: 16, fontWeight: 800 }}>
            شکاف سرمایه / سرمایه اولیه
          </Typography>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12.5, mt: 0.4, lineHeight: 1.6 }}>
            جمع هزینه و فاکتور خرید منهای فروش قابل‌استفاده؛ مقایسه با سرمایه ثبت‌شده در دفتر (۳۱۱) و بدهی باز
            بستانکاران.
          </Typography>
        </Box>
        <AdminReportPrintButton
          disabled={!data || loading}
          onClick={() => {
            if (!data) return;
            printAdminReport({
              title: "شکاف سرمایه",
              subtitle: data.meta?.period_label ? `بازه: ${data.meta.period_label}` : "مبالغ به تومان",
              columns: ["ردیف", "شرح", "مبلغ"],
              rows: rows.map((row) => [formatAdminPrintNumber(row.index), row.label, formatAdminPrintNumber(row.amount)]),
            });
          }}
        />
      </Box>

      <Box
        sx={{
          ...panelSx,
          p: 1.5,
          mb: 1.5,
          display: "flex",
          flexWrap: "wrap",
          gap: 1,
          alignItems: "center",
        }}
      >
        <Button sx={filterChipSx(scope === "all")} onClick={() => setScope("all")}>
          کلی
        </Button>
        <Button sx={filterChipSx(scope === "month")} onClick={() => setScope("month")}>
          ماهانه
        </Button>

        {scope === "month" ? (
          <>
            <TextField
              select
              size="small"
              label="ماه"
              value={jalaliMonth}
              onChange={(e) => setJalaliMonth(Number(e.target.value))}
              sx={{ minWidth: 130 }}
            >
              {MONTHS.map((m) => (
                <MenuItem key={m.value} value={m.value}>
                  {m.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="سال"
              value={jalaliYear}
              onChange={(e) => setJalaliYear(Number(e.target.value))}
              sx={{ minWidth: 110 }}
            >
              {yearOptions.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
          </>
        ) : null}

        {data?.meta?.period_label ? (
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12.5, mr: "auto" }}>
            بازه: {data.meta.period_label}
          </Typography>
        ) : null}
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
        <Box sx={{ display: "grid", gap: 1.5, maxWidth: 820 }}>
          <TableContainer sx={{ ...panelSx, overflow: "hidden" }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: "var(--admin-surface-alt)" }}>
                  <TableCell align="center" sx={{ fontWeight: 800, width: 56, color: "var(--admin-text)" }}>
                    #
                  </TableCell>
                  <TableCell sx={{ fontWeight: 800, color: "var(--admin-text)" }}>شرح</TableCell>
                  <TableCell align="left" sx={{ fontWeight: 800, color: "var(--admin-text)", whiteSpace: "nowrap" }}>
                    مبلغ (تومان)
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => {
                  const color = row.accent
                    ? "var(--admin-accent)"
                    : row.muted
                      ? "var(--admin-text-muted)"
                      : "var(--admin-text)";
                  const hint =
                    row.key === "sales_usable"
                      ? data.meta?.formula?.sales_usable
                      : row.key === "initial_capital_approx"
                        ? data.meta?.formula?.initial_capital_approx
                        : row.key === "equity_311"
                          ? data.meta?.formula?.equity_311
                          : undefined;

                  return (
                    <TableRow
                      key={row.key}
                      sx={{
                        bgcolor: row.strong ? "var(--admin-surface-alt)" : "transparent",
                        "& td": { borderColor: "var(--admin-divider)" },
                      }}
                    >
                      <TableCell align="center" sx={{ color: "var(--admin-text-muted)", fontWeight: 700 }}>
                        {row.index}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Typography
                            sx={{
                              fontSize: row.strong ? 13.5 : 13,
                              fontWeight: row.strong ? 800 : 600,
                              color: "var(--admin-text)",
                            }}
                          >
                            {row.label}
                          </Typography>
                          {hint ? (
                            <Tooltip title={hint} arrow>
                              <InfoOutlinedIcon
                                sx={{ fontSize: 15, color: "var(--admin-text-muted)", cursor: "help" }}
                              />
                            </Tooltip>
                          ) : null}
                        </Box>
                      </TableCell>
                      <TableCell
                        align="left"
                        sx={{
                          fontSize: row.strong ? 15 : 13.5,
                          fontWeight: row.strong ? 800 : 700,
                          color,
                          direction: "ltr",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatNumber(row.amount)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ ...panelSx, p: 1.5, bgcolor: "var(--admin-surface-alt)" }}>
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", lineHeight: 1.7 }}>
              فروش قابل‌استفاده = فروش کل − اعتبار − نسیه مشتری باز. سرمایه تقریبی = جمع خرج − فروش قابل‌استفاده.
              در حالت ماهانه، هزینه‌ها و فاکتورها بر اساس تاریخ سند و فروش بر اساس زمان ثبت فروش فیلتر می‌شوند؛ سرمایه
              ۳۱۱ گردش همان ماه است.
            </Typography>
          </Box>
        </Box>
      )}

      <ToastContainer autoClose={3000} style={{ marginBottom: "76px", borderRadius: "15px" }} position="bottom-right" />
    </Box>
  );
}
