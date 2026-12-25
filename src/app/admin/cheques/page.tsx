"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Radio,
  RadioGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import AddIcon from "@mui/icons-material/Add";
import FilterListIcon from "@mui/icons-material/FilterList";
import DeleteIcon from "@mui/icons-material/Delete";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import EditIcon from "@mui/icons-material/Edit";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import UndoIcon from "@mui/icons-material/Undo";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import BottomSheetModal from "@/app/coponent/BottomSheetModal";
import ShopAccountSelect from "@/app/admin/ShopAccountSelect";
import ChequeFormSheet, {
  CHEQUE_DATE_PICKER_Z,
  chequeDatePickerBoxSx,
  chequeFormFieldSx,
} from "./ChequeFormSheet";
import ChequeTransferDialog from "./ChequeTransferDialog";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";
import {
  CHEQUE_STATUS_OPTIONS,
  CHEQUE_TYPE_OPTIONS,
  TIME_FILTER_OPTIONS,
  buildChequesUrl,
  chequeStatusLabel,
  chequeTypeLabel,
  dateObjectToPayload,
  extractChequeList,
  formatNumber,
  isChequeCleared,
  isChequePending,
  isChequeTransferred,
  parseAmount,
  todayJalaliDateObject,
  type Cheque,
  type ChequeType,
} from "@/app/lib/cheques";

const StyledTableCell = styled(TableCell)({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: 600,
    fontSize: 12,
    padding: "8px 10px",
    whiteSpace: "nowrap",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "7px 10px",
    whiteSpace: "nowrap",
  },
});

const StyledTableRow = styled(TableRow)({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": { backgroundColor: "var(--admin-surface-alt)" },
  "&:hover": { backgroundColor: "var(--admin-menu-hover)" },
  "&:last-child td, &:last-child th": { border: 0 },
});

function ChequeActionButton({
  title,
  onClick,
  color,
  bgcolor,
  hover,
  children,
}: {
  title: string;
  onClick: () => void;
  color: string;
  bgcolor: string;
  hover: string;
  children: ReactNode;
}) {
  return (
    <IconButton
      size="small"
      title={title}
      aria-label={title}
      onClick={onClick}
      sx={{ color, bgcolor, "&:hover": { bgcolor: hover } }}
    >
      {children}
    </IconButton>
  );
}

export default function ChequesPage() {
  const [loading, setLoading] = useState(true);
  const [cheques, setCheques] = useState<Cheque[]>([]);
  const [typeFilter, setTypeFilter] = useState<ChequeType | "all">("all");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [timeFilter, setTimeFilter] = useState("all");
  const [chequeNumberFilter, setChequeNumberFilter] = useState("");
  const [upcoming, setUpcoming] = useState(false);
  const [upcomingDays, setUpcomingDays] = useState(7);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cheque | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Cheque | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [clearTarget, setClearTarget] = useState<Cheque | null>(null);
  const [clearDate, setClearDate] = useState<DateObject | null>(todayJalaliDateObject());
  const [clearAccountId, setClearAccountId] = useState<number | "">("");
  const [clearing, setClearing] = useState(false);

  const [unclearTarget, setUnclearTarget] = useState<Cheque | null>(null);
  const [unclearing, setUnclearing] = useState(false);

  const [transferTarget, setTransferTarget] = useState<Cheque | null>(null);
  const [untransferTarget, setUntransferTarget] = useState<Cheque | null>(null);
  const [untransferring, setUntransferring] = useState(false);

  const hasFilters = useMemo(() => {
    return (
      typeFilter !== "all" ||
      statusFilter !== "pending" ||
      timeFilter !== "all" ||
      chequeNumberFilter.trim() !== "" ||
      upcoming
    );
  }, [typeFilter, statusFilter, timeFilter, chequeNumberFilter, upcoming]);

  const loadCheques = useCallback(async () => {
    const token = tokenCode();
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const url = buildChequesUrl({
        type: typeFilter,
        status: statusFilter,
        filter: timeFilter,
        chequeNumber: chequeNumberFilter,
        upcoming,
        upcomingDays,
      });
      const res = await FetchWithJwtClient("GET", url, token);
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت لیست چک‌ها"));
        setCheques([]);
        return;
      }
      setCheques(extractChequeList(res));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, timeFilter, chequeNumberFilter, upcoming, upcomingDays]);

  useEffect(() => {
    loadCheques();
  }, [loadCheques]);

  const handleClearFilters = () => {
    setTypeFilter("all");
    setStatusFilter("pending");
    setTimeFilter("all");
    setChequeNumberFilter("");
    setUpcoming(false);
    setUpcomingDays(7);
    setFilterSheetOpen(false);
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (cheque: Cheque) => {
    setEditing(cheque);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      const res = await FetchWithJwtClient("DELETE", `/api/cheques/${deleteTarget.id}`, tokenCode());
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در حذف چک"));
        return;
      }
      toast.success("چک حذف شد");
      setDeleteTarget(null);
      await loadCheques();
    } finally {
      setDeleting(false);
    }
  };

  const openClear = (cheque: Cheque) => {
    setClearTarget(cheque);
    setClearDate(todayJalaliDateObject());
    const existing = Number(cheque.shop_account_id);
    setClearAccountId(Number.isFinite(existing) && existing > 0 ? existing : "");
  };

  const confirmClear = async () => {
    if (!clearTarget?.id) return;
    if (clearAccountId === "" || !clearAccountId) {
      toast.error("حساب مقصد/برداشت را انتخاب کنید");
      return;
    }
    setClearing(true);
    try {
      const body: Record<string, unknown> = {
        shop_account_id: clearAccountId,
      };
      const payload = dateObjectToPayload(clearDate);
      if (payload) body.clear_date = payload;

      const res = await FetchWithJwtClient(
        "POST",
        `/api/cheques/${clearTarget.id}/clear`,
        body,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در وصول چک"));
        return;
      }
      toast.success(
        typeof res?.message === "string"
          ? res.message
          : clearTarget.type === "received"
            ? "چک وصول شد و به حساب مقصد واریز شد"
            : "چک وصول شد و از حساب کسر شد",
      );
      setClearTarget(null);
      setClearAccountId("");
      await loadCheques();
    } finally {
      setClearing(false);
    }
  };

  const confirmUnclear = async () => {
    if (!unclearTarget?.id) return;
    setUnclearing(true);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/cheques/${unclearTarget.id}/unclear`,
        {},
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در برگشت وصول"));
        return;
      }
      toast.success(
        unclearTarget.type === "received"
          ? "وصول برگشت خورد و درآمد مربوط حذف شد"
          : "وصول برگشت خورد و هزینه مربوط حذف شد",
      );
      setUnclearTarget(null);
      await loadCheques();
    } finally {
      setUnclearing(false);
    }
  };

  const confirmUntransfer = async () => {
    if (!untransferTarget?.id) return;
    setUntransferring(true);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/cheques/${untransferTarget.id}/untransfer`,
        {},
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در برگشت ظهرنویسی"));
        return;
      }
      toast.success(
        typeof res?.message === "string"
          ? res.message
          : "ظهرنویسی برگشت خورد و بدهی سند دوباره باز شد",
      );
      setUntransferTarget(null);
      await loadCheques();
    } finally {
      setUntransferring(false);
    }
  };

  const totalAmount = useMemo(
    () => cheques.reduce((sum, c) => sum + parseAmount(c.amount), 0),
    [cheques],
  );

  return (
    <Box sx={{ ...adminPageSx, p: 2, pb: 12 }}>
      <ToastContainer position="top-center" rtl autoClose={3000} />

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <ReceiptLongIcon sx={{ color: "var(--admin-accent)", fontSize: 30 }} />
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 20 }}>
            چک
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
        <AdminReportPrintButton
          disabled={loading || cheques.length === 0}
          onClick={() => {
            printAdminReport({
              title: "لیست چک‌ها",
              subtitle: `${cheques.length.toLocaleString("fa-IR")} مورد · مبالغ به تومان`,
              summary: [{ label: "جمع مبلغ", value: formatAdminPrintNumber(Math.round(totalAmount)) }],
              columns: ["شماره", "نوع", "بانک", "طرف", "مبلغ", "سررسید", "وضعیت"],
              rows: cheques.map((cheque) => [
                cheque.cheque_number || "—",
                chequeTypeLabel(cheque.type),
                cheque.bank_name || "—",
                cheque.payee || "—",
                formatAdminPrintNumber(Math.round(parseAmount(cheque.amount))),
                cheque.due_date_jalali || "—",
                chequeStatusLabel(cheque.status),
              ]),
              landscape: true,
            });
          }}
        />
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreate}
          sx={{
            ...adminButtonStartIconSx,
            bgcolor: "var(--admin-accent)",
            color: "var(--admin-on-accent)",
            borderRadius: "12px",
            "&:hover": { bgcolor: "var(--admin-accent-hover)" },
          }}
        >
          ثبت چک
        </Button>
        </Box>
      </Box>

      <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2, flexWrap: "wrap" }}>
        <TextField
          size="small"
          placeholder="جستجوی شماره چک"
          value={chequeNumberFilter}
          onChange={(e) => setChequeNumberFilter(e.target.value)}
          sx={{ ...chequeFormFieldSx, flex: 1, minWidth: 160 }}
        />
        {hasFilters ? (
          <IconButton
            onClick={handleClearFilters}
            sx={{ color: "var(--admin-error)", bgcolor: "rgba(255,68,68,0.1)" }}
            size="small"
          >
            <DeleteIcon />
          </IconButton>
        ) : null}
        <IconButton
          onClick={() => setFilterSheetOpen(true)}
          sx={{
            color: hasFilters ? "var(--admin-accent)" : "var(--admin-text)",
            bgcolor: hasFilters ? "rgba(120, 181, 104, 0.2)" : "var(--admin-icon-bg)",
            border: "1px solid var(--admin-border)",
            borderRadius: "12px",
          }}
          size="small"
        >
          <FilterListIcon />
        </IconButton>
      </Box>

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
          px: 1,
        }}
      >
        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
          {upcoming ? `سررسید تا ${upcomingDays} روز آینده` : "لیست چک‌ها"}
          {" — "}
          {cheques.length.toLocaleString("fa-IR")} مورد
        </Typography>
        <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 14 }}>
          جمع: {formatNumber(totalAmount)} تومان
        </Typography>
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : cheques.length === 0 ? (
        <Box
          sx={{
            textAlign: "center",
            py: 6,
            color: "var(--admin-text-muted)",
            border: "1px dashed var(--admin-border)",
            borderRadius: "12px",
          }}
        >
          چکی یافت نشد
        </Box>
      ) : (
        <TableContainer
          component={Paper}
          sx={{
            backgroundColor: "var(--admin-surface)",
            borderRadius: "10px",
            border: "1px solid var(--admin-border)",
            boxShadow: "none",
            overflowX: "auto",
          }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <StyledTableCell align="right">شماره</StyledTableCell>
                <StyledTableCell align="right">نوع</StyledTableCell>
                <StyledTableCell align="right">بانک</StyledTableCell>
                <StyledTableCell align="right">طرف</StyledTableCell>
                <StyledTableCell align="right">مبلغ</StyledTableCell>
                <StyledTableCell align="right">وضعیت</StyledTableCell>
                <StyledTableCell align="right">سررسید</StyledTableCell>
                <StyledTableCell align="right">عملیات</StyledTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {cheques.map((cheque) => {
                const pending = isChequePending(cheque);
                const cleared = isChequeCleared(cheque);
                const transferred = isChequeTransferred(cheque);
                const isIssued = cheque.type === "issued";
                const isReceived = cheque.type === "received";
                return (
                  <StyledTableRow key={cheque.id}>
                    <StyledTableCell align="right">
                      <Typography sx={{ fontWeight: 700, color: "var(--admin-text)", fontSize: 12 }}>
                        {cheque.cheque_number || "—"}
                      </Typography>
                      {cheque.title ? (
                        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11 }}>{cheque.title}</Typography>
                      ) : null}
                    </StyledTableCell>
                    <StyledTableCell align="right">
                      <Chip
                        size="small"
                        label={chequeTypeLabel(cheque.type)}
                        sx={{
                          height: 20,
                          fontSize: 11,
                          bgcolor: isIssued ? "rgba(33, 150, 243, 0.2)" : "rgba(120, 181, 104, 0.2)",
                          color: "var(--admin-text)",
                        }}
                      />
                    </StyledTableCell>
                    <StyledTableCell align="right">{cheque.bank_name || "—"}</StyledTableCell>
                    <StyledTableCell align="right" sx={{ whiteSpace: "normal" }}>
                      {cheque.payee || "—"}
                    </StyledTableCell>
                    <StyledTableCell align="right">
                      <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 12 }}>
                        {formatNumber(parseAmount(cheque.amount))}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="right">
                      <Chip
                        size="small"
                        label={chequeStatusLabel(cheque.status)}
                        sx={{
                          height: 20,
                          fontSize: 11,
                          bgcolor: cleared
                            ? "rgba(5, 150, 105, 0.25)"
                            : transferred
                              ? "rgba(33, 150, 243, 0.25)"
                              : "rgba(255, 152, 0, 0.25)",
                          color: "var(--admin-text)",
                        }}
                      />
                    </StyledTableCell>
                    <StyledTableCell align="right">{cheque.due_date_jalali || cheque.due_date || "—"}</StyledTableCell>
                    <StyledTableCell align="right">
                      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 0.4 }}>
                        {pending ? (
                          <ChequeActionButton
                            title="وصول"
                            onClick={() => openClear(cheque)}
                            color="var(--admin-accent)"
                            bgcolor="rgba(120, 181, 104, 0.15)"
                            hover="rgba(120, 181, 104, 0.3)"
                          >
                            <DoneAllIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                        {pending && isReceived ? (
                          <ChequeActionButton
                            title="ظهرنویسی"
                            onClick={() => setTransferTarget(cheque)}
                            color="#3d78c4"
                            bgcolor="rgba(70, 130, 210, 0.15)"
                            hover="rgba(70, 130, 210, 0.3)"
                          >
                            <SwapHorizIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                        {pending ? (
                          <ChequeActionButton
                            title="ویرایش"
                            onClick={() => openEdit(cheque)}
                            color="var(--admin-text)"
                            bgcolor="var(--admin-icon-bg)"
                            hover="var(--admin-icon-bg-hover)"
                          >
                            <EditIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                        {cleared ? (
                          <ChequeActionButton
                            title="برگشت وصول"
                            onClick={() => setUnclearTarget(cheque)}
                            color="var(--admin-warning)"
                            bgcolor="rgba(255, 152, 0, 0.15)"
                            hover="rgba(255, 152, 0, 0.3)"
                          >
                            <UndoIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                        {transferred ? (
                          <ChequeActionButton
                            title="برگشت ظهرنویسی"
                            onClick={() => setUntransferTarget(cheque)}
                            color="var(--admin-warning)"
                            bgcolor="rgba(255, 152, 0, 0.15)"
                            hover="rgba(255, 152, 0, 0.3)"
                          >
                            <UndoIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                        {!cleared && !transferred ? (
                          <ChequeActionButton
                            title="حذف"
                            onClick={() => setDeleteTarget(cheque)}
                            color="var(--admin-error)"
                            bgcolor="rgba(255, 68, 68, 0.15)"
                            hover="rgba(255, 68, 68, 0.3)"
                          >
                            <DeleteIcon sx={{ fontSize: 16 }} />
                          </ChequeActionButton>
                        ) : null}
                      </Box>
                    </StyledTableCell>
                  </StyledTableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <BottomSheetModal open={filterSheetOpen} onClose={() => setFilterSheetOpen(false)}>
        <Box sx={{ p: 2, direction: "rtl", color: "var(--admin-text)" }}>
          <Typography sx={{ color: "var(--admin-text)", mb: 1, fontSize: 14, fontWeight: 600 }}>نوع چک</Typography>
          <RadioGroup
            row
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ChequeType | "all")}
            sx={{ mb: 2, justifyContent: "space-around" }}
          >
            <FormControlLabel
              value="all"
              control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
              label="همه"
              sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
            />
            {CHEQUE_TYPE_OPTIONS.map((o) => (
              <FormControlLabel
                key={o.value}
                value={o.value}
                control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
                label={o.label}
                sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
              />
            ))}
          </RadioGroup>

          <Typography sx={{ color: "var(--admin-text)", mb: 1, fontSize: 14, fontWeight: 600 }}>وضعیت</Typography>
          <RadioGroup
            row
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setUpcoming(false);
            }}
            sx={{ mb: 2, justifyContent: "space-around" }}
          >
            {CHEQUE_STATUS_OPTIONS.map((o) => (
              <FormControlLabel
                key={o.value}
                value={o.value}
                control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
                label={o.label}
                sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
              />
            ))}
          </RadioGroup>

          <Typography sx={{ color: "var(--admin-text)", mb: 1, fontSize: 14, fontWeight: 600 }}>بازه زمانی</Typography>
          <RadioGroup
            row
            value={timeFilter}
            onChange={(e) => {
              setTimeFilter(e.target.value);
              setUpcoming(false);
            }}
            sx={{ mb: 2, justifyContent: "space-around", flexWrap: "wrap" }}
          >
            {TIME_FILTER_OPTIONS.map((o) => (
              <FormControlLabel
                key={o.value}
                value={o.value}
                control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
                label={o.label}
                sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
              />
            ))}
          </RadioGroup>

          <Typography sx={{ color: "var(--admin-text)", mb: 1, fontSize: 14, fontWeight: 600 }}>
            چک‌های در انتظار (سررسید نزدیک)
          </Typography>
          <RadioGroup
            row
            value={upcoming ? "upcoming" : "list"}
            onChange={(e) => setUpcoming(e.target.value === "upcoming")}
            sx={{ mb: 1, justifyContent: "space-around" }}
          >
            <FormControlLabel
              value="list"
              control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
              label="لیست عادی"
              sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
            />
            <FormControlLabel
              value="upcoming"
              control={<Radio sx={{ color: "var(--admin-text-muted)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
              label="سررسید نزدیک"
              sx={{ color: "var(--admin-text)", "& .MuiFormControlLabel-label": { color: "var(--admin-text)" } }}
            />
          </RadioGroup>

          {upcoming ? (
            <TextField
              fullWidth
              type="number"
              label="تعداد روز آینده"
              value={upcomingDays}
              onChange={(e) => setUpcomingDays(Math.max(1, Number(e.target.value) || 7))}
              sx={{ ...chequeFormFieldSx, mb: 2, mt: 1 }}
            />
          ) : null}

          {hasFilters ? (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 1 }}>
              <Button
                variant="outlined"
                startIcon={<DeleteIcon />}
                onClick={handleClearFilters}
                sx={{
                  ...adminButtonStartIconSx,
                  color: "var(--admin-error)",
                  borderColor: "var(--admin-error)",
                }}
              >
                حذف فیلترها
              </Button>
            </Box>
          ) : null}
        </Box>
      </BottomSheetModal>

      <ChequeFormSheet
        open={formOpen}
        onClose={closeForm}
        editing={editing}
        onSaved={async () => {
          closeForm();
          await loadCheques();
        }}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        PaperProps={{
          sx: {
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            direction: "rtl",
            minWidth: { xs: "90%", sm: 360 },
          },
        }}
      >
        <DialogTitle sx={{ color: "var(--admin-text)", textAlign: "center" }}>حذف چک</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "var(--admin-text-muted)", textAlign: "center" }}>
            آیا از حذف چک شماره {deleteTarget?.cheque_number} مطمئن هستید؟
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", gap: 1, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting} sx={{ color: "var(--admin-text)" }}>
            انصراف
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmDelete}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            حذف
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(clearTarget)}
        onClose={() => !clearing && setClearTarget(null)}
        PaperProps={{
          sx: {
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            direction: "rtl",
            minWidth: { xs: "90%", sm: 400 },
          },
        }}
      >
        <DialogTitle sx={{ color: "var(--admin-text)", textAlign: "center" }}>وصول چک</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "var(--admin-text-muted)", textAlign: "center", mb: 2 }}>
            چک شماره {clearTarget?.cheque_number} به مبلغ{" "}
            {formatNumber(parseAmount(clearTarget?.amount))} تومان وصول شود؟
            {clearTarget?.type === "received"
              ? " مبلغ همان لحظه به حساب مقصد واریز می‌شود."
              : " مبلغ از حساب انتخاب‌شده کسر می‌شود."}
          </DialogContentText>
          <Box sx={{ mb: 2 }}>
            <ShopAccountSelect
              value={clearAccountId}
              onChange={setClearAccountId}
              required
              label={clearTarget?.type === "received" ? "حساب مقصد" : "حساب برداشت"}
              helperText={
                clearTarget?.type === "received"
                  ? "بانک یا تنخواه: مستقیم شارژ می‌شود · صندوق نقد: در صندوق می‌ماند"
                  : "حساب بانکی، تنخواه یا صندوق"
              }
            />
          </Box>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 0.5 }}>
            تاریخ وصول (اختیاری — پیش‌فرض امروز)
          </Typography>
          <Box sx={chequeDatePickerBoxSx}>
            <DatePicker
              value={clearDate}
              onChange={(d) => setClearDate(d && !Array.isArray(d) ? (d as DateObject) : null)}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-center"
              zIndex={CHEQUE_DATE_PICKER_Z}
              portal
              placeholder="تاریخ وصول"
              className="rmdp-mobile"
              containerStyle={{ width: "100%" }}
              style={{ width: "100%", height: 48, borderRadius: 12 }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", gap: 1, pb: 2 }}>
          <Button onClick={() => setClearTarget(null)} disabled={clearing} sx={{ color: "var(--admin-text)" }}>
            انصراف
          </Button>
          <Button
            variant="contained"
            onClick={confirmClear}
            disabled={clearing || clearAccountId === ""}
            sx={{
              bgcolor: "var(--admin-accent)",
              "&:hover": { bgcolor: "var(--admin-accent-hover)" },
            }}
            startIcon={clearing ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            تایید وصول
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(unclearTarget)}
        onClose={() => !unclearing && setUnclearTarget(null)}
        PaperProps={{
          sx: {
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            direction: "rtl",
            minWidth: { xs: "90%", sm: 400 },
          },
        }}
      >
        <DialogTitle sx={{ color: "var(--admin-text)", textAlign: "center" }}>
          برگشت وصول
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "var(--admin-text-muted)", textAlign: "center" }}>
            وصول چک شماره {unclearTarget?.cheque_number} به مبلغ{" "}
            {formatNumber(parseAmount(unclearTarget?.amount))} تومان برگشت داده شود؟
            {" "}وضعیت دوباره «در انتظار» می‌شود
            {unclearTarget?.type === "received"
              ? " و درآمد مربوط حذف می‌گردد."
              : " و هزینه مربوط حذف می‌گردد."}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", gap: 1, pb: 2 }}>
          <Button
            onClick={() => setUnclearTarget(null)}
            disabled={unclearing}
            sx={{ color: "var(--admin-text)" }}
          >
            انصراف
          </Button>
          <Button
            variant="contained"
            onClick={confirmUnclear}
            disabled={unclearing}
            sx={{
              bgcolor: "var(--admin-warning)",
              color: "var(--admin-on-accent)",
              "&:hover": { bgcolor: "var(--admin-warning-hover)" },
            }}
            startIcon={unclearing ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            تایید برگشت
          </Button>
        </DialogActions>
      </Dialog>

      <ChequeTransferDialog
        open={Boolean(transferTarget)}
        cheque={transferTarget}
        onClose={() => setTransferTarget(null)}
        onSuccess={() => void loadCheques()}
      />

      <Dialog
        open={Boolean(untransferTarget)}
        onClose={() => !untransferring && setUntransferTarget(null)}
        PaperProps={{
          sx: {
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            direction: "rtl",
            minWidth: { xs: "90%", sm: 400 },
          },
        }}
      >
        <DialogTitle sx={{ color: "var(--admin-text)", textAlign: "center" }}>
          برگشت ظهرنویسی
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "var(--admin-text-muted)", textAlign: "center" }}>
            ظهرنویسی چک شماره {untransferTarget?.cheque_number} به مبلغ{" "}
            {formatNumber(parseAmount(untransferTarget?.amount))} تومان برگشت داده شود؟ بدهی سند دوباره
            باز می‌شود و چک به «در انتظار وصول» برمی‌گردد. صندوق تغییری نمی‌کند.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", gap: 1, pb: 2 }}>
          <Button
            onClick={() => setUntransferTarget(null)}
            disabled={untransferring}
            sx={{ color: "var(--admin-text)" }}
          >
            انصراف
          </Button>
          <Button
            variant="contained"
            onClick={() => void confirmUntransfer()}
            disabled={untransferring}
            sx={{
              bgcolor: "var(--admin-warning)",
              color: "var(--admin-on-accent)",
              "&:hover": { bgcolor: "var(--admin-warning-hover)" },
            }}
            startIcon={untransferring ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            تایید برگشت
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
