"use client";
import * as React from "react";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import { usePathname, useRouter } from "next/navigation";
import { useMyContext } from "./main/layout";

export default function SimpleBottomNavigationAtelier() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const { myProp } = useMyContext();
  const isGuild = myProp?.atelier === "true";

  const items = [
    ...(isGuild
      ? [{ href: "/main/karmandan/atelie", label: "مراسمات", icon: <EventOutlinedIcon fontSize="small" />, match: "/atelie" }]
      : [{ href: "/main/karmandan/cameraman", label: "مرخصی", icon: <EventOutlinedIcon fontSize="small" />, match: "/cameraman" }]),
    { href: "/main/karmandan/home", label: "خانه", icon: <HomeOutlinedIcon fontSize="small" />, match: "/karmandan/home" },
  ];

  return (
    <nav className="senf-nav">
      {items.map((item) => (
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
