"use client";
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { readDocumentOpenRequest } from '@/app/lib/documentReturn';
import { 
  Box, 
  Container, 
  Typography, 
  Button, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper, 
  IconButton, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  CircularProgress,
  Pagination,
  RadioGroup,
  FormControlLabel,
  Radio,
  Card,
  CardContent,
  InputAdornment
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { tableCellClasses } from '@mui/material/TableCell';
import tokenCode from '@/app/coponent/tokenCode';
import { FetchWithJwtClient } from '@/app/coponent/fetchWithJwtClient';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Link from 'next/link';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import FilterListIcon from '@mui/icons-material/FilterList';
import ReceiptIcon from '@mui/icons-material/Receipt';
import SearchIcon from '@mui/icons-material/Search';
import BeneficiarySelect from '@/app/admin/BeneficiarySelect';
import DocumentPaymentFields from '@/app/admin/DocumentPaymentFields';
import DocumentVatFields from '@/app/admin/DocumentVatFields';
import { DocumentPaymentChips, documentNeedsSettle } from '@/app/admin/DocumentPaymentBadge';
import DocumentPaymentSettleDialog from '@/app/admin/DocumentPaymentSettleDialog';
import InvoiceDetailsDialog, { invoiceShopNumber, invoiceUsesItemAmount, type InvoiceCreateDraft, type InvoiceRecord } from '@/app/admin/invoices/InvoiceDetailsDialog';
import InvoicePayableChangeFields, {
  buildPayableDeltaPayload,
  payableChange,
} from '@/app/admin/invoices/InvoicePayableChangeFields';
import InvoiceImageDialog, { getInvoiceImageUrl } from '@/app/admin/invoices/InvoiceImageDialog';
import { beneficiaryFromRecord, beneficiaryPayload, formatBeneficiaryLabel, type Beneficiary } from '@/app/lib/beneficiaries';
import {
  buildDocumentPaymentPayload,
  documentCreditRemaining,
  documentPaymentLabel,
  emptyDocumentPaymentForm,
  formFromDocumentPayment,
  type DocumentPaymentFormState,
} from '@/app/lib/documentPayments';
import {
  asPurchaseVatEnabled,
  buildPurchaseVatPayload,
  emptyPurchaseVatForm,
  purchaseVatFromDocument,
  purchaseVatPayable,
  PURCHASE_VAT_SETTING_KEY,
  type PurchaseVatFormState,
} from '@/app/lib/purchaseVat';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import BottomSheet from "@/app/coponent/BottomSheet";
import { dateObjectToPayload, parseJalaliDateString, todayJalaliDateObject } from "@/app/lib/cheques";
import { CHEQUE_DATE_PICKER_Z, chequeDatePickerBoxSx } from "@/app/admin/cheques/ChequeFormSheet";

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: "600",
    fontSize: "12px",
    padding: "8px 10px",
    whiteSpace: "nowrap",
    textAlign: "center",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "7px 10px",
    textAlign: "center",
    "& .MuiTypography-root": { fontSize: 12 },
  },
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  backgroundColor: "var(--admin-surface)",
  '&:nth-of-type(even)': {
    backgroundColor: "var(--admin-surface-alt)",
  },
  '&:hover': {
    backgroundColor: "var(--admin-menu-hover)",
  },
  '&:last-child td, &:last-child th': {
    border: 0,
  },
}));

type Invoice = InvoiceRecord;

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('fa-IR').format(num);
};

function parseAmountInput(value: string): number {
  const cleaned = String(value ?? "")
    .replace(/,/g, "")
    .replace(/٬/g, "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function printInvoiceList(input: { title: string; total: number; rows: Invoice[] }) {
  const body = input.rows
    .map((invoice) => {
      const beneficiary = formatBeneficiaryLabel(beneficiaryFromRecord(invoice)) || "—";
      return `<tr>
        <td>${escapeHtml(formatNumber(invoiceShopNumber(invoice) || 0))}</td>
        <td>${escapeHtml(invoice.title || "—")}</td>
        <td>${escapeHtml(formatNumber(invoicePayable(invoice)))}</td>
        <td>${escapeHtml(documentPaymentLabel(invoice))}</td>
        <td>${escapeHtml(invoice.description || "—")}</td>
        <td>${escapeHtml(invoice.date || "—")}</td>
        <td>${escapeHtml(beneficiary)}</td>
        <td>${escapeHtml(invoice.user_name || "—")}</td>
      </tr>`;
    })
    .join("");
  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(input.title)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 16px; }
    h1 { font-size: 18px; margin: 0 0 4px; }
    .meta { font-size: 12px; color: #555; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #ccc; padding: 5px 6px; text-align: center; }
    th { background: #f3f5f8; }
    tfoot td { font-weight: 800; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(input.title)}</h1>
  <div class="meta">${escapeHtml(formatNumber(input.rows.length))} مورد · جمع ${escapeHtml(formatNumber(input.total))} تومان</div>
  <table>
    <thead>
      <tr>
        <th>شماره</th><th>عنوان</th><th>مبلغ</th><th>پرداخت</th><th>توضیحات</th><th>تاریخ</th><th>ذینفع</th><th>کاربر</th>
      </tr>
    </thead>
    <tbody>${body || `<tr><td colspan="8">فاکتوری نیست</td></tr>`}</tbody>
    <tfoot>
      <tr><td colspan="2">جمع</td><td>${escapeHtml(formatNumber(input.total))}</td><td colspan="5"></td></tr>
    </tfoot>
  </table>
</body>
</html>`;
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:800px;height:600px;border:0;opacity:0;pointer-events:none;z-index:-1";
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

function invoicePayable(invoice?: Invoice | null): number {
  if (!invoice) return 0;
  const payable = Number(invoice.payable_amount);
  if (Number.isFinite(payable)) return Math.max(0, Math.round(payable));
  const base = Number(invoice.amount) || 0;
  const vat = Number(invoice.vat_amount) || 0;
  const discount = Number(invoice.discount_amount) || 0;
  return Math.max(0, Math.round(base + vat - discount));
}

function formatAmountInput(value: string): string {
  const digitsOnly = String(value ?? "").replace(/[^\d۰-۹٠-٩]/g, "");
  if (!digitsOnly) return "";
  const num = parseAmountInput(digitsOnly);
  if (!Number.isFinite(num)) return "";
  return formatNumber(num);
}

const compactFieldSx = {
  '& .MuiOutlinedInput-root': {
    color: 'var(--admin-text)',
    fontSize: 13,
    direction: 'rtl',
    '& fieldset': { borderColor: 'var(--admin-border)' },
    '&:hover fieldset': { borderColor: 'var(--admin-accent)' },
    '&.Mui-focused fieldset': { borderColor: 'var(--admin-accent)' },
  },
  '& .MuiInputLabel-root': {
    color: 'var(--admin-text-muted)',
    fontSize: 13,
    right: 14,
    left: 'auto',
    transformOrigin: 'top right',
  },
  '& .MuiInputLabel-shrink': {
    transform: 'translate(-14px, -9px) scale(0.75)',
  },
  '& .MuiInputBase-input': {
    py: '8px',
    fontSize: 13,
    textAlign: 'right',
    direction: 'rtl',
  },
} as const;

function getApiErrorMessage(res: any, fallback: string): string {
  if (!res) return fallback;
  if (typeof res.message === 'string') return res.message;
  if (typeof res.error === 'string') return res.error;
  if (typeof res.errorText === 'string') {
    try {
      const parsed = JSON.parse(res.errorText);
      if (typeof parsed.message === 'string') return parsed.message;
      if (typeof parsed.error === 'string') return parsed.error;
    } catch {
      if (res.errorText && res.errorText !== 'fetch failed') return res.errorText;
    }
  }
  return fallback;
}

export default function InvoicesPage() {
  const searchParams = useSearchParams();
  const fetchGenRef = useRef(0);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalAmount, setTotalAmount] = useState(0);
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openFilterSheet, setOpenFilterSheet] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [detailsInvoice, setDetailsInvoice] = useState<Invoice | null>(null);
  const [imageInvoice, setImageInvoice] = useState<Invoice | null>(null);
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<number | null>(null);
  const [convertingInvoice, setConvertingInvoice] = useState<Invoice | null>(null);
  const [converting, setConverting] = useState(false);
  
  // Form states
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paymentForm, setPaymentForm] = useState<DocumentPaymentFormState>(emptyDocumentPaymentForm);
  const [deltaPaymentForm, setDeltaPaymentForm] = useState<DocumentPaymentFormState>(emptyDocumentPaymentForm);
  const [vatForm, setVatForm] = useState<PurchaseVatFormState>(emptyPurchaseVatForm);
  const [vatEnabled, setVatEnabled] = useState(false);
  const [settleInvoice, setSettleInvoice] = useState<Invoice | null>(null);
  const [beneficiaryId, setBeneficiaryId] = useState<number | "">("");
  const [beneficiaryOption, setBeneficiaryOption] = useState<Beneficiary | null>(null);
  const [invoiceKind, setInvoiceKind] = useState<"overall" | "detailed">("overall");
  const [headerDiscount, setHeaderDiscount] = useState("");
  const [createDetailsOpen, setCreateDetailsOpen] = useState(false);
  const [createHeader, setCreateHeader] = useState<InvoiceCreateDraft | null>(null);
  const [invoiceDate, setInvoiceDate] = useState<DateObject | null>(() => todayJalaliDateObject());
  
  // Filter states
  const [filterMode, setFilterMode] = useState<'today' | 'week' | 'month' | 'year' | 'range' | null>(null);
  const [dateRange, setDateRange] = useState<any>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [printing, setPrinting] = useState(false);
  const [filterBeneficiaryId, setFilterBeneficiaryId] = useState<number | "">(() => {
    const id = Number(searchParams.get("beneficiary_id"));
    return Number.isFinite(id) && id > 0 ? id : "";
  });
  const [filterBeneficiaryOption, setFilterBeneficiaryOption] = useState<Beneficiary | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchInvoices();
  }, [filterMode, dateRange, searchQuery, currentPage, perPage, filterBeneficiaryId]);

  useEffect(() => {
    const token = tokenCode();
    if (!token) return;
    void FetchWithJwtClient("GET", `/api/settings/${PURCHASE_VAT_SETTING_KEY}`, token).then((res) => {
      if (!res || res.hasError) return;
      setVatEnabled(asPurchaseVatEnabled(res.value ?? res?.data?.value));
    });
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery) return;
    const timer = window.setTimeout(() => {
      setCurrentPage(1);
      setSearchQuery(trimmed);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchQuery]);

  useEffect(() => {
    const id = Number(searchParams.get("beneficiary_id"));
    if (Number.isFinite(id) && id > 0) {
      setFilterBeneficiaryId((prev) => (prev === id ? prev : id));
    }
  }, [searchParams]);

  // باز شدن مستقیم یک فاکتور (از گردش مالی مشتری) و برگشت به همان صفحه بعد از بستن
  const router = useRouter();
  const returnToRef = useRef<string | null>(null);

  useEffect(() => {
    const { id: openId, returnTo } = readDocumentOpenRequest();
    if (!openId) return;
    returnToRef.current = returnTo;
    let cancelled = false;
    void FetchWithJwtClient('GET', `/api/invoices/${openId}`, tokenCode()).then((res) => {
      if (cancelled) return;
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, 'فاکتور پیدا نشد'));
        if (returnTo) router.replace(returnTo);
        return;
      }
      setDetailsInvoice((res.data ?? res) as Invoice);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeDetails = () => {
    setDetailsInvoice(null);
    const returnTo = returnToRef.current;
    if (returnTo) {
      returnToRef.current = null;
      router.push(returnTo);
    }
  };

  const buildUrl = (page = currentPage, pageSize = perPage) => {
    let url = "/api/invoices";
    const params: string[] = [];

    params.push(`per_page=${pageSize}`);
    params.push(`page=${page}`);

    // Add time filter
    if (filterMode === 'range' && dateRange.length === 2) {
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
      const fromDateStr = encodeURIComponent(JSON.stringify(from_date));
      const toDateStr = encodeURIComponent(JSON.stringify(to_date));
      params.push(`filter=range&from_date=${fromDateStr}&to_date=${toDateStr}`);
    } else if (filterMode === 'today') {
      params.push("filter=today");
    } else if (filterMode === 'week') {
      params.push("filter=week");
    } else if (filterMode === 'month') {
      params.push("filter=month");
    } else if (filterMode === 'year') {
      params.push("filter=year");
    }

    // Add search filter
    if (searchQuery.trim()) {
      const searchFilter = {
        title: searchQuery,
        description: searchQuery,
        user_name: searchQuery,
        number: searchQuery,
        item_title: searchQuery,
      };
      params.push(`searchFilterModel=${encodeURIComponent(JSON.stringify(searchFilter))}`);
    }

    if (filterBeneficiaryId !== "") {
      params.push(`beneficiary_id=${filterBeneficiaryId}`);
    }

    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    return url;
  };

  const fetchInvoices = async () => {
    const gen = ++fetchGenRef.current;
    try {
      setLoading(true);
      const url = buildUrl();
      const token = tokenCode();
      if (!token) {
        toast.error('لطفاً وارد شوید');
        if (gen === fetchGenRef.current) {
          setInvoices([]);
          setTotalAmount(0);
        }
        return;
      }

      const res = await FetchWithJwtClient('GET', url, token);
      if (gen !== fetchGenRef.current) return;

      if (!res || res.hasError) {
        console.error("Error fetching invoices:", res);
        toast.error(getApiErrorMessage(res, 'خطا در دریافت فاکتورها'));
        setInvoices([]);
        setTotalAmount(0);
      } else if (res.data && Array.isArray(res.data)) {
        setInvoices(res.data);
        setTotalPages(res.last_page || 1);
        setTotalCount(res.total || res.data.length);
        if (res.current_page) {
          setCurrentPage(res.current_page);
        }
        if (res.total_amount !== undefined) {
          setTotalAmount(res.total_amount);
        } else {
          const pageTotal = res.data.reduce(
            (sum: number, invoice: Invoice) => sum + invoicePayable(invoice),
            0
          );
          setTotalAmount(pageTotal);
        }
      } else {
        const data = Array.isArray(res) ? res : [];
        setInvoices(data);
        setTotalPages(1);
        setTotalCount(data.length);
        const total = data.reduce((sum: number, invoice: Invoice) => sum + invoicePayable(invoice), 0);
        setTotalAmount(total);
        if (!Array.isArray(res) && res.total_amount !== undefined) {
          setTotalAmount(res.total_amount);
        }
      }
    } catch (error) {
      if (gen !== fetchGenRef.current) return;
      console.error("Error fetching invoices:", error);
      toast.error("خطا در دریافت فاکتورها");
      setInvoices([]);
      setTotalAmount(0);
    } finally {
      if (gen === fetchGenRef.current) setLoading(false);
    }
  };

  const handleCreateInvoice = async () => {
    if (!title.trim()) {
      toast.error("لطفاً عنوان را وارد کنید");
      return;
    }

    const date = dateObjectToPayload(invoiceDate) ?? dateObjectToPayload(todayJalaliDateObject());
    const dateText = date
      ? `${date.year}/${String(date.month).padStart(2, "0")}/${String(date.day).padStart(2, "0")}`
      : undefined;

    if (invoiceKind === "detailed") {
      setCreateHeader({
        title: title.trim(),
        description: description.trim() || undefined,
        date: dateText,
        invoice_date: date ?? undefined,
        beneficiary_id: beneficiaryId,
        beneficiary_label: beneficiaryOption?.name || "",
      });
      setOpenCreateDialog(false);
      setCreateDetailsOpen(true);
      return;
    }

    if (!amount.trim()) {
      toast.error("لطفاً مبلغ را وارد کنید");
      return;
    }

    const amountNum = parseAmountInput(amount);
    console.log("AMOUNT DEBUG:", {
      amount,
      amountNum,
      headerDiscount,
      vatEnabled,
      vatForm,
    });
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("مبلغ باید یک عدد مثبت باشد");
      return;
    }

    try {
      const data: Record<string, unknown> = {
        amount: amountNum,
        title: title.trim(),
        description: description.trim() || undefined
      };
      if (date) {
        data.invoice_date = date;
        data.date = dateText;
      }
      Object.assign(data, beneficiaryPayload(beneficiaryId));
      Object.assign(data, buildPurchaseVatPayload(amountNum, vatForm, vatEnabled));
      const gross = purchaseVatPayable(amountNum, vatEnabled ? vatForm : emptyPurchaseVatForm());
      const parsedDiscount = parseAmountInput(headerDiscount);

      const discountNum = headerDiscount.trim() === ""
        ? 0
        : Number.isFinite(parsedDiscount)
          ? Math.max(0, Math.round(parsedDiscount))
          : 0;
      if (discountNum > gross) {
        toast.error("تخفیف از جمع مبلغ و ارزش افزوده بیشتر است");
        return;
      }
      data.discount_amount = discountNum;
      const payable = Math.max(0, gross - discountNum);
      console.log("PAYMENT CALCULATION:", {
        amountNum,
        gross,
        discountNum,
        payable,
        paymentForm,
      });
      const payment = buildDocumentPaymentPayload(paymentForm, payable);
      if (payment.error) {
        toast.error(payment.error);
        return;
      }
      Object.assign(data, payment.payload);

      const token = tokenCode();
      if (!token) {
        toast.error('لطفاً وارد شوید');
        return;
      }

      const res = await FetchWithJwtClient('POST', '/api/invoices', data);
      
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, 'خطا در ثبت فاکتور'));
      } else {
        toast.success("فاکتور با موفقیت ثبت شد");
        setOpenCreateDialog(false);
        resetForm();
        fetchInvoices();
      }
    } catch (error) {
      console.error("Error creating invoice:", error);
      toast.error("خطا در ثبت فاکتور");
    }
  };

  const handleEditInvoice = async () => {
    if (!editingInvoice || !title.trim()) {
      toast.error("لطفاً عنوان را وارد کنید");
      return;
    }

    const usesItemAmount = invoiceUsesItemAmount(editingInvoice);
    const amountNum = parseAmountInput(amount);
    if (!usesItemAmount && (isNaN(amountNum) || amountNum <= 0)) {
      toast.error("مبلغ باید یک عدد مثبت باشد");
      return;
    }

    const date = dateObjectToPayload(invoiceDate);
    if (!date) {
      toast.error("لطفاً تاریخ را وارد کنید");
      return;
    }
    const dateText = `${date.year}/${String(date.month).padStart(2, "0")}/${String(date.day).padStart(2, "0")}`;

    try {
      const data: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        date: dateText,
        invoice_date: date,
        ...beneficiaryPayload(beneficiaryId),
      };
      if (!usesItemAmount) {
        data.amount = amountNum;
        Object.assign(data, buildPurchaseVatPayload(amountNum, vatForm, vatEnabled));
        const gross = purchaseVatPayable(amountNum, vatEnabled ? vatForm : emptyPurchaseVatForm());
        const parsedDiscount = parseAmountInput(headerDiscount);

const discountNum = headerDiscount.trim() === ""
  ? 0
  : Number.isFinite(parsedDiscount)
    ? Math.max(0, Math.round(parsedDiscount))
    : 0;
        if (discountNum > gross) {
          toast.error("تخفیف از جمع مبلغ و ارزش افزوده بیشتر است");
          return;
        }
        data.discount_amount = discountNum;
        const nextPayable = Math.max(0, gross - discountNum);
        const amountDelta = payableChange(nextPayable, invoicePayable(editingInvoice));
        const payment = amountDelta > 0
          ? buildPayableDeltaPayload(deltaPaymentForm, amountDelta)
          : amountDelta < 0
            ? { payload: {} as Record<string, unknown> }
            : buildDocumentPaymentPayload(paymentForm, nextPayable);
        if (payment.error) {
          toast.error(payment.error);
          return;
        }
        Object.assign(data, payment.payload);
      }

      const token = tokenCode();
      if (!token) {
        toast.error('لطفاً وارد شوید');
        return;
      }

      const res = await FetchWithJwtClient('PUT', `/api/invoices/${editingInvoice.id}`, data);
      
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, 'خطا در ویرایش فاکتور'));
      } else {
        toast.success("فاکتور با موفقیت ویرایش شد");
        setOpenEditDialog(false);
        setEditingInvoice(null);
        resetForm();
        fetchInvoices();
      }
    } catch (error) {
      console.error("Error editing invoice:", error);
      toast.error("خطا در ویرایش فاکتور");
    }
  };

  const handleDeleteInvoice = async () => {
    if (!deletingInvoiceId) return;

    try {
      const token = tokenCode();
      if (!token) {
        toast.error('لطفاً وارد شوید');
        return;
      }

      const res = await FetchWithJwtClient('DELETE', `/api/invoices/${deletingInvoiceId}`, token);
      
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, 'خطا در حذف فاکتور'));
      } else {
        toast.success("فاکتور با موفقیت حذف شد");
        setOpenDeleteDialog(false);
        setDeletingInvoiceId(null);
        fetchInvoices();
      }
    } catch (error) {
      console.error("Error deleting invoice:", error);
      toast.error("خطا در حذف فاکتور");
    }
  };

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setDescription("");
    setPaymentForm(emptyDocumentPaymentForm());
    setVatForm(emptyPurchaseVatForm());
    setBeneficiaryId("");
    setBeneficiaryOption(null);
    setInvoiceDate(todayJalaliDateObject());
    setInvoiceKind("overall");
    setHeaderDiscount("");
  };

  const openEditDialogHandler = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setTitle(invoice.title);
    setAmount(formatNumber(invoice.amount));
    setDescription(invoice.description || "");
    setPaymentForm(formFromDocumentPayment(invoice));
    setDeltaPaymentForm(emptyDocumentPaymentForm());
    setVatForm(purchaseVatFromDocument(invoice));
    const beneficiary = beneficiaryFromRecord(invoice);
    setBeneficiaryId(beneficiary?.id ?? "");
    setBeneficiaryOption(beneficiary);
    setInvoiceDate(parseJalaliDateString(invoice.date) || todayJalaliDateObject());
    setHeaderDiscount(
      Number(invoice.discount_amount) > 0 ? formatAmountInput(String(Math.round(Number(invoice.discount_amount)))) : ""
    );
    setOpenEditDialog(true);
  };

  const openDeleteDialogHandler = (invoiceId: number) => {
    setDeletingInvoiceId(invoiceId);
    setOpenDeleteDialog(true);
  };

  const handleFilterChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value as 'today' | 'week' | 'month' | 'year' | 'range' | 'all';
    setCurrentPage(1);
    if (value === 'all') {
      setFilterMode(null);
      setDateRange([]);
    } else {
      setFilterMode(value);
      if (value !== 'range') {
        setDateRange([]);
      }
    }
  };

  const handleDateRangeChange = (dates: any) => {
    setDateRange(dates);
    if (dates.length === 2) {
      setFilterMode('range');
      setCurrentPage(1);
    }
  };

  const handleClearFilters = () => {
    setFilterMode(null);
    setDateRange([]);
    setFilterBeneficiaryId("");
    setFilterBeneficiaryOption(null);
    setCurrentPage(1);
    setOpenFilterSheet(false);
  };

  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    setCurrentPage(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = async () => {
    const token = tokenCode();
    if (!token) {
      toast.error("لطفاً وارد شوید");
      return;
    }
    setPrinting(true);
    try {
      const rows: Invoice[] = [];
      let page = 1;
      let lastPage = 1;
      do {
        const res = await FetchWithJwtClient("GET", buildUrl(page, 100), token);
        if (!res || res.hasError) {
          toast.error(getApiErrorMessage(res, "خطا در آماده‌سازی پرینت"));
          return;
        }
        const data = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
        rows.push(...(data as Invoice[]));
        lastPage = Number(res.last_page) || 1;
        page += 1;
      } while (page <= lastPage && page <= 30);

      const beneficiaryName = filterBeneficiaryOption
        ? formatBeneficiaryLabel(filterBeneficiaryOption)
        : formatBeneficiaryLabel(beneficiaryFromRecord(rows[0]));
      printInvoiceList({
        title: beneficiaryName ? `فاکتورهای ${beneficiaryName}` : "لیست فاکتورها",
        total: rows.reduce((sum, row) => sum + invoicePayable(row), 0),
        rows,
      });
    } catch (error) {
      console.error("Error printing invoices:", error);
      toast.error("خطا در پرینت فاکتورها");
    } finally {
      setPrinting(false);
    }
  };

  const hasActiveFilters = () => {
    return filterMode !== null || dateRange.length > 0 || filterBeneficiaryId !== "";
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: "var(--admin-bg-gradient)",
      paddingTop: { xs: '10px', md: '16px' },
      paddingBottom: { xs: '100px', md: '32px' },
      direction: 'rtl'
    }}>
      <Container maxWidth="xl" sx={{ px: { xs: 1.25, md: 2 } }}>
        {/* Header */}
        <Box sx={{ 
          marginBottom: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ReceiptIcon sx={{ 
              fontSize: 20, 
              color: 'var(--admin-accent)' 
            }} />
            <Typography sx={{ 
              fontSize: 16, 
              fontWeight: '700', 
              color: 'var(--admin-text)' 
            }}>
              فاکتورها
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 16 }} />}
              onClick={() => {
                resetForm();
                setOpenCreateDialog(true);
              }}
              sx={{
                backgroundColor: 'var(--admin-accent)',
                color: 'var(--admin-text)',
                '&:hover': {
                  backgroundColor: 'var(--admin-accent-hover)',
                },
                borderRadius: '8px',
                fontSize: 12,
                py: 0.5,
                px: 1.25,
                gap: '6px',
                '& .MuiButton-startIcon': { margin: 0 },
              }}
            >
              ثبت فاکتور
            </Button>
            
            <Button
              variant="outlined"
              size="small"
              disabled={printing || loading}
              onClick={() => void handlePrint()}
              sx={{
                color: "var(--admin-text)",
                borderColor: "var(--admin-border)",
                borderRadius: "8px",
                fontSize: 12,
                py: 0.5,
                px: 1.25,
              }}
            >
              {printing ? "..." : "پرینت"}
            </Button>

            <IconButton
              size="small"
              onClick={() => setOpenFilterSheet(true)}
              sx={{
                backgroundColor: hasActiveFilters() ? 'var(--admin-accent)' : 'var(--admin-surface)',
                color: 'var(--admin-text)',
                borderRadius: '8px',
                '&:hover': {
                  backgroundColor: hasActiveFilters() ? 'var(--admin-accent-hover)' : 'var(--admin-surface-alt)',
                }
              }}
            >
              <FilterListIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </Box>

        {/* Total Amount Card */}
        {!loading && (
          <Card sx={{ 
            backgroundColor: 'var(--admin-surface)',
            borderRadius: '10px',
            border: '1px solid var(--admin-border)',
            marginBottom: 1.5,
            boxShadow: 'none',
          }}>
            <CardContent sx={{ py: 1, px: 1.5, '&:last-child': { pb: 1 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 12 }}>
                  جمع کل
                </Typography>
                <Typography sx={{ 
                  color: 'var(--admin-accent)', 
                  fontSize: 14,
                  fontWeight: '700'
                }}>
                  {formatNumber(totalAmount)} تومان
                </Typography>
              </Box>
              {totalCount > 0 && (
                <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 11, mt: 0.25 }}>
                  {formatNumber(totalCount)} مورد
                </Typography>
              )}
            </CardContent>
          </Card>
        )}

        <TextField
          size="small"
          fullWidth
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const trimmed = searchInput.trim();
              if (trimmed !== searchQuery) {
                setCurrentPage(1);
                setSearchQuery(trimmed);
              }
            }
          }}
          placeholder="جستجو (عنوان، توضیح، کاربر، شماره فاکتور، اقلام)"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "var(--admin-text)", opacity: 0.55, fontSize: 20 }} />
              </InputAdornment>
            ),
          }}
          sx={{
            ...compactFieldSx,
            mb: 1.5,
            "& .MuiOutlinedInput-root": {
              ...compactFieldSx["& .MuiOutlinedInput-root"],
              backgroundColor: "var(--admin-surface)",
            },
          }}
        />

        {/* Invoices Table */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', padding: '32px' }}>
            <CircularProgress size={28} sx={{ color: 'var(--admin-accent)' }} />
          </Box>
        ) : invoices.length === 0 ? (
          <Box sx={{ 
            textAlign: 'center', 
            py: 5,
            backgroundColor: 'var(--admin-surface)',
            borderRadius: '10px',
            border: '1px solid var(--admin-border)'
          }}>
            <ReceiptIcon sx={{ 
              fontSize: 36, 
              color: 'var(--admin-text-secondary)', 
              mb: 1 
            }} />
            <Typography sx={{ 
              color: 'var(--admin-text-muted)', 
              fontSize: 13 
            }}>
              فاکتوری یافت نشد
            </Typography>
          </Box>
        ) : (
          <TableContainer 
            component={Paper} 
            sx={{ 
              backgroundColor: 'var(--admin-surface)',
              borderRadius: '10px',
              border: '1px solid var(--admin-border)',
              boxShadow: 'none',
              overflowX: 'auto'
            }}
          >
            <Table size="small" aria-label="invoices table">
              <TableHead>
                <TableRow>
                  <StyledTableCell align="center">شماره</StyledTableCell>
                  <StyledTableCell align="center">عنوان</StyledTableCell>
                  <StyledTableCell align="center">مبلغ</StyledTableCell>
                  <StyledTableCell align="center">پرداخت</StyledTableCell>
                  <StyledTableCell align="center">توضیحات</StyledTableCell>
                  <StyledTableCell align="center">تاریخ</StyledTableCell>
                  <StyledTableCell align="center">ذینفع</StyledTableCell>
                  <StyledTableCell align="center">کاربر</StyledTableCell>
                  <StyledTableCell align="center">عملیات</StyledTableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((invoice) => (
                  <StyledTableRow key={invoice.id}>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-text)', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                        {formatNumber(invoiceShopNumber(invoice) || 0)}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-text)', fontWeight: '600' }}>
                        {invoice.title}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-accent)', fontWeight: '700' }}>
                        {formatNumber(invoicePayable(invoice))} تومان
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <DocumentPaymentChips doc={invoice} />
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-text-muted)' }}>
                        {invoice.description || '-'}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-text-muted)' }}>
                        {invoice.date}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      {(() => {
                        const beneficiary = beneficiaryFromRecord(invoice);
                        if (!beneficiary) {
                          return <Typography sx={{ color: 'var(--admin-text-muted)' }}>—</Typography>;
                        }
                        return (
                          <Typography
                            component={Link}
                            href={`/admin/beneficiaries/${beneficiary.id}`}
                            sx={{ color: 'var(--admin-accent)', textDecoration: 'none', fontSize: 12 }}
                          >
                            {formatBeneficiaryLabel(beneficiary)}
                          </Typography>
                        );
                      })()}
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ color: 'var(--admin-text-muted)' }}>
                        {invoice.user_name}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">
                      <Box sx={{ display: 'flex', gap: '4px', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setDetailsInvoice(invoice)}
                          sx={{
                            color: 'var(--admin-text)',
                            borderColor: 'var(--admin-border)',
                            borderRadius: '6px',
                            fontSize: 11,
                            py: 0,
                            minHeight: 26,
                            px: 1,
                            '&:hover': {
                              borderColor: 'var(--admin-accent)',
                              backgroundColor: 'var(--admin-menu-hover)',
                            },
                          }}
                        >
                          جزئیات
                        </Button>
                        {documentNeedsSettle(invoice) ? (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => setSettleInvoice(invoice)}
                            sx={{
                              color: 'var(--admin-accent)',
                              borderColor: 'var(--admin-accent-border)',
                              borderRadius: '6px',
                              fontSize: 11,
                              py: 0,
                              minHeight: 26,
                              px: 1,
                            }}
                          >
                            تسویه
                          </Button>
                        ) : null}
                        <IconButton
                          size="small"
                          title="عکس فاکتور"
                          onClick={() => setImageInvoice(invoice)}
                          sx={{
                            color: getInvoiceImageUrl(invoice) ? 'var(--admin-accent)' : 'var(--admin-text-muted)',
                            '&:hover': {
                              backgroundColor: 'var(--admin-menu-hover)',
                            }
                          }}
                        >
                          <PhotoCameraIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          title="انتقال به هزینه"
                          onClick={() => setConvertingInvoice(invoice)}
                          sx={{
                            color: 'var(--admin-text-muted)',
                            '&:hover': { backgroundColor: 'var(--admin-menu-hover)' },
                          }}
                        >
                          <SwapHorizIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => openEditDialogHandler(invoice)}
                          sx={{
                            color: 'var(--admin-accent)',
                            '&:hover': {
                              backgroundColor: 'var(--admin-menu-hover)',
                            }
                          }}
                        >
                          <EditIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => openDeleteDialogHandler(invoice.id)}
                          sx={{
                            color: 'var(--admin-error)',
                            '&:hover': {
                              backgroundColor: 'var(--admin-error-bg)',
                            }
                          }}
                        >
                          <DeleteIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                    </StyledTableCell>
                  </StyledTableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {!loading && invoices.length > 0 && totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', marginTop: 1.5 }}>
            <Pagination
              count={totalPages}
              page={currentPage}
              onChange={handlePageChange}
              color="primary"
              size="small"
              sx={{
                '& .MuiPaginationItem-root': {
                  color: 'var(--admin-text)',
                  fontSize: 12,
                },
                '& .Mui-selected': {
                  backgroundColor: 'var(--admin-accent)',
                  color: 'var(--admin-text)',
                },
              }}
            />
          </Box>
        )}

        {/* Create Invoice Dialog */}
        <Dialog
          open={openCreateDialog}
          onClose={() => {
            setOpenCreateDialog(false);
            resetForm();
          }}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              backgroundColor: 'var(--admin-surface)',
              borderRadius: '12px',
              border: '1px solid var(--admin-border)',
              direction: 'rtl',
            }
          }}
        >
          <DialogTitle sx={{ color: 'var(--admin-text)', fontWeight: 700, fontSize: 14, py: 1, px: 2 }}>
            ثبت فاکتور خرید جدید
          </DialogTitle>
          <DialogContent sx={{ px: 2, pb: 1, pt: '8px !important' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1,
                alignItems: 'start',
              }}
            >
              <RadioGroup
                row
                value={invoiceKind}
                onChange={(e) => setInvoiceKind(e.target.value as "overall" | "detailed")}
                sx={{ gridColumn: '1 / -1', justifyContent: 'flex-start' }}
              >
                <FormControlLabel
                  value="overall"
                  control={<Radio size="small" sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                  label="فاکتور کلی"
                  sx={{ '& .MuiFormControlLabel-label': { fontSize: 13, color: 'var(--admin-text)' } }}
                />
                <FormControlLabel
                  value="detailed"
                  control={<Radio size="small" sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                  label="با جزئیات"
                  sx={{ '& .MuiFormControlLabel-label': { fontSize: 13, color: 'var(--admin-text)' } }}
                />
              </RadioGroup>
              <TextField
                size="small"
                label="عنوان"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                sx={compactFieldSx}
              />
              <Box
                sx={{
                  ...chequeDatePickerBoxSx,
                  '& .rmdp-input': {
                    ...chequeDatePickerBoxSx['& .rmdp-input'],
                    textAlign: 'right',
                    direction: 'rtl',
                  },
                }}
              >
                <DatePicker
                  value={invoiceDate}
                  onChange={(d) =>
                    setInvoiceDate(d && !Array.isArray(d) ? (d as DateObject) : null)
                  }
                  calendar={persian}
                  locale={persian_fa}
                  calendarPosition="bottom-right"
                  zIndex={CHEQUE_DATE_PICKER_Z}
                  portal
                  placeholder="تاریخ"
                  className="rmdp-mobile"
                  containerStyle={{ width: '100%' }}
                  style={{ width: '100%', height: 40, borderRadius: 8, textAlign: 'right', direction: 'rtl' }}
                />
              </Box>
              {invoiceKind === "overall" ? (
              <TextField
                size="small"
                label="مبلغ (بدون ارزش افزوده)"
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                required
                sx={compactFieldSx}
              />
              ) : <Box />}
              <BeneficiarySelect
                value={beneficiaryId}
                initialOption={beneficiaryOption}
                onChange={(id, option) => {
                  setBeneficiaryId(id);
                  setBeneficiaryOption(option);
                }}
                helperText=""
              />
              {invoiceKind === "overall" ? (
                <>
                  <TextField
                    size="small"
                    label="تخفیف"
                    type="text"
                    inputMode="numeric"
                    value={headerDiscount}
                    onChange={(e) => setHeaderDiscount(formatAmountInput(e.target.value))}
                    sx={compactFieldSx}
                  />
                  <DocumentVatFields
                    enabled={vatEnabled}
                    value={vatForm}
                    onChange={setVatForm}
                    baseAmount={parseAmountInput(amount) || 0}
                  />
                  <DocumentPaymentFields
                    value={paymentForm}
                    onChange={setPaymentForm}
                    totalAmount={Math.max(
                      0,
                      purchaseVatPayable(
                        parseAmountInput(amount) || 0,
                        vatEnabled ? vatForm : emptyPurchaseVatForm(),
                      ) - (parseAmountInput(headerDiscount) || 0),
                    )}
                  />
                </>
              ) : null}
              <TextField
                size="small"
                label="توضیحات"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                multiline
                minRows={2}
                sx={compactFieldSx}
              />
              <Typography
                sx={{
                  color: 'var(--admin-text-muted)',
                  fontSize: 11,
                  lineHeight: 1.5,
                  gridColumn: '1 / -1',
                  textAlign: 'right',
                }}
              >
                {invoiceKind === "overall"
                  ? "مبلغ همین‌جا اصل فاکتور است و تخفیف روی کل فاکتور اعمال می‌شود."
                  : "در مرحله بعد برای هر قلم مشخص کنید سرمایه، هزینه، کالای فروش، مواد مصرفی یا کالای اولیه است."}
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 2, py: 1, gap: 1 }}>
            <Button
              size="small"
              onClick={() => {
                setOpenCreateDialog(false);
                resetForm();
              }}
              sx={{ color: 'var(--admin-text-muted)', fontSize: 12 }}
            >
              انصراف
            </Button>
            <Button
              size="small"
              onClick={handleCreateInvoice}
              variant="contained"
              sx={{
                backgroundColor: 'var(--admin-accent)',
                fontSize: 12,
                '&:hover': {
                  backgroundColor: 'var(--admin-accent-hover)',
                },
              }}
            >
              {invoiceKind === "overall" ? "ثبت" : "ادامه"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Invoice Dialog */}
        <Dialog
          open={openEditDialog}
          onClose={() => {
            setOpenEditDialog(false);
            setEditingInvoice(null);
            resetForm();
          }}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              backgroundColor: 'var(--admin-surface)',
              borderRadius: '12px',
              border: '1px solid var(--admin-border)',
              direction: 'rtl',
            }
          }}
        >
          <DialogTitle sx={{ color: 'var(--admin-text)', fontWeight: '700', fontSize: 15, py: 1.5 }}>
            ویرایش فاکتور
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '8px' }}>
              <TextField
                label="عنوان"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'var(--admin-text)',
                    '& fieldset': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    color: 'var(--admin-text-muted)',
                  },
                }}
              />
              <Box>
                <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 12, mb: 0.5 }}>
                  تاریخ
                </Typography>
                <Box
                  sx={{
                    ...chequeDatePickerBoxSx,
                    '& .rmdp-input': {
                      ...chequeDatePickerBoxSx['& .rmdp-input'],
                      textAlign: 'right',
                      direction: 'rtl',
                    },
                  }}
                >
                  <DatePicker
                    value={invoiceDate}
                    onChange={(d) =>
                      setInvoiceDate(d && !Array.isArray(d) ? (d as DateObject) : null)
                    }
                    calendar={persian}
                    locale={persian_fa}
                    calendarPosition="bottom-right"
                    zIndex={CHEQUE_DATE_PICKER_Z}
                    portal
                    placeholder="تاریخ"
                    className="rmdp-mobile"
                    containerStyle={{ width: '100%' }}
                    style={{ width: '100%', height: 40, borderRadius: 8, textAlign: 'right', direction: 'rtl' }}
                  />
                </Box>
              </Box>
              {invoiceUsesItemAmount(editingInvoice) ? (
                <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>
                  مبلغ این فاکتور از جمع ردیف‌ها با ارزش افزوده و تخفیف است ({formatNumber(invoicePayable(editingInvoice))} تومان) و جداگانه ویرایش نمی‌شود.
                </Typography>
              ) : (
              <>
              <TextField
                label="مبلغ"
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                required
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'var(--admin-text)',
                    '& fieldset': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    color: 'var(--admin-text-muted)',
                  },
                }}
              />
              <TextField
                label="تخفیف"
                type="text"
                inputMode="numeric"
                value={headerDiscount}
                onChange={(e) => setHeaderDiscount(formatAmountInput(e.target.value))}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'var(--admin-text)',
                    '& fieldset': { borderColor: 'var(--admin-border)' },
                    '&:hover fieldset': { borderColor: 'var(--admin-accent)' },
                    '&.Mui-focused fieldset': { borderColor: 'var(--admin-accent)' },
                  },
                  '& .MuiInputLabel-root': { color: 'var(--admin-text-muted)' },
                }}
              />
              </>
              )}
              <TextField
                label="توضیحات"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                multiline
                rows={3}
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    color: 'var(--admin-text)',
                    '& fieldset': {
                      borderColor: 'var(--admin-border)',
                    },
                    '&:hover fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'var(--admin-accent)',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    color: 'var(--admin-text-muted)',
                  },
                }}
              />
              <BeneficiarySelect
                value={beneficiaryId}
                initialOption={beneficiaryOption}
                onChange={(id, option) => {
                  setBeneficiaryId(id);
                  setBeneficiaryOption(option);
                }}
              />
              {invoiceUsesItemAmount(editingInvoice) ? (
                <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>
                  تخفیف هر کالا و نوع پرداخت از قسمت جزئیات فاکتور تغییر می‌کند.
                </Typography>
              ) : (
                <>
              <DocumentVatFields
                enabled={vatEnabled}
                value={vatForm}
                onChange={setVatForm}
                baseAmount={parseAmountInput(amount) || 0}
              />
              {editingInvoice && payableChange(
                Math.max(
                  0,
                  purchaseVatPayable(
                    parseAmountInput(amount) || 0,
                    vatEnabled ? vatForm : emptyPurchaseVatForm(),
                  ) - (parseAmountInput(headerDiscount) || 0),
                ),
                invoicePayable(editingInvoice),
              ) !== 0 ? (
                <InvoicePayableChangeFields
                  previousPayable={invoicePayable(editingInvoice)}
                  nextPayable={Math.max(
                    0,
                    purchaseVatPayable(
                      parseAmountInput(amount) || 0,
                      vatEnabled ? vatForm : emptyPurchaseVatForm(),
                    ) - (parseAmountInput(headerDiscount) || 0),
                  )}
                  value={deltaPaymentForm}
                  onChange={setDeltaPaymentForm}
                  accountName={editingInvoice.shop_account?.name || undefined}
                />
              ) : (
              <DocumentPaymentFields
                value={paymentForm}
                onChange={setPaymentForm}
                totalAmount={Math.max(
                  0,
                  purchaseVatPayable(
                    parseAmountInput(amount) || 0,
                    vatEnabled ? vatForm : emptyPurchaseVatForm(),
                  ) - (parseAmountInput(headerDiscount) || 0),
                )}
              />
              )}
                </>
              )}
            </Box>
          </DialogContent>
          <DialogActions sx={{ padding: '16px 24px' }}>
            <Button
              onClick={() => {
                setOpenEditDialog(false);
                setEditingInvoice(null);
                resetForm();
              }}
              sx={{ color: 'var(--admin-text-muted)' }}
            >
              انصراف
            </Button>
            <Button
              onClick={handleEditInvoice}
              variant="contained"
              sx={{
                backgroundColor: 'var(--admin-accent)',
                '&:hover': {
                  backgroundColor: 'var(--admin-accent-hover)',
                },
              }}
            >
              ذخیره
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={openDeleteDialog}
          onClose={() => {
            setOpenDeleteDialog(false);
            setDeletingInvoiceId(null);
          }}
          PaperProps={{
            sx: {
              backgroundColor: 'var(--admin-surface)',
              borderRadius: '12px',
              border: '1px solid var(--admin-border)'
            }
          }}
        >
          <DialogTitle sx={{ color: 'var(--admin-text)', fontWeight: '700', fontSize: 15 }}>
            حذف فاکتور
          </DialogTitle>
          <DialogContent>
            <Typography sx={{ color: 'var(--admin-text-muted)', fontSize: 13 }}>
              آیا از حذف این فاکتور اطمینان دارید؟
            </Typography>
          </DialogContent>
          <DialogActions sx={{ padding: '16px 24px' }}>
            <Button
              onClick={() => {
                setOpenDeleteDialog(false);
                setDeletingInvoiceId(null);
              }}
              sx={{ color: 'var(--admin-text-muted)' }}
            >
              انصراف
            </Button>
            <Button
              onClick={handleDeleteInvoice}
              variant="contained"
              sx={{
                backgroundColor: 'var(--admin-error)',
                '&:hover': {
                  backgroundColor: 'var(--admin-error-hover)',
                },
              }}
            >
              حذف
            </Button>
          </DialogActions>
        </Dialog>

        {/* Filter Bottom Sheet */}
        <BottomSheet
          open={openFilterSheet}
          title={
            <Typography sx={{ color: "var(--admin-text)", fontSize: "14px", fontWeight: "700" }}>
              فیلتر فاکتورها
            </Typography>
          }
          onClose={() => setOpenFilterSheet(false)}
        >
          <Box sx={{ padding: "16px" }}>
            <Box sx={{ marginBottom: "16px" }}>
              <BeneficiarySelect
                value={filterBeneficiaryId}
                initialOption={filterBeneficiaryOption}
                onChange={(id, option) => {
                  setFilterBeneficiaryId(id);
                  setFilterBeneficiaryOption(option);
                  setCurrentPage(1);
                }}
                label="ذینفع"
                helperText="با نام یا شماره مشتری جستجو کنید"
                allowRegister={false}
              />
            </Box>

            {/* Date Filter */}
            <Typography sx={{ color: "var(--admin-text)", marginBottom: "8px", fontSize: "14px" }}>
              فیلتر تاریخ:
            </Typography>
            <RadioGroup
              value={filterMode || 'all'}
              onChange={handleFilterChange}
              sx={{ marginBottom: "16px" }}
            >
              <FormControlLabel
                value="all"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="همه"
                sx={{ color: "var(--admin-text)" }}
              />
              <FormControlLabel
                value="today"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="امروز"
                sx={{ color: "var(--admin-text)" }}
              />
              <FormControlLabel
                value="week"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="هفته جاری"
                sx={{ color: "var(--admin-text)" }}
              />
              <FormControlLabel
                value="month"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="ماه جاری"
                sx={{ color: "var(--admin-text)" }}
              />
              <FormControlLabel
                value="year"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="سال جاری"
                sx={{ color: "var(--admin-text)" }}
              />
              <FormControlLabel
                value="range"
                control={<Radio sx={{ color: 'var(--admin-accent)', '&.Mui-checked': { color: 'var(--admin-accent)' } }} />}
                label="بازه تاریخ"
                sx={{ color: "var(--admin-text)" }}
              />
            </RadioGroup>

            {/* Date Range Picker */}
            {filterMode === 'range' && (
              <Box sx={{ marginBottom: "16px" }}>
                <Typography sx={{ color: "var(--admin-text)", marginBottom: "8px", fontSize: "14px" }}>
                  انتخاب بازه تاریخ:
                </Typography>
                <DatePicker
                  value={dateRange}
                  onChange={handleDateRangeChange}
                  range
                  calendar={persian}
                  locale={persian_fa}
                  calendarPosition="bottom-right"
                  style={{
                    width: "100%",
                    padding: "12px",
                    backgroundColor: "var(--admin-surface-alt)",
                    borderRadius: "8px",
                    border: "1px solid var(--admin-border)",
                    color: "var(--admin-text)"
                  }}
                />
              </Box>
            )}

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <Button
                onClick={handleClearFilters}
                variant="outlined"
                fullWidth
                sx={{
                  color: 'var(--admin-text)',
                  borderColor: 'var(--admin-border)',
                  '&:hover': {
                    borderColor: 'var(--admin-accent)',
                  },
                }}
              >
                پاک کردن فیلترها
              </Button>
              <Button
                onClick={() => setOpenFilterSheet(false)}
                variant="contained"
                fullWidth
                sx={{
                  backgroundColor: 'var(--admin-accent)',
                  '&:hover': {
                    backgroundColor: 'var(--admin-accent-hover)',
                  },
                }}
              >
                اعمال فیلتر
              </Button>
            </Box>
          </Box>
        </BottomSheet>

        <InvoiceDetailsDialog
          open={!!detailsInvoice || createDetailsOpen}
          invoice={detailsInvoice}
          createDraft={detailsInvoice ? null : createHeader}
          onClose={() => {
            if (createDetailsOpen) {
              setCreateDetailsOpen(false);
              setCreateHeader(null);
              resetForm();
              return;
            }
            closeDetails();
          }}
          onSaved={fetchInvoices}
        />

        <InvoiceImageDialog
          open={!!imageInvoice}
          invoice={imageInvoice}
          onClose={() => setImageInvoice(null)}
          onSaved={fetchInvoices}
        />

        <DocumentPaymentSettleDialog
          open={!!settleInvoice}
          kind="invoice"
          documentId={settleInvoice?.id ?? null}
          remainingAmount={documentCreditRemaining(settleInvoice)}
          advanceAvailable={Number(settleInvoice?.beneficiary_advance_available) || 0}
          onClose={() => setSettleInvoice(null)}
          onSuccess={fetchInvoices}
        />

        <Dialog
          open={!!convertingInvoice}
          onClose={() => setConvertingInvoice(null)}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>انتقال به هزینه</DialogTitle>
          <DialogContent>
            <Typography sx={{ fontSize: 13 }}>
              «{convertingInvoice?.title}» به هزینه منتقل شود؟ اگر کالا یا مواد وارد انبار شده باشد و هنوز مصرف نشده باشد، موجودی برمی‌گردد. بعد از انتقال تفصیل ردیف‌ها را در جزئیات هزینه تنظیم کنید.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button size="small" onClick={() => setConvertingInvoice(null)}>انصراف</Button>
            <Button
              size="small"
              variant="contained"
              disabled={converting}
              onClick={() => {
                void (async () => {
                  if (!convertingInvoice) return;
                  const token = tokenCode();
                  if (!token) return;
                  setConverting(true);
                  try {
                    const res = await FetchWithJwtClient(
                      "POST",
                      `/api/invoices/${convertingInvoice.id}/convert-to-expense`,
                      token,
                    );
                    if (!res || res.hasError) {
                      toast.error(getApiErrorMessage(res, "انتقال انجام نشد"));
                      return;
                    }
                    toast.success(typeof res.message === "string" ? res.message : "به هزینه منتقل شد");
                    setConvertingInvoice(null);
                    await fetchInvoices();
                  } finally {
                    setConverting(false);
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

