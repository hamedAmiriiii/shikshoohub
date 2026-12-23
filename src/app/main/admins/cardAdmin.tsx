"use client";

import { Button } from "@mui/material";
import { useState } from "react";
import { toast } from "react-toastify";
import ModalLabel from "@/app/coponent/ModalLabel";
import tokenCode from "@/app/coponent/tokenCode";
import { apiRequestError } from "@/app/lib/apiRequestError";
import SenfCitySelect from "../SenfCitySelect";

const CITY_COLORS = ["#0f766e", "#1d4ed8", "#b45309", "#7c3aed", "#be123c", "#0e7490", "#365314"];

export function cityBadgeColor(cityId?: number | string | null) {
  const id = Math.abs(Number(cityId) || 0);
  return CITY_COLORS[id % CITY_COLORS.length];
}

type AdminRow = {
  id: number;
  name?: string;
  last_name?: string;
  phone?: string;
  city_id?: number;
  city?: { name?: string };
};

export default function CardAdmin({
  props,
  compact = false,
  onChanged,
}: {
  props: any;
  compact?: boolean;
  onChanged?: () => void;
}) {
  const row: AdminRow = props?.data || {};
  const [open, setOpen] = useState(false);
  const [nextCity, setNextCity] = useState("");
  const [saving, setSaving] = useState(false);
  const cityColor = cityBadgeColor(row.city_id);

  const refresh = () => {
    props?.refreshGrid?.();
    onChanged?.();
  };

  const close = () => {
    if (saving) return;
    setOpen(false);
    setNextCity("");
  };

  const changeCity = () => {
    if (saving) return;
    if (!nextCity) {
      toast.error("شهر جدید را انتخاب کنید");
      return;
    }
    setSaving(true);
    apiRequestError(
      "Put",
      {},
      { city_id: nextCity },
      `/api/admin/senf-admins/${row.id}`,
      true,
      true,
      tokenCode(),
    ).then((res) => {
      setSaving(false);
      if (res?.hasError) {
        toast.error(res?.message || "تغییر شهر انجام نشد");
        return;
      }
      toast.success("شهر ادمین به‌روز شد");
      setOpen(false);
      setNextCity("");
      refresh();
    });
  };

  const revoke = () => {
    if (saving) return;
    setSaving(true);
    apiRequestError("Delete", {}, {}, `/api/admin/senf-admins/${row.id}`, true, true, tokenCode()).then((res) => {
      setSaving(false);
      if (res?.hasError) {
        toast.error(res?.message || "لغو دسترسی انجام نشد");
        return;
      }
      toast.success("دسترسی ادمین برداشته شد");
      setOpen(false);
      refresh();
    });
  };

  return (
    <>
      {compact ? (
        <Button
          onClick={() => setOpen(true)}
          variant="contained"
          className="senf-admin-ops"
          sx={{
            minWidth: 96,
            height: 40,
            borderRadius: "12px",
            fontWeight: 700,
          }}
        >
          عملیات
        </Button>
      ) : (
        <div className="senf-card" style={{ padding: 16, marginBottom: 12, width: "100%" }}>
          <strong>
            {row.name} {row.last_name}
          </strong>
          <div className="senf-page-sub">{row.phone}</div>
          <div
            style={{
              display: "inline-block",
              marginTop: 8,
              padding: "4px 10px",
              borderRadius: 999,
              background: cityColor,
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {row.city?.name || row.city_id || "شهر تعیین نشده"}
          </div>
          <Button
            onClick={() => setOpen(true)}
            variant="contained"
            className="senf-admin-ops"
            sx={{
              mt: 2,
              width: "100%",
              height: 48,
              borderRadius: "14px",
              fontWeight: 700,
            }}
          >
            عملیات
          </Button>
        </div>
      )}

      <ModalLabel title="عملیات ادمین" width="420px" open={open} onClose={close}>
        <div style={{ direction: "rtl", padding: "8px 4px 4px" }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>
            {row.name} {row.last_name}
          </div>
          <div className="senf-page-sub" style={{ marginBottom: 8 }}>
            {row.phone}
          </div>
          <div className="senf-page-sub" style={{ marginBottom: 12 }}>
            شهر فعلی: {row.city?.name || row.city_id || "تعیین نشده"}
          </div>
          <SenfCitySelect value={nextCity} onChange={setNextCity} />
          <Button
            onClick={changeCity}
            variant="contained"
            className="senf-admin-city"
            disabled={saving}
            sx={{
              mt: 1,
              width: "100%",
              height: 48,
              borderRadius: "14px",
              fontWeight: 700,
            }}
          >
            تغییر شهر
          </Button>
          <Button
            onClick={revoke}
            variant="contained"
            className="senf-admin-revoke"
            disabled={saving}
            sx={{
              mt: 1,
              width: "100%",
              height: 48,
              borderRadius: "14px",
              fontWeight: 700,
            }}
          >
            لغو دسترسی ادمین
          </Button>
          <Button
            onClick={close}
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
            بستن
          </Button>
        </div>
      </ModalLabel>
    </>
  );
}
