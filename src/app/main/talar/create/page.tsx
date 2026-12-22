

"use client";
import tokenCode from "@/app/coponent/tokenCode";
import { apiRequestError } from "@/app/lib/apiRequestError";
import React, { useState, Suspense, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";

import "react-multi-date-picker/styles/layouts/mobile.css"
import { Box, Button, Typography } from "@mui/material";
import PhoneNumberInput from "@/app/coponent/PhoneNumberInput/PhoneNumberInput";
import TextInput from "@/app/coponent/TextInput/TextInput";
import { useRouter } from "next/navigation";
import SenfCitySelect from "../../SenfCitySelect";
import { isSenfSuperAdminUser } from "@/app/lib/senfAkasi";
import 'react-toastify/dist/ReactToastify.css';


export default function Page() {
  const router = useRouter();
  const [phon, setPhon] = useState("");
  const [loading, setloading] = useState(false);
  const [full_name, setfull_name] = useState("");
  const [cityId, setCityId] = useState("");
  const [superAdmin, setSuperAdmin] = useState(false);

  useEffect(() => {
    try {
      setSuperAdmin(isSenfSuperAdminUser(JSON.parse(localStorage.getItem("user") || "null")));
    } catch {
      setSuperAdmin(false);
    }
  }, []);


  const onChangePhone = (e) => {
    setPhon(!e.startsWith("0") ? "0" + e : e)
  }

  const confirm = () => {
    if (loading) return;
    if (!(phon && full_name) || (superAdmin && !cityId)) {
      toast.error("تمامی موارد را تکمیل کنید")
      return
    }

    setloading(true)
    let data: any = { name: full_name, phone: phon }
    if (cityId) data.city_id = cityId
    let token = tokenCode()
    apiRequestError("Post", {}, data, "/api/admin/talar", true, true, token).then((res) => {
      setloading(false)
      if (res.hasError) {
        let readableMessage = res?.message || "خطا در ارتباط با سرور"
        try {
          const parsedResponse = typeof res.errorText === "string" ? JSON.parse(res.errorText) : null
          if (parsedResponse?.message) readableMessage = parsedResponse.message
        } catch {
          // پاسخ خطا JSON نبود
        }
        toast.error(readableMessage)
        return
      }

      toast.success("تالار با موفقیت ثبت شد")
      setTimeout(() => {
        router.push("/main/talar")
      }, 1200);
    }).catch(() => {
      setloading(false)
      toast.error("خطا در ارتباط با سرور")
    })
  }



  return (
    // <Suspense  fallback={<div>در حال بارگذاری...</div>}>
    <Box sx={{ width: "100%", direction: "rtl" }} className="flex items-center justify-center">

      


      {
        
        <Box sx={{ textAlign: "center", }}>
        
          <Box mt={1} sx={{ width: "100%", color: "var(--senf-text)", marginTop: "20px", marginRight: "20px" }}>
            <Typography textAlign="right">تلفن مالک تالار :</Typography>
            <Box sx={{ width: "90%" }}>
              <PhoneNumberInput defaultValue={phon} onChange={onChangePhone}
                name="phoneNumber" />
            </Box>
            <TextInput value={full_name} label="نام تالار" onChange={(e) => setfull_name(e)} name="fulname" />
            <SenfCitySelect value={cityId} onChange={setCityId} />




          </Box>
          <Box sx={{ marginTop: "20px", height: "20vh" }}>

            <Button onClick={() => confirm()} sx={{ marginLeft: "5px", marginTop: "15px", borderRadius: "14px", bgcolor: "var(--senf-btn)", color: "var(--senf-btn-text)", width: "60%", height: "50px", fontWeight: "700" }}
              variant="contained" >
              ثبت
            </Button>
            <Button onClick={() => router.push("/main/talar")} sx={{ marginTop: "15px", borderRadius: "14px", bgcolor: "var(--senf-surface)", color: "var(--senf-text)", width: "30%", height: "50px", fontWeight: "700", border: "1px solid var(--senf-line)" }}
              variant="outlined" >
              انصراف
            </Button>
          </Box>
        </Box>

      }



     
      <ToastContainer autoClose={3000} style={{ marginBottom: '56px', borderRadius: "15px" }} position={"bottom-right"} />
    </Box>
  );
}

