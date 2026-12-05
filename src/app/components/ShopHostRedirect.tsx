"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  getShopCodeFromHostname,
  shopHostPathFor,
} from "@/app/lib/shopHosts";

/** اگر میدلور هاست را ندید، باز هم از دامنهٔ اختصاصی فروشگاه به /{shopCode} برو. */
export default function ShopHostRedirect() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    const shopCode = getShopCodeFromHostname(window.location.hostname);
    if (!shopCode) return;
    const next = shopHostPathFor(pathname, shopCode);
    if (!next) return;
    window.location.replace(
      `${next}${window.location.search}${window.location.hash}`,
    );
  }, [pathname]);

  return null;
}
