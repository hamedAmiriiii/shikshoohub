"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  InputAdornment,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import SearchIcon from "@mui/icons-material/Search";
import PrintIcon from "@mui/icons-material/Print";
import RefreshIcon from "@mui/icons-material/Refresh";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import SaveIcon from "@mui/icons-material/Save";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import {
  extractList,
  formatKg,
  isFinalProducedGood,
  materialUnitLabel,
  type ProducedGood,
  type RawMaterial,
} from "@/app/lib/productionCosting";
import { readShopFeatures, SHOP_FEATURES_CHANGED_EVENT } from "@/app/lib/shopFeatures";
import { isProducedGoodItem } from "@/app/lib/catalogItems";
import {
  downloadStocktakeExcel,
  parseStocktakeExcel,
  type StocktakeApplyItem,
} from "@/app/lib/warehouseStocktakeExcel";

type WarehouseKey = "product" | "raw" | "produced_final" | "produced_semi" | "consumable";

type StockRow = {
  key: string;
  warehouse: WarehouseKey;
  id: number;
  name: string;
  unitLabel: string;
  qty: number;
};

type ConsumableRow = {
  id: number;
  name: string;
  unit_type?: string | null;
  stock?: number;
};

type ShopProductRow = {
  id: number;
  name?: string | null;
  quantity?: number | string | null;
  unit_type?: string | null;
  is_active?: boolean | number | string | null;
  item_type?: string | null;
  produced_good_id?: number | string | null;
};

const WAREHOUSE_ORDER: WarehouseKey[] = [
  "product",
  "raw",
  "produced_final",
  "produced_semi",
  "consumable",
];

type ProductionSheetDay = {
  key: string;
  label: string;
};

type ProductionSheetRow = {
  id: number;
  name: string;
  kind: "final" | "semi";
  unit_label: string;
};

const PRODUCTION_DAY_LABELS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

function currentProductionWeekDays(): ProductionSheetDay[] {
  return PRODUCTION_DAY_LABELS.map((label) => ({ key: label, label }));
}

const WAREHOUSE_LABEL: Record<WarehouseKey, string> = {
  product: "کالای عادی",
  raw: "انبار مواد اولیه",
  produced_final: "کالای تولیدی آماده",
  produced_semi: "کالای تولیدی نیمه‌آماده",
  consumable: "انبار مواد مصرفی",
};

function productUnitLabel(unitType?: string | null): string {
  if (unitType === "kg") return "کیلو";
  if (unitType === "meter") return "متر";
  return "عدد";
}

function isInactiveProduct(item: ShopProductRow): boolean {
  const value = item.is_active;
  return value === false || value === 0 || value === "0";
}

async function fetchShopProducts(token: string): Promise<ShopProductRow[]> {
  const perPage = 100;
  const collected: ShopProductRow[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const res = await FetchWithJwtClient("GET", "/api/product", token, { page, per_page: perPage });
    if (res && typeof res === "object" && (res as { hasError?: boolean }).hasError) {
      throw new Error(getApiErrorMessage(res, "خطا در دریافت کالای عادی"));
    }
    const list = extractList<ShopProductRow>(res);
    for (const item of list) {
      if (isProducedGoodItem(item)) continue;
      collected.push(item);
    }
    const reportedLast = Number((res as { last_page?: number })?.last_page || 0);
    lastPage = reportedLast > 0 ? reportedLast : list.length < perPage ? page : page + 1;
    page += 1;
  } while (page <= lastPage && page <= 200);

  return collected;
}

const StyledTableCell = styled(TableCell)(() => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: 700,
    fontSize: 13,
    padding: "10px 12px",
    whiteSpace: "nowrap",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 13,
    padding: "10px 12px",
  },
}));

const StyledTableRow = styled(TableRow)(() => ({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": {
    backgroundColor: "var(--admin-surface-alt)",
  },
}));

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseActualQty(value: string): number | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/,/g, "")
    .replace(/٫/g, ".")
    .replace(/[^\d.-]/g, "");
  if (!normalized || normalized === "-" || normalized === ".") return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function printStocktake(input: {
  title: string;
  hideStock: boolean;
  warehouses: string[];
  rows: StockRow[];
}) {
  const stockHeader = input.hideStock ? "" : "<th>موجودی سیستم</th>";
  const body = input.rows
    .map((row, index) => {
      const stockCell = input.hideStock
        ? ""
        : `<td>${escapeHtml(formatKg(row.qty))} ${escapeHtml(row.unitLabel)}</td>`;
      return `<tr>
        <td>${escapeHtml(new Intl.NumberFormat("fa-IR").format(index + 1))}</td>
        <td>${escapeHtml(String(row.id))}</td>
        <td style="text-align:right">${escapeHtml(row.name)}</td>
        <td>${escapeHtml(WAREHOUSE_LABEL[row.warehouse])}</td>
        <td>${escapeHtml(row.unitLabel)}</td>
        ${stockCell}
        <td class="blank">&nbsp;</td>
      </tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(input.title)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 14px; }
    h1 { font-size: 18px; margin: 0 0 4px; }
    .meta { font-size: 12px; color: #444; margin-bottom: 12px; line-height: 1.7; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #222; padding: 6px 5px; text-align: center; vertical-align: middle; }
    th { background: #f2f2f2; font-weight: 800; }
    td.blank { min-width: 90px; height: 22px; }
    @media print {
      body { padding: 0; }
      thead { display: table-header-group; }
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(input.title)}</h1>
  <div class="meta">
    تاریخ چاپ: ${escapeHtml(
      new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Tehran",
      }).format(new Date()),
    )}
    <br/>
    انبارها: ${escapeHtml(input.warehouses.join("، ") || "—")}
    ${input.hideStock ? "<br/>موجودی سیستم در این گزارش نمایش داده نشده است." : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th>ردیف</th>
        <th>شناسه</th>
        <th>نام</th>
        <th>انبار</th>
        <th>واحد</th>
        ${stockHeader}
        <th>موجودی واقعی</th>
      </tr>
    </thead>
    <tbody>${body}</tbody>
  </table>
</body>
</html>`;

  printHtml(html);
}

function printHtml(html: string) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:900px;height:700px;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      iframe.remove();
      return;
    }
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    frameWindow.focus();
    frameWindow.print();
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}

function printProductionSheet(days: ProductionSheetDay[], rows: ProductionSheetRow[]) {
  const dayHeaders = days.map((day) => `<th>${escapeHtml(day.label)}</th>`).join("");
  const emptyDays = days.map(() => `<td class="write"></td>`).join("");
  const sections: Array<{ kind: "final" | "semi"; title: string }> = [
    { kind: "final", title: "کالای آماده" },
    { kind: "semi", title: "کالای نیمه‌آماده" },
  ];
  const body = sections
    .map((section) => {
      const sectionRows = rows.filter((row) => row.kind === section.kind);
      if (sectionRows.length === 0) return "";
      const items = sectionRows
        .map(
          (row) => `<tr>
        <td style="text-align:right">${escapeHtml(row.name)}</td>
        <td>${escapeHtml(new Intl.NumberFormat("fa-IR").format(row.id))}</td>
        <td>${escapeHtml(row.unit_label)}</td>
        ${emptyDays}
      </tr>`,
        )
        .join("");
      return `<tr class="section"><td colspan="${3 + days.length}">${escapeHtml(section.title)}</td></tr>${items}`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>آمار تولید هفته</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    h1 { font-size: 16px; margin: 0 0 4px; }
    .meta { font-size: 11px; color: #444; margin-bottom: 10px; line-height: 1.7; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #222; padding: 5px 3px; text-align: center; vertical-align: middle; }
    th { background: #f2f2f2; font-weight: 800; }
    td.write { height: 22px; }
    tr.section td { background: #ececec; font-weight: 800; text-align: right; }
    @media print { body { padding: 0; } thead { display: table-header-group; } }
  </style>
</head>
<body>
  <h1>آمار تولید کالای آماده و نیمه‌آماده</h1>
  <div class="meta">
    مقدار تولید هر روز را در خانهٔ همان روز بنویسید.
  </div>
  <table>
    <thead>
      <tr>
        <th>اسم کالا</th>
        <th>شناسه کالا</th>
        <th>واحد</th>
        ${dayHeaders}
      </tr>
    </thead>
    <tbody>${body}</tbody>
  </table>
</body>
</html>`;

  printHtml(html);
}

export default function WarehouseStocktakePage() {
  const [producedEnabled, setProducedEnabled] = useState(
    () => readShopFeatures().produced_goods_enabled,
  );
  const [selected, setSelected] = useState<Record<WarehouseKey, boolean>>({
    product: false,
    raw: false,
    produced_final: false,
    produced_semi: false,
    consumable: false,
  });
  const [productStatus, setProductStatus] = useState({ active: false, inactive: false });
  const [hideStock, setHideStock] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [applying, setApplying] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewItems, setPreviewItems] = useState<StocktakeApplyItem[]>([]);
  const [previewNote, setPreviewNote] = useState("انبارگردانی از اکسل");
  const [actualByKey, setActualByKey] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [producedGoods, setProducedGoods] = useState<ProducedGood[]>([]);
  const [consumables, setConsumables] = useState<ConsumableRow[]>([]);
  const [products, setProducts] = useState<ShopProductRow[]>([]);
  const [loadedSources, setLoadedSources] = useState({
    product: false,
    raw: false,
    produced: false,
    consumable: false,
  });
  const [loaded, setLoaded] = useState(true);
  const [productionPrinting, setProductionPrinting] = useState(false);

  useEffect(() => {
    const sync = () => setProducedEnabled(readShopFeatures().produced_goods_enabled);
    sync();
    window.addEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SHOP_FEATURES_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!producedEnabled) {
      setSelected((prev) => ({ ...prev, raw: false, produced_final: false, produced_semi: false }));
    }
  }, [producedEnabled]);

  const load = useCallback(
    async (force = false) => {
      const needProduct = selected.product && (force || !loadedSources.product);
      const needRaw = producedEnabled && selected.raw && (force || !loadedSources.raw);
      const needProduced =
        producedEnabled &&
        (selected.produced_final || selected.produced_semi) &&
        (force || !loadedSources.produced);
      const needConsumable = selected.consumable && (force || !loadedSources.consumable);

      if (!needProduct && !needRaw && !needProduced && !needConsumable) {
        setLoaded(true);
        return;
      }

      const token = tokenCode();
      if (!token) {
        toast.error("لطفاً وارد شوید");
        return;
      }

      setLoading(true);
      try {
        const [productResult, rawRes, producedRes, consumableRes] = await Promise.all([
          needProduct
            ? fetchShopProducts(token).then(
                (list) => ({ ok: true as const, list }),
                (error: unknown) => ({
                  ok: false as const,
                  message: error instanceof Error ? error.message : "خطا در دریافت کالای عادی",
                }),
              )
            : Promise.resolve(null),
          needRaw ? FetchWithJwtClient("GET", "/api/raw-materials", token) : Promise.resolve(null),
          needProduced ? FetchWithJwtClient("GET", "/api/produced-goods", token) : Promise.resolve(null),
          needConsumable
            ? FetchWithJwtClient("GET", "/api/consumable-materials", token)
            : Promise.resolve(null),
        ]);

        if (productResult) {
          if (!productResult.ok) {
            toast.error(productResult.message);
            setProducts([]);
          } else {
            setProducts(productResult.list);
          }
          setLoadedSources((prev) => ({ ...prev, product: true }));
        }

        if (needRaw) {
          if (rawRes && typeof rawRes === "object" && (rawRes as { hasError?: boolean }).hasError) {
            toast.error(getApiErrorMessage(rawRes, "خطا در دریافت مواد اولیه"));
            setRawMaterials([]);
          } else if (rawRes) {
            setRawMaterials(extractList<RawMaterial>(rawRes));
          } else {
            setRawMaterials([]);
          }
          setLoadedSources((prev) => ({ ...prev, raw: true }));
        }

        if (needProduced) {
          if (producedRes && typeof producedRes === "object" && (producedRes as { hasError?: boolean }).hasError) {
            toast.error(getApiErrorMessage(producedRes, "خطا در دریافت کالای تولیدی"));
            setProducedGoods([]);
          } else if (producedRes) {
            setProducedGoods(extractList<ProducedGood>(producedRes));
          } else {
            setProducedGoods([]);
          }
          setLoadedSources((prev) => ({ ...prev, produced: true }));
        }

        if (needConsumable) {
          if (
            consumableRes &&
            typeof consumableRes === "object" &&
            (consumableRes as { hasError?: boolean }).hasError
          ) {
            toast.error(getApiErrorMessage(consumableRes, "خطا در دریافت مواد مصرفی"));
            setConsumables([]);
          } else if (consumableRes) {
            setConsumables(extractList<ConsumableRow>(consumableRes));
          } else {
            setConsumables([]);
          }
          setLoadedSources((prev) => ({ ...prev, consumable: true }));
        }

        if (force) setActualByKey({});
        setLoaded(true);
      } finally {
        setLoading(false);
      }
    },
    [loadedSources, producedEnabled, selected],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const productionDays = useMemo(() => currentProductionWeekDays(), []);
  const productionSheetRows = useMemo(() => {
    const list: ProductionSheetRow[] = producedGoods.map((item) => ({
      id: item.id,
      name: item.name || "—",
      kind: isFinalProducedGood(item) ? "final" : "semi",
      unit_label: materialUnitLabel(item),
    }));
    list.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "final" ? -1 : 1;
      return a.name.localeCompare(b.name, "fa");
    });
    return list;
  }, [producedGoods]);

  const rows = useMemo(() => {
    const list: StockRow[] = [];
    const q = search.trim().toLowerCase();

    if (selected.product && (productStatus.active || productStatus.inactive)) {
      for (const item of products) {
        const inactive = isInactiveProduct(item);
        if (inactive && !productStatus.inactive) continue;
        if (!inactive && !productStatus.active) continue;
        list.push({
          key: `p-${item.id}`,
          warehouse: "product",
          id: item.id,
          name: item.name || "—",
          unitLabel: productUnitLabel(item.unit_type),
          qty: Number(item.quantity) || 0,
        });
      }
    }

    if (producedEnabled && selected.raw) {
      for (const item of rawMaterials) {
        list.push({
          key: `raw-${item.id}`,
          warehouse: "raw",
          id: item.id,
          name: item.name || "—",
          unitLabel: materialUnitLabel(item),
          qty: Number(item.stock_kg) || 0,
        });
      }
    }

    if (producedEnabled && selected.produced_final) {
      for (const item of producedGoods) {
        if (!isFinalProducedGood(item)) continue;
        list.push({
          key: `pf-${item.id}`,
          warehouse: "produced_final",
          id: item.id,
          name: item.name || "—",
          unitLabel: materialUnitLabel(item),
          qty: Number(item.stock_kg) || 0,
        });
      }
    }

    if (producedEnabled && selected.produced_semi) {
      for (const item of producedGoods) {
        if (isFinalProducedGood(item)) continue;
        list.push({
          key: `ps-${item.id}`,
          warehouse: "produced_semi",
          id: item.id,
          name: item.name || "—",
          unitLabel: materialUnitLabel(item),
          qty: Number(item.stock_kg) || 0,
        });
      }
    }

    if (selected.consumable) {
      for (const item of consumables) {
        list.push({
          key: `c-${item.id}`,
          warehouse: "consumable",
          id: item.id,
          name: item.name || "—",
          unitLabel: materialUnitLabel(item),
          qty: Number(item.stock) || 0,
        });
      }
    }

    const filtered = q
      ? list.filter(
          (row) =>
            row.name.toLowerCase().includes(q) ||
            String(row.id).includes(q) ||
            WAREHOUSE_LABEL[row.warehouse].includes(search.trim()),
        )
      : list;

    return filtered.sort((a, b) => {
      if (a.warehouse !== b.warehouse) {
        return WAREHOUSE_ORDER.indexOf(a.warehouse) - WAREHOUSE_ORDER.indexOf(b.warehouse);
      }
      return a.name.localeCompare(b.name, "fa");
    });
  }, [
    consumables,
    productStatus.active,
    productStatus.inactive,
    producedEnabled,
    producedGoods,
    products,
    rawMaterials,
    search,
    selected,
  ]);

  const selectedWarehouseLabels = useMemo(
    () =>
      (Object.keys(selected) as WarehouseKey[])
        .filter((key) => selected[key] && (producedEnabled || key === "consumable" || key === "product"))
        .map((key) => WAREHOUSE_LABEL[key]),
    [producedEnabled, selected],
  );

  const counts = useMemo(() => {
    const out: Partial<Record<WarehouseKey, number>> = {};
    for (const row of rows) {
      out[row.warehouse] = (out[row.warehouse] || 0) + 1;
    }
    return out;
  }, [rows]);

  const toggleWarehouse = (key: WarehouseKey) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrintProduction = async () => {
    if (!producedEnabled) {
      toast.info("کالای تولیدی برای این فروشگاه فعال نیست");
      return;
    }
    setProductionPrinting(true);
    try {
      let goods = producedGoods;
      if (!loadedSources.produced) {
        const token = tokenCode();
        if (!token) {
          toast.error("لطفاً وارد شوید");
          return;
        }
        const producedRes = await FetchWithJwtClient("GET", "/api/produced-goods", token);
        if (producedRes && typeof producedRes === "object" && (producedRes as { hasError?: boolean }).hasError) {
          toast.error(getApiErrorMessage(producedRes, "خطا در دریافت کالای تولیدی"));
          return;
        }
        goods = extractList<ProducedGood>(producedRes);
        setProducedGoods(goods);
        setLoadedSources((prev) => ({ ...prev, produced: true }));
      }
      const sheetRows: ProductionSheetRow[] = goods.map((item) => ({
        id: item.id,
        name: item.name || "—",
        kind: isFinalProducedGood(item) ? "final" : "semi",
        unit_label: materialUnitLabel(item),
      }));
      sheetRows.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === "final" ? -1 : 1;
        return a.name.localeCompare(b.name, "fa");
      });
      if (sheetRows.length === 0) {
        toast.info("کالای آماده یا نیمه‌آماده‌ای برای گزارش تولید نیست");
        return;
      }
      printProductionSheet(productionDays, sheetRows);
    } finally {
      window.setTimeout(() => setProductionPrinting(false), 500);
    }
  };

  const handlePrint = () => {
    if (rows.length === 0) {
      toast.info("موردی برای چاپ نیست");
      return;
    }
    setPrinting(true);
    try {
      printStocktake({
        title: "گزارش انبارداری",
        hideStock,
        warehouses: selectedWarehouseLabels,
        rows,
      });
    } finally {
      window.setTimeout(() => setPrinting(false), 500);
    }
  };

  const handleDownloadExcel = async () => {
    if (rows.length === 0) {
      toast.info("موردی برای خروجی اکسل نیست");
      return;
    }
    setExporting(true);
    try {
      await downloadStocktakeExcel({
        hideStock,
        rows: rows.map((row) => ({
          warehouse: row.warehouse,
          id: row.id,
          name: row.name,
          warehouseLabel: WAREHOUSE_LABEL[row.warehouse],
          unitLabel: row.unitLabel,
          qty: row.qty,
        })),
      });
      toast.success("فایل اکسل دانلود شد");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "خطا در ساخت اکسل");
    } finally {
      setExporting(false);
    }
  };

  const handlePickExcel = () => {
    fileInputRef.current?.click();
  };

  const handleExcelSelected = async (event: { target: HTMLInputElement }) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const items = await parseStocktakeExcel(file);
      const enriched = items.map((item) => {
        const live = rows.find((row) => row.warehouse === item.warehouse && row.id === item.id);
        const systemQty = live?.qty ?? item.systemQty;
        return {
          ...item,
          name: item.name || live?.name,
          systemQty,
          delta: systemQty != null ? item.actual_qty - systemQty : item.delta,
        };
      });
      setPreviewNote("انبارگردانی از اکسل");
      setPreviewItems(enriched);
      setPreviewOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "خطا در خواندن اکسل");
    } finally {
      setImporting(false);
    }
  };

  const listDraftItems = useMemo(() => {
    const items: StocktakeApplyItem[] = [];
    for (const row of rows) {
      const raw = actualByKey[row.key];
      if (raw == null || String(raw).trim() === "") continue;
      const actual = parseActualQty(String(raw));
      if (actual == null || actual < 0) continue;
      items.push({
        warehouse: row.warehouse,
        id: row.id,
        actual_qty: actual,
        name: row.name,
        systemQty: row.qty,
        delta: actual - row.qty,
      });
    }
    return items;
  }, [actualByKey, rows]);

  const listChangedCount = useMemo(
    () => listDraftItems.filter((item) => Math.abs(item.delta ?? 0) >= 0.001).length,
    [listDraftItems],
  );

  const previewSummary = useMemo(() => {
    let increases = 0;
    let decreases = 0;
    let unchanged = 0;
    for (const item of previewItems) {
      const delta = item.delta ?? 0;
      if (Math.abs(delta) < 0.001) unchanged += 1;
      else if (delta > 0) increases += 1;
      else decreases += 1;
    }
    return { increases, decreases, unchanged, total: previewItems.length };
  }, [previewItems]);

  const openListPreview = () => {
    if (listDraftItems.length === 0) {
      toast.info("حداقل برای یک ردیف موجودی واقعی وارد کنید");
      return;
    }
    const invalid = rows.find((row) => {
      const raw = actualByKey[row.key];
      if (raw == null || String(raw).trim() === "") return false;
      const actual = parseActualQty(String(raw));
      return actual == null || actual < 0;
    });
    if (invalid) {
      toast.error(`مقدار نامعتبر برای «${invalid.name}»`);
      return;
    }
    if (listChangedCount === 0) {
      toast.info("موجودی واقعی با سیستم یکی است؛ تغییری لازم نیست");
      return;
    }
    setPreviewNote("انبارگردانی از لیست");
    setPreviewItems(listDraftItems);
    setPreviewOpen(true);
  };

  const handleApplyStocktake = async () => {
    const token = tokenCode();
    if (!token) {
      toast.error("لطفاً وارد شوید");
      return;
    }
    const payloadRows = previewItems
      .filter((item) => item.delta == null || Math.abs(item.delta) >= 0.001)
      .map((item) => ({
        warehouse: item.warehouse,
        id: item.id,
        actual_qty: item.actual_qty,
      }));

    if (payloadRows.length === 0) {
      toast.info("اختلافی برای اعمال نیست");
      setPreviewOpen(false);
      return;
    }

    setApplying(true);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        "/api/warehouse-stocktake/apply",
        token,
        {},
        {
          body: JSON.stringify({
            note: previewNote,
            rows: payloadRows,
          }),
        },
      );
      if (res && typeof res === "object" && (res as { hasError?: boolean }).hasError) {
        toast.error(getApiErrorMessage(res, "خطا در اعمال انبارگردانی"));
        return;
      }

      const data = res as {
        message?: string;
        applied?: number;
        error_count?: number;
        errors?: Array<{ message?: string; line?: number }>;
      };
      const errorCount = Number(data.error_count || 0);
      if (errorCount > 0) {
        const first = data.errors?.[0]?.message;
        toast.error(
          first
            ? `${data.message || "بخشی از ردیف‌ها خطا داشت"} — ${first}`
            : data.message || "بخشی از ردیف‌ها خطا داشت",
        );
      } else {
        toast.success(
          data.message ||
            `انبارگردانی اعمال شد (${new Intl.NumberFormat("fa-IR").format(Number(data.applied || 0))} ردیف)`,
        );
      }
      setPreviewOpen(false);
      setPreviewItems([]);
      setActualByKey({});
      await load(true);
    } finally {
      setApplying(false);
    }
  };

  const warehouseOptions: Array<{ key: WarehouseKey; disabled?: boolean }> = [
    { key: "product" },
    { key: "raw", disabled: !producedEnabled },
    { key: "produced_final", disabled: !producedEnabled },
    { key: "produced_semi", disabled: !producedEnabled },
    { key: "consumable" },
  ];

  return (
    <Box
      sx={{
        width: "100%",
        direction: "rtl",
        padding: "16px",
        paddingBottom: "100px",
        minHeight: "100vh",
        background: "var(--admin-bg-gradient)",
      }}
    >
      <ToastContainer position="top-center" rtl autoClose={3500} />

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <FactCheckIcon sx={{ color: "var(--admin-accent)", fontSize: 22 }} />
            <Typography sx={{ color: "var(--admin-text)", fontSize: 18, fontWeight: 800 }}>
              انبارداری
            </Typography>
          </Box>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12.5, mt: 0.5, maxWidth: 720 }}>
            موجودی واقعی را همین‌جا در جدول پر کن و اعمال کن، یا از اکسل استفاده کن. فقط موجودی انبار عوض می‌شود.
          </Typography>
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            hidden
            onChange={(e) => void handleExcelSelected(e)}
          />
          <Button
            variant="outlined"
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <RefreshIcon />}
            disabled={loading || applying}
            onClick={() => {
              void load(true);
            }}
            sx={{
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontWeight: 700,
            }}
          >
            بروزرسانی
          </Button>
          <Button
            variant="outlined"
            startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <FileDownloadIcon />}
            disabled={exporting || loading || rows.length === 0}
            onClick={() => void handleDownloadExcel()}
            sx={{
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontWeight: 700,
            }}
          >
            دانلود اکسل
          </Button>
          <Button
            variant="outlined"
            startIcon={importing ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon />}
            disabled={importing || applying || loading}
            onClick={handlePickExcel}
            sx={{
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontWeight: 700,
            }}
          >
            آپلود اکسل
          </Button>
          <Button
            variant="outlined"
            startIcon={printing ? <CircularProgress size={16} color="inherit" /> : <PrintIcon />}
            disabled={printing || loading || rows.length === 0}
            onClick={handlePrint}
            sx={{
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontWeight: 700,
            }}
          >
            چاپ گزارش
          </Button>
          <Button
            variant="outlined"
            startIcon={productionPrinting ? <CircularProgress size={16} color="inherit" /> : <PrintIcon />}
            disabled={productionPrinting || loading || !producedEnabled}
            onClick={() => {
              void handlePrintProduction();
            }}
            sx={{
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontWeight: 700,
            }}
          >
            چاپ آمار تولید
          </Button>
          <Button
            variant="contained"
            startIcon={applying ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            disabled={applying || loading || listChangedCount === 0}
            onClick={openListPreview}
            sx={{
              background: "var(--admin-accent)",
              "&:hover": { background: "var(--admin-accent-hover)" },
              fontWeight: 700,
            }}
          >
            اعمال موجودی واقعی
            {listChangedCount > 0
              ? ` (${new Intl.NumberFormat("fa-IR").format(listChangedCount)})`
              : ""}
          </Button>
        </Box>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          borderRadius: 2,
          background: "var(--admin-surface)",
          border: "1px solid var(--admin-border)",
        }}
      >
        <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13, mb: 1 }}>
          انتخاب انبار
        </Typography>
        <FormGroup row sx={{ gap: 0.5, mb: 1.5 }}>
          {warehouseOptions.map(({ key, disabled }) => (
            <FormControlLabel
              key={key}
              disabled={disabled}
              control={
                <Checkbox
                  checked={Boolean(selected[key]) && !disabled}
                  onChange={() => toggleWarehouse(key)}
                  sx={{ color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }}
                />
              }
              label={
                <Typography sx={{ fontSize: 13, color: disabled ? "var(--admin-text-muted)" : "var(--admin-text)" }}>
                  {WAREHOUSE_LABEL[key]}
                  {counts[key] != null ? ` (${new Intl.NumberFormat("fa-IR").format(counts[key] || 0)})` : ""}
                </Typography>
              }
            />
          ))}
        </FormGroup>

        {selected.product ? (
          <FormGroup row sx={{ gap: 0.5, mb: 1.5 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={productStatus.active}
                  onChange={() => setProductStatus((prev) => ({ ...prev, active: !prev.active }))}
                  sx={{ color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }}
                />
              }
              label={<Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>کالاهای فعال</Typography>}
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={productStatus.inactive}
                  onChange={() => setProductStatus((prev) => ({ ...prev, inactive: !prev.inactive }))}
                  sx={{ color: "var(--admin-accent)", "&.Mui-checked": { color: "var(--admin-accent)" } }}
                />
              }
              label={<Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>کالاهای غیرفعال</Typography>}
            />
          </FormGroup>
        ) : null}

        {selected.product && !productStatus.active && !productStatus.inactive ? (
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 1.5 }}>
            برای نمایش کالای عادی، فعال یا غیرفعال را انتخاب کنید.
          </Typography>
        ) : null}

        {!producedEnabled ? (
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, mb: 1.5 }}>
            برای مواد اولیه و کالای تولیدی، قابلیت تولید فروشگاه باید فعال باشد.
          </Typography>
        ) : null}

        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          <FormControlLabel
            control={
              <Switch
                checked={hideStock}
                onChange={(_, checked) => setHideStock(checked)}
                sx={{
                  "& .MuiSwitch-switchBase.Mui-checked": { color: "var(--admin-accent)" },
                  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                    backgroundColor: "var(--admin-accent)",
                  },
                }}
              />
            }
            label={
              <Typography sx={{ fontSize: 13, color: "var(--admin-text)" }}>
                عدم نمایش موجودی انبار
              </Typography>
            }
          />
        </Box>
      </Paper>

      <TextField
        size="small"
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="جستجو نام یا شناسه"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: "var(--admin-text)", opacity: 0.55, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
        sx={{
          mb: 1.5,
          "& .MuiOutlinedInput-root": {
            background: "var(--admin-surface)",
            color: "var(--admin-text)",
            "& fieldset": { borderColor: "var(--admin-border)" },
          },
          "& .MuiInputBase-input": { fontSize: 13 },
        }}
      />

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
        <Chip
          label={`جمع ردیف‌ها: ${new Intl.NumberFormat("fa-IR").format(rows.length)}`}
          sx={{ fontWeight: 700, background: "var(--admin-surface)", border: "1px solid var(--admin-border)" }}
        />
        {listChangedCount > 0 ? (
          <Chip
            label={`آماده اعمال: ${new Intl.NumberFormat("fa-IR").format(listChangedCount)}`}
            sx={{ fontWeight: 700, background: "rgba(46, 125, 50, 0.12)", color: "#2e7d32" }}
          />
        ) : null}
        {hideStock ? (
          <Chip
            label="موجودی سیستم مخفی است"
            sx={{ fontWeight: 700, background: "rgba(239, 108, 0, 0.12)", color: "#ef6c00" }}
          />
        ) : null}
      </Box>

      {loading && !loaded ? (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "40vh" }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : rows.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 2,
            background: "var(--admin-surface)",
            border: "1px solid var(--admin-border)",
            textAlign: "center",
          }}
        >
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, mb: 0.5 }}>
            موردی برای نمایش نیست
          </Typography>
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
            {selected.product && !productStatus.active && !productStatus.inactive
              ? "برای نمایش کالای عادی، فعال یا غیرفعال را انتخاب کنید."
              : "حداقل یک انبار را انتخاب کنید یا عبارت جستجو را تغییر دهید."}
          </Typography>
        </Paper>
      ) : (
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{ borderRadius: 2, border: "1px solid var(--admin-border)", overflowX: "auto" }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <StyledTableCell align="center">ردیف</StyledTableCell>
                <StyledTableCell align="center">شناسه</StyledTableCell>
                <StyledTableCell align="center">نام</StyledTableCell>
                <StyledTableCell align="center">انبار</StyledTableCell>
                <StyledTableCell align="center">واحد</StyledTableCell>
                {!hideStock ? <StyledTableCell align="center">موجودی سیستم</StyledTableCell> : null}
                <StyledTableCell align="center">موجودی واقعی</StyledTableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row, index) => {
                const actualRaw = actualByKey[row.key] ?? "";
                const actualNum = parseActualQty(actualRaw);
                const hasActual = actualRaw.trim() !== "";
                const delta =
                  hasActual && actualNum != null ? actualNum - row.qty : null;
                const changed = delta != null && Math.abs(delta) >= 0.001;
                return (
                  <StyledTableRow key={row.key}>
                    <StyledTableCell align="center">
                      {new Intl.NumberFormat("fa-IR").format(index + 1)}
                    </StyledTableCell>
                    <StyledTableCell align="center">{row.id}</StyledTableCell>
                    <StyledTableCell align="center">
                      <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{row.name}</Typography>
                    </StyledTableCell>
                    <StyledTableCell align="center">{WAREHOUSE_LABEL[row.warehouse]}</StyledTableCell>
                    <StyledTableCell align="center">{row.unitLabel}</StyledTableCell>
                    {!hideStock ? (
                      <StyledTableCell align="center">
                        {formatKg(row.qty)} {row.unitLabel}
                      </StyledTableCell>
                    ) : null}
                    <StyledTableCell
                      align="center"
                      sx={{
                        minWidth: 130,
                        background: changed
                          ? delta! > 0
                            ? "rgba(46, 125, 50, 0.08)"
                            : "rgba(198, 40, 40, 0.08)"
                          : "rgba(0,0,0,0.02)",
                      }}
                    >
                      <TextField
                        size="small"
                        value={actualRaw}
                        onChange={(e) =>
                          setActualByKey((prev) => ({
                            ...prev,
                            [row.key]: e.target.value,
                          }))
                        }
                        placeholder="—"
                        inputProps={{
                          inputMode: "decimal",
                          style: { textAlign: "center", fontSize: 13, padding: "6px 8px" },
                        }}
                        sx={{
                          width: 110,
                          "& .MuiOutlinedInput-root": {
                            background: "var(--admin-surface)",
                            color: "var(--admin-text)",
                            "& fieldset": { borderColor: "var(--admin-border)" },
                          },
                        }}
                      />
                      {changed ? (
                        <Typography
                          sx={{
                            fontSize: 11,
                            mt: 0.4,
                            fontWeight: 700,
                            color: delta! > 0 ? "#2e7d32" : "#c62828",
                          }}
                        >
                          {delta! > 0 ? "+" : ""}
                          {formatKg(delta!)}
                        </Typography>
                      ) : null}
                    </StyledTableCell>
                  </StyledTableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {producedEnabled ? (
        <Paper
          elevation={0}
          sx={{
            mt: 2,
            p: 2,
            borderRadius: 2,
            background: "var(--admin-surface)",
            border: "1px solid var(--admin-border)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              mb: 1.5,
            }}
          >
            <Box>
              <Typography sx={{ color: "var(--admin-text)", fontWeight: 800, fontSize: 15 }}>
                آمار تولید هفته
              </Typography>
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12.5, mt: 0.4 }}>
                برگه چاپ برای نوشتن مقدار تولید هر روز، از شنبه تا جمعه.
              </Typography>
            </Box>
          </Box>

          {!loadedSources.produced ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
              برای دیدن برگه، کالای تولیدی آماده یا نیمه‌آماده را انتخاب کنید، یا چاپ آمار تولید را بزنید.
            </Typography>
          ) : productionSheetRows.length === 0 ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
              کالای آماده یا نیمه‌آماده‌ای ثبت نشده است.
            </Typography>
          ) : (
            <TableContainer sx={{ overflowX: "auto", border: "1px solid var(--admin-border)", borderRadius: 1 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <StyledTableCell align="center">اسم کالا</StyledTableCell>
                    <StyledTableCell align="center">شناسه کالا</StyledTableCell>
                    <StyledTableCell align="center">واحد</StyledTableCell>
                    {productionDays.map((day) => (
                      <StyledTableCell key={day.key} align="center">
                        {day.label}
                      </StyledTableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {productionSheetRows.map((row, index) => {
                    const prev = productionSheetRows[index - 1];
                    const showSection = !prev || prev.kind !== row.kind;
                    return (
                      <Fragment key={`${row.kind}-${row.id}`}>
                        {showSection ? (
                          <StyledTableRow>
                            <StyledTableCell
                              align="right"
                              colSpan={3 + productionDays.length}
                              sx={{ fontWeight: 800, backgroundColor: "var(--admin-surface-alt)" }}
                            >
                              {row.kind === "final" ? "کالای آماده" : "کالای نیمه‌آماده"}
                            </StyledTableCell>
                          </StyledTableRow>
                        ) : null}
                        <StyledTableRow>
                          <StyledTableCell align="center">
                            <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{row.name}</Typography>
                          </StyledTableCell>
                          <StyledTableCell align="center">{row.id}</StyledTableCell>
                          <StyledTableCell align="center">{row.unit_label}</StyledTableCell>
                          {productionDays.map((day) => (
                            <StyledTableCell key={`${row.id}-${day.key}`} align="center" sx={{ minWidth: 72, height: 36 }}>
                              {" "}
                            </StyledTableCell>
                          ))}
                        </StyledTableRow>
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      ) : null}

      <Dialog
        open={previewOpen}
        onClose={() => (!applying ? setPreviewOpen(false) : undefined)}
        fullWidth
        maxWidth="md"
        dir="rtl"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>پیش‌نمایش انبارگردانی</DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 1.5 }}>
            {`جمع ${new Intl.NumberFormat("fa-IR").format(previewSummary.total)} ردیف — افزایش ${new Intl.NumberFormat("fa-IR").format(previewSummary.increases)}، کاهش ${new Intl.NumberFormat("fa-IR").format(previewSummary.decreases)}، بدون تغییر ${new Intl.NumberFormat("fa-IR").format(previewSummary.unchanged)}`}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: "text.secondary", mb: 1.5 }}>
            فقط موجودی انبار هم‌تراز می‌شود؛ سند حسابداری، ضایعات یا هزینه ثبت نمی‌شود.
          </Typography>
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell align="center">شناسه</TableCell>
                  <TableCell align="center">نام</TableCell>
                  <TableCell align="center">انبار</TableCell>
                  <TableCell align="center">سیستم</TableCell>
                  <TableCell align="center">واقعی</TableCell>
                  <TableCell align="center">اختلاف</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {previewItems.map((item) => {
                  const delta = item.delta ?? 0;
                  const deltaColor =
                    Math.abs(delta) < 0.001 ? "inherit" : delta > 0 ? "#2e7d32" : "#c62828";
                  return (
                    <TableRow key={`${item.warehouse}-${item.id}`}>
                      <TableCell align="center">{item.id}</TableCell>
                      <TableCell align="center">{item.name || "—"}</TableCell>
                      <TableCell align="center">{WAREHOUSE_LABEL[item.warehouse]}</TableCell>
                      <TableCell align="center">
                        {item.systemQty != null ? formatKg(item.systemQty) : "—"}
                      </TableCell>
                      <TableCell align="center">{formatKg(item.actual_qty)}</TableCell>
                      <TableCell align="center" sx={{ color: deltaColor, fontWeight: 700 }}>
                        {formatKg(delta)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions sx={{ px: 2, py: 1.5, gap: 1 }}>
          <Button disabled={applying} onClick={() => setPreviewOpen(false)}>
            انصراف
          </Button>
          <Button
            variant="contained"
            disabled={applying || previewSummary.increases + previewSummary.decreases === 0}
            onClick={() => void handleApplyStocktake()}
            startIcon={applying ? <CircularProgress size={16} color="inherit" /> : undefined}
            sx={{
              background: "var(--admin-accent)",
              "&:hover": { background: "var(--admin-accent-hover)" },
              fontWeight: 700,
            }}
          >
            اعمال موجودی واقعی
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
