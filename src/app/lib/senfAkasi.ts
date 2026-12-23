import { getUserPhoneFromRecord, isSuperAdminPhone } from "@/app/lib/superAdmin";

export const SENF_HOME = "/senf";
export const SENF_LOGIN = "/main/login";
export const SENF_APP_HOME = "/main/home";
export const SENF_STAFF_HOME = "/main/karmandan/home";

export const SENF_ADMIN_PATHS = [
  "/main/home",
  "/main/atelie",
  "/main/cameraman",
  "/main/marasemat",
  "/main/payamak",
  "/main/sms-packages",
  "/main/morakhasi",
  "/main/talar",
  "/main/bagh",
  "/main/admins",
];

export function isSenfPath(pathname: string | null | undefined): boolean {
  const path = pathname || "";
  return path === "/senf" || path.startsWith("/senf/") || path === "/main" || path.startsWith("/main/");
}

export function isSenfGuildRole(role: { id?: number | string; name?: string } | null | undefined): boolean {
  if (!role) return false;
  const id = Number(role.id);
  const name = String(role.name || "");
  return id === 2 || name === "آتلیه دار" || name === "واحد صنفی" || name === "فروشگاه";
}

export function isShopOnlyAccount(user: Record<string, unknown> | null | undefined): boolean {
  if (!user) return false;
  const staff = String(user.shop_staff_role || "");
  if (staff === "owner" || staff === "staff" || staff === "auditor") return true;
  return String(user.project_type || "") === "oil";
}

export function isSenfLoginMessage(message: string | null | undefined): boolean {
  return /\/main|صنف عکاسی/.test(String(message || ""));
}

export function isSenfSuperAdminUser(user: Record<string, unknown> | null | undefined): boolean {
  return isSuperAdminPhone(getUserPhoneFromRecord(user));
}

export function isSenfAdminUser(user: Record<string, unknown> | null | undefined): boolean {
  if (!user) return false;
  if (isSenfSuperAdminUser(user)) return true;
  const roles = Array.isArray(user.roles) ? user.roles : [];
  return roles.some((role: any) => role?.name === "ادمین" || Number(role?.id) === 1);
}

export function isSenfAdminPath(pathname: string | null | undefined): boolean {
  const path = pathname || "";
  return SENF_ADMIN_PATHS.some((item) => path === item || path.startsWith(item + "/"));
}

export function senfCityQuery(baseUrl: string, cityId: string): string {
  if (!cityId) return baseUrl;
  return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}city_id=${encodeURIComponent(cityId)}`;
}
