"use client";
import { useEffect, useState } from "react";
import { LanguageProvider } from "../coponent/Translate/LanguageProvider";
import SimpleBottomNavigation from "../SimpleBottomNavigation";
import { usePathname, useRouter } from "next/navigation";
import Header from "./header";
import { createContext, useContext } from "react";
import SimpleBottomNavigationAtelier from "../SimpleBottomNavigationAtelier";
import { isSenfAdminPath, isSenfAdminUser, isSenfGuildRole, SENF_APP_HOME, SENF_LOGIN, SENF_STAFF_HOME } from "@/app/lib/senfAkasi";
import SenfThemeProvider from "./SenfThemeProvider";
import SenfSmsQuotaBanner from "./SenfSmsQuotaBanner";
import "./senf-ui.css";

const MyContext = createContext<{ myProp: any }>({ myProp: {} });

export const useMyContext = () => useContext(MyContext);

function tokenCode() {
  return localStorage.getItem("token");
}

function isPublicSenfPath(pathname: string | null) {
  return pathname === "/main" || pathname === "/main/login" || pathname === "/main/";
}

export default function SenfLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const publicPage = isPublicSenfPath(pathname);

  const [admin, setAdmin] = useState<any>(false);
  const [atelier, setAtelier] = useState<any>(false);
  const [cameraman, setCameraman] = useState<any>(false);
  const [akas, setAkas] = useState<any>(false);
  const [helishot, setHelishot] = useState<any>(false);
  const [rolesReady, setRolesReady] = useState(false);

  useEffect(() => {
    if (!tokenCode() && !publicPage) {
      router.push(SENF_LOGIN);
    }
  }, [router, publicPage]);

  useEffect(() => {
    if (publicPage) return;
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!user?.id) {
        router.push(SENF_LOGIN);
        return;
      }
      if (isSenfAdminUser(user)) {
        setAdmin("true");
      }
      (user?.roles || []).forEach((e: any) => {
        if (e.name == "ادمین") {
          setAdmin("true");
        } else {
          if (isSenfGuildRole(e)) e.pivot?.status == "تایید شده" ? setAtelier("true") : setAtelier("wait");
          if (e.name == "فیلم بردار") e.pivot?.status == "تایید شده" ? setCameraman("true") : setCameraman("wait");
          if (e.name == "عکاس") e.pivot?.status == "تایید شده" ? setAkas("true") : setAkas("wait");
          if (e.name == "فیلم بردار هوایی") e.pivot?.status == "تایید شده" ? setHelishot("true") : setHelishot("wait");
        }
      });
      setRolesReady(true);
    } catch {
      router.push(SENF_LOGIN);
    }
  }, [publicPage, router]);

  useEffect(() => {
    if (publicPage || !rolesReady) return;
    const adminUser = admin === "true";
    if (!adminUser && isSenfAdminPath(pathname)) {
      router.replace(SENF_STAFF_HOME);
      return;
    }
    if (adminUser && pathname?.startsWith("/main/karmandan")) {
      router.replace(SENF_APP_HOME);
    }
  }, [admin, pathname, publicPage, rolesReady, router]);

  return (
    <SenfThemeProvider>
      <div className="senf-app" dir="rtl">
        <LanguageProvider>
          <MyContext.Provider value={{ myProp: { admin, cameraman, atelier, helishot, akas } }}>
            <div className={publicPage ? "senf-shell senf-shell-public" : "senf-shell"}>
              {!publicPage && <Header isAdmin={admin === "true"} />}
              {!publicPage && admin === "true" && <SenfSmsQuotaBanner />}
              {children}
            </div>
            {!publicPage && rolesReady && (admin === "true" ? <SimpleBottomNavigation /> : <SimpleBottomNavigationAtelier />)}
          </MyContext.Provider>
        </LanguageProvider>
      </div>
    </SenfThemeProvider>
  );
}
