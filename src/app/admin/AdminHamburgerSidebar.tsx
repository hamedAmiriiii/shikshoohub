"use client";

import { useMemo, useState, useEffect, type ReactNode } from "react";
import {
  Badge,
  Box,
  Collapse,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import { useTableOrdersPending } from "./table-orders/TableOrdersPendingProvider";
import { useServiceRequestsPending } from "./shop-services/ServiceRequestsPendingProvider";
import { useTablePagersPending } from "./table-pagers/TablePagersPendingProvider";
import HomeIcon from "@mui/icons-material/Home";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AssessmentIcon from "@mui/icons-material/Assessment";
import InventoryIcon from "@mui/icons-material/Inventory";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import ReceiptIcon from "@mui/icons-material/Receipt";
import PeopleIcon from "@mui/icons-material/People";
import UndoIcon from "@mui/icons-material/Undo";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import SmsIcon from "@mui/icons-material/Sms";
import SettingsIcon from "@mui/icons-material/Settings";
import CategoryIcon from "@mui/icons-material/Category";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import TableRestaurantIcon from "@mui/icons-material/TableRestaurant";
import RoomServiceIcon from "@mui/icons-material/RoomService";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import FactoryIcon from "@mui/icons-material/Factory";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import HandshakeIcon from "@mui/icons-material/Handshake";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import ShareIcon from "@mui/icons-material/Share";
import CampaignIcon from "@mui/icons-material/Campaign";
import StorefrontIcon from "@mui/icons-material/Storefront";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import CardMembershipIcon from "@mui/icons-material/CardMembership";
import RestaurantMenuIcon from "@mui/icons-material/RestaurantMenu";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import WifiIcon from "@mui/icons-material/Wifi";
import PasswordIcon from "@mui/icons-material/Password";
import BugReportIcon from "@mui/icons-material/BugReport";
import BadgeIcon from "@mui/icons-material/Badge";
import PaymentsIcon from "@mui/icons-material/Payments";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import BalanceIcon from "@mui/icons-material/Balance";
import CalculateIcon from "@mui/icons-material/Calculate";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import RuleIcon from "@mui/icons-material/Rule";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import HistoryIcon from "@mui/icons-material/History";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddBoxIcon from "@mui/icons-material/AddBox";
import ListAltIcon from "@mui/icons-material/ListAlt";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import KitchenIcon from "@mui/icons-material/Kitchen";
import DescriptionIcon from "@mui/icons-material/Description";
import GavelIcon from "@mui/icons-material/Gavel";
import GroupsIcon from "@mui/icons-material/Groups";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import { isShopAuditor, useShopPermissionGate, type ShopPermissionKey } from "@/app/lib/shopPermissions";
import { readShopFeatures, SHOP_FEATURES_CHANGED_EVENT } from "@/app/lib/shopFeatures";
import { ADMIN_POS_SETTINGS_CHANGED_EVENT, readAdminPosSettings } from "@/app/lib/adminPosSettings";

export const ADMIN_SIDEBAR_WIDTH = 200;

type NavLeaf = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  permission?: ShopPermissionKey | ShopPermissionKey[];
  ownerOnly?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  icon: ReactNode;
  children: NavLeaf[];
};

type NavLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  permission?: ShopPermissionKey | ShopPermissionKey[];
};

function isPathActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/accounting") return pathname === "/admin/accounting";
  // لیست محصولات نباید صفحهٔ ثبت کالا را فعال کند
  if (href === "/admin/product") {
    return (
      pathname === "/admin/product" ||
      (pathname.startsWith("/admin/product/") &&
        !pathname.startsWith("/admin/product/create"))
    );
  }
  // فروش‌ها نباید صفحهٔ صورتحساب مشتری را فعال کند
  if (href === "/admin/purchas") {
    return (
      pathname === "/admin/purchas" ||
      (pathname.startsWith("/admin/purchas/") &&
        !pathname.startsWith("/admin/purchas/customer"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupHasActive(pathname: string | null, children: NavLeaf[]): boolean {
  return children.some((child) => isPathActive(pathname, child.href));
}

type AdminHamburgerSidebarProps = {
  pathname: string | null;
  shopName?: string;
  isSuperAdmin?: boolean;
  onNavigate: (path: string) => void;
  accessBanner?: ReactNode;
};

export default function AdminHamburgerSidebar({
  pathname,
  shopName = "فروشگاه",
  isSuperAdmin = false,
  onNavigate,
  accessBanner,
}: AdminHamburgerSidebarProps) {
  const { count: pendingTableOrders } = useTableOrdersPending();
  const { count: pendingServiceRequests } = useServiceRequestsPending();
  const { count: pendingPagers } = useTablePagersPending();
  const { can, isOwner, ready: permissionsReady } = useShopPermissionGate();
  const isRealOwner = isOwner && !(permissionsReady && isShopAuditor());
  const [restaurantCafeEnabled, setRestaurantCafeEnabled] = useState(false);
  const [roomServicesEnabled, setRoomServicesEnabled] = useState(false);
  const [producedGoodsMenuEnabled, setProducedGoodsMenuEnabled] = useState(false);
  const [accountingEnabled, setAccountingEnabled] = useState(false);
  const [customerClubEnabled, setCustomerClubEnabled] = useState(false);
  const [smartClubEnabled, setSmartClubEnabled] = useState(false);
  const [proformaEnabled, setProformaEnabled] = useState(() => Boolean(readAdminPosSettings().proformaEnabled));

  useEffect(() => {
    const sync = () => {
      const features = readShopFeatures();
      setRestaurantCafeEnabled(features.restaurant_cafe_enabled);
      setRoomServicesEnabled(features.room_services_enabled);
      setProducedGoodsMenuEnabled(features.produced_goods_enabled);
      setAccountingEnabled(features.accounting_enabled);
      setCustomerClubEnabled(features.customer_club_enabled);
      setSmartClubEnabled(features.smart_customer_club_enabled);
    };
    sync();
    window.addEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const sync = () => setProformaEnabled(Boolean(readAdminPosSettings().proformaEnabled));
    sync();
    window.addEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ADMIN_POS_SETTINGS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const financialChildren: NavLeaf[] = useMemo(
    () => [
      { id: "reports", label: "گزارش فروش", href: "/admin/reports", icon: <AssessmentIcon />, permission: "reports" },
      ...(proformaEnabled
        ? [{ id: "proformas", label: "لیست پیش فاکتور", href: "/admin/proformas", icon: <ReceiptLongIcon />, permission: "pos" as const }]
        : []),
      { id: "inventory", label: "موجودی انبار", href: "/admin/inventory", icon: <InventoryIcon />, permission: "products" },
      { id: "expenses", label: "لیست هزینه‌ها", href: "/admin/expenses", icon: <AttachMoneyIcon />, permission: "expenses" },
      {
        id: "people",
        label: "اشخاص",
        href: "/admin/people",
        icon: <PeopleIcon />,
        permission: ["invoices", "expenses", "customers", "pos"],
      },
      {
        id: "manual-trades",
        label: "ثبت سند",
        href: "/admin/manual-trades",
        icon: <DescriptionIcon />,
        permission: "manual_trades",
      },
      {
        id: "expenses-stats",
        label: "گزارش هزینه‌ها",
        href: "/admin/expenses-statistics",
        icon: <ReceiptIcon />,
        permission: "expenses",
      },
      {
        id: "expenses-by-category",
        label: "هزینه به تفکیک دسته",
        href: "/admin/expenses-by-category",
        icon: <AccountTreeIcon />,
        permission: "expenses",
      },
      {
        id: "cheques",
        label: "چک",
        href: "/admin/cheques",
        icon: <ReceiptLongIcon />,
        permission: "cheques",
      },
      {
        id: "cheque-books",
        label: "دسته چک",
        href: "/admin/cheque-books",
        icon: <ReceiptLongIcon />,
        permission: "cheques",
      },
      { id: "installments", label: "لیست اقساط", href: "/admin/installments", icon: <CreditCardIcon />, permission: "installments" },
      {
        id: "installment-credits",
        label: "اعتبار مشتریان",
        href: "/admin/installment-credits",
        icon: <CreditCardIcon />,
        permission: "installments",
      },
      {
        id: "purchase-debts",
        label: "بدهکاران (نسیه)",
        href: "/admin/purchase-debts",
        icon: <AccountBalanceWalletIcon />,
        permission: "debts",
      },
      {
        id: "beneficiaries",
        label: "بستانکاران",
        href: "/admin/beneficiaries",
        icon: <GroupsIcon />,
        permission: ["invoices", "expenses"],
      },
      {
        id: "debt-credit-transactions",
        label: "تراکنش بدهکار/بستانکار",
        href: "/admin/debt-credit-transactions",
        icon: <SwapHorizIcon />,
        permission: ["debts", "invoices"],
      },
      {
        id: "customer-ledger",
        label: "صورتحساب مشتری",
        href: "/admin/purchas/customer",
        icon: <HistoryIcon />,
        permission: ["debts", "pos"],
      },
      {
        id: "returned",
        label: "برگشت خرید",
        href: "/admin/returned-products",
        icon: <UndoIcon />,
        permission: "returns",
      },
      {
        id: "shop-accounts",
        label: "حساب‌های فروشگاه",
        href: "/admin/shop-accounts",
        icon: <PaymentsIcon />,
        permission: "shop_accounts",
      },
      {
        id: "partners",
        label: "شرکا",
        href: "/admin/partners",
        icon: <HandshakeIcon />,
        permission: "partners",
      },
      {
        id: "daily",
        label: "تطبیق روزانه",
        href: "/admin/daily-reconciliation",
        icon: <AccountBalanceIcon />,
        permission: "daily_reconciliations",
      },
      {
        id: "petty-cash",
        label: "تنخواه",
        href: "/admin/petty-cash",
        icon: <AccountBalanceWalletIcon />,
        permission: "shop_accounts",
      },
      {
        id: "financial-activity",
        label: "رویدادهای مالی",
        href: "/admin/financial-activity",
        icon: <EventAvailableIcon />,
        permission: "reports",
      },
      { id: "profit", label: "سود و ضرر", href: "/admin/profit-loss", icon: <TrendingUpIcon />, permission: "reports" },
      {
        id: "capital-gap",
        label: "شکاف سرمایه",
        href: "/admin/capital-gap",
        icon: <AccountBalanceWalletIcon />,
        permission: "reports",
      },
      {
        id: "smart-review",
        label: "بررسی هوشمند",
        href: "/admin/smart-review",
        icon: <FactCheckIcon />,
        permission: "reports",
      },
      {
        id: "accounting-service-contract",
        label: "قرارداد حسابداری",
        href: "/admin/accounting-service-contract",
        icon: <GavelIcon />,
        permission: "reports",
        ownerOnly: true,
      },
    ],
    [proformaEnabled],
  );

  const accountingChildren: NavLeaf[] = useMemo(
    () => [
      {
        id: "accounting-home",
        label: "حسابداری",
        href: "/admin/accounting",
        icon: <CalculateIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-accounts",
        label: "درخت حساب",
        href: "/admin/accounting/accounts",
        icon: <AccountTreeIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-vouchers",
        label: "اسناد حسابداری",
        href: "/admin/accounting/vouchers",
        icon: <ReceiptLongIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-journal",
        label: "دفتر روزنامه",
        href: "/admin/accounting/journal",
        icon: <MenuBookIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-trial",
        label: "تراز آزمایشی",
        href: "/admin/accounting/trial-balance",
        icon: <BalanceIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-ledger",
        label: "دفتر حساب",
        href: "/admin/accounting/ledger",
        icon: <MenuBookIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-electronic-ledger",
        label: "دفاتر الکترونیکی",
        href: "/admin/accounting/electronic-ledger",
        icon: <UploadFileIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-tax-ready",
        label: "آمادگی مدارک مالیاتی",
        href: "/admin/accounting/tax-ready",
        icon: <RuleIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-pl",
        label: "سود و زیان دفتر",
        href: "/admin/accounting/profit-loss",
        icon: <TrendingUpIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-bs",
        label: "ترازنامه",
        href: "/admin/accounting/balance-sheet",
        icon: <AccountBalanceIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-close",
        label: "بستن سال / دوره",
        href: "/admin/accounting/period-close",
        icon: <EventAvailableIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-audit-log",
        label: "لاگ حسابرس",
        href: "/admin/accounting/audit-log",
        icon: <HistoryIcon />,
        permission: "accounting",
      },
      {
        id: "accounting-moadian",
        label: "سامانه مؤدیان",
        href: "/admin/accounting/moadian",
        icon: <FactCheckIcon />,
        permission: "accounting",
      },
      {
        id: "auditors",
        label: "حسابرس‌ها",
        href: "/admin/auditors",
        icon: <FactCheckIcon />,
        ownerOnly: true,
      },
    ],
    [],
  );

  const payrollChildren: NavLeaf[] = useMemo(
    () => [
      { id: "payroll", label: "لیست حقوق", href: "/admin/payroll", icon: <BadgeIcon />, permission: "employees" },
      {
        id: "payroll-employees",
        label: "کارمندها",
        href: "/admin/payroll/employees",
        icon: <PeopleIcon />,
        permission: "employees",
      },
      {
        id: "payroll-settings",
        label: "تنظیمات حقوق",
        href: "/admin/payroll/settings",
        icon: <SettingsIcon />,
        permission: "employees",
      },
    ],
    [],
  );

  const productChildren: NavLeaf[] = useMemo(
    () => {
      const items: NavLeaf[] = [
      {
        id: "low-stock",
        label: "کالاهای رو به اتمام",
        href: "/admin/low-stock",
        icon: <WarningAmberIcon />,
        permission: "products",
      },
      {
        id: "stale-products",
        label: "کالاهای مانده",
        href: "/admin/stale-products",
        icon: <HourglassBottomIcon />,
        permission: "products",
      },
      {
        id: "best-selling",
        label: "محصولات پرفروش",
        href: "/admin/best-selling",
        icon: <TrendingUpIcon />,
        permission: "products",
      },
      {
        id: "manufacturers",
        label: "تولیدکنندگان",
        href: "/admin/manufacturers",
        icon: <FactoryIcon />,
        permission: "manufacturers",
      },
      { id: "invoices", label: "فاکتورها", href: "/admin/invoices", icon: <ReceiptIcon />, permission: "invoices" },
      {
        id: "consumables",
        label: "انبار مواد مصرفی",
        href: "/admin/consumables",
        icon: <Inventory2Icon />,
        permission: "products",
      },
      {
        id: "warehouse-stocktake",
        label: "انبارداری",
        href: "/admin/warehouse-stocktake",
        icon: <FactCheckIcon />,
        permission: "products",
      },
      { id: "categories", label: "دسته‌بندی", href: "/admin/categories", icon: <CategoryIcon />, permission: "categories" },
      {
        id: "bulk-discount",
        label: "تخفیف دسته جمعی",
        href: "/admin/bulk-discount",
        icon: <LocalOfferIcon />,
        permission: "products",
      },
      {
        id: "import-products",
        label: "ایمپورت  اکسل",
        href: "/admin/product/import",
        icon: <FileUploadIcon />,
        permission: "products",
      },
      ];
      if (producedGoodsMenuEnabled) {
        items.push({
          id: "production",
          label: "کالاهای تولیدی",
          href: "/admin/production",
          icon: <KitchenIcon />,
          permission: ["produced_goods", "raw_materials"],
        });
      }
      return items;
    },
    [producedGoodsMenuEnabled],
  );

  const smsChildren: NavLeaf[] = useMemo(
    () => {
      const clubItems: NavLeaf[] = customerClubEnabled
        ? [
            {
              id: "customer-club",
              label: "داشبورد باشگاه",
              href: "/admin/customer-club",
              icon: <GroupsIcon />,
              permission: ["customers", "shop_sms"],
            },
            {
              id: "customers",
              label: "خریداران",
              href: "/admin/customers",
              icon: <PeopleIcon />,
              permission: "customers",
            },
            {
              id: "broadcast",
              label: "ارسال پیامک",
              href: "/admin/broadcast-sms",
              icon: <SmsIcon />,
              permission: "shop_sms",
            },
          ]
        : [];

      return [
        ...clubItems,
        { id: "referral", label: "پنل معرفی", href: "/admin/referral", icon: <ShareIcon />, permission: "referral" },
        {
          id: "sms-logs",
          label: "پیامک‌های فروشگاه",
          href: "/admin/shop-sms-logs",
          icon: <SmsIcon />,
          permission: "shop_sms",
        },
        {
          id: "sms-packages",
          label: "خرید بسته پیامک",
          href: "/admin/sms-packages",
          icon: <ShoppingCartCheckoutIcon />,
          permission: "shop_sms",
        },
        {
          id: "shop-plans",
          label: "تمدید اشتراک",
          href: "/admin/shop-plans",
          icon: <CardMembershipIcon />,
        },
      ];
    },
    [customerClubEnabled],
  );

  const smartClubChildren: NavLeaf[] = useMemo(
    () =>
      smartClubEnabled
        ? [
            {
              id: "smart-club-home",
              label: "داشبورد هوشمند",
              href: "/admin/smart-club",
              icon: <AutoAwesomeIcon />,
              permission: ["customers", "shop_sms"],
            },
            {
              id: "smart-club-customers",
              label: "لیست مشتریان",
              href: "/admin/smart-club/customers",
              icon: <PeopleIcon />,
              permission: "customers",
            },
            {
              id: "smart-club-actions",
              label: "پیشنهاد اقدام",
              href: "/admin/smart-club/actions",
              icon: <BoltOutlinedIcon />,
              permission: "customers",
            },
            {
              id: "smart-club-campaigns",
              label: "کمپین‌ها",
              href: "/admin/smart-club/campaigns",
              icon: <CampaignOutlinedIcon />,
              permission: "customers",
            },
            {
              id: "smart-club-thresholds",
              label: "آستانه‌ها",
              href: "/admin/smart-club/thresholds",
              icon: <TuneOutlinedIcon />,
              permission: "customers",
            },
          ]
        : [],
    [smartClubEnabled],
  );

  const adminChildren: NavLeaf[] = useMemo(
    () => [
      {
        id: "shop-quota",
        label: "مدیریت فروشگاه‌ها",
        href: "/admin/shop-sms-quota",
        icon: <StorefrontIcon />,
      },
      {
        id: "shop-service-access",
        label: "دسترسی فروشگاه",
        href: "/admin/shop-service-access",
        icon: <RoomServiceIcon />,
      },
      {
        id: "sms-orders",
        label: "درخواست‌های بسته پیامک",
        href: "/admin/sms-package-orders",
        icon: <ReceiptLongIcon />,
      },
      {
        id: "sms-gateway",
        label: "درگاه پیامک",
        href: "/admin/sms-gateway",
        icon: <SmsIcon />,
      },
      {
        id: "two-factor-codes",
        label: "کدهای دوعاملی",
        href: "/admin/two-factor-codes",
        icon: <PasswordIcon />,
      },
      {
        id: "shop-plans-admin",
        label: "پلن‌های اکانت",
        href: "/admin/shop-plans/manage",
        icon: <CardMembershipIcon />,
      },
      {
        id: "menu-packages-admin",
        label: "پکیج منوی دیجیتال",
        href: "/admin/menu-packages",
        icon: <RestaurantMenuIcon />,
      },
      {
        id: "product-plans-admin",
        label: "پلن‌های یادینو",
        href: "/admin/product-plans",
        icon: <GroupsIcon />,
      },
      {
        id: "product-plan-orders",
        label: "خریداران یادینو",
        href: "/admin/product-plans/orders",
        icon: <ReceiptLongIcon />,
      },
      {
        id: "marketers",
        label: "بازاریاب‌ها",
        href: "/admin/marketers",
        icon: <CampaignIcon />,
      },
      {
        id: "agency-requests",
        label: "نمایندگی‌ها",
        href: "/admin/agency-requests",
        icon: <HandshakeIcon />,
      },
      {
        id: "consultation-requests",
        label: "درخواست خرید منو",
        href: "/admin/consultation-requests",
        icon: <QrCode2Icon />,
      },
      {
        id: "accounting-service-admin",
        label: "قرارداد حسابداری",
        href: "/admin/accounting-service",
        icon: <GavelIcon />,
      },
      {
        id: "desktop-licenses",
        label: "لایسنس دسکتاپ",
        href: "/admin/desktop-licenses",
        icon: <VpnKeyIcon />,
      },
      {
        id: "desktop-license-logs",
        label: "لاگ اتصال دسکتاپ",
        href: "/admin/desktop-licenses/logs",
        icon: <WifiIcon />,
      },
      {
        id: "site-stats",
        label: "آمار سایت",
        href: "/admin/site-stats",
        icon: <AssessmentIcon />,
      },
      {
        id: "laravel-log",
        label: "لاگ خطای سرور",
        href: "/admin/laravel-log",
        icon: <BugReportIcon />,
      },
    ],
    [],
  );

  const topLinks: NavLink[] = useMemo(
    () => [
      { id: "sale", label: "فروش", href: "/admin", icon: <HomeIcon />, permission: ["pos", "dashboard"] },
      {
        id: "create-product",
        label: "ثبت کالا",
        href: "/admin/product/create",
        icon: <AddBoxIcon />,
        permission: "products",
      },
      {
        id: "sales-list",
        label: "لیست فروش",
        href: "/admin/purchas",
        icon: <ListAltIcon />,
        permission: "pos",
      },
      {
        id: "products",
        label: "محصولات",
        href: "/admin/product",
        icon: <Inventory2Icon />,
        permission: "products",
      },
      {
        id: "orders",
        label: "سفارشات اینترنتی",
        href: "/admin/orders",
        icon: <ShoppingBagIcon />,
        permission: "online_orders",
      },
      {
        id: "table-orders",
        label: "سفارش حضوری",
        href: "/admin/table-orders",
        icon: <TableRestaurantIcon />,
        permission: "shop_tables",
      },
      {
        id: "table-pagers",
        label: "پیجر میز",
        href: "/admin/table-pagers",
        icon: <NotificationsActiveIcon />,
        permission: "shop_tables",
      },
      {
        id: "shop-tables",
        label: "میز و اتاق",
        href: "/admin/shop-tables",
        icon: <TableRestaurantIcon />,
        permission: "shop_tables",
      },
      {
        id: "shop-services",
        label: "خدمات اتاق",
        href: "/admin/shop-services",
        icon: <RoomServiceIcon />,
        permission: "shop_services",
      },
    ],
    [],
  );

  const groups: NavGroup[] = useMemo(() => {
    const filterLeaves = (children: NavLeaf[]) =>
      children.filter((child) => can(child.permission) && (!child.ownerOnly || isRealOwner));
    const base: NavGroup[] = [
      {
        id: "financial",
        label: "مالی",
        icon: <AccountBalanceIcon />,
        children: filterLeaves(financialChildren),
      },
      ...(accountingEnabled
        ? [
            {
              id: "accounting",
              label: "حسابداری",
              icon: <CalculateIcon />,
              children: filterLeaves(accountingChildren),
            } as NavGroup,
          ]
        : []),
      {
        id: "payroll",
        label: "حقوق دستمزد",
        icon: <PaymentsIcon />,
        children: filterLeaves(payrollChildren),
      },
      {
        id: "products",
        label: "مدیریت کالا",
        icon: <InventoryIcon />,
        children: filterLeaves(productChildren),
      },
      {
        id: "sms",
        label: customerClubEnabled ? "باشگاه مشتریان" : "پیامک",
        icon: customerClubEnabled ? <GroupsIcon /> : <SmsIcon />,
        children: smsChildren.filter((child) => can(child.permission)),
      },
      ...(smartClubEnabled && smartClubChildren.length > 0
        ? [
            {
              id: "smart-club",
              label: "باشگاه هوشمند",
              icon: <AutoAwesomeIcon />,
              children: smartClubChildren.filter((child) => can(child.permission)),
            } as NavGroup,
          ]
        : []),
    ].filter((group) => group.children.length > 0);
    if (isSuperAdmin) {
      base.push({
        id: "admin",
        label: "ادمین",
        icon: <AdminPanelSettingsIcon />,
        children: adminChildren,
      });
    }
    return base;
  }, [accountingChildren, accountingEnabled, adminChildren, can, customerClubEnabled, financialChildren, isRealOwner, isSuperAdmin, payrollChildren, productChildren, smartClubChildren, smartClubEnabled, smsChildren]);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const activeGroup = groups.find((group) => groupHasActive(pathname, group.children));
    if (activeGroup) setExpandedId(activeGroup.id);
  }, [groups, pathname]);

  const toggleGroup = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const itemSx = (active: boolean) => ({
    mx: 0.75,
    mb: 0.25,
    borderRadius: "8px",
    minHeight: 36,
    py: 0.5,
    px: 1,
    gap: 0.5,
    direction: "ltr",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    color: active ? "#fff" : "var(--admin-text)",
    bgcolor: active ? "var(--admin-accent)" : "transparent",
    "&:hover": {
      bgcolor: active ? "var(--admin-accent-hover)" : "var(--admin-menu-hover)",
    },
    "& .nav-label-cluster": {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: 0.75,
      flex: "1 1 auto",
      minWidth: 0,
      marginLeft: "auto",
    },
    "& .MuiListItemIcon-root": {
      minWidth: 28,
      marginRight: 0,
      marginLeft: 0,
      color: active ? "#fff" : "var(--admin-accent)",
      "& .MuiSvgIcon-root": { fontSize: 18 },
    },
    "& .MuiListItemText-root": {
      flex: "0 1 auto",
      margin: 0,
      textAlign: "right",
    },
    "& .MuiListItemText-primary": {
      fontSize: "12px",
      fontWeight: active ? 700 : 500,
      textAlign: "right",
    },
    "& .nav-expand-icon": {
      fontSize: 18,
      color: "var(--admin-text-muted)",
      flexShrink: 0,
    },
  });

  const childItemSx = (active: boolean) => ({
    ...itemSx(active),
    mx: 1,
    minHeight: 32,
    py: 0.35,
    pr: 0.5,
    pl: 1.25,
    bgcolor: active ? "var(--admin-accent)" : "transparent",
    "& .MuiListItemIcon-root": {
      minWidth: 24,
      color: active ? "#fff" : "var(--admin-text-muted)",
      "& .MuiSvgIcon-root": { fontSize: 16 },
    },
    "& .MuiListItemText-primary": {
      fontSize: "11px",
      fontWeight: active ? 700 : 500,
      textAlign: "right",
    },
  });

  const renderLeaf = (leaf: NavLeaf | NavLink, active: boolean, nested = false) => (
    <ListItemButton
      key={leaf.id}
      onClick={() => onNavigate(leaf.href)}
      sx={nested ? childItemSx(active) : itemSx(active)}
    >
      <Box className="nav-label-cluster">
        <ListItemText primary={leaf.label} />
        <ListItemIcon>
          {leaf.href === "/admin/table-orders" && pendingTableOrders > 0 ? (
            <Badge
              badgeContent={pendingTableOrders}
              color="error"
              max={99}
              sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16 } }}
            >
              {leaf.icon}
            </Badge>
          ) : leaf.href === "/admin/table-pagers" && pendingPagers > 0 ? (
            <Badge
              badgeContent={pendingPagers}
              color="error"
              max={99}
              sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16 } }}
            >
              {leaf.icon}
            </Badge>
          ) : leaf.href === "/admin/shop-services" && pendingServiceRequests > 0 ? (
            <Badge
              badgeContent={pendingServiceRequests}
              color="error"
              max={99}
              sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16 } }}
            >
              {leaf.icon}
            </Badge>
          ) : (
            leaf.icon
          )}
        </ListItemIcon>
      </Box>
    </ListItemButton>
  );

  const renderGroup = (group: NavGroup) => {
    const open = expandedId === group.id;
    return (
      <Box
        key={group.id}
        sx={{
          mx: 0.75,
          mb: 0.25,
          borderRadius: "8px",
          overflow: "hidden",
          bgcolor: open ? "var(--admin-surface-nested)" : "transparent",
          outline: open ? "1px solid var(--admin-accent-border)" : "none",
        }}
      >
        <ListItemButton
          onClick={() => toggleGroup(group.id)}
          sx={{
            ...itemSx(false),
            mx: 0,
            mb: 0,
            borderRadius: open ? "8px 8px 0 0" : "8px",
            bgcolor: open ? "var(--admin-menu-hover)" : "transparent",
            "&:hover": {
              bgcolor: "var(--admin-menu-hover)",
            },
            "& .MuiListItemText-primary": {
              fontSize: "12px",
              fontWeight: open ? 700 : 500,
              textAlign: "right",
            },
            "& .nav-expand-icon": {
              fontSize: 18,
              color: open ? "var(--admin-accent)" : "var(--admin-text-muted)",
              flexShrink: 0,
            },
          }}
        >
          <ExpandMoreIcon
            className="nav-expand-icon"
            sx={{
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.2s ease",
            }}
          />
          <Box className="nav-label-cluster">
            <ListItemText primary={group.label} />
            <ListItemIcon>{group.icon}</ListItemIcon>
          </Box>
        </ListItemButton>
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List dense disablePadding sx={{ pb: 0.5 }}>
            {group.children.map((child) =>
              renderLeaf(child, isPathActive(pathname, child.href), true),
            )}
          </List>
        </Collapse>
      </Box>
    );
  };

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "var(--admin-surface)",
      }}
    >
        <Box
          sx={{
            px: 1.25,
            py: 1.25,
            display: "flex",
            flexDirection: "row-reverse",
            alignItems: "center",
            gap: 1,
            borderBottom: "1px solid var(--admin-border)",
            flexShrink: 0,
          }}
        >
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: "8px",
              bgcolor: "var(--admin-accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <StorefrontIcon sx={{ fontSize: 16, color: "var(--admin-on-accent)" }} />
          </Box>
          <Typography
            sx={{
              color: "var(--admin-text)",
              fontSize: "12px",
              fontWeight: 700,
              lineHeight: 1.3,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              flex: 1,
              textAlign: "right",
            }}
          >
            {shopName}
          </Typography>
        </Box>

      {accessBanner ? <Box sx={{ px: 0.75, pt: 0.75, flexShrink: 0 }}>{accessBanner}</Box> : null}

      <List
        dense
        disablePadding
        sx={{
          flex: 1,
          overflowY: "auto",
          py: 0.75,
          "&::-webkit-scrollbar": { width: 4 },
          "&::-webkit-scrollbar-thumb": {
            bgcolor: "var(--admin-border)",
            borderRadius: 4,
          },
        }}
      >
        {topLinks[0] && can(topLinks[0].permission)
          ? renderLeaf(topLinks[0], isPathActive(pathname, topLinks[0].href))
          : null}
        {topLinks.slice(1, 4).filter((link) => can(link.permission)).map((link) =>
          renderLeaf(link, isPathActive(pathname, link.href)),
        )}
        {groups.filter((g) => g.id === "financial" || g.id === "accounting").map(renderGroup)}
        {topLinks.slice(4).filter((link) =>
          can(link.permission) &&
          ((link.id !== "table-orders" && link.id !== "table-pagers" && link.id !== "shop-tables" && link.id !== "shop-services") ||
            (link.id === "table-orders" && restaurantCafeEnabled) ||
            (link.id === "table-pagers" && (restaurantCafeEnabled || roomServicesEnabled)) ||
            (link.id === "shop-tables" && (restaurantCafeEnabled || roomServicesEnabled)) ||
            (link.id === "shop-services" && roomServicesEnabled)),
        ).map((link) =>
          renderLeaf(link, isPathActive(pathname, link.href)),
        )}
        {groups.filter((g) => g.id !== "financial" && g.id !== "accounting").map(renderGroup)}
      </List>

      {can(["settings", "backup"]) ? (
      <Box
        sx={{
          flexShrink: 0,
          borderTop: "1px solid var(--admin-border)",
          pt: 0.5,
          pb: 0.75,
          bgcolor: "var(--admin-surface)",
        }}
      >
        <List dense disablePadding>
          <ListItemButton
            onClick={() => onNavigate("/admin/settings")}
            sx={itemSx(isPathActive(pathname, "/admin/settings"))}
          >
            <Box className="nav-label-cluster">
              <ListItemText primary="تنظیمات" />
              <ListItemIcon>
                <SettingsIcon />
              </ListItemIcon>
            </Box>
          </ListItemButton>
        </List>
      </Box>
      ) : null}

    </Box>
  );
}
