"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Chip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import { toast } from "react-toastify";
import { fetchTaxReadiness, type TaxReadinessReport } from "@/app/lib/accounting";
import { AccountingPageShell } from "@/app/admin/accounting/ui";

function severityLabel(item: TaxReadinessReport["items"][number]): string {
  if (item.ok) return "آماده";
  if (item.severity === "required") return "لازم";
  if (item.severity === "warning") return "هشدار";
  return "اطلاع";
}

export default function TaxReadyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<TaxReadinessReport | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await fetchTaxReadiness());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در چک‌لیست آمادگی");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AccountingPageShell
      title="آمادگی مدارک مالیاتی"
      subtitle="وضعیت هویت، دفتر و مؤدیان. تکلیف قانونی فروشگاه را تعیین نمی‌کند."
      actions={
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={load}
          sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
        >
          بروزرسانی
        </Button>
      }
    >
      {report ? (
        <Alert severity={report.ready ? "success" : "warning"} sx={{ mb: 2 }}>
          {report.ready
            ? "موارد لازم این فهرست کامل است."
            : `${report.required_open} مورد لازم هنوز باز است.`}
          {" "}
          {report.note}
        </Alert>
      ) : null}

      {loading ? (
        <Typography sx={{ color: "var(--admin-text-muted)" }}>در حال بارگذاری…</Typography>
      ) : !report ? null : (
        <Box sx={{ display: "grid", gap: 1.25 }}>
          {report.items.map((item) => (
            <Box
              key={item.key}
              sx={{
                p: 1.5,
                borderRadius: "10px",
                border: "1px solid var(--admin-border)",
                bgcolor: "var(--admin-surface)",
                display: "flex",
                justifyContent: "space-between",
                gap: 1.5,
                alignItems: "flex-start",
                flexWrap: "wrap",
              }}
            >
              <Box>
                <Typography sx={{ fontWeight: 700, color: "var(--admin-text)", fontSize: 14 }}>{item.title}</Typography>
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mt: 0.5 }}>{item.detail}</Typography>
              </Box>
              <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <Chip
                  size="small"
                  label={severityLabel(item)}
                  sx={{
                    bgcolor: item.ok ? "rgba(46,125,50,0.12)" : item.severity === "required" ? "rgba(211,47,47,0.12)" : "var(--admin-surface-alt)",
                    color: item.ok ? "#2e7d32" : item.severity === "required" ? "#d32f2f" : "var(--admin-text)",
                  }}
                />
                <Button size="small" onClick={() => router.push(item.href)} sx={{ color: "var(--admin-accent)" }}>
                  رفتن
                </Button>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </AccountingPageShell>
  );
}
