"use client";

import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { usePathname, useRouter } from "next/navigation";
import { SENF_APP_HOME, SENF_STAFF_HOME } from "@/app/lib/senfAkasi";

const HOME_PATHS = new Set(["/main/home", "/main/karmandan/home"]);

export default function SenfBackBar({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const pathname = usePathname() || "";

  if (HOME_PATHS.has(pathname)) return null;

  const fallback = isAdmin ? SENF_APP_HOME : SENF_STAFF_HOME;

  return (
    <div className="senf-backbar">
      <button
        type="button"
        className="senf-back-btn"
        onClick={() => {
          if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
            return;
          }
          router.push(fallback);
        }}
      >
        <ArrowForwardIcon fontSize="small" />
        بازگشت
      </button>
    </div>
  );
}
