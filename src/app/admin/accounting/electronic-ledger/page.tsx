"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import DateObject from "react-date-object";
import { toast } from "react-toastify";
import {
  fetchElectronicLedger,
  formatAccountingMoney,
  jalaliYmd,
  type ElectronicLedgerReport,
} from "@/app/lib/accounting";
import { downloadAccountingCsv, downloadAccountingExcel } from "@/app/lib/accountingExcel";
import {
  AccountingJalaliDateField,
  AccountingPageShell,
  AccountingTableCell,
  AccountingTableRow,
} from "@/app/admin/accounting/ui";

const COLUMNS = [
  "ردیف",
  "تاریخ",
  "کد حساب کل",
  "عنوان حساب کل",
  "کد حساب معین",
  "عنوان حساب معین",
  "شرح",
  "مبلغ بدهکار",
  "مبلغ بستانکار",
];

function fileRows(report: ElectronicLedgerReport): Array<Array<string | number>> {
  return [
    COLUMNS,
    ...report.rows.map((row) => [
      row.row,
      row.date,
      row.kol_code,
      row.kol_name,
      row.moein_code,
      row.moein_name,
      row.description,
      row.debit || "",
      row.credit || "",
    ]),
  ];
}

export default function ElectronicLedgerPage() {
  const [from, setFrom] = useState<DateObject | null>(null);
  const [to, setTo] = useState<DateObject | null>(null);
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ElectronicLedgerReport | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(
        await fetchElectronicLedger({
          from: jalaliYmd(from) || undefined,
          to: jalaliYmd(to) || undefined,
        }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در فایل دفاتر");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const guardDownload = () => {
    if (!report) return false;
    if (!report.download_allowed) {
      toast.error(report.truncated ? "بازه خیلی بزرگ است؛ تاریخ را محدود کنید." : "تا وقتی فایل تراز نیست دانلود مجاز نیست.");
      return false;
    }
    return true;
  };

  return (
    <AccountingPageShell
      title="دفاتر الکترونیکی"
      subtitle="خروجی بارگذاری سامانه دفاتر تجاری · مبالغ به ریال"
      maxWidth="xl"
      actions={
        <>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            disabled={!report || loading}
            onClick={async () => {
              if (!guardDownload() || !report) return;
              await downloadAccountingExcel({
                fileName: `دفاتر-الکترونیکی-${report.from || "start"}-${report.to || "today"}.xlsx`,
                sheetName: "دفاتر",
                rows: fileRows(report),
              });
            }}
            sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
          >
            اکسل
          </Button>
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            disabled={!report || loading}
            onClick={() => {
              if (!guardDownload() || !report) return;
              downloadAccountingCsv(
                `دفاتر-الکترونیکی-${report.from || "start"}-${report.to || "today"}.csv`,
                fileRows(report),
              );
            }}
            sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
          >
            CSV
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={load}
            sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
          >
            بروزرسانی
          </Button>
        </>
      }
    >
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, mb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>از تاریخ</Typography>
          <AccountingJalaliDateField value={from} onChange={setFrom} placeholder="از ابتدا" />
        </Box>
        <Box>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>تا تاریخ</Typography>
          <AccountingJalaliDateField value={to} onChange={setTo} placeholder="تا امروز" />
        </Box>
      </Box>

      {report ? (
        <Alert severity={report.download_allowed ? "info" : "warning"} sx={{ mb: 2 }}>
          {report.note}
          {" "}
          جمع بدهکار {formatAccountingMoney(report.totals.debit)} ریال، جمع بستانکار {formatAccountingMoney(report.totals.credit)} ریال.
        </Alert>
      ) : null}
      {report && !report.balanced ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          فایل تراز نیست و دانلود نمی‌شود.
          {report.unbalanced_vouchers.length
            ? ` سندهای نامتوازن: ${report.unbalanced_vouchers.slice(0, 20).join("، ")}${report.unbalanced_vouchers.length > 20 ? " و بیشتر" : ""}.`
            : " اول سند نامتوازن را در دفتر پیدا کنید."}
        </Alert>
      ) : null}

      {loading ? (
        <Typography sx={{ color: "var(--admin-text-muted)" }}>در حال بارگذاری…</Typography>
      ) : !report ? null : (
        <TableContainer sx={{ borderRadius: "10px", border: "1px solid var(--admin-border)" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {COLUMNS.map((col) => (
                  <AccountingTableCell key={col}>{col}</AccountingTableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {report.rows.slice(0, 300).map((row, index) => (
                <AccountingTableRow key={`${row.row}-${index}`}>
                  <AccountingTableCell>{row.row}</AccountingTableCell>
                  <AccountingTableCell>{row.date}</AccountingTableCell>
                  <AccountingTableCell>{row.kol_code}</AccountingTableCell>
                  <AccountingTableCell>{row.kol_name}</AccountingTableCell>
                  <AccountingTableCell>{row.moein_code || "—"}</AccountingTableCell>
                  <AccountingTableCell>{row.moein_name || "—"}</AccountingTableCell>
                  <AccountingTableCell>{row.description || "—"}</AccountingTableCell>
                  <AccountingTableCell align="left">{row.debit ? formatAccountingMoney(row.debit) : ""}</AccountingTableCell>
                  <AccountingTableCell align="left">{row.credit ? formatAccountingMoney(row.credit) : ""}</AccountingTableCell>
                </AccountingTableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {report && report.rows.length > 300 ? (
        <Typography sx={{ mt: 1, fontSize: 12, color: "var(--admin-text-muted)" }}>
          پیش‌نمایش ۳۰۰ سطر اول است. فایل کامل را دانلود کنید. تعداد کل: {report.totals.row_count}
        </Typography>
      ) : null}
    </AccountingPageShell>
  );
}
