import React, { useMemo, useState } from "react";
import { Boxes, ArrowDownCircle, ArrowUpCircle, PackageX, Plus, Minus, RotateCcw, Wrench } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, EmptyState, Field, Modal, SearchBox, Select0, Stat, Tabs, SectionTitle, ProgressBar } from "./shared";
import { faDate, faNum, faDigits, relTime } from "../lib/util";
import type { Part } from "../lib/types";

const partState = (p: Part) => (p.stock === 0 ? { fa: "ناموجود", tone: "danger" as const } : p.stock <= p.min ? { fa: "کسری", tone: "warn" as const } : { fa: "کافی", tone: "ok" as const });
const MOVE_FA = { issue: { fa: "حواله مصرف", tone: "danger" as const, icon: <Minus size={13} /> }, receipt: { fa: "رسید انبار", tone: "ok" as const, icon: <Plus size={13} /> }, return: { fa: "مرجوعی", tone: "info" as const, icon: <RotateCcw size={13} /> }, adjust: { fa: "تعدیل", tone: "warn" as const, icon: <Boxes size={13} /> } };

export default function Parts() {
  const { db, dispatch, toast, session } = useStore();
  const [tab, setTab] = useState("stock");
  const [q, setQ] = useState("");
  const [grp, setGrp] = useState("all");
  const [movePart, setMovePart] = useState<Part | null>(null);
  const [moveType, setMoveType] = useState<"issue" | "receipt" | "return">("issue");
  const [qty, setQty] = useState("");
  const [ref, setRef] = useState("");
  const [bomEq, setBomEq] = useState(db.equipment[0]?.id ?? "");

  const groups = [...new Set(db.parts.map((p) => p.group))];
  const can = session && ["admin", "manager", "planner", "technician"].includes(session.role);

  const filtered = db.parts.filter((p) => `${p.name} ${p.code} ${p.brand}`.toLowerCase().includes(q.toLowerCase()) && (grp === "all" || p.group === grp));
  const low = db.parts.filter((p) => p.stock <= p.min);
  const stockValue = db.parts.reduce((s, p) => s + p.stock * p.price, 0);

  const doMove = () => {
    const n = Number(qty);
    if (!n || n <= 0) { toast("تعداد معتبر وارد کنید", "warn"); return; }
    if (moveType === "issue" && n > movePart!.stock) { toast(`موجودی کافی نیست (موجودی: ${faNum(movePart!.stock)})`, "danger"); return; }
    if (!ref.trim()) { toast("مرجع حرکت (WO/EM/PO) را وارد کنید", "warn"); return; }
    dispatch({ type: "partMove", partId: movePart!.id, move: moveType, qty: n, ref: ref.trim(), user: session!.username });
    toast(`«${movePart!.name}» — ${MOVE_FA[moveType].fa} به تعداد ${faNum(n)} ثبت شد`, "ok");
    setMovePart(null); setQty(""); setRef("");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="اقلام انبار" value={faNum(db.parts.length)} icon={<Boxes size={19} />} />
        <Stat label="کسری / ناموجود" value={faNum(low.length)} tone={low.length ? "danger" : "ok"} icon={<PackageX size={19} />} sub={low.map((p) => p.name).slice(0, 2).join("، ")} />
        <Stat label="ارزش موجودی" value={`${faNum(stockValue / 1000000)} م.ریال`} tone="brand" icon={<Boxes size={19} />} />
        <Stat label="تراکنش‌ها" value={faNum(db.movements.length)} tone="accent" icon={<ArrowUpCircle size={19} />} />
      </div>

      <div className="card anim-fadeUp">
        <div className="px-4 pt-1">
          <Tabs active={tab} onChange={setTab} tabs={[
            { id: "stock", label: "موجودی" }, { id: "moves", label: "تراکنش‌ها" }, { id: "bom", label: "BOM تجهیزات" }, { id: "alerts", label: `هشدارها (${faNum(low.length)})` },
          ]} />
        </div>
        <div className="p-4">
          {tab === "stock" && (
            <>
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="نام، کد، برند…" /></div>
                <Select0 value={grp} onChange={setGrp} options={[["all", "همه گروه‌ها"], ...groups.map((g) => [g, g] as [string, string])]} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0">
                  <thead><tr className="bg-paper/70"><th className="th">قطعه</th><th className="th">گروه</th><th className="th">انبار / قفسه</th><th className="th w-56">سطح موجودی</th><th className="th">قیمت (ریال)</th><th className="th">وضعیت</th><th className="th" /></tr></thead>
                  <tbody>
                    {filtered.map((p) => {
                      const st = partState(p);
                      const ratio = Math.min(100, (p.stock / p.max) * 100);
                      return (
                        <tr key={p.id} className="rowh">
                          <td className="td"><div className="font-bold text-ink">{p.name}</div><div className="text-[10px] text-steel font-mono" dir="ltr">{p.code} · {p.brand}</div></td>
                          <td className="td">{p.group}</td>
                          <td className="td text-steel">{p.warehouse} / <span dir="ltr">{p.bin}</span></td>
                          <td className="td">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 relative">
                                <ProgressBar value={ratio} tone={st.tone} />
                                <span className="absolute top-[-3px] h-3 w-0.5 bg-ink/50" style={{ left: `${(p.min / p.max) * 100}%` }} title="حداقل" />
                              </div>
                              <span className="text-[11.5px] font-bold text-ink whitespace-nowrap">{faNum(p.stock)} <span className="text-steel font-medium">{p.unit}</span></span>
                            </div>
                          </td>
                          <td className="td">{faNum(p.price)}</td>
                          <td className="td"><Badge tone={st.tone}>{st.fa}</Badge></td>
                          <td className="td">
                            {can && <button className="btn-soft !py-1 !px-2.5 !text-[11px]" onClick={() => setMovePart(p)}>حرکت ±</button>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filtered.length === 0 && <EmptyState title="قطعه‌ای یافت نشد" />}
              </div>
            </>
          )}

          {tab === "moves" && (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0">
                <thead><tr className="bg-paper/70"><th className="th">نوع</th><th className="th">قطعه</th><th className="th">تعداد</th><th className="th">مرجع</th><th className="th">کاربر</th><th className="th">زمان</th></tr></thead>
                <tbody>
                  {db.movements.map((m) => {
                    const p = db.parts.find((x) => x.id === m.partId);
                    const meta = MOVE_FA[m.type];
                    return (
                      <tr key={m.id} className="rowh">
                        <td className="td"><Badge tone={meta.tone}>{meta.icon} {meta.fa}</Badge></td>
                        <td className="td font-bold text-ink">{p?.name}</td>
                        <td className="td font-bold" dir="ltr">{m.qty > 0 ? `+${faNum(m.qty)}` : faNum(m.qty)}</td>
                        <td className="td text-steel" dir="ltr">{m.ref}</td>
                        <td className="td text-steel">{m.user}</td>
                        <td className="td text-steel text-[11px]">{relTime(m.date)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === "bom" && (
            <div>
              <div className="mb-4 flex items-center gap-2">
                <Wrench size={16} className="text-brand" />
                <select className="inp !w-72" value={bomEq} onChange={(e) => setBomEq(e.target.value)}>
                  {db.equipment.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.code})</option>)}
                </select>
              </div>
              {(() => {
                const eq = db.equipment.find((e) => e.id === bomEq);
                if (!eq || eq.bom.length === 0) return <EmptyState title="BOM تعریف نشده" desc="برای این تجهیز لیست قطعاتی ثبت نشده است." />;
                return (
                  <div className="space-y-2">
                    {eq.bom.map((b) => {
                      const p = db.parts.find((x) => x.id === b.partId);
                      const st = p ? partState(p) : { fa: "نامشخص", tone: "neutral" as const };
                      return (
                        <div key={b.partId} className="flex flex-wrap items-center gap-3 rounded-xl border border-linesoft px-3.5 py-2.5">
                          <Boxes size={15} className="text-brand" />
                          <span className="flex-1 text-[12.5px] font-bold text-ink">{p?.name}</span>
                          <span className="text-[11px] text-steel">{faNum(b.qty)} {p?.unit} مصرف هر سرویس</span>
                          <span className="text-[11px] text-steel">موجودی: {faNum(p?.stock ?? 0)}</span>
                          <Badge tone={st.tone}>{st.fa}</Badge>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {tab === "alerts" && (
            low.length === 0 ? <EmptyState title="هشداری نیست" desc="موجودی همه اقلام بالای نقطه سفارش است." /> : (
              <div className="space-y-2.5">
                {low.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/30 bg-dangersoft/40 px-3.5 py-3">
                    <PackageX size={17} className="text-danger shrink-0" />
                    <div className="flex-1 min-w-44">
                      <div className="text-[13px] font-bold text-ink">{p.name}</div>
                      <div className="text-[10.5px] text-steel">موجودی {faNum(p.stock)} — حداقل {faNum(p.min)} — نقطه سفارش فعال</div>
                    </div>
                    <button className="btn-ghost !py-1.5 !text-[11.5px]" onClick={() => { dispatch({ type: "addNotif", notif: { id: Math.random().toString(36).slice(2), kind: "Purchase Request", title: "درخواست خرید", body: `نیاز به خرید «${p.name}» — ${faNum(p.max - p.stock)} ${p.unit}`, date: new Date().toISOString(), read: false, severity: "warn" } }); toast("درخواست خرید به تدارکات ارسال شد", "info"); }}>
                      <ArrowUpCircle size={14} /> درخواست خرید
                    </button>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      <Modal open={!!movePart} onClose={() => setMovePart(null)} title={`ثبت حرکت — ${movePart?.name ?? ""}`}
        footer={<><button className="btn-ghost" onClick={() => setMovePart(null)}>انصراف</button><button className="btn-primary" onClick={doMove}>ثبت حرکت</button></>}>
        <div className="space-y-3">
          <Field label="نوع حرکت" required>
            <div className="grid grid-cols-3 gap-2">
              {(["issue", "receipt", "return"] as const).map((t) => (
                <button key={t} onClick={() => setMoveType(t)} className={`btn !py-2 ${moveType === t ? (t === "issue" ? "btn-danger" : "btn-ok") : "btn-ghost"}`}>
                  {t === "issue" ? "حواله مصرف" : t === "receipt" ? "رسید انبار" : "مرجوعی"}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="تعداد" required><input type="number" dir="ltr" className="inp text-center font-bold" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
            <Field label="مرجع (WO / EM / PO)" required><input dir="ltr" className="inp" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="WO-1405-00003" /></Field>
          </div>
          <p className="text-[11px] text-steel bg-paper rounded-lg px-3 py-2">موجودی فعلی: <b>{faNum(movePart?.stock ?? 0)}</b> {movePart?.unit} · رزرو و Transfer بین انبارها از ماژول انبار انجام می‌شود.</p>
        </div>
      </Modal>
    </div>
  );
}
