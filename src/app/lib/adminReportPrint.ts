import { FetchWithJwtClient } from "@/app/coponent/fetchWithJwtClient";
import tokenCode from "@/app/coponent/tokenCode";

function escapePrintHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatAdminPrintNumber(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

export type AdminReportPrintInput = {
  title: string;
  subtitle?: string;
  summary?: Array<{ label: string; value: string }>;
  columns: string[];
  rows: Array<Array<string | number | null | undefined>>;
  landscape?: boolean;
  emptyText?: string;
  afterTableHtml?: string;
};

function cellText(value: string | number | null | undefined) {
  if (value == null || value === "") return "—";
  return String(value);
}

export function printAdminReport(input: AdminReportPrintInput) {
  if (typeof document === "undefined") return;

  const head = input.columns.map((col) => `<th>${escapePrintHtml(col)}</th>`).join("");
  const body =
    input.rows.length === 0
      ? `<tr><td colspan="${Math.max(input.columns.length, 1)}">${escapePrintHtml(
          input.emptyText || "داده‌ای نیست",
        )}</td></tr>`
      : input.rows
          .map((row) => {
            const cells = input.columns
              .map((_, index) => `<td>${escapePrintHtml(cellText(row[index]))}</td>`)
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");

  const summary =
    input.summary && input.summary.length > 0
      ? `<div class="summary">${input.summary
          .map(
            (item) =>
              `<div><span>${escapePrintHtml(item.label)}</span><strong>${escapePrintHtml(
                item.value,
              )}</strong></div>`,
          )
          .join("")}</div>`
      : "";

  const pageSize = input.landscape ? "A4 landscape" : "A4 portrait";
  const printedAt = new Date().toLocaleDateString("fa-IR");
  const fontUrl = `${window.location.origin}/fonts/Iranian%20Sans.ttf`;

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapePrintHtml(input.title)}</title>
  <style>
    @font-face {
      font-family: "IRANSans";
      src: url("${fontUrl}") format("truetype");
      font-weight: 100 900;
      font-style: normal;
      font-display: block;
    }
    @page { size: ${pageSize}; margin: 10mm; }
    body { font-family: "IRANSans", "Iranian Sans", Tahoma, Arial, sans-serif; color: #111; padding: 8px; }
    svg, svg text { font-family: "IRANSans", "Iranian Sans", Tahoma, Arial, sans-serif; }
    h1 { font-size: 16px; margin: 0 0 4px; }
    .meta { font-size: 11px; color: #555; margin-bottom: 10px; }
    .summary { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; margin-bottom: 12px; }
    .summary div { border: 1px solid #ddd; border-radius: 6px; padding: 6px 8px; display: flex; justify-content: space-between; gap: 8px; }
    .summary span { font-size: 11px; color: #555; }
    .summary strong { font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #bbb; padding: 5px 6px; text-align: center; word-wrap: break-word; }
    th { background: #f0f2f5; font-weight: 700; }
    td:nth-child(2), th:nth-child(2) { text-align: right; }
    .print-chart { margin-top: 14px; border: 1px solid #bbb; border-radius: 6px; padding: 10px 12px; page-break-inside: avoid; break-inside: avoid; }
    @media print {
      * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <h1>${escapePrintHtml(input.title)}</h1>
  <div class="meta">${escapePrintHtml(input.subtitle || "مبالغ به تومان")} · ${escapePrintHtml(printedAt)}</div>
  ${summary}
  <table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>
  ${input.afterTableHtml || ""}
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;border:0;opacity:0;pointer-events:none;z-index:-1";
  const cleanup = () => window.setTimeout(() => iframe.remove(), 400);
  let started = false;
  iframe.onload = () => {
    if (started) return;
    started = true;
    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      cleanup();
      return;
    }
    const done = () => {
      frameWindow.removeEventListener("afterprint", done);
      cleanup();
    };
    const triggerPrint = () => {
      frameWindow.addEventListener("afterprint", done);
      frameWindow.focus();
      frameWindow.print();
      window.setTimeout(cleanup, 60_000);
    };
    const fontsReady = frameWindow.document?.fonts?.ready;
    if (fontsReady) {
      void Promise.race([
        fontsReady,
        new Promise((resolve) => window.setTimeout(resolve, 600)),
      ]).then(triggerPrint);
    } else {
      triggerPrint();
    }
  };
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
}

export async function fetchAdminPrintRows(url: string): Promise<unknown[]> {
  const token = tokenCode();
  const separator = url.includes("?") ? "&" : "?";
  const res = await FetchWithJwtClient("GET", `${url}${separator}page=1&per_page=300`, token);
  if (!res || (typeof res === "object" && (res as { hasError?: boolean }).hasError)) return [];
  if (Array.isArray(res)) return res;
  const data = (res as { data?: unknown }).data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)) {
    return (data as { data: unknown[] }).data;
  }
  return [];
}
