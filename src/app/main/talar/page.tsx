"use client";
import List from "@/app/coponent/grid/Grid";
import React, { useState, Suspense } from "react";
import CardUser from "./cardUser";
import AddIcon from "@mui/icons-material/Add";
import { useRouter } from "next/navigation";
import SenfDashCard from "../SenfDashCard";

export default function Page() {
  const [dataFilter, setDataFilter] = useState([]);
  const router = useRouter();
  let searchBoxList: any = [
    { fieldName: "user.username", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
    { fieldName: "user.fullName", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
    { fieldName: "user.fullName", fieldOperation: "MATCH", fieldValue: "", nextConditionOperator: "OR" },
  ];

  return (
    <Suspense fallback={<div>در حال بارگذاری...</div>}>
      <h1 className="senf-page-title">تالارها</h1>
      <SenfDashCard
        action
        title="ثبت تالار جدید"
        hint="نام و تلفن مالک"
        icon={<AddIcon fontSize="small" />}
        onClick={() => router.push("/main/talar/create")}
      />
      <div style={{ width: "100%", direction: "rtl" }}>
        <List
          disableFilter={true}
          searchBoxList={searchBoxList}
          filterBoxList={dataFilter}
          CartComponent={(props: any) => <CardUser props={props} />}
          url={"/api/admin/talar"}
          filterComponent={null}
        />
      </div>
    </Suspense>
  );
}
