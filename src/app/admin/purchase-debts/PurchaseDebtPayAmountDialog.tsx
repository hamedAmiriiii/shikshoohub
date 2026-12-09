"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from "@mui/material";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { formatAmountInput, formatAmountNumber, parseAmountInput } from "@/app/lib/amountInput";
import ShopAccountSelect from "@/app/admin/ShopAccountSelect";
import { toast } from "react-toastify";

const inputSx = {
  "& .MuiOutlinedInput-root": {
    color: "var(--admin-text)",
    backgroundColor: "var(--admin-surface-alt)",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)" },
} as const;

const formatNumber = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

type PaymentMode = "cash" | "card" | "split";

type Props = {
  open: boolean;
  phone: string;
  customerName?: string;
  totalRemaining: number;
  onClose: () => void;
  onSuccess?: () => void;
};

export default function PurchaseDebtPayAmountDialog({
  open,
  phone,
  customerName,
  totalRemaining,
  onClose,
  onSuccess,
}: Props) {
  const [mode, setMode] = useState<PaymentMode>("cash");
  const [payAmount, setPayAmount] = useState("");
  const [cardAmount, setCardAmount] = useState("");
  const [cashAmount, setCashAmount] = useState("");
  const [note, setNote] = useState("");
  const [accountId, setAccountId] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [lastSplitEdited, setLastSplitEdited] = useState<"card" | "cash">("card");

  const payValue = parseAmountInput(payAmount);

  const previewText = useMemo(() => {
    if (payValue <= 0 || totalRemaining <= 0) return null;
    if (payValue >= totalRemaining - 0.02) {
      return "کل مانده بدهی این مشتری تسویه می‌شود (از قدیمی‌ترین فاکتور).";
    }
    return "از قدیمی‌ترین فاکتور شروع می‌شود و به ترتیب به فاکتورهای جدیدتر اعمال می‌شود.";
  }, [payValue, totalRemaining]);

  useEffect(() => {
    if (!open) return;
    setMode("cash");
    setPayAmount("");
    setCardAmount("");
    setCashAmount("");
    setNote("");
    setAccountId("");
    setLastSplitEdited("card");
  }, [open, phone]);

  const applyModeAmounts = (nextMode: PaymentMode, amountText: string) => {
    const amount = parseAmountInput(amountText);
    if (nextMode === "cash") {
      setCashAmount(amount > 0 ? formatAmountNumber(amount) : "");
      setCardAmount("");
    } else if (nextMode === "card") {
      setCardAmount(amount > 0 ? formatAmountNumber(amount) : "");
      setCashAmount("");
    } else if (amount > 0) {
      setCardAmount(formatAmountNumber(amount));
      setCashAmount(formatAmountNumber(0));
      setLastSplitEdited("card");
    } else {
      setCardAmount("");
      setCashAmount("");
    }
  };

  const handlePayAmountChange = (next: string) => {
    setPayAmount(next);
    if (mode === "split") {
      const pay = parseAmountInput(next);
      if (lastSplitEdited === "card") {
        const card = Math.min(parseAmountInput(cardAmount), pay);
        setCardAmount(pay > 0 ? formatAmountNumber(card) : "");
        setCashAmount(pay > 0 ? formatAmountNumber(Math.max(0, pay - card)) : "");
      } else {
        const cash = Math.min(parseAmountInput(cashAmount), pay);
        setCashAmount(pay > 0 ? formatAmountNumber(cash) : "");
        setCardAmount(pay > 0 ? formatAmountNumber(Math.max(0, pay - cash)) : "");
      }
      return;
    }
    applyModeAmounts(mode, next);
  };

  const syncSplitFromCard = (nextCardText: string) => {
    const pay = parseAmountInput(payAmount);
    const card = parseAmountInput(nextCardText);
    setCardAmount(nextCardText);
    setLastSplitEdited("card");
    setCashAmount(pay > 0 ? formatAmountNumber(Math.max(0, pay - card)) : "");
  };

  const syncSplitFromCash = (nextCashText: string) => {
    const pay = parseAmountInput(payAmount);
    const cash = parseAmountInput(nextCashText);
    setCashAmount(nextCashText);
    setLastSplitEdited("cash");
    setCardAmount(pay > 0 ? formatAmountNumber(Math.max(0, pay - cash)) : "");
  };

  const handleSubmit = async () => {
    const pay = parseAmountInput(payAmount);
    if (pay <= 0) {
      toast.error("مبلغ پرداخت را وارد کنید");
      return;
    }
    if (pay > totalRemaining + 0.02) {
      toast.error(`مبلغ پرداخت از مانده ${formatNumber(totalRemaining)} تومان بیشتر است`);
      return;
    }
    if (accountId === "") {
      toast.error("حساب مقصد وصول را انتخاب کنید");
      return;
    }

    let card = 0;
    let cash = 0;
    if (mode === "cash") {
      cash = pay;
    } else if (mode === "card") {
      card = pay;
    } else {
      card = parseAmountInput(cardAmount);
      cash = parseAmountInput(cashAmount);
      if (Math.abs(card + cash - pay) > 0.02) {
        toast.error(`جمع کارت و نقد باید برابر ${formatNumber(pay)} تومان باشد`);
        return;
      }
    }

    setLoading(true);
    try {
      const token = tokenCode();
      const body: Record<string, unknown> = {
        phone,
        amount: pay,
        card_amount: card,
        cash_amount: cash,
        shop_account_id: accountId,
      };
      const sharedNote = note.trim();
      if (sharedNote) body.note = sharedNote;

      const res = await FetchWithJwtClient(
        "POST",
        "/api/purchase-debts/settle-by-amount",
        token,
        {},
        { body: JSON.stringify(body) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در ثبت پرداخت"));
        return;
      }
      toast.success(res?.message || "پرداخت ثبت شد");
      onClose();
      onSuccess?.();
    } catch {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !loading && onClose()}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 3,
          bgcolor: "var(--admin-surface)",
        },
      }}
    >
      <DialogTitle sx={{ color: "var(--admin-text)", pb: 1, fontWeight: 700 }}>
        پرداخت مبلغ روی بدهی
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1.2fr 1fr" },
            gap: 1.5,
            mb: 2,
          }}
        >
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: "1px solid var(--admin-border)",
              bgcolor: "var(--admin-surface-alt)",
            }}
          >
            {customerName ? (
              <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, mb: 0.25 }}>
                {customerName}
              </Typography>
            ) : null}
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13, direction: "ltr" }}>
              {phone}
            </Typography>
          </Box>
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: "1px solid var(--admin-border)",
              bgcolor: "var(--admin-surface-alt)",
              textAlign: { xs: "right", sm: "center" },
            }}
          >
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>جمع مانده</Typography>
            <Typography sx={{ color: "var(--admin-accent)", fontWeight: 800, fontSize: 20 }}>
              {formatNumber(totalRemaining)} تومان
            </Typography>
          </Box>
        </Box>

        <Typography sx={{ fontSize: 12, color: "var(--admin-text-secondary)", mb: 1.5 }}>
          مبلغ را وارد کنید؛ سیستم از قدیمی‌ترین فاکتور شروع می‌کند و تا تمام شدن مبلغ به فاکتورهای
          جدیدتر می‌رود.
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 1.5,
            mb: 1.5,
            alignItems: "start",
          }}
        >
          <TextField
            label="مبلغ پرداخت"
            value={payAmount}
            onChange={(e) => handlePayAmountChange(formatAmountInput(e.target.value))}
            fullWidth
            size="small"
            sx={inputSx}
            inputMode="numeric"
            helperText={`حداکثر ${formatNumber(totalRemaining)} تومان`}
          />

          <FormControl component="fieldset" sx={{ m: 0 }}>
            <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>
              نوع پرداخت
            </Typography>
            <RadioGroup
              row
              value={mode}
              onChange={(e) => {
                const next = e.target.value as PaymentMode;
                setMode(next);
                applyModeAmounts(next, payAmount);
              }}
              sx={{ flexWrap: "wrap", gap: { xs: 0, sm: 0.5 } }}
            >
              <FormControlLabel value="cash" control={<Radio size="small" />} label="نقد" sx={{ mr: 1 }} />
              <FormControlLabel value="card" control={<Radio size="small" />} label="کارت" sx={{ mr: 1 }} />
              <FormControlLabel value="split" control={<Radio size="small" />} label="ترکیبی" />
            </RadioGroup>
          </FormControl>
        </Box>

        {mode === "split" && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1.5,
              mb: 1.5,
            }}
          >
            <TextField
              label="مبلغ کارت"
              value={cardAmount}
              onChange={(e) => syncSplitFromCard(formatAmountInput(e.target.value))}
              fullWidth
              size="small"
              sx={inputSx}
              inputMode="numeric"
            />
            <TextField
              label="مبلغ نقد"
              value={cashAmount}
              onChange={(e) => syncSplitFromCash(formatAmountInput(e.target.value))}
              fullWidth
              size="small"
              sx={inputSx}
              inputMode="numeric"
            />
          </Box>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 1.5,
          }}
        >
          <ShopAccountSelect
            value={accountId}
            onChange={setAccountId}
            required
            label="حساب مقصد"
            helperText="بعد از تطبیق روزانه به این حساب واریز می‌شود"
          />
          <TextField
            label="یادداشت (اختیاری)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            maxRows={3}
            size="small"
            sx={inputSx}
          />
        </Box>

        {previewText ? (
          <Typography sx={{ mt: 1.5, fontSize: 12, color: "var(--admin-text-muted)" }}>
            {previewText}
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={loading}>
          انصراف
        </Button>
        <Button
          variant="contained"
          disabled={loading || accountId === "" || payValue <= 0 || totalRemaining <= 0}
          onClick={handleSubmit}
          sx={{ bgcolor: "var(--admin-accent)", "&:hover": { bgcolor: "var(--admin-accent-hover)" } }}
        >
          {loading ? "…" : "ثبت پرداخت"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
