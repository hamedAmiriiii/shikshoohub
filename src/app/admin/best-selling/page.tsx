"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Container,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import PrintIcon from "@mui/icons-material/Print";
import tokenCode from "@/app/coponent/tokenCode";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import { CHEQUE_DATE_PICKER_Z, chequeDatePickerBoxSx } from "@/app/admin/cheques/ChequeFormSheet";
import { dateObjectToPayload } from "@/app/lib/cheques";
import { readShopFeatures, SHOP_FEATURES_CHANGED_EVENT } from "@/app/lib/shopFeatures";

type SoldKind = "product" | "produced_final" | "produced_semi" | "raw";

interface BestSellingProduct {
  id: number;
  name: string;
  image?: string | null;
  sale_price: number;
  purchase_price?: number;
  total_sold: number;
  quantity?: number;
  kind?: SoldKind | string;
  kind_label?: string;
  unit_label?: string;
}

const KIND_OPTIONS: Array<{ key: SoldKind; label: string; produced?: boolean }> = [
  { key: "product", label: "کالای عادی" },
  { key: "produced_final", label: "کالای تولیدی آماده", produced: true },
  { key: "produced_semi", label: "کالای تولیدی نیمه‌آماده", produced: true },
  { key: "raw", label: "مواد اولیه", produced: true },
];

const formatNumber = (num: number) => {
  return new Intl.NumberFormat("fa-IR").format(num);
};

const escapePrintHtml = (value: string) =>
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

function jalaliDateLabel(date: DateObject | null): string {
  return date ? date.format("YYYY/MM/DD") : "";
}

function currentMonthStart(): DateObject {
  return new DateObject({ calendar: persian, locale: persian_fa }).toFirstOfMonth();
}

function todayJalali(): DateObject {
  return new DateObject({ calendar: persian, locale: persian_fa });
}

const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: "600",
    fontSize: 12,
    padding: "6px 8px",
    lineHeight: 1.3,
    whiteSpace: "nowrap",
    borderBottom: "1px solid rgba(55, 84, 165, 0.25)",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "5px 8px",
    lineHeight: 1.3,
    verticalAlign: "middle",
    borderBottom: "1px solid rgba(55, 84, 165, 0.12)",
  },
}));

const StyledTableRow = styled(TableRow)(() => ({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": {
    backgroundColor: "var(--admin-surface-alt)",
  },
  "&:hover": {
    backgroundColor: "var(--admin-menu-hover)",
  },
  "&:last-child td, &:last-child th": {
    border: 0,
  },
}));

function printBestSelling(products: BestSellingProduct[], meta: string) {
  const rows = products
    .map(
      (product, index) => `<tr>
        <td>${escapePrintHtml(formatNumber(index + 1))}</td>
        <td style="text-align:right">${escapePrintHtml(product.name || "")}</td>
        <td>${escapePrintHtml(product.kind_label || "—")}</td>
        <td>${escapePrintHtml(formatNumber(product.total_sold || 0))}</td>
        <td>${escapePrintHtml(product.unit_label || "—")}</td>
        <td>${escapePrintHtml(formatNumber(product.sale_price || 0))}</td>
        <td>${
          product.quantity !== undefined
            ? escapePrintHtml(formatNumber(product.quantity))
            : "—"
        }</td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>کالاهای فروش‌رفته</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    h1 { font-size: 15px; margin: 0 0 4px; }
    .meta { font-size: 11px; color: #555; margin-bottom: 10px; line-height: 1.7; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; table-layout: fixed; }
    th, td { border: 1px solid #bbb; padding: 5px 6px; text-align: center; }
    th { background: #f0f2f5; font-weight: 700; }
    td:nth-child(2) { text-align: right; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>کالاهای فروش‌رفته</h1>
  <div class="meta">${escapePrintHtml(meta)}</div>
  <table>
    <thead>
      <tr>
        <th>رتبه</th>
        <th>نام کالا</th>
        <th>نوع</th>
        <th>مقدار فروش</th>
        <th>واحد</th>
        <th>قیمت</th>
        <th>موجودی</th>
      </tr>
    </thead>
    <tbody>${rows || `<tr><td colspan="7">موردی نیست</td></tr>`}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      iframe.remove();
      return;
    }
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    frameWindow.focus();
    frameWindow.print();
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}

export default function BestSellingPage() {
  const [producedEnabled, setProducedEnabled] = useState(
    () => readShopFeatures().produced_goods_enabled,
  );
  const [products, setProducts] = useState<BestSellingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<DateObject | null>(() => currentMonthStart());
  const [endDate, setEndDate] = useState<DateObject | null>(() => todayJalali());
  const [selectedKinds, setSelectedKinds] = useState<Record<SoldKind, boolean>>({
    product: true,
    produced_final: true,
    produced_semi: true,
    raw: true,
  });

  useEffect(() => {
    const sync = () => setProducedEnabled(readShopFeatures().produced_goods_enabled);
    sync();
    window.addEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
  }, []);

  const visibleKindOptions = useMemo(
    () => KIND_OPTIONS.filter((item) => producedEnabled || !item.produced),
    [producedEnabled],
  );

  const selectedTypeKeys = useMemo(
    () =>
      visibleKindOptions
        .filter((item) => selectedKinds[item.key])
        .map((item) => item.key),
    [selectedKinds, visibleKindOptions],
  );

  const rangeLabel = useMemo(() => {
    const start = jalaliDateLabel(startDate);
    const end = jalaliDateLabel(endDate);
    if (start && end) return `${start} تا ${end}`;
    if (start) return `از ${start}`;
    if (end) return `تا ${end}`;
    return "کل فروش";
  }, [endDate, startDate]);

  const load = useCallback(async () => {
    const token = tokenCode();
    if (selectedTypeKeys.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }
    if (startDate && endDate && startDate.toDate().getTime() > endDate.toDate().getTime()) {
      setProducts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("sold_only", "1");
      params.set("limit", "5000");
      params.set("types", selectedTypeKeys.join(","));
      const start = jalaliDateParam(startDate);
      const end = jalaliDateParam(endDate);
      if (start) params.set("start_date", start);
      if (end) params.set("end_date", end);

      const res = await apiRequestError(
        "Get",
        {},
        {},
        `/api/product/best-selling?${params.toString()}`,
        true,
        true,
        token,
      );

      if (res.hasError) {
        setProducts([]);
      } else {
        const data = Array.isArray(res)
          ? res
          : Array.isArray(res.data)
            ? res.data
            : [];
        setProducts(data);
      }
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [endDate, selectedTypeKeys, startDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const printMeta = `${formatNumber(products.length)} کالا · ${rangeLabel} · مبالغ به تومان · ${new Date().toLocaleDateString("fa-IR")}`;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
        paddingTop: { xs: "12px", md: "24px" },
        paddingBottom: { xs: "100px", md: "40px" },
        direction: "rtl",
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            marginBottom: { xs: "12px", md: "16px" },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <TrendingUpIcon
              sx={{
                fontSize: 22,
                color: "var(--admin-accent)",
              }}
            />
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: "700",
                color: "var(--admin-text)",
              }}
            >
              محصولات پرفروش
            </Typography>
          </Box>

          <Button
            variant="outlined"
            size="small"
            startIcon={<PrintIcon sx={{ fontSize: 18 }} />}
            disabled={loading || products.length === 0}
            onClick={() => printBestSelling(products, printMeta)}
            sx={{
              borderColor: "rgba(55, 84, 165, 0.45)",
              color: "var(--admin-text)",
              fontSize: 12,
              minHeight: 34,
              px: 1.5,
              "&:hover": {
                borderColor: "var(--admin-accent)",
                backgroundColor: "var(--admin-menu-hover)",
              },
            }}
          >
            پرینت
          </Button>
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 2,
            background: "var(--admin-surface)",
            border: "1px solid rgba(55, 84, 165, 0.3)",
          }}
        >
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13, mb: 1 }}>
            نوع کالا
          </Typography>
          <FormGroup row sx={{ gap: 0.5, mb: 1.5 }}>
            {visibleKindOptions.map((item) => (
              <FormControlLabel
                key={item.key}
                control={
                  <Checkbox
                    checked={Boolean(selectedKinds[item.key])}
                    onChange={() =>
                      setSelectedKinds((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    sx={{ color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>{item.label}</Typography>
                }
              />
            ))}
          </FormGroup>

          <Grid container spacing={1} alignItems="flex-end">
            <Grid item xs={6} sm={4} md={3}>
              <Typography sx={{ fontSize: 12, color: "var(--admin-text)", opacity: 0.75, mb: 0.5 }}>
                از تاریخ
              </Typography>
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
              <Typography sx={{ fontSize: 12, color: "var(--admin-text)", opacity: 0.75, mb: 0.5 }}>
                تا تاریخ
              </Typography>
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
            <Grid item xs={12} sm={4} md={3}>
              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  setStartDate(null);
                  setEndDate(null);
                }}
                sx={{
                  borderColor: "rgba(55, 84, 165, 0.45)",
                  color: "var(--admin-text)",
                  fontSize: 12,
                  minHeight: 36,
                }}
              >
                کل فروش
              </Button>
            </Grid>
          </Grid>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mt: 1.2 }}>
            {rangeLabel}
            {startDate && endDate && startDate.toDate().getTime() > endDate.toDate().getTime()
              ? " — تاریخ شروع باید قبل از تاریخ پایان یا همان روز باشد."
              : ""}
          </Typography>
        </Paper>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "30vh" }}>
            <CircularProgress sx={{ color: "var(--admin-accent)" }} />
          </Box>
        ) : products.length === 0 ? (
          <Box
            sx={{
              textAlign: "center",
              padding: { xs: "40px 20px", md: "60px 40px" },
              backgroundColor: "var(--admin-surface)",
              borderRadius: "16px",
              border: "1px solid rgba(55, 84, 165, 0.3)",
            }}
          >
            <ShoppingCartIcon
              sx={{
                fontSize: { xs: "48px", md: "64px" },
                color: "var(--admin-text-secondary)",
                marginBottom: "16px",
              }}
            />
            <Typography
              sx={{
                color: "var(--admin-text-muted)",
                fontSize: 13,
              }}
            >
              {selectedTypeKeys.length === 0
                ? "حداقل یک نوع کالا را انتخاب کنید."
                : "در این بازه فروشی ثبت نشده است."}
            </Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ display: { xs: "none", md: "block" } }}>
              <TableContainer
                component={Paper}
                sx={{
                  backgroundColor: "var(--admin-surface)",
                  borderRadius: "12px",
                  border: "1px solid rgba(55, 84, 165, 0.3)",
                  overflowX: "auto",
                }}
              >
                <Table
                  aria-label="best selling products table"
                  sx={{ tableLayout: "fixed", minWidth: 860 }}
                >
                  <TableHead>
                    <TableRow>
                      <StyledTableCell align="center" sx={{ width: 64 }}>
                        رتبه
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 56 }}>
                        تصویر
                      </StyledTableCell>
                      <StyledTableCell align="right">نام کالا</StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 150 }}>
                        نوع
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 120 }}>
                        مقدار فروش
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 140 }}>
                        قیمت
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ width: 90 }}>
                        موجودی
                      </StyledTableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {products.map((product, index) => (
                      <StyledTableRow key={`${product.kind || "product"}-${product.id}`}>
                        <StyledTableCell align="center">
                          <Chip
                            label={`#${index + 1}`}
                            size="small"
                            sx={{
                              height: 22,
                              backgroundColor:
                                index < 3
                                  ? "var(--admin-accent)"
                                  : "rgba(120, 181, 104, 0.3)",
                              color: "var(--admin-text)",
                              fontWeight: "700",
                              fontSize: 11,
                              "& .MuiChip-label": { px: 0.75 },
                            }}
                          />
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Avatar
                            src={product.image || "/placeholder-product.png"}
                            alt={product.name}
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: "6px",
                              backgroundColor: "var(--admin-surface-alt)",
                              mx: "auto",
                            }}
                            variant="rounded"
                          />
                        </StyledTableCell>
                        <StyledTableCell align="right">
                          <Typography
                            sx={{
                              color: "var(--admin-text)",
                              fontSize: 12,
                              fontWeight: "600",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={product.name}
                          >
                            {product.name}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {product.kind_label || "کالای عادی"}
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 12,
                              fontWeight: "700",
                            }}
                          >
                            {formatNumber(product.total_sold || 0)}
                            {product.unit_label ? ` ${product.unit_label}` : ""}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 12,
                              fontWeight: "700",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatNumber(product.sale_price)} تومان
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography
                            sx={{
                              color:
                                product.quantity !== undefined &&
                                product.quantity > 0
                                  ? "var(--admin-accent)"
                                  : "var(--admin-error)",
                              fontSize: 12,
                              fontWeight: "600",
                            }}
                          >
                            {product.quantity !== undefined
                              ? formatNumber(product.quantity)
                              : "-"}
                          </Typography>
                        </StyledTableCell>
                      </StyledTableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>

            <Box sx={{ display: { xs: "block", md: "none" } }}>
              <Grid container spacing={2}>
                {products.map((product, index) => (
                  <Grid item xs={12} sm={6} key={`${product.kind || "product"}-${product.id}`}>
                    <Card
                      sx={{
                        backgroundColor: "var(--admin-surface)",
                        borderRadius: "16px",
                        border: "1px solid rgba(55, 84, 165, 0.3)",
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        position: "relative",
                      }}
                    >
                      <Box
                        sx={{
                          position: "absolute",
                          top: "8px",
                          left: "8px",
                          zIndex: 1,
                        }}
                      >
                        <Chip
                          label={`#${index + 1}`}
                          size="small"
                          sx={{
                            height: 22,
                            backgroundColor:
                              index < 3
                                ? "var(--admin-accent)"
                                : "rgba(120, 181, 104, 0.3)",
                            color: "var(--admin-text)",
                            fontWeight: "700",
                            fontSize: "11px",
                          }}
                        />
                      </Box>

                      <CardMedia
                        component="img"
                        height="140"
                        image={product.image || "/placeholder-product.png"}
                        alt={product.name}
                        sx={{
                          objectFit: "cover",
                          backgroundColor: "var(--admin-surface-alt)",
                        }}
                      />

                      <CardContent
                        sx={{
                          flexGrow: 1,
                          display: "flex",
                          flexDirection: "column",
                          padding: "12px",
                          "&:last-child": { pb: "12px" },
                        }}
                      >
                        <Typography
                          sx={{
                            color: "var(--admin-text)",
                            fontSize: "14px",
                            fontWeight: "600",
                            marginBottom: "4px",
                            minHeight: "40px",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {product.name}
                        </Typography>
                        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 1.5 }}>
                          {product.kind_label || "کالای عادی"}
                        </Typography>

                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "12px",
                            padding: "8px 12px",
                            backgroundColor: "var(--admin-menu-hover)",
                            borderRadius: "8px",
                          }}
                        >
                          <ShoppingCartIcon
                            sx={{
                              fontSize: "18px",
                              color: "var(--admin-accent)",
                            }}
                          />
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: "14px",
                              fontWeight: "700",
                            }}
                          >
                            مقدار فروش: {formatNumber(product.total_sold || 0)}
                            {product.unit_label ? ` ${product.unit_label}` : ""}
                          </Typography>
                        </Box>

                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "auto",
                          }}
                        >
                          <Typography
                            sx={{
                              color: "var(--admin-text-muted)",
                              fontSize: "12px",
                            }}
                          >
                            قیمت:
                          </Typography>
                          <Typography
                            sx={{
                              color: "var(--admin-accent)",
                              fontSize: 13,
                              fontWeight: "700",
                            }}
                          >
                            {formatNumber(product.sale_price)} تومان
                          </Typography>
                        </Box>

                        {product.quantity !== undefined && (
                          <Box
                            sx={{
                              marginTop: "8px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography
                              sx={{
                                color: "var(--admin-text-muted)",
                                fontSize: "12px",
                              }}
                            >
                              موجودی:
                            </Typography>
                            <Typography
                              sx={{
                                color:
                                  product.quantity > 0
                                    ? "var(--admin-accent)"
                                    : "var(--admin-error)",
                                fontSize: "14px",
                                fontWeight: "600",
                              }}
                            >
                              {formatNumber(product.quantity)}
                            </Typography>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </>
        )}
      </Container>
    </Box>
  );
}
