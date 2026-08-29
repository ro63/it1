import React, { useMemo, useState } from "react";
import { Building2, Hash, Users, GitBranch, SlidersHorizontal, Palette, ShieldCheck, Database, Activity, Plus, ChevronUp, ChevronDown, Check, Power, HardDrive, RefreshCw, RotateCcw, AlertTriangle, ServerCog } from "lucide-react";
import { useStore } from "../state/store";
import { Badge, Field, Modal, SearchBox, Stat, Tabs, Toggle, SectionTitle, ProgressBar, EmptyState } from "./shared";
import { formatNumber } from "../state/store";
import { faDate, faNum, faDigits, jalaliYear, relTime, uid } from "../lib/util";
import type { FlowStage, Role } from "../lib/types";

const ROLE_FA: Record<Role, string> = { admin: "مدیر سیستم", manager: "مدیر نت", planner: "برنامه‌ریز", technician: "تکنسین", requester: "درخواست‌دهنده" };

export default function Admin() {
  const { db, session } = useStore();
  const [tab, setTab] = useState("units");
  const isSys = session?.role === "admin" || session?.role === "manager";

  if (!isSys) {
    return <EmptyState title="دسترسی محدود" desc="این بخش فقط برای مدیر سیستم و مدیر نت در دسترس است. سطح دسترسی شما: ROLE-BASED." />;
  }

  return (
    <div className="card anim-fadeUp">
      <div className="px-4 pt-1 overflow-x-auto">
        <Tabs active={tab} onChange={setTab} tabs={[
          { id: "units", label: "واحدها و کدها" },
          { id: "numbering", label: "موتور شماره‌گذاری" },
          { id: "users", label: "کاربران و نقش‌ها" },
          { id: "workflow", label: "گردش‌کار پویا" },
          { id: "rules", label: "قوانین و شخصی‌سازی" },
          { id: "audit", label: "حسابرسی و رویدادها" },
          { id: "system", label: "پشتیبان‌گیری و سلامت" },
        ]} />
      </div>
      <div className="p-4">
        {tab === "units" && <UnitsTab />}
        {tab === "numbering" && <NumberingTab />}
        {tab === "users" && <UsersTab />}
        {tab === "workflow" && <WorkflowTab />}
        {tab === "rules" && <RulesTab />}
        {tab === "audit" && <AuditTab />}
        {tab === "system" && <SystemTab />}
      </div>
    </div>
  );
}

/* ---------------------------------- units ---------------------------------- */
function UnitsTab() {
  const { db, dispatch, toast, session } = useStore();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [manager, setManager] = useState("");
  const [err, setErr] = useState("");

  const create = () => {
    const c = code.trim().toUpperCase();
    if (c.length < 2 || c.length > 5) { setErr("کد واحد باید ۲ تا ۵ کاراکتر انگلیسی باشد"); return; }
    if (db.units.some((u) => u.code === c)) { setErr(`کد ${c} تکراری است — کد باید Unique باشد`); return; }
    if (name.trim().length < 2) { setErr("نام واحد الزامی است"); return; }
    dispatch({ type: "addUnit", unit: { id: uid(), code: c, name: name.trim(), manager: manager.trim() || "—", active: true, color: "#0f6470" }, user: session!.username });
    toast(`واحد «${name}» با کد ${c} ایجاد شد — شمارنده مستقل فعال شد`, "ok");
    setOpen(false); setCode(""); setName(""); setManager(""); setErr("");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[11.5px] text-steel">هر واحد Code یکتا و Counter مستقل برای شماره‌گذاری درخواست دارد — هیچ واحدی برای ثبت درخواست وابسته به واحد دیگر نیست.</p>
        <button className="btn-accent shrink-0" onClick={() => setOpen(true)}><Plus size={15} /> واحد جدید</button>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {db.units.map((u) => {
          const users = db.users.filter((x) => x.unitId === u.id).length;
          const eqs = db.equipment.filter((e) => e.unitId === u.id).length;
          return (
            <div key={u.id} className={`rounded-xl border p-3.5 transition ${u.active ? "border-linesoft hover:shadow-card" : "border-line opacity-55"}`}>
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg text-white font-display text-sm flex items-center justify-center" style={{ background: u.color }}>{u.code.slice(0, 2)}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-extrabold text-ink">{u.name}</div>
                  <div className="text-[10px] text-steel font-mono" dir="ltr">{u.code} · Manager: {u.manager}</div>
                </div>
                <Toggle checked={u.active} onChange={(v) => { dispatch({ type: "updateUnit", id: u.id, patch: { active: v }, user: session!.username }); toast(v ? "واحد فعال شد" : "واحد غیرفعال شد (Soft)", v ? "ok" : "warn"); }} />
              </div>
              <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-linesoft text-[10.5px] text-steel">
                <span><b className="text-ink">{faNum(users)}</b> کاربر</span>
                <span><b className="text-ink">{faNum(eqs)}</b> تجهیز</span>
                <span className="mr-auto">شمارنده: <b className="text-navy" dir="ltr">{faNum(db.counters[u.code] ?? 0)}</b></span>
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="ایجاد واحد سازمانی"
        footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>انصراف</button><button className="btn-primary" onClick={create}><Check size={15} /> ایجاد واحد</button></>}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="کد واحد (Unique)" required hint="مثل MEC، ELE، INS"><input dir="ltr" className="inp font-mono uppercase" value={code} onChange={(e) => { setCode(e.target.value); setErr(""); }} maxLength={5} /></Field>
            <Field label="نام واحد" required><input className="inp" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          </div>
          <Field label="مدیر واحد"><input className="inp" value={manager} onChange={(e) => setManager(e.target.value)} /></Field>
          {err && <div className="text-[12px] font-bold text-danger bg-dangersoft rounded-lg px-3 py-2 anim-fadeUp">{err}</div>}
        </div>
      </Modal>
    </div>
  );
}

/* -------------------------------- numbering -------------------------------- */
function NumberingTab() {
  const { db, dispatch, toast, session } = useStore();
  const n = db.settings.numbering;
  const set = (patch: Partial<typeof n>) => dispatch({ type: "updateSettings", patch: (s) => ({ ...s, numbering: { ...s.numbering, ...patch } }), user: session!.username, log: "تغییر تنظیمات شماره‌گذاری" });
  const preview = formatNumber(db, "MEC", (db.counters["MEC"] ?? 0) + 1);

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="space-y-3.5">
        <SectionTitle>اجزای شماره درخواست</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-paper p-3"><Toggle checked={n.useUnitCode} onChange={(v) => set({ useUnitCode: v })} label="کد واحد (Prefix)" /></div>
          <div className="rounded-xl bg-paper p-3"><Toggle checked={n.useYear} onChange={(v) => set({ useYear: v })} label="سال شمسی" /></div>
        </div>
        {!n.useUnitCode && (
          <Field label="Prefix ثابت"><input dir="ltr" className="inp font-mono" value={n.prefix} onChange={(e) => set({ prefix: e.target.value })} /></Field>
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="جداکننده">
            <select className="inp" value={n.separator} onChange={(e) => set({ separator: e.target.value })}>
              {["-", "/", "_", "."].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="طول شمارنده">
            <select className="inp" value={n.counterLength} onChange={(e) => set({ counterLength: Number(e.target.value) })}>
              {[3, 4, 5, 6].map((s) => <option key={s} value={s}>{faNum(s)}</option>)}
            </select>
          </Field>
          <Field label="Reset">
            <select className="inp" value={n.reset} onChange={(e) => set({ reset: e.target.value as typeof n.reset })}>
              <option value="none">بدون Reset</option><option value="yearly">سالانه</option><option value="monthly">ماهانه</option>
            </select>
          </Field>
        </div>
        <div className="rounded-xl border border-accent/50 bg-accentsoft/50 p-4">
          <div className="text-[10.5px] font-bold text-accentdark mb-1">پیش‌نمایش زنده — درخواست بعدی مکانیک</div>
          <div className="font-display text-2xl text-navy" dir="ltr">{preview.replace(/[0-9]/g, (x) => "0123456789"[+x])}</div>
          <p className="text-[10.5px] text-steel mt-1.5">تولید شماره Server-Side و Transaction-Safe است — در حالت آفلاین، شماره نهایی پس از Sync صادر می‌شود تا Duplicate ممکن نباشد.</p>
        </div>
      </div>
      <div>
        <SectionTitle>شمارنده‌های مستقل واحدها</SectionTitle>
        <div className="space-y-2">
          {db.units.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-xl border border-linesoft px-3.5 py-2.5">
              <Hash size={14} className="text-brand" />
              <span className="flex-1 text-[12.5px] font-bold text-ink">{u.name}</span>
              <span className="text-[11px] font-mono text-steel" dir="ltr">{u.code}{n.separator}{jalaliYear()}{n.separator}{"0".repeat(Math.max(0, n.counterLength - String(db.counters[u.code] ?? 0).length))}{db.counters[u.code] ?? 0}</span>
              <Badge tone="brand">{faNum(db.counters[u.code] ?? 0)}</Badge>
              <button className="btn-ghost !py-1 !px-2 !text-[10.5px]" onClick={() => { dispatch({ type: "updateSettings", patch: (s) => s, user: session!.username, log: `درخواست Reset شمارنده ${u.code} — موکول به قانون ${n.reset === "yearly" ? "سالانه" : n.reset === "monthly" ? "ماهانه" : "دستی"}` }); toast(`Reset شمارنده ${u.code} طبق قانون «${n.reset === "yearly" ? "Reset سالانه" : n.reset === "monthly" ? "Reset ماهانه" : "بدون Reset خودکار"}» انجام می‌شود`, "info"); }}>Reset</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- users ---------------------------------- */
function UsersTab() {
  const { db, dispatch, toast, session } = useStore();
  const [q, setQ] = useState("");
  const list = db.users.filter((u) => `${u.name} ${u.username} ${u.personnelCode}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="نام، نام کاربری، کد پرسنلی…" /></div>
        <p className="text-[11px] text-steel mr-auto">Role و Data Scope جدا هستند — Backend محدوده داده هر نقش را Enforce می‌کند (Field-Level: قیمت فقط برای انبار و مدیر).</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead><tr className="bg-paper/70"><th className="th">کاربر</th><th className="th">نام کاربری</th><th className="th">واحد</th><th className="th">شیفت</th><th className="th">نقش</th><th className="th">وضعیت</th></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className="rowh">
                <td className="td">
                  <span className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full text-white text-[10.5px] font-bold flex items-center justify-center" style={{ background: u.color }}>{u.name.replace("مهندس ", "").slice(0, 2)}</span>
                    <span className="font-bold text-ink">{u.name}</span>
                    <span className="text-[9.5px] text-steel font-mono">#{u.personnelCode}</span>
                  </span>
                </td>
                <td className="td font-mono text-steel" dir="ltr">{u.username}</td>
                <td className="td">{db.units.find((x) => x.id === u.unitId)?.name}</td>
                <td className="td text-steel">{u.shift}</td>
                <td className="td">
                  <select className="inp !w-32 !py-1 !text-[11.5px]" value={u.role} onChange={(e) => { dispatch({ type: "updateUser", id: u.id, patch: { role: e.target.value as Role }, user: session!.username }); toast(`نقش ${u.name} تغییر کرد — تغییر نقش Audit شد`, "ok"); }}>
                    {(Object.keys(ROLE_FA) as Role[]).map((r) => <option key={r} value={r}>{ROLE_FA[r]}</option>)}
                  </select>
                </td>
                <td className="td">
                  <button onClick={() => { if (u.id === session?.id) { toast("نمی‌توانید حساب خود را غیرفعال کنید", "danger"); return; } dispatch({ type: "updateUser", id: u.id, patch: { active: !u.active }, user: session!.username }); toast(u.active ? "حساب غیرفعال شد (Account Deactivated)" : "حساب فعال شد", u.active ? "warn" : "ok"); }}
                    className={`badge cursor-pointer ${u.active ? "bg-oksoft text-ok hover:brightness-95" : "bg-dangersoft text-danger"}`}>
                    <Power size={10} /> {u.active ? "فعال" : "غیرفعال"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* --------------------------------- workflow -------------------------------- */
function WorkflowTab() {
  const { db, dispatch, toast, session } = useStore();
  const move = (flow: "pmStages" | "emStages", i: number, dir: -1 | 1) => {
    const arr = [...db.settings[flow]];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    dispatch({ type: "updateSettings", patch: (s) => ({ ...s, [flow]: arr }), user: session!.username, log: `جابجایی مرحله گردش‌کار ${flow}` });
  };
  const toggle = (flow: "pmStages" | "emStages", id: string) => {
    const arr = db.settings[flow].map((st: FlowStage) => (st.id === id ? { ...st, enabled: !st.enabled } : st));
    dispatch({ type: "updateSettings", patch: (s) => ({ ...s, [flow]: arr }), user: session!.username, log: `تغییر وضعیت مرحله ${id}` });
    toast("وضعیت مرحله تغییر کرد — گردش‌کار پویا به‌روزرسانی شد", "info");
  };
  const rename = (flow: "pmStages" | "emStages", id: string, name: string) => {
    const arr = db.settings[flow].map((st: FlowStage) => (st.id === id ? { ...st, name } : st));
    dispatch({ type: "updateSettings", patch: (s) => ({ ...s, [flow]: arr }), user: session!.username });
  };
  const Block = ({ flow, title, desc }: { flow: "pmStages" | "emStages"; title: string; desc: string }) => (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-center gap-2 mb-1"><GitBranch size={16} className="text-brand" /><h3 className="font-display text-base text-ink">{title}</h3></div>
      <p className="text-[10.5px] text-steel mb-3">{desc}</p>
      <div className="space-y-1.5">
        {db.settings[flow].map((st: FlowStage, i: number) => (
          <div key={st.id} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition ${st.enabled ? "border-linesoft bg-surface" : "border-dashed border-line bg-paper opacity-60"}`}>
            <span className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center ${st.enabled ? "bg-navy text-white" : "bg-line text-steel"}`}>{faNum(i + 1)}</span>
            <input className="flex-1 bg-transparent text-[12.5px] font-bold text-ink outline-none focus:bg-brandsoft/50 rounded px-1 py-0.5" defaultValue={st.name} onBlur={(e) => e.target.value !== st.name && rename(flow, st.id, e.target.value)} />
            <button className="p-1 text-steel hover:text-navy disabled:opacity-30 cursor-pointer" disabled={i === 0} onClick={() => move(flow, i, -1)}><ChevronUp size={14} /></button>
            <button className="p-1 text-steel hover:text-navy disabled:opacity-30 cursor-pointer" disabled={i === db.settings[flow].length - 1} onClick={() => move(flow, i, 1)}><ChevronDown size={14} /></button>
            <Toggle checked={st.enabled} onChange={() => toggle(flow, st.id)} />
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Block flow="pmStages" title="گردش‌کار PM" desc="Due ← بررسی ← زمان‌بندی ← تأیید ← ابلاغ ← اجرا ← تست ← بستن — کاملاً پویا" />
      <Block flow="emStages" title="گردش‌کار EM" desc="ثبت ← بررسی ← تأیید ← اولویت‌بندی ← ارجاع ← اجرا ← تست ← تکمیل ← بستن — Waiting به‌صورت جانبی ثبت می‌شود" />
      <div className="lg:col-span-2 rounded-xl border border-warn/40 bg-warnsoft/40 px-4 py-3 flex items-center gap-2.5 text-[11.5px] text-inksoft">
        <AlertTriangle size={16} className="text-warn shrink-0" />
        تغییر مراحل روی گردش‌کارهای در جریان هم اثر دارد — حذف فیزیکی انجام نمی‌شود (فقط Disable) تا History محفوظ بماند.
      </div>
    </div>
  );
}

/* ---------------------------------- rules ---------------------------------- */
function RulesTab() {
  const { db, dispatch, toast, session } = useStore();
  const r = db.settings.rules;
  const setR = (patch: Partial<typeof r>, log: string) => { dispatch({ type: "updateSettings", patch: (s) => ({ ...s, rules: { ...s.rules, ...patch } }), user: session!.username, log }); toast("قانون به‌روزرسانی شد", "ok"); };
  const l = db.settings.login;
  const setL = (patch: Partial<typeof l>) => dispatch({ type: "updateSettings", patch: (s) => ({ ...s, login: { ...s.login, ...patch } }), user: session!.username, log: "شخصی‌سازی صفحه ورود" });

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="space-y-3">
        <SectionTitle>قوانین عملیاتی (Config-Driven)</SectionTitle>
        {[
          { k: "autoEM" as const, t: "ایجاد خودکار EM از NOK کنترل روزانه", d: "Daily NOK → Failure → EM طبق Rule" },
          { k: "nokPhoto" as const, t: "الزام عکس برای موارد NOK", d: "بدون عکس، ثبت NOK ممکن نیست" },
          { k: "satisfaction" as const, t: "نظرسنجی رضایت درخواست‌دهنده", d: "راضی / نسبتاً / ناراضی هنگام بستن EM" },
          { k: "supervisorApproval" as const, t: "تأیید سرپرست قبل از ابلاغ", d: "مرحله Approve در گردش‌کارها" },
          { k: "requesterApproval" as const, t: "تأیید درخواست‌دهنده هنگام تحویل", d: "قبل از Close نهایی" },
        ].map((it) => (
          <div key={it.k} className="flex items-center gap-3 rounded-xl border border-linesoft px-3.5 py-3">
            <div className="flex-1">
              <div className="text-[12.5px] font-bold text-ink">{it.t}</div>
              <div className="text-[10.5px] text-steel">{it.d}</div>
            </div>
            <Toggle checked={r[it.k]} onChange={(v) => setR({ [it.k]: v } as Partial<typeof r>, `تغییر قانون ${it.t}`)} />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <SectionTitle>شخصی‌سازی صفحه ورود — بدون تغییر کد</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <Field label="عنوان سامانه"><input className="inp" value={l.title} onChange={(e) => setL({ title: e.target.value })} /></Field>
          <Field label="نسخه"><input className="inp" dir="ltr" value={l.version} onChange={(e) => setL({ version: e.target.value })} /></Field>
        </div>
        <Field label="زیرعنوان"><input className="inp" value={l.subtitle} onChange={(e) => setL({ subtitle: e.target.value })} /></Field>
        <Field label="متن خوش‌آمد"><input className="inp" value={l.welcome} onChange={(e) => setL({ welcome: e.target.value })} /></Field>
        <Field label="پانوشت"><input className="inp" value={l.footer} onChange={(e) => setL({ footer: e.target.value })} /></Field>
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-paper px-3.5 py-3">
          <label className="flex items-center gap-2 text-[12px] font-bold text-inksoft cursor-pointer">
            رنگ تأکیدی
            <input type="color" value={l.accent} onChange={(e) => setL({ accent: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-line" />
          </label>
          <Toggle checked={l.dark} onChange={(v) => setL({ dark: v })} label="حالت تیره ورود" />
          <span className="text-[10.5px] text-steel mr-auto">تغییرات بلافاصله در صفحه Login اعمال می‌شود</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- audit ---------------------------------- */
function AuditTab() {
  const { db } = useStore();
  const [q, setQ] = useState("");
  const list = db.audit.filter((a) => `${a.user} ${a.action} ${a.entity} ${a.record}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-64"><SearchBox value={q} onChange={setQ} placeholder="کاربر، اقدام، رکورد…" /></div>
        <p className="text-[11px] text-steel mr-auto flex items-center gap-1.5"><ShieldCheck size={13} className="text-ok" /> User · IP · Session · Old/New Value · Trace ID برای همه تغییرات مهم</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead><tr className="bg-paper/70"><th className="th">زمان</th><th className="th">کاربر</th><th className="th">اقدام</th><th className="th">موجودیت</th><th className="th">رکورد</th><th className="th">IP</th><th className="th">نتیجه</th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id} className="rowh">
                <td className="td text-steel text-[11px]">{relTime(a.date)}</td>
                <td className="td font-bold text-ink font-mono" dir="ltr">{a.user}</td>
                <td className="td">{a.action}</td>
                <td className="td"><Badge tone="neutral">{a.entity}</Badge></td>
                <td className="td font-mono text-steel" dir="ltr">{a.record}</td>
                <td className="td font-mono text-steel" dir="ltr">{a.ip}</td>
                <td className="td"><Badge tone={a.result === "success" ? "ok" : "danger"}>{a.result === "success" ? "موفق" : "ناموفق"}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-linesoft p-3.5">
          <div className="text-[11px] font-bold text-steel mb-2">رویدادهای امنیتی اخیر</div>
          {db.loginHistory.slice(0, 4).map((lh) => (
            <div key={lh.id} className="flex items-center gap-2 py-1.5 text-[11.5px] border-b border-linesoft last:border-0">
              <span className={`w-1.5 h-1.5 rounded-full ${lh.result === "success" ? "bg-ok" : "bg-danger"}`} />
              <span className="font-mono" dir="ltr">{lh.username}</span>
              <span className="text-steel">{lh.result === "success" ? "Successful Login" : "Failed Login (Rate-Limited)"}</span>
              <span className="mr-auto text-steel text-[10px]" dir="ltr">{lh.ip}</span>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-linesoft p-3.5">
          <div className="text-[11px] font-bold text-steel mb-2">معماری امنیتی</div>
          <div className="text-[11.5px] text-inksoft leading-6">Users → Firewall → Reverse Proxy → Frontend → Backend → Database. دیتابیس، Redis و Hangfire از اینترنت در دسترس نیستند · HTTPS + JWT + Refresh Token · Secrets خارج از Source Code.</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- system ---------------------------------- */
function SystemTab() {
  const { db, dispatch, toast, session } = useStore();
  const [backing, setBacking] = useState(false);
  const [progress, setProgress] = useState(0);

  const backup = () => {
    setBacking(true); setProgress(0);
    const t = setInterval(() => setProgress((p) => {
      if (p >= 100) {
        clearInterval(t);
        dispatch({ type: "backup", user: session!.username });
        toast("پشتیبان‌گیری کامل شد — Database + Files + Config", "ok");
        setBacking(false);
        return 100;
      }
      return p + 12;
    }), 140);
  };

  const health = [
    { name: "Web API", v: 99.98, tone: "bg-ok" },
    { name: "SQL Server 2022", v: 99.95, tone: "bg-ok" },
    { name: "Storage / فایل‌ها", v: 99.9, tone: "bg-ok" },
    { name: "Hangfire Jobs", v: 99.7, tone: "bg-ok" },
    { name: "Redis Cache", v: 98.9, tone: "bg-warn" },
    { name: "Sync Engine (PWA)", v: db.online ? 100 : 74, tone: db.online ? "bg-ok" : "bg-warn" },
  ];

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="space-y-4">
        <SectionTitle>پشتیبان‌گیری و بازیابی</SectionTitle>
        <div className="rounded-xl border border-line p-4 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-brandsoft text-brand flex items-center justify-center"><Database size={19} /></span>
            <div className="flex-1">
              <div className="text-[13px] font-bold text-ink">آخرین پشتیبان: {db.lastBackup ? `${faDate(db.lastBackup)} — ${relTime(db.lastBackup)}` : "—"}</div>
              <div className="text-[10.5px] text-steel">زمان‌بندی: روزانه ۰۲:۰۰ · نگهداری ۳۰ نسخه · RPO: ۲۴h · RTO: ۴h</div>
            </div>
            <button className="btn-primary" onClick={backup} disabled={backing}>{backing ? <RefreshCw size={15} className="animate-spin" /> : <Database size={15} />} پشتیبان‌گیری</button>
          </div>
          {backing && <ProgressBar value={progress} tone="accent" />}
          <div className="flex gap-2">
            <button className="btn-ghost !py-1.5 !text-[11.5px]" onClick={() => { dispatch({ type: "updateSettings", patch: (s) => s, user: session!.username, log: "آزمایش Restore روی دیتابیس تست" }); toast("Restore آزمایشی موفق — Login، داده‌ها، مدارک و گزارش‌ها بررسی شد", "ok"); }}><RotateCcw size={13} /> آزمایش Restore</button>
            <button className="btn-danger !py-1.5 !text-[11.5px]" onClick={() => { dispatch({ type: "reset" }); toast("داده‌های دمو بازنشانی شد", "warn"); }}><AlertTriangle size={13} /> بازنشانی داده دمو</button>
          </div>
        </div>
        <div className="rounded-xl border border-linesoft p-4 text-[11px] text-inksoft leading-6">
          <b>Disaster Recovery:</b> نسخه‌های پشتیبان در محل جدا (Off-Site) نگهداری می‌شود · روش Restore مستند و دوره‌ای تست می‌شود · فقط Backup گرفتن کافی نیست.
        </div>
      </div>
      <div>
        <SectionTitle>پایش سلامت (Health Check)</SectionTitle>
        <div className="space-y-2.5">
          {health.map((h) => (
            <div key={h.name} className="flex items-center gap-3 rounded-xl border border-linesoft px-3.5 py-2.5">
              <span className={`w-2 h-2 rounded-full ${h.tone}`} style={{ animation: h.tone === "bg-warn" ? "pulseDot 2s infinite" : undefined }} />
              <span className="flex-1 text-[12.5px] font-bold text-ink">{h.name}</span>
              <span className="text-[10.5px] text-steel">Uptime {faDigits(h.v)}٪</span>
              <ProgressBar value={h.v} tone={h.v > 99 ? "ok" : "warn"} className="w-24" />
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Stat label="کاربران فعال" value={faNum(db.users.filter((u) => u.active).length)} icon={<Users size={17} />} />
          <Stat label="صف Sync" value={faNum(db.syncQueue.length)} tone={db.syncQueue.length ? "warn" : "ok"} icon={<ServerCog size={17} />} />
          <Stat label="لاگ‌های امروز" value={faNum(db.audit.filter((a) => new Date(a.date).toDateString() === new Date().toDateString()).length)} tone="brand" icon={<Activity size={17} />} />
        </div>
        <div className="mt-4 rounded-xl bg-deep text-white p-4 blueprint">
          <div className="flex items-center gap-2 mb-2 text-accent"><HardDrive size={15} /> Deployment</div>
          <div className="text-[11px] leading-6 text-[#a8bccb]">Windows Server / Linux · Docker + Docker Compose · Swagger/OpenAPI · PWA با IndexedDB و Offline Queue · SignalR برای اعلان‌های زنده.</div>
        </div>
      </div>
    </div>
  );
}
