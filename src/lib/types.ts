export type Role = "admin" | "manager" | "planner" | "technician" | "requester";

export interface User {
  id: string;
  username: string;
  pass: string;
  name: string;
  role: Role;
  unitId: string;
  personnelCode: string;
  shift: string;
  active: boolean;
  color: string;
}

export interface Unit {
  id: string;
  code: string;
  name: string;
  manager: string;
  active: boolean;
  color: string;
}

export interface Doc {
  id: string;
  name: string;
  category: string;
  version: string;
  revision: string;
  issueDate: string;
  expiry?: string;
  status: "current" | "expiring" | "expired";
  owner: string;
}

export interface Equipment {
  id: string;
  code: string;
  name: string;
  group: string;
  unitId: string;
  status: "running" | "standby" | "maintenance" | "down";
  criticality: "A" | "B" | "C";
  isKey: boolean;
  kind: "main" | "standby";
  location: string;
  manufacturer: string;
  model: string;
  serial: string;
  capacity: string;
  installDate: string;
  hourMeter: number;
  docs: Doc[];
  bom: { partId: string; qty: number }[];
}

export type ReqPriority = 1 | 2 | 3;

export interface ServiceRequest {
  id: string;
  number: string;
  temp?: boolean;
  title: string;
  desc: string;
  unitId: string;
  requesterId: string;
  equipmentId: string;
  priority: ReqPriority;
  status: "open" | "review" | "approved" | "converted" | "rejected" | "closed";
  createdAt: string;
  emId?: string;
}

export interface PMDef {
  id: string;
  code: string;
  name: string;
  equipmentId: string;
  cycleType: "time" | "meter" | "combined";
  cycleDays?: number;
  cycleHours?: number;
  lastDone: string;
  nextDue: string;
  estHours: number;
  skill: string;
  partsNeeded: { partId: string; qty: number }[];
}

export interface PMWO {
  id: string;
  number: string;
  pmId: string;
  equipmentId: string;
  stage: number;
  assigneeId?: string;
  plannedDate?: string;
  priority: ReqPriority;
  notDoneCause?: string;
  actualHours?: number;
  createdAt: string;
}

export interface EM {
  id: string;
  number: string;
  temp?: boolean;
  equipmentId: string;
  unitId: string;
  failure: string;
  cause?: string;
  desc: string;
  priority: ReqPriority;
  stage: number;
  waiting: boolean;
  waitingReason?: string;
  assigneeId?: string;
  createdAt: string;
  downtimeMin: number;
  manHours: number;
  costParts: number;
  satisfaction?: "sat" | "partial" | "unsat";
  requestId?: string;
  fromDaily?: boolean;
  relatedPM?: string;
}

export interface Part {
  id: string;
  code: string;
  name: string;
  group: string;
  unit: string;
  stock: number;
  min: number;
  max: number;
  price: number;
  warehouse: string;
  bin: string;
  brand: string;
}

export interface Movement {
  id: string;
  partId: string;
  type: "issue" | "receipt" | "return" | "adjust";
  qty: number;
  ref: string;
  date: string;
  user: string;
}

export interface DailyItemValue {
  status?: "ok" | "nok";
  value?: number;
  note?: string;
  severity?: "low" | "medium" | "high";
}

export interface DailyRecord {
  id: string;
  number: string;
  temp?: boolean;
  equipmentId: string;
  date: string;
  shift: string;
  userId: string;
  items: Record<string, DailyItemValue>;
  meter: number;
  nokCount: number;
  emId?: string;
  note?: string;
}

export interface Notif {
  id: string;
  kind: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
  severity: "info" | "warn" | "danger" | "ok";
}

export interface AuditEntry {
  id: string;
  user: string;
  action: string;
  entity: string;
  record: string;
  date: string;
  ip: string;
  result: "success" | "failed";
}

export interface LoginEvent {
  id: string;
  username: string;
  date: string;
  ip: string;
  result: "success" | "failed";
}

export interface SyncItem {
  id: string;
  kind: "request" | "daily";
  payload: Omit<ServiceRequest, "number"> | Omit<DailyRecord, "number">;
  createdAt: string;
}

export interface DailyChecklistItem {
  id: string;
  label: string;
  type: "oknok" | "numeric" | "select";
  unit?: string;
  min?: number;
  max?: number;
  options?: string[];
  photo?: boolean;
}

export interface NumberingSettings {
  useUnitCode: boolean;
  prefix: string;
  useYear: boolean;
  separator: string;
  counterLength: number;
  reset: "none" | "yearly" | "monthly";
  start: number;
}

export interface FlowStage {
  id: string;
  name: string;
  enabled: boolean;
}

export interface Settings {
  numbering: NumberingSettings;
  login: {
    title: string;
    subtitle: string;
    welcome: string;
    footer: string;
    version: string;
    accent: string;
    dark: boolean;
  };
  rules: {
    autoEM: boolean;
    nokPhoto: boolean;
    satisfaction: boolean;
    supervisorApproval: boolean;
    requesterApproval: boolean;
  };
  pmStages: FlowStage[];
  emStages: FlowStage[];
  notDoneCauses: string[];
  waitingReasons: string[];
  shifts: { id: string; name: string; start: string; end: string }[];
}

export interface DB {
  units: Unit[];
  users: User[];
  equipment: Equipment[];
  requests: ServiceRequest[];
  pmDefs: PMDef[];
  pmWOs: PMWO[];
  ems: EM[];
  parts: Part[];
  movements: Movement[];
  dailyRecords: DailyRecord[];
  drafts: Record<string, { equipmentId: string; items: Record<string, DailyItemValue>; meter?: number }>;
  notifications: Notif[];
  audit: AuditEntry[];
  loginHistory: LoginEvent[];
  counters: Record<string, number>;
  settings: Settings;
  syncQueue: SyncItem[];
  online: boolean;
  lastBackup?: string;
}

export interface Row {
  [k: string]: string | number;
}

export interface ReportDef {
  id: string;
  title: string;
  category: string;
  desc: string;
  hasDate: boolean;
  columns: { key: string; label: string; numeric?: boolean }[];
  rows: Row[];
  groupKeys: string[];
  defaultGroup: string;
  defaultMetric: string;
  kpiFormula?: string;
}

export type PageId =
  | "dashboard"
  | "requests"
  | "equipment"
  | "daily"
  | "pm"
  | "em"
  | "planning"
  | "parts"
  | "reports"
  | "admin";
