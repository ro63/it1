import React, { createContext, useContext, useEffect, useMemo, useReducer, useState, useCallback } from "react";
import type { DB, DailyRecord, EM, Notif, PMWO, ServiceRequest, Settings, SyncItem, User, AuditEntry } from "../lib/types";
import { seedDB } from "../data/seed";
import { addDays, jalaliYear, uid } from "../lib/util";

const DB_KEY = "nipco_db_v3";
const SES_KEY = "nipco_session_v3";

export interface Toast {
  id: string;
  kind: "ok" | "warn" | "danger" | "info";
  text: string;
}

export function formatNumber(db: DB, counterKey: string, displayCounter: number): string {
  const s = db.settings.numbering;
  const sep = s.separator;
  const parts: string[] = [];
  if (s.useUnitCode) parts.push(counterKey);
  else if (s.prefix) parts.push(s.prefix);
  if (s.useYear) parts.push(String(jalaliYear()));
  parts.push(String(displayCounter).padStart(s.counterLength, "0"));
  return parts.join(sep);
}

function nextCounter(db: DB, key: string) {
  const cur = db.counters[key] ?? (db.settings.numbering.start - 1);
  return cur + 1;
}

const mkAudit = (user: string, action: string, entity: string, record: string, result: "success" | "failed" = "success"): AuditEntry => ({
  id: uid(), user, action, entity, record, date: new Date().toISOString(), ip: "192.168." + (10 + Math.floor(Math.random() * 5)) + "." + Math.floor(Math.random() * 200 + 10), result,
});
const mkNotif = (kind: string, title: string, body: string, severity: Notif["severity"]): Notif => ({
  id: uid(), kind, title, body, date: new Date().toISOString(), read: false, severity,
});

export type Action =
  | { type: "createRequest"; req: Omit<ServiceRequest, "number">; user: string }
  | { type: "updateRequest"; id: string; patch: Partial<ServiceRequest>; user: string; log?: string }
  | { type: "createDaily"; rec: Omit<DailyRecord, "number">; user: string; autoEM: boolean }
  | { type: "saveDraft"; equipmentId: string; data: { equipmentId: string; items: Record<string, import("../lib/types").DailyItemValue>; meter?: number } | null }
  | { type: "updateEM"; id: string; patch: Partial<EM>; user: string; log?: string; notify?: Notif }
  | { type: "createEM"; em: Omit<EM, "id" | "number">; user: string }
  | { type: "advancePM"; id: string; user: string }
  | { type: "pmNotDone"; id: string; cause: string; user: string }
  | { type: "issuePM"; pmId: string; user: string }
  | { type: "scheduleWO"; id: string; assigneeId?: string; plannedDate?: string; user: string }
  | { type: "partMove"; partId: string; move: "issue" | "receipt" | "return" | "adjust"; qty: number; ref: string; user: string }
  | { type: "addUnit"; unit: DB["units"][number]; user: string }
  | { type: "updateUnit"; id: string; patch: Partial<DB["units"][number]>; user: string }
  | { type: "updateSettings"; patch: (s: Settings) => Settings; user: string; log?: string }
  | { type: "updateUser"; id: string; patch: Partial<User>; user: string }
  | { type: "notifRead"; id: string | "all" }
  | { type: "addNotif"; notif: Notif }
  | { type: "setOnline"; online: boolean }
  | { type: "sync"; user: string }
  | { type: "reset" }
  | { type: "backup"; user: string }
  | { type: "equipStatus"; id: string; status: DB["equipment"][number]["status"]; user: string };

function loadDB(): DB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return { ...seedDB(), ...(JSON.parse(raw) as DB) };
  } catch {
    /* corrupted storage → reseed */
  }
  return seedDB();
}

function reducer(db: DB, a: Action): DB {
  switch (a.type) {
    case "createRequest": {
      if (!db.online) {
        const item: SyncItem = { id: uid(), kind: "request", payload: a.req, createdAt: new Date().toISOString() };
        return { ...db, syncQueue: [...db.syncQueue, item] };
      }
      const unit = db.units.find((u) => u.id === a.req.unitId);
      const key = unit?.code ?? "REQ";
      const c = nextCounter(db, key);
      const rec: ServiceRequest = { ...a.req, id: uid(), number: formatNumber(db, key, c) };
      return {
        ...db,
        requests: [rec, ...db.requests],
        counters: { ...db.counters, [key]: c },
        audit: [mkAudit(a.user, "ثبت درخواست", "Request", rec.number), ...db.audit],
        notifications: [mkNotif("Request", "درخواست جدید", `${rec.number} — ${rec.title}`, "info"), ...db.notifications],
      };
    }
    case "updateRequest":
      return {
        ...db,
        requests: db.requests.map((r) => (r.id === a.id ? { ...r, ...a.patch } : r)),
        audit: a.log ? [mkAudit(a.user, a.log, "Request", a.id), ...db.audit] : db.audit,
      };
    case "createDaily": {
      if (!db.online) {
        const item: SyncItem = { id: uid(), kind: "daily", payload: a.rec, createdAt: new Date().toISOString() };
        return { ...db, syncQueue: [...db.syncQueue, item] };
      }
      const c = nextCounter(db, "DLY");
      const rec: DailyRecord = { ...a.rec, id: uid(), number: formatNumber(db, "DLY", c) };
      let next: DB = {
        ...db,
        dailyRecords: [rec, ...db.dailyRecords],
        counters: { ...db.counters, DLY: c },
        audit: [mkAudit(a.user, "ثبت کنترل روزانه", "Daily", rec.number), ...db.audit],
      };
      if (a.autoEM && rec.nokCount > 0 && db.settings.rules.autoEM) {
        const eq = db.equipment.find((e) => e.id === rec.equipmentId);
        const ec = nextCounter(next, "EM");
        const em: EM = {
          id: uid(), number: formatNumber(next, "EM", ec), equipmentId: rec.equipmentId, unitId: eq?.unitId ?? "u-prd",
          failure: "موارد NOK در کنترل روزانه", desc: "ایجاد خودکار از کنترل روزانه — " + rec.number, priority: 2,
          stage: 0, waiting: false, createdAt: new Date().toISOString(), downtimeMin: 0, manHours: 0, costParts: 0, fromDaily: true,
        };
        next = {
          ...next,
          ems: [em, ...next.ems],
          counters: { ...next.counters, EM: ec },
          dailyRecords: next.dailyRecords.map((r) => (r.id === rec.id ? { ...r, emId: em.id } : r)),
          notifications: [mkNotif("Auto EM", "ایجاد خودکار EM", `بر اساس کنترل روزانه ${rec.number} → ${em.number}`, "danger"), ...next.notifications],
        };
      }
      return next;
    }
    case "saveDraft": {
      const drafts = { ...db.drafts };
      if (a.data === null) delete drafts[a.equipmentId];
      else drafts[a.equipmentId] = a.data;
      return { ...db, drafts };
    }
    case "createEM": {
      const c = nextCounter(db, "EM");
      const rec: EM = { ...a.em, id: uid(), number: formatNumber(db, "EM", c) };
      return {
        ...db,
        ems: [rec, ...db.ems],
        counters: { ...db.counters, EM: c },
        requests: a.em.requestId ? db.requests.map((r) => (r.id === a.em.requestId ? { ...r, emId: rec.id } : r)) : db.requests,
        audit: [mkAudit(a.user, "ثبت خرابی اضطراری", "EM", rec.number), ...db.audit],
        notifications: [mkNotif("EM", "خرابی جدید ثبت شد", `${rec.number} — ${rec.failure}`, a.em.priority === 1 ? "danger" : "warn"), ...db.notifications],
      };
    }
    case "updateEM":
      return {
        ...db,
        ems: db.ems.map((e) => (e.id === a.id ? { ...e, ...a.patch } : e)),
        audit: a.log ? [mkAudit(a.user, a.log, "EM", a.id), ...db.audit] : db.audit,
        notifications: a.notify ? [a.notify, ...db.notifications] : db.notifications,
      };
    case "advancePM": {
      const stages = db.settings.pmStages;
      const wo = db.pmWOs.find((w) => w.id === a.id);
      if (!wo) return db;
      let s = wo.stage;
      do s++; while (s < stages.length && !stages[s].enabled);
      s = Math.min(s, stages.length - 1);
      const isClose = s === stages.length - 1;
      return {
        ...db,
        pmWOs: db.pmWOs.map((w) => (w.id === a.id ? { ...w, stage: s } : w)),
        pmDefs: isClose
          ? db.pmDefs.map((p) => p.id === wo.pmId ? { ...p, lastDone: new Date().toISOString(), nextDue: addDays(p.cycleDays ?? 30) } : p)
          : db.pmDefs,
        audit: [mkAudit(a.user, `پیشروی گردش‌کار به «${stages[s].name}»`, "PM WO", wo.number), ...db.audit],
      };
    }
    case "pmNotDone": {
      const wo = db.pmWOs.find((w) => w.id === a.id);
      return {
        ...db,
        pmWOs: db.pmWOs.map((w) => (w.id === a.id ? { ...w, notDoneCause: a.cause } : w)),
        audit: [mkAudit(a.user, `ثبت علت انجام‌نشدن: ${a.cause}`, "PM WO", wo?.number ?? a.id), ...db.audit],
      };
    }
    case "issuePM": {
      const pm = db.pmDefs.find((p) => p.id === a.pmId);
      if (!pm) return db;
      const c = nextCounter(db, "WO");
      const wo: PMWO = { id: uid(), number: formatNumber(db, "WO", c), pmId: pm.id, equipmentId: pm.equipmentId, stage: 1, priority: 2, createdAt: new Date().toISOString() };
      return {
        ...db,
        pmWOs: [wo, ...db.pmWOs],
        counters: { ...db.counters, WO: c },
        audit: [mkAudit(a.user, "صدور دستورکار PM", "PM WO", wo.number), ...db.audit],
        notifications: [mkNotif("PM Issued", "دستورکار PM صادر شد", `${wo.number} برای ${pm.name}`, "info"), ...db.notifications],
      };
    }
    case "scheduleWO":
      return {
        ...db,
        pmWOs: db.pmWOs.map((w) => (w.id === a.id ? { ...w, assigneeId: a.assigneeId ?? w.assigneeId, plannedDate: a.plannedDate ?? w.plannedDate } : w)),
        audit: [mkAudit(a.user, "زمان‌بندی/ارجاع دستورکار", "PM WO", a.id), ...db.audit],
      };
    case "partMove": {
      const dir = a.move === "receipt" || a.move === "return" ? 1 : -1;
      const qty = a.move === "adjust" ? a.qty : dir * Math.abs(a.qty);
      return {
        ...db,
        parts: db.parts.map((p) => (p.id === a.partId ? { ...p, stock: Math.max(0, p.stock + qty) } : p)),
        movements: [{ id: uid(), partId: a.partId, type: a.move, qty: a.move === "adjust" ? a.qty : dir * Math.abs(a.qty), ref: a.ref, date: new Date().toISOString(), user: a.user }, ...db.movements],
        audit: [mkAudit(a.user, `حرکت قطعه (${a.type})`, "Part", a.partId), ...db.audit],
      };
    }
    case "addUnit":
      return { ...db, units: [...db.units, a.unit], audit: [mkAudit(a.user, "ایجاد واحد سازمانی", "Unit", a.unit.name), ...db.audit] };
    case "updateUnit":
      return { ...db, units: db.units.map((u) => (u.id === a.id ? { ...u, ...a.patch } : u)), audit: [mkAudit(a.user, "ویرایش واحد", "Unit", a.id), ...db.audit] };
    case "updateSettings":
      return { ...db, settings: a.patch(db.settings), audit: a.log ? [mkAudit(a.user, a.log, "Settings", "-"), ...db.audit] : db.audit };
    case "updateUser":
      return { ...db, users: db.users.map((u) => (u.id === a.id ? { ...u, ...a.patch } : u)), audit: [mkAudit(a.user, "تغییر وضعیت/نقش کاربر", "User", a.id), ...db.audit] };
    case "notifRead":
      return { ...db, notifications: db.notifications.map((n) => (a.id === "all" || n.id === a.id ? { ...n, read: true } : n)) };
    case "addNotif":
      return { ...db, notifications: [a.notif, ...db.notifications] };
    case "setOnline":
      return { ...db, online: a.online };
    case "sync": {
      if (!db.syncQueue.length) return db;
      let next: DB = { ...db };
      for (const item of db.syncQueue) {
        if (item.kind === "request") {
          const p = item.payload as Omit<ServiceRequest, "number">;
          const unit = next.units.find((u) => u.id === p.unitId);
          const key = unit?.code ?? "REQ";
          const c = nextCounter(next, key);
          const rec: ServiceRequest = { ...p, id: uid(), number: formatNumber(next, key, c) };
          next = { ...next, requests: [rec, ...next.requests], counters: { ...next.counters, [key]: c }, audit: [mkAudit(a.user, "همگام‌سازی درخواست آفلاین", "Request", rec.number), ...next.audit] };
        } else {
          const p = item.payload as Omit<DailyRecord, "number">;
          const c = nextCounter(next, "DLY");
          const rec: DailyRecord = { ...p, id: uid(), number: formatNumber(next, "DLY", c) };
          next = { ...next, dailyRecords: [rec, ...next.dailyRecords], counters: { ...next.counters, DLY: c }, audit: [mkAudit(a.user, "همگام‌سازی کنترل روزانه آفلاین", "Daily", rec.number), ...next.audit] };
        }
      }
      const n = db.syncQueue.length;
      next = {
        ...next, syncQueue: [],
        notifications: [mkNotif("Sync", "همگام‌سازی کامل شد", `${n} رکورد آفلاین با شماره‌گذاری نهایی ثبت شد`, "ok"), ...next.notifications],
      };
      return next;
    }
    case "reset": {
      localStorage.removeItem(DB_KEY);
      return seedDB();
    }
    case "backup":
      return {
        ...db, lastBackup: new Date().toISOString(),
        audit: [mkAudit(a.user, "پشتیبان‌گیری دستی", "System", "Full Backup"), ...db.audit],
        notifications: [mkNotif("Backup", "پشتیبان‌گیری انجام شد", "نسخه پشتیبان کامل دیتابیس و فایل‌ها ذخیره شد", "ok"), ...db.notifications],
      };
    case "equipStatus":
      return { ...db, equipment: db.equipment.map((e) => (e.id === a.id ? { ...e, status: a.status } : e)), audit: [mkAudit(a.user, "تغییر وضعیت تجهیز", "Equipment", a.id), ...db.audit] };
    default:
      return db;
  }
}

interface StoreValue {
  db: DB;
  dispatch: React.Dispatch<Action>;
  session: User | null;
  login: (username: string, pass: string) => { ok: boolean; error?: string };
  logout: () => void;
  toasts: Toast[];
  toast: (text: string, kind?: Toast["kind"]) => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, dispatch] = useReducer(reducer, undefined, loadDB);
  const [session, setSession] = useState<User | null>(() => {
    try {
      const id = localStorage.getItem(SES_KEY);
      return id ? loadDB().users.find((u) => u.id === id) ?? null : null;
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      /* storage full — ignore in demo */
    }
  }, [db]);

  const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = uid();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const login = useCallback(
    (username: string, pass: string) => {
      const u = db.users.find((x) => x.username.toLowerCase() === username.toLowerCase());
      if (!u) return { ok: false, error: "کاربری با این نام کاربری یافت نشد" };
      if (!u.active) return { ok: false, error: "حساب کاربری غیرفعال شده است — با مدیر سیستم تماس بگیرید" };
      if (u.pass !== pass) return { ok: false, error: "رمز عبور اشتباه است" };
      setSession(u);
      localStorage.setItem(SES_KEY, u.id);
      return { ok: true };
    },
    [db.users],
  );

  const logout = useCallback(() => {
    if (session) dispatch({ type: "updateSettings", patch: (s) => s, user: session.username, log: "خروج از سامانه" });
    setSession(null);
    localStorage.removeItem(SES_KEY);
  }, [session]);

  const value = useMemo(() => ({ db, dispatch, session, login, logout, toasts, toast }), [db, session, login, logout, toasts, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside provider");
  return v;
}
