"use client";

import { useEffect, useState } from "react";
import { Button } from "@mui/material";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import TextInput from "@/app/coponent/TextInput/TextInput";
import PhoneNumberInput from "@/app/coponent/PhoneNumberInput/PhoneNumberInput";
import tokenCode from "@/app/coponent/tokenCode";
import { apiRequestError } from "@/app/lib/apiRequestError";
import { isSenfSuperAdminUser } from "@/app/lib/senfAkasi";
import SenfCitySelect from "../SenfCitySelect";
import { useRouter } from "next/navigation";

type AdminRow = {
  id: number;
  name?: string;
  last_name?: string;
  phone?: string;
  city_id?: number;
  city?: { name?: string };
};

export default function SenfAdminsPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [items, setItems] = useState<AdminRow[]>([]);
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [cityId, setCityId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    const token = tokenCode();
    apiRequestError("Get", {}, {}, "/api/admin/senf-admins?page=1", true, true, token).then((res) => {
      if (res?.hasError) {
        toast.error(res?.message || "خطا در دریافت ادمین‌ها");
        return;
      }
      setItems(Array.isArray(res?.data) ? res.data : []);
    });
  };

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!isSenfSuperAdminUser(user)) {
        router.replace("/main/home");
        return;
      }
      setAllowed(true);
      load();
    } catch {
      router.replace("/main/login");
    }
  }, [router]);

  const createAdmin = () => {
    if (saving) return;
    if (!name || !lastName || !phone || !password || !cityId) {
      toast.error("همه موارد را تکمیل کنید");
      return;
    }
    setSaving(true);
    apiRequestError(
      "Post",
      {},
      { name, last_name: lastName, phone, password, city_id: cityId },
      "/api/admin/senf-admins",
      true,
      true,
      tokenCode(),
    ).then((res) => {
      setSaving(false);
      if (res?.hasError) {
        toast.error(res?.message || "ثبت ادمین انجام نشد");
        return;
      }
      toast.success("ادمین شهری ثبت شد");
      setName("");
      setLastName("");
      setPhone("");
      setPassword("");
      setCityId("");
      load();
    });
  };

  const changeCity = (row: AdminRow, nextCity: string) => {
    if (!nextCity) return;
    apiRequestError(
      "Put",
      {},
      { city_id: nextCity },
      `/api/admin/senf-admins/${row.id}`,
      true,
      true,
      tokenCode(),
    ).then((res) => {
      if (res?.hasError) {
        toast.error(res?.message || "تغییر شهر انجام نشد");
        return;
      }
      toast.success("شهر ادمین به‌روز شد");
      load();
    });
  };

  const revoke = (row: AdminRow) => {
    apiRequestError("Delete", {}, {}, `/api/admin/senf-admins/${row.id}`, true, true, tokenCode()).then((res) => {
      if (res?.hasError) {
        toast.error(res?.message || "لغو دسترسی انجام نشد");
        return;
      }
      toast.success("دسترسی ادمین برداشته شد");
      load();
    });
  };

  if (!allowed) return null;

  return (
    <div>
      <h1 className="senf-page-title">ادمین‌های شهری</h1>
      <p className="senf-page-sub">سوپرادمین می‌تواند برای هر شهر ادمین بسازد و دسترسی را مدیریت کند.</p>

      <div className="senf-card" style={{ padding: 16, marginBottom: 16 }}>
        <TextInput name="name" label="نام" value={name} onChange={setName} type="text" width="100%" />
        <TextInput name="last_name" label="نام خانوادگی" value={lastName} onChange={setLastName} type="text" width="100%" />
        <PhoneNumberInput defaultValue={phone} onChange={(value) => setPhone(!value.startsWith("0") ? "0" + value : value)} name="phoneNumber" />
        <TextInput name="password" label="کلمه عبور" value={password} onChange={setPassword} type="password" width="100%" />
        <SenfCitySelect value={cityId} onChange={setCityId} />
        <Button
          onClick={createAdmin}
          variant="contained"
          sx={{ mt: 2, width: "100%", height: 56, borderRadius: "14px", bgcolor: "var(--senf-btn)", color: "var(--senf-btn-text)", fontWeight: 700 }}
        >
          ثبت ادمین شهری
        </Button>
      </div>

      {items.map((row) => (
        <div key={row.id} className="senf-card" style={{ padding: 16, marginBottom: 12 }}>
          <strong>{row.name} {row.last_name}</strong>
          <div className="senf-page-sub">{row.phone}</div>
          <div className="senf-page-sub">شهر فعلی: {row.city?.name || row.city_id || "تعیین نشده"}</div>
          <SenfCitySelect value="" onChange={(next) => changeCity(row, next)} />
          <Button
            onClick={() => revoke(row)}
            variant="outlined"
            sx={{ mt: 1, width: "100%", height: 48, borderRadius: "14px" }}
          >
            لغو دسترسی ادمین
          </Button>
        </div>
      ))}

      <ToastContainer autoClose={3000} style={{ marginBottom: "56px", borderRadius: "15px" }} position="bottom-right" />
    </div>
  );
}
