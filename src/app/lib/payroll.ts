import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

export type SalaryType =
  | "monthly"
  | "daily"
  | "hourly"
  | "commission"
  | "mixed"
  | "fixed"
  | string;

export const SALARY_TYPE_OPTIONS: Array<{ value: SalaryType; label: string }> = [
  { value: "monthly", label: "ماهانه" },
  { value: "daily", label: "روزانه" },
  { value: "hourly", label: "ساعتی" },
  { value: "commission", label: "پورسانت فروش" },
  { value: "mixed", label: "ترکیبی (پایه + پورسانت)" },
  { value: "fixed", label: "مقطعی / توافقی" },
];

export type PayrollItemType = "bonus" | "allowance" | "deduction" | "tax" | "insurance" | string;

export type PayrollItem = {
  id: number;
  item_type: PayrollItemType;
  title: string;
  amount: number | string;
  is_auto?: boolean;
  note?: string | null;
  sort_order?: number;
};

export type EmployeeUnpaidDebtPurchase = {
  id: number;
  created_at_jalali?: string | null;
  total_amount: number;
  paid_amount: number;
  outstanding_amount: number;
  items_summary?: string;
};

export type EmployeeUnpaidDebtsSummary = {
  employee_id: number;
  phone?: string | null;
  debt_count: number;
  total_debt_amount: number;
  purchases: EmployeeUnpaidDebtPurchase[];
};

export const PAYROLL_ITEM_TYPE_OPTIONS: Array<{ value: PayrollItemType; label: string }> = [
  { value: "bonus", label: "پاداش" },
  { value: "allowance", label: "مزایا / بن" },
  { value: "deduction", label: "کسر" },
  { value: "tax", label: "مالیات" },
  { value: "insurance", label: "بیمه" },
];

export const PAYROLL_ITEM_PRESETS: Array<{ type: PayrollItemType; title: string }> = [
  { type: "bonus", title: "پاداش" },
  { type: "allowance", title: "بن / حق خواربار" },
  { type: "allowance", title: "حق اولاد" },
  { type: "deduction", title: "جریمه / غیبت مازاد" },
  { type: "tax", title: "مالیات حقوق" },
  { type: "insurance", title: "بیمه سهم کارمند" },
];

export type Employee = {
  id: number;
  name: string;
  phone?: string;
  username?: string;
  salary_type?: SalaryType | string;
  base_salary?: number;
  base_work_hours?: number;
  hourly_wage?: number;
  commission_percent?: number;
  fixed_monthly_amount?: number;
  permissions?: string[] | Array<{ key?: string; name?: string; permission?: string }>;
  shop_permissions?: string[] | Array<{ key?: string; name?: string; permission?: string }>;
};

export type PayrollSalaryBreakdown = {
  base_salary?: number;
  base_work_hours?: number;
  overtime_hours?: number;
  overtime_amount?: number;
  days_worked?: number;
  salary_type?: SalaryType | string;
  base_earned_amount?: number;
  commission_sales_amount?: number;
  commission_amount?: number;
  items_addition_total?: number;
  items_deduction_total?: number;
};

export type PayrollStatus = "pending" | "partial" | "paid" | string;

export type PayrollPaymentType = "salary" | "advance" | "other" | string;

export type PayrollPayment = {
  id: number;
  amount: number | string;
  payment_type?: PayrollPaymentType;
  title?: string | null;
  note?: string | null;
  created_at?: string;
};

export type Payroll = {
  id: number;
  employee_id?: number;
  shop_employee_id?: number;
  employee_name?: string;
  employee?: Employee;
  year?: number;
  month?: number;
  payroll_year?: number;
  payroll_month?: number;
  hours_worked: number;
  days_worked?: number;
  salary_type_snapshot?: SalaryType | string;
  hourly_wage?: number;
  overtime_hours?: number;
  overtime_amount?: number;
  salary_amount?: number | string;
  base_earned_amount?: number | string;
  items_addition_total?: number | string;
  items_deduction_total?: number | string;
  commission_sales_amount?: number | string;
  commission_amount?: number | string;
  salary_breakdown?: PayrollSalaryBreakdown;
  items?: PayrollItem[];
  total_paid?: number | string;
  remaining?: number | string;
  salary_calculated?: boolean;
  payments?: PayrollPayment[];
  status?: PayrollStatus;
  paid_at?: string | null;
};

export type PayrollSettings = {
  salary_hourly_wage: number;
  salary_monthly_work_hours: number;
  payroll_tax_percent?: number;
  payroll_insurance_employee_percent?: number;
  payroll_insurance_employer_percent?: number;
  payroll_tax_fixed?: number;
  payroll_insurance_fixed?: number;
};

export const PAYMENT_TYPE_OPTIONS = [
  { value: "salary", label: "پرداخت حقوق" },
  { value: "advance", label: "مساعده" },
  { value: "other", label: "سایر" },
] as const;

export const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export const formatNumber = (n: number) =>
  new Intl.NumberFormat("fa-IR").format(Math.floor(n || 0));

export function parseAmount(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? "")
    .replace(/,/g, "")
    .replace(/٬/g, "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\s/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatInputWithSeparator(value: string): string {
  const digitsOnly = String(value ?? "").replace(/[^\d۰-۹٠-٩]/g, "");
  if (!digitsOnly) return "";
  return formatNumber(parseAmount(digitsOnly));
}

export function getCurrentJalaliYearMonth(): { year: number; month: number } {
  const d = new DateObject({ calendar: persian, locale: persian_fa });
  return { year: d.year, month: d.month.number };
}

export function createJalaliDateObject(year: number, month: number): DateObject {
  return new DateObject({
    year,
    month,
    day: 1,
    calendar: persian,
    locale: persian_fa,
  });
}

export function parseJalaliMonthPicker(
  value: DateObject | DateObject[] | null | undefined,
): { year: number; month: number } | null {
  if (!value || Array.isArray(value)) return null;
  const d = value instanceof DateObject ? value : new DateObject(value);
  return { year: d.year, month: d.month.number };
}

export function formatJalaliYearMonth(year: number, month: number): string {
  const label = PERSIAN_MONTHS[month - 1] || String(month);
  return `${label} ${formatNumber(year)}`;
}

export function buildJalaliYearOptions(existingYears: number[]): number[] {
  const { year: currentYear } = getCurrentJalaliYearMonth();
  const years = new Set<number>([currentYear, currentYear - 1]);
  existingYears.forEach((y) => {
    if (y > 0) years.add(y);
  });
  return Array.from(years).sort((a, b) => b - a);
}

export function normalizeSearchText(value: string): string {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  return value
    .trim()
    .toLowerCase()
    .replace(/[۰-۹]/g, (c) => String(persianDigits.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(arabicDigits.indexOf(c)));
}

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function extractList<T>(res: unknown): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res as T[];
  const obj = res as { data?: unknown };
  if (Array.isArray(obj.data)) return obj.data as T[];
  return [];
}

export function extractSettings(res: unknown): PayrollSettings {
  const obj = res as { data?: Record<string, unknown> } & Record<string, unknown>;
  const src = obj?.data && typeof obj.data === "object" ? obj.data : obj;
  return {
    salary_hourly_wage: Number(src?.salary_hourly_wage) || 0,
    salary_monthly_work_hours: Number(src?.salary_monthly_work_hours) || 0,
    payroll_tax_percent: Number(src?.payroll_tax_percent) || 0,
    payroll_insurance_employee_percent: Number(src?.payroll_insurance_employee_percent) || 0,
    payroll_insurance_employer_percent: Number(src?.payroll_insurance_employer_percent) || 0,
    payroll_tax_fixed: Number(src?.payroll_tax_fixed) || 0,
    payroll_insurance_fixed: Number(src?.payroll_insurance_fixed) || 0,
  };
}

export function salaryTypeLabel(type?: SalaryType | string | null): string {
  const found = SALARY_TYPE_OPTIONS.find((o) => o.value === type);
  return found?.label || String(type || "ماهانه");
}

export function payrollItemTypeLabel(type?: PayrollItemType | string | null): string {
  const found = PAYROLL_ITEM_TYPE_OPTIONS.find((o) => o.value === type);
  return found?.label || String(type || "—");
}

export function isAdditionItemType(type?: string | null): boolean {
  return type === "bonus" || type === "allowance";
}

export function getPayrollItems(p: Payroll): PayrollItem[] {
  return Array.isArray(p.items) ? p.items : [];
}

export function getPayrollEmployeeId(p: Payroll): number {
  return Number(p.employee_id ?? p.shop_employee_id ?? p.employee?.id) || 0;
}

export function getPayrollYear(p: Payroll): number {
  return Number(p.year ?? p.payroll_year) || 0;
}

export function getPayrollMonth(p: Payroll): number {
  return Number(p.month ?? p.payroll_month) || 0;
}

export function getPayrollPayments(p: Payroll): PayrollPayment[] {
  return Array.isArray(p.payments) ? p.payments : [];
}

export function getPayrollSalary(p: Payroll, fallbackHourlyWage = 0): number {
  if (p.salary_amount != null && String(p.salary_amount) !== "") {
    return parseAmount(p.salary_amount);
  }
  return Number(p.hours_worked || 0) * Number(p.hourly_wage || fallbackHourlyWage || 0);
}

export function getPayrollTotalPaid(p: Payroll): number {
  if (p.total_paid != null && p.total_paid !== "") {
    return parseAmount(p.total_paid);
  }
  const fromPayments = getPayrollPayments(p).reduce(
    (sum, payment) => sum + parseAmount(payment.amount),
    0,
  );
  if (fromPayments > 0) return fromPayments;
  if (p.status === "paid") return getPayrollSalary(p);
  return 0;
}

export function getPayrollRemaining(p: Payroll): number {
  const raw =
    p.remaining != null && p.remaining !== ""
      ? parseAmount(p.remaining)
      : Math.max(0, getPayrollSalary(p) - getPayrollTotalPaid(p));
  return raw < 1 ? 0 : raw;
}

export function getPayrollStatus(p: Payroll): PayrollStatus {
  const remaining = getPayrollRemaining(p);
  const paid = getPayrollTotalPaid(p);
  const salary = getPayrollSalary(p);
  if (
    p.status === "partial" &&
    p.salary_calculated !== false &&
    paid > 0 &&
    salary > 0 &&
    remaining <= 0
  ) {
    return "paid";
  }
  if (p.status) return p.status;
  if (paid > 0 && remaining > 0) return "partial";
  if (remaining <= 0 && salary > 0) return "paid";
  return "pending";
}

export function isPayrollPaid(p: Payroll): boolean {
  return getPayrollStatus(p) === "paid";
}

export function payrollStatusLabel(status: PayrollStatus): string {
  if (status === "paid") return "تسویه";
  if (status === "partial") return "پرداخت ناقص";
  return "در انتظار";
}

export function payrollStatusColor(status: PayrollStatus): "success" | "info" | "warning" {
  if (status === "paid") return "success";
  if (status === "partial") return "info";
  return "warning";
}

export function paymentTypeLabel(type?: PayrollPaymentType): string {
  if (type === "advance") return "مساعده";
  if (type === "other") return "سایر";
  return "پرداخت حقوق";
}

export function isDailySalaryEmployee(employee?: Employee | null): boolean {
  return (employee?.salary_type || "monthly") === "daily";
}

export function employeeSalaryType(employee?: Employee | null): SalaryType {
  return (employee?.salary_type || "monthly") as SalaryType;
}

export function requiresHoursWorked(type?: SalaryType | string | null): boolean {
  return type === "monthly" || type === "hourly" || type === "mixed";
}

export function requiresDaysWorked(type?: SalaryType | string | null): boolean {
  return type === "daily";
}

export function allowsZeroWorkInput(type?: SalaryType | string | null): boolean {
  return type === "fixed" || type === "commission";
}

export function getPayrollSalaryType(
  payroll?: Payroll | null,
  employee?: Employee | null,
): SalaryType {
  const raw =
    payroll?.salary_type_snapshot ||
    payroll?.salary_breakdown?.salary_type ||
    employee?.salary_type ||
    payroll?.employee?.salary_type ||
    "monthly";
  return String(raw || "monthly") as SalaryType;
}

export function estimateSalaryFromEmployee(
  employee: Employee | undefined,
  hoursWorked: number,
  daysWorked = 0,
  overtimeHours = 0,
): number {
  if (!employee) return 0;
  const type = employeeSalaryType(employee);

  if (type === "daily") {
    if (daysWorked <= 0 && overtimeHours <= 0) return 0;
    const dailyWage = Number(employee.base_salary) || 0;
    const overtimeHourly = Number(employee.hourly_wage) || 0;
    return Math.round(dailyWage * daysWorked + overtimeHourly * overtimeHours);
  }

  if (type === "hourly") {
    const rate = Number(employee.hourly_wage) || 0;
    return Math.round(rate * (hoursWorked || 0) + rate * (overtimeHours || 0));
  }

  if (type === "fixed") {
    return Math.round(
      Number(employee.fixed_monthly_amount) || Number(employee.base_salary) || 0,
    );
  }

  if (type === "commission") {
    return Math.round(Number(employee.base_salary) || 0);
  }

  if (hoursWorked <= 0 && type !== "mixed") return 0;
  const baseSalary = Number(employee.base_salary) || 0;
  const baseHours = Number(employee.base_work_hours) || 0;
  const overtimeHourly = Number(employee.hourly_wage) || 0;

  if (baseHours > 0 && baseSalary > 0) {
    const regularHours = Math.min(hoursWorked, baseHours);
    const otHours = Math.max(0, hoursWorked - baseHours);
    const regularPay = (baseSalary / baseHours) * regularHours;
    return Math.round(regularPay + otHours * overtimeHourly);
  }

  if (overtimeHourly > 0) return Math.round(hoursWorked * overtimeHourly);
  return Math.round(baseSalary);
}

export function buildPayrollBody(
  employeeId: number,
  year: number,
  month: number,
  input: { hours?: number; days?: number; overtimeHours?: number; deductShopDebt?: boolean },
): Record<string, number | boolean> {
  const body: Record<string, number | boolean> = {
    shop_employee_id: employeeId,
    payroll_year: year,
    payroll_month: month,
  };
  if (input.days != null && input.days > 0) {
    body.days_worked = input.days;
    body.overtime_hours = Number(input.overtimeHours) || 0;
    body.hours_worked = 0;
  } else {
    body.hours_worked = Number(input.hours) || 0;
    if (input.overtimeHours != null && input.overtimeHours > 0) {
      body.overtime_hours = Number(input.overtimeHours) || 0;
    }
  }
  if (input.deductShopDebt) {
    body.deduct_shop_debt = true;
  }
  return body;
}

export function buildAdvanceBody(input: {
  employeeId: number;
  year: number;
  month: number;
  amount: number;
  note?: string;
  shopAccountId?: number | "";
}): Record<string, unknown> {
  const body: Record<string, unknown> = {
    shop_employee_id: input.employeeId,
    payroll_year: input.year,
    payroll_month: input.month,
    amount: input.amount,
  };
  if (input.note?.trim()) body.note = input.note.trim();
  if (input.shopAccountId !== "" && input.shopAccountId != null) {
    body.shop_account_id = input.shopAccountId;
  }
  return body;
}

export function hasPayrollHours(p: Payroll): boolean {
  return Number(p.hours_worked) > 0 || Number(p.days_worked) > 0 || Number(p.salary_amount) > 0;
}

export type PayrollPayslip = {
  shopName: string;
  employeeName: string;
  employeePhone: string;
  employeeCode: string;
  jobTitle: string;
  periodLabel: string;
  periodPhrase: string;
  issueDate: string;
  year: number;
  month: number;
  statusLabel: string;
  salaryType: SalaryType;
  hoursWorked: number;
  daysWorked: number;
  dailyWage: number;
  baseHours: number;
  overtimeHours: number;
  shortageHours: number;
  hourlyRate: number;
  overtimeHourly: number;
  regularPay: number;
  overtimePay: number;
  shortageAmount: number;
  baseEarned: number;
  commissionSales: number;
  commissionAmount: number;
  items: Array<{
    typeLabel: string;
    title: string;
    amount: number;
    signedAmount: number;
    itemType: PayrollItemType;
  }>;
  itemsAddition: number;
  itemsDeduction: number;
  salary: number;
  advances: number;
  salaryPayments: number;
  otherPayments: number;
  totalPaid: number;
  remaining: number;
  hasHours: boolean;
  payments: Array<{
    typeLabel: string;
    amount: number;
    title?: string;
    note?: string;
  }>;
};

/** ردیف‌های قابل نمایش در فیش کلاسیک (پرداخت / نرخ / کسورات) */
export type PayslipLine = {
  title: string;
  amount: number;
  unit?: number | null;
  qty?: number | null;
  qtyLabel?: string;
};

export function formatPayrollHours(n: number): string {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(n || 0);
}

export function readPayrollShopName(): string {
  if (typeof window === "undefined") return "";
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return (
      user.atelier_name ||
      user.shop_name ||
      user.shop?.name ||
      ""
    );
  } catch {
    return "";
  }
}

export function buildPayrollPayslip(
  payroll: Payroll,
  employee?: Employee | null,
  shopName = "",
): PayrollPayslip {
  const emp = employee || payroll.employee;
  const breakdown = payroll.salary_breakdown;
  const salaryType = getPayrollSalaryType(payroll, emp);
  const hoursWorked = Number(payroll.hours_worked) || 0;
  const daysWorked =
    Number(breakdown?.days_worked) || Number(payroll.days_worked) || 0;
  const baseHours =
    Number(breakdown?.base_work_hours) || Number(emp?.base_work_hours) || 0;
  const baseSalary =
    Number(breakdown?.base_salary) || Number(emp?.base_salary) || 0;
  const overtimeHourly =
    Number(emp?.hourly_wage) || Number(payroll.hourly_wage) || 0;
  const hourlyRate =
    salaryType === "daily"
      ? 0
      : baseHours > 0 && baseSalary > 0
        ? baseSalary / baseHours
        : 0;
  const overtimeHours =
    Number(breakdown?.overtime_hours) ||
    Number(payroll.overtime_hours) ||
    (salaryType === "daily"
      ? 0
      : baseHours > 0
        ? Math.max(0, hoursWorked - baseHours)
        : 0);
  const shortageHours =
    salaryType === "daily"
      ? 0
      : hoursWorked > 0 && baseHours > 0
        ? Math.max(0, baseHours - hoursWorked)
        : 0;
  const regularHours =
    salaryType === "daily"
      ? 0
      : hoursWorked > 0 && baseHours > 0
        ? Math.min(hoursWorked, baseHours)
        : hoursWorked;
  const overtimePay =
    Number(breakdown?.overtime_amount) || Math.round(overtimeHours * overtimeHourly);
  const regularPay =
    salaryType === "daily"
      ? Math.round(baseSalary * daysWorked)
      : salaryType === "hourly"
        ? Math.round(overtimeHourly * regularHours)
        : salaryType === "fixed"
          ? Math.round(Number(emp?.fixed_monthly_amount) || baseSalary)
          : Math.round(hourlyRate * regularHours);
  const shortageAmount = Math.round(hourlyRate * shortageHours);
  const salary = getPayrollSalary(payroll);
  const baseEarned =
    Number(breakdown?.base_earned_amount) ||
    parseAmount(payroll.base_earned_amount) ||
    Math.max(
      0,
      salary -
        (Number(breakdown?.items_addition_total) || parseAmount(payroll.items_addition_total)) +
        (Number(breakdown?.items_deduction_total) || parseAmount(payroll.items_deduction_total)),
    );
  const items = getPayrollItems(payroll).map((item) => {
    const amount = parseAmount(item.amount);
    const signed = isAdditionItemType(item.item_type) ? amount : -amount;
    return {
      typeLabel: payrollItemTypeLabel(item.item_type),
      title: item.title,
      amount,
      signedAmount: signed,
      itemType: item.item_type,
    };
  });
  const itemsAddition =
    Number(breakdown?.items_addition_total) ||
    parseAmount(payroll.items_addition_total) ||
    items.filter((i) => i.signedAmount > 0).reduce((s, i) => s + i.amount, 0);
  const itemsDeduction =
    Number(breakdown?.items_deduction_total) ||
    parseAmount(payroll.items_deduction_total) ||
    items.filter((i) => i.signedAmount < 0).reduce((s, i) => s + i.amount, 0);
  const payments = getPayrollPayments(payroll).map((payment) => ({
    typeLabel: paymentTypeLabel(payment.payment_type),
    amount: parseAmount(payment.amount),
    title: payment.title || undefined,
    note: payment.note || undefined,
  }));
  const advances = payments
    .filter((p) => p.typeLabel === "مساعده")
    .reduce((sum, p) => sum + p.amount, 0);
  const salaryPayments = payments
    .filter((p) => p.typeLabel === "پرداخت حقوق")
    .reduce((sum, p) => sum + p.amount, 0);
  const otherPayments = payments
    .filter((p) => p.typeLabel === "سایر")
    .reduce((sum, p) => sum + p.amount, 0);

  const year = getPayrollYear(payroll);
  const month = getPayrollMonth(payroll);
  const monthName = PERSIAN_MONTHS[month - 1] || String(month);
  const employeeId = getPayrollEmployeeId(payroll) || emp?.id || 0;

  return {
    shopName: shopName || readPayrollShopName(),
    employeeName:
      payroll.employee_name || emp?.name || "—",
    employeePhone: emp?.phone || "—",
    employeeCode: employeeId ? formatNumber(employeeId) : "—",
    jobTitle: salaryTypeLabel(salaryType),
    periodLabel: formatJalaliYearMonth(year, month),
    periodPhrase: `در ${monthName} ماه سال ${formatNumber(year)}`,
    issueDate: new DateObject({ calendar: persian, locale: persian_fa }).format("YYYY/MM/DD"),
    year,
    month,
    statusLabel: payrollStatusLabel(getPayrollStatus(payroll)),
    salaryType,
    hoursWorked,
    daysWorked,
    dailyWage: salaryType === "daily" ? baseSalary : 0,
    baseHours,
    overtimeHours,
    shortageHours,
    hourlyRate: Math.round(hourlyRate),
    overtimeHourly,
    regularPay,
    overtimePay,
    shortageAmount,
    baseEarned,
    commissionSales:
      Number(breakdown?.commission_sales_amount) || parseAmount(payroll.commission_sales_amount),
    commissionAmount:
      Number(breakdown?.commission_amount) || parseAmount(payroll.commission_amount),
    items,
    itemsAddition,
    itemsDeduction,
    salary,
    advances,
    salaryPayments,
    otherPayments,
    totalPaid: getPayrollTotalPaid(payroll),
    remaining: getPayrollRemaining(payroll),
    hasHours: hoursWorked > 0 || daysWorked > 0,
    payments,
  };
}

/** ساخت ردیف‌های پرداخت‌ها / نرخ‌ها / کسورات برای فیش کلاسیک */
export function buildPayslipClassicLines(slip: PayrollPayslip): {
  payments: PayslipLine[];
  rates: PayslipLine[];
  deductions: PayslipLine[];
  totalPayments: number;
  totalDeductions: number;
  /** حقوق خالص دوره (از فیش ثبت‌شده) */
  netPayable: number;
  /** جمع پرداخت‌شده (مساعده + حقوق + سایر) */
  totalPaid: number;
  /** مانده‌ای که هنوز باید پرداخت شود */
  remaining: number;
} {
  const payments: PayslipLine[] = [];
  const rates: PayslipLine[] = [];
  const deductions: PayslipLine[] = [];

  const baseTitle =
    slip.salaryType === "daily"
      ? "حقوق روزها"
      : slip.salaryType === "hourly"
        ? "حقوق ساعتی"
        : slip.salaryType === "fixed"
          ? "حقوق توافقی"
          : "پایه حقوق";

  // مبلغ کارکرد همین دوره (کمبود ساعت از قبل در این مبلغ لحاظ شده؛ دوباره کسر نشود)
  const baseAmount =
    slip.baseEarned > 0
      ? slip.baseEarned
      : slip.regularPay || (slip.salaryType === "fixed" ? slip.salary : 0);
  if (baseAmount > 0) {
    payments.push({ title: baseTitle, amount: baseAmount });
  }

  if (slip.salaryType === "daily") {
    if (slip.dailyWage > 0 || slip.daysWorked > 0) {
      rates.push({
        title: "دستمزد روزانه",
        amount: Math.round(slip.dailyWage * slip.daysWorked),
        unit: slip.dailyWage,
        qty: slip.daysWorked,
        qtyLabel: "روز",
      });
    }
  } else if (slip.salaryType === "hourly") {
    if (slip.overtimeHourly > 0 || slip.hoursWorked > 0) {
      rates.push({
        title: "نرخ ساعتی",
        amount: slip.regularPay,
        unit: slip.overtimeHourly,
        qty: slip.hoursWorked,
        qtyLabel: "ساعت",
      });
    }
  } else if (slip.salaryType !== "commission" && slip.salaryType !== "fixed") {
    if (slip.hourlyRate > 0 || slip.hoursWorked > 0) {
      rates.push({
        title: "حقوق / ساعت",
        amount: slip.regularPay,
        unit: slip.hourlyRate,
        qty: slip.hasHours ? Math.min(slip.hoursWorked, slip.baseHours || slip.hoursWorked) : 0,
        qtyLabel: "ساعت",
      });
    }
  }

  if (slip.overtimePay > 0 || slip.overtimeHours > 0) {
    // اگر پایه از baseEarned آمده معمولاً اضافه‌کار داخلش هست؛ فقط با regularPay جدا نشان بده
    if (!(slip.baseEarned > 0) && slip.overtimePay > 0) {
      payments.push({ title: "اضافه‌کاری", amount: slip.overtimePay });
    }
    rates.push({
      title: "اضافه‌کاری",
      amount: slip.overtimePay,
      unit: slip.overtimeHourly,
      qty: slip.overtimeHours,
      qtyLabel: "ساعت",
    });
  }

  if (slip.commissionAmount > 0) {
    payments.push({ title: "پورسانت فروش", amount: slip.commissionAmount });
  }

  for (const item of slip.items) {
    if (item.signedAmount > 0) {
      payments.push({ title: item.title || item.typeLabel, amount: item.amount });
    } else if (item.signedAmount < 0) {
      deductions.push({ title: item.title || item.typeLabel, amount: item.amount });
    }
  }

  // کمبود ساعت فقط در ستون نرخ/کارکرد؛ چون پایه حقوق همین الان روی کارکرد واقعی است
  if (slip.shortageHours > 0) {
    rates.push({
      title: "کسر کار / مرخصی",
      amount: slip.shortageAmount,
      unit: slip.hourlyRate,
      qty: slip.shortageHours,
      qtyLabel: "ساعت",
    });
  }

  const totalPayments = payments.reduce((s, r) => s + r.amount, 0);
  const totalDeductions = deductions.reduce((s, r) => s + r.amount, 0);
  // منبع حقیقت برای تسویه: مبلغ فیش و ماندهٔ پرداخت
  const netPayable = Math.max(0, slip.salary);
  const totalPaid = Math.max(0, slip.totalPaid);
  const remaining = Math.max(0, slip.remaining);

  return {
    payments,
    rates,
    deductions,
    totalPayments,
    totalDeductions,
    netPayable,
    totalPaid,
    remaining,
  };
}

export function buildPayrollUrl(year: number | "all", month: number | "all"): string {
  const params = new URLSearchParams();
  if (year !== "all") params.set("year", String(year));
  if (month !== "all") params.set("month", String(month));
  const qs = params.toString();
  return `/api/employee-payrolls${qs ? `?${qs}` : ""}`;
}
