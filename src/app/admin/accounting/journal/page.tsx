"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Pagination,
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
  accountingSourceLabel,
  fetchJournal,
  formatAccountingMoney,
  jalaliYmd,
  type JournalReport,
} from "@/app/lib/accounting";
import { downloadAccountingExcel } from "@/app/lib/accountingExcel";
import {
  AccountingJalaliDateField,
  AccountingPageShell,
  AccountingTableCell,
  AccountingTableRow,
  accountingButtonSx,
  accountingPaginationSx,
} from "@/app/admin/accounting/ui";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { printAdminReport } from "@/app/lib/adminReportPrint";

function journalExcelRows(report: JournalReport): Array<Array<string | number>> {
  const rows: Array<Array<string | number>> = [
    ["دفتر روزنامه"],
    ["از", report.from || "ابتدا"],
    ["تا", report.to || "امروز"],
    ["مبالغ", "تومان"],
    [],
    ["شماره", "تاریخ", "کد حساب", "حساب", "شرح", "بدهکار", "بستانکار"],
  ];
  for (const voucher of report.rows) {
    for (const line of voucher.lines) {
      rows.push([
        voucher.number,
        voucher.date,
        line.account_code,
        line.account_name,
        [voucher.description, line.description].filter(Boolean).join(" — "),
        Math.round(line.debit),
        Math.round(line.credit),
      ]);
    }
  }
  rows.push(["", "", "", "", "جمع بازه", Math.round(report.totals.debit), Math.round(report.totals.credit)]);
  return rows;
}

export default function JournalPage() {
  const router = useRouter();
  const [from, setFrom] = useState<DateObject | null>(null);
  const [to, setTo] = useState<DateObject | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [report, setReport] = useState<JournalReport | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(
        await fetchJournal({
          from: jalaliYmd(from) || undefined,
          to: jalaliYmd(to) || undefined,
          page,
          perPage: 40,
        }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در دفتر روزنامه");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [from, to, page]);

  useEffect(() => {
    load();
  }, [load]);

  const exportExcel = async () => {
    setExporting(true);
    try {
      const full = await fetchJournal({
        from: jalaliYmd(from) || undefined,
        to: jalaliYmd(to) || undefined,
        exportAll: true,
      });
      if (full.truncated) {
        toast.warn("تعداد اسناد از سقف خروجی بیشتر است. بازه را کوچک‌تر کنید.");
      }
      await downloadAccountingExcel({
        fileName: `دفتر-روزنامه-${full.from || "start"}-${full.to || "today"}.xlsx`,
        sheetName: "روزنامه",
        rows: journalExcelRows(full),
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خروجی اکسل ساخته نشد");
    } finally {
      setExporting(false);
    }
  };

  return (
    <AccountingPageShell
      title="دفتر روزنامه"
      subtitle={report ? `${report.from || "از ابتدا"} تا ${report.to || "امروز"} · ${report.totals.voucher_count} سند` : "اسناد به ترتیب تاریخ"}
      actions={
        <>
          <AdminReportPrintButton
            disabled={!report || loading}
            onClick={() => {
              if (!report) return;
              printAdminReport({
                title: "دفتر روزنامه",
                subtitle: `${report.from || "از ابتدا"} تا ${report.to || "امروز"} · صفحه ${report.page} · مبالغ به تومان`,
                columns: ["شماره", "تاریخ", "حساب", "شرح", "بدهکار", "بستانکار"],
                rows: report.rows.flatMap((voucher) =>
                  voucher.lines.map((line) => [
                    voucher.number,
                    voucher.date,
                    `${line.account_code} ${line.account_name}`,
                    voucher.description || line.description || "—",
                    formatAccountingMoney(line.debit),
                    formatAccountingMoney(line.credit),
                  ]),
                ),
                landscape: true,
              });
            }}
          />
          <Button
            variant="outlined"
            startIcon={<FileDownloadIcon />}
            onClick={exportExcel}
            disabled={exporting || loading}
            sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
          >
            {exporting ? "در حال ساخت…" : "اکسل"}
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
          <AccountingJalaliDateField
            value={from}
            onChange={(value) => {
              setPage(1);
              setFrom(value);
            }}
            placeholder="از ابتدا"
          />
        </Box>
        <Box>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>تا تاریخ</Typography>
          <AccountingJalaliDateField
            value={to}
            onChange={(value) => {
              setPage(1);
              setTo(value);
            }}
            placeholder="تا امروز"
          />
        </Box>
      </Box>

      {report && !report.balanced ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          جمع بدهکار و بستانکار این بازه برابر نیست. عدد دفتر را عوض نکنید.
        </Alert>
      ) : null}

      {loading ? (
        <Typography sx={{ color: "var(--admin-text-muted)" }}>در حال بارگذاری…</Typography>
      ) : !report ? null : report.rows.length === 0 ? (
        <Typography sx={{ color: "var(--admin-text-muted)" }}>در این بازه سندی نیست.</Typography>
      ) : (
        <TableContainer sx={{ borderRadius: "10px", border: "1px solid var(--admin-border)" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <AccountingTableCell>شماره</AccountingTableCell>
                <AccountingTableCell>تاریخ</AccountingTableCell>
                <AccountingTableCell>حساب</AccountingTableCell>
                <AccountingTableCell>شرح</AccountingTableCell>
                <AccountingTableCell>منبع</AccountingTableCell>
                <AccountingTableCell align="left">بدهکار</AccountingTableCell>
                <AccountingTableCell align="left">بستانکار</AccountingTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.rows.flatMap((voucher) =>
                voucher.lines.map((line, index) => (
                  <AccountingTableRow
                    key={line.line_id}
                    hover
                    sx={{ cursor: "pointer" }}
                    onClick={() => router.push(`/admin/accounting/vouchers/${voucher.voucher_id}`)}
                  >
                    <AccountingTableCell>{index === 0 ? voucher.number : ""}</AccountingTableCell>
                    <AccountingTableCell>{index === 0 ? voucher.date : ""}</AccountingTableCell>
                    <AccountingTableCell>
                      {line.account_code} {line.account_name}
                    </AccountingTableCell>
                    <AccountingTableCell>
                      {voucher.description || line.description || "—"}
                      {voucher.is_reversal ? " (برگشت)" : ""}
                    </AccountingTableCell>
                    <AccountingTableCell>{index === 0 ? accountingSourceLabel(voucher.source_type) : ""}</AccountingTableCell>
                    <AccountingTableCell align="left">{formatAccountingMoney(line.debit)}</AccountingTableCell>
                    <AccountingTableCell align="left">{formatAccountingMoney(line.credit)}</AccountingTableCell>
                  </AccountingTableRow>
                )),
              )}
              <AccountingTableRow>
                <AccountingTableCell colSpan={5} sx={{ fontWeight: 700 }}>
                  جمع بازه
                </AccountingTableCell>
                <AccountingTableCell align="left" sx={{ fontWeight: 700 }}>
                  {formatAccountingMoney(report.totals.debit)}
                </AccountingTableCell>
                <AccountingTableCell align="left" sx={{ fontWeight: 700 }}>
                  {formatAccountingMoney(report.totals.credit)}
                </AccountingTableCell>
              </AccountingTableRow>
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {report && report.last_page > 1 ? (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
          <Pagination
            count={report.last_page}
            page={page}
            onChange={(_e, value) => setPage(value)}
            size="small"
            sx={accountingPaginationSx}
          />
        </Box>
      ) : null}

      <Button href="/admin/accounting/electronic-ledger" sx={{ ...accountingButtonSx, mt: 2 }}>
        فایل دفاتر الکترونیکی
      </Button>
    </AccountingPageShell>
  );
}
