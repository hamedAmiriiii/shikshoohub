"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  Grid,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import SearchIcon from "@mui/icons-material/Search";
import InputAdornment from "@mui/material/InputAdornment";
import { useRouter } from "next/navigation";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  fetchBeneficiaries,
  formatBeneficiaryAmount,
  type Beneficiary,
} from "@/app/lib/beneficiaries";
import { adminPageSx } from "@/app/admin/theme/adminTheme";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";

/** رنگ اختصاصی بستانکاران (پرداخت / بدهی ما) */
const CREDITOR_COLOR = "var(--admin-error, #ef4444)";

const formatNumber = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default function BeneficiariesPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [onlyWithDocs, setOnlyWithDocs] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchBeneficiaries(query, onlyWithDocs);
      setRows(list);
    } catch {
      toast.error("خطا در دریافت بستانکاران");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [query, onlyWithDocs]);

  useEffect(() => {
    void load();
  }, [load]);

  const meta = useMemo(() => {
    const unpaid = rows.reduce((sum, row) => sum + Number(row.unpaid_total || 0), 0);
    const purchased = rows.reduce((sum, row) => sum + Number(row.purchased_total || 0), 0);
    const withDebt = rows.filter((row) => Number(row.unpaid_total || 0) > 0).length;
    return {
      total_creditors: rows.length,
      with_debt: withDebt,
      unpaid_total: unpaid,
      purchased_total: purchased,
    };
  }, [rows]);

  return (
    <Box sx={{ ...adminPageSx, p: 2, pb: 12 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
        <GroupsIcon sx={{ color: CREDITOR_COLOR, fontSize: 30 }} />
        <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: "20px", flex: 1 }}>
          بستانکاران
        </Typography>
        <AdminReportPrintButton
          disabled={loading || rows.length === 0}
          onClick={() => {
            printAdminReport({
              title: "بستانکاران",
              subtitle: "مبالغ به تومان",
              summary: [
                { label: "تعداد", value: formatAdminPrintNumber(meta.total_creditors) },
                { label: "جمع بدهی", value: formatAdminPrintNumber(meta.unpaid_total) },
              ],
              columns: ["نام", "شماره", "خرید", "پرداخت‌شده", "بدهی"],
              rows: rows.map((row) => [
                row.name || "—",
                row.phone || "—",
                formatAdminPrintNumber(row.purchased_total || 0),
                formatAdminPrintNumber(row.paid_total || 0),
                formatAdminPrintNumber(row.unpaid_total || 0),
              ]),
            });
          }}
        />
      </Box>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: "تعداد بستانکار", value: meta.total_creditors },
          { label: "دارای بدهی", value: meta.with_debt },
          { label: "جمع بدهی", value: meta.unpaid_total, suffix: "تومان" },
        ].map((stat) => (
          <Grid item xs={12} sm={4} key={stat.label}>
            <Card sx={{ borderRadius: "12px", border: "1px solid var(--admin-border)", bgcolor: "var(--admin-surface)" }}>
              <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: "12px" }}>{stat.label}</Typography>
                <Typography sx={{ color: CREDITOR_COLOR, fontWeight: 700, fontSize: "18px" }}>
                  {formatNumber(stat.value)}
                  {stat.suffix ? ` ${stat.suffix}` : ""}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap", mb: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجو با نام یا شماره"
          sx={{
            flex: 1,
            minWidth: { xs: "100%", sm: 260 },
            "& .MuiOutlinedInput-root": {
              color: "var(--admin-text)",
              bgcolor: "var(--admin-surface)",
              borderRadius: "10px",
              "& fieldset": { borderColor: "var(--admin-border)" },
              "&:hover fieldset": { borderColor: CREDITOR_COLOR },
              "&.Mui-focused fieldset": { borderColor: CREDITOR_COLOR },
            },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "var(--admin-text-muted)", fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
        />
        <FormControlLabel
          sx={{ m: 0, whiteSpace: "nowrap" }}
          control={
            <Switch
              checked={onlyWithDocs}
              onChange={(e) => setOnlyWithDocs(e.target.checked)}
              sx={{
                "& .MuiSwitch-switchBase.Mui-checked": { color: CREDITOR_COLOR },
                "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                  backgroundColor: CREDITOR_COLOR,
                },
              }}
            />
          }
          label={
            <Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>
              فقط دارای فاکتور/هزینه
            </Typography>
          }
        />
      </Box>

      {loading ? (
        <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
          <CircularProgress sx={{ color: CREDITOR_COLOR }} />
        </Box>
      ) : rows.length === 0 ? (
        <Typography sx={{ color: "var(--admin-text-muted)", textAlign: "center", py: 4 }}>
          {query ? "بستانکاری با این نام یا شماره پیدا نشد" : "بستانکاری ثبت نشده است"}
        </Typography>
      ) : (
        <TableContainer
          component={Paper}
          sx={{
            borderRadius: "12px",
            border: "1px solid var(--admin-border)",
            bgcolor: "var(--admin-surface)",
            mb: 2,
          }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="center">نام بستانکار</TableCell>
                <TableCell align="center">شماره تلفن</TableCell>
                <TableCell align="center">کل خرید</TableCell>
                <TableCell align="center">پرداخت‌شده</TableCell>
                <TableCell align="center">مبلغ بدهی</TableCell>
                <TableCell align="center">عملیات</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell align="center" sx={{ fontWeight: 600, color: "var(--admin-text)" }}>
                    {String(row.name || "").trim() || "—"}
                  </TableCell>
                  <TableCell align="center" sx={{ direction: "ltr", color: "var(--admin-text)" }}>
                    {row.phone || "—"}
                  </TableCell>
                  <TableCell align="center">{formatBeneficiaryAmount(row.purchased_total)} تومان</TableCell>
                  <TableCell align="center">{formatBeneficiaryAmount(row.paid_total)} تومان</TableCell>
                  <TableCell align="center" sx={{ color: CREDITOR_COLOR, fontWeight: 700 }}>
                    {formatBeneficiaryAmount(row.unpaid_total)} تومان
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => router.push(`/admin/beneficiaries/${row.id}`)}
                      sx={{
                        borderColor: CREDITOR_COLOR,
                        color: CREDITOR_COLOR,
                        "&:hover": {
                          borderColor: CREDITOR_COLOR,
                          bgcolor: "color-mix(in srgb, #ef4444 10%, transparent)",
                        },
                      }}
                    >
                      جزئیات
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ToastContainer position="bottom-right" rtl autoClose={3000} style={{ marginBottom: "76px" }} />
    </Box>
  );
}
