const SENF_SMS_PATTERNS = [
  "ثبت مراسم",
  "عدم تایید مراسم",
  "واحد صنفی",
  "مرخصی",
  "صنف فیلم برداری و عکاسی",
  "صنف عکاسی",
  "فیلم بردار",
  "فیلم‌بردار",
  "عکاس",
  "آتلیه",
  "اتلیه",
  "تالار",
  "کد احراز هویت",
];

const EXCLUDED_SMS_PATTERNS = [
  "ثبت‌نام فروشگاه",
  "ثبت نام فروشگاه",
  "تعویض روغن",
  "قرارداد وبینو",
  "قرارداد حسابداری",
  "اعتبار ارسال پیامک فروشگاه",
  "بیلیارد",
  "کد ورود",
];

export function isSenfSmsText(text: unknown): boolean {
  const value = String(text || "");
  if (!value.trim()) return false;
  if (EXCLUDED_SMS_PATTERNS.some((pattern) => value.includes(pattern))) return false;
  return SENF_SMS_PATTERNS.some((pattern) => value.includes(pattern));
}
