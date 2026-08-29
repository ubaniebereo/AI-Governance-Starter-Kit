import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { RiskLevel } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length > 10 ? iso : iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const d = new Date(iso.length > 10 ? iso : iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

export function isOverdue(iso: string | null | undefined): boolean {
  const d = daysUntil(iso);
  return d !== null && d < 0;
}

export function isDueWithin(iso: string | null | undefined, days: number): boolean {
  const d = daysUntil(iso);
  return d !== null && d >= 0 && d <= days;
}

/** Tailwind class sets for risk levels, used consistently across the app. */
export const riskStyles: Record<RiskLevel, string> = {
  Low: "bg-emerald-50 text-emerald-800 border-emerald-300",
  Moderate: "bg-amber-50 text-amber-900 border-amber-300",
  High: "bg-orange-50 text-orange-900 border-orange-300",
  Critical: "bg-red-50 text-red-800 border-red-300",
};

export const riskSolid: Record<RiskLevel, string> = {
  Low: "bg-emerald-600",
  Moderate: "bg-amber-500",
  High: "bg-orange-600",
  Critical: "bg-red-700",
};

export const statusStyles: Record<string, string> = {
  Draft: "bg-slate-100 text-slate-700 border-slate-300",
  "Pending Review": "bg-amber-50 text-amber-900 border-amber-300",
  Approved: "bg-emerald-50 text-emerald-800 border-emerald-300",
  "Approved with Conditions": "bg-blue-50 text-blue-800 border-blue-300",
  Rejected: "bg-red-50 text-red-800 border-red-300",
  Retired: "bg-slate-100 text-slate-500 border-slate-300",
  Open: "bg-red-50 text-red-800 border-red-300",
  "In Progress": "bg-amber-50 text-amber-900 border-amber-300",
  Accepted: "bg-blue-50 text-blue-800 border-blue-300",
  Mitigated: "bg-emerald-50 text-emerald-800 border-emerald-300",
  Closed: "bg-slate-100 text-slate-600 border-slate-300",
  Implemented: "bg-emerald-50 text-emerald-800 border-emerald-300",
  "Partially Implemented": "bg-amber-50 text-amber-900 border-amber-300",
  Planned: "bg-blue-50 text-blue-800 border-blue-300",
  "Not Implemented": "bg-red-50 text-red-800 border-red-300",
  "Not Applicable": "bg-slate-100 text-slate-500 border-slate-300",
};

/** Serialize rows to CSV, quoting every field so embedded commas survive. */
export function toCSV(headers: string[], rows: (string | number | boolean | null)[][]): string {
  const escape = (v: string | number | boolean | null) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\r\n");
}

/** Minimal RFC4180-ish CSV parser sufficient for the documented import format. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
