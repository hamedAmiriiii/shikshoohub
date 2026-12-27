"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { useRouter } from "next/navigation";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";
import { CHEQUE_DATE_PICKER_Z, chequeDatePickerBoxSx } from "@/app/admin/cheques/ChequeFormSheet";
import { dateObjectToPayload } from "@/app/lib/cheques";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ShowChartIcon from "@mui/icons-material/ShowChart";

type DailyRow = {
  date: string;
  date_jalali: string;
  weekday?: string;
  sales: number;
  gross_sales?: number;
  returns?: number;
  profit: number;
  purchases_count?: number;
};

type DailyReport = {
  from_date_jalali: string;
  to_date_jalali: string;
  total_sales: number;
  total_gross_sales?: number;
  total_returns?: number;
  total_profit: number;
  daily: DailyRow[];
};

type ChartScale = {
  topValue: number;
  bottomValue: number;
  totalRange: number;
  ticks: number[];
};

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

const toFaDigits = (value: string | number) =>
  String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);

const formatNumber = (num: number) => new Intl.NumberFormat("fa-IR").format(num || 0);

const formatJalali = (value?: string) => (value ? toFaDigits(value.replace(/-/g, "/")) : "");

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function jalaliDateParam(date: DateObject | null): string {
  const payload = dateObjectToPayload(date);
  if (!payload) return "";
  return `${payload.year}-${String(payload.month).padStart(2, "0")}-${String(payload.day).padStart(2, "0")}`;
}

function currentMonthStart(): DateObject {
  return new DateObject({ calendar: persian, locale: persian_fa }).toFirstOfMonth();
}

function todayJalali(): DateObject {
  return new DateObject({ calendar: persian, locale: persian_fa });
}

function lastMonthRange(): { start: DateObject; end: DateObject } {
  const start = new DateObject({ calendar: persian, locale: persian_fa }).subtract(1, "month").toFirstOfMonth();
  const end = new DateObject({
    year: start.year,
    month: start.month.number,
    day: start.month.length,
    calendar: persian,
    locale: persian_fa,
  });
  return { start, end };
}

function spansMultipleJalaliMonths(daily: DailyRow[]): boolean {
  if (daily.length <= 1) return false;
  const firstYm = (daily[0].date_jalali || "").slice(0, 7);
  const lastYm = (daily[daily.length - 1].date_jalali || "").slice(0, 7);
  return firstYm !== lastYm;
}

function axisJalaliLabel(dateJalali: string, includeMonth: boolean): string {
  const parts = (dateJalali || "").split("-");
  if (parts.length >= 3) {
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    if (includeMonth && Number.isFinite(month) && Number.isFinite(day)) {
      return toFaDigits(`${month}/${day}`);
    }
    if (Number.isFinite(day)) {
      return toFaDigits(day);
    }
  }
  return toFaDigits(dateJalali.slice(-2) || "—");
}

function niceStep(rawStep: number): number {
  if (rawStep <= 0 || !Number.isFinite(rawStep)) return 1;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  if (normalized <= 1) return 1 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

function buildChartScale(daily: DailyRow[], showSales: boolean, showProfit: boolean): ChartScale {
  let maxPos = 0;
  let maxNeg = 0;

  for (const row of daily) {
    if (showSales && row.sales > maxPos) {
      maxPos = row.sales;
    }
    if (showProfit) {
      if (row.profit > maxPos) maxPos = row.profit;
      if (row.profit < 0 && Math.abs(row.profit) > maxNeg) maxNeg = Math.abs(row.profit);
    }
  }

  if (maxPos <= 0 && maxNeg <= 0) {
    return { topValue: 1, bottomValue: 0, totalRange: 1, ticks: [0] };
  }

  const dominant = Math.max(maxPos, maxNeg);
  const step = niceStep(dominant / 5);
  const posSteps = maxPos > 0 ? Math.ceil(maxPos / step) : 0;
  const negSteps = maxNeg > 0 ? Math.ceil(maxNeg / step) : 0;
  const topValue = posSteps * step;
  const bottomValue = -negSteps * step;
  const totalRange = Math.max(topValue - bottomValue, 1);

  const ticks: number[] = [];
  for (let i = -negSteps; i <= posSteps; i += 1) {
    ticks.push(Math.round(i * step * 100) / 100);
  }

  return { topValue, bottomValue, totalRange, ticks };
}

function shouldShowAxisLabel(index: number, total: number, step: number): boolean {
  if (step <= 1) return true;
  if (index % step === 0) return true;
  if (index === total - 1 && (total - 1) % step >= Math.ceil(step / 2)) return true;
  return false;
}

const SALES_SWATCH_SX = {
  width: 14,
  height: 14,
  borderRadius: "3px",
  backgroundColor: "#1d4ed8",
  border: "1.5px solid #1e3a8a",
  boxSizing: "border-box",
  flexShrink: 0,
  "@media print": {
    backgroundColor: "#111827 !important",
    borderColor: "#111827 !important",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact",
  },
} as const;

const PROFIT_SWATCH_SX = {
  width: 14,
  height: 14,
  borderRadius: "3px",
  backgroundColor: "#ecfdf5",
  backgroundImage:
    "repeating-linear-gradient(45deg, transparent 0px, transparent 3px, #15803d 3px, #15803d 5px)",
  border: "1.5px solid #15803d",
  boxSizing: "border-box",
  flexShrink: 0,
  "@media print": {
    backgroundColor: "#ffffff !important",
    backgroundImage:
      "repeating-linear-gradient(45deg, transparent 0px, transparent 3px, #111827 3px, #111827 4.5px) !important",
    borderColor: "#111827 !important",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact",
  },
} as const;

const LOSS_SWATCH_SX = {
  width: 14,
  height: 14,
  borderRadius: "3px",
  backgroundColor: "#fef2f2",
  backgroundImage:
    "repeating-linear-gradient(45deg, transparent 0px, transparent 2px, #dc2626 2px, #dc2626 3.5px), repeating-linear-gradient(-45deg, transparent 0px, transparent 2px, #dc2626 2px, #dc2626 3.5px)",
  border: "1.5px dashed #b91c1c",
  boxSizing: "border-box",
  flexShrink: 0,
  "@media print": {
    backgroundColor: "#ffffff !important",
    backgroundImage:
      "repeating-linear-gradient(45deg, transparent 0px, transparent 2px, #111827 2px, #111827 3.5px), repeating-linear-gradient(-45deg, transparent 0px, transparent 2px, #111827 2px, #111827 3.5px) !important",
    borderColor: "#111827 !important",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact",
  },
} as const;

function buildDailyChartPrintSvg(daily: DailyRow[], showSales: boolean, showProfit: boolean): string {
  if (daily.length === 0 || (!showSales && !showProfit)) return "";

  const scale = buildChartScale(daily, showSales, showProfit);
  const includeMonth = spansMultipleJalaliMonths(daily);
  const hasLoss = showProfit && daily.some((row) => row.profit < 0);

  const svgWidth = 860;
  const svgHeight = 250;
  const padTop = 16;
  const padBottom = 28;
  const padLeft = 14;
  const padRight = 96;
  const plotLeft = padLeft;
  const plotRight = svgWidth - padRight;
  const plotWidth = plotRight - plotLeft;
  const plotTop = padTop;
  const plotBottom = svgHeight - padBottom;
  const plotHeight = plotBottom - plotTop;
  const zeroY = plotTop + (scale.topValue / scale.totalRange) * plotHeight;

  const gridLines = scale.ticks
    .map((tick) => {
      const y = plotTop + ((scale.topValue - tick) / scale.totalRange) * plotHeight;
      const isZero = tick === 0;
      const stroke = isZero ? "#111827" : "#9ca3af";
      const strokeWidth = isZero ? "1.2" : "0.8";
      const dash = isZero ? "" : ' stroke-dasharray="4 3"';
      return `<line x1="${plotLeft}" y1="${y.toFixed(1)}" x2="${plotRight}" y2="${y.toFixed(1)}" stroke="${stroke}" stroke-width="${strokeWidth}"${dash} />
        <text x="${plotRight + 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" font-size="9.5" fill="#222" direction="ltr">${escapeHtml(formatNumber(tick))}</text>`;
    })
    .join("");

  const n = daily.length;
  const slotW = plotWidth / n;
  const slotPad = n > 60 ? 0.4 : n > 30 ? 1.2 : 2.5;
  const availW = Math.max(1, slotW - slotPad * 2);
  const both = showSales && showProfit;
  const innerGap = both ? (n > 45 ? 0.4 : n > 24 ? 1.2 : 2.2) : 0;
  const barW = both
    ? Math.min(18, Math.max(0.8, (availW - innerGap) / 2))
    : Math.min(26, Math.max(1.2, availW));
  const strokeW = barW >= 6 ? 1.1 : 0.65;
  const printLabelStep = n <= 31 ? 1 : Math.ceil(n / 18);
  const xFontSize = n > 24 ? 8.5 : 10;

  const barsAndLabels = daily
    .map((row, index) => {
      const slotX = plotRight - (index + 1) * slotW;
      const groupW = both ? barW * 2 + innerGap : barW;
      const groupLeft = slotX + (slotW - groupW) / 2;
      const parts: string[] = [];

      if (showSales && row.sales > 0) {
        const salesX = both ? groupLeft + barW + innerGap : groupLeft;
        const h = Math.max(1.5, (row.sales / scale.totalRange) * plotHeight);
        const y = zeroY - h;
        parts.push(
          `<rect x="${salesX.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" fill="#111827" stroke="#111827" stroke-width="0.5" rx="1.5" />`,
        );
      }

      if (showProfit && row.profit !== 0) {
        const profitX = groupLeft;
        const h = Math.max(1.5, (Math.abs(row.profit) / scale.totalRange) * plotHeight);
        const y = row.profit > 0 ? zeroY - h : zeroY;
        const fill = row.profit > 0 ? "url(#print-profit-hatch)" : "url(#print-loss-hatch)";
        const dash = row.profit < 0 ? ' stroke-dasharray="2.5 1.5"' : "";
        parts.push(
          `<rect x="${profitX.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${h.toFixed(2)}" fill="${fill}" stroke="#111827" stroke-width="${strokeW}"${dash} rx="1.5" />`,
        );
      }

      if (shouldShowAxisLabel(index, n, printLabelStep)) {
        const cx = slotX + slotW / 2;
        const label = axisJalaliLabel(row.date_jalali, includeMonth);
        parts.push(
          `<text x="${cx.toFixed(1)}" y="${plotBottom + 16}" text-anchor="middle" font-size="${xFontSize}" fill="#222">${escapeHtml(label)}</text>`,
        );
      }

      return parts.join("");
    })
    .join("");

  const chartTitle =
    showSales && showProfit
      ? "نمودار فروش و سود روزانه"
      : showSales
        ? "نمودار فروش روزانه"
        : "نمودار سود روزانه";

  const legendItems: string[] = [];
  if (showSales) {
    legendItems.push(
      `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;">
        <svg width="13" height="13" viewBox="0 0 13 13"><rect x="0.5" y="0.5" width="12" height="12" rx="2" fill="#111827" stroke="#111827" /></svg>
        فروش
      </span>`,
    );
  }
  if (showProfit) {
    legendItems.push(
      `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;">
        <svg width="13" height="13" viewBox="0 0 13 13">
          <defs><pattern id="lg-profit" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><line x1="0" y1="0" x2="0" y2="5" stroke="#111827" stroke-width="1.8"/></pattern></defs>
          <rect x="0.75" y="0.75" width="11.5" height="11.5" rx="2" fill="url(#lg-profit)" stroke="#111827" stroke-width="1.2" />
        </svg>
        سود
      </span>`,
    );
  }
  if (hasLoss) {
    legendItems.push(
      `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;">
        <svg width="13" height="13" viewBox="0 0 13 13">
          <defs><pattern id="lg-loss" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff"/><path d="M0,0 L5,5 M5,0 L0,5" stroke="#111827" stroke-width="1"/></pattern></defs>
          <rect x="0.75" y="0.75" width="11.5" height="11.5" rx="2" fill="url(#lg-loss)" stroke="#111827" stroke-width="1.2" stroke-dasharray="2.5 1.5" />
        </svg>
        زیان
      </span>`,
    );
  }

  return `<div class="print-chart">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;flex-wrap:wrap;">
      <strong style="font-size:12px;">${escapeHtml(chartTitle)}</strong>
      <div style="display:flex;align-items:center;gap:14px;">${legendItems.join("")}</div>
    </div>
    <svg viewBox="0 0 ${svgWidth} ${svgHeight}" style="width:100%;height:auto;display:block;" direction="ltr" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="print-profit-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#ffffff" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#111827" stroke-width="2" />
        </pattern>
        <pattern id="print-loss-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#ffffff" />
          <path d="M0,0 L6,6 M6,0 L0,6" stroke="#111827" stroke-width="1.1" />
        </pattern>
      </defs>
      ${gridLines}
      ${barsAndLabels}
    </svg>
  </div>`;
}

function DailySalesProfitChart({
  daily,
  showSales,
  showProfit,
  onToggleSales,
  onToggleProfit,
}: {
  daily: DailyRow[];
  showSales: boolean;
  showProfit: boolean;
  onToggleSales: () => void;
  onToggleProfit: () => void;
}) {
  const scale = useMemo(
    () => buildChartScale(daily, showSales, showProfit),
    [daily, showSales, showProfit],
  );
  const includeMonth = useMemo(() => spansMultipleJalaliMonths(daily), [daily]);
  const hasLoss = useMemo(
    () => showProfit && daily.some((row) => row.profit < 0),
    [daily, showProfit],
  );

  const barAreaPx = 200;
  const n = daily.length;
  const both = showSales && showProfit;
  const zeroTopPct = (scale.topValue / scale.totalRange) * 100;
  const zeroBottomPct = 100 - zeroTopPct;

  const slotGap = n > 60 ? "0px" : n > 31 ? "1px" : n > 15 ? "2px" : "4px";
  const innerBarGap = !both ? "0px" : n > 45 ? "0px" : n > 24 ? "1px" : "2px";
  const barBorderWidth = n > 45 ? "0.75px" : n > 20 ? "1px" : "1.5px";
  const barMaxWidth = both ? 18 : 28;

  const labelStepSm = n <= 31 ? 1 : n <= 65 ? Math.ceil(n / 15) : Math.ceil(n / 12);
  const labelStepXs = n <= 15 ? 1 : n <= 31 ? 2 : Math.ceil(n / 7);

  const longestTickLabel = useMemo(
    () =>
      scale.ticks.reduce((longest, tick) => {
        const text = formatNumber(tick);
        return text.length > longest.length ? text : longest;
      }, "۰"),
    [scale.ticks],
  );

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2 },
        mt: 2,
        borderRadius: "16px",
        backgroundColor: "var(--admin-surface)",
        border: "1px solid var(--admin-border)",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
          mb: 1.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <ShowChartIcon sx={{ color: "var(--admin-accent)", fontSize: 22 }} />
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15 }}>
            نمودار فروش و سود روزانه
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <FormControlLabel
            sx={{ m: 0 }}
            control={
              <Checkbox
                size="small"
                checked={showSales}
                onChange={onToggleSales}
                sx={{
                  p: 0.5,
                  color: "var(--admin-text-secondary)",
                  "&.Mui-checked": { color: "#2563eb" },
                }}
              />
            }
            label={
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <Box sx={SALES_SWATCH_SX} />
                <Typography sx={{ fontSize: 12, color: "var(--admin-text)", fontWeight: 600 }}>
                  فروش
                </Typography>
              </Box>
            }
          />
          <FormControlLabel
            sx={{ m: 0 }}
            control={
              <Checkbox
                size="small"
                checked={showProfit}
                onChange={onToggleProfit}
                sx={{
                  p: 0.5,
                  color: "var(--admin-text-secondary)",
                  "&.Mui-checked": { color: "#15803d" },
                }}
              />
            }
            label={
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <Box sx={PROFIT_SWATCH_SX} />
                <Typography sx={{ fontSize: 12, color: "var(--admin-text)", fontWeight: 600 }}>
                  سود
                </Typography>
              </Box>
            }
          />
          {hasLoss && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <Box sx={LOSS_SWATCH_SX} />
              <Typography sx={{ fontSize: 11, color: "var(--admin-text-secondary)" }}>زیان</Typography>
            </Box>
          )}
        </Box>
      </Box>

      {!showSales && !showProfit ? (
        <Box
          sx={{
            height: barAreaPx + 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "10px",
            border: "1px dashed var(--admin-border)",
          }}
        >
          <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 13 }}>
            برای نمایش نمودار، فروش یا سود را تیک بزنید
          </Typography>
        </Box>
      ) : (
        <Box sx={{ width: "100%", overflow: "hidden" }}>
          <Box sx={{ display: "flex", alignItems: "stretch", width: "100%", pt: "10px" }}>
            {/* Y-axis labels */}
            <Box
              sx={{
                position: "relative",
                flexShrink: 0,
                height: `${barAreaPx}px`,
                pl: 1,
                minWidth: { xs: 54, sm: 68 },
              }}
            >
              {/* Invisible sizer so column always fits the widest tick number cleanly */}
              <Typography
                aria-hidden
                sx={{
                  visibility: "hidden",
                  fontSize: { xs: "9px", sm: "10px" },
                  whiteSpace: "nowrap",
                  lineHeight: 1,
                }}
              >
                {longestTickLabel}
              </Typography>
              {scale.ticks.map((tick) => {
                const topPct = ((scale.topValue - tick) / scale.totalRange) * 100;
                return (
                  <Typography
                    key={tick}
                    sx={{
                      position: "absolute",
                      right: 0,
                      left: 6,
                      top: `${topPct}%`,
                      transform: "translateY(-50%)",
                      textAlign: "left",
                      color: "var(--admin-text-secondary)",
                      fontSize: { xs: "9px", sm: "10px" },
                      lineHeight: 1,
                      whiteSpace: "nowrap",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatNumber(tick)}
                  </Typography>
                );
              })}
            </Box>

            {/* Plot area + X-axis */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ position: "relative", width: "100%", height: `${barAreaPx}px` }}>
                {/* Background horizontal gridlines */}
                {scale.ticks.map((tick) => {
                  const topPct = ((scale.topValue - tick) / scale.totalRange) * 100;
                  const isZero = tick === 0;
                  return (
                    <Box
                      key={tick}
                      sx={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${topPct}%`,
                        borderTop: isZero
                          ? "1.5px solid var(--admin-text-secondary)"
                          : "1px dashed var(--admin-border)",
                        opacity: isZero ? 0.75 : 0.6,
                        pointerEvents: "none",
                        zIndex: 0,
                        "@media print": {
                          borderTopColor: isZero ? "#111827" : "#9ca3af",
                          opacity: 1,
                        },
                      }}
                    />
                  );
                })}

                {/* Bars — all days fit inside 100% width without scrolling */}
                <Box
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    display: "flex",
                    alignItems: "stretch",
                    width: "100%",
                    height: "100%",
                    gap: slotGap,
                  }}
                >
                  {daily.map((day) => {
                    const salesPct =
                      day.sales > 0 ? (day.sales / scale.totalRange) * 100 : 0;
                    const profitPct =
                      day.profit !== 0 ? (Math.abs(day.profit) / scale.totalRange) * 100 : 0;

                    return (
                      <Tooltip
                        key={day.date}
                        title={
                          <Box sx={{ textAlign: "right", p: 0.5 }}>
                            <Typography variant="caption" display="block">
                              {day.weekday ? `${day.weekday} ` : ""}
                              {formatJalali(day.date_jalali)}
                            </Typography>
                            {showSales && (
                              <Typography variant="caption" display="block">
                                فروش: {formatNumber(day.sales)} تومان
                              </Typography>
                            )}
                            {showProfit && (
                              <Typography variant="caption" display="block">
                                {day.profit < 0 ? "زیان" : "سود"}: {formatNumber(day.profit)} تومان
                              </Typography>
                            )}
                          </Box>
                        }
                        arrow
                        placement="top"
                      >
                        <Box
                          sx={{
                            flex: "1 1 0%",
                            minWidth: 0,
                            height: "100%",
                            display: "flex",
                            justifyContent: "center",
                            gap: innerBarGap,
                            px: n > 45 ? 0 : "1px",
                            "&:hover": {
                              backgroundColor: "rgba(148, 163, 184, 0.12)",
                            },
                          }}
                        >
                          {showSales && (
                            <Box
                              sx={{
                                position: "relative",
                                flex: "1 1 0%",
                                minWidth: 0,
                                maxWidth: barMaxWidth,
                                height: "100%",
                              }}
                            >
                              {day.sales > 0 && (
                                <Box
                                  sx={{
                                    position: "absolute",
                                    left: 0,
                                    right: 0,
                                    bottom: `${zeroBottomPct}%`,
                                    height: `${salesPct}%`,
                                    minHeight: "2px",
                                    borderRadius: "3px 3px 0 0",
                                    backgroundColor: "#1d4ed8",
                                    border: `${barBorderWidth} solid #1e3a8a`,
                                    borderBottom: "none",
                                    boxSizing: "border-box",
                                    transition: "height 0.25s ease",
                                    "@media print": {
                                      backgroundColor: "#111827 !important",
                                      borderColor: "#111827 !important",
                                      WebkitPrintColorAdjust: "exact",
                                      printColorAdjust: "exact",
                                    },
                                  }}
                                />
                              )}
                            </Box>
                          )}

                          {showProfit && (
                            <Box
                              sx={{
                                position: "relative",
                                flex: "1 1 0%",
                                minWidth: 0,
                                maxWidth: barMaxWidth,
                                height: "100%",
                              }}
                            >
                              {day.profit > 0 && (
                                <Box
                                  sx={{
                                    position: "absolute",
                                    left: 0,
                                    right: 0,
                                    bottom: `${zeroBottomPct}%`,
                                    height: `${profitPct}%`,
                                    minHeight: "2px",
                                    borderRadius: "3px 3px 0 0",
                                    backgroundColor: "#ecfdf5",
                                    backgroundImage:
                                      "repeating-linear-gradient(45deg, transparent 0px, transparent 3px, #15803d 3px, #15803d 5px)",
                                    border: `${barBorderWidth} solid #15803d`,
                                    borderBottom: "none",
                                    boxSizing: "border-box",
                                    transition: "height 0.25s ease",
                                    "@media print": {
                                      backgroundColor: "#ffffff !important",
                                      backgroundImage:
                                        "repeating-linear-gradient(45deg, transparent 0px, transparent 3px, #111827 3px, #111827 4.5px) !important",
                                      borderColor: "#111827 !important",
                                      WebkitPrintColorAdjust: "exact",
                                      printColorAdjust: "exact",
                                    },
                                  }}
                                />
                              )}
                              {day.profit < 0 && (
                                <Box
                                  sx={{
                                    position: "absolute",
                                    left: 0,
                                    right: 0,
                                    top: `${zeroTopPct}%`,
                                    height: `${profitPct}%`,
                                    minHeight: "2px",
                                    borderRadius: "0 0 3px 3px",
                                    backgroundColor: "#fef2f2",
                                    backgroundImage:
                                      "repeating-linear-gradient(45deg, transparent 0px, transparent 2px, #dc2626 2px, #dc2626 3.5px), repeating-linear-gradient(-45deg, transparent 0px, transparent 2px, #dc2626 2px, #dc2626 3.5px)",
                                    border: `${barBorderWidth} dashed #b91c1c`,
                                    borderTop: "none",
                                    boxSizing: "border-box",
                                    transition: "height 0.25s ease",
                                    "@media print": {
                                      backgroundColor: "#ffffff !important",
                                      backgroundImage:
                                        "repeating-linear-gradient(45deg, transparent 0px, transparent 2px, #111827 2px, #111827 3.5px), repeating-linear-gradient(-45deg, transparent 0px, transparent 2px, #111827 2px, #111827 3.5px) !important",
                                      borderColor: "#111827 !important",
                                      WebkitPrintColorAdjust: "exact",
                                      printColorAdjust: "exact",
                                    },
                                  }}
                                />
                              )}
                            </Box>
                          )}
                        </Box>
                      </Tooltip>
                    );
                  })}
                </Box>
              </Box>

              {/* X-axis day labels — never causes horizontal overflow */}
              <Box
                sx={{
                  display: "flex",
                  width: "100%",
                  gap: slotGap,
                  mt: 0.75,
                  height: 16,
                }}
              >
                {daily.map((day, index) => {
                  const showXs = shouldShowAxisLabel(index, n, labelStepXs);
                  const showSm = shouldShowAxisLabel(index, n, labelStepSm);
                  return (
                    <Box
                      key={day.date}
                      sx={{
                        flex: "1 1 0%",
                        minWidth: 0,
                        display: "flex",
                        justifyContent: "center",
                        overflow: "visible",
                      }}
                    >
                      {(showXs || showSm) && (
                        <Typography
                          sx={{
                            display: {
                              xs: showXs ? "block" : "none",
                              sm: showSm ? "block" : "none",
                            },
                            color: "var(--admin-text-secondary)",
                            fontSize: { xs: "8.5px", sm: n > 24 ? "9px" : "10px" },
                            lineHeight: 1.2,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {axisJalaliLabel(day.date_jalali, includeMonth)}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Box>
        </Box>
      )}

      <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 10, mt: 1 }}>
        مبالغ به تومان · فروش با ستون پُر تیره و سود با ستون روشن هاشورخورده نمایش داده می‌شود
      </Typography>
    </Paper>
  );
}

export default function DailySalesReportPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DailyReport | null>(null);
  const [startDate, setStartDate] = useState<DateObject | null>(() => currentMonthStart());
  const [endDate, setEndDate] = useState<DateObject | null>(() => todayJalali());
  const [showSales, setShowSales] = useState(true);
  const [showProfit, setShowProfit] = useState(true);

  const rangeInvalid =
    Boolean(startDate && endDate && startDate.toDate().getTime() > endDate.toDate().getTime());

  const load = useCallback(async () => {
    if (!startDate || !endDate) {
      setData(null);
      setLoading(false);
      return;
    }
    if (startDate.toDate().getTime() > endDate.toDate().getTime()) {
      setData(null);
      setLoading(false);
      toast.error("تاریخ شروع باید قبل از تاریخ پایان یا همان روز باشد");
      return;
    }

    const token = tokenCode();
    const params = new URLSearchParams();
    params.set("start_date", jalaliDateParam(startDate));
    params.set("end_date", jalaliDateParam(endDate));

    setLoading(true);
    try {
      const res = await apiRequestError(
        "Get",
        {},
        {},
        `/api/reports/daily?${params.toString()}`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        let message = "خطا در دریافت گزارش روزانه";
        try {
          const parsed = JSON.parse(res.errorText);
          message = parsed.message || message;
        } catch {
          // keep default
        }
        toast.error(message);
        setData(null);
        return;
      }
      setData({
        from_date_jalali: res.from_date_jalali,
        to_date_jalali: res.to_date_jalali,
        total_sales: Number(res.total_sales || 0),
        total_gross_sales: Number(res.total_gross_sales || 0),
        total_returns: Number(res.total_returns || 0),
        total_profit: Number(res.total_profit || 0),
        daily: Array.isArray(res.daily) ? res.daily : [],
      });
    } catch {
      toast.error("خطا در دریافت گزارش روزانه");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [endDate, startDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const rangeLabel = useMemo(() => {
    if (data?.from_date_jalali && data?.to_date_jalali) {
      return `${formatJalali(data.from_date_jalali)} تا ${formatJalali(data.to_date_jalali)}`;
    }
    return "";
  }, [data]);

  const applyThisMonth = () => {
    setStartDate(currentMonthStart());
    setEndDate(todayJalali());
  };

  const applyLastMonth = () => {
    const range = lastMonthRange();
    setStartDate(range.start);
    setEndDate(range.end);
  };

  const applyLastSevenDays = () => {
    const end = todayJalali();
    const start = new DateObject({ calendar: persian, locale: persian_fa }).subtract(6, "days");
    setStartDate(start);
    setEndDate(end);
  };

  return (
    <Box
      sx={{
        width: "100%",
        direction: "rtl",
        padding: "16px",
        paddingBottom: "100px",
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          flexWrap: "wrap",
          mb: 2,
        }}
      >
        <Button
          size="small"
          variant="text"
          startIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
          onClick={() => router.push("/admin/reports")}
          sx={{ ...adminButtonStartIconSx, color: "var(--admin-text)", fontSize: 12 }}
        >
          گزارش فروش
        </Button>
        <AdminReportPrintButton
          disabled={!data || loading || rangeInvalid}
          onClick={() => {
            if (!data) return;
            printAdminReport({
              title: "فروش و سود روزانه",
              subtitle: `${rangeLabel} · مبالغ به تومان`,
              summary: [
                { label: "فروش ناخالص", value: formatAdminPrintNumber(data.total_gross_sales || 0) },
                { label: "برگشت از فروش", value: formatAdminPrintNumber(data.total_returns || 0) },
                { label: "فروش خالص", value: formatAdminPrintNumber(data.total_sales) },
                { label: "جمع سود", value: formatAdminPrintNumber(data.total_profit) },
              ],
              columns: ["تاریخ", "روز", "ناخالص", "برگشت", "خالص", "سود", "تعداد فاکتور"],
              rows: data.daily.map((row) => [
                formatJalali(row.date_jalali),
                row.weekday || "—",
                formatAdminPrintNumber(row.gross_sales || 0),
                formatAdminPrintNumber(row.returns || 0),
                formatAdminPrintNumber(row.sales || 0),
                formatAdminPrintNumber(row.profit || 0),
                formatAdminPrintNumber(row.purchases_count || 0),
              ]),
              afterTableHtml: buildDailyChartPrintSvg(data.daily, showSales, showProfit),
            });
          }}
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          borderRadius: "16px",
          backgroundColor: "var(--admin-surface)",
          border: "1px solid var(--admin-border)",
        }}
      >
        <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13, mb: 1.5 }}>
          فیلتر بازه تاریخ
        </Typography>
        <Grid container spacing={1.5} alignItems="flex-end">
          <Grid item xs={6} sm={4} md={3}>
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>از تاریخ</Typography>
            <Box sx={chequeDatePickerBoxSx}>
              <DatePicker
                value={startDate}
                onChange={(next) => {
                  setStartDate(next && !Array.isArray(next) ? (next as DateObject) : null);
                }}
                calendar={persian}
                locale={persian_fa}
                format="YYYY/MM/DD"
                calendarPosition="bottom-right"
                zIndex={CHEQUE_DATE_PICKER_Z}
                portal
                placeholder="از تاریخ"
                className="rmdp-mobile"
                containerStyle={{ width: "100%" }}
              />
            </Box>
          </Grid>
          <Grid item xs={6} sm={4} md={3}>
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>تا تاریخ</Typography>
            <Box sx={chequeDatePickerBoxSx}>
              <DatePicker
                value={endDate}
                onChange={(next) => {
                  setEndDate(next && !Array.isArray(next) ? (next as DateObject) : null);
                }}
                calendar={persian}
                locale={persian_fa}
                format="YYYY/MM/DD"
                calendarPosition="bottom-left"
                zIndex={CHEQUE_DATE_PICKER_Z}
                portal
                placeholder="تا تاریخ"
                className="rmdp-mobile"
                containerStyle={{ width: "100%" }}
              />
            </Box>
          </Grid>
          <Grid item xs={12} sm={4} md={6}>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Button size="small" variant="outlined" onClick={applyLastSevenDays} sx={{ fontSize: 12 }}>
                ۷ روز اخیر
              </Button>
              <Button size="small" variant="outlined" onClick={applyThisMonth} sx={{ fontSize: 12 }}>
                ماه جاری
              </Button>
              <Button size="small" variant="outlined" onClick={applyLastMonth} sx={{ fontSize: 12 }}>
                ماه گذشته
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {data && (
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: "16px",
                background: "var(--admin-title-gradient)",
                color: "#fff",
              }}
            >
              <Typography sx={{ fontSize: 13, opacity: 0.85, mb: 0.5 }}>فروش خالص بازه</Typography>
              <Typography sx={{ fontSize: 24, fontWeight: 700 }}>{formatNumber(data.total_sales)} تومان</Typography>
              <Typography sx={{ fontSize: 12, opacity: 0.85, mt: 0.5 }}>
                ناخالص {formatNumber(data.total_gross_sales || 0)} · برگشت {formatNumber(data.total_returns || 0)}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: "16px",
                background: "linear-gradient(135deg, #43e97b 0%, rgb(8, 141, 117) 100%)",
                color: "#fff",
              }}
            >
              <Typography sx={{ fontSize: 13, opacity: 0.85, mb: 0.5 }}>جمع سود بازه</Typography>
              <Typography sx={{ fontSize: 24, fontWeight: 700 }}>{formatNumber(data.total_profit)} تومان</Typography>
            </Paper>
          </Grid>
        </Grid>
      )}

      {loading && !data ? (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "40vh" }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : data ? (
        <Box sx={{ position: "relative", opacity: loading ? 0.7 : 1, transition: "opacity 0.2s ease" }}>
          {loading && (
            <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
              <CircularProgress size={22} sx={{ color: "var(--admin-accent)" }} />
            </Box>
          )}
          <Paper
            elevation={0}
            sx={{
              borderRadius: "16px",
              overflow: "hidden",
              backgroundColor: "var(--admin-surface)",
              border: "1px solid var(--admin-border)",
            }}
          >
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>تاریخ</TableCell>
                    <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>روز</TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      ناخالص
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      برگشت
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      خالص
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      سود
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      فاکتور
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.daily.map((row) => (
                    <TableRow key={row.date} hover>
                      <TableCell sx={{ color: "var(--admin-text)", fontSize: 13 }}>
                        {formatJalali(row.date_jalali)}
                      </TableCell>
                      <TableCell sx={{ color: "var(--admin-text-secondary)", fontSize: 12 }}>
                        {row.weekday || "—"}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 600 }}>
                        {formatNumber(row.gross_sales || 0)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "var(--admin-text)", fontSize: 13 }}>
                        {formatNumber(row.returns || 0)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 600 }}>
                        {formatNumber(row.sales)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          color: row.profit < 0 ? "var(--admin-error, #dc2626)" : "var(--admin-text)",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {formatNumber(row.profit)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "var(--admin-text-secondary)", fontSize: 12 }}>
                        {formatNumber(row.purchases_count || 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13 }}>جمع</TableCell>
                    <TableCell />
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13 }}>
                      {formatNumber(data.total_gross_sales || 0)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13 }}>
                      {formatNumber(data.total_returns || 0)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13 }}>
                      {formatNumber(data.total_sales)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13 }}>
                      {formatNumber(data.total_profit)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 12 }}>
                      {formatNumber(data.daily.reduce((sum, row) => sum + (row.purchases_count || 0), 0))}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
          {data.daily.length > 0 && (
            <DailySalesProfitChart
              key={`${data.from_date_jalali}-${data.to_date_jalali}`}
              daily={data.daily}
              showSales={showSales}
              showProfit={showProfit}
              onToggleSales={() => setShowSales((prev) => !prev)}
              onToggleProfit={() => setShowProfit((prev) => !prev)}
            />
          )}
        </Box>
      ) : (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "40vh" }}>
          <Typography sx={{ color: "var(--admin-text)", fontSize: 16 }}>
            {rangeInvalid ? "بازه تاریخ را درست انتخاب کنید" : "داده‌ای برای نمایش وجود ندارد"}
          </Typography>
        </Box>
      )}

      <ToastContainer autoClose={3000} style={{ marginBottom: "76px", borderRadius: "15px" }} position="bottom-right" />
    </Box>
  );
}
