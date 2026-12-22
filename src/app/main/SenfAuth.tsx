"use client";

import { useState } from "react";
import Link from "next/link";
import VahedSenfi from "@/app/coponent/VahedSenfi";
import LoginPagee from "@/app/coponent/LoginPagee";
import Akasan from "./login/Akasan";
import SenfThemeToggle from "./SenfThemeToggle";

export default function SenfAuth() {
  const [registering, setRegistering] = useState(false);
  const [memberType, setMemberType] = useState<"guild" | "photo" | null>(null);

  const resetRegister = () => {
    setRegistering(false);
    setMemberType(null);
  };

  if (registering && memberType === null) {
    return (
      <div className="senf-auth">
        <div className="senf-auth-top" style={{ justifyContent: "space-between", marginBottom: 16 }}>
          <p className="senf-brand" style={{ margin: 0 }}>
            <Link href="/senf">مدیریت صنف عکاسی</Link>
          </p>
          <SenfThemeToggle />
        </div>
        <h1>ثبت‌نام عضو</h1>
        <p>نوع عضویت را انتخاب کنید.</p>
        <div className="senf-type-pick">
          <button type="button" onClick={() => setMemberType("guild")}>
            واحد صنفی
          </button>
          <button type="button" onClick={() => setMemberType("photo")}>
            عکاس و فیلم‌بردار
          </button>
        </div>
        <button type="button" className="senf-secondary-btn" onClick={resetRegister}>
          انصراف
        </button>
      </div>
    );
  }

  if (registering) {
    return (
      <div className="senf-auth">
        <div className="senf-auth-top" style={{ justifyContent: "space-between", marginBottom: 16 }}>
          <p className="senf-brand" style={{ margin: 0 }}>
            <Link href="/senf">مدیریت صنف عکاسی</Link>
          </p>
          <SenfThemeToggle />
        </div>
        <h1>ثبت‌نام عضو</h1>
        <p>مدارک را بارگذاری کنید و اطلاعات را تکمیل کنید.</p>
        {memberType === "guild" ? <VahedSenfi /> : <Akasan />}
        <button type="button" className="senf-secondary-btn" onClick={resetRegister}>
          انصراف
        </button>
      </div>
    );
  }

  return (
    <div className="senf-auth">
      <div className="senf-auth-top" style={{ justifyContent: "space-between", marginBottom: 16 }}>
        <p className="senf-brand" style={{ margin: 0 }}>
          <Link href="/senf">مدیریت صنف عکاسی</Link>
        </p>
        <SenfThemeToggle />
      </div>
      <h1>ورود به پنل</h1>
      <p>با شماره موبایل و کلمه عبور وارد شوید.</p>
      <LoginPagee />
      <button type="button" className="senf-secondary-btn" onClick={() => setRegistering(true)}>
        ثبت‌نام جدید
      </button>
    </div>
  );
}
