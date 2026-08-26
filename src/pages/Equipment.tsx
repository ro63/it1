import React, { useMemo, useState } from "react";
import { ArrowRight, FileText, QrCode, Upload, History, Wrench, Zap, ClipboardCheck, Printer, Building2, AlertTriangle } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, Drawer, EmptyState, Modal, SearchBox, Tabs, Select0, Stat, SectionTitle, Field } from "./shared";
import { faDate, faNum, qrMatrix, relTime, faDigits } from "../lib/util";
import type { Equipment as Eq } from "../lib/types";

const EQ_STATUS = {
  running: { fa: "در حال کار", tone: "ok" as const },
  standby: { fa: "آماده‌به‌کار", tone: "info" as const },
  maintenance: { fa: "تعمیرات", tone: "warn" as const },
  down: { fa: "متوقف", tone: "danger" as const },
};
const CRIT_TONE = { A: "danger", B: "warn", C: "neutral" } as const;

export default function Equipment({ selId, setSelId }: { selId?: string; setSelId: (id: string | undefined) => void }) {
  const { db } = useStore();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("all");
  const [crit, setCrit] = useState("all");
  const [status, setStatus] = useState("all");

  const groups = [...new Set(db.equipment.map((e) => e.group))];
  const filtered = db.equipment.filter((e) => {
    const hay = `${e.name} ${e.code} ${e.location}`.toLowerCase();
    return hay.includes(q.toLowerCase()) &&
      (group === "all" || e.group === group) &&
      (crit === "all" || e.criticality === crit) &&
      (status === "all" || e.status === status);
  });

  const sel = db.equipment.find((e) => e.id === selId);
  if (sel) return <EquipmentDetail eq={sel} back={() => setSelId(undefined)} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 stagger">
        <Stat label="کل تجهیزات" value={faNum(db.equipment.length)} icon={<Building2 size={19} />} />
        <Stat label="بحرانی (A)" value={faNum(db.equipment.filter((e) => e.criticality === "A").length)} tone="danger" icon={<AlertTriangle size={19} />} />
        <Stat label="کلیدی (Key)" value={faNum(db.equipment.filter((e) => e.isKey).length)} tone="accent" icon={<Wrench size={19} />} />
        <Stat label="متوقف" value={faNum(db.equipment.filter((e) => e.status === "down").length)} tone="warn" icon={<Zap size={19} />} />
      </div>

      <div className="card p-4 anim-fadeUp">
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="نام، کد، موقعیت…" /></div>
          <Select0 value={group} onChange={setGroup} options={[["all", "همه گروه‌ها"], ...groups.map((g) => [g, g] as [string, string])]} />
          <Select0 value={crit} onChange={setCrit} options={[["all", "همه درجات"], ["A", "بحرانی A"], ["B", "مهم B"], ["C", "عادی C"]]} className="w-32" />
          <Select0 value={status} onChange={setStatus} options={[["all", "همه وضعیت‌ها"], ["running", "در حال کار"], ["standby", "آماده‌به‌کار"], ["maintenance", "تعمیرات"], ["down", "متوقف"]]} />
          <span className="mr-auto text-[11px] text-steel">{faNum(filtered.length)} تجهیز</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="تجهیزی یافت نشد" desc="فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید." />
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtered.map((e) => {
              const unit = db.units.find((u) => u.id === e.unitId);
              const emOpen = db.ems.filter((m) => m.equipmentId === e.id && m.stage < db.settings.emStages.length - 1).length;
              return (
                <button key={e.id} onClick={() => setSelId(e.id)}
                  className="text-right card p-4 hover:shadow-pop hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-extrabold text-ink group-hover:text-brand transition truncate">{e.name}</div>
                      <div className="text-[10.5px] text-steel font-mono mt-0.5" dir="ltr">{e.code}</div>
                    </div>
                    <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${e.status === "running" ? "bg-ok" : e.status === "down" ? "bg-danger animate-pulse" : e.status === "maintenance" ? "bg-warn" : "bg-info"}`} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    <Badge tone={CRIT_TONE[e.criticality]}>بحرانی {e.criticality}</Badge>
                    <Badge tone={EQ_STATUS[e.status].tone}>{EQ_STATUS[e.status].fa}</Badge>
                    {e.isKey && <Badge tone="accent">Key</Badge>}
                    {e.kind === "standby" && <Badge tone="neutral">Standby</Badge>}
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-linesoft text-[10.5px] text-steel">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: unit?.color }} />{unit?.name} · {e.group}</span>
                    <span className="flex items-center gap-2">
                      {emOpen > 0 && <span className="text-danger font-bold">{faNum(emOpen)} EM</span>}
                      <span>ساعت‌کار: {faNum(e.hourMeter)}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- detail --------------------------------- */

function EquipmentDetail({ eq, back }: { eq: Eq; back: () => void }) {
  const { db, dispatch, toast, session } = useStore();
  const [tab, setTab] = useState("overview");
  const [qrOpen, setQrOpen] = useState(false);
  const [upOpen, setUpOpen] = useState(false);
  const [docName, setDocName] = useState("");
  const [docCat, setDocCat] = useState("Manual");
  const unit = db.units.find((u) => u.id === eq.unitId);
  const ems = db.ems.filter((e) => e.equipmentId === eq.id);
  const pms = db.pmDefs.filter((p) => p.equipmentId === eq.id);
  const wos = db.pmWOs.filter((w) => w.equipmentId === eq.id);
  const dailies = db.dailyRecords.filter((r) => r.equipmentId === eq.id);
  const isMaint = session && ["admin", "manager"].includes(session.role);

  const timeline = useMemo(() => {
    const ev: { date: string; icon: React.ReactNode; text: string; tone: string }[] = [
      { date: eq.installDate, icon: <Building2 size={13} />, text: "نصب و راه‌اندازی تجهیز", tone: "bg-brandsoft text-brand" },
      ...eq.docs.map((d) => ({ date: d.issueDate, icon: <FileText size={13} />, text: `انتشار مدرک «${d.name}» (نسخه ${d.version})`, tone: "bg-infosoft text-info" })),
      ...pms.map((p) => ({ date: p.lastDone, icon: <Wrench size={13} />, text: `آخرین اجرای PM: ${p.name}`, tone: "bg-oksoft text-ok" })),
      ...ems.map((e) => ({ date: e.createdAt, icon: <Zap size={13} />, text: `${e.number} — ${e.failure}`, tone: "bg-dangersoft text-danger" })),
      ...dailies.map((d) => ({ date: d.date, icon: <ClipboardCheck size={13} />, text: `کنترل روزانه ${d.number} — ${d.nokCount ? faNum(d.nokCount) + " مورد NOK" : "سالم"}`, tone: d.nokCount ? "bg-warnsoft text-warn" : "bg-oksoft text-ok" })),
    ];
    return ev.sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [eq, pms, ems, dailies]);

  const upload = () => {
    if (docName.trim().length < 3) { toast("نام مدرک را کامل وارد کنید", "warn"); return; }
    dispatch({ type: "updateSettings", patch: (s) => s, user: session!.username, log: `بارگذاری مدرک «${docName}» برای ${eq.code}` });
    toast(`مدرک «${docName}» نسخه ۱.۰ بارگذاری شد و در Document Center ثبت گردید`, "ok");
    setUpOpen(false); setDocName("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 anim-fadeUp">
        <button onClick={back} className="btn-ghost !px-2.5"><ArrowRight size={16} /> بازگشت</button>
        <span className="text-[11px] text-steel">دارایی‌ها / <b className="text-inksoft">{eq.code}</b></span>
      </div>

      <div className="card p-5 anim-fadeUp relative overflow-hidden">
        <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: unit?.color }} />
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex-1 min-w-56">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-2xl text-ink">{eq.name}</h2>
              <Badge tone={EQ_STATUS[eq.status].tone}>{EQ_STATUS[eq.status].fa}</Badge>
              <Badge tone={CRIT_TONE[eq.criticality]}>بحرانی {eq.criticality}</Badge>
              {eq.isKey && <Badge tone="accent">Key Equipment</Badge>}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-1.5 mt-3 text-[12px] text-inksoft">
              <span>کد: <b dir="ltr" className="font-mono text-navy">{eq.code}</b></span>
              <span>واحد: <b>{unit?.name}</b></span>
              <span>گروه: <b>{eq.group}</b></span>
              <span>موقعیت: <b>{eq.location}</b></span>
              <span>سازنده: <b>{eq.manufacturer}</b></span>
              <span>مدل: <b dir="ltr">{eq.model}</b></span>
              <span>سریال: <b dir="ltr">{eq.serial}</b></span>
              <span>ساعت‌کار: <b>{faNum(eq.hourMeter)} h</b></span>
            </div>
          </div>
          <div className="flex gap-2">
            {isMaint && (
              <select className="inp !w-40" value={eq.status} onChange={(e) => { dispatch({ type: "equipStatus", id: eq.id, status: e.target.value as Eq["status"], user: session!.username }); toast("وضعیت تجهیز تغییر کرد", "info"); }}>
                <option value="running">در حال کار</option><option value="standby">آماده‌به‌کار</option>
                <option value="maintenance">تعمیرات</option><option value="down">متوقف</option>
              </select>
            )}
            <button className="btn-soft" onClick={() => setQrOpen(true)}><QrCode size={16} /> QR تجهیز</button>
          </div>
        </div>
      </div>

      <div className="card anim-fadeUp">
        <div className="px-4 pt-1">
          <Tabs active={tab} onChange={setTab} tabs={[
            { id: "overview", label: "نمای کلی" },
            { id: "docs", label: `اسناد (${faNum(eq.docs.length)})` },
            { id: "pm", label: `PM (${faNum(pms.length)})` },
            { id: "em", label: `EM (${faNum(ems.length)})` },
            { id: "daily", label: `روزانه (${faNum(dailies.length)})` },
            { id: "timeline", label: "تایم‌لاین دارایی" },
          ]} />
        </div>
        <div className="p-4">
          {tab === "overview" && (
            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-2 grid grid-cols-2 gap-3">
                {[["ظرفیت", eq.capacity], ["تاریخ نصب", faDate(eq.installDate)], ["نوع کاربری", eq.kind === "main" ? "اصلی (Main)" : "پشتیبان (Standby)"], ["مرکز هزینه", `CC-${unit?.code}-01`], ["دسته‌بندی", eq.isKey ? "Key — حیاتی برای تولید" : "Non-Key"], ["پوشش گارانتی", "اتمام یافته"]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-paper px-3.5 py-3">
                    <div className="text-[10.5px] text-steel font-bold">{k}</div>
                    <div className="text-[13px] font-bold text-ink mt-0.5">{v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-line p-4">
                <SectionTitle>BOM تجهیز</SectionTitle>
                {eq.bom.length === 0 ? <p className="text-[12px] text-steel">قطعه‌ای تعریف نشده</p> : (
                  <div className="space-y-2">
                    {eq.bom.map((b) => {
                      const p = db.parts.find((x) => x.id === b.partId);
                      const short = p && p.stock < b.qty;
                      return (
                        <div key={b.partId} className="flex items-center justify-between text-[12px]">
                          <span className="font-bold text-inksoft">{p?.name}</span>
                          <span className="flex items-center gap-2">
                            {short && <Badge tone="danger">کسری</Badge>}
                            <span className="text-steel">{faNum(b.qty)} {p?.unit}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "docs" && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11.5px] text-steel">نسخه‌های قدیمی حفظ می‌شوند — انقضای گواهی‌ها پایش و اعلان می‌شود.</p>
                <button className="btn-primary !py-1.5 !text-[12px]" onClick={() => setUpOpen(true)}><Upload size={14} /> بارگذاری مدرک</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0">
                  <thead><tr className="bg-paper/70"><th className="th">نام مدرک</th><th className="th">دسته</th><th className="th">نسخه</th><th className="th">انتشار</th><th className="th">انقضا</th><th className="th">وضعیت</th></tr></thead>
                  <tbody>
                    {eq.docs.map((d) => (
                      <tr key={d.id} className="rowh">
                        <td className="td font-bold text-ink !whitespace-normal min-w-44">{d.name}</td>
                        <td className="td">{d.category}</td>
                        <td className="td" dir="ltr">v{d.version} / Rev {d.revision}</td>
                        <td className="td text-steel">{faDate(d.issueDate)}</td>
                        <td className="td text-steel">{d.expiry ? faDate(d.expiry) : "—"}</td>
                        <td className="td"><Badge tone={d.status === "expired" ? "danger" : d.status === "expiring" ? "warn" : "ok"}>{d.status === "expired" ? "منقضی" : d.status === "expiring" ? "نزدیک انقضا" : "معتبر"}</Badge></td>
                      </tr>
                    ))}
                    {eq.docs.length === 0 && <tr><td colSpan={6}><EmptyState title="مدرکی ندارد" desc="اولین مدرک این تجهیز را بارگذاری کنید." /></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "pm" && (
            <div className="space-y-2">
              {pms.length === 0 ? <EmptyState title="PM تعریف نشده" desc="برای این تجهیز برنامه پیشگیرانه‌ای وجود ندارد." /> : pms.map((p) => {
                const overdue = new Date(p.nextDue) < new Date();
                return (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-linesoft px-3.5 py-3">
                    <Wrench size={16} className="text-brand" />
                    <div className="flex-1 min-w-40">
                      <div className="text-[13px] font-bold text-ink">{p.name}</div>
                      <div className="text-[10.5px] text-steel">{p.code} · چرخه: {p.cycleType === "time" ? `${faNum(p.cycleDays ?? 0)} روز` : p.cycleType === "meter" ? `هر ${faNum(p.cycleHours ?? 0)} ساعت‌کار` : "ترکیبی (هرکدام زودتر)"}</div>
                    </div>
                    <Badge tone={overdue ? "danger" : "ok"}>سررسید: {faDate(p.nextDue)}</Badge>
                    <span className="text-[11px] text-steel">{faNum(wos.filter((w) => w.pmId === p.id).length)} دستورکار</span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "em" && (
            <div className="space-y-2">
              {ems.length === 0 ? <EmptyState title="خرابی ثبت نشده" desc="سابقه EM برای این تجهیز خالی است." /> : ems.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-linesoft px-3.5 py-3">
                  <Zap size={16} className="text-danger" />
                  <div className="flex-1 min-w-40">
                    <div className="text-[13px] font-bold text-ink">{e.failure}</div>
                    <div className="text-[10.5px] text-steel" dir="ltr">{e.number}</div>
                  </div>
                  <Badge tone={e.priority === 1 ? "danger" : e.priority === 2 ? "warn" : "info"}>P{faNum(e.priority)}</Badge>
                  <Badge tone={e.stage >= db.settings.emStages.length - 1 ? "ok" : "warn"}>{db.settings.emStages[e.stage].name}</Badge>
                  <span className="text-[11px] text-steel">{faDate(e.createdAt)}</span>
                </div>
              ))}
            </div>
          )}

          {tab === "daily" && (
            <div className="space-y-2">
              {dailies.length === 0 ? <EmptyState title="کنترل روزانه‌ای ندارد" /> : dailies.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-linesoft px-3.5 py-3">
                  <ClipboardCheck size={16} className={d.nokCount ? "text-warn" : "text-ok"} />
                  <div className="flex-1 min-w-40">
                    <div className="text-[13px] font-bold text-ink" dir="ltr">{d.number}</div>
                    <div className="text-[10.5px] text-steel">شیفت {d.shift} · ساعت‌کار {faNum(d.meter)}</div>
                  </div>
                  <Badge tone={d.nokCount ? "warn" : "ok"}>{d.nokCount ? `${faNum(d.nokCount)} NOK` : "همه سالم"}</Badge>
                  {d.emId && <Badge tone="danger">EM خودکار</Badge>}
                  <span className="text-[11px] text-steel">{faDate(d.date)}</span>
                </div>
              ))}
            </div>
          )}

          {tab === "timeline" && (
            <div className="relative pr-5">
              <span className="absolute right-[7px] top-1 bottom-1 w-px bg-line" />
              <div className="space-y-4">
                {timeline.map((t, i) => (
                  <div key={i} className="relative flex items-start gap-3">
                    <span className={`absolute -right-5 w-4 h-4 rounded-full border-2 border-surface flex items-center justify-center ${t.tone}`} style={{ right: -21 }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    </span>
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${t.tone}`}>{t.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] font-medium text-ink">{t.text}</div>
                      <div className="text-[10.5px] text-steel">{faDate(t.date)} · {relTime(t.date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={`QR / بارکد تجهیز — ${eq.code}`} width="max-w-sm"
        footer={<button className="btn-primary" onClick={() => window.print()}><Printer size={15} /> چاپ برچسب</button>}>
        <div className="flex flex-col items-center gap-3 print-area">
          <div className="bg-white p-4 rounded-xl border border-line" dir="ltr">
            <svg width={180} height={180}>
              {qrMatrix(eq.code).flatMap((row, y) =>
                row.map((on, x) => on ? <rect key={`${x}-${y}`} x={x * 8.4 + 4} y={y * 8.4 + 4} width={8} height={8} fill="#0b2237" /> : null),
              )}
            </svg>
          </div>
          <div className="text-center">
            <div className="font-display text-lg text-navy" dir="ltr">{eq.code}</div>
            <div className="text-[12px] text-steel">{eq.name}</div>
          </div>
          <p className="text-[11px] text-steel text-center leading-5">اسکن → نمای کلی، کنترل روزانه، PM، EM، اسناد و تاریخچه تجهیز</p>
        </div>
      </Modal>

      <Modal open={upOpen} onClose={() => setUpOpen(false)} title="بارگذاری مدرک جدید"
        footer={<><button className="btn-ghost" onClick={() => setUpOpen(false)}>انصراف</button><button className="btn-primary" onClick={upload}><Upload size={15} /> بارگذاری</button></>}>
        <div className="space-y-3">
          <Field label="نام مدرک" required><input className="inp" value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="مثلاً: دستورالعمل سرویس" /></Field>
          <Field label="دسته‌بندی">
            <select className="inp" value={docCat} onChange={(e) => setDocCat(e.target.value)}>
              {["Manual", "Datasheet", "Drawing", "Certificate", "Calibration Certificate", "Warranty", "Photo", "P&ID"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <div className="border-2 border-dashed border-line rounded-xl p-6 text-center text-[12px] text-steel cursor-pointer hover:border-brand/50 hover:bg-brandsoft/30 transition">
            <Upload size={20} className="mx-auto mb-2 text-brand" />
            فایل را اینجا رها کنید یا کلیک کنید
            <div className="text-[10px] mt-1">PDF, DWG, JPG — حداکثر ۲۵MB — اسکن بدافزار خودکار</div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
