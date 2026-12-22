"use client";
import { IconButton, Menu, MenuItem } from "@mui/material";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMyContext } from "./layout";
import { SENF_HOME, SENF_LOGIN } from "@/app/lib/senfAkasi";
import SenfThemeToggle from "./SenfThemeToggle";

export default function Header() {
  const router = useRouter();
  const { myProp } = useMyContext();
  const [load, setLoad] = useState(false);
  const [user, setUser] = useState<any>("");
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("user") || "null");
    if (!stored?.id) router.push(SENF_LOGIN);
    setUser(stored);
    setLoad(true);
  }, [router]);

  const roleLabel =
    myProp.admin == "true"
      ? "ادمین"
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

  const initials = `${user?.name || ""}`.trim().slice(0, 1) || "ک";

  return (
    <header className="senf-header">
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <IconButton
          size="small"
          aria-label="account of current user"
          onClick={(event) => setAnchorEl(event.currentTarget)}
        >
          {user?.personality_image ? (
            <Image
              src={`https://api.webinoo-plus.ir${user.personality_image}`}
              width={42}
              height={42}
              alt=""
              className="senf-avatar"
            />
          ) : (
            <span className="senf-avatar">{initials}</span>
          )}
        </IconButton>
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
