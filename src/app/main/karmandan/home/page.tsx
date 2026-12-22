"use client";

import { useRouter } from "next/navigation";
import AddIcon from "@mui/icons-material/Add";
import ViewWeekIcon from "@mui/icons-material/ViewWeek";
import InsertInvitationIcon from "@mui/icons-material/InsertInvitation";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import { useMyContext } from "../../layout";
import SenfDashCard from "../../SenfDashCard";

export default function StaffHomePage() {
  const router = useRouter();
  const { myProp } = useMyContext();
  const waiting =
    myProp.atelier === "wait" ||
    myProp.cameraman === "wait" ||
    myProp.akas === "wait" ||
    myProp.helishot === "wait";

  return (
    <div>
      <h1 className="senf-page-title">خانه</h1>
      {waiting ? (
        <p className="senf-page-sub">حساب شما در انتظار تأیید اتحادیه است.</p>
      ) : (
        <p className="senf-page-sub">ثبت مراسم، مرخصی و پیگیری وضعیت‌ها</p>
      )}

      {myProp.atelier == "true" && (
        <SenfDashCard
          action
          title="ثبت مراسم جدید"
          hint="تاریخ، تالار و عوامل مراسم"
          icon={<AddIcon fontSize="small" />}
          onClick={() => router.push("/main/karmandan/atelie/create")}
        />
      )}

      {myProp.atelier == "true" && (
        <SenfDashCard
          title="مراسمات ثبت شده"
          hint="مشاهده مراسم‌های واحد صنفی"
          icon={<ViewWeekIcon fontSize="small" />}
          onClick={() => router.push("/main/karmandan/atelie")}
        />
      )}

      {(myProp.akas === "true" || myProp.cameraman == "true" || myProp.helishot === "true") && (
        <SenfDashCard
          action
          title="ثبت مرخصی"
          hint="بازه زمانی عدم حضور"
          icon={<AddIcon fontSize="small" />}
          onClick={() => router.push("/main/karmandan/cameraman/create")}
        />
      )}

      {(myProp.akas === "true" || myProp.cameraman == "true" || myProp.helishot === "true") && (
        <SenfDashCard
          title="مرخصی‌ها"
          hint="وضعیت درخواست‌های قبلی"
          icon={<EventBusyOutlinedIcon fontSize="small" />}
          onClick={() => router.push("/main/karmandan/cameraman")}
        />
      )}

      {(myProp.akas === "true" || myProp.cameraman == "true" || myProp.helishot === "true") && (
        <SenfDashCard
          title="مراسمات"
          hint="مراسم‌هایی که در آن حضور دارید"
          icon={<InsertInvitationIcon fontSize="small" />}
          onClick={() => router.push("/main/karmandan/cameraman/marasemat")}
        />
      )}
    </div>
  );
}
