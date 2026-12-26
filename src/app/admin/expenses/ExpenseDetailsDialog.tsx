"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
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
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PaymentsIcon from "@mui/icons-material/Payments";
import { toast } from "react-toastify";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import {
  formatAmountInput,
  formatAmountNumber,
  parseAmountInput,
} from "@/app/lib/amountInput";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";
import { beneficiaryFromRecord, beneficiaryPayload, formatBeneficiaryLabel } from "@/app/lib/beneficiaries";
import DocumentPaymentFields from "@/app/admin/DocumentPaymentFields";
import InvoicePayableChangeFields, {
  buildPayableDeltaPayload,
  invoicePayableAmount,
  payableChange,
} from "@/app/admin/invoices/InvoicePayableChangeFields";
import {
  buildDocumentPaymentPayload,
  documentCreditRemaining,
  emptyDocumentPaymentForm,
  formFromDocumentPayment,
  type DocumentPaymentFields as DocumentPaymentInfo,
  type DocumentPaymentFormState,
} from "@/app/lib/documentPayments";
import { DocumentPaymentBreakdownView, documentNeedsSettle } from "@/app/admin/DocumentPaymentBadge";
import DocumentPaymentSettleDialog from "@/app/admin/DocumentPaymentSettleDialog";
import { fetchExpenseAccounts, type ExpenseAccountOption } from "@/app/lib/accounting";
import { readShopFeatures } from "@/app/lib/shopFeatures";

export type ExpenseItemRecord = {
  id?: number;
  title?: string | null;
  unit_price?: number | string | null;
  quantity?: number | string | null;
  total?: number | string | null;
  vat_mode?: string | null;
  vat_percent?: number | string | null;
  vat_amount?: number | string | null;
  discount_amount?: number | string | null;
  unit_type?: string | null;
  accounting_account_id?: number | null;
  accounting_account?: { id: number; code?: string; name?: string } | null;
};

export type ExpenseRecord = DocumentPaymentInfo & {
  id: number;
  number?: number | string | null;
  amount: number | string;
  title: string;
  description?: string | null;
  date?: string;
  user_name?: string;
  type?: string;
  shop_account_id?: number | null;
  shop_account?: { id: number; name?: string } | null;
  beneficiary_id?: number | null;
  beneficiary?: { id?: number | null; name?: string | null; phone?: string | null } | null;
  accounting_account_id?: number | null;
  accounting_account?: { id: number; code?: string; name?: string } | null;
  items?: ExpenseItemRecord[] | null;
  has_items?: boolean;
  amount_source?: "items" | "manual" | string;
  vat_mode?: string | null;
  vat_percent?: number | string | null;
  vat_amount?: number | string | null;
  discount_amount?: number | string | null;
  payable_amount?: number | string | null;
  credit_source?: string | null;
};

type VatMode = "none" | "percent" | "amount";

type DraftItem = {
  key: string;
  title: string;
  unitPrice: string;
  quantity: string;
  totalAmount: string;
  vatMode: VatMode;
  vatInput: string;
  discount: string;
  accountId: number | null;
};

export type ExpenseCreateDraft = {
  title: string;
  description?: string;
  date?: string;
  beneficiary_id?: number | "";
  beneficiary_label?: string;
};

type Props = {
  open: boolean;
  expense: ExpenseRecord | null;
  createDraft?: ExpenseCreateDraft | null;
  onClose: () => void;
  onSaved: () => void;
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    color: "var(--admin-text)",
    backgroundColor: "var(--admin-surface)",
    minHeight: 30,
    fontSize: 12,
    borderRadius: "8px",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputBase-input": { py: "5px", px: 1, fontSize: 12 },
} as const;

const StyledTableCell = styled(TableCell)({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: 800,
    fontSize: 12,
    padding: "9px 8px",
    whiteSpace: "nowrap",
    textAlign: "center",
    borderBottom: "1px solid var(--admin-border)",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "6px 8px",
    textAlign: "center",
    borderBottom: "1px solid var(--admin-border)",
    verticalAlign: "middle",
  },
});

const StyledTableRow = styled(TableRow)({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": { backgroundColor: "var(--admin-surface-alt)" },
  "&:last-child td, &:last-child th": { borderBottom: 0 },
});

function newDraftKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyDraft(accountId: number | null = null): DraftItem {
  return {
    key: newDraftKey(),
    title: "",
    unitPrice: "",
    quantity: "",
    totalAmount: "",
    vatMode: "none",
    vatInput: "",
    discount: "",
    accountId,
  };
}

function parseQuantityInput(value: string): number {
  const cleaned = String(value ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  return parseAmountInput(String(value ?? ""));
}

function asVatMode(value: unknown): VatMode {
  const mode = String(value || "none").toLowerCase();
  if (mode === "percent" || mode === "amount") return mode;
  return "none";
}

function lineBaseOf(row: DraftItem): number {
  return parseAmountInput(row.unitPrice) * parseQuantityInput(row.quantity);
}

function lineVatOf(row: DraftItem): number {
  const qty = parseQuantityInput(row.quantity);
  if (qty <= 0) return 0;
  if (row.vatMode === "percent") {
    return Math.round((lineBaseOf(row) * parseAmountInput(row.vatInput)) / 100);
  }
  if (row.vatMode === "amount") {
    return Math.max(0, Math.round(parseAmountInput(row.vatInput) * qty));
  }
  return 0;
}

function lineDiscountOf(row: DraftItem): number {
  return Math.min(Math.max(0, Math.round(parseAmountInput(row.discount))), lineBaseOf(row) + lineVatOf(row));
}

export function expenseShopNumber(expense?: { number?: number | string | null; id?: number | null } | null): number | null {
  const shopNumber = Number(expense?.number);
  if (Number.isFinite(shopNumber) && shopNumber > 0) return shopNumber;
  const id = Number(expense?.id);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function expenseUsesItemAmount(expense?: ExpenseRecord | null): boolean {
  if (!expense) return false;
  if (expense.amount_source === "items" || expense.has_items === true) return true;
  if (expense.amount_source === "manual" || expense.has_items === false) return false;
  return Array.isArray(expense.items) && expense.items.length > 0;
}

function draftsFromExpense(expense: ExpenseRecord): DraftItem[] {
  const items = Array.isArray(expense.items) ? expense.items : [];
  return items.map((item) => {
    const unitPrice = toNumber(item.unit_price);
    const quantity = toNumber(item.quantity);
    const vatMode = asVatMode(item.vat_mode);
    return {
      key: String(item.id ?? newDraftKey()),
      title: String(item.title ?? ""),
      unitPrice: unitPrice > 0 ? formatAmountNumber(unitPrice) : "",
      quantity: quantity > 0 ? String(quantity) : "",
      totalAmount: "",
      vatMode,
      vatInput:
        vatMode === "percent"
          ? item.vat_percent != null
            ? String(item.vat_percent)
            : ""
          : vatMode === "amount" && toNumber(item.vat_amount) > 0
            ? formatAmountNumber(quantity > 0 ? toNumber(item.vat_amount) / quantity : toNumber(item.vat_amount))
            : "",
      discount: toNumber(item.discount_amount) > 0 ? formatAmountNumber(toNumber(item.discount_amount)) : "",
      accountId: item.accounting_account_id != null ? Number(item.accounting_account_id) : expense.accounting_account_id ?? null,
    };
  });
}

function HeaderMetaItem({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 10.5, color: "var(--admin-text-muted)", mb: 0.2 }}>{label}</Typography>
      <Typography
        sx={{
          fontSize: 12.5,
          fontWeight: 700,
          color: "var(--admin-text)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {value || "—"}
      </Typography>
    </Box>
  );
}

export default function ExpenseDetailsDialog({
  open,
  expense,
  createDraft = null,
  onClose,
  onSaved,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [originalHadItems, setOriginalHadItems] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState(0);
  const [record, setRecord] = useState<ExpenseRecord | null>(null);
  const [settleOpen, setSettleOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState<DocumentPaymentFormState>(emptyDocumentPaymentForm);
  const [deltaPaymentForm, setDeltaPaymentForm] = useState<DocumentPaymentFormState>(emptyDocumentPaymentForm);
  const [accounts, setAccounts] = useState<ExpenseAccountOption[]>([]);
  const titleInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const focusKeyRef = useRef<string | null>(null);
  const accountingEnabled = readShopFeatures().accounting_enabled;

  useEffect(() => {
    if (!open) return;
    void fetchExpenseAccounts()
      .then(setAccounts)
      .catch(() => setAccounts([]));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!expense) {
      if (!createDraft) return;
      setDrafts([emptyDraft(null)]);
      setOriginalHadItems(false);
      setExpenseAmount(0);
      setRecord(null);
      setPaymentForm(emptyDocumentPaymentForm());
      setDeltaPaymentForm(emptyDocumentPaymentForm());
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      let full = expense;
      const token = tokenCode();
      if (token) {
        const res = await FetchWithJwtClient("GET", `/api/expenses/${expense.id}`, token);
        if (!cancelled && res && !res.hasError) {
          full = { ...expense, ...(res.data ?? res) };
        }
      }
      if (cancelled) return;
      const loaded = draftsFromExpense(full);
      setDrafts(loaded.length > 0 ? loaded : [emptyDraft(full.accounting_account_id ?? null)]);
      setOriginalHadItems(loaded.length > 0);
      setExpenseAmount(toNumber(full.amount));
      setRecord(full);
      setPaymentForm(formFromDocumentPayment(full));
      setDeltaPaymentForm(emptyDocumentPaymentForm());
      setLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [open, expense, createDraft]);

  useEffect(() => {
    const key = focusKeyRef.current;
    if (!key) return;
    const input = titleInputRefs.current[key];
    if (input) {
      input.focus();
      focusKeyRef.current = null;
    }
  }, [drafts]);

  const itemsTotal = useMemo(() => drafts.reduce((sum, row) => sum + lineBaseOf(row), 0), [drafts]);
  const vatTotal = useMemo(() => drafts.reduce((sum, row) => sum + lineVatOf(row), 0), [drafts]);
  const discountAmount = useMemo(() => drafts.reduce((sum, row) => sum + lineDiscountOf(row), 0), [drafts]);
  const payableAmount = Math.max(0, itemsTotal + vatTotal - discountAmount);
  const followsItemAmount = !expense || expenseUsesItemAmount(record || expense);
  const previousPayable = expense ? invoicePayableAmount(record || expense) : 0;
  const comparablePayable = !expense || followsItemAmount || itemsTotal > 0 ? payableAmount : previousPayable;
  const amountDelta = expense ? payableChange(comparablePayable, previousPayable) : 0;

  const updateDraft = (key: string, patch: Partial<DraftItem>) => {
    setDrafts((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const addRow = (focus = true) => {
    const draft = emptyDraft(drafts[0]?.accountId ?? null);
    if (focus) focusKeyRef.current = draft.key;
    setDrafts((prev) => [...prev, draft]);
  };

  const handleFieldEnter = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    addRow(true);
  };

  const collectItems = () => {
    const items = drafts
      .map((row) => {
        const unitPrice = parseAmountInput(row.unitPrice);
        const quantity = parseQuantityInput(row.quantity);
        return {
          title: row.title.trim(),
          unit_price: unitPrice,
          quantity,
          vat_mode: row.vatMode,
          vat_percent: row.vatMode === "percent" ? parseAmountInput(row.vatInput) : null,
          vat_amount: lineVatOf(row),
          discount_amount: lineDiscountOf(row),
          unit_type: "piece",
          accounting_account_id: row.accountId,
        };
      })
      .filter((row) => row.title || row.unit_price > 0 || row.quantity > 0);

    for (const row of items) {
      if (!row.title || row.unit_price <= 0 || row.quantity <= 0) {
        toast.error("هر ردیف باید عنوان، فی و تعداد معتبر داشته باشد");
        return null;
      }
      if (accountingEnabled && !row.accounting_account_id) {
        toast.error(`تفصیل «${row.title}» را انتخاب کنید`);
        return null;
      }
    }
    return items;
  };

  const saveItems = async (items: NonNullable<ReturnType<typeof collectItems>>) => {
    if (!expense && !createDraft) return;
    const token = tokenCode();
    if (!token) {
      toast.error("لطفاً وارد شوید");
      return;
    }
    if (!expense && items.length === 0) {
      toast.error("حداقل یک ردیف وارد کنید");
      return;
    }

    const payment = expense
      ? amountDelta > 0
        ? buildPayableDeltaPayload(deltaPaymentForm, amountDelta)
        : amountDelta < 0
          ? { payload: {} as Record<string, unknown> }
          : buildDocumentPaymentPayload(paymentForm, comparablePayable)
      : buildDocumentPaymentPayload(paymentForm, payableAmount);
    if (payment.error || !payment.payload) {
      toast.error(payment.error || "نوع پرداخت را مشخص کنید");
      return;
    }

    try {
      setSaving(true);
      const payload: Record<string, unknown> = { ...payment.payload };
      if (items.length > 0 || originalHadItems) {
        payload.items = items;
      }
      const res = expense
        ? await FetchWithJwtClient("PUT", `/api/expenses/${expense.id}`, token, {}, { body: JSON.stringify(payload) })
        : await FetchWithJwtClient(
            "POST",
            "/api/expenses",
            token,
            {},
            {
              body: JSON.stringify({
                title: createDraft?.title,
                description: createDraft?.description || undefined,
                date: createDraft?.date,
                ...beneficiaryPayload(createDraft?.beneficiary_id),
                ...payload,
              }),
            },
          );
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در ذخیره جزئیات هزینه"));
        return;
      }
      toast.success(expense ? "جزئیات هزینه ذخیره شد" : "هزینه با جزئیات ثبت شد");
      onSaved();
      onClose();
    } catch {
      toast.error("خطا در ذخیره جزئیات هزینه");
    } finally {
      setSaving(false);
    }
  };

  const display = record || expense;
  const beneficiary = beneficiaryFromRecord(display);
  const shopAccountName =
    display?.shop_account?.name ||
    (display?.shop_account_id != null ? `حساب #${display.shop_account_id}` : "");

  return (
    <>
      <Dialog
        open={open}
        onClose={saving ? undefined : onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            backgroundColor: "var(--admin-surface)",
            borderRadius: "18px",
            border: "1px solid var(--admin-border)",
            overflow: "hidden",
          },
        }}
      >
        <Box sx={{ px: 2.25, pt: 2, pb: 1.75, borderBottom: "1px solid var(--admin-border)", bgcolor: "var(--admin-surface-alt)" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.1, minWidth: 0 }}>
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                  bgcolor: "rgba(120, 181, 104, 0.16)",
                  color: "var(--admin-accent)",
                }}
              >
                <PaymentsIcon />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: 17, color: "var(--admin-text)" }}>هزینه</Typography>
                <Typography sx={{ fontSize: 12.5, color: "var(--admin-text-muted)" }}>
                  {display?.title || createDraft?.title || "بدون عنوان"}
                </Typography>
              </Box>
            </Box>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, minmax(0, 1fr))" },
                gap: 1,
                flex: 1,
                minWidth: 0,
                px: { md: 1.5 },
              }}
            >
              <HeaderMetaItem
                label="طرف حساب / ذینفع"
                value={formatBeneficiaryLabel(beneficiary) || createDraft?.beneficiary_label || "—"}
              />
              <HeaderMetaItem label="حساب پرداخت" value={shopAccountName || "—"} />
              <HeaderMetaItem
                label="شماره هزینه"
                value={expenseShopNumber(display) ? formatAmountNumber(expenseShopNumber(display) as number) : "—"}
              />
              <HeaderMetaItem label="عنوان سند" value={display?.title || createDraft?.title || "—"} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>تاریخ</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 800, color: "var(--admin-text)" }}>
                {display?.date || createDraft?.date || "—"}
              </Typography>
            </Box>
          </Box>
          {display ? (
            <Box sx={{ mt: 1.15, pt: 1.1, borderTop: "1px solid var(--admin-border)" }}>
              <DocumentPaymentBreakdownView doc={display} />
              {documentNeedsSettle(display) ? (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setSettleOpen(true)}
                  sx={{ mt: 1, color: "var(--admin-accent)", borderColor: "var(--admin-accent-border)", fontSize: 12 }}
                >
                  تسویه نسیه
                </Button>
              ) : null}
            </Box>
          ) : null}
        </Box>

        <DialogContent sx={{ px: 2.25, py: 2 }}>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress sx={{ color: "var(--admin-accent)" }} />
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {!followsItemAmount && expense ? (
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                  این سند هزینه کلی است و مبلغ فعلی {formatAmountNumber(expenseAmount)} تومان است. با ذخیره ردیف‌ها مبلغ از مجموع جزئیات حساب می‌شود.
                </Typography>
              ) : null}
              <Box sx={{ borderRadius: 2.25, border: "1px solid var(--admin-border)", overflow: "hidden" }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    px: 1.35,
                    py: 1,
                    bgcolor: "var(--admin-surface-alt)",
                    borderBottom: "1px solid var(--admin-border)",
                  }}
                >
                  <Typography sx={{ color: "var(--admin-text)", fontWeight: 800, fontSize: 13 }}>اقلام هزینه</Typography>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                    onClick={() => addRow(true)}
                    sx={{ ...adminButtonStartIconSx, backgroundColor: "var(--admin-accent)", fontSize: 12, minHeight: 30 }}
                  >
                    افزودن ردیف
                  </Button>
                </Box>
                <TableContainer component={Paper} elevation={0} sx={{ boxShadow: "none" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <StyledTableCell>ردیف</StyledTableCell>
                        <StyledTableCell>شرح</StyledTableCell>
                        <StyledTableCell>تفصیل</StyledTableCell>
                        <StyledTableCell>فی</StyledTableCell>
                        <StyledTableCell>ارزش افزوده</StyledTableCell>
                        <StyledTableCell>تعداد</StyledTableCell>
                        <StyledTableCell>تخفیف</StyledTableCell>
                        <StyledTableCell>مبلغ کل</StyledTableCell>
                        <StyledTableCell>حذف</StyledTableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {drafts.map((row, index) => {
                        const selected = accounts.find((item) => Number(item.id) === Number(row.accountId)) || null;
                        return (
                          <StyledTableRow key={row.key}>
                            <StyledTableCell sx={{ width: 48, fontWeight: 700 }}>{formatAmountNumber(index + 1)}</StyledTableCell>
                            <StyledTableCell sx={{ minWidth: 150 }}>
                              <TextField
                                size="small"
                                placeholder="شرح"
                                value={row.title}
                                onChange={(e) => updateDraft(row.key, { title: e.target.value })}
                                onKeyDown={handleFieldEnter}
                                inputRef={(el) => {
                                  titleInputRefs.current[row.key] = el;
                                }}
                                fullWidth
                                sx={fieldSx}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ minWidth: 190 }}>
                              <Autocomplete
                                size="small"
                                openOnFocus
                                autoHighlight
                                options={accounts}
                                value={selected}
                                onChange={(_e, option) => updateDraft(row.key, { accountId: option?.id ?? null })}
                                getOptionLabel={(option) => (option.code ? `${option.code} — ${option.name}` : option.name)}
                                isOptionEqualToValue={(option, value) => Number(option.id) === Number(value.id)}
                                slotProps={{
                                  popper: {
                                    placement: "bottom-start",
                                    modifiers: [
                                      { name: "flip", enabled: true },
                                      { name: "preventOverflow", enabled: true, options: { padding: 8, altAxis: true } },
                                      { name: "offset", options: { offset: [0, 4] } },
                                    ],
                                    sx: { zIndex: 1700, direction: "rtl", maxWidth: "calc(100vw - 24px)" },
                                  },
                                  paper: {
                                    elevation: 6,
                                    sx: {
                                      bgcolor: "var(--admin-surface)",
                                      color: "var(--admin-text)",
                                      border: "1px solid var(--admin-border)",
                                      borderRadius: "10px",
                                      boxShadow: "0 10px 26px rgba(0, 0, 0, 0.28)",
                                      overflow: "hidden",
                                    },
                                  },
                                  listbox: {
                                    sx: {
                                      maxHeight: 200,
                                      py: 0.5,
                                      px: 0.5,
                                      "& .MuiAutocomplete-option": {
                                        minHeight: 32,
                                        py: 0.45,
                                        px: 1,
                                        borderRadius: "7px",
                                        fontSize: 12,
                                        color: "var(--admin-text)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: 1,
                                        '&[aria-selected="true"]': { bgcolor: "var(--admin-menu-hover)", fontWeight: 600 },
                                        "&.Mui-focused": { bgcolor: "var(--admin-menu-hover)" },
                                      },
                                    },
                                  },
                                }}
                                renderOption={(props, option) => {
                                  const { key, ...optionProps } = props;
                                  return (
                                    <li key={option.id ?? key} {...optionProps}>
                                      <Typography noWrap sx={{ fontSize: 12, color: "var(--admin-text)", flex: 1, minWidth: 0, textAlign: "right" }}>
                                        {option.name}
                                      </Typography>
                                      {option.code ? (
                                        <Typography
                                          component="span"
                                          sx={{
                                            fontSize: 10.5,
                                            color: "var(--admin-text-muted)",
                                            bgcolor: "var(--admin-surface-alt)",
                                            border: "1px solid var(--admin-border)",
                                            borderRadius: "5px",
                                            px: 0.65,
                                            py: 0.1,
                                            lineHeight: 1.4,
                                            direction: "ltr",
                                            flexShrink: 0,
                                            fontVariantNumeric: "tabular-nums",
                                          }}
                                        >
                                          {option.code}
                                        </Typography>
                                      ) : null}
                                    </li>
                                  );
                                }}
                                renderInput={(params) => <TextField {...params} size="small" placeholder="تفصیل" sx={fieldSx} />}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ width: 110 }}>
                              <TextField
                                size="small"
                                value={row.unitPrice}
                                onChange={(e) => updateDraft(row.key, { unitPrice: formatAmountInput(e.target.value), totalAmount: "" })}
                                onKeyDown={handleFieldEnter}
                                fullWidth
                                sx={fieldSx}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ minWidth: 150 }}>
                              <Box sx={{ display: "flex", gap: 0.5 }}>
                                <TextField
                                  select
                                  size="small"
                                  value={row.vatMode}
                                  onChange={(e) => updateDraft(row.key, { vatMode: e.target.value as VatMode, vatInput: "" })}
                                  SelectProps={{ native: true }}
                                  sx={{ ...fieldSx, width: 74 }}
                                >
                                  <option value="none">بدون</option>
                                  <option value="percent">٪</option>
                                  <option value="amount">مبلغ</option>
                                </TextField>
                                {row.vatMode !== "none" ? (
                                  <TextField
                                    size="small"
                                    value={row.vatInput}
                                    onChange={(e) =>
                                      updateDraft(row.key, {
                                        vatInput:
                                          row.vatMode === "amount"
                                            ? formatAmountInput(e.target.value)
                                            : e.target.value.replace(/[^\d.]/g, ""),
                                      })
                                    }
                                    sx={fieldSx}
                                  />
                                ) : null}
                              </Box>
                            </StyledTableCell>
                            <StyledTableCell sx={{ width: 80 }}>
                              <TextField
                                size="small"
                                value={row.quantity}
                                onChange={(e) => updateDraft(row.key, { quantity: e.target.value })}
                                onKeyDown={handleFieldEnter}
                                fullWidth
                                sx={fieldSx}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ width: 100 }}>
                              <TextField
                                size="small"
                                value={row.discount}
                                onChange={(e) => updateDraft(row.key, { discount: formatAmountInput(e.target.value) })}
                                fullWidth
                                sx={fieldSx}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ minWidth: 110 }}>
                              <TextField
                                size="small"
                                value={
                                  row.totalAmount !== ""
                                    ? row.totalAmount
                                    : formatAmountNumber(Math.round(lineBaseOf(row))) || ""
                                }
                                onChange={(e) => {
                                  const totalAmount = formatAmountInput(e.target.value);
                                  const total = parseAmountInput(totalAmount);
                                  const qty = parseQuantityInput(row.quantity);
                                  if (qty > 0 && total > 0) {
                                    updateDraft(row.key, {
                                      totalAmount,
                                      unitPrice: formatAmountNumber(Math.round(total / qty)),
                                    });
                                    return;
                                  }
                                  updateDraft(row.key, { totalAmount });
                                }}
                                fullWidth
                                sx={fieldSx}
                              />
                            </StyledTableCell>
                            <StyledTableCell sx={{ width: 48 }}>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setDrafts((prev) => {
                                    const next = prev.filter((item) => item.key !== row.key);
                                    return next.length > 0 ? next : [emptyDraft(null)];
                                  })
                                }
                                sx={{ color: "#ff6b6b" }}
                              >
                                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </StyledTableCell>
                          </StyledTableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ px: 1.35, py: 1, borderTop: "1px solid var(--admin-border)", bgcolor: "var(--admin-surface-alt)" }}>
                  {expense && amountDelta !== 0 ? (
                    <InvoicePayableChangeFields
                      previousPayable={previousPayable}
                      nextPayable={comparablePayable}
                      value={deltaPaymentForm}
                      onChange={setDeltaPaymentForm}
                    />
                  ) : !expense ? (
                    <DocumentPaymentFields value={paymentForm} onChange={setPaymentForm} totalAmount={payableAmount} />
                  ) : null}
                  <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1, gap: 1, flexWrap: "wrap" }}>
                    <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                      جمع {formatAmountNumber(Math.round(itemsTotal))} · ارزش افزوده {formatAmountNumber(Math.round(vatTotal))} · تخفیف{" "}
                      {formatAmountNumber(Math.round(discountAmount))}
                    </Typography>
                    <Typography sx={{ fontSize: 14, fontWeight: 800, color: "var(--admin-accent)" }}>
                      قابل پرداخت {formatAmountNumber(Math.round(payableAmount))} تومان
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 1.5 }}>
          <Button size="small" disabled={saving} onClick={onClose} sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
            انصراف
          </Button>
          <Button
            size="small"
            variant="contained"
            disabled={saving || loading}
            onClick={() => {
              const items = collectItems();
              if (!items) return;
              void saveItems(items);
            }}
            sx={{ backgroundColor: "var(--admin-accent)", fontSize: 12 }}
          >
            {saving ? "..." : "ذخیره جزئیات"}
          </Button>
        </DialogActions>
      </Dialog>
      <DocumentPaymentSettleDialog
        open={settleOpen}
        kind="expense"
        documentId={display?.id ?? null}
        remainingAmount={documentCreditRemaining(display)}
        onClose={() => setSettleOpen(false)}
        onSuccess={() => {
          setSettleOpen(false);
          onSaved();
        }}
      />
    </>
  );
}
