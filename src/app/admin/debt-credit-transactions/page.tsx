"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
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
import PrintIcon from "@mui/icons-material/Print";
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

const datePickerBoxSx = {
  width: "100%",
  "& .rmdp-wrapper": { width: "100%" },
  "& .rmdp-input": {
    width: "100%",
    height: "40px",
    borderRadius: "8px",
    backgroundColor: "var(--admin-surface)",
    border: "1px solid var(--admin-border)",
    color: "var(--admin-text)",
    fontSize: "13px",
    padding: "8px 12px",
    boxSizing: "border-box",
    direction: "rtl",
    fontFamily: "inherit",
  },
  "& .rmdp-input:focus": {
    borderColor: "var(--admin-accent)",
    outline: "none",
  },
} as const;

type PartyOption = {
  key: string;
  phone: string | null;
  name: string | null;
  label: string;
};

function toApiDate(value: DateObject | null): string | null {
  if (!value) return null;
  try {
    return jalaliYmd(value);
  } catch {
    return null;
  }
}

function partyKeyOf(phone?: string | null, name?: string | null): string {
  const p = normalizeIranMobile(String(phone || ""));
  if (isIranMobile(p)) return `phone:${p}`;
  const n = String(name || "").trim();
  return n ? `name:${n}` : "";
}

function partyOptionFromRow(row: PartyPaymentTransaction): PartyOption | null {
  const phoneRaw = row.phone ? normalizeIranMobile(row.phone) : "";
  const phone = isIranMobile(phoneRaw) ? phoneRaw : null;
  const name = String(row.party_name || "").trim() || null;
  const key = partyKeyOf(phone, name);
  if (!key) return null;
  const label =
    name && phone ? `${name} — ${phone}` : name || phone || "—";
  return { key, phone, name, label };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function printTransactions(rows: PartyPaymentTransaction[], title: string) {
  if (rows.length === 0) {
    toast.error("ردیفی برای پرینت انتخاب نشده");
    return;
  }

  const debtorTotal = rows
    .filter((row) => row.side === "debtor")
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const creditorTotal = rows
    .filter((row) => row.side === "creditor")
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);

  const bodyRows = rows
    .map((row) => {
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
          : row.note || "";

      return `<tr>
        <td>${escapeHtml(row.paid_at_jalali || "—")}</td>
        <td>${escapeHtml(party)}${row.phone ? `<div class="muted">${escapeHtml(row.phone)}</div>` : ""}</td>
        <td>${escapeHtml(row.side_label || (row.side === "creditor" ? "بستانکار" : "بدهکار"))}</td>
        <td>${escapeHtml(row.title)}${detail ? `<div class="muted">${escapeHtml(detail)}</div>` : ""}</td>
        <td>${escapeHtml(methodParts.join(" — "))}</td>
        <td class="amount">${escapeHtml(formatNumber(row.amount))} تومان</td>
      </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #111; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    .meta { color: #555; font-size: 12px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ccc; padding: 8px; text-align: center; vertical-align: top; }
    th { background: #f3f3f3; }
    .muted { color: #666; font-size: 11px; margin-top: 4px; }
    .amount { font-weight: 700; white-space: nowrap; }
    .summary { margin-top: 16px; font-size: 13px; line-height: 1.8; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta">${escapeHtml(formatNumber(rows.length))} ردیف انتخاب‌شده</div>
  <table>
    <thead>
      <tr>
        <th>تاریخ</th>
        <th>طرف حساب</th>
        <th>نوع</th>
        <th>شرح</th>
        <th>نحوه پرداخت</th>
        <th>مبلغ</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <div class="summary">
    <div>جمع وصول از بدهکار: <b>${escapeHtml(formatNumber(debtorTotal))} تومان</b></div>
    <div>جمع پرداخت به بستانکار: <b>${escapeHtml(formatNumber(creditorTotal))} تومان</b></div>
    <div>جمع کل انتخاب‌شده‌ها: <b>${escapeHtml(formatNumber(total))} تومان</b></div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const frameWindow = iframe.contentWindow;
  const frameDocument = iframe.contentDocument || frameWindow?.document;
  if (!frameWindow || !frameDocument) {
    document.body.removeChild(iframe);
    toast.error("امکان پرینت فراهم نشد");
    return;
  }
  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();
  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 400);
  };
  frameWindow.addEventListener("afterprint", cleanup, { once: true });
  window.setTimeout(() => {
    frameWindow.focus();
    frameWindow.print();
  }, 250);
}

export default function DebtCreditTransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<PartyPaymentTransaction[]>([]);
  const [meta, setMeta] = useState<PartyPaymentTransactionsMeta>({});
  const [side, setSide] = useState<PartyPaymentSide>("all");
  const [selectedParty, setSelectedParty] = useState<PartyOption | null>(null);
  const [partyOptions, setPartyOptions] = useState<PartyOption[]>([]);
  const [fromDate, setFromDate] = useState<DateObject | null>(() =>
    todayJalaliDateObject().subtract(30, "days"),
  );
  const [toDate, setToDate] = useState<DateObject | null>(() => todayJalaliDateObject());
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const phoneFilter =
    selectedParty?.phone && isIranMobile(selectedParty.phone) ? selectedParty.phone : "";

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
      if (phoneFilter) params.set("phone", phoneFilter);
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
      const list = extractPartyPaymentTransactions(res);
      setRows(list);
      setMeta(extractPartyPaymentMeta(res));
      setPartyOptions((prev) => {
        const map = new Map(prev.map((item) => [item.key, item]));
        for (const row of list) {
          const option = partyOptionFromRow(row);
          if (option) map.set(option.key, option);
        }
        return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, "fa"));
      });
      setSelectedIds([]);
    } finally {
      setLoading(false);
    }
  }, [side, phoneFilter, fromDate, toDate, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleRows = useMemo(() => {
    if (!selectedParty || phoneFilter) return rows;
    const name = String(selectedParty.name || "").trim();
    if (!name) return rows;
    return rows.filter((row) => String(row.party_name || "").trim() === name);
  }, [rows, selectedParty, phoneFilter]);

  const lastPage = Math.max(1, Number(meta.last_page || 1));
  const selectedRows = visibleRows.filter((row) => selectedIds.includes(row.id));
  const selectedTotal = selectedRows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((row) => selectedIds.includes(row.id));
  const someVisibleSelected =
    visibleRows.some((row) => selectedIds.includes(row.id)) && !allVisibleSelected;

  const applyPartyFilter = (option: PartyOption | null) => {
    setSelectedParty(option);
    setPage(1);
    setSelectedIds([]);
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );
  };

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleRows.some((row) => row.id === id)));
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const row of visibleRows) next.add(row.id);
      return Array.from(next);
    });
  };

  const handlePrint = () => {
    const source = selectedRows.length > 0 ? selectedRows : visibleRows;
    printTransactions(source, "تراکنش‌های بدهکار و بستانکار");
  };

  return (
    <Box sx={{ ...adminPageSx, p: 2, pb: 12 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2, flexWrap: "wrap" }}>
        <SwapHorizIcon sx={{ color: "var(--admin-accent)", fontSize: 30 }} />
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: "20px" }}>
            تراکنش‌های بدهکار و بستانکار
          </Typography>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
            پرداخت یک فاکتور یک رکورد است؛ پرداخت تجمعی چند فاکتور هم یک رکورد با مبلغ و نحوه پرداخت
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PrintIcon />}
          onClick={handlePrint}
          disabled={loading || (selectedRows.length === 0 && visibleRows.length === 0)}
          sx={{ bgcolor: "var(--admin-accent)", "&:hover": { bgcolor: "var(--admin-accent-hover)" } }}
        >
          {selectedRows.length > 0
            ? `پرینت انتخاب‌شده‌ها (${formatNumber(selectedRows.length)})`
            : "پرینت لیست"}
        </Button>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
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
          {
            label: "جمع انتخاب‌شده‌ها",
            value: selectedTotal,
            count: selectedRows.length,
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
              setSelectedIds([]);
            }}
            sx={{
              fontWeight: 600,
              ...(side === filter.value
                ? { bgcolor: "var(--admin-accent)", color: "var(--admin-on-accent)" }
                : { bgcolor: "var(--admin-surface-alt)", color: "var(--admin-text)" }),
            }}
          />
        ))}
        {selectedParty ? (
          <Chip
            label={`طرف حساب: ${selectedParty.label}`}
            onDelete={() => applyPartyFilter(null)}
            sx={{
              fontWeight: 600,
              bgcolor: "var(--admin-surface-alt)",
              color: "var(--admin-text)",
            }}
          />
        ) : null}
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.4fr 1fr 1fr auto" },
          gap: 1.25,
          mb: 2,
          alignItems: "end",
        }}
      >
        <Autocomplete
          size="small"
          options={partyOptions}
          value={selectedParty}
          onChange={(_, value) => applyPartyFilter(value)}
          getOptionLabel={(option) => option.label}
          isOptionEqualToValue={(a, b) => a.key === b.key}
          noOptionsText="طرف حسابی پیدا نشد"
          renderOption={(props, option) => (
            <li {...props} key={option.key}>
              <Box sx={{ py: 0.25 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                  {option.name || "بدون نام"}
                </Typography>
                {option.phone ? (
                  <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", direction: "ltr" }}>
                    {option.phone}
                  </Typography>
                ) : null}
              </Box>
            </li>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="طرف حساب"
              placeholder="جستجو با نام یا شماره"
              sx={{
                "& .MuiOutlinedInput-root": {
                  bgcolor: "var(--admin-surface)",
                  color: "var(--admin-text)",
                  "& fieldset": { borderColor: "var(--admin-border)" },
                },
                "& .MuiInputLabel-root": { color: "var(--admin-text-muted)" },
              }}
            />
          )}
        />

        <Box>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>
            از تاریخ
          </Typography>
          <Box sx={datePickerBoxSx}>
            <DatePicker
              value={fromDate}
              onChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value;
                setFromDate(next || null);
                setPage(1);
              }}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              format="YYYY/MM/DD"
              editable={false}
              inputClass="rmdp-input"
              placeholder="تاریخ شروع"
            />
          </Box>
        </Box>

        <Box>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>
            تا تاریخ
          </Typography>
          <Box sx={datePickerBoxSx}>
            <DatePicker
              value={toDate}
              onChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value;
                setToDate(next || null);
                setPage(1);
              }}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              format="YYYY/MM/DD"
              editable={false}
              inputClass="rmdp-input"
              placeholder="تاریخ پایان"
            />
          </Box>
        </Box>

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
      ) : visibleRows.length === 0 ? (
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
                <TableCell align="center" padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={allVisibleSelected}
                    indeterminate={someVisibleSelected}
                    onChange={toggleAllVisible}
                  />
                </TableCell>
                <TableCell align="center">تاریخ</TableCell>
                <TableCell align="center">طرف حساب</TableCell>
                <TableCell align="center">نوع</TableCell>
                <TableCell align="center">شرح</TableCell>
                <TableCell align="center">نحوه پرداخت</TableCell>
                <TableCell align="center">مبلغ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleRows.map((row) => {
                const party = row.party_name || row.phone || "—";
                const option = partyOptionFromRow(row);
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
                const checked = selectedIds.includes(row.id);

                return (
                  <TableRow key={row.id} hover selected={checked}>
                    <TableCell align="center" padding="checkbox">
                      <Checkbox size="small" checked={checked} onChange={() => toggleRow(row.id)} />
                    </TableCell>
                    <TableCell align="center" sx={{ whiteSpace: "nowrap", fontSize: 13 }}>
                      {row.paid_at_jalali || "—"}
                    </TableCell>
                    <TableCell align="center">
                      {option ? (
                        <Button
                          size="small"
                          onClick={() => applyPartyFilter(option)}
                          sx={{
                            color: "var(--admin-accent)",
                            fontWeight: 700,
                            textTransform: "none",
                            minWidth: 0,
                            px: 0.5,
                          }}
                        >
                          {party}
                        </Button>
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

      {selectedRows.length > 0 ? (
        <Paper
          sx={{
            mt: 2,
            p: 1.5,
            borderRadius: 2,
            border: "1px solid var(--admin-border)",
            bgcolor: "var(--admin-surface)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <Typography sx={{ fontSize: 14, color: "var(--admin-text)" }}>
            {formatNumber(selectedRows.length)} مورد انتخاب‌شده — جمع{" "}
            <b style={{ color: "var(--admin-accent)" }}>{formatNumber(selectedTotal)} تومان</b>
          </Typography>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button size="small" onClick={() => setSelectedIds([])}>
              لغو انتخاب
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
              sx={{ bgcolor: "var(--admin-accent)" }}
            >
              پرینت انتخاب‌شده‌ها
            </Button>
          </Box>
        </Paper>
      ) : null}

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
