"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import tokenCode from "@/app/coponent/tokenCode";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import {
  applyOutboxStockHolds,
  listPendingOutboxItems,
  saveProductsCache,
} from "@/app/lib/offline";
import {
  FORCED_OFFLINE_STABLE_EVENT,
  OFFLINE_LIGHT_GOOD_MS,
  OFFLINE_LIGHT_PROBE_TIMEOUT_MS,
  OFFLINE_PROBE_CONFIRM_DELAY_MS,
  OFFLINE_PROBE_INTERVAL_MS,
  OFFLINE_PRODUCT_GOOD_MS,
  OFFLINE_PRODUCT_PROBE_TIMEOUT_MS,
  isForcedOfflineStored,
  notifyForcedOfflineStable,
  setForcedOfflineMode,
  subscribeForcedOffline,
  type ForcedOfflineProbeResult,
} from "@/app/lib/offline/forcedOffline";

type ForcedOfflineContextValue = {
  forcedOffline: boolean;
  probing: boolean;
  setForcedOffline: (enabled: boolean) => void;
  toggleForcedOffline: () => void;
};

const ForcedOfflineContext = createContext<ForcedOfflineContextValue | null>(null);

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error("OFFLINE_PROBE_TIMEOUT")), timeoutMs);
    }),
  ]);
}

async function probeProductList(): Promise<ForcedOfflineProbeResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return "fail";
  const token = tokenCode();
  if (!token) return "fail";
  const startedAt = Date.now();
  try {
    const res = await withTimeout(
      apiRequestError("Get", {}, {}, `/api/product-all`, true, true, token),
      OFFLINE_PRODUCT_PROBE_TIMEOUT_MS,
    );
    const elapsed = Date.now() - startedAt;
    if (!res || (res as { hasError?: boolean }).hasError) return "fail";
    if (Array.isArray(res) && res.length > 0) {
      try {
        let next = res;
        try {
          const pending = await listPendingOutboxItems();
          next = applyOutboxStockHolds(res, pending);
        } catch {
          /* keep catalog */
        }
        await saveProductsCache(next);
      } catch {
        /* cache optional */
      }
    }
    return elapsed <= OFFLINE_PRODUCT_GOOD_MS ? "good" : "slow";
  } catch {
    return "slow";
  }
}

async function probeLightApi(): Promise<ForcedOfflineProbeResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return "fail";
  const token = tokenCode();
  if (!token) return "fail";
  const startedAt = Date.now();
  try {
    const res = await withTimeout(
      apiRequestError("Get", {}, {}, `/api/settings/loyalty-credit`, true, true, token),
      OFFLINE_LIGHT_PROBE_TIMEOUT_MS,
    );
    const elapsed = Date.now() - startedAt;
    if (!res || (res as { hasError?: boolean }).hasError) return "fail";
    return elapsed <= OFFLINE_LIGHT_GOOD_MS ? "good" : "slow";
  } catch {
    return "slow";
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => resolve(), ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function useForcedOffline(): ForcedOfflineContextValue {
  const ctx = useContext(ForcedOfflineContext);
  if (!ctx) {
    return {
      forcedOffline: false,
      probing: false,
      setForcedOffline: setForcedOfflineMode,
      toggleForcedOffline: () => {
        const next = !isForcedOfflineStored();
        setForcedOfflineMode(next);
      },
    };
  }
  return ctx;
}

export default function ForcedOfflineProvider({ children }: { children: ReactNode }) {
  const [forcedOffline, setForcedOfflineState] = useState(false);
  const [probing, setProbing] = useState(false);
  const [stableOpen, setStableOpen] = useState(false);
  const loopGenerationRef = useRef(0);

  useEffect(() => {
    setForcedOfflineState(isForcedOfflineStored());
    return subscribeForcedOffline((enabled) => {
      setForcedOfflineState(enabled);
      if (!enabled) setStableOpen(false);
    });
  }, []);

  const setForcedOffline = useCallback((enabled: boolean) => {
    setForcedOfflineMode(enabled);
  }, []);

  const toggleForcedOffline = useCallback(() => {
    const next = !isForcedOfflineStored();
    setForcedOfflineMode(next);
    toast.info(next ? "حالت آفلاین فعال شد" : "حالت آنلاین فعال شد", {
      toastId: "forced-offline-toggle",
    });
  }, []);

  // پایش دوره‌ای وقتی کاربر عمداً آفلاین است
  useEffect(() => {
    if (!forcedOffline) return;

    const controller = new AbortController();
    const generation = ++loopGenerationRef.current;

    const runLoop = async () => {
      while (!controller.signal.aborted && generation === loopGenerationRef.current) {
        try {
          await sleep(OFFLINE_PROBE_INTERVAL_MS, controller.signal);
        } catch {
          return;
        }
        if (!isForcedOfflineStored() || controller.signal.aborted) return;

        setProbing(true);
        const first = await probeProductList();
        if (controller.signal.aborted || !isForcedOfflineStored()) {
          setProbing(false);
          return;
        }
        if (first !== "good") {
          setProbing(false);
          continue;
        }

        try {
          await sleep(OFFLINE_PROBE_CONFIRM_DELAY_MS, controller.signal);
        } catch {
          setProbing(false);
          return;
        }
        if (!isForcedOfflineStored() || controller.signal.aborted) {
          setProbing(false);
          return;
        }

        const second = await probeLightApi();
        setProbing(false);
        if (controller.signal.aborted || !isForcedOfflineStored()) return;
        if (second === "good") {
          notifyForcedOfflineStable();
          setStableOpen(true);
          // تا وقتی کاربر تصمیم نگیرد، دوباره ۵ دقیقه صبر می‌کنیم
          continue;
        }
      }
    };

    void runLoop();
    return () => {
      controller.abort();
    };
  }, [forcedOffline]);

  useEffect(() => {
    const onStable = () => setStableOpen(true);
    window.addEventListener(FORCED_OFFLINE_STABLE_EVENT, onStable);
    return () => window.removeEventListener(FORCED_OFFLINE_STABLE_EVENT, onStable);
  }, []);

  const goOnline = () => {
    setStableOpen(false);
    setForcedOfflineMode(false);
    toast.success("به حالت آنلاین برگشتید");
  };

  const stayOffline = () => {
    setStableOpen(false);
  };

  const value = useMemo(
    () => ({
      forcedOffline,
      probing,
      setForcedOffline,
      toggleForcedOffline,
    }),
    [forcedOffline, probing, setForcedOffline, toggleForcedOffline],
  );

  return (
    <ForcedOfflineContext.Provider value={value}>
      {children}
      <Dialog open={stableOpen && forcedOffline} onClose={stayOffline} fullWidth maxWidth="xs">
        <DialogTitle sx={{ direction: "rtl", textAlign: "right" }}>اینترنت پایدار شد</DialogTitle>
        <DialogContent>
          <Typography sx={{ direction: "rtl", textAlign: "right", color: "var(--admin-text)", lineHeight: 1.9 }}>
            دو درخواست متوالی با سرعت مناسب انجام شد. می‌توانید به حالت آنلاین برگردید یا فعلاً آفلاین بمانید.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ direction: "rtl", justifyContent: "flex-start", px: 2, pb: 2, gap: 1 }}>
          <Button variant="contained" onClick={goOnline} sx={{ backgroundColor: "var(--admin-accent)" }}>
            آنلاین شو
          </Button>
          <Button color="inherit" onClick={stayOffline}>
            فعلاً آفلاین بمان
          </Button>
        </DialogActions>
      </Dialog>
    </ForcedOfflineContext.Provider>
  );
}
