export const BROADCAST_SMS_BATCH_STORAGE_KEY = "broadcast_sms_batch_progress";

export const BROADCAST_SMS_BATCH_SIZE = 300;
export const BROADCAST_SMS_BATCH_DELAY_MS = 10_000;

export type BroadcastSmsBatchProgress = {
  message: string;
  phones: string[];
  sentPhones: string[];
  failedPhones: string[];
  updatedAt: number;
};

export function loadBroadcastSmsBatchProgress(): BroadcastSmsBatchProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(BROADCAST_SMS_BATCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BroadcastSmsBatchProgress>;
    if (typeof parsed.message !== "string" || !Array.isArray(parsed.phones)) return null;
    const phones = parsed.phones.map(String).filter(Boolean);
    if (phones.length === 0) return null;
    return {
      message: parsed.message,
      phones,
      sentPhones: Array.isArray(parsed.sentPhones)
        ? parsed.sentPhones.map(String).filter(Boolean)
        : [],
      failedPhones: Array.isArray(parsed.failedPhones)
        ? parsed.failedPhones.map(String).filter(Boolean)
        : [],
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveBroadcastSmsBatchProgress(progress: BroadcastSmsBatchProgress): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      BROADCAST_SMS_BATCH_STORAGE_KEY,
      JSON.stringify({ ...progress, updatedAt: Date.now() }),
    );
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearBroadcastSmsBatchProgress(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(BROADCAST_SMS_BATCH_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function remainingBroadcastPhones(progress: BroadcastSmsBatchProgress): string[] {
  const done = new Set([...progress.sentPhones, ...progress.failedPhones]);
  return progress.phones.filter((p) => !done.has(p));
}

export function chunkPhones(phones: string[], size: number): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < phones.length; i += size) {
    chunks.push(phones.slice(i, i + size));
  }
  return chunks;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/** Sleep that ends early when `shouldAbort` returns true (checked every 250ms). */
export async function sleepUnless(
  ms: number,
  shouldAbort: () => boolean,
): Promise<"done" | "aborted"> {
  const started = Date.now();
  while (Date.now() - started < ms) {
    if (shouldAbort()) return "aborted";
    const left = ms - (Date.now() - started);
    await sleep(Math.min(250, Math.max(0, left)));
  }
  return shouldAbort() ? "aborted" : "done";
}
