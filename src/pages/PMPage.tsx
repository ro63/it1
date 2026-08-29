import React, { useMemo, useState } from "react";
import { Wrench, Plus, AlertTriangle, Check, Clock, PackageX, ArrowLeft, CalendarClock } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, Drawer, EmptyState, Field, Modal, Tabs, Select0, Stat, SectionTitle } from "./shared";
import { ageDays, faDate, faNum, faDigits } from "../lib/util";
import type { PMDef, PMWO } from "../lib/types";

export default function PMPage({ selId, setSelId }: { selId?: string; setSelId: (id: string | undefined) => void }) {
  const { db, dispatch, toast, session } = useStore();
  const [tab, setTab] = useState("defs");
  const [sel, setSel] = useState<string | null>(selId ?? null);
  const [notDone, setNotDone] = useState<PMWO | null>(null);
  const [cause, setCause] = useState("");
  const [status, setStatus] = useState("all");

  const can = session && ["admin", "manager", "planner", "technician"].includes(session.role);
  const stages = db.settings.pmStages;

  const dueStats = useMemo(() => {
    const open = (p: PMDef) => db.pmWOs.some((w) => w.pmId === p.id && w.stage < stages.length - 1);
    const overdue = db.pmDefs.filter((p) => new Date(p.nextDue) < new Date() && !open(p));
    const due = db.pmDefs.filter((p) => { const t = +new Date(p.nextDue); return t >= Date.now() && t < Date.now() + 7 * 86400000 && !open(p); });
    return { overdue, due, open };
  }, [db, stages.length]);

  const partAlert = (p: PMDef) => p.partsNeeded.filter((pn) => { const pt = db.parts.find((x) => x.id === pn.partId); return !pt || pt.stock < pn.qty; });

  const issue = (p: PMDef) => {
    dispatch({ type: "issuePM", pmId: p.id, user: session!.username });
    const missing = partAlert(p);
    if (missing.length) toast(`دستورکار صادر شد — هشدار: ${missing.map((m) => db.parts.find((x) => x.id === m.partId)?.name).join("، ")} کسری دارد (بدون Block)`, "warn");
    else toast("دستورکار PM صادر شد و در گردش‌کار قرار گرفت", "ok");
  };

  const advance = (w: PMWO) => {
    const nextIdx = (() => { let s = w.stage; do s++; while (s < stages.length && !stages[s].enabled); return s; })();
    dispatch({ type: "advancePM", id: w.id, user: session!.username });
    if (nextIdx >= stages.length - 1) {
      toast(`دستورکار ${w.number} بسته شد — چرخه PM تمدید گردید`, "ok");
    } else {
      toast(`مرحله بعد: «${stages[Math.min(nextIdx, stages.length - 1)].name}»`, "info");
    }
  };

  const wo = db.pmWOs.find((w) => w.id === sel);

  const defs = db.pmDefs.filter((p) => {
    if (status === "overdue") return new Date(p.nextDue) < new Date();
    if (status === "due") return ageDays(p.nextDue) <= 0 && ageDays(p.nextDue) > -7;
    if (status === "ok") return ageDays(p.nextDue) < -7;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="تعاریف PM" value={faNum(db.pmDefs.length)} icon={<Wrench size={19} />} />
        <Stat label="معوق (Overdue)" value={faNum(dueStats.overdue.length)} tone="danger" icon={<AlertTriangle size={19} />} />
        <Stat label="سررسید ۷ روز" value={faNum(dueStats.due.length)} tone="warn" icon={<Clock size={19} />} />
        <Stat label="دستورکار باز" value={faNum(db.pmWOs.filter((w) => w.stage < stages.length - 1).length)} tone="brand" icon={<CalendarClock size={19} />} />
      </div>

      <div className="card anim-fadeUp">
        <div className="px-4 pt-1 flex items-center justify-between gap-3 flex-wrap">
          <Tabs active={tab} onChange={setTab} tabs={[
            { id: "defs", label: `تعاریف PM (${faNum(db.pmDefs.length)})` },
            { id: "wos", label: `دستورکارها (${faNum(db.pmWOs.length)})` },
          ]} />
        </div>
        <div className="p-4">
          {tab === "defs" && (
            <>
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Select0 value={status} onChange={setStatus} options={[["all", "همه"], ["overdue", "معوق"], ["due", "سررسید نزدیک"], ["ok", "عادی"]]} className="w-40" />
                <span className="text-[11px] text-steel">تعریف PM با صدور دستورکار متفاوت است — صدور بر اساس قانون (Planner / خودکار) انجام می‌شود.</span>
              </div>
              <div className="space-y-2.5">
                {defs.map((p) => {
                  const eq = db.equipment.find((e) => e.id === p.equipmentId);
                  const age = ageDays(p.nextDue);
                  const missing = partAlert(p);
                  const hasOpen = dueStats.open(p);
                  return (
                    <div key={p.id} className={`rounded-xl border p-3.5 transition hover:shadow-card ${age > 0 ? "border-danger/40 bg-dangersoft/30" : age > -7 ? "border-warn/40 bg-warnsoft/30" : "border-linesoft"}`}>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${age > 0 ? "bg-dangersoft text-danger" : age > -7 ? "bg-warnsoft text-warn" : "bg-brandsoft text-brand"}`}><Wrench size={17} /></span>
                        <div className="flex-1 min-w-48">
                          <div className="text-[13.5px] font-extrabold text-ink">{p.name}</div>
                          <div className="text-[10.5px] text-steel mt-0.5">
                            <span dir="ltr" className="font-mono">{p.code}</span> · {eq?.name} · چرخه: {p.cycleType === "combined" ? `ترکیبی — ${faNum(p.cycleDays ?? 0)} روز یا ${faNum(p.cycleHours ?? 0)} ساعت (هرکدام زودتر)` : p.cycleType === "meter" ? `مبتنی‌بر متر — هر ${faNum(p.cycleHours ?? 0)} ساعت‌کار` : `زمانی — هر ${faNum(p.cycleDays ?? 0)} روز`} · مهارت: {p.skill} · برآورد {faNum(p.estHours)} ساعت
                          </div>
                          {missing.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-bold text-warn">
                              <PackageX size={13} /> هشدار قطعه: {missing.map((m) => db.parts.find((x) => x.id === m.partId)?.name).join("، ")} — PM بدون Block ادامه می‌یابد
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <Badge tone={age > 0 ? "danger" : age > -7 ? "warn" : "ok"}>
                            {age > 0 ? `${faNum(age)} روز معوق` : age === 0 ? "سررسید امروز" : `سررسید ${faDate(p.nextDue)}`}
                          </Badge>
                          {can && !hasOpen && age > -14 && (
                            <button className="btn-accent !py-1.5 !px-3 !text-[12px]" onClick={() => issue(p)}><Plus size={14} /> صدور دستورکار</button>
                          )}
                          {hasOpen && <Badge tone="brand">دستورکار فعال</Badge>}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {defs.length === 0 && <EmptyState title="موردی نیست" desc="با این فیلتر تعریف PM وجود ندارد." />}
              </div>
            </>
          )}

          {tab === "wos" && (
            <div className="space-y-2.5">
              {db.pmWOs.map((w) => {
                const pm = db.pmDefs.find((p) => p.id === w.pmId);
                const eq = db.equipment.find((e) => e.id === w.equipmentId);
                const tech = db.users.find((u) => u.id === w.assigneeId);
                const closed = w.stage >= stages.length - 1;
                return (
                  <button key={w.id} onClick={() => setSel(w.id)} className={`w-full text-right rounded-xl border p-3.5 transition hover:shadow-card cursor-pointer ${closed ? "border-linesoft opacity-70" : "border-linesoft hover:border-brand/40"}`}>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex-1 min-w-48">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-extrabold text-navy" dir="ltr">{w.number}</span>
                          <span className="text-[13px] font-bold text-ink">{pm?.name}</span>
                          {w.notDoneCause && <Badge tone="danger">انجام نشد: {w.notDoneCause}</Badge>}
                        </div>
                        <div className="text-[10.5px] text-steel mt-0.5">{eq?.name} · تکنسین: {tech?.name ?? "تعیین نشده"} · برنامه: {w.plannedDate ? faDate(w.plannedDate) : "—"}</div>
                      </div>
                      <Badge tone={closed ? "ok" : "brand"}>{stages[w.stage].name}</Badge>
                    </div>
                    <div className="flex items-center gap-1 mt-2.5">
                      {stages.filter((s) => s.enabled).map((s, i) => {
                        const realIdx = stages.indexOf(s);
                        const reached = realIdx <= w.stage;
                        return (
                          <React.Fragment key={s.id}>
                            <span title={s.name} className={`h-1.5 flex-1 rounded-full transition-colors ${reached ? (closed ? "bg-ok" : "bg-brand") : "bg-line"}`} />
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* WO detail drawer */}
      <Drawer open={!!wo} onClose={() => setSel(null)} title={<span dir="ltr" className="font-mono">{wo?.number}</span>}>
        {wo && (() => {
          const pm = db.pmDefs.find((p) => p.id === wo.pmId);
          const eq = db.equipment.find((e) => e.id === wo.equipmentId);
          const tech = db.users.find((u) => u.id === wo.assigneeId);
          const closed = wo.stage >= stages.length - 1;
          const nextStage = stages.filter((s) => s.enabled).find((s) => stages.indexOf(s) > wo.stage);
          return (
            <div className="space-y-4">
              <div className="card p-4">
                <h3 className="font-display text-xl text-ink">{pm?.name}</h3>
                <div className="text-[12px] text-steel mt-1">{eq?.name} · برآورد {faNum(pm?.estHours ?? 0)} نفرساعت · مهارت {pm?.skill}</div>
                <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1">
                  {stages.map((s, i) => (
                    <React.Fragment key={s.id}>
                      {i > 0 && <span className={`w-4 h-px shrink-0 ${i <= wo.stage ? "bg-brand" : "bg-line"}`} />}
                      <span className={`shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border transition ${i < wo.stage ? "bg-brandsoft text-brand border-brand/30" : i === wo.stage ? "bg-navy text-white border-navy" : s.enabled ? "bg-surface text-steel border-line" : "bg-paper text-line border-line line-through"}`}>
                        {i < wo.stage && <Check size={10} />} {s.name}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="card p-4">
                <SectionTitle>قطعات مورد نیاز (BOM)</SectionTitle>
                {(pm?.partsNeeded ?? []).length === 0 ? <p className="text-[12px] text-steel">قطعه‌ای لازم نیست</p> : (
                  <div className="space-y-2">
                    {(pm?.partsNeeded ?? []).map((pn) => {
                      const pt = db.parts.find((x) => x.id === pn.partId);
                      const ok = pt && pt.stock >= pn.qty;
                      return (
                        <div key={pn.partId} className="flex items-center justify-between rounded-lg bg-paper px-3 py-2">
                          <span className="text-[12.5px] font-bold text-ink">{pt?.name}</span>
                          <span className="flex items-center gap-2 text-[11.5px]">
                            <span className="text-steel">{faNum(pn.qty)} {pt?.unit}</span>
                            <Badge tone={ok ? "ok" : "danger"}>{ok ? `موجود: ${faNum(pt?.stock ?? 0)}` : `کسری — موجودی ${faNum(pt?.stock ?? 0)}`}</Badge>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <p className="text-[10.5px] text-steel mt-2">طبق قانون: کسری قطعه فقط ALERT می‌دهد و دستورکار Block نمی‌شود.</p>
              </div>

              {!closed && can && (
                <div className="flex flex-wrap gap-2">
                  {tech && <Badge tone="brand">تکنسین: {tech.name}</Badge>}
                  {!tech && (
                    <select className="inp !w-48" defaultValue="" onChange={(e) => { if (e.target.value) { dispatch({ type: "scheduleWO", id: wo.id, assigneeId: e.target.value, plannedDate: wo.plannedDate ?? new Date().toISOString(), user: session!.username }); toast("تکنسین اختصاص یافت و ابلاغ شد", "ok"); } }}>
                      <option value="" disabled>اختصاص تکنسین…</option>
                      {db.users.filter((u) => u.role === "technician").map((t) => <option key={t.id} value={t.id}>{t.name} ({db.units.find((u) => u.id === t.unitId)?.code})</option>)}
                    </select>
                  )}
                  <button className="btn-primary" onClick={() => advance(wo)}>
                    <ArrowLeft size={15} /> {nextStage ? `انتقال به «${nextStage.name}»` : "بستن"}
                  </button>
                  <button className="btn-danger" onClick={() => { setNotDone(wo); setCause(""); }}>انجام نشد…</button>
                </div>
              )}
              {closed && <div className="flex items-center gap-2 text-[13px] font-bold text-ok bg-oksoft rounded-xl px-4 py-3"><Check size={17} /> این دستورکار تکمیل و بسته شده — چرخه PM تمدید شد.</div>}
            </div>
          );
        })()}
      </Drawer>

      <Modal open={!!notDone} onClose={() => setNotDone(null)} title="ثبت علت انجام‌نشدن PM"
        footer={<>
          <button className="btn-ghost" onClick={() => setNotDone(null)}>انصراف</button>
          <button className="btn-danger" disabled={!cause} onClick={() => {
            dispatch({ type: "pmNotDone", id: notDone!.id, cause, user: session!.username });
            toast("علت انجام‌نشدن ثبت شد — PM برای دوره بعد باز برنامه‌ریزی می‌شود", "warn");
            setNotDone(null);
          }}>ثبت علت</button>
        </>}>
        <Field label="علت انجام‌نشدن (الزامی)" required hint="علل پویا هستند و از Administration قابل مدیریت‌اند">
          <select className="inp" value={cause} onChange={(e) => setCause(e.target.value)}>
            <option value="">— انتخاب کنید —</option>
            {db.settings.notDoneCauses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </Modal>
    </div>
  );
}
