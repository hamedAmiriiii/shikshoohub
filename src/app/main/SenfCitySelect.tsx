"use client";

import { useEffect, useState } from "react";
import SelectInput1 from "@/app/coponent/Select/SelectInput1";
import { apiRequestError } from "@/app/lib/apiRequestError";
import { isSenfSuperAdminUser } from "@/app/lib/senfAkasi";

export default function SenfCitySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (cityId: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [states, setStates] = useState<{ value: string | number; label: string }[]>([]);
  const [cities, setCities] = useState<{ value: string | number; label: string }[]>([]);
  const [stateId, setStateId] = useState("");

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
    apiRequestError("Get", {}, {}, "/api/geo/states", false, false, "").then((res) => {
      if (res?.hasError || !Array.isArray(res)) return;
      setStates(res.map((state: any) => ({ value: String(state.id), label: state.name })));
    });
  }, [visible]);

  useEffect(() => {
    if (!visible || !stateId) {
      setCities([]);
      return;
    }
    apiRequestError("Get", {}, {}, `/api/geo/cities?state_id=${Number(stateId) - 1}`, false, false, "").then((res) => {
      if (res?.hasError || !Array.isArray(res)) return;
      setCities(res.map((city: any) => ({ value: String(city.id), label: city.name })));
    });
  }, [visible, stateId]);

  if (!visible) return null;

  return (
    <>
      <SelectInput1
        name="state_id"
        label="استان"
        value={stateId}
        onChange={(next) => {
          setStateId(next);
          onChange("");
        }}
        options={states}
        width="100%"
      />
      <SelectInput1
        name="city_id"
        label="شهر"
        value={value}
        onChange={onChange}
        options={cities}
        width="100%"
      />
    </>
  );
}
