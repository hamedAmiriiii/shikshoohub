"use client";

import { Box } from "@mui/material";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import ShopHeader from "./componentsShop/ShopHeader";
import { ShopProvider, useShopContext } from "./context/ShopContext";
import { isCustomerAuthPath, isTableReservPath } from "./lib/shopStorefront";

function isOilPath(pathname: string | null) {
  return pathname === "/oil" || Boolean(pathname?.startsWith("/oil/"));
}

function isOilPublicPath(pathname: string | null) {
  return (
    pathname === "/oilservice" || Boolean(pathname?.startsWith("/oilservice/"))
  );
}

function isRepairPath(pathname: string | null) {
  return pathname === "/repair" || Boolean(pathname?.startsWith("/repair/"));
}

function isBilliardPath(pathname: string | null) {
  return (
    pathname === "/billiardkerman" ||
    Boolean(pathname?.startsWith("/billiardkerman/")) ||
    pathname === "/billiard" ||
    Boolean(pathname?.startsWith("/billiard/"))
  );
}

function isMarketerPanelPath(pathname: string | null) {
  return pathname === "/newuser" || Boolean(pathname?.startsWith("/newuser/"));
}

function isSenfPath(pathname: string | null) {
  return (
    pathname === "/senf" ||
    Boolean(pathname?.startsWith("/senf/")) ||
    pathname === "/main" ||
    Boolean(pathname?.startsWith("/main/"))
  );
}

function AppShellContent({ children }: { children: React.ReactNode }) {
  const { searchQuery, setSearchQuery } = useShopContext();
  const pathname = usePathname();

  useEffect(() => {
    (window as Window & { WEBINO_API_ORIGIN?: string }).WEBINO_API_ORIGIN = (
      process.env.NEXT_PUBLIC_BASE_URL || "https://api.webinoo-plus.ir"
    ).replace(/\/$/, "");
  }, []);

  const isAdminPage = pathname?.startsWith("/admin");
  const isLandingPage = pathname === "/" || pathname?.startsWith("/landing");
  const isAgencyRequest = pathname?.startsWith("/agency-request");
  const isCustomerAuth = isCustomerAuthPath(pathname);
  const isReferralPage = pathname?.startsWith("/referrals");
  const isTableReserv = isTableReservPath(pathname);
  const isOilApp = isOilPath(pathname);
  const isOilPublic = isOilPublicPath(pathname);
  const isRepairApp = isRepairPath(pathname);
  const isBilliardApp = isBilliardPath(pathname);
  const isSenfApp = isSenfPath(pathname);

  if (
    isAdminPage ||
    isLandingPage ||
    isAgencyRequest ||
    isCustomerAuth ||
    isReferralPage ||
    isTableReserv ||
    isOilApp ||
    isOilPublic ||
    isRepairApp ||
    isBilliardApp ||
    isSenfApp
  ) {
    return <>{children}</>;
  }

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#f5f5f5", direction: "rtl" }}>
      <ShopHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <Box component="main">{children}</Box>
    </Box>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (
    isOilPath(pathname) ||
    isOilPublicPath(pathname) ||
    isRepairPath(pathname) ||
    isBilliardPath(pathname) ||
    isMarketerPanelPath(pathname) ||
    isSenfPath(pathname)
  ) {
    return <>{children}</>;
  }
  return (
    <ShopProvider>
      <AppShellContent>{children}</AppShellContent>
    </ShopProvider>
  );
}
