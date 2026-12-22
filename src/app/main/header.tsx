"use client";
import { IconButton, Menu, MenuItem } from "@mui/material";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMyContext } from "./layout";
import { isSenfSuperAdminUser, SENF_HOME, SENF_LOGIN } from "@/app/lib/senfAkasi";
import SenfThemeToggle from "./SenfThemeToggle";
import SenfBackBar from "./SenfBackBar";

function hasUserPhoto(value: unknown): boolean {
  const src = String(value || "").trim();
  if (!src) return false;
  if (src === "/storage" || src === "/storage/" || src.endsWith("/storage") || src.endsWith("/storage/")) {
    return false;
  }
  return true;
}

export default function Header({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const { myProp } = useMyContext();
  const [load, setLoad] = useState(false);
  const [user, setUser] = useState<any>("");
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("user") || "null");
    if (!stored?.id) router.push(SENF_LOGIN);
    setUser(stored);
    setPhotoFailed(false);
    setLoad(true);
  }, [router]);

  const cityName = user?.city?.name ? ` · ${user.city.name}` : "";
  const roleLabel =
    isSenfSuperAdminUser(user)
      ? "سوپرادمین"
      : myProp.admin == "true"
      ? `ادمین${cityName}`
      : myProp.atelier == "wait"
        ? "در انتظار بررسی"
        : myProp.atelier == "true"
          ? "واحد صنفی"
          : myProp.cameraman == "true"
            ? "فیلم بردار"
            : myProp.akas == "true"
              ? "عکاس"
              : myProp.helishot == "true"
                ? "فیلم بردار هوایی"
                : myProp.cameraman == "wait"
                  ? "در انتظار بررسی"
                  : "عضو";

  if (!load) return null;

  const initials = `${user?.name || user?.last_name || ""}`.trim().slice(0, 1) || "ک";
  const photoSrc = hasUserPhoto(user?.personality_image) && !photoFailed
    ? (String(user.personality_image).startsWith("http")
      ? String(user.personality_image)
      : `https://api.webinoo-plus.ir${user.personality_image}`)
    : "";

  return (
    <header className="senf-header">
      <div className="senf-header-identity">
        <SenfBackBar isAdmin={isAdmin} />
        <div>
          <div className="senf-brand">مدیریت صنف عکاسی</div>
          <div className="senf-user-name">
            {user?.name} {user?.last_name}
          </div>
          <span className="senf-role">{roleLabel}</span>
        </div>
      </div>
      <div className="senf-header-actions">
        <SenfThemeToggle />
        <IconButton
          size="small"
          aria-label="account of current user"
          onClick={(event) => setAnchorEl(event.currentTarget)}
        >
          {photoSrc ? (
            <Image
              src={photoSrc}
              width={42}
              height={42}
              alt=""
              className="senf-avatar"
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <span className="senf-avatar">{initials}</span>
          )}
        </IconButton>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              router.push("/main/edit-info");
            }}
          >
            مشاهده اطلاعات
          </MenuItem>
          <MenuItem
            onClick={() => {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              setAnchorEl(null);
              router.push(SENF_HOME);
            }}
          >
            خروج
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}
