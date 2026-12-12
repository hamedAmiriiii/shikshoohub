"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from "@mui/material";
import GavelIcon from "@mui/icons-material/Gavel";
import KeyboardDoubleArrowDownIcon from "@mui/icons-material/KeyboardDoubleArrowDown";
import PaymentsIcon from "@mui/icons-material/Payments";
import PrintIcon from "@mui/icons-material/Print";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import {
  consumePaymentReturn,
  DEFAULT_PAYMENT_GATEWAYS,
  type PaymentGatewayId,
} from "@/app/lib/atelierZarinpal";
import {
  formatAccountingToman,
  printAccountingServiceContract,
  resolveAccountingContractClauses,
  type AccountingServiceClause,
  type AccountingServiceInvoice,
  type AccountingServiceOffer,
  type AccountingServiceShopState,
} from "@/app/lib/accountingServiceContract";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputBase-input": {
    textAlign: "center",
    letterSpacing: "8px",
    fontSize: 20,
    direction: "ltr",
  },
} as const;

function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export default function AccountingServiceContractPage() {
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<AccountingServiceShopState | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [readToEnd, setReadToEnd] = useState(false);
  const [agree, setAgree] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [gateway, setGateway] = useState<PaymentGatewayId>("zarinpal");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await FetchWithJwtClient("GET", "/api/accounting-service", tokenCode());
    setLoading(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "خطا در دریافت وضعیت قرارداد"));
      return;
    }
    setState(res as AccountingServiceShopState);
    setReadToEnd(false);
    setAgree(false);
    setCodeSent(false);
    setCode("");
  }, []);

  useEffect(() => {
    const paymentReturn = consumePaymentReturn();
    if (paymentReturn?.ok) {
      toast.success("پرداخت ماهانه حسابداری با موفقیت ثبت شد.");
    } else if (paymentReturn && !paymentReturn.ok) {
      toast.error("پرداخت انجام نشد یا لغو شد.");
    }
    void load();
  }, [load]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) setReadToEnd(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(checkScroll, 200);
    return () => window.clearTimeout(timer);
  }, [checkScroll, state?.offer?.clauses]);

  const requestService = async () => {
    setRequesting(true);
    const res = await FetchWithJwtClient("POST", "/api/accounting-service/request", tokenCode(), {}, {
      body: JSON.stringify({}),
    });
    setRequesting(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "ثبت درخواست ناموفق بود"));
      return;
    }
    toast.success("درخواست ثبت شد");
    void load();
  };

  const sendCode = async () => {
    setSending(true);
    const res = await FetchWithJwtClient("POST", "/api/accounting-service/send-code", tokenCode(), {}, {
      body: JSON.stringify({}),
    });
    setSending(false);
    if (!res || res.hasError) {
      if (res?.retry_after_seconds) setCooldown(Number(res.retry_after_seconds));
      toast.error(getApiErrorMessage(res, "ارسال کد ناموفق بود"));
      return;
    }
    setCodeSent(true);
    setMaskedPhone(String(res.masked_phone || ""));
    setCooldown(Number(res.retry_after_seconds) || 60);
    setCode("");
    toast.success("کد تأیید ارسال شد");
  };

  const confirm = async () => {
    setConfirming(true);
    const res = await FetchWithJwtClient("POST", "/api/accounting-service/accept", tokenCode(), {}, {
      body: JSON.stringify({ code: toEnglishDigits(code), agree: true }),
    });
    setConfirming(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "امضای قرارداد ناموفق بود"));
      return;
    }
    toast.success("قرارداد با امضای دیجیتال تأیید شد");
    void load();
  };

  const payInvoice = async (invoice: AccountingServiceInvoice) => {
    setPayingId(invoice.id);
    const returnUrl = typeof window !== "undefined" ? window.location.href.split("#")[0] : "";
    const res = await FetchWithJwtClient(
      "POST",
      `/api/accounting-service/invoices/${invoice.id}/pay`,
      tokenCode(),
      {},
      { body: JSON.stringify({ return_url: returnUrl, gateway }) },
    );
    setPayingId(null);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "شروع پرداخت ناموفق بود"));
      return;
    }
    const payment = res.payment && typeof res.payment === "object" ? (res.payment as Record<string, unknown>) : null;
    const url = String(res.payment_url || payment?.payment_url || "");
    if (!url) {
      toast.error("آدرس درگاه دریافت نشد");
      return;
    }
    window.location.href = url;
  };

  const offer: AccountingServiceOffer | null = state?.offer || null;
  const clauses: AccountingServiceClause[] = resolveAccountingContractClauses(
    offer,
    state?.contract?.snapshot || null,
  );
  const invoices: AccountingServiceInvoice[] = state?.invoices || [];
  const codeDigits = toEnglishDigits(code).replace(/\D/g, "");

  const handlePrintContract = () => {
    if (!clauses.length) {
      toast.error("متن قرارداد برای پرینت آماده نیست");
      return;
    }
    printAccountingServiceContract({
      contractNumber: state?.contract?.contract_number ?? offer?.contract_number,
      shopName: offer?.shop_name,
      employerName: offer?.employer_name,
      monthlyFeeRial: state?.contract?.monthly_fee_rial ?? offer?.monthly_fee_rial,
      serviceStartsOnJalali:
        state?.contract?.service_starts_on_jalali ?? offer?.service_starts_on_jalali,
      serviceEndsOnJalali: state?.contract?.service_ends_on_jalali ?? offer?.service_ends_on_jalali,
      signedAt: state?.contract?.signed_at
        ? new Date(state.contract.signed_at).toLocaleString("fa-IR")
        : null,
      clauses,
    });
  };

  return (
    <Box sx={adminPageSx}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
        <GavelIcon sx={{ color: "var(--admin-accent)" }} />
        <Typography sx={{ fontWeight: 800, fontSize: 18, color: "var(--admin-text)" }}>
          قرارداد حسابداری فروشگاه
        </Typography>
      </Box>
      <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mb: 2 }}>
        درخواست سرویس حسابداری، مشاهده مبلغ اختصاصی فروشگاه، امضای دیجیتال با کد دوعاملی و پرداخت ماهانه.
      </Typography>

      {loading || !state ? (
        <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box sx={{ display: "grid", gap: 2 }}>
          {state.can_request ? (
            <Box
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid var(--admin-border)",
                backgroundColor: "var(--admin-surface)",
              }}
            >
              <Typography sx={{ fontWeight: 700, mb: 1, color: "var(--admin-text)" }}>
                هنوز درخواستی ثبت نکرده‌اید
              </Typography>
              <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mb: 1.5, lineHeight: 1.9 }}>
                پس از ثبت درخواست، ادمین بیس هزینه و آیتم‌های اضافه را برای فروشگاه شما تنظیم می‌کند و قرارداد برای امضا نمایش داده می‌شود.
              </Typography>
              <Button
                variant="contained"
                disabled={requesting}
                onClick={() => void requestService()}
                sx={{ ...adminButtonStartIconSx, backgroundColor: "var(--admin-accent)" }}
              >
                {requesting ? <CircularProgress size={18} color="inherit" /> : "درخواست قرارداد حسابداری"}
              </Button>
            </Box>
          ) : null}

          {offer && offer.status === "requested" ? (
            <Box
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid var(--admin-border)",
                backgroundColor: "var(--admin-surface)",
              }}
            >
              <Typography sx={{ fontWeight: 700, color: "var(--admin-text)" }}>درخواست شما ثبت شده است</Typography>
              <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mt: 0.75, lineHeight: 1.9 }}>
                منتظر تنظیم بیس هزینه و آیتم‌های اضافه توسط ادمین بمانید. به‌محض آماده شدن، متن قرارداد و مبلغ ماهانه اینجا نمایش داده می‌شود.
              </Typography>
            </Box>
          ) : null}

          {offer && (offer.status === "configured" || offer.status === "signed") ? (
            <Box
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid var(--admin-border)",
                backgroundColor: "var(--admin-surface)",
                display: "grid",
                gap: 1,
              }}
            >
              <Typography sx={{ fontWeight: 800, color: "var(--admin-text)" }}>
                خلاصه مالی فروشگاه شما
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" }, gap: 1 }}>
                <InfoCard label="بیس هزینه" value={formatAccountingToman(offer.base_fee_rial || 0, true)} />
                <InfoCard label="جمع ماهانه" value={formatAccountingToman(offer.monthly_fee_rial || 0, true)} accent />
                <InfoCard
                  label="شروع حسابداری"
                  value={offer.service_starts_on_jalali || "—"}
                />
              </Box>
              {(offer.items || []).length > 0 ? (
                <Box sx={{ mt: 0.5 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 0.5, color: "var(--admin-text)" }}>
                    آیتم‌های اضافه
                  </Typography>
                  {(offer.items || []).map((item, i) => (
                    <Typography key={i} sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
                      • {item.title}: {formatAccountingToman(item.price_rial, true)}
                    </Typography>
                  ))}
                </Box>
              ) : null}
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mt: 0.5 }}>
                {offer.contract_number ? (
                  <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", flex: 1 }}>
                    شماره قرارداد: {offer.contract_number}
                  </Typography>
                ) : (
                  <Box sx={{ flex: 1 }} />
                )}
                {clauses.length > 0 ? (
                  <Button
                    size="small"
                    startIcon={<PrintIcon />}
                    onClick={handlePrintContract}
                    sx={{ ...adminButtonStartIconSx, color: "var(--admin-text)" }}
                  >
                    پرینت / خروجی PDF
                  </Button>
                ) : null}
              </Box>
            </Box>
          ) : null}

          {offer && offer.status === "configured" && clauses.length > 0 ? (
            <Box
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid var(--admin-border)",
                backgroundColor: "var(--admin-surface)",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1, flexWrap: "wrap" }}>
                <Typography sx={{ fontWeight: 800, color: "var(--admin-text)", flex: 1 }}>
                  متن قرارداد برای امضا
                </Typography>
                <Button
                  size="small"
                  startIcon={<PrintIcon />}
                  onClick={handlePrintContract}
                  sx={{ ...adminButtonStartIconSx, color: "var(--admin-text)" }}
                >
                  پرینت / خروجی PDF
                </Button>
              </Box>
              <Box sx={{ position: "relative" }}>
                <Box
                  ref={scrollRef}
                  onScroll={checkScroll}
                  sx={{
                    maxHeight: { xs: "46vh", sm: 420 },
                    overflowY: "auto",
                    p: 1.5,
                    borderRadius: "12px",
                    border: "1px solid var(--admin-border)",
                    backgroundColor: "var(--admin-surface-alt)",
                    display: "grid",
                    gap: 1.5,
                  }}
                >
                  {clauses.map((clause) => (
                    <Box
                      key={clause.title}
                      sx={
                        clause.highlight
                          ? {
                              p: 1.25,
                              borderRadius: "10px",
                              border: "1px solid rgba(255,167,38,0.55)",
                              backgroundColor: "rgba(255,167,38,0.1)",
                            }
                          : undefined
                      }
                    >
                      <Typography
                        sx={{
                          fontWeight: 800,
                          fontSize: 13.5,
                          color: clause.highlight ? "#ffa726" : "var(--admin-text)",
                          mb: 0.5,
                        }}
                      >
                        {clause.title}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: 13,
                          lineHeight: 2,
                          color: "var(--admin-text)",
                          textAlign: "justify",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {clause.body}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                {!readToEnd ? (
                  <Box
                    sx={{
                      position: "absolute",
                      bottom: 8,
                      left: "50%",
                      transform: "translateX(-50%)",
                      px: 1.5,
                      py: 0.5,
                      borderRadius: "999px",
                      backgroundColor: "var(--admin-accent)",
                      color: "#fff",
                      fontSize: 12,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      pointerEvents: "none",
                    }}
                  >
                    <KeyboardDoubleArrowDownIcon sx={{ fontSize: 16 }} />
                    تا انتهای متن بخوانید
                  </Box>
                ) : null}
              </Box>

              <FormControlLabel
                sx={{ mt: 1.5, mr: 0, alignItems: "flex-start", opacity: readToEnd ? 1 : 0.5 }}
                control={
                  <Checkbox
                    checked={agree}
                    disabled={!readToEnd || codeSent}
                    onChange={(e) => setAgree(e.target.checked)}
                    sx={{ pt: 0.25 }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: 13, color: "var(--admin-text)", lineHeight: 1.9 }}>
                    متن قرارداد را کامل خوانده‌ام و با تمام مفاد آن موافقم. تأیید با کد پیامکی به‌منزله امضای دیجیتال است.
                  </Typography>
                }
              />

              {!codeSent ? (
                <Button
                  fullWidth
                  variant="contained"
                  disabled={!agree || sending}
                  onClick={() => void sendCode()}
                  sx={{ mt: 1.5, py: 1.1, borderRadius: "12px", backgroundColor: "var(--admin-accent)", fontWeight: 700 }}
                >
                  {sending ? <CircularProgress size={20} color="inherit" /> : "ارسال کد دوعاملی برای امضا"}
                </Button>
              ) : (
                <Box sx={{ mt: 1.5, display: "grid", gap: 1.25 }}>
                  <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", textAlign: "center" }}>
                    کد ۵ رقمی به شمارهٔ <span dir="ltr">{maskedPhone}</span> پیامک شد.
                  </Typography>
                  <TextField
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(toEnglishDigits(e.target.value).replace(/\D/g, "").slice(0, 5))}
                    inputProps={{ inputMode: "numeric", maxLength: 5, autoComplete: "one-time-code" }}
                    placeholder="•••••"
                    sx={fieldSx}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && codeDigits.length === 5 && !confirming) void confirm();
                    }}
                  />
                  <Button
                    fullWidth
                    variant="contained"
                    disabled={codeDigits.length !== 5 || confirming}
                    onClick={() => void confirm()}
                    sx={{ py: 1.1, borderRadius: "12px", backgroundColor: "var(--admin-accent)", fontWeight: 700 }}
                  >
                    {confirming ? <CircularProgress size={20} color="inherit" /> : "امضای دیجیتال قرارداد"}
                  </Button>
                  <Button
                    disabled={cooldown > 0 || sending}
                    onClick={() => void sendCode()}
                    sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}
                  >
                    {cooldown > 0 ? `ارسال دوباره کد تا ${cooldown} ثانیه دیگر` : "ارسال دوباره کد"}
                  </Button>
                </Box>
              )}
            </Box>
          ) : null}

          {state.contract ? (
            <Box
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid var(--admin-border)",
                backgroundColor: "var(--admin-surface)",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5, flexWrap: "wrap" }}>
                <Typography sx={{ fontWeight: 800, color: "var(--admin-text)", flex: 1 }}>
                  قرارداد امضاشده #{state.contract.contract_number}
                </Typography>
                {clauses.length > 0 ? (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={handlePrintContract}
                    sx={{ ...adminButtonStartIconSx, borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                  >
                    پرینت / خروجی PDF
                  </Button>
                ) : null}
              </Box>
              <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)", mb: 1.5 }}>
                شروع: {state.contract.service_starts_on_jalali || "—"}
                {state.contract.service_ends_on_jalali ? ` تا ${state.contract.service_ends_on_jalali}` : ""}
                {" · "}ماهانه {formatAccountingToman(state.contract.monthly_fee_rial, true)}
                {" · "}پرداخت روز {state.contract.payment_day} هر ماه
              </Typography>

              <Typography sx={{ fontWeight: 700, mb: 1, display: "flex", alignItems: "center", gap: 0.75 }}>
                <PaymentsIcon fontSize="small" /> اقساط ماهانه
              </Typography>

              <FormControl sx={{ mb: 1.5 }}>
                <RadioGroup
                  row
                  value={gateway}
                  onChange={(e) => setGateway(e.target.value as PaymentGatewayId)}
                >
                  {DEFAULT_PAYMENT_GATEWAYS.map((g) => (
                    <FormControlLabel key={g.id} value={g.id} control={<Radio size="small" />} label={g.name} />
                  ))}
                </RadioGroup>
              </FormControl>

              <Box sx={{ display: "grid", gap: 1 }}>
                {invoices.map((inv) => (
                  <Box
                    key={inv.id}
                    sx={{
                      p: 1.25,
                      borderRadius: "12px",
                      border: "1px solid var(--admin-border)",
                      backgroundColor: "var(--admin-surface-alt)",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      flexWrap: "wrap",
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 140 }}>
                      <Typography sx={{ fontWeight: 700, color: "var(--admin-text)" }}>
                        {inv.period_label || inv.period_key}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                        سررسید: {inv.due_on_jalali || "—"}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 700, color: "var(--admin-accent)" }}>
                      {formatAccountingToman(inv.amount_toman)}
                    </Typography>
                    {inv.status === "paid" ? (
                      <Typography sx={{ fontSize: 13, color: "var(--admin-success, #2e7d32)" }}>پرداخت‌شده</Typography>
                    ) : inv.payable ? (
                      <Button
                        size="small"
                        variant="contained"
                        disabled={payingId === inv.id}
                        onClick={() => void payInvoice(inv)}
                        sx={{ backgroundColor: "var(--admin-accent)" }}
                      >
                        {payingId === inv.id ? <CircularProgress size={16} color="inherit" /> : "پرداخت"}
                      </Button>
                    ) : (
                      <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>{inv.status}</Typography>
                    )}
                  </Box>
                ))}
                {!invoices.length ? (
                  <Typography sx={{ color: "var(--admin-text-muted)", textAlign: "center", py: 2 }}>
                    هنوز فاکتور ماهانه‌ای ساخته نشده است.
                  </Typography>
                ) : null}
              </Box>
            </Box>
          ) : null}
        </Box>
      )}

      <ToastContainer autoClose={3000} position="bottom-right" rtl />
    </Box>
  );
}

function InfoCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Box
      sx={{
        p: 1.25,
        borderRadius: "12px",
        border: "1px solid var(--admin-border)",
        backgroundColor: "var(--admin-surface-alt)",
      }}
    >
      <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{label}</Typography>
      <Typography sx={{ fontWeight: 700, fontSize: 14, color: accent ? "var(--admin-accent)" : "var(--admin-text)" }}>
        {value}
      </Typography>
    </Box>
  );
}
