import { Check, Lock, Play } from 'lucide-react';
import {
  formatDisplayDate,
  formatIsoDate,
  formatSolveTime,
  type DailyCalendarDay,
} from '../../api/types';
import { CTA_PRIMARY } from '../ui/cta';

interface DailyDayDetailsCardProps {
  day: DailyCalendarDay;
  isBusy: boolean;
  onPlayDaily: (isoDate: string) => void;
}

/**
 * Focused inspector card for the selected Daily Challenge date:
 * displays completion metrics, future unlock date, or primary Play/Resume action.
 */
export function DailyDayDetailsCard({ day, isBusy, onPlayDaily }: DailyDayDetailsCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {formatDisplayDate(day.date)}
          </h2>
          <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
            Difficulty:{' '}
            <span className="font-medium text-[var(--ink-primary)]">{day.difficulty}</span>
          </p>
        </div>
      </div>

      {day.state.status === 'Completed' ? (
        <div className="mt-5 space-y-2.5 border-t border-[var(--border-hairline)] pt-4 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Status</span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-success)]">
              <Check className="h-3.5 w-3.5" />
              {day.state.record.flawless ? 'Flawless Solve' : 'Completed'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Final Score</span>
            <span className="tabular-nums font-semibold text-[var(--ink-primary)]">
              {day.state.record.score.final_score.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Solve Time</span>
            <span className="tabular-nums font-medium text-[var(--ink-primary)]">
              {formatSolveTime(day.state.record.solve_time_secs)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Mistakes / Hints</span>
            <span className="tabular-nums font-medium text-[var(--ink-primary)]">
              {day.state.record.mistakes} / {day.state.record.hints_used}
            </span>
          </div>
        </div>
      ) : day.state.status === 'FutureLocked' ? (
        <div className="mt-5 flex items-center gap-2 rounded-xl bg-[var(--surface-canvas)] px-3.5 py-3 text-[12px] text-[var(--ink-secondary)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          <span>Unlocks on {formatDisplayDate(day.date)}.</span>
        </div>
      ) : (
        <div className="mt-5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onPlayDaily(formatIsoDate(day.date))}
            className={`w-full ${CTA_PRIMARY}`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {day.state.status === 'InProgress'
              ? 'Resume Daily Challenge'
              : 'Play Daily Challenge'}
          </button>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            Your active Standard Game slot stays paused while you play.
          </p>
        </div>
      )}
    </div>
  );
}
