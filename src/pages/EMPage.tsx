import React, { useMemo, useState } from "react";
import { Zap, Check, Clock, Pause, Play, ArrowLeft, Wrench, AlertTriangle, Link2 } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, Drawer, EmptyState, Field, Modal, SearchBox, Select0, Stat, SectionTitle, PRIORITY_TONE } from "./shared";
import { faDate, faNum, relTime, faDigits } from "../lib/util";
import type { EM } from "../lib/types";

export default function EMPage({ selId, setSelId }: { selId?: string; setSelId: (id: string | undefined) => void }) {
  const { db, dispatch, toast, session } = useStore();
  const [q, setQ] = useState("");
  const [stageF, setStageF] = useState("all");
  const [prioF, setPrioF] = useState("all");
  const [sel, setSel] = useState<string | null>(selId ?? null);
  const [waitModal, setWaitModal] = useState(false);
  const [waitReason, setWaitReason] = useState("");
  const [closeModal, setCloseModal] = useState(false);
  const [downMin, setDownMin] = useState("");
  const [mh, setMh] = useState("");
  const [sat, setSat] = useState<"sat" | "partial" | "unsat" | "">("");

  const stages = db.settings.emStages;
  const can = session && ["admin", "manager", "planner", "technician"].includes(session.role);

  const list = useMemo(() => db.ems.filter((e) => {
    const eq = db.equipment.find((x) => x.id === e.equipmentId);
    const hay = `${e.number} ${e.failure} ${eq?.name ?? ""}`.toLowerCase();
    const closed = e.stage >= stages.length - 1;
    return hay.includes(q.toLowerCase()) &&
      (stageF === "all" || (stageF === "open" ? !closed : stageF === "closed" ? closed : String(e.stage) === stageF)) &&
      (prioF === "all" || String(e.priority) === prioF);
  }), [db.ems, db.equipment, q, stageF, prioF, stages.length]);

  const em = db.ems.find((e) => e.id === sel);
  const openCount = db.ems.filter((e) => e.stage < stages.length - 1);

  const setStage = (e: EM, stage: number, log: string, tone: "ok" | "info" | "warn" = "info") => {
    dispatch({ type: "updateEM", id: e.id, patch: { stage }, user: session!.username, log });
    toast(`${e.number} → «${stages[stage].name}»`, tone);
  };

  const nextAction = (e: EM): { label: string; do: () => void; cls: string } | null => {
    const closed = e.stage >= stages.length - 1;
    if (closed) return null;
    const st = stages[e.stage].id;
    if (e.waiting) return { label: "ادامه پس از رفع مانع", cls: "btn-ok", do: () => { dispatch({ type: "updateEM", id: e.id, patch: { waiting: false, waitingReason: undefined }, user: session!.username, log: `خروج از انتظار (${e.waitingReason})` }); toast("کار از حالت انتظار خارج شد", "ok"); } };
    if (st === "request") return { label: "بررسی", cls: "btn-primary", do: () => setStage(e, e.stage + 1, "شروع بررسی EM") };
    if (st === "review") return { label: "تأیید", cls: "btn-ok", do: () => setStage(e, e.stage + 1, "تأیید EM", "ok") };
    if (st === "approve") return { label: "اولویت‌بندی", cls: "btn-primary", do: () => setStage(e, e.stage + 1, "اولویت‌بندی") };
    if (st === "priority") return { label: "ارجاع به تکنسین", cls: "btn-primary", do: () => setStage(e, e.stage + 1, "ارجاع") };
    if (st === "assign") return { label: "شروع تعمیر", cls: "btn-accent", do: () => setStage(e, e.stage + 1, "شروع اجرا") };
    if (st === "inprogress") return { label: "تست و تحویل", cls: "btn-primary", do: () => { setCloseModal(true); setDownMin(String(e.downtimeMin || "")); setMh(String(e.manHours || "")); setSat(""); } };
    if (st === "test") return { label: "تکمیل", cls: "btn-ok", do: () => setStage(e, e.stage + 1, "تکمیل EM", "ok") };
    if (st === "complete") return { label: "بستن", cls: "btn-ghost", do: () => setStage(e, stages.length - 1, "بستن EM", "ok") };
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="EM باز" value={faNum(openCount.length)} tone="warn" icon={<Zap size={19} />} />
        <Stat label="بحرانی باز" value={faNum(openCount.filter((e) => e.priority === 1).length)} tone="danger" icon={<AlertTriangle size={19} />} />
        <Stat label="در انتظار" value={faNum(openCount.filter((e) => e.waiting).length)} tone="accent" icon={<Clock size={19} />} />
        <Stat label="توقف کل (روز اخیر)" value={`${faNum(Math.round(openCount.reduce((s, e) => s + e.downtimeMin, 0) / 60))} ساعت`} tone="brand" icon={<Pause size={19} />} />
      </div>

      <div className="card p-4 anim-fadeUp">
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="شماره، خرابی، تجهیز…" /></div>
          <Select0 value={stageF} onChange={setStageF} options={[["all", "همه مراحل"], ["open", "باز"], ["closed", "بسته"], ...stages.map((s, i) => [String(i), s.name] as [string, string])]} />
          <Select0 value={prioF} onChange={setPrioF} options={[["all", "همه اولویت‌ها"], ["1", "P1 بحرانی"], ["2", "P2 متوسط"], ["3", "P3 عادی"]]} className="w-36" />
          <span className="mr-auto text-[11px] text-steel">{faNum(list.length)} مورد</span>
        </div>

        {list.length === 0 ? <EmptyState title="EM مطابق فیلتر نیست" /> : (
          <div className="space-y-2.5">
            {list.map((e) => {
              const eq = db.equipment.find((x) => x.id === e.equipmentId);
              const unit = db.units.find((u) => u.id === e.unitId);
              const tech = db.users.find((u) => u.id === e.assigneeId);
              const closed = e.stage >= stages.length - 1;
              return (
                <button key={e.id} onClick={() => setSel(e.id)} className={`w-full text-right rounded-xl border p-3.5 transition cursor-pointer hover:shadow-card ${closed ? "border-linesoft opacity-65" : e.priority === 1 ? "border-danger/35 hover:border-danger/60" : "border-linesoft hover:border-brand/40"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${closed ? "bg-oksoft text-ok" : e.priority === 1 ? "bg-dangersoft text-danger" : "bg-warnsoft text-warn"}`}><Zap size={17} /></span>
                    <div className="flex-1 min-w-48">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-extrabold text-navy" dir="ltr">{e.number}</span>
                        <span className="text-[13px] font-bold text-ink">{e.failure}</span>
                        {e.fromDaily && <Badge tone="accent">از کنترل روزانه</Badge>}
                        {e.waiting && <Badge tone="warn"><Clock size={10} /> انتظار: {e.waitingReason}</Badge>}
                        {e.relatedPM && <Badge tone="brand"><Link2 size={10} /> مرتبط با PM</Badge>}
                      </div>
                      <div className="text-[10.5px] text-steel mt-0.5">{eq?.name} · {unit?.name} · تکنسین: {tech?.name ?? "—"} · {relTime(e.createdAt)}</div>
                    </div>
                    <Badge tone={PRIORITY_TONE[e.priority as 1 | 2 | 3]}>P{faNum(e.priority)}</Badge>
                    <Badge tone={closed ? "ok" : "brand"}>{stages[e.stage].name}</Badge>
                  </div>
                  {!closed && (
                    <div className="flex items-center gap-1 mt-2.5">
                      {stages.map((s, i) => <span key={s.id} className={`h-1.5 flex-1 rounded-full ${i <= e.stage ? "bg-navy" : "bg-line"}`} />)}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Drawer open={!!em} onClose={() => setSel(null)} title={<span className="flex items-center gap-2" dir="ltr"><Zap size={16} className="text-danger" /> {em?.number}</span>}>
        {em && (() => {
          const eq = db.equipment.find((x) => x.id === em.equipmentId);
          const unit = db.units.find((u) => u.id === em.unitId);
          const tech = db.users.find((u) => u.id === em.assigneeId);
          const closed = em.stage >= stages.length - 1;
          const act = nextAction(em);
          const overduePM = db.pmDefs.find((p) => p.id === em.relatedPM) ?? db.pmDefs.find((p) => p.equipmentId === em.equipmentId && new Date(p.nextDue) < new Date());
          return (
            <div className="space-y-4">
              <div className="card p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-display text-xl text-ink">{em.failure}</h3>
                    <p className="text-[12.5px] text-inksoft leading-6 mt-1">{em.desc}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge tone={PRIORITY_TONE[em.priority as 1 | 2 | 3]}>P{faNum(em.priority)}</Badge>
                    {em.waiting && <Badge tone="warn">در انتظار</Badge>}
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-4 text-[11.5px]">
                  {[["تجهیز", eq?.name], ["واحد", unit?.name], ["تکنسین", tech?.name ?? "—"], ["ثبت", faDate(em.createdAt)], ["توقف", `${faNum(Math.round(em.downtimeMin / 60))} ساعت`], ["نفرساعت", faNum(em.manHours)], ["هزینه قطعه", em.costParts ? faNum(em.costParts / 1000000) + " م.ریال" : "—"], ["علت", em.cause ?? "در حال بررسی"]].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-paper px-2.5 py-2"><div className="text-[10px] text-steel font-bold">{k}</div><div className="font-bold text-ink mt-0.5">{v}</div></div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1">
                  {stages.map((s, i) => (
                    <React.Fragment key={s.id}>
                      {i > 0 && <span className={`w-3 h-px shrink-0 ${i <= em.stage ? "bg-navy" : "bg-line"}`} />}
                      <span className={`shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border ${i < em.stage ? "bg-brandsoft text-brand border-brand/30" : i === em.stage ? "bg-navy text-white border-navy" : "bg-surface text-steel border-line"}`}>
                        {i < em.stage && <Check size={10} />} {s.name}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {overduePM && (
                <div className="flex items-center gap-2.5 rounded-xl border border-brand/40 bg-brandsoft/50 px-3.5 py-3">
                  <Link2 size={16} className="text-brand shrink-0" />
                  <div className="text-[12px] text-inksoft leading-5"><b className="text-brand">تشخیص ارتباط با PM:</b> این تجهیز PM معوق «{overduePM.name}» دارد — پیشنهاد: بررسی هم‌زمان و ثبت PM ↔ Failure Link.</div>
                </div>
              )}

              {can && !closed && (
                <div className="card p-4">
                  <SectionTitle>اقدامات گردش‌کار</SectionTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {act && <button className={act.cls} onClick={act.do}>{act.label} <ArrowLeft size={14} /></button>}
                    {!em.waiting && em.stage >= 4 && em.stage < stages.length - 1 && (
                      <button className="btn-ghost" onClick={() => { setWaitReason(""); setWaitModal(true); }}><Pause size={15} /> توقف (انتظار)</button>
                    )}
                    {!tech && em.stage >= 3 && (
                      <select className="inp !w-48" defaultValue="" onChange={(e2) => { if (e2.target.value) { dispatch({ type: "updateEM", id: em.id, patch: { assigneeId: e2.target.value }, user: session!.username, log: "ارجاع EM به تکنسین" }); toast("به تکنسین ارجاع شد", "ok"); } }}>
                        <option value="" disabled>انتخاب تکنسین…</option>
                        {db.users.filter((u) => u.role === "technician").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    )}
                  </div>
                </div>
              )}

              {closed && (
                <div className="card p-4">
                  <SectionTitle>بازخورد درخواست‌دهنده</SectionTitle>
                  {em.satisfaction ? (
                    <Badge tone={em.satisfaction === "sat" ? "ok" : em.satisfaction === "partial" ? "warn" : "danger"}>
                      {em.satisfaction === "sat" ? "راضی" : em.satisfaction === "partial" ? "نسبتاً راضی" : "ناراضی"}
                    </Badge>
                  ) : db.settings.rules.satisfaction ? (
                    <div className="flex gap-2">
                      {([["sat", "راضی", "btn-ok"], ["partial", "نسبتاً راضی", "btn-accent"], ["unsat", "ناراضی", "btn-danger"]] as const).map(([v, l, c]) => (
                        <button key={v} className={c} onClick={() => { dispatch({ type: "updateEM", id: em.id, patch: { satisfaction: v }, user: session!.username, log: `ثبت رضایت: ${l}` }); toast("نظرسنجی رضایت ثبت شد", "ok"); }}>{l}</button>
                      ))}
                    </div>
                  ) : <p className="text-[12px] text-steel">نظرسنجی رضایت غیرفعال است.</p>}
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* waiting modal */}
      <Modal open={waitModal} onClose={() => setWaitModal(false)} title="ثبت دلیل انتظار (Waiting)"
        footer={<>
          <button className="btn-ghost" onClick={() => setWaitModal(false)}>انصراف</button>
          <button className="btn-accent" disabled={!waitReason} onClick={() => {
            if (!em) return;
            dispatch({ type: "updateEM", id: em.id, patch: { waiting: true, waitingReason: waitReason }, user: session!.username, log: `انتظار: ${waitReason}` });
            toast(`EM در انتظار «${waitReason}» قرار گرفت — زمان انتظار ثبت می‌شود`, "warn");
            setWaitModal(false);
          }}>ثبت انتظار</button>
        </>}>
        <Field label="دلیل انتظار (الزامی)" required hint="دلایل پویا — از Administration قابل تغییر">
          <div className="flex flex-wrap gap-2">
            {db.settings.waitingReasons.map((r) => (
              <button key={r} onClick={() => setWaitReason(r)} className={`chip ${waitReason === r ? "!border-warn !text-warn !bg-warnsoft" : ""}`}>{r}</button>
            ))}
          </div>
        </Field>
      </Modal>

      {/* completion modal */}
      <Modal open={closeModal} onClose={() => setCloseModal(false)} title="تست، تحویل و تکمیل"
        footer={<>
          <button className="btn-ghost" onClick={() => setCloseModal(false)}>انصراف</button>
          <button className="btn-ok" onClick={() => {
            if (!em) return;
            const d = Number(downMin) || 0, m = Number(mh) || 0;
            if (d < 0 || m < 0) { toast("مقادیر نامعتبر", "danger"); return; }
            if (db.settings.rules.satisfaction && !sat) { toast("وضعیت رضایت درخواست‌دهنده را مشخص کنید", "warn"); return; }
            dispatch({ type: "updateEM", id: em.id, patch: { stage: em.stage + 1, downtimeMin: d, manHours: m, ...(sat ? { satisfaction: sat } : {}) }, user: session!.username, log: "تست و تکمیل EM" });
            toast("تست انجام و EM تکمیل شد — MTTR این تجهیز به‌روزرسانی شد", "ok");
            setCloseModal(false);
          }}><Check size={15} /> تأیید و تکمیل</button>
        </>}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="مدت توقف (دقیقه)" required><input type="number" dir="ltr" className="inp text-center font-bold" value={downMin} onChange={(e) => setDownMin(e.target.value)} placeholder="0" /></Field>
            <Field label="نفرساعت مصرفی" required><input type="number" dir="ltr" className="inp text-center font-bold" value={mh} onChange={(e) => setMh(e.target.value)} placeholder="0" /></Field>
          </div>
          {db.settings.rules.satisfaction && (
            <Field label="رضایت درخواست‌دهنده" required>
              <div className="flex gap-2">
                {([["sat", "راضی"], ["partial", "نسبتاً"], ["unsat", "ناراضی"]] as const).map(([v, l]) => (
                  <button key={v} onClick={() => setSat(v)} className={`chip !px-4 ${sat === v ? "!border-ok !text-ok !bg-oksoft" : ""}`}>{l}</button>
                ))}
              </div>
            </Field>
          )}
          <p className="text-[11px] text-steel bg-paper rounded-lg px-3 py-2 leading-5">داده‌های توقف و نفرساعت در گزارش‌های MTTR، Backlog و هزینه منظور می‌شود.</p>
        </div>
      </Modal>
    </div>
  );
}
