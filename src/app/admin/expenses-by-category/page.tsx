"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import PrintIcon from "@mui/icons-material/Print";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import ClearIcon from "@mui/icons-material/Clear";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "react-multi-date-picker/styles/layouts/mobile.css";
import { apiRequestError } from "@/app/lib/apiRequestError/client";
import tokenCode from "@/app/coponent/tokenCode";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

type FilterMode = "today" | "week" | "month" | "year" | "range";

interface CategoryNode {
  id: number;
  parent_id: number | null;
  code: string;
  name: string;
  level: string;
  kind: string;
  amount: number;
  count: number;
  direct_amount: number;
  direct_count: number;
  outside_total?: boolean;
  note?: string;
  children: CategoryNode[];
}

interface CategoryExpenseItem {
  id: number;
  source?: "expense" | "invoice";
  title: string;
  amount: number;
  type: string | null;
  date: string;
  user_name: string | null;
  accounting_account_id: number;
  accounting_account: { id: number; code: string; name: string } | null;
}

const LIST_PAGE_SIZE = 20;

interface CategoryReport {
  tree: CategoryNode[];
  total_amount: number;
  total_count: number;
  items: CategoryExpenseItem[];
  items_total?: number;
  selected_account: {
    id: number;
    code: string;
    name: string;
    amount: number;
    count: number;
  } | null;
}

const formatNumber = (num: number) => new Intl.NumberFormat("fa-IR").format(num);

const FILTER_LABEL: Record<FilterMode, string> = {
  today: "امروز",
  week: "این هفته",
  month: "ماه جاری",
  year: "سال جاری",
  range: "بازه انتخابی",
};

const FILTER_CHIPS: Array<{ value: FilterMode; label: string }> = [
  { value: "today", label: "روزانه" },
  { value: "week", label: "هفتگی" },
  { value: "month", label: "ماهانه" },
  { value: "year", label: "سالانه" },
];

function flattenTree(
  nodes: CategoryNode[],
  depth = 0,
): Array<CategoryNode & { depth: number }> {
  const rows: Array<CategoryNode & { depth: number }> = [];
  for (const node of nodes) {
    rows.push({ ...node, depth });
    if (node.children?.length) rows.push(...flattenTree(node.children, depth + 1));
  }
  return rows;
}

function categoryLabelOf(item: CategoryExpenseItem) {
  if (!item.accounting_account) return "—";
  return item.accounting_account.name;
}

function escapePrintHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function printHtml(html: string) {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.onload = () => {
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) return;
    frameWindow.focus();
    const cleanup = () => iframe.remove();
    frameWindow.addEventListener("afterprint", cleanup, { once: true });
    frameWindow.print();
    setTimeout(cleanup, 1500);
  };
  document.body.appendChild(iframe);
  iframe.srcdoc = html;
}

function treeLineColor(kind: string) {
  return kind === "expense" ? "#c62828" : "#1565c0";
}

function CategoryTreeNode({
  node,
  depth,
  selectedId,
  onSelect,
}: {
  node: CategoryNode;
  depth: number;
  selectedId: number | null;
  onSelect: (node: CategoryNode) => void;
}) {
  const hasChildren = node.children.length > 0;
  const selected = selectedId === node.id;
  const color = node.kind === "expense" ? "#e53935" : "#1e88e5";
  const line = treeLineColor(node.kind);

  return (
    <Box>
      <Box
        onClick={() => onSelect(node)}
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          py: depth === 0 ? 0.7 : 0.45,
          px: 0.9,
          mb: 0.35,
          borderRadius: "8px",
          cursor: "pointer",
          bgcolor: selected ? `${color}22` : depth === 0 ? `${color}12` : "var(--admin-surface)",
          border: selected ? `1px solid ${color}` : "1px solid var(--admin-border)",
          borderInlineStart: `${depth === 0 ? 4 : 3}px solid ${color}`,
          "&:hover": { bgcolor: `${color}14` },
          ...(depth > 0
            ? {
                "&::before": {
                  content: '""',
                  position: "absolute",
                  insetInlineStart: -15,
                  top: "50%",
                  width: 15,
                  borderTop: `2px solid ${line}`,
                },
              }
            : {}),
        }}
      >
        <Typography
          sx={{
            color,
            fontWeight: 700,
            fontSize: 11,
            fontFamily: "monospace",
            bgcolor: `${color}14`,
            px: 0.6,
            borderRadius: "5px",
            direction: "ltr",
            flexShrink: 0,
          }}
        >
          {node.code}
        </Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              color: "var(--admin-text)",
              fontSize: depth === 0 ? 13 : 12,
              fontWeight: selected || depth === 0 ? 800 : hasChildren ? 700 : 500,
              lineHeight: 1.35,
            }}
            title={`${node.code} ${node.name}`}
          >
            {node.name}
          </Typography>
          {node.note ? (
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 10, lineHeight: 1.4, mt: 0.2 }}>
              {node.note}
            </Typography>
          ) : null}
        </Box>
        <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, whiteSpace: "nowrap" }}>
          {formatNumber(node.count)} مورد
        </Typography>
        <Typography
          sx={{
            color: node.amount > 0 ? color : "var(--admin-text-muted)",
            fontWeight: 800,
            fontSize: 12,
            whiteSpace: "nowrap",
            minWidth: 88,
            textAlign: "left",
          }}
        >
          {formatNumber(node.amount)}
        </Typography>
      </Box>
      {hasChildren && (
        <Box
          sx={{
            marginInlineStart: "16px",
            paddingInlineStart: "15px",
            borderInlineStart: `2px solid ${line}`,
            mb: 0.5,
          }}
        >
          {node.children.map((child) => (
            <CategoryTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}

function printExpenseList(input: {
  periodLabel: string;
  categoryLabel: string;
  totalAmount: number;
  items: CategoryExpenseItem[];
}) {
  const rows = input.items
    .map(
      (item) => `<tr>
        <td style="text-align:right">${escapePrintHtml(item.date || "")}</td>
        <td style="text-align:right">${escapePrintHtml(item.title || "")}</td>
        <td style="text-align:right">${escapePrintHtml(categoryLabelOf(item))}</td>
        <td style="text-align:right">${escapePrintHtml(item.user_name || "—")}</td>
        <td style="text-align:left">${formatNumber(item.amount)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>لیست هزینه‌ها</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 16px; }
    h1 { font-size: 16px; margin: 0 0 6px; }
    .meta { font-size: 12px; color: #555; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ccc; padding: 6px 8px; }
    th { background: #f3f5f8; }
    tfoot td { font-weight: 800; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>لیست هزینه‌ها</h1>
  <div class="meta">بازه: ${escapePrintHtml(input.periodLabel)} · ${escapePrintHtml(input.categoryLabel)}</div>
  <table>
    <thead>
      <tr>
        <th>تاریخ</th>
        <th>عنوان</th>
        <th>دسته‌بندی</th>
        <th>ثبت‌کننده</th>
        <th>مبلغ</th>
      </tr>
    </thead>
    <tbody>${rows || `<tr><td colspan="5" style="text-align:center">موردی نیست</td></tr>`}</tbody>
    <tfoot>
      <tr>
        <td colspan="4" style="text-align:right">مجموع</td>
        <td style="text-align:left">${formatNumber(input.totalAmount)}</td>
      </tr>
    </tfoot>
  </table>
</body>
</html>`;

  printHtml(html);
}

function renderPrintTree(nodes: CategoryNode[], depth = 0): string {
  return nodes
    .map((node) => {
      const color = treeLineColor(node.kind);
      const children = node.children?.length ? renderPrintTree(node.children, depth + 1) : "";
      return `<div class="node">
        <div class="row${depth === 0 ? " root" : ""}" style="border-right-color:${color}">
          <span class="code">${escapePrintHtml(node.code)}</span>
          <span class="name">${escapePrintHtml(node.name)}${node.note ? `<div style="font-size:10px;color:#555;font-weight:500">${escapePrintHtml(node.note)}</div>` : ""}</span>
          <span class="count">${formatNumber(node.count)} مورد</span>
          <span class="amount">${formatNumber(node.amount)}</span>
        </div>
        ${children ? `<div class="children" style="border-right-color:${color}">${children}</div>` : ""}
      </div>`;
    })
    .join("");
}

function printCategoryTree(input: {
  periodLabel: string;
  totalAmount: number;
  totalCount: number;
  tree: CategoryNode[];
}) {
  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>خلاصه هزینه به تفکیک شاخه</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    h1 { font-size: 16px; margin: 0 0 6px; }
    .meta { font-size: 12px; color: #444; margin-bottom: 12px; }
    .summary { display: flex; justify-content: space-between; gap: 12px; border: 1px solid #bbb; padding: 8px 10px; margin-bottom: 14px; font-size: 13px; font-weight: 700; }
    .node { position: relative; }
    .row { display: flex; align-items: center; gap: 8px; position: relative; border: 1px solid #cfcfcf; border-right: 4px solid #c62828; border-radius: 4px; padding: 5px 8px; margin: 0 0 4px; }
    .row.root { background: #f6f6f6; font-weight: 800; }
    .code { font-family: Consolas, monospace; direction: ltr; min-width: 52px; font-weight: 700; }
    .name { flex: 1; }
    .count { color: #555; font-size: 11px; white-space: nowrap; }
    .amount { min-width: 90px; text-align: left; font-weight: 800; white-space: nowrap; }
    .children { margin-right: 16px; padding-right: 14px; border-right: 2px solid #888; }
    .children > .node > .row::before { content: ""; position: absolute; right: -16px; top: 50%; width: 16px; border-top: 2px solid #888; }
    @media print { body { padding: 0; } .row { break-inside: avoid; } }
  </style>
</head>
<body>
  <h1>خلاصه هزینه به تفکیک شاخه</h1>
  <div class="meta">بازه: ${escapePrintHtml(input.periodLabel)} · درخت کامل و باز · مبالغ به تومان</div>
  <div class="summary">
    <span>جمع کل</span>
    <span>${formatNumber(input.totalCount)} مورد · ${formatNumber(input.totalAmount)} تومان</span>
  </div>
  ${renderPrintTree(input.tree) || `<div>دسته‌ای نیست</div>`}
</body>
</html>`;

  printHtml(html);
}

async function downloadCategoryExcel(input: {
  periodLabel: string;
  categoryLabel: string;
  totalAmount: number;
  totalCount: number;
  treeRows: Array<CategoryNode & { depth: number }>;
  items: CategoryExpenseItem[];
}) {
  const XLSX = await import("xlsx");

  const summaryRows: Array<Array<string | number>> = [
    ["گزارش هزینه به تفکیک دسته"],
    ["بازه", input.periodLabel],
    ["دسته", input.categoryLabel],
    ["جمع مبلغ (تومان)", Math.round(input.totalAmount)],
    ["تعداد", input.totalCount],
    [],
    ["کد", "نام دسته", "تعداد", "مبلغ (تومان)"],
  ];
  for (const row of input.treeRows) {
    summaryRows.push([
      row.code,
      `${"  ".repeat(row.depth)}${row.name}${row.note ? ` — ${row.note}` : ""}`,
      row.count,
      Math.round(row.amount),
    ]);
  }

  const itemRows: Array<Array<string | number>> = [
    ["تاریخ", "عنوان", "دسته‌بندی", "ثبت‌کننده", "مبلغ (تومان)"],
  ];
  for (const item of input.items) {
    itemRows.push([
      item.date || "",
      item.title || "",
      categoryLabelOf(item),
      item.user_name || "",
      Math.round(item.amount),
    ]);
  }

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  const itemsSheet = XLSX.utils.aoa_to_sheet(itemRows);
  const book = XLSX.utils.book_new();
  book.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(book, summarySheet, "گزارش دسته");
  XLSX.utils.book_append_sheet(book, itemsSheet, "لیست هزینه‌ها");
  XLSX.writeFile(book, `هزینه-تفکیک-دسته-${Date.now()}.xlsx`);
}

export default function ExpensesByCategoryPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CategoryReport | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("month");
  const [dateRange, setDateRange] = useState<any[]>([]);
  const [selectedNode, setSelectedNode] = useState<CategoryNode | null>(null);
  const [listItems, setListItems] = useState<CategoryExpenseItem[]>([]);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);

  const buildUrl = useCallback(
    (accountId?: number | null, offset = 0, limit = LIST_PAGE_SIZE) => {
      const params: string[] = [];
      if (filterMode === "range" && dateRange.length === 2) {
        const from_date = {
          year: dateRange[0].year,
          month: dateRange[0].month.number,
          day: dateRange[0].day,
        };
        const to_date = {
          year: dateRange[1].year,
          month: dateRange[1].month.number,
          day: dateRange[1].day,
        };
        params.push(
          `filter=range&from_date=${encodeURIComponent(JSON.stringify(from_date))}&to_date=${encodeURIComponent(JSON.stringify(to_date))}`,
        );
      } else {
        params.push(`filter=${filterMode === "range" ? "month" : filterMode}`);
      }
      if (accountId) params.push(`account_id=${accountId}`);
      params.push(`items_offset=${offset}`);
      params.push(`items_limit=${limit}`);
      return `/api/expenses-by-category?${params.join("&")}`;
    },
    [filterMode, dateRange],
  );

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setListItems([]);
    setItemsTotal(0);
    const token = tokenCode();
    try {
      const res = await apiRequestError("Get", {}, {}, buildUrl(selectedNode?.id ?? null), true, true, token);
      if (res.hasError) {
        let message = "خطا در دریافت گزارش";
        try {
          message = JSON.parse(res.errorText)?.message || message;
        } catch {
          /* ignore */
        }
        toast.error(message);
        return;
      }
      const report = res as CategoryReport;
      setData(report);
      setListItems(Array.isArray(report.items) ? report.items : []);
      setItemsTotal(Number(report.items_total ?? report.items?.length ?? 0));
      if (selectedNode && report.selected_account) {
        setSelectedNode((prev) =>
          prev
            ? {
                ...prev,
                amount: report.selected_account!.amount,
                count: report.selected_account!.count,
                name: report.selected_account!.name,
                code: report.selected_account!.code,
              }
            : prev,
        );
      }
    } catch {
      toast.error("خطا در دریافت گزارش دسته‌بندی هزینه‌ها");
    } finally {
      setLoading(false);
    }
  }, [buildUrl, selectedNode?.id]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const loadMoreItems = useCallback(async () => {
    if (loading || loadingMore || listItems.length >= itemsTotal) return;
    setLoadingMore(true);
    const token = tokenCode();
    try {
      const res = await apiRequestError(
        "Get",
        {},
        {},
        buildUrl(selectedNode?.id ?? null, listItems.length, LIST_PAGE_SIZE),
        true,
        true,
        token,
      );
      if (res.hasError) return;
      const report = res as CategoryReport;
      const next = Array.isArray(report.items) ? report.items : [];
      setItemsTotal(Number(report.items_total ?? itemsTotal));
      setListItems((prev) => {
        const seen = new Set(prev.map((item) => `${item.source || "expense"}-${item.id}`));
        return [...prev, ...next.filter((item) => !seen.has(`${item.source || "expense"}-${item.id}`))];
      });
    } finally {
      setLoadingMore(false);
    }
  }, [buildUrl, itemsTotal, listItems.length, loading, loadingMore, selectedNode?.id]);

  const fetchAllItems = useCallback(async () => {
    if (listItems.length >= itemsTotal) return listItems;
    const token = tokenCode();
    const res = await apiRequestError(
      "Get",
      {},
      {},
      buildUrl(selectedNode?.id ?? null, 0, 0),
      true,
      true,
      token,
    );
    if (res.hasError) return listItems;
    const report = res as CategoryReport;
    return Array.isArray(report.items) ? report.items : listItems;
  }, [buildUrl, itemsTotal, listItems, selectedNode?.id]);

  const handleSelectNode = (node: CategoryNode) => {
    setSelectedNode((prev) => (prev?.id === node.id ? null : node));
    setTimeout(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const handleResetPeriod = () => {
    setDateRange([]);
    setFilterMode("month");
    setSelectedNode(null);
  };

  const treeRows = useMemo(() => flattenTree(data?.tree || []), [data?.tree]);
  const items = listItems;
  const periodLabel =
    filterMode === "range" && dateRange.length === 2
      ? `${dateRange[0].year}/${dateRange[0].month.number}/${dateRange[0].day} تا ${dateRange[1].year}/${dateRange[1].month.number}/${dateRange[1].day}`
      : FILTER_LABEL[filterMode];
  const categoryLabel = selectedNode ? selectedNode.name : "همه دسته‌ها";
  const reportTotalAmount = selectedNode ? selectedNode.amount : data?.total_amount || 0;
  const reportTotalCount = selectedNode ? selectedNode.count : data?.total_count || 0;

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
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, gap: 1, flexWrap: "wrap" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <AccountTreeIcon sx={{ color: "var(--admin-accent)", fontSize: 22 }} />
          <Typography sx={{ color: "var(--admin-text)", fontSize: 16, fontWeight: 700 }}>
            هزینه به تفکیک دسته
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintIcon />}
            disabled={!data || loading}
            onClick={() => {
              void fetchAllItems().then((allItems) =>
                printExpenseList({
                  periodLabel,
                  categoryLabel,
                  totalAmount: reportTotalAmount,
                  items: allItems,
                }),
              );
            }}
            sx={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          >
            پرینت لیست
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintIcon />}
            disabled={!data?.tree?.length || loading}
            onClick={() =>
              printCategoryTree({
                periodLabel,
                totalAmount: data?.total_amount || 0,
                totalCount: data?.total_count || 0,
                tree: data?.tree || [],
              })
            }
            sx={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          >
            پرینت درخت
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<FileDownloadIcon />}
            disabled={!data || loading}
            onClick={() => {
              void (async () => {
                try {
                  await downloadCategoryExcel({
                    periodLabel,
                    categoryLabel,
                    totalAmount: reportTotalAmount,
                    totalCount: reportTotalCount,
                    treeRows,
                    items: await fetchAllItems(),
                  });
                  toast.success("فایل اکسل آماده شد");
                } catch {
                  toast.error("خطا در ساخت فایل اکسل");
                }
              })();
            }}
            sx={{ bgcolor: "var(--admin-accent)", "&:hover": { bgcolor: "var(--admin-accent-hover)" } }}
          >
            اکسل
          </Button>
        </Box>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: "14px",
          bgcolor: "var(--admin-surface)",
          border: "1px solid var(--admin-border)",
        }}
      >
        <Box>
          <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 13, mb: 1 }}>
            فیلتر زمانی
          </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mb: 1.25 }}>
              {FILTER_CHIPS.map((chip) => {
                const active = filterMode === chip.value && dateRange.length !== 2;
                return (
                  <Chip
                    key={chip.value}
                    size="small"
                    label={chip.label}
                    onClick={() => {
                      setFilterMode(chip.value);
                      setDateRange([]);
                    }}
                    sx={{
                      bgcolor: active ? "var(--admin-accent)" : "var(--admin-surface-alt)",
                      color: active ? "#fff" : "var(--admin-text)",
                      fontWeight: 600,
                      height: 28,
                    }}
                  />
                );
              })}
              {(filterMode !== "month" || dateRange.length > 0 || selectedNode) && (
                <Chip
                  size="small"
                  icon={<ClearIcon sx={{ fontSize: "14px !important" }} />}
                  label="پاک کردن"
                  onClick={handleResetPeriod}
                  sx={{ bgcolor: "var(--admin-error-bg)", color: "var(--admin-error)", fontWeight: 600, height: 28 }}
                />
              )}
            </Box>
            <DatePicker
              range
              value={dateRange}
              onChange={(dates: any) => {
                setDateRange(dates || []);
                if (dates?.length === 2) setFilterMode("range");
              }}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-center"
              style={{
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "var(--admin-surface-alt)",
                width: "100%",
                border: "1px solid var(--admin-border)",
              }}
              className="rmdp-mobile"
              placeholder="از تاریخ — تا تاریخ"
            />
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11, mt: 0.75 }}>
              بازه: {periodLabel}
              {selectedNode ? ` · دسته: ${selectedNode.name}` : ""}
            </Typography>
        </Box>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: "14px",
          bgcolor: "var(--admin-surface)",
          border: "1px solid var(--admin-border)",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1, flexWrap: "wrap" }}>
          <Box>
            <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 14 }}>
              درخت دسته‌ها
            </Typography>
            <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 11 }}>
              همه شاخه‌ها باز است · مبلغ هر شاخه جمع خودش و زیرشاخه‌هاست · ۶۱۳ مصرف اعتبار وفاداری است و داخل جمع کل نیست
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintIcon />}
            disabled={!data?.tree?.length || loading}
            onClick={() =>
              printCategoryTree({
                periodLabel,
                totalAmount: data?.total_amount || 0,
                totalCount: data?.total_count || 0,
                tree: data?.tree || [],
              })
            }
            sx={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          >
            پرینت درخت
          </Button>
        </Box>
        {loading && !data ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress size={22} sx={{ color: "var(--admin-accent)" }} />
          </Box>
        ) : !data?.tree?.length ? (
          <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12, textAlign: "center", py: 2 }}>
            دسته‌ای نیست
          </Typography>
        ) : (
          data.tree.map((node) => (
            <CategoryTreeNode
              key={node.id}
              node={node}
              depth={0}
              selectedId={selectedNode?.id ?? null}
              onSelect={handleSelectNode}
            />
          ))
        )}
      </Paper>

      {loading && !data ? (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "30vh" }}>
          <CircularProgress sx={{ color: "var(--admin-accent)" }} />
        </Box>
      ) : data ? (
        <>
          <Paper
            elevation={0}
            sx={{
              p: 1.75,
              mb: 2,
              borderRadius: "14px",
              background: "linear-gradient(135deg, var(--admin-accent) 0%, var(--admin-accent-hover) 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
              <Box sx={{ bgcolor: "rgba(255,255,255,0.2)", borderRadius: "10px", p: 0.9, display: "flex" }}>
                <AttachMoneyIcon sx={{ color: "#fff", fontSize: 20 }} />
              </Box>
              <Box>
                <Typography sx={{ color: "#fff", fontSize: 12, opacity: 0.9 }}>
                  {selectedNode?.outside_total
                    ? `جمع ${selectedNode.name} · جدا از جمع هزینه‌ها`
                    : selectedNode
                      ? `جمع ${selectedNode.name}`
                      : "جمع کل هزینه‌ها"}
                </Typography>
                <Typography sx={{ color: "#fff", fontSize: 20, fontWeight: 800 }}>
                  {formatNumber(reportTotalAmount)}
                  <Box component="span" sx={{ fontSize: 12, fontWeight: 500, mr: 0.75 }}>
                    تومان
                  </Box>
                </Typography>
              </Box>
            </Box>
            <Chip
              label={`${formatNumber(reportTotalCount)} مورد`}
              sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "#fff", fontWeight: 700 }}
            />
          </Paper>

          <Paper
            ref={listRef}
            elevation={0}
            sx={{
              p: 2,
              borderRadius: "14px",
              bgcolor: "var(--admin-surface)",
              border: "1px solid var(--admin-border)",
              position: "relative",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
              <Box>
                <Typography sx={{ color: "var(--admin-text)", fontWeight: 700, fontSize: 15 }}>
                  لیست هزینه‌ها
                </Typography>
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                  {loading
                    ? `${categoryLabel} · در حال بارگذاری...`
                    : `${categoryLabel} · نمایش ${formatNumber(items.length)} از ${formatNumber(itemsTotal)} · جمع: ${formatNumber(reportTotalAmount)} تومان`}
                </Typography>
              </Box>
              {selectedNode && (
                <Button size="small" disabled={loading} onClick={() => setSelectedNode(null)} sx={{ color: "var(--admin-accent)" }}>
                  نمایش همه
                </Button>
              )}
            </Box>

            {loading ? (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1.25,
                  py: 6,
                  minHeight: 180,
                  border: "1px solid var(--admin-border)",
                  borderRadius: "10px",
                  bgcolor: "var(--admin-surface-alt)",
                }}
              >
                <CircularProgress size={32} sx={{ color: "var(--admin-accent)" }} />
                <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13 }}>
                  در حال بارگذاری لیست هزینه‌ها...
                </Typography>
              </Box>
            ) : items.length === 0 ? (
              <Typography sx={{ color: "var(--admin-text-muted)", fontSize: 13, py: 3, textAlign: "center" }}>
                هزینه‌ای برای نمایش نیست
              </Typography>
            ) : (
              <TableContainer
                ref={listScrollRef}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) {
                    void loadMoreItems();
                  }
                }}
                sx={{
                  maxHeight: { xs: 420, md: 520 },
                  overflow: "auto",
                  border: "1px solid var(--admin-border)",
                  borderRadius: "10px",
                }}
              >
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, bgcolor: "var(--admin-surface)" }}>تاریخ</TableCell>
                      <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, bgcolor: "var(--admin-surface)" }}>عنوان</TableCell>
                      <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, bgcolor: "var(--admin-surface)" }}>دسته‌بندی</TableCell>
                      <TableCell sx={{ color: "var(--admin-text)", fontWeight: 700, bgcolor: "var(--admin-surface)" }}>ثبت‌کننده</TableCell>
                      <TableCell align="left" sx={{ color: "var(--admin-text)", fontWeight: 700, bgcolor: "var(--admin-surface)" }}>
                        مبلغ
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={`${item.source || "expense"}-${item.id}`} hover>
                        <TableCell sx={{ color: "var(--admin-text)", whiteSpace: "nowrap" }}>{item.date}</TableCell>
                        <TableCell sx={{ color: "var(--admin-text)" }}>{item.title}</TableCell>
                        <TableCell sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                          {categoryLabelOf(item)}
                        </TableCell>
                        <TableCell sx={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                          {item.user_name || "—"}
                        </TableCell>
                        <TableCell align="left" sx={{ color: "#e53935", fontWeight: 700, whiteSpace: "nowrap" }}>
                          {formatNumber(item.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell colSpan={4} sx={{ color: "var(--admin-text)", fontWeight: 800 }}>
                        {loadingMore ? "در حال بارگذاری..." : "مجموع کل"}
                      </TableCell>
                      <TableCell align="left" sx={{ color: "var(--admin-accent)", fontWeight: 800, whiteSpace: "nowrap" }}>
                        {formatNumber(reportTotalAmount)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </>
      ) : (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "30vh" }}>
          <Typography sx={{ color: "var(--admin-text)", fontSize: 16 }}>داده‌ای برای نمایش وجود ندارد</Typography>
        </Box>
      )}

      <ToastContainer autoClose={3000} style={{ marginBottom: "76px", borderRadius: "15px" }} position="bottom-right" />
    </Box>
  );
}
