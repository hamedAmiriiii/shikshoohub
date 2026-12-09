"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { jalaliYmd } from "@/app/lib/accounting";
import { todayJalaliDateObject } from "@/app/lib/cheques";
import { adminPageSx } from "@/app/admin/theme/adminTheme";
import { isIranMobile, normalizeIranMobile } from "@/app/lib/purchaseReturns";
import {
  extractPartyPaymentMeta,
  extractPartyPaymentTransactions,
  type PartyPaymentSide,
  type PartyPaymentTransaction,
  type PartyPaymentTransactionsMeta,
} from "@/app/lib/partyPaymentTransactions";

const formatNumber = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

const SIDE_FILTERS: Array<{ value: PartyPaymentSide; label: string }> = [
  { value: "all", label: "همه" },
  { value: "debtor", label: "بدهکار (وصول)" },
  { value: "creditor", label: "بستانکار (پرداخت)" },
];

function toApiDate(value: DateObject | null): string | null {
  if (!value) return null;
  try {
    return jalaliYmd(value);
  } catch {
    return null;
  }
}

export default function DebtCreditTransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<PartyPaymentTransaction[]>([]);
  const [meta, setMeta] = useState<PartyPaymentTransactionsMeta>({});
  const [side, setSide] = useState<PartyPaymentSide>("all");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [fromDate, setFromDate] = useState<DateObject | null>(() =>
    todayJalaliDateObject().subtract(30, "days"),
  );
  const [toDate, setToDate] = useState<DateObject | null>(() => todayJalaliDateObject());
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalized = normalizeIranMobile(phoneInput);
      setPhone(isIranMobile(normalized) ? normalized : phoneInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [phoneInput]);

  const load = useCallback(async () => {
    const token = tokenCode();
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("side", side);
      params.set("page", String(page));
      params.set("per_page", "50");
      if (phone && isIranMobile(phone)) params.set("phone", phone);
      const from = toApiDate(fromDate);
      const to = toApiDate(toDate);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const res = await FetchWithJwtClient(
        "GET",
        `/api/purchase-debts/transactions?${params.toString()}`,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت تراکنش‌ها"));
        return;
      }
      setRows(extractPartyPaymentTransactions(res));
      setMeta(extractPartyPaymentMeta(res));
    } finally {
      setLoading(false);
    }
  }, [side, phone, fromDate, toDate, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const lastPage = Math.max(1, Number(meta.last_page || 1));

  return (
    <Box sx={{ ...adminPageSx, p: 2, pb: 12 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
        <SwapHorizIcon sx={{ color: "var(--admin-accent)", fontSize: 30 }} />
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: "20px" }}>
            تراکنش‌های بدهکار و بستانکار
          </Typography>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
            پرداخت یک فاکتور یک رکورد است؛ پرداخت تجمعی چند فاکتور هم یک رکورد با مبلغ و نحوه پرداخت
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr 1fr" },
          gap: 1.25,
          mb: 2,
        }}
      >
        {[
          {
            label: "وصول از بدهکار",
            value: meta.debtor_amount ?? 0,
            count: meta.debtor_count ?? 0,
          },
          {
            label: "پرداخت به بستانکار",
            value: meta.creditor_amount ?? 0,
            count: meta.creditor_count ?? 0,
          },
        ].map((stat) => (
          <Paper
            key={stat.label}
            sx={{
              p: 1.5,
              borderRadius: "12px",
              border: "1px solid var(--admin-border)",
              bgcolor: "var(--admin-surface)",
            }}
          >
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>{stat.label}</Typography>
            <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 18 }}>
              {formatNumber(stat.value)} تومان
            </Typography>
            <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 12 }}>
              {formatNumber(stat.count)} تراکنش
            </Typography>
          </Paper>
        ))}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2 }}>
        {SIDE_FILTERS.map((filter) => (
          <Chip
            key={filter.value}
            label={filter.label}
            clickable
            onClick={() => {
              setSide(filter.value);
              setPage(1);
            }}
            sx={{
              fontWeight: 600,
              ...(side === filter.value
                ? { bgcolor: "var(--admin-accent)", color: "var(--admin-on-accent)" }
                : { bgcolor: "var(--admin-surface-alt)", color: "var(--admin-text)" }),
            }}
          />
        ))}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1.2fr 1fr 1fr auto" },
          gap: 1.25,
          mb: 2,
          alignItems: "center",
        }}
      >
        <TextField
          size="small"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="فیلتر شماره موبایل"
          sx={{
            "& .MuiOutlinedInput-root": {
              color: "var(--admin-text)",
              bgcolor: "var(--admin-surface)",
              "& fieldset": { borderColor: "var(--admin-border)" },
            },
          }}
        />
        <DatePicker
          value={fromDate}
          onChange={(value) => {
            setFromDate(value as DateObject | null);
            setPage(1);
          }}
          calendar={persian}
          locale={persian_fa}
          calendarPosition="bottom-right"
          containerStyle={{ width: "100%" }}
          inputClass="rmdp-input"
          placeholder="از تاریخ"
        />
        <DatePicker
          value={toDate}
          onChange={(value) => {
            setToDate(value as DateObject | null);
            setPage(1);
          }}
          calendar={persian}
          locale={persian_fa}
          calendarPosition="bottom-right"
          containerStyle={{ width: "100%" }}
          inputClass="rmdp-input"
          placeholder="تا تاریخ"
        />
        <Button
          variant="outlined"
          onClick={() => void load()}
          sx={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", height: 40 }}
        >
          بروزرسانی
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : rows.length === 0 ? (
        <Typography sx={{ color: "var(--admin-text-muted)", textAlign: "center", py: 4 }}>
          تراکنشی در این بازه پیدا نشد
        </Typography>
      ) : (
        <TableContainer
          component={Paper}
          sx={{
            borderRadius: "12px",
            border: "1px solid var(--admin-border)",
            bgcolor: "var(--admin-surface)",
          }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="center">تاریخ</TableCell>
                <TableCell align="center">طرف حساب</TableCell>
                <TableCell align="center">نوع</TableCell>
                <TableCell align="center">شرح</TableCell>
                <TableCell align="center">نحوه پرداخت</TableCell>
                <TableCell align="center">مبلغ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => {
                const party = row.party_name || row.phone || "—";
                const methodParts = [
                  row.method_label || row.method,
                  row.shop_account_name ? `حساب ${row.shop_account_name}` : null,
                  row.cheque_number ? `چک ${row.cheque_number}` : null,
                ].filter(Boolean);
                const batchDocIds =
                  (row.purchase_ids?.length ?? 0) > 0
                    ? row.purchase_ids!
                    : (row.document_ids?.length ?? 0) > 0
                      ? row.document_ids!
                      : [];
                const detail =
                  row.is_batch && batchDocIds.length > 0
                    ? `فاکتورها: ${batchDocIds.map((id) => `#${id}`).join("، ")}`
                    : row.note || null;

                return (
                  <TableRow key={row.id} hover>
                    <TableCell align="center" sx={{ whiteSpace: "nowrap", fontSize: 13 }}>
                      {row.paid_at_jalali || "—"}
                    </TableCell>
                    <TableCell align="center">
                      {row.phone && isIranMobile(row.phone) ? (
                        <Link
                          href={`/admin/purchas/customer/${row.phone}`}
                          style={{ color: "var(--admin-accent)", textDecoration: "none", fontWeight: 600 }}
                        >
                          {party}
                        </Link>
                      ) : (
                        <Typography sx={{ fontSize: 13 }}>{party}</Typography>
                      )}
                      {row.phone ? (
                        <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)", direction: "ltr" }}>
                          {row.phone}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={row.side_label || (row.side === "creditor" ? "بستانکار" : "بدهکار")}
                        color={row.side === "creditor" ? "warning" : "success"}
                      />
                    </TableCell>
                    <TableCell align="center" sx={{ maxWidth: 280 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{row.title}</Typography>
                      {detail ? (
                        <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)", mt: 0.25 }}>
                          {detail}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell align="center" sx={{ fontSize: 13 }}>
                      {methodParts.join(" — ")}
                    </TableCell>
                    <TableCell
                      align="center"
                      sx={{
                        fontWeight: 800,
                        color: row.side === "creditor" ? "var(--admin-error, #f87171)" : "var(--admin-accent)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatNumber(row.amount)} تومان
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {lastPage > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1.5, mt: 2 }}>
          <Button size="small" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            قبلی
          </Button>
          <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            صفحه {formatNumber(page)} از {formatNumber(lastPage)}
          </Typography>
          <Button
            size="small"
            disabled={page >= lastPage || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </Button>
        </Box>
      )}

      <ToastContainer position="bottom-right" rtl autoClose={3000} style={{ marginBottom: "76px" }} />
    </Box>
  );
}
