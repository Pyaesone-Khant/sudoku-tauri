import { Flame, Trophy } from 'lucide-react';

interface StreakLedgerStripProps {
  winStreakCurrent: number;
  winStreakBest: number;
  dailyStreakCurrent: number;
  dailyStreakBest: number;
}

/**
 * Top two-column Win Streak and Daily Streak strip inside the Stats Performance Ledger.
 */
export function StreakLedgerStrip({
  winStreakCurrent,
  winStreakBest,
  dailyStreakCurrent,
  dailyStreakBest,
}: StreakLedgerStripProps) {
  return (
    <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border-b border-[var(--border-hairline)]">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cta-tonal-bg)] text-[var(--cta-tonal-ink)]">
            <Trophy className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[12px] font-medium text-[var(--ink-primary)]">Win Streak</div>
            <div className="text-[11px] text-[var(--ink-secondary)]">Standard Games</div>
          </div>
        </div>
        <div className="text-right">
          <div className="tabular-nums text-[22px] font-bold leading-none text-[var(--ink-primary)]">
            {winStreakCurrent}
          </div>
          <div className="tabular-nums mt-1 text-[11px] text-[var(--ink-secondary)]">
            Best {winStreakBest}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--hint-pill-bg)] text-[var(--hint-pill-ink)]">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[12px] font-medium text-[var(--ink-primary)]">Daily Streak</div>
            <div className="text-[11px] text-[var(--ink-secondary)]">Daily Challenges</div>
          </div>
        </div>
        <div className="text-right">
          <div className="tabular-nums text-[22px] font-bold leading-none text-[var(--ink-primary)]">
            {dailyStreakCurrent}
          </div>
          <div className="tabular-nums mt-1 text-[11px] text-[var(--ink-secondary)]">
            Best {dailyStreakBest}
          </div>
        </div>
      </div>
    </div>
  );
}
