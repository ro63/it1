import React, { useMemo, useState } from "react";
import { Plus, Inbox, Zap, ArrowLeft } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, Drawer, EmptyState, Field, Modal, SearchBox, Select0, Stat } from "./shared";
import { faDate, faNum, faTime, relTime } from "../lib/util";
import type { ReqPriority, ServiceRequest } from "../lib/types";

const ST: Record<string, { fa: string; tone: "ok" | "warn" | "danger" | "info" | "neutral" | "brand" | "accent" }> = {
  open: { fa: "باز", tone: "warn" },
  review: { fa: "در بررسی", tone: "info" },
  approved: { fa: "تأیید شده", tone: "ok" },
  converted: { fa: "تبدیل به EM", tone: "brand" },
  rejected: { fa: "رد شده", tone: "danger" },
  closed: { fa: "بسته", tone: "ok" },
};

export default function Requests() {
  const { db, session, dispatch, toast } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [openNew, setOpenNew] = useState(false);
  const [sel, setSel] = useState<ServiceRequest | null>(null);

  const isMaint = session && ["admin", "manager", "planner"].includes(session.role);
  const scoped = useMemo(() => {
    let list = db.requests;
    if (session?.role === "requester") list = list.filter((r) => r.unitId === session.unitId);
    else if (session?.role === "technician") list = list.filter((r) => r.unitId === session.unitId);
    return list;
  }, [db.requests, session]);

  const filtered = scoped.filter((r) => {
    const eq = db.equipment.find((e) => e.id === r.equipmentId);
    const hay = `${r.number} ${r.title} ${eq?.name ?? ""}`.toLowerCase();
    return (status === "all" || r.status === status) && hay.includes(q.toLowerCase());
  });

  const convert = (r: ServiceRequest) => {
    dispatch({
      type: "createEM",
      user: session!.username,
      em: {
        equipmentId: r.equipmentId, unitId: r.unitId, failure: r.title, desc: r.desc, priority: r.priority,
        stage: 0, waiting: false, createdAt: new Date().toISOString(), downtimeMin: 0, manHours: 0, costParts: 0, requestId: r.id,
      },
    });
    dispatch({ type: "updateRequest", id: r.id, patch: { status: "converted" }, user: session!.username, log: "تبدیل درخواست به EM" });
    toast(`درخواست ${r.number} به تعمیرات اضطراری تبدیل شد`, "ok");
    setSel(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="کل درخواست‌ها" value={faNum(scoped.length)} icon={<Inbox size={19} />} />
        <Stat label="باز / در بررسی" value={faNum(scoped.filter((r) => r.status === "open" || r.status === "review").length)} tone="warn" icon={<Inbox size={19} />} />
        <Stat label="تبدیل‌شده به EM" value={faNum(scoped.filter((r) => r.status === "converted").length)} tone="brand" icon={<Zap size={19} />} />
        <Stat label="بسته‌شده" value={faNum(scoped.filter((r) => r.status === "closed").length)} tone="ok" icon={<Inbox size={19} />} />
      </div>

      <div className="card p-4 anim-fadeUp">
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="جستجوی شماره، عنوان، تجهیز…" /></div>
          <Select0 value={status} onChange={setStatus} options={[["all", "همه وضعیت‌ها"], ["open", "باز"], ["review", "در بررسی"], ["approved", "تأیید شده"], ["converted", "تبدیل‌شده"], ["closed", "بسته"]]} />
          <span className="text-[11px] text-steel mr-auto hidden md:block">
            محدوده داده: {session?.role === "requester" || session?.role === "technician" ? `فقط واحد ${db.units.find((u) => u.id === session?.unitId)?.name}` : "همه واحدها"} (اعمال از Backend)
          </span>
          <button className="btn-accent" onClick={() => setOpenNew(true)}><Plus size={16} /> درخواست جدید</button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="درخواستی یافت نشد" desc="با این فیلترها درخواستی وجود ندارد؛ درخواست جدید ثبت کنید." action={<button className="btn-primary" onClick={() => setOpenNew(true)}><Plus size={15} /> ثبت درخواست</button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0">
              <thead>
                <tr className="bg-paper/70">
                  <th className="th">شماره</th><th className="th">عنوان</th><th className="th">تجهیز</th><th className="th">واحد</th>
                  <th className="th">اولویت</th><th className="th">وضعیت</th><th className="th">تاریخ</th><th className="th" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const eq = db.equipment.find((e) => e.id === r.equipmentId);
                  const unit = db.units.find((u) => u.id === r.unitId);
                  return (
                    <tr key={r.id} className="rowh" onClick={() => setSel(r)}>
                      <td className="td font-bold text-navy" dir="ltr">{r.number}</td>
                      <td className="td !whitespace-normal min-w-48 max-w-72 font-bold text-ink">{r.title}</td>
                      <td className="td">{eq?.name ?? "—"}</td>
                      <td className="td"><span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: unit?.color }} />{unit?.name}</span></td>
                      <td className="td"><Badge tone={r.priority === 1 ? "danger" : r.priority === 2 ? "warn" : "info"}>P{faNum(r.priority)}</Badge></td>
                      <td className="td"><Badge tone={ST[r.status].tone}>{ST[r.status].fa}</Badge></td>
                      <td className="td text-steel text-[11.5px]">{faDate(r.createdAt)} · {faTime(r.createdAt)}</td>
                      <td className="td text-brand"><ArrowLeft size={14} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <NewRequestModal open={openNew} onClose={() => setOpenNew(false)} />

      <Drawer open={!!sel} onClose={() => setSel(null)} title={<span className="flex items-center gap-2">{sel?.number} {sel && <Badge tone={ST[sel.status].tone}>{ST[sel.status].fa}</Badge>}</span>}>
        {sel && (() => {
          const eq = db.equipment.find((e) => e.id === sel.equipmentId);
          const unit = db.units.find((u) => u.id === sel.unitId);
          const req = db.users.find((u) => u.id === sel.requesterId);
          const em = db.ems.find((e) => e.id === sel.emId);
          return (
            <div className="space-y-4">
              <div className="card p-4">
                <h3 className="font-display text-xl text-ink">{sel.title}</h3>
                <p className="text-[13px] text-inksoft leading-6 mt-1.5">{sel.desc}</p>
                <div className="grid grid-cols-2 gap-3 mt-4 text-[12px]">
                  <Info k="تجهیز" v={eq?.name} />
                  <Info k="کد تجهیز" v={eq?.code} ltr />
                  <Info k="واحد" v={unit?.name} />
                  <Info k="درخواست‌دهنده" v={req?.name} />
                  <Info k="ثبت" v={`${faDate(sel.createdAt)} — ${faTime(sel.createdAt)}`} />
                  <Info k="اولویت" v={`P${faNum(sel.priority)}`} />
                </div>
              </div>
              {em && (
                <div className="card p-4 border-brand/40 bg-brandsoft/40">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-brand"><Zap size={16} /> EM مرتبط: <span dir="ltr">{em.number}</span></div>
                  <div className="text-[11.5px] text-steel mt-1">مرحله فعلی: {db.settings.emStages[em.stage].name}</div>
                </div>
              )}
              {isMaint && (sel.status === "open" || sel.status === "review") && (
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost" onClick={() => { dispatch({ type: "updateRequest", id: sel.id, patch: { status: "review" }, user: session!.username, log: "شروع بررسی درخواست" }); setSel({ ...sel, status: "review" }); }}>شروع بررسی</button>
                  <button className="btn-ok" onClick={() => { dispatch({ type: "updateRequest", id: sel.id, patch: { status: "approved" }, user: session!.username, log: "تأیید درخواست" }); setSel({ ...sel, status: "approved" }); toast("درخواست تأیید شد", "ok"); }}>تأیید</button>
                  <button className="btn-danger" onClick={() => convert(sel)}><Zap size={15} /> تبدیل به EM</button>
                  <button className="btn-ghost" onClick={() => { dispatch({ type: "updateRequest", id: sel.id, patch: { status: "rejected" }, user: session!.username, log: "رد درخواست" }); setSel({ ...sel, status: "rejected" }); toast("درخواست رد شد", "warn"); }}>رد درخواست</button>
                </div>
              )}
              {!isMaint && sel.status === "approved" && <p className="text-[12px] text-steel">درخواست تأیید شده و در صف برنامه‌ریزی نت قرار دارد.</p>}
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
}

function Info({ k, v, ltr }: { k: string; v?: React.ReactNode; ltr?: boolean }) {
  return (
    <div className="rounded-lg bg-paper px-3 py-2">
      <div className="text-[10.5px] text-steel font-bold">{k}</div>
      <div className="text-[12.5px] font-bold text-ink mt-0.5" dir={ltr ? "ltr" : undefined} style={ltr ? { textAlign: "right" } : undefined}>{v ?? "—"}</div>
    </div>
  );
}

function NewRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, session, dispatch, toast } = useStore();
  const unitId = session?.unitId ?? "u-prd";
  const unit = db.units.find((u) => u.id === unitId);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [priority, setPriority] = useState<ReqPriority>(2);
  const [err, setErr] = useState("");
  const eqOptions = db.equipment.filter((e) => e.unitId === unitId || session?.role === "admin" || session?.role === "manager");

  const submit = () => {
    if (title.trim().length < 5) { setErr("عنوان درخواست باید حداقل ۵ کاراکتر باشد"); return; }
    if (!equipmentId) { setErr("تجهیز مرتبط را انتخاب کنید"); return; }
    dispatch({
      type: "createRequest",
      user: session!.username,
      req: { id: "", title: title.trim(), desc: desc.trim(), unitId, requesterId: session!.id, equipmentId, priority, status: "open", createdAt: new Date().toISOString() },
    });
    if (db.online) toast("درخواست با موفقیت ثبت و شماره‌گذاری شد", "ok");
    else toast("درخواست در صف آفلاین ذخیره شد — پس از اتصال، شماره نهایی می‌گیرد", "warn");
    setTitle(""); setDesc(""); setEquipmentId(""); setPriority(2); setErr("");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="ثبت درخواست کار جدید"
      footer={<><button className="btn-ghost" onClick={onClose}>انصراف</button><button className="btn-accent" onClick={submit}>ثبت و شماره‌گذاری</button></>}>
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="درخواست‌دهنده"><input className="inp bg-paper" value={session?.name ?? ""} readOnly /></Field>
          <Field label="واحد / کد"><input className="inp bg-paper" value={`${unit?.name} — ${unit?.code}`} readOnly /></Field>
          <Field label="تاریخ"><input className="inp bg-paper" value={faDate(new Date())} readOnly /></Field>
          <Field label="ساعت"><input className="inp bg-paper" value={faTime(new Date())} readOnly /></Field>
        </div>
        <p className="text-[11px] text-steel bg-paper rounded-lg px-3 py-2 leading-5">اطلاقات شناخته‌شده (درخواست‌دهنده، واحد، تاریخ و ساعت) به‌صورت خودکار تکمیل شد — فقط موارد ضروری را وارد کنید.</p>
        <Field label="تجهیز مرتبط" required>
          <select className="inp" value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)}>
            <option value="">— انتخاب تجهیز —</option>
            {eqOptions.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.code})</option>)}
          </select>
        </Field>
        <Field label="اولویت" required>
          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 3] as ReqPriority[]).map((p) => (
              <button key={p} onClick={() => setPriority(p)} className={`btn !py-2 ${priority === p ? (p === 1 ? "btn-danger" : p === 2 ? "btn-accent" : "btn-primary") : "btn-ghost"}`}>
                P{faNum(p)} — {p === 1 ? "بحرانی" : p === 2 ? "متوسط" : "عادی"}
              </button>
            ))}
          </div>
        </Field>
        <Field label="عنوان درخواست" required><input className="inp" value={title} onChange={(e) => { setTitle(e.target.value); setErr(""); }} placeholder="مثلاً: نشتی روغن از جک اصلی" /></Field>
        <Field label="شرح مشکل"><textarea className="inp min-h-20" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="جزئیات، شرایط بروز، مشاهدات…" /></Field>
        {err && <div className="text-[12px] text-danger font-bold bg-dangersoft rounded-lg px-3 py-2 anim-fadeUp">{err}</div>}
        <div className="rounded-lg border border-dashed border-line bg-paper px-3 py-2 text-[11px] text-steel leading-5">
          شماره درخواست توسط <b>Numbering Engine</b> و بر اساس کد واحد ({unit?.code}) تولید می‌شود — مثال: <span dir="ltr" className="font-bold text-navy">{unit?.code}-۱۴۰۵-۰۰۰{faNum((db.counters[unit?.code ?? ""] ?? 0) + 1)}</span>
        </div>
      </div>
    </Modal>
  );
}
