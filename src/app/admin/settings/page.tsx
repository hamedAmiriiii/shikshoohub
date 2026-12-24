"use client";

import React, { useCallback, useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Switch,
  TextField,
  Button,
  CircularProgress,
} from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import LoyaltyIcon from "@mui/icons-material/Loyalty";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import ViewListIcon from "@mui/icons-material/ViewList";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import PaymentsIcon from "@mui/icons-material/Payments";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PrintIcon from "@mui/icons-material/Print";
import ScaleIcon from "@mui/icons-material/Scale";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import PersonIcon from "@mui/icons-material/Person";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import PriceChangeIcon from "@mui/icons-material/PriceChange";
import PinOutlinedIcon from "@mui/icons-material/PinOutlined";
import DialpadIcon from "@mui/icons-material/Dialpad";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import SortIcon from "@mui/icons-material/Sort";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import TuneIcon from "@mui/icons-material/Tune";
import TableChartIcon from "@mui/icons-material/TableChart";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useRouter } from "next/navigation";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import {
  startAdminOnboarding,
  startSettingsSetup,
} from "@/app/admin/onboarding/AdminOnboardingProvider";
import {
  ADMIN_POS_SETTINGS_CHANGED_EVENT,
  readAdminPosSettings,
  writeAdminPosSettings,
} from "@/app/lib/adminPosSettings";
import { readShopFeatures } from "@/app/lib/shopFeatures";
import {
  asPurchaseVatEnabled,
  PURCHASE_VAT_SETTING_KEY,
  setPurchaseVatEnabledCache,
} from "@/app/lib/purchaseVat";
import {
  asSaleVatEnabled,
  parseSaleVatRate,
  SALE_VAT_DEFAULT_RATE,
  SALE_VAT_ENABLED_KEY,
  SALE_VAT_RATE_KEY,
} from "@/app/lib/saleVat";
import {
  MAX_SALE_DISCOUNT_PERCENT_DEFAULT,
  MAX_SALE_DISCOUNT_PERCENT_KEY,
  cacheMaxSaleDiscountPercent,
  parseMaxSaleDiscountPercent,
} from "@/app/lib/saleDiscount";
import {
  getShopAccessFromUser,
  isShopAccessExpiredInfo,
} from "@/app/lib/shopAccess";
import LoyaltyCreditTiersSettings from "@/app/admin/settings/LoyaltyCreditTiersSettings";
import ShopBackupSettings from "@/app/admin/settings/ShopBackupSettings";
import ShopGoogleSheetSettings from "@/app/admin/settings/ShopGoogleSheetSettings";
import ShopGoogleSheetTablesButton from "@/app/admin/settings/ShopGoogleSheetTablesButton";
import OnlineStorefrontSettingsPanel from "@/app/admin/settings/OnlineStorefrontSettings";
import {
  DEFAULT_LIST_RECEIPT_PRINT_SETTINGS,
  DEFAULT_SALE_RECEIPT_PRINT_SETTINGS,
  readListReceiptPrintSettings,
  readSaleReceiptPrintSettings,
  writeListReceiptPrintSettings,
  writeSaleReceiptPrintSettings,
  type SaleReceiptPrintSettings,
} from "@/app/lib/saleReceiptPrint";
import { StationPrinterSettings } from "@/app/admin/print/sale/StationPrinterSettings";
import { ReceiptTemplatePicker } from "@/app/admin/print/sale/ReceiptTemplatePicker";
import { hydrateReceiptPrintSettingsFromDb, persistSharedReceiptSettings } from "@/app/lib/receiptPrintDbSync";
import {
  restoreShopBrowserSettingsFromServer,
  saveShopBrowserSettingsToServer,
} from "@/app/lib/shopBrowserSettingsSync";
import { useShopPermissionGate } from "@/app/lib/shopPermissions";
import {
  ROUND_SALE_PRICE_TO_THOUSAND_KEY,
  parseRoundSalePriceSetting,
} from "@/app/lib/salePriceRounding";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import DinnerDiningOutlinedIcon from "@mui/icons-material/DinnerDiningOutlined";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import ReservMenuThemeSettings from "@/app/admin/settings/ReservMenuThemeSettings";
import SadrScaleSettings from "@/app/admin/settings/SadrScaleSettings";
import CardReaderSettings from "@/app/admin/settings/CardReaderSettings";

const settingsCardSx = {
  backgroundColor: "var(--admin-surface)",
  borderRadius: "10px",
  border: "1px solid var(--admin-border)",
  boxShadow: "none",
  mb: 1,
  overflow: "hidden",
};

const settingsTwoColumnSx = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
  columnGap: 1,
} as const;

const settingsToggleGridSx = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
  columnGap: 2.5,
  "& > *:last-of-type": { borderBottom: "none" },
  "@media (min-width: 600px)": {
    "& > *:nth-last-of-type(2)": { borderBottom: "none" },
  },
} as const;

const switchSx = {
  transform: "scale(0.85)",
  "& .MuiSwitch-switchBase.Mui-checked": { color: "var(--admin-accent)" },
  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
    backgroundColor: "var(--admin-accent)",
  },
};

const fieldSx = {
  width: 72,
  "& .MuiOutlinedInput-root": {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontSize: "13px",
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputBase-input": { py: 0.5, textAlign: "center" },
};

const viewBtnSx = {
  ...adminButtonStartIconSx,
  minWidth: 72,
  py: 0.35,
  px: 1.25,
  fontSize: "12px",
  fontWeight: 700,
  color: "var(--admin-accent)",
  borderColor: "var(--admin-accent)",
  "&:hover": {
    borderColor: "var(--admin-accent-hover)",
    bgcolor: "var(--admin-menu-hover)",
  },
};

const saveBtnSx = {
  ...adminButtonStartIconSx,
  minWidth: 64,
  py: 0.5,
  fontSize: "12px",
  bgcolor: "var(--admin-accent)",
  color: "var(--admin-on-accent)",
  "&:hover": { bgcolor: "var(--admin-accent-hover)", color: "var(--admin-on-accent)" },
  "&.Mui-disabled": {
    bgcolor: "var(--admin-border)",
    color: "var(--admin-text-secondary)",
  },
};

function SettingsSectionCard({
  id,
  icon,
  title,
  hint,
  children,
  loading = false,
  action,
}: {
  id?: string;
  icon: React.ReactNode;
  title: string;
  hint?: string;
  children?: React.ReactNode;
  loading?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <Card id={id} sx={settingsCardSx}>
      <CardContent sx={{ py: 1, px: 1.25, "&:last-child": { pb: 1 } }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 0.75,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0, flex: 1 }}>
            <Box sx={{ color: "var(--admin-accent)", flexShrink: 0, display: "flex" }}>{icon}</Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: "var(--admin-text)",
                  fontSize: "13px",
                  fontWeight: 600,
                  lineHeight: 1.25,
                }}
              >
                {title}
              </Typography>
              {hint && (
                <Typography
                  sx={{
                    color: "var(--admin-text-secondary)",
                    fontSize: "11px",
                    lineHeight: 1.3,
                    mt: 0.15,
                  }}
                >
                  {hint}
                </Typography>
              )}
            </Box>
          </Box>
          {action}
        </Box>
        {loading ? (
          <Box sx={{ py: 1.5, display: "flex", justifyContent: "center" }}>
            <CircularProgress size={18} sx={{ color: "var(--admin-accent)" }} />
          </Box>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

function SettingsToggleRow({
  icon,
  title,
  hint,
  checked,
  onChange,
  disabled,
  last = false,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  checked: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  last?: boolean;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 0.75,
        py: 0.7,
        borderBottom: last ? "none" : "1px solid var(--admin-divider)",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0, flex: 1 }}>
        <Box sx={{ color: "var(--admin-accent)", flexShrink: 0, display: "flex" }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{ color: "var(--admin-text)", fontSize: "13px", fontWeight: 600, lineHeight: 1.25 }}
          >
            {title}
          </Typography>
          {hint ? (
            <Typography
              sx={{
                color: "var(--admin-text-secondary)",
                fontSize: "11px",
                lineHeight: 1.25,
                mt: 0.1,
              }}
            >
              {hint}
            </Typography>
          ) : null}
        </Box>
      </Box>
      <Switch
        size="small"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        sx={switchSx}
      />
    </Box>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { can } = useShopPermissionGate();
  const [loyaltyCreditEnabled, setLoyaltyCreditEnabled] = useState(true);
  const [creditExpiryDays, setCreditExpiryDays] = useState<number>(60);
  const [installmentInterestRate, setInstallmentInterestRate] = useState<number>(0);
  const [loyaltyOpen, setLoyaltyOpen] = useState(false);
  const [loyaltyLoaded, setLoyaltyLoaded] = useState(false);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [shopCardOpen, setShopCardOpen] = useState(false);
  const [menuThemeOpen, setMenuThemeOpen] = useState(false);
  const [storefrontOpen, setStorefrontOpen] = useState(false);
  const [googleSheetOpen, setGoogleSheetOpen] = useState(false);
  const [shopAccessActive, setShopAccessActive] = useState(false);
  const [shopCardLoaded, setShopCardLoaded] = useState(false);
  const [shopCardLoading, setShopCardLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSavingExpiry, setIsSavingExpiry] = useState(false);
  const [isSavingInterestRate, setIsSavingInterestRate] = useState(false);
  const [showProductListOnMainPage, setShowProductListOnMainPage] = useState(false);
  const [typedSaleListMode, setTypedSaleListMode] = useState(false);
  const [menuMode, setMenuMode] = useState(false);
  const [menuModeShowProductImages, setMenuModeShowProductImages] = useState(true);
  const [showProductStockOnSale, setShowProductStockOnSale] = useState(false);
  const [quantityPromptOnAddEnabled, setQuantityPromptOnAddEnabled] = useState(false);
  const [installmentPaymentEnabled, setInstallmentPaymentEnabled] = useState(true);
  const [debtPaymentEnabled, setDebtPaymentEnabled] = useState(false);
  const [chequePaymentEnabled, setChequePaymentEnabled] = useState(false);
  const [kgSalesEnabled, setKgSalesEnabled] = useState(false);
  const [salePriceEditEnabled, setSalePriceEditEnabled] = useState(false);
  const [manualCartQuantityEnabled, setManualCartQuantityEnabled] = useState(false);
  const [cartProfitEnabled, setCartProfitEnabled] = useState(false);
  const [roundSalePriceToThousand, setRoundSalePriceToThousand] = useState(true);
  const [isSavingSalePriceRounding, setIsSavingSalePriceRounding] = useState(false);
  const [saleDateEditEnabled, setSaleDateEditEnabled] = useState(false);
  const [saleReturnDays, setSaleReturnDays] = useState("");
  const [isSavingSaleReturnDays, setIsSavingSaleReturnDays] = useState(false);
  const [productPurchaseDateEnabled, setProductPurchaseDateEnabled] = useState(false);
  const [classicPosMode, setClassicPosMode] = useState(false);
  const [askCustomerName, setAskCustomerName] = useState(false);
  const [cartDiningModeEnabled, setCartDiningModeEnabled] = useState(false);
  const [cartOrderNoteEnabled, setCartOrderNoteEnabled] = useState(false);
  const [showDailyTicketNumber, setShowDailyTicketNumber] = useState(false);
  const [productDisplayOrderEnabled, setProductDisplayOrderEnabled] = useState(false);
  const [sequentialProductBarcodeEnabled, setSequentialProductBarcodeEnabled] = useState(false);
  const [proformaEnabled, setProformaEnabled] = useState(false);
  const [invoiceProductEntryEnabled, setInvoiceProductEntryEnabled] = useState(false);
  const [purchaseVatEnabled, setPurchaseVatEnabled] = useState(false);
  const [isSavingPurchaseVat, setIsSavingPurchaseVat] = useState(false);
  const [saleVatEnabled, setSaleVatEnabled] = useState(false);
  const [saleVatRate, setSaleVatRate] = useState(String(SALE_VAT_DEFAULT_RATE));
  const [isSavingSaleVat, setIsSavingSaleVat] = useState(false);
  const [maxSaleDiscountPercent, setMaxSaleDiscountPercent] = useState(String(MAX_SALE_DISCOUNT_PERCENT_DEFAULT));
  const [isSavingMaxSaleDiscount, setIsSavingMaxSaleDiscount] = useState(false);
  const [restaurantCafeEnabled, setRestaurantCafeEnabled] = useState(false);
  const [menuTableOrdersPopupEnabled, setMenuTableOrdersPopupEnabled] = useState(false);
  const [receiptPrintSettings, setReceiptPrintSettings] = useState<SaleReceiptPrintSettings>(
    DEFAULT_SALE_RECEIPT_PRINT_SETTINGS,
  );
  const [listReceiptPrintSettings, setListReceiptPrintSettings] = useState<SaleReceiptPrintSettings>(
    DEFAULT_LIST_RECEIPT_PRINT_SETTINGS,
  );
  const [shopCardNumber, setShopCardNumber] = useState("");
  const [shopCardHolder, setShopCardHolder] = useState("");
  const [shopBankName, setShopBankName] = useState("");
  const [tablePayOnline, setTablePayOnline] = useState(false);
  const [tablePayCardToCard, setTablePayCardToCard] = useState(true);
  const [tablePayPos, setTablePayPos] = useState(true);
  const [shopZarinpalMerchant, setShopZarinpalMerchant] = useState("");
  const [isSavingShopCard, setIsSavingShopCard] = useState(false);
  const [printerOpen, setPrinterOpen] = useState(false);
  const [listPrinterOpen, setListPrinterOpen] = useState(false);
  const [scaleOpen, setScaleOpen] = useState(false);
  const [cardReaderOpen, setCardReaderOpen] = useState(false);
  const [invoiceTemplateOpen, setInvoiceTemplateOpen] = useState(false);
  const [savingBrowserSettings, setSavingBrowserSettings] = useState(false);
  const [restoringBrowserSettings, setRestoringBrowserSettings] = useState(false);

  useEffect(() => {
    const syncPosSettings = () => {
      const settings = readAdminPosSettings();
      setShowProductListOnMainPage(settings.showProductListOnMainPage);
      setTypedSaleListMode(Boolean(settings.typedSaleListMode));
      setMenuMode(settings.menuMode);
      setMenuModeShowProductImages(settings.menuModeShowProductImages);
      setShowProductStockOnSale(Boolean(settings.showProductStockOnSale));
      setQuantityPromptOnAddEnabled(Boolean(settings.quantityPromptOnAddEnabled));
      setInstallmentPaymentEnabled(settings.installmentPaymentEnabled);
      setDebtPaymentEnabled(settings.debtPaymentEnabled);
      setChequePaymentEnabled(settings.chequePaymentEnabled);
      setKgSalesEnabled(settings.kgSalesEnabled);
      setSalePriceEditEnabled(settings.salePriceEditEnabled);
      setManualCartQuantityEnabled(Boolean(settings.manualCartQuantityEnabled));
      setCartProfitEnabled(Boolean(settings.cartProfitEnabled));
      setRoundSalePriceToThousand(settings.roundSalePriceToThousand !== false);
      setSaleDateEditEnabled(Boolean(settings.saleDateEditEnabled));
      setProductPurchaseDateEnabled(Boolean(settings.productPurchaseDateEnabled));
      setClassicPosMode(settings.classicPosMode);
      setAskCustomerName(settings.askCustomerName);
      setCartDiningModeEnabled(Boolean(settings.cartDiningModeEnabled));
      setCartOrderNoteEnabled(Boolean(settings.cartOrderNoteEnabled));
      setShowDailyTicketNumber(Boolean(settings.showDailyTicketNumber));
      setProductDisplayOrderEnabled(Boolean(settings.productDisplayOrderEnabled));
      setSequentialProductBarcodeEnabled(Boolean(settings.sequentialProductBarcodeEnabled));
      setProformaEnabled(Boolean(settings.proformaEnabled));
      setInvoiceProductEntryEnabled(Boolean(settings.invoiceProductEntryEnabled));
      setRestaurantCafeEnabled(readShopFeatures().restaurant_cafe_enabled);
      try {
        const rawUser = localStorage.getItem("user");
        const user = rawUser ? (JSON.parse(rawUser) as Record<string, unknown>) : null;
        const access = getShopAccessFromUser(user);
        setShopAccessActive(!!access && !isShopAccessExpiredInfo(access));
      } catch {
        setShopAccessActive(false);
      }
      setMenuTableOrdersPopupEnabled(settings.menuTableOrdersPopupEnabled);
    };
    syncPosSettings();
    if (window.location.hash === "#shop-backup") {
      window.setTimeout(() => {
        document.getElementById("shop-backup")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
    // برگشت از اتصال گوگل: فقط در این حالت بخش را خودکار باز کن
    if (new URLSearchParams(window.location.search).has("google_sheet")) {
      setGoogleSheetOpen(true);
      window.setTimeout(() => {
        document.getElementById("shop-google-sheet")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
    const printSettings = readSaleReceiptPrintSettings();
    setReceiptPrintSettings(printSettings);
    setListReceiptPrintSettings(readListReceiptPrintSettings());
    void hydrateReceiptPrintSettingsFromDb().then((hydrated) => {
      setReceiptPrintSettings(hydrated);
      setListReceiptPrintSettings(readListReceiptPrintSettings());
    });
    window.addEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, syncPosSettings);
    const token = tokenCode();
    if (token) {
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/${ROUND_SALE_PRICE_TO_THOUSAND_KEY}`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        const enabled = parseRoundSalePriceSetting((res as { value?: unknown }).value);
        if (enabled !== (readAdminPosSettings().roundSalePriceToThousand !== false)) {
          writeAdminPosSettings({ roundSalePriceToThousand: enabled });
        }
      });
      void apiRequestError("Get", {}, {}, `/api/settings/sale-return-days`, true, true, token).then((res) => {
        if (!res || res.hasError) return;
        const days = (res as { days?: unknown }).days;
        setSaleReturnDays(days == null || days === "" ? "" : String(days));
      });
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/installment-interest-rate`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        const rate = Number((res as { rate?: unknown }).rate);
        if (Number.isFinite(rate) && rate >= 0) {
          setInstallmentInterestRate(rate);
        }
      });
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/${PURCHASE_VAT_SETTING_KEY}`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        const enabled = asPurchaseVatEnabled((res as { value?: unknown }).value);
        setPurchaseVatEnabled(enabled);
        setPurchaseVatEnabledCache(enabled);
      });
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/${SALE_VAT_ENABLED_KEY}`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        setSaleVatEnabled(asSaleVatEnabled((res as { value?: unknown }).value));
      });
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/${SALE_VAT_RATE_KEY}`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        setSaleVatRate(String(parseSaleVatRate((res as { value?: unknown }).value)));
      });
      void apiRequestError(
        "Get",
        {},
        {},
        `/api/settings/${MAX_SALE_DISCOUNT_PERCENT_KEY}`,
        true,
        true,
        token,
      ).then((res) => {
        if (!res || res.hasError) return;
        setMaxSaleDiscountPercent(String(parseMaxSaleDiscountPercent((res as { value?: unknown }).value)));
      });
    }
    return () => window.removeEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, syncPosSettings);
  }, []);

  const handleToggleProductListOnMainPage = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const enabled = event.target.checked;
    setShowProductListOnMainPage(enabled);
    writeAdminPosSettings({ showProductListOnMainPage: enabled });
    toast.success(
      enabled
        ? "لیست کالا در صفحه فروش نمایش داده می‌شود"
        : "لیست کالا از صفحه فروش پنهان شد",
    );
  };

  const handleToggleTypedSaleList = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setTypedSaleListMode(enabled);
    if (enabled) setMenuMode(false);
    writeAdminPosSettings({
      typedSaleListMode: enabled,
      ...(enabled ? { menuMode: false } : {}),
    });
    toast.success(
      enabled
        ? "لیست فروش تایپی فعال شد — سبد چپ و لیست عریض کالا سمت راست"
        : "لیست فروش تایپی غیرفعال شد",
    );
  };

  const handleToggleMenuMode = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setMenuMode(enabled);
    if (enabled) setTypedSaleListMode(false);
    writeAdminPosSettings({
      menuMode: enabled,
      ...(enabled ? { typedSaleListMode: false } : {}),
    });
    toast.success(
      enabled
        ? "حالت منو فعال شد — صفحه فروش به نمای کارتی تغییر می‌کند"
        : "حالت منو غیرفعال شد",
    );
  };

  const handleToggleMenuModeShowProductImages = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const enabled = event.target.checked;
    setMenuModeShowProductImages(enabled);
    writeAdminPosSettings({ menuModeShowProductImages: enabled });
    toast.success(
      enabled
        ? "نمایش عکس کالا در حالت منو فعال شد"
        : "کارت‌های حالت منو بدون عکس نمایش داده می‌شوند",
    );
  };

  const handleToggleShowProductStockOnSale = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const enabled = event.target.checked;
    setShowProductStockOnSale(enabled);
    writeAdminPosSettings({ showProductStockOnSale: enabled });
    toast.success(
      enabled
        ? "موجودی کالا روی کارت‌های صفحه فروش نمایش داده می‌شود"
        : "موجودی کالا از کارت‌های صفحه فروش پنهان شد",
    );
  };

  const handleToggleQuantityPromptOnAdd = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setQuantityPromptOnAddEnabled(enabled);
    writeAdminPosSettings({ quantityPromptOnAddEnabled: enabled });
    toast.success(
      enabled
        ? "ورود دستی تعداد فعال شد — قبل از افزودن کالا تعداد پرسیده می‌شود"
        : "ورود دستی تعداد غیرفعال شد",
    );
  };

  const handleToggleClassicPosMode = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setClassicPosMode(enabled);
    writeAdminPosSettings({ classicPosMode: enabled });
    toast.success(
      enabled
        ? "تم کلاسیک  فعال شد — با حالت منو هم قابل ترکیب است"
        : "تم کلاسیک  غیرفعال شد",
    );
  };

  const handleToggleInstallmentPayment = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setInstallmentPaymentEnabled(enabled);
    writeAdminPosSettings({ installmentPaymentEnabled: enabled });
    toast.success(
      enabled
        ? "گزینه اقساط در صفحه فروش نمایش داده می‌شود"
        : "گزینه اقساط از صفحه فروش پنهان شد",
    );
  };

  const handleToggleMenuTableOrdersPopup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setMenuTableOrdersPopupEnabled(enabled);
    writeAdminPosSettings({ menuTableOrdersPopupEnabled: enabled });
    toast.success(
      enabled
        ? "پاپ‌آپ سفارش حضوری در حالت منو فعال شد"
        : "پاپ‌آپ سفارش حضوری در حالت منو غیرفعال شد",
    );
  };

  const handleToggleKgSales = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setKgSalesEnabled(enabled);
    writeAdminPosSettings({ kgSalesEnabled: enabled });
    toast.success(
      enabled
        ? "فروش کیلویی و متری فعال شد — هنگام ثبت کالا می‌توانید واحد کیلو یا متر انتخاب کنید"
        : "فروش کیلویی و متری غیرفعال شد",
    );
  };

  const handleToggleProforma = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setProformaEnabled(enabled);
    writeAdminPosSettings({ proformaEnabled: enabled });
    toast.success(
      enabled
        ? "پیش‌فاکتور فعال شد — کنار ثبت فروش می‌توانید سبد را بدون خرید ذخیره کنید"
        : "پیش‌فاکتور غیرفعال شد",
    );
  };

  const handleToggleInvoiceProductEntry = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setInvoiceProductEntryEnabled(enabled);
    writeAdminPosSettings({ invoiceProductEntryEnabled: enabled });
    toast.success(
      enabled
        ? "ورود کالا از فاکتور فعال شد — در جزئیات فاکتور می‌توانید کالا را همان‌جا ثبت کنید"
        : "ورود کالا از فاکتور غیرفعال شد",
    );
  };

  const handleTogglePurchaseVat = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    const token = tokenCode();
    if (!token) return;
    setIsSavingPurchaseVat(true);
    setPurchaseVatEnabled(enabled);
    setPurchaseVatEnabledCache(enabled);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { value: enabled ? "1" : "0" },
        `/api/settings/${PURCHASE_VAT_SETTING_KEY}`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        setPurchaseVatEnabled(!enabled);
        setPurchaseVatEnabledCache(!enabled);
        toast.error(typeof res.message === "string" ? res.message : "ذخیره تنظیم ارزش افزوده ناموفق بود");
        return;
      }
      toast.success(
        enabled
          ? "ارزش افزوده خرید فعال شد — در فاکتور و هزینه می‌توانید درصد یا مبلغ ثابت بزنید"
          : "ارزش افزوده خرید غیرفعال شد",
      );
    } catch {
      setPurchaseVatEnabled(!enabled);
      setPurchaseVatEnabledCache(!enabled);
      toast.error("خطا در ذخیره تنظیم ارزش افزوده");
    } finally {
      setIsSavingPurchaseVat(false);
    }
  };

  const handleToggleSaleVat = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    const token = tokenCode();
    if (!token) return;
    setIsSavingSaleVat(true);
    setSaleVatEnabled(enabled);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { value: enabled ? "1" : "0" },
        `/api/settings/${SALE_VAT_ENABLED_KEY}`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        setSaleVatEnabled(!enabled);
        toast.error(typeof res.message === "string" ? res.message : "ذخیره ارزش افزوده فروش ناموفق بود");
        return;
      }
      toast.success(
        enabled
          ? "ارزش افزوده فروش فعال شد — از فروش‌های بعدی در حساب ۲۱۳۰۱ جدا می‌شود"
          : "ارزش افزوده فروش غیرفعال شد",
      );
    } catch {
      setSaleVatEnabled(!enabled);
      toast.error("خطا در ذخیره ارزش افزوده فروش");
    } finally {
      setIsSavingSaleVat(false);
    }
  };

  const handleSaveMaxSaleDiscountPercent = async () => {
    const token = tokenCode();
    if (!token) return;
    const raw = String(maxSaleDiscountPercent ?? "").trim();
    const parsedInput = Number(
      raw
        .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
        .replace(/٫/g, "."),
    );
    if (!Number.isFinite(parsedInput) || parsedInput < 0 || parsedInput > 100) {
      toast.error("سقف درصد تخفیف باید بین ۰ تا ۱۰۰ باشد");
      return;
    }
    const percent = parseMaxSaleDiscountPercent(parsedInput);
    setMaxSaleDiscountPercent(String(percent));
    setIsSavingMaxSaleDiscount(true);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { value: String(percent) },
        `/api/settings/${MAX_SALE_DISCOUNT_PERCENT_KEY}`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        toast.error(typeof res.message === "string" ? res.message : "ذخیره سقف تخفیف ناموفق بود");
        return;
      }
      cacheMaxSaleDiscountPercent(percent);
      toast.success(`سقف تخفیف فروش ${percent}٪ ذخیره شد`);
    } catch {
      toast.error("خطا در ذخیره سقف تخفیف فروش");
    } finally {
      setIsSavingMaxSaleDiscount(false);
    }
  };

  const handleSaveSaleVatRate = async () => {
    const token = tokenCode();
    if (!token) return;
    const rate = parseSaleVatRate(saleVatRate);
    setSaleVatRate(String(rate));
    setIsSavingSaleVat(true);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { value: String(rate) },
        `/api/settings/${SALE_VAT_RATE_KEY}`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        toast.error(typeof res.message === "string" ? res.message : "ذخیره نرخ ارزش افزوده فروش ناموفق بود");
        return;
      }
      toast.success(`نرخ ارزش افزوده فروش ${rate}٪ ذخیره شد`);
    } catch {
      toast.error("خطا در ذخیره نرخ ارزش افزوده فروش");
    } finally {
      setIsSavingSaleVat(false);
    }
  };

  const handleToggleSequentialBarcode = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setSequentialProductBarcodeEnabled(enabled);
    writeAdminPosSettings({ sequentialProductBarcodeEnabled: enabled });
    toast.success(
      enabled
        ? "بارکد پشت‌سرهم فعال شد — بعد از ثبت کالا، بارکد بعدی روی همین دستگاه پر می‌شود"
        : "بارکد پشت‌سرهم غیرفعال شد",
    );
  };

  const handleToggleProductDisplayOrder = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setProductDisplayOrderEnabled(enabled);
    writeAdminPosSettings({ productDisplayOrderEnabled: enabled });
    toast.success(
      enabled
        ? "فیلد اولویت کالا در ثبت و ویرایش نمایش داده می‌شود"
        : "فیلد اولویت کالا مخفی شد",
    );
  };

  const handleToggleSalePriceEdit = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setSalePriceEditEnabled(enabled);
    writeAdminPosSettings({ salePriceEditEnabled: enabled });
    toast.success(
      enabled
        ? "تغییر قیمت هنگام خرید فعال شد"
        : "تغییر قیمت هنگام خرید غیرفعال شد",
    );
  };

  const handleToggleManualCartQuantity = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setManualCartQuantityEnabled(enabled);
    writeAdminPosSettings({ manualCartQuantityEnabled: enabled });
    toast.success(
      enabled
        ? "ورود دستی تعداد در سبد فعال شد"
        : "ورود دستی تعداد در سبد غیرفعال شد",
    );
  };

  const handleToggleCartProfit = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setCartProfitEnabled(enabled);
    writeAdminPosSettings({ cartProfitEnabled: enabled });
    toast.success(
      enabled
        ? "محاسبه سود در سبد فعال شد — کنار تخفیف درصد سود را بزنید"
        : "محاسبه سود در سبد غیرفعال شد",
    );
  };

  const handleToggleRoundSalePrice = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    const token = tokenCode();
    if (!token) return;
    setIsSavingSalePriceRounding(true);
    setRoundSalePriceToThousand(enabled);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { value: enabled ? "1" : "0" },
        `/api/settings/${ROUND_SALE_PRICE_TO_THOUSAND_KEY}`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        setRoundSalePriceToThousand(!enabled);
        toast.error(typeof res.message === "string" ? res.message : "ذخیره تنظیم رند قیمت ناموفق بود");
        return;
      }
      writeAdminPosSettings({ roundSalePriceToThousand: enabled });
      toast.success(
        enabled
          ? "رند قیمت فروش به هزار تومان فعال شد"
          : "رند هزار تومانی خاموش شد — فقط رقم آخر قیمت صفر می‌شود (۷۵۶ → ۷۶۰)",
      );
    } catch {
      setRoundSalePriceToThousand(!enabled);
      toast.error("خطا در ذخیره تنظیم رند قیمت");
    } finally {
      setIsSavingSalePriceRounding(false);
    }
  };

  const handleToggleSaleDateEdit = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setSaleDateEditEnabled(enabled);
    writeAdminPosSettings({ saleDateEditEnabled: enabled });
    toast.success(
      enabled
        ? "ویرایش تاریخ فروش فعال شد"
        : "ویرایش تاریخ فروش غیرفعال شد",
    );
  };

  const handleToggleProductPurchaseDate = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setProductPurchaseDateEnabled(enabled);
    writeAdminPosSettings({ productPurchaseDateEnabled: enabled });
    toast.success(
      enabled
        ? "تاریخ خرید در ثبت کالا نشان داده می‌شود"
        : "تاریخ خرید از ثبت کالا پنهان شد",
    );
  };

  const handleSaveSaleReturnDays = async () => {
    const trimmed = saleReturnDays.trim();
    if (trimmed !== "" && (!/^\d+$/.test(trimmed) || Number(trimmed) > 3650)) {
      toast.error("تعداد روز باید عدد باشد");
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setIsSavingSaleReturnDays(true);
    try {
      const res = await apiRequestError(
        "Put",
        {},
        { days: trimmed === "" ? null : Number(trimmed) },
        `/api/settings/sale-return-days`,
        true,
        true,
        token,
      );
      if (res?.hasError) {
        toast.error("ذخیره مهلت بازگشت ناموفق بود");
        return;
      }
      toast.success(trimmed === "" ? "محدودیت بازگشت کالا برداشته شد" : "مهلت بازگشت کالا ذخیره شد");
    } catch {
      toast.error("خطا در ذخیره مهلت بازگشت");
    } finally {
      setIsSavingSaleReturnDays(false);
    }
  };

  const handleToggleDebtPayment = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setDebtPaymentEnabled(enabled);
    writeAdminPosSettings({ debtPaymentEnabled: enabled });
    toast.success(
      enabled
        ? "گزینه پرداخت نسیه در صفحه فروش فعال شد"
        : "گزینه پرداخت نسیه از صفحه فروش پنهان شد",
    );
  };

  const handleToggleChequePayment = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setChequePaymentEnabled(enabled);
    writeAdminPosSettings({ chequePaymentEnabled: enabled });
    toast.success(
      enabled
        ? "گزینه فروش چکی در صفحه فروش فعال شد"
        : "گزینه فروش چکی از صفحه فروش پنهان شد",
    );
  };

  const handleToggleAskCustomerName = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setAskCustomerName(enabled);
    writeAdminPosSettings({ askCustomerName: enabled });
    toast.success(
      enabled
        ? "در ثبت مشتری، فیلد نام هم نمایش داده می‌شود"
        : "ثبت مشتری فقط با شماره تلفن انجام می‌شود",
    );
  };

  const handleToggleCartDiningMode = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setCartDiningModeEnabled(enabled);
    writeAdminPosSettings({ cartDiningModeEnabled: enabled });
    toast.success(
      enabled
        ? "انتخاب سالن / بیرون‌بر در سبد فعال شد"
        : "انتخاب سالن / بیرون‌بر در سبد غیرفعال شد",
    );
  };

  const handleToggleCartOrderNote = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setCartOrderNoteEnabled(enabled);
    writeAdminPosSettings({ cartOrderNoteEnabled: enabled });
    toast.success(
      enabled
        ? "فیلد توضیحات سفارش در سبد فعال شد"
        : "فیلد توضیحات سفارش در سبد غیرفعال شد",
    );
  };

  const handleToggleShowDailyTicketNumber = (event: React.ChangeEvent<HTMLInputElement>) => {
    const enabled = event.target.checked;
    setShowDailyTicketNumber(enabled);
    writeAdminPosSettings({ showDailyTicketNumber: enabled });
    toast.success(
      enabled
        ? "شماره فیش روزانه نمایش داده می‌شود"
        : "شماره فیش روزانه پنهان شد",
    );
  };

  const applyLoyaltyResponse = (loyaltyRes: Record<string, unknown> | boolean) => {
    if (typeof loyaltyRes === "boolean") {
      setLoyaltyCreditEnabled(loyaltyRes);
      return;
    }
    if (loyaltyRes?.enabled !== undefined) {
      setLoyaltyCreditEnabled(Boolean(loyaltyRes.enabled));
    } else if ((loyaltyRes?.data as { enabled?: boolean } | undefined)?.enabled !== undefined) {
      setLoyaltyCreditEnabled(Boolean((loyaltyRes.data as { enabled?: boolean }).enabled));
    }
  };

  const applyShopCardResponse = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const rows = raw as Record<string, unknown>;
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(rows.data)
        ? rows.data
        : Array.isArray(rows.settings)
          ? rows.settings
          : null;
    const fromList = (key: string) => {
      if (!list) return "";
      const row = list.find((item) => (item as { key?: string })?.key === key) as
        | { value?: string }
        | undefined;
      return typeof row?.value === "string" ? row.value : "";
    };
    const number = typeof rows.shop_card_number === "string" ? rows.shop_card_number : fromList("shop_card_number");
    const holder = typeof rows.shop_card_holder === "string" ? rows.shop_card_holder : fromList("shop_card_holder");
    const bank = typeof rows.shop_bank_name === "string" ? rows.shop_bank_name : fromList("shop_bank_name");
    if (number) setShopCardNumber(number);
    if (holder) setShopCardHolder(holder);
    if (bank) setShopBankName(bank);
    const readFlag = (key: string, fallback: boolean) => {
      const raw = typeof rows[key] === "string" ? (rows[key] as string) : fromList(key);
      if (!raw || !raw.trim()) return fallback;
      return ["1", "true", "yes", "on"].includes(raw.trim().toLowerCase());
    };
    setTablePayOnline(readFlag("table_payment_online_enabled", false));
    setTablePayCardToCard(readFlag("table_payment_card_to_card_enabled", true));
    setTablePayPos(readFlag("table_payment_pos_enabled", true));
    const merchant =
      typeof rows.shop_zarinpal_merchant_id === "string"
        ? rows.shop_zarinpal_merchant_id
        : fromList("shop_zarinpal_merchant_id");
    setShopZarinpalMerchant(merchant.trim());
  };

  const openLoyaltyClub = async () => {
    setLoyaltyOpen(true);
    if (loyaltyLoaded) return;
    const token = tokenCode();
    if (!token) return;
    setLoyaltyLoading(true);
    try {
      const [loyaltyRes, expiryRes] = await Promise.all([
        apiRequestError("Get", {}, {}, `/api/settings/loyalty-credit`, true, true, token),
        apiRequestError("Get", {}, {}, `/api/settings/credit-expiry-days`, true, true, token),
      ]);
      if (!loyaltyRes.hasError) {
        applyLoyaltyResponse(loyaltyRes as Record<string, unknown> | boolean);
      }
      if (!expiryRes.hasError) {
        const days = Number((expiryRes as { days?: unknown }).days);
        if (Number.isFinite(days) && days >= 1) setCreditExpiryDays(days);
      }
      setLoyaltyLoaded(true);
    } finally {
      setLoyaltyLoading(false);
    }
  };

  const openShopCard = useCallback(async () => {
    setShopCardOpen(true);
    if (shopCardLoaded) return;
    const token = tokenCode();
    if (!token) return;
    setShopCardLoading(true);
    try {
      const allSettings = await apiRequestError(
        "Get",
        {},
        {},
        `/api/settings`,
        true,
        true,
        token,
      );
      if (!allSettings?.hasError) {
        applyShopCardResponse(allSettings);
      }
      setShopCardLoaded(true);
    } finally {
      setShopCardLoading(false);
    }
  }, [shopCardLoaded]);

  const handleSaveShopCard = async () => {
    const token = tokenCode();
    if (!token) return;
    const merchant = shopZarinpalMerchant.trim();
    if (merchant && !/^[A-Za-z0-9-]{20,64}$/.test(merchant)) {
      toast.error("مرچنت کد زرین‌پال نامعتبر است (معمولاً ۳۶ کاراکتر با خط تیره).");
      return;
    }
    if (!tablePayOnline && !tablePayCardToCard && !tablePayPos) {
      toast.error("حداقل یک روش پرداخت سفارش میز را فعال بگذارید.");
      return;
    }
    setIsSavingShopCard(true);
    try {
      const entries = [
        ["shop_card_number", shopCardNumber.trim()],
        ["shop_card_holder", shopCardHolder.trim()],
        ["shop_bank_name", shopBankName.trim()],
        ["table_payment_online_enabled", tablePayOnline ? "1" : "0"],
        ["table_payment_card_to_card_enabled", tablePayCardToCard ? "1" : "0"],
        ["table_payment_pos_enabled", tablePayPos ? "1" : "0"],
        ["shop_zarinpal_merchant_id", merchant],
      ] as const;
      for (const [key, value] of entries) {
        const res = await apiRequestError(
          "Put",
          {},
          { value },
          `/api/settings/${key}`,
          true,
          true,
          token,
        );
        if (res?.hasError) {
          toast.error(typeof res.message === "string" ? res.message : "ذخیره کارت فروشگاه ناموفق بود");
          return;
        }
      }
      toast.success("تنظیمات پرداخت سفارش میز ذخیره شد");
    } catch {
      toast.error("خطا در ذخیره کارت فروشگاه");
    } finally {
      setIsSavingShopCard(false);
    }
  };

  const handleToggleLoyaltyCredit = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.checked;
    setIsUpdating(true);
    const token = tokenCode();
    try {
      const res = await apiRequestError(
        "Post",
        {},
        { enabled: newValue },
        `/api/settings/loyalty-credit/toggle`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        const parsedResponse = JSON.parse(res.errorText);
        toast.error(parsedResponse.message || "خطا در تغییر تنظیمات");
        setLoyaltyCreditEnabled(!newValue);
        return;
      }
      setLoyaltyCreditEnabled(newValue);
      toast.success(`باشگاه مشتریان ${newValue ? "فعال" : "غیرفعال"} شد`);
    } catch {
      toast.error("خطا در تغییر تنظیمات");
      setLoyaltyCreditEnabled(!newValue);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveExpiryDays = async () => {
    if (creditExpiryDays < 1 || creditExpiryDays > 365) {
      toast.error("بین ۱ تا ۳۶۵ روز");
      return;
    }
    setIsSavingExpiry(true);
    const token = tokenCode();
    try {
      let res = await apiRequestError(
        "Post",
        {},
        { days: creditExpiryDays },
        `/api/settings/credit-expiry-days`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        res = await apiRequestError(
          "Put",
          {},
          { days: creditExpiryDays },
          `/api/settings/credit-expiry-days`,
          true,
          true,
          token,
        );
      }
      if (res.hasError) {
        const parsedResponse = JSON.parse(res.errorText);
        toast.error(parsedResponse.message || "خطا در ذخیره");
        return;
      }
      toast.success(res.message || "ذخیره شد");
    } catch {
      toast.error("خطا در ذخیره");
    } finally {
      setIsSavingExpiry(false);
    }
  };

  const handleSaveInterestRate = async () => {
    if (installmentInterestRate < 0 || installmentInterestRate > 100) {
      toast.error("بین ۰ تا ۱۰۰ درصد");
      return;
    }
    setIsSavingInterestRate(true);
    const token = tokenCode();
    try {
      let res = await apiRequestError(
        "Post",
        {},
        { rate: installmentInterestRate },
        `/api/settings/installment-interest-rate`,
        true,
        true,
        token,
      );
      if (res.hasError) {
        res = await apiRequestError(
          "Put",
          {},
          { rate: installmentInterestRate },
          `/api/settings/installment-interest-rate`,
          true,
          true,
          token,
        );
      }
      if (res.hasError) {
        const parsedResponse = JSON.parse(res.errorText);
        toast.error(parsedResponse.message || "خطا در ذخیره");
        return;
      }
      toast.success(res.message || "ذخیره شد");
    } catch {
      toast.error("خطا در ذخیره");
    } finally {
      setIsSavingInterestRate(false);
    }
  };

  const handleSaveBrowserSettings = async () => {
    setSavingBrowserSettings(true);
    const result = await saveShopBrowserSettingsToServer();
    setSavingBrowserSettings(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("تنظیمات این فروشگاه در وبینو ذخیره شد");
  };

  const handleRestoreBrowserSettings = async () => {
    setRestoringBrowserSettings(true);
    const result = await restoreShopBrowserSettingsFromServer();
    setRestoringBrowserSettings(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setReceiptPrintSettings(result.bundle.saleReceipt);
    setListReceiptPrintSettings(result.bundle.listReceipt);
    toast.success("تنظیمات از وبینو روی این مرورگر قرار گرفت");
  };

  return (
    <Box sx={{ ...adminPageSx, p: 1.5, pb: 12 }}>
      <Card sx={settingsCardSx}>
        <CardContent sx={{ py: 1.25, px: 1.25, "&:last-child": { pb: 1.25 } }}>
          <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 700, mb: 0.25 }}>
            تنظیمات فروشگاه در وبینو
          </Typography>
          <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 11, mb: 1, lineHeight: 1.7 }}>
            تا وقتی این دکمه‌ها را نزنید، تنظیمات مثل قبل فقط روی همین مرورگر می‌ماند.
          </Typography>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              size="small"
              variant="contained"
              startIcon={savingBrowserSettings ? <CircularProgress size={14} color="inherit" /> : <CloudUploadIcon />}
              disabled={savingBrowserSettings || restoringBrowserSettings}
              onClick={() => void handleSaveBrowserSettings()}
              sx={{ ...adminButtonStartIconSx, bgcolor: "var(--admin-accent)" }}
            >
              ذخیره تنظیمات در وبینو
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={restoringBrowserSettings ? <CircularProgress size={14} color="inherit" /> : <CloudDownloadIcon />}
              disabled={savingBrowserSettings || restoringBrowserSettings}
              onClick={() => void handleRestoreBrowserSettings()}
              sx={adminButtonStartIconSx}
            >
              بازیابی تنظیمات از وبینو
            </Button>
          </Box>
        </CardContent>
      </Card>
      <Box sx={settingsTwoColumnSx}>
      <Card
        sx={{
          ...settingsCardSx,
          cursor: "pointer",
          transition: "background-color 0.15s ease",
          "&:hover": { bgcolor: "var(--admin-menu-hover)" },
        }}
        onClick={() => startAdminOnboarding()}
      >
        <CardContent sx={{ py: 1, px: 1.25, "&:last-child": { pb: 1 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <MenuBookIcon sx={{ color: "var(--admin-accent)", fontSize: 18 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ color: "var(--admin-text)", fontSize: "13px", fontWeight: 600 }}>
                راهنمای شروع
              </Typography>
              <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: "11px" }}>
                آموزش گام‌به‌گام پنل
              </Typography>
            </Box>
            <ChevronRightIcon sx={{ color: "var(--admin-text-muted)", fontSize: 18 }} />
          </Box>
        </CardContent>
      </Card>

      <Card
        sx={{
          ...settingsCardSx,
          cursor: "pointer",
          transition: "background-color 0.15s ease",
          "&:hover": { bgcolor: "var(--admin-menu-hover)" },
        }}
        onClick={() => startSettingsSetup()}
      >
        <CardContent sx={{ py: 1, px: 1.25, "&:last-child": { pb: 1 } }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <TuneIcon sx={{ color: "var(--admin-accent)", fontSize: 18 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ color: "var(--admin-text)", fontSize: "13px", fontWeight: 600 }}>
                تنظیم مرحله‌ای فروشگاه
              </Typography>
              <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: "11px" }}>
                هر تنظیم را جدا مشخص کن یا رد کن
              </Typography>
            </Box>
            <ChevronRightIcon sx={{ color: "var(--admin-text-muted)", fontSize: 18 }} />
          </Box>
        </CardContent>
      </Card>
      </Box>

      {restaurantCafeEnabled ? (
      <Card sx={settingsCardSx}>
        <CardContent sx={{ py: 0.5, px: 1.25, "&:last-child": { pb: 0.5 } }}>
            <SettingsToggleRow
              icon={<NotificationsActiveIcon sx={{ fontSize: 18 }} />}
              title="پاپ‌آپ سفارش حضوری"
              hint="در حالت منو وقتی سفارش جدید رسید"
              checked={menuTableOrdersPopupEnabled}
              onChange={handleToggleMenuTableOrdersPopup}
            />
        </CardContent>
      </Card>
      ) : null}

      <Card sx={settingsCardSx}>
        <CardContent sx={{ py: 0.5, px: 1.25, "&:last-child": { pb: 0.5 }, ...settingsToggleGridSx }}>
          <SettingsToggleRow
            icon={<ViewListIcon sx={{ fontSize: 18 }} />}
            title="لیست فروش تایپی"
            hint="سبد چپ مثل منو؛ لیست عریض کالا تا انتها — جستجو و افزودن سریع از کش محلی"
            checked={typedSaleListMode}
            onChange={handleToggleTypedSaleList}
          />
          <SettingsToggleRow
            icon={<Inventory2Icon sx={{ fontSize: 18 }} />}
            title="لیست کالا در صفحه فروش"
            hint="جستجو و افزودن سریع از کش محلی"
            checked={showProductListOnMainPage}
            onChange={handleToggleProductListOnMainPage}
            disabled={menuMode || typedSaleListMode}
          />
          <SettingsToggleRow
            icon={<RestaurantMenuIcon sx={{ fontSize: 18 }} />}
            title="حالت منو"
            hint="نمایش کارتی با فیلتر دسته"
            checked={menuMode}
            onChange={handleToggleMenuMode}
          />
          <SettingsToggleRow
            icon={<ImageOutlinedIcon sx={{ fontSize: 18 }} />}
            title="عکس کالا در حالت منو"
            hint="خاموش = کارت‌ها فقط نام و قیمت"
            checked={menuModeShowProductImages}
            onChange={handleToggleMenuModeShowProductImages}
            disabled={!menuMode}
          />
          <SettingsToggleRow
            icon={<Inventory2Icon sx={{ fontSize: 18 }} />}
            title="نمایش موجودی کالا در فروش"
            hint="عدد موجودی داخل دایره روی کارت کالا در حالت منو و لیست فروش تایپی"
            checked={showProductStockOnSale}
            onChange={handleToggleShowProductStockOnSale}
            disabled={!menuMode && !typedSaleListMode}
          />
          <SettingsToggleRow
            icon={<DialpadIcon sx={{ fontSize: 18 }} />}
            title="ورود دستی تعداد"
            hint="در حالت منو و لیست فروش تایپی"
            checked={quantityPromptOnAddEnabled}
            onChange={handleToggleQuantityPromptOnAdd}
            disabled={!menuMode && !typedSaleListMode}
          />
          <SettingsToggleRow
            icon={<PointOfSaleIcon sx={{ fontSize: 18 }} />}
            title="تم کلاسیک "
            hint="ظاهر فاکتور سنتی — با حالت منو هم کار می‌کند"
            checked={classicPosMode}
            onChange={handleToggleClassicPosMode}
          />
          <SettingsToggleRow
            icon={<PaymentsIcon sx={{ fontSize: 18 }} />}
            title="پرداخت اقساطی"
            hint="گزینه اقساط هنگام ثبت فروش در سبد دیده شوند"
            checked={installmentPaymentEnabled}
            onChange={handleToggleInstallmentPayment}
          />
          <Box sx={{ gridColumn: "1 / -1", py: 1, borderBottom: "1px solid var(--admin-border)" }}>
            <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 600 }}>
              درصد سود ماهانه فروش اقساطی
            </Typography>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mb: 0.75 }}>
              روی مبلغ باقی‌مانده بعد از پیش‌پرداخت اعمال می‌شود. صفر یعنی بدون سود. مثلاً ۲ یعنی ۲٪ در ماه.
            </Typography>
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", maxWidth: 360 }}>
              <TextField
                size="small"
                label="درصد ماهانه"
                type="number"
                value={installmentInterestRate}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (!Number.isFinite(next)) {
                    setInstallmentInterestRate(0);
                    return;
                  }
                  setInstallmentInterestRate(Math.min(100, Math.max(0, next)));
                }}
                inputProps={{ min: 0, max: 100, step: 0.1 }}
                sx={{ flex: 1 }}
              />
              <Button
                size="small"
                variant="contained"
                disabled={isSavingInterestRate}
                onClick={() => void handleSaveInterestRate()}
                sx={{ backgroundColor: "var(--admin-accent)", minWidth: 72 }}
              >
                {isSavingInterestRate ? <CircularProgress size={14} color="inherit" /> : "ذخیره"}
              </Button>
            </Box>
          </Box>
          <SettingsToggleRow
            icon={<AccountBalanceWalletIcon sx={{ fontSize: 18 }} />}
            title="فروش نسیه"
            hint="مشتری بصورت قرضی خرید می‌کند و بدهکار می‌شود و بعداً از بخش بدهکاران تسویه می‌کنی."
            checked={debtPaymentEnabled}
            onChange={handleToggleDebtPayment}
          />
          <SettingsToggleRow
            icon={<ReceiptLongIcon sx={{ fontSize: 18 }} />}
            title="فروش چکی"
            hint="پرداخت با چک دریافتی"
            checked={chequePaymentEnabled}
            onChange={handleToggleChequePayment}
          />
          <SettingsToggleRow
            icon={<ReceiptLongIcon sx={{ fontSize: 18 }} />}
            title="پیش فاکتور"
            hint="کنار ثبت فروش ذخیره می‌شود و لیست پیش‌فاکتور در منو می‌آید"
            checked={proformaEnabled}
            onChange={handleToggleProforma}
          />
          <SettingsToggleRow
            icon={<Inventory2Icon sx={{ fontSize: 18 }} />}
            title="ورود کالا از فاکتور"
            hint="در جزئیات فاکتور، بارکد و قیمت خرید را وارد کنید و کالا را همان‌جا ثبت کنید"
            checked={invoiceProductEntryEnabled}
            onChange={handleToggleInvoiceProductEntry}
          />
          <SettingsToggleRow
            icon={<ReceiptLongIcon sx={{ fontSize: 18 }} />}
            title="ارزش افزوده خرید"
            hint="در فاکتور، هزینه و خرید مواد اولیه می‌توانید ارزش افزوده درصدی یا مبلغی ثبت کنید"
            checked={purchaseVatEnabled}
            onChange={(e) => void handleTogglePurchaseVat(e)}
            disabled={isSavingPurchaseVat}
          />
          <SettingsToggleRow
            icon={<ReceiptLongIcon sx={{ fontSize: 18 }} />}
            title="ارزش افزوده فروش"
            hint="از مبلغ ناخالص فروش مالیات جدا و در حساب ۲۱۳۰۱ ثبت می‌شود (قیمت شامل مالیات فرض است)"
            checked={saleVatEnabled}
            onChange={(e) => void handleToggleSaleVat(e)}
            disabled={isSavingSaleVat}
          />
          {saleVatEnabled ? (
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 1,
                alignItems: "center",
                px: 1.5,
                pb: 1.5,
              }}
            >
              <TextField
                size="small"
                label="نرخ ارزش افزوده فروش (٪)"
                value={saleVatRate}
                onChange={(e) => setSaleVatRate(e.target.value)}
                sx={{ width: 200 }}
              />
              <Button
                variant="outlined"
                size="small"
                onClick={() => void handleSaveSaleVatRate()}
                disabled={isSavingSaleVat}
              >
                ذخیره نرخ
              </Button>
            </Box>
          ) : null}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1,
              alignItems: "center",
              px: 1.5,
              py: 1.25,
              borderBottom: "1px solid var(--admin-border)",
            }}
          >
            <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
              <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 600 }}>
                سقف درصد تخفیف فروش
              </Typography>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11 }}>
                حداکثر تخفیف فاکتور در صفحه فروش. پیش‌فرض ۱۵٪ است و برای همین فروشگاه جدا ذخیره می‌شود.
              </Typography>
            </Box>
            <TextField
              size="small"
              label="سقف درصد"
              value={maxSaleDiscountPercent}
              onChange={(e) => setMaxSaleDiscountPercent(e.target.value)}
              sx={{ width: 120 }}
              inputMode="decimal"
            />
            <Button
              variant="outlined"
              size="small"
              onClick={() => void handleSaveMaxSaleDiscountPercent()}
              disabled={isSavingMaxSaleDiscount}
            >
              ذخیره سقف
            </Button>
          </Box>
          <SettingsToggleRow
            icon={<QrCode2Icon sx={{ fontSize: 18 }} />}
            title="بارکد پشت سر هم کالا"
            hint="بعد از ثبت، بارکد بعدی روی همین دستگاه خودکار پر می‌شود"
            checked={sequentialProductBarcodeEnabled}
            onChange={handleToggleSequentialBarcode}
          />
          <SettingsToggleRow
            icon={<ScaleIcon sx={{ fontSize: 18 }} />}
            title="فروش کیلویی و متری"
            hint="واحد کیلو یا متر و مقدار اعشاری"
            checked={kgSalesEnabled}
            onChange={handleToggleKgSales}
          />
          <SettingsToggleRow
            icon={<SortIcon sx={{ fontSize: 18 }} />}
            title="اولویت نمایش کالا"
            hint="فیلد اولویت در ثبت و ویرایش کالا — برای منوی میز"
            checked={productDisplayOrderEnabled}
            onChange={handleToggleProductDisplayOrder}
          />
          <SettingsToggleRow
            icon={<PriceChangeIcon sx={{ fontSize: 18 }} />}
            title="تغییر قیمت هنگام خرید"
            hint="ویرایش قیمت فروش در سبد"
            checked={salePriceEditEnabled}
            onChange={handleToggleSalePriceEdit}
          />
          <SettingsToggleRow
            icon={<PinOutlinedIcon sx={{ fontSize: 18 }} />}
            title="ورود دستی تعداد در سبد"
            hint="تعداد هر کالا را تایپ کنید؛ دکمه‌های کم و زیاد هم می‌مانند"
            checked={manualCartQuantityEnabled}
            onChange={handleToggleManualCartQuantity}
          />
          <SettingsToggleRow
            icon={<TrendingUpIcon sx={{ fontSize: 18 }} />}
            title="محاسبه سود در سبد"
            hint="کنار تخفیف فیلد سود می‌آید؛ مثلاً ۵٪ به قیمت همه کالاها اضافه و رند می‌شود"
            checked={cartProfitEnabled}
            onChange={handleToggleCartProfit}
          />
          <SettingsToggleRow
            icon={<SavingsOutlinedIcon sx={{ fontSize: 18 }} />}
            title="رند کردن قیمت‌های فروش به ۱۰۰۰"
            hint="روشن: سه رقم آخر صفر می‌شود — خاموش: هر قیمتی مجاز است و فقط رقم آخر صفر می‌شود (۷۵۶ → ۷۶۰)"
            checked={roundSalePriceToThousand}
            onChange={(event) => void handleToggleRoundSalePrice(event)}
            disabled={isSavingSalePriceRounding}
          />
          <SettingsToggleRow
            icon={<ReceiptLongIcon sx={{ fontSize: 18 }} />}
            title="ویرایش تاریخ فروش"
            hint="انتخاب تاریخ فاکتور در صفحه فروش — پیش‌فرض امروز"
            checked={saleDateEditEnabled}
            onChange={handleToggleSaleDateEdit}
          />
          <Box sx={{ gridColumn: "1 / -1", py: 1, borderBottom: "1px solid var(--admin-border)" }}>
            <Typography sx={{ color: "var(--admin-text)", fontSize: 13, fontWeight: 600 }}>
              مهلت بازگشت کالای فروش‌رفته
            </Typography>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mb: 0.75 }}>
              خالی یعنی بدون محدودیت. ۱ یعنی همان روز فروش و روز بعد مجاز است و از روز دوم خطا می‌دهد.
            </Typography>
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", maxWidth: 360 }}>
              <TextField
                size="small"
                label="روز"
                value={saleReturnDays}
                onChange={(event) => setSaleReturnDays(event.target.value.replace(/[^\d]/g, "").slice(0, 4))}
                placeholder="بدون محدودیت"
                sx={{ flex: 1 }}
              />
              <Button
                size="small"
                variant="contained"
                disabled={isSavingSaleReturnDays}
                onClick={() => void handleSaveSaleReturnDays()}
                sx={{ backgroundColor: "var(--admin-accent)", minWidth: 72 }}
              >
                ذخیره
              </Button>
            </Box>
          </Box>
          <SettingsToggleRow
            icon={<Inventory2Icon sx={{ fontSize: 18 }} />}
            title="تاریخ خرید در ثبت کالا"
            hint="فیلد تاریخ خرید در ثبت و ویرایش کالا — پیش‌فرض خاموش"
            checked={productPurchaseDateEnabled}
            onChange={handleToggleProductPurchaseDate}
          />
          <SettingsToggleRow
            icon={<PersonIcon sx={{ fontSize: 18 }} />}
            title="نام مشتری هنگام ثبت"
            hint="علاوه بر تلفن، نام هم گرفته شود"
            checked={askCustomerName}
            onChange={handleToggleAskCustomerName}
          />
          <SettingsToggleRow
            icon={<DinnerDiningOutlinedIcon sx={{ fontSize: 18 }} />}
            title="سالن / بیرون‌بر در سبد"
            hint="در سبد فروش قابل انتخاب است — پیش‌فرض سالن؛ روی فیش هم چاپ می‌شود"
            checked={cartDiningModeEnabled}
            onChange={handleToggleCartDiningMode}
          />
          <SettingsToggleRow
            icon={<NotesOutlinedIcon sx={{ fontSize: 18 }} />}
            title="توضیحات سفارش در سبد"
            hint="یادداشت سفارش در سبد؛ روی فیش هم چاپ می‌شود — پیش‌فرض خاموش"
            checked={cartOrderNoteEnabled}
            onChange={handleToggleCartOrderNote}
          />
          <SettingsToggleRow
            icon={<ConfirmationNumberOutlinedIcon sx={{ fontSize: 18 }} />}
            title="نمایش شماره فیش روزانه"
            hint="هر فروش از ۱؛ هر روز از نو — در لیست فروش هم دیده می‌شود"
            checked={showDailyTicketNumber}
            onChange={handleToggleShowDailyTicketNumber}
          />
        </CardContent>
      </Card>

      <SettingsSectionCard
        icon={<DescriptionOutlinedIcon sx={{ fontSize: 18 }} />}
        title="مدل فاکتور"
        hint="یک‌بار انتخاب کنید؛ تا عوض کردنش روی همه چاپ‌ها اعمال می‌شود"
        action={
          invoiceTemplateOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setInvoiceTemplateOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {invoiceTemplateOpen ? (
          <Box sx={{ mt: 1 }}>
            <ReceiptTemplatePicker
              settings={receiptPrintSettings}
              onSelect={(templateId) => {
                const next = writeSaleReceiptPrintSettings({ templateId });
                setReceiptPrintSettings(next);
                setListReceiptPrintSettings(writeListReceiptPrintSettings({ templateId }));
                void persistSharedReceiptSettings(next);
                toast.success("مدل فاکتور ذخیره شد");
              }}
            />
          </Box>
        ) : null}
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<PrintIcon sx={{ fontSize: 18 }} />}
        title="تنظیمات پرینتر فروش"
        hint="چاپ لحظه فروش — سالن، آشپزخانه، بار"
        action={
          printerOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setPrinterOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {printerOpen ? (
        <Box sx={{ mt: 1 }}>
          <StationPrinterSettings
            compact
            showReceiptToggles
            settings={receiptPrintSettings}
            onChange={(partial) => {
              const next = writeSaleReceiptPrintSettings(partial);
              setReceiptPrintSettings(next);
            }}
          />
        </Box>
        ) : null}
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<PrintIcon sx={{ fontSize: 18 }} />}
        title="چاپ از لیست فروش/سفارش"
        hint="چاپ مجدد یک یا چند فیش — فقط پرینتر سالن"
        action={
          listPrinterOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setListPrinterOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {listPrinterOpen ? (
          <Box sx={{ mt: 1 }}>
            <StationPrinterSettings
              compact
              showReceiptToggles
              listMode
              settings={listReceiptPrintSettings}
              onChange={(partial) => {
                const next = writeListReceiptPrintSettings(partial);
                setListReceiptPrintSettings(next);
              }}
            />
          </Box>
        ) : null}
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<ScaleIcon sx={{ fontSize: 18 }} />}
        title="ترازو صدر ویستا B"
        hint="USB مستقیم بدون QZ — تست اتصال همین‌جا"
        action={
          scaleOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setScaleOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {scaleOpen ? <SadrScaleSettings /> : null}
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<CreditCardIcon sx={{ fontSize: 18 }} />}
        title="کارتخوان"
        hint="مبلغ کارت به دستگاه می‌رود و فروش بعد از تأیید ثبت می‌شود"
        action={
          cardReaderOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setCardReaderOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {cardReaderOpen ? <CardReaderSettings /> : null}
      </SettingsSectionCard>

      {restaurantCafeEnabled ? (
      <SettingsSectionCard
        icon={<CreditCardIcon sx={{ fontSize: 18 }} />}
        title="پرداخت سفارش میز"
        hint="آنلاین با زرین‌پال وبینو، کارت‌به‌کارت یا کارتخوان"
        loading={shopCardOpen && shopCardLoading}
        action={
          shopCardOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => void openShopCard()} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {shopCardOpen && !shopCardLoading ? (
        <Box sx={{ mt: 1, display: "flex", flexDirection: "column", gap: 1 }}>
          <Box>
            <SettingsToggleRow
              icon={<PaymentsIcon sx={{ fontSize: 16 }} />}
              title="پرداخت آنلاین (زرین‌پال)"
              hint={
                shopZarinpalMerchant.trim()
                  ? "مبلغ به مرچنت کد همین فروشگاه واریز می‌شود"
                  : "مرچنت جدا لازم نیست؛ مبلغ به حساب مرکزی وبینو واریز می‌شود"
              }
              checked={tablePayOnline}
              onChange={(e) => setTablePayOnline(e.target.checked)}
            />
            <SettingsToggleRow
              icon={<CreditCardIcon sx={{ fontSize: 16 }} />}
              title="کارت به کارت"
              checked={tablePayCardToCard}
              onChange={(e) => setTablePayCardToCard(e.target.checked)}
            />
            <SettingsToggleRow
              icon={<PointOfSaleIcon sx={{ fontSize: 16 }} />}
              title="کارتخوان فروشگاه"
              checked={tablePayPos}
              onChange={(e) => setTablePayPos(e.target.checked)}
              last
            />
          </Box>
          {tablePayOnline ? (
            <TextField
              size="small"
              label="مرچنت کد زرین‌پال فروشگاه (اختیاری)"
              value={shopZarinpalMerchant}
              onChange={(e) => setShopZarinpalMerchant(e.target.value.trim())}
              helperText="خالی بگذارید تا همان درگاه وبینو استفاده شود. فقط اگر حساب زرین‌پال خودتان را دارید پر کنید."
              inputProps={{ dir: "ltr" }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  backgroundColor: "var(--admin-surface-alt)",
                  color: "var(--admin-text)",
                  fontSize: "13px",
                  "& fieldset": { borderColor: "var(--admin-border)" },
                },
                "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: "13px" },
                "& .MuiInputBase-input": { py: 0.75 },
                "& .MuiFormHelperText-root": { color: "var(--admin-text-muted)", fontSize: "11px", mx: 0 },
              }}
            />
          ) : null}
          <TextField
            size="small"
            label="شماره کارت"
            value={shopCardNumber}
            onChange={(e) => setShopCardNumber(e.target.value)}
            inputProps={{ inputMode: "numeric" }}
            sx={{
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--admin-surface-alt)",
                color: "var(--admin-text)",
                fontSize: "13px",
                "& fieldset": { borderColor: "var(--admin-border)" },
              },
              "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: "13px" },
              "& .MuiInputBase-input": { py: 0.75 },
            }}
          />
          <TextField
            size="small"
            label="به نام"
            value={shopCardHolder}
            onChange={(e) => setShopCardHolder(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--admin-surface-alt)",
                color: "var(--admin-text)",
                fontSize: "13px",
                "& fieldset": { borderColor: "var(--admin-border)" },
              },
              "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: "13px" },
              "& .MuiInputBase-input": { py: 0.75 },
            }}
          />
          <TextField
            size="small"
            label="نام بانک"
            value={shopBankName}
            onChange={(e) => setShopBankName(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--admin-surface-alt)",
                color: "var(--admin-text)",
                fontSize: "13px",
                "& fieldset": { borderColor: "var(--admin-border)" },
              },
              "& .MuiInputLabel-root": { color: "var(--admin-text-muted)", fontSize: "13px" },
              "& .MuiInputBase-input": { py: 0.75 },
            }}
          />
          <Button
            size="small"
            variant="contained"
            disabled={isSavingShopCard}
            onClick={handleSaveShopCard}
            sx={{ ...saveBtnSx, alignSelf: "flex-end" }}
          >
            {isSavingShopCard ? "…" : "ذخیره"}
          </Button>
        </Box>
        ) : null}
      </SettingsSectionCard>
      ) : null}

      {restaurantCafeEnabled ? (
      <SettingsSectionCard
        icon={<PaletteOutlinedIcon sx={{ fontSize: 18 }} />}
        title="مدل منوی سفارش میز"
        hint="ظاهر منویی که مشتری با اسکن QR میز می‌بیند — ۷ مدل با پیش‌نمایش"
        action={
          menuThemeOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setMenuThemeOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {menuThemeOpen ? <ReservMenuThemeSettings /> : null}
      </SettingsSectionCard>
      ) : null}

      {shopAccessActive ? (
      <SettingsSectionCard
        icon={<StorefrontOutlinedIcon sx={{ fontSize: 18 }} />}
        title="ظاهر فروشگاه آنلاین"
        hint="لوگو، رنگ، بنر، ترتیب بلوک‌ها و متن اعتماد ویترین"
        action={
          storefrontOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => setStorefrontOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {storefrontOpen ? <OnlineStorefrontSettingsPanel /> : null}
      </SettingsSectionCard>
      ) : null}

      {can("backup") ? (
      <SettingsSectionCard
        id="shop-backup"
        icon={<CloudDownloadIcon sx={{ fontSize: 18 }} />}
        title="پشتیبان‌گیری"
        hint="دانلود و بازگردانی دادهٔ همین فروشگاه"
      >
        <ShopBackupSettings />
      </SettingsSectionCard>
      ) : null}

      {can("backup") ? (
      <SettingsSectionCard
        id="shop-google-sheet"
        icon={<TableChartIcon sx={{ fontSize: 18 }} />}
        title="گوگل شیت"
        hint="ارسال دادهٔ فروشگاه به گوگل شیت خودتان"
        action={
          googleSheetOpen ? (
            <ShopGoogleSheetTablesButton />
          ) : (
            <Button size="small" variant="outlined" onClick={() => setGoogleSheetOpen(true)} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {googleSheetOpen ? <ShopGoogleSheetSettings /> : null}
      </SettingsSectionCard>
      ) : null}

      <SettingsSectionCard
        icon={<LoyaltyIcon sx={{ fontSize: 18 }} />}
        title="باشگاه مشتریان"
        hint="اعتبار و امتیاز مشتری بر اساس مبلغ خرید"
        loading={loyaltyOpen && loyaltyLoading}
        action={
          loyaltyOpen && !loyaltyLoading ? (
            <Switch
              size="small"
              checked={loyaltyCreditEnabled}
              onChange={handleToggleLoyaltyCredit}
              disabled={isUpdating}
              sx={switchSx}
            />
          ) : loyaltyOpen ? undefined : (
            <Button size="small" variant="outlined" onClick={() => void openLoyaltyClub()} sx={viewBtnSx}>
              مشاهده
            </Button>
          )
        }
      >
        {loyaltyOpen && !loyaltyLoading ? (
          <>
            <LoyaltyCreditTiersSettings disabled={!loyaltyCreditEnabled} />
            <Box
              sx={{
                mt: 1.5,
                pt: 1.5,
                borderTop: "1px dashed var(--admin-border)",
                display: "flex",
                alignItems: "center",
                gap: 1,
                flexWrap: "wrap",
              }}
            >
              <Box sx={{ flex: 1, minWidth: 180 }}>
                <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "var(--admin-text)" }}>
                  مهلت انقضای اعتبار
                </Typography>
                <Typography sx={{ fontSize: "11.5px", color: "var(--admin-text-muted)", mt: 0.25 }}>
                  اگر مشتری در این مدت خرید نکند، اعتبارش صفر می‌شود (۷ روز قبل پیامک یادآوری می‌گیرد). با هر خرید جدید، مهلت از نو شروع می‌شود.
                </Typography>
              </Box>
              <TextField
                size="small"
                value={creditExpiryDays ? String(creditExpiryDays) : ""}
                onChange={(e) => {
                  const digits = e.target.value
                    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
                    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
                    .replace(/\D/g, "")
                    .slice(0, 3);
                  setCreditExpiryDays(digits ? Number(digits) : 0);
                }}
                disabled={!loyaltyCreditEnabled || isSavingExpiry}
                inputProps={{ inputMode: "numeric", "aria-label": "مهلت انقضای اعتبار (روز)" }}
                sx={fieldSx}
              />
              <Typography sx={{ fontSize: "12px", color: "var(--admin-text-muted)" }}>روز</Typography>
              <Button
                size="small"
                variant="contained"
                disabled={!loyaltyCreditEnabled || isSavingExpiry}
                onClick={() => void handleSaveExpiryDays()}
                sx={saveBtnSx}
              >
                {isSavingExpiry ? "…" : "ذخیره"}
              </Button>
            </Box>
          </>
        ) : null}
      </SettingsSectionCard>

      <ToastContainer
        autoClose={3000}
        style={{ marginBottom: "76px", borderRadius: "15px" }}
        position="bottom-right"
      />
    </Box>
  );
}
