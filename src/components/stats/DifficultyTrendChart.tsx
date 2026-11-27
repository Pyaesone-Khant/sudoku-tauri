import { useState } from 'react';
import {
  formatDisplayDate,
  formatSolveTime,
  type Difficulty,
  type DifficultyTrendPoint,
} from '../../api/types';

type TrendMetric = 'score' | 'time';

interface DifficultyTrendChartProps {
  difficulty: Difficulty;
  points: readonly DifficultyTrendPoint[];
}

const CHART_WIDTH = 520;
const CHART_HEIGHT = 96;
const PAD_X = 14;
const PAD_Y = 14;

/**
 * Lightweight zero-dependency SVG trend chart showing recent Final Score or Solve Time
 * progression across completed non-Imported Games for a given Difficulty.
 */
export function DifficultyTrendChart({ difficulty, points }: DifficultyTrendChartProps) {
  const [metric, setMetric] = useState<TrendMetric>('score');

  if (points.length === 0) {
    return null;
  }

  const values = points.map((p) => (metric === 'score' ? p.final_score : p.solve_time_secs));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = Math.max(1, maxVal - minVal);
  const innerW = CHART_WIDTH - PAD_X * 2;
  const innerH = CHART_HEIGHT - PAD_Y * 2;

  const coords = points.map((point, index) => {
    const val = values[index] ?? 0;
    const x =
      points.length === 1
        ? CHART_WIDTH / 2
        : PAD_X + (index / (points.length - 1)) * innerW;
    const normalized = maxVal === minVal ? 0.5 : (val - minVal) / range;
    const y = PAD_Y + (1 - normalized) * innerH;
    return { x, y, val, point };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPath =
    coords.length > 1 && firstCoord && lastCoord
      ? `M ${firstCoord.x.toFixed(1)},${(CHART_HEIGHT - PAD_Y).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
        ` L ${lastCoord.x.toFixed(1)},${(CHART_HEIGHT - PAD_Y).toFixed(1)} Z`
      : null;

  const metricLabel = metric === 'score' ? 'Final Score' : 'Solve Time';
  const latestFormatted =
    lastCoord === undefined
      ? '—'
      : metric === 'score'
        ? lastCoord.val.toLocaleString()
        : formatSolveTime(lastCoord.val);

  return (
    <div className="mt-4 border-t border-[var(--border-hairline)] pt-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5 text-[12px]">
          <span className="font-medium text-[var(--ink-primary)]">
            Recent {difficulty} Trend
          </span>
          <span className="tabular-nums text-[11px] text-[var(--ink-secondary)]">
            Last {points.length} {points.length === 1 ? 'Game' : 'Games'}
          </span>
          <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
            Latest {latestFormatted}
          </span>
        </div>

        <div
          role="group"
          aria-label="Trend metric"
          className="flex items-center rounded-lg bg-[var(--surface-subtle)] p-0.5"
        >
          {(
            [
              { id: 'score', label: 'Final Score' },
              { id: 'time', label: 'Solve Time' },
            ] as const
          ).map((opt) => {
            const active = metric === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMetric(opt.id)}
                className={`rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <svg
        role="img"
        aria-label={`${difficulty} ${metricLabel} trend`}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="h-24 w-full overflow-visible"
      >
        <line
          x1={PAD_X}
          y1={CHART_HEIGHT - PAD_Y}
          x2={CHART_WIDTH - PAD_X}
          y2={CHART_HEIGHT - PAD_Y}
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        {areaPath ? (
          <path d={areaPath} fill="var(--accent-soft)" opacity="0.65" />
        ) : null}
        {coords.length > 1 ? (
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        ) : null}
        {coords.map(({ x, y, val, point }, index) => (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={point.flawless ? 3.5 : 2.75}
            fill={point.flawless ? 'var(--ink-gold)' : 'var(--accent)'}
            stroke="var(--surface-elevated)"
            strokeWidth="1.5"
          >
            <title>
              {`${formatDisplayDate(point.completed_on)}: ${
                metric === 'score' ? val.toLocaleString() : formatSolveTime(val)
              }${point.flawless ? ' (Flawless Solve)' : ''}`}
            </title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
