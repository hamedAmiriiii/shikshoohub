"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import HistoryIcon from "@mui/icons-material/History";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  fetchShopAccountBalanceAdjustments,
  fetchShopAccounts,
  isPettyCashAccount,
  isTillAccount,
  remainingBalanceDeleteMessage,
  setShopAccountBalances,
  type ShopAccount,
  type ShopAccountBalanceAdjustmentLog,
} from "@/app/lib/shopAccounts";
import { jalaliYmd, todayJalaliYmd } from "@/app/lib/accounting";
import { formatAmountInput, parseAmountInput } from "@/app/lib/amountInput";
import { todayJalaliDateObject } from "@/app/lib/cheques";
import { gregorianApiDateFromDateObject } from "@/app/lib/shopAccess";
import { AccountingJalaliDateField } from "@/app/admin/accounting/ui";
import ShopAccountBalanceAdjustLog from "@/app/admin/ShopAccountBalanceAdjustLog";
import ShopAccountHistoryDialog from "@/app/admin/ShopAccountHistoryDialog";
import { adminButtonStartIconSx } from "@/app/admin/theme/adminTheme";
import AdminReportPrintButton from "@/app/admin/AdminReportPrintButton";
import { formatAdminPrintNumber, printAdminReport } from "@/app/lib/adminReportPrint";
import DateObject from "react-date-object";

const formatNumber = (num: number) =>
  new Intl.NumberFormat("fa-IR").format(Math.round(num || 0));

function getApiErrorMessage(res: unknown, fallback: string): string {
  if (!res || typeof res !== "object") return fallback;
  const r = res as Record<string, unknown>;
  if (typeof r.message === "string") return r.message;
  if (typeof r.error === "string") return r.error;
  if (typeof r.errorText === "string") {
    try {
      const parsed = JSON.parse(r.errorText);
      if (typeof parsed.message === "string") return parsed.message;
      if (Array.isArray(parsed.message) && parsed.message[0]?.title) {
        return parsed.message[0].title;
      }
    } catch {
      if (r.errorText && r.errorText !== "fetch failed") return String(r.errorText);
    }
  }
  return fallback;
}

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)" },
} as const;

export default function ShopAccountsPage() {
  const [accounts, setAccounts] = useState<ShopAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [balanceReason, setBalanceReason] = useState("");
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [editing, setEditing] = useState<ShopAccount | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [balanceDate, setBalanceDate] = useState<DateObject | null>(() => todayJalaliDateObject());
  const [balanceTargets, setBalanceTargets] = useState<Record<number, string>>({});
  const [adjustLogs, setAdjustLogs] = useState<ShopAccountBalanceAdjustmentLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [adjustLogOpen, setAdjustLogOpen] = useState(false);
  const [historyAccount, setHistoryAccount] = useState<ShopAccount | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferFromId, setTransferFromId] = useState<number | "">("");
  const [transferToId, setTransferToId] = useState<number | "">("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferTitle, setTransferTitle] = useState("");
  const [transferDate, setTransferDate] = useState<DateObject | null>(() => todayJalaliDateObject());

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      // حساب‌های فروشگاه + صندوق (بدون تنخواه؛ تنخواه لاگ جدا در صفحه خودش دارد)
      const [shopRows, tillRows] = await Promise.all([
        fetchShopAccountBalanceAdjustments({ type: "shop", limit: 80 }),
        fetchShopAccountBalanceAdjustments({ type: "till", limit: 40 }),
      ]);
      const merged = [...shopRows, ...tillRows]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 100);
      setAdjustLogs(merged);
    } catch {
      setAdjustLogs([]);
      toast.error("خطا در دریافت لاگ اصلاح موجودی");
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const openAdjustLog = () => {
    setAdjustLogOpen(true);
    void loadLogs();
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchShopAccounts();
      // تنخواه صفحهٔ خودش را دارد؛ صندوق نقد و حساب‌های بانکی/فروشگاه اینجا دیده می‌شوند
      setAccounts(
        list
          .filter((account) => !isPettyCashAccount(account))
          .sort((a, b) => {
            const tillA = isTillAccount(a) ? 0 : 1;
            const tillB = isTillAccount(b) ? 0 : 1;
            if (tillA !== tillB) return tillA - tillB;
            return (a.sort_order ?? a.id) - (b.sort_order ?? b.id);
          }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در دریافت حساب‌ها");
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, item) => sum + (item.balance || 0), 0),
    [accounts]
  );

  const openBalance = () => {
    const next: Record<number, string> = {};
    accounts.forEach((account) => {
      next[account.id] = String(Math.round(account.balance || 0));
    });
    setBalanceTargets(next);
    setBalanceDate(todayJalaliDateObject());
    setBalanceReason("");
    setBalanceOpen(true);
  };

  const openTransfer = () => {
    setTransferFromId(accounts[0]?.id ?? "");
    setTransferToId(accounts[1]?.id ?? accounts[0]?.id ?? "");
    setTransferAmount("");
    setTransferTitle("");
    setTransferDate(todayJalaliDateObject());
    setTransferOpen(true);
  };

  const handleTransfer = async () => {
    if (transferFromId === "" || transferToId === "") {
      toast.error("حساب مبدأ و مقصد را انتخاب کنید");
      return;
    }
    if (Number(transferFromId) === Number(transferToId)) {
      toast.error("مبدأ و مقصد باید متفاوت باشند");
      return;
    }
    const amount = parseAmountInput(transferAmount);
    if (!amount || amount <= 0) {
      toast.error("مبلغ معتبر نیست");
      return;
    }
    setSaving(true);
    const token = tokenCode();
    try {
      const date = gregorianApiDateFromDateObject(transferDate) || undefined;
      const res = await apiRequestError(
        "Post",
        {},
        {
          from_shop_account_id: Number(transferFromId),
          to_shop_account_id: Number(transferToId),
          amount,
          date,
          title: transferTitle.trim() || undefined,
        },
        "/api/shop-account-transfers",
        true,
        true,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در انتقال"));
        return;
      }
      toast.success(
        typeof (res as { message?: string })?.message === "string"
          ? (res as { message: string }).message
          : "انتقال ثبت شد",
      );
      setTransferOpen(false);
      await load();
    } catch {
      toast.error("خطا در انتقال");
    } finally {
      setSaving(false);
    }
  };

  const parseToman = (raw: string): number | null => {
    const normalized = raw
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[,٬\s]/g, "");
    if (normalized === "" || normalized === "-") return null;
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  };

  const handleSetBalances = async () => {
    if (!balanceReason.trim()) {
      toast.error("دلیل اصلاح مانده را وارد کنید");
      return;
    }
    const items: { shop_account_id: number; target_balance: number }[] = [];
    for (const account of accounts) {
      const parsed = parseToman(balanceTargets[account.id] ?? "");
      if (parsed == null) {
        toast.error(`مانده واقعی «${account.name}» را وارد کنید`);
        return;
      }
      if (isTillAccount(account) && parsed < 0) {
        toast.error("مانده واقعی صندوق نمی‌تواند منفی باشد");
        return;
      }
      items.push({ shop_account_id: account.id, target_balance: parsed });
    }
    if (items.length === 0) {
      toast.error("حسابی برای اصلاح نیست");
      return;
    }
    setSaving(true);
    try {
      const result = await setShopAccountBalances({
        date: jalaliYmd(balanceDate) || todayJalaliYmd(),
        description: balanceReason.trim(),
        items,
      });
      toast.success(result.message);
      setBalanceOpen(false);
      await load();
      if (adjustLogOpen) void loadLogs();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطا در تنظیم مانده");
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setNameInput("");
    setDialogOpen(true);
  };

  const openEdit = (account: ShopAccount) => {
    setEditing(account);
    setNameInput(account.name);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const name = nameInput.trim();
    if (!name) {
      toast.error("نام حساب را وارد کنید");
      return;
    }
    setSaving(true);
    const token = tokenCode();
    try {
      if (editing) {
        const res = await apiRequestError(
          "Put",
          {},
          { name },
          `/api/shop-accounts/${editing.id}`,
          true,
          true,
          token
        );
        if (res?.hasError) {
          toast.error(getApiErrorMessage(res, "خطا در ویرایش حساب"));
          return;
        }
        toast.success("حساب به‌روز شد");
      } else {
        const res = await apiRequestError(
          "Post",
          {},
          { name, type: "shop" },
          "/api/shop-accounts",
          true,
          true,
          token
        );
        if (res?.hasError) {
          toast.error(getApiErrorMessage(res, "خطا در ایجاد حساب"));
          return;
        }
        toast.success("حساب جدید ساخته شد");
      }
      setDialogOpen(false);
      await load();
    } catch {
      toast.error("خطا در ذخیره حساب");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (account: ShopAccount) => {
    if (isTillAccount(account)) {
      toast.error("صندوق نقد قابل حذف نیست");
      return;
    }
    if (account.is_default) {
      toast.error("حساب‌های پیش‌فرض قابل حذف نیستند");
      return;
    }
    const blocked = remainingBalanceDeleteMessage(account);
    if (blocked) {
      toast.error(blocked);
      return;
    }
    if (!window.confirm(`حساب «${account.name}» غیرفعال شود؟`)) return;
    const token = tokenCode();
    try {
      const res = await apiRequestError(
        "Delete",
        {},
        {},
        `/api/shop-accounts/${account.id}`,
        true,
        true,
        token
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در حذف حساب"));
        return;
      }
      toast.success("حساب غیرفعال شد");
      await load();
    } catch {
      toast.error("خطا در حذف حساب");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
        pt: { xs: 1.5, md: 3 },
        pb: { xs: "140px", md: 8 },
        direction: "rtl",
      }}
    >
      <Container maxWidth="md" sx={{ px: { xs: 1.5, md: 3 } }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            flexWrap: "wrap",
            mb: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <AccountBalanceIcon sx={{ color: "var(--admin-accent)", fontSize: 30 }} />
            <Box>
              <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: { xs: 18, md: 22 } }}>
                حساب‌های فروشگاه
              </Typography>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                صندوق نقد، حساب بانکی و حساب فروشگاه — برای واریز روزانه، شارژ تنخواه و پرداخت هزینه/فاکتور
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
            <AdminReportPrintButton
              disabled={loading || accounts.length === 0}
              onClick={() => {
                printAdminReport({
                  title: "حساب‌های فروشگاه",
                  subtitle: "مبالغ به تومان",
                  columns: ["نام", "نوع", "مانده", "وضعیت"],
                  rows: accounts.map((account) => [
                    account.name,
                    account.type || "—",
                    formatAdminPrintNumber(account.balance || 0),
                    account.is_active === false ? "غیرفعال" : "فعال",
                  ]),
                });
              }}
            />
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={load}
              disabled={loading}
              sx={{
                ...adminButtonStartIconSx,
                color: "var(--admin-text)",
                borderColor: "var(--admin-border)",
              }}
            >
              بروزرسانی
            </Button>
            <Button
              variant="outlined"
              startIcon={<HistoryIcon />}
              onClick={openAdjustLog}
              sx={{
                ...adminButtonStartIconSx,
                color: "var(--admin-text)",
                borderColor: "var(--admin-border)",
              }}
            >
              لاگ اصلاح موجودی
            </Button>
            <Button
              variant="outlined"
              startIcon={<SwapHorizIcon />}
              onClick={openTransfer}
              disabled={loading || accounts.length < 2}
              sx={{
                ...adminButtonStartIconSx,
                color: "var(--admin-text)",
                borderColor: "var(--admin-border)",
              }}
            >
              انتقال بین حساب‌ها
            </Button>
            <Button
              variant="outlined"
              onClick={openBalance}
              disabled={loading || accounts.length === 0}
              sx={{ color: "var(--admin-text)", borderColor: "var(--admin-border)" }}
            >
              تنظیم مانده واقعی
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreate}
              sx={{
                ...adminButtonStartIconSx,
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              }}
            >
              حساب جدید
            </Button>
          </Box>
        </Box>

        <Card
          sx={{
            mb: 2,
            bgcolor: "var(--admin-surface)",
            border: "1px solid var(--admin-border)",
            borderRadius: 2,
          }}
        >
          <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
              جمع موجودی حساب‌ها:{" "}
              <Box component="span" sx={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                {formatNumber(totalBalance)} تومان
              </Box>
            </Typography>
          </CardContent>
        </Card>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress sx={{ color: "var(--admin-accent)" }} />
          </Box>
        ) : accounts.length === 0 ? (
          <Card
            sx={{
              bgcolor: "var(--admin-surface)",
              border: "1px solid var(--admin-border)",
              borderRadius: 2,
              textAlign: "center",
              py: 5,
            }}
          >
            <Typography sx={{ color: "var(--admin-text-muted)", mb: 2 }}>
              هنوز حساب فروشگاهی تعریف نشده است
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreate}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              }}
            >
              ایجاد اولین حساب
            </Button>
          </Card>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            {accounts.map((account) => (
              <Card
                key={account.id}
                sx={{
                  bgcolor: "var(--admin-surface)",
                  border: "1px solid var(--admin-border)",
                  borderRadius: 2,
                }}
              >
                <CardContent
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                    flexWrap: "wrap",
                    py: 1.5,
                    "&:last-child": { pb: 1.5 },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15 }}>
                      {account.name}
                      {isTillAccount(account) ? (
                        <Box
                          component="span"
                          sx={{
                            ml: 1,
                            color: "var(--admin-accent)",
                            fontWeight: 600,
                            fontSize: 11,
                          }}
                        >
                          (صندوق نقد)
                        </Box>
                      ) : account.is_default ? (
                        <Box
                          component="span"
                          sx={{
                            ml: 1,
                            color: "var(--admin-text-muted)",
                            fontWeight: 500,
                            fontSize: 11,
                          }}
                        >
                          (پیش‌فرض)
                        </Box>
                      ) : null}
                    </Typography>
                    <Typography
                      sx={{ color: "var(--admin-accent)", fontWeight: 700, fontSize: 14, mt: 0.35 }}
                    >
                      موجودی: {formatNumber(account.balance)} تومان
                    </Typography>
                    <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mt: 0.5 }}>
                      {isTillAccount(account)
                        ? "مانده از دفتر صندوق (نقد فروش) · قابل انتخاب در پرداخت هزینه و فاکتور"
                        : `واریز: ${formatNumber(account.deposits_total ?? 0)} · شارژ تنخواه: ${formatNumber(account.charged_total ?? 0)} · هزینه: ${formatNumber(account.expenses_total ?? 0)} · فاکتور: ${formatNumber(account.invoices_total ?? 0)}`}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: 0.5, alignItems: "center", flexWrap: "wrap" }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<VisibilityOutlinedIcon />}
                      onClick={() => setHistoryAccount(account)}
                      sx={{
                        ...adminButtonStartIconSx,
                        color: "var(--admin-text)",
                        borderColor: "var(--admin-border)",
                        fontSize: 12,
                      }}
                    >
                      مشاهده
                    </Button>
                    <IconButton
                      size="small"
                      aria-label="ویرایش حساب"
                      onClick={() => openEdit(account)}
                      sx={{ color: "var(--admin-text-muted)" }}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label="حذف حساب"
                      disabled={Boolean(account.is_default) || isTillAccount(account)}
                      onClick={() => handleDelete(account)}
                      sx={{
                        color:
                          account.is_default || isTillAccount(account)
                            ? "var(--admin-text-secondary)"
                            : "#f87171",
                      }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}

        <Dialog
          open={dialogOpen}
          onClose={() => !saving && setDialogOpen(false)}
          fullWidth
          maxWidth="xs"
          PaperProps={{
            sx: {
              bgcolor: "var(--admin-surface)",
              color: "var(--admin-text)",
              borderRadius: 2,
              border: "1px solid var(--admin-border)",
              direction: "rtl",
            },
          }}
        >
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editing ? "ویرایش حساب" : "حساب جدید"}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              size="small"
              label="نام حساب"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="مثلاً ملت / پاسارگاد"
              sx={{ ...fieldSx, mt: 1 }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2 }}>
            <Button
              onClick={() => setDialogOpen(false)}
              disabled={saving}
              sx={{ color: "var(--admin-text-muted)" }}
            >
              انصراف
            </Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              }}
            >
              {saving ? "..." : "ذخیره"}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={adjustLogOpen}
          onClose={() => setAdjustLogOpen(false)}
          fullWidth
          maxWidth="sm"
          PaperProps={{
            sx: {
              bgcolor: "var(--admin-surface)",
              color: "var(--admin-text)",
              borderRadius: 2.5,
              border: "1px solid var(--admin-border)",
              direction: "rtl",
            },
          }}
        >
          <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>لاگ اصلاح موجودی حساب‌ها</DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <ShopAccountBalanceAdjustLog
              rows={adjustLogs}
              loading={logsLoading}
              title=""
              emptyText="هنوز اصلاح دستی برای حساب‌های فروشگاه ثبت نشده"
            />
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2 }}>
            <Button onClick={() => setAdjustLogOpen(false)} sx={{ color: "var(--admin-text-muted)" }}>
              بستن
            </Button>
          </DialogActions>
        </Dialog>

        <ShopAccountHistoryDialog
          open={Boolean(historyAccount)}
          account={historyAccount}
          onClose={() => setHistoryAccount(null)}
        />

        <Dialog
          open={transferOpen}
          onClose={() => !saving && setTransferOpen(false)}
          fullWidth
          maxWidth="xs"
          PaperProps={{
            sx: {
              bgcolor: "var(--admin-surface)",
              color: "var(--admin-text)",
              borderRadius: 2,
              border: "1px solid var(--admin-border)",
              direction: "rtl",
            },
          }}
        >
          <DialogTitle sx={{ fontWeight: 700 }}>انتقال بین حساب‌ها</DialogTitle>
          <DialogContent>
            <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mb: 2, mt: 0.5 }}>
              مبلغ از حساب مبدأ کم و به مقصد اضافه می‌شود و سند حسابداری هم ثبت می‌گردد.
            </Typography>
            <TextField
              select
              fullWidth
              size="small"
              label="از حساب"
              value={transferFromId}
              onChange={(e) => setTransferFromId(e.target.value === "" ? "" : Number(e.target.value))}
              sx={{ ...fieldSx, mb: 1.5 }}
            >
              {accounts.map((account) => (
                <MenuItem key={account.id} value={account.id}>
                  {account.name} — {formatNumber(account.balance)} تومان
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              size="small"
              label="به حساب"
              value={transferToId}
              onChange={(e) => setTransferToId(e.target.value === "" ? "" : Number(e.target.value))}
              sx={{ ...fieldSx, mb: 1.5 }}
            >
              {accounts.map((account) => (
                <MenuItem key={account.id} value={account.id} disabled={account.id === transferFromId}>
                  {account.name} — {formatNumber(account.balance)} تومان
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              label="مبلغ"
              value={transferAmount}
              onChange={(e) => setTransferAmount(formatAmountInput(e.target.value))}
              inputMode="numeric"
              sx={{ ...fieldSx, mb: 1.5 }}
            />
            <TextField
              fullWidth
              size="small"
              label="عنوان (اختیاری)"
              value={transferTitle}
              onChange={(e) => setTransferTitle(e.target.value)}
              sx={{ ...fieldSx, mb: 1.5 }}
            />
            <Box>
              <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>تاریخ</Typography>
              <AccountingJalaliDateField value={transferDate} onChange={setTransferDate} placeholder="تاریخ" />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2 }}>
            <Button onClick={() => setTransferOpen(false)} disabled={saving} sx={{ color: "var(--admin-text-muted)" }}>
              انصراف
            </Button>
            <Button
              variant="contained"
              onClick={() => void handleTransfer()}
              disabled={saving}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              }}
            >
              {saving ? "..." : "ثبت انتقال"}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={balanceOpen} onClose={() => setBalanceOpen(false)} fullWidth maxWidth="sm">
          <DialogTitle sx={{ color: "var(--admin-text)" }}>تنظیم مانده واقعی</DialogTitle>
          <DialogContent>
            <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mb: 2 }}>
              موجودی صفحهٔ حساب‌ها و دفتر همان حساب با رقمی که وارد می‌کنید یکی می‌شود. اختلاف به سرمایه می‌رود. همهٔ تغییرات در لاگ اصلاح موجودی ثبت می‌شود.
            </Typography>
            <Box sx={{ mb: 2 }}>
              <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>
                تاریخ اصلاح
              </Typography>
              <AccountingJalaliDateField
                value={balanceDate}
                onChange={setBalanceDate}
                placeholder="تاریخ"
              />
            </Box>
            <TextField
              fullWidth required
              label="دلیل اصلاح مانده"
              value={balanceReason}
              onChange={(e) => setBalanceReason(e.target.value.slice(0, 255))}
              sx={{ ...fieldSx, mb: 1.5 }}
            />
            {accounts.map((account) => (
              <TextField
                key={account.id}
                fullWidth
                label={`${account.name} — الان ${formatNumber(account.balance)}`}
                value={balanceTargets[account.id] ?? ""}
                onChange={(e) =>
                  setBalanceTargets((prev) => ({ ...prev, [account.id]: e.target.value }))
                }
                sx={{ ...fieldSx, mb: 1.5 }}
              />
            ))}
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2 }}>
            <Button onClick={() => setBalanceOpen(false)} disabled={saving} sx={{ color: "var(--admin-text-muted)" }}>
              انصراف
            </Button>
            <Button
              variant="contained"
              onClick={handleSetBalances}
              disabled={saving}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              }}
            >
              {saving ? "..." : "اعمال مانده واقعی"}
            </Button>
          </DialogActions>
        </Dialog>

        <ToastContainer autoClose={3000} position="bottom-right" />
      </Container>
    </Box>
  );
}
