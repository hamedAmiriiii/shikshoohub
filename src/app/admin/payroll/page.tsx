"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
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
import BadgeIcon from "@mui/icons-material/Badge";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PaidIcon from "@mui/icons-material/Paid";
import SearchIcon from "@mui/icons-material/Search";
import FilterAltOffIcon from "@mui/icons-material/FilterAltOff";
import PeopleIcon from "@mui/icons-material/People";
import SettingsIcon from "@mui/icons-material/Settings";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PrintIcon from "@mui/icons-material/Print";
import ListAltIcon from "@mui/icons-material/ListAlt";
import CalculateIcon from "@mui/icons-material/Calculate";
import ShopAccountSelect from "@/app/admin/ShopAccountSelect";
import { useRouter } from "next/navigation";
import DateObject from "react-date-object";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import JalaliMonthPickerField from "./JalaliMonthPickerField";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { printAdminReport } from "@/app/lib/adminReportPrint";
import PayrollConfirmDialog from "./PayrollConfirmDialog";
import PayrollPayslipDialog from "./PayrollPayslipDialog";
import PayrollItemsDialog from "./PayrollItemsDialog";
import {
  PAYMENT_TYPE_OPTIONS,
  PERSIAN_MONTHS,
  allowsZeroWorkInput,
  buildAdvanceBody,
  buildPayrollBody,
  buildPayrollPayslip,
  buildJalaliYearOptions,
  buildPayrollUrl,
  createJalaliDateObject,
  employeeSalaryType,
  estimateSalaryFromEmployee,
  extractList,
  formatJalaliYearMonth,
  formatNumber,
  getCurrentJalaliYearMonth,
  getPayrollEmployeeId,
  getPayrollMonth,
  getPayrollPayments,
  getPayrollRemaining,
  getPayrollSalary,
  getPayrollStatus,
  getPayrollTotalPaid,
  getPayrollYear,
  getPayrollSalaryType,
  hasPayrollHours,
  isDailySalaryEmployee,
  isPayrollPaid,
  normalizePhoneDigits,
  normalizeSearchText,
  parseAmount,
  formatInputWithSeparator,
  parseJalaliMonthPicker,
  paymentTypeLabel,
  payrollStatusColor,
  payrollStatusLabel,
  requiresDaysWorked,
  requiresHoursWorked,
  salaryTypeLabel,
  type Employee,
  type EmployeeUnpaidDebtsSummary,
  type Payroll,
  type PayrollPayment,
  type PayrollPayslip,
} from "@/app/lib/payroll";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)" },
} as const;

type PayrollConfirmState =
  | { kind: "delete"; payroll: Payroll }
  | { kind: "delete-payment"; payment: PayrollPayment };

export default function PayrollPage() {
  const router = useRouter();
  const currentJalali = getCurrentJalaliYearMonth();

  const [loading, setLoading] = useState(true);
  const [payrollsLoading, setPayrollsLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);

  const [filterYear, setFilterYear] = useState<number | "all">(currentJalali.year);
  const [filterMonth, setFilterMonth] = useState<number | "all">(currentJalali.month);
  const [searchQuery, setSearchQuery] = useState("");

  const [payrollDialogOpen, setPayrollDialogOpen] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<Payroll | null>(null);
  const [payrollEmployeeId, setPayrollEmployeeId] = useState<number | "">("");
  const [payrollMonthValue, setPayrollMonthValue] = useState<DateObject | null>(
    createJalaliDateObject(currentJalali.year, currentJalali.month),
  );
  const [hoursWorked, setHoursWorked] = useState<string>("");
  const [daysWorked, setDaysWorked] = useState<string>("");
  const [overtimeHours, setOvertimeHours] = useState<string>("");
  const [employeeDebts, setEmployeeDebts] = useState<EmployeeUnpaidDebtsSummary | null>(null);
  const [employeeDebtsLoading, setEmployeeDebtsLoading] = useState(false);
  const [deductShopDebt, setDeductShopDebt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<PayrollConfirmState | null>(null);

  const [paymentsPayroll, setPaymentsPayroll] = useState<Payroll | null>(null);
  const [payments, setPayments] = useState<PayrollPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentType, setPaymentType] = useState("salary");
  const [paymentTitle, setPaymentTitle] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentShopAccountId, setPaymentShopAccountId] = useState<number | "">("");

  const [advanceDialogOpen, setAdvanceDialogOpen] = useState(false);
  const [advanceEmployeeId, setAdvanceEmployeeId] = useState<number | "">("");
  const [advanceMonthValue, setAdvanceMonthValue] = useState<DateObject | null>(
    createJalaliDateObject(currentJalali.year, currentJalali.month),
  );
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceNote, setAdvanceNote] = useState("");
  const [advanceShopAccountId, setAdvanceShopAccountId] = useState<number | "">("");
  const [payslip, setPayslip] = useState<PayrollPayslip | null>(null);
  const [itemsPayroll, setItemsPayroll] = useState<Payroll | null>(null);

  const employeeMap = useMemo(() => {
    const map = new Map<number, Employee>();
    employees.forEach((e) => map.set(e.id, e));
    return map;
  }, [employees]);

  const selectedEmployee = useMemo(() => {
    if (!payrollEmployeeId) return undefined;
    return employeeMap.get(Number(payrollEmployeeId));
  }, [employeeMap, payrollEmployeeId]);

  const selectedSalaryType = employeeSalaryType(selectedEmployee);
  const selectedIsDaily = requiresDaysWorked(selectedSalaryType);
  const selectedNeedsHours = requiresHoursWorked(selectedSalaryType);
  const selectedAllowsZero = allowsZeroWorkInput(selectedSalaryType);

  const estimatedSalary = useMemo(() => {
    if (!selectedEmployee) return 0;
    if (selectedIsDaily) {
      return estimateSalaryFromEmployee(
        selectedEmployee,
        0,
        Number(daysWorked) || 0,
        Number(overtimeHours) || 0,
      );
    }
    const hours = Number(hoursWorked) || 0;
    if (hours <= 0 && !selectedAllowsZero) return 0;
    return estimateSalaryFromEmployee(
      selectedEmployee,
      hours,
      0,
      Number(overtimeHours) || 0,
    );
  }, [
    daysWorked,
    hoursWorked,
    overtimeHours,
    selectedAllowsZero,
    selectedEmployee,
    selectedIsDaily,
  ]);

  const estimatedOvertime = useMemo(() => {
    if (selectedIsDaily || selectedSalaryType === "hourly") return Number(overtimeHours) || 0;
    const hours = Number(hoursWorked) || 0;
    const baseHours = Number(selectedEmployee?.base_work_hours) || 0;
    return Math.max(0, hours - baseHours);
  }, [hoursWorked, overtimeHours, selectedEmployee, selectedIsDaily, selectedSalaryType]);

  const matchesSearch = useCallback(
    (employee?: Employee | null, fallbackName?: string) => {
      const query = normalizeSearchText(searchQuery);
      const phoneQuery = normalizePhoneDigits(searchQuery);
      if (!query && !phoneQuery) return true;

      const name = normalizeSearchText(employee?.name || fallbackName || "");
      const phone = normalizePhoneDigits(employee?.phone || "");
      const nameMatch = query ? name.includes(query) : false;
      const phoneMatch = phoneQuery ? phone.includes(phoneQuery) : false;
      return nameMatch || phoneMatch;
    },
    [searchQuery],
  );

  const filteredPayrolls = useMemo(() => {
    return payrolls.filter((p) => {
      const employee = p.employee || employeeMap.get(getPayrollEmployeeId(p));
      return matchesSearch(employee, p.employee_name);
    });
  }, [payrolls, employeeMap, matchesSearch]);

  const filteredSummary = useMemo(() => {
    let totalSalary = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    filteredPayrolls.forEach((p) => {
      totalSalary += getPayrollSalary(p);
      totalPaid += getPayrollTotalPaid(p);
      totalRemaining += getPayrollRemaining(p);
    });
    return {
      count: filteredPayrolls.length,
      totalSalary,
      totalPaid,
      totalRemaining,
    };
  }, [filteredPayrolls]);

  const yearOptions = useMemo(
    () => buildJalaliYearOptions(payrolls.map((p) => getPayrollYear(p))),
    [payrolls],
  );

  const loadPayrolls = useCallback(async (year: number | "all", month: number | "all") => {
    const token = tokenCode();
    if (!token) return;

    setPayrollsLoading(true);
    try {
      const payrollRes = await FetchWithJwtClient("GET", buildPayrollUrl(year, month), token);
      if (payrollRes?.hasError) {
        toast.error(getApiErrorMessage(payrollRes, "خطا در دریافت حقوق"));
        return;
      }
      const list = extractList<Payroll>(payrollRes);
      setPayrolls(list);
      return list;
    } finally {
      setPayrollsLoading(false);
    }
  }, []);

  const loadBaseData = useCallback(async () => {
    const token = tokenCode();
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const empRes = await FetchWithJwtClient("GET", "/api/shop-employees", token);
      if (!empRes?.hasError) {
        setEmployees(extractList<Employee>(empRes));
      } else {
        toast.error(getApiErrorMessage(empRes, "خطا در دریافت کارمندها"));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    loadPayrolls(filterYear, filterMonth);
  }, [filterYear, filterMonth, loadPayrolls]);

  useEffect(() => {
    if (!payrollDialogOpen || !payrollEmployeeId) {
      setEmployeeDebts(null);
      setEmployeeDebtsLoading(false);
      setDeductShopDebt(false);
      return;
    }
    let active = true;
    const token = tokenCode();
    if (!token) {
      setEmployeeDebts(null);
      return;
    }
    setEmployeeDebts(null);
    setDeductShopDebt(false);
    setEmployeeDebtsLoading(true);
    void (async () => {
      try {
        const res = await FetchWithJwtClient(
          "GET",
          `/api/shop-employees/${payrollEmployeeId}/unpaid-debts`,
          token,
        );
        if (!active) return;
        if (!res?.hasError && res && typeof res === "object") {
          const data = res as Partial<EmployeeUnpaidDebtsSummary>;
          setEmployeeDebts({
            employee_id: Number(data.employee_id) || Number(payrollEmployeeId),
            phone: data.phone ?? null,
            debt_count: Number(data.debt_count) || 0,
            total_debt_amount: Number(data.total_debt_amount) || 0,
            purchases: Array.isArray(data.purchases) ? data.purchases : [],
          });
        } else {
          setEmployeeDebts(null);
        }
      } catch {
        if (active) setEmployeeDebts(null);
      } finally {
        if (active) setEmployeeDebtsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [payrollDialogOpen, payrollEmployeeId]);

  const clearFilters = () => {
    const jalali = getCurrentJalaliYearMonth();
    setFilterYear(jalali.year);
    setFilterMonth(jalali.month);
    setSearchQuery("");
  };

  const openPayrollDialog = () => {
    const jalali = getCurrentJalaliYearMonth();
    setEditingPayroll(null);
    setPayrollEmployeeId("");
    setPayrollMonthValue(createJalaliDateObject(jalali.year, jalali.month));
    setHoursWorked("");
    setDaysWorked("");
    setOvertimeHours("");
    setEmployeeDebts(null);
    setDeductShopDebt(false);
    setPayrollDialogOpen(true);
  };

  const openEditPayroll = (item: Payroll) => {
    if (isPayrollPaid(item) && hasPayrollHours(item)) {
      toast.error("فیش تسویه‌شده قابل ویرایش نیست");
      return;
    }
    setEditingPayroll(item);
    setPayrollEmployeeId(getPayrollEmployeeId(item));
    setPayrollMonthValue(
      createJalaliDateObject(getPayrollYear(item), getPayrollMonth(item)),
    );
    setHoursWorked(String(item.hours_worked || ""));
    setDaysWorked(String(item.days_worked || ""));
    setOvertimeHours(String(item.overtime_hours || item.salary_breakdown?.overtime_hours || ""));
    setEmployeeDebts(null);
    setDeductShopDebt(false);
    setPayrollDialogOpen(true);
  };

  const getEmployeeName = (p: Payroll) =>
    p.employee_name || p.employee?.name || employeeMap.get(getPayrollEmployeeId(p))?.name || "—";

  const getEmployeePhone = (p: Payroll) =>
    p.employee?.phone || employeeMap.get(getPayrollEmployeeId(p))?.phone || "—";

  const openPayslip = async (item: Payroll) => {
    const employee = item.employee || employeeMap.get(getPayrollEmployeeId(item));
    let withPayments = item;
    const token = tokenCode();
    if (token) {
      const showRes = await FetchWithJwtClient("GET", `/api/employee-payrolls/${item.id}`, token);
      if (!showRes?.hasError) {
        const full = showRes as Payroll & { data?: Payroll };
        withPayments = (full.data && typeof full.data === "object" ? full.data : full) as Payroll;
      } else if (getPayrollPayments(item).length === 0) {
        const res = await FetchWithJwtClient(
          "GET",
          `/api/employee-payrolls/${item.id}/payments`,
          token,
        );
        if (!res?.hasError) {
          withPayments = { ...item, payments: extractList<PayrollPayment>(res) };
        }
      }
    }
    setPayslip(buildPayrollPayslip(withPayments, employee));
  };

  const bulkCalculate = async () => {
    if (filterYear === "all" || filterMonth === "all") {
      toast.error("برای محاسبه گروهی، سال و ماه فیلتر را مشخص کنید");
      return;
    }
    setSaving(true);
    try {
      const token = tokenCode();
      const res = await FetchWithJwtClient(
        "POST",
        "/api/employee-payrolls/bulk-calculate",
        token,
        {},
        {
          body: JSON.stringify({
            payroll_year: filterYear,
            payroll_month: filterMonth,
          }),
        },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در محاسبه گروهی"));
        return;
      }
      const created = Number((res as { created?: number }).created) || 0;
      const updated = Number((res as { updated?: number }).updated) || 0;
      const skipped = Number((res as { skipped?: number }).skipped) || 0;
      toast.success(`محاسبه گروهی: ${created} جدید، ${updated} به‌روز، ${skipped} رد شد`);
      await loadPayrolls(filterYear, filterMonth);
    } finally {
      setSaving(false);
    }
  };

  const savePayroll = async () => {
    if (!payrollEmployeeId) {
      toast.error("کارمند را انتخاب کنید");
      return;
    }
    const jalali = parseJalaliMonthPicker(payrollMonthValue);
    if (!jalali) {
      toast.error("سال و ماه شمسی را انتخاب کنید");
      return;
    }
    const employee = employeeMap.get(Number(payrollEmployeeId));
    const type = employeeSalaryType(employee);
    if (type === "hourly") {
      if (!employee?.hourly_wage) {
        toast.error("برای این کارمند نرخ ساعتی ثبت نشده است");
        return;
      }
    } else if (type === "fixed") {
      if (!employee?.fixed_monthly_amount && !employee?.base_salary) {
        toast.error("برای این کارمند مبلغ مقطعی ثبت نشده است");
        return;
      }
    } else if (type === "commission") {
      if (!employee?.commission_percent) {
        toast.error("برای این کارمند درصد پورسانت ثبت نشده است");
        return;
      }
    } else if (!employee?.base_salary) {
      toast.error(
        isDailySalaryEmployee(employee)
          ? "برای این کارمند دستمزد روزانه ثبت نشده است"
          : "برای این کارمند پایه حقوق ثبت نشده است",
      );
      return;
    }

    const daily = requiresDaysWorked(type);
    const needsHours = requiresHoursWorked(type);
    const hours = Number(hoursWorked);
    const days = Number(daysWorked);
    const ot = Number(overtimeHours) || 0;
    if (daily) {
      if (!days || days <= 0) {
        toast.error("تعداد روز کارکرد معتبر نیست");
        return;
      }
    } else if (needsHours && (!hours || hours <= 0) && !allowsZeroWorkInput(type)) {
      toast.error("ساعت کارکرد معتبر نیست");
      return;
    }

    setSaving(true);
    try {
      const token = tokenCode();
      const shouldDeductDebt =
        deductShopDebt && Boolean(employeeDebts && employeeDebts.total_debt_amount > 0);
      const body = buildPayrollBody(
        payrollEmployeeId,
        jalali.year,
        jalali.month,
        daily
          ? { days, overtimeHours: ot, deductShopDebt: shouldDeductDebt }
          : { hours: hours || 0, overtimeHours: ot, deductShopDebt: shouldDeductDebt },
      );
      const res = editingPayroll
        ? await FetchWithJwtClient(
            "PUT",
            `/api/employee-payrolls/${editingPayroll.id}`,
            token,
            {},
            { body: JSON.stringify(body) },
          )
        : await FetchWithJwtClient(
            "POST",
            "/api/employee-payrolls",
            token,
            {},
            { body: JSON.stringify(body) },
          );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, editingPayroll ? "خطا در ویرایش کارکرد" : "خطا در ثبت کارکرد"));
        return;
      }
      const debtDeducted = Number(
        (res as { debt_deduction?: { deducted_amount?: number } | null })?.debt_deduction
          ?.deducted_amount || 0,
      );
      if (debtDeducted > 0) {
        toast.success(
          editingPayroll
            ? `کارکرد ویرایش شد و ${formatNumber(debtDeducted)} تومان بابت نسیه از حقوق کسر شد`
            : `کارکرد ماهانه ثبت شد و ${formatNumber(debtDeducted)} تومان بابت نسیه از حقوق کسر شد`,
        );
      } else {
        toast.success(editingPayroll ? "کارکرد ویرایش شد" : "کارکرد ماهانه ثبت شد");
      }
      setPayrollDialogOpen(false);
      setEditingPayroll(null);
      setHoursWorked("");
      setEmployeeDebts(null);
      setDeductShopDebt(false);
      await loadPayrolls(filterYear, filterMonth);
    } finally {
      setSaving(false);
    }
  };

  const requestDeletePayroll = (item: Payroll) => {
    if (getPayrollTotalPaid(item) > 0) {
      toast.error("رکوردی که پرداخت دارد قابل حذف نیست");
      return;
    }
    setConfirmState({ kind: "delete", payroll: item });
  };

  const executeDeletePayroll = async (item: Payroll) => {
    setSaving(true);
    try {
      const token = tokenCode();
      const res = await FetchWithJwtClient("DELETE", `/api/employee-payrolls/${item.id}`, token);
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در حذف رکورد حقوق"));
        return;
      }
      toast.success("رکورد حقوق حذف شد");
      setConfirmState(null);
      await loadPayrolls(filterYear, filterMonth);
    } finally {
      setSaving(false);
    }
  };

  const applyPayrollToPaymentsDialog = (item: Payroll) => {
    setPaymentsPayroll(item);
    setPayments(getPayrollPayments(item));
  };

  const loadPayments = async (payroll: Payroll) => {
    const nested = getPayrollPayments(payroll);
    if (nested.length > 0 || payroll.payments) {
      setPayments(nested);
      return;
    }
    setPaymentsLoading(true);
    try {
      const token = tokenCode();
      const res = await FetchWithJwtClient(
        "GET",
        `/api/employee-payrolls/${payroll.id}/payments`,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت پرداخت‌ها"));
        setPayments([]);
        return;
      }
      setPayments(extractList<PayrollPayment>(res));
    } finally {
      setPaymentsLoading(false);
    }
  };

  const openPaymentsDialog = async (item: Payroll) => {
    setPaymentAmount("");
    setPaymentType(getPayrollRemaining(item) > 0 ? "salary" : "advance");
    setPaymentTitle("");
    setPaymentNote("");
    setPaymentShopAccountId("");
    applyPayrollToPaymentsDialog(item);
    await loadPayments(item);
  };

  const closePaymentsDialog = () => {
    if (saving) return;
    setPaymentsPayroll(null);
    setPayments([]);
    setConfirmState(null);
  };

  const savePayment = async () => {
    if (!paymentsPayroll) return;
    const remaining = getPayrollRemaining(paymentsPayroll);
    const amount = parseAmount(paymentAmount);
    if (amount <= 0) {
      toast.error("مبلغ پرداخت را وارد کنید");
      return;
    }
    const isAdvance = paymentType === "advance";
    if (!isAdvance && amount > remaining) {
      toast.error("مبلغ از مانده حقوق بیشتر است");
      return;
    }
    setSaving(true);
    try {
      const token = tokenCode();
      const body: Record<string, unknown> = {
        amount,
        payment_type: paymentType,
      };
      if (paymentTitle.trim()) body.title = paymentTitle.trim();
      if (paymentNote.trim()) body.note = paymentNote.trim();
      if (paymentShopAccountId !== "") body.shop_account_id = paymentShopAccountId;
      const res = await FetchWithJwtClient(
        "POST",
        `/api/employee-payrolls/${paymentsPayroll.id}/payments`,
        token,
        {},
        { body: JSON.stringify(body) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در ثبت پرداخت"));
        return;
      }
      toast.success(isAdvance ? "مساعده ثبت شد و در هزینه‌ها هم سند خورد" : "پرداخت ثبت شد و در هزینه‌ها هم سند خورد");
      setPaymentAmount("");
      setPaymentTitle("");
      setPaymentNote("");
      setPaymentShopAccountId("");
      const list = (await loadPayrolls(filterYear, filterMonth)) || [];
      const updated = list.find((p) => p.id === paymentsPayroll.id);
      if (updated) applyPayrollToPaymentsDialog(updated);
    } finally {
      setSaving(false);
    }
  };

  const openAdvanceDialog = () => {
    const jalali = getCurrentJalaliYearMonth();
    setAdvanceEmployeeId("");
    setAdvanceMonthValue(createJalaliDateObject(jalali.year, jalali.month));
    setAdvanceAmount("");
    setAdvanceNote("");
    setAdvanceShopAccountId("");
    setAdvanceDialogOpen(true);
  };

  const saveAdvance = async () => {
    if (!advanceEmployeeId) {
      toast.error("کارمند را انتخاب کنید");
      return;
    }
    const jalali = parseJalaliMonthPicker(advanceMonthValue);
    if (!jalali) {
      toast.error("سال و ماه شمسی را انتخاب کنید");
      return;
    }
    const amount = parseAmount(advanceAmount);
    if (amount <= 0) {
      toast.error("مبلغ مساعده را وارد کنید");
      return;
    }
    setSaving(true);
    try {
      const token = tokenCode();
      const body = buildAdvanceBody({
        employeeId: Number(advanceEmployeeId),
        year: jalali.year,
        month: jalali.month,
        amount,
        note: advanceNote,
        shopAccountId: advanceShopAccountId,
      });
      const res = await FetchWithJwtClient(
        "POST",
        "/api/employee-payrolls/advances",
        token,
        {},
        { body: JSON.stringify(body) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در ثبت مساعده"));
        return;
      }
      toast.success("مساعده ثبت شد و سند هزینه ساخته شد");
      setAdvanceDialogOpen(false);
      await loadPayrolls(filterYear, filterMonth);
    } finally {
      setSaving(false);
    }
  };

  const executeDeletePayment = async (payment: PayrollPayment) => {
    if (!paymentsPayroll) return;
    setSaving(true);
    try {
      const token = tokenCode();
      const res = await FetchWithJwtClient(
        "DELETE",
        `/api/employee-payrolls/${paymentsPayroll.id}/payments/${payment.id}`,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در حذف پرداخت"));
        return;
      }
      toast.success("پرداخت حذف شد");
      setConfirmState(null);
      const list = (await loadPayrolls(filterYear, filterMonth)) || [];
      const updated = list.find((p) => p.id === paymentsPayroll.id);
      if (updated) applyPayrollToPaymentsDialog(updated);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    if (confirmState.kind === "delete") {
      await executeDeletePayroll(confirmState.payroll);
    } else {
      await executeDeletePayment(confirmState.payment);
    }
  };

  const confirmDialogProps = useMemo(() => {
    if (!confirmState) return null;

    if (confirmState.kind === "delete-payment") {
      return {
        title: "حذف پرداخت",
        message: `پرداخت ${formatNumber(Number(confirmState.payment.amount))} تومان حذف شود؟`,
        confirmLabel: "حذف",
        confirmColor: "error" as const,
      };
    }

    const payroll = confirmState.payroll;
    const employeeName = getEmployeeName(payroll);
    const monthLabel = formatJalaliYearMonth(getPayrollYear(payroll), getPayrollMonth(payroll));
    return {
      title: "حذف رکورد حقوق",
      message: `رکورد حقوق «${employeeName}» (${monthLabel}) حذف شود؟`,
      confirmLabel: "حذف",
      confirmColor: "error" as const,
    };
  }, [confirmState, employeeMap]);

  const paymentsRemaining = paymentsPayroll ? getPayrollRemaining(paymentsPayroll) : 0;

  return (
    <Box sx={{ ...adminPageSx, p: 2, pb: 12 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
          gap: 1,
          flexWrap: "wrap",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <BadgeIcon sx={{ color: "var(--admin-accent)", fontSize: 30 }} />
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: "20px" }}>
            مدیریت حقوق
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <AdminReportPrintButton
            disabled={filteredPayrolls.length === 0}
            onClick={() => {
              printAdminReport({
                title: "لیست حقوق",
                subtitle: "مبالغ به تومان",
                summary: [
                  { label: "تعداد", value: formatNumber(filteredSummary.count) },
                  { label: "جمع حقوق", value: formatNumber(filteredSummary.totalSalary) },
                  { label: "پرداخت‌شده", value: formatNumber(filteredSummary.totalPaid) },
                  { label: "مانده", value: formatNumber(filteredSummary.totalRemaining) },
                ],
                columns: ["کارمند", "ماه", "حقوق", "پرداخت‌شده", "مانده", "وضعیت"],
                rows: filteredPayrolls.map((p) => [
                  p.employee_name || p.employee?.name || "—",
                  formatJalaliYearMonth(getPayrollYear(p), getPayrollMonth(p)),
                  formatNumber(getPayrollSalary(p)),
                  formatNumber(getPayrollTotalPaid(p)),
                  formatNumber(getPayrollRemaining(p)),
                  payrollStatusLabel(getPayrollStatus(p)),
                ]),
                landscape: true,
              });
            }}
          />
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openPayrollDialog}
            sx={{
              ...adminButtonStartIconSx,
              backgroundColor: "var(--admin-accent)",
              "&:hover": { backgroundColor: "var(--admin-accent-hover)" },
            }}
          >
            ثبت کارکرد
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<AccountBalanceWalletIcon />}
            onClick={openAdvanceDialog}
            sx={{
              ...adminButtonStartIconSx,
              borderColor: "var(--admin-accent)",
              color: "var(--admin-accent)",
            }}
          >
            ثبت مساعده
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<CalculateIcon />}
            onClick={() => void bulkCalculate()}
            disabled={saving || filterYear === "all" || filterMonth === "all"}
            sx={{
              ...adminButtonStartIconSx,
              borderColor: "var(--admin-border)",
              color: "var(--admin-text-secondary)",
            }}
          >
            محاسبه گروهی ماه
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PeopleIcon />}
            onClick={() => router.push("/admin/payroll/employees")}
            sx={{
              ...adminButtonStartIconSx,
              borderColor: "var(--admin-border)",
              color: "var(--admin-text-secondary)",
            }}
          >
            کارمندها
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<SettingsIcon />}
            onClick={() => router.push("/admin/payroll/settings")}
            sx={{
              ...adminButtonStartIconSx,
              borderColor: "var(--admin-border)",
              color: "var(--admin-text-secondary)",
            }}
          >
            تنظیمات
          </Button>
        </Box>
      </Box>

      <Card sx={{ mb: 2, border: "1px solid var(--admin-border)" }}>
        <CardContent>
          <Grid container spacing={1.25} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="جستجو نام یا تلفن..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                sx={fieldSx}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: "var(--admin-text-muted)" }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="سال شمسی"
                value={filterYear}
                onChange={(e) =>
                  setFilterYear(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                sx={fieldSx}
              >
                <MenuItem value="all">همه</MenuItem>
                {yearOptions.map((year) => (
                  <MenuItem key={year} value={year}>
                    {formatNumber(year)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="ماه شمسی"
                value={filterMonth}
                onChange={(e) =>
                  setFilterMonth(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                sx={fieldSx}
              >
                <MenuItem value="all">همه</MenuItem>
                {PERSIAN_MONTHS.map((label, index) => (
                  <MenuItem key={label} value={index + 1}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<FilterAltOffIcon />}
                onClick={clearFilters}
                sx={{ borderColor: "var(--admin-border)", color: "var(--admin-text-secondary)" }}
              >
                بازنشانی فیلتر
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ border: "1px solid var(--admin-border)" }}>
            <CardContent>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>تعداد رکورد</Typography>
              <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 20 }}>
                {formatNumber(filteredSummary.count)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ border: "1px solid var(--admin-border)" }}>
            <CardContent>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>جمع حقوق</Typography>
              <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 20 }}>
                {formatNumber(filteredSummary.totalSalary)} تومان
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ border: "1px solid var(--admin-border)" }}>
            <CardContent>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>جمع پرداخت‌شده</Typography>
              <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 20 }}>
                {formatNumber(filteredSummary.totalPaid)} تومان
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ border: "1px solid var(--admin-border)" }}>
            <CardContent>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>مانده</Typography>
              <Typography sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 20 }}>
                {formatNumber(filteredSummary.totalRemaining)} تومان
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ border: "1px solid var(--admin-border)" }}>
        <CardContent>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>لیست حقوق ماهانه</Typography>
          {loading || payrollsLoading ? (
            <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
              <CircularProgress size={26} />
            </Box>
          ) : filteredPayrolls.length === 0 ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
              {payrolls.length === 0 ? "رکورد حقوقی وجود ندارد" : "رکوردی با این فیلتر یافت نشد"}
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>کارمند</TableCell>
                    <TableCell>تلفن</TableCell>
                    <TableCell align="center">ماه شمسی</TableCell>
                    <TableCell align="center">کارکرد</TableCell>
                    <TableCell align="center">حقوق</TableCell>
                    <TableCell align="center">پرداخت‌شده</TableCell>
                    <TableCell align="center">مانده</TableCell>
                    <TableCell align="center">وضعیت</TableCell>
                    <TableCell align="center">عملیات</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredPayrolls.map((p) => {
                    const employeeName = getEmployeeName(p);
                    const employeePhone = getEmployeePhone(p);
                    const salary = getPayrollSalary(p);
                    const paidAmount = getPayrollTotalPaid(p);
                    const remaining = getPayrollRemaining(p);
                    const status = getPayrollStatus(p);
                    const paid = isPayrollPaid(p);
                    const payrollYear = getPayrollYear(p);
                    const payrollMonth = getPayrollMonth(p);
                    return (
                      <TableRow key={p.id}>
                        <TableCell>{employeeName}</TableCell>
                        <TableCell sx={{ direction: "ltr" }}>{employeePhone}</TableCell>
                        <TableCell align="center">{formatJalaliYearMonth(payrollYear, payrollMonth)}</TableCell>
                        <TableCell align="center">
                          {hasPayrollHours(p)
                            ? getPayrollSalaryType(p, p.employee || employeeMap.get(getPayrollEmployeeId(p))) ===
                              "daily"
                              ? `${formatNumber(Number(p.days_worked || 0))} روز${
                                  Number(p.overtime_hours || p.salary_breakdown?.overtime_hours || 0) > 0
                                    ? ` + ${formatNumber(Number(p.overtime_hours || p.salary_breakdown?.overtime_hours || 0))} س.اضافه`
                                    : ""
                                }`
                              : `${formatNumber(Number(p.hours_worked || 0))} ساعت`
                            : "ثبت نشده"}
                        </TableCell>
                        <TableCell align="center">{formatNumber(salary)} تومان</TableCell>
                        <TableCell align="center">{formatNumber(paidAmount)} تومان</TableCell>
                        <TableCell align="center">{formatNumber(remaining)} تومان</TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            color={payrollStatusColor(status)}
                            label={payrollStatusLabel(status)}
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25, flexWrap: "wrap", justifyContent: "center" }}>
                            {!paid || !hasPayrollHours(p) ? (
                              <>
                                <IconButton
                                  size="small"
                                  title={hasPayrollHours(p) ? "ویرایش" : "ثبت کارکرد"}
                                  onClick={() => openEditPayroll(p)}
                                  disabled={saving}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                                {getPayrollTotalPaid(p) === 0 ? (
                                  <IconButton
                                    size="small"
                                    title="حذف"
                                    onClick={() => requestDeletePayroll(p)}
                                    disabled={saving}
                                  >
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                ) : null}
                              </>
                            ) : null}
                            <IconButton
                              size="small"
                              title="ردیف‌های فیش"
                              onClick={() => setItemsPayroll(p)}
                              disabled={saving}
                            >
                              <ListAltIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              title="فیش حقوقی"
                              onClick={() => void openPayslip(p)}
                            >
                              <PrintIcon fontSize="small" />
                            </IconButton>
                            <Button
                              size="small"
                              variant={paid ? "outlined" : "contained"}
                              startIcon={<PaidIcon />}
                              onClick={() => openPaymentsDialog(p)}
                              disabled={saving}
                            >
                              {paid ? "پرداخت‌ها" : "پرداخت"}
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={payrollDialogOpen}
        onClose={() => {
          if (saving) return;
          setPayrollDialogOpen(false);
          setEditingPayroll(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          {editingPayroll ? "ویرایش کارکرد ماهانه (شمسی)" : "ثبت کارکرد ماهانه (شمسی)"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 1 }}>
            <TextField
              select
              size="small"
              label="کارمند"
              value={payrollEmployeeId}
              onChange={(e) => setPayrollEmployeeId(Number(e.target.value))}
              sx={fieldSx}
            >
              {employees.length === 0 ? (
                <MenuItem disabled value="">
                  کارمندی ثبت نشده — از بخش کارمندها اضافه کنید
                </MenuItem>
              ) : (
                employees.map((e) => (
                  <MenuItem key={e.id} value={e.id}>
                    {e.name}
                    {e.phone ? ` — ${e.phone}` : ""}
                  </MenuItem>
                ))
              )}
            </TextField>
            {selectedEmployee ? (
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                نوع: {salaryTypeLabel(selectedSalaryType)}
                {selectedIsDaily ? (
                  <>
                    {" — "}دستمزد روزانه {formatNumber(Number(selectedEmployee.base_salary || 0))} تومان
                    {selectedEmployee.hourly_wage
                      ? ` — اضافه‌کار ${formatNumber(Number(selectedEmployee.hourly_wage))} تومان/ساعت`
                      : ""}
                  </>
                ) : selectedSalaryType === "hourly" ? (
                  <> — نرخ {formatNumber(Number(selectedEmployee.hourly_wage || 0))} تومان/ساعت</>
                ) : selectedSalaryType === "fixed" ? (
                  <>
                    {" — "}مبلغ{" "}
                    {formatNumber(
                      Number(selectedEmployee.fixed_monthly_amount || selectedEmployee.base_salary || 0),
                    )}{" "}
                    تومان
                  </>
                ) : selectedSalaryType === "commission" || selectedSalaryType === "mixed" ? (
                  <>
                    {selectedSalaryType === "mixed"
                      ? ` — پایه ${formatNumber(Number(selectedEmployee.base_salary || 0))}`
                      : ""}
                    {` — پورسانت ${formatNumber(Number(selectedEmployee.commission_percent || 0))}٪`}
                  </>
                ) : (
                  <>
                    {" — "}پایه {formatNumber(Number(selectedEmployee.base_salary || 0))} تومان برای{" "}
                    {formatNumber(Number(selectedEmployee.base_work_hours || 0))} ساعت
                    {selectedEmployee.hourly_wage
                      ? ` — اضافه‌کار ${formatNumber(Number(selectedEmployee.hourly_wage))} تومان`
                      : ""}
                  </>
                )}
              </Typography>
            ) : null}
            <JalaliMonthPickerField
              label="سال و ماه شمسی"
              value={payrollMonthValue}
              onChange={setPayrollMonthValue}
            />
            {selectedIsDaily ? (
              <>
                <TextField
                  size="small"
                  type="number"
                  label="تعداد روز کارکرد"
                  value={daysWorked}
                  onChange={(e) => setDaysWorked(e.target.value)}
                  sx={fieldSx}
                  inputProps={{ min: 0, max: 31, step: 0.5 }}
                />
                <TextField
                  size="small"
                  type="number"
                  label="ساعت اضافه‌کار"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(e.target.value)}
                  sx={fieldSx}
                  inputProps={{ min: 0, step: 0.5 }}
                />
              </>
            ) : selectedNeedsHours ? (
              <>
                <TextField
                  size="small"
                  type="number"
                  label="ساعت کارکرد"
                  value={hoursWorked}
                  onChange={(e) => setHoursWorked(e.target.value)}
                  sx={fieldSx}
                />
                {selectedSalaryType === "hourly" ? (
                  <TextField
                    size="small"
                    type="number"
                    label="ساعت اضافه‌کار (اختیاری)"
                    value={overtimeHours}
                    onChange={(e) => setOvertimeHours(e.target.value)}
                    sx={fieldSx}
                    inputProps={{ min: 0, step: 0.5 }}
                  />
                ) : null}
              </>
            ) : (
              <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                برای این نوع حقوق، ورود ساعت/روز الزامی نیست؛ با ثبت فیش مبلغ پایه محاسبه می‌شود.
              </Typography>
            )}
            {employeeDebtsLoading ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}>
                <CircularProgress size={16} />
                <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                  در حال بررسی خریدهای نسیه کارمند از فروشگاه...
                </Typography>
              </Box>
            ) : employeeDebts && employeeDebts.total_debt_amount > 0 ? (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  border: "1px solid var(--admin-warning, #ed6c02)",
                  backgroundColor: "rgba(237, 108, 2, 0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 0.75,
                }}
              >
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
                  نسیه تسویه‌نشده کارمند در فروشگاه:{" "}
                  {formatNumber(employeeDebts.total_debt_amount)} تومان
                  {employeeDebts.debt_count > 0
                    ? ` (${formatNumber(employeeDebts.debt_count)} فاکتور)`
                    : ""}
                </Typography>
                {employeeDebts.purchases.length > 0 ? (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 0.35 }}>
                    {employeeDebts.purchases.slice(0, 4).map((p) => (
                      <Typography
                        key={p.id}
                        sx={{ fontSize: 12, color: "var(--admin-text-secondary)" }}
                      >
                        • فاکتور #{formatNumber(p.id)}
                        {p.created_at_jalali ? ` (${p.created_at_jalali})` : ""}
                        {p.items_summary ? ` — ${p.items_summary}` : ""} —{" "}
                        {formatNumber(p.outstanding_amount)} تومان
                      </Typography>
                    ))}
                    {employeeDebts.purchases.length > 4 ? (
                      <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
                        و {formatNumber(employeeDebts.purchases.length - 4)} فاکتور نسیه دیگر...
                      </Typography>
                    ) : null}
                  </Box>
                ) : null}
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={deductShopDebt}
                      onChange={(e) => setDeductShopDebt(e.target.checked)}
                    />
                  }
                  label={
                    <Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>
                      کسر از حقوق و ثبت به‌عنوان ردیف کسورات فیش
                    </Typography>
                  }
                  sx={{ m: 0, mt: 0.25 }}
                />
                {deductShopDebt &&
                estimatedSalary > 0 &&
                employeeDebts.total_debt_amount > estimatedSalary ? (
                  <Typography sx={{ fontSize: 11.5, color: "var(--admin-text-muted)" }}>
                    حداکثر به اندازه حقوق ({formatNumber(estimatedSalary)} تومان) از این فیش کسر
                    می‌شود و مابقی{" "}
                    {formatNumber(employeeDebts.total_debt_amount - estimatedSalary)} تومان در حساب
                    نسیه کارمند باقی می‌ماند.
                  </Typography>
                ) : null}
              </Box>
            ) : null}
            {estimatedSalary > 0 ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
                <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 13 }}>
                  برآورد حقوق: {formatNumber(estimatedSalary)} تومان
                  {estimatedOvertime > 0
                    ? ` (اضافه‌کار ${formatNumber(estimatedOvertime)} ساعت)`
                    : ""}
                </Typography>
                {deductShopDebt && employeeDebts && employeeDebts.total_debt_amount > 0 ? (
                  <>
                    <Typography sx={{ color: "var(--admin-danger, #d32f2f)", fontSize: 12.5 }}>
                      کسر بابت نسیه فروشگاه:{" "}
                      {formatNumber(Math.min(employeeDebts.total_debt_amount, estimatedSalary))}-
                      {" "}تومان
                    </Typography>
                    <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 700 }}>
                      برآورد خالص پس از کسر نسیه:{" "}
                      {formatNumber(
                        Math.max(0, estimatedSalary - employeeDebts.total_debt_amount),
                      )}{" "}
                      تومان
                    </Typography>
                  </>
                ) : null}
              </Box>
            ) : null}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setPayrollDialogOpen(false);
              setEditingPayroll(null);
              setEmployeeDebts(null);
              setDeductShopDebt(false);
            }}
            disabled={saving}
          >
            انصراف
          </Button>
          <Button variant="contained" onClick={savePayroll} disabled={saving || employees.length === 0}>
            {editingPayroll ? "ذخیره" : "ثبت"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(paymentsPayroll)}
        onClose={closePaymentsDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          پرداخت‌ها
          {paymentsPayroll ? ` — ${getEmployeeName(paymentsPayroll)}` : ""}
        </DialogTitle>
        <DialogContent>
          {paymentsPayroll ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 1 }}>
              <Typography sx={{ fontSize: 13, color: "var(--admin-text-secondary)" }}>
                {hasPayrollHours(paymentsPayroll)
                  ? `حقوق ${formatNumber(getPayrollSalary(paymentsPayroll))} تومان — `
                  : "حقوق هنوز محاسبه نشده — "}
                پرداخت‌شده {formatNumber(getPayrollTotalPaid(paymentsPayroll))}
                {hasPayrollHours(paymentsPayroll)
                  ? ` — مانده ${formatNumber(paymentsRemaining)} تومان`
                  : ""}
              </Typography>
              <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                مساعده قبل از محاسبه هم قابل ثبت است، سقف ندارد و فیش را تسویه نمی‌کند. بعد از محاسبه از مانده کم می‌شود. هر پرداخت یک سند جدا در هزینه‌ها می‌سازد.
              </Typography>
              {paymentsPayroll.salary_breakdown ? (
                <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                  پایه {formatNumber(Number(paymentsPayroll.salary_breakdown.base_salary || 0))}
                  {paymentsPayroll.salary_breakdown.overtime_hours
                    ? ` + اضافه‌کار ${formatNumber(Number(paymentsPayroll.salary_breakdown.overtime_hours))} ساعت (${formatNumber(Number(paymentsPayroll.salary_breakdown.overtime_amount || 0))} تومان)`
                    : ""}
                </Typography>
              ) : null}

              <TextField
                    select
                    size="small"
                    label="نوع پرداخت"
                    value={paymentType}
                    onChange={(e) => setPaymentType(e.target.value)}
                    sx={fieldSx}
                  >
                    {(hasPayrollHours(paymentsPayroll)
                      ? PAYMENT_TYPE_OPTIONS
                      : PAYMENT_TYPE_OPTIONS.filter((opt) => opt.value === "advance")
                    ).map((opt) => (
                      <MenuItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MenuItem>
                    ))}
                  </TextField>
                  {paymentType !== "advance" && paymentsRemaining <= 0 && hasPayrollHours(paymentsPayroll) ? (
                    <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
                      مانده‌ای برای پرداخت حقوق نیست. می‌توانید فقط مساعده ثبت کنید.
                    </Typography>
                  ) : null}
                  {(paymentType === "advance" || paymentType === "other") ? (
                    <TextField
                      size="small"
                      label={paymentType === "advance" ? "عنوان مساعده (اختیاری)" : "عنوان"}
                      value={paymentTitle}
                      onChange={(e) => setPaymentTitle(e.target.value)}
                      sx={fieldSx}
                    />
                  ) : null}
                  <TextField
                    size="small"
                    type="text"
                    inputMode="numeric"
                    label="مبلغ (تومان)"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(formatInputWithSeparator(e.target.value))}
                    sx={fieldSx}
                    helperText={
                      paymentType === "advance"
                        ? "بدون سقف — فیش را تسویه‌شده نمی‌کند"
                        : paymentsRemaining > 0
                          ? `حداکثر مانده: ${formatNumber(paymentsRemaining)} تومان`
                          : undefined
                    }
                  />
                  <TextField
                    size="small"
                    label="توضیح (اختیاری)"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    sx={fieldSx}
                  />
                  <ShopAccountSelect
                    value={paymentShopAccountId}
                    onChange={setPaymentShopAccountId}
                    label="حساب برداشت"
                    helperText="اختیاری — اگر انتخاب شود موجودی حساب هم عوض می‌شود"
                  />
                  <Button
                    variant="contained"
                    onClick={savePayment}
                    disabled={
                      saving ||
                      (paymentType !== "advance" && paymentsRemaining <= 0 && hasPayrollHours(paymentsPayroll))
                    }
                  >
                    {paymentType === "advance" ? "ثبت مساعده" : "ثبت پرداخت"}
                  </Button>

              {paymentsLoading ? (
                <Box sx={{ py: 2, display: "flex", justifyContent: "center" }}>
                  <CircularProgress size={22} />
                </Box>
              ) : payments.length === 0 ? (
                <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
                  هنوز پرداختی ثبت نشده
                </Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>نوع</TableCell>
                        <TableCell>عنوان</TableCell>
                        <TableCell align="center">مبلغ</TableCell>
                        <TableCell align="center">حذف</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {payments.map((pay) => (
                        <TableRow key={pay.id}>
                          <TableCell>{paymentTypeLabel(pay.payment_type)}</TableCell>
                          <TableCell>{pay.title || pay.note || "—"}</TableCell>
                          <TableCell align="center">{formatNumber(parseAmount(pay.amount))} تومان</TableCell>
                          <TableCell align="center">
                            <IconButton
                              size="small"
                              onClick={() => setConfirmState({ kind: "delete-payment", payment: pay })}
                              disabled={saving}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={closePaymentsDialog} disabled={saving}>
            بستن
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={advanceDialogOpen}
        onClose={() => {
          if (saving) return;
          setAdvanceDialogOpen(false);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>ثبت مساعده</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 1 }}>
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
              بدون ثبت کارکرد هم می‌توان مساعده داد. سقف ندارد و فیش را تسویه نمی‌کند؛ بعد از محاسبه حقوق از مانده کم می‌شود و یک سند جدا در هزینه‌ها ثبت می‌گردد.
            </Typography>
            <TextField
              select
              size="small"
              label="کارمند"
              value={advanceEmployeeId}
              onChange={(e) => setAdvanceEmployeeId(Number(e.target.value))}
              sx={fieldSx}
            >
              {employees.length === 0 ? (
                <MenuItem disabled value="">
                  کارمندی ثبت نشده — از بخش کارمندها اضافه کنید
                </MenuItem>
              ) : (
                employees.map((e) => (
                  <MenuItem key={e.id} value={e.id}>
                    {e.name}
                    {e.phone ? ` — ${e.phone}` : ""}
                  </MenuItem>
                ))
              )}
            </TextField>
            <JalaliMonthPickerField
              label="سال و ماه شمسی"
              value={advanceMonthValue}
              onChange={setAdvanceMonthValue}
            />
            <TextField
              size="small"
              type="text"
              inputMode="numeric"
              label="مبلغ (تومان)"
              value={advanceAmount}
              onChange={(e) => setAdvanceAmount(formatInputWithSeparator(e.target.value))}
              sx={fieldSx}
            />
            <TextField
              size="small"
              label="توضیح (اختیاری)"
              value={advanceNote}
              onChange={(e) => setAdvanceNote(e.target.value)}
              sx={fieldSx}
            />
            <ShopAccountSelect
              value={advanceShopAccountId}
              onChange={setAdvanceShopAccountId}
              label="حساب برداشت"
              helperText="اختیاری — حتی بدون حساب هم سند هزینه ثبت می‌شود"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdvanceDialogOpen(false)} disabled={saving}>
            انصراف
          </Button>
          <Button variant="contained" onClick={saveAdvance} disabled={saving || employees.length === 0}>
            ثبت مساعده
          </Button>
        </DialogActions>
      </Dialog>

      <PayrollConfirmDialog
        open={Boolean(confirmState && confirmDialogProps)}
        title={confirmDialogProps?.title ?? ""}
        message={confirmDialogProps?.message ?? ""}
        confirmLabel={confirmDialogProps?.confirmLabel ?? "تأیید"}
        confirmColor={confirmDialogProps?.confirmColor ?? "primary"}
        loading={saving}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      <PayrollPayslipDialog slip={payslip} onClose={() => setPayslip(null)} />
      <PayrollItemsDialog
        payroll={itemsPayroll}
        onClose={() => setItemsPayroll(null)}
        onChanged={(updated) => {
          setItemsPayroll(updated);
          setPayrolls((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
        }}
      />

      <ToastContainer position="bottom-right" rtl autoClose={3000} style={{ marginBottom: "76px" }} />
    </Box>
  );
}
