import type { DB, Doc, Equipment, Row, Settings, User, Unit } from "../lib/types";
import { addDays, avg, faDate, faMonthName, rng, sum } from "../lib/util";

const d = (n: number) => addDays(n);
const docStatus = (expiry?: string): Doc["status"] => {
  if (!expiry) return "current";
  const dd = (new Date(expiry).getTime() - Date.now()) / 86400000;
  if (dd < 0) return "expired";
  if (dd < 30) return "expiring";
  return "current";
};
const mkDoc = (id: string, name: string, category: string, version: string, revision: string, issue: number, expiry: number | undefined, owner: string): Doc => ({
  id, name, category, version, revision, issueDate: d(issue), expiry: expiry === undefined ? undefined : d(expiry), status: docStatus(expiry === undefined ? undefined : d(expiry)), owner,
});

export const UNITS: Unit[] = [
  { id: "u-prd", code: "PRD", name: "تولید", manager: "مهندس امیدفر", active: true, color: "#0f6470" },
  { id: "u-mec", code: "MEC", name: "مکانیک", manager: "مهندس رحیمی", active: true, color: "#33688f" },
  { id: "u-ele", code: "ELE", name: "برق", manager: "مهندس موسوی", active: true, color: "#d98324" },
  { id: "u-ins", code: "INS", name: "ابزار دقیق", manager: "مهندس رضایی", active: true, color: "#1a8a5a" },
  { id: "u-utl", code: "UTL", name: "تأسیسات", manager: "مهندس قاسمی", active: true, color: "#7a5cc4" },
  { id: "u-wh", code: "WH", name: "انبار", manager: "آقای تهرانی", active: true, color: "#c94f43" },
  { id: "u-qc", code: "QC", name: "کنترل کیفیت", manager: "مهندس شریفی", active: true, color: "#0e7490" },
  { id: "u-hse", code: "HSE", name: "بهداشت و ایمنی", manager: "مهندس کاویانی", active: true, color: "#b7791f" },
  { id: "u-adm", code: "ADM", name: "مدیریت", manager: "مهندس ارشد", active: true, color: "#12314a" },
];

export const USERS: User[] = [
  { id: "u-admin", username: "admin", pass: "admin123", name: "مدیر سیستم", role: "admin", unitId: "u-adm", personnelCode: "1001", shift: "روزکاری", active: true, color: "#12314a" },
  { id: "u-mgr", username: "m.rahimi", pass: "manager123", name: "مهندس مریم رحیمی", role: "manager", unitId: "u-adm", personnelCode: "1045", shift: "روزکاری", active: true, color: "#0f6470" },
  { id: "u-pln", username: "s.karimi", pass: "planner123", name: "مهندس سارا کریمی", role: "planner", unitId: "u-adm", personnelCode: "1072", shift: "روزکاری", active: true, color: "#33688f" },
  { id: "u-t1", username: "h.amini", pass: "tech123", name: "حسین امینی", role: "technician", unitId: "u-mec", personnelCode: "2211", shift: "صبح", active: true, color: "#1a8a5a" },
  { id: "u-t2", username: "b.mousavi", pass: "tech123", name: "بهزاد موسوی", role: "technician", unitId: "u-ele", personnelCode: "2230", shift: "صبح", active: true, color: "#d98324" },
  { id: "u-t3", username: "t.rezaei", pass: "tech123", name: "توحید رضایی", role: "technician", unitId: "u-ins", personnelCode: "2256", shift: "عصر", active: true, color: "#7a5cc4" },
  { id: "u-t4", username: "m.ghasemi", pass: "tech123", name: "مجید قاسمی", role: "technician", unitId: "u-utl", personnelCode: "2280", shift: "عصر", active: true, color: "#0e7490" },
  { id: "u-r1", username: "r.user", pass: "user123", name: "رامین عامل‌پور", role: "requester", unitId: "u-prd", personnelCode: "3110", shift: "صبح", active: true, color: "#c94f43" },
  { id: "u-r2", username: "n.op", pass: "user123", name: "نرگس عاملی", role: "requester", unitId: "u-prd", personnelCode: "3122", shift: "عصر", active: true, color: "#b7791f" },
];

export const EQUIPMENT: Equipment[] = [
  { id: "eq-press", code: "PRD-HP-250", name: "پرس هیدرولیک ۲۵۰ تن", group: "پرس", unitId: "u-prd", status: "running", criticality: "A", isKey: true, kind: "main", location: "سالن ۱ / خط A", manufacturer: "Schuler", model: "HZ-250", serial: "SCH-88213", capacity: "۲۵۰ تن", installDate: d(-1460), hourMeter: 18420, docs: [
    mkDoc("dc-1", "دستورالعمل نگهداری پرس", "Maintenance Manual", "3.0", "A", -400, undefined, "مهندس رحیمی"),
    mkDoc("dc-2", "گواهی کالیبراسیون فشارسنج", "Calibration Certificate", "1.2", "B", -350, 12, "مهندس رضایی"),
    mkDoc("dc-3", "نقشه مدار هیدرولیک", "Hydraulic Drawing", "2.1", "C", -700, undefined, "مهندس امینی"),
    mkDoc("dc-4", "گواهی تست FAT", "Certificate", "1.0", "-", -1400, -20, "واحد QC"),
  ], bom: [{ partId: "p3", qty: 40 }, { partId: "p8", qty: 4 }, { partId: "p1", qty: 2 }] },
  { id: "eq-mixer", code: "PRD-MX-3000", name: "میکسر ۳۰۰۰ لیتری", group: "میکسر", unitId: "u-prd", status: "maintenance", criticality: "A", isKey: true, kind: "main", location: "سالن ۱ / ایستگاه ۳", manufacturer: "Niamec", model: "MX-3000", serial: "NM-30117", capacity: "۳۰۰۰ لیتر", installDate: d(-1200), hourMeter: 12110, docs: [
    mkDoc("dc-5", "کاتالوگ فنی میکسر", "Catalog", "1.1", "-", -900, undefined, "مهندس رحیمی"),
    mkDoc("dc-6", "قرارداد پیمانکار تعمیرات", "Contract", "2.0", "A", -300, 65, "بازرگانی"),
  ], bom: [{ partId: "p8", qty: 6 }, { partId: "p10", qty: 2 }] },
  { id: "eq-extruder", code: "PRD-EX-02", name: "اکسترودر شماره ۲", group: "اکستروژن", unitId: "u-prd", status: "running", criticality: "A", isKey: true, kind: "main", location: "سالن ۲ / خط ۲", manufacturer: "KraussMaffei", model: "KMD-90", serial: "KM-90455", capacity: "۴۵۰ کیلوگرم/ساعت", installDate: d(-2100), hourMeter: 26300, docs: [
    mkDoc("dc-7", "دستورالعمل راه‌اندازی", "Operation Manual", "2.2", "B", -1500, undefined, "مهندس امیدفر"),
  ], bom: [{ partId: "p10", qty: 3 }, { partId: "p1", qty: 4 }] },
  { id: "eq-inject", code: "PRD-INJ-380", name: "دستگاه تزریق پلاستیک ۳۸۰ تن", group: "تزریق", unitId: "u-prd", status: "running", criticality: "B", isKey: false, kind: "main", location: "سالن ۲ / خط ۴", manufacturer: "Arburg", model: "570S", serial: "AR-57221", capacity: "۳۸۰ تن", installDate: d(-980), hourMeter: 9840, docs: [
    mkDoc("dc-8", "برگه مشخصات فنی", "Datasheet", "1.0", "-", -900, undefined, "مهندس امیدفر"),
  ], bom: [{ partId: "p7", qty: 2 }] },
  { id: "eq-pack", code: "PRD-PCK-01", name: "دستگاه بسته‌بندی اتوماتیک", group: "بسته‌بندی", unitId: "u-prd", status: "running", criticality: "B", isKey: false, kind: "main", location: "سالن ۳", manufacturer: "Bosch", model: "CUC-3001", serial: "BS-11089", capacity: "۱۲۰ بسته/دقیقه", installDate: d(-700), hourMeter: 5120, docs: [], bom: [{ partId: "p7", qty: 1 }] },
  { id: "eq-comp", code: "UTL-CMP-75", name: "کمپرسور اطلس کوپکو GA-75", group: "تولید هوای فشرده", unitId: "u-utl", status: "running", criticality: "A", isKey: true, kind: "main", location: "موتورخانه", manufacturer: "Atlas Copco", model: "GA 75 VSD+", serial: "AC-75520", capacity: "۷۵ کیلووات", installDate: d(-1800), hourMeter: 21750, docs: [
    mkDoc("dc-9", "دستورالعمل سرویس دوره‌ای", "Maintenance Manual", "4.0", "D", -500, undefined, "مهندس قاسمی"),
    mkDoc("dc-10", "گواهی کالیبراسیون ترانسمیتر فشار", "Calibration Certificate", "1.1", "A", -330, 24, "مهندس رضایی"),
  ], bom: [{ partId: "p4", qty: 2 }, { partId: "p3", qty: 20 }] },
  { id: "eq-boiler", code: "UTL-BLR-05", name: "دیگ بخار ۵ تن", group: "تولید بخار", unitId: "u-utl", status: "standby", criticality: "A", isKey: true, kind: "standby", location: "موتورخانه", manufacturer: "Miura", model: "SQ-5000", serial: "MR-5022", capacity: "۵ تن بخار/ساعت", installDate: d(-2500), hourMeter: 15980, docs: [
    mkDoc("dc-11", "گواهی بازرسی مخزن", "Inspection Certificate", "2.0", "B", -280, 45, "بازرس شخص ثالث"),
  ], bom: [{ partId: "p9", qty: 1 }] },
  { id: "eq-hvac", code: "UTL-AHU-01", name: "هواساز سالن تولید", group: "تهویه", unitId: "u-utl", status: "running", criticality: "B", isKey: false, kind: "main", location: "پشت‌بام سالن ۱", manufacturer: "Trane", model: "M-Series", serial: "TR-8841", capacity: "۴۵۰۰۰ CFM", installDate: d(-1100), hourMeter: 10230, docs: [], bom: [{ partId: "p2", qty: 2 }] },
  { id: "eq-pump", code: "UTL-PMP-12", name: "پمپ سیرکولاتور برج خنک‌کننده", group: "پمپاژ", unitId: "u-utl", status: "running", criticality: "B", isKey: false, kind: "main", location: "محوطه برج", manufacturer: "KSB", model: "Etanorm 80", serial: "KS-1203", capacity: "۸۰ مترمکعب/ساعت", installDate: d(-1600), hourMeter: 19850, docs: [], bom: [{ partId: "p1", qty: 2 }] },
  { id: "eq-crane", code: "MEC-CRN-20", name: "جرثقیل سقفی ۲۰ تن", group: "بالابر", unitId: "u-mec", status: "maintenance", criticality: "A", isKey: true, kind: "main", location: "سالن ۱", manufacturer: "Demag", model: "EKKE-20", serial: "DM-20115", capacity: "۲۰ تن", installDate: d(-2900), hourMeter: 8760, docs: [
    mkDoc("dc-12", "گواهی تست بار", "Certificate", "3.0", "C", -200, 18, "بازرس شخص ثالث"),
    mkDoc("dc-13", "نقشه مدار فرمان", "Wiring Diagram", "1.3", "B", -800, undefined, "مهندس موسوی"),
  ], bom: [{ partId: "p1", qty: 4 }, { partId: "p10", qty: 1 }] },
  { id: "eq-gen", code: "ELE-GEN-500", name: "ژنراتور اضطراری ۵۰۰ کاوا", group: "تولید برق", unitId: "u-ele", status: "standby", criticality: "B", isKey: false, kind: "standby", location: "پست برق", manufacturer: "Cummins", model: "C500D5", serial: "CM-50031", capacity: "۵۰۰ kVA", installDate: d(-1900), hourMeter: 640, docs: [], bom: [{ partId: "p11", qty: 3 }] },
  { id: "eq-mcc", code: "ELE-MCC-01", name: "تابلو برق اصلی MCC", group: "توزیع برق", unitId: "u-ele", status: "running", criticality: "A", isKey: true, kind: "main", location: "پست برق", manufacturer: "Siemens", model: "SIVACON S8", serial: "SM-8801", capacity: "۲۵۰۰ آمپر", installDate: d(-2900), hourMeter: 25400, docs: [
    mkDoc("dc-14", "نقشه P&ID تک‌خطی", "Electrical Drawing", "5.0", "E", -600, undefined, "مهندس موسوی"),
  ], bom: [{ partId: "p5", qty: 2 }, { partId: "p11", qty: 6 }] },
  { id: "eq-motor", code: "ELE-MTR-90", name: "موتور ۹۰ کیلووات خط ۲", group: "ماشین الکتریکی", unitId: "u-ele", status: "down", criticality: "C", isKey: false, kind: "main", location: "سالن ۲ / خط ۲", manufacturer: "WEG", model: "W22-90", serial: "WG-9012", capacity: "۹۰ کیلووات", installDate: d(-1300), hourMeter: 14200, docs: [], bom: [{ partId: "p1", qty: 2 }] },
  { id: "eq-fork", code: "WH-FLT-03", name: "لیفتراک تویوتا ۳ تن", group: "حمل‌ونقل", unitId: "u-wh", status: "running", criticality: "C", isKey: false, kind: "main", location: "انبار مرکزی", manufacturer: "Toyota", model: "8FGU30", serial: "TY-3055", capacity: "۳ تن", installDate: d(-800), hourMeter: 2210, docs: [], bom: [{ partId: "p3", qty: 8 }] },
];

export const SETTINGS: Settings = {
  numbering: { useUnitCode: true, prefix: "NIPCO", useYear: true, separator: "-", counterLength: 5, reset: "yearly", start: 1 },
  login: {
    title: "NIPCO CMMS/EAM",
    subtitle: "سامانه جامع نگهداری و تعمیرات نیپکو",
    welcome: "به سامانه یکپارچه مدیریت دارایی و نت خوش آمدید",
    footer: "© ۱۴۰۵ شرکت نیپکو — مدیریت نگهداری و تعمیرات",
    version: "2.4.1",
    accent: "#e8a020",
    dark: true,
  },
  rules: { autoEM: true, nokPhoto: false, satisfaction: true, supervisorApproval: true, requesterApproval: true },
  pmStages: [
    { id: "due", name: "سررسید", enabled: true },
    { id: "review", name: "بررسی برنامه‌ریز", enabled: true },
    { id: "schedule", name: "زمان‌بندی", enabled: true },
    { id: "approve", name: "تأیید", enabled: true },
    { id: "dispatch", name: "ابلاغ", enabled: true },
    { id: "execute", name: "اجرا", enabled: true },
    { id: "test", name: "تست", enabled: true },
    { id: "close", name: "بستن", enabled: true },
  ],
  emStages: [
    { id: "request", name: "ثبت", enabled: true },
    { id: "review", name: "بررسی", enabled: true },
    { id: "approve", name: "تأیید", enabled: true },
    { id: "priority", name: "اولویت‌بندی", enabled: true },
    { id: "assign", name: "ارجاع", enabled: true },
    { id: "inprogress", name: "در حال اجرا", enabled: true },
    { id: "test", name: "تست", enabled: true },
    { id: "complete", name: "تکمیل", enabled: true },
    { id: "close", name: "بستن", enabled: true },
  ],
  notDoneCauses: ["قطعه ناموجود", "تجهیز در دسترس نیست", "امکان توقف تولید", "تکنسین ماهر موجود نیست", "پیمانکار", "پرمیت", "ایمنی", "خرابی اضطراری", "تعطیلی", "سایر"],
  waitingReasons: ["قطعه", "تولید", "پیمانکار", "تخصص", "پرمیت", "HSE", "ابزار", "دسترسی به تجهیز", "سایر"],
  shifts: [
    { id: "s1", name: "صبح", start: "06:00", end: "14:00" },
    { id: "s2", name: "عصر", start: "14:00", end: "22:00" },
    { id: "s3", name: "شب", start: "22:00", end: "06:00" },
  ],
};

export const DAILY_CHECKLIST = [
  { id: "it-press", label: "فشار هیدرولیک سیستم", type: "numeric" as const, unit: "bar", min: 180, max: 220 },
  { id: "it-temp", label: "دمای یاتاقان اصلی", type: "numeric" as const, unit: "°C", min: 20, max: 85 },
  { id: "it-vib", label: "سطح لرزش بدنه", type: "numeric" as const, unit: "mm/s", min: 0, max: 7 },
  { id: "it-noise", label: "صدای غیرعادی", type: "oknok" as const },
  { id: "it-leak", label: "نشتی روغن / سیال", type: "oknok" as const, photo: true },
  { id: "it-oil", label: "سطح روغن مخزن", type: "select" as const, options: ["کم", "متوسط", "پر"] },
  { id: "it-clean", label: "نظافت محوطه تجهیز", type: "oknok" as const },
];

const eqName = (id: string) => EQUIPMENT.find((e) => e.id === id)!.name;
const eqUnit = (id: string) => UNITS.find((u) => u.id === EQUIPMENT.find((e) => e.id === id)!.unitId)!.name;
const eqGroup = (id: string) => EQUIPMENT.find((e) => e.id === id)!.group;

export function seedDB(): DB {
  return {
    units: UNITS,
    users: USERS,
    equipment: EQUIPMENT,
    settings: SETTINGS,
    online: true,
    counters: { PRD: 9, QC: 2, WH: 1, MEC: 3, ELE: 2, WO: 6, EM: 7, DLY: 12 },
    requests: [
      { id: "rq-1", number: "PRD-1405-00009", title: "صدای غیرعادی از گیربکس میکسر", desc: "در دور بالا صدای سایش شنیده می‌شود", unitId: "u-prd", requesterId: "u-r1", equipmentId: "eq-mixer", priority: 2, status: "review", createdAt: d(0) },
      { id: "rq-2", number: "PRD-1405-00008", title: "نشتی روغن از جک اصلی پرس", desc: "زیر جک اصلی لکه روغن مشاهده شده", unitId: "u-prd", requesterId: "u-r2", equipmentId: "eq-press", priority: 1, status: "converted", createdAt: d(-1), emId: "em-2" },
      { id: "rq-3", number: "PRD-1405-00007", title: "خطای سنسور دمای ناحیه ۳ اکسترودر", desc: "مقدار نمایشی با ترمومتر دستی اختلاف دارد", unitId: "u-prd", requesterId: "u-r1", equipmentId: "eq-extruder", priority: 2, status: "open", createdAt: d(0) },
      { id: "rq-4", number: "QC-1405-00002", title: "افت فشار هوای فشرده سالن ۲", desc: "فشار خط از ۶.۵ به ۵.۸ بار رسیده", unitId: "u-qc", requesterId: "u-r1", equipmentId: "eq-comp", priority: 2, status: "approved", createdAt: d(-2) },
      { id: "rq-5", number: "PRD-1405-00006", title: "گیر کردن رولر نوار نقاله", desc: "رولر شماره ۱۲ گریپاژ کرده", unitId: "u-prd", requesterId: "u-r2", equipmentId: "eq-pack", priority: 3, status: "closed", createdAt: d(-6) },
      { id: "rq-6", number: "WH-1405-00001", title: "روشن نشدن لیفتراک پس از شارژ", desc: "استارت می‌خورد ولی روشن نمی‌شود", unitId: "u-wh", requesterId: "u-r2", equipmentId: "eq-fork", priority: 3, status: "open", createdAt: d(0) },
      { id: "rq-7", number: "PRD-1405-00005", title: "سوختن المنت حرارتی دستگاه تزریق", desc: "ناحیه ۲ به دمای تنظیمی نمی‌رسد", unitId: "u-prd", requesterId: "u-r1", equipmentId: "eq-inject", priority: 1, status: "converted", createdAt: d(-4), emId: "em-5" },
      { id: "rq-8", number: "PRD-1405-00004", title: "لرزش شدید جرثقیل هنگام بالا بردن", desc: "در بارهای بالای ۱۵ تن لرزش محسوس است", unitId: "u-prd", requesterId: "u-r2", equipmentId: "eq-crane", priority: 1, status: "review", createdAt: d(-1) },
    ],
    pmDefs: [
      { id: "pm-1", code: "PM-HP-250-01", name: "سرویس کامل هیدرولیک پرس", equipmentId: "eq-press", cycleType: "time", cycleDays: 30, lastDone: d(-35), nextDue: d(-5), estHours: 6, skill: "مکانیک", partsNeeded: [{ partId: "p3", qty: 40 }, { partId: "p8", qty: 4 }] },
      { id: "pm-2", code: "PM-CMP-75-01", name: "تعویض روغن و فیلتر کمپرسور", equipmentId: "eq-comp", cycleType: "time", cycleDays: 90, lastDone: d(-88), nextDue: d(2), estHours: 3, skill: "تأسیسات", partsNeeded: [{ partId: "p4", qty: 2 }, { partId: "p3", qty: 20 }] },
      { id: "pm-3", code: "PM-BLR-05-01", name: "کالیبراسیون سنسورهای دیگ", equipmentId: "eq-boiler", cycleType: "combined", cycleDays: 180, cycleHours: 2000, lastDone: d(-160), nextDue: d(20), estHours: 4, skill: "ابزار دقیق", partsNeeded: [] },
      { id: "pm-4", code: "PM-CRN-20-01", name: "سرویس مکانیزم بالابر جرثقیل", equipmentId: "eq-crane", cycleType: "time", cycleDays: 60, lastDone: d(-62), nextDue: d(-2), estHours: 8, skill: "مکانیک", partsNeeded: [{ partId: "p1", qty: 4 }] },
      { id: "pm-5", code: "PM-EX-02-01", name: "گریس‌کاری اکسترودر", equipmentId: "eq-extruder", cycleType: "meter", cycleHours: 250, lastDone: d(-24), nextDue: d(6), estHours: 2, skill: "مکانیک", partsNeeded: [{ partId: "p10", qty: 3 }] },
      { id: "pm-6", code: "PM-MCC-01-01", name: "بازدید و ترموگرافی تابلو MCC", equipmentId: "eq-mcc", cycleType: "time", cycleDays: 45, lastDone: d(-33), nextDue: d(12), estHours: 3, skill: "برق", partsNeeded: [] },
      { id: "pm-7", code: "PM-AHU-01-01", name: "سرویس فیلتر و تسمه هواساز", equipmentId: "eq-hvac", cycleType: "time", cycleDays: 30, lastDone: d(-29), nextDue: d(1), estHours: 2.5, skill: "تأسیسات", partsNeeded: [{ partId: "p2", qty: 2 }] },
      { id: "pm-8", code: "PM-AHU-01-02", name: "تعویض فیلتر هواساز سالن ۳", equipmentId: "eq-hvac", cycleType: "time", cycleDays: 30, lastDone: d(-42), nextDue: d(-12), estHours: 1.5, skill: "تأسیسات", partsNeeded: [{ partId: "p4", qty: 4 }] },
      { id: "pm-9", code: "PM-GEN-500-01", name: "تست بار ژنراتور اضطراری", equipmentId: "eq-gen", cycleType: "time", cycleDays: 30, lastDone: d(-26), nextDue: d(4), estHours: 2, skill: "برق", partsNeeded: [{ partId: "p11", qty: 1 }] },
      { id: "pm-10", code: "PM-FLT-03-01", name: "سرویس دوره‌ای لیفتراک", equipmentId: "eq-fork", cycleType: "time", cycleDays: 90, lastDone: d(-60), nextDue: d(30), estHours: 3, skill: "مکانیک", partsNeeded: [{ partId: "p3", qty: 8 }] },
    ],
    pmWOs: [
      { id: "wo-1", number: "WO-1405-00001", pmId: "pm-2", equipmentId: "eq-comp", stage: 2, assigneeId: "u-t4", plannedDate: d(2), priority: 2, createdAt: d(-3) },
      { id: "wo-2", number: "WO-1405-00002", pmId: "pm-7", equipmentId: "eq-hvac", stage: 4, assigneeId: "u-t4", plannedDate: d(0), priority: 3, createdAt: d(-5) },
      { id: "wo-3", number: "WO-1405-00003", pmId: "pm-1", equipmentId: "eq-press", stage: 5, assigneeId: "u-t1", plannedDate: d(0), priority: 1, createdAt: d(-6) },
      { id: "wo-4", number: "WO-1405-00004", pmId: "pm-4", equipmentId: "eq-crane", stage: 1, priority: 1, createdAt: d(-2) },
      { id: "wo-5", number: "WO-1405-00005", pmId: "pm-8", equipmentId: "eq-hvac", stage: 5, assigneeId: "u-t4", plannedDate: d(-3), priority: 2, createdAt: d(-9) },
      { id: "wo-6", number: "WO-1405-00006", pmId: "pm-9", equipmentId: "eq-gen", stage: 7, assigneeId: "u-t2", plannedDate: d(-8), priority: 3, actualHours: 2, createdAt: d(-14) },
    ],
    ems: [
      { id: "em-1", number: "EM-1405-00007", equipmentId: "eq-motor", unitId: "u-ele", failure: "نیم‌سوز شدن سیم‌پیچ موتور", cause: "بار اضافه", desc: "موتور خط ۲ پس از بوی سوختگی از مدار خارج شد", priority: 1, stage: 5, waiting: false, assigneeId: "u-t2", createdAt: d(-1), downtimeMin: 480, manHours: 6, costParts: 18500000 },
      { id: "em-2", number: "EM-1405-00006", equipmentId: "eq-mixer", unitId: "u-prd", failure: "نشتی روغن از آب‌بند اصلی", cause: "فرسودگی پکینگ", desc: "نشتی از شفت اصلی، نیاز به تعویض پکینگ", priority: 2, stage: 5, waiting: true, waitingReason: "قطعه", assigneeId: "u-t1", createdAt: d(-1), downtimeMin: 120, manHours: 2, costParts: 0, relatedPM: "pm-1" },
      { id: "em-3", number: "EM-1405-00005", equipmentId: "eq-crane", unitId: "u-mec", failure: "ضعیف شدن ترمز بالابر", cause: "تنظیم نبودن", desc: "بار در ارتفاع creep دارد", priority: 1, stage: 3, waiting: false, createdAt: d(-1), downtimeMin: 0, manHours: 0, costParts: 0 },
      { id: "em-4", number: "EM-1405-00004", equipmentId: "eq-hvac", unitId: "u-utl", failure: "لرزش غیرعادی فن", cause: "نامتعادلی پروانه", desc: "لرزش در دور بالا", priority: 3, stage: 1, waiting: false, createdAt: d(0), downtimeMin: 0, manHours: 0, costParts: 0 },
      { id: "em-5", number: "EM-1405-00003", equipmentId: "eq-inject", unitId: "u-prd", failure: "سوختن المنت حرارتی ناحیه ۲", cause: "عمر قطعه", desc: "المنت قطع شده و نیاز به تعویض دارد", priority: 1, stage: 8, waiting: false, assigneeId: "u-t2", createdAt: d(-4), downtimeMin: 90, manHours: 3, costParts: 2400000, satisfaction: "sat", requestId: "rq-7" },
      { id: "em-6", number: "EM-1405-00002", equipmentId: "eq-pack", unitId: "u-prd", failure: "خطای سنسور نوری بسته‌بندی", cause: "کثیفی سنسور", desc: "سنسور گاهی قطع و وصل می‌شود", priority: 2, stage: 6, waiting: false, assigneeId: "u-t3", createdAt: d(-2), downtimeMin: 45, manHours: 1, costParts: 0 },
      { id: "em-7", number: "EM-1405-00001", equipmentId: "eq-boiler", unitId: "u-utl", failure: "چکه شیر اطمینان", cause: "رسوب", desc: "چکه مداوم از خروجی شیر", priority: 2, stage: 2, waiting: false, createdAt: d(0), downtimeMin: 0, manHours: 0, costParts: 0 },
    ],
    parts: [
      { id: "p1", code: "BRG-6210", name: "بلبرینگ SKF 6210", group: "یاتاقان و بلبرینگ", unit: "عدد", stock: 14, min: 6, max: 30, price: 850000, warehouse: "انبار مرکزی", bin: "A-01-03", brand: "SKF" },
      { id: "p2", code: "BLT-B42", name: "تسمه V مدل B-42", group: "تسمه", unit: "عدد", stock: 3, min: 5, max: 20, price: 240000, warehouse: "انبار مرکزی", bin: "B-02-01", brand: "Gates" },
      { id: "p3", code: "OIL-H68", name: "روغن هیدرولیک ۶۸", group: "روانکار", unit: "لیتر", stock: 180, min: 100, max: 400, price: 95000, warehouse: "انبار روغن", bin: "O-01-01", brand: "Behran" },
      { id: "p4", code: "FLT-CMP75", name: "فیلتر هوای کمپرسور", group: "فیلتر", unit: "عدد", stock: 2, min: 4, max: 16, price: 1650000, warehouse: "انبار مرکزی", bin: "C-03-02", brand: "Atlas Copco" },
      { id: "p5", code: "CNT-90A", name: "کنتاکتور ۹۰ آمپر", group: "قطعه الکتریکی", unit: "عدد", stock: 7, min: 3, max: 12, price: 3200000, warehouse: "انبار برق", bin: "E-01-04", brand: "Schneider" },
      { id: "p6", code: "INV-75KW", name: "اینورتر ۷.۵ کیلووات", group: "قطعه الکتریکی", unit: "عدد", stock: 1, min: 1, max: 4, price: 42000000, warehouse: "انبار برق", bin: "E-02-01", brand: "Siemens" },
      { id: "p7", code: "SNS-PT100", name: "سنسور دما PT100", group: "ابزار دقیق", unit: "عدد", stock: 9, min: 4, max: 20, price: 780000, warehouse: "انبار مرکزی", bin: "I-01-02", brand: "Endress" },
      { id: "p8", code: "PKG-SHF", name: "پکینگ آب‌بندی شفت", group: "آب‌بندی", unit: "عدد", stock: 22, min: 10, max: 60, price: 460000, warehouse: "انبار مرکزی", bin: "A-02-05", brand: "Burgmann" },
      { id: "p9", code: "VLV-24V", name: "شیر برقی ۲۴ ولت", group: "شیرآلات", unit: "عدد", stock: 0, min: 2, max: 8, price: 5400000, warehouse: "انبار مرکزی", bin: "D-01-01", brand: "Festo" },
      { id: "p10", code: "GRS-EP2", name: "گریس EP2", group: "روانکار", unit: "کیلوگرم", stock: 12, min: 5, max: 25, price: 320000, warehouse: "انبار روغن", bin: "O-01-03", brand: "Total" },
      { id: "p11", code: "FUS-100A", name: "فیوز ۱۰۰ آمپر", group: "قطعه الکتریکی", unit: "عدد", stock: 15, min: 10, max: 40, price: 180000, warehouse: "انبار برق", bin: "E-01-01", brand: "ABB" },
      { id: "p12", code: "RLR-60", name: "رولر تسمه نقاله", group: "انتقال قدرت", unit: "عدد", stock: 6, min: 4, max: 15, price: 1250000, warehouse: "انبار مرکزی", bin: "B-04-02", brand: "Rulmeca" },
    ],
    movements: [
      { id: "mv-1", partId: "p8", type: "issue", qty: 4, ref: "EM-1405-00006", date: d(-1), user: "حسین امینی" },
      { id: "mv-2", partId: "p3", type: "receipt", qty: 100, ref: "PO-1405-118", date: d(-3), user: "آقای تهرانی" },
      { id: "mv-3", partId: "p5", type: "issue", qty: 1, ref: "WO-1405-00006", date: d(-8), user: "بهزاد موسوی" },
      { id: "mv-4", partId: "p4", type: "issue", qty: 2, ref: "PM کمپرسور", date: d(-20), user: "مجید قاسمی" },
      { id: "mv-5", partId: "p11", type: "issue", qty: 3, ref: "EM-1405-00003", date: d(-4), user: "بهزاد موسوی" },
      { id: "mv-6", partId: "p1", type: "return", qty: 1, ref: "WO-1405-00003", date: d(-2), user: "حسین امینی" },
      { id: "mv-7", partId: "p9", type: "issue", qty: 2, ref: "EM-1405-00001", date: d(-5), user: "مجید قاسمی" },
      { id: "mv-8", partId: "p10", type: "issue", qty: 3, ref: "PM-EX-02", date: d(-24), user: "حسین امینی" },
    ],
    dailyRecords: [
      { id: "dr-1", number: "DLY-1405-00012", equipmentId: "eq-press", date: d(-1), shift: "صبح", userId: "u-t1", items: { "it-press": { status: "ok", value: 198 }, "it-temp": { status: "ok", value: 62 }, "it-vib": { status: "ok", value: 3.1 }, "it-noise": { status: "ok" }, "it-leak": { status: "nok", severity: "medium", note: "نشتی جزئی از شیلنگ برگشت" }, "it-oil": { value: undefined, note: "متوسط" }, "it-clean": { status: "ok" } }, meter: 18420, nokCount: 1 },
      { id: "dr-2", number: "DLY-1405-00011", equipmentId: "eq-comp", date: d(-1), shift: "عصر", userId: "u-t4", items: { "it-press": { status: "ok", value: 205 }, "it-temp": { status: "ok", value: 48 }, "it-noise": { status: "ok" }, "it-leak": { status: "ok" }, "it-clean": { status: "ok" } }, meter: 21750, nokCount: 0 },
      { id: "dr-3", number: "DLY-1405-00010", equipmentId: "eq-extruder", date: d(-2), shift: "صبح", userId: "u-t1", items: { "it-temp": { status: "ok", value: 71 }, "it-vib": { status: "ok", value: 2.4 }, "it-noise": { status: "ok" }, "it-leak": { status: "ok" }, "it-clean": { status: "nok", severity: "low", note: "نیاز به نظافت بعد از تغییر قالب" } }, meter: 26300, nokCount: 1 },
      { id: "dr-4", number: "DLY-1405-00009", equipmentId: "eq-mixer", date: d(-2), shift: "عصر", userId: "u-t4", items: { "it-temp": { status: "nok", severity: "high", value: 88, note: "دمای یاتاقان از حد مجاز عبور کرد" }, "it-noise": { status: "nok", severity: "medium", note: "صدای سایش" }, "it-leak": { status: "ok" } }, meter: 12110, nokCount: 2, emId: "em-2" },
      { id: "dr-5", number: "DLY-1405-00008", equipmentId: "eq-press", date: d(-2), shift: "شب", userId: "u-t1", items: { "it-press": { status: "ok", value: 201 }, "it-temp": { status: "ok", value: 59 }, "it-noise": { status: "ok" }, "it-leak": { status: "ok" }, "it-clean": { status: "ok" } }, meter: 18412, nokCount: 0 },
    ],
    drafts: {},
    notifications: [
      { id: "nt-1", kind: "PM Overdue", title: "PM گذشته‌از سررسید", body: "«سرویس کامل هیدرولیک پرس» ۵ روز از سررسید عبور کرده است", date: d(0), read: false, severity: "danger" },
      { id: "nt-2", kind: "PM Due", title: "PM نزدیک سررسید", body: "«تعویض روغن و فیلتر کمپرسور» ۲ روز دیگر سررسید می‌شود", date: d(0), read: false, severity: "warn" },
      { id: "nt-3", kind: "Critical Failure", title: "خرابی بحرانی", body: "نیم‌سوز شدن موتور خط ۲ — توقف ۸ ساعته", date: d(-1), read: false, severity: "danger" },
      { id: "nt-4", kind: "SLA Warning", title: "هشدار SLA", body: "EM-1405-00005 در آستانه نقض SLA (۸۰٪ زمان سپری شده)", date: d(-1), read: true, severity: "warn" },
      { id: "nt-5", kind: "Document Expiry", title: "انقضای مدرک", body: "گواهی کالیبراسیون فشارسنج پرس تا ۱۲ روز دیگر منقضی می‌شود", date: d(-2), read: false, severity: "warn" },
      { id: "nt-6", kind: "Parts", title: "کسری قطعه", body: "فیلتر هوای کمپرسور از حداقل موجودی کمتر شده است", date: d(-2), read: true, severity: "warn" },
      { id: "nt-7", kind: "Assignment", title: "ارجاع دستورکار", body: "WO-1405-00003 به حسین امینی ابلاغ شد", date: d(-6), read: true, severity: "info" },
      { id: "nt-8", kind: "Backup", title: "پشتیبان‌گیری موفق", body: "پشتیبان‌گیری خودکار پایگاه داده با موفقیت انجام شد", date: d(-1), read: true, severity: "ok" },
    ],
    audit: [
      { id: "au-1", user: "s.karimi", action: "صدور دستورکار", entity: "PM WO", record: "WO-1405-00004", date: d(-2), ip: "192.168.10.24", result: "success" },
      { id: "au-2", user: "m.rahimi", action: "تأیید دستورکار", entity: "PM WO", record: "WO-1405-00003", date: d(-6), ip: "192.168.10.12", result: "success" },
      { id: "au-3", user: "r.user", action: "ثبت درخواست", entity: "Request", record: "PRD-1405-00009", date: d(0), ip: "192.168.11.40", result: "success" },
      { id: "au-4", user: "h.amini", action: "شروع اجرا", entity: "Work Order", record: "WO-1405-00003", date: d(0), ip: "192.168.12.8", result: "success" },
      { id: "au-5", user: "admin", action: "تغییر نقش کاربر", entity: "User", record: "b.mousavi", date: d(-9), ip: "192.168.10.2", result: "success" },
      { id: "au-6", user: "s.karimi", action: "خروجی اکسل", entity: "Report", record: "گزارش PM Compliance", date: d(-3), ip: "192.168.10.24", result: "success" },
      { id: "au-7", user: "n.op", action: "ورود ناموفق", entity: "Auth", record: "3 تلاش ناموفق", date: d(-1), ip: "192.168.11.41", result: "failed" },
      { id: "au-8", user: "m.rahimi", action: "تعریف PM جدید", entity: "PM", record: "PM-GEN-500-01", date: d(-12), ip: "192.168.10.12", result: "success" },
      { id: "au-9", user: "admin", action: "پشتیبان‌گیری", entity: "System", record: "Full Backup", date: d(-1), ip: "192.168.10.2", result: "success" },
      { id: "au-10", user: "t.rezaei", action: "ثبت کنترل روزانه", entity: "Daily", record: "DLY-1405-00011", date: d(-1), ip: "192.168.12.15", result: "success" },
    ],
    loginHistory: [
      { id: "lh-1", username: "m.rahimi", date: d(0), ip: "192.168.10.12", result: "success" },
      { id: "lh-2", username: "r.user", date: d(0), ip: "192.168.11.40", result: "success" },
      { id: "lh-3", username: "n.op", date: d(-1), ip: "192.168.11.41", result: "failed" },
      { id: "lh-4", username: "h.amini", date: d(0), ip: "192.168.12.8", result: "success" },
      { id: "lh-5", username: "s.karimi", date: d(0), ip: "192.168.10.24", result: "success" },
    ],
    syncQueue: [],
    lastBackup: d(-1),
  };
}

/* ------------------------------ report history ------------------------------ */

const monthDates: Date[] = Array.from({ length: 8 }, (_, i) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - (7 - i), 5);
});
const monthLabel = (dt: Date) => faMonthName(dt);

export const HISTORY: Record<string, Row[]> = (() => {
  const r = rng(1405);
  const emEq = ["eq-motor", "eq-mixer", "eq-comp", "eq-crane", "eq-hvac", "eq-inject", "eq-pack", "eq-boiler"];
  const failures = ["نشتی روغن", "خرابی بلبرینگ", "سوختن سیم‌پیچ", "خطای سنسور", "شکستن تسمه", "گرم شدن غیرعادی", "قطع برق تغذیه", "فرسودگی آب‌بند"];
  const causes = ["فرسودگی", "بار اضافه", "نصب نادرست", "عمر قطعه", "آلودگی", "تنظیم نبودن"];
  const techs = ["حسین امینی", "بهزاد موسوی", "توحید رضایی", "مجید قاسمی"];
  const waitings = ["قطعه", "تولید", "پیمانکار", "پرمیت", "ابزار"];

  const emRows: Row[] = [];
  monthDates.forEach((md, mi) => {
    const count = 5 + Math.floor(r() * 4);
    for (let i = 0; i < count; i++) {
      const eq = emEq[Math.floor(r() * emEq.length)];
      const mttr = +(0.8 + r() * 11).toFixed(1);
      const down = +(mttr + r() * 6).toFixed(1);
      const wait = r() < 0.4 ? +(r() * 16).toFixed(1) : 0;
      emRows.push({
        date: new Date(md.getFullYear(), md.getMonth(), 3 + Math.floor(r() * 24), 8 + Math.floor(r() * 10)).toISOString(),
        month: monthLabel(md), order: mi * 100 + i,
        equipment: eqName(eq), unit: eqUnit(eq), group: eqGroup(eq),
        failure: failures[Math.floor(r() * failures.length)],
        cause: causes[Math.floor(r() * causes.length)],
        priority: 1 + Math.floor(r() * 3),
        mttr, downtime: down, waiting: wait,
        cost: Math.round((mttr * 850000 + r() * 9000000) / 100000) / 10,
        technician: techs[Math.floor(r() * techs.length)],
        waitingReason: wait > 0 ? waitings[Math.floor(r() * waitings.length)] : "-",
      });
    }
  });

  const pmEq = ["eq-press", "eq-comp", "eq-extruder", "eq-hvac", "eq-crane", "eq-mcc"];
  const pmRows: Row[] = [];
  monthDates.forEach((md, mi) => {
    let k = 0;
    pmEq.forEach((eq) => {
      const jobs = 1 + (r() < 0.5 ? 1 : 0);
      for (let j = 0; j < jobs; j++) {
        const roll = r();
        const status = roll < 0.74 ? "انجام شد" : roll < 0.85 ? "گذشته‌از موعد" : roll < 0.94 ? "انجام نشد" : "لغو شد";
        const plannedH = 2 + Math.floor(r() * 6);
        const actualH = status === "انجام شد" ? +(plannedH * (0.7 + r() * 0.5)).toFixed(1) : 0;
        pmRows.push({
          date: new Date(md.getFullYear(), md.getMonth(), 2 + Math.floor(r() * 25), 7).toISOString(),
          month: monthLabel(md), order: mi * 100 + k++,
          equipment: eqName(eq), unit: eqUnit(eq), group: eqGroup(eq), status,
          plannedH, actualH,
          cost: +(actualH * 0.85 + r() * 3).toFixed(1),
          technician: techs[Math.floor(r() * techs.length)],
        });
      }
    });
  });

  const dailyEq = ["eq-press", "eq-comp", "eq-extruder", "eq-mixer"];
  const dailyRows: Row[] = [];
  for (let day = 13; day >= 0; day--) {
    dailyEq.forEach((eq) => {
      if (r() < 0.25) return;
      const total = 6 + Math.floor(r() * 4);
      const nok = r() < 0.35 ? 1 + Math.floor(r() * 2) : 0;
      dailyRows.push({
        date: addDays(-day), month: monthLabel(new Date(addDays(-day))), order: day * 10 + dailyEq.indexOf(eq),
        equipment: eqName(eq), unit: eqUnit(eq), shift: ["صبح", "عصر", "شب"][Math.floor(r() * 3)],
        ok: total - nok, nok, total, inspector: techs[Math.floor(r() * techs.length)],
      });
    });
  }

  const oeeRows = monthDates.map((md, i) => {
    const a = 84 + r() * 11, p = 78 + r() * 14, q = 93 + r() * 6;
    return { date: md.toISOString(), month: monthLabel(md), order: i, availability: +a.toFixed(1), performance: +p.toFixed(1), quality: +q.toFixed(1), oee: +((a * p * q) / 10000).toFixed(1) };
  });

  const slaRows = monthDates.map((md, i) => {
    const total = 42 + Math.floor(r() * 30);
    const within = Math.round(total * (0.78 + r() * 0.16));
    const warn = Math.round((total - within) * 0.6);
    return { date: md.toISOString(), month: monthLabel(md), order: i, total, within, warn, breached: total - within - warn, slaPct: +((within / total) * 100).toFixed(1) };
  });

  const costRows = monthDates.map((md, i) => {
    const parts = 18 + r() * 27, labor = 22 + r() * 18, contractor = r() * 18, down = 5 + r() * 25;
    return { date: md.toISOString(), month: monthLabel(md), order: i, parts: +parts.toFixed(1), labor: +labor.toFixed(1), contractor: +contractor.toFixed(1), downtime: +down.toFixed(1), total: +(parts + labor + contractor + down).toFixed(1) };
  });

  const downtimeRows: Row[] = [];
  monthDates.forEach((md, mi) => {
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const eq = emEq[Math.floor(r() * emEq.length)];
      const planned = r() < 0.35;
      downtimeRows.push({
        date: new Date(md.getFullYear(), md.getMonth(), 2 + Math.floor(r() * 25), 6).toISOString(),
        month: monthLabel(md), order: mi * 10 + i,
        equipment: eqName(eq), unit: eqUnit(eq), group: eqGroup(eq),
        hours: +(1 + r() * 12).toFixed(1),
        cause: planned ? "PM / سرویس برنامه‌ریزی‌شده" : causes[Math.floor(r() * causes.length)],
        kind: planned ? "برنامه‌ریزی‌شده" : "برنامه‌ریزی‌نشده",
      });
    }
  });

  const manhourRows = techs.flatMap((t, ti) =>
    monthDates.map((md, mi) => ({
      date: md.toISOString(), month: monthLabel(md), order: mi * 10 + ti, technician: t,
      pmH: +(20 + r() * 30).toFixed(1), emH: +(10 + r() * 25).toFixed(1),
      total: 0,
    })).map((row) => ({ ...row, total: +((row.pmH as number) + (row.emH as number)).toFixed(1) })),
  );

  const contractorRows: Row[] = [
    { date: addDays(0), name: "پیمانکار تأسیسات آریا", contract: "CTR-1404-12", scope: "سیستم‌های HVAC", jobs: 24, costM: 480, slaPct: 91, rating: 4.2 },
    { date: addDays(0), name: "شرکت فنی پارس‌تعمیر", contract: "CTR-1404-08", scope: "جرثقیل و بالابر", jobs: 11, costM: 310, slaPct: 84, rating: 3.8 },
    { date: addDays(0), name: "خدمات برق صنعتی توان", contract: "CTR-1404-19", scope: "تابلوها و پست", jobs: 17, costM: 265, slaPct: 95, rating: 4.6 },
    { date: addDays(0), name: "کالیبراسیون دقیق آزما", contract: "CTR-1404-21", scope: "کالیبراسیون ابزار", jobs: 32, costM: 120, slaPct: 97, rating: 4.8 },
  ];

  const calibRows: Row[] = [
    { date: d(12), tool: "فشارسنج پرس ۲۵۰ تن", type: "فشار", equipment: eqName("eq-press"), lastCalib: faDate(d(-353)), due: faDate(d(12)), status: "نزدیک انقضا" },
    { date: d(24), tool: "ترانسمیتر فشار کمپرسور", type: "فشار", equipment: eqName("eq-comp"), lastCalib: faDate(d(-341)), due: faDate(d(24)), status: "معتبر" },
    { date: d(-8), tool: "دماسنج دیگ بخار", type: "دما", equipment: eqName("eq-boiler"), lastCalib: faDate(d(-373)), due: faDate(d(-8)), status: "منقضی" },
    { date: d(80), tool: "مولتی‌متر فلوک ۸۷", type: "الکتریکی", equipment: "عمومی - برق", lastCalib: faDate(d(-285)), due: faDate(d(80)), status: "معتبر" },
    { date: d(45), tool: "تورک‌متر ۴۰-۲۰۰", type: "مکانیکی", equipment: "عمومی - مکانیک", lastCalib: faDate(d(-320)), due: faDate(d(45)), status: "معتبر" },
  ];

  return { emRows, pmRows, dailyRows, oeeRows, slaRows, costRows, downtimeRows, manhourRows, contractorRows, calibRows };
})();

export const HISTORY_STATS = (() => {
  const em = HISTORY.emRows as Array<Record<string, number>>;
  const pm = HISTORY.pmRows;
  return {
    avgMttr: avg(em.map((r) => r.mttr as number)),
    totalDown: sum(em.map((r) => r.downtime as number)),
    emCount: em.length,
    pmDone: pm.filter((r) => r.status === "انجام شد").length,
    pmTotal: pm.length,
  };
})();
