import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Inbox, Search as SearchIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { faDigits } from "../lib/util";

/* ---------------------------------- badges ---------------------------------- */

export type Tone = "ok" | "warn" | "danger" | "info" | "neutral" | "accent" | "brand";
const toneCls: Record<Tone, string> = {
  ok: "bg-oksoft text-ok",
  warn: "bg-warnsoft text-warn",
  danger: "bg-dangersoft text-danger",
  info: "bg-infosoft text-info",
  neutral: "bg-paper text-inksoft border border-line",
  accent: "bg-accentsoft text-accentdark",
  brand: "bg-brandsoft text-brand",
};
export function Badge({ tone = "neutral", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`badge ${toneCls[tone]} ${className}`}>{children}</span>;
}

export function StatusDot({ tone = "ok", pulse = false }: { tone?: Tone; pulse?: boolean }) {
  const c = tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : tone === "danger" ? "bg-danger" : tone === "info" ? "bg-info" : tone === "accent" ? "bg-accent" : "bg-steel";
  return <span className={`inline-block w-2 h-2 rounded-full ${c} ${pulse ? "animate-pulse" : ""}`} />;
}

/* ---------------------------------- modal ---------------------------------- */

export function Modal({ open, onClose, title, children, width = "max-w-lg", footer }: {
  open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; width?: string; footer?: React.ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-deep/55 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.96, y: 8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={`relative bg-surface rounded-2xl shadow-pop w-full ${width} max-h-[88vh] flex flex-col anim-none`}
            role="dialog" aria-modal="true"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
              <h3 className="font-display text-lg text-navy">{title}</h3>
              <button onClick={onClose} className="p-1.5 rounded-lg text-steel hover:bg-paper hover:text-ink transition cursor-pointer" aria-label="بستن">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">{children}</div>
            {footer && <div className="px-5 py-3.5 border-t border-line flex justify-end gap-2">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------- drawer ---------------------------------- */

export function Drawer({ open, onClose, title, children, width = "w-full max-w-2xl" }: {
  open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; width?: string;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-deep/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            initial={{ x: "-100%", opacity: 0.6 }} animate={{ x: 0, opacity: 1 }} exit={{ x: "-100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className={`absolute inset-y-0 left-0 bg-mist shadow-pop ${width} flex flex-col`}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-surface border-b border-line shrink-0">
              <div className="font-display text-lg text-navy">{title}</div>
              <button onClick={onClose} className="p-1.5 rounded-lg text-steel hover:bg-paper hover:text-ink transition cursor-pointer" aria-label="بستن">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------- misc ---------------------------------- */

export function Field({ label, children, hint, required }: { label: string; children: React.ReactNode; hint?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-inksoft mb-1.5">
        {label} {required && <span className="text-danger">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-steel mt-1">{hint}</span>}
    </label>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: React.ReactNode }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex items-center gap-1 border-b border-line overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id} onClick={() => onChange(t.id)}
          className={`relative px-3.5 py-2.5 text-[13px] font-bold whitespace-nowrap transition cursor-pointer ${
            active === t.id ? "text-navy" : "text-steel hover:text-inksoft"
          }`}
        >
          {t.label}
          {active === t.id && <motion.span layoutId="tabline" className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, desc, action }: { title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center anim-fadeUp">
      <div className="w-14 h-14 rounded-2xl bg-paper border border-line flex items-center justify-center text-steel mb-4">
        <Inbox size={26} strokeWidth={1.6} />
      </div>
      <div className="font-display text-lg text-ink">{title}</div>
      {desc && <div className="text-[13px] text-steel mt-1 max-w-sm leading-6">{desc}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`skel ${className}`} />;
}

export function ProgressBar({ value, tone = "brand", className = "" }: { value: number; tone?: Tone; className?: string }) {
  const c = tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : tone === "danger" ? "bg-danger" : tone === "accent" ? "bg-accent" : "bg-brand";
  return (
    <div className={`h-1.5 rounded-full bg-line/70 overflow-hidden ${className}`}>
      <div className={`h-full rounded-full ${c} transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 88, tone = "#0f6470", label }: { value: number; size?: number; tone?: string; label?: string }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e3e9e9" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth="8" strokeLinecap="round" strokeDasharray={c}
          strokeDashoffset={c - (c * Math.min(100, value)) / 100} className="transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-lg leading-none text-navy">{faDigits(`${Math.round(value)}٪`)}</span>
        {label && <span className="text-[10px] text-steel mt-0.5">{label}</span>}
      </div>
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      <button className="btn-ghost !px-2 !py-1.5" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="قبلی">
        <ChevronRight size={15} />
      </button>
      <span className="text-xs font-bold text-inksoft">صفحه {faDigits(page)} از {faDigits(pages)}</span>
      <button className="btn-ghost !px-2 !py-1.5" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="بعدی">
        <ChevronLeft size={15} />
      </button>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = "جستجو…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <SearchIcon size={15} className="absolute top-1/2 -translate-y-1/2 right-3 text-steel" />
      <input className="inp !pr-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 cursor-pointer group" role="switch" aria-checked={checked}>
      <span className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 ${checked ? "bg-ok" : "bg-line"} group-hover:brightness-95`}>
        <span className={`block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${checked ? "-translate-x-4" : "translate-x-0"}`} />
      </span>
      {label && <span className="text-[13px] font-medium text-inksoft">{label}</span>}
    </button>
  );
}

export function Stat({ label, value, sub, tone, icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone; icon?: React.ReactNode }) {
  const iconTone = tone === "danger" ? "bg-dangersoft text-danger" : tone === "warn" ? "bg-warnsoft text-warn" : tone === "ok" ? "bg-oksoft text-ok" : tone === "accent" ? "bg-accentsoft text-accentdark" : "bg-brandsoft text-brand";
  return (
    <div className="card p-4 flex items-start gap-3 group hover:shadow-pop transition-shadow duration-300">
      {icon && <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconTone} group-hover:scale-105 transition-transform`}>{icon}</div>}
      <div className="min-w-0">
        <div className="text-[11px] font-bold text-steel">{label}</div>
        <div className="font-display text-[26px] leading-8 text-navy mt-0.5">{value}</div>
        {sub && <div className="text-[11px] text-steel mt-0.5 truncate">{sub}</div>}
      </div>
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-display text-lg text-ink flex items-center gap-2">
        <span className="w-1.5 h-5 rounded-full bg-accent inline-block" />
        {children}
      </h2>
      {action}
    </div>
  );
}

export function useLoaded(delay = 450) {
  const [loaded, setLoaded] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    t.current = setTimeout(() => setLoaded(true), delay);
    return () => clearTimeout(t.current);
  }, [delay]);
  return loaded;
}

export function PageLoader() {
  return (
    <div className="space-y-4 anim-fadeIn" aria-busy="true">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
}
