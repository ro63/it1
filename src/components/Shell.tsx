import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, ClipboardCheck, Inbox, Zap, Wrench, CalendarDays, Boxes, BarChart3, Settings,
  Bell, LogOut, Wifi, WifiOff, RefreshCw, Check, CheckCheck, X, KeyRound, AlertTriangle, Info, CheckCircle2,
  ChevronDown, Building2,
} from "lucide-react";
import type { PageId, Role } from "../lib/types";
import { useStore, Toast } from "../state/store";
import { faDate, faDateLong, faNum, faTimeS, relTime } from "../lib/util";
import { Badge, Modal, Field, Toggle } from "./ui";

export const PAGE_META: Record<PageId, { label: string; icon: React.ReactNode }> = {
  dashboard: { label: "داشبورد", icon: <LayoutDashboard size={17} /> },
  daily: { label: "کنترل روزانه", icon: <ClipboardCheck size={17} /> },
  requests: { label: "درخواست‌های کار", icon: <Inbox size={17} /> },
  em: { label: "تعمیرات اضطراری", icon: <Zap size={17} /> },
  pm: { label: "نگهداری پیشگیرانه", icon: <Wrench size={17} /> },
  planning: { label: "برنامه‌ریزی نت", icon: <CalendarDays size={17} /> },
  equipment: { label: "تجهیزات و دارایی‌ها", icon: <Building2 size={17} /> },
  parts: { label: "قطعات و انبار", icon: <Boxes size={17} /> },
  reports: { label: "گزارش‌ها و KPI", icon: <BarChart3 size={17} /> },
  admin: { label: "مدیریت سامانه", icon: <Settings size={17} /> },
};

const ROLE_PAGES: Record<Role, PageId[]> = {
  admin: ["dashboard", "daily", "requests", "em", "pm", "planning", "equipment", "parts", "reports", "admin"],
  manager: ["dashboard", "daily", "requests", "em", "pm", "planning", "equipment", "parts", "reports", "admin"],
  planner: ["dashboard", "requests", "em", "pm", "planning", "equipment", "parts", "reports"],
  technician: ["dashboard", "daily", "em", "pm", "equipment", "parts"],
  requester: ["dashboard", "requests", "equipment", "reports"],
};

function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center shrink-0 shadow-[0_2px_10px_rgba(232,160,32,.35)]">
        <Wrench size={18} className="text-deep" strokeWidth={2.4} />
      </div>
      {!small && (
        <div className="leading-tight">
          <div className="font-display text-[17px] text-white tracking-wide">NIPCO CMMS</div>
          <div className="text-[10px] text-[#7e97ab] font-medium">سامانه جامع نت و مدیریت دارایی</div>
        </div>
      )}
    </div>
  );
}

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden md:flex flex-col items-start leading-tight">
      <span className="text-[13px] font-bold text-ink tabular-nums">{faDateLong(now)}</span>
      <span className="text-[11px] text-steel tabular-nums" dir="ltr">{faTimeS(now)}</span>
    </div>
  );
}

function NotifPanel({ onClose }: { onClose: () => void }) {
  const { db, dispatch } = useStore();
  const unread = db.notifications.filter((n) => !n.read).length;
  const ic = (s: string) =>
    s === "danger" ? <AlertTriangle size={15} className="text-danger" /> : s === "warn" ? <Info size={15} className="text-warn" /> : s === "ok" ? <CheckCircle2 size={15} className="text-ok" /> : <Bell size={15} className="text-info" />;
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      className="absolute left-0 mt-2 w-[340px] max-w-[86vw] card shadow-pop overflow-hidden z-50 anim-none">
      <div className="flex items-center justify-between px-4 py-2.5 bg-navy text-white">
        <span className="font-display text-sm">مرکز اعلان‌ها</span>
        <div className="flex items-center gap-2">
          {unread > 0 && <button onClick={() => dispatch({ type: "notifRead", id: "all" })} className="text-[11px] text-accent hover:text-accentlight cursor-pointer flex items-center gap-1"><CheckCheck size={13} /> خواندن همه</button>}
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded cursor-pointer"><X size={14} /></button>
        </div>
      </div>
      <div className="max-h-[380px] overflow-y-auto">
        {db.notifications.slice(0, 20).map((n) => (
          <button key={n.id} onClick={() => dispatch({ type: "notifRead", id: n.id })}
            className={`w-full text-right px-4 py-3 border-b border-linesoft transition cursor-pointer hover:bg-paper ${n.read ? "opacity-55" : ""}`}>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0">{ic(n.severity)}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-ink">{n.title}</span>
                  {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
                </div>
                <div className="text-[12px] text-inksoft leading-5 mt-0.5">{n.body}</div>
                <div className="text-[10px] text-steel mt-1">{relTime(n.date)} · {n.kind}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function SyncChip() {
  const { db, dispatch, toast } = useStore();
  const [syncing, setSyncing] = useState(false);
  const runSync = () => {
    if (!db.syncQueue.length) return;
    setSyncing(true);
    setTimeout(() => {
      dispatch({ type: "sync", user: "sync-engine" });
      setSyncing(false);
      toast("همگام‌سازی با موفقیت انجام شد — شماره‌های نهایی اختصاص یافت", "ok");
    }, 1100);
  };
  if (db.online) {
    return (
      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-ok bg-oksoft rounded-full px-2.5 py-1">
        <Wifi size={13} /> آنلاین
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-warn bg-warnsoft rounded-full px-2.5 py-1">
      <WifiOff size={13} /> آفلاین
      {db.syncQueue.length > 0 && <span className="bg-warn text-white rounded-full px-1.5">{faNum(db.syncQueue.length)}</span>}
      {db.syncQueue.length > 0 && (
        <button onClick={runSync} disabled={syncing} className="mr-1 underline underline-offset-2 cursor-pointer disabled:opacity-50">
          {syncing ? "در حال همگام‌سازی…" : "همگام‌سازی"}
        </button>
      )}
    </span>
  );
}

function UserMenu() {
  const { session, logout, dispatch, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [cur, setCur] = useState("");
  const [nw, setNw] = useState("");
  const [cf, setCf] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, []);
  if (!session) return null;
  const roleFa = { admin: "مدیر سیستم", manager: "مدیر نت", planner: "برنامه‌ریز", technician: "تکنسین", requester: "درخواست‌دهنده" }[session.role];
  const changePw = () => {
    if (cur !== session.pass) { toast("رمز عبور فعلی اشتباه است", "danger"); return; }
    if (nw.length < 6) { toast("رمز جدید باید حداقل ۶ کاراکتر باشد", "warn"); return; }
    if (nw !== cf) { toast("تکرار رمز جدید یکسان نیست", "danger"); return; }
    dispatch({ type: "updateUser", id: session.id, patch: { pass: nw }, user: session.username });
    toast("رمز عبور با موفقیت تغییر کرد", "ok");
    setPwOpen(false); setCur(""); setNw(""); setCf("");
  };
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 cursor-pointer group">
        <span className="w-8.5 h-8.5 min-w-8 rounded-full flex items-center justify-center text-white text-[12px] font-bold shadow-sm" style={{ background: session.color }}>
          {session.name.replace("مهندس ", "").slice(0, 2)}
        </span>
        <span className="hidden lg:flex flex-col items-start leading-tight">
          <span className="text-[12px] font-bold text-ink group-hover:text-brand transition">{session.name}</span>
          <span className="text-[10px] text-steel">{roleFa}</span>
        </span>
        <ChevronDown size={14} className={`text-steel transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="absolute left-0 mt-2 w-52 card shadow-pop overflow-hidden z-50">
            <button onClick={() => { setPwOpen(true); setOpen(false); }} className="w-full text-right px-4 py-2.5 text-[13px] font-medium text-inksoft hover:bg-paper flex items-center gap-2 cursor-pointer">
              <KeyRound size={15} /> تغییر رمز عبور
            </button>
            <button onClick={() => { setOpen(false); logout(); }} className="w-full text-right px-4 py-2.5 text-[13px] font-medium text-danger hover:bg-dangersoft flex items-center gap-2 border-t border-linesoft cursor-pointer">
              <LogOut size={15} /> خروج از سامانه
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="تغییر رمز عبور"
        footer={<><button className="btn-ghost" onClick={() => setPwOpen(false)}>انصراف</button><button className="btn-primary" onClick={changePw}>ذخیره تغییرات</button></>}>
        <div className="space-y-3">
          <Field label="رمز عبور فعلی" required><input type="password" className="inp" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
          <Field label="رمز عبور جدید" required hint="حداقل ۶ کاراکتر"><input type="password" className="inp" value={nw} onChange={(e) => setNw(e.target.value)} /></Field>
          <Field label="تکرار رمز جدید" required><input type="password" className="inp" value={cf} onChange={(e) => setCf(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}

export function ToastHost() {
  const { toasts } = useStore();
  const meta: Record<Toast["kind"], { cls: string; icon: React.ReactNode }> = {
    ok: { cls: "border-ok/40 text-ok", icon: <CheckCircle2 size={17} /> },
    warn: { cls: "border-warn/40 text-warn", icon: <AlertTriangle size={17} /> },
    danger: { cls: "border-danger/40 text-danger", icon: <AlertTriangle size={17} /> },
    info: { cls: "border-info/40 text-info", icon: <Info size={17} /> },
  };
  return (
    <div className="fixed bottom-4 left-4 z-[80] space-y-2 no-print" dir="rtl">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            className={`flex items-center gap-2.5 bg-deep text-white rounded-xl pl-4 pr-3 py-2.5 shadow-pop border-r-4 ${meta[t.kind].cls} max-w-sm`}>
            <span className={meta[t.kind].cls.split(" ")[1]}>{meta[t.kind].icon}</span>
            <span className="text-[13px] font-medium leading-5">{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Shell({ page, setPage, children }: { page: PageId; setPage: (p: PageId) => void; children: React.ReactNode }) {
  const { db, session, dispatch } = useStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pages = session ? ROLE_PAGES[session.role] : [];
  const unread = db.notifications.filter((n) => !n.read).length;

  const counts = useMemo(() => {
    const emOpen = db.ems.filter((e) => e.stage < db.settings.emStages.length - 1).length;
    const pmDue = db.pmWOs.filter((w) => w.stage < db.settings.pmStages.length - 1).length +
      db.pmDefs.filter((p) => new Date(p.nextDue) < new Date(Date.now() + 7 * 86400000) && !db.pmWOs.some((w) => w.pmId === p.id && w.stage < db.settings.pmStages.length - 1)).length;
    const lowParts = db.parts.filter((p) => p.stock <= p.min).length;
    return { em: emOpen, pm: pmDue, parts: lowParts, req: db.requests.filter((r) => r.status === "open" || r.status === "review").length } as Record<string, number>;
  }, [db]);

  const groups: { title: string; items: PageId[] }[] = [
    { title: "عملیات", items: pages.filter((p) => ["dashboard", "daily", "requests", "em", "pm"].includes(p)) },
    { title: "دارایی و انبار", items: pages.filter((p) => ["equipment", "parts"].includes(p)) },
    { title: "تحلیل و مدیریت", items: pages.filter((p) => ["planning", "reports", "admin"].includes(p)) },
  ];

  return (
    <div className="min-h-screen flex blueprint-light">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 right-0 z-40 bg-deep blueprint flex flex-col transition-all duration-300 no-print ${collapsed ? "w-[68px]" : "w-60"}`}>
        <div className={`px-4 py-4 border-b border-white/8 ${collapsed ? "px-3.5 flex justify-center" : ""}`}>
          <Logo small={collapsed} />
        </div>
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {groups.map((g) =>
            g.items.length ? (
              <div key={g.title}>
                {!collapsed && <div className="text-[10px] font-bold text-[#5d7689] px-3 mb-1.5">{g.title}</div>}
                <div className="space-y-0.5">
                  {g.items.map((p) => {
                    const active = page === p;
                    const c = counts[p];
                    return (
                      <button key={p} onClick={() => setPage(p)} title={collapsed ? PAGE_META[p].label : undefined}
                        className={`navitem ${active ? "navitem-active" : ""} ${collapsed ? "!justify-center !px-0" : ""}`}>
                        <span className={active ? "text-accent" : ""}>{PAGE_META[p].icon}</span>
                        {!collapsed && <span className="flex-1 text-right">{PAGE_META[p].label}</span>}
                        {!collapsed && c > 0 && (p === "em" || p === "pm" || p === "parts" || p === "requests") && (
                          <span className={`text-[10px] font-bold rounded-full px-1.5 py-px ${p === "em" ? "bg-danger/20 text-[#f2a49b]" : "bg-accent/20 text-accent"}`}>{faNum(c)}</span>
                        )}
                        {active && <span className="absolute right-0 w-[3px] h-5 bg-accent rounded-l" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null,
          )}
        </nav>
        <div className="p-3 border-t border-white/8 space-y-2">
          <button onClick={() => dispatch({ type: "setOnline", online: !db.online })}
            className={`w-full flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-bold transition cursor-pointer ${db.online ? "bg-ok/10 text-[#5fce9c] hover:bg-ok/20" : "bg-warn/15 text-accent hover:bg-warn/25"}`}>
            {db.online ? <Wifi size={14} /> : <WifiOff size={14} />}
            {!collapsed && (db.online ? "اتصال برقرار — شبیه‌سازی قطع" : "حالت آفلاین (PWA)")}
          </button>
          {!collapsed && (
            <div className="text-[9.5px] text-[#5d7689] px-3 leading-4">
              نسخه {db.settings.login.version} · PWA آماده
              <br />Sync Engine: {db.online ? "Synced" : `${faNum(db.syncQueue.length)} در صف`}
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} className="w-full text-center text-[10px] text-[#5d7689] hover:text-white transition cursor-pointer">
            {collapsed ? "»" : "« جمع‌کردن منو"}
          </button>
        </div>
      </aside>

      {/* main */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${collapsed ? "mr-[68px]" : "mr-60"}`}>
        <header className="sticky top-0 z-30 bg-paper/85 backdrop-blur border-b border-line">
          <div className="flex items-center gap-3 px-4 lg:px-6 h-14">
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-lg text-ink leading-6 truncate">{PAGE_META[page].label}</h1>
            </div>
            {db.lastBackup && (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[10px] text-steel">
                <span className="w-1.5 h-1.5 rounded-full bg-ok inline-block" /> آخرین پشتیبان: {faDate(db.lastBackup)}
              </span>
            )}
            <SyncChip />
            <Clock />
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="relative p-2 rounded-xl border border-line bg-surface text-inksoft hover:text-navy hover:border-brand/40 transition cursor-pointer" aria-label="اعلان‌ها">
                <Bell size={17} />
                {unread > 0 && (
                  <span className="absolute -top-1 -left-1 min-w-4 h-4 rounded-full bg-danger text-white text-[9.5px] font-bold flex items-center justify-center px-0.5" style={{ animation: "pulseDot 2s infinite" }}>
                    {faNum(unread)}
                  </span>
                )}
              </button>
              <AnimatePresence>{notifOpen && <NotifPanel onClose={() => setNotifOpen(false)} />}</AnimatePresence>
            </div>
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6 max-w-[1500px] w-full mx-auto">{children}</main>
        <footer className="px-6 py-3 text-[10.5px] text-steel flex items-center justify-between border-t border-line/60">
          <span>{db.settings.login.footer}</span>
          <span className="flex items-center gap-1.5"><Check size={11} className="text-ok" /> همه سامانه‌ها عملیاتی</span>
        </footer>
      </div>
    </div>
  );
}
