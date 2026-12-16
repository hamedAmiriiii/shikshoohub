"use client";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import {
  buildPayslipClassicLines,
  formatNumber,
  formatPayrollHours,
  type PayrollPayslip,
  type PayslipLine,
} from "@/app/lib/payroll";
import { numberToPersianWords } from "@/app/lib/formalInvoice";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";

type Props = {
  slip: PayrollPayslip | null;
  onClose: () => void;
};

function money(n: number): string {
  return formatNumber(n);
}

function unitText(n?: number | null): string {
  if (n == null || !Number.isFinite(n) || n === 0) return "";
  return formatNumber(n);
}

function qtyText(line: PayslipLine): string {
  if (line.qty == null || !Number.isFinite(line.qty) || line.qty === 0) return "";
  const q = formatPayrollHours(line.qty);
  return line.qtyLabel ? `${q} ${line.qtyLabel}` : q;
}

function padLines<T>(list: T[], len: number, empty: T): T[] {
  const out = [...list];
  while (out.length < len) out.push(empty);
  return out;
}

function ClassicPayslipBody({ slip }: { slip: PayrollPayslip }) {
  const lines = buildPayslipClassicLines(slip);
  const rowCount = Math.max(
    6,
    lines.payments.length,
    lines.rates.length,
    lines.deductions.length,
  );
  const empty: PayslipLine = { title: "", amount: 0 };
  const payments = padLines(lines.payments, rowCount, empty);
  const rates = padLines(lines.rates, rowCount, empty);
  const deductions = padLines(lines.deductions, rowCount, empty);
  const netWords = `${numberToPersianWords(lines.netPayable)} تومان`;
  const remainingWords = `${numberToPersianWords(lines.remaining)} تومان`;

  const cellBorder = "1px solid #222";
  const headBg = "#f3f3f3";

  return (
    <Box
      sx={{
        border: "2px solid #111",
        fontFamily: 'Tahoma, "IRANSans", sans-serif',
        color: "#111",
        direction: "rtl",
        bgcolor: "#fff",
        overflow: "hidden",
        fontSize: 12,
      }}
    >
      {/* Header — visually: date right, shop center, logo left */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "110px 1fr 72px",
          alignItems: "center",
          gap: 1,
          px: 1.25,
          py: 1,
          borderBottom: cellBorder,
        }}
      >
        <Typography sx={{ fontSize: 12, textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>
          {slip.issueDate}
        </Typography>
        <Box sx={{ textAlign: "center", minWidth: 0 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800, lineHeight: 1.3 }}>
            {slip.shopName || "فیش حقوقی"}
          </Typography>
          <Typography sx={{ fontSize: 11, color: "#444", mt: 0.25 }}>
            فیش حقوقی کارکنان
          </Typography>
        </Box>
        <Box
          sx={{
            width: 56,
            height: 56,
            border: "1px solid #bbb",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gridTemplateRows: "1fr 1fr",
            gap: "3px",
            p: "5px",
            justifySelf: "end",
          }}
          aria-hidden
        >
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} sx={{ bgcolor: "#1e5aa8" }} />
          ))}
        </Box>
      </Box>

      {/* Employee meta */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1.3fr 1.2fr 1fr 1.1fr",
          borderBottom: "2px solid #111",
          "& > *": {
            px: 1,
            py: 0.85,
            borderLeft: cellBorder,
            fontSize: 12,
            "&:last-child": { borderLeft: "none" },
          },
        }}
      >
        <Box>
          <Box component="span" sx={{ color: "#555" }}>
            آقای/خانم:{" "}
          </Box>
          <Box component="span" sx={{ fontWeight: 700 }}>
            {slip.employeeName}
          </Box>
        </Box>
        <Box sx={{ fontWeight: 600 }}>{slip.periodPhrase}</Box>
        <Box>
          <Box component="span" sx={{ color: "#555" }}>
            کد پرسنلی:{" "}
          </Box>
          <Box component="span" sx={{ fontWeight: 700 }}>
            {slip.employeeCode}
          </Box>
        </Box>
        <Box>
          <Box component="span" sx={{ color: "#555" }}>
            سمت شغلی:{" "}
          </Box>
          <Box component="span" sx={{ fontWeight: 700 }}>
            {slip.jobTitle}
          </Box>
        </Box>
      </Box>

      {/* Main 3-column table — RTL: پرداخت‌ها راست، کسورات چپ */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1.15fr 1.05fr 1.15fr",
        }}
      >
        {/* Payments (first in RTL = right side) */}
        <Box sx={{ borderLeft: cellBorder, display: "flex", flexDirection: "column" }}>
          <Box
            sx={{
              textAlign: "center",
              fontWeight: 800,
              py: 0.7,
              borderBottom: cellBorder,
              bgcolor: headBg,
            }}
          >
            پرداخت‌ها
          </Box>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr",
              borderBottom: cellBorder,
              bgcolor: headBg,
              fontWeight: 700,
              textAlign: "center",
              "& > *": { py: 0.45, borderLeft: cellBorder, "&:last-child": { borderLeft: "none" } },
            }}
          >
            <Box>عنوان</Box>
            <Box>مبلغ</Box>
          </Box>
          {payments.map((row, i) => (
            <Box
              key={`p-${i}`}
              sx={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr",
                borderBottom: cellBorder,
                minHeight: 28,
                "& > *": {
                  px: 0.75,
                  py: 0.4,
                  borderLeft: cellBorder,
                  display: "flex",
                  alignItems: "center",
                  "&:last-child": { borderLeft: "none" },
                },
              }}
            >
              <Box sx={{ justifyContent: "flex-start" }}>{row.title}</Box>
              <Box sx={{ justifyContent: "flex-start", fontWeight: 600, direction: "ltr" }}>
                {row.title ? money(row.amount) : ""}
              </Box>
            </Box>
          ))}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr",
              mt: "auto",
              borderTop: "2px solid #111",
              fontWeight: 800,
              bgcolor: "#fafafa",
              "& > *": {
                px: 0.75,
                py: 0.65,
                borderLeft: cellBorder,
                "&:last-child": { borderLeft: "none" },
              },
            }}
          >
            <Box>جمع پرداخت‌ها</Box>
            <Box sx={{ direction: "ltr" }}>{money(lines.totalPayments)}</Box>
          </Box>
        </Box>

        {/* Rates / units */}
        <Box sx={{ borderLeft: cellBorder, display: "flex", flexDirection: "column" }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              textAlign: "center",
              fontWeight: 800,
              borderBottom: cellBorder,
              bgcolor: headBg,
              "& > *": { py: 0.7, borderLeft: cellBorder, "&:last-child": { borderLeft: "none" } },
            }}
          >
            <Box>حقوق / واحد</Box>
            <Box>کارکرد / مقدار</Box>
          </Box>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              borderBottom: cellBorder,
              bgcolor: headBg,
              fontWeight: 700,
              textAlign: "center",
              "& > *": { py: 0.45, borderLeft: cellBorder, "&:last-child": { borderLeft: "none" } },
            }}
          >
            <Box>نرخ</Box>
            <Box>مقدار</Box>
          </Box>
          {rates.map((row, i) => (
            <Box
              key={`r-${i}`}
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                borderBottom: cellBorder,
                minHeight: 28,
                "& > *": {
                  px: 0.75,
                  py: 0.4,
                  borderLeft: cellBorder,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  "&:last-child": { borderLeft: "none" },
                },
              }}
            >
              <Box sx={{ fontWeight: 600, direction: "ltr" }}>
                {row.title ? unitText(row.unit) : ""}
              </Box>
              <Box sx={{ fontWeight: 600 }}>{row.title ? qtyText(row) : ""}</Box>
            </Box>
          ))}
          <Box
            sx={{
              mt: "auto",
              borderTop: "2px solid #111",
              minHeight: 36,
              bgcolor: "#fafafa",
            }}
          />
        </Box>

        {/* Deductions (last in RTL = left side) */}
        <Box sx={{ display: "flex", flexDirection: "column" }}>
          <Box
            sx={{
              textAlign: "center",
              fontWeight: 800,
              py: 0.7,
              borderBottom: cellBorder,
              bgcolor: headBg,
            }}
          >
            کسورات
          </Box>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr",
              borderBottom: cellBorder,
              bgcolor: headBg,
              fontWeight: 700,
              textAlign: "center",
              "& > *": { py: 0.45, borderLeft: cellBorder, "&:last-child": { borderLeft: "none" } },
            }}
          >
            <Box>عنوان</Box>
            <Box>مبلغ</Box>
          </Box>
          {deductions.map((row, i) => (
            <Box
              key={`d-${i}`}
              sx={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr",
                borderBottom: cellBorder,
                minHeight: 28,
                "& > *": {
                  px: 0.75,
                  py: 0.4,
                  borderLeft: cellBorder,
                  display: "flex",
                  alignItems: "center",
                  "&:last-child": { borderLeft: "none" },
                },
              }}
            >
              <Box sx={{ justifyContent: "flex-start" }}>{row.title}</Box>
              <Box sx={{ justifyContent: "flex-start", fontWeight: 600, direction: "ltr" }}>
                {row.title ? money(row.amount) : ""}
              </Box>
            </Box>
          ))}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr",
              mt: "auto",
              borderTop: "2px solid #111",
              fontWeight: 800,
              bgcolor: "#fafafa",
              "& > *": {
                px: 0.75,
                py: 0.65,
                borderLeft: cellBorder,
                "&:last-child": { borderLeft: "none" },
              },
            }}
          >
            <Box>جمع کسورات</Box>
            <Box sx={{ direction: "ltr" }}>{money(lines.totalDeductions)}</Box>
          </Box>
        </Box>
      </Box>

      {/* Net / paid / remaining */}
      <Box sx={{ borderTop: "2px solid #111" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            alignItems: "center",
            gap: 1,
            px: 1.25,
            py: 0.85,
            bgcolor: "#f7f7f7",
            fontWeight: 700,
            borderBottom: cellBorder,
          }}
        >
          <Box>خالص حقوق:</Box>
          <Box sx={{ fontSize: 12, fontWeight: 600, color: "#222" }}>معادل {netWords}</Box>
          <Box sx={{ fontSize: 14, fontWeight: 800, direction: "ltr", whiteSpace: "nowrap" }}>
            {money(lines.netPayable)} تومان
          </Box>
        </Box>
        {lines.totalPaid > 0 ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "auto 1fr auto",
              alignItems: "center",
              gap: 1,
              px: 1.25,
              py: 0.75,
              borderBottom: cellBorder,
              fontWeight: 600,
            }}
          >
            <Box>پرداخت‌شده (مساعده و حقوق):</Box>
            <Box />
            <Box sx={{ direction: "ltr", whiteSpace: "nowrap" }}>
              {money(lines.totalPaid)} تومان
            </Box>
          </Box>
        ) : null}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            alignItems: "center",
            gap: 1,
            px: 1.25,
            py: 1,
            bgcolor: lines.remaining > 0 ? "#fff8e8" : "#f0faf0",
            fontWeight: 800,
          }}
        >
          <Box>مانده قابل پرداخت:</Box>
          <Box sx={{ fontSize: 12, fontWeight: 600, color: "#222" }}>
            معادل {remainingWords}
          </Box>
          <Box sx={{ fontSize: 15, fontWeight: 900, direction: "ltr", whiteSpace: "nowrap" }}>
            {money(lines.remaining)} تومان
          </Box>
        </Box>
      </Box>

      {/* Footer */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          borderTop: cellBorder,
          px: 1.25,
          py: 1.25,
          minHeight: 56,
        }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 600 }}>از همکاری با شما خوشحالیم</Typography>
        <Typography sx={{ fontSize: 11, color: "#444" }}>
          امضا و اثر انگشت دریافت‌کننده
        </Typography>
      </Box>
    </Box>
  );
}

function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPrintHtml(slip: PayrollPayslip): string {
  const lines = buildPayslipClassicLines(slip);
  const rowCount = Math.max(
    6,
    lines.payments.length,
    lines.rates.length,
    lines.deductions.length,
  );
  const empty: PayslipLine = { title: "", amount: 0 };
  const payments = padLines(lines.payments, rowCount, empty);
  const rates = padLines(lines.rates, rowCount, empty);
  const deductions = padLines(lines.deductions, rowCount, empty);
  const netWords = `${numberToPersianWords(lines.netPayable)} تومان`;
  const remainingWords = `${numberToPersianWords(lines.remaining)} تومان`;

  const dedRows = deductions
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.title)}</td><td class="num">${r.title ? money(r.amount) : ""}</td></tr>`,
    )
    .join("");
  const rateRows = rates
    .map(
      (r) =>
        `<tr><td class="num">${r.title ? unitText(r.unit) : ""}</td><td>${r.title ? escapeHtml(qtyText(r)) : ""}</td></tr>`,
    )
    .join("");
  const payRows = payments
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.title)}</td><td class="num">${r.title ? money(r.amount) : ""}</td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>فیش حقوقی ${escapeHtml(slip.employeeName)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: Tahoma, "IRANSans", sans-serif;
      direction: rtl;
      color: #111;
      margin: 0;
      padding: 16px;
      background: #fff;
    }
    .slip {
      border: 2px solid #111;
      max-width: 900px;
      margin: 0 auto;
      font-size: 12px;
    }
    .head {
      display: grid;
      grid-template-columns: 110px 1fr 72px;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-bottom: 1px solid #222;
    }
    .logo {
      width: 56px; height: 56px;
      border: 1px solid #bbb;
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 3px;
      padding: 5px;
      justify-self: end;
    }
    .logo span { background: #1e5aa8; }
    .shop { text-align: center; }
    .shop h1 { margin: 0; font-size: 16px; }
    .shop p { margin: 4px 0 0; font-size: 11px; color: #444; }
    .date { text-align: right; font-weight: 700; white-space: nowrap; }
    .meta {
      display: grid;
      grid-template-columns: 1.3fr 1.2fr 1fr 1.1fr;
      border-bottom: 2px solid #111;
    }
    .meta > div {
      padding: 8px 10px;
      border-left: 1px solid #222;
      font-size: 12px;
    }
    .meta > div:last-child { border-left: none; }
    .meta .muted { color: #555; }
    .meta .strong { font-weight: 700; }
    .cols {
      display: grid;
      grid-template-columns: 1.15fr 1.05fr 1.15fr;
    }
    .col { display: flex; flex-direction: column; border-left: 1px solid #222; }
    .col:last-child { border-left: none; }
    .col-title, .subhead {
      text-align: center;
      font-weight: 800;
      padding: 7px 4px;
      border-bottom: 1px solid #222;
      background: #f3f3f3;
    }
    .subhead {
      display: grid;
      font-weight: 700;
      padding: 0;
    }
    .subhead span {
      padding: 5px 4px;
      border-left: 1px solid #222;
    }
    .subhead span:last-child { border-left: none; }
    table { width: 100%; border-collapse: collapse; }
    td {
      border-bottom: 1px solid #222;
      padding: 5px 8px;
      height: 28px;
      vertical-align: middle;
    }
    td + td { border-right: 1px solid #222; }
    .num { direction: ltr; font-weight: 700; text-align: left; white-space: nowrap; }
    .total {
      margin-top: auto;
      display: grid;
      border-top: 2px solid #111;
      font-weight: 800;
      background: #fafafa;
    }
    .total > div {
      padding: 8px;
      border-left: 1px solid #222;
    }
    .total > div:last-child { border-left: none; }
    .mid-fill {
      margin-top: auto;
      min-height: 36px;
      border-top: 2px solid #111;
      background: #fafafa;
    }
    .summary { border-top: 2px solid #111; }
    .net, .paid, .remain {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 8px;
      align-items: center;
      padding: 8px 12px;
      font-weight: 700;
      border-bottom: 1px solid #222;
    }
    .net { background: #f7f7f7; }
    .remain { background: #fff8e8; font-weight: 800; border-bottom: none; }
    .remain.settled { background: #f0faf0; }
    .net .words, .remain .words { font-size: 12px; font-weight: 600; }
    .net .amount { font-size: 14px; font-weight: 800; direction: ltr; white-space: nowrap; }
    .remain .amount { font-size: 15px; font-weight: 900; direction: ltr; white-space: nowrap; }
    .paid .amount { direction: ltr; white-space: nowrap; }
    .foot {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1px solid #222;
      padding: 14px 12px;
      min-height: 56px;
      font-size: 12px;
    }
    .foot .sign { font-size: 11px; color: #444; }
    @media print {
      body { padding: 0; }
      .slip { max-width: none; border-width: 2px; }
    }
  </style>
</head>
<body>
  <div class="slip">
    <div class="head">
      <div class="date">${escapeHtml(slip.issueDate)}</div>
      <div class="shop">
        <h1>${escapeHtml(slip.shopName || "فیش حقوقی")}</h1>
        <p>فیش حقوقی کارکنان</p>
      </div>
      <div class="logo" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    </div>

    <div class="meta">
      <div><span class="muted">آقای/خانم: </span><span class="strong">${escapeHtml(slip.employeeName)}</span></div>
      <div class="strong">${escapeHtml(slip.periodPhrase)}</div>
      <div><span class="muted">کد پرسنلی: </span><span class="strong">${escapeHtml(slip.employeeCode)}</span></div>
      <div><span class="muted">سمت شغلی: </span><span class="strong">${escapeHtml(slip.jobTitle)}</span></div>
    </div>

    <div class="cols">
      <div class="col">
        <div class="col-title">پرداخت‌ها</div>
        <div class="subhead" style="grid-template-columns:1.4fr 1fr"><span>عنوان</span><span>مبلغ</span></div>
        <table>
          <colgroup><col style="width:58%"/><col style="width:42%"/></colgroup>
          ${payRows}
        </table>
        <div class="total" style="grid-template-columns:1.4fr 1fr">
          <div>جمع پرداخت‌ها</div>
          <div class="num">${money(lines.totalPayments)}</div>
        </div>
      </div>

      <div class="col">
        <div class="subhead" style="grid-template-columns:1fr 1fr;font-weight:800">
          <span>حقوق / واحد</span><span>کارکرد / مقدار</span>
        </div>
        <div class="subhead" style="grid-template-columns:1fr 1fr"><span>نرخ</span><span>مقدار</span></div>
        <table>
          <colgroup><col style="width:50%"/><col style="width:50%"/></colgroup>
          ${rateRows}
        </table>
        <div class="mid-fill"></div>
      </div>

      <div class="col">
        <div class="col-title">کسورات</div>
        <div class="subhead" style="grid-template-columns:1.4fr 1fr"><span>عنوان</span><span>مبلغ</span></div>
        <table>
          <colgroup><col style="width:58%"/><col style="width:42%"/></colgroup>
          ${dedRows}
        </table>
        <div class="total" style="grid-template-columns:1.4fr 1fr">
          <div>جمع کسورات</div>
          <div class="num">${money(lines.totalDeductions)}</div>
        </div>
      </div>
    </div>

    <div class="summary">
      <div class="net">
        <div>خالص حقوق:</div>
        <div class="words">معادل ${escapeHtml(netWords)}</div>
        <div class="amount">${money(lines.netPayable)} تومان</div>
      </div>
      ${
        lines.totalPaid > 0
          ? `<div class="paid"><div>پرداخت‌شده (مساعده و حقوق):</div><div></div><div class="amount">${money(lines.totalPaid)} تومان</div></div>`
          : ""
      }
      <div class="remain${lines.remaining > 0 ? "" : " settled"}">
        <div>مانده قابل پرداخت:</div>
        <div class="words">معادل ${escapeHtml(remainingWords)}</div>
        <div class="amount">${money(lines.remaining)} تومان</div>
      </div>
    </div>

    <div class="foot">
      <div>از همکاری با شما خوشحالیم</div>
      <div class="sign">امضا و اثر انگشت دریافت‌کننده</div>
    </div>
  </div>
</body>
</html>`;
}

export function printPayrollPayslip(slip: PayrollPayslip) {
  if (typeof document === "undefined") return false;
  const html = buildPrintHtml(slip);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:920px;height:800px;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      iframe.remove();
      return;
    }
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    // اگر afterprint نیامد، خودمان پاک کنیم
    window.setTimeout(cleanup, 60_000);
    frameWindow.focus();
    frameWindow.print();
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
  return true;
}

export default function PayrollPayslipDialog({ slip, onClose }: Props) {
  if (!slip) return null;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>فیش حقوقی — {slip.employeeName}</DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <ClassicPayslipBody slip={slip} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ color: "var(--admin-text-muted)" }}>
          بستن
        </Button>
        <Button
          variant="contained"
          startIcon={<PrintIcon />}
          onClick={() => printPayrollPayslip(slip)}
          sx={{
            ...adminButtonStartIconSx,
            backgroundColor: "var(--admin-accent)",
            "&:hover": { backgroundColor: "var(--admin-accent-hover)" },
          }}
        >
          چاپ
        </Button>
      </DialogActions>
    </Dialog>
  );
}
