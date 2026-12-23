"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import tokenCode from "@/app/coponent/tokenCode";
import { isSenfAdminUser, isSenfSuperAdminUser } from "@/app/lib/senfAkasi";

type Quota = {
  applies?: boolean;
  balance?: number | null;
  low_quota?: boolean;
  message?: string | null;
};

export default function SenfSmsQuotaBanner() {
  const router = useRouter();
  const [quota, setQuota] = useState<Quota | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user") || "null");
        if (!isSenfAdminUser(user) || isSenfSuperAdminUser(user)) return;
        const token = tokenCode();
        if (!token) return;
        const res: any = await FetchWithJwtClient("GET", "/api/admin/senf-sms", token, {});
        if (!cancelled && res && !res.hasError) setQuota(res);
      } catch {
        /* سهمیه پیامک نباید صفحه را خراب کند */
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!quota?.applies) return null;

  const remaining = Number(quota.balance || 0);
  const low = Boolean(quota.low_quota) || remaining <= 5;

  return (
    <button
      type="button"
      className={low ? "senf-sms-banner senf-sms-banner-low" : "senf-sms-banner"}
      onClick={() => router.push("/main/sms-packages")}
    >
      <strong>{remaining.toLocaleString("fa-IR")} پیامک باقی‌مانده</strong>
      <span>
        {low
          ? quota.message || "شارژ پیامکی رو به اتمام است."
          : "برای خرید بسته پیامکی وارد شوید."}
      </span>
    </button>
  );
}
