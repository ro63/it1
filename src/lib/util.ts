export const uid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

export const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
export const faDigits = (v: string | number) => String(v).replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
export const faNum = (n: number) => faDigits(Math.round(n).toLocaleString("en-US"));
export const faDec = (n: number, f = 1) => faDigits(n.toLocaleString("en-US", { maximumFractionDigits: f, minimumFractionDigits: f }));

const toD = (d: Date | string) => (typeof d === "string" ? new Date(d) : d);
export const faDate = (d: Date | string) =>
  new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(toD(d));
export const faDateShort = (d: Date | string) =>
  new Intl.DateTimeFormat("fa-IR", { month: "2-digit", day: "2-digit" }).format(toD(d));
export const faDateLong = (d: Date | string) =>
  new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(toD(d));
export const faWeekday = (d: Date | string) => new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(toD(d));
export const faMonthName = (d: Date | string) => new Intl.DateTimeFormat("fa-IR", { month: "long" }).format(toD(d));
export const faTime = (d: Date | string) =>
  new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(toD(d));
export const faTimeS = (d: Date | string) =>
  new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(toD(d));

export const jalaliYear = (d: Date = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric" }).format(d));
export const jalaliMonth = (d: Date = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US-u-ca-persian", { month: "numeric" }).format(d));
export const jalaliDay = (d: Date = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US-u-ca-persian", { day: "numeric" }).format(d));

export const addDays = (n: number, from: Date = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return d.toISOString();
};
export const daysAgo = (n: number) => addDays(-n);
export const diffDays = (iso: string) => (new Date(iso).getTime() - Date.now()) / 86400000;
export const ageDays = (iso: string) => Math.floor(-diffDays(iso));

export const relTime = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "همین حالا";
  if (m < 60) return `${faNum(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${faNum(h)} ساعت پیش`;
  const dd = Math.floor(h / 24);
  if (dd < 30) return `${faNum(dd)} روز پیش`;
  return faDate(iso);
};

/** deterministic pseudo-random generator for stable seed data */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const avg = (a: number[]) => (a.length ? sum(a) / a.length : 0);
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function downloadCSV(filename: string, rows: Record<string, unknown>[], cols: { key: string; label: string }[]) {
  const head = cols.map((c) => c.label).join(",");
  const body = rows
    .map((r) =>
      cols
        .map((c) => {
          const v = r[c.key];
          const s = typeof v === "number" ? String(v) : String(v ?? "");
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n");
  const blob = new Blob(["\uFEFF" + head + "\n" + body], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename.endsWith(".csv") ? filename : filename + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

/** deterministic fake QR pattern for an equipment code (visual representation) */
export function qrMatrix(text: string, size = 21): boolean[][] {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const r = rng(h >>> 0);
  const m: boolean[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => r() > 0.52));
  const finder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const ring = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        m[oy + y][ox + x] = ring || core;
      }
    for (let i = -1; i < 8; i++) {
      const yy = oy + i, xx1 = ox - 1, xx2 = ox + 7;
      if (m[yy]) {
        if (xx1 >= 0) m[yy][xx1] = false;
        if (xx2 < size) m[yy][xx2] = false;
      }
      if (m[oy - 1] && ox + i >= 0 && ox + i < size) m[oy - 1][ox + i] = false;
      if (m[oy + 7] && ox + i >= 0 && ox + i < size) m[oy + 7][ox + i] = false;
    }
  };
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  return m;
}
