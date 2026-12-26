"use client";

import { useCallback, useEffect, useMemo, useRef, useState, Fragment, type KeyboardEvent } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  Autocomplete,
  Chip,
  Slider,
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { tableCellClasses } from "@mui/material/TableCell";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditIcon from "@mui/icons-material/Edit";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import KitchenIcon from "@mui/icons-material/Kitchen";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import WarehouseIcon from "@mui/icons-material/Warehouse";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import ZoomInIcon from "@mui/icons-material/ZoomIn";
import ZoomOutIcon from "@mui/icons-material/ZoomOut";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import RefreshIcon from "@mui/icons-material/Refresh";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import AssessmentIcon from "@mui/icons-material/Assessment";
import VisibilityIcon from "@mui/icons-material/Visibility";
import UndoIcon from "@mui/icons-material/Undo";
import EventNoteIcon from "@mui/icons-material/EventNote";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { printAdminReport } from "@/app/lib/adminReportPrint";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import DatePicker from "react-multi-date-picker";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import tokenCode from "@/app/coponent/tokenCode";
import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import { getApiErrorMessage } from "@/app/lib/apiErrorMessage";
import { adminButtonStartIconSx, adminPageSx } from "@/app/admin/theme/adminTheme";
import { todayJalaliDateObject } from "@/app/lib/cheques";
import { gregorianApiDateFromDateObject } from "@/app/lib/shopAccess";
import {
  CHEQUE_DATE_PICKER_Z,
  chequeDatePickerBoxSx,
} from "@/app/admin/cheques/ChequeFormSheet";
import {
  asProducedGood,
  asProductionRecord,
  asRawMaterial,
  categoryIdsFromGood,
  extractList,
  formatKg,
  formatToman,
  isPieceMaterial,
  materialPriceLabel,
  materialQtyFieldLabel,
  materialUnitFromCode,
  materialUnitLabel,
  parseRawMaterialUnit,
  isPercentSaleMode,
  isRoundSalePrice,
  clampLayerGap,
  clampLayerScale,
  defaultLayerOrderEntry,
  LAYER_GAP_MAX,
  LAYER_GAP_MIN,
  LAYER_GAP_STEP,
  LAYER_SCALE_MAX,
  LAYER_SCALE_MIN,
  LAYER_SCALE_STEP,
  layerComposeFromGood,
  layerOrderFromGood,
  layerScaleTransform,
  type LayerComposeMode,
  type LayerOrderEntry,
  parseAmount,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  profitPercentFromSale,
  recipeLinesFromGood,
  recipeLineKey,
  isNestedRecipeLine,
  isConsumableRecipeLine,
  isFinalProducedGood,
  applySalePriceRounding,
  salePriceFromProfitPercent,
  storedMarkupPercent,
  type ProducedGood,
  type ProductionRecord,
  type RawMaterial,
  type RawMaterialLot,
  type RecipeLine,
  type SalePriceMode,
  type InventoryWaste,
  type InventoryWasteKind,
  type InventoryWasteSummary,
  asInventoryWaste,
  extractWasteList,
  type MaterialShortage,
} from "@/app/lib/productionCosting";
import { formatAmountInput } from "@/app/lib/amountInput";
import { useShopPermissionGate } from "@/app/lib/shopPermissions";
import InvoiceLinkFields, {
  buildInvoiceLinkPayload,
  emptyInvoiceLinkState,
  purchaseInvoiceTitle,
  validateInvoiceLink,
  type InvoiceLinkState,
} from "@/app/admin/production/InvoiceLinkFields";
import BulkRawMaterialInvoiceDialog from "@/app/admin/production/BulkRawMaterialInvoiceDialog";
import RawMaterialFormDialog from "@/app/admin/production/RawMaterialFormDialog";
import { invoiceShopNumber } from "@/app/admin/invoices/InvoiceDetailsDialog";
import { buildDocumentLink } from "@/app/lib/documentReturn";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import NextLink from "next/link";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontSize: 12,
    "& fieldset": { borderColor: "var(--admin-border)" },
    "&:hover fieldset": { borderColor: "var(--admin-accent)" },
    "&.Mui-focused fieldset": { borderColor: "var(--admin-accent)" },
  },
  "& .MuiInputLabel-root": {
    color: "var(--admin-text-muted)",
    fontSize: 12,
    right: 14,
    left: "auto",
    transformOrigin: "top right",
    textAlign: "right",
  },
  "& .MuiInputLabel-shrink": {
    transform: "translate(-14px, -9px) scale(0.75)",
  },
  "& .MuiInputBase-input": {
    py: "6px",
    fontSize: 12,
    textAlign: "right",
    direction: "rtl",
  },
  "& .MuiSelect-icon": { color: "var(--admin-text-muted)", left: 7, right: "auto" },
} as const;

const dialogGridSx = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 1,
  pt: "12px !important",
  direction: "rtl",
} as const;

type ShopCategoryOption = { id: number; name: string; children?: ShopCategoryOption[] };

function flattenCategories(cats: ShopCategoryOption[], prefix = ""): { id: number; name: string }[] {
  const out: { id: number; name: string }[] = [];
  for (const cat of cats) {
    const label = prefix ? `${prefix} / ${cat.name}` : cat.name;
    if (cat.id != null) out.push({ id: Number(cat.id), name: label });
    if (cat.children?.length) out.push(...flattenCategories(cat.children, label));
  }
  return out;
}

function extractCategoryTree(res: unknown): ShopCategoryOption[] {
  if (!res || typeof res !== "object") return [];
  if (Array.isArray(res)) return res as ShopCategoryOption[];
  const r = res as Record<string, unknown>;
  if (Array.isArray(r.data)) return r.data as ShopCategoryOption[];
  const nested = r.data;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    const d = nested as Record<string, unknown>;
    if (Array.isArray(d.categories)) return d.categories as ShopCategoryOption[];
    if (Array.isArray(d.tree)) return d.tree as ShopCategoryOption[];
  }
  if (Array.isArray(r.categories)) return r.categories as ShopCategoryOption[];
  if (Array.isArray(r.tree)) return r.tree as ShopCategoryOption[];
  return [];
}

const StyledTableCell = styled(TableCell)({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: "var(--admin-surface-alt)",
    color: "var(--admin-text)",
    fontWeight: 600,
    fontSize: 12,
    padding: "8px 10px",
    whiteSpace: "nowrap",
    textAlign: "center",
  },
  [`&.${tableCellClasses.body}`]: {
    color: "var(--admin-text)",
    fontSize: 12,
    padding: "7px 10px",
    whiteSpace: "nowrap",
    textAlign: "center",
    "& .MuiTypography-root": { fontSize: 12 },
  },
});

const StyledTableRow = styled(TableRow)({
  backgroundColor: "var(--admin-surface)",
  "&:nth-of-type(even)": { backgroundColor: "var(--admin-surface-alt)" },
  "&:hover": { backgroundColor: "var(--admin-menu-hover)" },
  "&:last-child td, &:last-child th": { border: 0 },
});

const tableWrapSx = {
  backgroundColor: "var(--admin-surface)",
  borderRadius: "10px",
  border: "1px solid var(--admin-border)",
  boxShadow: "none",
  overflowX: "auto",
} as const;

const goodsKindTabsSx = {
  minHeight: 40,
  bgcolor: "var(--admin-surface)",
  borderRadius: "12px",
  border: "1px solid var(--admin-border)",
  "& .MuiTab-root": {
    minHeight: 40,
    fontSize: 13,
    fontWeight: 700,
    color: "var(--admin-text-muted)",
  },
  "& .Mui-selected": { color: "var(--admin-accent) !important" },
  "& .MuiTabs-indicator": { backgroundColor: "var(--admin-accent)" },
} as const;

const actionBtnSx = {
  color: "var(--admin-text-muted)",
  p: 0.4,
} as const;

type TabKey = "stock" | "materials" | "goods" | "post_sale" | "waste";

type SalesCoverRow = {
  produced_good_id: number;
  name: string;
  unit_type?: string | null;
  sold_qty: number;
  suggested_qty: number;
  uncovered_qty: number;
  stock_kg: number;
  stock_sufficient?: boolean;
  shortages?: MaterialShortage[];
};

function defaultSalesCoverRange(): DateObject[] {
  const to = todayJalaliDateObject();
  const from = todayJalaliDateObject().subtract(7, "days");
  return [from, to];
}

type WasteTarget =
  | { kind: "raw_material"; item: RawMaterial }
  | { kind: "produced_good"; item: ProducedGood };

type ConsumableOption = {
  id: number;
  name: string;
  stock?: number;
  unit_type?: string | null;
};

type RecipePickOption = {
  key: string;
  kind: "raw_material" | "consumable" | "produced_good";
  id: number;
  name: string;
  group: string;
  secondary?: string;
};

const emptyLine = (): RecipeLine => ({
  kind: "raw_material",
  consumable_material_id: "",
  raw_material_id: "",
  ingredient_produced_good_id: "",
  grams_per_kg: 0,
  is_removable: false,
  is_addable: false,
});

const COVER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const checkerSx = {
  backgroundColor: "#ffffff",
  backgroundImage:
    "linear-gradient(45deg, #d9d9d9 25%, transparent 25%), linear-gradient(-45deg, #d9d9d9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d9d9d9 75%), linear-gradient(-45deg, transparent 75%, #d9d9d9 75%)",
  backgroundSize: "12px 12px",
  backgroundPosition: "0 0, 0 6px, 6px -6px, -6px 0",
} as const;

function layerImageSrc(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("/storage/") ? `https://api.webinoo-plus.ir${url}` : url;
}

function escapePrintHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type ProductionPrintRow = {
  name: string;
  stock: string;
  cost: string;
  sale: string;
  profit: string;
  percent: string;
};

function printProductionInventory(input: {
  title: string;
  subtitle?: string;
  rows: ProductionPrintRow[];
}) {
  const body = input.rows
    .map(
      (row, index) => `<tr>
        <td>${escapePrintHtml(new Intl.NumberFormat("fa-IR").format(index + 1))}</td>
        <td style="text-align:right">${escapePrintHtml(row.name)}</td>
        <td>${escapePrintHtml(row.stock)}</td>
        <td>${escapePrintHtml(row.cost)}</td>
        <td>${escapePrintHtml(row.sale)}</td>
        <td>${escapePrintHtml(row.profit)}</td>
        <td>${escapePrintHtml(row.percent)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapePrintHtml(input.title)}</title>
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    h1 { font-size: 15px; margin: 0 0 4px; }
    .meta { font-size: 11px; color: #555; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #bbb; padding: 5px 6px; text-align: center; }
    th { background: #f0f2f5; font-weight: 700; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>${escapePrintHtml(input.title)}</h1>
  <div class="meta">${escapePrintHtml(input.subtitle || "مبالغ به تومان")} · چاپ A4 افقی · ${escapePrintHtml(new Intl.NumberFormat("fa-IR").format(input.rows.length))} ردیف</div>
  <table>
    <thead>
      <tr>
        <th>ردیف</th>
        <th>کالا</th>
        <th>موجودی</th>
        <th>قیمت تمام‌شده</th>
        <th>قیمت فروش</th>
        <th>سود</th>
        <th>درصد سود</th>
      </tr>
    </thead>
    <tbody>${body || `<tr><td colspan="7">موردی نیست</td></tr>`}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;border:0;opacity:0;pointer-events:none;z-index:-1";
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

/** نام مواد / نیمه‌ساخته‌های کمبودی برای ستون مواد گرید */
function shortageNamesLabel(good: ProducedGood): string {
  return formatShortageLines(good.shortages || [], good.unit_type);
}

function formatShortageLines(
  shortages: Array<{
    name?: string | null;
    needed_kg?: number;
    shortage_kg?: number;
    unit_type?: string | null;
  }> | null | undefined,
  fallbackUnit?: string | null,
): string {
  const lines = (shortages || [])
    .map((row) => {
      const name = String(row.name || "").trim();
      if (!name) return "";
      const unit = materialUnitLabel({ unit_type: row.unit_type || fallbackUnit });
      const short = Number(row.shortage_kg) || 0;
      const need = Number(row.needed_kg) || 0;
      if (short > 0 && need > 0) {
        return `${name} (نیاز ${formatKg(need)} / کمبود ${formatKg(short)} ${unit})`;
      }
      if (short > 0) {
        return `${name} (کمبود ${formatKg(short)} ${unit})`;
      }
      return name;
    })
    .filter(Boolean);
  const unique = Array.from(new Set(lines));
  return unique.length ? unique.join(" · ") : "کمبود مواد";
}

function isNestedShortage(row: MaterialShortage): boolean {
  return Number(row.ingredient_produced_good_id) > 0 && (Number(row.shortage_kg) || 0) > 0;
}

function shortageProduceQty(row: MaterialShortage): number {
  const short = Number(row.shortage_kg) || 0;
  if (short <= 0) return 0;
  return isPieceMaterial({ unit_type: row.unit_type }) ? Math.ceil(short) : short;
}

function salesCoverNeedsProduce(row: Pick<SalesCoverRow, "uncovered_qty">): boolean {
  return (Number(row.uncovered_qty) || 0) > 0;
}

function roundSalesCoverQty(value: number): number {
  return Math.round((Number(value) || 0) * 1000) / 1000;
}

function salesCoverShortageTooltip(row: SalesCoverRow): string {
  const shortages = row.shortages || [];
  const nested = shortages.filter(isNestedShortage);
  const others = shortages.filter((item) => !isNestedShortage(item) && (Number(item.shortage_kg) || 0) > 0);
  const parts: string[] = [];
  for (const item of nested) {
    const name = String(item.name || "این ماده").trim() || "این ماده";
    const qty = shortageProduceQty(item);
    const unit = materialUnitLabel({ unit_type: item.unit_type || row.unit_type });
    parts.push(`${name} کم است — کلیک کنید تا ${formatKg(qty)} ${unit} تولید شود`);
  }
  for (const item of others) {
    const name = String(item.name || "این ماده").trim() || "این ماده";
    parts.push(`${name} کم است`);
  }
  return parts.length ? parts.join(" · ") : "این ماده کم است";
}

/** عکس نمایشی کالا: کلی، وگرنه اولین لایهٔ ماده */
function goodDisplayImageSrc(
  good: ProducedGood,
  materials: RawMaterial[],
): string | null {
  const cover = layerImageSrc(good.cover_image_url);
  if (cover) return cover;
  const materialById = new Map(materials.map((m) => [m.id, m] as const));
  const order = Array.isArray(good.layer_order) ? good.layer_order : [];
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const entry = order[i];
    const id =
      typeof entry === "number" || typeof entry === "string"
        ? Number(entry)
        : Number((entry as { raw_material_id?: number })?.raw_material_id);
    if (!Number.isFinite(id) || id <= 0) continue;
    const src = layerImageSrc(materialById.get(id)?.layer_image_url);
    if (src) return src;
  }
  for (const line of good.ingredient_costs || []) {
    const id = Number(line.raw_material_id);
    if (!Number.isFinite(id) || id <= 0) continue;
    const src = layerImageSrc(materialById.get(id)?.layer_image_url);
    if (src) return src;
  }
  return null;
}

export default function ProductionCostingPage() {
  const { can } = useShopPermissionGate();
  const canMaterials = can("raw_materials");
  const canGoods = can("produced_goods");
  const [tab, setTab] = useState<TabKey>(canGoods ? "stock" : "materials");
  const [goodsKindTab, setGoodsKindTab] = useState<"final" | "semi">("final");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [consumables, setConsumables] = useState<ConsumableOption[]>([]);
  const [goods, setGoods] = useState<ProducedGood[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedMaterialId, setExpandedMaterialId] = useState<number | null>(null);
  const [expandedGoodId, setExpandedGoodId] = useState<number | null>(null);
  const [goodProductions, setGoodProductions] = useState<Record<number, ProductionRecord[]>>({});
  const [productionsLoadingId, setProductionsLoadingId] = useState<number | null>(null);

  const [materialDialogOpen, setMaterialDialogOpen] = useState(false);
  /** وقتی از مدال کالای تولیدی باز شود، مادهٔ جدید روی همین ایندکس فرمول ست می‌شود */
  const [materialAssignRecipeIndex, setMaterialAssignRecipeIndex] = useState<number | null>(null);
  const [bulkInvoiceOpen, setBulkInvoiceOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<RawMaterial | null>(null);
  const [lotQty, setLotQty] = useState("");
  const [lotPrice, setLotPrice] = useState("");
  const [invoiceLink, setInvoiceLink] = useState<InvoiceLinkState>(emptyInvoiceLinkState);

  const [lotDialogMaterial, setLotDialogMaterial] = useState<RawMaterial | null>(null);
  const [editLotTarget, setEditLotTarget] = useState<{ material: RawMaterial; lot: RawMaterialLot } | null>(null);
  const [editLotPrice, setEditLotPrice] = useState("");

  const [goodDialogOpen, setGoodDialogOpen] = useState(false);
  const [editingGood, setEditingGood] = useState<ProducedGood | null>(null);
  const [goodName, setGoodName] = useState("");
  const [goodUnit, setGoodUnit] = useState<"kg" | "liter" | "piece">("kg");
  const [goodIsFinal, setGoodIsFinal] = useState(true);
  const [recipeLines, setRecipeLines] = useState<RecipeLine[]>([emptyLine()]);
  const [recipeOptionsRefreshing, setRecipeOptionsRefreshing] = useState(false);
  const recipeNameInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const focusRecipeNameIndexRef = useRef<number | null>(null);
  const [layerOrder, setLayerOrder] = useState<LayerOrderEntry[]>([]);
  const [layerCompose, setLayerCompose] = useState<LayerComposeMode>("side");
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number | null>(null);
  // عکس کلی کالای تولیدی (بدون مواد)
  const [coverDataUrl, setCoverDataUrl] = useState<string | null>(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [goodCategoryIds, setGoodCategoryIds] = useState<number[]>([]);
  const [shopCategories, setShopCategories] = useState<ShopCategoryOption[]>([]);

  const [produceGood, setProduceGood] = useState<ProducedGood | null>(null);
  const [produceKg, setProduceKg] = useState("1");
  const [producePreview, setProducePreview] = useState<ProducedGood | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [lastProduction, setLastProduction] = useState<ProductionRecord | null>(null);
  const [saleGood, setSaleGood] = useState<ProducedGood | null>(null);
  const [salePrice, setSalePrice] = useState("");
  const [salePercent, setSalePercent] = useState("");
  const [salePriceMode, setSalePriceMode] = useState<SalePriceMode>("percent");
  const [roundSalePrice, setRoundSalePrice] = useState(false);

  const [wasteTarget, setWasteTarget] = useState<WasteTarget | null>(null);
  const [wasteQty, setWasteQty] = useState("1");
  const [wasteNote, setWasteNote] = useState("");
  const [wastes, setWastes] = useState<InventoryWaste[]>([]);
  const [wasteSummary, setWasteSummary] = useState<InventoryWasteSummary | null>(null);
  const [wasteLoading, setWasteLoading] = useState(false);
  const [wasteKindFilter, setWasteKindFilter] = useState<"all" | InventoryWasteKind>("all");
  const [wasteFromDate, setWasteFromDate] = useState("");
  const [wasteToDate, setWasteToDate] = useState("");
  const [salesCoverRange, setSalesCoverRange] = useState<DateObject[]>(() => defaultSalesCoverRange());
  const [salesCoverSearch, setSalesCoverSearch] = useState("");
  const [salesCoverRows, setSalesCoverRows] = useState<SalesCoverRow[]>([]);
  const [salesCoverLoading, setSalesCoverLoading] = useState(false);
  const [salesCoverQty, setSalesCoverQty] = useState<Record<number, string>>({});
  const [salesCoverProducingId, setSalesCoverProducingId] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "material"; item: RawMaterial }
    | { kind: "good"; item: ProducedGood }
    | { kind: "lot"; material: RawMaterial; lotId: number }
    | { kind: "waste"; item: InventoryWaste }
    | { kind: "production"; good: ProducedGood; item: ProductionRecord }
    | null
  >(null);
  const [materialUsage, setMaterialUsage] = useState<{
    material: RawMaterial;
    goods: ProducedGood[];
    loading: boolean;
  } | null>(null);

  const loadAll = useCallback(async (opts?: { quiet?: boolean }) => {
    const token = tokenCode();
    if (!token) {
      setLoading(false);
      return;
    }
    if (!opts?.quiet) setLoading(true);
    try {
      const [materialsRes, goodsRes, consumablesRes] = await Promise.all([
        FetchWithJwtClient("GET", "/api/raw-materials?with_all_lots=1", token),
        FetchWithJwtClient("GET", "/api/produced-goods", token),
        FetchWithJwtClient("GET", "/api/consumable-materials", token),
      ]);
      if (materialsRes?.hasError) {
        toast.error(getApiErrorMessage(materialsRes, "خطا در دریافت مواد اولیه"));
      } else {
        setMaterials(extractList<RawMaterial>(materialsRes));
      }
      if (goodsRes?.hasError) {
        toast.error(getApiErrorMessage(goodsRes, "خطا در دریافت کالاهای تولیدی"));
      } else {
        setGoods(extractList<ProducedGood>(goodsRes));
      }
      if (!consumablesRes?.hasError) {
        setConsumables(extractList<ConsumableOption>(consumablesRes));
      }
    } finally {
      if (!opts?.quiet) setLoading(false);
    }
  }, []);

  const loadGoodProductions = useCallback(async (goodId: number) => {
    const token = tokenCode();
    if (!token) return;
    setProductionsLoadingId(goodId);
    try {
      const res = await FetchWithJwtClient(
        "GET",
        `/api/produced-goods/${goodId}/productions?per_page=50`,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت بچ‌های تولید"));
        return;
      }
      setGoodProductions((prev) => ({
        ...prev,
        [goodId]: extractList<ProductionRecord>(res),
      }));
    } finally {
      setProductionsLoadingId(null);
    }
  }, []);

  const toggleGoodProductions = useCallback(
    (goodId: number) => {
      if (expandedGoodId === goodId) {
        setExpandedGoodId(null);
        return;
      }
      setExpandedGoodId(goodId);
      void loadGoodProductions(goodId);
    },
    [expandedGoodId, loadGoodProductions],
  );

  /** بروزرسانی لیست کمبوی فرمول بدون بستن دیالوگ / لودینگ کل صفحه */
  const refreshRecipeOptions = useCallback(async () => {
    const token = tokenCode();
    if (!token) {
      toast.error("لطفاً وارد شوید");
      return;
    }
    setRecipeOptionsRefreshing(true);
    try {
      const [materialsRes, goodsRes, consumablesRes] = await Promise.all([
        FetchWithJwtClient("GET", "/api/raw-materials?with_all_lots=1", token),
        FetchWithJwtClient("GET", "/api/produced-goods", token),
        FetchWithJwtClient("GET", "/api/consumable-materials", token),
      ]);
      let failed = false;
      if (materialsRes?.hasError) {
        failed = true;
        toast.error(getApiErrorMessage(materialsRes, "خطا در بروزرسانی مواد اولیه"));
      } else {
        setMaterials(extractList<RawMaterial>(materialsRes));
      }
      if (goodsRes?.hasError) {
        failed = true;
        toast.error(getApiErrorMessage(goodsRes, "خطا در بروزرسانی کالاهای تولیدی"));
      } else {
        setGoods(extractList<ProducedGood>(goodsRes));
      }
      if (consumablesRes?.hasError) {
        failed = true;
        toast.error(getApiErrorMessage(consumablesRes, "خطا در بروزرسانی انبار مصرفی"));
      } else {
        setConsumables(extractList<ConsumableOption>(consumablesRes));
      }
      if (!failed) toast.success("لیست مواد بروزرسانی شد");
    } finally {
      setRecipeOptionsRefreshing(false);
    }
  }, []);

  const loadSalesCover = useCallback(async () => {
    const token = tokenCode();
    if (!token) return;
    if (!Array.isArray(salesCoverRange) || salesCoverRange.length < 2) {
      toast.info("بازه تاریخ را مشخص کنید");
      return;
    }
    const from = gregorianApiDateFromDateObject(salesCoverRange[0]);
    const to = gregorianApiDateFromDateObject(salesCoverRange[1]);
    if (!from || !to) {
      toast.info("بازه تاریخ را مشخص کنید");
      return;
    }
    setSalesCoverLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("from", from);
      params.set("to", to);
      if (salesCoverSearch.trim()) params.set("search", salesCoverSearch.trim());
      const res = await FetchWithJwtClient(
        "GET",
        `/api/produced-goods/sales-cover?${params.toString()}`,
        token,
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت فروش تولیدی"));
        setSalesCoverRows([]);
        return;
      }
      const list = extractList<SalesCoverRow>(res).filter(
        (row) => (Number(row.sold_qty) || 0) > 0 && salesCoverNeedsProduce(row),
      );
      setSalesCoverRows(list);
      const nextQty: Record<number, string> = {};
      for (const row of list) {
        nextQty[row.produced_good_id] = String(
          salesCoverNeedsProduce(row) ? row.uncovered_qty || row.suggested_qty || 0 : 0,
        );
      }
      setSalesCoverQty(nextQty);
    } finally {
      setSalesCoverLoading(false);
    }
  }, [salesCoverRange, salesCoverSearch]);

  const produceSalesCoverRow = async (row: SalesCoverRow) => {
    if (!salesCoverNeedsProduce(row)) {
      toast.info("فروش این کالا پوشش داده شده؛ تولید دیگری لازم نیست");
      return;
    }
    const raw = salesCoverQty[row.produced_good_id] ?? String(row.uncovered_qty || row.suggested_qty || 0);
    const kg = parseAmount(raw);
    if (kg <= 0) {
      toast.error("مقدار تولید را وارد کنید");
      return;
    }
    if (isPieceMaterial({ unit_type: row.unit_type }) && !Number.isInteger(kg)) {
      toast.error("تعداد تولید باید عدد صحیح باشد");
      return;
    }
    if (row.stock_sufficient === false) {
      toast.error(
        `موجودی مواد کافی نیست — ${formatShortageLines(row.shortages, row.unit_type)}. فروش صندوق همچنان مجاز است؛ اول انبار را شارژ کنید.`,
      );
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setSalesCoverProducingId(row.produced_good_id);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/produced-goods/${row.produced_good_id}/produce`,
        token,
        {},
        {
          body: JSON.stringify({
            quantity_kg: kg,
            note: "تولید پس از فروش",
          }),
        },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "تولید ثبت نشد"));
        return;
      }
      const covered = Number((res as { covered_uncovered_sales_kg?: number })?.covered_uncovered_sales_kg || 0);
      toast.success(
        covered > 0
          ? `تولید ثبت شد و ${formatKg(covered)} از فروش‌های بدون پوشش تخصیص یافت`
          : "تولید ثبت شد",
      );
      applySalesCoverProductProduce(row, kg, res);
    } finally {
      setSalesCoverProducingId(null);
    }
  };

  const applySalesCoverPreview = (goodId: number, preview: ProducedGood, needsProduce: boolean) => {
    setSalesCoverRows((prev) =>
      prev.map((row) =>
        row.produced_good_id === goodId
          ? {
              ...row,
              stock_kg: Number(preview.stock_kg) || 0,
              stock_sufficient: !needsProduce || preview.stock_sufficient !== false,
              shortages: needsProduce ? preview.shortages || [] : [],
            }
          : row,
      ),
    );
  };

  const refreshSalesCoverRow = async (goodId: number, qty: number) => {
    const token = tokenCode();
    if (!token || qty <= 0) return;
    const res = await FetchWithJwtClient("GET", `/api/produced-goods/${goodId}`, token, { quantity_kg: qty });
    const preview = asProducedGood(res);
    if (!preview) return;
    const current = salesCoverRows.find((row) => row.produced_good_id === goodId);
    applySalesCoverPreview(goodId, preview, current ? salesCoverNeedsProduce(current) : true);
  };

  const refreshSalesCoverRowsQuiet = async (goodIds: number[]) => {
    const uniqueIds = Array.from(new Set(goodIds.filter((id) => id > 0)));
    await Promise.all(
      uniqueIds.map(async (goodId) => {
        const row = salesCoverRows.find((item) => item.produced_good_id === goodId);
        if (!row || !salesCoverNeedsProduce(row)) return;
        const qty = parseAmount(
          salesCoverQty[goodId] ?? String(row.uncovered_qty || row.suggested_qty || 0),
        );
        if (qty <= 0) return;
        await refreshSalesCoverRow(goodId, qty);
      }),
    );
  };

  const applySalesCoverProductProduce = (row: SalesCoverRow, kg: number, res: unknown) => {
    const covered = Number((res as { covered_uncovered_sales_kg?: number })?.covered_uncovered_sales_kg || 0);
    const record = asProductionRecord(res);
    const remaining = record != null ? Number(record.remaining_kg) || 0 : Math.max(0, kg - covered);
    const nextUncovered = roundSalesCoverQty(Math.max(0, (Number(row.uncovered_qty) || 0) - covered));
    const nextStock = roundSalesCoverQty((Number(row.stock_kg) || 0) + remaining);
    const stillNeeds = nextUncovered > 0;
    setSalesCoverRows((prev) =>
      prev.flatMap((item) => {
        if (item.produced_good_id !== row.produced_good_id) return [item];
        if (!stillNeeds) return [];
        return [
          {
            ...item,
            uncovered_qty: nextUncovered,
            suggested_qty: nextUncovered,
            stock_kg: nextStock,
            stock_sufficient: item.stock_sufficient !== false,
            shortages: item.shortages,
          },
        ];
      }),
    );
    setSalesCoverQty((prev) => ({
      ...prev,
      [row.produced_good_id]: stillNeeds ? String(nextUncovered) : "0",
    }));
  };

  const produceNestedGoodForShortage = async (
    goodId: number,
    qty: number,
    token: string,
    depth = 0,
  ): Promise<void> => {
    if (depth > 6) {
      throw new Error("زنجیره تولید تو در تو بیش از حد طولانی است");
    }
    if (qty <= 0) return;
    const previewRes = await FetchWithJwtClient("GET", `/api/produced-goods/${goodId}`, token, {
      quantity_kg: qty,
    });
    if (previewRes?.hasError) {
      throw new Error(getApiErrorMessage(previewRes, "پیش‌نمایش ماده کمبودی ناموفق بود"));
    }
    const preview = asProducedGood(previewRes);
    if (preview?.stock_sufficient === false) {
      const nested = (preview.shortages || []).filter(isNestedShortage);
      const others = (preview.shortages || []).filter(
        (item) => !isNestedShortage(item) && (Number(item.shortage_kg) || 0) > 0,
      );
      for (const item of nested) {
        await produceNestedGoodForShortage(
          Number(item.ingredient_produced_good_id),
          shortageProduceQty(item),
          token,
          depth + 1,
        );
      }
      if (others.length) {
        const first = others[0];
        const name = String(first.name || "ماده اولیه").trim() || "ماده اولیه";
        throw new Error(`${name} کم است؛ اول انبار را شارژ کنید`);
      }
      const againRes = await FetchWithJwtClient("GET", `/api/produced-goods/${goodId}`, token, {
        quantity_kg: qty,
      });
      const again = asProducedGood(againRes);
      if (again?.stock_sufficient === false) {
        throw new Error(
          `موجودی برای تولید ${preview.name || "این ماده"} کافی نیست — ${formatShortageLines(again.shortages, again.unit_type)}`,
        );
      }
    }
    const res = await FetchWithJwtClient(
      "POST",
      `/api/produced-goods/${goodId}/produce`,
      token,
      {},
      {
        body: JSON.stringify({
          quantity_kg: qty,
          note: "تولید ماده کمبود پس از فروش",
        }),
      },
    );
    if (res?.hasError) {
      throw new Error(getApiErrorMessage(res, "تولید ماده کمبودی ثبت نشد"));
    }
  };

  const produceSalesCoverShortages = async (row: SalesCoverRow) => {
    if (!salesCoverNeedsProduce(row)) return;
    const token = tokenCode();
    if (!token) return;
    const rawQty = salesCoverQty[row.produced_good_id] ?? String(row.uncovered_qty || row.suggested_qty || 0);
    const produceQty = parseAmount(rawQty);
    const checkQty = produceQty > 0 ? produceQty : Number(row.uncovered_qty) || Number(row.suggested_qty) || 1;
    setSalesCoverProducingId(row.produced_good_id);
    try {
      const previewRes = await FetchWithJwtClient(
        "GET",
        `/api/produced-goods/${row.produced_good_id}`,
        token,
        { quantity_kg: checkQty },
      );
      if (previewRes?.hasError) {
        toast.error(getApiErrorMessage(previewRes, "بررسی کمبود مواد ناموفق بود"));
        return;
      }
      const preview = asProducedGood(previewRes);
      const shortages = preview?.shortages || row.shortages || [];
      const nested = shortages.filter(isNestedShortage);
      const others = shortages.filter(
        (item) => !isNestedShortage(item) && (Number(item.shortage_kg) || 0) > 0,
      );
      if (!nested.length) {
        const first = others[0];
        const name = String(first?.name || "این ماده").trim() || "این ماده";
        toast.error(`${name} کم است؛ اول انبار را شارژ کنید`);
        if (canMaterials && name) {
          setSearchQuery(name);
          setTab("materials");
        }
        return;
      }
      const producedNestedIds: number[] = [];
      for (const item of nested) {
        const qty = shortageProduceQty(item);
        const name = String(item.name || "ماده کمبودی").trim() || "ماده کمبودی";
        const unit = materialUnitLabel({ unit_type: item.unit_type });
        const nestedId = Number(item.ingredient_produced_good_id);
        await produceNestedGoodForShortage(nestedId, qty, token);
        producedNestedIds.push(nestedId);
        toast.success(`${name} به مقدار ${formatKg(qty)} ${unit} تولید شد`);
      }
      if (others.length) {
        const name = String(others[0].name || "ماده اولیه").trim() || "ماده اولیه";
        toast.info(`${name} هنوز کم است؛ اول انبار را شارژ کنید`);
      }
      const relatedIds = salesCoverRows
        .filter((item) =>
          (item.shortages || []).some((shortage) =>
            producedNestedIds.includes(Number(shortage.ingredient_produced_good_id) || 0),
          ),
        )
        .map((item) => item.produced_good_id);
      await refreshSalesCoverRowsQuiet([row.produced_good_id, ...relatedIds]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تولید ماده کمبودی انجام نشد");
      await refreshSalesCoverRowsQuiet([row.produced_good_id]);
    } finally {
      setSalesCoverProducingId(null);
    }
  };

  const loadWastes = useCallback(async () => {
    const token = tokenCode();
    if (!token) return;
    setWasteLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("paginate", "1");
      params.set("per_page", "50");
      if (wasteKindFilter !== "all") params.set("kind", wasteKindFilter);
      if (wasteFromDate) params.set("from_date", wasteFromDate);
      if (wasteToDate) params.set("to_date", wasteToDate);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      const res = await FetchWithJwtClient("GET", `/api/inventory-wastes?${params.toString()}`, token);
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت گزارش ضایعات"));
        return;
      }
      const parsed = extractWasteList(res);
      setWastes(parsed.rows);
      setWasteSummary(parsed.summary);
    } finally {
      setWasteLoading(false);
    }
  }, [wasteKindFilter, wasteFromDate, wasteToDate, searchQuery]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === "waste") void loadWastes();
  }, [tab, loadWastes]);

  useEffect(() => {
    if (tab === "post_sale") void loadSalesCover();
  }, [tab, loadSalesCover]);

  useEffect(() => {
    const token = tokenCode();
    if (!token) return;
    let cancelled = false;
    void FetchWithJwtClient("GET", "/api/category?tree=true", token).then((res) => {
      if (cancelled || res?.hasError) return;
      setShopCategories(extractCategoryTree(res));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (tab === "materials" && !canMaterials && canGoods) setTab("stock");
    if ((tab === "stock" || tab === "goods" || tab === "post_sale") && !canGoods && canMaterials) {
      setTab("materials");
    }
    if (tab === "waste" && !canMaterials && !canGoods) setTab(canGoods ? "stock" : "materials");
  }, [tab, canMaterials, canGoods]);

  const searchText = searchQuery.trim().toLowerCase();
  const filteredGoods = useMemo(() => {
    if (!searchText) return goods;
    return goods.filter((item) => String(item.name || "").toLowerCase().includes(searchText));
  }, [goods, searchText]);
  const filteredFinalGoods = useMemo(
    () => filteredGoods.filter((item) => isFinalProducedGood(item)),
    [filteredGoods]
  );
  const filteredSemiGoods = useMemo(
    () => filteredGoods.filter((item) => !isFinalProducedGood(item)),
    [filteredGoods]
  );
  const goodsKindRows = useMemo(
    () => (goodsKindTab === "final" ? filteredFinalGoods : filteredSemiGoods),
    [goodsKindTab, filteredFinalGoods, filteredSemiGoods],
  );

  const upsertGoodLocal = useCallback((saved: ProducedGood) => {
    setGoods((prev) => {
      const idx = prev.findIndex((g) => g.id === saved.id);
      if (idx < 0) return [saved, ...prev];
      const next = [...prev];
      next[idx] = { ...prev[idx], ...saved };
      return next;
    });
  }, []);

  const applyProductionLocally = useCallback((producedId: number, kg: number, record: ProductionRecord | null) => {
    const consumptions = record?.consumptions || [];
    const roundQty = (n: number) => Math.round(n * 1000) / 1000;

    setGoods((prev) =>
      prev.map((g) => {
        if (g.id === producedId) {
          return {
            ...g,
            stock_kg: roundQty((Number(g.stock_kg) || 0) + kg),
            cost_per_kg: record?.cost_per_kg != null ? Number(record.cost_per_kg) : g.cost_per_kg,
          };
        }
        const nestedUsed = consumptions
          .filter((c) => Number(c.ingredient_produced_good_id) > 0 && Number(c.ingredient_produced_good_id) === g.id)
          .reduce((sum, c) => sum + (Number(c.quantity_kg) || 0), 0);
        if (nestedUsed <= 0) return g;
        return {
          ...g,
          stock_kg: Math.max(0, roundQty((Number(g.stock_kg) || 0) - nestedUsed)),
        };
      }),
    );

    if (consumptions.length === 0) return;

    setMaterials((prev) =>
      prev.map((m) => {
        const usedRows = consumptions.filter(
          (c) =>
            Number(c.raw_material_id) === m.id &&
            !(Number(c.ingredient_produced_good_id) > 0) &&
            c.ingredient_kind !== "consumable",
        );
        if (!usedRows.length) return m;
        let stock = Number(m.stock_kg) || 0;
        const lots = (m.lots || []).map((lot) => {
          const hit = usedRows.find((c) => Number(c.raw_material_lot_id) === lot.id);
          if (!hit) return lot;
          const qty = Number(hit.quantity_kg) || 0;
          stock -= qty;
          return {
            ...lot,
            remaining_kg: Math.max(0, roundQty((Number(lot.remaining_kg) || 0) - qty)),
          };
        });
        return {
          ...m,
          lots,
          stock_kg: Math.max(0, roundQty(stock)),
        };
      }),
    );
  }, []);

  const filteredMaterials = useMemo(() => {
    if (!searchText) return materials;
    return materials.filter((item) => String(item.name || "").toLowerCase().includes(searchText));
  }, [materials, searchText]);

  const recipePickOptions = useMemo((): RecipePickOption[] => {
    const opts: RecipePickOption[] = [];
    for (const material of materials) {
      opts.push({
        key: `rm:${material.id}`,
        kind: "raw_material",
        id: material.id,
        name: material.name,
        group: "مواد اولیه",
        secondary: `موجودی ${formatKg(Number(material.stock_kg) || 0)} ${materialUnitLabel(material)}`,
      });
    }
    for (const good of goods) {
      if (editingGood && good.id === editingGood.id) continue;
      const final = isFinalProducedGood(good);
      opts.push({
        key: `pg:${good.id}`,
        kind: "produced_good",
        id: good.id,
        name: good.name,
        group: final ? "کالای نهایی" : "نیمه‌ساخته",
        secondary: `موجودی ${formatKg(Number(good.stock_kg) || 0)} ${materialUnitLabel(good)}`,
      });
    }
    for (const item of consumables) {
      opts.push({
        key: `cm:${item.id}`,
        kind: "consumable",
        id: item.id,
        name: item.name,
        group: "انبار مصرفی",
        secondary: `موجودی ${formatKg(Number(item.stock) || 0)} ${
          item.unit_type ? materialUnitLabel(item) : "عدد"
        }`,
      });
    }
    return opts;
  }, [materials, goods, consumables, editingGood]);

  const searchPlaceholder =
    tab === "materials"
      ? "جستجوی ماده اولیه"
      : tab === "goods"
        ? "جستجوی کالای تولیدی"
        : tab === "waste"
          ? "جستجوی ضایعات (نام یا توضیح)"
          : "جستجوی کالا";

  useEffect(() => {
    if (!produceGood) {
      setProducePreview(null);
      return;
    }
    const kg = parseAmount(produceKg);
    if (kg <= 0) {
      setProducePreview(null);
      return;
    }
    const token = tokenCode();
    if (!token) return;
    let cancelled = false;
    setPreviewLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await FetchWithJwtClient(
        "GET",
        `/api/produced-goods/${produceGood.id}`,
        token,
        { quantity_kg: kg },
      );
      if (cancelled) return;
      setPreviewLoading(false);
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "پیش‌نمایش هزینه ناموفق بود"));
        return;
      }
      setProducePreview(asProducedGood(res));
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [produceGood, produceKg]);

  const closeMaterialDialog = () => {
    setMaterialDialogOpen(false);
    setMaterialAssignRecipeIndex(null);
    setEditingMaterial(null);
  };

  const openCreateMaterial = (options?: { recipeIndex?: number; event?: { stopPropagation?: () => void; preventDefault?: () => void } }) => {
    options?.event?.stopPropagation?.();
    options?.event?.preventDefault?.();
    setMaterialAssignRecipeIndex(
      options?.recipeIndex != null && options.recipeIndex >= 0 ? options.recipeIndex : null,
    );
    setEditingMaterial(null);
    setMaterialDialogOpen(true);
  };

  const openEditMaterial = (material: RawMaterial) => {
    setMaterialAssignRecipeIndex(null);
    setEditingMaterial(material);
    setMaterialDialogOpen(true);
  };

  const openMaterialUsage = async (material: RawMaterial) => {
    const token = tokenCode();
    if (!token) return;
    setMaterialUsage({ material, goods: [], loading: true });
    try {
      const res = await FetchWithJwtClient("GET", `/api/raw-materials/${material.id}`, token);
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "خطا در دریافت محل مصرف ماده"));
        setMaterialUsage(null);
        return;
      }
      const detail = asRawMaterial(res) || material;
      const payload = res as { used_in?: ProducedGood[]; data?: { used_in?: ProducedGood[] } };
      const usedIn = Array.isArray(payload.used_in)
        ? payload.used_in
        : Array.isArray(payload.data?.used_in)
          ? payload.data.used_in
          : [];
      setMaterialUsage({
        material: detail,
        goods: usedIn,
        loading: false,
      });
    } catch {
      toast.error("خطا در دریافت محل مصرف ماده");
      setMaterialUsage(null);
    }
  };

  const applyCreatedMaterialToRecipe = (created: RawMaterial, recipeIndex: number) => {
    setMaterials((prev) => {
      if (prev.some((row) => row.id === created.id)) {
        return prev.map((row) => (row.id === created.id ? { ...row, ...created } : row));
      }
      return [created, ...prev];
    });
    setRecipeLines((prev) => {
      const next = [...prev];
      while (next.length <= recipeIndex) next.push(emptyLine());
      next[recipeIndex] = {
        ...next[recipeIndex],
        kind: "raw_material",
        raw_material_id: created.id,
        ingredient_produced_good_id: "",
        consumable_material_id: "",
      };
      return next;
    });
    focusRecipeNameIndexRef.current = recipeIndex;
  };

  const handleMaterialSaved = (material: RawMaterial | null, created: boolean) => {
    if (created && material && materialAssignRecipeIndex != null) {
      applyCreatedMaterialToRecipe(material, materialAssignRecipeIndex);
    }
    void loadAll();
  };

  const pickCoverFile = (file: File | undefined | null) => {
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("عکس کلی باید jpg، png یا webp باشد");
      return;
    }
    if (file.size > COVER_IMAGE_MAX_BYTES) {
      toast.error("حجم عکس کلی نباید بیشتر از ۵ مگابایت باشد");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCoverDataUrl(typeof reader.result === "string" ? reader.result : null);
      setCoverRemoved(false);
    };
    reader.readAsDataURL(file);
  };

  /** بعد از ذخیرهٔ کالا: آپلود یا حذف عکس کلی. */
  const syncCoverImage = async (goodId: number, token: string): Promise<boolean> => {
    if (coverDataUrl) {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/produced-goods/${goodId}/cover-image`,
        token,
        {},
        { body: JSON.stringify({ image_base64: coverDataUrl }) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "کالا ذخیره شد ولی عکس کلی آپلود نشد"));
        return false;
      }
    } else if (coverRemoved && editingGood?.cover_image_url) {
      const res = await FetchWithJwtClient("DELETE", `/api/produced-goods/${goodId}/cover-image`, token, {});
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "حذف عکس کلی ناموفق بود"));
        return false;
      }
    }
    return true;
  };

  const saveEditLotPrice = async () => {
    if (!editLotTarget) return;
    const price = parseAmount(editLotPrice);
    if (price < 0) {
      toast.error(materialPriceLabel(editLotTarget.material) + " نامعتبر است");
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const res = await FetchWithJwtClient(
        "PUT",
        `/api/raw-materials/${editLotTarget.material.id}/lots/${editLotTarget.lot.id}`,
        token,
        {},
        { body: JSON.stringify({ price_per_kg: price }) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "ویرایش قیمت لات ناموفق بود"));
        return;
      }
      const updated = asRawMaterial(res);
      if (updated) {
        setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      } else {
        await loadAll({ quiet: true });
      }
      toast.success("قیمت لات به‌روز شد؛ هزینهٔ تولیدهای مرتبط هم اصلاح شد");
      setEditLotTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const saveLot = async () => {
    if (!lotDialogMaterial) return;
    const qty = parseAmount(lotQty);
    const price = parseAmount(lotPrice);
    const lotIsPiece = isPieceMaterial(lotDialogMaterial);
    if (qty <= 0 || price <= 0) {
      toast.error(
        lotIsPiece
          ? "تعداد و قیمت هر عدد را وارد کنید"
          : `مقدار ${materialUnitLabel(lotDialogMaterial)} و ${materialPriceLabel(lotDialogMaterial)} را وارد کنید`,
      );
      return;
    }
    if (lotIsPiece && !Number.isInteger(qty)) {
      toast.error("تعداد باید عدد صحیح باشد");
      return;
    }
    const invoiceError = validateInvoiceLink(invoiceLink, qty * price);
    if (invoiceError) {
      toast.error(invoiceError);
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/raw-materials/${lotDialogMaterial.id}/lots`,
        token,
        {},
        {
          body: JSON.stringify({
            quantity_kg: qty,
            price_per_kg: price,
            ...buildInvoiceLinkPayload(invoiceLink, qty * price),
          }),
        },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "ثبت خرید انبار ناموفق بود"));
        return;
      }
      toast.success("خرید به انبار اضافه شد");
      setLotDialogMaterial(null);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      let res: any;
      if (deleteTarget.kind === "material") {
        res = await FetchWithJwtClient("DELETE", `/api/raw-materials/${deleteTarget.item.id}`, token);
      } else if (deleteTarget.kind === "good") {
        res = await FetchWithJwtClient("DELETE", `/api/produced-goods/${deleteTarget.item.id}`, token);
      } else if (deleteTarget.kind === "waste") {
        res = await FetchWithJwtClient("DELETE", `/api/inventory-wastes/${deleteTarget.item.id}`, token);
      } else if (deleteTarget.kind === "production") {
        res = await FetchWithJwtClient(
          "DELETE",
          `/api/produced-goods/${deleteTarget.good.id}/productions/${deleteTarget.item.id}`,
          token,
        );
      } else {
        res = await FetchWithJwtClient(
          "DELETE",
          `/api/raw-materials/${deleteTarget.material.id}/lots/${deleteTarget.lotId}`,
          token,
        );
      }
      if (res?.hasError) {
        toast.error(
          getApiErrorMessage(
            res,
            deleteTarget.kind === "production" ? "برگشت تولید ناموفق بود" : "حذف ناموفق بود",
          ),
        );
        return;
      }
      toast.success(
        deleteTarget.kind === "waste"
          ? "ضایعات برگشت خورد"
          : deleteTarget.kind === "production"
            ? "تولید برگشت خورد و مواد به انبار بازگشت"
            : "حذف شد",
      );

      // بدون رفرش صفحه: فقط از state محلی حذف می‌شود تا لود بعدی
      if (deleteTarget.kind === "material") {
        const id = deleteTarget.item.id;
        setMaterials((prev) => prev.filter((m) => m.id !== id));
        if (expandedMaterialId === id) setExpandedMaterialId(null);
      } else if (deleteTarget.kind === "good") {
        setGoods((prev) => prev.filter((g) => g.id !== deleteTarget.item.id));
      } else if (deleteTarget.kind === "lot") {
        const { material, lotId } = deleteTarget;
        setMaterials((prev) =>
          prev.map((m) => {
            if (m.id !== material.id) return m;
            const lot = (m.lots || []).find((l) => l.id === lotId);
            const removedRemaining = Number(lot?.remaining_kg) || 0;
            const nextLots = (m.lots || []).filter((l) => l.id !== lotId);
            return {
              ...m,
              lots: nextLots,
              stock_kg: Math.max(0, (Number(m.stock_kg) || 0) - removedRemaining),
              open_lots_count: nextLots.length,
              next_price_per_kg: nextLots[0]?.price_per_kg ?? null,
            };
          }),
        );
      } else if (deleteTarget.kind === "waste") {
        setWastes((prev) => prev.filter((w) => w.id !== deleteTarget.item.id));
      } else if (deleteTarget.kind === "production") {
        const goodId = deleteTarget.good.id;
        const productionId = deleteTarget.item.id;
        setGoodProductions((prev) => ({
          ...prev,
          [goodId]: (prev[goodId] || []).filter((row) => row.id !== productionId),
        }));
        if (lastProduction?.id === productionId) setLastProduction(null);
        setDeleteTarget(null);
        // مواد و موجودی کالا باید هم‌خوان شوند؛ بدون لودینگ کل صفحه
        await loadAll({ quiet: true });
        return;
      }

      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const openWaste = (target: WasteTarget) => {
    setWasteTarget(target);
    setWasteQty("1");
    setWasteNote("");
  };

  const saveWaste = async () => {
    if (!wasteTarget) return;
    const qty = parseAmount(wasteQty);
    if (qty <= 0) {
      toast.error("مقدار ضایعات را وارد کنید");
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const payload =
        wasteTarget.kind === "raw_material"
          ? {
              kind: "raw_material",
              raw_material_id: wasteTarget.item.id,
              quantity_kg: qty,
              note: wasteNote.trim() || null,
            }
          : {
              kind: "produced_good",
              produced_good_id: wasteTarget.item.id,
              quantity_kg: qty,
              note: wasteNote.trim() || null,
            };
      const res = await FetchWithJwtClient("POST", "/api/inventory-wastes", token, {}, { body: JSON.stringify(payload) });
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "ثبت ضایعات ناموفق بود"));
        return;
      }
      const created = asInventoryWaste(res);
      toast.success(
        created
          ? `ضایعات ثبت شد · هزینه ${formatToman(created.total_cost)} تومان`
          : "ضایعات ثبت شد",
      );
      setWasteTarget(null);
      await loadAll();
      if (tab === "waste") await loadWastes();
    } finally {
      setSaving(false);
    }
  };

  const addRecipeLineAndFocusName = useCallback(() => {
    setRecipeLines((prev) => {
      focusRecipeNameIndexRef.current = prev.length;
      return [...prev, emptyLine()];
    });
  }, []);

  const handleRecipeFieldEnter = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    const target = e.currentTarget as HTMLElement;
    if (target.getAttribute("aria-expanded") === "true") return;
    e.preventDefault();
    e.stopPropagation();
    addRecipeLineAndFocusName();
  };

  useEffect(() => {
    const index = focusRecipeNameIndexRef.current;
    if (index == null) return;
    const timer = window.setTimeout(() => {
      const input = recipeNameInputRefs.current[index];
      if (input) {
        input.focus();
        input.select?.();
      }
      focusRecipeNameIndexRef.current = null;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [recipeLines.length]);

  const openCreateGood = () => {
    setEditingGood(null);
    setGoodName("");
    setGoodUnit("kg");
    setGoodIsFinal(true);
    setRecipeLines([emptyLine()]);
    setLayerOrder([]);
    setLayerCompose("side");
    setSelectedLayerIndex(null);
    setCoverDataUrl(null);
    setCoverRemoved(false);
    setGoodCategoryIds([]);
    setGoodDialogOpen(true);
  };

  const openEditGood = (good: ProducedGood) => {
    setEditingGood(good);
    setGoodName(good.name);
    setGoodUnit(parseRawMaterialUnit(good.unit_type));
    setGoodIsFinal(isFinalProducedGood(good));
    setRecipeLines(recipeLinesFromGood(good));
    setLayerOrder(layerOrderFromGood(good));
    setLayerCompose(layerComposeFromGood(good));
    setSelectedLayerIndex(null);
    setCoverDataUrl(null);
    setCoverRemoved(false);
    setGoodCategoryIds(categoryIdsFromGood(good));
    setGoodDialogOpen(true);
    // برای قفل واحد: اگر بچ‌ها هنوز لود نشده‌اند، بگیر
    if (goodProductions[good.id] === undefined) {
      void loadGoodProductions(good.id);
    }
  };

  const saveGood = async () => {
    const name = goodName.trim();
    if (!name) {
      toast.error("نام کالا را وارد کنید");
      return;
    }
    const usableLines = recipeLines.filter((line) => {
      if (!(line.grams_per_kg > 0)) return false;
      if (isConsumableRecipeLine(line)) return Number(line.consumable_material_id) > 0;
      if (isNestedRecipeLine(line)) return Number(line.ingredient_produced_good_id) > 0;
      return line.raw_material_id !== "" && Number(line.raw_material_id) > 0;
    });
    if (usableLines.some((line) => isConsumableRecipeLine(line) && !Number.isInteger(line.grams_per_kg))) {
      toast.error("تعداد کالای انبار مصرفی باید عدد صحیح باشد");
      return;
    }
    const ingredients = usableLines.map((line) => {
      const qty = Math.round(line.grams_per_kg * 1e6) / 1e6;
      if (isConsumableRecipeLine(line)) {
        return {
          consumable_material_id: Number(line.consumable_material_id),
          grams_per_kg: qty,
          is_removable: false,
          is_addable: false,
        };
      }
      if (isNestedRecipeLine(line)) {
        return {
          ingredient_produced_good_id: Number(line.ingredient_produced_good_id),
          grams_per_kg: qty,
          is_removable: false,
          is_addable: false,
        };
      }
      return {
        raw_material_id: Number(line.raw_material_id),
        grams_per_kg: qty,
        is_removable: line.is_removable === true,
        is_addable: line.is_addable === true,
      };
    });
    if (!ingredients.length) {
      toast.error("حداقل یک ماده، کالای انبار مصرفی یا کالای تولیدی با مقدار وارد کنید");
      return;
    }
    const keys = recipeLines
      .filter((line) => line.grams_per_kg > 0)
      .map((line) => recipeLineKey(line))
      .filter((k) => !k.endsWith(":0") && !k.endsWith(":"));
    if (new Set(keys).size !== keys.length) {
      toast.error("یک ماده، کالای انبار مصرفی یا کالای تولیدی را دو بار در فرمول نگذارید");
      return;
    }
    if (editingGood) {
      const selfInRecipe = ingredients.some(
        (line) => "ingredient_produced_good_id" in line && Number(line.ingredient_produced_good_id) === editingGood.id,
      );
      if (selfInRecipe) {
        toast.error("کالا نمی‌تواند خودش را در فرمول داشته باشد");
        return;
      }
    }
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const recipeMaterialIds = new Set(
        ingredients
          .map((line) => ("raw_material_id" in line ? Number(line.raw_material_id) : 0))
          .filter((id) => id > 0),
      );
      const payload: Record<string, unknown> = {
        name,
        is_final: goodIsFinal,
        ingredients,
        category_ids: goodCategoryIds,
        layer_order: layerOrder
          .filter((row) => recipeMaterialIds.has(row.raw_material_id))
          .map((row) => {
            const scale_x = clampLayerScale(row.scale_x);
            const scale_y = clampLayerScale(row.scale_y);
            return {
              raw_material_id: row.raw_material_id,
              scale_x,
              scale_y,
              scale: scale_x === scale_y ? scale_x : Math.round(((scale_x + scale_y) / 2) * 100) / 100,
              gap: clampLayerGap(row.gap),
            };
          }),
        layer_compose: layerCompose,
        unit_type: goodUnit,
      };
      if (editingGood && isPercentSaleMode(editingGood)) {
        const markup = storedMarkupPercent(editingGood);
        if (markup != null) payload.markup_percent = markup;
      }
      if (editingGood) {
        payload.round_sale_price = isRoundSalePrice(editingGood);
      }
      const body = JSON.stringify(payload);
      const res = editingGood
        ? await FetchWithJwtClient("PUT", `/api/produced-goods/${editingGood.id}`, token, {}, { body })
        : await FetchWithJwtClient("POST", "/api/produced-goods", token, {}, { body });
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "ذخیره کالا ناموفق بود"));
        return;
      }
      const saved = asProducedGood(res);
      const goodId = saved?.id || editingGood?.id;
      if (goodId) {
        await syncCoverImage(goodId, token);
      }
      if (saved) {
        upsertGoodLocal(saved);
        if (isFinalProducedGood(saved)) setGoodsKindTab("final");
        else setGoodsKindTab("semi");
      } else if (editingGood) {
        upsertGoodLocal({
          ...editingGood,
          name,
          is_final: goodIsFinal,
          unit_type: editingGood.unit_type || goodUnit,
        });
      }
      toast.success(editingGood ? "فرمول کالا به‌روز شد" : "کالای تولیدی ثبت شد");
      setGoodDialogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const previewSaleFromPercent = (cost: number, percent: number, round: boolean) => {
    if (cost <= 0) return "";
    return formatAmountInput(String(applySalePriceRounding(salePriceFromProfitPercent(cost, percent), round)));
  };

  const openSalePrice = (good: ProducedGood) => {
    const cost = Number(good.cost_per_kg) || 0;
    const price = Number(good.sale_price) || 0;
    const mode: SalePriceMode = isPercentSaleMode(good) ? "percent" : "manual";
    const round = isRoundSalePrice(good);
    setSaleGood(good);
    setSalePriceMode(mode);
    setRoundSalePrice(round);
    if (mode === "percent") {
      const percent = storedMarkupPercent(good) ?? profitPercentFromSale(cost, price);
      setSalePercent(good.markup_percent != null || percent ? String(percent) : "");
      const preview = previewSaleFromPercent(cost, percent, round);
      setSalePrice(preview || (price ? formatAmountInput(String(Math.round(price))) : ""));
      return;
    }
    setSalePrice(price ? formatAmountInput(String(Math.round(price))) : "");
    const percent = profitPercentFromSale(cost, price);
    setSalePercent(percent ? String(percent) : "");
  };

  const onSalePriceModeChange = (_: unknown, mode: SalePriceMode | null) => {
    if (!mode) return;
    setSalePriceMode(mode);
    const cost = Number(saleGood?.cost_per_kg) || 0;
    if (mode === "percent") {
      const typed = salePercent.trim() === "" ? null : parseAmount(salePercent);
      const percent = typed != null ? typed : profitPercentFromSale(cost, parseAmount(salePrice));
      if (salePercent.trim() !== "" || percent) setSalePercent(String(percent));
      const preview = previewSaleFromPercent(cost, percent, roundSalePrice);
      if (preview) setSalePrice(preview);
      return;
    }
    const price = parseAmount(salePrice);
    setSalePercent(cost > 0 && price > 0 ? String(profitPercentFromSale(cost, price)) : salePercent);
  };

  const onRoundSalePriceChange = (round: boolean) => {
    setRoundSalePrice(round);
    if (salePriceMode !== "percent") return;
    const cost = Number(saleGood?.cost_per_kg) || 0;
    const preview = previewSaleFromPercent(cost, parseAmount(salePercent), round);
    if (preview) setSalePrice(preview);
  };

  const onSalePriceChange = (raw: string) => {
    setSalePriceMode("manual");
    const formatted = formatAmountInput(raw);
    setSalePrice(formatted);
    const cost = Number(saleGood?.cost_per_kg) || 0;
    const price = parseAmount(formatted);
    setSalePercent(cost > 0 && price > 0 ? String(profitPercentFromSale(cost, price)) : "");
  };

  const onSalePercentChange = (raw: string) => {
    setSalePriceMode("percent");
    setSalePercent(raw);
    const cost = Number(saleGood?.cost_per_kg) || 0;
    const preview = previewSaleFromPercent(cost, parseAmount(raw), roundSalePrice);
    if (preview) setSalePrice(preview);
  };

  const saveSalePrice = async () => {
    if (!saleGood) return;
    const token = tokenCode();
    if (!token) return;
    let body: Record<string, unknown>;
    if (salePriceMode === "percent") {
      const percent = parseAmount(salePercent);
      if (salePercent.trim() === "" || percent < 0) {
        toast.error("درصد سود را وارد کنید");
        return;
      }
      body = { markup_percent: percent, round_sale_price: roundSalePrice };
    } else {
      const price = parseAmount(salePrice);
      if (price < 0) {
        toast.error("قیمت فروش نامعتبر است");
        return;
      }
      body = { sale_price: price, markup_percent: null, round_sale_price: roundSalePrice };
    }
    setSaving(true);
    try {
      const res = await FetchWithJwtClient(
        "PUT",
        `/api/produced-goods/${saleGood.id}`,
        token,
        {},
        { body: JSON.stringify(body) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "ذخیره قیمت فروش ناموفق بود"));
        return;
      }
      const updated = asProducedGood(res);
      const saleId = saleGood.id;
      setGoods((prev) =>
        prev.map((g) => {
          if (g.id !== saleId) return g;
          if (updated) {
            return {
              ...g,
              ...updated,
              // موجودی و کمبودهای همین صفحه را نگه دار؛ فقط قیمت/سود عوض شود
              stock_kg: g.stock_kg,
              stock_sufficient: g.stock_sufficient,
              shortages: g.shortages,
              ingredient_costs: updated.ingredient_costs ?? g.ingredient_costs,
            };
          }
          const nextSale =
            salePriceMode === "percent"
              ? parseAmount(salePrice)
              : parseAmount(salePrice);
          const cost = Number(g.cost_per_kg) || 0;
          const sale = Number(nextSale) || 0;
          return {
            ...g,
            sale_price: sale,
            markup_percent: salePriceMode === "percent" ? parseAmount(salePercent) : null,
            round_sale_price: roundSalePrice,
            profit_per_kg: sale - cost,
            profit_percent: cost > 0 ? ((sale - cost) / cost) * 100 : g.profit_percent,
          };
        }),
      );
      toast.success(salePriceMode === "percent" ? "درصد سود ذخیره شد" : "قیمت فروش به‌روز شد");
      setSaleGood(null);
    } finally {
      setSaving(false);
    }
  };

  const saveProduction = async () => {
    if (!produceGood) return;
    const kg = parseAmount(produceKg);
    if (kg <= 0) {
      toast.error(
        isPieceMaterial(produceGood)
          ? "تعداد تولید را وارد کنید"
          : `مقدار تولید را به ${materialUnitLabel(produceGood)} وارد کنید`,
      );
      return;
    }
    if (isPieceMaterial(produceGood) && !Number.isInteger(kg)) {
      toast.error("تعداد تولید باید عدد صحیح باشد");
      return;
    }
    if (producePreview && producePreview.stock_sufficient === false) {
      toast.error("موجودی کافی نیست؛ تولید ثبت نمی‌شود");
      return;
    }
    const token = tokenCode();
    if (!token) return;
    setSaving(true);
    try {
      const res = await FetchWithJwtClient(
        "POST",
        `/api/produced-goods/${produceGood.id}/produce`,
        token,
        {},
        { body: JSON.stringify({ quantity_kg: kg }) },
      );
      if (res?.hasError) {
        toast.error(getApiErrorMessage(res, "تولید ثبت نشد"));
        return;
      }
      const record = asProductionRecord(res);
      setLastProduction(record);
      toast.success(
        record
          ? `تولید ثبت شد. قیمت واقعی هر ${materialUnitLabel(record)} ${formatToman(record.cost_per_kg)} تومان`
          : "تولید ثبت شد",
      );
      const producedId = produceGood.id;
      applyProductionLocally(producedId, kg, record);
      setGoodProductions((prev) => {
        if (!(producedId in prev)) return prev;
        const next = { ...prev };
        delete next[producedId];
        return next;
      });
      setProduceGood(null);
      if (expandedGoodId === producedId) void loadGoodProductions(producedId);
    } finally {
      setSaving(false);
    }
  };

  const saleRawPrice = parseAmount(salePrice);
  const saleFinalPrice = applySalePriceRounding(saleRawPrice, roundSalePrice);
  const saleCost = Number(saleGood?.cost_per_kg) || 0;

  const productionCanReverse = (row: ProductionRecord) => {
    if (typeof row.can_reverse === "boolean") return row.can_reverse;
    const qty = Number(row.quantity_kg) || 0;
    const remaining = row.remaining_kg != null ? Number(row.remaining_kg) : qty;
    return Math.round(remaining * 1000) === Math.round(qty * 1000);
  };

  const renderGoodProductionsPanel = (good: ProducedGood, colSpan: number) => {
    if (expandedGoodId !== good.id) return null;
    const rows = goodProductions[good.id] || [];
    const loadingRows = productionsLoadingId === good.id;
    return (
      <StyledTableRow>
        <StyledTableCell align="center" colSpan={colSpan} sx={{ whiteSpace: "normal", py: 1 }}>
          {loadingRows ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 1 }}>
              <CircularProgress size={18} sx={{ color: "var(--admin-accent)" }} />
            </Box>
          ) : rows.length === 0 ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
              هنوز بچ تولیدی ثبت نشده.
            </Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <StyledTableCell align="center">بچ</StyledTableCell>
                  <StyledTableCell align="center">مقدار</StyledTableCell>
                  <StyledTableCell align="center">باقی‌مانده</StyledTableCell>
                  <StyledTableCell align="center">هزینه واحد</StyledTableCell>
                  <StyledTableCell align="center">تاریخ</StyledTableCell>
                  <StyledTableCell align="center">عملیات</StyledTableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => {
                  const canReverse = productionCanReverse(row);
                  const remaining =
                    row.remaining_kg != null ? Number(row.remaining_kg) : Number(row.quantity_kg) || 0;
                  return (
                    <StyledTableRow key={row.id}>
                      <StyledTableCell align="center">#{row.id}</StyledTableCell>
                      <StyledTableCell align="center">
                        {formatKg(row.quantity_kg)} {materialUnitLabel(good)}
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        {formatKg(remaining)} {materialUnitLabel(good)}
                      </StyledTableCell>
                      <StyledTableCell align="center">{formatToman(row.cost_per_kg)}</StyledTableCell>
                      <StyledTableCell align="center">
                        {row.created_at
                          ? new Intl.DateTimeFormat("fa-IR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            }).format(new Date(row.created_at))
                          : "—"}
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        <Tooltip
                          title={
                            canReverse
                              ? "برگشت تولید — مواد به انبار برمی‌گردند"
                              : "بخشی فروخته/ضایع/مصرف شده؛ قابل برگشت نیست"
                          }
                        >
                          <span>
                            <IconButton
                              size="small"
                              disabled={!canReverse || saving}
                              onClick={() => setDeleteTarget({ kind: "production", good, item: row })}
                              sx={{ ...actionBtnSx, color: canReverse ? "#ef6c00" : "var(--admin-text-muted)" }}
                            >
                              <UndoIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </StyledTableCell>
                    </StyledTableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </StyledTableCell>
      </StyledTableRow>
    );
  };

  return (
    <Box sx={{ ...adminPageSx, px: { xs: 2, md: 3 }, pt: { xs: 1.5, md: 3 }, pb: { xs: 12, md: 5 } }}>
      <ToastContainer position="top-center" rtl />

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 1, flexWrap: "wrap", mb: 1.25 }}>
        {tab === "goods" && canGoods && filteredGoods.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              printProductionInventory({
                title: "کالای تولیدی",
                rows: filteredGoods.map((good) => {
                  const cost = Number(good.cost_per_kg) || 0;
                  const sale = Number(good.sale_price) || 0;
                  const profit = good.profit_per_kg != null ? Number(good.profit_per_kg) : sale - cost;
                  const percentMode = isPercentSaleMode(good);
                  const percent = percentMode
                    ? storedMarkupPercent(good) ?? profitPercentFromSale(cost, sale)
                    : good.profit_percent != null
                      ? Number(good.profit_percent)
                      : profitPercentFromSale(cost, sale);
                  return {
                    name: good.name || "—",
                    stock: `${formatKg(good.stock_kg || 0)} ${materialUnitLabel(good)}`,
                    cost: formatToman(cost),
                    sale: sale > 0 ? formatToman(sale) : "—",
                    profit: sale > 0 || cost > 0 ? formatToman(profit) : "—",
                    percent:
                      percentMode || percent
                        ? `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(percent || 0)}٪`
                        : "—",
                  };
                }),
              });
            }}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            پرینت
          </Button>
        ) : null}
        {tab === "waste" && wastes.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              printAdminReport({
                title: "گزارش ضایعات",
                subtitle: wasteSummary
                  ? `${formatKg(wasteSummary.count)} سند · جمع هزینه ${formatToman(wasteSummary.total_cost)} تومان`
                  : "مبالغ به تومان",
                columns: ["تاریخ", "نوع", "قلم", "مقدار", "هزینه", "منبع"],
                rows: wastes.map((row) => [
                  (row.wasted_at || row.created_at || "—").replace("T", " ").slice(0, 16),
                  row.kind === "produced_good" ? "تولیدی" : "ماده",
                  row.item_name || "—",
                  `${formatKg(row.quantity_kg)} ${materialUnitLabel(row)}`,
                  formatToman(row.total_cost),
                  (row.consumptions || [])
                    .map((c) => c.source_label || "")
                    .filter(Boolean)
                    .join(" · ") || "—",
                ]),
                landscape: true,
              });
            }}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            پرینت
          </Button>
        ) : null}
        {tab === "post_sale" && salesCoverRows.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              printAdminReport({
                title: "تولید پس از فروش",
                columns: ["نام", "فروش بازه", "موجودی فعلی", "بدون پوشش"],
                rows: salesCoverRows.filter(salesCoverNeedsProduce).map((row) => {
                  const unit = materialUnitLabel({ unit_type: row.unit_type });
                  return [
                    row.name,
                    `${formatKg(row.sold_qty)} ${unit}`,
                    `${formatKg(row.stock_kg)} ${unit}`,
                    `${formatKg(row.uncovered_qty)} ${unit}`,
                  ];
                }),
              });
            }}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            پرینت
          </Button>
        ) : null}
        {tab === "stock" && canGoods && goodsKindRows.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              const kindLabel = goodsKindTab === "final" ? "آماده" : "نیمه‌آماده";
              printProductionInventory({
                title: `موجودی کالای تولیدی (${kindLabel})`,
                rows: goodsKindRows.map((good) => {
                  const cost = Number(good.cost_per_kg) || 0;
                  const sale = Number(good.sale_price) || 0;
                  const profit = good.profit_per_kg != null ? Number(good.profit_per_kg) : sale - cost;
                  const percentMode = isPercentSaleMode(good);
                  const percent = percentMode
                    ? storedMarkupPercent(good) ?? profitPercentFromSale(cost, sale)
                    : good.profit_percent != null
                      ? Number(good.profit_percent)
                      : profitPercentFromSale(cost, sale);
                  return {
                    name: good.name || "—",
                    stock: `${formatKg(good.stock_kg || 0)} ${materialUnitLabel(good)}`,
                    cost: formatToman(cost),
                    sale: sale > 0 ? formatToman(sale) : "—",
                    profit: sale > 0 || cost > 0 ? formatToman(profit) : "—",
                    percent:
                      percentMode || percent
                        ? `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(percent || 0)}٪`
                        : "—",
                  };
                }),
              });
            }}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            پرینت
          </Button>
        ) : null}
        {tab === "materials" && canMaterials && filteredMaterials.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              printProductionInventory({
                title: "انبار مواد اولیه",
                subtitle: "قیمت تمام‌شده = قیمت لات بعدی · مبالغ به تومان",
                rows: filteredMaterials.map((material) => {
                  const cost = Number(material.next_price_per_kg) || 0;
                  const sale = Number(material.sale_price) || 0;
                  const profit = sale > 0 && cost > 0 ? sale - cost : 0;
                  const percent = profitPercentFromSale(cost, sale);
                  return {
                    name: material.name || "—",
                    stock: `${formatKg(material.stock_kg || 0)} ${materialUnitLabel(material)}`,
                    cost: cost > 0 ? formatToman(cost) : "—",
                    sale: sale > 0 ? formatToman(sale) : "—",
                    profit: sale > 0 && cost > 0 ? formatToman(profit) : "—",
                    percent:
                      sale > 0 && cost > 0
                        ? `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(percent || 0)}٪`
                        : "—",
                  };
                }),
              });
            }}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-text)",
              borderColor: "var(--admin-border)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            پرینت
          </Button>
        ) : null}
        {tab === "materials" && canMaterials && materials.length > 0 ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<ReceiptLongIcon sx={{ fontSize: 16 }} />}
            onClick={() => setBulkInvoiceOpen(true)}
            sx={{
              ...adminButtonStartIconSx,
              color: "var(--admin-accent)",
              borderColor: "var(--admin-accent)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
            }}
          >
            فاکتور جمعی
          </Button>
        ) : null}
        {tab !== "stock" && tab !== "waste" && tab !== "post_sale" && (
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 16 }} />}
            onClick={tab === "materials" ? openCreateMaterial : openCreateGood}
            sx={{
              ...adminButtonStartIconSx,
              backgroundColor: "var(--admin-accent)",
              color: "var(--admin-on-accent)",
              fontSize: 12,
              minHeight: 28,
              py: 0.25,
              "&:hover": { backgroundColor: "var(--admin-accent-hover)" },
            }}
          >
            {tab === "materials" ? "ماده اولیه" : "کالای تولیدی"}
          </Button>
        )}
      </Box>

      <Tabs
        value={tab}
        onChange={(_, value: TabKey) => setTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{
          mb: 1.25,
          minHeight: 36,
          "& .MuiTab-root": { color: "var(--admin-text-muted)", fontWeight: 600, fontSize: 13, minHeight: 36, py: 0 },
          "& .Mui-selected": { color: "var(--admin-accent) !important" },
          "& .MuiTabs-indicator": { backgroundColor: "var(--admin-accent)" },
        }}
      >
        {canGoods ? <Tab value="stock" icon={<WarehouseIcon />} iconPosition="start" label="موجودی" /> : null}
        {canMaterials ? <Tab value="materials" icon={<Inventory2Icon />} iconPosition="start" label="انبار مواد اولیه" /> : null}
        {canGoods ? <Tab value="goods" icon={<KitchenIcon />} iconPosition="start" label="کالای تولیدی" /> : null}
        {canGoods ? (
          <Tab value="post_sale" icon={<EventNoteIcon />} iconPosition="start" label="تولید پس از فروش" />
        ) : null}
        {canMaterials || canGoods ? (
          <Tab value="waste" icon={<AssessmentIcon />} iconPosition="start" label="ضایعات" />
        ) : null}
      </Tabs>

      {tab !== "post_sale" ? (
        <TextField
          fullWidth
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={searchPlaceholder}
          sx={{ ...fieldSx, mb: 1.25 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: "var(--admin-text-muted)" }} />
              </InputAdornment>
            ),
          }}
        />
      ) : null}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : tab === "stock" ? (
        goods.length === 0 ? (
          <EmptyHint title="موجودی کالای تولیدی خالی است" text="بعد از تعریف کالا و ثبت تولید، موجودی و قیمت فروش اینجا دیده می‌شود." />
        ) : filteredGoods.length === 0 ? (
          <EmptyHint title="نتیجه‌ای پیدا نشد" text="نام دیگری جستجو کنید." />
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            <Tabs
              value={goodsKindTab}
              onChange={(_, v) => setGoodsKindTab(v as "final" | "semi")}
              variant="fullWidth"
              sx={goodsKindTabsSx}
            >
              <Tab
                value="final"
                label={`آماده (${new Intl.NumberFormat("fa-IR").format(filteredFinalGoods.length)})`}
              />
              <Tab
                value="semi"
                label={`نیمه‌آماده (${new Intl.NumberFormat("fa-IR").format(filteredSemiGoods.length)})`}
              />
            </Tabs>
            {goodsKindRows.length === 0 ? (
              <EmptyHint
                title={goodsKindTab === "final" ? "کالای آماده‌ای نیست" : "کالای نیمه‌آماده‌ای نیست"}
                text={
                  goodsKindTab === "final"
                    ? "کالاهای نهایی (آماده فروش) اینجا دیده می‌شوند."
                    : "کالاهای نیمه‌آماده اینجا دیده می‌شوند."
                }
              />
            ) : (
                  <TableContainer component={Paper} sx={tableWrapSx}>
                    <Table size="small" aria-label={goodsKindTab === "final" ? "موجودی کالای آماده" : "موجودی کالای نیمه‌آماده"}>
                      <TableHead>
                        <TableRow>
                          <StyledTableCell align="center">ردیف</StyledTableCell>
                          <StyledTableCell align="center">کالا</StyledTableCell>
                          <StyledTableCell align="center">موجودی</StyledTableCell>
                          <StyledTableCell align="center">قیمت تمام‌شده</StyledTableCell>
                          <StyledTableCell align="center">قیمت فروش</StyledTableCell>
                          <StyledTableCell align="center">سود</StyledTableCell>
                          <StyledTableCell align="center">درصد سود</StyledTableCell>
                          <StyledTableCell align="center">عملیات</StyledTableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {goodsKindRows.map((good, index) => {
                          const cost = Number(good.cost_per_kg) || 0;
                          const sale = Number(good.sale_price) || 0;
                          const profit = good.profit_per_kg != null ? Number(good.profit_per_kg) : sale - cost;
                          const percentMode = isPercentSaleMode(good);
                          const percent = percentMode
                            ? storedMarkupPercent(good) ?? profitPercentFromSale(cost, sale)
                            : good.profit_percent != null
                              ? Number(good.profit_percent)
                              : profitPercentFromSale(cost, sale);
                          const productionsOpen = expandedGoodId === good.id;
                          return (
                            <Fragment key={good.id}>
                              <StyledTableRow>
                                <StyledTableCell align="center">{index + 1}</StyledTableCell>
                                <StyledTableCell align="center">
                                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
                                    {(() => {
                                      const src = goodDisplayImageSrc(good, materials);
                                      return src ? (
                                        <Box
                                          component="img"
                                          src={src}
                                          alt=""
                                          sx={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: "10px",
                                            objectFit: "cover",
                                            border: "1px solid var(--admin-border)",
                                            flexShrink: 0,
                                          }}
                                        />
                                      ) : null;
                                    })()}
                                    <Typography sx={{ fontWeight: 600 }}>{good.name}</Typography>
                                  </Box>
                                </StyledTableCell>
                                <StyledTableCell align="center">
                                  {formatKg(good.stock_kg || 0)} {materialUnitLabel(good)}
                                </StyledTableCell>
                                <StyledTableCell align="center">{formatToman(cost)}</StyledTableCell>
                                <StyledTableCell align="center" sx={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                                  {formatToman(sale)}
                                </StyledTableCell>
                                <StyledTableCell
                                  align="center"
                                  sx={{ color: profit >= 0 ? "var(--admin-accent)" : "#ef5350", fontWeight: 700 }}
                                >
                                  {formatToman(profit)}
                                </StyledTableCell>
                                <StyledTableCell align="center">
                                  {percentMode || percent
                                    ? `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(percent || 0)}٪`
                                    : "—"}
                                </StyledTableCell>
                                <StyledTableCell align="center">
                                  <Box sx={{ display: "flex", gap: 0.25, justifyContent: "center" }}>
                                    <Tooltip title="قیمت فروش">
                                      <IconButton
                                        size="small"
                                        onClick={() => openSalePrice(good)}
                                        sx={{ ...actionBtnSx, color: "var(--admin-warning-strong)" }}
                                      >
                                        <LocalOfferIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip
                                      title={
                                        good.stock_sufficient === false
                                          ? `کمبود مواد — ${shortageNamesLabel(good)} (باز کردن پیش‌نمایش)`
                                          : "ثبت تولید"
                                      }
                                    >
                                      <IconButton
                                        size="small"
                                        onClick={() => {
                                          setProduceGood(good);
                                          setProduceKg("1");
                                          setProducePreview(null);
                                        }}
                                        sx={{
                                          ...actionBtnSx,
                                          color: good.stock_sufficient === false ? "#ef5350" : "var(--admin-accent)",
                                        }}
                                      >
                                        <PrecisionManufacturingIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="ثبت ضایعات">
                                      <IconButton
                                        size="small"
                                        onClick={() => openWaste({ kind: "produced_good", item: good })}
                                        disabled={!((good.stock_kg || 0) > 0)}
                                        sx={{ ...actionBtnSx, color: "#ef6c00" }}
                                      >
                                        <DeleteSweepIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="ویرایش فرمول">
                                      <IconButton
                                        size="small"
                                        onClick={() => openEditGood(good)}
                                        sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                                      >
                                        <EditIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="حذف">
                                      <IconButton
                                        size="small"
                                        onClick={() => setDeleteTarget({ kind: "good", item: good })}
                                        sx={{ ...actionBtnSx, color: "var(--admin-error)" }}
                                      >
                                        <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="بچ‌های تولید / برگشت">
                                      <IconButton
                                        size="small"
                                        onClick={() => toggleGoodProductions(good.id)}
                                        sx={{
                                          ...actionBtnSx,
                                          color: "var(--admin-text-muted)",
                                          transform: productionsOpen ? "rotate(180deg)" : "none",
                                        }}
                                      >
                                        <ExpandMoreIcon sx={{ fontSize: 18 }} />
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                </StyledTableCell>
                              </StyledTableRow>
                              {renderGoodProductionsPanel(good, 8)}
                            </Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
            )}
          </Box>
        )
      ) : tab === "materials" ? (
        materials.length === 0 ? (
          <EmptyHint title="هنوز ماده اولیه‌ای نیست" text="اول نام ماده را بسازید (کیلویی، لیتری یا تعدادی)، بعد خرید انبار را با مقدار و قیمت هر واحد اضافه کنید." />
        ) : filteredMaterials.length === 0 ? (
          <EmptyHint title="نتیجه‌ای پیدا نشد" text="نام دیگری جستجو کنید." />
        ) : (
          <TableContainer component={Paper} sx={tableWrapSx}>
            <Table size="small" aria-label="انبار مواد اولیه">
              <TableHead>
                <TableRow>
                  <StyledTableCell align="center">ردیف</StyledTableCell>
                  <StyledTableCell align="center">نام</StyledTableCell>
                  <StyledTableCell align="center">موجودی</StyledTableCell>
                  <StyledTableCell align="center">قیمت لات بعدی</StyledTableCell>
                  <StyledTableCell align="center">عملیات</StyledTableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredMaterials.map((material, index) => {
                  const lots = material.lots || [];
                  const open = expandedMaterialId === material.id;
                  return (
                    <Fragment key={material.id}>
                      <StyledTableRow>
                        <StyledTableCell align="center">{index + 1}</StyledTableCell>
                        <StyledTableCell align="center">
                          <Typography sx={{ fontWeight: 600 }}>{material.name}</Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {formatKg(material.stock_kg || 0)}{" "}
                          <Typography component="span" sx={{ color: "var(--admin-text-muted)", fontSize: 11 }}>
                            {materialUnitLabel(material)}
                          </Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {material.next_price_per_kg != null ? formatToman(material.next_price_per_kg) : "—"}
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Box sx={{ display: "flex", gap: 0.25, justifyContent: "center" }}>
                            <Tooltip title="خرید جدید">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setLotDialogMaterial(material);
                                  setLotQty("");
                                  setLotPrice("");
                                  setInvoiceLink({
                                    ...emptyInvoiceLinkState(),
                                    invoiceTitle: purchaseInvoiceTitle(material.name),
                                  });
                                }}
                                sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                              >
                                <AddIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="ثبت ضایعات">
                              <IconButton
                                size="small"
                                onClick={() => openWaste({ kind: "raw_material", item: material })}
                                disabled={!((material.stock_kg || 0) > 0)}
                                sx={{ ...actionBtnSx, color: "#ef6c00" }}
                              >
                                <DeleteSweepIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="کجا استفاده شده">
                              <IconButton
                                size="small"
                                onClick={() => openMaterialUsage(material)}
                                sx={{ ...actionBtnSx, color: "#5c6bc0" }}
                              >
                                <VisibilityIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="ویرایش">
                              <IconButton size="small" onClick={() => openEditMaterial(material)} sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}>
                                <EditIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="حذف">
                              <IconButton size="small" onClick={() => setDeleteTarget({ kind: "material", item: material })} sx={{ ...actionBtnSx, color: "#ef5350" }}>
                                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="لات‌ها">
                              <IconButton
                                size="small"
                                onClick={() => setExpandedMaterialId(open ? null : material.id)}
                                sx={{
                                  ...actionBtnSx,
                                  color: "var(--admin-text-muted)",
                                  transform: open ? "rotate(180deg)" : "none",
                                }}
                              >
                                <ExpandMoreIcon sx={{ fontSize: 18 }} />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </StyledTableCell>
                      </StyledTableRow>
                      {open ? (
                        <StyledTableRow>
                          <StyledTableCell align="center" colSpan={5} sx={{ whiteSpace: "normal", py: 1 }}>
                            {lots.length === 0 ? (
                              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>هنوز خریدی ثبت نشده.</Typography>
                            ) : (
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <StyledTableCell align="center">ردیف</StyledTableCell>
                                    <StyledTableCell align="center">باقیمانده</StyledTableCell>
                                    <StyledTableCell align="center">مقدار خرید</StyledTableCell>
                                    <StyledTableCell align="center">{materialPriceLabel(material)}</StyledTableCell>
                                    <StyledTableCell align="center">فاکتور</StyledTableCell>
                                    <StyledTableCell align="center">عملیات</StyledTableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {lots.map((lot, lotIndex) => (
                                    <StyledTableRow key={lot.id}>
                                      <StyledTableCell align="center">{lotIndex + 1}</StyledTableCell>
                                      <StyledTableCell align="center">{formatKg(lot.remaining_kg)}</StyledTableCell>
                                      <StyledTableCell align="center">{formatKg(lot.quantity_kg)}</StyledTableCell>
                                      <StyledTableCell align="center">{formatToman(lot.price_per_kg)}</StyledTableCell>
                                      <StyledTableCell align="center">
                                        {(() => {
                                          const shopNo = invoiceShopNumber(
                                            lot.invoice ?? (lot.invoice_id ? { id: lot.invoice_id } : null)
                                          );
                                          if (!shopNo) return "—";
                                          const label =
                                            lot.invoice_link === "item" ? `#${shopNo} · ردیف` : `#${shopNo}`;
                                          if (!lot.invoice_id) return label;
                                          return (
                                            <Typography
                                              component={NextLink}
                                              href={buildDocumentLink("invoice", lot.invoice_id, "/admin/production")}
                                              sx={{
                                                color: "var(--admin-accent)",
                                                fontWeight: 700,
                                                textDecoration: "none",
                                                fontSize: 12,
                                                "&:hover": { textDecoration: "underline" },
                                              }}
                                            >
                                              {label}
                                            </Typography>
                                          );
                                        })()}
                                      </StyledTableCell>
                                      <StyledTableCell align="center">
                                        <Box sx={{ display: "flex", gap: 0.25, justifyContent: "center" }}>
                                          <Tooltip title="ویرایش قیمت">
                                            <IconButton
                                              size="small"
                                              onClick={() => {
                                                setEditLotTarget({ material, lot });
                                                setEditLotPrice(formatAmountInput(String(Math.round(Number(lot.price_per_kg) || 0))));
                                              }}
                                              sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                                            >
                                              <EditIcon sx={{ fontSize: 18 }} />
                                            </IconButton>
                                          </Tooltip>
                                          <Tooltip title="حذف لات">
                                            <IconButton
                                              size="small"
                                              onClick={() => setDeleteTarget({ kind: "lot", material, lotId: lot.id })}
                                              sx={{ ...actionBtnSx, color: "#ef5350" }}
                                            >
                                              <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                            </IconButton>
                                          </Tooltip>
                                        </Box>
                                      </StyledTableCell>
                                    </StyledTableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </StyledTableCell>
                        </StyledTableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )
      ) : tab === "waste" ? (
        <Box sx={{ display: "grid", gap: 1.25 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "160px 1fr 1fr auto" },
              gap: 1,
              alignItems: "center",
            }}
          >
            <TextField
              select
              size="small"
              label="نوع"
              value={wasteKindFilter}
              onChange={(e) => setWasteKindFilter(e.target.value as "all" | InventoryWasteKind)}
              sx={fieldSx}
            >
              <MenuItem value="all">همه</MenuItem>
              <MenuItem value="raw_material">مواد اولیه</MenuItem>
              <MenuItem value="produced_good">کالای تولیدی</MenuItem>
            </TextField>
            <TextField
              size="small"
              type="date"
              label="از تاریخ"
              value={wasteFromDate}
              onChange={(e) => setWasteFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={fieldSx}
            />
            <TextField
              size="small"
              type="date"
              label="تا تاریخ"
              value={wasteToDate}
              onChange={(e) => setWasteToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={fieldSx}
            />
            <Button
              size="small"
              variant="outlined"
              onClick={() => void loadWastes()}
              sx={{ ...adminButtonStartIconSx, borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
            >
              اعمال فیلتر
            </Button>
          </Box>

          {wasteSummary && (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 1 }}>
              {[
                { label: "تعداد سند", value: formatKg(wasteSummary.count) },
                { label: "جمع هزینه", value: `${formatToman(wasteSummary.total_cost)} ت` },
                { label: "مواد اولیه", value: `${formatToman(wasteSummary.raw_material_cost)} ت` },
                { label: "کالای تولیدی", value: `${formatToman(wasteSummary.produced_good_cost)} ت` },
              ].map((stat) => (
                <Box
                  key={stat.label}
                  sx={{
                    p: 1.25,
                    borderRadius: "12px",
                    border: "1px solid var(--admin-border)",
                    bgcolor: "var(--admin-surface)",
                  }}
                >
                  <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{stat.label}</Typography>
                  <Typography sx={{ fontSize: 15, fontWeight: 800, color: "var(--admin-text)" }}>{stat.value}</Typography>
                </Box>
              ))}
            </Box>
          )}

          {wasteLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : wastes.length === 0 ? (
            <EmptyHint
              title="ضایعاتی ثبت نشده"
              text="از لیست مواد اولیه یا کالای تولیدی، آیکون ضایعات را بزنید. موجودی با FIFO از لات یا بچ تولید کم می‌شود."
            />
          ) : (
            <TableContainer component={Paper} sx={tableWrapSx}>
              <Table size="small" aria-label="گزارش ضایعات">
                <TableHead>
                  <TableRow>
                    <StyledTableCell align="center">تاریخ</StyledTableCell>
                    <StyledTableCell align="center">نوع</StyledTableCell>
                    <StyledTableCell align="center">قلم</StyledTableCell>
                    <StyledTableCell align="center">مقدار</StyledTableCell>
                    <StyledTableCell align="center">هزینه</StyledTableCell>
                    <StyledTableCell align="center">منبع</StyledTableCell>
                    <StyledTableCell align="center">عملیات</StyledTableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {wastes.map((row) => (
                    <StyledTableRow key={row.id}>
                      <StyledTableCell align="center" sx={{ fontSize: 12, whiteSpace: "nowrap" }}>
                        {(row.wasted_at || row.created_at || "—").replace("T", " ").slice(0, 16)}
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        <Chip
                          size="small"
                          label={row.kind === "produced_good" ? "تولیدی" : "ماده"}
                          sx={{ fontSize: 11 }}
                        />
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{row.item_name || "—"}</Typography>
                        {row.note ? (
                          <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>{row.note}</Typography>
                        ) : null}
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        {formatKg(row.quantity_kg)} {materialUnitLabel(row)}
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ fontWeight: 700, color: "#ef6c00" }}>
                        {formatToman(row.total_cost)}
                      </StyledTableCell>
                      <StyledTableCell align="center" sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>
                        {(row.consumptions || [])
                          .map((c) => c.source_label || "")
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </StyledTableCell>
                      <StyledTableCell align="center">
                        <Tooltip title="برگشت ضایعات">
                          <IconButton
                            size="small"
                            onClick={() => setDeleteTarget({ kind: "waste", item: row })}
                            sx={{ ...actionBtnSx, color: "var(--admin-error)" }}
                          >
                            <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </StyledTableCell>
                    </StyledTableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      ) : tab === "post_sale" ? (
        <Box sx={{ display: "grid", gap: 1.25 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "minmax(180px, 1.1fr) minmax(160px, 1fr) auto",
              },
              gap: 1,
              alignItems: "center",
            }}
          >
            <Box sx={chequeDatePickerBoxSx}>
              <DatePicker
                range
                value={salesCoverRange}
                onChange={(dates: DateObject | DateObject[] | null) => {
                  if (Array.isArray(dates)) setSalesCoverRange(dates);
                  else if (!dates) setSalesCoverRange([]);
                }}
                calendar={persian}
                locale={persian_fa}
                calendarPosition="bottom-center"
                zIndex={CHEQUE_DATE_PICKER_Z}
                portal
                placeholder="از تاریخ — تا تاریخ"
                className="rmdp-mobile"
                containerStyle={{ width: "100%" }}
                style={{ width: "100%", height: 36, borderRadius: 8 }}
              />
            </Box>
            <TextField
              size="small"
              value={salesCoverSearch}
              onChange={(e) => setSalesCoverSearch(e.target.value)}
              placeholder="جستجوی کالا"
              sx={fieldSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "var(--admin-text-muted)" }} />
                  </InputAdornment>
                ),
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void loadSalesCover();
              }}
            />
            <Button
              size="small"
              variant="outlined"
              onClick={() => void loadSalesCover()}
              disabled={salesCoverLoading}
              sx={{ ...adminButtonStartIconSx, borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
            >
              اعمال فیلتر
            </Button>
          </Box>

          {salesCoverLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : salesCoverRows.length === 0 ? (
            <EmptyHint
              title="کالایی برای تولید نیست"
              text="فقط کالاهایی می‌آیند که در این بازه فروش بدون پوشش دارند و هنوز باید تولید شوند."
            />
          ) : (
            <TableContainer component={Paper} sx={tableWrapSx}>
              <Table size="small" aria-label="تولید پس از فروش">
                <TableHead>
                  <TableRow>
                    <StyledTableCell align="center">نام</StyledTableCell>
                    <StyledTableCell align="center">فروش بازه</StyledTableCell>
                    <StyledTableCell align="center">موجودی فعلی</StyledTableCell>
                    <StyledTableCell align="center">بدون پوشش</StyledTableCell>
                    <StyledTableCell align="center">مقدار تولید</StyledTableCell>
                    <StyledTableCell align="center">عملیات</StyledTableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {salesCoverRows.filter(salesCoverNeedsProduce).map((row) => {
                    const unit = materialUnitLabel({ unit_type: row.unit_type });
                    const producing = salesCoverProducingId === row.produced_good_id;
                    const needsProduce = salesCoverNeedsProduce(row);
                    const produceBlocked = !needsProduce || row.stock_sufficient === false;
                    return (
                      <StyledTableRow key={row.produced_good_id}>
                        <StyledTableCell align="center">
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.35 }}>
                            <Typography sx={{ fontWeight: 700 }}>{row.name}</Typography>
                            {needsProduce && row.stock_sufficient === false ? (
                              <Tooltip title={salesCoverShortageTooltip(row)}>
                                <span>
                                  <IconButton
                                    size="small"
                                    disabled={producing || salesCoverProducingId != null}
                                    onClick={() => void produceSalesCoverShortages(row)}
                                    aria-label={salesCoverShortageTooltip(row)}
                                    sx={{ color: "#ef5350", p: 0.25 }}
                                  >
                                    {producing ? (
                                      <CircularProgress size={16} sx={{ color: "#ef5350" }} />
                                    ) : (
                                      <WarningAmberIcon sx={{ fontSize: 20 }} />
                                    )}
                                  </IconButton>
                                </span>
                              </Tooltip>
                            ) : null}
                          </Box>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {formatKg(row.sold_qty)} {unit}
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {formatKg(row.stock_kg)} {unit}
                        </StyledTableCell>
                        <StyledTableCell
                          align="center"
                          sx={{
                            color: row.uncovered_qty > 0 ? "#ef6c00" : "var(--admin-text)",
                            fontWeight: row.uncovered_qty > 0 ? 700 : 400,
                          }}
                        >
                          {formatKg(row.uncovered_qty)} {unit}
                        </StyledTableCell>
                        <StyledTableCell align="center" sx={{ minWidth: 120 }}>
                          <TextField
                            size="small"
                            value={salesCoverQty[row.produced_good_id] ?? ""}
                            onChange={(e) =>
                              setSalesCoverQty((prev) => ({
                                ...prev,
                                [row.produced_good_id]: e.target.value,
                              }))
                            }
                            onBlur={(e) => {
                              const qty = parseAmount(e.target.value);
                              if (qty > 0) void refreshSalesCoverRow(row.produced_good_id, qty);
                            }}
                            disabled={!needsProduce}
                            sx={{ ...fieldSx, maxWidth: 110 }}
                            inputProps={{ inputMode: "decimal" }}
                          />
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Tooltip
                            title={
                              !needsProduce
                                ? "فروش این کالا پوشش داده شده"
                                : row.stock_sufficient === false
                                  ? salesCoverShortageTooltip(row)
                                  : "ثبت تولید"
                            }
                          >
                            <span>
                              <Button
                                size="small"
                                variant="contained"
                                disabled={
                                  producing ||
                                  salesCoverProducingId != null ||
                                  produceBlocked
                                }
                                onClick={() => void produceSalesCoverRow(row)}
                                startIcon={
                                  producing ? <CircularProgress size={14} color="inherit" /> : <PrecisionManufacturingIcon />
                                }
                                sx={{
                                  ...adminButtonStartIconSx,
                                  background: produceBlocked ? "var(--admin-text-muted)" : "var(--admin-accent)",
                                  "&:hover": {
                                    background: produceBlocked
                                      ? "var(--admin-text-muted)"
                                      : "var(--admin-accent-hover)",
                                  },
                                  fontWeight: 700,
                                }}
                              >
                                ثبت تولید
                              </Button>
                            </span>
                          </Tooltip>
                        </StyledTableCell>
                      </StyledTableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      ) : goods.length === 0 ? (
        <EmptyHint title="هنوز کالای تولیدی نیست" text="فرمول هر واحد کالا را با مواد اولیه یا کالای تولیدی دیگر (نیمه‌ساخته) بنویسید. هزینه از لات‌ها و موجودی تولید حساب می‌شود." />
      ) : filteredGoods.length === 0 ? (
        <EmptyHint title="نتیجه‌ای پیدا نشد" text="نام دیگری جستجو کنید." />
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Tabs
            value={goodsKindTab}
            onChange={(_, v) => setGoodsKindTab(v as "final" | "semi")}
            variant="fullWidth"
            sx={goodsKindTabsSx}
          >
            <Tab
              value="final"
              label={`آماده (${new Intl.NumberFormat("fa-IR").format(filteredFinalGoods.length)})`}
            />
            <Tab
              value="semi"
              label={`نیمه‌آماده (${new Intl.NumberFormat("fa-IR").format(filteredSemiGoods.length)})`}
            />
          </Tabs>
          {goodsKindRows.length === 0 ? (
            <EmptyHint
              title={goodsKindTab === "final" ? "کالای آماده‌ای نیست" : "کالای نیمه‌آماده‌ای نیست"}
              text={
                goodsKindTab === "final"
                  ? "کالاهای نهایی (آماده فروش) اینجا دیده می‌شوند."
                  : "کالاهای نیمه‌آماده اینجا دیده می‌شوند."
              }
            />
          ) : (
                <TableContainer component={Paper} sx={tableWrapSx}>
                  <Table size="small" aria-label={goodsKindTab === "final" ? "کالای آماده" : "کالای نیمه‌آماده"}>
                    <TableHead>
                      <TableRow>
                        <StyledTableCell align="center">ردیف</StyledTableCell>
                        <StyledTableCell align="center">نام</StyledTableCell>
                        <StyledTableCell align="center">قیمت تمام‌شده</StyledTableCell>
                        <StyledTableCell align="center">مواد</StyledTableCell>
                        <StyledTableCell align="center">عملیات</StyledTableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {goodsKindRows.map((good, index) => {
                        const productionsOpen = expandedGoodId === good.id;
                        return (
                          <Fragment key={good.id}>
                            <StyledTableRow>
                              <StyledTableCell align="center">{index + 1}</StyledTableCell>
                              <StyledTableCell align="center">
                                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
                                  {(() => {
                                    const src = goodDisplayImageSrc(good, materials);
                                    return src ? (
                                      <Box
                                        component="img"
                                        src={src}
                                        alt=""
                                        sx={{
                                          width: 40,
                                          height: 40,
                                          borderRadius: "10px",
                                          objectFit: "cover",
                                          border: "1px solid var(--admin-border)",
                                          flexShrink: 0,
                                        }}
                                      />
                                    ) : null;
                                  })()}
                                  <Typography sx={{ fontWeight: 600 }}>{good.name}</Typography>
                                </Box>
                              </StyledTableCell>
                              <StyledTableCell align="center" sx={{ color: "var(--admin-accent)", fontWeight: 700 }}>
                                {formatToman(good.cost_per_kg || 0)}
                              </StyledTableCell>
                              <StyledTableCell
                                align="center"
                                sx={{
                                  color: good.stock_sufficient === false ? "#ef5350" : "var(--admin-text-muted)",
                                  fontWeight: good.stock_sufficient === false ? 700 : 400,
                                  maxWidth: 220,
                                  whiteSpace: "normal",
                                }}
                              >
                                {good.stock_sufficient === false
                                  ? shortageNamesLabel(good)
                                  : (good.ingredient_costs || []).length > 0
                                    ? `${(good.ingredient_costs || []).length} قلم`
                                    : "—"}
                              </StyledTableCell>
                              <StyledTableCell align="center">
                                <Box sx={{ display: "flex", gap: 0.25, justifyContent: "center" }}>
                                  <Tooltip
                                    title={
                                      good.stock_sufficient === false
                                        ? `کمبود مواد — ${shortageNamesLabel(good)} (باز کردن پیش‌نمایش)`
                                        : "ثبت تولید"
                                    }
                                  >
                                    <IconButton
                                      size="small"
                                      onClick={() => {
                                        setProduceGood(good);
                                        setProduceKg("1");
                                        setProducePreview(null);
                                      }}
                                      sx={{
                                        ...actionBtnSx,
                                        color: good.stock_sufficient === false ? "#ef5350" : "var(--admin-accent)",
                                      }}
                                    >
                                      <PrecisionManufacturingIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="ثبت ضایعات">
                                    <IconButton
                                      size="small"
                                      onClick={() => openWaste({ kind: "produced_good", item: good })}
                                      disabled={!((good.stock_kg || 0) > 0)}
                                      sx={{ ...actionBtnSx, color: "#ef6c00" }}
                                    >
                                      <DeleteSweepIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="ویرایش">
                                    <IconButton
                                      size="small"
                                      onClick={() => openEditGood(good)}
                                      sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                                    >
                                      <EditIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="حذف">
                                    <IconButton
                                      size="small"
                                      onClick={() => setDeleteTarget({ kind: "good", item: good })}
                                      sx={{ ...actionBtnSx, color: "#ef5350" }}
                                    >
                                      <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="بچ‌های تولید / برگشت">
                                    <IconButton
                                      size="small"
                                      onClick={() => toggleGoodProductions(good.id)}
                                      sx={{
                                        ...actionBtnSx,
                                        color: "var(--admin-text-muted)",
                                        transform: productionsOpen ? "rotate(180deg)" : "none",
                                      }}
                                    >
                                      <ExpandMoreIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </StyledTableCell>
                            </StyledTableRow>
                            {renderGoodProductionsPanel(good, 5)}
                          </Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
          )}
        </Box>
      )}

      <RawMaterialFormDialog
        open={materialDialogOpen}
        editingMaterial={editingMaterial}
        assignToRecipe={materialAssignRecipeIndex != null}
        onClose={closeMaterialDialog}
        onSaved={handleMaterialSaved}
      />

      <Dialog
        open={!!editLotTarget}
        onClose={() => !saving && setEditLotTarget(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700, py: 1, direction: "rtl" }}>
          ویرایش قیمت لات — {editLotTarget?.material.name || ""}
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.25, pt: "12px !important", direction: "rtl" }}>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
            مقدار خرید {formatKg(editLotTarget?.lot.quantity_kg || 0)} · باقیمانده{" "}
            {formatKg(editLotTarget?.lot.remaining_kg || 0)} {materialUnitLabel(editLotTarget?.material)}
            {Number(editLotTarget?.lot.remaining_kg) < Number(editLotTarget?.lot.quantity_kg)
              ? " — بخشی مصرف شده؛ هزینهٔ تولیدهای مرتبط هم به‌روز می‌شود"
              : ""}
          </Typography>
          <TextField
            size="small"
            label={materialPriceLabel(editLotTarget?.material)}
            value={editLotPrice}
            onChange={(e) => setEditLotPrice(formatAmountInput(e.target.value))}
            inputMode="numeric"
            sx={fieldSx}
          />
        </DialogContent>
        <DialogActions sx={{ px: 1.5, py: 1 }}>
          <Button size="small" disabled={saving} onClick={() => setEditLotTarget(null)}>
            انصراف
          </Button>
          <Button
            disabled={saving}
            onClick={() => void saveEditLotPrice()}
            variant="contained"
            size="small"
            sx={{ backgroundColor: "var(--admin-accent)" }}
          >
            ذخیره قیمت
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!lotDialogMaterial} onClose={() => setLotDialogMaterial(null)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700, py: 1, direction: "rtl" }}>
          خرید جدید {lotDialogMaterial?.name || ""}
        </DialogTitle>
        <DialogContent sx={dialogGridSx}>
          <TextField
            size="small"
            label={materialQtyFieldLabel(lotDialogMaterial)}
            value={lotQty}
            onChange={(e) => setLotQty(e.target.value)}
            inputMode={isPieceMaterial(lotDialogMaterial) ? "numeric" : "decimal"}
            sx={fieldSx}
          />
          <TextField
            size="small"
            label={materialPriceLabel(lotDialogMaterial)}
            value={lotPrice}
            onChange={(e) => setLotPrice(formatAmountInput(e.target.value))}
            inputMode="numeric"
            sx={fieldSx}
          />
          <Box sx={{ gridColumn: "1 / -1" }}>
            <InvoiceLinkFields
              value={invoiceLink}
              onChange={setInvoiceLink}
              lotTotal={parseAmount(lotQty) * parseAmount(lotPrice)}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 1.5, py: 1 }}>
          <Button size="small" onClick={() => setLotDialogMaterial(null)}>انصراف</Button>
          <Button disabled={saving} onClick={() => void saveLot()} variant="contained" size="small" sx={{ backgroundColor: "var(--admin-accent)" }}>
            ثبت خرید
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={goodDialogOpen}
        onClose={() => {
          // وقتی مدال ماده اولیه باز است، کلیک/اسکیپ روی کالای تولیدی آن را نبندد
          if (materialDialogOpen) return;
          setGoodDialogOpen(false);
        }}
        disableEnforceFocus={materialDialogOpen}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700, py: 1.25, direction: "rtl" }}>
          {editingGood ? "ویرایش کالا" : "کالای تولیدی جدید"}
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.25, pt: "12px !important", direction: "rtl" }}>
          <TextField
            size="small"
            label="نام"
            value={goodName}
            onChange={(e) => setGoodName(e.target.value)}
            sx={fieldSx}
          />
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
            <TextField
              select
              size="small"
              label="واحد"
              value={goodUnit}
              onChange={(e) => setGoodUnit(parseRawMaterialUnit(e.target.value))}
              disabled={
                !!editingGood &&
                Array.isArray(goodProductions[editingGood.id]) &&
                (goodProductions[editingGood.id]?.length ?? 0) > 0
              }
              helperText={
                editingGood &&
                Array.isArray(goodProductions[editingGood.id]) &&
                (goodProductions[editingGood.id]?.length ?? 0) > 0
                  ? "بعد از ثبت بچ تولید قابل تغییر نیست"
                  : editingGood
                    ? "بدون بچ تولید می‌توانید به تعدادی تغییر دهید"
                    : undefined
              }
              sx={fieldSx}
            >
              <MenuItem value="kg">کیلویی</MenuItem>
              <MenuItem value="liter">لیتری</MenuItem>
              <MenuItem value="piece">تعدادی</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="چینش لایه"
              value={layerCompose}
              onChange={(e) => setLayerCompose(e.target.value === "overlay" ? "overlay" : "side")}
              sx={fieldSx}
            >
              <MenuItem value="side">کنار (ساندویچ)</MenuItem>
              <MenuItem value="overlay">بالا (پیتزا)</MenuItem>
            </TextField>
          </Box>
          <FormControlLabel
            sx={{ m: 0, alignItems: "flex-start" }}
            control={
              <Switch
                size="small"
                checked={goodIsFinal}
                onChange={(e) => setGoodIsFinal(e.target.checked)}
              />
            }
            label={
              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text)" }}>
                  کالای نهایی (قابل فروش)
                </Typography>
                
              </Box>
            }
          />
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 1, alignItems: "start" }}>
            <Autocomplete
              multiple
              size="small"
              options={flattenCategories(shopCategories)}
              value={flattenCategories(shopCategories).filter((cat) => goodCategoryIds.includes(cat.id))}
              onChange={(_, value) => setGoodCategoryIds(value.map((cat) => cat.id))}
              getOptionLabel={(option) => option.name}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip {...getTagProps({ index })} key={option.id} label={option.name} size="small" />
                ))
              }
              renderInput={(params) => (
                <TextField {...params} size="small" label="دسته‌بندی" sx={fieldSx} />
              )}
            />

            {(() => {
              const existing = coverRemoved ? null : layerImageSrc(editingGood?.cover_image_url);
              const shown = coverDataUrl || existing;
              return (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    p: 0.75,
                    borderRadius: "12px",
                    border: "1px dashed var(--admin-border)",
                  }}
                >
                  <Box
                    sx={{
                      width: 64,
                      height: 48,
                      flexShrink: 0,
                      borderRadius: "8px",
                      display: "grid",
                      placeItems: "center",
                      overflow: "hidden",
                      bgcolor: "var(--admin-surface-alt)",
                      border: "1px solid var(--admin-border)",
                    }}
                  >
                    {shown ? (
                      <Box component="img" src={shown} alt="" sx={{ maxWidth: "100%", maxHeight: "100%", objectFit: "cover" }} />
                    ) : (
                      <Typography sx={{ fontSize: 9, color: "#888", textAlign: "center", px: 0.5 }}>
                        عکس کلی
                      </Typography>
                    )}
                  </Box>
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      component="label"
                      startIcon={<CloudUploadIcon />}
                      sx={{ fontSize: 11, whiteSpace: "nowrap" }}
                    >
                      {shown ? "تغییر" : "انتخاب"}
                      <input
                        hidden
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => {
                          pickCoverFile(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </Button>
                    {shown ? (
                      <Button
                        size="small"
                        color="error"
                        onClick={() => {
                          setCoverDataUrl(null);
                          setCoverRemoved(true);
                        }}
                        sx={{ fontSize: 11 }}
                      >
                        حذف
                      </Button>
                    ) : null}
                  </Box>
                </Box>
              );
            })()}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mt: 0.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text)" }}>فرمول</Typography>
              <Tooltip title="بروزرسانی لیست مواد اولیه / مصرفی / تولیدی">
                <span>
                  <IconButton
                    size="small"
                    onClick={() => void refreshRecipeOptions()}
                    disabled={recipeOptionsRefreshing}
                    sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                    aria-label="بروزرسانی لیست مواد"
                  >
                    {recipeOptionsRefreshing ? (
                      <CircularProgress size={14} sx={{ color: "var(--admin-accent)" }} />
                    ) : (
                      <RefreshIcon sx={{ fontSize: 16 }} />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
            <Typography sx={{ fontSize: 10.5, color: "var(--admin-text-muted)" }}>
              {goodUnit === "piece"
                ? "برای ۱ عدد · گرم / عدد"
                : `برای ۱ ${materialUnitFromCode(goodUnit)} · گرم / عدد`}
            </Typography>
          </Box>

          {!materials.length && canMaterials ? (
            <Box
              sx={{
                p: 1.25,
                borderRadius: "12px",
                border: "1px dashed var(--admin-border)",
                bgcolor: "var(--admin-surface-alt)",
                display: "grid",
                gap: 0.75,
              }}
            >
              <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                هنوز ماده اولیه‌ای ثبت نشده. از همین‌جا می‌توانید ماده جدید بسازید و مستقیم در فرمول انتخاب شود.
              </Typography>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={(e) => openCreateMaterial({ recipeIndex: 0, event: e })}
                sx={{ ...adminButtonStartIconSx, justifySelf: "start", color: "var(--admin-accent)" }}
              >
                ثبت ماده اولیه جدید
              </Button>
            </Box>
          ) : null}
         
          {recipeLines.map((line, index) => {
            const consumable = isConsumableRecipeLine(line);
            const nested = !consumable && isNestedRecipeLine(line);
            const nestedGood = nested
              ? goods.find((g) => g.id === Number(line.ingredient_produced_good_id))
              : undefined;
            const rawMaterial = !nested && !consumable
              ? materials.find((m) => m.id === line.raw_material_id)
              : undefined;
            const qtyLabel = consumable
              ? "عدد"
              : nested
              ? isPieceMaterial(nestedGood)
                ? "عدد"
                : "گرم"
              : isPieceMaterial(rawMaterial)
                ? "عدد"
                : "گرم";
            const selectedValue = consumable
              ? line.consumable_material_id === ""
                ? ""
                : `cm:${line.consumable_material_id}`
              : nested
              ? line.ingredient_produced_good_id === ""
                ? ""
                : `pg:${line.ingredient_produced_good_id}`
              : line.raw_material_id === ""
                ? ""
                : `rm:${line.raw_material_id}`;
            return (
            <Box
              key={index}
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 88px 36px",
                gap: 0.75,
                alignItems: "center",
                p: 1,
                borderRadius: "12px",
                border: "1px solid var(--admin-border)",
                bgcolor: "var(--admin-surface-alt)",
              }}
            >
              <Autocomplete
                size="small"
                options={recipePickOptions}
                groupBy={(option) => option.group}
                value={recipePickOptions.find((opt) => opt.key === selectedValue) ?? null}
                onChange={(_e, next) => {
                  const picked = next;
                  const row = [...recipeLines];
                  if (!picked) {
                    row[index] = {
                      ...row[index],
                      kind: "raw_material",
                      raw_material_id: "",
                      ingredient_produced_good_id: "",
                      consumable_material_id: "",
                    };
                  } else if (picked.kind === "consumable") {
                    row[index] = {
                      ...row[index],
                      kind: "consumable",
                      raw_material_id: "",
                      ingredient_produced_good_id: "",
                      consumable_material_id: picked.id,
                      is_removable: false,
                      is_addable: false,
                    };
                  } else if (picked.kind === "produced_good") {
                    row[index] = {
                      ...row[index],
                      kind: "produced_good",
                      raw_material_id: "",
                      ingredient_produced_good_id: picked.id,
                      consumable_material_id: "",
                      is_removable: false,
                      is_addable: false,
                    };
                  } else {
                    row[index] = {
                      ...row[index],
                      kind: "raw_material",
                      raw_material_id: picked.id,
                      ingredient_produced_good_id: "",
                      consumable_material_id: "",
                    };
                  }
                  setRecipeLines(row);
                }}
                getOptionLabel={(option) => option.name}
                isOptionEqualToValue={(a, b) => a.key === b.key}
                filterOptions={(opts, state) => {
                  const q = state.inputValue.trim().toLowerCase();
                  if (!q) return opts;
                  return opts.filter(
                    (opt) =>
                      opt.name.toLowerCase().includes(q) ||
                      (opt.secondary || "").toLowerCase().includes(q) ||
                      String(opt.id).includes(q)
                  );
                }}
                noOptionsText={
                  canMaterials ? (
                    <Box sx={{ py: 0.5, textAlign: "center" }}>
                      <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mb: 0.5 }}>
                        موردی پیدا نشد
                      </Typography>
                      <Button
                        size="small"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => openCreateMaterial({ recipeIndex: index, event: e })}
                        sx={{ color: "var(--admin-accent)", fontSize: 12 }}
                      >
                        + ثبت ماده اولیه جدید
                      </Button>
                    </Box>
                  ) : (
                    "موردی پیدا نشد"
                  )
                }
                slotProps={{
                  popper: { sx: { zIndex: 1700, direction: "rtl" } },
                  listbox: { sx: { maxHeight: 280 } },
                }}
                renderOption={(props, option) => (
                  <li {...props} key={option.key}>
                    <Box
                      sx={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 2,
                        py: 0.25,
                      }}
                    >
                      <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text)", textAlign: "right" }}>
                        {option.name}
                      </Typography>
                      {option.secondary ? (
                        <Typography
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: "var(--admin-text-muted)",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                          }}
                        >
                          {option.secondary}
                        </Typography>
                      ) : null}
                    </Box>
                  </li>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    label="ماده / انبار مصرفی / کالای تولیدی"
                    placeholder="جستجو در لیست..."
                    sx={fieldSx}
                    inputRef={(el) => {
                      recipeNameInputRefs.current[index] = el;
                      const ref = params.inputRef;
                      if (typeof ref === "function") ref(el);
                      else if (ref && typeof ref === "object") {
                        (ref as { current: HTMLInputElement | null }).current = el;
                      }
                    }}
                    inputProps={{
                      ...params.inputProps,
                      onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
                        params.inputProps?.onKeyDown?.(e);
                        handleRecipeFieldEnter(e);
                      },
                    }}
                  />
                )}
              />
              <TextField
                size="small"
                label={qtyLabel}
                value={
                  line.grams_text !== undefined
                    ? line.grams_text
                    : line.grams_per_kg > 0
                      ? String(line.grams_per_kg)
                      : ""
                }
                onChange={(e) => {
                  const countQty = qtyLabel === "عدد";
                  const text = countQty
                    ? sanitizeIntegerInput(e.target.value)
                    : sanitizeDecimalInput(e.target.value, 6);
                  const next = [...recipeLines];
                  next[index] = {
                    ...next[index],
                    grams_text: text,
                    grams_per_kg: parseAmount(text),
                  };
                  setRecipeLines(next);
                }}
                onKeyDown={handleRecipeFieldEnter}
                inputMode="decimal"
                placeholder={qtyLabel === "عدد" ? "مثلاً ۲" : "مثلاً ۰.۵ یا ۲.۵"}
                sx={fieldSx}
              />
              <IconButton
                size="small"
                onClick={() => setRecipeLines(recipeLines.filter((_, i) => i !== index))}
                disabled={recipeLines.length === 1}
                sx={{ color: "#ef5350" }}
              >
                <DeleteOutlineIcon sx={{ fontSize: 18 }} />
              </IconButton>
              {canMaterials ? (
                <Button
                  size="small"
                  onClick={(e) => openCreateMaterial({ recipeIndex: index, event: e })}
                  sx={{
                    gridColumn: "1 / -1",
                    justifySelf: "start",
                    color: "var(--admin-accent)",
                    fontSize: 11.5,
                    px: 0,
                    minHeight: 28,
                  }}
                >
                  + ثبت ماده اولیه جدید
                </Button>
              ) : null}
              {!nested && !consumable && (
              <Box sx={{ gridColumn: "1 / -1", display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                <FormControlLabel
                  sx={{ m: 0 }}
                  control={
                    <Switch
                      size="small"
                      checked={line.is_removable === true}
                      disabled={line.raw_material_id === ""}
                      onChange={(e) => {
                        const next = [...recipeLines];
                        next[index] = { ...next[index], is_removable: e.target.checked };
                        setRecipeLines(next);
                      }}
                    />
                  }
                  label={<Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>حذف‌پذیر</Typography>}
                />
                <FormControlLabel
                  sx={{ m: 0 }}
                  control={
                    <Switch
                      size="small"
                      checked={line.is_addable === true}
                      disabled={line.raw_material_id === ""}
                      onChange={(e) => {
                        const next = [...recipeLines];
                        next[index] = { ...next[index], is_addable: e.target.checked };
                        setRecipeLines(next);
                      }}
                    />
                  }
                  label={<Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)" }}>اضافه‌پذیر</Typography>}
                />
              </Box>
              )}
              {nested && (
                <Typography sx={{ gridColumn: "1 / -1", fontSize: 10.5, color: "var(--admin-text-muted)" }}>
                  از موجودی تولیدشدهٔ این کالا کم می‌شود (نیمه‌ساخته).
                </Typography>
              )}
            </Box>
            );
          })}
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setRecipeLines([...recipeLines, emptyLine()])}
            sx={{ ...adminButtonStartIconSx, justifySelf: "start" }}
          >
            ماده / کالا
          </Button>

          {(() => {
            const recipeMaterialIds = Array.from(
              new Set(
                recipeLines
                  .filter((line) => !isNestedRecipeLine(line))
                  .map((line) => Number(line.raw_material_id))
                  .filter((id) => id > 0),
              ),
            );
            const materialById = new Map(materials.map((m) => [m.id, m] as const));
            const rows = layerOrder.filter((row) => recipeMaterialIds.includes(row.raw_material_id));
            const activeIndex =
              selectedLayerIndex != null && selectedLayerIndex >= 0 && selectedLayerIndex < rows.length
                ? selectedLayerIndex
                : rows.length
                  ? 0
                  : null;
            const activeRow = activeIndex != null ? rows[activeIndex] : null;
            const move = (from: number, to: number) => {
              if (to < 0 || to >= rows.length) return;
              const next = [...rows];
              const [item] = next.splice(from, 1);
              next.splice(to, 0, item);
              setLayerOrder(next);
              setSelectedLayerIndex(to);
            };
            const patchLayerAt = (index: number, patch: Partial<LayerOrderEntry>) => {
              const next = rows.map((row, i) => {
                if (i !== index) return row;
                return {
                  ...row,
                  ...patch,
                  scale_x: patch.scale_x != null ? clampLayerScale(patch.scale_x) : row.scale_x,
                  scale_y: patch.scale_y != null ? clampLayerScale(patch.scale_y) : row.scale_y,
                  gap: patch.gap != null ? clampLayerGap(patch.gap) : row.gap,
                };
              });
              setLayerOrder(next);
            };
            const bumpBoth = (delta: number) => {
              if (activeIndex == null || !activeRow) return;
              patchLayerAt(activeIndex, {
                scale_x: activeRow.scale_x + delta,
                scale_y: activeRow.scale_y + delta,
              });
            };
            return (
              <Box
                sx={{
                  mt: 0.5,
                  p: 1.1,
                  borderRadius: "14px",
                  border: "1px solid var(--admin-border)",
                  bgcolor: "var(--admin-surface)",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, color: "var(--admin-text)" }}>لایه‌ها</Typography>
                  <Typography sx={{ fontSize: 10.5, color: "var(--admin-text-muted)" }}>
                    {layerCompose === "overlay" ? "نمای بالا" : "نمای کنار"}
                  </Typography>
                </Box>
                {rows.length === 0 ? (
                  <Typography sx={{ fontSize: 11, color: "var(--admin-text-muted)", mb: 1 }}>
                    خالی — ترتیب فرمول
                  </Typography>
                ) : null}
                {rows.map((row, i) => {
                  const material = materialById.get(row.raw_material_id);
                  const src = layerImageSrc(material?.layer_image_url);
                  const selected = activeIndex === i;
                  return (
                    <Box
                      key={`${row.raw_material_id}-${i}`}
                      onClick={() => setSelectedLayerIndex(i)}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.8,
                        py: 0.45,
                        px: 0.5,
                        mb: 0.35,
                        borderRadius: "10px",
                        cursor: "pointer",
                        bgcolor: selected ? "rgba(var(--admin-accent-rgb, 99, 102, 241), 0.12)" : "transparent",
                        outline: selected ? "1px solid var(--admin-accent)" : "none",
                      }}
                    >
                      <Typography sx={{ width: 18, fontSize: 11, fontWeight: 800, color: "var(--admin-accent)", textAlign: "center" }}>
                        {i + 1}
                      </Typography>
                      <Box
                        sx={{
                          width: 48,
                          height: 30,
                          borderRadius: "8px",
                          display: "grid",
                          placeItems: "center",
                          overflow: "hidden",
                          flexShrink: 0,
                          ...checkerSx,
                        }}
                      >
                        {src ? (
                          <Box
                            component="img"
                            src={src}
                            alt=""
                            sx={{
                              maxWidth: "100%",
                              maxHeight: "100%",
                              objectFit: "contain",
                              transform: layerScaleTransform(row),
                            }}
                          />
                        ) : (
                          <Typography sx={{ fontSize: 9, color: "#c62828" }}>—</Typography>
                        )}
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontSize: 12, color: "var(--admin-text)", lineHeight: 1.3 }}>
                          {material?.name || `#${row.raw_material_id}`}
                        </Typography>
                        <Typography sx={{ fontSize: 10, color: "var(--admin-text-muted)" }}>
                          {Math.round(row.scale_x * 100)}×{Math.round(row.scale_y * 100)}
                          {row.gap ? ` · فاصله ${row.gap > 0 ? "+" : ""}${row.gap}` : ""}
                        </Typography>
                      </Box>
                      <IconButton
                        size="small"
                        disabled={i === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          move(i, i - 1);
                        }}
                      >
                        <ArrowUpwardIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                      <IconButton
                        size="small"
                        disabled={i === rows.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          move(i, i + 1);
                        }}
                      >
                        <ArrowDownwardIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                      <IconButton
                        size="small"
                        sx={{ color: "#ef5350" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = rows.filter((_, idx) => idx !== i);
                          setLayerOrder(next);
                          setSelectedLayerIndex(null);
                        }}
                      >
                        <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Box>
                  );
                })}
                {activeRow && activeIndex != null ? (
                  <Box
                    sx={{
                      mt: 1,
                      p: 1,
                      borderRadius: "12px",
                      border: "1px dashed var(--admin-border)",
                      bgcolor: "var(--admin-surface-alt)",
                      display: "grid",
                      gap: 0.85,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                      <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: "var(--admin-text)" }}>
                        {materialById.get(activeRow.raw_material_id)?.name || `#${activeRow.raw_material_id}`}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => patchLayerAt(activeIndex, { scale_x: 1, scale_y: 1, gap: 0 })}
                        aria-label="reset"
                      >
                        <RestartAltIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <Typography sx={{ width: 42, fontSize: 10.5, color: "var(--admin-text-muted)" }}>عرض</Typography>
                      <IconButton
                        size="small"
                        onClick={() => patchLayerAt(activeIndex, { scale_x: activeRow.scale_x - LAYER_SCALE_STEP })}
                      >
                        <ZoomOutIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                      <Slider
                        size="small"
                        min={LAYER_SCALE_MIN}
                        max={LAYER_SCALE_MAX}
                        step={LAYER_SCALE_STEP}
                        value={activeRow.scale_x}
                        onChange={(_, value) =>
                          patchLayerAt(activeIndex, { scale_x: Array.isArray(value) ? value[0] : value })
                        }
                        valueLabelDisplay="auto"
                        valueLabelFormat={(v) => `${Math.round(Number(v) * 100)}٪`}
                        sx={{ flex: 1, color: "var(--admin-accent)" }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => patchLayerAt(activeIndex, { scale_x: activeRow.scale_x + LAYER_SCALE_STEP })}
                      >
                        <ZoomInIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <Typography sx={{ width: 42, fontSize: 10.5, color: "var(--admin-text-muted)" }}>ارتفاع</Typography>
                      <IconButton
                        size="small"
                        onClick={() => patchLayerAt(activeIndex, { scale_y: activeRow.scale_y - LAYER_SCALE_STEP })}
                      >
                        <ZoomOutIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                      <Slider
                        size="small"
                        min={LAYER_SCALE_MIN}
                        max={LAYER_SCALE_MAX}
                        step={LAYER_SCALE_STEP}
                        value={activeRow.scale_y}
                        onChange={(_, value) =>
                          patchLayerAt(activeIndex, { scale_y: Array.isArray(value) ? value[0] : value })
                        }
                        valueLabelDisplay="auto"
                        valueLabelFormat={(v) => `${Math.round(Number(v) * 100)}٪`}
                        sx={{ flex: 1, color: "var(--admin-accent)" }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => patchLayerAt(activeIndex, { scale_y: activeRow.scale_y + LAYER_SCALE_STEP })}
                      >
                        <ZoomInIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <Typography sx={{ width: 42, fontSize: 10.5, color: "var(--admin-text-muted)" }}>هر دو</Typography>
                      <IconButton size="small" onClick={() => bumpBoth(-LAYER_SCALE_STEP)}>
                        <ZoomOutIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                      <Slider
                        size="small"
                        min={LAYER_SCALE_MIN}
                        max={LAYER_SCALE_MAX}
                        step={LAYER_SCALE_STEP}
                        value={Math.min(activeRow.scale_x, activeRow.scale_y)}
                        onChange={(_, value) => {
                          const n = Array.isArray(value) ? value[0] : value;
                          patchLayerAt(activeIndex, { scale_x: n, scale_y: n });
                        }}
                        valueLabelDisplay="auto"
                        valueLabelFormat={(v) => `${Math.round(Number(v) * 100)}٪`}
                        sx={{ flex: 1, color: "var(--admin-accent)" }}
                      />
                      <IconButton size="small" onClick={() => bumpBoth(LAYER_SCALE_STEP)}>
                        <ZoomInIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <Typography sx={{ width: 42, fontSize: 10.5, color: "var(--admin-text-muted)" }}>فاصله</Typography>
                      <Slider
                        size="small"
                        min={LAYER_GAP_MIN}
                        max={LAYER_GAP_MAX}
                        step={LAYER_GAP_STEP}
                        value={activeRow.gap}
                        onChange={(_, value) =>
                          patchLayerAt(activeIndex, { gap: Array.isArray(value) ? value[0] : value })
                        }
                        valueLabelDisplay="auto"
                        valueLabelFormat={(v) => `${Number(v) > 0 ? "+" : ""}${v}`}
                        sx={{ flex: 1, color: "var(--admin-accent)" }}
                      />
                    </Box>
                  </Box>
                ) : null}
                <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", mt: 1, alignItems: "center" }}>
                  <TextField
                    select
                    size="small"
                    label="لایه"
                    value=""
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      if (id > 0) {
                        const next = [...rows, defaultLayerOrderEntry(id)];
                        setLayerOrder(next);
                        setSelectedLayerIndex(next.length - 1);
                      }
                    }}
                    disabled={recipeMaterialIds.length === 0}
                    sx={{ ...fieldSx, minWidth: 140, flex: 1 }}
                  >
                    {recipeMaterialIds.map((id) => (
                      <MenuItem key={id} value={id}>
                        {materialById.get(id)?.name || `#${id}`}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button
                    size="small"
                    onClick={() => {
                      setLayerOrder(recipeMaterialIds.map((id) => defaultLayerOrderEntry(id)));
                      setSelectedLayerIndex(null);
                    }}
                    sx={{ fontSize: 11, whiteSpace: "nowrap" }}
                  >
                    از فرمول
                  </Button>
                </Box>
                {rows.some((row) => !!layerImageSrc(materialById.get(row.raw_material_id)?.layer_image_url)) ? (
                  <Box sx={{ mt: 1.25 }}>
                    <Typography sx={{ fontSize: 10.5, fontWeight: 600, color: "var(--admin-text-muted)", mb: 0.6 }}>
                      پیش‌نمایش
                    </Typography>
                    <Box
                      sx={{
                        width: layerCompose === "overlay" ? 200 : "100%",
                        maxWidth: 300,
                        mx: "auto",
                        borderRadius: "14px",
                        overflow: "hidden",
                        border: "1px solid var(--admin-border)",
                        p: 1,
                        ...checkerSx,
                        ...(layerCompose === "overlay"
                          ? { aspectRatio: "1 / 1", position: "relative" }
                          : { position: "relative" }),
                      }}
                    >
                      {layerCompose === "overlay"
                        ? rows.map((row, i) => {
                            const src = layerImageSrc(materialById.get(row.raw_material_id)?.layer_image_url);
                            if (!src) return null;
                            const selected = activeIndex === i;
                            return (
                              <Box
                                key={`${row.raw_material_id}-prev-${i}`}
                                onClick={() => setSelectedLayerIndex(i)}
                                sx={{
                                  position: "absolute",
                                  inset: 8,
                                  width: "calc(100% - 16px)",
                                  height: "calc(100% - 16px)",
                                  display: "grid",
                                  placeItems: "center",
                                  zIndex: rows.length - i,
                                  cursor: "pointer",
                                  outline: selected ? "2px solid var(--admin-accent)" : "none",
                                  outlineOffset: -2,
                                  borderRadius: "8px",
                                }}
                              >
                                <Box
                                  component="img"
                                  src={src}
                                  alt=""
                                  sx={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "contain",
                                    transform: layerScaleTransform(row),
                                    pointerEvents: "none",
                                  }}
                                />
                              </Box>
                            );
                          })
                        : rows.map((row, i) => {
                            const src = layerImageSrc(materialById.get(row.raw_material_id)?.layer_image_url);
                            if (!src) return null;
                            const selected = activeIndex === i;
                            return (
                              <Box
                                key={`${row.raw_material_id}-prev-${i}`}
                                onClick={() => setSelectedLayerIndex(i)}
                                sx={{
                                  display: "block",
                                  width: "100%",
                                  mt: i === 0 ? 0 : `${-6.5 + (Number(row.gap) || 0)}%`,
                                  position: "relative",
                                  zIndex: rows.length - i,
                                  cursor: "pointer",
                                  outline: selected ? "2px solid var(--admin-accent)" : "none",
                                  borderRadius: "6px",
                                }}
                              >
                                <Box
                                  component="img"
                                  src={src}
                                  alt=""
                                  sx={{
                                    display: "block",
                                    width: "100%",
                                    height: "auto",
                                    transform: layerScaleTransform(row),
                                    transformOrigin: "center center",
                                    pointerEvents: "none",
                                  }}
                                />
                              </Box>
                            );
                          })}
                    </Box>
                  </Box>
                ) : null}
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ px: 1.5, py: 1 }}>
          <Button size="small" onClick={() => setGoodDialogOpen(false)}>انصراف</Button>
          <Button
            disabled={saving}
            onClick={() => void saveGood()}
            variant="contained"
            size="small"
            sx={{ backgroundColor: "var(--admin-accent)" }}
          >
            ذخیره
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!produceGood} onClose={() => setProduceGood(null)} fullWidth maxWidth="sm">
        <DialogTitle>ثبت تولید {produceGood?.name || ""}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: "16px !important" }}>
          <TextField
            label={
              isPieceMaterial(produceGood)
                ? "چند عدد تولید شود؟"
                : `چند ${materialUnitLabel(produceGood)} تولید شود؟`
            }
            value={produceKg}
            onChange={(e) => setProduceKg(e.target.value)}
            inputMode="decimal"
            sx={fieldSx}
          />
          {previewLoading && <CircularProgress size={22} />}
          {producePreview && (() => {
            const hasShortage = producePreview.stock_sufficient === false;
            const goodUnitLabel = materialUnitLabel(produceGood);
            const accent = hasShortage ? "#ef5350" : "var(--admin-accent)";
            const ingredients = producePreview.ingredient_costs || [];
            const shortageCount = ingredients.filter((l) => (l.shortage_kg || 0) > 0).length;
            return (
              <Box sx={{ display: "grid", gap: 1.5 }}>
                {hasShortage && (
                  <Box
                    sx={{
                      p: 1.25,
                      borderRadius: "12px",
                      border: "1px solid rgba(239,83,80,0.45)",
                      backgroundColor: "rgba(239,83,80,0.1)",
                    }}
                  >
                    <Typography sx={{ fontSize: 13, fontWeight: 800, color: "#ef5350" }}>
                      موجودی انبار برای {shortageCount > 0 ? `${shortageCount} ماده` : "این تولید"} کافی نیست
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mt: 0.25 }}>
                      ابتدا موجودی مواد کم‌شده را در انبار افزایش دهید یا مقدار تولید را کمتر کنید؛ تا آن موقع ثبت تولید ممکن نیست.
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
                  {[
                    { label: `هزینه هر ${goodUnitLabel}`, value: producePreview.cost_per_kg || 0, strong: true },
                    { label: "جمع هزینه این تولید", value: producePreview.total_cost || 0, strong: false },
                  ].map((stat) => (
                    <Box
                      key={stat.label}
                      sx={{
                        p: 1.25,
                        borderRadius: "12px",
                        backgroundColor: "var(--admin-surface-alt)",
                        border: "1px solid var(--admin-border)",
                      }}
                    >
                      <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>{stat.label}</Typography>
                      <Typography sx={{ fontSize: stat.strong ? 18 : 16, fontWeight: 800, color: stat.strong ? accent : "var(--admin-text)" }}>
                        {formatToman(stat.value)}{" "}
                        <Typography component="span" sx={{ fontSize: 12, fontWeight: 400, color: "var(--admin-text-muted)" }}>
                          تومان
                        </Typography>
                      </Typography>
                    </Box>
                  ))}
                </Box>

                {ingredients.length > 0 && (
                  <Box sx={{ display: "grid", gap: 0.75 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
                      مواد مصرفی
                    </Typography>
                    {ingredients.map((line, idx) => {
                      const isConsumable =
                        line.ingredient_kind === "consumable" ||
                        Number(line.consumable_material_id) > 0;
                      const isNested =
                        !isConsumable &&
                        (line.ingredient_kind === "produced_good" ||
                        Number(line.ingredient_produced_good_id) > 0);
                      const unitSource = line.unit_type
                        ? line
                        : isNested
                          ? goods.find((g) => g.id === Number(line.ingredient_produced_good_id))
                          : materials.find((m) => m.id === Number(line.raw_material_id));
                      const unit = isConsumable ? "عدد" : materialUnitLabel(unitSource);
                      const short = (line.shortage_kg || 0) > 0;
                      const lots = line.lots || [];
                      const lineCost =
                        line.cost != null ? line.cost : lots.reduce((sum, lot) => sum + (Number(lot.cost) || 0), 0);
                      const lineKey = isConsumable
                        ? `cm:${line.consumable_material_id}-${idx}`
                        : isNested
                        ? `pg:${line.ingredient_produced_good_id}-${idx}`
                        : `rm:${line.raw_material_id}-${idx}`;
                      return (
                        <Box
                          key={lineKey}
                          sx={{
                            p: 1.25,
                            borderRadius: "12px",
                            backgroundColor: "var(--admin-surface-alt)",
                            border: `1px solid ${short ? "rgba(239,83,80,0.5)" : "var(--admin-border)"}`,
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                            <Typography sx={{ fontSize: 14, fontWeight: 700, color: "var(--admin-text)" }}>
                              {line.name ||
                                (isConsumable
                                  ? `انبار مصرفی ${line.consumable_material_id}`
                                  : isNested
                                  ? `کالای تولیدی ${line.ingredient_produced_good_id}`
                                  : `ماده ${line.raw_material_id}`)}
                              {isConsumable || isNested ? (
                                <Typography component="span" sx={{ fontSize: 11, fontWeight: 500, color: "var(--admin-text-muted)", ml: 0.75 }}>
                                  {isConsumable ? "(انبار مصرفی)" : "(تولیدی)"}
                                </Typography>
                              ) : null}
                            </Typography>
                            <Typography sx={{ fontSize: 13, fontWeight: 700, color: "var(--admin-text)" }}>
                              {formatToman(lineCost)} <span style={{ fontWeight: 400, color: "var(--admin-text-muted)", fontSize: 11 }}>تومان</span>
                            </Typography>
                          </Box>
                          <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 0.75 }}>
                            <Chip size="small" label={`مصرف: ${formatKg(line.needed_kg || 0)} ${unit}`} />
                            {short && (
                              <Chip
                                size="small"
                                label={`کمبود: ${formatKg(line.shortage_kg || 0)} ${unit}`}
                                sx={{ backgroundColor: "rgba(239,83,80,0.15)", color: "#ef5350", fontWeight: 700 }}
                              />
                            )}
                          </Box>
                          {lots.length > 0 && (
                            <Box sx={{ mt: 1, pt: 0.75, borderTop: "1px dashed var(--admin-border)", display: "grid", gap: 0.5 }}>
                              {lots.map((lot, i) => {
                                const virtual = !lot.lot_id && !lot.source_production_id;
                                const label = virtual
                                  ? "بدون موجودی (قیمت تخمینی)"
                                  : isConsumable
                                    ? "انبار مصرفی"
                                    : lot.source_production_id
                                    ? `تولید #${lot.source_production_id}`
                                    : `لات ${lot.lot_id}`;
                                return (
                                  <Box
                                    key={`${lot.lot_id ?? lot.source_production_id ?? "short"}-${i}`}
                                    sx={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      gap: 1,
                                      fontSize: 12,
                                      color: virtual ? "#ef5350" : "var(--admin-text-muted)",
                                    }}
                                  >
                                    <span>
                                      {label}
                                      {" · "}
                                      {formatKg(lot.quantity_kg)} {unit} × {formatToman(lot.price_per_kg)}
                                    </span>
                                    <span style={{ fontWeight: 700 }}>{formatToman(lot.cost)}</span>
                                  </Box>
                                );
                              })}
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                )}

                <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
                  این فقط پیش‌نمایش است؛ موجودی انبار تا زمانی که تولید را ثبت نکنید کم نمی‌شود.
                </Typography>
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProduceGood(null)}>انصراف</Button>
          <Button
            disabled={saving || producePreview?.stock_sufficient === false}
            onClick={() => void saveProduction()}
            variant="contained"
            sx={{
              backgroundColor:
                producePreview?.stock_sufficient === false
                  ? "var(--admin-text-muted)"
                  : "var(--admin-accent)",
            }}
          >
            {producePreview?.stock_sufficient === false ? "کمبود مواد — ثبت نمی‌شود" : "ثبت تولید"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!lastProduction} onClose={() => setLastProduction(null)} fullWidth maxWidth="sm">
        <DialogTitle>مصرف واقعی از انبار</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1, pt: "16px !important" }}>
          {lastProduction && (
            <>
              <Typography sx={{ fontWeight: 800, color: "var(--admin-accent)" }}>
                {formatKg(lastProduction.quantity_kg)} {materialUnitLabel(lastProduction)} {lastProduction.produced_good_name} · هر {materialUnitLabel(lastProduction)} {formatToman(lastProduction.cost_per_kg)} تومان
              </Typography>
              {(lastProduction.consumptions || []).map((row) => {
                const isConsumable = row.ingredient_kind === "consumable";
                const isNested =
                  !isConsumable &&
                  (row.ingredient_kind === "produced_good" ||
                  Number(row.ingredient_produced_good_id) > 0);
                const unitSource = isNested
                  ? goods.find((g) => g.id === Number(row.ingredient_produced_good_id))
                  : materials.find((m) => m.id === Number(row.raw_material_id));
                const sourceLabel = isConsumable
                  ? "از انبار مصرفی"
                  : isNested
                  ? `از تولید #${row.source_production_id}`
                  : `از لات ${row.raw_material_lot_id}`;
                return (
                  <Typography key={row.id} sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
                    {row.raw_material_name}
                    {isConsumable ? " (انبار مصرفی)" : isNested ? " (تولیدی)" : ""}: {formatKg(row.quantity_kg)}{" "}
                    {isConsumable ? "عدد" : materialUnitLabel(unitSource)} {sourceLabel} با قیمت {formatToman(row.price_per_kg)} →{" "}
                    {formatToman(row.cost)} تومان
                  </Typography>
                );
              })}
            </>
          )}
        </DialogContent>
        <DialogActions>
          {lastProduction && productionCanReverse(lastProduction) ? (
            <Button
              color="warning"
              startIcon={<UndoIcon />}
              disabled={saving}
              onClick={() => {
                const good =
                  goods.find((g) => g.id === lastProduction.produced_good_id) ||
                  ({
                    id: lastProduction.produced_good_id,
                    name: lastProduction.produced_good_name || "",
                  } as ProducedGood);
                setDeleteTarget({ kind: "production", good, item: lastProduction });
              }}
            >
              برگشت این تولید
            </Button>
          ) : null}
          <Button onClick={() => setLastProduction(null)}>باشه</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!saleGood} onClose={() => setSaleGood(null)} fullWidth maxWidth="xs">
        <DialogTitle>قیمت فروش {saleGood?.name || ""}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: "16px !important" }}>
          <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            قیمت تمام‌شده هر واحد: {formatToman(Number(saleGood?.cost_per_kg) || 0)} تومان
          </Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={salePriceMode}
            onChange={onSalePriceModeChange}
            sx={{
              "& .MuiToggleButton-root": {
                color: "var(--admin-text)",
                borderColor: "var(--admin-border)",
                "&.Mui-selected": {
                  bgcolor: "var(--admin-accent)",
                  color: "var(--admin-on-accent)",
                  "&:hover": { bgcolor: "var(--admin-accent-hover)" },
                },
              },
            }}
          >
            <ToggleButton value="percent">درصد</ToggleButton>
            <ToggleButton value="manual">دستی</ToggleButton>
          </ToggleButtonGroup>
          {/* <Typography sx={{ fontSize: 13, color: "var(--admin-text-muted)" }}>
            {salePriceMode === "percent"
              ? "۵۰ یعنی فروش ۵۰٪ بالاتر از قیمت تمام‌شده. همین درصد ذخیره می‌شود و بعد از تولید بعدی، اگر هزینه مواد عوض شود، فروش به‌روز می‌شود."
              : "عدد فروش را خودتان می‌گذارید و با تغییر قیمت تمام‌شده عوض نمی‌شود."}
          </Typography> */}
          <TextField
            label="درصد سود"
            value={salePercent}
            onChange={(e) => onSalePercentChange(e.target.value)}
            inputMode="decimal"
            sx={fieldSx}
            helperText={salePriceMode === "percent" ? "با ذخیره این درصد، فروش خودکار محاسبه می‌شود" : "با زدن درصد، حالت خودکار فعال می‌شود"}
          />
          <TextField
            label={`قیمت فروش هر ${materialUnitLabel(saleGood)} (تومان)`}
            value={salePrice}
            onChange={(e) => onSalePriceChange(e.target.value)}
            inputMode="numeric"
            sx={fieldSx}
            helperText={salePriceMode === "manual" ? "با ذخیره این مبلغ، قیمت ثابت می‌ماند" : "با تغییر مبلغ، حالت دستی فعال می‌شود"}
          />
          <FormControlLabel
            sx={{ m: 0, color: "var(--admin-text)" }}
            control={
              <Switch
                checked={roundSalePrice}
                onChange={(e) => onRoundSalePriceChange(e.target.checked)}
                sx={{
                  "& .MuiSwitch-switchBase.Mui-checked": { color: "var(--admin-accent)" },
                  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { backgroundColor: "var(--admin-accent)" },
                }}
              />
            }
            label="رند به نزدیک‌ترین هزار تومان"
          />
          {/* <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)", mt: -1 }}>
            {roundSalePrice
              ? salePriceMode === "percent"
                ? "بعد از هر تولید، اول درصد حساب می‌شود، بعد قیمت به نزدیک‌ترین هزار گرد می‌شود (۳۲۵۶۰ → ۳۳۰۰۰)."
                : "همین حالا رند می‌شود و با تولید بعدی عوض نمی‌شود."
              : "قیمت دقیق همان عدد محاسبه‌شده می‌ماند."}
          </Typography> */}
          {saleRawPrice > 0 && (
            <>
              {roundSalePrice && saleFinalPrice !== saleRawPrice && (
                <Typography sx={{ fontSize: 13, color: "var(--admin-text)", fontWeight: 700 }}>
                  بعد از رند: {formatToman(saleFinalPrice)} تومان
                </Typography>
              )}
              <Typography sx={{ fontSize: 13, color: "var(--admin-accent)", fontWeight: 700 }}>
                سود هر {materialUnitLabel(saleGood)}: {formatToman(saleFinalPrice - saleCost)} تومان
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaleGood(null)}>انصراف</Button>
          <Button disabled={saving} onClick={() => void saveSalePrice()} variant="contained" sx={{ backgroundColor: "var(--admin-accent)" }}>
            ذخیره قیمت
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!wasteTarget} onClose={() => setWasteTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>
          ثبت ضایعات {wasteTarget?.item.name || ""}
        </DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 1.5, pt: "16px !important" }}>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
            موجودی با FIFO از{" "}
            {wasteTarget?.kind === "raw_material" ? "لات‌های خرید ماده" : "بچ‌های تولید کالا"} کم می‌شود و هزینهٔ واقعی ضایعات ثبت می‌گردد.
          </Typography>
          <Typography sx={{ fontSize: 12, color: "var(--admin-text-muted)" }}>
            موجودی فعلی: {formatKg(Number(wasteTarget?.item.stock_kg) || 0)}{" "}
            {materialUnitLabel(wasteTarget?.item)}
          </Typography>
          <TextField
            size="small"
            label={isPieceMaterial(wasteTarget?.item) ? "تعداد" : materialQtyFieldLabel(wasteTarget?.item)}
            value={wasteQty}
            onChange={(e) => setWasteQty(e.target.value)}
            inputMode="decimal"
            sx={fieldSx}
          />
          <TextField
            size="small"
            label="توضیح (اختیاری)"
            value={wasteNote}
            onChange={(e) => setWasteNote(e.target.value)}
            multiline
            minRows={2}
            sx={fieldSx}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWasteTarget(null)}>انصراف</Button>
          <Button
            disabled={saving}
            onClick={() => void saveWaste()}
            variant="contained"
            sx={{ backgroundColor: "#ef6c00", "&:hover": { backgroundColor: "#e65100" } }}
          >
            ثبت ضایعات
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!materialUsage}
        onClose={() => setMaterialUsage(null)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { direction: "rtl" } }}
      >
        <DialogTitle sx={{ fontSize: 15, fontWeight: 700 }}>
          محل مصرف «{materialUsage?.material.name || ""}»
        </DialogTitle>
        <DialogContent sx={{ pt: "8px !important" }}>
          {materialUsage?.loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
              <CircularProgress size={28} />
            </Box>
          ) : !materialUsage?.goods.length ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13, py: 1 }}>
              این ماده در فرمول هیچ کالای تولیدی‌ای نیست.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <StyledTableCell align="center">کالا</StyledTableCell>
                    <StyledTableCell align="center">نوع</StyledTableCell>
                    <StyledTableCell align="center">مقدار در فرمول</StyledTableCell>
                    <StyledTableCell align="center" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {materialUsage.goods.map((good) => {
                    const line = (good.ingredient_costs || []).find(
                      (c) => Number(c.raw_material_id) === materialUsage.material.id,
                    );
                    const qty = line?.grams_per_kg;
                    const qtyUnit = isPieceMaterial(materialUsage.material) ? "عدد" : "گرم";
                    return (
                      <StyledTableRow key={good.id}>
                        <StyledTableCell align="center">
                          <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{good.name}</Typography>
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Chip
                            size="small"
                            label={isFinalProducedGood(good) ? "نهایی" : "نیمه‌ساخته"}
                            sx={{ height: 22, fontSize: 11 }}
                          />
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          {qty != null ? `${formatKg(qty)} ${qtyUnit}` : "—"}
                        </StyledTableCell>
                        <StyledTableCell align="center">
                          <Tooltip title="مشاهده فرمول">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setMaterialUsage(null);
                                if (canGoods) {
                                  setTab("goods");
                                  openEditGood(good);
                                }
                              }}
                              sx={{ ...actionBtnSx, color: "var(--admin-accent)" }}
                            >
                              <EditIcon sx={{ fontSize: 18 }} />
                            </IconButton>
                          </Tooltip>
                        </StyledTableCell>
                      </StyledTableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMaterialUsage(null)}>بستن</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} fullWidth maxWidth="xs">
        <DialogTitle>
          {deleteTarget?.kind === "waste" || deleteTarget?.kind === "production"
            ? "برگشت شود؟"
            : "حذف شود؟"}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {deleteTarget?.kind === "material"
              ? `ماده اولیه «${deleteTarget.item.name}» حذف شود؟`
              : deleteTarget?.kind === "good"
                ? `کالای «${deleteTarget.item.name}» حذف شود؟`
                : deleteTarget?.kind === "waste"
                  ? `ضایعات «${deleteTarget.item.item_name || ""}» برگشت بخورد و موجودی بازگردانده شود؟`
                  : deleteTarget?.kind === "production"
                    ? `بچ تولید #${deleteTarget.item.id} از «${deleteTarget.good.name}» برگشت بخورد؟ مواد اولیه و نیمه‌ساخته‌های مصرف‌شده به همان مقدار به انبار برمی‌گردند.`
                    : "این خرید انبار حذف شود؟"}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>انصراف</Button>
          <Button disabled={saving} onClick={() => void confirmDelete()} color="error" variant="contained">
            {deleteTarget?.kind === "waste" || deleteTarget?.kind === "production" ? "برگشت" : "حذف"}
          </Button>
        </DialogActions>
      </Dialog>

      <BulkRawMaterialInvoiceDialog
        open={bulkInvoiceOpen}
        materials={materials}
        onClose={() => setBulkInvoiceOpen(false)}
        onSuccess={() => {
          setBulkInvoiceOpen(false);
          void loadAll();
        }}
      />
    </Box>
  );
}

function EmptyHint({ title, text }: { title: string; text: string }) {
  return (
    <Card sx={{ backgroundColor: "var(--admin-surface)", border: "1px dashed var(--admin-border)", borderRadius: "16px" }}>
      <CardContent>
        <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{title}</Typography>
        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 14 }}>{text}</Typography>
      </CardContent>
    </Card>
  );
}
