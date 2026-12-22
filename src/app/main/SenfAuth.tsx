"use client";

import { useState } from "react";
import Link from "next/link";
import VahedSenfi from "@/app/coponent/VahedSenfi";
import LoginPagee from "@/app/coponent/LoginPagee";
import Akasan from "./login/Akasan";
import SenfThemeToggle from "./SenfThemeToggle";

export default function SenfAuth() {
  const [registering, setRegistering] = useState(false);
  const [tab, setTab] = useState(0);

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
        <p>نوع عضویت را انتخاب کنید و مدارک را بارگذاری کنید.</p>
        <div className="senf-tabs">
          <button type="button" className={tab === 0 ? "active" : ""} onClick={() => setTab(0)}>
            واحد صنفی
          </button>
          <button type="button" className={tab === 1 ? "active" : ""} onClick={() => setTab(1)}>
            عکاس و فیلم‌بردار
          </button>
        </div>
        {tab === 0 ? <VahedSenfi /> : <Akasan />}
        <button type="button" className="senf-secondary-btn" onClick={() => setRegistering(false)}>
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
