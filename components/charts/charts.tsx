import { EmptyState } from "@/components/ui/empty";
import { compact } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export const CHART_COLORS = {
  brand: "#0F6B4F",
  info: "#2563A8",
  warn: "#B7791F",
  danger: "#C0392B",
  muted: "#B9B3A6",
  good: "#1E8E5A",
};

type Point = { label: string; value: number; meta?: string };

function ChartEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <EmptyState
      title={title}
      description={description ?? "Try a wider date range or another period."}
      className="py-10"
    />
  );
}

export function AreaChart({
  data,
  id,
  color = CHART_COLORS.brand,
  height = 200,
  className,
  showLabels = true,
}: {
  data: Point[];
  id: string;
  color?: string;
  height?: number;
  className?: string;
  showLabels?: boolean;
}) {
  if (!data.length || data.every((point) => point.value === 0)) {
    return <ChartEmpty title="No data for this range" description="Sales and cash trends appear once the selected range has activity." />;
  }

  const width = 640;
  const padX = 10;
  const padTop = 12;
  const padBottom = showLabels ? 24 : 8;
  const max = Math.max(...data.map((point) => point.value), 1) * 1.08;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const xFor = (index: number) =>
    data.length === 1 ? width / 2 : padX + (index / (data.length - 1)) * innerW;
  const yFor = (value: number) => padTop + innerH - (value / max) * innerH;

  const line = data.map((point, index) => `${index === 0 ? "M" : "L"}${xFor(index).toFixed(1)},${yFor(point.value).toFixed(1)}`).join(" ");
  const area = `${line} L${xFor(data.length - 1).toFixed(1)},${padTop + innerH} L${xFor(0).toFixed(1)},${padTop + innerH} Z`;

  const labelIndexes = new Set<number>();
  if (data.length > 1) {
    [0, Math.floor((data.length - 1) / 4), Math.floor((data.length - 1) / 2), Math.floor(((data.length - 1) * 3) / 4), data.length - 1].forEach(
      (index) => labelIndexes.add(index),
    );
  } else {
    labelIndexes.add(0);
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-auto w-full", className)}
      role="img"
      aria-label="Sales trend"
    >
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {[0.25, 0.5, 0.75, 1].map((fraction) => {
        const y = padTop + innerH * (1 - fraction);
        return (
          <line
            key={fraction}
            x1={padX}
            x2={width - padX}
            y1={y}
            y2={y}
            stroke="#EDEAE2"
            strokeWidth="1"
            strokeDasharray={fraction === 1 ? undefined : "3 5"}
          />
        );
      })}

      <path d={area} fill={`url(#grad-${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {data.map((point, index) => (
        <g key={`${point.label}-${index}`} className="cursor-default">
          <title>{`${point.label}: ${point.meta ?? compact(point.value)}`}</title>
          <circle
            cx={xFor(index)}
            cy={yFor(point.value)}
            r={data.length > 20 ? 5 : 9}
            fill="transparent"
            pointerEvents="all"
          />
          <circle
            cx={xFor(index)}
            cy={yFor(point.value)}
            r={data.length > 20 ? 0 : 3}
            fill="white"
            stroke={color}
            strokeWidth="2"
            pointerEvents="none"
          />
        </g>
      ))}

      {showLabels &&
        data.map((point, index) =>
          labelIndexes.has(index) ? (
            <text
              key={`label-${index}`}
              x={xFor(index)}
              y={height - 6}
              textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"}
              fontSize="10"
              fill="#6B716C"
            >
              {point.label}
            </text>
          ) : null,
        )}
    </svg>
  );
}

export function Sparkline({
  values,
  color = CHART_COLORS.brand,
  className,
}: {
  values: number[];
  color?: string;
  className?: string;
}) {
  const width = 120;
  const height = 34;
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const span = Math.max(max - min, 1);
  const step = width / Math.max(values.length - 1, 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - 4 - ((value - min) / span) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `M0,${height} L${points.join(" L")} L${width},${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn("h-8 w-28", className)} aria-hidden>
      <defs>
        <linearGradient id={`spark-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${color.replace("#", "")})`} />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GroupedBars({
  data,
  height = 180,
  series,
  format = compact,
}: {
  data: { label: string; values: { value: number; color: string }[] }[];
  height?: number;
  series?: string[];
  format?: (value: number) => string;
}) {
  if (!data.length || data.every((group) => group.values.every((value) => value.value === 0))) {
    return <ChartEmpty title="No comparison data" description="Sales, expenses and profit appear once the range has activity." />;
  }

  const max = Math.max(...data.flatMap((group) => group.values.map((value) => value.value)), 1);

  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.map((group) => (
        <div key={group.label} className="flex h-full flex-1 flex-col justify-end">
          <div className="flex flex-1 items-end justify-center gap-1">
            {group.values.map((value, index) => (
              <div
                key={index}
                title={`${group.label}${series?.[index] ? ` · ${series[index]}` : ""}: ${format(value.value)}`}
                className="w-full max-w-[16px] cursor-default rounded-t-[3px] transition-all hover:opacity-80"
                style={{
                  height: `${Math.max((value.value / max) * 100, 2)}%`,
                  backgroundColor: value.color,
                }}
              />
            ))}
          </div>
          <span className="mt-2 text-center text-[10.5px] text-muted">{group.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({
  data,
  size = 168,
  thickness = 18,
  centerTop,
  centerBottom,
  format = compact,
  emptyTitle = "No data for this range",
}: {
  data: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerTop?: ReactNode;
  centerBottom?: ReactNode;
  format?: (value: number) => string;
  emptyTitle?: string;
}) {
  const rawTotal = data.reduce((sum, item) => sum + item.value, 0);
  if (!data.length || rawTotal <= 0) {
    return <ChartEmpty title={emptyTitle} description="Nothing was recorded in the selected period." />;
  }

  const total = rawTotal;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#F1EFE9" strokeWidth={thickness} />
        {data.map((item) => {
          const length = (item.value / total) * circumference;
          const circle = (
            <circle
              key={item.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={thickness}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            >
              <title>{`${item.label}: ${format(item.value)} · ${Math.round((item.value / total) * 100)}%`}</title>
            </circle>
          );
          offset += length;
          return circle;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="num text-[19px] font-semibold leading-none">{centerTop}</span>
        <span className="mt-1 text-[10.5px] text-muted">{centerBottom}</span>
      </div>
    </div>
  );
}

export function HBars({
  data,
  format = compact,
  className,
  emptyTitle = "No data for this range",
}: {
  data: { label: string; value: number; color?: string }[];
  format?: (value: number) => string;
  className?: string;
  emptyTitle?: string;
}) {
  if (!data.length || data.every((item) => item.value === 0)) {
    return <ChartEmpty title={emptyTitle} description="Nothing was sold in the selected period." />;
  }

  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className={cn("space-y-3", className)}>
      {data.map((item) => (
        <div key={item.label} title={`${item.label}: ${format(item.value)}`} className="cursor-default">
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="truncate text-[12.5px] text-ink">{item.label}</span>
            <span className="num shrink-0 text-[12px] text-muted">{format(item.value)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1EFE9]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                backgroundColor: item.color ?? CHART_COLORS.brand,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export type BusyHour = { hour: number; label: string; bills: number; sales: number };

export function Heatmap({
  data,
  format = compact,
}: {
  data: BusyHour[];
  format?: (value: number) => string;
}) {
  const totalBills = data.reduce((total, bucket) => total + bucket.bills, 0);
  if (!data.length || totalBills === 0) {
    return <ChartEmpty title="No counter traffic in this range" description="Busiest hours appear once bills fall inside the selected period." />;
  }

  const max = Math.max(...data.map((bucket) => bucket.bills), 1);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[460px]">
        <div className="mb-1 grid grid-cols-[repeat(14,_1fr)] gap-1">
          {data.map((bucket) => (
            <span key={bucket.hour} className="text-center text-[9.5px] text-muted">
              {bucket.label}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-[repeat(14,_1fr)] gap-1">
          {data.map((bucket) => (
            <div
              key={bucket.hour}
              title={`${bucket.label} — ${bucket.bills} ${bucket.bills === 1 ? "bill" : "bills"}${bucket.sales ? ` · ${format(bucket.sales)}` : ""}`}
              className="h-9 cursor-default rounded-[3px] transition hover:ring-2 hover:ring-brand-500/40"
              style={{ backgroundColor: `rgba(15, 107, 79, ${0.06 + (bucket.bills / max) * 0.82})` }}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
          <span className="num">{totalBills} bills in range</span>
          <span className="flex items-center gap-1.5">
            Quiet
            {[0.1, 0.3, 0.5, 0.7, 0.9].map((alpha) => (
              <span
                key={alpha}
                className="h-3 w-4 rounded-[3px]"
                style={{ backgroundColor: `rgba(15, 107, 79, ${alpha})` }}
              />
            ))}
            Busy
          </span>
        </div>
      </div>
    </div>
  );
}

export function CashFlowLine({
  data,
  id = "cash-flow",
  height = 210,
  className,
  format = compact,
}: {
  data: { label: string; expected: number; counted?: number }[];
  id?: string;
  height?: number;
  className?: string;
  format?: (value: number) => string;
}) {
  if (!data.length || data.every((point) => point.expected === 0 && (point.counted ?? 0) === 0)) {
    return <ChartEmpty title="No cash sessions in this range" description="Expected and counted cash appear after a counter session closes." />;
  }

  const width = 640;
  const padX = 10;
  const padTop = 14;
  const padBottom = 24;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;
  const values = data.flatMap((point) => [point.expected, ...(typeof point.counted === "number" ? [point.counted] : [])]);
  const max = Math.max(...values, 1) * 1.08;
  const xFor = (index: number) => (data.length === 1 ? width / 2 : padX + (index / (data.length - 1)) * innerW);
  const yFor = (value: number) => padTop + innerH - (Math.max(value, 0) / max) * innerH;

  const pathFor = (key: "expected" | "counted") => {
    const points: { x: number; y: number }[] = [];
    data.forEach((point, index) => {
      const value = point[key];
      if (typeof value === "number") points.push({ x: xFor(index), y: yFor(value) });
    });
    if (points.length < 2) return "";
    return points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  };

  const expectedPath = pathFor("expected");
  const countedPath = pathFor("counted");
  const expectedArea = expectedPath
    ? `${expectedPath} L${xFor(data.length - 1).toFixed(1)},${padTop + innerH} L${xFor(0).toFixed(1)},${padTop + innerH} Z`
    : "";

  const labelIndexes = new Set<number>();
  if (data.length > 1) {
    [0, Math.floor((data.length - 1) / 2), data.length - 1].forEach((index) => labelIndexes.add(index));
  } else {
    labelIndexes.add(0);
  }

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Cash flow: expected vs counted">
        <defs>
          <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.brand} stopOpacity="0.16" />
            <stop offset="100%" stopColor={CHART_COLORS.brand} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = padTop + innerH * (1 - fraction);
          return (
            <line
              key={fraction}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#EDEAE2"
              strokeWidth="1"
              strokeDasharray={fraction === 1 ? undefined : "3 5"}
            />
          );
        })}

        {expectedArea && <path d={expectedArea} fill={`url(#grad-${id})`} />}
        {expectedPath && (
          <path
            d={expectedPath}
            fill="none"
            stroke={CHART_COLORS.brand}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {countedPath && (
          <path
            d={countedPath}
            fill="none"
            stroke={CHART_COLORS.info}
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {data.map((point, index) => (
          <g key={`${point.label}-${index}`} className="cursor-default">
            <title>{`${point.label} · Expected: ${format(point.expected)}${typeof point.counted === "number" ? ` · Counted: ${format(point.counted)}` : ""}`}</title>
            <circle cx={xFor(index)} cy={yFor(point.expected)} r={8} fill="transparent" pointerEvents="all" />
            <circle cx={xFor(index)} cy={yFor(point.expected)} r={3} fill="white" stroke={CHART_COLORS.brand} strokeWidth="2" pointerEvents="none" />
            {typeof point.counted === "number" && (
              <>
                <circle cx={xFor(index)} cy={yFor(point.counted)} r={8} fill="transparent" pointerEvents="all" />
                <circle cx={xFor(index)} cy={yFor(point.counted)} r={3} fill="white" stroke={CHART_COLORS.info} strokeWidth="2" pointerEvents="none" />
              </>
            )}
          </g>
        ))}

        {data.map((point, index) =>
          labelIndexes.has(index) ? (
            <text
              key={`label-${index}`}
              x={xFor(index)}
              y={height - 6}
              textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"}
              fontSize="10"
              fill="#6B716C"
            >
              {point.label}
            </text>
          ) : null,
        )}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CHART_COLORS.brand }} /> Expected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CHART_COLORS.info }} /> Counted
        </span>
      </div>
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}
