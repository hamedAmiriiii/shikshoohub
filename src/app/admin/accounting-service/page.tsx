"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import GavelIcon from "@mui/icons-material/Gavel";
import PrintIcon from "@mui/icons-material/Print";
import SettingsIcon from "@mui/icons-material/Settings";
import { useQueryClient } from "@tanstack/react-query";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import List from "@/app/coponent/grid/Grid";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { isSuperAdminUser } from "@/app/lib/superAdmin";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import {
  formatAccountingToman,
  offerStatusColor,
  printAccountingServiceContract,
  resolveAccountingContractClauses,
  type AccountingServiceAddon,
  type AccountingServiceOffer,
  type AccountingServiceOfferItem,
} from "@/app/lib/accountingServiceContract";

const OFFERS_URL = "/api/admin/accounting-service/offers";
const ADDONS_URL = "/api/admin/accounting-service/addons";
const ROWS_PER_PAGE = 20;

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": { color: "var(--admin-text-muted)" },
} as const;

type ConfigureForm = {
  base_fee_toman: string;
  service_starts_on: string;
  service_ends_on: string;
  payment_day: string;
  contract_number: string;
  employer_name: string;
  employer_national_id: string;
  employer_address: string;
  employer_phone: string;
  admin_note: string;
  items: AccountingServiceOfferItem[];
};

function emptyForm(): ConfigureForm {
  return {
    base_fee_toman: "",
    service_starts_on: "",
    service_ends_on: "",
    payment_day: "24",
    contract_number: "",
    employer_name: "",
    employer_national_id: "",
    employer_address: "",
    employer_phone: "",
    admin_note: "",
    items: [],
  };
}

function offerToForm(offer: AccountingServiceOffer, nextNumber?: number): ConfigureForm {
  return {
    base_fee_toman:
      offer.base_fee_toman != null
        ? String(offer.base_fee_toman)
        : offer.base_fee_rial != null
          ? String(Math.floor(offer.base_fee_rial / 10))
          : "",
    service_starts_on: offer.service_starts_on_jalali || offer.service_starts_on || "",
    service_ends_on: offer.service_ends_on_jalali || offer.service_ends_on || "",
    payment_day: String(offer.payment_day || 24),
    contract_number: String(offer.contract_number || nextNumber || ""),
    employer_name: offer.employer_name || "",
    employer_national_id: offer.employer_national_id || "",
    employer_address: offer.employer_address || "",
    employer_phone: offer.employer_phone || "",
    admin_note: offer.admin_note || "",
    items: (offer.items || []).map((i) => ({
      addon_id: i.addon_id,
      title: i.title,
      price_rial: i.price_rial,
      price_toman: i.price_toman ?? Math.floor(i.price_rial / 10),
      sort_order: i.sort_order,
    })),
  };
}

export default function AdminAccountingServicePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [allowed, setAllowed] = useState(false);
  const [tab, setTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [statusLabels, setStatusLabels] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [nextContractNumber, setNextContractNumber] = useState(1009);
  const [addons, setAddons] = useState<AccountingServiceAddon[]>([]);
  const [addonsLoading, setAddonsLoading] = useState(false);
  const [editingOffer, setEditingOffer] = useState<AccountingServiceOffer | null>(null);
  const [form, setForm] = useState<ConfigureForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [addonDialog, setAddonDialog] = useState(false);
  const [addonForm, setAddonForm] = useState({ id: 0, title: "", price_toman: "", is_active: true });
  const [savingAddon, setSavingAddon] = useState(false);
  const [shopDialog, setShopDialog] = useState(false);
  const [shopSearch, setShopSearch] = useState("");
  const [shops, setShops] = useState<Array<{ id: number; name: string }>>([]);
  const [creatingOffer, setCreatingOffer] = useState(false);

  useEffect(() => {
    if (!isSuperAdminUser()) {
      toast.error("دسترسی فقط برای ادمین سیستم");
      router.replace("/admin");
      return;
    }
    setAllowed(true);
  }, [router]);

  const loadMeta = useCallback(async () => {
    const res = await FetchWithJwtClient("GET", `${OFFERS_URL}?per_page=1`, tokenCode());
    if (!res || res.hasError) return;
    const meta = (res.meta || {}) as Record<string, unknown>;
    if (meta.statuses && typeof meta.statuses === "object") {
      setStatusLabels(meta.statuses as Record<string, string>);
    }
    if (meta.counts && typeof meta.counts === "object") {
      setCounts(meta.counts as Record<string, number>);
    }
    if (typeof meta.next_contract_number === "number") {
      setNextContractNumber(meta.next_contract_number);
    }
  }, []);

  const loadAddons = useCallback(async () => {
    setAddonsLoading(true);
    const res = await FetchWithJwtClient("GET", `${ADDONS_URL}?include_inactive=1`, tokenCode());
    setAddonsLoading(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "خطا در دریافت آیتم‌های اضافه"));
      return;
    }
    setAddons(Array.isArray(res.data) ? (res.data as AccountingServiceAddon[]) : []);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    void loadMeta();
  }, [allowed, loadMeta]);

  useEffect(() => {
    if (!allowed || tab !== 1) return;
    void loadAddons();
  }, [allowed, tab, loadAddons]);

  const listUrl = useMemo(() => {
    const params = [`per_page=${ROWS_PER_PAGE}`];
    if (statusFilter) params.push(`status=${encodeURIComponent(statusFilter)}`);
    return `${OFFERS_URL}?${params.join("&")}`;
  }, [statusFilter]);

  const refreshGrid = useCallback(() => {
    queryClient.invalidateQueries({
      predicate: (query) => {
        const key = query.queryKey;
        if (key[0] === "datas-infinite" || key[0] === "datas-desktop") {
          const url = key[2];
          return typeof url === "string" && url.includes("/accounting-service/offers");
        }
        return false;
      },
    });
    void loadMeta();
  }, [queryClient, loadMeta]);

  const openConfigure = (offer: AccountingServiceOffer) => {
    setEditingOffer(offer);
    setForm(offerToForm(offer, nextContractNumber));
    void loadAddons();
  };

  const printOffer = async (offer: AccountingServiceOffer) => {
    let full = offer;
    let clauses = resolveAccountingContractClauses(offer);
    if (!clauses.length) {
      const res = await FetchWithJwtClient("GET", `${OFFERS_URL}/${offer.id}`, tokenCode());
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "دریافت متن قرارداد ناموفق بود"));
        return;
      }
      full = (res.data || res) as AccountingServiceOffer;
      clauses = resolveAccountingContractClauses(full);
    }
    if (!clauses.length) {
      toast.error("متن قرارداد برای پرینت آماده نیست");
      return;
    }
    printAccountingServiceContract({
      contractNumber: full.contract_number,
      shopName: full.shop_name,
      employerName: full.employer_name,
      monthlyFeeRial: full.monthly_fee_rial,
      serviceStartsOnJalali: full.service_starts_on_jalali,
      serviceEndsOnJalali: full.service_ends_on_jalali,
      signedAt: full.signed_at ? new Date(full.signed_at).toLocaleString("fa-IR") : null,
      clauses,
    });
  };

  const saveConfigure = async () => {
    if (!editingOffer) return;
    if (!form.service_starts_on) {
      toast.error("تاریخ شروع را وارد کنید");
      return;
    }
    setSaving(true);
    const res = await FetchWithJwtClient("PUT", `${OFFERS_URL}/${editingOffer.id}`, tokenCode(), {}, {
      body: JSON.stringify({
        base_fee_toman: Number(form.base_fee_toman || 0),
        service_starts_on: form.service_starts_on,
        service_ends_on: form.service_ends_on || null,
        payment_day: Number(form.payment_day || 24),
        contract_number: form.contract_number ? Number(form.contract_number) : null,
        employer_name: form.employer_name || null,
        employer_national_id: form.employer_national_id || null,
        employer_address: form.employer_address || null,
        employer_phone: form.employer_phone || null,
        admin_note: form.admin_note || null,
        items: form.items.map((item, i) => ({
          addon_id: item.addon_id || null,
          title: item.title,
          price_toman: Number(item.price_toman ?? Math.floor((item.price_rial || 0) / 10)),
          sort_order: i,
        })),
      }),
    });
    setSaving(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "ذخیره تنظیمات ناموفق بود"));
      return;
    }
    toast.success("تنظیمات ذخیره شد");
    setEditingOffer(null);
    refreshGrid();
  };

  const cancelOffer = async (offer: AccountingServiceOffer) => {
    if (!window.confirm("این درخواست لغو شود؟")) return;
    const res = await FetchWithJwtClient("POST", `${OFFERS_URL}/${offer.id}/cancel`, tokenCode(), {}, {
      body: JSON.stringify({}),
    });
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "لغو ناموفق بود"));
      return;
    }
    toast.success("لغو شد");
    refreshGrid();
  };

  const searchShops = async (q: string) => {
    const res = await FetchWithJwtClient(
      "GET",
      `/api/admin/accounting-service/shops?search=${encodeURIComponent(q)}`,
      tokenCode(),
    );
    if (!res || res.hasError) return;
    setShops(Array.isArray(res.data) ? res.data : []);
  };

  const createForShop = async (atelierId: number) => {
    setCreatingOffer(true);
    const res = await FetchWithJwtClient("POST", OFFERS_URL, tokenCode(), {}, {
      body: JSON.stringify({ atelier_id: atelierId }),
    });
    setCreatingOffer(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "ایجاد پیشنهاد ناموفق بود"));
      return;
    }
    toast.success("پیشنهاد ایجاد شد");
    setShopDialog(false);
    refreshGrid();
    if (res.data) openConfigure(res.data as AccountingServiceOffer);
  };

  const saveAddon = async () => {
    if (!addonForm.title.trim()) {
      toast.error("عنوان آیتم را وارد کنید");
      return;
    }
    setSavingAddon(true);
    const body = {
      title: addonForm.title.trim(),
      price_toman: Number(addonForm.price_toman || 0),
      is_active: addonForm.is_active,
    };
    const res = addonForm.id
      ? await FetchWithJwtClient("PUT", `${ADDONS_URL}/${addonForm.id}`, tokenCode(), {}, { body: JSON.stringify(body) })
      : await FetchWithJwtClient("POST", ADDONS_URL, tokenCode(), {}, { body: JSON.stringify(body) });
    setSavingAddon(false);
    if (!res || res.hasError) {
      toast.error(getApiErrorMessage(res, "ذخیره آیتم ناموفق بود"));
      return;
    }
    toast.success("آیتم ذخیره شد");
    setAddonDialog(false);
    void loadAddons();
  };

  const searchBoxList = useMemo(
    () => [
      {
        name: "search",
        label: "جستجو",
        type: "text" as const,
        nextConditionOperator: "OR" as const,
      },
    ],
    [],
  );

  const desktopColumns = useMemo(
    () => [
      {
        label: "فروشگاه",
        field: (item: AccountingServiceOffer) => item.shop_name || `#${item.atelier_id}`,
        width: "16%",
      },
      {
        label: "کارفرما",
        field: (item: AccountingServiceOffer) => item.employer_name || "—",
        width: "14%",
      },
      {
        label: "تماس",
        field: (item: AccountingServiceOffer) => (
          <span dir="ltr">{item.employer_phone || "—"}</span>
        ),
        width: "12%",
      },
      {
        label: "وضعیت",
        field: (item: AccountingServiceOffer) => (
          <Chip
            size="small"
            label={item.status_label || statusLabels[item.status] || item.status}
            color={offerStatusColor(item.status)}
          />
        ),
        width: "12%",
        align: "center" as const,
      },
      {
        label: "ماهانه",
        field: (item: AccountingServiceOffer) =>
          item.monthly_fee_rial ? formatAccountingToman(item.monthly_fee_rial, true) : "—",
        width: "12%",
      },
      {
        label: "شروع",
        field: (item: AccountingServiceOffer) => item.service_starts_on_jalali || "—",
        width: "12%",
      },
      {
        label: "شماره",
        field: (item: AccountingServiceOffer) => item.contract_number || "—",
        width: "8%",
        align: "center" as const,
      },
    ],
    [statusLabels],
  );

  const MobileCard = useCallback(
    (props: { data: AccountingServiceOffer }) => {
      const item = props.data;
      return (
        <Box
          sx={{
            p: 1.5,
            mb: 1,
            borderRadius: "12px",
            border: "1px solid var(--admin-border)",
            backgroundColor: "var(--admin-surface)",
          }}
        >
          <Typography sx={{ fontWeight: 700, color: "var(--admin-text)" }}>
            {item.shop_name || `#${item.atelier_id}`}
          </Typography>
          <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            {item.employer_name || "—"} · <span dir="ltr">{item.employer_phone || "—"}</span>
          </Typography>
          <Box sx={{ display: "flex", gap: 1, mt: 1, alignItems: "center", flexWrap: "wrap" }}>
            <Chip
              size="small"
              label={item.status_label || statusLabels[item.status] || item.status}
              color={offerStatusColor(item.status)}
            />
            <Typography sx={{ fontSize: 13, color: "var(--admin-accent)", fontWeight: 700 }}>
              {item.monthly_fee_rial ? formatAccountingToman(item.monthly_fee_rial, true) : "—"}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 0.75, mt: 1, flexWrap: "wrap" }}>
            {item.status !== "signed" && item.status !== "cancelled" ? (
              <Button size="small" onClick={() => openConfigure(item)} sx={{ color: "var(--admin-accent)" }}>
                تنظیم
              </Button>
            ) : null}
            {item.status === "configured" || item.status === "signed" ? (
              <Button size="small" startIcon={<PrintIcon />} onClick={() => void printOffer(item)}>
                پرینت
              </Button>
            ) : null}
            {item.status === "requested" || item.status === "configured" ? (
              <Button size="small" color="error" onClick={() => void cancelOffer(item)}>
                لغو
              </Button>
            ) : null}
          </Box>
        </Box>
      );
    },
    [statusLabels],
  );

  if (!allowed) {
    return (
      <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <Box sx={adminPageSx}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1, flexWrap: "wrap" }}>
        <GavelIcon sx={{ color: "var(--admin-accent)" }} />
        <Typography sx={{ fontWeight: 800, fontSize: 18, color: "var(--admin-text)", flex: 1 }}>
          قرارداد حسابداری فروشگاه
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => {
            setShopDialog(true);
            setShopSearch("");
            setShops([]);
          }}
          sx={{ ...adminButtonStartIconSx, backgroundColor: "var(--admin-accent)" }}
        >
          پیشنهاد برای فروشگاه
        </Button>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 2, "& .MuiTab-root": { color: "var(--admin-text-muted)" }, "& .Mui-selected": { color: "var(--admin-accent)" } }}
      >
        <Tab label="درخواست‌ها و قراردادها" />
        <Tab icon={<SettingsIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="آیتم‌های اضافه" />
      </Tabs>

      {tab === 0 ? (
        <>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
            {Object.entries(statusLabels).map(([key, label]) => (
              <Chip
                key={key}
                label={`${label}${counts[key] != null ? ` (${counts[key]})` : ""}`}
                color={statusFilter === key ? offerStatusColor(key) : "default"}
                variant={statusFilter === key ? "filled" : "outlined"}
                onClick={() => setStatusFilter((s) => (s === key ? "" : key))}
                clickable
              />
            ))}
          </Box>
          <List
            key={listUrl}
            disableFilter
            searchBoxList={searchBoxList}
            filterBoxList={[]}
            filterComponent={<></>}
            url={listUrl}
            showTotal
            textTotal={["درخواست", ""]}
            rows={ROWS_PER_PAGE}
            enablePagination
            desktopColumns={desktopColumns}
            renderRowActions={(item: AccountingServiceOffer) => (
              <Box sx={{ display: "flex", gap: 0.5, justifyContent: "center", flexWrap: "wrap" }}>
                {item.status !== "signed" && item.status !== "cancelled" ? (
                  <Button size="small" onClick={() => openConfigure(item)} sx={{ color: "var(--admin-accent)" }}>
                    تنظیم
                  </Button>
                ) : null}
                {item.status === "configured" || item.status === "signed" ? (
                  <Button size="small" startIcon={<PrintIcon />} onClick={() => void printOffer(item)}>
                    پرینت
                  </Button>
                ) : null}
                {item.status === "requested" || item.status === "configured" ? (
                  <Button size="small" color="error" onClick={() => void cancelOffer(item)}>
                    لغو
                  </Button>
                ) : null}
              </Box>
            )}
            CartComponent={MobileCard}
          />
        </>
      ) : (
        <Box>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1.5 }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setAddonForm({ id: 0, title: "", price_toman: "", is_active: true });
                setAddonDialog(true);
              }}
              sx={{ ...adminButtonStartIconSx, backgroundColor: "var(--admin-accent)" }}
            >
              آیتم جدید
            </Button>
          </Box>
          {addonsLoading ? (
            <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <Box sx={{ display: "grid", gap: 1 }}>
              {addons.map((addon) => (
                <Box
                  key={addon.id}
                  sx={{
                    p: 1.5,
                    borderRadius: "12px",
                    border: "1px solid var(--admin-border)",
                    backgroundColor: "var(--admin-surface)",
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 700, color: "var(--admin-text)" }}>{addon.title}</Typography>
                    <Typography sx={{ fontSize: 13, color: "var(--admin-accent)" }}>
                      {formatAccountingToman(addon.price_toman)}
                    </Typography>
                  </Box>
                  <Chip size="small" label={addon.is_active ? "فعال" : "غیرفعال"} color={addon.is_active ? "success" : "default"} />
                  <Button
                    size="small"
                    onClick={() => {
                      setAddonForm({
                        id: addon.id,
                        title: addon.title,
                        price_toman: String(addon.price_toman || ""),
                        is_active: addon.is_active,
                      });
                      setAddonDialog(true);
                    }}
                  >
                    ویرایش
                  </Button>
                </Box>
              ))}
              {!addons.length ? (
                <Typography sx={{ color: "var(--admin-text-muted)", textAlign: "center", py: 3 }}>
                  هنوز آیتم اضافه‌ای تعریف نشده است.
                </Typography>
              ) : null}
            </Box>
          )}
        </Box>
      )}

      <Dialog open={Boolean(editingOffer)} onClose={() => setEditingOffer(null)} fullWidth maxWidth="md">
        <DialogTitle>تنظیم قرارداد — {editingOffer?.shop_name || ""}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.5, pt: 1 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.25, mt: 0.5 }}>
            <TextField
              label="بیس هزینه (تومان / ماهانه)"
              value={form.base_fee_toman}
              onChange={(e) => setForm((f) => ({ ...f, base_fee_toman: e.target.value.replace(/\D/g, "") }))}
              sx={fieldSx}
            />
            <TextField
              label="شماره قرارداد"
              value={form.contract_number}
              onChange={(e) => setForm((f) => ({ ...f, contract_number: e.target.value.replace(/\D/g, "") }))}
              sx={fieldSx}
            />
            <TextField
              label="تاریخ شروع حسابداری"
              value={form.service_starts_on}
              onChange={(e) => setForm((f) => ({ ...f, service_starts_on: e.target.value }))}
              placeholder="1405/08/23"
              sx={fieldSx}
              helperText="شمسی مثل ۱۴۰۵/۰۸/۲۳ یا میلادی 2026-11-14"
            />
            <TextField
              label="تاریخ پایان (اختیاری)"
              value={form.service_ends_on}
              onChange={(e) => setForm((f) => ({ ...f, service_ends_on: e.target.value }))}
              placeholder="1405/12/29"
              sx={fieldSx}
            />
            <TextField
              label="روز پرداخت هر ماه"
              value={form.payment_day}
              onChange={(e) => setForm((f) => ({ ...f, payment_day: e.target.value.replace(/\D/g, "").slice(0, 2) }))}
              sx={fieldSx}
            />
            <TextField
              label="نام کارفرما"
              value={form.employer_name}
              onChange={(e) => setForm((f) => ({ ...f, employer_name: e.target.value }))}
              sx={fieldSx}
            />
            <TextField
              label="کد ملی / شناسه ملی"
              value={form.employer_national_id}
              onChange={(e) => setForm((f) => ({ ...f, employer_national_id: e.target.value }))}
              sx={fieldSx}
            />
            <TextField
              label="تلفن کارفرما"
              value={form.employer_phone}
              onChange={(e) => setForm((f) => ({ ...f, employer_phone: e.target.value }))}
              sx={fieldSx}
            />
          </Box>
          <TextField
            label="نشانی"
            value={form.employer_address}
            onChange={(e) => setForm((f) => ({ ...f, employer_address: e.target.value }))}
            sx={fieldSx}
            fullWidth
          />
          <TextField
            label="یادداشت ادمین"
            value={form.admin_note}
            onChange={(e) => setForm((f) => ({ ...f, admin_note: e.target.value }))}
            sx={fieldSx}
            fullWidth
            multiline
            minRows={2}
          />

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>آیتم‌های اضافه این فروشگاه</Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              <TextField
                select
                size="small"
                label="از کاتالوگ"
                value=""
                onChange={(e) => {
                  const addon = addons.find((a) => String(a.id) === e.target.value);
                  if (!addon) return;
                  setForm((f) => ({
                    ...f,
                    items: [
                      ...f.items,
                      {
                        addon_id: addon.id,
                        title: addon.title,
                        price_rial: addon.price_rial,
                        price_toman: addon.price_toman,
                      },
                    ],
                  }));
                }}
                sx={{ ...fieldSx, minWidth: 180 }}
              >
                {addons.filter((a) => a.is_active).map((a) => (
                  <MenuItem key={a.id} value={String(a.id)}>
                    {a.title}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    items: [...f.items, { title: "", price_rial: 0, price_toman: 0 }],
                  }))
                }
              >
                دستی
              </Button>
            </Box>
          </Box>

          {form.items.map((item, idx) => (
            <Box key={idx} sx={{ display: "grid", gridTemplateColumns: "1fr 140px 40px", gap: 1 }}>
              <TextField
                label="عنوان"
                value={item.title}
                onChange={(e) =>
                  setForm((f) => {
                    const items = [...f.items];
                    items[idx] = { ...items[idx], title: e.target.value };
                    return { ...f, items };
                  })
                }
                sx={fieldSx}
              />
              <TextField
                label="تومان"
                value={item.price_toman ?? ""}
                onChange={(e) =>
                  setForm((f) => {
                    const items = [...f.items];
                    const toman = Number(e.target.value.replace(/\D/g, "") || 0);
                    items[idx] = { ...items[idx], price_toman: toman, price_rial: toman * 10 };
                    return { ...f, items };
                  })
                }
                sx={fieldSx}
              />
              <IconButton
                onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                color="error"
              >
                <DeleteOutlineIcon />
              </IconButton>
            </Box>
          ))}

          <Typography sx={{ fontWeight: 700, color: "var(--admin-accent)", mt: 1 }}>
            جمع ماهانه:{" "}
            {formatAccountingToman(
              Number(form.base_fee_toman || 0) +
                form.items.reduce((s, i) => s + Number(i.price_toman || 0), 0),
            )}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
          {editingOffer && (editingOffer.status === "configured" || editingOffer.status === "signed") ? (
            <Button
              startIcon={<PrintIcon />}
              onClick={() => void printOffer(editingOffer)}
              sx={{ mr: "auto" }}
            >
              پرینت / PDF
            </Button>
          ) : (
            <Box sx={{ flex: 1 }} />
          )}
          <Button onClick={() => setEditingOffer(null)}>انصراف</Button>
          <Button variant="contained" disabled={saving} onClick={() => void saveConfigure()} sx={{ backgroundColor: "var(--admin-accent)" }}>
            {saving ? <CircularProgress size={18} color="inherit" /> : "ذخیره و ارسال برای امضا"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={addonDialog} onClose={() => setAddonDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle>{addonForm.id ? "ویرایش آیتم" : "آیتم اضافه جدید"}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.5, pt: 1 }}>
          <TextField
            label="عنوان"
            value={addonForm.title}
            onChange={(e) => setAddonForm((f) => ({ ...f, title: e.target.value }))}
            sx={fieldSx}
            fullWidth
          />
          <TextField
            label="قیمت (تومان)"
            value={addonForm.price_toman}
            onChange={(e) => setAddonForm((f) => ({ ...f, price_toman: e.target.value.replace(/\D/g, "") }))}
            sx={fieldSx}
            fullWidth
          />
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Typography>فعال</Typography>
            <Switch
              checked={addonForm.is_active}
              onChange={(e) => setAddonForm((f) => ({ ...f, is_active: e.target.checked }))}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddonDialog(false)}>انصراف</Button>
          <Button variant="contained" disabled={savingAddon} onClick={() => void saveAddon()} sx={{ backgroundColor: "var(--admin-accent)" }}>
            {savingAddon ? <CircularProgress size={18} color="inherit" /> : "ذخیره"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={shopDialog} onClose={() => setShopDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>انتخاب فروشگاه</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.5, pt: 1 }}>
          <TextField
            label="جستجوی نام فروشگاه"
            value={shopSearch}
            onChange={(e) => {
              const v = e.target.value;
              setShopSearch(v);
              if (v.trim().length >= 1) void searchShops(v.trim());
            }}
            sx={fieldSx}
            fullWidth
          />
          <Box sx={{ display: "grid", gap: 0.75, maxHeight: 320, overflow: "auto" }}>
            {shops.map((shop) => (
              <Button
                key={shop.id}
                disabled={creatingOffer}
                onClick={() => void createForShop(shop.id)}
                sx={{ justifyContent: "flex-start", color: "var(--admin-text)" }}
              >
                {shop.name} (#{shop.id})
              </Button>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShopDialog(false)}>بستن</Button>
        </DialogActions>
      </Dialog>

      <ToastContainer autoClose={3000} position="bottom-right" rtl />
    </Box>
  );
}
