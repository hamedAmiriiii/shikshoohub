"use client";
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Button, Modal, Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography, Table, TableBody, TableContainer, TableHead, TableRow, Paper, IconButton, Input, Card, CardContent, Grid, Container, CircularProgress, TextField, FormControl, FormLabel, RadioGroup, FormControlLabel, Radio, Switch, Tooltip, MenuItem, Select, InputLabel } from '@mui/material';
import SafeBarcodeScanner from "@/app/coponent/SafeBarcodeScanner";
import DeleteIcon from '@mui/icons-material/Delete';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FlashlightOnIcon from '@mui/icons-material/FlashlightOn';
import FlashlightOffIcon from '@mui/icons-material/FlashlightOff';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';
import SyncIcon from '@mui/icons-material/Sync';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningIcon from '@mui/icons-material/Warning';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import TodayIcon from '@mui/icons-material/Today';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import AddIcon from '@mui/icons-material/Add';
import PhoneIcon from '@mui/icons-material/Phone';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import PrintIcon from '@mui/icons-material/Print';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

const SUPPORT_PHONE = "09399166196";
const BALE_PROFILE_URL = "https://ble.ir/AmiriWebino";
const RUBIKA_PROFILE_URL = "https://rubika.ir/WebinoPlus";
/** تایم‌اوت درخواست‌های سبک (ثبت خرید و …) */
const NETWORK_TIMEOUT_MS = 8000;
/** لیست کامل محصولات فروشگاه‌های بزرگ ممکن است خیلی طول بکشد */
const PRODUCTS_FETCH_TIMEOUT_MS = 90000;
const NETWORK_TIMEOUT_ERROR = "NETWORK_TIMEOUT";
const SLOW_NETWORK_TOAST_ID = "slow-network-offline";
const SLOW_CATALOG_TOAST_ID = "slow-catalog-load";
import { styled } from '@mui/material/styles';
import TableCell, { tableCellClasses } from '@mui/material/TableCell';
import { apiRequestError } from '@/app/lib/apiRequestError/client';
import { toast, ToastContainer } from 'react-toastify';
import { notifySmsQuotaIfExhausted } from "@/app/lib/notifySmsQuota";
import { useSearchParams, useRouter } from "next/navigation";
import { downloadShopBackup, isBackupReminderDue } from "@/app/lib/shopBackup";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import 'react-toastify/dist/ReactToastify.css';
import PhoneNumberInput from '@/app/coponent/PhoneNumberInput/PhoneNumberInput';
import tokenCode from '@/app/coponent/tokenCode';
import { FetchWithJwtClient } from '@/app/coponent/fetchWithJwtClient';
import {
  readTodayDashboardCache,
  fetchAndCacheTodayDashboard,
  getLocalDateKey,
  type TodayDashboardSnapshot,
} from '@/app/lib/shopTodayDashboard';
import {
  readSalesByDayCache,
  fetchAndCacheSalesByDay,
  type SalesByDaySnapshot,
} from '@/app/lib/shopSalesByDay';
import SalesByDayChart from '@/app/coponent/SalesByDayChart';
import { readProductsCountFromCache, readProductsFromCache, isCatalogItemOutOfStock } from '@/app/lib/productsCache';
import { catalogItemKey, isProducedGoodItem, isRawMaterialItem } from '@/app/lib/catalogItems';
import { getApiErrorMessage, isNonRetryableClientError } from '@/app/lib/apiErrorMessage';
import { isIranMobile, normalizeIranMobile } from '@/app/lib/purchaseReturns';
import {
  OUTBOX_CHANGED_EVENT,
  attachClientIdToPayload,
  enqueueOutboxItem,
  listPendingOutboxItems,
  outboxItemToLegacyPending,
  readProductsCacheAsync,
  saveProductsCache,
  savePosSettingsCache,
  syncAllPendingPurchases,
  upsertCustomerCreditCache,
  findCustomerCreditInCache,
  deductCartQuantitiesFromProducts,
  applyOutboxStockHolds,
  isInventoryErrorResponse,
  isForcedOfflineStored,
  setForcedOfflineMode,
  subscribeForcedOffline,
} from '@/app/lib/offline';
import {
  readAdminPosSettings,
  ADMIN_POS_SETTINGS_CHANGED_EVENT,
} from '@/app/lib/adminPosSettings';
import { applyProfitToCartLines, parseProfitPercent, salePriceWithProfit } from '@/app/lib/cartProfit';
import { formatAmountInput, parseAmountInput as parseMoneyAmount } from '@/app/lib/amountInput';
import {
  MAX_SALE_DISCOUNT_PERCENT_DEFAULT,
  MAX_SALE_DISCOUNT_PERCENT_KEY,
  cacheMaxSaleDiscountPercent,
  formatDiscountPercentLabel,
  maxSaleDiscountAmount,
  normalizeDiscountPercentInput,
  parseMaxSaleDiscountPercent,
  readCachedMaxSaleDiscountPercent,
  saleDiscountLimitMessage,
} from '@/app/lib/saleDiscount';
import type { PaymentType } from '@/app/lib/paymentTypes';
import SaleProductListPanel from '@/app/admin/SaleProductListPanel';
import AdminTypedSaleListView from '@/app/admin/AdminTypedSaleListView';
import AdminMenuModeView from '@/app/admin/AdminMenuModeView';
import AddToCartQuantityDialog from '@/app/admin/AddToCartQuantityDialog';
import AdminClassicPosView from '@/app/admin/AdminClassicPosView';
import SaleChequePicker from '@/app/admin/SaleChequePicker';
import type { AdminMenuModeCartPanelProps } from '@/app/admin/AdminMenuModeCartPanel';
import { ADMIN_SIDEBAR_WIDTH } from '@/app/admin/AdminHamburgerSidebar';
import CartQuantityControl from '@/app/admin/CartQuantityControl';
import MultiCartToolbar, { MAX_MULTI_CARTS } from '@/app/admin/MultiCartToolbar';
import PosSegmentButtons from '@/app/admin/PosSegmentButtons';
import { getPriceUnitLabel, getDefaultCartQuantity, getQuantityIncrement, normalizeQuantityValue, isMeasuredProduct } from '@/app/lib/productUnits';
import { cardReaderErrorMessage, chargeCardReader, readCardReaderSettings } from '@/app/lib/cardReader';
import {
  createEmptyCartSlot,
  readPersistedMultiCart,
  writePersistedMultiCart,
  type CartDiningMode,
  type CartSlotSnapshot,
} from '@/app/admin/multiCartState';
import { publishAdminSaleCartSnapshot } from '@/app/admin/onboarding/adminSaleCartCheck';
import { readShopFeatures } from '@/app/lib/shopFeatures';
import { allocateLoyaltyCreditByThousands } from '@/app/lib/loyaltyCreditAllocate';
import CategoryIcon from '@mui/icons-material/Category';
import {
  type SaleReceiptData,
  saveSaleReceiptPrintData,
  readSaleReceiptPrintSettings,
  silentPrintSaleReceiptOrFail,
} from '@/app/lib/saleReceiptPrint';
import { getShopNameFromUser } from '@/app/lib/purchaseReceiptPrint';
import { dailyTicketFromRecord, formatDailyTicketNumber } from '@/app/lib/dailyTicketNumber';
import {
  consumeProformaCartLoad,
  printProformaReceipt,
  proformaItemsToCart,
  proformaToSaleReceipt,
  type ProformaCartLoad,
} from '@/app/lib/proformaCart';
import {
  adminFieldSx,
  adminCartTableContainerSx,
  adminCartTableHeadCellSx,
  adminCartTableRowSx,
} from '@/app/admin/theme/adminTheme';
import dynamic from "next/dynamic";
import {
  buildAvailableChequesForSaleUrl,
  extractChequeList,
  filterChequesForSale,
  formatChequeOptionLabel,
  parseAmount,
  todayJalaliDateObject,
  type Cheque,
} from '@/app/lib/cheques';
import { gregorianApiDateFromDateObject } from '@/app/lib/shopAccess';
import DatePicker from 'react-multi-date-picker';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import {
  CHEQUE_DATE_PICKER_Z,
  chequeDatePickerBoxSx,
} from '@/app/admin/cheques/ChequeFormSheet';
import {
  buildPurchaseEditPayload,
  consumeStashedPurchaseForEdit,
} from '@/app/lib/purchaseEdit';

const ChequeFormSheet = dynamic(() => import('@/app/admin/cheques/ChequeFormSheet'), {
  ssr: false,
});





const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: "600",
    [theme.breakpoints.down('md')]: {
      fontSize: "12px",
      padding: "8px 12px",
    },
    [theme.breakpoints.up('md')]: {
      fontSize: "16px",
      padding: "16px 24px",
    },
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    [theme.breakpoints.down('md')]: {
      fontSize: 12,
      padding: "8px 12px",
    },
    [theme.breakpoints.up('md')]: {
      fontSize: 16,
      padding: "16px 24px",
    },
  },
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  '&:nth-of-type(odd)': {
    backgroundColor: theme.palette.action.hover,
  },
  '&:last-child td, &:last-child th': {
    border: 0,
  },
}));

function moneyField(n: number): string {
  return formatAmountInput(String(Math.max(0, Math.floor(n || 0))));
}

export default function ShoppingPage() {
  const router = useRouter();
  const [openModal, setOpenModal] = useState(false);
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [cartCount, setCartCount] = useState(1);
  const [activeCartIndex, setActiveCartIndex] = useState(0);
  const cartSlotsRef = useRef<CartSlotSnapshot[]>([createEmptyCartSlot()]);
  const cartHydratedRef = useRef(false);
  const cartPersistReadyRef = useRef(false);
  const suppressCartPersistRef = useRef(false);
  const pendingProformaIdRef = useRef<number | null>(null);
  const proformaCartEnrichedRef = useRef(false);
  const [proformaSavedOpen, setProformaSavedOpen] = useState(false);
  const [proformaPrintReceipt, setProformaPrintReceipt] = useState<SaleReceiptData | null>(null);
  const [proformaPrintLabel, setProformaPrintLabel] = useState("");

  useEffect(() => {
    publishAdminSaleCartSnapshot(cart);
    if (!Array.isArray(cart) || cart.length === 0) {
      pendingProformaIdRef.current = null;
    }
  }, [cart]);
  const [scannedCode, setScannedCode] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [items, setItems] = useState([]); // New state for items from API
  const [phone, setPhone] = useState('');
  const [credit, setCredit] = useState(0);
  const [discounttype, setDiscounttype] = useState(0);
  const [discountDisplay, setDiscountDisplay] = useState('');
  const [discountPercentDisplay, setDiscountPercentDisplay] = useState('');
  const [profitPercentDisplay, setProfitPercentDisplay] = useState('');
  const profitPercentRef = useRef(0);
  const cartProfitEnabledRef = useRef(false);
  const prevCartProfitEnabledRef = useRef<boolean | null>(null);
  const [discountError, setDiscountError] = useState('');
  const [isDiscountFocused, setIsDiscountFocused] = useState(false);
  const [isDiscountPercentFocused, setIsDiscountPercentFocused] = useState(false);
  const [maxSaleDiscountPercent, setMaxSaleDiscountPercent] = useState(MAX_SALE_DISCOUNT_PERCENT_DEFAULT);
  const [useCreditAmount, setUseCreditAmount] = useState(0);
  const [skipCreditEarn, setSkipCreditEarn] = useState(false);
  const [loyaltyCreditEnabled, setLoyaltyCreditEnabled] = useState(true);
  const [customerClubEnabled, setCustomerClubEnabled] = useState(
    () => readShopFeatures().customer_club_enabled,
  );
  const [backPrice, setBackPrice] = useState(0);
  const [checkingCredit, setCheckingCredit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cardReaderWait, setCardReaderWait] = useState<{ amount: number; message: string } | null>(null);
  const cardReaderAbortRef = useRef<AbortController | null>(null);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  const [forcedOffline, setForcedOffline] = useState(() =>
    typeof window !== "undefined" ? isForcedOfflineStored() : false,
  );
  const [isCheckingNetworkSpeed, setIsCheckingNetworkSpeed] = useState(false);
  const [networkWarningOpen, setNetworkWarningOpen] = useState(false);
  const [networkWarningMessage, setNetworkWarningMessage] = useState("");
  const [pendingPurchases, setPendingPurchases] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [paymentType, setPaymentType] = useState<PaymentType>('cash');
  const [installmentCount, setInstallmentCount] = useState<number>(2); // تعداد اقساط (حداقل 2)
  const [installmentCalculation, setInstallmentCalculation] = useState<any>(null); // اطلاعات محاسبه شده اقساط
  const [calculatingInstallments, setCalculatingInstallments] = useState(false); // وضعیت در حال محاسبه
  const [installmentCreditError, setInstallmentCreditError] = useState<string>(''); // خطای اعتبار ناکافی
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [askCustomerName, setAskCustomerName] = useState(false);
  const [cartDiningModeEnabled, setCartDiningModeEnabled] = useState(false);
  const [cartOrderNoteEnabled, setCartOrderNoteEnabled] = useState(false);
  const [diningMode, setDiningMode] = useState<CartDiningMode>('hall');
  const [orderNote, setOrderNote] = useState('');
  const [todayDashboard, setTodayDashboard] = useState<TodayDashboardSnapshot | null>(null);
  const [salesByDay, setSalesByDay] = useState<SalesByDaySnapshot | null>(null);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);
  const [productsCount, setProductsCount] = useState(0);
  const [showProductListOnMainPage, setShowProductListOnMainPage] = useState(false);
  const [typedSaleListMode, setTypedSaleListMode] = useState(false);
  const [menuMode, setMenuMode] = useState(false);
  const [classicPosMode, setClassicPosMode] = useState(false);
  const [installmentPaymentEnabled, setInstallmentPaymentEnabled] = useState(true);
  const [debtPaymentEnabled, setDebtPaymentEnabled] = useState(false);
  const [chequePaymentEnabled, setChequePaymentEnabled] = useState(false);
  const [proformaEnabled, setProformaEnabled] = useState(false);
  const [savingProforma, setSavingProforma] = useState(false);
  const [selectedChequeIds, setSelectedChequeIds] = useState<number[]>([]);
  const [availableCheques, setAvailableCheques] = useState<Cheque[]>([]);
  const [loadingAvailableCheques, setLoadingAvailableCheques] = useState(false);
  const [chequeCreateOpen, setChequeCreateOpen] = useState(false);
  const [kgSalesEnabled, setKgSalesEnabled] = useState(false);
  const [salePriceEditEnabled, setSalePriceEditEnabled] = useState(false);
  const [manualCartQuantityEnabled, setManualCartQuantityEnabled] = useState(false);
  const [quantityPromptOnAddEnabled, setQuantityPromptOnAddEnabled] = useState(false);
  const [quantityPrompt, setQuantityPrompt] = useState<{
    product: any;
    max: number;
    inCart: number;
    price: number;
  } | null>(null);
  const [quantityPromptOpen, setQuantityPromptOpen] = useState(false);
  const [cartProfitEnabled, setCartProfitEnabled] = useState(false);
  const [saleDateEditEnabled, setSaleDateEditEnabled] = useState(false);
  const [saleDate, setSaleDate] = useState<DateObject>(() => todayJalaliDateObject());
  const [saleSuccessOpen, setSaleSuccessOpen] = useState(false);
  const [backupRequiredOpen, setBackupRequiredOpen] = useState(false);
  const [backupDownloading, setBackupDownloading] = useState(false);
  const [lastSaleReceipt, setLastSaleReceipt] = useState<SaleReceiptData | null>(null);
  const [skipPrintPreview, setSkipPrintPreview] = useState(false);
  const [isRegisteringUser, setIsRegisteringUser] = useState(false);
  const lastSyncTimeRef = useRef<number>(0);
  const installmentCalcRequestIdRef = useRef(0);
  const installmentCalculationRef = useRef<any>(null);
  const creditCheckRequestIdRef = useRef(0);
  const cartPersistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualCodeInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const [editingPurchaseId, setEditingPurchaseId] = useState<number | null>(null);
  const [editStockBonus, setEditStockBonus] = useState<Record<string, number>>({});
  const [editHasReturns, setEditHasReturns] = useState(false);
  const [editReuseCredit, setEditReuseCredit] = useState(false);
  /** مبلغ قابل‌پرداخت فاکتور قبلی هنگام شروع ویرایش (سبد − تخفیف − اعتبار) */
  const [editOriginalPayable, setEditOriginalPayable] = useState<number | null>(null);
  const editLoadedRef = useRef<string | null>(null);

  type SettlementMode = "split" | "card_all" | "cash_all";
  const [settlementMode, setSettlementMode] = useState<SettlementMode>("card_all");
  const [cardAmountInput, setCardAmountInput] = useState("");
  const [cashAmountInput, setCashAmountInput] = useState("");
  const [paymentSplitError, setPaymentSplitError] = useState("");
  const effectiveOnline = isOnline && !forcedOffline;

  const withTimeout = useCallback(
    async <T,>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) =>
          setTimeout(() => reject(new Error(NETWORK_TIMEOUT_ERROR)), timeoutMs),
        ),
      ]);
    },
    [],
  );

  const parseAmountInput = useCallback((value: string): number => {
    const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
    const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
    const normalized = value
      .replace(/[۰-۹]/g, (c) => String(persianDigits.indexOf(c)))
      .replace(/[٠-٩]/g, (c) => String(arabicDigits.indexOf(c)))
      .replace(/,/g, "")
      .replace(/\D/g, "");
    if (normalized === "") return 0;
    const n = parseInt(normalized, 10);
    return Number.isNaN(n) ? 0 : n;
  }, []);

  const payableNow = useMemo(() => {
    if (paymentType === "debt" || paymentType === "cheque" || paymentType === "mixed") return 0;
    if (paymentType === "installment") {
      const calc = installmentCalculation;
      const first = calc?.installment_details?.[0];
      if (first?.payment_type === "cash" && first?.base_payment != null) {
        return Math.floor(Number(first.base_payment));
      }
      return 0;
    }
    return Math.max(0, total - useCreditAmount - discounttype - backPrice);
  }, [paymentType, total, useCreditAmount, discounttype, backPrice, installmentCalculation]);

  const salePayableAmount = useMemo(
    () => Math.max(0, total - useCreditAmount - discounttype - backPrice),
    [total, useCreditAmount, discounttype, backPrice],
  );

  const editPayableDelta = useMemo(() => {
    if (editingPurchaseId == null || editOriginalPayable == null) return null;
    return salePayableAmount - editOriginalPayable;
  }, [editingPurchaseId, editOriginalPayable, salePayableAmount]);

  const matchingCheques = useMemo(
    () => filterChequesForSale(availableCheques, salePayableAmount, phone),
    [availableCheques, salePayableAmount, phone],
  );

  const selectedChequeId = selectedChequeIds[0] ?? null;
  const selectedCheques = useMemo(
    () =>
      selectedChequeIds
        .map((id) => availableCheques.find((cheque) => cheque.id === id) ?? matchingCheques.find((cheque) => cheque.id === id))
        .filter((cheque): cheque is NonNullable<typeof cheque> => !!cheque),
    [availableCheques, matchingCheques, selectedChequeIds],
  );
  const selectedCheque = selectedCheques[0] ?? null;
  const selectedChequeAmount = selectedCheques.reduce((sum, cheque) => sum + parseAmount(cheque.amount), 0);
  const mixedChequeAmount = paymentType === "mixed" ? selectedChequeAmount : 0;
  const mixedDebtResidual = useMemo(() => {
    if (paymentType !== "mixed") return 0;
    const cash = parseAmountInput(cashAmountInput);
    const card = parseAmountInput(cardAmountInput);
    return Math.max(0, salePayableAmount - cash - card - mixedChequeAmount);
  }, [
    paymentType,
    salePayableAmount,
    cashAmountInput,
    cardAmountInput,
    mixedChequeAmount,
    parseAmountInput,
  ]);
  const mixedPaymentInvalid = useMemo(() => {
    if (paymentType !== "mixed") return false;
    if (salePayableAmount <= 0) return false;
    const cash = parseAmountInput(cashAmountInput);
    const card = parseAmountInput(cardAmountInput);
    const chequeAmt = mixedChequeAmount;
    return (
      cash + card + chequeAmt > salePayableAmount ||
      (mixedDebtResidual > 0 && (!phone || phone.trim() === "")) ||
      (cash <= 0 && card <= 0 && chequeAmt <= 0 && mixedDebtResidual <= 0) ||
      (chequePaymentEnabled && !!selectedChequeId && (loadingAvailableCheques || !selectedCheque))
    );
  }, [
    paymentType,
    cashAmountInput,
    cardAmountInput,
    mixedChequeAmount,
    salePayableAmount,
    mixedDebtResidual,
    phone,
    chequePaymentEnabled,
    selectedChequeId,
    loadingAvailableCheques,
    selectedCheque,
    parseAmountInput,
  ]);
  const chequeRemainder =
    paymentType === "cheque" && selectedCheque
      ? Math.max(0, salePayableAmount - selectedChequeAmount)
      : 0;
  const settlementTarget = paymentType === "cheque" ? chequeRemainder : payableNow;

  const sanitizeAmountInput = useCallback(
    (value: string) => value.replace(/[^\d۰-۹٠-٩,]/g, ""),
    [],
  );

  const handleCardAmountChange = useCallback(
    (value: string) => {
      const sanitized = sanitizeAmountInput(value);
      setPaymentSplitError("");
      if (paymentType === "mixed") {
        if (sanitized === "") {
          setCardAmountInput("");
          return;
        }
        setCardAmountInput(moneyField(parseAmountInput(sanitized)));
        return;
      }
      if (sanitized === "") {
        setCardAmountInput("");
        setCashAmountInput(moneyField(settlementTarget));
        return;
      }
      const card = Math.min(parseAmountInput(sanitized), settlementTarget);
      setCardAmountInput(moneyField(card));
      setCashAmountInput(moneyField(Math.max(0, settlementTarget - card)));
    },
    [sanitizeAmountInput, parseAmountInput, settlementTarget, paymentType],
  );

  const handleCashAmountChange = useCallback(
    (value: string) => {
      const sanitized = sanitizeAmountInput(value);
      setPaymentSplitError("");
      if (paymentType === "mixed") {
        if (sanitized === "") {
          setCashAmountInput("");
          return;
        }
        setCashAmountInput(moneyField(parseAmountInput(sanitized)));
        return;
      }
      if (sanitized === "") {
        setCashAmountInput("");
        setCardAmountInput(moneyField(settlementTarget));
        return;
      }
      const cash = Math.min(parseAmountInput(sanitized), settlementTarget);
      setCashAmountInput(moneyField(cash));
      setCardAmountInput(moneyField(Math.max(0, settlementTarget - cash)));
    },
    [sanitizeAmountInput, parseAmountInput, settlementTarget, paymentType],
  );

  const resetPaymentSettlement = useCallback(() => {
    setSettlementMode("card_all");
    setCardAmountInput("");
    setCashAmountInput("");
    setPaymentSplitError("");
  }, []);

  const captureCurrentSlot = useCallback((): CartSlotSnapshot => ({
    cart: Array.isArray(cart) ? [...cart] : [],
    total,
    phone,
    customerName,
    diningMode,
    orderNote,
    credit,
    useCreditAmount,
    skipCreditEarn,
    discounttype,
    discountDisplay,
    profitPercentDisplay,
    discountError,
    backPrice,
    paymentType,
    installmentCount,
    installmentCalculation,
    installmentCreditError,
    settlementMode,
    cardAmountInput,
    cashAmountInput,
    paymentSplitError,
    selectedChequeId,
    selectedChequeIds,
  }), [
    cart,
    total,
    phone,
    customerName,
    diningMode,
    orderNote,
    credit,
    useCreditAmount,
    skipCreditEarn,
    discounttype,
    discountDisplay,
    profitPercentDisplay,
    discountError,
    backPrice,
    paymentType,
    installmentCount,
    installmentCalculation,
    installmentCreditError,
    settlementMode,
    cardAmountInput,
    cashAmountInput,
    paymentSplitError,
    selectedChequeId,
    selectedChequeIds,
  ]);

  const applyCartSlot = useCallback((slot: CartSlotSnapshot) => {
    setCart(slot.cart ?? []);
    setTotal(slot.total ?? 0);
    setPhone(slot.phone ?? "");
    setCustomerName(slot.customerName ?? "");
    setDiningMode(slot.diningMode === "takeaway" ? "takeaway" : "hall");
    setOrderNote(slot.orderNote ?? "");
    setCredit(slot.credit ?? 0);
    setUseCreditAmount(slot.useCreditAmount ?? 0);
    setSkipCreditEarn(Boolean(slot.skipCreditEarn));
    setDiscounttype(slot.discounttype ?? 0);
    setDiscountDisplay(slot.discountDisplay ?? "");
    {
      const profit = slot.profitPercentDisplay ?? "";
      setProfitPercentDisplay(profit);
      profitPercentRef.current = parseProfitPercent(profit);
    }
    {
      const amt = slot.discounttype ?? 0;
      const tot = slot.total ?? 0;
      setDiscountPercentDisplay(
        amt > 0 && tot > 0 ? String(Math.round((amt / tot) * 10000) / 100) : "",
      );
    }
    setDiscountError(slot.discountError ?? "");
    setBackPrice(slot.backPrice ?? 0);
    setPaymentType(slot.paymentType ?? "cash");
    setInstallmentCount(slot.installmentCount ?? 2);
    setInstallmentCalculation(slot.installmentCalculation ?? null);
    installmentCalculationRef.current = slot.installmentCalculation ?? null;
    setInstallmentCreditError(slot.installmentCreditError ?? "");
    setSettlementMode(slot.settlementMode ?? "card_all");
    setCardAmountInput(formatAmountInput(slot.cardAmountInput ?? ""));
    setCashAmountInput(formatAmountInput(slot.cashAmountInput ?? ""));
    setPaymentSplitError(slot.paymentSplitError ?? "");
    setSelectedChequeIds(
      slot.selectedChequeIds?.length
        ? slot.selectedChequeIds
        : slot.selectedChequeId
          ? [slot.selectedChequeId]
          : [],
    );
    setIsDiscountFocused(false);
  }, []);

  useEffect(() => {
    if (cartHydratedRef.current) return;

    if (searchParams.get("editPurchase")?.trim()) {
      suppressCartPersistRef.current = true;
      cartHydratedRef.current = true;
      return;
    }

    const payload = consumeProformaCartLoad();
    if (payload) {
      const cartItems = proformaItemsToCart(payload.items);
      if (cartItems.length) {
        const nextTotal = cartItems.reduce(
          (sum, item) => sum + Number(item.sale_price) * Number(item.quantity),
          0,
        );
        const discount = Math.max(0, Number(payload.discount_amount) || 0);
        const slot: CartSlotSnapshot = {
          ...createEmptyCartSlot(),
          cart: cartItems,
          total: nextTotal,
          phone: payload.phone || "",
          customerName: payload.customer_name || "",
          discounttype: discount,
          discountDisplay: discount > 0 ? formatAmountInput(String(Math.round(discount))) : "",
        };
        cartSlotsRef.current = [slot];
        setCartCount(1);
        setActiveCartIndex(0);
        applyCartSlot(slot);
        pendingProformaIdRef.current = payload.id;
        proformaCartEnrichedRef.current = false;
        toast.info("اقلام پیش‌فاکتور در سبد است. پرداخت و ثبت فروش را از همین‌جا انجام دهید");
        cartHydratedRef.current = true;
        return;
      }
    }

    const saved = readPersistedMultiCart();
    if (saved?.slots?.length) {
      cartSlotsRef.current = saved.slots;
      setCartCount(saved.slots.length);
      setActiveCartIndex(saved.activeIndex);
      applyCartSlot(saved.slots[saved.activeIndex] ?? createEmptyCartSlot());
      pendingProformaIdRef.current = saved.pendingProformaId ?? null;
      if (saved.pendingProformaId != null) {
        proformaCartEnrichedRef.current = false;
      }
    }
    cartHydratedRef.current = true;
    // فقط یک‌بار هنگام ورود به صفحه فروش
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyCartSlot]);

  useEffect(() => {
    if (!cartHydratedRef.current) return;
    // یک دور بعد از hydrate رد شو تا setState بازیابی روی storage خالی نوشته نشود
    if (!cartPersistReadyRef.current) {
      cartPersistReadyRef.current = true;
      return;
    }
    if (suppressCartPersistRef.current) return;
    if (editingPurchaseId) return;
    if (searchParams.get("editPurchase")?.trim()) return;

    // debounce تا با هر رقم شماره تماس localStorage قفل نشود
    if (cartPersistTimerRef.current) clearTimeout(cartPersistTimerRef.current);
    cartPersistTimerRef.current = setTimeout(() => {
      cartPersistTimerRef.current = null;
      const slots = [...cartSlotsRef.current];
      slots[activeCartIndex] = captureCurrentSlot();
      cartSlotsRef.current = slots;
      writePersistedMultiCart({
        slots,
        activeIndex: activeCartIndex,
        pendingProformaId: pendingProformaIdRef.current,
      });
    }, 250);

    return () => {
      if (cartPersistTimerRef.current) {
        clearTimeout(cartPersistTimerRef.current);
        cartPersistTimerRef.current = null;
      }
    };
  }, [
    captureCurrentSlot,
    activeCartIndex,
    cartCount,
    editingPurchaseId,
    searchParams,
  ]);

  // بعد از خروج از ویرایش فاکتور، سبدهای ذخیره‌شده POS را برگردان
  useEffect(() => {
    if (searchParams.get("editPurchase")?.trim()) {
      suppressCartPersistRef.current = true;
      return;
    }
    if (!suppressCartPersistRef.current || !cartHydratedRef.current) return;
    if (editingPurchaseId) return;

    const saved = readPersistedMultiCart();
    if (saved?.slots?.length) {
      cartSlotsRef.current = saved.slots;
      setCartCount(saved.slots.length);
      setActiveCartIndex(saved.activeIndex);
      applyCartSlot(saved.slots[saved.activeIndex] ?? createEmptyCartSlot());
      pendingProformaIdRef.current = saved.pendingProformaId ?? null;
    }
    suppressCartPersistRef.current = false;
  }, [searchParams, editingPurchaseId, applyCartSlot]);

  useEffect(() => {
    if (proformaCartEnrichedRef.current || pendingProformaIdRef.current == null) return;
    if (!Array.isArray(items) || items.length === 0) return;
    proformaCartEnrichedRef.current = true;
    setCart((prevCart: any[]) =>
      prevCart.map((item) => {
        const match = items.find((product: any) => catalogItemKey(product) === catalogItemKey(item));
        if (!match) return item;
        return {
          ...match,
          ...item,
          name: item.name || match.name,
          quantity: item.quantity,
          sale_price: item.sale_price,
          default_sale_price: parseMoneyAmount(match.sale_price),
          purchase_price: match.purchase_price ?? item.purchase_price,
          unit_type: match.unit_type || item.unit_type || "piece",
        };
      }),
    );
  }, [items]);

  const switchCart = useCallback(
    (index: number) => {
      if (index === activeCartIndex) return;
      if (index < 0 || index >= cartSlotsRef.current.length) return;
      const slots = [...cartSlotsRef.current];
      slots[activeCartIndex] = captureCurrentSlot();
      cartSlotsRef.current = slots;
      setActiveCartIndex(index);
      applyCartSlot(slots[index] ?? createEmptyCartSlot());
    },
    [activeCartIndex, captureCurrentSlot, applyCartSlot],
  );

  const addCartSlot = useCallback(() => {
    if (editingPurchaseId) {
      toast.info("در حال ویرایش فاکتور هستید؛ سبد جدید نسازید");
      return;
    }
    if (cartSlotsRef.current.length >= MAX_MULTI_CARTS) {
      toast.info("حداکثر ۴ سبد می‌توانید داشته باشید");
      return;
    }
    const slots = [...cartSlotsRef.current];
    slots[activeCartIndex] = captureCurrentSlot();
    slots.push(createEmptyCartSlot());
    cartSlotsRef.current = slots;
    setCartCount(slots.length);
    setActiveCartIndex(slots.length - 1);
    applyCartSlot(createEmptyCartSlot());
  }, [activeCartIndex, captureCurrentSlot, applyCartSlot, editingPurchaseId]);

  const clearOrRemoveActiveCart = useCallback(
    (options?: { clearScanned?: boolean }) => {
      const slots = [...cartSlotsRef.current];
      if (slots.length <= 1) {
        const empty = createEmptyCartSlot();
        cartSlotsRef.current = [empty];
        setCartCount(1);
        setActiveCartIndex(0);
        applyCartSlot(empty);
        setSaleDate(todayJalaliDateObject());
        setBackPrice(0);
        if (options?.clearScanned) setScannedCode("");
        return;
      }
      slots.splice(activeCartIndex, 1);
      const nextIndex = Math.min(activeCartIndex, slots.length - 1);
      cartSlotsRef.current = slots;
      setCartCount(slots.length);
      setActiveCartIndex(nextIndex);
      applyCartSlot(slots[nextIndex] ?? createEmptyCartSlot());
      setSaleDate(todayJalaliDateObject());
      if (options?.clearScanned) setScannedCode("");
    },
    [activeCartIndex, applyCartSlot],
  );

  const paymentFieldsValid = useMemo(() => {
    if (settlementTarget <= 0) return true;
    if (settlementMode === "card_all" || settlementMode === "cash_all") return true;
    const card = parseAmountInput(cardAmountInput);
    const cash = parseAmountInput(cashAmountInput);
    return card + cash === settlementTarget;
  }, [settlementTarget, settlementMode, cardAmountInput, cashAmountInput, parseAmountInput]);

  useEffect(() => {
    if (paymentType === "mixed") {
      return;
    }
    if (settlementTarget <= 0) {
      setCardAmountInput(paymentType === "cheque" ? moneyField(0) : "");
      setCashAmountInput(paymentType === "cheque" ? moneyField(0) : "");
      setPaymentSplitError("");
      return;
    }
    if (settlementMode === "card_all") {
      setCardAmountInput(moneyField(settlementTarget));
      setCashAmountInput(moneyField(0));
      setPaymentSplitError("");
    } else if (settlementMode === "cash_all") {
      setCardAmountInput(moneyField(0));
      setCashAmountInput(moneyField(settlementTarget));
      setPaymentSplitError("");
    } else if (settlementMode === "split") {
      const existingCard = parseAmountInput(cardAmountInput);
      if (!cardAmountInput || cardAmountInput === "") {
        setCardAmountInput(moneyField(settlementTarget));
        setCashAmountInput(moneyField(0));
      } else {
        const card = Math.min(existingCard, settlementTarget);
        setCardAmountInput(moneyField(card));
        setCashAmountInput(moneyField(Math.max(0, settlementTarget - card)));
      }
    }
  }, [settlementTarget, settlementMode, cardAmountInput, parseAmountInput, paymentType]);

  const appendPaymentSettlement = useCallback(
    (loadData: Record<string, unknown>): string | null => {
      if (payableNow <= 0) return null;

      if (settlementMode === "card_all") {
        loadData.payment_settlement = "card";
        return null;
      }
      if (settlementMode === "cash_all") {
        loadData.payment_settlement = "cash";
        return null;
      }

      const card = parseAmountInput(cardAmountInput);
      const cash = parseAmountInput(cashAmountInput);
      if (card + cash !== payableNow) {
        const fmt = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
        return `جمع کارت (${fmt(card)}) و نقد (${fmt(cash)}) باید برابر ${fmt(payableNow)} تومان باشد`;
      }
      loadData.card_amount = card;
      loadData.cash_amount = cash;
      return null;
    },
    [payableNow, settlementMode, cardAmountInput, cashAmountInput, parseAmountInput],
  );

  const posFieldSx = {
    ...adminFieldSx,
    "& .MuiInputBase-input": {
      color: "var(--admin-text)",
      fontSize: { xs: "13px", md: "14px" },
      padding: { xs: "10px 12px", md: "12px 14px" },
      textAlign: "right",
      direction: "ltr",
    },
    "& .MuiFormHelperText-root": { color: "var(--admin-error)", fontSize: { xs: "11px", md: "12px" } },
  } as const;
  
  // Online/Offline detection + همگام با سوییچ آفلاین هدر
  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
    };

    updateOnlineStatus();
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    const unsubscribeForced = subscribeForcedOffline(setForcedOffline);

    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
      unsubscribeForced();
    };
  }, []);

  
  const stripAdminReturnQueryParams = useCallback(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(searchParams.toString());
    if (!params.has("price") && !params.has("phone")) return;
    params.delete("price");
    // phone فقط برای پر کردن اولیه سبد است؛ بعد از اعمال از URL حذف می‌شود تا رفرش دوباره مبلغ برگشتی نسازد
    params.delete("phone");
    const qs = params.toString();
    router.replace(qs ? `/admin?${qs}` : "/admin", { scroll: false });
  }, [router, searchParams]);

  useEffect(() => {
    const price = searchParams.get("price");
    if (!price) return;
    const priceNum = Number.parseInt(price, 10);
    if (Number.isFinite(priceNum) && priceNum > 0) {
      setBackPrice(priceNum);
    }
    // یک‌بار مصرف از URL؛ state روی سبد می‌ماند تا فروش تعویضی تمام شود
    stripAdminReturnQueryParams();
  }, [searchParams, stripAdminReturnQueryParams]);

  const refreshShopDashboard = useCallback(async () => {
    if (isRefreshingDashboard) return;
    setIsRefreshingDashboard(true);
    try {
      const [todaySnap, salesSnap] = await Promise.all([
        fetchAndCacheTodayDashboard(),
        fetchAndCacheSalesByDay(10),
      ]);
      if (todaySnap) setTodayDashboard(todaySnap);
      if (salesSnap) setSalesByDay(salesSnap);
    } finally {
      setIsRefreshingDashboard(false);
    }
  }, [isRefreshingDashboard]);

  useEffect(() => {
    const cachedToday = readTodayDashboardCache();
    const todayKey = getLocalDateKey();
    if (cachedToday?.dateKey === todayKey) {
      setTodayDashboard(cachedToday);
    }
    setSalesByDay(readSalesByDayCache());
    setProductsCount(readProductsCountFromCache());
  }, []);

  useEffect(() => {
    if (items.length > 0) {
      setProductsCount(items.length);
    }
  }, [items.length]);

  // بارگذاری صف outbox از IndexedDB
  useEffect(() => {
    const loadPending = async () => {
      try {
        const items = await listPendingOutboxItems();
        setPendingPurchases(items.map(outboxItemToLegacyPending));
      } catch (error) {
        console.error('خطا در خواندن صف outbox:', error);
      }
    };

    loadPending();
    window.addEventListener(OUTBOX_CHANGED_EVENT, loadPending);
    return () => window.removeEventListener(OUTBOX_CHANGED_EVENT, loadPending);
  }, []);

  // تابع sync برای خریدهای pending (IndexedDB outbox)
  const syncPendingPurchases = useCallback(async () => {
    if (isSyncing) return;

    const pending = await listPendingOutboxItems();
    if (pending.length === 0) return;

    const now = Date.now();
    const timeSinceLastSync = now - lastSyncTimeRef.current;
    if (timeSinceLastSync < 5000) {
      console.log('Sync خیلی زود است، صبر کنید...');
      return;
    }

    setIsSyncing(true);
    lastSyncTimeRef.current = now;

    const result = await syncAllPendingPurchases();
    const remaining = await listPendingOutboxItems();
    setPendingPurchases(remaining.map(outboxItemToLegacyPending));

    const successCount = result.successful.length + result.duplicate.length;

    if (successCount > 0 && result.failed.length === 0) {
      toast.success(`${successCount} خرید با موفقیت ثبت شد`);
    } else if (successCount > 0 && result.failed.length > 0) {
      toast.success(`${successCount} خرید با موفقیت ثبت شد`);
      toast.warn(`${result.failed.length} خرید هنوز ثبت نشده است`);
    } else if (successCount === 0 && result.failed.length > 0) {
      toast.error(`${result.failed.length} خرید ثبت نشد. لطفاً دوباره تلاش کنید`, {
        toastId: 'sync-failed',
      });
    }

    setIsSyncing(false);
  }, [isSyncing]);

  // Auto-sync خریدهای pending وقتی online می‌شود
  useEffect(() => {
    if (effectiveOnline && !isSyncing) {
      void listPendingOutboxItems().then((items) => {
        if (items.length > 0) {
          const timeSinceLastSync = Date.now() - lastSyncTimeRef.current;
          if (timeSinceLastSync > 5000) {
            syncPendingPurchases();
          }
        }
      });
    }
  }, [effectiveOnline, isSyncing, syncPendingPurchases]);

  const checkNetworkSpeed = useCallback(async () => {
    if (!navigator.onLine) {
      setNetworkWarningMessage("اتصال اینترنت در دسترس نیست. بهتر است در حالت آفلاین بمانید.");
      setNetworkWarningOpen(true);
      return;
    }

    setIsCheckingNetworkSpeed(true);
    try {
      const token = tokenCode();
      const startedAt = Date.now();
      // سنجش اتصال با درخواست سبک؛ لیست ۲۰۰۰ محصول معیار سرعت شبکه نیست
      const res = await withTimeout(
        apiRequestError("Get", {}, {}, `/api/settings/loyalty-credit`, true, true, token),
        NETWORK_TIMEOUT_MS,
      );
      const elapsed = Date.now() - startedAt;

      if (!res?.hasError) {
        setForcedOfflineMode(false);
        toast.success(`اتصال برقرار است (${elapsed}ms) — به حالت آنلاین برگشتید.`);
        // در پس‌زمینه کاتالوگ را با تایم‌اوت بلندتر تازه کن
        void (async () => {
          try {
            const catalog = await withTimeout(
              apiRequestError("Get", {}, {}, `/api/product-all`, true, true, token),
              PRODUCTS_FETCH_TIMEOUT_MS,
            );
            if (Array.isArray(catalog) && catalog.length > 0) {
              let next = catalog;
              try {
                const pending = await listPendingOutboxItems();
                next = applyOutboxStockHolds(catalog, pending);
              } catch {
                /* keep catalog */
              }
              await saveProductsCache(next);
              setItems(next);
              setProductsCount(next.length);
            }
          } catch {
            /* کاتالوگ کند بود؛ آنلاین ماندن کافی است */
          }
        })();
        return;
      }

      setNetworkWarningMessage("وضعیت اینترنت پایدار نیست. بهتر است در حالت آفلاین بمانید.");
      setNetworkWarningOpen(true);
    } catch (error) {
      setNetworkWarningMessage("وضعیت اینترنت خوب نیست. بهتر است در حالت آفلاین بمانید.");
      setNetworkWarningOpen(true);
    } finally {
      setIsCheckingNetworkSpeed(false);
    }
  }, [withTimeout]);

  useEffect(() => {
    let isActive = true;
    let hasCachedData = false;

    const applyCachedProducts = (
      list: any[],
      source: "localStorage" | "indexedDB",
    ) => {
      if (!isActive || !Array.isArray(list) || list.length === 0) return;
      setItems(list);
      setProductsCount(list.length);
      hasCachedData = true;
      console.log(`محصولات از ${source} بارگذاری شد:`, list.length, "محصول");
    };

    // دریافت از API و بروزرسانی cache (بدون پاک کردن cache قدیمی)
    const fetchProducts = async () => {
      try {
        const token = tokenCode();
        const res = await withTimeout(
          apiRequestError("Get", {}, {}, `/api/product-all`, true, true, token),
          PRODUCTS_FETCH_TIMEOUT_MS,
        );
        if (!isActive) return;
        console.log('res : ',res);
        if (res.hasError) {
          if (!navigator.onLine) return;
          if (!hasCachedData) {
            toast.error("خطا در دریافت محصولات", { toastId: "products-fetch-error" });
          } else {
            toast.warn("خطا در بروزرسانی محصولات - از cache استفاده می‌شود", {
              toastId: "products-cache-fallback",
            });
          }
          return;
        }
        
        if (Array.isArray(res) && res.length > 0) {
          let next = res;
          try {
            const pending = await listPendingOutboxItems();
            next = applyOutboxStockHolds(res, pending);
          } catch {
            /* keep res */
          }
          try {
            // کش = موجودی قابل فروش (سرور − رزرو outbox) تا بعد از رفرش دوباره نفروشند
            await saveProductsCache(next);
            console.log(' بروزرسانی شد:', next.length, 'محصول');
          } catch (error) {
            console.error('خطا در ذخیره محصولات:', error);
          }
          
          if (!isActive) return;
          setItems(next);
          setProductsCount(next.length);
          console.log('محصولات از API بروزرسانی شد');
        } else {
          console.warn('داده‌های دریافتی معتبر نیستند،  حفظ می‌شود');
        }
      } catch (error) {
        if (!isActive) return;
        console.error('خطا در دریافت محصولات:', error);
        const isTimeout =
          error instanceof Error && error.message === NETWORK_TIMEOUT_ERROR && navigator.onLine;
        if (isTimeout) {
          // کاتالوگ بزرگ ≠ قطع اینترنت؛ آفلاین اجباری نکن
          if (hasCachedData) {
            toast.warn("دریافت لیست محصولات طول کشید؛ از نسخهٔ ذخیره‌شده استفاده می‌شود.", {
              toastId: SLOW_CATALOG_TOAST_ID,
            });
          } else {
            toast.warn("دریافت لیست محصولات طول کشید. اتصال برقرار است؛ لطفاً دوباره تلاش کنید.", {
              toastId: SLOW_CATALOG_TOAST_ID,
            });
          }
          return;
        }
        if (!hasCachedData && navigator.onLine) {
          toast.error("خطا در دریافت محصولات", { toastId: "products-fetch-error" });
        } else if (hasCachedData && navigator.onLine) {
          toast.warn("خطا در بروزرسانی محصولات - از cache استفاده می‌شود", {
            toastId: "products-cache-fallback",
          });
        }
      }
    };

    const bootstrapProducts = async () => {
      try {
        const localCached = readProductsFromCache();
        applyCachedProducts(localCached as any[], "localStorage");
      } catch (error) {
        console.error("خطا در خواندن cache localStorage:", error);
      }

      const apiPromise =
        navigator.onLine && isActive ? fetchProducts() : Promise.resolve();

      if (!hasCachedData) {
        try {
          const idbCached = await readProductsCacheAsync();
          if (!hasCachedData) {
            applyCachedProducts(idbCached as any[], "indexedDB");
          }
        } catch (error) {
          console.error("خطا در خواندن cache indexedDB:", error);
        }
      }

      await apiPromise;
    };

    void bootstrapProducts();
    return () => {
      isActive = false;
    };
  }, [withTimeout]);

  const normalizeInstallmentResult = (res: any): any => ({
    ...res,
    user_credit: res.user_installment_credit ?? res.user_credit,
  });

  // محاسبه مبلغ اقساط با سود (درخواست مستقیم از مرورگر با توکن)
  useEffect(() => {
    const calculateInstallments = async () => {
      if (paymentType !== 'installment' || installmentCount < 2 || total <= 0) {
        installmentCalculationRef.current = null;
        setInstallmentCalculation(null);
        setInstallmentCreditError('');
        return;
      }

      const totalAmount = Math.max(0, total - useCreditAmount - discounttype);
      if (totalAmount <= 0) {
        installmentCalculationRef.current = null;
        setInstallmentCalculation(null);
        setInstallmentCreditError('');
        return;
      }

      if (!phone || phone.trim() === '') {
        installmentCalculationRef.current = null;
        setInstallmentCalculation(null);
        setInstallmentCreditError('');
        return;
      }

      const requestId = ++installmentCalcRequestIdRef.current;
      setCalculatingInstallments(true);
      setInstallmentCreditError('');

      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const requestBody: Record<string, unknown> = {
          total_amount: totalAmount,
          installment_count: installmentCount,
          atelier_code: user.atelier_id,
          phone: phone.trim(),
        };

        const res = await FetchWithJwtClient(
          'POST',
          '/api/purchased-products/calculate-installments',
          requestBody,
        );

        if (requestId !== installmentCalcRequestIdRef.current) return;

        if (!res || res.hasError) {
          installmentCalculationRef.current = null;
          setInstallmentCalculation(null);
          const errMsg =
            typeof res?.error === 'string'
              ? res.error
              : typeof res?.message === 'string'
                ? res.message
                : 'خطا در محاسبه اقساط';
          if (errMsg.includes('اعتبار')) {
            setInstallmentCreditError(errMsg);
          } else {
            setInstallmentCreditError('');
            toast.error(errMsg);
          }
          return;
        }

        const normalized = normalizeInstallmentResult(res);

        if (normalized.has_enough_credit === false) {
          setInstallmentCreditError(
            (typeof normalized.error === 'string' && normalized.error) || 'اعتبار کاربر کافی نیست',
          );
          installmentCalculationRef.current = { ...normalized, hasError: true };
          setInstallmentCalculation(installmentCalculationRef.current);
        } else {
          setInstallmentCreditError('');
          installmentCalculationRef.current = normalized;
          setInstallmentCalculation(normalized);
        }
      } catch (error) {
        if (requestId !== installmentCalcRequestIdRef.current) return;
        console.error('خطا در محاسبه اقساط:', error);
        installmentCalculationRef.current = null;
        setInstallmentCalculation(null);
        setInstallmentCreditError('');
      } finally {
        if (requestId === installmentCalcRequestIdRef.current) {
          setCalculatingInstallments(false);
        }
      }
    };

    calculateInstallments();
  }, [paymentType, installmentCount, total, useCreditAmount, discounttype, phone]);

  useEffect(() => {
    const applyPosSettings = () => {
      const settings = readAdminPosSettings();
      setShowProductListOnMainPage(settings.showProductListOnMainPage);
      setTypedSaleListMode(Boolean(settings.typedSaleListMode));
      setMenuMode(settings.menuMode);
      setClassicPosMode(settings.classicPosMode);
      setAskCustomerName(settings.askCustomerName);
      setCartDiningModeEnabled(Boolean(settings.cartDiningModeEnabled));
      setCartOrderNoteEnabled(Boolean(settings.cartOrderNoteEnabled));
      setInstallmentPaymentEnabled(settings.installmentPaymentEnabled);
      setDebtPaymentEnabled(settings.debtPaymentEnabled);
      setChequePaymentEnabled(settings.chequePaymentEnabled);
      setProformaEnabled(Boolean(settings.proformaEnabled));
      setKgSalesEnabled(settings.kgSalesEnabled);
      setSalePriceEditEnabled(settings.salePriceEditEnabled);
      setManualCartQuantityEnabled(Boolean(settings.manualCartQuantityEnabled));
      setQuantityPromptOnAddEnabled(Boolean(settings.quantityPromptOnAddEnabled));
      const profitOn = Boolean(settings.cartProfitEnabled);
      setCartProfitEnabled(profitOn);
      cartProfitEnabledRef.current = profitOn;
      if (prevCartProfitEnabledRef.current === true && !profitOn) {
        profitPercentRef.current = 0;
        setProfitPercentDisplay("");
        setCart((prevCart) => {
          const next = applyProfitToCartLines(prevCart, 0);
          setTotal(next.reduce((sum, item) => sum + Number(item.sale_price) * item.quantity, 0));
          return next;
        });
      }
      prevCartProfitEnabledRef.current = profitOn;
      setSaleDateEditEnabled(Boolean(settings.saleDateEditEnabled));
      void savePosSettingsCache(settings);
    };
    applyPosSettings();
    window.addEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, applyPosSettings);
    return () => window.removeEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, applyPosSettings);
  }, []);

  useEffect(() => {
    const syncClub = () => setCustomerClubEnabled(readShopFeatures().customer_club_enabled);
    syncClub();
    window.addEventListener("storage", syncClub);
    const token = tokenCode();
    if (token) {
      void apiRequestError("Get", {}, {}, `/api/settings/loyalty-credit`, true, true, token).then(
        (res) => {
          if (!res || res.hasError) return;
          const enabled = (res as { enable_loyalty_credit?: unknown }).enable_loyalty_credit;
          setLoyaltyCreditEnabled(
            enabled === true || enabled === 1 || enabled === "1" || enabled === "true",
          );
        },
      );
    }
    return () => window.removeEventListener("storage", syncClub);
  }, []);

  useEffect(() => {
    setMaxSaleDiscountPercent(readCachedMaxSaleDiscountPercent());
    const token = tokenCode();
    if (!token) return;
    void apiRequestError("Get", {}, {}, `/api/settings/${MAX_SALE_DISCOUNT_PERCENT_KEY}`, true, true, token).then(
      (res) => {
        if (!res || res.hasError) return;
        const parsed = parseMaxSaleDiscountPercent((res as { value?: unknown }).value);
        setMaxSaleDiscountPercent(parsed);
        cacheMaxSaleDiscountPercent(parsed);
      },
    );
  }, []);

  // اعتبار مصرفی فقط مضارب ۱۰۰۰ و به نسبت مبلغ اقلام؛ باقیمانده در حساب مشتری می‌ماند
  useEffect(() => {
    if (editReuseCredit) return;
    if (credit <= 0 || !Array.isArray(cart) || cart.length === 0) {
      setUseCreditAmount(0);
      return;
    }
    const lineTotals = cart.map(
      (item: any) => Math.max(0, Number(item.sale_price) || 0) * Math.max(0, Number(item.quantity) || 0),
    );
    const afterDiscount = Math.max(0, total - discounttype);
    const { used } = allocateLoyaltyCreditByThousands(lineTotals, Math.min(credit, afterDiscount));
    setUseCreditAmount(used);
  }, [cart, total, discounttype, credit, editReuseCredit]);

  useEffect(() => {
    if (!installmentPaymentEnabled && paymentType === "installment") {
      setPaymentType("cash");
      setInstallmentCount(2);
      setInstallmentCalculation(null);
      installmentCalculationRef.current = null;
      setInstallmentCreditError("");
    }
  }, [installmentPaymentEnabled, paymentType]);

  useEffect(() => {
    if (!debtPaymentEnabled && paymentType === "debt") {
      setPaymentType("cash");
    }
  }, [debtPaymentEnabled, paymentType]);

  useEffect(() => {
    if (!chequePaymentEnabled && paymentType === "cheque") {
      setPaymentType("cash");
      setSelectedChequeIds([]);
    }
    if (!chequePaymentEnabled && paymentType === "mixed") {
      setSelectedChequeIds([]);
    }
  }, [chequePaymentEnabled, paymentType]);

  useEffect(() => {
    if (
      (paymentType !== "cheque" && paymentType !== "mixed") ||
      !chequePaymentEnabled
    ) {
      return;
    }
    if (loadingAvailableCheques) return;
    setSelectedChequeIds((prev) => {
      const next = prev.filter((id) => matchingCheques.some((cheque) => cheque.id === id));
      return next.length === prev.length ? prev : next;
    });
  }, [paymentType, chequePaymentEnabled, matchingCheques, loadingAvailableCheques]);

  const loadAvailableCheques = useCallback(async () => {
    setLoadingAvailableCheques(true);
    try {
      const token = tokenCode();
      if (!token) {
        setAvailableCheques([]);
        return;
      }
      const res = await FetchWithJwtClient(
        "GET",
        buildAvailableChequesForSaleUrl(),
        token,
      );
      if (res?.hasError) {
        setAvailableCheques([]);
        return;
      }
      setAvailableCheques(extractChequeList(res));
    } finally {
      setLoadingAvailableCheques(false);
    }
  }, []);

  useEffect(() => {
    if (
      (paymentType !== "cheque" && paymentType !== "mixed") ||
      !chequePaymentEnabled
    ) {
      if (paymentType !== "cheque" && paymentType !== "mixed") {
        setAvailableCheques([]);
      }
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoadingAvailableCheques(true);
      try {
        const token = tokenCode();
        if (!token) {
          if (!cancelled) setAvailableCheques([]);
          return;
        }
        const res = await FetchWithJwtClient(
          "GET",
          buildAvailableChequesForSaleUrl(),
          token,
        );
        if (cancelled) return;
        if (res?.hasError) {
          setAvailableCheques([]);
          return;
        }
        setAvailableCheques(extractChequeList(res));
      } finally {
        if (!cancelled) setLoadingAvailableCheques(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [paymentType, chequePaymentEnabled]);

  const cancelPurchaseEdit = useCallback(() => {
    suppressCartPersistRef.current = true;
    editLoadedRef.current = null;
    setEditingPurchaseId(null);
    setEditStockBonus({});
    setEditHasReturns(false);
    setEditReuseCredit(false);
    setEditOriginalPayable(null);
    clearOrRemoveActiveCart({ clearScanned: true });
    router.replace("/admin/purchas");
  }, [clearOrRemoveActiveCart, router]);

  const clearMenuCart = useCallback(() => {
    if (editingPurchaseId) {
      cancelPurchaseEdit();
      return;
    }
    clearOrRemoveActiveCart();
  }, [clearOrRemoveActiveCart, editingPurchaseId, cancelPurchaseEdit]);

  const handleMenuProductUpdated = useCallback((updated: any) => {
    const key = catalogItemKey(updated);
    setItems((prev: any[]) => {
      const next = prev.map((item) => (catalogItemKey(item) === key ? { ...item, ...updated } : item));
      void saveProductsCache(next);
      return next;
    });
    setCart((prevCart) => {
      if (updated.sale_price == null) return prevCart;
      let changed = false;
      const price = parseMoneyAmount(updated.sale_price);
      const newCart = prevCart.map((item) => {
        if (catalogItemKey(item) !== key) return item;
        changed = true;
        return {
          ...item,
          sale_price: price,
          ...(salePriceEditEnabled ? { default_sale_price: price } : {}),
        };
      });
      if (!changed) return prevCart;
      const newTotal = newCart.reduce(
        (sum, cartItem) => sum + Number(cartItem.sale_price) * cartItem.quantity,
        0,
      );
      setTotal(newTotal);
      return newCart;
    });
  }, [salePriceEditEnabled]);

  const addProductToCart = useCallback((item: any, quantityOverride?: number, priceOverride?: number) => {
    const bonus = editStockBonus[catalogItemKey(item)] || 0;
    // کالای تولیدی: فروش بدون موجودی مجاز است (پوشش بعداً با تولید پس از فروش)
    const unlimitedProduced = isProducedGoodItem(item);
    const available = unlimitedProduced
      ? Number.POSITIVE_INFINITY
      : Number(item.quantity) + bonus;
    if (!unlimitedProduced && (!Number.isFinite(available) || available <= 0)) {
      toast.warning("این کالا ناموجود است و به سبد اضافه نمی‌شود");
      return;
    }
    setCart((prevCart) => {
      const incomingKey = catalogItemKey(item);
      const existing = prevCart.find((i) => catalogItemKey(i) === incomingKey);
      const defaultQty = kgSalesEnabled && isMeasuredProduct(item)
        ? getDefaultCartQuantity(item)
        : 1;
      const addQty = quantityOverride != null
        ? (unlimitedProduced
            ? quantityOverride
            : Math.min(quantityOverride, Math.max(0, available - (Number(existing?.quantity) || 0))))
        : defaultQty;
      if (addQty <= 0) return prevCart;

      const newCart = existing
        ? prevCart.map((cartItem) =>
            catalogItemKey(cartItem) === incomingKey
              ? {
                  ...cartItem,
                  quantity: normalizeQuantityValue(
                    cartItem.quantity + addQty,
                    kgSalesEnabled ? item : { unit_type: "piece" },
                  ),
                  ...(priceOverride != null ? { sale_price: priceOverride } : {}),
                }
              : cartItem,
          )
        : [
            ...prevCart,
            {
              ...item,
              quantity: addQty,
              sale_price: priceOverride != null
                ? priceOverride
                : cartProfitEnabledRef.current
                ? salePriceWithProfit(parseMoneyAmount(item.sale_price), profitPercentRef.current)
                : parseMoneyAmount(item.sale_price),
              profit_base_price: parseMoneyAmount(item.sale_price),
              ...(salePriceEditEnabled
                ? { default_sale_price: parseMoneyAmount(item.sale_price) }
                : {}),
            },
          ];

      const newTotal = newCart.reduce(
        (sum, cartItem) => sum + Number(cartItem.sale_price) * cartItem.quantity,
        0,
      );
      setTotal(newTotal);
      return newCart;
    });

    const beep = new Audio("/sound/008.mp3");
    beep.play().catch(() => {});

    if (navigator.vibrate) {
      navigator.vibrate(70);
    }
  }, [kgSalesEnabled, salePriceEditEnabled, editStockBonus]);

  const getAddableQuantity = useCallback((item: any) => {
    const key = catalogItemKey(item);
    const unlimitedProduced = isProducedGoodItem(item);
    const available = unlimitedProduced
      ? Number.POSITIVE_INFINITY
      : Number(item.quantity) + (editStockBonus[key] || 0);
    const inCart = cart
      .filter((cartItem: any) => catalogItemKey(cartItem) === key)
      .reduce((sum: number, cartItem: any) => sum + (Number(cartItem.quantity) || 0), 0);
    const unitItem = kgSalesEnabled ? item : { unit_type: "piece" };
    return {
      inCart,
      max: unlimitedProduced
        ? 999999
        : Number.isFinite(available)
          ? normalizeQuantityValue(Math.max(0, available - inCart), unitItem)
          : 0,
    };
  }, [cart, editStockBonus, kgSalesEnabled]);

  const addProductFromSaleGrid = useCallback((item: any) => {
    if (!quantityPromptOnAddEnabled) {
      addProductToCart(item);
      return;
    }
    const { inCart, max } = getAddableQuantity(item);
    if (max <= 0) {
      toast.warning(
        inCart > 0
          ? "همه موجودی این کالا در سبد است"
          : "این کالا ناموجود است و به سبد اضافه نمی‌شود",
      );
      return;
    }
    const key = catalogItemKey(item);
    const existingLine: any = cart.find((cartItem: any) => catalogItemKey(cartItem) === key);
    const basePrice = parseMoneyAmount(item.sale_price);
    const price = existingLine
      ? Number(existingLine.sale_price)
      : cartProfitEnabledRef.current
      ? salePriceWithProfit(basePrice, profitPercentRef.current)
      : basePrice;
    setQuantityPrompt({ product: item, max, inCart, price });
    setQuantityPromptOpen(true);
  }, [quantityPromptOnAddEnabled, addProductToCart, getAddableQuantity, cart]);

  const addProductByBarcode = useCallback((barcode: string) => {
    if (!barcode || barcode.length < 3) return;

    const item = items?.find((product) => product.barcode === barcode);
    if (item) {
      addProductToCart(item);
    } else {
      toast.error("محصولی با این بارکد یافت نشد");
    }
  }, [items, addProductToCart]);

  const formatNumber = useCallback((num: number) => {
    return new Intl.NumberFormat('fa-IR').format(num);
  }, []);

  const handleOpenModal = useCallback(() => {
    setOpenModal(true);
    // Focus input after modal opens
    setTimeout(() => {
      if (manualCodeInputRef.current) {
        manualCodeInputRef.current.focus();
      }
    }, 100);
  }, []);

  const buildSaleReceiptFromCurrentSale = useCallback(
    (purchaseId?: number | string): SaleReceiptData => {
      const calc = installmentCalculationRef.current ?? installmentCalculation;
      const finalTotal = Math.max(0, total - useCreditAmount - discounttype - backPrice);
      return {
        purchaseId,
        createdAt: new Date().toISOString(),
        shopName: getShopNameFromUser(),
        phone: phone || undefined,
        customerName: customerName.trim() || undefined,
        diningMode: cartDiningModeEnabled ? diningMode : undefined,
        customerNote:
          cartOrderNoteEnabled && orderNote.trim() ? orderNote.trim() : undefined,
        items: cart.map((item: any) => {
          const unitPrice = Number(item.sale_price);
          return {
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unitPrice,
            lineTotal: unitPrice * item.quantity,
          };
        }),
        subtotal: total,
        discount: discounttype,
        creditUsed: useCreditAmount,
        backPrice,
        finalTotal,
        payableNow,
        paymentType,
        settlementMode,
        cardAmount: parseAmountInput(cardAmountInput),
        cashAmount: parseAmountInput(cashAmountInput),
        installmentCount: paymentType === "installment" ? installmentCount : undefined,
        installmentAmount: calc?.installment_amount,
        chequeId:
          paymentType === "cheque" || paymentType === "mixed"
            ? selectedChequeId ?? undefined
            : undefined,
        chequeNumber:
          paymentType === "cheque" || paymentType === "mixed"
            ? selectedCheque?.cheque_number ?? undefined
            : undefined,
      };
    },
    [
      cart,
      phone,
      total,
      discounttype,
      useCreditAmount,
      backPrice,
      payableNow,
      paymentType,
      settlementMode,
      cardAmountInput,
      cashAmountInput,
      installmentCount,
      installmentCalculation,
      selectedChequeId,
      selectedCheque,
      parseAmountInput,
      customerName,
      cartDiningModeEnabled,
      diningMode,
      cartOrderNoteEnabled,
      orderNote,
    ],
  );

  const resetCartAfterSale = useCallback(() => {
    clearOrRemoveActiveCart({ clearScanned: true });
  }, [clearOrRemoveActiveCart]);

  const applyLocalStockDeduction = useCallback((saleCart: any[]) => {
    if (!Array.isArray(saleCart) || saleCart.length === 0) return;
    setItems((prev: any[]) => {
      const next = deductCartQuantitiesFromProducts(prev, saleCart);
      void saveProductsCache(next);
      return next;
    });
  }, []);

  const finalizeSuccessfulSale = useCallback(
    (res: any, successMessage: string) => {
      applyLocalStockDeduction(cart);
      const purchaseId = res?.id ?? res?.purchase_id ?? res?.data?.id;
      const receipt = {
        ...buildSaleReceiptFromCurrentSale(purchaseId),
        dailyTicketNumber: dailyTicketFromRecord(res) ?? dailyTicketFromRecord(res?.data) ?? undefined,
      };
      saveSaleReceiptPrintData(receipt);
      setLastSaleReceipt(receipt);
      setSkipPrintPreview(false);
      const remindBackup = purchaseId != null && isBackupReminderDue();
      setBackupRequiredOpen(remindBackup);
      setSaleSuccessOpen(true);
      const linkedProformaId = pendingProformaIdRef.current;
      pendingProformaIdRef.current = null;
      if (linkedProformaId) {
        void FetchWithJwtClient("DELETE", `/api/proforma-invoices/${linkedProformaId}`);
      }
      toast.success(successMessage);
      notifySmsQuotaIfExhausted(res);
      if (editingPurchaseId) {
        // سبد POS ذخیره‌شده را با خالی‌شدن سبد ویرایش بازنویسی نکن
        suppressCartPersistRef.current = true;
      }
      resetCartAfterSale();
      setBackPrice(0);
      if (editingPurchaseId) {
        editLoadedRef.current = null;
        setEditingPurchaseId(null);
        setEditStockBonus({});
        setEditHasReturns(false);
        setEditReuseCredit(false);
        setEditOriginalPayable(null);
      }
      if (editingPurchaseId || searchParams.get("price") || searchParams.get("phone")) {
        router.replace("/admin");
      }
      setIsSubmitting(false);
    },
    [
      applyLocalStockDeduction,
      buildSaleReceiptFromCurrentSale,
      cart,
      resetCartAfterSale,
      editingPurchaseId,
      router,
      searchParams,
    ],
  );

  const handlePrintLastSaleReceipt = useCallback(() => {
    if (!lastSaleReceipt) {
      toast.error("اطلاعات فاکتور در دسترس نیست");
      return;
    }
    const settings = readSaleReceiptPrintSettings();
    void silentPrintSaleReceiptOrFail(lastSaleReceipt, settings)
      .then((result) => {
        if (result.ok) return;
        toast.warn(result.message);
      })
      .catch((error) => {
        console.warn(error);
        toast.error("خطا در چاپ فاکتور");
      });
  }, [lastSaleReceipt]);

  const resetCartAfterQueuedSale = useCallback(() => {
    clearOrRemoveActiveCart({ clearScanned: true });
    setIsSubmitting(false);
  }, [clearOrRemoveActiveCart]);

  const queueCurrentPurchase = useCallback(
    async (
      purchasePayload: Record<string, unknown>,
      clientId: string,
      message: string,
      level: "success" | "warn" = "success",
    ) => {
      applyLocalStockDeduction(cart);
      const receipt = buildSaleReceiptFromCurrentSale();
      await enqueueOutboxItem({
        type: "purchase",
        clientId,
        payload: purchasePayload,
        meta: { cart, total, phone },
      });
      saveSaleReceiptPrintData(receipt);
      setLastSaleReceipt(receipt);
      setSkipPrintPreview(false);
      setBackupRequiredOpen(false);
      setSaleSuccessOpen(true);
      const pendingItems = await listPendingOutboxItems();
      setPendingPurchases(pendingItems.map(outboxItemToLegacyPending));
      if (level === "warn") toast.warn(message);
      else toast.success(message);
      resetCartAfterQueuedSale();
    },
    [applyLocalStockDeduction, buildSaleReceiptFromCurrentSale, cart, total, phone, resetCartAfterQueuedSale],
  );

  const buildPurchaseProductLine = useCallback(
    (item: any) => {
      if (isProducedGoodItem(item)) {
        const payload: Record<string, unknown> = {
          produced_good_id: Number(item.produced_good_id ?? item.id),
          quantity: item.quantity,
          purchase_price: Number(item.purchase_price),
        };
        if (salePriceEditEnabled) {
          const defaultPrice = Number(item.default_sale_price ?? item.sale_price);
          const currentPrice = Number(item.sale_price);
          if (currentPrice !== defaultPrice) {
            payload.sale_price = currentPrice;
          }
        }
        return payload;
      }

      if (isRawMaterialItem(item)) {
        const payload: Record<string, unknown> = {
          raw_material_id: Number(item.raw_material_id ?? item.id),
          quantity: item.quantity,
          purchase_price: Number(item.purchase_price),
        };
        if (salePriceEditEnabled) {
          const defaultPrice = Number(item.default_sale_price ?? item.sale_price);
          const currentPrice = Number(item.sale_price);
          if (currentPrice !== defaultPrice) {
            payload.sale_price = currentPrice;
          }
        }
        return payload;
      }

      const payload: Record<string, unknown> = {
        product_id: Number(item.id),
        quantity: item.quantity,
        purchase_price: Number(item.purchase_price),
      };
      if (salePriceEditEnabled) {
        const defaultPrice = Number(item.default_sale_price ?? item.sale_price);
        const currentPrice = Number(item.sale_price);
        if (currentPrice !== defaultPrice) {
          payload.sale_price = currentPrice;
        }
      }
      return payload;
    },
    [salePriceEditEnabled],
  );

  const confirm = useCallback(() => {
    // اعتبارسنجی تخفیف قبل از ارسال
    if (discountError) {
      toast.error(discountError);
      setIsSubmitting(false);
      return;
    }
    if (discounttype > 0) {
      const maxDiscount = maxSaleDiscountAmount(total, maxSaleDiscountPercent);
      if (discounttype > maxDiscount) {
        toast.error(saleDiscountLimitMessage(total, maxSaleDiscountPercent, formatNumber));
        setIsSubmitting(false);
        return;
      }
    }

    if (editingPurchaseId && !effectiveOnline) {
      toast.error("ویرایش فاکتور فقط در حالت آنلاین ممکن است");
      setIsSubmitting(false);
      return;
    }

    // اعتبارسنجی: برای خرید نسیه باید شماره تلفن وارد شود
    if (paymentType === 'debt' && !phone) {
      toast.error("برای خرید نسیه باید شماره تلفن مشتری را وارد کنید");
      setIsSubmitting(false);
      return;
    }

    // اعتبارسنجی: فروش ترکیبی (نقد/کارت/چک/نسیه)
    if (paymentType === 'mixed') {
      const cash = parseAmountInput(cashAmountInput);
      const card = parseAmountInput(cardAmountInput);
      const chequeAmt = selectedChequeId ? selectedChequeAmount : 0;
      if (cash + card + chequeAmt > salePayableAmount) {
        toast.error("جمع نقد، کارت و چک نمی‌تواند بیشتر از مبلغ قابل پرداخت باشد");
        setIsSubmitting(false);
        return;
      }
      const residual = Math.max(0, salePayableAmount - cash - card - chequeAmt);
      // فاکتور رایگان (قیمت ۰): نیازی به انتخاب روش پرداخت نیست
      if (
        salePayableAmount > 0.02 &&
        cash <= 0 &&
        card <= 0 &&
        chequeAmt <= 0 &&
        residual <= 0
      ) {
        toast.error("حداقل یکی از روش‌های نقد، کارت، چک یا نسیه را مشخص کنید");
        setIsSubmitting(false);
        return;
      }
      if (residual > 0 && !isIranMobile(normalizeIranMobile(phone || ""))) {
        toast.error("برای مانده نسیه باید شماره موبایل معتبر (۰۹…) وارد کنید");
        setIsSubmitting(false);
        return;
      }
      if (selectedChequeId) {
        if (!effectiveOnline) {
          toast.error("فروش با چک فقط در حالت آنلاین امکان‌پذیر است");
          setIsSubmitting(false);
          return;
        }
        if (loadingAvailableCheques) {
          toast.error("در حال بارگذاری چک‌های قابل انتخاب، لطفاً صبر کنید");
          setIsSubmitting(false);
          return;
        }
        if (!selectedCheque || chequeAmt <= 0) {
          toast.error("چک دریافتی را انتخاب کنید");
          setIsSubmitting(false);
          return;
        }
      }
    }

    // اعتبارسنجی: فروش چکی
    if (paymentType === 'cheque') {
      if (!effectiveOnline) {
        toast.error("فروش چکی فقط در حالت آنلاین امکان‌پذیر است");
        setIsSubmitting(false);
        return;
      }
      if (loadingAvailableCheques) {
        toast.error("در حال بارگذاری چک‌های قابل انتخاب، لطفاً صبر کنید");
        setIsSubmitting(false);
        return;
      }
      if (selectedChequeIds.length === 0 || selectedCheques.length !== selectedChequeIds.length) {
        toast.error("چک دریافتی را انتخاب کنید");
        setIsSubmitting(false);
        return;
      }
      if (selectedChequeAmount <= 0) {
        toast.error("مبلغ چک نامعتبر است");
        setIsSubmitting(false);
        return;
      }
      if (!isIranMobile(normalizeIranMobile(phone || ""))) {
        toast.error("برای فروش چکی، شماره موبایل مشتری الزامی است");
        setIsSubmitting(false);
        return;
      }
    }

    // اعتبارسنجی: برای خرید اقساطی باید شماره تلفن وارد شود
    if (paymentType === 'installment' && !phone) {
      toast.error("برای خرید اقساطی باید شماره تلفن مشتری را وارد کنید");
      setIsSubmitting(false);
      return;
    }

    // اگر شماره وارد شده، باید کامل و با فرمت ۰۹ باشد
    const normalizedPhone = phone ? normalizeIranMobile(phone) : "";
    if (normalizedPhone && !isIranMobile(normalizedPhone)) {
      toast.error("شماره تلفن معتبر نیست. باید با ۰۹ شروع شود و دقیقاً ۱۱ رقم باشد.");
      setIsSubmitting(false);
      return;
    }
    if (
      (paymentType === "debt" || paymentType === "installment") &&
      !isIranMobile(normalizedPhone)
    ) {
      toast.error("برای این نوع فروش، شماره موبایل معتبر (۰۹…) الزامی است");
      setIsSubmitting(false);
      return;
    }

    // اعتبارسنجی: تعداد اقساط باید معتبر باشد (حداقل 2، حداکثر 24)
    if (paymentType === 'installment' && (installmentCount < 2 || installmentCount > 24)) {
      toast.error("تعداد اقساط باید بین 2 تا 24 ماه باشد");
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    const loadData: any = {
      products: cart.map((item) => buildPurchaseProductLine(item)),
    };
    if (editingPurchaseId) {
      loadData.replace_purchase_id = editingPurchaseId;
    }
    if (discounttype> 0) {
      loadData.discount_amount = discounttype;
    }

    if (phone) {
      loadData.phone = normalizeIranMobile(phone);
    }
    if (askCustomerName && customerName.trim()) {
      loadData.customer_name = customerName.trim();
    }
    if (cartDiningModeEnabled) {
      loadData.dining_mode = diningMode;
    }
    if (cartOrderNoteEnabled && orderNote.trim()) {
      loadData.customer_note = orderNote.trim();
    }

    if (useCreditAmount > 0 || editReuseCredit) {
      loadData.use_credit = true;
    }
    if (skipCreditEarn) {
      loadData.skip_credit_earn = true;
    }

    // افزودن اطلاعات پرداخت اقساطی
    loadData.payment_type = paymentType;
    if (saleDateEditEnabled) {
      const ymd = gregorianApiDateFromDateObject(saleDate);
      if (ymd) {
        loadData.sale_date = ymd;
      }
    }
    if (paymentType === 'installment') {
      loadData.installment_count = installmentCount;
      // installment_amount در response برمی‌گردد و نیازی به ارسال نیست
    }
    if (paymentType === 'cheque') {
      loadData.cheque_ids = selectedChequeIds;
      loadData.cheque_id = selectedChequeIds[0];
      let cash = 0;
      let card = 0;
      const chequeCoversOrExceeds = selectedChequeAmount + 0.02 >= salePayableAmount;
      if (!chequeCoversOrExceeds && chequeRemainder > 0) {
        if (settlementMode === "card_all") {
          card = chequeRemainder;
        } else if (settlementMode === "cash_all") {
          cash = chequeRemainder;
        } else {
          if (!paymentFieldsValid) {
            const msg = `جمع نقد و کارت باید برابر باقی‌مانده ${formatNumber(chequeRemainder)} تومان باشد`;
            setPaymentSplitError(msg);
            toast.error(msg);
            setIsSubmitting(false);
            return;
          }
          card = parseAmountInput(cardAmountInput);
          cash = parseAmountInput(cashAmountInput);
        }
      }
      if (!chequeCoversOrExceeds && cash + card + selectedChequeAmount !== salePayableAmount) {
        const msg = "نقد + کارت + مبلغ چک باید برابر مبلغ قابل پرداخت باشد";
        setPaymentSplitError(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }
      loadData.cash_amount = cash;
      loadData.card_amount = card;
      setPaymentSplitError("");
    }

    if (paymentType === 'mixed') {
      const cash = parseAmountInput(cashAmountInput);
      const card = parseAmountInput(cardAmountInput);
      loadData.cash_amount = cash;
      loadData.card_amount = card;
      if (selectedChequeIds.length > 0) {
        loadData.cheque_ids = selectedChequeIds;
        loadData.cheque_id = selectedChequeIds[0];
      }
      setPaymentSplitError("");
    }

    if (
      paymentType !== 'debt' &&
      paymentType !== 'cheque' &&
      paymentType !== 'mixed' &&
      payableNow > 0
    ) {
      if (!paymentFieldsValid) {
        const msg =
          settlementMode === "split"
            ? `جمع کارت و نقد باید برابر ${formatNumber(payableNow)} تومان باشد`
            : "مبلغ پرداخت را بررسی کنید";
        setPaymentSplitError(msg);
        toast.error(msg);
        setIsSubmitting(false);
        return;
      }
      const paymentErr = appendPaymentSettlement(loadData);
      if (paymentErr) {
        setPaymentSplitError(paymentErr);
        toast.error(paymentErr);
        setIsSubmitting(false);
        return;
      }
      setPaymentSplitError("");
    }

    const sendPurchase = () => {
    const { clientId, payload: purchasePayload } = attachClientIdToPayload(loadData);

    // اگر offline است، در outbox ذخیره کن
    if (!effectiveOnline) {
      void queueCurrentPurchase(
        purchasePayload,
        clientId,
        "خرید در صف ثبت قرار گرفت (حالت offline)",
      );
      return;
    }

    // بررسی اعتبار برای خرید اقساطی
    if (paymentType === 'installment') {
      if (!phone || phone.trim() === '') {
        toast.error("برای خرید اقساطی باید شماره تلفن مشتری را وارد کنید");
        setIsSubmitting(false);
        return;
      }

      if (calculatingInstallments) {
        toast.error("در حال محاسبه اقساط، لطفاً چند لحظه صبر کنید");
        setIsSubmitting(false);
        return;
      }

      const calc = installmentCalculationRef.current ?? installmentCalculation;

      if (installmentCreditError || (calc && calc.has_enough_credit === false)) {
        toast.error(installmentCreditError || 'اعتبار کاربر کافی نیست. لطفاً اعتبار کاربر را بررسی کنید.');
        setIsSubmitting(false);
        return;
      }

      if (!calc || !calc.installment_amount) {
        toast.error("لطفاً منتظر بمانید تا محاسبه اقساط انجام شود");
        setIsSubmitting(false);
        return;
      }
    }

    const purchaseToken = tokenCode() || '';
    withTimeout(
      apiRequestError("Post", {}, purchasePayload, `/api/purchased-products`, true, true, purchaseToken),
      NETWORK_TIMEOUT_MS,
    ).then((res) => {
     console.log("res : ",res);
     
      if (res.hasError) {
        if (isInventoryErrorResponse(res)) {
          toast.error(getApiErrorMessage(res, "موجودی کافی نیست"));
          setIsSubmitting(false);
          return;
        }

        if (isNonRetryableClientError(res)) {
          toast.error(getApiErrorMessage(res, "اطلاعات خرید نامعتبر است"));
          setIsSubmitting(false);
          return;
        }

        if (editingPurchaseId) {
          toast.error(getApiErrorMessage(res, "ویرایش فاکتور انجام نشد"));
          setIsSubmitting(false);
          return;
        }

        void queueCurrentPurchase(
          purchasePayload,
          clientId,
          "خرید در صف ثبت قرار گرفت (خطا در ارسال)",
          "warn",
        );
        return;
      }
      let successMessage = editingPurchaseId ? "فاکتور با سبد جدید جایگزین شد" : "خرید ثبت شد";
      if (paymentType === "installment" && res.installments && res.installments.length > 0) {
        const paidCount = res.installments.filter((inst: any) => inst.is_paid).length;
        const totalCount = res.installments.length;
        successMessage = `خرید اقساطی ثبت شد. ${totalCount} قسط ایجاد شد (${paidCount} قسط پرداخت شده)`;
      } else if (paymentType === "cheque") {
        successMessage =
          chequeRemainder > 0
            ? "فروش ترکیبی چک و نقد/کارت ثبت شد"
            : res?.is_cheque_settled
              ? "فروش چکی ثبت و تسویه شد"
              : "فروش چکی ثبت شد — پس از وصول چک، درآمد ثبت می‌شود";
      } else if (paymentType === "mixed") {
        successMessage =
          mixedDebtResidual > 0
            ? "فروش ترکیبی ثبت شد (بخشی نسیه)"
            : "فروش ترکیبی ثبت شد";
      }
      finalizeSuccessfulSale(res, successMessage);
    }).catch((error) => {
      console.error("Error submitting purchase:", error);
      if (editingPurchaseId) {
        toast.error("ویرایش فاکتور انجام نشد. اتصال را بررسی کنید.");
        setIsSubmitting(false);
        return;
      }
      if (error instanceof Error && error.message === NETWORK_TIMEOUT_ERROR && navigator.onLine) {
        setForcedOfflineMode(true);
      }
      void queueCurrentPurchase(
        purchasePayload,
        clientId,
        "خرید در صف ثبت قرار گرفت (اتصال کند/نامطمئن — حالت آفلاین فعال شد)",
        "warn",
      );
    });
    };

    let cardToman = 0;
    if (paymentType === "mixed") {
      cardToman = parseAmountInput(cardAmountInput);
    } else if (paymentType === "cheque") {
      if (chequeRemainder > 0 && settlementMode === "card_all") cardToman = chequeRemainder;
      else if (chequeRemainder > 0 && settlementMode === "split") cardToman = parseAmountInput(cardAmountInput);
    } else if (paymentType !== "debt") {
      if (settlementMode === "card_all") cardToman = payableNow;
      else if (settlementMode === "split") cardToman = parseAmountInput(cardAmountInput);
    }

    const reader = readCardReaderSettings();
    if (reader.enabled && cardToman > 0) {
      if (reader.transport === "lan" && !reader.host.trim()) {
        toast.error("IP کارتخوان را در تنظیمات وارد کنید. فروش ثبت نشد.");
        setIsSubmitting(false);
        return;
      }
      const ac = new AbortController();
      cardReaderAbortRef.current = ac;
      setCardReaderWait({ amount: cardToman, message: "مبلغ به کارتخوان ارسال شد. کارت را بکشید…" });
      void chargeCardReader(cardToman, {
        signal: ac.signal,
        allowRequestPort: false,
        onChunk: () => {
          setCardReaderWait({ amount: cardToman, message: "پاسخ کارتخوان رسید. در حال بررسی…" });
        },
      })
        .then((result) => {
          if (ac.signal.aborted) return;
          setCardReaderWait(null);
          if (!result.approved) {
            toast.error(result.message || "کارتخوان تأیید نکرد. فروش ثبت نشد.");
            setIsSubmitting(false);
            return;
          }
          toast.success(result.message || "کارتخوان تأیید کرد");
          sendPurchase();
        })
        .catch((error) => {
          if (ac.signal.aborted) return;
          setCardReaderWait(null);
          toast.error(cardReaderErrorMessage(error));
          setIsSubmitting(false);
        });
      return;
    }

    sendPurchase();
  }, [cart, phone, useCreditAmount, skipCreditEarn, effectiveOnline, discounttype, discountError, maxSaleDiscountPercent, total, formatNumber, paymentType, installmentCount, payableNow, paymentFieldsValid, settlementMode, appendPaymentSettlement, resetPaymentSettlement, installmentCalculation, calculatingInstallments, installmentCreditError, finalizeSuccessfulSale, queueCurrentPurchase, withTimeout, selectedChequeId, selectedChequeIds, selectedCheques, selectedCheque, selectedChequeAmount, chequeRemainder, salePayableAmount, loadingAvailableCheques, buildPurchaseProductLine, parseAmountInput, cardAmountInput, cashAmountInput, editingPurchaseId, editReuseCredit, saleDateEditEnabled, saleDate, mixedDebtResidual, askCustomerName, customerName, cartDiningModeEnabled, diningMode, cartOrderNoteEnabled, orderNote]);

  // بررسی اعتبارسنجی تخفیف هنگام تغییر total
  useEffect(() => {
    if (discounttype > 0 && total > 0) {
      const maxDiscount = maxSaleDiscountAmount(total, maxSaleDiscountPercent);
      if (discounttype > maxDiscount) {
        setDiscountError(saleDiscountLimitMessage(total, maxSaleDiscountPercent, formatNumber));
        setDiscounttype(0);
        setDiscountDisplay('');
        if (!isDiscountPercentFocused) {
          setDiscountPercentDisplay('');
        }
      } else if (discountError) {
        setDiscountError('');
      } else if (discounttype > 0 && !isDiscountPercentFocused) {
        setDiscountPercentDisplay(String(Math.round((discounttype / total) * 10000) / 100));
      } else if (!isDiscountPercentFocused) {
        setDiscountPercentDisplay('');
      }
    }
  }, [total, discounttype, discountError, formatNumber, maxSaleDiscountPercent, isDiscountPercentFocused]);

  // Handle Enter key press و USB barcode scanner
  useEffect(() => {
    let barcodeBuffer = '';
    let barcodeTimeout: NodeJS.Timeout;
    let lastKeyTime = Date.now();
    let lastBarcodeTime = 0; // زمان آخرین اسکن بارکد
    let lastProcessedBarcode = ''; // آخرین بارکد پردازش شده
    let lastProcessTime = 0; // زمان آخرین پردازش
    let lastCharKeyTime = 0; // آخرین بار که یک کاراکتر تایپ شد (برای تشخیص Enter از اسکنر)

    const processBarcode = (barcode: string) => {
      const now = Date.now();
      // جلوگیری از پردازش دوباره همون بارکد در 500ms
      if (barcode === lastProcessedBarcode && now - lastProcessTime < 500) {
        return;
      }
      addProductByBarcode(barcode);
      lastProcessedBarcode = barcode;
      lastProcessTime = now;
      lastBarcodeTime = now;
    };

    const handleKeyPress = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const currentTime = Date.now();
      
      // اگر در input یا textarea هستیم
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const inputElement = target as HTMLInputElement;
        // ثبت خرید فقط با Enter عمدی کاربر؛ اگر بلافاصله بعد از کاراکترها Enter آمده (مثل اسکنر) ثبت نکن
        if (inputElement.name === 'phone' && (event.key === 'Enter' || event.keyCode === 13)) {
          const timeSinceLastChar = currentTime - lastCharKeyTime;
          if (total > 0 && !isSubmitting && timeSinceLastChar > 400) {
            event.preventDefault();
            confirm();
          }
        }
        // برای هر کلید معمولی در input زمان آخرین کاراکتر را به‌روز کن
        if (event.key?.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          lastCharKeyTime = currentTime;
        }
        // اگر در input مودال (کد دستی) هستیم، کاری نکن (بگذار Enter کار خودش را بکند)
        if (inputElement.name === 'manualCode' || target.closest('[role="dialog"]')) {
          return;
        }
        return;
      }

      // اگر Enter زده شد
      if ((event.key === 'Enter' || event.keyCode === 13)) {
        event.preventDefault();
        
        // اگر بافر بارکد داریم، یعنی Enter از بارکدخوان است - بارکد رو پردازش کن
        if (barcodeBuffer.length >= 3) {
          clearTimeout(barcodeTimeout);
          processBarcode(barcodeBuffer.trim());
          barcodeBuffer = '';
          return;
        }
        
        // اگر تازه بارکد اسکن شده (در 300ms گذشته)، Enter رو نادیده بگیر
        if (currentTime - lastBarcodeTime < 300) {
          return;
        }
        
        // در غیر این صورت، Enter معمولی است - هیچ کاری نکن
        // ثبت خرید فقط از طریق input شماره تلفن انجام می‌شود
        return;
      }

      const timeSinceLastKey = currentTime - lastKeyTime;

      // اگر فاصله زمانی بین کلیدها زیاد است (بیش از 100ms)، بافر را پاک کن
      if (timeSinceLastKey > 100 && barcodeBuffer.length > 0) {
        barcodeBuffer = '';
      }

      // اگر کاراکتر معمولی است، به بافر اضافه کن (برای USB barcode scanner)
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        lastCharKeyTime = currentTime;
        // جلوگیری از نمایش کاراکتر در صفحه (فقط وقتی در body یا div هستیم)
        if (target === document.body || target === document.documentElement || (target.tagName === 'DIV' && !openModal)) {
          event.preventDefault();
        }
        
        barcodeBuffer += event.key;
        lastKeyTime = currentTime;
        clearTimeout(barcodeTimeout);
        
        // اگر بعد از 150ms کاراکتری نیامد، بافر را پردازش کن (بارکد کامل شده)
        barcodeTimeout = setTimeout(() => {
          if (barcodeBuffer.length >= 3 && !openModal) {
            processBarcode(barcodeBuffer.trim());
          }
          barcodeBuffer = '';
        }, 150);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
      clearTimeout(barcodeTimeout);
    };
  }, [openModal, total, isSubmitting, addProductByBarcode, confirm]);

  // Focus input when modal opens
  useEffect(() => {
    if (openModal && manualCodeInputRef.current) {
      setTimeout(() => {
        manualCodeInputRef.current?.focus();
      }, 100);
    }
  }, [openModal]);

  const onChangePhone = (value: string) => {
    const digits = String(value || "").replace(/\D/g, "");
    const withoutCountry = digits.startsWith("98") ? digits.slice(2) : digits;
    const national = withoutCountry.startsWith("0") ? withoutCountry.slice(1) : withoutCountry;
    const phoneValue = national ? `0${national.slice(0, 10)}` : "";
    setPhone((prev) => (prev === phoneValue ? prev : phoneValue));

    if (isIranMobile(phoneValue)) {
      void checkCredit(phoneValue);
    } else {
      creditCheckRequestIdRef.current += 1;
      setCredit(0);
      setUseCreditAmount(0);
      setCustomerName("");
      setCheckingCredit(false);
    }
  };

  // پر کردن شماره از URL برگشت کالا (?phone=...)
  useEffect(() => {
    if (searchParams.get("editPurchase")) return;
    const rawPhone = searchParams.get("phone")?.trim();
    if (!rawPhone) return;
    onChangePhone(rawPhone);
    // فقط با تغییر URL؛ نه با هر تغییر onChangePhone
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const raw = searchParams.get("editPurchase")?.trim();
    if (!raw) {
      if (editLoadedRef.current) {
        editLoadedRef.current = null;
        setEditingPurchaseId(null);
        setEditStockBonus({});
        setEditHasReturns(false);
        setEditReuseCredit(false);
        setEditOriginalPayable(null);
      }
      return;
    }
    if (editLoadedRef.current === raw) return;
    let cancelled = false;
    const load = async () => {
      let res = consumeStashedPurchaseForEdit(raw);
      if (!res) {
        const token = tokenCode();
        res = await FetchWithJwtClient("GET", `/api/purchased-products/${raw}`, token, {});
      }
      if (cancelled) return;
      if (!res || res.hasError) {
        toast.error("فاکتور برای ویرایش بارگذاری نشد");
        return;
      }
      const payload = buildPurchaseEditPayload(res, items);
      if (!payload.ok) {
        toast.error(payload.reason);
        return;
      }
      const { state } = payload;
      applyCartSlot({
        ...createEmptyCartSlot(),
        cart: state.cart,
        total: state.total,
        phone: state.phone,
        discounttype: state.discounttype,
        discountDisplay: state.discountDisplay,
        paymentType: state.paymentType,
        installmentCount: state.installmentCount,
        useCreditAmount: state.useCreditAmount,
        selectedChequeId: state.selectedChequeIds?.[0] ?? state.selectedChequeId,
        selectedChequeIds: state.selectedChequeIds?.length
          ? state.selectedChequeIds
          : state.selectedChequeId
            ? [state.selectedChequeId]
            : [],
        settlementMode: state.settlementMode,
        cardAmountInput: state.cardAmountInput,
        cashAmountInput: state.cashAmountInput,
      });
      setEditingPurchaseId(state.editingPurchaseId);
      setEditStockBonus(state.editStockBonus);
      setEditHasReturns(state.editHasReturns);
      setEditReuseCredit(state.editReuseCredit);
      setEditOriginalPayable(
        Math.max(0, Number(state.total || 0) - Number(state.discounttype || 0) - Number(state.useCreditAmount || 0)),
      );
      editLoadedRef.current = raw;
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, items]);

  const checkCredit = async (phoneNumber: string) => {
    const requestId = ++creditCheckRequestIdRef.current;
    setCheckingCredit(true);

    const applyCustomerName = (rawName: unknown) => {
      const name = typeof rawName === "string" ? rawName.trim() : "";
      setCustomerName(name);
    };

    if (!navigator.onLine) {
      try {
        const cached = await findCustomerCreditInCache(phoneNumber);
        if (requestId !== creditCheckRequestIdRef.current) return;
        if (cached) {
          setCredit(cached.credit);
          applyCustomerName(cached.name);
        } else {
          setCredit(0);
          applyCustomerName("");
          toast.warn("اعتبار مشتری در حالت آفلاین در دسترس نیست");
        }
      } finally {
        if (requestId === creditCheckRequestIdRef.current) setCheckingCredit(false);
      }
      return;
    }

    const token = tokenCode();
    try {
      const res = await apiRequestError("Get", {}, {}, `/api/purchased-products/credit?phone=${phoneNumber}`, true, true, token);
      if (requestId !== creditCheckRequestIdRef.current) return;

      if (res.hasError) {
        setCredit(0);
        setUseCreditAmount(0);
        applyCustomerName("");
        return;
      }

      const data = res.credit !== undefined ? res : (res.data || res);
      const creditValue = data.credit ? parseFloat(String(data.credit)) : 0;
      const useCreditValue = data.use_credit ? parseFloat(String(data.use_credit)) : 0;
      const customerNameValue =
        (typeof data.name === "string" && data.name) ||
        (typeof data.customer_name === "string" && data.customer_name) ||
        "";

      setCredit(creditValue);
      applyCustomerName(customerNameValue);
      void upsertCustomerCreditCache({
        phone: phoneNumber,
        credit: creditValue,
        useCredit: useCreditValue,
        name: typeof customerNameValue === "string" ? customerNameValue : "",
      });
    } catch (error) {
      if (requestId !== creditCheckRequestIdRef.current) return;
      console.error("Error checking credit:", error);
      setCredit(0);
      setUseCreditAmount(0);
      applyCustomerName("");
    } finally {
      if (requestId === creditCheckRequestIdRef.current) setCheckingCredit(false);
    }
  };

  const handleRegisterUser = async () => {
    const normalizedPhone = registerPhone.trim();

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      toast.error("شماره تلفن معتبر نیست");
      return;
    }

    setIsRegisteringUser(true);
    try {
      const token = tokenCode() || "";
      const payload: Record<string, unknown> = { phone: normalizedPhone };
      const trimmedName = registerName.trim();
      if (askCustomerName && trimmedName) {
        payload.name = trimmedName;
      }
      const res = await apiRequestError("Post", {}, payload, `/api/customers/register`, true, true, token);

      if (res.hasError) {
        toast.error(res.errorText || "خطا در ثبت کاربر");
        return;
      }

      if (res.already_exists) {
        toast.info(res.message || "کاربر قبلا در شیک‌شو ثبت شده است");
      } else {
        toast.success(res.message || "کاربر با موفقیت ثبت شد");
      }
      notifySmsQuotaIfExhausted(res);

      // بعد از ثبت/یافتن کاربر، شماره را در فرم خرید هم قرار می‌دهیم.
      setPhone(normalizedPhone);
      if (askCustomerName && trimmedName) {
        setCustomerName(trimmedName);
      }
      void checkCredit(normalizedPhone);
      setRegisterPhone('');
      setRegisterName('');
    } catch (error) {
      console.error("Error registering user:", error);
      toast.error("خطا در ثبت کاربر");
    } finally {
      setIsRegisteringUser(false);
    }
  };

  const handleBarcodeScan = (result1) => {
    let result = result1 ? result1.text : manualCode
    if (result) {
      setScannedCode(result);
      const item = items?.find((item) => item.barcode === result);
      if (item) {
        addProductToCart(item);
      }
      setOpenModal(false)
      setManualCode("")
      // Focus input شماره تلفن بعد از بسته شدن modal
      setTimeout(() => {
        const phoneInput = document.querySelector('input[name="phone"]') as HTMLInputElement;
        if (phoneInput) {
          phoneInput.focus();
        }
      }, 100);
    }
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setManualCode("");
    // Focus input شماره تلفن بعد از بسته شدن modal
    setTimeout(() => {
      const phoneInput = document.querySelector('input[name="phone"]') as HTMLInputElement;
      if (phoneInput && cart.length > 0) {
        phoneInput.focus();
      }
    }, 100);
  };
  
  useEffect(() => {

   
  }, []);

  const removeItemFromCart = (itemId) => {
    setCart((prevCart) => {
      const updatedCart = prevCart.filter(item => catalogItemKey(item) !== String(itemId));

      // Recalculate total based on updated cart
      let newTotal = 0;
      updatedCart.forEach((item) => {
        newTotal += Number(item.sale_price) * item.quantity;
      });
      setTotal(newTotal);

      return updatedCart;
    });
  };

  // تغییر تعداد کالا (افزایش یا کاهش — برای عددی)
  const updateQuantity = (itemId, increment) => {
    setCart((prevCart) => {
      const newCart = prevCart.map((item) => {
        if (catalogItemKey(item) === String(itemId)) {
          const step = kgSalesEnabled ? getQuantityIncrement(item) : 1;
          const newQuantity = normalizeQuantityValue(
            item.quantity + increment * step,
            kgSalesEnabled ? item : { unit_type: "piece" },
          );

          if (newQuantity > 0) {
            return { ...item, quantity: newQuantity };
          }
        }
        return item;
      });

      let newTotal = 0;
      newCart.forEach((item) => {
        newTotal += Number(item.sale_price) * item.quantity;
      });
      setTotal(newTotal);
      return newCart;
    });
  };

  const setCartItemQuantity = (itemId: number | string, quantity: number) => {
    setCart((prevCart) => {
      const newCart = prevCart
        .map((item) => {
          if (catalogItemKey(item) !== String(itemId)) return item;
          const normalized = normalizeQuantityValue(
            quantity,
            kgSalesEnabled ? item : { unit_type: "piece" },
          );
          if (normalized <= 0) return null;
          return { ...item, quantity: normalized };
        })
        .filter(Boolean);

      let newTotal = 0;
      newCart.forEach((item) => {
        newTotal += Number(item.sale_price) * item.quantity;
      });
      setTotal(newTotal);
      return newCart;
    });
  };

  const setCartItemSalePrice = useCallback((itemId: number | string, value: string) => {
    const parsed = parseAmountInput(value);
    if (parsed <= 0) return;
    setCart((prevCart) => {
      const newCart = prevCart.map((item) =>
        catalogItemKey(item) === String(itemId) ? { ...item, sale_price: parsed } : item,
      );
      const newTotal = newCart.reduce(
        (sum, item) => sum + Number(item.sale_price) * item.quantity,
        0,
      );
      setTotal(newTotal);
      return newCart;
    });
  }, [parseAmountInput]);

  const applyDiscountFromAmount = useCallback(
    (raw: string) => {
      const formatted = formatAmountInput(raw);
      const numValue = formatted === "" ? 0 : parseAmountInput(formatted);
      const maxDiscount = maxSaleDiscountAmount(total, maxSaleDiscountPercent);
      if (numValue > maxDiscount) {
        setDiscountError(saleDiscountLimitMessage(total, maxSaleDiscountPercent, formatNumber));
        setDiscounttype(0);
        setDiscountDisplay(formatted);
        setDiscountPercentDisplay(
          numValue > 0 && total > 0 ? String(Math.round((numValue / total) * 10000) / 100) : "",
        );
        return;
      }
      setDiscountError("");
      setDiscounttype(numValue);
      setDiscountDisplay(formatted);
      setDiscountPercentDisplay(
        numValue > 0 && total > 0 ? String(Math.round((numValue / total) * 10000) / 100) : "",
      );
    },
    [total, formatNumber, parseAmountInput, maxSaleDiscountPercent],
  );

  const applyDiscountFromPercent = useCallback(
    (raw: string) => {
      const cleaned = normalizeDiscountPercentInput(raw);
      setDiscountPercentDisplay(cleaned);
      if (cleaned === "" || cleaned === ".") {
        setDiscounttype(0);
        setDiscountDisplay("");
        setDiscountError("");
        return;
      }
      const pct = Number(cleaned);
      if (!Number.isFinite(pct)) return;
      if (pct > maxSaleDiscountPercent) {
        setDiscountError(`تخفیف درصدی نمی‌تواند بیشتر از ${formatDiscountPercentLabel(maxSaleDiscountPercent)}٪ باشد`);
        setDiscounttype(0);
        setDiscountDisplay("");
        return;
      }
      const amount = Math.floor((total * pct) / 100);
      setDiscountError("");
      setDiscounttype(amount);
      setDiscountDisplay(amount > 0 ? formatAmountInput(String(amount)) : "");
    },
    [total, maxSaleDiscountPercent],
  );

  const handlePaymentTypeChange = useCallback((next: PaymentType) => {
    setPaymentType(next);
    if (next === "cash") {
      setInstallmentCount(2);
      setInstallmentCalculation(null);
      installmentCalculationRef.current = null;
      setInstallmentCreditError("");
      setSelectedChequeIds([]);
    } else if (next === "installment") {
      setDiscounttype(0);
      setDiscountDisplay("");
      setDiscountPercentDisplay("");
      setDiscountError("");
      setSelectedChequeIds([]);
    } else if (next === "cheque") {
      setSelectedChequeIds([]);
      setSettlementMode("cash_all");
      setPaymentSplitError("");
    } else if (next === "mixed") {
      setSelectedChequeIds([]);
      setCardAmountInput("");
      setCashAmountInput("");
      setPaymentSplitError("");
    } else if (next === "debt") {
      setSelectedChequeIds([]);
    }
  }, []);

  const handleSettlementModeChange = useCallback(
    (mode: SettlementMode) => {
      setSettlementMode(mode);
      setPaymentSplitError("");
      if (mode === "split") {
        setCardAmountInput(moneyField(settlementTarget));
        setCashAmountInput(moneyField(0));
      }
    },
    [settlementTarget],
  );

  const saveProforma = useCallback(() => {
    if (!cart.length || savingProforma) return;
    const items = cart.map((item: any) => {
      const line: Record<string, unknown> = {
        name: String(item.name || "کالا"),
        quantity: item.quantity,
        sale_price: Number(item.sale_price) || 0,
        purchase_price: Number(item.purchase_price) || 0,
      };
      if (isProducedGoodItem(item)) {
        line.produced_good_id = Number(item.produced_good_id ?? item.id);
      } else if (isRawMaterialItem(item)) {
        line.raw_material_id = Number(item.raw_material_id ?? item.id);
      } else {
        line.product_id = Number(item.id);
      }
      if (item.size) line.size = item.size;
      if (item.color) line.color = item.color;
      return line;
    });
    setSavingProforma(true);
    void FetchWithJwtClient("POST", "/api/proforma-invoices", {
      phone: phone ? normalizeIranMobile(phone) : undefined,
      customer_name: customerName.trim() || undefined,
      discount_amount: discounttype > 0 ? discounttype : 0,
      items,
    }).then((res) => {
      setSavingProforma(false);
      if (!res || res.hasError) {
        toast.error(getApiErrorMessage(res, "ثبت پیش‌فاکتور انجام نشد"));
        return;
      }
      const created = (res?.data && !Array.isArray(res.data) ? res.data : res) as ProformaCartLoad;
      const savedId = Number(created?.id) || 0;
      const receipt = proformaToSaleReceipt(
        {
          id: savedId,
          phone: phone ? normalizeIranMobile(phone) : undefined,
          discount_amount: discounttype > 0 ? discounttype : 0,
          created_at: created?.created_at || new Date().toISOString(),
          items: items as ProformaCartLoad["items"],
        },
        getShopNameFromUser(),
      );
      setProformaPrintReceipt(receipt);
      setProformaPrintLabel(savedId ? `شماره پیش‌فاکتور: ${savedId}` : "");
      setProformaSavedOpen(true);
      clearOrRemoveActiveCart();
    }).catch(() => {
      setSavingProforma(false);
      toast.error("ثبت پیش‌فاکتور انجام نشد");
    });
  }, [cart, savingProforma, phone, customerName, discounttype, clearOrRemoveActiveCart]);

  const applyCartProfitPercent = useCallback((raw: string, commit = false) => {
    if (!cartProfitEnabledRef.current && parseProfitPercent(raw) > 0) return;
    const cleaned = raw.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
    const percent = cartProfitEnabledRef.current ? parseProfitPercent(cleaned) : 0;
    profitPercentRef.current = percent;
    setProfitPercentDisplay(commit ? (percent > 0 ? String(percent) : "") : cleaned);
    setCart((prevCart) => {
      const next = applyProfitToCartLines(prevCart, percent);
      setTotal(next.reduce((sum, item) => sum + Number(item.sale_price) * Number(item.quantity), 0));
      return next;
    });
  }, []);

  const posCartPanel = useMemo((): AdminMenuModeCartPanelProps => ({
    cart,
    total,
    formatNumber,
    onUpdateQuantity: updateQuantity,
    onSetQuantity: setCartItemQuantity,
    kgSalesEnabled,
    onRemoveItem: removeItemFromCart,
    onClearCart: clearMenuCart,
    cartCount,
    activeCartIndex,
    onSwitchCart: switchCart,
    onAddCart: addCartSlot,
    phone,
    phoneInputKey: `pos-phone-${activeCartIndex}`,
    onChangePhone,
    askCustomerName,
    customerName,
    onChangeCustomerName: setCustomerName,
    cartDiningModeEnabled,
    diningMode,
    onDiningModeChange: setDiningMode,
    cartOrderNoteEnabled,
    orderNote,
    onOrderNoteChange: setOrderNote,
    checkingCredit,
    credit,
    useCreditAmount,
    skipCreditEarn,
    showSkipCreditEarn: customerClubEnabled && loyaltyCreditEnabled,
    onSkipCreditEarnChange: setSkipCreditEarn,
    discounttype,
    discountDisplay,
    discountPercentDisplay,
    discountError,
    isDiscountFocused,
    onDiscountFocus: () => setIsDiscountFocused(true),
    onDiscountChange: (value: string) => {
      applyDiscountFromAmount(value);
    },
    onDiscountBlur: (value: string) => {
      setIsDiscountFocused(false);
      const numValue = parseAmountInput(value);
      if (numValue <= 0) {
        setDiscountDisplay("");
        setDiscountPercentDisplay("");
        setDiscounttype(0);
        setDiscountError("");
      } else {
        setDiscountDisplay(formatAmountInput(value));
      }
    },
    onDiscountPercentFocus: () => setIsDiscountPercentFocused(true),
    onDiscountPercentChange: (value: string) => {
      setIsDiscountPercentFocused(true);
      applyDiscountFromPercent(value);
    },
    onDiscountPercentBlur: (value: string) => {
      setIsDiscountPercentFocused(false);
      const cleaned = normalizeDiscountPercentInput(value);
      if (cleaned === "" || cleaned === "." || Number(cleaned) <= 0) {
        setDiscountPercentDisplay("");
        setDiscounttype(0);
        setDiscountDisplay("");
        setDiscountError("");
        return;
      }
      applyDiscountFromPercent(cleaned);
    },
    manualCartQuantityEnabled,
    cartProfitEnabled,
    profitPercentDisplay,
    onProfitPercentChange: (value: string) => applyCartProfitPercent(value),
    onProfitPercentBlur: (value: string) => applyCartProfitPercent(value, true),
    paymentType,
    onPaymentTypeChange: handlePaymentTypeChange,
    installmentCount,
    onInstallmentCountChange: setInstallmentCount,
    payableNow,
    settlementMode,
    onSettlementModeChange: handleSettlementModeChange,
    cardAmountInput,
    cashAmountInput,
    onCardAmountChange: handleCardAmountChange,
    onCashAmountChange: handleCashAmountChange,
    paymentSplitError,
    paymentFieldsValid,
    isSubmitting,
    onConfirm: confirm,
    proformaEnabled,
    savingProforma,
    onSaveProforma: saveProforma,
    calculatingInstallments,
    installmentCreditError,
    installmentCalculation,
    installmentPaymentEnabled,
    debtPaymentEnabled,
    chequePaymentEnabled,
    selectedChequeId,
    selectedChequeIds,
    onSelectedChequeIdsChange: setSelectedChequeIds,
    matchingCheques,
    loadingAvailableCheques,
    salePayableAmount,
    backPrice,
    chequeRemainder,
    selectedChequeAmount,
    mixedDebtResidual,
    mixedPaymentInvalid,
    onOpenCreateCheque: () => setChequeCreateOpen(true),
    salePriceEditEnabled,
    onSalePriceChange: setCartItemSalePrice,
    saleDateEditEnabled,
    saleDate,
    onSaleDateChange: (d) => setSaleDate(d ?? todayJalaliDateObject()),
    submitLabel: editingPurchaseId ? "جایگزینی فاکتور" : undefined,
    cartTitle: editingPurchaseId ? `ویرایش #${editingPurchaseId}` : undefined,
    clearLabel: editingPurchaseId ? "لغو ویرایش" : undefined,
  }), [
    cart,
    total,
    updateQuantity,
    setCartItemQuantity,
    kgSalesEnabled,
    removeItemFromCart,
    clearMenuCart,
    cartCount,
    activeCartIndex,
    switchCart,
    addCartSlot,
    phone,
    customerName,
    askCustomerName,
    cartDiningModeEnabled,
    diningMode,
    cartOrderNoteEnabled,
    orderNote,
    onChangePhone,
    checkingCredit,
    credit,
    useCreditAmount,
    skipCreditEarn,
    customerClubEnabled,
    loyaltyCreditEnabled,
    discounttype,
    discountDisplay,
    discountPercentDisplay,
    discountError,
    isDiscountFocused,
    applyDiscountFromAmount,
    applyDiscountFromPercent,
    isDiscountPercentFocused,
    handlePaymentTypeChange,
    handleSettlementModeChange,
    paymentType,
    installmentCount,
    payableNow,
    settlementMode,
    cardAmountInput,
    cashAmountInput,
    handleCardAmountChange,
    handleCashAmountChange,
    paymentSplitError,
    paymentFieldsValid,
    isSubmitting,
    confirm,
    proformaEnabled,
    savingProforma,
    saveProforma,
    calculatingInstallments,
    installmentCreditError,
    installmentCalculation,
    installmentPaymentEnabled,
    debtPaymentEnabled,
    chequePaymentEnabled,
    selectedChequeId,
    selectedChequeIds,
    matchingCheques,
    loadingAvailableCheques,
    salePayableAmount,
    backPrice,
    chequeRemainder,
    selectedChequeAmount,
    mixedDebtResidual,
    mixedPaymentInvalid,
    salePriceEditEnabled,
    manualCartQuantityEnabled,
    cartProfitEnabled,
    profitPercentDisplay,
    applyCartProfitPercent,
    setCartItemSalePrice,
    saleDateEditEnabled,
    saleDate,
    formatNumber,
    editingPurchaseId,
    settlementTarget,
  ]);



  return (
    <Box sx={{ position: 'relative', minHeight: '100vh', direction: "rtl", background: "var(--admin-bg-gradient)" }}>
      <Container maxWidth={typedSaleListMode ? false : "xl"} sx={{ padding: typedSaleListMode ? { xs: '6px 8px', md: '4px 12px 8px' } : { xs: '6px 10px', md: '4px 24px 24px' }, paddingBottom: typedSaleListMode ? { xs: '96px', md: '12px' } : { xs: '140px', md: '56px' } }}>

        {editingPurchaseId ? (
          <Box
            sx={{
              backgroundColor: "var(--admin-warning-banner-bg)",
              border: "1px solid var(--admin-warning-banner-border)",
              color: "var(--admin-warning-banner-text)",
              padding: { xs: "10px 12px", md: "12px 16px" },
              borderRadius: "12px",
              marginBottom: { xs: "12px", md: "16px" },
            }}
          >
            <Typography sx={{ fontSize: { xs: 12, md: 14 }, fontWeight: 700, mb: editPayableDelta != null ? 1 : 0 }}>
              ویرایش فاکتور #{editingPurchaseId}
              {editHasReturns ? " — برگشت‌های قبلی این فاکتور هم برگردانده می‌شود." : ""}
            </Typography>
            {editPayableDelta != null && editOriginalPayable != null ? (
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: { xs: 1, md: 2 },
                  alignItems: "center",
                }}
              >
                <Typography sx={{ fontSize: { xs: 12, md: 13 }, fontWeight: 600 }}>
                  مبلغ قبلی: {formatNumber(editOriginalPayable)} تومان
                </Typography>
                <Typography sx={{ fontSize: { xs: 12, md: 13 }, fontWeight: 600 }}>
                  مبلغ جدید: {formatNumber(salePayableAmount)} تومان
                </Typography>
                <Typography
                  sx={{
                    fontSize: { xs: 13, md: 14 },
                    fontWeight: 800,
                    color:
                      editPayableDelta > 0
                        ? "var(--admin-success, #15803d)"
                        : editPayableDelta < 0
                          ? "var(--admin-error, #b91c1c)"
                          : "inherit",
                  }}
                >
                  {editPayableDelta > 0
                    ? `باید از مشتری بگیرید: ${formatNumber(editPayableDelta)} تومان`
                    : editPayableDelta < 0
                      ? `باید به مشتری بدهید: ${formatNumber(Math.abs(editPayableDelta))} تومان`
                      : "مبلغ قابل‌پرداخت تغییری نکرده است"}
                </Typography>
              </Box>
            ) : null}
          </Box>
        ) : null}

        {/* Offline / Pending — یک خط فشرده */}
        {(!effectiveOnline || pendingPurchases.length > 0) && (
          <Box
            sx={{
              backgroundColor: !effectiveOnline ? "var(--admin-warning)" : "var(--admin-online)",
              color: "var(--admin-text)",
              padding: { xs: "6px 10px", md: "8px 14px" },
              borderRadius: { xs: "8px", md: "12px" },
              marginBottom: { xs: "12px", md: "16px" },
              display: "flex",
              alignItems: "center",
              gap: { xs: 0.75, md: 1 },
              flexWrap: "nowrap",
              overflow: "hidden",
            }}
          >
            {!effectiveOnline && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.75,
                  minWidth: 0,
                  flex: "1 1 auto",
                }}
              >
                <CloudOffIcon sx={{ fontSize: { xs: 16, md: 20 }, flexShrink: 0 }} />
                <Typography
                  noWrap
                  sx={{
                    fontSize: { xs: "11px", md: "13px" },
                    fontWeight: 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  حالت Offline - خریدها در صف ثبت قرار می‌گیرند
                </Typography>
              </Box>
            )}

            {effectiveOnline && pendingPurchases.length > 0 && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.75,
                  minWidth: 0,
                  flex: "1 1 auto",
                }}
              >
                <CloudQueueIcon sx={{ fontSize: { xs: 16, md: 20 }, flexShrink: 0 }} />
                <Typography
                  noWrap
                  sx={{ fontSize: { xs: "11px", md: "13px" }, fontWeight: 600 }}
                >
                  {pendingPurchases.length} خرید در صف ثبت
                  {isSyncing ? " (همگام‌سازی...)" : ""}
                </Typography>
              </Box>
            )}

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                flexShrink: 0,
                ml: "auto",
              }}
            >
              {!effectiveOnline && (
                <Button
                  size="small"
                  variant="text"
                  onClick={checkNetworkSpeed}
                  disabled={isCheckingNetworkSpeed}
                  sx={{
                    minWidth: 0,
                    px: { xs: 1, md: 1.5 },
                    py: 0.35,
                    bgcolor: "#ffffff",
                    color: "#b45309",
                    fontWeight: 700,
                    fontSize: { xs: "10px", md: "12px" },
                    whiteSpace: "nowrap",
                    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.18)",
                    "&:hover": { bgcolor: "rgba(255, 255, 255, 0.88)" },
                    "&.Mui-disabled": { bgcolor: "rgba(255, 255, 255, 0.7)", color: "#b45309" },
                  }}
                >
                  {isCheckingNetworkSpeed ? "..." : "بررسی شبکه"}
                </Button>
              )}

              {pendingPurchases.length > 0 && (
                <Button
                  size="small"
                  variant="text"
                  onClick={() => router.push("/admin/pending-purchases")}
                  sx={{
                    minWidth: 0,
                    px: { xs: 1, md: 1.5 },
                    py: 0.35,
                    bgcolor: "#ffffff",
                    color: !effectiveOnline ? "#b45309" : "#1565c0",
                    fontWeight: 700,
                    fontSize: { xs: "10px", md: "12px" },
                    whiteSpace: "nowrap",
                    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.18)",
                    "&:hover": { bgcolor: "rgba(255, 255, 255, 0.88)" },
                  }}
                >
                  مشاهده صف
                  {pendingPurchases.length > 0 ? ` (${pendingPurchases.length})` : ""}
                </Button>
              )}

              {effectiveOnline && pendingPurchases.length > 0 && !isSyncing && (
                <IconButton
                  size="small"
                  onClick={syncPendingPurchases}
                  aria-label="همگام‌سازی صف"
                  sx={{
                    color: "var(--admin-text)",
                    backgroundColor: "rgba(255,255,255,0.2)",
                    p: 0.5,
                    "&:hover": { backgroundColor: "rgba(255,255,255,0.35)" },
                  }}
                >
                  <SyncIcon sx={{ fontSize: { xs: 16, md: 18 } }} />
                </IconButton>
              )}
              {isSyncing && (
                <CircularProgress size={16} sx={{ color: "var(--admin-text)" }} />
              )}
            </Box>
          </Box>
        )}

        {typedSaleListMode ? (
          <AdminTypedSaleListView
            products={items}
            onAddProduct={addProductFromSaleGrid}
            onProductUpdated={handleMenuProductUpdated}
            formatNumber={formatNumber}
            cartPanel={posCartPanel}
          />
        ) : menuMode ? (
          <AdminMenuModeView
            products={items}
            onAddProduct={addProductFromSaleGrid}
            onProductUpdated={handleMenuProductUpdated}
            formatNumber={formatNumber}
            cartPanel={posCartPanel}
            classicPosMode={classicPosMode}
          />
        ) : classicPosMode ? (
          <AdminClassicPosView
            cartPanel={posCartPanel}
            onOpenScanner={handleOpenModal}
          />
        ) : (
        <Grid container spacing={2} sx={{ maxWidth: { md: "1400px" }, margin: { md: "0 auto" } }}>
          {/* Cart Items */}
          <Grid item xs={12} md={(cart.length > 0 || cartCount > 1) ? 8 : 12}>
            {cart.length > 0 ? (
              <Box sx={{ marginBottom: { xs: "12px", md: "0" } }}>
                <TableContainer 
                  component={Paper} 
                  sx={adminCartTableContainerSx}
                >
                  <Table aria-label="shopping table" size="small" sx={{
                "& .MuiTableCell-root": {
                  fontSize: { xs: "12px", md: "16px" },
                  padding: { xs: "8px 12px", md: "16px 24px" }
                }
              }}>
                    <TableHead>
                      <TableRow>
                        <StyledTableCell align="right" sx={{ ...adminCartTableHeadCellSx, fontSize: { xs: "13px", md: "17px" }, padding: { xs: "12px 16px", md: "18px 28px" } }}>
                          کالا
                        </StyledTableCell>
                        <StyledTableCell align="right" sx={{ ...adminCartTableHeadCellSx, fontSize: { xs: "13px", md: "17px" }, padding: { xs: "12px 16px", md: "18px 28px" } }}>
                          قیمت
                        </StyledTableCell>
                        <StyledTableCell align="right" sx={{ ...adminCartTableHeadCellSx, fontSize: { xs: "13px", md: "17px" }, padding: { xs: "12px 16px", md: "18px 28px" } }}>
                          تعداد
                        </StyledTableCell>
                        <StyledTableCell align="right" sx={{ ...adminCartTableHeadCellSx, fontSize: { xs: "13px", md: "17px" }, padding: { xs: "12px 16px", md: "18px 28px" } }}>
                          حذف
                        </StyledTableCell>
                      </TableRow>
                    </TableHead>
                <TableBody>
                  {cart.map((item) => (
                    <StyledTableRow 
                      key={catalogItemKey(item)}
                      sx={{
                        ...adminCartTableRowSx,
                        "&:hover": {
                          ...adminCartTableRowSx["&:hover"],
                          transform: "translateX(-4px)",
                        },
                      }}
                    >
                      <StyledTableCell align="right" component="th" scope="row" sx={{ 
                        width: "40%", 
                        whiteSpace: 'nowrap', 
                        color: "var(--admin-text)", 
                        fontSize: { xs: "12px", md: "16px" },
                        padding: { xs: "8px 12px", md: "16px 24px" }
                      }}>
                        {item.name}
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ 
                        padding: { xs: "8px 12px", md: "16px 24px" }
                      }}>
                        {salePriceEditEnabled ? (
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, alignItems: "flex-end", minWidth: 120 }}>
                            <TextField
                              size="small"
                              value={String(item.sale_price ?? "")}
                              onChange={(e) => setCartItemSalePrice(catalogItemKey(item), e.target.value)}
                              inputProps={{ inputMode: "numeric", style: { textAlign: "right", direction: "ltr" } }}
                              sx={{
                                width: { xs: 110, md: 140 },
                                "& .MuiOutlinedInput-root": {
                                  backgroundColor: "var(--admin-surface-alt)",
                                  color: "var(--admin-accent)",
                                  fontWeight: 600,
                                  "& fieldset": { borderColor: "var(--admin-border)" },
                                  "&:hover fieldset": { borderColor: "var(--admin-accent)" },
                                  "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
                                },
                                "& .MuiInputBase-input": {
                                  fontSize: { xs: "12px", md: "14px" },
                                  py: 0.75,
                                },
                              }}
                            />
                            {item.default_sale_price != null &&
                              Number(item.sale_price) !== Number(item.default_sale_price) && (
                              <Typography sx={{ fontSize: "10px", color: "var(--admin-warning)" }}>
                                پیش‌فرض: {formatNumber(Number(item.default_sale_price))}
                              </Typography>
                            )}
                            {kgSalesEnabled && isMeasuredProduct(item) && (
                              <Typography sx={{ fontSize: "10px", color: "var(--admin-text-muted)" }}>
                                {getPriceUnitLabel(item)}
                              </Typography>
                            )}
                          </Box>
                        ) : item.has_discount ? (
                          <Box sx={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-end" }}>
                            <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: "11px", textDecoration: "line-through" }}>
                              {formatNumber(Number(item.original_sale_price))} تومان
                            </Typography>
                            <Box sx={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <Typography sx={{ color: "var(--admin-accent)", fontSize: { xs: "12px", md: "16px" }, fontWeight: "600" }}>
                                {formatNumber(Number(item.sale_price))} تومان
                              </Typography>
                              <Typography sx={{ 
                                color: "var(--admin-warning-strong)", 
                                fontSize: "10px", 
                                fontWeight: "600",
                                backgroundColor: "var(--admin-warning-bg)",
                                padding: "2px 6px",
                                borderRadius: "4px"
                              }}>
                                {formatNumber(Number(item.discount_percent))}%
                              </Typography>
                            </Box>
                          </Box>
                        ) : (
                          <Typography sx={{ color: "var(--admin-accent)", fontWeight: "600", fontSize: { xs: "14px", md: "19px" } }}>
                            {formatNumber(Number(item.sale_price))} تومان
                          </Typography>
                        )}
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ color: "var(--admin-text)", padding: { xs: "8px 12px", md: "16px 24px" } }}>
                        <CartQuantityControl
                          item={item}
                          kgSalesEnabled={kgSalesEnabled}
                          onChange={setCartItemQuantity}
                          manualEntry={manualCartQuantityEnabled}
                        />
                      </StyledTableCell>
                      <StyledTableCell align="right" sx={{ padding: { xs: "8px 12px", md: "16px 24px" } }}>
                        <IconButton 
                          onClick={() => removeItemFromCart(catalogItemKey(item))} 
                          sx={{ 
                            color: "var(--admin-error)",
                            padding: { xs: "4px", md: "8px" },
                            "&:hover": { 
                              backgroundColor: "var(--admin-error-bg)",
                              transform: "scale(1.1)"
                            }
                          }}
                        >
                          <DeleteIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                        </IconButton>
                      </StyledTableCell>
                    </StyledTableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
            ) : backPrice > 0 ? (
              <Card
                sx={{
                  backgroundColor: "var(--admin-cart-surface)",
                  borderRadius: { xs: "16px", md: "20px" },
                  border: "1px solid var(--admin-success-border)",
                  marginBottom: { xs: "12px", md: "0" },
                }}
              >
                <CardContent sx={{ textAlign: "center", padding: { xs: "24px", md: "40px" } }}>
                  <CheckCircleIcon sx={{ fontSize: { xs: 48, md: 64 }, color: "var(--admin-success-soft)", mb: 1.5 }} />
                  <Typography sx={{ color: "var(--admin-success-soft)", fontSize: { xs: "15px", md: "18px" }, fontWeight: 600 }}>
                    کالا با موفقیت برگشت خورد
                  </Typography>
                  <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: { xs: "12px", md: "14px" }, mt: 1 }}>
                    منتظر کالای جدید هستید
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              <Box sx={{ marginBottom: { xs: "12px", md: 0 } }}>
                <Grid container spacing={{ xs: 1.5, md: 2 }} alignItems="stretch">
                  <Grid item xs={12} md={6}>
                    <Card
                      sx={{
                        height: "100%",
                        background: "var(--admin-dashboard-card-bg)",
                        borderRadius: { xs: "16px", md: "20px" },
                        border: "1px solid var(--admin-accent-border)",
                        overflow: "hidden",
                      }}
                    >
                      <CardContent sx={{ padding: { xs: "16px", md: "20px" }, height: "100%" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: { xs: 1.5, md: 2 } }}>
                          <TodayIcon sx={{ color: "var(--admin-accent)", fontSize: { xs: 22, md: 26 } }} />
                          <Box sx={{ flex: 1 }}>
                            <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: { xs: "15px", md: "17px" } }}>
                              {todayDashboard?.dateKey === getLocalDateKey()
                                ? "عملکرد امروز"
                                : "آخرین آمار فروش"}
                            </Typography>
                            <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: { xs: "11px", md: "12px" } }}>
                              {todayDashboard
                                ? "برای بروزرسانی آمار، دکمه رفرش را بزنید"
                                : "پس از اولین فروش امروز اینجا نمایش داده می‌شود"}
                            </Typography>
                          </Box>
                          <Tooltip title="بروزرسانی آمار فروش">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => void refreshShopDashboard()}
                                disabled={isRefreshingDashboard}
                                sx={{ color: "var(--admin-accent)" }}
                                aria-label="بروزرسانی آمار فروش"
                              >
                                {isRefreshingDashboard ? (
                                  <CircularProgress size={20} color="inherit" />
                                ) : (
                                  <RefreshIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Box>

                        <Grid container spacing={{ xs: 1.25, md: 1.5 }}>
                          {[
                            
                            {
                              icon: <AttachMoneyIcon sx={{ fontSize: 20 }} />,
                              label: "مبلغ فروش",
                              value: todayDashboard ? formatNumber(todayDashboard.totalSales) : "—",
                              suffix: "تومان",
                              gradient: "linear-gradient(135deg,rgb(52, 185, 97) 0%,rgb(45, 128, 84) 100%)",
                            },
                            {
                              icon: <TrendingUpIcon sx={{ fontSize: 20 }} />,
                              label: "سود امروز",
                              value: todayDashboard ? formatNumber(todayDashboard.totalProfit) : "—",
                              suffix: "تومان",
                              gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                            },
                            {
                              icon: <CategoryIcon sx={{ fontSize: 20 }} />,
                              label: "تعداد کالا",
                              value: productsCount > 0 ? formatNumber(productsCount) : "—",
                              suffix: productsCount > 0 ? "عدد" : "",
                              gradient: "var(--admin-title-gradient)",
                            },
                            {
                              icon: <Inventory2Icon sx={{ fontSize: 20 }} />,
                              label: "ارزش کل انبار",
                              value: todayDashboard ? formatNumber(todayDashboard.inventorySaleValue) : "—",
                              suffix: "تومان",
                              gradient: "linear-gradient(135deg, #4facfe 0%,rgb(13, 76, 80) 100%)",
                            },
                            ...(todayDashboard &&
                            (todayDashboard.debtsCollected != null ||
                              todayDashboard.uncollectedDebts != null)
                              ? [
                                  {
                                    icon: <AccountBalanceWalletIcon sx={{ fontSize: 20 }} />,
                                    label: "وصول نسیه",
                                    value: formatNumber(todayDashboard.debtsCollected ?? 0),
                                    suffix: "تومان",
                                    gradient: "linear-gradient(135deg, var(--admin-warning) 0%, var(--admin-warning-hover) 100%)",
                                  },
                                  {
                                    icon: <WarningIcon sx={{ fontSize: 20 }} />,
                                    label: "بدهی باز",
                                    value: formatNumber(todayDashboard.uncollectedDebts ?? 0),
                                    suffix: "تومان",
                                    gradient: "linear-gradient(135deg, #ef5350 0%, #c62828 100%)",
                                  },
                                ]
                              : []),
                          ].map((stat) => (
                            <Grid item xs={6} key={stat.label}>
                              <Box
                                sx={{
                                  p: { xs: 1.25, md: 1.5 },
                                  borderRadius: "12px",
                                  background: stat.gradient,
                                  minHeight: { xs: 88, md: 96 },
                                  display: "flex",
                                  flexDirection: "column",
                                  justifyContent: "space-between",
                                }}
                              >
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "var(--admin-stat-on-gradient)" }}>
                                  {stat.icon}
                                  <Typography sx={{ fontSize: { xs: "10px", md: "11px" }, fontWeight: 500, color: "var(--admin-stat-on-gradient)" }}>
                                    {stat.label}
                                  </Typography>
                                </Box>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "baseline",
                                    justifyContent: "space-between",
                                    gap: 0.75,
                                    width: "100%",
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      color: "var(--admin-stat-on-gradient)",
                                      fontWeight: 700,
                                      fontSize: {
                                        xs: stat.value === "—" ? "18px" : "15px",
                                        md: stat.value === "—" ? "22px" : "17px",
                                      },
                                      lineHeight: 1.3,
                                      wordBreak: "break-word",
                                    }}
                                  >
                                    {stat.value}
                                  </Typography>
                                  {stat.suffix && stat.value !== "—" && (
                                    <Typography
                                      sx={{
                                        color: "rgba(255,255,255,0.85)",
                                        fontSize: { xs: "10px", md: "11px" },
                                        fontWeight: 500,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {stat.suffix}
                                    </Typography>
                                  )}
                                </Box>
                              </Box>
                            </Grid>
                          ))}
                        </Grid>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Card
                      sx={{
                        height: "100%",
                        background: "var(--admin-dashboard-chart-bg)",
                        borderRadius: { xs: "16px", md: "20px" },
                        border: "1px solid var(--admin-accent-border)",
                        overflow: "hidden",
                      }}
                    >
                      <CardContent sx={{ padding: { xs: "16px", md: "20px" }, height: "100%" }}>
                        <SalesByDayChart
                          data={salesByDay}
                          formatNumber={formatNumber}
                          onRefresh={() => void refreshShopDashboard()}
                          isRefreshing={isRefreshingDashboard}
                        />
                      </CardContent>
                    </Card>
                  </Grid>

                  {showProductListOnMainPage && (
                    <Grid item xs={12} sx={{ display: { xs: "block", md: "none" } }}>
                      <SaleProductListPanel
                        variant="embedded"
                        products={items}
                        onAddProduct={addProductToCart}
                        formatNumber={formatNumber}
                      />
                    </Grid>
                  )}

                  {/* <Grid item xs={12}>
                    <Box
                      sx={{
                        p: { xs: 1.25, md: 1.5 },
                        borderRadius: "12px",
                        backgroundColor: "rgba(120, 181, 104, 0.08)",
                        border: "1px dashed rgba(120, 181, 104, 0.35)",
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                      }}
                    >
                      <AddCircleOutlineIcon sx={{ color: "var(--admin-accent)", fontSize: { xs: 22, md: 24 } }} />
                      <Typography sx={{ color: "var(--admin-text-muted)", fontSize: { xs: "12px", md: "13px" } }}>
                        برای شروع فروش، بارکد را اسکن کنید یا دکمه{" "}
                        <Box component="span" sx={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                          +
                        </Box>{" "}
                        را بزنید
                      </Typography>
                    </Box>
                  </Grid> */}

                  <Grid item xs={12}>
                    <Box
                      sx={{
                        mt: { xs: 1.5, md: 2 },
                        mb: "15px",
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        alignItems: "stretch",
                        gap: { xs: 1, sm: 1.5 },
                      }}
                    >
                      <Card
                        id="register-user"
                        sx={{
                          width: { xs: "100%", sm: "33.333%" },
                          flexShrink: 0,
                          backgroundColor: "var(--admin-surface)",
                          borderRadius: "12px",
                          border: "1px solid var(--admin-border)",
                          boxShadow: "none",
                        }}
                      >
                        <CardContent sx={{ py: 1.25, px: 1.5, "&:last-child": { pb: 1.25 } }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.75 }}>
                            <PersonAddIcon sx={{ color: "var(--admin-accent)", fontSize: 18 }} />
                            <Typography sx={{ color: "var(--admin-text)", fontWeight: 600, fontSize: "13px" }}>
                              ثبت مشتری جدید
                            </Typography>
                          </Box>
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                            {askCustomerName ? (
                              <TextField
                                value={registerName}
                                onChange={(e) => setRegisterName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !isRegisteringUser) {
                                    e.preventDefault();
                                    handleRegisterUser();
                                  }
                                }}
                                placeholder="نام مشتری"
                                size="small"
                                fullWidth
                                sx={{
                                  "& .MuiOutlinedInput-root": {
                                    backgroundColor: "var(--admin-surface-alt)",
                                    color: "var(--admin-text)",
                                    borderRadius: "10px",
                                    height: 36,
                                    "& fieldset": { borderColor: "var(--admin-border)" },
                                    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
                                    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
                                  },
                                  "& .MuiInputBase-input": {
                                    color: "var(--admin-text)",
                                    fontSize: "12px",
                                  },
                                }}
                              />
                            ) : null}
                            <Box sx={{ display: "flex", gap: 0.75, alignItems: "center" }}>
                            <TextField
                              value={registerPhone}
                              onChange={(e) => {
                                const numericValue = e.target.value.replace(/[^\d]/g, "").slice(0, 11);
                                setRegisterPhone(numericValue);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !isRegisteringUser) {
                                  e.preventDefault();
                                  handleRegisterUser();
                                }
                              }}
                              placeholder="09xxxxxxxxx"
                              type="tel"
                              size="small"
                              fullWidth
                              sx={{
                                "& .MuiOutlinedInput-root": {
                                  backgroundColor: "var(--admin-surface-alt)",
                                  color: "var(--admin-text)",
                                  borderRadius: "10px",
                                  height: 36,
                                  "& fieldset": { borderColor: "var(--admin-border)" },
                                  "&:hover fieldset": { borderColor: "var(--admin-accent)" },
                                  "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
                                },
                                "& .MuiInputBase-input": {
                                  color: "var(--admin-text)",
                                  fontSize: "12px",
                                  textAlign: "left",
                                  direction: "ltr",
                                },
                              }}
                            />
                            <Button
                              type="button"
                              onClick={handleRegisterUser}
                              disabled={isRegisteringUser || registerPhone.length !== 11}
                              variant="contained"
                              size="small"
                              sx={{
                                flexShrink: 0,
                                minWidth: 56,
                                height: 36,
                                fontSize: "12px",
                                fontWeight: 700,
                                background: "linear-gradient(135deg, var(--admin-accent) 0%, var(--admin-accent-hover) 100%)",
                              }}
                            >
                              {isRegisteringUser ? "..." : "ثبت"}
                            </Button>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>

                      <Card
                        sx={{
                          flex: 1,
                          backgroundColor: "var(--admin-surface)",
                          borderRadius: "12px",
                          border: "1px solid var(--admin-border)",
                          boxShadow: "none",
                        }}
                      >
                        <CardContent sx={{ py: 1.25, px: 1.5, "&:last-child": { pb: 1.25 } }}>
                          <Typography
                            sx={{
                              color: "var(--admin-text)",
                              fontWeight: 600,
                              fontSize: "13px",
                              mb: 1,
                            }}
                          >
                            تماس با پشتیبانی
                          </Typography>
                          <Box sx={{ display: "flex", gap: 0.75 }}>
                            <Button
                              component="a"
                              href={`tel:${SUPPORT_PHONE}`}
                              variant="contained"
                              size="small"
                              
                              sx={{
                                flex: 1,
                                height: 36,
                                fontSize: "11px",
                                fontWeight: 600,
                                borderRadius: "10px",
                                textDecoration: "none",
                                background: "linear-gradient(135deg, #43a047 0%, #2e7d32 100%)",
                                "& .MuiButton-startIcon": { mr: 0.5, ml: 0 },
                              }}
                            >
                              تماس
                            </Button>
                            <Button
                              component="a"
                              href={BALE_PROFILE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="contained"
                              size="small"
                              
                              sx={{
                                flex: 1,
                                height: 36,
                                fontSize: "11px",
                                fontWeight: 600,
                                borderRadius: "10px",
                                textDecoration: "none",
                                background: "linear-gradient(135deg, #00b894 0%, #008f72 100%)",
                                "& .MuiButton-startIcon": { mr: 0.5, ml: 0 },
                              }}
                            >
                              بله
                            </Button>
                            <Button
                              component="a"
                              href={RUBIKA_PROFILE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="contained"
                              size="small"
                              sx={{
                                flex: 1,
                                height: 36,
                                fontSize: "11px",
                                fontWeight: 600,
                                borderRadius: "10px",
                                textDecoration: "none",
                                background: "linear-gradient(135deg, #e91e63 0%, #c2185b 100%)",
                              }}
                            >
                              روبیکا
                            </Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            )}
          </Grid>

          {/* Total and Submit - Desktop Sidebar */}
          {(cart.length > 0 || cartCount > 1) && (
            <Grid item xs={12} md={4}>
              <Box sx={{ position: { md: "sticky" }, top: { md: "4px" }, pb: { xs: 2, md: 1.5 } }}>
                {/* Phone Number Input */}
                <Card sx={{ 
                  backgroundColor: "var(--admin-surface)", 
                  borderRadius: { xs: "12px", md: "14px" },
                  marginBottom: { xs: "10px", md: "12px" },
                  border: "1px solid var(--admin-border)",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    border: "1px solid var(--admin-accent-border)",
                    transform: "translateY(-1px)",
                  }
                }}>
                  <CardContent sx={{ padding: { xs: "8px 8px 4px", md: "10px 12px 5px" }, display: "flex", flexDirection: "column", gap: 0.5 }}>
                    <MultiCartToolbar
                      cartCount={cartCount}
                      activeIndex={activeCartIndex}
                      onSwitch={switchCart}
                      onAdd={addCartSlot}
                      onClearOrRemove={clearMenuCart}
                    />
                    <PhoneNumberInput
                      key={`phone-${activeCartIndex}`}
                      name="phone"
                      defaultValue={phone}
                      onChange={onChangePhone}
                      size="small"
                      sx={{
                        width: '100%',
                        "& .MuiOutlinedInput-root": {
                          backgroundColor: "var(--admin-surface-alt)",
                          color: "var(--admin-text)",
                          "& fieldset": {
                            borderColor: "var(--admin-border)",
                          },
                          "&:hover fieldset": {
                            borderColor: "var(--admin-accent)",
                          },
                          "&.Mui-focused fieldset": {
                            borderColor: "var(--admin-accent)",
                          },
                        },
                        "& .MuiInputBase-input": {
                          color: "var(--admin-text)",
                          fontSize: { xs: "12px", md: "13px" },
                          padding: { xs: "8px 10px", md: "10px 12px" },
                        },
                      }}
                    />
                    {askCustomerName ? (
                      <TextField
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="نام مشتری"
                        size="small"
                        fullWidth
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "var(--admin-surface-alt)",
                            color: "var(--admin-text)",
                            "& fieldset": { borderColor: "var(--admin-border)" },
                          },
                          "& .MuiInputBase-input": {
                            color: "var(--admin-text)",
                            fontSize: { xs: "12px", md: "13px" },
                            padding: { xs: "8px 10px", md: "10px 12px" },
                          },
                        }}
                      />
                    ) : null}
                    {cartDiningModeEnabled ? (
                      <PosSegmentButtons
                        dense
                        columns={2}
                        value={diningMode}
                        onChange={setDiningMode}
                        options={[
                          { value: "hall", label: "سالن" },
                          { value: "takeaway", label: "بیرون‌بر" },
                        ]}
                      />
                    ) : null}
                    {cartOrderNoteEnabled ? (
                      <TextField
                        value={orderNote}
                        onChange={(e) => setOrderNote(e.target.value)}
                        placeholder="توضیحات سفارش"
                        size="small"
                        fullWidth
                        multiline
                        minRows={1}
                        maxRows={3}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            backgroundColor: "var(--admin-surface-alt)",
                            color: "var(--admin-text)",
                            "& fieldset": { borderColor: "var(--admin-border)" },
                          },
                          "& .MuiInputBase-input": {
                            color: "var(--admin-text)",
                            fontSize: { xs: "12px", md: "13px" },
                            padding: { xs: "8px 10px", md: "10px 12px" },
                          },
                        }}
                      />
                    ) : null}
                    {saleDateEditEnabled && (
                      <Box>
                        <Box
                          sx={{
                            ...chequeDatePickerBoxSx,
                            "& .rmdp-portal": { zIndex: `${CHEQUE_DATE_PICKER_Z} !important` },
                          }}
                        >
                          <DatePicker
                            value={saleDate}
                            onChange={(d) =>
                              setSaleDate(d && !Array.isArray(d) ? (d as DateObject) : todayJalaliDateObject())
                            }
                            calendar={persian}
                            locale={persian_fa}
                            calendarPosition="bottom-right"
                            format="YYYY/MM/DD"
                            containerStyle={{ width: "100%" }}
                            inputClass="rmdp-input"
                            placeholder="تاریخ فروش"
                          />
                        </Box>
                      </Box>
                    )}
                    {checkingCredit && (
                      <Typography sx={{ 
                        color: "var(--admin-text-muted)", 
                        fontSize: { xs: "10px", md: "12px" }, 
                      }}>
                        در حال بررسی اعتبار...
                      </Typography>
                    )}
                    {!checkingCredit && credit > 0 && (
                      <Box sx={{ 
                        padding: { xs: "6px", md: "8px" }, 
                        backgroundColor: "var(--admin-surface-alt)", 
                        borderRadius: { xs: "6px", md: "8px" } 
                      }}>
                        <Typography sx={{ 
                          color: "var(--admin-accent)", 
                          fontSize: { xs: "11px", md: "13px" }
                        }}>
                          اعتبار: {formatNumber(credit)} تومان
                        </Typography>
                      </Box>
                    )}
                    {customerClubEnabled && loyaltyCreditEnabled && phone.trim() !== "" ? (
                      <FormControlLabel
                        control={
                          <Switch
                            size="small"
                            checked={skipCreditEarn}
                            onChange={(e) => setSkipCreditEarn(e.target.checked)}
                          />
                        }
                        label={
                          <Typography sx={{ fontSize: { xs: "11px", md: "12px" }, color: "var(--admin-text)" }}>
                            بدون افزایش اعتبار
                          </Typography>
                        }
                        sx={{ m: 0, mt: 0.5 }}
                      />
                    ) : null}
                  </CardContent>
                  {(paymentType !== 'installment' || cartProfitEnabled) && (
                    <CardContent sx={{ padding: { xs: "4px 8px", md: "5px 12px" } }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: { xs: 0.75, md: 1 },
                          flexWrap: "wrap",
                        }}
                      >
                        {paymentType !== "installment" ? (
                        <Typography
                          sx={{
                            color: "var(--admin-text)",
                            fontSize: { xs: "12px", md: "13px" },
                            fontWeight: 600,
                            flexShrink: 0,
                          }}
                        >
                          تخفیف
                        </Typography>
                        ) : null}
                        {paymentType !== "installment" ? (
                        <>
                        <TextField
                          value={discountPercentDisplay}
                          onFocus={() => setIsDiscountPercentFocused(true)}
                          onChange={(e) => {
                            setIsDiscountPercentFocused(true);
                            applyDiscountFromPercent(e.target.value);
                          }}
                          onBlur={(e) => {
                            setIsDiscountPercentFocused(false);
                            const cleaned = normalizeDiscountPercentInput(e.target.value);
                            if (cleaned === "" || cleaned === "." || Number(cleaned) <= 0) {
                              setDiscountPercentDisplay("");
                              setDiscounttype(0);
                              setDiscountDisplay("");
                              setDiscountError("");
                            } else {
                              applyDiscountFromPercent(cleaned);
                            }
                          }}
                          placeholder="درصد"
                          type="text"
                          size="small"
                          inputMode="decimal"
                          error={!!discountError}
                          sx={{
                            flex: "0 0 72px",
                            width: 72,
                            "& .MuiOutlinedInput-root": {
                              backgroundColor: "var(--admin-surface-alt)",
                              color: "var(--admin-text)",
                              "& fieldset": {
                                borderColor: discountError ? "var(--admin-error)" : "var(--admin-border)",
                              },
                            },
                            "& .MuiInputBase-input": {
                              color: "var(--admin-text)",
                              fontSize: { xs: "12px", md: "13px" },
                              padding: { xs: "8px 10px", md: "10px 12px" },
                              textAlign: "center",
                              direction: "ltr",
                            },
                            "& .MuiInputBase-input::placeholder": {
                              color: "var(--admin-text-secondary)",
                              opacity: 1,
                            },
                          }}
                        />
                        <TextField
                          value={discountDisplay}
                          onChange={(e) => applyDiscountFromAmount(e.target.value)}
                          onFocus={() => {
                            setIsDiscountFocused(true);
                          }}
                          onBlur={(e) => {
                            setIsDiscountFocused(false);
                            const numValue = parseAmountInput(e.target.value);
                            if (numValue <= 0) {
                              setDiscountDisplay("");
                              setDiscountPercentDisplay("");
                              setDiscounttype(0);
                              setDiscountError("");
                            } else {
                              setDiscountDisplay(formatAmountInput(e.target.value));
                            }
                          }}
                          placeholder="مبلغ"
                          type="text"
                          size="small"
                          error={!!discountError}
                          helperText={discountError || undefined}
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            "& .MuiOutlinedInput-root": {
                              backgroundColor: "var(--admin-surface-alt)",
                              color: "var(--admin-text)",
                              "& fieldset": {
                                borderColor: discountError ? "var(--admin-error)" : "var(--admin-border)",
                              },
                              "&:hover fieldset": {
                                borderColor: discountError ? "var(--admin-error)" : "var(--admin-accent)",
                              },
                              "&.Mui-focused fieldset": {
                                borderColor: discountError ? "var(--admin-error)" : "var(--admin-accent)",
                              },
                            },
                            "& .MuiInputBase-input": {
                              color: "var(--admin-text)",
                              fontSize: { xs: "12px", md: "13px" },
                              padding: { xs: "8px 10px", md: "10px 12px" },
                              textAlign: "right",
                              direction: "ltr"
                            },
                            "& .MuiInputBase-input::placeholder": {
                              color: "var(--admin-text-secondary)",
                              opacity: 1
                            },
                            "& .MuiFormHelperText-root": {
                              color: "var(--admin-error)",
                              fontSize: { xs: "10px", md: "11px" },
                              marginTop: "2px"
                            }
                          }}
                        />
                        </>
                        ) : null}
                        {cartProfitEnabled ? (
                          <>
                            <Typography
                              sx={{
                                color: "var(--admin-text)",
                                fontSize: { xs: "12px", md: "13px" },
                                fontWeight: 600,
                                flexShrink: 0,
                              }}
                            >
                              سود
                            </Typography>
                            <TextField
                              value={profitPercentDisplay}
                              onChange={(e) => applyCartProfitPercent(e.target.value)}
                              onBlur={(e) => applyCartProfitPercent(e.target.value, true)}
                              placeholder="٪"
                              type="text"
                              size="small"
                              inputMode="decimal"
                              sx={{
                                flex: "0 0 72px",
                                width: 72,
                                "& .MuiOutlinedInput-root": {
                                  backgroundColor: "var(--admin-surface-alt)",
                                  color: "var(--admin-text)",
                                  "& fieldset": { borderColor: "var(--admin-border)" },
                                },
                                "& .MuiInputBase-input": {
                                  color: "var(--admin-text)",
                                  fontSize: { xs: "12px", md: "13px" },
                                  padding: { xs: "8px 10px", md: "10px 12px" },
                                  textAlign: "center",
                                  direction: "ltr",
                                },
                              }}
                            />
                          </>
                        ) : null}
                      </Box>
                    </CardContent>
                  )}
                  <CardContent sx={{ padding: { xs: "4px 8px 8px", md: "5px 12px 10px" } }}>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 0.65, md: 0.75 } }}>
                    <PosSegmentButtons
                      value={paymentType}
                      onChange={handlePaymentTypeChange}
                      inlineLabel="نوع خرید"
                      options={[
                        { value: "cash", label: "نقدی" },
                        { value: "debt", label: "نسیه", show: debtPaymentEnabled },
                        { value: "installment", label: "قسطی", show: installmentPaymentEnabled },
                        { value: "cheque", label: "چک", show: chequePaymentEnabled },
                        { value: "mixed", label: "ترکیبی" },
                      ]}
                    />
                    {paymentType === 'debt' && (
                      <Box sx={{ p: { xs: "8px", md: "12px" }, bgcolor: "var(--admin-surface-alt)", borderRadius: "8px" }}>
                        <Typography sx={{ color: "var(--admin-warning)", fontSize: { xs: "11px", md: "13px" } }}>
                          فاکتور نسیه — مبلغ به بدهی مشتری اضافه می‌شود و پرداخت نقد/کارت ثبت نمی‌شود.
                        </Typography>
                        {(!phone || phone.trim() === '') && (
                          <Typography sx={{ color: "var(--admin-error-soft)", fontSize: { xs: "11px", md: "12px" }, mt: 0.5 }}>
                            شماره تلفن مشتری الزامی است
                          </Typography>
                        )}
                      </Box>
                    )}
                    {paymentType === 'mixed' && (
                      <Box sx={{ p: { xs: "8px", md: "12px" }, bgcolor: "var(--admin-surface-alt)", borderRadius: "8px", border: "1px solid rgba(120, 181, 104, 0.25)" }}>
                        {/* <Typography sx={{ color: "var(--admin-text)", fontSize: { xs: "12px", md: "14px" }, fontWeight: 600, mb: 1 }}>
                          پرداخت ترکیبی — نقد / کارت / چک / نسیه
                        </Typography> */}
                        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: { xs: "11px", md: "13px" }, mb: 1 }}>
                          مبلغ فاکتور: {formatNumber(salePayableAmount)} تومان
                        </Typography>
                        <Box sx={{ display: "flex", flexDirection: "row", gap: 1 }}>
                          <TextField
                            placeholder="نقد"
                            value={cashAmountInput}
                            onChange={(e) => handleCashAmountChange(e.target.value)}
                            size="small"
                            sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                          />
                          <TextField
                            placeholder="کارت"
                            value={cardAmountInput}
                            onChange={(e) => handleCardAmountChange(e.target.value)}
                            size="small"
                            sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                          />
                        </Box>
                        {chequePaymentEnabled && (
                          <Box sx={{ mt: 1.5 }}>
                            <Typography sx={{ color: "var(--admin-text)", fontSize: { xs: "11px", md: "13px" }, fontWeight: 600, mb: 0.75 }}>
                              چک‌ها (اختیاری)
                            </Typography>
                            <SaleChequePicker
                              selectedIds={selectedChequeIds}
                              onChange={setSelectedChequeIds}
                              options={matchingCheques}
                              loading={loadingAvailableCheques}
                              payableAmount={salePayableAmount}
                              onCreate={() => setChequeCreateOpen(true)}
                              formatAmount={formatNumber}
                              fieldSx={posFieldSx}
                            />
                          </Box>
                        )}
                        <Typography sx={{ color: "var(--admin-accent)", fontSize: { xs: "11px", md: "13px" }, fontWeight: 600, mt: 1.5 }}>
                          مانده نسیه: {formatNumber(mixedDebtResidual)} تومان
                        </Typography>
                        {mixedDebtResidual > 0 && (!phone || phone.trim() === "") && (
                          <Typography sx={{ color: "var(--admin-error-soft)", fontSize: { xs: "11px", md: "12px" }, mt: 0.5 }}>
                            برای مانده نسیه، شماره تلفن مشتری الزامی است
                          </Typography>
                        )}
                        {paymentSplitError && (
                          <Typography sx={{ color: "var(--admin-error)", fontSize: { xs: "11px", md: "12px" }, mt: 1 }}>
                            {paymentSplitError}
                          </Typography>
                        )}
                      </Box>
                    )}
                    {chequePaymentEnabled && paymentType === "cheque" && (
                      <Box
                        sx={{
                          p: { xs: "8px", md: "12px" },
                          bgcolor: "var(--admin-surface-alt)",
                          borderRadius: "8px",
                          border: "1px solid rgba(120, 181, 104, 0.25)",
                        }}
                      >
                        <Typography
                          sx={{
                            color: "var(--admin-text)",
                            fontSize: { xs: "12px", md: "14px" },
                            fontWeight: 600,
                            mb: 1,
                          }}
                        >
                          پرداخت با چک
                        </Typography>
                        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: { xs: "11px", md: "13px" }, mb: 1 }}>
                          مبلغ فاکتور: {formatNumber(salePayableAmount)} تومان
                          {selectedChequeIds.length > 0
                            ? ` — جمع چک: ${formatNumber(selectedChequeAmount)} — باقی‌مانده: ${formatNumber(chequeRemainder)}`
                            : ""}
                        </Typography>
                        <SaleChequePicker
                          selectedIds={selectedChequeIds}
                          onChange={setSelectedChequeIds}
                          options={matchingCheques}
                          loading={loadingAvailableCheques}
                          payableAmount={salePayableAmount}
                          onCreate={() => setChequeCreateOpen(true)}
                          formatAmount={formatNumber}
                          fieldSx={posFieldSx}
                        />
                        {!loadingAvailableCheques && matchingCheques.length === 0 && (
                          <Typography sx={{ color: "var(--admin-warning)", fontSize: { xs: "11px", md: "12px" }, mt: 1 }}>
                            چک مناسبی نیست — با + چک جدید ثبت کنید
                          </Typography>
                        )}
                        {selectedCheque && chequeRemainder === 0 && (
                          <Typography sx={{ color: "var(--admin-online)", fontSize: { xs: "11px", md: "12px" }, mt: 1 }}>
                            چک کل مبلغ را پوشش می‌دهد
                          </Typography>
                        )}
                        {selectedCheque && chequeRemainder > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <PosSegmentButtons
                              value={settlementMode}
                              onChange={handleSettlementModeChange}
                              inlineLabel={`باقی‌مانده (${formatNumber(chequeRemainder)})`}
                              options={[
                                { value: "card_all", label: "کارتخوان" },
                                { value: "cash_all", label: "پول نقد" },
                                { value: "split", label: "ترکیب" },
                              ]}
                            />
                            {settlementMode === "split" && (
                              <Box sx={{ mt: 0.75, display: "flex", flexDirection: "row", gap: 0.75 }}>
                                <TextField
                                  placeholder="کارت"
                                  value={cardAmountInput}
                                  onChange={(e) => handleCardAmountChange(e.target.value)}
                                  size="small"
                                  sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                                />
                                <TextField
                                  placeholder="نقد"
                                  value={cashAmountInput}
                                  onChange={(e) => handleCashAmountChange(e.target.value)}
                                  size="small"
                                  sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                                />
                              </Box>
                            )}
                          </Box>
                        )}
                      </Box>
                    )}
                    {installmentPaymentEnabled && paymentType === 'installment' && (
                      <Box>
                        <Typography sx={{ 
                          color: "var(--admin-text)", 
                          fontSize: { xs: "13px", md: "14px" },
                          marginBottom: { xs: "8px", md: "10px" },
                          fontWeight: "500"
                        }}>
                          تعداد اقساط (ماه):
                        </Typography>
                        <TextField
                          value={installmentCount}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9]/g, '');
                            if (value === '' || (Number(value) >= 2 && Number(value) <= 24)) {
                              setInstallmentCount(value === '' ? 2 : Number(value));
                            }
                          }}
                          type="number"
                          inputProps={{ min: 2, max: 24 }}
                          size="small"
                          fullWidth
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              backgroundColor: "var(--admin-surface-alt)",
                              color: "var(--admin-text)",
                              "& fieldset": {
                                borderColor: "var(--admin-border)",
                              },
                              "&:hover fieldset": {
                                borderColor: "var(--admin-accent)",
                              },
                              "&.Mui-focused fieldset": {
                                borderColor: "var(--admin-accent)",
                              },
                            },
                            "& .MuiInputLabel-root": {
                              color: "var(--admin-text-secondary)",
                            },
                            "& .MuiInputBase-input": {
                              color: "var(--admin-text)",
                              fontSize: { xs: "13px", md: "14px" },
                              padding: { xs: "10px 12px", md: "12px 14px" },
                              textAlign: "right",
                              direction: "ltr"
                            },
                          }}
                        />
                        {installmentCount >= 2 && total > 0 && (
                          <Box sx={{ 
                            marginTop: { xs: "8px", md: "12px" },
                            padding: { xs: "8px", md: "12px" },
                            backgroundColor: "var(--admin-surface-alt)",
                            borderRadius: { xs: "6px", md: "8px" }
                          }}>
                            {!phone || phone.trim() === '' ? (
                              <Typography sx={{ 
                                color: "var(--admin-warning)", 
                                fontSize: { xs: "10px", md: "12px" }
                              }}>
                                لطفاً شماره تلفن مشتری را وارد کنید
                              </Typography>
                            ) : calculatingInstallments ? (
                              <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <CircularProgress size={16} sx={{ color: "var(--admin-accent)" }} />
                                <Typography sx={{ 
                                  color: "var(--admin-text-muted)", 
                                  fontSize: { xs: "10px", md: "12px" }
                                }}>
                                  در حال محاسبه...
                                </Typography>
                              </Box>
                            ) : installmentCreditError ? (
                              <Box>
                                <Typography sx={{ 
                                  color: "var(--admin-error)", 
                                  fontSize: { xs: "11px", md: "13px" },
                                  marginBottom: { xs: "4px", md: "6px" },
                                  fontWeight: "600"
                                }}>
                                  ⚠️ {installmentCreditError}
                                </Typography>
                                {installmentCalculation && installmentCalculation.final_total_amount && (
                                  <>
                                    <Typography sx={{ 
                                      color: "var(--admin-text-muted)", 
                                      fontSize: { xs: "10px", md: "12px" },
                                      marginBottom: { xs: "2px", md: "4px" }
                                    }}>
                                      مبلغ مورد نیاز: {formatNumber(Math.floor(installmentCalculation.final_total_amount || 0))} تومان
                                    </Typography>
                                    {(installmentCalculation.user_credit !== undefined ||
                                      installmentCalculation.user_installment_credit !== undefined) && (
                                      <Typography sx={{ 
                                        color: "var(--admin-text-muted)", 
                                        fontSize: { xs: "9px", md: "11px" },
                                        marginBottom: { xs: "2px", md: "4px" }
                                      }}>
                                        اعتبار موجود: {formatNumber(Math.floor(installmentCalculation.user_credit ?? installmentCalculation.user_installment_credit ?? 0))} تومان
                                      </Typography>
                                    )}
                                    {installmentCalculation.credit_shortage != null &&
                                      Math.floor(installmentCalculation.credit_shortage) > 0 && (
                                      <Typography sx={{ 
                                        color: "var(--admin-warning)", 
                                        fontSize: { xs: "9px", md: "11px" }
                                      }}>
                                        کمبود اعتبار: {formatNumber(Math.floor(installmentCalculation.credit_shortage))} تومان
                                      </Typography>
                                    )}
                                  </>
                                )}
                              </Box>
                            ) : installmentCalculation ? (
                              <Typography sx={{ 
                                color: "var(--admin-text-muted)", 
                                fontSize: { xs: "10px", md: "12px" }
                              }}>
                                جزئیات اقساط در پایین صفحه نمایش داده می‌شود
                              </Typography>
                            ) : (
                              <>
                                <Typography sx={{ 
                                  color: "var(--admin-accent)", 
                                  fontSize: { xs: "11px", md: "13px" },
                                  marginBottom: { xs: "4px", md: "6px" }
                                }}>
                                  مبلغ هر قسط: {formatNumber(Math.floor((Math.max(0, total - useCreditAmount - discounttype)) / installmentCount))} تومان
                                </Typography>
                                <Typography sx={{ 
                                  color: "var(--admin-text-muted)", 
                                  fontSize: { xs: "10px", md: "12px" }
                                }}>
                                  مبلغ کل: {formatNumber(Math.max(0, total - useCreditAmount - discounttype))} تومان
                                </Typography>
                              </>
                            )}
                          </Box>
                        )}
                      </Box>
                    )}
                    {paymentType === 'cash' && payableNow > 0 && (
                      <Box
                        sx={{
                          padding: { xs: "8px", md: "10px" },
                          backgroundColor: "var(--admin-surface-alt)",
                          borderRadius: { xs: "8px", md: "10px" },
                          border: "1px solid rgba(120, 181, 104, 0.25)",
                        }}
                      >
                        <PosSegmentButtons
                          value={settlementMode}
                          onChange={handleSettlementModeChange}
                          inlineLabel="روش پرداخت"
                          options={[
                            { value: "card_all", label: "کارتخوان" },
                            { value: "cash_all", label: "پول نقد" },
                            { value: "split", label: "ترکیب" },
                          ]}
                        />
                        {settlementMode === "split" && (
                          <Box sx={{ marginTop: { xs: "6px", md: "8px" }, display: "flex", flexDirection: "row", gap: { xs: "6px", md: "8px" } }}>
                            <TextField
                              placeholder="کارت"
                              value={cardAmountInput}
                              onChange={(e) => handleCardAmountChange(e.target.value)}
                              size="small"
                              sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                            />
                            <TextField
                              placeholder="نقد"
                              value={cashAmountInput}
                              onChange={(e) => handleCashAmountChange(e.target.value)}
                              size="small"
                              sx={{ ...posFieldSx, flex: 1, minWidth: 0 }}
                            />
                            {!paymentFieldsValid && (
                              <Typography sx={{ color: "var(--admin-error)", fontSize: { xs: "11px", md: "12px" } }}>
                                جمع کارت ({formatNumber(parseAmountInput(cardAmountInput))}) و نقد (
                                {formatNumber(parseAmountInput(cashAmountInput))}) باید برابر{" "}
                                {formatNumber(payableNow)} تومان باشد
                              </Typography>
                            )}
                          </Box>
                        )}
                        {paymentSplitError && (
                          <Typography sx={{ color: "var(--admin-error)", fontSize: { xs: "11px", md: "12px" }, marginTop: "8px" }}>
                            {paymentSplitError}
                          </Typography>
                        )}
                      </Box>
                    )}
                    </Box>
                  </CardContent>
                </Card>

                <Card sx={{ 
                  background: "var(--admin-title-gradient)",
                  borderRadius: { xs: "12px", md: "14px" },
                  marginBottom: { xs: "10px", md: "12px" },
                  border: "1px solid var(--admin-accent-border)",
                }}>
                  <CardContent sx={{ padding: { xs: "8px 10px", md: "10px 12px" }, "&:last-child": { pb: { xs: "8px", md: "10px" } } }}>
                    <Box sx={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "center",
                      gap: "8px",
                      height: 30,
                      minHeight: 30,
                      maxHeight: 30,
                      marginBottom: (useCreditAmount > 0 || backPrice > 0 || discounttype > 0) ? { xs: "6px", md: "8px" } : 0
                    }}>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "12px", md: "14px" },
                        lineHeight: 1,
                      }}>
                        مجموع خرید:
                      </Typography>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "15px", md: "17px" }, 
                        fontWeight: "700",
                        lineHeight: 1,
                      }}>
                        {formatNumber(total)} تومان
                      </Typography>
                    </Box>
                    {backPrice > 0 && <Box sx={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: useCreditAmount > 0 ? { xs: "8px", md: "12px" } : 0
                    }}>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "13px", md: "16px" }
                      }}>
                          مبلغ برگشتی :
                      </Typography>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "18px", md: "21px" }, 
                        fontWeight: "700" 
                      }}>
                        {formatNumber(backPrice)} تومان
                      </Typography>
                    </Box>}
                    {backPrice > 0 && <Box sx={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: useCreditAmount > 0 ? { xs: "8px", md: "12px" } : 0
                    }}>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "13px", md: "16px" }
                      }}>
                        مجموع خرید با کسر برگشتی:
                      </Typography>
                      <Typography sx={{ 
                        color: "var(--admin-stat-on-gradient)", 
                        fontSize: { xs: "18px", md: "21px" }, 
                        fontWeight: "700" 
                      }}>
                        {formatNumber(total - backPrice)} تومان
                      </Typography>
                    </Box>}
                    {(useCreditAmount > 0 || discounttype > 0)  &&  (
                      <Box sx={{ marginTop: { xs: "8px", md: "12px" } }}>
                        <Typography sx={{ 
                          color: "var(--admin-stat-on-gradient)", 
                          fontSize: { xs: "14px", md: "20px" }, 
                          fontWeight: "600"
                        }}>
                          مبلغ نهایی: {formatNumber(Math.max(0, total - useCreditAmount - discounttype))} تومان
                        </Typography>
                      </Box>
                    )}
                    {installmentPaymentEnabled && paymentType === 'installment' && installmentCount >= 2 && (
                      <Box sx={{ 
                        marginTop: { xs: "12px", md: "16px" }, 
                        padding: { xs: "12px", md: "16px" }, 
                        backgroundColor: "rgba(255, 255, 255, 0.12)", 
                        borderRadius: { xs: "12px", md: "16px" },
                        border: "1px solid rgba(255, 255, 255, 0.28)",
                        backdropFilter: "blur(10px)"
                      }}>
                        <Typography sx={{ 
                          color: "var(--admin-stat-on-gradient)", 
                          fontSize: { xs: "12px", md: "14px" },
                          marginBottom: { xs: "4px", md: "6px" }
                        }}>
                          نوع خرید: اقساطی ({installmentCount} قسط)
                        </Typography>
                        {/* نمایش پیش پرداخت اگر اولین آیتم payment_type: "cash" باشد */}
                        {installmentCalculation && 
                         installmentCalculation.installment_details && 
                         Array.isArray(installmentCalculation.installment_details) && 
                         installmentCalculation.installment_details.length > 0 &&
                         installmentCalculation.installment_details[0]?.payment_type === "cash" &&
                         Math.floor(installmentCalculation.installment_details[0]?.base_payment || 0) > 0 && (
                          <Typography sx={{ 
                            color: "var(--admin-warning-banner-text)", 
                            fontSize: { xs: "12px", md: "14px" },
                            marginBottom: { xs: "4px", md: "6px" },
                            fontWeight: "600"
                          }}>
                            پیش پرداخت: {formatNumber(Math.floor(installmentCalculation.installment_details[0]?.base_payment || 0))} تومان
                          </Typography>
                        )}
                        <Typography sx={{ 
                          color: "var(--admin-stat-on-gradient)", 
                          fontSize: { xs: "13px", md: "16px" },
                          fontWeight: "600",
                          marginBottom: { xs: "4px", md: "6px" }
                        }}>
                          مبلغ هر قسط: {installmentCalculation && installmentCalculation.installment_amount 
                            ? formatNumber(Math.floor(installmentCalculation.installment_amount)) 
                            : formatNumber(Math.floor((Math.max(0, total - useCreditAmount - discounttype)) / installmentCount))} تومان
                        </Typography>
                        {installmentCalculation && installmentCalculation.final_total_amount && (
                          <Typography sx={{ 
                            color: "rgba(255, 255, 255, 0.88)", 
                            fontSize: { xs: "11px", md: "13px" },
                            marginBottom: { xs: "2px", md: "4px" }
                          }}>
                            مبلغ کل با سود: {formatNumber(Math.floor(installmentCalculation.final_total_amount))} تومان
                          </Typography>
                        )}
                        {installmentCalculation && installmentCalculation.total_amount && (
                          <Typography sx={{ 
                            color: "rgba(255, 255, 255, 0.88)", 
                            fontSize: { xs: "10px", md: "12px" },
                            marginBottom: { xs: "2px", md: "4px" }
                          }}>
                            مبلغ اصلی: {formatNumber(Math.floor(installmentCalculation.total_amount))} تومان
                          </Typography>
                        )}
                        {installmentCalculation &&
                          installmentCalculation.total_interest != null &&
                          Math.floor(installmentCalculation.total_interest) > 0 && (
                          <Typography sx={{ 
                            color: "var(--admin-warning-banner-text)", 
                            fontSize: { xs: "10px", md: "12px" },
                            marginBottom: { xs: "2px", md: "4px" }
                          }}>
                            سود کل: {formatNumber(Math.floor(installmentCalculation.total_interest))} تومان
                            {installmentCalculation.monthly_interest_rate > 0
                              ? ` (${installmentCalculation.monthly_interest_rate}% ماهانه)`
                              : ""}
                          </Typography>
                        )}
                        {(installmentCalculation?.user_credit !== undefined ||
                          installmentCalculation?.user_installment_credit !== undefined) && (
                          <Typography sx={{ 
                            color: installmentCalculation.has_enough_credit ? "var(--admin-success-bg)" : "var(--admin-error-bg)", 
                            fontSize: { xs: "10px", md: "12px" },
                            fontWeight: 600,
                          }}>
                            اعتبار کاربر: {formatNumber(Math.floor(installmentCalculation.user_credit ?? installmentCalculation.user_installment_credit ?? 0))} تومان
                            {installmentCalculation.has_enough_credit ? ' ✓' : ' ✗'}
                          </Typography>
                        )}
                      </Box>
                    )}
                  </CardContent>
                </Card>

                <Box sx={{ display: "flex", gap: 1, mb: { xs: "16px", md: "8px" } }}>
                {proformaEnabled ? (
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={cart.length === 0 || isSubmitting || savingProforma}
                    onClick={saveProforma}
                    sx={{
                      flex: 1,
                      height: { xs: "42px", md: "48px" },
                      borderRadius: { xs: "12px", md: "14px" },
                      borderColor: "var(--admin-accent)",
                      color: "var(--admin-accent)",
                      fontWeight: 700,
                    }}
                  >
                    {savingProforma ? "..." : "پیش فاکتور"}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  disabled={
                    cart.length === 0 ||
                    isSubmitting || 
                    (paymentType !== 'debt' && paymentType !== 'cheque' && paymentType !== 'mixed' && payableNow > 0 && !paymentFieldsValid) ||
                    (installmentPaymentEnabled && paymentType === 'installment' && (
                      !phone || 
                      phone.trim() === '' || 
                      !!installmentCreditError || 
                      (installmentCalculation && installmentCalculation.has_enough_credit === false) ||
                      !installmentCalculation?.installment_amount ||
                      calculatingInstallments
                    )) ||
                    (paymentType === 'debt' && (!phone || phone.trim() === '')) ||
                    (paymentType === 'mixed' && mixedPaymentInvalid) ||
                    (chequePaymentEnabled && paymentType === 'cheque' && (
                      loadingAvailableCheques ||
                      !selectedChequeId ||
                      (chequeRemainder > 0 && !paymentFieldsValid)
                    ))
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    confirm();
                  }}
                  variant="contained"
                  fullWidth
                  startIcon={
                    isSubmitting ? (
                      <CircularProgress size={20} sx={{ color: "var(--admin-on-accent)" }} />
                    ) : (
                      <CheckCircleIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                    )
                  }
                  sx={{
                    flex: 1.4,
                    color: "var(--admin-on-accent)",
                    height: { xs: "42px", md: "48px" },
                    borderRadius: { xs: "12px", md: "14px" },
                    background: total && !isSubmitting 
                      ? "linear-gradient(135deg, var(--admin-accent) 0%, var(--admin-accent-hover) 100%)" 
                      : "rgba(120, 181, 104, 0.2)",
                    fontWeight: "700",
                    fontSize: { xs: "14px", md: "16px" },
                    transition: "all 0.3s ease",
                    "&:hover": {
                      color: "var(--admin-on-accent)",
                      transform: total && !isSubmitting ? "translateY(-3px) scale(1.02)" : "none",
                     
                      background: total && !isSubmitting 
                        ? "linear-gradient(135deg, var(--admin-accent-hover) 0%, var(--admin-accent) 100%)" 
                        : "rgba(120, 181, 104, 0.2)",
                    },
                    "&:disabled": {
                      color: "var(--admin-text-secondary)",
                      background: "var(--admin-menu-hover)",
                    }
                  }}
                >
                  {isSubmitting ? "در حال ثبت..." : editingPurchaseId ? "جایگزینی فاکتور" : "ثبت خرید"}
                </Button>
                </Box>
              </Box>
            </Grid>
          )}
        </Grid>
        )}
      </Container>

      <AddToCartQuantityDialog
        open={quantityPromptOpen}
        productName={quantityPrompt?.product?.name || ""}
        unitItem={kgSalesEnabled && quantityPrompt ? quantityPrompt.product : { unit_type: "piece" }}
        maxQuantity={quantityPrompt?.max ?? 0}
        inCartQuantity={quantityPrompt?.inCart ?? 0}
        priceEditEnabled={salePriceEditEnabled}
        defaultPrice={quantityPrompt?.price ?? 0}
        onClose={() => setQuantityPromptOpen(false)}
        onConfirm={(quantity, price) => {
          if (quantityPrompt) addProductToCart(quantityPrompt.product, quantity, price);
          setQuantityPromptOpen(false);
        }}
      />

      {!menuMode && !typedSaleListMode && showProductListOnMainPage && (
        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <SaleProductListPanel
            variant="floating"
            products={items}
            onAddProduct={addProductToCart}
            formatNumber={formatNumber}
          />
        </Box>
      )}

      {/* Floating Action Button — کنار سایدبار راست تا روی منو نرود */}
      {!menuMode && !typedSaleListMode && (
      <Button
        data-admin-tour="scan-product"
        onClick={handleOpenModal}
        aria-label="افزودن کالا با اسکن"
        sx={
          classicPosMode
            ? {
                position: "fixed",
                bottom: { xs: "88px", md: "80px" },
                right: {
                  xs: "20px",
                  md: `${ADMIN_SIDEBAR_WIDTH + 16}px`,
                },
                zIndex: 1300,
                borderRadius: "4px",
                width: { xs: "48px", md: "52px" },
                height: { xs: "48px", md: "52px" },
                minWidth: { xs: "48px", md: "52px" },
                bgcolor: "var(--admin-surface)",
                color: "var(--admin-text)",
                border: "1px solid var(--admin-border)",
                fontSize: { xs: "26px", md: "28px" },
                fontWeight: 400,
                lineHeight: 1,
                boxShadow: "0 2px 8px rgba(0,0,0,0.18)",
                transition: "background-color 120ms ease, border-color 120ms ease",
                "&:hover": {
                  bgcolor: "var(--admin-surface-alt)",
                  borderColor: "var(--admin-accent)",
                  color: "var(--admin-accent)",
                },
              }
            : {
                position: "fixed",
                bottom: { xs: "88px", md: "80px" },
                right: {
                  xs: "20px",
                  md: `${ADMIN_SIDEBAR_WIDTH + 16}px`,
                },
                zIndex: 1300,
                borderRadius: "50%",
                width: { xs: "56px", md: "72px" },
                height: { xs: "56px", md: "72px" },
                minWidth: { xs: "56px", md: "72px" },
                background: "var(--admin-title-gradient)",
                color: "white",
                fontSize: { xs: "28px", md: "36px" },
                fontWeight: 300,
                lineHeight: 1,
                boxShadow: "0 8px 24px rgba(102, 126, 234, 0.45)",
                transition: "all 0.3s ease",
                "&:hover": {
                  transform: "scale(1.15)",
                },
              }
        }
      >
        +
      </Button>
      )}

      <Modal open={openModal} onClose={handleCloseModal}>
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            bgcolor: 'var(--admin-surface)',
            p: 3,
            width: '90%',
            maxWidth: '450px',
            borderRadius: '16px',
            border: "1px solid rgba(55, 84, 165, 0.3)",
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <Typography sx={{ color: 'var(--admin-text)', fontSize: "16px", fontWeight: "700", textAlign: "center", flex: 1 }}>
              اسکن بارکد
            </Typography>
            <IconButton
              onClick={() => setTorchOn(!torchOn)}
              sx={{
                color: "var(--admin-text)",
                backgroundColor: torchOn ? "var(--admin-accent)" : "var(--admin-surface-alt)",
                padding: "6px",
                "&:hover": {
                  backgroundColor: torchOn ? "var(--admin-accent-hover)" : "var(--admin-surface)",
                }
              }}
            >
              {torchOn ? <FlashlightOnIcon sx={{ fontSize: "20px" }} /> : <FlashlightOffIcon sx={{ fontSize: "20px" }} />}
            </IconButton>
          </Box>
          <Box sx={{ 
            backgroundColor: "var(--admin-surface-alt)", 
            borderRadius: "10px", 
            padding: "12px",
            marginBottom: "12px",
            overflow: "hidden",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            position: "relative"
          }}>
            {openModal && (
              <SafeBarcodeScanner
                width={250}
                height={250}
                torch={torchOn}
                onUpdate={(err, result) => {
                  if (err) {
                    console.error("Scanner error:", err);
                    return;
                  }
                  if (result) {
                    handleBarcodeScan(result);
                    setOpenModal(false);
                  }
                }}
              />
            )}
          </Box>

          <Typography sx={{ color: 'var(--admin-text)', marginTop: 1, textAlign: "center", fontSize: "12px" }}>
            {scannedCode ? `بارکد اسکن شده: ${scannedCode}` : "بارکد یافت نشد"}
          </Typography>
          <Box sx={{ marginTop: "12px" }}>
            <Input
              inputRef={manualCodeInputRef}
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.keyCode === 13) {
                  e.preventDefault();
                  if (manualCode.trim()) {
                    handleBarcodeScan(null);
                  }
                }
              }}
              placeholder="کد را وارد کنید"
              sx={{ 
                width: '100%', 
                marginTop: '8px', 
                padding: '10px',
                backgroundColor: "var(--admin-surface-alt)",
                borderRadius: "10px",
                color: "var(--admin-text)",
                fontSize: "12px",
                "&::placeholder": {
                  color: "var(--admin-text-secondary)"
                }
              }}
            />
            <Button
              onClick={() => handleBarcodeScan(null)}
              variant="contained"
              fullWidth
              sx={{ 
                marginTop: '12px', 
                background: "var(--admin-title-gradient)",
                color: 'var(--admin-text)',
                height: "40px",
                borderRadius: "10px",
                fontWeight: "600",
                fontSize: "13px",
                "&:hover": {
                }
              }}
            >
              تایید
            </Button>
          </Box>
        </Box>
      </Modal>

      <Modal
        open={proformaSavedOpen}
        onClose={() => setProformaSavedOpen(false)}
        aria-labelledby="proforma-saved-modal"
      >
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: "92%", sm: 420 },
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            boxShadow: 24,
            p: 3,
            textAlign: "center",
            direction: "rtl",
            border: "1px solid var(--admin-menu-hover)",
          }}
        >
          <CheckCircleIcon sx={{ fontSize: 56, color: "var(--admin-success)", mb: 1.5 }} />
          <Typography id="proforma-saved-modal" sx={{ fontWeight: 700, fontSize: "18px", color: "var(--admin-text)", mb: 1 }}>
            پیش‌فاکتور ثبت شد
          </Typography>
          {proformaPrintLabel ? (
            <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: "14px", mb: 2 }}>
              {proformaPrintLabel}
            </Typography>
          ) : null}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 2 }}>
            <Button
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={() => {
                if (!proformaPrintReceipt) return;
                const result = printProformaReceipt(proformaPrintReceipt);
                if (!result.ok) toast.warn(result.message);
              }}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
                borderRadius: "12px",
                py: 1.2,
              }}
            >
              چاپ پیش‌فاکتور
            </Button>
            <Button
              variant="outlined"
              onClick={() => setProformaSavedOpen(false)}
              sx={{
                borderColor: "var(--admin-menu-hover)",
                color: "var(--admin-text)",
                borderRadius: "12px",
                py: 1.2,
              }}
            >
              ادامه فروش
            </Button>
          </Box>
        </Box>
      </Modal>

      <Modal
        open={saleSuccessOpen}
        onClose={() => {
          if (backupRequiredOpen) return;
          setSaleSuccessOpen(false);
        }}
        disableEscapeKeyDown={backupRequiredOpen}
        aria-labelledby="sale-success-modal"
      >
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: "92%", sm: 420 },
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            boxShadow: 24,
            p: 3,
            textAlign: "center",
            direction: "rtl",
            border: "1px solid var(--admin-menu-hover)",
          }}
        >
          <CheckCircleIcon sx={{ fontSize: 56, color: "var(--admin-success)", mb: 1.5 }} />
          <Typography id="sale-success-modal" sx={{ fontWeight: 700, fontSize: "18px", color: "var(--admin-text)", mb: 1 }}>
            {lastSaleReceipt?.purchaseId != null ? "خرید با موفقیت ثبت شد" : "خرید در صف آفلاین ثبت شد"}
          </Typography>
          {lastSaleReceipt?.dailyTicketNumber != null && readAdminPosSettings().showDailyTicketNumber ? (
            <Typography sx={{ color: "var(--admin-text)", fontSize: "22px", fontWeight: 800, mb: 1 }}>
              فیش {formatDailyTicketNumber(lastSaleReceipt.dailyTicketNumber)}
            </Typography>
          ) : null}
          {lastSaleReceipt?.purchaseId != null && (
            <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: "14px", mb: 2 }}>
              شماره فاکتور: {lastSaleReceipt.purchaseId}
            </Typography>
          )}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 2 }}>
            <Button
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={handlePrintLastSaleReceipt}
              disabled={backupRequiredOpen}
              sx={{
                bgcolor: "var(--admin-accent)",
                "&:hover": { bgcolor: "var(--admin-accent-hover)" },
                borderRadius: "12px",
                py: 1.2,
              }}
            >
              چاپ فاکتور
            </Button>
            <Button
              variant="outlined"
              onClick={() => setSaleSuccessOpen(false)}
              disabled={backupRequiredOpen}
              sx={{
                borderColor: "var(--admin-menu-hover)",
                color: "var(--admin-text)",
                borderRadius: "12px",
                py: 1.2,
              }}
            >
              ادامه فروش
            </Button>
          </Box>
        </Box>
      </Modal>

      <Modal
        open={backupRequiredOpen}
        onClose={() => {}}
        disableEscapeKeyDown
        aria-labelledby="backup-required-modal"
        sx={{ zIndex: (theme) => theme.zIndex.modal + 2 }}
      >
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: "92%", sm: 420 },
            bgcolor: "var(--admin-surface)",
            borderRadius: "16px",
            boxShadow: 24,
            p: 3,
            textAlign: "center",
            direction: "rtl",
            border: "1px solid var(--admin-accent)",
            outline: "none",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <CloudDownloadIcon sx={{ fontSize: 52, color: "var(--admin-accent)", mb: 1.5 }} />
          <Typography id="backup-required-modal" sx={{ fontWeight: 800, fontSize: 18, color: "var(--admin-text)", mb: 1 }}>
            گرفتن پشتیبان الزامی است
          </Typography>
          <Typography sx={{ color: "var(--admin-text-secondary)", fontSize: 13, lineHeight: 1.8, mb: 2.5 }}>
            سه روز از آخرین پشتیبان گذشته است. برای ادامه کار، همین حالا از اطلاعات فروشگاه یک پشتیبان بگیرید.
          </Typography>
          <Button
            fullWidth
            variant="contained"
            startIcon={backupDownloading ? <CircularProgress size={18} color="inherit" /> : <CloudDownloadIcon />}
            disabled={backupDownloading}
            onClick={async () => {
              setBackupDownloading(true);
              const res = await downloadShopBackup();
              setBackupDownloading(false);
              if (!res.ok) {
                toast.error(res.message);
                return;
              }
              toast.success("فایل پشتیبان دانلود شد");
              setBackupRequiredOpen(false);
            }}
            sx={{
              bgcolor: "var(--admin-accent)",
              "&:hover": { bgcolor: "var(--admin-accent-hover)" },
              borderRadius: "12px",
              py: 1.35,
              fontWeight: 700,
            }}
          >
            {backupDownloading ? "در حال دانلود..." : "گرفتن پشتیبان"}
          </Button>
        </Box>
      </Modal>

      {chequeCreateOpen ? (
      <ChequeFormSheet
        open={chequeCreateOpen}
        onClose={() => setChequeCreateOpen(false)}
        defaultType="received"
        lockType
        defaultAmount={Math.max(0, salePayableAmount - selectedChequeAmount) || salePayableAmount}
        defaultPayee={phone}
        onSaved={(cheque) => {
          const amount = parseAmount(cheque.amount);
          setAvailableCheques((prev) => {
            if (prev.some((c) => c.id === cheque.id)) return prev;
            return [cheque, ...prev];
          });
          setChequeCreateOpen(false);
          setSelectedChequeIds((prev) => {
            if (prev.includes(cheque.id)) return prev;
            const used = prev.reduce((sum, id) => {
              const row = availableCheques.find((item) => item.id === id);
              return sum + (row ? parseAmount(row.amount) : 0);
            }, 0);
            if (amount > 0 && used + amount <= salePayableAmount + 0.02) {
              return [...prev, cheque.id];
            }
            toast.warn(
              amount > salePayableAmount
                ? "مبلغ چک بیشتر از مبلغ فاکتور است و قابل انتخاب نیست"
                : "جمع چک‌ها بیشتر از مبلغ فاکتور می‌شود",
            );
            return prev;
          });
          void loadAvailableCheques();
        }}
      />
      ) : null}

      <Dialog open={Boolean(cardReaderWait)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ direction: "rtl", textAlign: "right" }}>انتظار برای کارتخوان</DialogTitle>
        <DialogContent>
          <Typography sx={{ direction: "rtl", textAlign: "right", color: "var(--admin-text)", mb: 1 }}>
            {cardReaderWait?.message}
          </Typography>
          <Typography sx={{ direction: "rtl", textAlign: "right", fontWeight: 800, color: "var(--admin-accent)" }}>
            {cardReaderWait ? `${formatNumber(cardReaderWait.amount)} تومان` : ""}
          </Typography>
          <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
            <CircularProgress size={28} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ direction: "rtl", justifyContent: "flex-start", px: 2, pb: 2 }}>
          <Button
            color="inherit"
            onClick={() => {
              cardReaderAbortRef.current?.abort();
              setCardReaderWait(null);
              setIsSubmitting(false);
              toast.info("ارسال به کارتخوان لغو شد. فروش ثبت نشد.");
            }}
          >
            انصراف
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={networkWarningOpen}
        onClose={() => setNetworkWarningOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ direction: "rtl", textAlign: "right" }}>بررسی وضعیت اینترنت</DialogTitle>
        <DialogContent>
          <Typography sx={{ direction: "rtl", textAlign: "right", color: "var(--admin-text)" }}>
            {networkWarningMessage || "وضعیت اینترنت خوب نیست و بهتر است در حالت آفلاین بمانید."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ direction: "rtl", justifyContent: "flex-start", px: 2, pb: 2 }}>
          <Button variant="contained" onClick={() => setNetworkWarningOpen(false)}>
            متوجه شدم
          </Button>
        </DialogActions>
      </Dialog>

      <ToastContainer autoClose={3000} style={{ marginBottom: '76px', borderRadius: "15px" }} position={"bottom-right"} />
    </Box>
  );
}
