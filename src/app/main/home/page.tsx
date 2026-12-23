"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import { isSenfSuperAdminUser } from "@/app/lib/senfAkasi";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import AssignmentIcon from "@mui/icons-material/Assignment";
import InsertInvitationIcon from "@mui/icons-material/InsertInvitation";
import SmsIcon from "@mui/icons-material/Sms";
import AirplanemodeInactiveIcon from "@mui/icons-material/AirplanemodeInactive";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import SenfDashCard from "../SenfDashCard";

export default function AdminHomePage() {
  const router = useRouter();
  const [superAdmin, setSuperAdmin] = useState(false);
  const [roleReady, setRoleReady] = useState(false);

  useEffect(() => {
    try {
      setSuperAdmin(isSenfSuperAdminUser(JSON.parse(localStorage.getItem("user") || "null")));
    } catch {
      setSuperAdmin(false);
    }
    setRoleReady(true);
  }, []);

  return (
    <div>
      <h1 className="senf-page-title">داشبورد ادمین</h1>
      <p className="senf-page-sub">مدیریت واحدها، اعضا و وضعیت‌های در انتظار بررسی</p>

      <SenfDashCard
        title="واحدهای صنفی"
        hint="بررسی و تأیید آتلیه‌ها"
        icon={<StorefrontOutlinedIcon fontSize="small" />}
        onClick={() => router.push("/main/atelie")}
      />
      <SenfDashCard
        title="عکاسان و فیلم‌برداران"
        hint="احراز هویت و کارت فعالیت"
        icon={<PhotoCameraOutlinedIcon fontSize="small" />}
        onClick={() => router.push("/main/cameraman")}
      />
      <SenfDashCard
        title="مراسمات ثبت شده"
        hint="لیست مراسم‌های واحدهای صنفی"
        icon={<InsertInvitationIcon fontSize="small" />}
        onClick={() => router.push("/main/marasemat")}
      />
      <SenfDashCard
        title="پیامک‌های ارسال شده"
        hint="گزارش اطلاع‌رسانی"
        icon={<SmsIcon fontSize="small" />}
        onClick={() => router.push("/main/payamak")}
      />
      <SenfDashCard
        title="مرخصی‌ها"
        hint="تأیید یا رد درخواست اعضا"
        icon={<AirplanemodeInactiveIcon fontSize="small" />}
        onClick={() => router.push("/main/morakhasi")}
      />
      <SenfDashCard
        title="تالارها"
        hint="مدیریت تالارهای ثبت‌شده"
        icon={<AssignmentIcon fontSize="small" />}
        onClick={() => router.push("/main/talar")}
      />
      {roleReady && !superAdmin && (
        <SenfDashCard
          title="بسته پیامکی"
          hint="مشاهده شارژ و خرید بسته"
          icon={<SmsOutlinedIcon fontSize="small" />}
          onClick={() => router.push("/main/sms-packages")}
        />
      )}
      {superAdmin && (
        <SenfDashCard
          title="ادمین‌های شهری"
          hint="اعطای دسترسی ادمین برای هر شهر"
          icon={<AdminPanelSettingsOutlinedIcon fontSize="small" />}
          onClick={() => router.push("/main/admins")}
        />
      )}
    </div>
  );
}
