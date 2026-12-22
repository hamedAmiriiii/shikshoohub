"use client";

import React, { useEffect, useState } from "react";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";

import { isSenfSmsText } from "@/app/lib/senfSms";
import CardUser from "./cardUser";
import SenfCityFilter from "../SenfCityFilter";
import { senfCityQuery } from "@/app/lib/senfAkasi";

type SmsLog = {
  id: number;
  text?: string;
  receivers?: string;
  created_at?: string;
};

export default function Page() {
  const [items, setItems] = useState<SmsLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cityId, setCityId] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const collected: SmsLog[] = [];
        const first: any = await FetchWithJwtClient(
          "GET",
          senfCityQuery("/api/admin/log-sms?project_type=senf&page=1&per_page=100", cityId),
          null,
          {},
        );
        const firstRows: SmsLog[] = Array.isArray(first?.data) ? first.data : [];
        const apiAlreadyFiltered = firstRows.length > 0 && firstRows.every((row) => isSenfSmsText(row?.text));
        collected.push(...firstRows.filter((row) => isSenfSmsText(row?.text)));

        let page = 2;
        const lastPage = Math.min(Number(first?.last_page || 1), apiAlreadyFiltered ? Number(first?.last_page || 1) : 20);
        while (page <= lastPage) {
          const res: any = await FetchWithJwtClient(
            "GET",
            senfCityQuery(`/api/admin/log-sms?project_type=senf&page=${page}&per_page=100`, cityId),
            null,
            {},
          );
          const rows: SmsLog[] = Array.isArray(res?.data) ? res.data : [];
          collected.push(...rows.filter((row) => isSenfSmsText(row?.text)));
          page += 1;
        }

        if (!cancelled) setItems(collected);
      } catch {
        if (!cancelled) setError("خطا در دریافت پیامک‌ها");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [cityId]);

  return (
    <div style={{ width: "100%", direction: "rtl" }}>
      <h1 className="senf-page-title">پیامک‌های صنف عکاسی</h1>
      <SenfCityFilter value={cityId} onChange={setCityId} />
      {loading && <p className="senf-page-sub">در حال بارگذاری...</p>}
      {error && <p className="senf-page-sub">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="senf-page-sub">پیامک مرتبط با صنف عکاسی پیدا نشد.</p>
      )}
      {items.map((item) => (
        <CardUser key={item.id} props={{ data: item }} />
      ))}
    </div>
  );
}
