"use client";
import { useState, useEffect, useRef } from "react";
import {
  Badge,
  Box,
  Typography,
  IconButton,
  Container,
  Button,
  Drawer,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import { useTableOrdersPending } from "@/app/admin/table-orders/TableOrdersPendingProvider";
import FinanceRemindersBell from "@/app/admin/finance-reminders/FinanceRemindersBell";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import LockResetIcon from "@mui/icons-material/LockReset";
import AdminChangePasswordDialog from "@/app/admin/components/AdminChangePasswordDialog";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CloudOffIcon from "@mui/icons-material/CloudOff";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import CircularProgress from "@mui/material/CircularProgress";
import { useForcedOffline } from "@/app/admin/ForcedOfflineProvider";
import { useRouter, usePathname } from "next/navigation";
import { isSuperAdminUser, getUserPhoneFromRecord } from "@/app/lib/superAdmin";
import { WEBINO_CHATBOT_TOGGLE_EVENT } from "@/app/coponent/WebinoChatbot";
import {
  PosFullscreenExitHint,
  PosFullscreenToggleButton,
  usePosFullscreen,
} from "@/app/admin/PosFullscreenControls";
import {
  getShopAccessFromUser,
  getAccessMenuSummary,
  readStoredShopAccessExpired,
  isShopAccessExpiredInfo,
  SHOP_ACCESS_EXPIRED_EVENT,
  SHOP_ACCESS_CLEARED_EVENT,
  formatAccessEndDate,
} from "@/app/lib/shopAccess";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CardMembershipIcon from "@mui/icons-material/CardMembership";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import { AUDITOR_SELECT_SHOP_PATH } from "@/app/lib/shopPermissions";
import AdminHamburgerSidebar, {
  ADMIN_SIDEBAR_WIDTH,
} from "@/app/admin/AdminHamburgerSidebar";
import { ADMIN_MENU_CART_WIDTH_VAR } from "@/app/admin/adminMenuCartLayout";
import { useAdminTheme } from "@/app/admin/theme/useAdminTheme";

function lastPhoneDigits(phone: string, count = 4): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= count) return phone;
  return digits.slice(-count);
}

function compactPersonName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "کاربر";
  const parts = trimmed.split(/\s+/);
  return parts[0] || trimmed;
}

interface HeaderProps {
  title?: string;
  rightAction?: React.ReactNode;
  showBack?: boolean;
  backUrl?: string;
  onBack?: () => void;
}

export default function Header({
  title,
  rightAction,
  showBack = false,
  backUrl = "/admin",
  onBack,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { mode, setMode } = useAdminTheme();
  const { forcedOffline, probing, toggleForcedOffline } = useForcedOffline();
  const { isFullscreen, showExitHint, setShowExitHint, exitFullscreen, toggleFullscreen } =
    usePosFullscreen();
  const showPosFullscreenToggle = pathname === "/admin";
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuAnchor, setProfileMenuAnchor] = useState<null | HTMLElement>(null);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const { count: pendingTableOrders } = useTableOrdersPending();
  const [user, setUser] = useState<any>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [shopAccessExpired, setShopAccessExpired] = useState(false);
  const [expiredAccessInfo, setExpiredAccessInfo] =
    useState<ReturnType<typeof getShopAccessFromUser>>(null);
  const compactIdentity = useMediaQuery("(max-width:600px)");
  const headerRef = useRef<HTMLDivElement>(null);

  const syncAccessState = () => {
    const userData = localStorage.getItem("user");
    let parsedUser: Record<string, unknown> | null = null;
    if (userData) {
      try {
        parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      } catch (error) {
        console.error("خطا در خواندن اطلاعات کاربر:", error);
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setIsSuperAdmin(isSuperAdminUser());

    const storedExpired = readStoredShopAccessExpired();
    const access = storedExpired ?? getShopAccessFromUser(parsedUser);
    const expired =
      !isSuperAdminUser() && (!!storedExpired || isShopAccessExpiredInfo(access));
    setShopAccessExpired(expired);
    setExpiredAccessInfo(expired ? access : null);
  };

  useEffect(() => {
    syncAccessState();

    const onExpired = () => syncAccessState();
    const onCleared = () => syncAccessState();

    window.addEventListener(SHOP_ACCESS_EXPIRED_EVENT, onExpired);
    window.addEventListener(SHOP_ACCESS_CLEARED_EVENT, onCleared);
    return () => {
      window.removeEventListener(SHOP_ACCESS_EXPIRED_EVENT, onExpired);
      window.removeEventListener(SHOP_ACCESS_CLEARED_EVENT, onCleared);
    };
  }, []);

  const loadUser = () => {
    syncAccessState();
  };

  const shopAccess = user ? getShopAccessFromUser(user) : null;
  const shopAccessSummary =
    !shopAccessExpired && user ? getAccessMenuSummary(shopAccess) : null;

  const displayPhone = user
    ? getUserPhoneFromRecord(user as Record<string, unknown>)
    : "";
  const fullPersonName = String(user?.name || user?.fullName || "کاربر");
  const headerPersonName = compactIdentity
    ? compactPersonName(fullPersonName)
    : fullPersonName;
  const headerPhone = compactIdentity ? lastPhoneDigits(displayPhone) : displayPhone;
  const shopDisplayName =
    user?.atelier?.name ||
    user?.atelier_name ||
    user?.shop_name ||
    user?.name ||
    "فروشگاه";

  const isAuditor = Boolean(user?.shop_is_auditor);
  const auditorShopCount = Array.isArray(user?.auditor_shops) ? user.auditor_shops.length : 0;

  const handleSwitchShop = () => {
    setProfileMenuAnchor(null);
    router.push(AUDITOR_SELECT_SHOP_PATH);
  };

  const handleBuySubscription = () => {
    handleMenuClose();
    router.push("/admin/shop-plans");
  };

  const handleLogout = () => {
    setProfileMenuAnchor(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("shop_access_expired");
    router.push("/admin/login");
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setProfileMenuAnchor(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setProfileMenuAnchor(null);
  };

  const handleOpenChangePassword = () => {
    handleProfileMenuClose();
    setChangePasswordOpen(true);
  };

  const handleMenuOpen = () => {
    loadUser();
    setMenuOpen(true);
  };

  const handleMenuClose = () => {
    setMenuOpen(false);
  };

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () => {
      document.documentElement.style.setProperty("--admin-header-height", `${el.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--admin-header-height");
    };
  }, [shopAccessExpired, title, compactIdentity, showBack]);

  const handleMenuClick = (path: string) => {
    router.push(path);
    handleMenuClose();
  };

  if (pathname?.includes("/login") || pathname?.includes("/print")) {
    return null;
  }

  const sidebarContent = (
    <AdminHamburgerSidebar
      pathname={pathname}
      shopName={shopDisplayName}
      isSuperAdmin={isSuperAdmin}
      onNavigate={handleMenuClick}
      accessBanner={
        shopAccessExpired && !isSuperAdmin ? (
          <Box>
            <Box
              sx={{
                px: 1.25,
                py: 1,
                mb: 0.5,
                borderRadius: "8px",
                backgroundColor: "rgba(244, 67, 54, 0.12)",
                border: "1px solid rgba(244, 67, 54, 0.35)",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.5 }}>
                <WarningAmberIcon sx={{ color: "var(--admin-error)", fontSize: 16 }} />
                <Typography
                  sx={{ color: "var(--admin-text)", fontSize: "11px", fontWeight: 700 }}
                >
                  اعتبار فروشگاه تمام شده
                </Typography>
              </Box>
              <Typography
                sx={{ color: "var(--admin-text-muted)", fontSize: "10px", lineHeight: 1.5 }}
              >
                {expiredAccessInfo?.shop_access_ends_at
                  ? `پایان اعتبار: ${formatAccessEndDate(expiredAccessInfo.shop_access_ends_at)}`
                  : "برای ادامه استفاده، اشتراک تهیه کنید."}
              </Typography>
            </Box>
            <Button
              fullWidth
              size="small"
              onClick={handleBuySubscription}
              startIcon={<CardMembershipIcon sx={{ fontSize: 16 }} />}
              sx={{
                mb: 0.5,
                color: "var(--admin-text)",
                fontSize: "11px",
                backgroundColor: "rgba(255, 152, 0, 0.15)",
                "&:hover": { backgroundColor: "rgba(255, 152, 0, 0.28)" },
              }}
            >
              خرید اشتراک
            </Button>
          </Box>
        ) : shopAccessSummary ? (
          <Box
            sx={{
              px: 1.25,
              py: 1,
              mb: 0.5,
              borderRadius: "8px",
              backgroundColor: "var(--admin-info-bg)",
              border: "1px solid var(--admin-info-border)",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.5 }}>
              <EventAvailableIcon sx={{ color: "var(--admin-info-icon)", fontSize: 16 }} />
              <Typography
                sx={{ color: "var(--admin-text)", fontSize: "11px", fontWeight: 700 }}
              >
                اعتبار کاربری
              </Typography>
            </Box>
            <Typography
              sx={{ color: "var(--admin-text-muted)", fontSize: "10px", lineHeight: 1.5 }}
            >
              {shopAccessSummary}
            </Typography>
          </Box>
        ) : null
      }
    />
  );

  const drawerPaperSx = {
    width: ADMIN_SIDEBAR_WIDTH,
    backgroundColor: "var(--admin-surface)",
    borderLeft: "1px solid var(--admin-accent-border)",
    borderRight: "none",
    borderRadius: 0,
    boxSizing: "border-box",
    height: "100%",
    overflow: "hidden",
  } as const;

  return (
    <Box
      ref={headerRef}
      sx={{
        position: "sticky",
        top: 0,
        zIndex: (theme) => theme.zIndex.drawer + 2,
        backgroundColor: "var(--admin-header-bg)",
        paddingTop: { xs: "6px", md: pathname === "/admin" ? "6px" : "16px" },
        paddingBottom: { xs: "6px", md: pathname === "/admin" ? "6px" : "16px" },
        marginBottom: { xs: "6px", md: pathname === "/admin" ? "4px" : "16px" },
        minWidth: 0,
        pl: `var(${ADMIN_MENU_CART_WIDTH_VAR}, 0px)`,
        pr: { md: `${ADMIN_SIDEBAR_WIDTH}px` },
      }}
    >
      {showPosFullscreenToggle ? (
        <PosFullscreenExitHint
          visible={isFullscreen}
          showExitHint={showExitHint}
          setShowExitHint={setShowExitHint}
          onExit={exitFullscreen}
        />
      ) : null}
      {/* Desktop: fixed right sidebar */}
      <Drawer
        variant="permanent"
        anchor="right"
        open
        sx={{
          display: { xs: "none", md: "block" },
          width: ADMIN_SIDEBAR_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            ...drawerPaperSx,
            position: "fixed",
            right: 0,
            left: "auto",
            top: 0,
            zIndex: (theme) => theme.zIndex.drawer,
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* Mobile: temporary right drawer */}
      <Drawer
        variant="temporary"
        anchor="right"
        open={menuOpen}
        onClose={handleMenuClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          zIndex: (theme) => theme.zIndex.modal + 1,
          "& .MuiDrawer-paper": drawerPaperSx,
        }}
      >
        {sidebarContent}
      </Drawer>

      <Container maxWidth="xl" disableGutters sx={{ px: { xs: 1, md: 3 }, minWidth: 0, overflow: "hidden" }}>
        {shopAccessExpired && !isSuperAdmin && (
          <Box
            sx={{
              mb: 1.5,
              p: { xs: 1.5, md: 2 },
              borderRadius: "12px",
              backgroundColor: "rgba(244, 67, 54, 0.15)",
              border: "1px solid rgba(244, 67, 54, 0.45)",
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "stretch", sm: "center" },
              gap: { xs: 1.25, sm: 2 },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 1,
                flex: 1,
                minWidth: 0,
              }}
            >
              <WarningAmberIcon
                sx={{ color: "var(--admin-error)", fontSize: 22, mt: 0.25, flexShrink: 0 }}
              />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: "13px", md: "15px" },
                    color: "var(--admin-text)",
                    lineHeight: 1.5,
                  }}
                >
                  اعتبار فروشگاه تمام شده است
                </Typography>
                {expiredAccessInfo?.shop_access_ends_at && (
                  <Typography
                    sx={{
                      fontSize: "12px",
                      color: "var(--admin-text-muted)",
                      mt: 0.5,
                      lineHeight: 1.5,
                      wordBreak: "break-word",
                    }}
                  >
                    پایان اعتبار:{" "}
                    {formatAccessEndDate(expiredAccessInfo.shop_access_ends_at)}
                    {expiredAccessInfo.shop_access_days_remaining != null &&
                      ` — ${expiredAccessInfo.shop_access_days_remaining.toLocaleString("fa-IR")} روز`}
                  </Typography>
                )}
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<CardMembershipIcon />}
              onClick={handleBuySubscription}
              sx={{
                flexShrink: 0,
                width: { xs: "100%", sm: "auto" },
                backgroundColor: "var(--admin-warning)",
                fontWeight: 700,
                fontSize: { xs: "13px", md: "14px" },
                py: { xs: 1, sm: 0.75 },
                px: 2,
                whiteSpace: "nowrap",
                "&:hover": { backgroundColor: "var(--admin-warning-hover)" },
              }}
            >
              خرید اشتراک
            </Button>
          </Box>
        )}

        <Box
          sx={{
            backgroundColor: "var(--admin-surface)",
            color: "var(--admin-text)",
            padding: { xs: "8px 10px", md: "16px 24px" },
            borderRadius: { xs: "12px", md: "16px" },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            border: "1px solid var(--admin-header-bar-border)",
            gap: { xs: "6px", md: "16px" },
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: "4px", md: "12px" }, flexShrink: 0 }}>
            <IconButton
              data-admin-tour="menu"
              onClick={handleMenuOpen}
              sx={{
                display: { xs: "inline-flex", md: "none" },
                color: "var(--admin-text)",
                backgroundColor: "var(--admin-icon-bg)",
                "&:hover": {
                  backgroundColor: "var(--admin-icon-bg-hover)",
                },
                width: { xs: "36px", md: "48px" },
                height: { xs: "36px", md: "48px" },
                flexShrink: 0,
              }}
            >
              <Badge
                badgeContent={pendingTableOrders}
                color="error"
                max={99}
                invisible={pendingTableOrders <= 0}
                sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16 } }}
              >
                <MenuIcon sx={{ fontSize: { xs: "24px", md: "28px" } }} />
              </Badge>
            </IconButton>

            {showBack && (
              <IconButton
                onClick={() => (onBack ? onBack() : router.push(backUrl))}
                sx={{
                  color: "var(--admin-text)",
                  backgroundColor: "rgba(255,255,255,0.1)",
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.2)",
                  },
                  width: { xs: "36px", md: "48px" },
                  height: { xs: "36px", md: "48px" },
                  flexShrink: 0,
                }}
              >
                <ArrowBackIcon sx={{ fontSize: { xs: "24px", md: "28px" } }} />
              </IconButton>
            )}
          </Box>

          {title ? (
            <Box
              sx={{
                padding: { xs: "4px 4px", md: "8px 20px" },
                borderRadius: { xs: "10px", md: "14px" },
                minWidth: 0,
                flex: "1 1 0",
                overflow: "hidden",
              }}
            >
              <Typography
                sx={{
                  fontWeight: "700",
                  fontSize: { xs: "13px", md: "18px" },
                  color: "var(--admin-text)",
                  textShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textAlign: "center",
                }}
              >
                {title}
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                background: "var(--admin-title-gradient)",
                padding: { xs: "6px 8px", md: "12px 24px" },
                borderRadius: { xs: "12px", md: "16px" },
                minWidth: 0,
                flex: "1 1 0",
                overflow: "hidden",
              }}
            >
              <Typography
                sx={{
                  fontWeight: "700",
                  fontSize: { xs: "14px", md: "20px" },
                  color: "var(--admin-text)",
                  textShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textAlign: "center",
                }}
              >
                {user?.atelier?.name || "فروشگاه"}
              </Typography>
            </Box>
          )}

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: { xs: "4px", md: "12px" },
              minWidth: 0,
              flex: "0 1 auto",
              justifyContent: "flex-end",
              overflow: "hidden",
            }}
          >
            {rightAction && (
              <Box sx={{ display: { xs: "none", sm: "flex" }, alignItems: "center", gap: "8px", flexShrink: 0 }}>
                {rightAction}
              </Box>
            )}
            {user && (
              <>
                <Box
                  role="button"
                  tabIndex={0}
                  aria-haspopup="menu"
                  aria-expanded={Boolean(profileMenuAnchor)}
                  onClick={handleProfileMenuOpen}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleProfileMenuOpen(e as unknown as React.MouseEvent<HTMLElement>);
                    }
                  }}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: { xs: "4px", md: "12px" },
                    minWidth: 0,
                    flex: "1 1 auto",
                    justifyContent: "flex-end",
                    overflow: "hidden",
                    cursor: "pointer",
                    borderRadius: "10px",
                    px: { xs: 0.25, md: 0.5 },
                    py: 0.25,
                    "&:hover": {
                      backgroundColor: "var(--admin-menu-hover, rgba(255,255,255,0.06))",
                    },
                  }}
                >
                  <PersonIcon
                    sx={{
                      fontSize: { xs: "20px", md: "28px" },
                      color: "var(--admin-accent)",
                      flexShrink: 0,
                    }}
                  />
                  <Box sx={{ minWidth: 0, maxWidth: { xs: 72, sm: 140, md: 220 }, textAlign: "right" }}>
                    <Typography
                      title={fullPersonName}
                      sx={{
                        fontSize: { xs: "12px", md: "18px" },
                        fontWeight: "700",
                        color: "var(--admin-text)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {headerPersonName}
                    </Typography>
                    {displayPhone && (
                      <Typography
                        component="span"
                        dir="ltr"
                        title={displayPhone}
                        sx={{
                          display: "block",
                          fontSize: { xs: "11px", md: "13px" },
                          color: "var(--admin-text-muted)",
                          marginTop: "2px",
                          letterSpacing: "0.02em",
                          unicodeBidi: "plaintext",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {headerPhone}
                      </Typography>
                    )}
                  </Box>
                </Box>
                <Menu
                  anchorEl={profileMenuAnchor}
                  open={Boolean(profileMenuAnchor)}
                  onClose={handleProfileMenuClose}
                  anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                  transformOrigin={{ vertical: "top", horizontal: "left" }}
                  slotProps={{
                    paper: {
                      sx: {
                        mt: 0.75,
                        minWidth: 190,
                        bgcolor: "var(--admin-surface)",
                        color: "var(--admin-text)",
                        border: "1px solid var(--admin-border)",
                        backgroundImage: "none",
                        boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                      },
                    },
                  }}
                >
                  <MenuItem onClick={handleOpenChangePassword} sx={{ fontSize: 13, gap: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: 32, color: "var(--admin-accent)" }}>
                      <LockResetIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="تغییر رمز عبور" />
                  </MenuItem>
                  {isAuditor && auditorShopCount > 1 && (
                    <MenuItem onClick={handleSwitchShop} sx={{ fontSize: 13, gap: 0.5 }}>
                      <ListItemIcon sx={{ minWidth: 32, color: "var(--admin-accent)" }}>
                        <SwapHorizIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary="تغییر فروشگاه" />
                    </MenuItem>
                  )}
                  <Divider sx={{ borderColor: "var(--admin-border)" }} />
                  <MenuItem
                    onClick={() => {
                      handleProfileMenuClose();
                      handleLogout();
                    }}
                    sx={{ fontSize: 13, color: "var(--admin-error)" }}
                  >
                    <ListItemIcon sx={{ minWidth: 32, color: "var(--admin-error)" }}>
                      <LogoutIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="خروج" />
                  </MenuItem>
                </Menu>
                <AdminChangePasswordDialog
                  open={changePasswordOpen}
                  onClose={() => setChangePasswordOpen(false)}
                />
                <FinanceRemindersBell />
                {isAuditor ? (
                  <Tooltip
                    title={
                      auditorShopCount > 1
                        ? `حسابرس · ${shopDisplayName} · تغییر فروشگاه`
                        : `حسابرس · ${shopDisplayName}`
                    }
                    arrow
                    enterTouchDelay={500}
                  >
                    <IconButton
                      onClick={auditorShopCount > 1 ? handleSwitchShop : undefined}
                      aria-label="حالت حسابرسی"
                      sx={{
                        color: "var(--admin-info-icon, #38bdf8)",
                        backgroundColor: "var(--admin-info-bg, rgba(56, 189, 248, 0.15))",
                        border: "1px solid var(--admin-info-border, rgba(56, 189, 248, 0.45))",
                        padding: { xs: "5px", md: "8px" },
                        flexShrink: 0,
                        cursor: auditorShopCount > 1 ? "pointer" : "default",
                        "&:hover": {
                          backgroundColor: "var(--admin-icon-bg-hover)",
                        },
                      }}
                    >
                      <FactCheckIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                    </IconButton>
                  </Tooltip>
                ) : null}
                <IconButton
                  onClick={() => window.dispatchEvent(new Event(WEBINO_CHATBOT_TOGGLE_EVENT))}
                  aria-label="دستیار وبینو"
                  sx={{
                    color: "var(--admin-accent)",
                    backgroundColor: "var(--admin-icon-bg)",
                    padding: { xs: "5px", md: "8px" },
                    flexShrink: 0,
                    "&:hover": {
                      backgroundColor: "var(--admin-icon-bg-hover)",
                    },
                  }}
                >
                  <ChatBubbleOutlineIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                </IconButton>
                {showPosFullscreenToggle ? (
                  <Box sx={{ display: { xs: "none", md: "inline-flex" }, flexShrink: 0 }}>
                    <PosFullscreenToggleButton
                      isFullscreen={isFullscreen}
                      onToggle={toggleFullscreen}
                    />
                  </Box>
                ) : null}
                <Tooltip
                  title={
                    forcedOffline
                      ? probing
                        ? "در حال بررسی اینترنت…"
                        : "حالت آفلاین فعال است — برای آنلاین شدن بزنید"
                      : "سوییچ به حالت آفلاین (وقتی اینترنت اذیت می‌کند)"
                  }
                  arrow
                >
                  <IconButton
                    onClick={toggleForcedOffline}
                    aria-label={forcedOffline ? "خروج از حالت آفلاین" : "فعال‌سازی حالت آفلاین"}
                    sx={{
                      color: forcedOffline
                        ? "var(--admin-warning, #f59e0b)"
                        : "var(--admin-accent)",
                      backgroundColor: forcedOffline
                        ? "rgba(245, 158, 11, 0.16)"
                        : "var(--admin-icon-bg)",
                      border: forcedOffline
                        ? "1px solid rgba(245, 158, 11, 0.45)"
                        : "1px solid transparent",
                      padding: { xs: "5px", md: "8px" },
                      flexShrink: 0,
                      "&:hover": {
                        backgroundColor: forcedOffline
                          ? "rgba(245, 158, 11, 0.28)"
                          : "var(--admin-icon-bg-hover)",
                      },
                    }}
                  >
                    {probing ? (
                      <CircularProgress size={18} sx={{ color: "inherit" }} />
                    ) : forcedOffline ? (
                      <CloudOffIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                    ) : (
                      <CloudDoneIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                    )}
                  </IconButton>
                </Tooltip>
                <IconButton
                  onClick={() => setMode(mode === "light" ? "dark" : "light")}
                  aria-label={mode === "light" ? "حالت تیره" : "حالت روشن"}
                  sx={{
                    color: "var(--admin-accent)",
                    backgroundColor: "var(--admin-icon-bg)",
                    padding: { xs: "5px", md: "8px" },
                    flexShrink: 0,
                    "&:hover": {
                      backgroundColor: "var(--admin-icon-bg-hover)",
                    },
                  }}
                >
                  {mode === "light" ? (
                    <DarkModeIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                  ) : (
                    <LightModeIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                  )}
                </IconButton>
                <IconButton
                  onClick={handleLogout}
                  sx={{
                    color: "var(--admin-error)",
                    backgroundColor: "rgba(255, 68, 68, 0.1)",
                    padding: { xs: "5px", md: "8px" },
                    flexShrink: 0,
                    "&:hover": {
                      backgroundColor: "rgba(255, 68, 68, 0.2)",
                    },
                  }}
                >
                  <LogoutIcon sx={{ fontSize: { xs: "18px", md: "24px" } }} />
                </IconButton>
              </>
            )}
            {!user && !rightAction && <Box sx={{ flex: 1 }} />}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
