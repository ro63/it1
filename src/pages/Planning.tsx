import React, { useMemo, useState } from "react";
import { DndContext, DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { CalendarDays, AlertTriangle, Wrench, Zap, UserX } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, SectionTitle, Stat, EmptyState } from "./shared";
import { addDays, faDate, faNum, faWeekday } from "../lib/util";
import { CHART_COLORS } from "../components/charts";
import { ProgressBar } from "../components/ui";

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

function JobChip({ id, label, tone, sub, active }: { id: string; label: string; tone: string; sub: string; active: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  return (
    <button ref={setNodeRef} {...listeners} {...attributes}
      className={`w-full text-right rounded-lg px-2 py-1.5 text-[10.5px] font-bold text-white shadow-sm cursor-grab active:cursor-grabbing transition-all ${isDragging ? "opacity-40 scale-95" : "hover:brightness-110"}`}
      style={{ background: tone }}>
      <span dir="ltr" className="block leading-3">{label}</span>
      <span className="block font-medium opacity-85 leading-3.5 truncate">{sub}</span>
      {active && <span className="block text-[9px] opacity-90">در حال اجرا</span>}
    </button>
  );
}

function DayCell({ techId, day, children, conflict }: { techId: string; day: string; children: React.ReactNode; conflict: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${techId}|${day}` });
  return (
    <div ref={setNodeRef} className={`min-h-[72px] rounded-lg border p-1.5 space-y-1 transition-all ${isOver ? "border-accent bg-accentsoft/60 scale-[1.02]" : conflict ? "border-danger/60 bg-dangersoft/40" : "border-linesoft bg-surface/60"}`}>
      {children}
    </div>
  );
}

export default function Planning() {
  const { db, dispatch, toast, session } = useStore();
  const [weekOffset, setWeekOffset] = useState(0);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(i + weekOffset * 7)), [weekOffset]);
  const techs = db.users.filter((u) => u.role === "technician" && u.active);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const can = session && ["admin", "manager", "planner"].includes(session.role);

  const jobs = useMemo(() => {
    const pmJobs = db.pmWOs.filter((w) => w.plannedDate && w.stage < db.settings.pmStages.length - 1).map((w) => ({
      id: `pm|${w.id}`, tech: w.assigneeId, date: w.plannedDate!, kind: "PM" as const,
      label: w.number.slice(-8), sub: db.pmDefs.find((p) => p.id === w.pmId)?.name ?? "",
      hours: db.pmDefs.find((p) => p.id === w.pmId)?.estHours ?? 2, stage: w.stage,
    }));
    const emJobs = db.ems.filter((e) => e.stage >= 4 && e.stage < db.settings.emStages.length - 1).map((e) => ({
      id: `em|${e.id}`, tech: e.assigneeId, date: e.createdAt, kind: "EM" as const,
      label: e.number.slice(-8), sub: e.failure, hours: 3, stage: e.stage,
    }));
    return [...pmJobs, ...emJobs];
  }, [db]);

  const onDragEnd = (ev: DragEndEvent) => {
    if (!ev.over || !can) return;
    const [techId, day] = String(ev.over.id).split("|");
    const [kind, jobId] = String(ev.active.id).split("|");
    const tech = db.users.find((u) => u.id === techId);
    if (kind === "pm") {
      dispatch({ type: "scheduleWO", id: jobId, assigneeId: techId, plannedDate: day, user: session!.username });
      toast(`دستورکار به ${tech?.name} — ${faDate(day)} منتقل شد`, "ok");
    } else {
      dispatch({ type: "updateEM", id: jobId, patch: { assigneeId: techId }, user: session!.username, log: `ارجاع EM به ${tech?.name} از برد برنامه‌ریزی` });
      toast(`EM به ${tech?.name} ارجاع شد`, "ok");
    }
  };

  const load = techs.map((t) => {
    const weekJobs = jobs.filter((j) => j.tech === t.id && days.some((d) => sameDay(j.date, d)));
    const hours = weekJobs.reduce((s, j) => s + j.hours, 0);
    return { t, hours, count: weekJobs.length };
  });

  const unassigned = db.pmWOs.filter((w) => !w.assigneeId && w.stage < db.settings.pmStages.length - 1);
  const emUnassigned = db.ems.filter((e) => !e.assigneeId && e.stage >= 2 && e.stage < db.settings.emStages.length - 1);
  const overLoaded = load.filter((l) => l.hours > 40);

  const cellHours = (techId: string, day: string) => jobs.filter((j) => j.tech === techId && sameDay(j.date, day)).reduce((s, j) => s + j.hours, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="کارهای هفته" value={faNum(jobs.filter((j) => days.some((d) => sameDay(j.date, d))).length)} icon={<CalendarDays size={19} />} />
        <Stat label="بدون تکنسین" value={faNum(unassigned.length + emUnassigned.length)} tone="warn" icon={<UserX size={19} />} />
        <Stat label="بیش‌بار (Over Allocation)" value={faNum(overLoaded.length)} tone={overLoaded.length ? "danger" : "ok"} icon={<AlertTriangle size={19} />} />
        <Stat label="ظرفیت هفتگی ناوگان" value={`${faNum(techs.length * 40)} ساعت`} tone="brand" icon={<Wrench size={19} />} />
      </div>

      <div className="card p-4 anim-fadeUp">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <SectionTitle>برد هفتگی — کشیدن و رها کردن</SectionTitle>
          <div className="mr-auto flex items-center gap-2">
            <button className="btn-ghost !py-1.5 !text-[12px]" onClick={() => setWeekOffset((w) => w - 1)}>هفته قبل</button>
            <span className="text-[12px] font-bold text-navy bg-brandsoft rounded-lg px-3 py-1.5">{faDate(days[0])} تا {faDate(days[6])}</span>
            <button className="btn-ghost !py-1.5 !text-[12px]" onClick={() => setWeekOffset((w) => w + 1)}>هفته بعد</button>
            <button className="btn-soft !py-1.5 !text-[12px]" onClick={() => setWeekOffset(0)}>این هفته</button>
          </div>
        </div>

        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="overflow-x-auto">
            <div className="min-w-[860px]">
              <div className="grid gap-1.5" style={{ gridTemplateColumns: "150px repeat(7, 1fr)" }}>
                <div />
                {days.map((d, i) => (
                  <div key={i} className={`text-center rounded-lg py-1.5 ${i === 0 && weekOffset === 0 ? "bg-accentsoft text-accentdark" : "bg-paper text-steel"}`}>
                    <div className="text-[10.5px] font-bold">{faWeekday(d)}</div>
                    <div className="text-[11.5px] font-extrabold text-ink">{faDate(d).split("/").slice(1).join("/")}</div>
                  </div>
                ))}
                {load.map(({ t, hours }) => (
                  <React.Fragment key={t.id}>
                    <div className="rounded-lg border border-linesoft bg-surface p-2 flex flex-col justify-center">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0" style={{ background: t.color }}>{t.name.slice(0, 2)}</span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-ink truncate">{t.name}</div>
                          <div className="text-[9px] text-steel">{t.shift} · {faNum(hours)}h</div>
                        </div>
                      </div>
                      <ProgressBar value={(hours / 40) * 100} tone={hours > 40 ? "danger" : hours > 28 ? "warn" : "ok"} className="mt-1.5" />
                    </div>
                    {days.map((d, di) => (
                      <DayCell key={di} techId={t.id} day={d} conflict={cellHours(t.id, d) > 8}>
                        {jobs.filter((j) => j.tech === t.id && sameDay(j.date, d)).map((j) => (
                          <JobChip key={j.id} id={j.id} label={`${j.kind}-${j.label}`} active={j.kind === "EM" && j.stage >= 5}
                            tone={j.kind === "EM" ? "#c94f43" : CHART_COLORS[(j.hours + j.label.length) % CHART_COLORS.length]} sub={j.sub} />
                        ))}
                      </DayCell>
                    ))}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </DndContext>

        <div className="flex flex-wrap items-center gap-3 mt-3 text-[10.5px] text-steel">
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#c94f43]" /> تعمیرات اضطراری</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: CHART_COLORS[0] }} /> دستورکار PM</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded border-2 border-danger/60 bg-dangersoft" /> سلول قرمز = بیش از ۸ ساعت در روز (تعارض)</span>
          {!can && <Badge tone="warn">دسترسی Dispatch ندارید — فقط مشاهده</Badge>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>صف ارجاع — بدون تکنسین</SectionTitle>
          {unassigned.length + emUnassigned.length === 0 ? <EmptyState title="صف خالی است" desc="همه کارهای باز تکنسین دارند." /> : (
            <div className="space-y-2">
              {unassigned.map((w) => {
                const pm = db.pmDefs.find((p) => p.id === w.pmId);
                return (
                  <div key={w.id} className="flex items-center gap-2.5 rounded-xl border border-warn/40 bg-warnsoft/40 px-3 py-2.5">
                    <Wrench size={15} className="text-warn shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] font-bold text-ink truncate">{w.number} — {pm?.name}</div>
                      <div className="text-[10px] text-steel">مهارت موردنیاز: {pm?.skill}</div>
                    </div>
                    <select className="inp !w-36 !py-1.5 !text-[11px]" defaultValue="" onChange={(e) => { if (e.target.value) { dispatch({ type: "scheduleWO", id: w.id, assigneeId: e.target.value, plannedDate: w.plannedDate ?? days[0], user: session!.username }); toast("ارجاع انجام شد", "ok"); } }}>
                      <option value="" disabled>پیشنهاد بر اساس مهارت…</option>
                      {db.users.filter((u) => u.role === "technician").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                );
              })}
              {emUnassigned.map((e) => (
                <div key={e.id} className="flex items-center gap-2.5 rounded-xl border border-danger/30 bg-dangersoft/40 px-3 py-2.5">
                  <Zap size={15} className="text-danger shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-bold text-ink truncate">{e.number} — {e.failure}</div>
                    <div className="text-[10px] text-steel">EM تأییدشده، منتظر ارجاع</div>
                  </div>
                  <select className="inp !w-36 !py-1.5 !text-[11px]" defaultValue="" onChange={(ev2) => { if (ev2.target.value) { dispatch({ type: "updateEM", id: e.id, patch: { assigneeId: ev2.target.value, stage: Math.max(e.stage, 4) }, user: session!.username, log: "ارجاع EM" }); toast("EM ارجاع شد", "ok"); } }}>
                    <option value="" disabled>تکنسین…</option>
                    {db.users.filter((u) => u.role === "technician").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card p-4 anim-fadeUp">
          <SectionTitle>ظرفیت و تعارض‌ها</SectionTitle>
          <div className="space-y-3.5">
            {load.map(({ t, hours, count }) => (
              <div key={t.id}>
                <div className="flex items-center justify-between mb-1 text-[12px]">
                  <span className="font-bold text-ink">{t.name} <span className="text-[10px] text-steel font-medium">({t.shift})</span></span>
                  <span className={hours > 40 ? "text-danger font-bold" : "text-steel"}>{faNum(hours)}h / ۴۰h · {faNum(count)} کار</span>
                </div>
                <ProgressBar value={(hours / 40) * 100} tone={hours > 40 ? "danger" : hours > 28 ? "warn" : "ok"} />
              </div>
            ))}
          </div>
          {overLoaded.length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-[11.5px] font-bold text-danger bg-dangersoft rounded-lg px-3 py-2.5">
              <AlertTriangle size={15} /> {overLoaded.map((o) => o.t.name).join("، ")} بیش‌بار است — کارها را با Drag & Drop جابه‌جا کنید.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
