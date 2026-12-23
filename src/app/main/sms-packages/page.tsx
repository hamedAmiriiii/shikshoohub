"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@mui/material";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import tokenCode from "@/app/coponent/tokenCode";
import { consumePaymentReturn, formatToman } from "@/app/lib/atelierZarinpal";
import { isSenfAdminUser, isSenfSuperAdminUser } from "@/app/lib/senfAkasi";
import { useRouter } from "next/navigation";

type PackageItem = {
  id: number;
  name: string;
  sms_count: number;
  price_toman?: number | null;
  price_rial?: number | null;
};

type Quota = {
  balance?: number | null;
  low_quota?: boolean;
  message?: string | null;
};

export default function SenfSmsPackagesPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [buyingId, setBuyingId] = useState<number | null>(null);
  const [gateway, setGateway] = useState<"zarinpal" | "sep">("zarinpal");
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    const token = tokenCode();
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    const res: any = await FetchWithJwtClient("GET", "/api/admin/senf-sms-packages", token, {});
    setLoading(false);
    if (res?.hasError) {
      const message = res?.statusCode === 404
        ? "سرویس بسته پیامکی ادمین شهری هنوز روی سرور فعال نشده است."
        : (res?.message || "بسته‌های پیامکی دریافت نشد");
      setLoadError(message);
      return;
    }
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res?.sms_packages) ? res.sms_packages : [];
    setPackages(list);
    setQuota(res?.quota || null);
    if (res?.default_gateway === "sep" || res?.default_gateway === "zarinpal") {
      setGateway(res.default_gateway);
    }
  }, []);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!isSenfAdminUser(user) || isSenfSuperAdminUser(user)) {
        router.replace("/main/home");
        return;
      }
      setAllowed(true);
    } catch {
      router.replace("/main/login");
    }
  }, [router]);

  useEffect(() => {
    if (!allowed) return;
    const result = consumePaymentReturn();
    if (result) {
      if (result.ok) toast.success("پرداخت موفق بود. اعتبار پیامک شارژ شد.");
      else toast.error("پرداخت انجام نشد یا لغو شد.");
    }
    void load();
  }, [allowed, load]);

  const buy = async (pkg: PackageItem) => {
    const token = tokenCode();
    if (!token || buyingId) return;
    setBuyingId(pkg.id);
    const res: any = await FetchWithJwtClient(
      "POST",
      `/api/admin/senf-sms-packages/${pkg.id}/purchase`,
      token,
      {},
      {
        body: JSON.stringify({
          gateway,
          return_url: typeof window !== "undefined" ? window.location.href.split("#")[0] : "",
        }),
      },
    );
    setBuyingId(null);
    if (res?.hasError || !res?.payment_url) {
      toast.error(res?.message || "اتصال به درگاه انجام نشد");
      return;
    }
    window.location.href = res.payment_url;
  };

  if (!allowed) return null;

  const remaining = Number(quota?.balance || 0);
  const low = Boolean(quota?.low_quota) || remaining <= 5;

  return (
    <div>
      <h1 className="senf-page-title">بسته پیامکی</h1>
      <p className="senf-page-sub">۲۰ پیامک اول رایگان است. بعد از آن همان بسته‌های فروشگاه شارژ می‌شود.</p>

      {quota ? (
        <div className={low ? "senf-sms-banner senf-sms-banner-low" : "senf-sms-banner"}>
          <strong>{remaining.toLocaleString("fa-IR")} پیامک باقی‌مانده</strong>
          <span>{low ? quota?.message || "شارژ پیامکی رو به اتمام است." : "هر ۷۰ کاراکتر یک پیامک حساب می‌شود."}</span>
        </div>
      ) : null}

      <div style={{ display: "flex", gap: 8, margin: "12px 0 16px" }}>
        <Button
          variant={gateway === "zarinpal" ? "contained" : "outlined"}
          onClick={() => setGateway("zarinpal")}
          sx={{ borderRadius: "12px", fontWeight: 700 }}
        >
          زرین‌پال
        </Button>
        <Button
          variant={gateway === "sep" ? "contained" : "outlined"}
          onClick={() => setGateway("sep")}
          sx={{ borderRadius: "12px", fontWeight: 700 }}
        >
          سامان کیش
        </Button>
      </div>

      {loading ? (
        <p className="senf-page-sub">در حال بارگذاری...</p>
      ) : loadError ? (
        <p className="senf-page-sub">{loadError}</p>
      ) : packages.length === 0 ? (
        <p className="senf-page-sub">بسته فعالی برای خرید وجود ندارد.</p>
      ) : (
        packages.map((pkg) => (
          <div key={pkg.id} className="senf-sms-package">
            <div>
              <strong>{pkg.name}</strong>
              <small>{Number(pkg.sms_count || 0).toLocaleString("fa-IR")} پیامک</small>
            </div>
            <div>
              <b>{formatToman(Number(pkg.price_toman || (pkg.price_rial ? pkg.price_rial / 10 : 0)))}</b>
              <Button
                variant="contained"
                disabled={buyingId === pkg.id}
                onClick={() => buy(pkg)}
                sx={{ mt: 1, borderRadius: "12px", fontWeight: 700 }}
              >
                خرید
              </Button>
            </div>
          </div>
        ))
      )}

      <ToastContainer autoClose={3000} style={{ marginBottom: "56px", borderRadius: "15px" }} position="bottom-right" />
    </div>
  );
}
