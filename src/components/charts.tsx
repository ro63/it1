import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  PieChart, Pie, LineChart, Line, AreaChart, Area, Legend,
} from "recharts";
import { faDigits, faDec } from "../lib/util";

export const CHART_COLORS = ["#0f6470", "#e8a020", "#33688f", "#1a8a5a", "#c94f43", "#7a5cc4", "#0e7490", "#d98324", "#12314a", "#b7791f"];

const tooltipStyle = {
  direction: "rtl" as const,
  fontFamily: "Vazirmatn",
  fontSize: 12,
  background: "#0b2237",
  border: "none",
  borderRadius: 10,
  color: "#fff",
  padding: "8px 12px",
  boxShadow: "0 8px 24px -8px rgba(8,26,43,.5)",
};

const axisTick = { fill: "#64798c", fontSize: 11, fontFamily: "Vazirmatn" };

export type ChartKind = "bar" | "line" | "area" | "pie" | "doughnut";

export function SmartChart({ kind, data, xKey, yKey, color = CHART_COLORS[0], onClick, height = 260, stacked }: {
  kind: ChartKind;
  data: Array<Record<string, string | number>>;
  xKey: string;
  yKey: string | string[];
  color?: string;
  onClick?: (cat: string) => void;
  height?: number;
  stacked?: string[];
}) {
  const yKeys = Array.isArray(yKey) ? yKey : [yKey];
  const common = {
    data,
    margin: { top: 8, left: 0, right: 4, bottom: 0 },
    ...(onClick ? { onClick: (st: unknown) => { const s = st as { activeLabel?: string }; if (s?.activeLabel) onClick(String(s.activeLabel)); } } : {}),
  };
  const axes = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="#e3e9e9" vertical={false} />
      <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: "#dbe3e3" }} interval="preserveStartEnd" reversed />
      <YAxis tick={axisTick} tickLine={false} axisLine={false} width={34} tickFormatter={(v: number) => faDigits(v)} orientation="right" />
      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(15,100,112,0.06)" }} formatter={(v) => faDigits(Number(v).toLocaleString("en-US"))} />
    </>
  );

  return (
    <div dir="ltr" style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {kind === "bar" ? (
          <BarChart {...common} barSize={stacked ? 22 : undefined}>
            {axes}
            {stacked
              ? stacked.map((k, i) => (
                  <Bar key={k} dataKey={k} stackId="s" fill={CHART_COLORS[i % CHART_COLORS.length]} radius={i === stacked.length - 1 ? [4, 4, 0, 0] : 0} />
                ))
              : yKeys.map((k, i) => (
                  <Bar key={k} dataKey={k} fill={color} radius={[5, 5, 0, 0]} maxBarSize={34}>
                    {data.map((_, di) => (
                      <Cell key={di} fill={i === 0 && !Array.isArray(yKey) && data.length <= 12 ? CHART_COLORS[di % CHART_COLORS.length] : color} className={onClick ? "cursor-pointer" : ""} />
                    ))}
                  </Bar>
                ))}
          </BarChart>
        ) : kind === "line" ? (
          <LineChart {...common}>
            {axes}
            {yKeys.map((k, i) => (
              <Line key={k} type="monotone" dataKey={k} stroke={Array.isArray(yKey) ? CHART_COLORS[i % CHART_COLORS.length] : color} strokeWidth={2.5} dot={{ r: 3.5, strokeWidth: 2 }} activeDot={{ r: 5 }} />
            ))}
          </LineChart>
        ) : kind === "area" ? (
          <AreaChart {...common}>
            {defs(color)}
            {axes}
            {yKeys.map((k, i) => (
              <Area key={k} type="monotone" dataKey={k} stroke={Array.isArray(yKey) ? CHART_COLORS[i % CHART_COLORS.length] : color} strokeWidth={2.2} fill={`url(#grad-${i})`} />
            ))}
          </AreaChart>
        ) : (
          <PieChart>
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => faDigits(Number(v).toLocaleString("en-US"))} />
            <Legend wrapperStyle={{ direction: "rtl", fontFamily: "Vazirmatn", fontSize: 12 }} />
            <Pie
              data={data} dataKey={yKeys[0]} nameKey={xKey}
              innerRadius={kind === "doughnut" ? "55%" : 0} outerRadius="78%"
              paddingAngle={kind === "doughnut" ? 2 : 1}
              onClick={(d: unknown) => onClick && onClick(String((d as { name?: string }).name ?? ""))}
              className={onClick ? "cursor-pointer" : ""}
              stroke="#fdfefe"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function defs(color: string) {
  return (
    <defs>
      {[0, 1, 2].map((i) => (
        <linearGradient key={i} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.28} />
          <stop offset="100%" stopColor={CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.02} />
        </linearGradient>
      ))}
      <linearGradient id="grad-c" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity={0.3} />
        <stop offset="100%" stopColor={color} stopOpacity={0.02} />
      </linearGradient>
    </defs>
  );
}

/** arc gauge, e.g. availability */
export function Gauge({ value, label, tone = "#0f6470", size = 132 }: { value: number; label: string; tone?: string; size?: number }) {
  const r = size / 2 - 12;
  const c = Math.PI * r;
  const v = Math.min(100, Math.max(0, value));
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + 18 }}>
        <svg width={size} height={size / 2 + 12} viewBox={`0 0 ${size} ${size / 2 + 12}`}>
          <path d={`M 12 ${size / 2 + 6} A ${r} ${r} 0 0 1 ${size - 12} ${size / 2 + 6}`} fill="none" stroke="#e3e9e9" strokeWidth="11" strokeLinecap="round" />
          <path d={`M 12 ${size / 2 + 6} A ${r} ${r} 0 0 1 ${size - 12} ${size / 2 + 6}`} fill="none" stroke={tone} strokeWidth="11" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} className="transition-all duration-700" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="font-display text-2xl text-navy leading-none">{faDigits(faDec(v, 1).replace(/,/g, ""))}٪</div>
        </div>
      </div>
      <div className="text-[11px] font-bold text-steel mt-1">{label}</div>
    </div>
  );
}

/** tiny sparkline for KPI cards */
export function Spark({ points, color = "#0f6470", height = 34 }: { points: number[]; color?: string; height?: number }) {
  const w = 100;
  const max = Math.max(...points), min = Math.min(...points);
  const norm = points.map((p) => (max === min ? 0.5 : (p - min) / (max - min)));
  const path = norm.map((p, i) => `${i === 0 ? "M" : "L"}${(i / (norm.length - 1)) * w},${height - 4 - p * (height - 8)}`).join(" ");
  return (
    <div dir="ltr" className="w-full">
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full block" style={{ height }}>
        <path d={`${path} L${w},${height} L0,${height} Z`} fill={color} opacity="0.09" />
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
