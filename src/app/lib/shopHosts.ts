/** دامنهٔ اختصاصی فروشگاه → کد فروشگاه در مسیر (مثل /shikshoo). */
const BUILTIN_SHOP_HOSTS: Record<string, string> = {
  "shiikshoo.ir": "shikshoo",
  "www.shiikshoo.ir": "shikshoo",
};

/**
 * فرمت env: host:code,host:code
 * مثال: NEXT_PUBLIC_SHOP_HOSTS=shiikshoo.ir:shikshoo,www.shiikshoo.ir:shikshoo
 */
function shopHostsFromEnv(): Record<string, string> {
  const raw = process.env.NEXT_PUBLIC_SHOP_HOSTS || "";
  const out: Record<string, string> = {};
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(":");
    if (colon <= 0) continue;
    const host = trimmed.slice(0, colon).trim().toLowerCase();
    const code = trimmed.slice(colon + 1).trim().toLowerCase();
    if (host && code) out[host] = code;
  }
  return out;
}

export function shopHostMap(): Record<string, string> {
  return { ...BUILTIN_SHOP_HOSTS, ...shopHostsFromEnv() };
}

function normalizeHostPart(part: string): string {
  return part.trim().toLowerCase().replace(/:\d+$/, "");
}

/** از هدر host / x-forwarded-host کد فروشگاه را برمی‌گرداند. */
export function getShopCodeFromHostname(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const map = shopHostMap();
  for (const part of raw.split(",")) {
    const host = normalizeHostPart(part);
    if (host && map[host]) return map[host];
  }
  return null;
}

export function isShopHostname(raw: string | null | undefined): boolean {
  return getShopCodeFromHostname(raw) !== null;
}

/**
 * مسیر معادل داخل اپ فروشگاه؛ null یعنی همین مسیر باید بماند.
 * روی دامنهٔ اختصاصی / → /{shopCode} و /cart → /{shopCode}/cart
 */
export function shopHostPathFor(
  pathname: string,
  shopCode: string,
): string | null {
  const code = shopCode.trim().toLowerCase();
  if (!code) return null;

  const prefix = `/${code}`;
  if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return null;

  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  if (pathname === "/pay" || pathname.startsWith("/pay/")) return null;
  if (pathname === "/_next" || pathname.startsWith("/_next/")) return null;

  return pathname === "/" ? prefix : `${prefix}${pathname}`;
}
