import type { Metadata } from "next";
import Link from "next/link";
import SenfThemeProvider from "../main/SenfThemeProvider";
import SenfThemeToggle from "../main/SenfThemeToggle";
import "../main/senf-ui.css";

export const metadata: Metadata = {
  title: "مدیریت صنف عکاسی",
  description: "سامانه یکپارچه ثبت مراسمات، واحدهای صنفی، عکاسان و فیلم‌برداران",
};

const features = [
  { title: "واحدهای صنفی", desc: "ثبت و تأیید آتلیه و واحد صنفی، جدا از پنل فروشگاه." },
  { title: "عکاس و فیلم‌بردار", desc: "احراز هویت، کارت فعالیت و وضعیت تأیید اعضا." },
  { title: "ثبت مراسمات", desc: "ثبت مراسم، تالار و باغ برای واحدهای صنفی تأییدشده." },
  { title: "مرخصی و پیامک", desc: "درخواست مرخصی اعضا و اطلاع‌رسانی پیامکی وضعیت‌ها." },
];

export default function SenfLandingPage() {
  return (
    <SenfThemeProvider>
    <div className="senf-landing" dir="rtl">
      <nav className="senf-landing-nav">
        <Link href="/senf" className="senf-landing-brand">
          مدیریت صنف عکاسی
        </Link>
        <div className="senf-landing-tools">
          <SenfThemeToggle />
          <Link href="/main/login" className="senf-landing-login">
            ورود
          </Link>
        </div>
      </nav>

      <main className="senf-landing-main">
        <p className="senf-landing-kicker">سامانه یکپارچه ثبت مراسمات</p>
        <h1>پنل صنف عکاسی، ساده و جدا از بقیه محصولات</h1>
        <p className="senf-landing-lead">
          ورود واحدهای صنفی، عکاسان و فیلم‌برداران از همین صفحه انجام می‌شود. حساب فروشگاه، تعویض روغن و تعمیرات به این پنل راه ندارند.
        </p>
        <div className="senf-landing-actions">
          <Link href="/main/login" className="primary">ورود به سامانه</Link>
          <Link href="/main/login" className="ghost">ثبت‌نام عضو جدید</Link>
        </div>
        <div className="senf-feature-grid">
          {features.map((item) => (
            <article key={item.title} className="senf-feature">
              <h2>{item.title}</h2>
              <p>{item.desc}</p>
            </article>
          ))}
        </div>
      </main>

      <footer>مدیریت صنف عکاسی — مسیر اختصاصی /senf</footer>
    </div>
    </SenfThemeProvider>
  );
}
