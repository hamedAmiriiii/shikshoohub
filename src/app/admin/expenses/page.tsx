"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { readDocumentOpenRequest } from "@/app/lib/documentReturn";
import {
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Pagination,
  Paper,
  MenuItem,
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
import DeleteIcon from "@mui/icons-material/Delete";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import EditIcon from "@mui/icons-material/Edit";
import FilterListIcon from "@mui/icons-material/FilterList";
import PaymentsIcon from "@mui/icons-material/Payments";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SearchIcon from "@mui/icons-material/Search";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Link from "next/link";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { formatAmountInput, parseAmountInput } from "@/app/lib/amountInput";
import BeneficiarySelect from "@/app/admin/BeneficiarySelect";
import DocumentPaymentFields from "@/app/admin/DocumentPaymentFields";
import DocumentVatFields from "@/app/admin/DocumentVatFields";
import { DocumentPaymentChips, documentNeedsSettle } from "@/app/admin/DocumentPaymentBadge";
import DocumentPaymentSettleDialog from "@/app/admin/DocumentPaymentSettleDialog";
import ShopAccountSelect from "@/app/admin/ShopAccountSelect";
import { CHEQUE_DATE_PICKER_Z, chequeDatePickerBoxSx } from "@/app/admin/cheques/ChequeFormSheet";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";
import {
  dateObjectToPayload,
  parseAmount,
  parseJalaliDateString,
  todayJalaliDateObject,
} from "@/app/lib/cheques";
import BottomSheet from "@/app/coponent/BottomSheet";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";
import {
  beneficiaryFromRecord,
  beneficiaryPayload,
  formatBeneficiaryLabel,
  type Beneficiary,
} from "@/app/lib/beneficiaries";
import {
  buildDocumentPaymentPayload,
  documentCreditRemaining,
  emptyDocumentPaymentForm,
  formFromDocumentPayment,
  type DocumentPaymentFields as DocumentPaymentInfo,
  type DocumentPaymentFormState,
} from "@/app/lib/documentPayments";
import {
  asPurchaseVatEnabled,
  buildPurchaseVatPayload,
  emptyPurchaseVatForm,
  purchaseVatFromDocument,
  purchaseVatPayable,
  PURCHASE_VAT_SETTING_KEY,
  type PurchaseVatFormState,
} from "@/app/lib/purchaseVat";
import { fetchExpenseAccounts, type ExpenseAccountOption } from "@/app/lib/accounting";
import { readShopFeatures } from "@/app/lib/shopFeatures";
import {
  creditSourceCountsInProfit,
  expenseCreditSource,
  EXPENSE_CREDIT_SOURCE_LABELS,
  isExpenseCreditSource,
  type ExpenseCreditSource,
} from "@/app/lib/expenseCreditSource";
import type { ExpenseType } from "@/app/lib/cheques";
import ExpenseDetailsDialog, {
  expenseShopNumber,
  type ExpenseCreateDraft,
  type ExpenseRecord,
} from "@/app/admin/expenses/ExpenseDetailsDialog";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import {
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@mui/material";

const FORM_EXPENSE_TYPE_OPTIONS = [
  ["جاری", "هزینه"],
  ["سرمایه", "سرمایه"],
] as const;

function beneficiaryIdFromSearchParam(raw: string | null): number | "" {
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : "";
}

function creditSourceFromSearchParam(raw: string | null): ExpenseCreditSource | "all" | "none" | null {
  if (raw === "all" || raw === "none" || (raw != null && isExpenseCreditSource(raw))) return raw;
  return null;
}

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
    "& .MuiTypography-root": { fontSize: 12 },
  },
});

const StyledTableRow = styled(TableRow)({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": { backgroundColor: "var(--admin-surface-alt)" },
  "&:hover": { backgroundColor: "var(--admin-menu-hover)" },
  "&:last-child td, &:last-child th": { border: 0 },
});

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    color: "var(--admin-text)",
    backgroundColor: "var(--admin-surface-alt)",
    fontSize: 13,
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: 13 },
  "& .MuiInputBase-input": { py: "8px", fontSize: 13 },
} as const;

const compactDialogFieldSx = {
  ...fieldSx,
  "& .MuiOutlinedInput-root": {
    ...fieldSx["& .MuiOutlinedInput-root"],
    borderRadius: "8px",
    fontSize: 12.5,
    minHeight: 36,
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: 12 },
  "& .MuiInputBase-input": { py: "6.5px", fontSize: 12.5 },
  "& .MuiAutocomplete-inputRoot": {
    py: "2px !important",
    fontSize: 12.5,
  },
} as const;

const accountAutocompleteSlotProps = {
  popper: {
    placement: "bottom-start" as const,
    modifiers: [
      { name: "flip", enabled: true },
      { name: "preventOverflow", enabled: true, options: { padding: 8, altAxis: true } },
      { name: "offset", options: { offset: [0, 4] } },
    ],
    sx: {
      zIndex: 1700,
      direction: "rtl",
      maxWidth: "calc(100vw - 24px)",
    },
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
        '&[aria-selected="true"]': {
          bgcolor: "var(--admin-menu-hover)",
          fontWeight: 600,
        },
        "&.Mui-focused": {
          bgcolor: "var(--admin-menu-hover)",
        },
      },
    },
  },
};

type Expense = ExpenseRecord & DocumentPaymentInfo & {
  id: number;
  title: string;
  amount: number | string;
  type?: string;
  user_name?: string;
  created_at?: string;
  date?: string;
  credit_source?: string | null;
  shop_account_id?: number | null;
  shop_account?: { id: number; name?: string } | null;
  beneficiary_id?: number | null;
  user_shiksho_id?: number | null;
  beneficiary?: { id?: number | null; name?: string | null; phone?: string | null } | null;
  accounting_account_id?: number | null;
  accounting_account?: { id: number; code?: string; name?: string } | null;
  cheque_id?: number | null;
  cheque?: LinkedCheque | null;
};

type LinkedCheque = {
  id: number;
  status?: string | null;
  type?: string | null;
  cheque_number?: string | null;
  amount?: number | string | null;
  shop_account_id?: number | null;
  bank_name?: string | null;
};

const formatNumber = (num: number | string) => {
  const value = typeof num === "string" ? parseFloat(num.replace(/,/g, "")) : num;
  if (!Number.isFinite(value)) return "۰";
  return new Intl.NumberFormat("fa-IR").format(value);
};

function expenseAmount(expense: Expense): number {
  const value = typeof expense.amount === "string" ? parseFloat(expense.amount) : expense.amount;
  return Number.isFinite(value) ? value : 0;
}

function expenseDate(expense: Expense): string {
  return expense.date || expense.created_at || "-";
}

function asLinkedCheque(value: unknown): LinkedCheque | null {
  if (!value || typeof value !== "object") return null;
  const rec = value as Record<string, unknown>;
  const id = Number(rec.id);
  if (!Number.isFinite(id) || id <= 0) return null;
  return {
    id,
    status: rec.status != null ? String(rec.status) : null,
    type: rec.type != null ? String(rec.type) : null,
    cheque_number: rec.cheque_number != null ? String(rec.cheque_number) : null,
    amount: (rec.amount as number | string | null) ?? null,
    shop_account_id: rec.shop_account_id != null ? Number(rec.shop_account_id) : null,
    bank_name: rec.bank_name != null ? String(rec.bank_name) : null,
  };
}

function pendingExpenseCheques(expense: Expense): LinkedCheque[] {
  const seen = new Set<number>();
  const out: LinkedCheque[] = [];
  const docStatus = String(expense.payment_status || "").toLowerCase();
  const docUnsettled = docStatus === "unpaid" || docStatus === "partial";
  const add = (cheque: LinkedCheque | null) => {
    if (!cheque || seen.has(cheque.id)) return;
    const status = String(cheque.status || "").toLowerCase();
    if (status === "cleared" || status === "cancelled") return;
    if (status !== "pending" && !docUnsettled) return;
    seen.add(cheque.id);
    out.push(cheque);
  };

  add(asLinkedCheque(expense.cheque));
  for (const row of expense.payments || []) {
    if (String(row?.method || "") !== "cheque") continue;
    const nested = asLinkedCheque(row.cheque);
    if (nested) {
      add(nested);
      continue;
    }
    const id = Number(row.cheque_id);
    if (docUnsettled && Number.isFinite(id) && id > 0) {
      add({
        id,
        status: "pending",
        amount: row.amount ?? expense.amount,
        shop_account_id: expense.shop_account_id,
      });
    }
  }
  if (!out.length && docUnsettled) {
    const method = String(expense.payment_method || "").toLowerCase();
    const id = Number(expense.cheque_id);
    if ((method === "cheque" || method === "mixed") && Number.isFinite(id) && id > 0) {
      add({
        id,
        status: "pending",
        amount: expense.amount,
        shop_account_id: expense.shop_account_id ?? null,
        cheque_number: expense.cheque?.cheque_number ?? null,
      });
    }
  }
  return out;
}

function canMutateExpense(expense: Expense): boolean {
  // فقط هزینه‌های ناشی از مصرف اعتبار قفل‌اند؛ واردات اکسل و بقیه قابل ویرایش‌اند
  return !expenseCreditSource(expense);
}

const stickyActionsSx = {
  position: "sticky",
  left: 0,
  zIndex: 3,
  minWidth: 168,
  width: 168,
  backgroundColor: "var(--admin-surface)",
  boxShadow: "6px 0 10px rgba(0,0,0,0.14)",
  borderLeft: "1px solid var(--admin-border)",
  ".MuiTableRow-root:nth-of-type(even) &": {
    backgroundColor: "var(--admin-surface-alt)",
  },
  ".MuiTableRow-root:hover &": {
    backgroundColor: "var(--admin-menu-hover)",
  },
} as const;

const stickyActionsHeadSx = {
  position: "sticky",
  left: 0,
  zIndex: 4,
  minWidth: 168,
  width: 168,
  backgroundColor: "var(--admin-surface-alt)",
  boxShadow: "6px 0 10px rgba(0,0,0,0.14)",
  borderLeft: "1px solid var(--admin-border)",
} as const;

const chipSx = {
  height: 18,
  fontSize: 10,
  "& .MuiChip-label": { px: 0.6 },
} as const;

function resolveShopAccountId(item: Expense): number | "" {
  const direct = Number(item.shop_account_id);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const nested = Number(item.shop_account?.id);
  if (Number.isFinite(nested) && nested > 0) return nested;
  return "";
}

function FilterChipRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (value: string) => void;
}) {
  return (
    <Box sx={{ mb: 1 }}>
      <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mb: 0.4 }}>{label}</Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
        {options.map(([optionValue, optionLabel]) => {
          const selected = value === optionValue;
          return (
            <Chip
              key={optionValue}
              size="small"
              label={optionLabel}
              onClick={() => onChange(optionValue)}
              sx={{
                height: 26,
                fontSize: 12,
                bgcolor: selected ? "var(--admin-accent)" : "var(--admin-surface-alt)",
                color: selected ? "#fff" : "var(--admin-text)",
                border: "1px solid",
                borderColor: selected ? "var(--admin-accent)" : "var(--admin-border)",
              }}
            />
          );
        })}
      </Box>
    </Box>
  );
}

export default function ExpensesPage() {
  const searchParams = useSearchParams();
  const fetchGenRef = useRef(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [openForm, setOpenForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseKind, setExpenseKind] = useState<"overall" | "detailed">("overall");
  const [detailsExpense, setDetailsExpense] = useState<Expense | null>(null);
  const [createDetailsOpen, setCreateDetailsOpen] = useState(false);
  const [createHeader, setCreateHeader] = useState<ExpenseCreateDraft | null>(null);
  const [convertingExpense, setConvertingExpense] = useState<Expense | null>(null);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [openFilterSheet, setOpenFilterSheet] = useState(false);

  const [expenseAccounts, setExpenseAccounts] = useState<ExpenseAccountOption[]>([]);
  const [formExpenseType, setFormExpenseType] = useState<ExpenseType | "">("");
  const [accountingAccountId, setAccountingAccountId] = useState<number | null>(null);
  const [accountChangedInForm, setAccountChangedInForm] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [formExpenseDate, setFormExpenseDate] = useState<DateObject | null>(() => todayJalaliDateObject());
  const [userName, setUserName] = useState("");
  const [paymentForm, setPaymentForm] = useState<DocumentPaymentFormState>(emptyDocumentPaymentForm);
  const [vatForm, setVatForm] = useState<PurchaseVatFormState>(emptyPurchaseVatForm);
  const [vatEnabled, setVatEnabled] = useState(false);
  const [settleExpense, setSettleExpense] = useState<Expense | null>(null);
  const [clearCheques, setClearCheques] = useState<LinkedCheque[]>([]);
  const [clearChequeId, setClearChequeId] = useState<number | "">("");
  const [clearAccountId, setClearAccountId] = useState<number | "">("");
  const [clearDate, setClearDate] = useState<DateObject | null>(null);
  const [clearingCheque, setClearingCheque] = useState(false);
  const [beneficiaryId, setBeneficiaryId] = useState<number | "">("");
  const [beneficiaryOption, setBeneficiaryOption] = useState<Beneficiary | null>(null);

  const [filterMode, setFilterMode] = useState<"today" | "week" | "month" | "year" | "range" | null>(null);
  const [dateRange, setDateRange] = useState<any>([]);
  const [expenseTypeFilter, setExpenseTypeFilter] = useState<"all" | "جاری" | "سرمایه">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBeneficiaryId, setFilterBeneficiaryId] = useState<number | "">(() =>
    beneficiaryIdFromSearchParam(searchParams.get("beneficiary_id")),
  );
  const [filterBeneficiaryOption, setFilterBeneficiaryOption] = useState<Beneficiary | null>(null);
  const [creditSourceFilter, setCreditSourceFilter] = useState<ExpenseCreditSource | "all" | "none">(() => {
    const fromUrl = creditSourceFromSearchParam(searchParams.get("credit_source"));
    return fromUrl ?? "none";
  });
  const [creditHelpOpen, setCreditHelpOpen] = useState(false);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      setUserName(user.name || "");
    } catch {
      setUserName("");
    }
  }, []);

  // همگام‌سازی فیلتر با query وقتی از صفحهٔ ذینفع یا لینک مستقیم می‌آییم
  useEffect(() => {
    const id = beneficiaryIdFromSearchParam(searchParams.get("beneficiary_id"));
    if (id !== "") {
      setFilterBeneficiaryId((prev) => (prev === id ? prev : id));
    }
    const source = creditSourceFromSearchParam(searchParams.get("credit_source"));
    if (source != null) {
      setCreditSourceFilter((prev) => (prev === source ? prev : source));
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery((prev) => {
        if (prev === searchInput) return prev;
        setCurrentPage(1);
        return searchInput;
      });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const buildUrl = useCallback(() => {
    const params: string[] = [`per_page=${perPage}`, `page=${currentPage}`];
    if (expenseTypeFilter !== "all") params.push(`type=${encodeURIComponent(expenseTypeFilter)}`);
    if (filterMode === "range" && dateRange.length === 2) {
      const from_date = {
        year: dateRange[0].year,
        month: dateRange[0].month.number,
        day: dateRange[0].day,
      };
      const to_date = {
        year: dateRange[1].year,
        month: dateRange[1].month.number,
        day: dateRange[1].day,
      };
      params.push(
        `filter=range&from_date=${encodeURIComponent(JSON.stringify(from_date))}&to_date=${encodeURIComponent(JSON.stringify(to_date))}`,
      );
    } else if (filterMode) {
      params.push(`filter=${filterMode}`);
    }
    if (searchQuery.trim()) {
      params.push(
        `searchFilterModel=${encodeURIComponent(
          JSON.stringify({ title: searchQuery, user_name: searchQuery, type: searchQuery }),
        )}`,
      );
    }
    if (filterBeneficiaryId !== "") params.push(`beneficiary_id=${filterBeneficiaryId}`);
    params.push(`credit_source=${creditSourceFilter}`);
    return `/api/expenses?${params.join("&")}`;
  }, [perPage, currentPage, expenseTypeFilter, filterMode, dateRange, searchQuery, filterBeneficiaryId, creditSourceFilter]);

  const fetchExpenses = useCallback(async () => {
    const token = tokenCode();
    const gen = ++fetchGenRef.current;
    if (!token) {
      toast.error("لطفاً وارد شوید");
      if (gen === fetchGenRef.current) {
        setExpenses([]);
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      const res = await FetchWithJwtClient("GET", buildUrl(), token);
      if (gen !== fetchGenRef.current) return;
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت هزینه‌ها"));
        setExpenses([]);
        setTotalAmount(0);
        return;
      }
      const rows = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
      setExpenses(rows);
      setTotalPages(res.last_page || 1);
      setTotalCount(res.total || rows.length);
      if (res.current_page) setCurrentPage(res.current_page);
      if (res.total_amount !== undefined) {
        setTotalAmount(Number(res.total_amount) || 0);
      } else {
        setTotalAmount(rows.reduce((sum: number, item: Expense) => sum + expenseAmount(item), 0));
      }
    } catch {
      if (gen !== fetchGenRef.current) return;
      toast.error("خطا در دریافت هزینه‌ها");
      setExpenses([]);
      setTotalAmount(0);
    } finally {
      if (gen === fetchGenRef.current) setLoading(false);
    }
  }, [buildUrl]);

  useEffect(() => {
    void fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    if (!readShopFeatures().accounting_enabled) {
      setExpenseAccounts([]);
      return;
    }
    let cancelled = false;
    void fetchExpenseAccounts()
      .then((rows) => {
        if (!cancelled) setExpenseAccounts(rows);
      })
      .catch(() => {
        if (!cancelled) setExpenseAccounts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [openForm]);

  useEffect(() => {
    const token = tokenCode();
    if (!token) return;
    void FetchWithJwtClient("GET", `/api/settings/${PURCHASE_VAT_SETTING_KEY}`, token).then((res) => {
      if (!res || res.hasError) return;
      setVatEnabled(asPurchaseVatEnabled(res.value ?? res?.data?.value));
    });
  }, []);

  const accountsForSelectedType = (() => {
    if (!formExpenseType) return [] as ExpenseAccountOption[];
    const bucket = formExpenseType === "سرمایه" ? "capex" : "opex";
    return expenseAccounts.filter((item) => (item.bucket || "opex") === bucket);
  })();

  const resetForm = () => {
    setFormExpenseType("");
    setAccountingAccountId(null);
    setAccountChangedInForm(false);
    setTitle("");
    setAmount("");
    setFormExpenseDate(todayJalaliDateObject());
    setPaymentForm(emptyDocumentPaymentForm());
    setVatForm(emptyPurchaseVatForm());
    setBeneficiaryId("");
    setBeneficiaryOption(null);
    setEditingExpense(null);
    setExpenseKind("overall");
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      setUserName(user.name || "");
    } catch {
      setUserName("");
    }
  };

  const openCreate = () => {
    resetForm();
    setFormExpenseDate(todayJalaliDateObject());
    setOpenForm(true);
  };

  // باز شدن مستقیم یک هزینه (از گردش مالی مشتری) و برگشت به همان صفحه بعد از بستن
  const router = useRouter();
  const returnToRef = useRef<string | null>(null);

  const leaveToReturnPage = () => {
    const returnTo = returnToRef.current;
    if (returnTo) {
      returnToRef.current = null;
      router.push(returnTo);
    }
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    const linkedId = expense.accounting_account_id ?? expense.accounting_account?.id ?? null;
    const linkedCode = expense.accounting_account?.code || "";
    const linkedAccount = expenseAccounts.find((item) => Number(item.id) === Number(linkedId));
    const inferredType: ExpenseType =
      expense.type === "سرمایه" || expense.type === "جاری"
        ? expense.type
        : linkedAccount?.bucket === "capex" || linkedCode.startsWith("121")
          ? "سرمایه"
          : "جاری";
    setFormExpenseType(inferredType);
    setAccountingAccountId(linkedId != null ? Number(linkedId) : null);
    setAccountChangedInForm(false);
    setTitle(expense.title || "");
    setAmount(formatNumber(expenseAmount(expense)));
    setFormExpenseDate(
      parseJalaliDateString(expense.date) ||
        parseJalaliDateString(expense.created_at) ||
        todayJalaliDateObject(),
    );
    setUserName(expense.user_name || "");
    setPaymentForm({
      ...formFromDocumentPayment(expense),
      shopAccountId: resolveShopAccountId(expense),
    });
    setVatForm(purchaseVatFromDocument(expense));
    const beneficiary = beneficiaryFromRecord(expense);
    setBeneficiaryId(beneficiary?.id ?? "");
    setBeneficiaryOption(beneficiary);
    setOpenForm(true);
  };

  useEffect(() => {
    const { id: openId, returnTo } = readDocumentOpenRequest();
    if (!openId) return;
    returnToRef.current = returnTo;
    let cancelled = false;
    void FetchWithJwtClient("GET", `/api/expenses/${openId}`, tokenCode()).then((res) => {
      if (cancelled) return;
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "هزینه پیدا نشد"));
        if (returnTo) router.replace(returnTo);
        return;
      }
      openEdit((res.data ?? res) as Expense);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    if (!editingExpense && expenseKind === "detailed") {
      if (!title.trim()) {
        toast.error("لطفاً عنوان را وارد کنید");
        return;
      }
      const date = dateObjectToPayload(formExpenseDate) ?? dateObjectToPayload(todayJalaliDateObject());
      const dateText = date
        ? `${date.year}/${String(date.month).padStart(2, "0")}/${String(date.day).padStart(2, "0")}`
        : undefined;
      setCreateHeader({
        title: title.trim(),
        date: dateText,
        beneficiary_id: beneficiaryId,
        beneficiary_label: beneficiaryOption?.name || "",
      });
      setOpenForm(false);
      setCreateDetailsOpen(true);
      return;
    }
    if (!title.trim() || !amount.trim()) {
      toast.error("لطفاً عنوان و مبلغ را وارد کنید");
      return;
    }
    const amountNum = parseAmountInput(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error("مبلغ معتبر نیست");
      return;
    }
    const token = tokenCode();
    if (!token) {
      toast.error("لطفاً وارد شوید");
      return;
    }
    if (!formExpenseType) {
      toast.error("ابتدا نوع را مشخص کنید: هزینه یا سرمایه");
      return;
    }
    const accountingEnabled = readShopFeatures().accounting_enabled;
    if (accountingEnabled && !accountingAccountId) {
      toast.error("حساب درخت را انتخاب کنید");
      return;
    }
    const date = dateObjectToPayload(formExpenseDate) ?? dateObjectToPayload(todayJalaliDateObject());
    const payload: Record<string, unknown> = {
      title: title.trim(),
      amount: amountNum,
      type: formExpenseType,
      user_name: userName.trim() || undefined,
    };
    if (date) {
      payload.date = date;
    }
    if (accountingEnabled) {
      payload.accounting_account_id = Number(accountingAccountId);
      if (editingExpense && accountChangedInForm) {
        payload.sync_items_account = true;
      }
    }
    Object.assign(payload, beneficiaryPayload(beneficiaryId));
    Object.assign(payload, buildPurchaseVatPayload(amountNum, vatForm, vatEnabled));
    const payable = purchaseVatPayable(amountNum, vatEnabled ? vatForm : emptyPurchaseVatForm());
    const payment = buildDocumentPaymentPayload(paymentForm, payable);
    if (payment.error) {
      toast.error(payment.error);
      return;
    }
    Object.assign(payload, payment.payload);

    setSaving(true);
    try {
      const body = { body: JSON.stringify(payload) };
      const res = editingExpense
        ? await FetchWithJwtClient("PUT", `/api/expenses/${editingExpense.id}`, token, {}, body)
        : await FetchWithJwtClient("POST", "/api/expenses", token, {}, body);
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, editingExpense ? "خطا در ویرایش هزینه" : "خطا در ثبت هزینه"));
        return;
      }
      toast.success(editingExpense ? "هزینه ویرایش شد" : "هزینه ثبت شد");
      setOpenForm(false);
      resetForm();
      if (returnToRef.current) {
        leaveToReturnPage();
        return;
      }
      await fetchExpenses();
    } catch {
      toast.error(editingExpense ? "خطا در ویرایش هزینه" : "خطا در ثبت هزینه");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingExpense) return;
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const res = await FetchWithJwtClient("DELETE", `/api/expenses/${deletingExpense.id}`, token);
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در حذف هزینه"));
        return;
      }
      toast.success("هزینه حذف شد");
      setOpenDeleteDialog(false);
      setDeletingExpense(null);
      await fetchExpenses();
    } catch {
      toast.error("خطا در حذف هزینه");
    } finally {
      setSaving(false);
    }
  };

  const hasActiveFilters =
    expenseTypeFilter !== "all" ||
    filterMode !== null ||
    dateRange.length > 0 ||
    filterBeneficiaryId !== "" ||
    creditSourceFilter !== "none";

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
        pt: { xs: 1.25, md: 2 },
        pb: { xs: "100px", md: 4 },
        direction: "rtl",
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 1.25, md: 2 } }}>
        <Box
          sx={{
            mb: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <PaymentsIcon sx={{ fontSize: 20, color: "var(--admin-accent)" }} />
            <Typography sx={{ fontSize: 16, fontWeight: 700, color: "var(--admin-text)" }}>
              هزینه‌ها
            </Typography>
            <IconButton
              size="small"
              onClick={() => setCreditHelpOpen(true)}
              sx={{ color: "var(--admin-text-muted)" }}
              aria-label="چه موقع هزینه ساخته می‌شود"
            >
              <InfoOutlinedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
          <Box sx={{ display: "flex", gap: 0.75, alignItems: "center" }}>
            <AdminReportPrintButton
              disabled={loading || expenses.length === 0}
              onClick={() => {
                printAdminReport({
                  title: "لیست هزینه‌ها",
                  subtitle: `صفحه ${currentPage} از ${totalPages} · جمع فیلتر ${formatAdminPrintNumber(totalAmount)} تومان`,
                  columns: ["عنوان", "مبلغ", "نوع", "تاریخ", "ثبت‌کننده"],
                  rows: expenses.map((expense) => [
                    expense.title || "—",
                    formatAdminPrintNumber(Number(expense.amount) || 0),
                    expense.type || "—",
                    expense.date || expense.created_at || "—",
                    expense.user_name || "—",
                  ]),
                });
              }}
            />
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 16 }} />}
              onClick={openCreate}
              sx={{
                ...adminButtonStartIconSx,
                backgroundColor: "var(--admin-accent)",
                fontSize: 12,
                py: 0.5,
                px: 1.25,
                borderRadius: "8px",
                "&:hover": { backgroundColor: "var(--admin-accent-hover)" },
              }}
            >
              ثبت هزینه
            </Button>
            <IconButton
              size="small"
              onClick={() => setOpenFilterSheet(true)}
              sx={{
                backgroundColor: hasActiveFilters ? "var(--admin-accent)" : "var(--admin-surface)",
                color: "var(--admin-text)",
                borderRadius: "8px",
                "&:hover": {
                  backgroundColor: hasActiveFilters ? "var(--admin-accent-hover)" : "var(--admin-surface-alt)",
                },
              }}
            >
              <FilterListIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </Box>

        {!loading && (
          <Card
            sx={{
              backgroundColor: "var(--admin-surface)",
              borderRadius: "10px",
              border: "1px solid var(--admin-border)",
              mb: 1.5,
              boxShadow: "none",
            }}
          >
            <CardContent sx={{ py: 1, px: 1.5, "&:last-child": { pb: 1 } }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>جمع کل</Typography>
                <Typography sx={{ color: "var(--admin-accent)", fontSize: 14, fontWeight: 700 }}>
                  {formatNumber(totalAmount)} تومان
                </Typography>
              </Box>
              {totalCount > 0 && (
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mt: 0.25 }}>
                  {formatNumber(totalCount)} مورد
                </Typography>
              )}
              {creditSourceFilter === "purchase_return" ? (
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mt: 0.5 }}>
                  برگشت خرید نوع جداست و در جمع هزینه‌ها و سود نمی‌آید.
                </Typography>
              ) : null}
            </CardContent>
          </Card>
        )}

        <TextField
          size="small"
          fullWidth
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجو (عنوان یا ثبت‌کننده)"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "var(--admin-text)", opacity: 0.55, fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
          sx={{
            ...fieldSx,
            mb: 1.5,
            "& .MuiOutlinedInput-root": {
              ...fieldSx["& .MuiOutlinedInput-root"],
              backgroundColor: "var(--admin-surface)",
            },
          }}
        />

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress size={28} sx={{ color: "var(--admin-accent)" }} />
          </Box>
        ) : expenses.length === 0 ? (
          <Box
            sx={{
              textAlign: "center",
              py: 5,
              backgroundColor: "var(--admin-surface)",
              borderRadius: "10px",
              border: "1px solid var(--admin-border)",
            }}
          >
            <PaymentsIcon sx={{ fontSize: 36, color: "var(--admin-text-secondary)", mb: 1 }} />
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>هزینه‌ای یافت نشد</Typography>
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
            <Table size="small" sx={{ minWidth: 980, borderCollapse: "separate", borderSpacing: 0 }}>
              <TableHead>
                <TableRow>
                  <StyledTableCell align="right">شماره</StyledTableCell>
                  <StyledTableCell align="right" sx={{ minWidth: 160, maxWidth: 220 }}>عنوان</StyledTableCell>
                  <StyledTableCell align="right">نوع</StyledTableCell>
                  <StyledTableCell align="right">مبلغ</StyledTableCell>
                  <StyledTableCell align="right">پرداخت</StyledTableCell>
                  <StyledTableCell align="right">تاریخ</StyledTableCell>
                  <StyledTableCell align="right" sx={{ minWidth: 120, maxWidth: 160 }}>ذینفع</StyledTableCell>
                  <StyledTableCell align="right" sx={{ minWidth: 110, maxWidth: 150 }}>ثبت‌کننده</StyledTableCell>
                  <StyledTableCell align="right" sx={stickyActionsHeadSx}>عملیات</StyledTableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {expenses.map((expense) => {
                  const mutable = canMutateExpense(expense);
                  const creditSource = expenseCreditSource(expense);
                  return (
                    <StyledTableRow key={expense.id}>
                      <StyledTableCell align="right">
                        <Typography sx={{ fontWeight: 700, color: "var(--admin-text)", fontVariantNumeric: "tabular-nums" }}>
                          {formatNumber(expenseShopNumber(expense) || expense.id)}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ minWidth: 160, maxWidth: 220 }}>
                        <Typography
                          title={expense.title}
                          sx={{
                            fontWeight: 600,
                            color: "var(--admin-text)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            maxWidth: 200,
                          }}
                        >
                          {expense.title}
                        </Typography>
                        {expense.accounting_account?.name ? (
                          <Typography
                            title={
                              (expense.accounting_account.code ? `${expense.accounting_account.code} — ` : "") +
                              expense.accounting_account.name
                            }
                            sx={{
                              color: "var(--admin-text-muted)",
                              fontSize: 11,
                              mt: 0.25,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              maxWidth: 200,
                            }}
                          >
                            {expense.accounting_account.code ? `${expense.accounting_account.code} — ` : ""}
                            {expense.accounting_account.name}
                          </Typography>
                        ) : null}
                        {creditSource ? (
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.4, mt: 0.4 }}>
                            <Chip
                              size="small"
                              label={EXPENSE_CREDIT_SOURCE_LABELS[creditSource]}
                              sx={{
                                ...chipSx,
                                backgroundColor: "var(--admin-menu-hover)",
                                color: "var(--admin-text)",
                              }}
                            />
                            {creditSource !== "loyalty_purchase" ? (
                              <Chip
                                size="small"
                                label="نسیه"
                                sx={{
                                  ...chipSx,
                                  backgroundColor: "rgba(230, 162, 60, 0.18)",
                                  color: "#e6a23c",
                                }}
                              />
                            ) : null}
                            {creditSourceCountsInProfit(creditSource) ? (
                              <Chip
                                size="small"
                                label="در سود"
                                sx={{
                                  ...chipSx,
                                  backgroundColor: "rgba(120, 181, 104, 0.18)",
                                  color: "var(--admin-accent)",
                                }}
                              />
                            ) : (
                              <Chip
                                size="small"
                                label="در سود نیست"
                                sx={{
                                  ...chipSx,
                                  backgroundColor: "rgba(255, 68, 68, 0.12)",
                                  color: "#ff8a80",
                                }}
                              />
                            )}
                          </Box>
                        ) : null}
                      </StyledTableCell>
                      <StyledTableCell align="right">
                        {expense.type ? (
                          <Chip
                            size="small"
                            label={creditSource === "purchase_return" ? "برگشت" : expense.type}
                            sx={{
                              height: 20,
                              fontSize: 11,
                              backgroundColor: "var(--admin-menu-hover)",
                              color: "var(--admin-text)",
                            }}
                          />
                        ) : (
                          "—"
                        )}
                      </StyledTableCell>
                      <StyledTableCell align="right">
                        <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                          {formatNumber(expenseAmount(expense))} تومان
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell align="right">
                        {creditSource && creditSource !== "loyalty_purchase" ? (
                          <Chip
                            size="small"
                            label="نسیه"
                            sx={{
                              ...chipSx,
                              backgroundColor: "rgba(230, 162, 60, 0.18)",
                              color: "#e6a23c",
                            }}
                          />
                        ) : creditSource ? (
                          <Chip
                            size="small"
                            label="خرج‌شده"
                            sx={{
                              ...chipSx,
                              backgroundColor: "rgba(120, 181, 104, 0.18)",
                              color: "var(--admin-accent)",
                            }}
                          />
                        ) : (
                          <DocumentPaymentChips doc={expense} />
                        )}
                      </StyledTableCell>
                      <StyledTableCell align="right">
                        <Typography sx={{ color: "var(--admin-text-muted)" }}>{expenseDate(expense)}</Typography>
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ minWidth: 120, maxWidth: 160 }}>
                        {(() => {
                          const beneficiary = beneficiaryFromRecord(expense);
                          if (!beneficiary) {
                            return <Typography sx={{ color: "var(--admin-text-muted)" }}>—</Typography>;
                          }
                          const label = formatBeneficiaryLabel(beneficiary);
                          return (
                            <Typography
                              component={Link}
                              href={`/admin/beneficiaries/${beneficiary.id}`}
                              title={label}
                              sx={{
                                color: "var(--admin-accent)",
                                textDecoration: "none",
                                fontSize: 12,
                                display: "block",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                maxWidth: 140,
                              }}
                            >
                              {label}
                            </Typography>
                          );
                        })()}
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ minWidth: 110, maxWidth: 150 }}>
                        <Typography
                          title={expense.user_name || undefined}
                          sx={{
                            color: "var(--admin-text-muted)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            maxWidth: 140,
                          }}
                        >
                          {expense.user_name || "—"}
                        </Typography>
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={stickyActionsSx}>
                        {(() => {
                          const pendingCheques = pendingExpenseCheques(expense);
                          if (!mutable && pendingCheques.length === 0) return null;
                          return (
                          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 0.25, alignItems: "center", flexWrap: "nowrap" }}>
                            {pendingCheques.length > 0 ? (
                              <IconButton
                                size="small"
                                title="وصول چک"
                                aria-label="وصول چک"
                                onClick={() => {
                                  setClearCheques(pendingCheques);
                                  setClearChequeId(pendingCheques[0].id);
                                  const account = Number(pendingCheques[0].shop_account_id || expense.shop_account_id);
                                  setClearAccountId(Number.isFinite(account) && account > 0 ? account : "");
                                  setClearDate(todayJalaliDateObject());
                                }}
                                sx={{ color: "var(--admin-accent)" }}
                              >
                                <DoneAllIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            ) : null}
                            {mutable ? (
                          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 0.25, alignItems: "center", flexWrap: "nowrap" }}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => setDetailsExpense(expense)}
                              sx={{
                                color: "var(--admin-text)",
                                borderColor: "var(--admin-border)",
                                borderRadius: "6px",
                                fontSize: 11,
                                py: 0,
                                minHeight: 26,
                                px: 1,
                              }}
                            >
                              جزئیات
                            </Button>
                            {documentNeedsSettle(expense) ? (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => setSettleExpense(expense)}
                                sx={{
                                  color: "var(--admin-accent)",
                                  borderColor: "var(--admin-accent-border)",
                                  borderRadius: "6px",
                                  fontSize: 11,
                                  py: 0,
                                  minHeight: 26,
                                  px: 1,
                                }}
                              >
                                تسویه
                              </Button>
                            ) : null}
                            <IconButton size="small" onClick={() => openEdit(expense)} sx={{ color: "var(--admin-accent)" }}>
                              <EditIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                            <IconButton
                              size="small"
                              title="انتقال به فاکتور"
                              onClick={() => setConvertingExpense(expense)}
                              sx={{ color: "var(--admin-text-muted)" }}
                            >
                              <SwapHorizIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => {
                                setDeletingExpense(expense);
                                setOpenDeleteDialog(true);
                              }}
                              sx={{ color: "var(--admin-error)" }}
                            >
                              <DeleteIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Box>
                            ) : null}
                          </Box>
                          );
                        })()}
                      </StyledTableCell>
                    </StyledTableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {!loading && expenses.length > 0 && totalPages > 1 && (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 1.5 }}>
            <Pagination
              count={totalPages}
              page={currentPage}
              onChange={(_e, value) => {
                setCurrentPage(value);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              size="small"
              sx={{
                "& .MuiPaginationItem-root": { color: "var(--admin-text)", fontSize: 12 },
                "& .Mui-selected": { backgroundColor: "var(--admin-accent) !important", color: "var(--admin-on-accent)" },
              }}
            />
          </Box>
        )}

        <Dialog
          open={openForm}
          onClose={() => {
            setOpenForm(false);
            resetForm();
            leaveToReturnPage();
          }}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              maxWidth: 480,
              backgroundColor: "var(--admin-surface)",
              borderRadius: "12px",
              border: "1px solid var(--admin-border)",
            },
          }}
        >
          <DialogTitle
            sx={{
              color: "var(--admin-text)",
              fontWeight: 700,
              fontSize: 14,
              py: 1.1,
              px: 2,
              borderBottom: "1px solid var(--admin-border)",
            }}
          >
            {editingExpense ? "ویرایش هزینه" : "ثبت هزینه"}
          </DialogTitle>
          <DialogContent sx={{ px: 2, py: "12px !important" }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.1 }}>
              {!editingExpense ? (
                <RadioGroup
                  row
                  value={expenseKind}
                  onChange={(e) => setExpenseKind(e.target.value as "overall" | "detailed")}
                  sx={{ "& .MuiFormControlLabel-root": { mr: 1.5, ml: 0 } }}
                >
                  <FormControlLabel
                    value="overall"
                    control={<Radio size="small" sx={{ py: 0.25, color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
                    label="هزینه کلی"
                    sx={{ "& .MuiFormControlLabel-label": { fontSize: 12.5, color: "var(--admin-text)" } }}
                  />
                  <FormControlLabel
                    value="detailed"
                    control={<Radio size="small" sx={{ py: 0.25, color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }} />}
                    label="با جزئیات"
                    sx={{ "& .MuiFormControlLabel-label": { fontSize: 12.5, color: "var(--admin-text)" } }}
                  />
                </RadioGroup>
              ) : null}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1.35fr 0.65fr" },
                  gap: 1,
                  alignItems: "center",
                }}
              >
                <TextField
                  size="small"
                  label="عنوان"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  fullWidth
                  sx={compactDialogFieldSx}
                />
                <Box
                  sx={{
                    ...chequeDatePickerBoxSx,
                    "& .rmdp-input": {
                      ...chequeDatePickerBoxSx["& .rmdp-input"],
                      height: "36px",
                      fontSize: "12.5px",
                      textAlign: "right",
                      direction: "rtl",
                    },
                  }}
                >
                  <DatePicker
                    value={formExpenseDate}
                    onChange={(d) =>
                      setFormExpenseDate(d && !Array.isArray(d) ? (d as DateObject) : null)
                    }
                    calendar={persian}
                    locale={persian_fa}
                    calendarPosition="bottom-right"
                    zIndex={CHEQUE_DATE_PICKER_Z}
                    portal
                    placeholder="تاریخ"
                    className="rmdp-mobile"
                    containerStyle={{ width: "100%" }}
                    style={{
                      width: "100%",
                      height: 36,
                      borderRadius: 8,
                      textAlign: "right",
                      direction: "rtl",
                    }}
                  />
                </Box>
              </Box>
              {(editingExpense || expenseKind === "overall") ? (
              <>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr auto" },
                  gap: 1,
                  alignItems: "center",
                }}
              >
                <TextField
                  size="small"
                  label="مبلغ (بدون ارزش افزوده)"
                  type="text"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                  fullWidth
                  sx={compactDialogFieldSx}
                />
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                  <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11.5, whiteSpace: "nowrap" }}>
                    نوع:
                  </Typography>
                  {FORM_EXPENSE_TYPE_OPTIONS.map(([optionValue, optionLabel]) => {
                    const selected = formExpenseType === optionValue;
                    return (
                      <Chip
                        key={optionValue}
                        size="small"
                        label={optionLabel}
                        onClick={() => {
                          const next = optionValue as ExpenseType;
                          setFormExpenseType(next);
                          const nextBucket = next === "سرمایه" ? "capex" : "opex";
                          const stillValid =
                            accountingAccountId != null &&
                            expenseAccounts.some(
                              (item) =>
                                Number(item.id) === Number(accountingAccountId) &&
                                (item.bucket || "opex") === nextBucket,
                            );
                          if (!stillValid) setAccountingAccountId(null);
                        }}
                        sx={{
                          height: 28,
                          fontSize: 12,
                          fontWeight: selected ? 700 : 500,
                          bgcolor: selected ? "var(--admin-accent)" : "var(--admin-surface-alt)",
                          color: selected ? "var(--admin-on-accent)" : "var(--admin-text-muted)",
                          border: "1px solid",
                          borderColor: selected ? "var(--admin-accent)" : "var(--admin-border)",
                          "&:hover": {
                            bgcolor: selected ? "var(--admin-accent-hover)" : "var(--admin-menu-hover)",
                          },
                        }}
                      />
                    );
                  })}
                </Box>
              </Box>
              {readShopFeatures().accounting_enabled ? (
                formExpenseType ? (
                  <Autocomplete
                    size="small"
                    fullWidth
                    openOnFocus
                    autoHighlight
                    options={(() => {
                      const extra =
                        accountingAccountId &&
                        editingExpense?.accounting_account &&
                        Number(editingExpense.accounting_account.id) === Number(accountingAccountId) &&
                        !accountsForSelectedType.some(
                          (item) => Number(item.id) === Number(accountingAccountId),
                        )
                          ? [
                              {
                                id: Number(editingExpense.accounting_account.id),
                                code: editingExpense.accounting_account.code || "",
                                name: editingExpense.accounting_account.name || "",
                                bucket:
                                  formExpenseType === "سرمایه"
                                    ? ("capex" as const)
                                    : ("opex" as const),
                              },
                            ]
                          : [];
                      return [...extra, ...accountsForSelectedType];
                    })()}
                    value={
                      (() => {
                        if (accountingAccountId == null) return null;
                        const fromList = accountsForSelectedType.find(
                          (item) => Number(item.id) === Number(accountingAccountId),
                        );
                        if (fromList) return fromList;
                        if (
                          editingExpense?.accounting_account &&
                          Number(editingExpense.accounting_account.id) === Number(accountingAccountId)
                        ) {
                          return {
                            id: Number(editingExpense.accounting_account.id),
                            code: editingExpense.accounting_account.code || "",
                            name: editingExpense.accounting_account.name || "",
                            bucket:
                              formExpenseType === "سرمایه"
                                ? ("capex" as const)
                                : ("opex" as const),
                          };
                        }
                        return null;
                      })()
                    }
                    onChange={(_event, option) => {
                      setAccountingAccountId(option?.id != null ? Number(option.id) : null);
                      setAccountChangedInForm(true);
                    }}
                    getOptionLabel={(option) =>
                      option.code ? `${option.code} — ${option.name}` : option.name
                    }
                    isOptionEqualToValue={(option, value) => Number(option.id) === Number(value.id)}
                    noOptionsText={
                      expenseAccounts.length === 0
                        ? "در حال بارگذاری حساب‌ها..."
                        : formExpenseType === "سرمایه"
                          ? "حساب سرمایه‌ای در درخت نیست"
                          : "حساب هزینه‌ای در درخت نیست"
                    }
                    slotProps={accountAutocompleteSlotProps}
                    renderOption={(props, option) => {
                      const { key, ...optionProps } = props;
                      return (
                        <li key={option.id ?? key} {...optionProps}>
                          <Typography
                            noWrap
                            sx={{
                              fontSize: 12,
                              color: "var(--admin-text)",
                              flex: 1,
                              minWidth: 0,
                              textAlign: "right",
                            }}
                          >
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
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        size="small"
                        required
                        label="حساب درخت"
                        placeholder={
                          formExpenseType === "سرمایه"
                            ? "انتخاب حساب سرمایه‌ای / اموال..."
                            : "انتخاب حساب هزینه جاری..."
                        }
                        sx={compactDialogFieldSx}
                      />
                    )}
                  />
                ) : (
                  <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11.5 }}>
                    ابتدا هزینه یا سرمایه را انتخاب کنید تا زیرمجموعه‌های درخت نمایش داده شود
                  </Typography>
                )
              ) : null}
              <DocumentVatFields
                enabled={vatEnabled}
                value={vatForm}
                onChange={setVatForm}
                baseAmount={parseAmountInput(amount) || 0}
                compact
              />
              <DocumentPaymentFields
                value={paymentForm}
                onChange={setPaymentForm}
                totalAmount={purchaseVatPayable(
                  parseAmountInput(amount) || 0,
                  vatEnabled ? vatForm : emptyPurchaseVatForm(),
                )}
                compact
              />
              </>
              ) : (
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                  بعد از ادامه، ردیف‌ها را با فی، تعداد و تفصیل وارد می‌کنید.
                </Typography>
              )}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: editingExpense ? "1.35fr 0.65fr" : "1fr" },
                  gap: 1,
                  alignItems: "start",
                }}
              >
                <BeneficiarySelect
                  value={beneficiaryId}
                  initialOption={beneficiaryOption}
                  compact={Boolean(editingExpense)}
                  onChange={(id, option) => {
                    setBeneficiaryId(id);
                    setBeneficiaryOption(option);
                  }}
                />
                {editingExpense ? (
                  <TextField
                    size="small"
                    label="نام ثبت‌کننده"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    fullWidth
                    sx={compactDialogFieldSx}
                  />
                ) : null}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions
            sx={{
              px: 2,
              py: 1,
              borderTop: "1px solid var(--admin-border)",
              gap: 0.75,
            }}
          >
            <Button
              size="small"
              onClick={() => {
                setOpenForm(false);
                resetForm();
                leaveToReturnPage();
              }}
              sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}
            >
              انصراف
            </Button>
            <Button
              size="small"
              variant="contained"
              disabled={saving}
              onClick={() => void handleSave()}
              sx={{
                backgroundColor: "var(--admin-accent)",
                fontSize: 12,
                px: 2,
                "&:hover": { backgroundColor: "var(--admin-accent-hover)" },
              }}
            >
              {saving ? "..." : editingExpense ? "ذخیره" : expenseKind === "detailed" ? "ادامه" : "ثبت"}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={openDeleteDialog}
          onClose={() => {
            if (saving) return;
            setOpenDeleteDialog(false);
            setDeletingExpense(null);
          }}
          PaperProps={{
            sx: {
              backgroundColor: "var(--admin-surface)",
              borderRadius: "12px",
              border: "1px solid var(--admin-border)",
            },
          }}
        >
          <DialogTitle sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15 }}>حذف هزینه</DialogTitle>
          <DialogContent>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
              {deletingExpense
                ? `«${deletingExpense.title}» به مبلغ ${formatNumber(expenseAmount(deletingExpense))} تومان حذف شود؟`
                : "این هزینه حذف شود؟"}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 1.5 }}>
            <Button
              size="small"
              disabled={saving}
              onClick={() => {
                setOpenDeleteDialog(false);
                setDeletingExpense(null);
              }}
              sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}
            >
              انصراف
            </Button>
            <Button
              size="small"
              variant="contained"
              disabled={saving}
              onClick={() => void handleDelete()}
              sx={{ backgroundColor: "var(--admin-error)", fontSize: 12, "&:hover": { backgroundColor: "var(--admin-error-hover)" } }}
            >
              حذف
            </Button>
          </DialogActions>
        </Dialog>

        <BottomSheet
          open={openFilterSheet}
          title={
            <Typography sx={{ color: "var(--admin-text)", fontSize: 14, fontWeight: 700 }}>فیلتر هزینه‌ها</Typography>
          }
          onClose={() => setOpenFilterSheet(false)}
        >
          <Box sx={{ px: 1.5, pt: 1, pb: 1.5 }}>
            <Box sx={{ mb: 1 }}>
              <BeneficiarySelect
                value={filterBeneficiaryId}
                initialOption={filterBeneficiaryOption}
                onChange={(id, option) => {
                  setFilterBeneficiaryId(id);
                  setFilterBeneficiaryOption(option);
                  setCurrentPage(1);
                }}
                label="ذینفع"
                allowRegister={false}
              />
            </Box>
            <FilterChipRow
              label="نوع"
              value={expenseTypeFilter}
              options={[
                ["all", "همه"],
                ["جاری", "جاری"],
                ["سرمایه", "سرمایه"],
              ]}
              onChange={(value) => {
                setExpenseTypeFilter(value as "all" | "جاری" | "سرمایه");
                setCurrentPage(1);
              }}
            />
            <FilterChipRow
              label="اعتبار"
              value={creditSourceFilter}
              options={[
                ["none", "بدون مصرف اعتبار"],
                ["all", "همه"],
                ["loyalty_purchase", EXPENSE_CREDIT_SOURCE_LABELS.loyalty_purchase],
                ["purchase_return", EXPENSE_CREDIT_SOURCE_LABELS.purchase_return],
                ["manual", EXPENSE_CREDIT_SOURCE_LABELS.manual],
              ]}
              onChange={(value) => {
                setCreditSourceFilter(value as ExpenseCreditSource | "all" | "none");
                setCurrentPage(1);
              }}
            />
            <FilterChipRow
              label="تاریخ"
              value={filterMode || "all"}
              options={[
                ["all", "همه"],
                ["today", "امروز"],
                ["week", "هفته"],
                ["month", "ماه"],
                ["year", "سال"],
                ["range", "بازه"],
              ]}
              onChange={(value) => {
                setCurrentPage(1);
                if (value === "all") {
                  setFilterMode(null);
                  setDateRange([]);
                } else {
                  setFilterMode(value as "today" | "week" | "month" | "year" | "range");
                  if (value !== "range") setDateRange([]);
                }
              }}
            />
            {filterMode === "range" && (
              <Box sx={{ mb: 1.5 }}>
                <DatePicker
                  value={dateRange}
                  onChange={(dates: any) => {
                    setDateRange(dates);
                    if (dates.length === 2) {
                      setFilterMode("range");
                      setCurrentPage(1);
                    }
                  }}
                  range
                  calendar={persian}
                  locale={persian_fa}
                  calendarPosition="bottom-right"
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    backgroundColor: "var(--admin-surface-alt)",
                    borderRadius: "8px",
                    border: "1px solid var(--admin-border)",
                    color: "var(--admin-text)",
                    fontSize: 13,
                  }}
                />
              </Box>
            )}
            <Box sx={{ display: "flex", gap: 1 }}>
              <Button
                size="small"
                variant="outlined"
                fullWidth
                onClick={() => {
                  setFilterMode(null);
                  setDateRange([]);
                  setExpenseTypeFilter("all");
                  setFilterBeneficiaryId("");
                  setFilterBeneficiaryOption(null);
                  setCreditSourceFilter("none");
                  setCurrentPage(1);
                  setOpenFilterSheet(false);
                }}
                sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)", fontSize: 12 }}
              >
                پاک کردن
              </Button>
              <Button
                size="small"
                variant="contained"
                fullWidth
                onClick={() => setOpenFilterSheet(false)}
                sx={{ backgroundColor: "var(--admin-accent)", fontSize: 12, "&:hover": { backgroundColor: "var(--admin-accent-hover)" } }}
              >
                اعمال
              </Button>
            </Box>
          </Box>
        </BottomSheet>

        <Dialog
          open={creditHelpOpen}
          onClose={() => setCreditHelpOpen(false)}
          fullWidth
          maxWidth="sm"
          PaperProps={{
            sx: {
              backgroundColor: "var(--admin-surface)",
              borderRadius: "12px",
              border: "1px solid var(--admin-border)",
            },
          }}
        >
          <DialogTitle sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15, py: 1.5 }}>
            چه موقع هزینه ساخته می‌شود
          </DialogTitle>
          <DialogContent>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 1.25 }}>
              این ردیف‌ها نسیه و بدون حساب فروشگاه هستند؛ از موجودی نقد و تنخواه کم نمی‌شوند.
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <StyledTableCell align="right">منبع</StyledTableCell>
                  <StyledTableCell align="right">عنوان در لیست</StyledTableCell>
                  <StyledTableCell align="right">سود / آمار هزینه</StyledTableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <StyledTableRow>
                  <StyledTableCell align="right">خرج شدن اعتبار در خرید</StyledTableCell>
                  <StyledTableCell align="right">اعتبار مشتری — مصرف اعتبار در خرید #…</StyledTableCell>
                  <StyledTableCell align="right">بله (هزینه جاری)</StyledTableCell>
                </StyledTableRow>
                <StyledTableRow>
                  <StyledTableCell align="right">افزایش دستی اعتبار</StyledTableCell>
                  <StyledTableCell align="right">تا خرج شدن در خرید، در لیست نیست</StyledTableCell>
                  <StyledTableCell align="right">خیر</StyledTableCell>
                </StyledTableRow>
                <StyledTableRow>
                  <StyledTableCell align="right">برگشت خرید</StyledTableCell>
                  <StyledTableCell align="right">نوع برگشت — خارج از لیست هزینه‌ها</StyledTableCell>
                  <StyledTableCell align="right">خیر</StyledTableCell>
                </StyledTableRow>
              </TableBody>
            </Table>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mt: 1.5 }}>
              افزایش دستی و برگشت خرید تا وقتی در یک خرید خرج نشوند هزینه نیستند. همان لحظهٔ استفاده، ردیف مصرف اعتبار در این لیست می‌آید و از سود کم می‌شود. اعتباری که از برگشت شارژ شده روش پرداخت است و از سود کم نمی‌شود.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 1.5 }}>
            <Button
              size="small"
              onClick={() => setCreditHelpOpen(false)}
              sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}
            >
              بستن
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={clearCheques.length > 0}
          onClose={() => {
            if (clearingCheque) return;
            setClearCheques([]);
            setClearChequeId("");
          }}
          maxWidth="xs"
          fullWidth
          PaperProps={{
            sx: {
              backgroundColor: "var(--admin-surface)",
              borderRadius: "12px",
              border: "1px solid var(--admin-border)",
              direction: "rtl",
            },
          }}
        >
          <DialogTitle sx={{ color: "var(--admin-text)", textAlign: "center", fontSize: 16 }}>
            وصول چک
          </DialogTitle>
          <DialogContent>
            {(() => {
              const selected = clearCheques.find((item) => item.id === clearChequeId) ?? clearCheques[0];
              if (!selected) return null;
              return (
                <>
                  <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13, textAlign: "center", mb: 1.5 }}>
                    چک {selected.cheque_number || selected.id} به مبلغ {formatNumber(parseAmount(selected.amount))} تومان
                    وصول شود و از حساب انتخاب‌شده کسر گردد.
                  </Typography>
                  {clearCheques.length > 1 ? (
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="چک"
                      value={selected.id}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        setClearChequeId(nextId);
                        const next = clearCheques.find((item) => item.id === nextId);
                        const account = Number(next?.shop_account_id);
                        if (Number.isFinite(account) && account > 0) setClearAccountId(account);
                      }}
                      sx={{ ...fieldSx, mb: 1.5 }}
                    >
                      {clearCheques.map((item) => (
                        <MenuItem key={item.id} value={item.id}>
                          {item.cheque_number || item.id}
                          {item.bank_name ? ` — ${item.bank_name}` : ""}
                        </MenuItem>
                      ))}
                    </TextField>
                  ) : null}
                  <Box sx={{ mb: 1.5 }}>
                    <ShopAccountSelect
                      value={clearAccountId}
                      onChange={setClearAccountId}
                      required
                      label="حساب برداشت"
                      helperText="حساب بانکی، تنخواه یا صندوق"
                    />
                  </Box>
                  <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 0.5 }}>
                    تاریخ وصول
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
                      style={{ width: "100%", height: 40, borderRadius: 8 }}
                    />
                  </Box>
                </>
              );
            })()}
          </DialogContent>
          <DialogActions sx={{ justifyContent: "center", gap: 1, pb: 2 }}>
            <Button
              onClick={() => {
                setClearCheques([]);
                setClearChequeId("");
              }}
              disabled={clearingCheque}
              sx={{ color: "var(--admin-text)" }}
            >
              انصراف
            </Button>
            <Button
              variant="contained"
              disabled={clearingCheque || clearAccountId === "" || clearChequeId === ""}
              onClick={() => {
                void (async () => {
                  if (clearChequeId === "" || clearAccountId === "") return;
                  setClearingCheque(true);
                  try {
                    const body: Record<string, unknown> = { shop_account_id: clearAccountId };
                    const payload = dateObjectToPayload(clearDate);
                    if (payload) body.clear_date = payload;
                    const res = await FetchWithJwtClient("POST", `/api/cheques/${clearChequeId}/clear`, body);
                    if (res?.hasError) {
                      toast.error(getApiErrorMessage(res, "خطا در وصول چک"));
                      return;
                    }
                    toast.success(typeof res?.message === "string" ? res.message : "چک وصول شد و از حساب کسر شد");
                    setClearCheques([]);
                    setClearChequeId("");
                    await fetchExpenses();
                  } finally {
                    setClearingCheque(false);
                  }
                })();
              }}
              sx={{ bgcolor: "var(--admin-accent)", "&:hover": { bgcolor: "var(--admin-accent-hover)" } }}
              startIcon={clearingCheque ? <CircularProgress size={16} color="inherit" /> : undefined}
            >
              تایید وصول
            </Button>
          </DialogActions>
        </Dialog>

        <DocumentPaymentSettleDialog
          open={!!settleExpense}
          kind="expense"
          documentId={settleExpense?.id ?? null}
          remainingAmount={documentCreditRemaining(settleExpense)}
          advanceAvailable={Number(settleExpense?.beneficiary_advance_available) || 0}
          onClose={() => setSettleExpense(null)}
          onSuccess={() => {
            setSettleExpense(null);
            void fetchExpenses();
          }}
        />

        <ExpenseDetailsDialog
          open={!!detailsExpense || createDetailsOpen}
          expense={detailsExpense}
          createDraft={detailsExpense ? null : createHeader}
          onClose={() => {
            if (createDetailsOpen) {
              setCreateDetailsOpen(false);
              setCreateHeader(null);
              resetForm();
              return;
            }
            setDetailsExpense(null);
          }}
          onSaved={() => {
            void fetchExpenses();
          }}
        />

        <Dialog
          open={!!convertingExpense}
          onClose={() => setConvertingExpense(null)}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>انتقال به فاکتور</DialogTitle>
          <DialogContent>
            <Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>
              «{convertingExpense?.title}» به فاکتور خرید منتقل شود؟ ردیف‌ها به‌صورت هزینه یا سرمایه می‌مانند و وارد انبار نمی‌شوند.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button size="small" onClick={() => setConvertingExpense(null)}>انصراف</Button>
            <Button
              size="small"
              variant="contained"
              disabled={saving}
              onClick={() => {
                void (async () => {
                  if (!convertingExpense) return;
                  const token = tokenCode();
                  if (!token) return;
                  setSaving(true);
                  try {
                    const res = await FetchWithJwtClient(
                      "POST",
                      `/api/expenses/${convertingExpense.id}/convert-to-invoice`,
                      token,
                    );
                    if (!res || res.hasError) {
                      toast.error(getApiErrorMessage(res, "انتقال انجام نشد"));
                      return;
                    }
                    toast.success(typeof res.message === "string" ? res.message : "به فاکتور منتقل شد");
                    setConvertingExpense(null);
                    await fetchExpenses();
                  } finally {
                    setSaving(false);
                  }
                })();
              }}
            >
              انتقال
            </Button>
          </DialogActions>
        </Dialog>

        <ToastContainer autoClose={3000} position="bottom-right" />
      </Container>
    </Box>
  );
}
