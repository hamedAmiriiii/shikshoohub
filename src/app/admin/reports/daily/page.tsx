"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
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
  profit: number;
  purchases_count?: number;
};

type DailyReport = {
  from_date_jalali: string;
  to_date_jalali: string;
  total_sales: number;
  total_profit: number;
  daily: DailyRow[];
};

const formatNumber = (num: number) => new Intl.NumberFormat("fa-IR").format(num || 0);

const formatJalali = (value?: string) => (value ? value.replace(/-/g, "/") : "");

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

function shortJalaliLabel(dateJalali: string): string {
  const parts = dateJalali.split("-");
  if (parts.length >= 3) return parts[2];
  return dateJalali.slice(-2) || "—";
}

function DailySalesProfitChart({ daily }: { daily: DailyRow[] }) {
  const maxValue = Math.max(1, ...daily.map((row) => Math.max(row.sales, row.profit, 0)));
  const minProfit = Math.min(0, ...daily.map((row) => row.profit));
  const scaleMax = Math.max(maxValue, Math.abs(minProfit), 1);
  const barArea = 168;
  const crowded = daily.length > 16;

  const barHeight = (value: number) => {
    if (value === 0) return 3;
    return Math.max(4, Math.round((Math.abs(value) / scaleMax) * barArea));
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        mt: 2,
        borderRadius: "16px",
        backgroundColor: "var(--admin-surface)",
        border: "1px solid var(--admin-border)",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
        <ShowChartIcon sx={{ color: "var(--admin-accent)", fontSize: 22 }} />
        <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15 }}>
          نمودار فروش و سود روزانه
        </Typography>
      </Box>
      <Box sx={{ display: "flex", gap: 2, mb: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <Box sx={{ width: 12, height: 12, borderRadius: "3px", background: "var(--admin-accent)" }} />
          <Typography sx={{ fontSize: 11, color: "var(--admin-text-secondary)" }}>فروش</Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <Box sx={{ width: 12, height: 12, borderRadius: "3px", background: "#22c55e" }} />
          <Typography sx={{ fontSize: 11, color: "var(--admin-text-secondary)" }}>سود</Typography>
        </Box>
      </Box>
      <Box
        sx={{
          overflowX: crowded ? "auto" : "visible",
          pb: crowded ? 1 : 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-end",
            gap: crowded ? "8px" : { xs: "4px", md: "6px" },
            minWidth: crowded ? daily.length * 42 : "100%",
            height: barArea + 36,
            px: 0.5,
          }}
        >
          {daily.map((day) => (
            <Tooltip
              key={day.date}
              title={
                <Box sx={{ textAlign: "right", p: 0.5 }}>
                  <Typography variant="caption" display="block">
                    {day.weekday ? `${day.weekday} ` : ""}
                    {formatJalali(day.date_jalali)}
                  </Typography>
                  <Typography variant="caption" display="block">
                    فروش: {formatNumber(day.sales)} تومان
                  </Typography>
                  <Typography variant="caption" display="block">
                    سود: {formatNumber(day.profit)} تومان
                  </Typography>
                </Box>
              }
              arrow
              placement="top"
            >
              <Box
                sx={{
                  flex: crowded ? "0 0 34px" : 1,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                    gap: "3px",
                    width: "100%",
                    height: barArea,
                  }}
                >
                  <Box
                    sx={{
                      width: "42%",
                      maxWidth: 16,
                      height: `${barHeight(day.sales)}px`,
                      borderRadius: "5px 5px 2px 2px",
                      background:
                        day.sales > 0
                          ? "linear-gradient(180deg, var(--admin-accent) 0%, var(--admin-accent-hover) 100%)"
                          : "var(--admin-border)",
                    }}
                  />
                  <Box
                    sx={{
                      width: "42%",
                      maxWidth: 16,
                      height: `${barHeight(day.profit)}px`,
                      borderRadius: "5px 5px 2px 2px",
                      background:
                        day.profit > 0
                          ? "linear-gradient(180deg, #4ade80 0%, #16a34a 100%)"
                          : day.profit < 0
                            ? "linear-gradient(180deg, #f87171 0%, #dc2626 100%)"
                            : "var(--admin-border)",
                    }}
                  />
                </Box>
                <Typography
                  sx={{
                    color: "var(--admin-text-secondary)",
                    fontSize: { xs: "9px", md: "10px" },
                    mt: 0.75,
                    lineHeight: 1,
                  }}
                >
                  {shortJalaliLabel(day.date_jalali)}
                </Typography>
              </Box>
            </Tooltip>
          ))}
        </Box>
      </Box>
      <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 10, mt: 1 }}>
        مبالغ به تومان · ستون‌ها نسبت به بیشترین مقدار بازه مقیاس شده‌اند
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
                { label: "جمع فروش", value: formatAdminPrintNumber(data.total_sales) },
                { label: "جمع سود", value: formatAdminPrintNumber(data.total_profit) },
              ],
              columns: ["تاریخ", "روز", "فروش", "سود", "تعداد فاکتور"],
              rows: data.daily.map((row) => [
                formatJalali(row.date_jalali),
                row.weekday || "—",
                formatAdminPrintNumber(row.sales || 0),
                formatAdminPrintNumber(row.profit || 0),
                formatAdminPrintNumber(row.purchases_count || 0),
              ]),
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
              <Typography sx={{ fontSize: 13, opacity: 0.85, mb: 0.5 }}>جمع فروش بازه</Typography>
              <Typography sx={{ fontSize: 24, fontWeight: 700 }}>{formatNumber(data.total_sales)} تومان</Typography>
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
                      فروش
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
          {data.daily.length > 0 && <DailySalesProfitChart key={`${data.from_date_jalali}-${data.to_date_jalali}`} daily={data.daily} />}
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
