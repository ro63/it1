export { Badge, Drawer, EmptyState, Field, Modal, SearchBox, Stat, Tabs, Toggle, Pager, SectionTitle, ProgressBar, StatusDot, Ring, Skeleton, useLoaded, PageLoader } from "../components/ui";
export type { Tone } from "../components/ui";

export function Select0({ value, onChange, options, className = "w-44" }: {
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
  className?: string;
}) {
  return (
    <select className={`inp !py-2 ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}

export const PRIORITY_TONE = { 1: "danger", 2: "warn", 3: "info" } as const;
