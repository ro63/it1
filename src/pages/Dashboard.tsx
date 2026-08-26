import React, { useMemo } from "react";
import {
  Wrench, Zap, AlertTriangle, Gauge as GaugeIcon, Timer, Activity, ClipboardCheck, CalendarDays,
  Users, Boxes, TrendingDown, ArrowLeft, PackageX, UserX, Clock,
} from "lucide-react";
import { useStore } from "../state/store";
import { HISTORY, HISTORY_STATS } from "../data/seed";
import { SmartChart, Gauge, Spark, CHART_COLORS } from "../components/charts";
import { Badge, Ring, SectionTitle, Stat, ProgressBar, StatusDot, EmptyState } from "../components/ui";
import { addDays, ageDays, avg, faDate, faNum, pct, relTime, sum, faDigits } from "../lib/util";
import type { PageId } from "../lib/types";

export default function Dashboard({ go }: { go: (p: PageId, id?: string) => void }) {
  const { db, session } = useStore();
  const role = session?.role ?? "requester";

  const kpi = useMemo(() => {
    const emOpen = db.ems.filter((e) => e.stage < db.settings.emStages.length - 1);
    const criticalEq = db.equipment.filter((e) => e.criticality === "A").length;
    const pmOpen = db.pmWOs.filter((w) => w.stage < db.settings.pmStages.length - 1);
    const overdue = db.pmDefs.filter((p) => new Date(p.nextDue) < new Date());
    const due = db.pmDefs.filter((p) => { const t = new Date(p.nextDue).getTime(); return t >= Date.now() && t < Date.now() + 7 * 86400000; });
    const last6 = (HISTORY.pmRows as Array<Record<string, number | string>>).filter((r) => (r.order as number) >= 200);
    const done = last6.filter((r) => r.status === "انجام شد").length;
    const compliance = pct(done, last6.length);
    const mttr = HISTORY_STATS.avgMttr;
    const mtbf = Math.round((14 * 24 * db.equipment.length) / Math.max(1, HISTORY_STATS.emCount / 2));
    const avail = 100 - Math.min(12, (HISTORY_STATS.totalDown / (8 * 24 * 8)) * 100);
    const cost = sum((HISTORY.costRows as Array<Record<string, number>>).map((r) => r.total));
    return { emOpen, criticalEq, pmOpen, overdue, due, compliance, mttr, mtbf, avail, cost, done, plannedTotal: last6.length };
  }, [db]);

  if (role === "technician") return <TechBoard go={go} />;
  if (role === "requester") return <RequesterBoard go={go} />;
  if (role === "planner") return <PlannerBoard go={go} kpi={kpi} />;

  /* ------------------------------- manager board ------------------------------- */
  const emTrend = Object.entries(
    (HISTORY.emRows as Array<Record<string, number | string>>).reduce<Record<string, number>>((acc, r) => {
      acc[r.month as string] = (acc[r.month as string] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([month, count]) => ({ month, count }));

  const byStatus = ["انجام شد", "گذشته‌از موعد", "انجام نشد", "لغو شد"].map((s) => ({
    name: s, value: (HISTORY.pmRows as Array<Record<string, string>>).filter((r) => r.status === s).length,
  }));

  const criticalEMs = db.ems.filter((e) => e.priority === 1 && e.stage < db.settings.emStages.length - 1);
  const eqStatusData = ["running", "standby", "maintenance", "down"].map((s) => ({
    name: { running: "در حال کار", standby: "آماده‌به‌کار", maintenance: "تعمیرات", down: "متوقف" }[s] as string,
    value: db.equipment.filter((e) => e.status === s).length,
  }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 stagger">
        <Stat label="تجهیزات ثبت‌شده" value={faNum(db.equipment.length)} sub={`${faNum(kpi.criticalEq)} تجهیز بحرانی (A)`} icon={<Wrench size={19} />} />
        <Stat label="PM سررسید / معوق" value={<span>{faNum(kpi.due.length)}<span className="text-danger"> / {faNum(kpi.overdue.length)}</span></span>} sub="۷ روز آینده / گذشته" tone="danger" icon={<AlertTriangle size={19} />} />
        <Stat label="EM باز" value={faNum(kpi.emOpen.length)} sub={`${faNum(criticalEMs.length)} مورد بحرانی`} tone="warn" icon={<Zap size={19} />} />
        <Stat label="انطباق PM" value={faDigits(`${kpi.compliance}٪`)} sub={`${faNum(kpi.done)} از ${faNum(kpi.plannedTotal)} برنامه`} tone="ok" icon={<ClipboardCheck size={19} />} />
        <Stat label="MTTR میانگین" value={`${faNum(kpi.mttr)} ساعت`} sub="میانگین زمان تعمیر" tone="accent" icon={<Timer size={19} />} />
        <Stat label="دسترس‌پذیری" value={faDigits(`${Math.round(kpi.avail)}٪`)} sub={`MTBF: ${faNum(kpi.mtbf)} ساعت`} tone="brand" icon={<GaugeIcon size={19} />} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2 anim-fadeUp">
          <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("reports")}>مشاهده گزارش‌ها <ArrowLeft size={12} /></button>}>
            روند خرابی‌های اضطراری (۸ ماه اخیر)
          </SectionTitle>
          <SmartChart kind="area" data={emTrend} xKey="month" yKey="count" height={240} />
          <div className="mt-3"><Spark points={(HISTORY.oeeRows as Array<Record<string, number>>).map((r) => r.oee)} /></div>
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>شاخص‌های کلیدی</SectionTitle>
          <div className="flex items-center justify-around pt-2">
            <Gauge value={kpi.avail} label="دسترس‌پذیری" />
            <div className="space-y-3">
              <Ring value={kpi.compliance} size={76} tone="#1a8a5a" label="انطباق PM" />
              <div className="text-center">
                <div className="font-display text-xl text-navy">{faNum(Math.round(kpi.cost))}</div>
                <div className="text-[10px] text-steel">هزینه ۸ ماه (میلیون)</div>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-linesoft text-[11px] text-steel leading-5">
            فرمول: MTTR = Σ زمان تعمیر ÷ تعداد خرابی · Availability = زمان کارکرد ÷ زمان تقویمی
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>نتیجه برنامه‌های PM</SectionTitle>
          <SmartChart kind="doughnut" data={byStatus} xKey="name" yKey="value" height={230} />
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>وضعیت ناوگان تجهیزات</SectionTitle>
          <SmartChart kind="pie" data={eqStatusData} xKey="name" yKey="value" height={230} />
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("em")}>همه <ArrowLeft size={12} /></button>}>
            خرابی‌های بحرانی باز
          </SectionTitle>
          {criticalEMs.length === 0 ? (
            <EmptyState title="خرابی بحرانی باز نیست" desc="همه خرابی‌های اولویت ۱ تعیین تکلیف شده‌اند." />
          ) : (
            <div className="space-y-2.5">
              {criticalEMs.map((e) => {
                const eq = db.equipment.find((q) => q.id === e.equipmentId);
                return (
                  <button key={e.id} onClick={() => go("em", e.id)} className="w-full text-right rounded-xl border border-line p-3 hover:border-danger/50 hover:shadow-card transition cursor-pointer group">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-ink group-hover:text-danger transition">{e.failure}</span>
                      <Badge tone="danger">P{faNum(e.priority)}</Badge>
                    </div>
                    <div className="text-[11px] text-steel mt-1">{eq?.name} · {e.number}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <StatusDot tone="danger" pulse />
                      <ProgressBar value={pct(e.stage, db.settings.emStages.length - 1)} tone="danger" className="flex-1" />
                      <span className="text-[10px] text-steel whitespace-nowrap">{db.settings.emStages[e.stage].name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4 anim-fadeUp">
          <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("pm")}>ماژول PM <ArrowLeft size={12} /></button>}>
            سررسیدهای پیش‌رو PM
          </SectionTitle>
          <div className="space-y-2">
            {[...db.pmDefs].sort((a, b) => +new Date(a.nextDue) - +new Date(b.nextDue)).slice(0, 5).map((p) => {
              const age = ageDays(p.nextDue);
              const eq = db.equipment.find((q) => q.id === p.equipmentId);
              return (
                <div key={p.id} className="flex items-center gap-3 rounded-lg border border-linesoft px-3 py-2 hover:bg-paper transition">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${age > 0 ? "bg-danger" : age > -7 ? "bg-warn" : "bg-ok"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-bold text-ink truncate">{p.name}</div>
                    <div className="text-[10.5px] text-steel">{eq?.name}</div>
                  </div>
                  <Badge tone={age > 0 ? "danger" : age > -7 ? "warn" : "ok"}>
                    {age > 0 ? `${faNum(age)} روز معوق` : age === 0 ? "امروز" : `${faNum(-age)} روز دیگر`}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>فعالیت‌های اخیر سامانه</SectionTitle>
          <div className="space-y-0.5">
            {db.audit.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-center gap-3 py-2 border-b border-linesoft last:border-0">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${a.result === "success" ? "bg-brandsoft text-brand" : "bg-dangersoft text-danger"}`}>
                  <Activity size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] text-ink"><b>{a.user}</b> — {a.action}</div>
                  <div className="text-[10.5px] text-steel">{a.entity} · {a.record}</div>
                </div>
                <span className="text-[10.5px] text-steel whitespace-nowrap">{relTime(a.date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- planner -------------------------------- */
function PlannerBoard({ go, kpi }: { go: (p: PageId) => void; kpi: ReturnType<typeof Object> & Record<string, unknown> }) {
  const { db } = useStore();
  const techs = db.users.filter((u) => u.role === "technician");
  const week = Array.from({ length: 7 }, (_, i) => addDays(i));
  const isSame = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

  const load = techs.map((t) => {
    const jobs = db.pmWOs.filter((w) => w.assigneeId === t.id && w.plannedDate && week.some((d) => isSame(w.plannedDate!, d)));
    const hours = jobs.reduce((s, w) => s + (db.pmDefs.find((p) => p.id === w.pmId)?.estHours ?? 2), 0);
    return { t, jobs: jobs.length, hours };
  });
  const noTech = db.pmWOs.filter((w) => !w.assigneeId && w.stage < db.settings.pmStages.length - 1);
  const noPart = db.pmDefs.filter((p) => p.partsNeeded.some((pn) => { const pt = db.parts.find((x) => x.id === pn.partId); return !pt || pt.stock < pn.qty; }));
  const conflicts = load.filter((l) => l.hours > 40);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="دستورکارهای باز PM" value={faNum(db.pmWOs.filter((w) => w.stage < db.settings.pmStages.length - 1).length)} icon={<CalendarDays size={19} />} />
        <Stat label="بدون تکنسین" value={faNum(noTech.length)} tone="warn" icon={<UserX size={19} />} sub="نیازمند ارجاع" />
        <Stat label="کسری قطعه برای PM" value={faNum(noPart.length)} tone="danger" icon={<PackageX size={19} />} sub="هشدار — بدون Block" />
        <Stat label="تعارض ظرفیت" value={faNum(conflicts.length)} tone={conflicts.length ? "danger" : "ok"} icon={<TrendingDown size={19} />} sub="بیش‌بار هفتگی" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4 anim-fadeUp">
          <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("planning")}>برد برنامه‌ریزی <ArrowLeft size={12} /></button>}>
            بار کاری تکنسین‌ها — هفته جاری
          </SectionTitle>
          <div className="space-y-3.5">
            {load.map(({ t, jobs, hours }) => (
              <div key={t.id}>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-2 text-[12.5px] font-bold text-ink">
                    <span className="w-6 h-6 rounded-full text-white text-[10px] flex items-center justify-center" style={{ background: t.color }}>{t.name.slice(0, 2)}</span>
                    {t.name}
                    <span className="text-[10px] font-medium text-steel">{t.shift}</span>
                  </span>
                  <span className={`text-[11px] font-bold ${hours > 40 ? "text-danger" : "text-steel"}`}>{faNum(hours)} از ۴۰ ساعت · {faNum(jobs)} کار</span>
                </div>
                <ProgressBar value={(hours / 40) * 100} tone={hours > 40 ? "danger" : hours > 28 ? "warn" : "ok"} />
              </div>
            ))}
          </div>
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>لیست اقدام برنامه‌ریز</SectionTitle>
          <div className="space-y-2.5">
            {noTech.map((w) => {
              const pm = db.pmDefs.find((p) => p.id === w.pmId);
              return (
                <button key={w.id} onClick={() => go("planning")} className="w-full text-right flex items-center gap-3 rounded-xl border border-warn/40 bg-warnsoft/50 px-3 py-2.5 hover:bg-warnsoft transition cursor-pointer">
                  <UserX size={16} className="text-warn shrink-0" />
                  <span className="text-[12.5px] font-bold text-ink flex-1">{w.number} — {pm?.name}</span>
                  <Badge tone="warn">بدون تکنسین</Badge>
                </button>
              );
            })}
            {noPart.map((p) => (
              <button key={p.id} onClick={() => go("parts")} className="w-full text-right flex items-center gap-3 rounded-xl border border-danger/30 bg-dangersoft/50 px-3 py-2.5 hover:bg-dangersoft transition cursor-pointer">
                <PackageX size={16} className="text-danger shrink-0" />
                <span className="text-[12.5px] font-bold text-ink flex-1">{p.name}</span>
                <Badge tone="danger">کسری قطعه</Badge>
              </button>
            ))}
            {noTech.length + noPart.length === 0 && <EmptyState title="مورد باز ندارد" desc="همه دستورکارها تکنسین و قطعه دارند." />}
          </div>
        </div>
      </div>

      <div className="card p-4 anim-fadeUp">
        <SectionTitle>هفته پیش‌رو — نمای فشرده</SectionTitle>
        <div className="grid grid-cols-7 gap-2">
          {week.map((d, i) => {
            const jobs = db.pmWOs.filter((w) => w.plannedDate && isSame(w.plannedDate, d));
            return (
              <div key={i} className={`rounded-xl border p-2.5 min-h-24 ${i === 0 ? "border-accent/60 bg-accentsoft/40" : "border-linesoft bg-paper/60"}`}>
                <div className="text-[10.5px] font-bold text-steel mb-1.5">{faDate(d).split("/").slice(1).join("/")}{i === 0 && " · امروز"}</div>
                <div className="space-y-1">
                  {jobs.slice(0, 3).map((j) => (
                    <div key={j.id} className="text-[10px] font-bold text-white rounded-md px-1.5 py-1 truncate" style={{ background: CHART_COLORS[j.priority - 1 + 4] }}>
                      {j.number.slice(-5)}
                    </div>
                  ))}
                  {jobs.length === 0 && <div className="text-[10px] text-steel/60">—</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- technician ------------------------------- */
function TechBoard({ go }: { go: (p: PageId, id?: string) => void }) {
  const { db, session } = useStore();
  const my = db.pmWOs.filter((w) => w.assigneeId === session?.id && w.stage < db.settings.pmStages.length - 1);
  const myEM = db.ems.filter((e) => e.assigneeId === session?.id && e.stage < db.settings.emStages.length - 1);
  const today = new Date().toDateString();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="کارهای محوله من" value={faNum(my.length)} icon={<Wrench size={19} />} />
        <Stat label="EM محوله من" value={faNum(myEM.length)} tone="warn" icon={<Zap size={19} />} />
        <Stat label="برای امروز" value={faNum(my.filter((w) => w.plannedDate && new Date(w.plannedDate).toDateString() === today).length)} tone="accent" icon={<Clock size={19} />} />
        <Stat label="چک‌لیست‌های ثبتی من" value={faNum(db.dailyRecords.filter((r) => r.userId === session?.id).length)} tone="ok" icon={<ClipboardCheck size={19} />} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4 anim-fadeUp">
          <SectionTitle action={<button className="btn-accent !py-1 !text-[11px]" onClick={() => go("daily")}>ثبت کنترل روزانه</button>}>
            دستورکارهای PM من
          </SectionTitle>
          {my.length === 0 ? <EmptyState title="دستورکاری ندارید" desc="دستورکارهای ابلاغ‌شده اینجا نمایش داده می‌شوند." /> : (
            <div className="space-y-2.5">
              {my.map((w) => {
                const pm = db.pmDefs.find((p) => p.id === w.pmId);
                const eq = db.equipment.find((e) => e.id === w.equipmentId);
                const isToday = w.plannedDate && new Date(w.plannedDate).toDateString() === today;
                return (
                  <button key={w.id} onClick={() => go("pm", w.id)} className="w-full text-right rounded-xl border border-line p-3 hover:border-brand/50 hover:shadow-card transition cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-ink">{pm?.name}</span>
                      {isToday && <Badge tone="accent">امروز</Badge>}
                    </div>
                    <div className="text-[11px] text-steel mt-0.5">{eq?.name} · {w.number}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <ProgressBar value={pct(w.stage, db.settings.pmStages.length - 1)} className="flex-1" />
                      <span className="text-[10px] font-bold text-brand whitespace-nowrap">{db.settings.pmStages[w.stage].name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("equipment")}>جستجوی تجهیز</button>}>
            تعمیرات اضطراری من
          </SectionTitle>
          {myEM.length === 0 ? <EmptyState title="EM بازی ندارید" desc="خرابی‌های ارجاع‌شده به شما اینجا قرار می‌گیرند." /> : (
            <div className="space-y-2.5">
              {myEM.map((e) => {
                const eq = db.equipment.find((q) => q.id === e.equipmentId);
                return (
                  <button key={e.id} onClick={() => go("em", e.id)} className="w-full text-right rounded-xl border border-line p-3 hover:border-danger/50 hover:shadow-card transition cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-bold text-ink">{e.failure}</span>
                      <Badge tone={e.priority === 1 ? "danger" : e.priority === 2 ? "warn" : "info"}>P{faNum(e.priority)}</Badge>
                    </div>
                    <div className="text-[11px] text-steel mt-0.5">{eq?.name} · {e.number}</div>
                    {e.waiting && <div className="mt-1.5"><Badge tone="warn"><Clock size={10} /> در انتظار: {e.waitingReason}</Badge></div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- requester ------------------------------- */
function RequesterBoard({ go }: { go: (p: PageId) => void }) {
  const { db, session } = useStore();
  const mine = db.requests.filter((r) => r.requesterId === session?.id || r.unitId === session?.unitId);
  const open = mine.filter((r) => ["open", "review", "approved"].includes(r.status)).length;
  const st = (s: string) => ({ open: "باز", review: "در بررسی", approved: "تأیید شده", converted: "تبدیل به EM", rejected: "رد شده", closed: "بسته" }[s] ?? s);
  const tone = (s: string) => (s === "closed" ? "ok" : s === "converted" ? "brand" : s === "rejected" ? "danger" : s === "approved" ? "ok" : s === "review" ? "info" : "warn") as "ok";

  return (
    <div className="space-y-5">
      <div className="card p-5 flex flex-col md:flex-row md:items-center gap-4 bg-gradient-to-l from-navy to-deep text-white border-navy anim-fadeUp">
        <div className="flex-1">
          <h2 className="font-display text-2xl">سلام {session?.name.replace("مهندس ", "")}</h2>
          <p className="text-[12.5px] text-[#a8bccb] mt-1 leading-6">واحد {db.units.find((u) => u.id === session?.unitId)?.name} — {faNum(open)} درخواست در جریان دارید. ثبت درخواست جدید کمتر از ۳۰ ثانیه زمان می‌برد.</p>
        </div>
        <button onClick={() => go("requests")} className="btn-accent !px-5 shrink-0">درخواست جدید +</button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="کل درخواست‌های واحد" value={faNum(mine.length)} icon={<Users size={19} />} />
        <Stat label="در جریان" value={faNum(open)} tone="warn" icon={<Clock size={19} />} />
        <Stat label="تبدیل‌شده به EM" value={faNum(mine.filter((r) => r.status === "converted").length)} tone="brand" icon={<Zap size={19} />} />
        <Stat label="بسته‌شده" value={faNum(mine.filter((r) => r.status === "closed").length)} tone="ok" icon={<Boxes size={19} />} />
      </div>

      <div className="card p-4 anim-fadeUp">
        <SectionTitle action={<button className="btn-ghost !py-1 !text-[11px]" onClick={() => go("requests")}>همه درخواست‌ها <ArrowLeft size={12} /></button>}>
          آخرین درخواست‌های واحد من
        </SectionTitle>
        <div className="space-y-2">
          {mine.slice(0, 6).map((r) => {
            const eq = db.equipment.find((e) => e.id === r.equipmentId);
            return (
              <div key={r.id} className="flex items-center gap-3 rounded-lg border border-linesoft px-3 py-2.5 hover:bg-paper transition">
                <StatusDot tone={r.status === "closed" ? "ok" : r.status === "converted" ? "info" : "warn"} />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-bold text-ink truncate">{r.title}</div>
                  <div className="text-[10.5px] text-steel">{r.number} · {eq?.name}</div>
                </div>
                <Badge tone={tone(r.status)}>{st(r.status)}</Badge>
                <span className="text-[10.5px] text-steel hidden sm:block">{relTime(r.createdAt)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
