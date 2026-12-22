"use client";

import { useEffect, useState } from "react";
import SelectInput1 from "@/app/coponent/Select/SelectInput1";
import { apiRequestError } from "@/app/lib/apiRequestError";
import { isSenfSuperAdminUser } from "@/app/lib/senfAkasi";

export default function SenfCityFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (cityId: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<{ value: string | number; label: string }[]>([]);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      setVisible(isSenfSuperAdminUser(user));
    } catch {
      setVisible(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    apiRequestError("Get", {}, {}, "/api/geo/cities", false, false, "").then((res) => {
      if (res?.hasError || !Array.isArray(res)) return;
      setOptions(res.map((city: any) => ({ value: String(city.id), label: city.name })));
    });
  }, [visible]);

  if (!visible) return null;

  return (
    <div style={{ width: "100%", marginBottom: 12 }}>
      <SelectInput1
        name="city_id"
        label="فیلتر شهر"
        value={value}
        onChange={onChange}
        options={options}
        width="100%"
      />
    </div>
  );
}
