import React, { useMemo, useState } from "react";
import { ClipboardCheck, Check, X, Camera, Search, QrCode, Save, Send, ArrowRight, AlertTriangle, Zap, WifiOff, CheckCircle2, Gauge } from "lucide-react";
import { useStore } from "../state/store";
import { DAILY_CHECKLIST } from "../data/seed";
import { Badge, SectionTitle } from "./shared";
import { faDate, faNum, faDigits, faTime } from "../lib/util";
import { formatNumber } from "../state/store";
import type { DailyItemValue } from "../lib/types";

export default function DailyControl() {
  const { db, dispatch, toast, session } = useStore();
  const [eqId, setEqId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Record<string, DailyItemValue>>({});
  const [meter, setMeter] = useState<string>("");
  const [shift, setShift] = useState("صبح");
  const [autoEM, setAutoEM] = useState(true);
  const [note, setNote] = useState("");
  const [done, setDone] = useState<{ number: string; emNumber?: string; offline: boolean } | null>(null);
  const [err, setErr] = useState("");

  const eq = db.equipment.find((e) => e.id === eqId);
  const draft = eqId ? db.drafts[eqId] : undefined;

  const nokIds = Object.entries(items).filter(([k, v]) => {
    const it = DAILY_CHECKLIST.find((c) => c.id === k);
    if (!it) return false;
    if (it.type === "numeric" && v.value !== undefined) return v.value < (it.min ?? -Infinity) || v.value > (it.max ?? Infinity);
    return v.status === "nok";
  }).map(([k]) => k);

  const openEq = (id: string) => {
    setEqId(id);
    setErr("");
    const e = db.equipment.find((x) => x.id === id);
    setMeter(String(e?.hourMeter ?? 0));
    const d = db.drafts[id];
    if (d) { setItems(d.items); if (d.meter) setMeter(String(d.meter)); toast("پیش‌نویس ذخیره‌شده بازیابی شد", "info"); }
    else setItems({});
  };

  const setItem = (id: string, patch: DailyItemValue) => setItems((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const saveDraft = () => {
    if (!eqId) return;
    dispatch({ type: "saveDraft", equipmentId: eqId, data: { equipmentId: eqId, items, meter: Number(meter) } });
    toast("پیش‌نویس ذخیره شد — اطلاعات از بین نمی‌رود", "info");
  };

  const submit = () => {
    if (!eq || !eqId) return;
    // validations
    for (const it of DAILY_CHECKLIST) {
      const v = items[it.id];
      if (it.type === "oknok" && !v?.status) { setErr(`وضعیت «${it.label}» مشخص نشده است`); return; }
      if (it.type === "numeric" && v?.value === undefined) { setErr(`مقدار «${it.label}» را وارد کنید`); return; }
      if (it.type === "numeric" && v?.value !== undefined && (v.value < (it.min ?? -Infinity) || v.value > (it.max ?? Infinity)) && !v.note) {
        setErr(`«${it.label}» خارج از محدوده مجاز است — برای ثبت، توضیح الزامی است`); return;
      }
      if (it.type === "select" && !v?.note) { setErr(`گزینه «${it.label}» را انتخاب کنید`); return; }
      if (nokIds.includes(it.id) && !v?.note) { setErr(`برای مورد NOK «${it.label}» شرح مشکل الزامی است`); return; }
    }
    const rec = {
      id: "", temp: !db.online, equipmentId: eqId, date: new Date().toISOString(), shift, userId: session!.id,
      items, meter: Number(meter), nokCount: nokIds.length, note,
    };
    dispatch({ type: "createDaily", user: session!.username, rec, autoEM });
    if (!db.online) {
      setDone({ number: "در صف همگام‌سازی", offline: true });
      toast("فرم در IndexedDB ذخیره شد — پس از اتصال، شماره نهایی صادر می‌شود", "warn");
    } else {
      const c = (db.counters["DLY"] ?? 0) + 1;
      const number = formatNumber(db, "DLY", c);
      const createdEm = autoEM && nokIds.length > 0 && db.settings.rules.autoEM;
      setDone({ number, offline: false, emNumber: createdEm ? "EM جدید (شماره‌گذاری شد)" : undefined });
      toast(`کنترل روزانه با شماره ${faDigits(number)} ثبت شد`, "ok");
      if (createdEm) toast("EM خودکار بر اساس قانون Auto-EM ایجاد شد", "danger");
    }
    dispatch({ type: "saveDraft", equipmentId: eqId, data: null });
    setItems({}); setNote(""); setErr("");
  };

  /* ------------------------------ success screen ------------------------------ */
  if (done) {
    return (
      <div className="max-w-lg mx-auto anim-pop">
        <div className="card p-8 text-center">
          <span className="w-16 h-16 mx-auto rounded-2xl bg-oksoft text-ok flex items-center justify-center"><CheckCircle2 size={34} /></span>
          <h2 className="font-display text-2xl text-ink mt-4">کنترل روزانه ثبت شد</h2>
          <p className="text-[13px] text-steel mt-1.5">شماره ثبت: <b className="text-navy" dir="ltr">{done.number}</b></p>
          {done.offline && (
            <div className="mt-3 flex items-center justify-center gap-2 text-[12px] font-bold text-warn bg-warnsoft rounded-lg px-3 py-2">
              <WifiOff size={15} /> آفلاین ثبت شد — پس از Sync شماره نهایی اختصاص می‌یابد (Idempotent)
            </div>
          )}
          {done.emNumber && (
            <div className="mt-3 flex items-center justify-center gap-2 text-[12px] font-bold text-danger bg-dangersoft rounded-lg px-3 py-2">
              <Zap size={15} /> {done.emNumber}
            </div>
          )}
          <div className="flex justify-center gap-2 mt-6">
            <button className="btn-ghost" onClick={() => { setDone(null); setEqId(null); }}><ArrowRight size={15} /> تجهیز بعدی</button>
            <button className="btn-accent" onClick={() => { setDone(null); if (eqId) openEq(eqId); }}><ClipboardCheck size={15} /> ثبت جدید برای همین تجهیز</button>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------ equipment pick ------------------------------ */
  if (!eq) {
    const list = db.equipment.filter((e) => `${e.name} ${e.code}`.toLowerCase().includes(q.toLowerCase()));
    return (
      <div className="space-y-4">
        <div className="card p-4 flex flex-wrap items-center gap-3 anim-fadeUp">
          <div className="relative flex-1 min-w-56">
            <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3 text-steel" />
            <input className="inp !pr-9 !py-2.5" placeholder="جستجوی نام یا کد تجهیز…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          </div>
          <button className="btn-soft !py-2.5" onClick={() => { toast("اسکنر QR فعال شد — دوربین را روی برچسب تجهیز بگیرید", "info"); if (list[0]) setTimeout(() => openEq(list[0].id), 900); }}>
            <QrCode size={16} /> اسکن QR / بارکد
          </button>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 stagger">
          {list.map((e) => {
            const hasDraft = !!db.drafts[e.id];
            const unit = db.units.find((u) => u.id === e.unitId);
            return (
              <button key={e.id} onClick={() => openEq(e.id)} className="card p-4 text-right hover:shadow-pop hover:-translate-y-0.5 transition-all cursor-pointer group">
                <div className="flex items-center justify-between">
                  <span className={`w-2.5 h-2.5 rounded-full ${e.status === "running" ? "bg-ok" : e.status === "down" ? "bg-danger animate-pulse" : "bg-warn"}`} />
                  {hasDraft && <Badge tone="accent"><Save size={10} /> پیش‌نویس</Badge>}
                </div>
                <div className="text-[14px] font-extrabold text-ink group-hover:text-brand transition mt-2">{e.name}</div>
                <div className="text-[10.5px] text-steel font-mono mt-0.5" dir="ltr">{e.code}</div>
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-linesoft text-[10.5px] text-steel">
                  <span>{unit?.name} · {e.location}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-brand">شروع کنترل <ArrowRight size={11} className="rotate-180" /></span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* -------------------------------- form -------------------------------- */
  const prevMeter = eq.hourMeter;
  const meterVal = Number(meter);
  const meterDiff = meterVal - prevMeter;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="card p-4 flex flex-wrap items-center gap-3 anim-fadeUp">
        <button className="btn-ghost !px-2.5" onClick={() => { setEqId(null); setErr(""); }}><ArrowRight size={16} /></button>
        <div className="flex-1 min-w-40">
          <div className="font-display text-lg text-ink leading-6">{eq.name}</div>
          <div className="text-[11px] text-steel">{eq.code} · {faDate(new Date())} · ساعت {faTime(new Date())}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-steel">شیفت:</span>
          <div className="flex rounded-lg border border-line overflow-hidden">
            {db.settings.shifts.map((s) => (
              <button key={s.id} onClick={() => setShift(s.name)}
                className={`px-3 py-1.5 text-[12px] font-bold transition cursor-pointer ${shift === s.name ? "bg-navy text-white" : "bg-surface text-inksoft hover:bg-paper"}`}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!db.online && (
        <div className="flex items-center gap-2 text-[12px] font-bold text-warn bg-warnsoft border border-warn/30 rounded-xl px-3.5 py-2.5 anim-fadeUp">
          <WifiOff size={15} /> حالت آفلاین — فرم محلی ذخیره می‌شود و پس از اتصال، بدون Duplicate شماره‌گذاری خواهد شد.
        </div>
      )}

      <div className="card p-4 anim-fadeUp">
        <SectionTitle>چک‌لیست کنترل ({faNum(DAILY_CHECKLIST.length)} آیتم)</SectionTitle>
        <div className="space-y-3">
          {DAILY_CHECKLIST.map((it) => {
            const v = items[it.id] ?? {};
            const isNok = nokIds.includes(it.id);
            return (
              <div key={it.id} className={`rounded-xl border p-3.5 transition-colors ${isNok ? "border-danger/50 bg-dangersoft/40" : v.status === "ok" || (it.type !== "oknok" && v.value !== undefined) || v.note ? "border-ok/40 bg-oksoft/30" : "border-linesoft"}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex-1 min-w-40 text-[13px] font-bold text-ink">
                    {it.label}
                    {it.min !== undefined && <span className="text-[10.5px] text-steel font-medium"> — محدوده مجاز: {faDigits(it.min)} تا {faDigits(it.max)} {it.unit}</span>}
                    {it.photo && <span className="inline-flex items-center gap-1 text-[10px] text-steel mr-2"><Camera size={11} /> عکس در صورت NOK</span>}
                  </span>

                  {it.type === "oknok" && (
                    <div className="flex gap-2">
                      <button onClick={() => setItem(it.id, { status: "ok" })}
                        className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-extrabold transition-all cursor-pointer active:scale-95 ${v.status === "ok" ? "bg-ok text-white shadow-sm" : "bg-paper text-steel hover:bg-oksoft hover:text-ok"}`}>
                        <Check size={16} strokeWidth={3} /> OK
                      </button>
                      <button onClick={() => setItem(it.id, { status: "nok" })}
                        className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-extrabold transition-all cursor-pointer active:scale-95 ${v.status === "nok" ? "bg-danger text-white shadow-sm" : "bg-paper text-steel hover:bg-dangersoft hover:text-danger"}`}>
                        <X size={16} strokeWidth={3} /> NOK
                      </button>
                    </div>
                  )}

                  {it.type === "numeric" && (
                    <div className="flex items-center gap-2">
                      <input type="number" dir="ltr" className={`inp !w-28 text-center font-bold ${isNok ? "!border-danger" : ""}`} value={v.value ?? ""}
                        placeholder="—"
                        onChange={(e) => setItem(it.id, { value: e.target.value === "" ? undefined : Number(e.target.value) })} />
                      <span className="text-[11px] font-bold text-steel w-10">{it.unit}</span>
                      {v.value !== undefined && (isNok ? <Badge tone="danger"><AlertTriangle size={10} /> خارج محدوده</Badge> : <Badge tone="ok">سالم</Badge>)}
                    </div>
                  )}

                  {it.type === "select" && (
                    <div className="flex gap-1.5">
                      {(it.options ?? []).map((o) => (
                        <button key={o} onClick={() => setItem(it.id, { note: o })}
                          className={`rounded-lg px-3 py-1.5 text-[12px] font-bold transition cursor-pointer ${v.note === o ? "bg-navy text-white" : "bg-paper text-inksoft hover:bg-paper/70 border border-line"}`}>
                          {o}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {isNok && (
                  <div className="mt-3 space-y-2 anim-fadeUp">
                    <textarea className="inp min-h-16 !bg-surface" placeholder="شرح مشکل (الزامی) — محل، شدت، شرایط بروز…" value={v.note && v.status === "nok" ? v.note : v.note ?? ""} onChange={(e) => setItem(it.id, { note: e.target.value })} />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-steel">شدت:</span>
                      {(["low", "medium", "high"] as const).map((s) => (
                        <button key={s} onClick={() => setItem(it.id, { severity: s, ...(v.note ? {} : {}) })}
                          className={`chip ${v.severity === s ? (s === "high" ? "!border-danger !text-danger !bg-dangersoft" : s === "medium" ? "!border-warn !text-warn !bg-warnsoft" : "!border-ok !text-ok !bg-oksoft") : ""}`}>
                          {s === "low" ? "کم" : s === "medium" ? "متوسط" : "زیاد"}
                        </button>
                      ))}
                      {it.photo && <button className="chip" onClick={() => toast("ماژول دوربین — عکس به مورد NOK پیوست شد", "info")}><Camera size={12} /> پیوست عکس</button>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* meter */}
          <div className="rounded-xl border border-line bg-navy text-white p-4 flex flex-wrap items-center gap-4">
            <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"><Gauge size={20} className="text-accent" /></span>
            <div className="flex-1 min-w-36">
              <div className="text-[13px] font-bold">ساعت‌کار تجهیز (Hour Meter)</div>
              <div className="text-[10.5px] text-[#8fa8bc]">قبلی: {faNum(prevMeter)} ساعت</div>
            </div>
            <input type="number" dir="ltr" className="inp !w-32 !bg-white/10 !border-white/20 !text-white text-center font-bold" value={meter} onChange={(e) => setMeter(e.target.value)} />
            <Badge tone={meterDiff < 0 ? "danger" : "ok"}>Δ {faNum(Math.max(0, meterDiff))} ساعت</Badge>
          </div>

          <div className="rounded-xl border border-linesoft p-3.5">
            <div className="text-[12px] font-bold text-inksoft mb-1.5">یادداشت کلی بازرس (اختیاری)</div>
            <textarea className="inp min-h-14" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مشاهدات تکمیلی…" />
          </div>
        </div>
      </div>

      {err && <div className="flex items-center gap-2 text-[12.5px] font-bold text-danger bg-dangersoft border border-danger/30 rounded-xl px-3.5 py-3 anim-shake"><AlertTriangle size={16} /> {err}</div>}

      <div className="card p-4 flex flex-wrap items-center gap-3 sticky bottom-3 z-20 shadow-pop anim-fadeUp">
        <div className="flex-1 min-w-44">
          {nokIds.length > 0 ? (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={autoEM} onChange={(e) => setAutoEM(e.target.checked)} className="accent-[#c94f43] w-4 h-4" />
              <span className="text-[12.5px] font-bold text-ink">ایجاد خودکار EM برای موارد NOK</span>
              <Badge tone="danger">{faNum(nokIds.length)} NOK</Badge>
            </label>
          ) : (
            <span className="text-[12px] text-ok font-bold flex items-center gap-1.5"><Check size={14} /> همه موارد تا اینجا سالم</span>
          )}
        </div>
        <button className="btn-ghost" onClick={saveDraft}><Save size={15} /> ذخیره پیش‌نویس</button>
        <button className="btn-accent !px-6" onClick={submit}><Send size={15} /> ثبت نهایی</button>
      </div>
    </div>
  );
}
