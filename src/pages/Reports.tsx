import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, List, PieChart as PieIcon, Download, Printer, Bookmark, Trash2, X, Filter, Info } from "lucide-react";
import { useStore } from "../state/store";
import { HISTORY } from "../data/seed";
import { SmartChart, Gauge, CHART_COLORS } from "../components/charts";
import type { ChartKind } from "../components/charts";
import { Badge, EmptyState, Pager, SearchBox, Tabs, SectionTitle } from "./shared";
import { downloadCSV, faDate, faNum, faDigits, relTime, avg, sum } from "../lib/util";
import type { ReportDef, Row } from "../lib/types";

const PRESETS: [string, string, number, number][] = [
  ["all", "همه زمان‌ها", -9999, 9999],
  ["today", "امروز", 0, 1],
  ["yesterday", "دیروز", 1, 2],
  ["thisweek", "هفته جاری", 0, 7],
  ["lastweek", "هفته قبل", 7, 14],
  ["thismonth", "ماه جاری", 0, 30],
  ["lastmonth", "ماه قبل", 30, 60],
  ["m3", "سه ماه اخیر", 0, 90],
  ["m6", "شش ماه اخیر", 0, 180],
  ["thisyear", "سال جاری", 0, 365],
  ["lastyear", "سال قبل", 365, 730],
];

const KINDS: { id: ChartKind | "gauge" | "kpi"; fa: string }[] = [
  { id: "bar", fa: "میله‌ای" }, { id: "line", fa: "خطی" }, { id: "area", fa: "سطحی" },
  { id: "pie", fa: "دایره‌ای" }, { id: "doughnut", fa: "حلقه‌ای" }, { id: "gauge", fa: "سنجشگر" }, { id: "kpi", fa: "KPI" },
];

interface SavedChart { id: string; name: string; reportId: string; groupBy: string; metric: string; agg: "sum" | "avg" | "count"; kind: string; }
const SC_KEY = "nipco_saved_charts";
const loadSaved = (): SavedChart[] => { try { return JSON.parse(localStorage.getItem(SC_KEY) ?? "[]"); } catch { return []; } };

export default function Reports() {
  const { db } = useStore();
  const [selId, setSelId] = useState("mttr");

  const defs = useMemo<ReportDef[]>(() => {
    const em = HISTORY.emRows as Array<Record<string, number | string>>;
    const pm = HISTORY.pmRows as Array<Record<string, number | string>>;
    const months = [...new Set(em.map((r) => r.month as string))];

    const aggByMonth = months.map((m, i) => {
      const rows = em.filter((r) => r.month === m);
      const pms = pm.filter((r) => r.month === m);
      const mttr = avg(rows.map((r) => Number(r.mttr)));
      const down = sum(rows.map((r) => Number(r.downtime)));
      const done = pms.filter((r) => r.status === "انجام شد").length;
      return {
        month: m, order: i, date: rows[0]?.date as string,
        emCount: rows.length, repairH: +sum(rows.map((r) => Number(r.mttr))).toFixed(1),
        mttr: +mttr.toFixed(1), downtime: +down.toFixed(1),
        runHours: 24 * 30 * 8, mtbf: +(24 * 30 * 8 / Math.max(1, rows.length)).toFixed(0),
        pmPlanned: pms.length, pmDone: done, pmCompliance: pms.length ? Math.round((done / pms.length) * 100) : 0,
      };
    });

    return [
      { id: "mttr", title: "گزارش MTTR", category: "شاخص‌ها", desc: "میانگین زمان تعمیر به تفکیک ماه", hasDate: true, kpiFormula: "MTTR = Σ زمان تعمیر ÷ تعداد خرابی‌ها",
        columns: [{ key: "month", label: "ماه" }, { key: "emCount", label: "تعداد خرابی", numeric: true }, { key: "repairH", label: "ساعت تعمیر", numeric: true }, { key: "mttr", label: "MTTR (ساعت)", numeric: true }, { key: "downtime", label: "توقف کل", numeric: true }],
        rows: aggByMonth, groupKeys: ["month"], defaultGroup: "month", defaultMetric: "mttr" },
      { id: "mtbf", title: "گزارش MTBF", category: "شاخص‌ها", desc: "میانگین زمان بین خرابی‌ها", hasDate: true, kpiFormula: "MTBF = زمان کارکرد ÷ تعداد خرابی‌ها",
        columns: [{ key: "month", label: "ماه" }, { key: "emCount", label: "خرابی‌ها", numeric: true }, { key: "runHours", label: "ساعت کارکرد", numeric: true }, { key: "mtbf", label: "MTBF (ساعت)", numeric: true }],
        rows: aggByMonth, groupKeys: ["month"], defaultGroup: "month", defaultMetric: "mtbf" },
      { id: "availability", title: "گزارش Availability", category: "شاخص‌ها", desc: "دسترس‌پذیری تجهیزات", hasDate: true, kpiFormula: "Availability = (زمان تقویمی − توقف) ÷ زمان تقویمی",
        columns: [{ key: "month", label: "ماه" }, { key: "availability", label: "دسترس‌پذیری ٪", numeric: true }, { key: "performance", label: "عملکرد ٪", numeric: true }, { key: "quality", label: "کیفیت ٪", numeric: true }],
        rows: HISTORY.oeeRows as Row[], groupKeys: ["month"], defaultGroup: "month", defaultMetric: "availability" },
      { id: "oee", title: "گزارش OEE", category: "شاخص‌ها", desc: "اثربخشی کلی تجهیزات", hasDate: true, kpiFormula: "OEE = Availability × Performance × Quality",
        columns: [{ key: "month", label: "ماه" }, { key: "availability", label: "A ٪", numeric: true }, { key: "performance", label: "P ٪", numeric: true }, { key: "quality", label: "Q ٪", numeric: true }, { key: "oee", label: "OEE ٪", numeric: true }],
        rows: HISTORY.oeeRows as Row[], groupKeys: ["month"], defaultGroup: "month", defaultMetric: "oee" },
      { id: "reliability", title: "گزارش Reliability", category: "شاخص‌ها", desc: "قابلیت اطمینان ناوگان", hasDate: true, kpiFormula: "R(t) = e^(−λt) — λ = نرخ خرابی",
        columns: [{ key: "month", label: "ماه" }, { key: "emCount", label: "خرابی‌ها", numeric: true }, { key: "failureRate", label: "نرخ خرابی", numeric: true }, { key: "reliability", label: "قابلیت اطمینان ٪", numeric: true }],
        rows: aggByMonth.map((m) => ({ ...m, failureRate: +(m.emCount / 720).toFixed(4), reliability: +(100 * Math.exp(-m.emCount / 720 * 720)).toFixed(1) })), groupKeys: ["month"], defaultGroup: "month", defaultMetric: "reliability" },
      { id: "pm-compliance", title: "انطباق PM", category: "نگهداری", desc: "برنامه‌ریزی در برابر انجام", hasDate: true, kpiFormula: "Compliance = PM انجام‌شده ÷ PM برنامه‌ریزی‌شده",
        columns: [{ key: "month", label: "ماه" }, { key: "pmPlanned", label: "برنامه‌ریزی‌شده", numeric: true }, { key: "pmDone", label: "انجام‌شده", numeric: true }, { key: "pmCompliance", label: "انطباق ٪", numeric: true }],
        rows: aggByMonth, groupKeys: ["month"], defaultGroup: "month", defaultMetric: "pmCompliance" },
      { id: "pm-list", title: "گزارش برنامه‌های PM", category: "نگهداری", desc: "جزئیات کارهای پیشگیرانه ۸ ماه اخیر", hasDate: true,
        columns: [{ key: "dateFa", label: "تاریخ" }, { key: "equipment", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "status", label: "نتیجه" }, { key: "plannedH", label: "برآورد (ساعت)", numeric: true }, { key: "actualH", label: "واقعی (ساعت)", numeric: true }, { key: "cost", label: "هزینه (م.ریال)", numeric: true }, { key: "technician", label: "تکنسین" }],
        rows: (pm as Row[]).map((r) => ({ ...r, dateFa: faDate(r.date as string) })), groupKeys: ["status", "unit", "equipment", "technician"], defaultGroup: "status", defaultMetric: "plannedH" },
      { id: "backlog", title: "گزارش Backlog", category: "نگهداری", desc: "کارهای باز و عمر پرونده‌ها", hasDate: false, kpiFormula: "Backlog = Σ کارهای باز نگهداری",
        columns: [{ key: "number", label: "شماره" }, { key: "title", label: "عنوان" }, { key: "equipment", label: "تجهیز" }, { key: "age", label: "عمر (روز)", numeric: true }, { key: "bucket", label: "بازه سنی" }, { key: "state", label: "وضعیت" }],
        rows: [
          ...db.pmWOs.filter((w) => w.stage < db.settings.pmStages.length - 1).map((w) => { const age = Math.max(0, Math.floor((Date.now() - +new Date(w.createdAt)) / 86400000)); return { date: w.createdAt, number: w.number, title: db.pmDefs.find((p) => p.id === w.pmId)?.name ?? "", equipment: db.equipment.find((e) => e.id === w.equipmentId)?.name ?? "", age, bucket: age <= 7 ? "0-7" : age <= 30 ? "8-30" : age <= 90 ? "31-90" : "90+", state: w.assigneeId ? "دارای تکنسین" : "بدون تکنسین" } as Row; }),
          ...db.ems.filter((e) => e.stage < db.settings.emStages.length - 1).map((e) => { const age = Math.max(0, Math.floor((Date.now() - +new Date(e.createdAt)) / 86400000)); return { date: e.createdAt, number: e.number, title: e.failure, equipment: db.equipment.find((q) => q.id === e.equipmentId)?.name ?? "", age, bucket: age <= 7 ? "0-7" : age <= 30 ? "8-30" : age <= 90 ? "31-90" : "90+", state: e.waiting ? `انتظار: ${e.waitingReason}` : "در جریان" } as Row; }),
        ], groupKeys: ["bucket", "state", "equipment"], defaultGroup: "bucket", defaultMetric: "age" },
      { id: "em-list", title: "گزارش خرابی‌ها (EM)", category: "تعمیرات", desc: "جزئیات خرابی‌های اضطراری ۸ ماه اخیر", hasDate: true,
        columns: [{ key: "dateFa", label: "تاریخ" }, { key: "equipment", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "failure", label: "خرابی" }, { key: "cause", label: "علت" }, { key: "priority", label: "اولویت", numeric: true }, { key: "mttr", label: "MTTR", numeric: true }, { key: "downtime", label: "توقف (ساعت)", numeric: true }, { key: "cost", label: "هزینه (م.ریال)", numeric: true }, { key: "technician", label: "تکنسین" }],
        rows: (em as Row[]).map((r) => ({ ...r, dateFa: faDate(r.date as string) })), groupKeys: ["unit", "group", "cause", "failure", "technician"], defaultGroup: "unit", defaultMetric: "downtime" },
      { id: "downtime", title: "گزارش توقفات", category: "تعمیرات", desc: "توقف‌های برنامه‌ریزی‌شده و نشده", hasDate: true,
        columns: [{ key: "dateFa", label: "تاریخ" }, { key: "equipment", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "hours", label: "مدت (ساعت)", numeric: true }, { key: "cause", label: "علت" }, { key: "kind", label: "نوع" }],
        rows: (HISTORY.downtimeRows as Row[]).map((r) => ({ ...r, dateFa: faDate(r.date as string) })), groupKeys: ["kind", "cause", "unit", "group"], defaultGroup: "kind", defaultMetric: "hours" },
      { id: "waiting", title: "گزارش Waiting", category: "تعمیرات", desc: "تحلیل زمان‌های انتظار", hasDate: true,
        columns: [{ key: "waitingReason", label: "دلیل انتظار" }, { key: "count", label: "تعداد", numeric: true }, { key: "waitHours", label: "ساعت انتظار", numeric: true }],
        rows: Object.entries(em.filter((r) => Number(r.waiting) > 0).reduce<Record<string, { count: number; waitHours: number }>>((acc, r) => {
          const k = String(r.waitingReason); acc[k] = acc[k] ?? { count: 0, waitHours: 0 }; acc[k].count++; acc[k].waitHours += Number(r.waiting); return acc;
        }, {})).map(([waitingReason, v]) => ({ waitingReason, count: v.count, waitHours: +v.waitHours.toFixed(1), date: new Date().toISOString() })),
        groupKeys: ["waitingReason"], defaultGroup: "waitingReason", defaultMetric: "waitHours" },
      { id: "daily", title: "گزارش کنترل روزانه", category: "عملیات", desc: "نتایج بازرسی‌های روزانه", hasDate: true,
        columns: [{ key: "dateFa", label: "تاریخ" }, { key: "equipment", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "shift", label: "شیفت" }, { key: "ok", label: "OK", numeric: true }, { key: "nok", label: "NOK", numeric: true }, { key: "inspector", label: "بازرس" }],
        rows: (HISTORY.dailyRows as Row[]).map((r) => ({ ...r, dateFa: faDate(r.date as string) })), groupKeys: ["unit", "shift", "equipment", "inspector"], defaultGroup: "unit", defaultMetric: "nok" },
      { id: "equipment", title: "گزارش تجهیزات", category: "دارایی", desc: "فهرست دارایی‌های فیزیکی", hasDate: false,
        columns: [{ key: "code", label: "کد" }, { key: "name", label: "نام" }, { key: "group", label: "گروه" }, { key: "unit", label: "واحد" }, { key: "criticality", label: "بحرانی" }, { key: "status", label: "وضعیت" }, { key: "hourMeter", label: "ساعت‌کار", numeric: true }],
        rows: db.equipment.map((e) => ({ code: e.code, name: e.name, group: e.group, unit: db.units.find((u) => u.id === e.unitId)?.name ?? "", criticality: e.criticality, status: { running: "در حال کار", standby: "آماده‌به‌کار", maintenance: "تعمیرات", down: "متوقف" }[e.status], hourMeter: e.hourMeter, date: e.installDate })),
        groupKeys: ["group", "unit", "criticality", "status"], defaultGroup: "group", defaultMetric: "hourMeter" },
      { id: "inventory", title: "گزارش انبار", category: "قطعات", desc: "وضعیت موجودی انبارها", hasDate: false,
        columns: [{ key: "code", label: "کد" }, { key: "name", label: "قطعه" }, { key: "group", label: "گروه" }, { key: "warehouse", label: "انبار" }, { key: "stock", label: "موجودی", numeric: true }, { key: "min", label: "حداقل", numeric: true }, { key: "max", label: "حداکثر", numeric: true }, { key: "value", label: "ارزش (م.ریال)", numeric: true }],
        rows: db.parts.map((p) => ({ code: p.code, name: p.name, group: p.group, warehouse: p.warehouse, stock: p.stock, min: p.min, max: p.max, value: +((p.stock * p.price) / 1000000).toFixed(1), date: new Date().toISOString() })),
        groupKeys: ["group", "warehouse"], defaultGroup: "group", defaultMetric: "value" },
      { id: "consumption", title: "گزارش مصرف قطعات", category: "قطعات", desc: "حواله‌های مصرف به تفکیک قطعه", hasDate: true,
        columns: [{ key: "part", label: "قطعه" }, { key: "group", label: "گروه" }, { key: "qty", label: "مصرف", numeric: true }, { key: "cost", label: "ریال", numeric: true }, { key: "last", label: "آخرین حواله" }],
        rows: Object.entries(db.movements.filter((m) => m.type === "issue").reduce<Record<string, { qty: number; cost: number; last: string }>>((acc, m) => {
          const p = db.parts.find((x) => x.id === m.partId); if (!p) return acc;
          acc[p.id] = acc[p.id] ?? { qty: 0, cost: 0, last: m.date }; acc[p.id].qty += Math.abs(m.qty); acc[p.id].cost += Math.abs(m.qty) * p.price; acc[p.id].last = m.date; return acc;
        }, {})).map(([pid, v]) => { const p = db.parts.find((x) => x.id === pid)!; return { part: p.name, group: p.group, qty: v.qty, cost: v.cost, last: faDate(v.last), date: v.last }; }),
        groupKeys: ["group", "part"], defaultGroup: "part", defaultMetric: "cost" },
      { id: "cost", title: "گزارش هزینه نت", category: "مالی", desc: "هزینه‌های ماهانه به تفکیک سرفصل", hasDate: true, kpiFormula: "Cost = قطعات + نیروی انسانی + پیمانکار + توقف",
        columns: [{ key: "month", label: "ماه" }, { key: "parts", label: "قطعات", numeric: true }, { key: "labor", label: "نیروی انسانی", numeric: true }, { key: "contractor", label: "پیمانکار", numeric: true }, { key: "downtime", label: "توقف", numeric: true }, { key: "total", label: "جمع (م.ریال)", numeric: true }],
        rows: HISTORY.costRows as Row[], groupKeys: ["month"], defaultGroup: "month", defaultMetric: "total" },
      { id: "manhour", title: "گزارش نفرساعت", category: "مالی", desc: "نفرساعت PM و EM تکنسین‌ها", hasDate: true,
        columns: [{ key: "month", label: "ماه" }, { key: "technician", label: "تکنسین" }, { key: "pmH", label: "PM (ساعت)", numeric: true }, { key: "emH", label: "EM (ساعت)", numeric: true }, { key: "total", label: "جمع", numeric: true }],
        rows: HISTORY.manhourRows as Row[], groupKeys: ["technician", "month"], defaultGroup: "technician", defaultMetric: "total" },
      { id: "sla", title: "گزارش SLA", category: "مالی", desc: "عملکرد توافق سطح خدمات", hasDate: true, kpiFormula: "SLA٪ = موارد داخل توافق ÷ کل موارد · هشدار در ۸۰٪، نقض در ۱۰۰٪",
        columns: [{ key: "month", label: "ماه" }, { key: "total", label: "کل", numeric: true }, { key: "within", label: "مطابق SLA", numeric: true }, { key: "warn", label: "هشدار", numeric: true }, { key: "breached", label: "نقض", numeric: true }, { key: "slaPct", label: "SLA ٪", numeric: true }],
        rows: HISTORY.slaRows as Row[], groupKeys: ["month"], defaultGroup: "month", defaultMetric: "slaPct" },
      { id: "contractor", title: "گزارش پیمانکاران", category: "مالی", desc: "عملکرد و هزینه پیمانکاران", hasDate: false,
        columns: [{ key: "name", label: "پیمانکار" }, { key: "contract", label: "قرارداد" }, { key: "scope", label: "حوزه" }, { key: "jobs", label: "کارها", numeric: true }, { key: "costM", label: "هزینه (م.ریال)", numeric: true }, { key: "slaPct", label: "SLA ٪", numeric: true }, { key: "rating", label: "امتیاز", numeric: true }],
        rows: HISTORY.contractorRows as Row[], groupKeys: ["scope", "name"], defaultGroup: "name", defaultMetric: "costM" },
      { id: "docs", title: "گزارش مدارک و گواهی‌ها", category: "دارایی", desc: "وضعیت انقضای مدارک تجهیزات", hasDate: false,
        columns: [{ key: "name", label: "مدرک" }, { key: "equipment", label: "تجهیز" }, { key: "category", label: "دسته" }, { key: "version", label: "نسخه" }, { key: "expiry", label: "انقضا" }, { key: "status", label: "وضعیت" }, { key: "count", label: "تعداد", numeric: true }],
        rows: db.equipment.flatMap((e) => e.docs.map((dc) => ({ name: dc.name, equipment: e.name, category: dc.category, version: `v${dc.version}`, expiry: dc.expiry ? faDate(dc.expiry) : "—", status: dc.status === "expired" ? "منقضی" : dc.status === "expiring" ? "نزدیک انقضا" : "معتبر", date: dc.expiry ?? dc.issueDate, count: 1 }))),
        groupKeys: ["status", "category", "equipment"], defaultGroup: "status", defaultMetric: "count" },
      { id: "calibration", title: "گزارش کالیبراسیون", category: "دارایی", desc: "سررسید کالیبراسیون ابزارها", hasDate: false,
        columns: [{ key: "tool", label: "ابزار" }, { key: "type", label: "نوع" }, { key: "equipment", label: "تخصیص" }, { key: "lastCalib", label: "آخرین کالیبراسیون" }, { key: "due", label: "سررسید" }, { key: "status", label: "وضعیت" }, { key: "count", label: "تعداد", numeric: true }],
        rows: (HISTORY.calibRows as Row[]).map((r) => ({ ...r, count: 1 })), groupKeys: ["status", "type"], defaultGroup: "status", defaultMetric: "count" },
      { id: "audit", title: "گزارش حسابرسی", category: "سیستم", desc: "رویدادهای ثبت‌شده Audit Trail", hasDate: true,
        columns: [{ key: "dateFa", label: "زمان" }, { key: "user", label: "کاربر" }, { key: "action", label: "اقدام" }, { key: "entity", label: "موجودیت" }, { key: "record", label: "رکورد" }, { key: "ip", label: "IP" }, { key: "result", label: "نتیجه" }, { key: "count", label: "تعداد", numeric: true }],
        rows: db.audit.map((a) => ({ dateFa: `${faDate(a.date)} — ${relTime(a.date)}`, user: a.user, action: a.action, entity: a.entity, record: a.record, ip: a.ip, result: a.result === "success" ? "موفق" : "ناموفق", _d: a.date, count: 1 } as Row)),
        groupKeys: ["user", "entity", "result"], defaultGroup: "entity", defaultMetric: "count" },
    ];
  }, [db]);

  const cats = [...new Set(defs.map((d) => d.category))];
  const sel = defs.find((d) => d.id === selId) ?? defs[0];

  return (
    <div className="grid lg:grid-cols-[240px_1fr] gap-4 items-start">
      <aside className="card p-3 lg:sticky lg:top-20 anim-fadeUp no-print">
        <div className="text-[10.5px] font-bold text-steel px-2 pb-2">هر گزارش مستقل — LIST + CHART</div>
        {cats.map((c) => (
          <div key={c} className="mb-2.5">
            <div className="text-[10px] font-extrabold text-steel px-2 mb-1">{c}</div>
            {defs.filter((d) => d.category === c).map((d) => (
              <button key={d.id} onClick={() => setSelId(d.id)}
                className={`w-full text-right flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition cursor-pointer ${selId === d.id ? "bg-navy text-white shadow-sm" : "text-inksoft hover:bg-paper"}`}>
                <BarChart3 size={13} className={selId === d.id ? "text-accent" : "text-steel"} />
                {d.title}
              </button>
            ))}
          </div>
        ))}
      </aside>
      <ReportDetail key={sel.id} def={sel} />
    </div>
  );
}

/* ------------------------------- report detail ------------------------------- */

function ReportDetail({ def }: { def: ReportDef }) {
  const { toast, session } = useStore();
  const [tab, setTab] = useState("list");
  const [preset, setPreset] = useState("all");
  const [unitF, setUnitF] = useState("all");
  const [q, setQ] = useState("");
  const [drill, setDrill] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [kind, setKind] = useState<string>(def.rows.length <= 12 && def.groupKeys.length > 1 ? "doughnut" : "bar");
  const [groupBy, setGroupBy] = useState(def.defaultGroup);
  const [metric, setMetric] = useState(def.defaultMetric);
  const [agg, setAgg] = useState<"sum" | "avg" | "count">("sum");
  const [saved, setSaved] = useState<SavedChart[]>(loadSaved);
  const [saveName, setSaveName] = useState("");
  const [colsOpen, setColsOpen] = useState(false);

  useEffect(() => { setPage(1); setDrill(null); }, [preset, unitF, q]);

  const numericCols = def.columns.filter((c) => c.numeric).map((c) => c.key);
  const stringCols = def.columns.filter((c) => !c.numeric).map((c) => c.key);

  const filtered = useMemo(() => {
    let rows = def.rows;
    if (def.hasDate && preset !== "all") {
      const p = PRESETS.find((x) => x[0] === preset)!;
      const now = Date.now();
      rows = rows.filter((r) => {
        const raw = (r._d ?? r.date) as string;
        const t = +new Date(raw);
        if (Number.isNaN(t)) return true;
        const ageD = (now - t) / 86400000;
        return ageD >= p[2] && ageD < p[3];
      });
    }
    if (unitF !== "all") rows = rows.filter((r) => String(r.unit ?? "") === unitF);
    if (drill) rows = rows.filter((r) => Object.values(r).some((v) => String(v) === drill));
    if (q.trim()) rows = rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q.trim().toLowerCase())));
    if (sort) rows = [...rows].sort((a, b) => { const av = a[sort.key], bv = b[sort.key]; if (typeof av === "number" && typeof bv === "number") return (av - bv) * sort.dir; return String(av).localeCompare(String(bv), "fa") * sort.dir; });
    return rows;
  }, [def, preset, unitF, q, drill, sort]);

  const chartData = useMemo(() => {
    const map = new Map<string, Row>();
    for (const r of filtered) {
      const g = String(r[groupBy] ?? "—");
      const cur = map.get(g) ?? { name: g, [metric]: 0, _n: 0 };
      const v = metric === "count" || agg === "count" ? 1 : Number(r[metric]) || 0;
      cur[metric] = (cur[metric] as number) + v;
      cur._n = (cur._n as number) + 1;
      map.set(g, cur);
    }
    return [...map.values()].map((r) => ({ name: r.name as string, [metric]: agg === "avg" && r._n ? +((r[metric] as number) / (r._n as number)).toFixed(1) : Math.round((r[metric] as number) * 10) / 10 })).sort((a, b) => Number(b[metric]) - Number(a[metric])).slice(0, 14);
  }, [filtered, groupBy, metric, agg]);

  const PER = 9;
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const pageRows = filtered.slice((page - 1) * PER, page * PER);
  const visCols = def.columns.filter((c) => !hidden.includes(c.key));
  const units = [...new Set(def.rows.map((r) => String(r.unit ?? "")).filter(Boolean))];
  const aggTotal = chartData.reduce((s, r) => s + Number(r[metric] ?? 0), 0);

  const saveChart = () => {
    if (saveName.trim().length < 2) { toast("نام نمودار را وارد کنید", "warn"); return; }
    const s: SavedChart = { id: String(Date.now()), name: saveName.trim(), reportId: def.id, groupBy, metric, agg, kind };
    const next = [...saved.filter((x) => x.reportId !== def.id || x.name !== s.name), s];
    setSaved(next); localStorage.setItem(SC_KEY, JSON.stringify(next));
    toast(`نمودار «${s.name}» ذخیره شد`, "ok"); setSaveName("");
  };
  const applySaved = (s: SavedChart) => { setGroupBy(s.groupBy); setMetric(s.metric); setAgg(s.agg); setKind(s.kind); setTab("chart"); toast(`پیکربندی «${s.name}» بارگذاری شد`, "info"); };

  const isPct = /٪|Pct|Compliance|availability|oee|reliability|slaPct/i.test(metric);

  return (
    <div className="space-y-4 min-w-0">
      <div className="card p-4 anim-fadeUp">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="font-display text-xl text-ink flex items-center gap-2">
              {def.title}
              {def.kpiFormula && (
                <span className="group relative inline-flex">
                  <Info size={14} className="text-steel cursor-help" />
                  <span className="pointer-events-none absolute bottom-full mb-2 right-0 hidden group-hover:block w-64 rounded-lg bg-deep text-white text-[10.5px] leading-5 p-2.5 z-30 font-body font-medium">{def.kpiFormula}</span>
                </span>
              )}
            </h2>
            <p className="text-[11.5px] text-steel mt-0.5">{def.desc} · {faNum(filtered.length)} رکورد</p>
          </div>
          <div className="mr-auto flex flex-wrap items-center gap-2">
            {drill && (
              <button onClick={() => setDrill(null)} className="chip !border-accent !text-accentdark !bg-accentsoft"><Filter size={11} /> فیلتر: {drill} <X size={11} /></button>
            )}
            <select className="inp !w-32 !py-1.5 !text-[11.5px]" value={preset} onChange={(e) => setPreset(e.target.value)}>
              {PRESETS.map(([id, fa]) => <option key={id} value={id}>{fa}</option>)}
            </select>
            {units.length > 0 && (
              <select className="inp !w-32 !py-1.5 !text-[11.5px]" value={unitF} onChange={(e) => setUnitF(e.target.value)}>
                <option value="all">همه واحدها</option>
                {units.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            )}
            <div className="w-44"><SearchBox value={q} onChange={setQ} placeholder="جستجو در نتایج…" /></div>
            <button className="btn-ghost !py-1.5 !text-[11.5px]" onClick={() => { downloadCSV(def.title, filtered, def.columns); toast("خروجی CSV/Excel دانلود شد", "ok"); }}><Download size={14} /> Excel</button>
            <button className="btn-ghost !py-1.5 !text-[11.5px]" onClick={() => window.print()}><Printer size={14} /> چاپ</button>
          </div>
        </div>
        <div className="mt-3">
          <Tabs active={tab} onChange={setTab} tabs={[{ id: "list", label: <span className="flex items-center gap-1.5"><List size={14} /> LIST</span> }, { id: "chart", label: <span className="flex items-center gap-1.5"><PieIcon size={14} /> CHART</span> }]} />
        </div>
      </div>

      {tab === "list" ? (
        <div className="card p-4 anim-fadeUp print-area">
          <div className="flex items-center justify-between mb-3 relative no-print">
            <span className="text-[11px] text-steel">مرتب‌سازی با کلیک روی سرستون · ستون‌ها قابل انتخاب‌اند</span>
            <div className="relative">
              <button className="btn-ghost !py-1.5 !text-[11.5px]" onClick={() => setColsOpen(!colsOpen)}>ستون‌ها</button>
              {colsOpen && (
                <div className="absolute left-0 mt-1.5 w-48 card shadow-pop p-2 z-40 anim-pop">
                  {def.columns.map((c) => (
                    <label key={c.key} className="flex items-center gap-2 px-2 py-1.5 text-[12px] font-bold text-inksoft rounded hover:bg-paper cursor-pointer">
                      <input type="checkbox" className="accent-[#0f6470]" checked={!hidden.includes(c.key)} onChange={() => setHidden((h) => h.includes(c.key) ? h.filter((x) => x !== c.key) : [...h, c.key])} />
                      {c.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          {pageRows.length === 0 ? <EmptyState title="رکوردی مطابق فیلترها نیست" desc="بازه زمانی یا فیلترها را تغییر دهید." /> : (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0">
                <thead><tr className="bg-paper/70">
                  {visCols.map((c) => (
                    <th key={c.key} className="th cursor-pointer select-none hover:text-brand" onClick={() => setSort((s) => s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: c.numeric ? -1 : 1 })}>
                      <span className="inline-flex items-center gap-1">{c.label}{sort?.key === c.key && <span>{sort.dir === 1 ? "↑" : "↓"}</span>}</span>
                    </th>
                  ))}
                </tr></thead>
                <tbody>
                  {pageRows.map((r, i) => (
                    <tr key={i} className="rowh" onClick={() => { const g = String(r[groupBy]); if (g && g !== "—") { setDrill(g); } }}>
                      {visCols.map((c) => (
                        <td key={c.key} className={`td ${c.numeric ? "font-bold text-navy" : ""}`} dir={c.numeric ? "ltr" : undefined} style={c.numeric ? { textAlign: "center" } : undefined}>
                          {c.numeric ? faNum(Number(r[c.key]) || 0) : String(r[c.key] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_240px] gap-4 items-start">
          <div className="card p-4 anim-fadeUp">
            {kind === "gauge" ? (
              <div className="flex justify-center py-6"><Gauge value={Math.min(100, aggTotal / Math.max(1, chartData.length))} label={`${def.columns.find((c) => c.key === metric)?.label ?? metric} — میانگین`} tone={CHART_COLORS[0]} size={200} /></div>
            ) : kind === "kpi" ? (
              <div className="text-center py-8">
                <div className="font-display text-6xl text-navy">{faNum(Math.round(aggTotal))}{isPct && "٪"}</div>
                <div className="text-[12px] font-bold text-steel mt-2">{def.columns.find((c) => c.key === metric)?.label} · مجموع {faNum(chartData.length)} دسته</div>
              </div>
            ) : (
              <SmartChart kind={kind as ChartKind} data={chartData} xKey="name" yKey={metric} height={300} onClick={(cat) => { setDrill(cat); setTab("list"); toast(`Drill Down: فیلتر روی «${cat}» اعمال شد`, "info"); }} />
            )}
            <p className="text-[10.5px] text-steel mt-2 text-center no-print">کلیک روی هر ستون/برش → Drill Down به لیست فیلترشده</p>
          </div>

          <div className="card p-4 space-y-3 anim-fadeUp no-print">
            <div>
              <div className="text-[10.5px] font-bold text-steel mb-1.5">نوع نمودار — بدون پاک‌شدن فیلترها</div>
              <div className="grid grid-cols-2 gap-1.5">
                {KINDS.map((k) => (
                  <button key={k.id} onClick={() => setKind(k.id)} className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${kind === k.id ? "bg-navy text-white" : "bg-paper text-inksoft hover:bg-line/60"}`}>{k.fa}</button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] font-bold text-steel mb-1.5">Group By (محور X)</div>
              <select className="inp !py-1.5 !text-[12px]" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                {stringCols.map((k) => <option key={k} value={k}>{def.columns.find((c) => c.key === k)?.label}</option>)}
              </select>
            </div>
            <div>
              <div className="text-[10.5px] font-bold text-steel mb-1.5">سنجه (محور Y)</div>
              <select className="inp !py-1.5 !text-[12px]" value={metric} onChange={(e) => setMetric(e.target.value)}>
                {numericCols.map((k) => <option key={k} value={k}>{def.columns.find((c) => c.key === k)?.label}</option>)}
                <option value="count">تعداد رکوردها</option>
              </select>
            </div>
            <div>
              <div className="text-[10.5px] font-bold text-steel mb-1.5">تجمیع</div>
              <div className="flex gap-1.5">
                {([["sum", "جمع"], ["avg", "میانگین"], ["count", "شمارش"]] as const).map(([v, l]) => (
                  <button key={v} onClick={() => setAgg(v)} className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${agg === v ? "bg-brand text-white" : "bg-paper text-inksoft hover:bg-line/60"}`}>{l}</button>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-linesoft">
              <div className="text-[10.5px] font-bold text-steel mb-1.5 flex items-center gap-1"><Bookmark size={11} /> نمودارهای ذخیره‌شده</div>
              <div className="flex gap-1.5 mb-2">
                <input className="inp !py-1.5 !text-[12px]" placeholder="نام نمودار…" value={saveName} onChange={(e) => setSaveName(e.target.value)} />
                <button className="btn-accent !py-1.5 !px-2.5" onClick={saveChart}><Bookmark size={13} /></button>
              </div>
              <div className="space-y-1">
                {saved.filter((s) => s.reportId === def.id).map((s) => (
                  <div key={s.id} className="flex items-center gap-1.5">
                    <button className="flex-1 text-right text-[11.5px] font-bold text-brand bg-brandsoft rounded-lg px-2.5 py-1.5 hover:bg-brandsoft/70 transition cursor-pointer truncate" onClick={() => applySaved(s)}>{s.name}</button>
                    <button className="p-1.5 text-steel hover:text-danger cursor-pointer" onClick={() => { const next = saved.filter((x) => x.id !== s.id); setSaved(next); localStorage.setItem(SC_KEY, JSON.stringify(next)); }}><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
