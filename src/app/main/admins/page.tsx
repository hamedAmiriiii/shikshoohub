"use client";

import { Suspense, useEffect, useState } from "react";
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
import List from "@/app/coponent/grid/Grid";
import ModalLabel from "@/app/coponent/ModalLabel";
import CardAdmin, { cityBadgeColor } from "./cardAdmin";

export default function SenfAdminsPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [cityId, setCityId] = useState("");
  const [saving, setSaving] = useState(false);
  const [dataFilter, setDataFilter] = useState([]);

  const searchBoxList: any = [
    { fieldName: "name", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
    { fieldName: "last_name", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
    { fieldName: "phone", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
  ];

  const FilterComponent = () => null;

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!isSenfSuperAdminUser(user)) {
        router.replace("/main/home");
        return;
      }
      setAllowed(true);
    } catch {
      router.replace("/main/login");
    }
  }, [router]);

  const refreshList = () => setRefreshKey((value) => value + 1);

  const resetCreate = () => {
    setName("");
    setLastName("");
    setPhone("");
    setPassword("");
    setCityId("");
  };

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
      resetCreate();
      setCreateOpen(false);
      refreshList();
    });
  };

  const desktopColumns = [
    { label: "نام", field: "name" },
    { label: "نام خانوادگی", field: "last_name" },
    { label: "موبایل", field: "phone" },
    {
      label: "شهر",
      field: (item: any) => (
        <span
          style={{
            display: "inline-block",
            padding: "4px 10px",
            borderRadius: 999,
            background: cityBadgeColor(item?.city_id),
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {item?.city?.name || item?.city_id || "تعیین نشده"}
        </span>
      ),
    },
  ];

  if (!allowed || !tokenCode()) return null;

  return (
    <div>
      <h1 className="senf-page-title">ادمین‌های شهری</h1>
      <p className="senf-page-sub">سوپرادمین می‌تواند برای هر شهر ادمین بسازد و دسترسی را مدیریت کند.</p>

      <Suspense fallback={<div>در حال بارگذاری...</div>}>
        <List
          key={refreshKey}
          disableFilter={true}
          searchBoxList={searchBoxList}
          filterBoxList={dataFilter}
          CartComponent={(props: any) => <CardAdmin props={props} onChanged={refreshList} />}
          url="/api/admin/senf-admins"
          filterComponent={<FilterComponent />}
          desktopColumns={desktopColumns}
          hidePrintAction={true}
          customActions={
            <Button
              onClick={() => setCreateOpen(true)}
              variant="contained"
              className="senf-admin-create"
              sx={{
                height: 48,
                borderRadius: "14px",
                fontWeight: 700,
                px: 2,
              }}
            >
              ثبت ادمین شهری
            </Button>
          }
          renderRowActions={(item: any) => (
            <CardAdmin
              compact
              props={{ data: item, refreshGrid: refreshList }}
              onChanged={refreshList}
            />
          )}
        />
      </Suspense>

      <ModalLabel
        title="ثبت ادمین شهری"
        width="420px"
        open={createOpen}
        onClose={() => {
          if (!saving) setCreateOpen(false);
        }}
      >
        <div style={{ direction: "rtl", padding: "8px 4px 4px" }}>
          <TextInput name="name" label="نام" value={name} onChange={setName} type="text" width="100%" />
          <TextInput name="last_name" label="نام خانوادگی" value={lastName} onChange={setLastName} type="text" width="100%" />
          <PhoneNumberInput defaultValue={phone} onChange={(value) => setPhone(!value.startsWith("0") ? "0" + value : value)} name="phoneNumber" />
          <TextInput name="password" label="کلمه عبور" value={password} onChange={setPassword} type="password" width="100%" />
          <SenfCitySelect value={cityId} onChange={setCityId} />
          <Button
            onClick={createAdmin}
            variant="contained"
            className="senf-admin-create"
            disabled={saving}
            sx={{
              mt: 2,
              width: "100%",
              height: 52,
              borderRadius: "14px",
              fontWeight: 700,
            }}
          >
            ثبت ادمین
          </Button>
          <Button
            onClick={() => setCreateOpen(false)}
            variant="outlined"
            disabled={saving}
            sx={{
              mt: 1,
              width: "100%",
              height: 48,
              borderRadius: "14px",
              borderColor: "#64748b",
              color: "#334155",
              fontWeight: 700,
            }}
          >
            انصراف
          </Button>
        </div>
      </ModalLabel>

      <ToastContainer autoClose={3000} style={{ marginBottom: "56px", borderRadius: "15px" }} position="bottom-right" />
    </div>
  );
}
