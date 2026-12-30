"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, MenuItem, TextField, Typography } from "@mui/material";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { downloadAccountingExcel } from "@/app/lib/accountingExcel";
import { printAdminReport } from "@/app/lib/adminReportPrint";

type Account = { code: string; name: string; book: number };
type Count = Account & { actual: number; difference: number };
type Snapshot = {
  id: number; balances: Count[]; created_at: string; actor: string;
  notes: string; difference_count: number;
};
type Report = {
  date: string; ready: boolean; editable: boolean; accounts: Account[]; history: Snapshot[];
};

function amount(raw = "") {
  const clean = raw.trim().replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) % 16))
    .replace(/٬/g, ",").replace("٫", ".").replace("−", "-");
  if (!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean.replace(/,/g, ""));
  return Math.abs(n) < 1e13 ? n : null;
}

const money = (n: number) => n.toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const headers = ["حساب", "مانده دفتر", "مانده واقعی", "اختلاف"];
const grid = { display: "grid", alignItems: "center", gap: 1.5,
  gridTemplateColumns: { xs: "1fr 1fr", sm: "1.1fr 1fr 1.3fr 1fr" } };

export default function BalanceCheckDialog({ date, label, close, saved, errorMessage }: {
  date: string; label: string; close: () => void; saved: (count: number) => void;
  errorMessage: (response: unknown, fallback: string) => string;
}) {
  const [report, setReport] = useState<Report>();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [revision, setRevision] = useState(0);
  const url = "/api/daily-reconciliations/" + date + "/balances";

  useEffect(() => {
    let active = true;
    setError("");
    setReport(undefined);
    apiRequestError("Get", {}, {}, url, true, true, tokenCode()).then(res => {
      if (!active) return;
      if (res?.date !== date || !Array.isArray(res.accounts)) {
        setError(errorMessage(res, "دریافت مانده دفتر انجام نشد."));
        return;
      }
      setReport(res);
      setRevision(res.history[0]?.id ?? 0);
    }).catch(() => { if (active) setError("ارتباط با سرور برقرار نشد."); });
    return () => { active = false; };
  }, [date, url, reload, errorMessage]);

  const previous = report?.history[0];
  const snapshot = report?.history.find(h => h.id === revision);
  const rows = snapshot?.balances ?? (report?.accounts ?? []).map(a => {
    const actual = amount(inputs[a.code]);
    return { ...a, actual, difference: actual == null ? null : Math.round((actual - a.book) * 100) / 100 };
  });
  const count = rows.filter(r => r.difference != null && r.difference !== 0).length;
  const complete = rows.length > 0 && rows.every(r => r.actual != null && (r.code !== "11101" || r.actual >= 0));
  const needsNote = count > 0 || !!previous;
  const submit = async () => {
    if (!complete || busy || snapshot || !report?.editable) return;
    setBusy(true);
    setError("");
    try {
      const result = await apiRequestError("Post", {}, {
        previous_id: previous?.id ?? 0, notes: notes.trim(),
        accounts: rows.map(({ code, book, actual }) => ({ code, book, actual })),
      }, url, true, true, tokenCode());
      const latest = result?.history?.[0];
      if (!latest || result.date !== date) {
        setError(errorMessage(result, "ثبت انجام نشد. اطلاعات روز را دوباره بخوانید."));
        return;
      }
      setReport(result);
      setRevision(latest.id);
      saved(latest.difference_count);
      setInputs({});
      setNotes("");
    } catch { setError("پاسخ سرور دریافت نشد. پیش از تلاش مجدد، سوابق را بازخوانی کنید."); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open dir="rtl" fullWidth maxWidth="md" onClose={busy ? undefined : close}>
      <DialogTitle>کنترل مانده پایان روز {label}</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!report && !error && <CircularProgress size={24} />}
        {report && <>
          <Typography variant="body2" sx={{ mb: 2 }}>
            مبالغ به تومان است. اختلاف از کسر مانده دفتر از رقم واقعی به دست می‌آید. ثبت این فرم موجودی حساب‌ها را تغییر نمی‌دهد.
          </Typography>
          {!report.editable && <Alert severity="info" sx={{ mb: 2 }}>
            {report.ready ? "این روز فقط قابل مشاهده است." : "برای ثبت، جدول کنترل مانده را ایجاد کنید."}
          </Alert>}
          {previous && <TextField select size="small" fullWidth label="سابقه کنترل" value={revision}
            disabled={busy} onChange={e => setRevision(Number(e.target.value))} sx={{ mb: 2 }}>
            <MenuItem value={0}>{report.editable ? "ثبت مجدد با دفتر فعلی" : "مشاهده دفتر فعلی"}</MenuItem>
            {report.history.map(h => <MenuItem key={h.id} value={h.id}>
              {h.created_at} · {h.actor} · {money(h.difference_count)} مغایرت
            </MenuItem>)}
          </TextField>}
          <Box sx={{ ...grid, display: { xs: "none", sm: "grid" }, color: "text.secondary", fontSize: 13 }}>
            {headers.map(h => <span key={h}>{h}</span>)}
          </Box>
          {rows.map(r => {
            const current = report.accounts.find(a => a.code === r.code);
            return <Box key={r.code} sx={{ ...grid, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
              <Typography fontWeight={600}>{r.name}</Typography>
              <Box>
                <Box component="span" sx={{ display: { sm: "none" } }}>دفتر </Box>{money(r.book)}
                {snapshot && current && current.book !== r.book &&
                  <Typography color="warning.main" variant="body2">دفتر فعلی {money(current.book)}</Typography>}
              </Box>
              {snapshot || !report.editable
                ? <Box>{r.actual == null ? "—" : "واقعی " + money(r.actual)}</Box>
                : <TextField size="small" label="مانده واقعی" value={inputs[r.code] ?? ""} disabled={busy}
                    error={!!inputs[r.code] && (r.actual == null || (r.code === "11101" && r.actual < 0))}
                    inputProps={{ dir: "ltr", inputMode: "decimal", "aria-label": "مانده واقعی " + r.name }}
                    onChange={e => setInputs({ ...inputs, [r.code]: e.target.value })} />}
              <Typography color={r.difference == null ? "text.secondary" : r.difference ? "error.main" : "success.main"}>
                {r.difference == null ? "—" : r.difference === 0 ? "تطبیق دارد" :
                  (r.difference < 0 ? "کسری " : "مازاد ") + money(Math.abs(r.difference))}
              </Typography>
            </Box>;
          })}
          {snapshot ? <Typography sx={{ mt: 2 }}>{snapshot.notes}</Typography> : report.editable &&
            <TextField fullWidth multiline label="توضیح مغایرت یا دلیل ثبت مجدد" required={needsNote}
              sx={{ mt: 2 }} value={notes} onChange={e => setNotes(e.target.value.slice(0, 1000))} disabled={busy} />}
        </>}
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button onClick={close} disabled={busy}>بستن</Button>
        {error && <Button disabled={busy} onClick={() => setReload(n => n + 1)}>بازخوانی</Button>}
        {snapshot && <Button onClick={async () => {
          try {
            await downloadAccountingExcel({
              fileName: "balance-check-" + date + ".xlsx",
              sheetName: "کنترل مانده به تومان",
              rows: [[...headers, "ثبت‌کننده", "زمان ثبت", "توضیحات"],
                ...snapshot.balances.map(r => [r.name, r.book, r.actual, r.difference, snapshot.actor, snapshot.created_at, snapshot.notes || ""])],
            });
          } catch { setError("ساخت فایل اکسل انجام نشد."); }
        }}>خروجی اکسل</Button>}
        {snapshot && <Button onClick={() => printAdminReport({
          title: "کنترل مانده پایان روز " + label, subtitle: snapshot.actor + " · " + snapshot.created_at + " · تومان",
          columns: headers, rows: snapshot.balances.map(r => [r.name, money(r.book), money(r.actual), money(r.difference)]),
          summary: [{ label: "توضیحات", value: snapshot.notes || "—" }],
        })}>چاپ گزارش</Button>}
        {!snapshot && report?.editable && <Button variant="contained" onClick={submit}
          disabled={!complete || busy || (needsNote && !notes.trim())}>
          {busy ? "در حال ثبت…" : "ثبت کنترل مانده"}
        </Button>}
      </DialogActions>
    </Dialog>
  );
}
