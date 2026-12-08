import { useId, useMemo, useState } from 'react';
import { formatINR } from '@/lib/format';
import type { WeeklyGraphPoint } from '@/lib/types';

export function WeeklyChart({ data }: { data: WeeklyGraphPoint[] }) {
  const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const points = useMemo(() => {
    if (data.length === 0) return null;
    return data;
  }, [data]);

  if (!points || points.length < 2) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-ink-400">
        Not enough data for the weekly chart yet.
      </div>
    );
  }

  const W = 640;
  const H = 220;
  const PAD_X = 12;
  const PAD_TOP = 16;
  const PAD_BOTTOM = 28;

  const maxIncome = Math.max(...points.map((p) => p.income), 1);
  const stepX = (W - PAD_X * 2) / (points.length - 1);
  const toX = (i: number) => PAD_X + i * stepX;
  const toY = (income: number) =>
    PAD_TOP + (1 - income / maxIncome) * (H - PAD_TOP - PAD_BOTTOM);

  const coords = points.map((p, i) => ({ x: toX(i), y: toY(p.income), point: p }));

  // Smooth cubic path through points
  let line = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const cur = coords[i];
    const cx = (prev.x + cur.x) / 2;
    line += ` C ${cx} ${prev.y}, ${cx} ${cur.y}, ${cur.x} ${cur.y}`;
  }
  const area = `${line} L ${coords[coords.length - 1].x} ${H - PAD_BOTTOM} L ${coords[0].x} ${H - PAD_BOTTOM} Z`;

  const active = hover !== null ? coords[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ height: 220 }}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Orders and income over the last seven days"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b827f" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2b827f" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1={PAD_X}
            x2={W - PAD_X}
            y1={PAD_TOP + f * (H - PAD_TOP - PAD_BOTTOM)}
            y2={PAD_TOP + f * (H - PAD_TOP - PAD_BOTTOM)}
            className="stroke-ink-100"
            strokeWidth="1"
          />
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke="#2b827f"
          strokeWidth="2.5"
          strokeLinecap="round"
          pathLength={1}
          className="animate-draw-line"
          style={{ strokeDasharray: 1 }}
        />

        {coords.map((c, i) => (
          <g key={i}>
            <circle
              cx={c.x}
              cy={c.y}
              r={hover === i ? 5 : 3.5}
              className="transition-all duration-150"
              fill={hover === i ? '#1f6866' : '#ffffff'}
              stroke="#2b827f"
              strokeWidth="2"
            />
            <rect
              x={c.x - stepX / 2}
              y={0}
              width={stepX}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}

        {coords.map((c, i) => (
          <text
            key={i}
            x={c.x}
            y={H - 8}
            textAnchor="middle"
            className="fill-ink-400"
            style={{ fontSize: 11 }}
          >
            {dayLabel(c.point.date)}
          </text>
        ))}
      </svg>

      {active && (
        <div
          className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900 px-3 py-2 text-white shadow-pop animate-fade-in"
          style={{ left: `${(active.x / W) * 100}%`, top: `${(active.y / H) * 100}%` }}
        >
          <p className="text-[11px] text-ink-300">{fullDate(active.point.date)}</p>
          <p className="mt-0.5 text-[13px] font-600 tabular">{formatINR(active.point.income)}</p>
          <p className="text-[11px] text-ink-300 tabular">
            {active.point.orderCount} {active.point.orderCount === 1 ? 'order' : 'orders'}
          </p>
        </div>
      )}
    </div>
  );
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 3);
  return d.toLocaleDateString('en-IN', { weekday: 'short' });
}

function fullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
