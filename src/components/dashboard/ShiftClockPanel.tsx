import React from 'react';
import { useVigil } from '../../store/VigilContext';
import { useVigilClock } from '../../store/ClockContext';

function formatHMS(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Countdown to the next break plus the two separate shift clocks (work vs. confirmed recovery). */
export const ShiftClockPanel: React.FC = () => {
  const { continuousWorkSec, sinceConfirmedRecoverySec, nextBreakRemainingSec } = useVigilClock();
  const { restSchedule, setActivePage, isResting } = useVigil();
  const totalSec = restSchedule.workIntervalMin * 60;
  const usedPct = Math.min(100, (sinceConfirmedRecoverySec / totalSec) * 100);
  const due = nextBreakRemainingSec === 0;

  return (
    <section aria-label="Đồng hồ ca trực" className="vigil-card flex flex-col justify-between gap-5 p-5">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm text-[var(--vigil-text-muted)]">Thời gian đến lịch nghỉ</h2>
          <button
            type="button"
            onClick={() => setActivePage('rest')}
            className="text-sm font-semibold text-cyan-700 underline-offset-4 hover:underline dark:text-cyan-300"
          >
            Điều chỉnh
          </button>
        </div>
        <div className="vigil-display mt-1 text-6xl font-semibold leading-none tabular-nums">
          {formatHMS(nextBreakRemainingSec)}
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-500/25">
          <div
            className={`h-full ${due ? 'bg-amber-500' : 'bg-cyan-600 dark:bg-cyan-400'}`}
            style={{ width: `${usedPct}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-[var(--vigil-text-muted)]">
          {isResting
            ? 'Đang trong thời gian nghỉ.'
            : due
              ? 'Đã đến giờ nghỉ. Hãy bàn giao vị trí trước khi rời đi.'
              : `Trực ${restSchedule.workIntervalMin} phút, nghỉ ${restSchedule.suggestedBreakMin} phút.`}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-[var(--vigil-text-muted)]">Hoạt động liên tục</dt>
          <dd className="font-mono-tabular text-xl font-semibold">{formatHMS(continuousWorkSec)}</dd>
        </div>
        <div>
          <dt className="text-[var(--vigil-text-muted)]">Từ lần nghỉ phục hồi</dt>
          <dd className="font-mono-tabular text-xl font-semibold">
            {formatHMS(sinceConfirmedRecoverySec)}
          </dd>
        </div>
      </dl>
    </section>
  );
};
