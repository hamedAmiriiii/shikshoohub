"use client";
import * as React from "react";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ParkOutlinedIcon from "@mui/icons-material/ParkOutlined";
import { usePathname, useRouter } from "next/navigation";

const ITEMS = [
  { href: "/main/bagh", label: "باغ", icon: <ParkOutlinedIcon fontSize="small" />, match: "/bagh" },
  { href: "/main/talar", label: "تالار", icon: <AccountBalanceOutlinedIcon fontSize="small" />, match: "/talar" },
  { href: "/main/cameraman", label: "اعضا", icon: <PhotoCameraOutlinedIcon fontSize="small" />, match: "/cameraman" },
  { href: "/main/atelie", label: "واحدها", icon: <StorefrontOutlinedIcon fontSize="small" />, match: "/atelie" },
  { href: "/main/home", label: "خانه", icon: <HomeOutlinedIcon fontSize="small" />, match: "/home" },
];

export default function SimpleBottomNavigation() {
  const router = useRouter();
  const pathname = usePathname() || "";

  return (
    <nav className="senf-nav">
      {ITEMS.map((item) => (
        <button
          key={item.href}
          type="button"
          className={pathname.includes(item.match) ? "active" : ""}
          onClick={() => router.push(item.href)}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </nav>
  );
}
