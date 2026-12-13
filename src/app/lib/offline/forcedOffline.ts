/**
 * حالت آفلاین دستی: کاربر از هدر سوییچ می‌کند تا با اینترنت ناپایدار کار کند.
 * در پس‌زمینه هر ۵ دقیقه کیفیت اتصال با API لیست محصول سنجیده می‌شود.
 */

export const FORCED_OFFLINE_STORAGE_KEY = "webino_forced_offline";
export const FORCED_OFFLINE_CHANGED_EVENT = "webino-forced-offline-changed";
export const FORCED_OFFLINE_STABLE_EVENT = "webino-forced-offline-stable";

/** فاصله بین تلاش‌های پایش وقتی هنوز کند است */
export const OFFLINE_PROBE_INTERVAL_MS = 5 * 60 * 1000;

/** فاصله بین دو درخواست تأیید وقتی اولی خوب بود */
export const OFFLINE_PROBE_CONFIRM_DELAY_MS = 30 * 1000;

/** سقف «خوب» برای لیست محصول (ms) */
export const OFFLINE_PRODUCT_GOOD_MS = 12_000;

/** تایم‌اوت سخت برای درخواست لیست محصول در پایش */
export const OFFLINE_PRODUCT_PROBE_TIMEOUT_MS = 20_000;

/** سقف «خوب» برای درخواست سبک تأیید (ms) */
export const OFFLINE_LIGHT_GOOD_MS = 5_000;

export const OFFLINE_LIGHT_PROBE_TIMEOUT_MS = 8_000;

export type ForcedOfflineProbeResult = "good" | "slow" | "fail";

export function isForcedOfflineStored(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(FORCED_OFFLINE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setForcedOfflineMode(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) localStorage.setItem(FORCED_OFFLINE_STORAGE_KEY, "1");
    else localStorage.removeItem(FORCED_OFFLINE_STORAGE_KEY);
  } catch {
    /* ignore quota */
  }
  window.dispatchEvent(
    new CustomEvent(FORCED_OFFLINE_CHANGED_EVENT, { detail: { enabled: Boolean(enabled) } }),
  );
}

export function toggleForcedOfflineMode(): boolean {
  const next = !isForcedOfflineStored();
  setForcedOfflineMode(next);
  return next;
}

export function notifyForcedOfflineStable(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(FORCED_OFFLINE_STABLE_EVENT));
}

export function subscribeForcedOffline(listener: (enabled: boolean) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onChange = (event: Event) => {
    const detail = (event as CustomEvent<{ enabled?: boolean }>).detail;
    if (typeof detail?.enabled === "boolean") listener(detail.enabled);
    else listener(isForcedOfflineStored());
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === FORCED_OFFLINE_STORAGE_KEY || event.key === null) {
      listener(isForcedOfflineStored());
    }
  };
  window.addEventListener(FORCED_OFFLINE_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(FORCED_OFFLINE_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
