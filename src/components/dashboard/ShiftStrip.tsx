import React, { useState } from 'react';
import {
  PROVENANCE_LABELS,
  SHIFT_STATE_LABELS,
  clipSegments,
  formatDurationVi,
  secondsByState,
  type ShiftState,
} from '../../engine/shiftTimeline';
import { useVigilClock } from '../../store/ClockContext';
import { useExperience } from '../../store/ExperienceContext';

type RangeId = '5M' | '30M' | 'BREAK';

const RANGES: { id: RangeId; label: string }[] = [
  { id: '5M', label: '5 phút' },
  { id: '30M', label: '30 phút' },
  { id: 'BREAK', label: 'Đến giờ nghỉ' },
];

/** Height carries the level as well as colour, so the strip reads without colour vision. */
const STATE_STYLE: Record<ShiftState, { height: string; className: string }> = {
  RED: { height: '100%', className: 'bg-red-600' },
  YELLOW: { height: '62%', className: 'bg-amber-500' },
  GREEN: { height: '26%', className: 'bg-emerald-500' },
  GRAY: { height: '26%', className: 'vigil-hatch' },
  REST: { height: '26%', className: 'border-2 border-cyan-500' },
};

const LEGEND: ShiftState[] = ['RED', 'YELLOW', 'GREEN', 'GRAY', 'REST'];

function clock(ts: number, withSeconds: boolean): string {
  return new Date(ts).toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  });
}

/** Dải ca trực: what the station recorded over time, drawn only from this session's real states. */
export const ShiftStrip: React.FC = () => {
  const { shiftSegments } = useExperience();
  const { now, sinceConfirmedRecoverySec, nextBreakRemainingSec } = useVigilClock();
  const [range, setRange] = useState<RangeId>('5M');

  const breakAt = now + nextBreakRemainingSec * 1000;
  // A new session fills the strip from its own start instead of showing minutes that never happened.
  const sessionStart = shiftSegments[0]?.startedAt ?? now;
  const from =
    range === 'BREAK'
      ? now - sinceConfirmedRecoverySec * 1000
      : Math.min(
          now - 60_000,
          Math.max(sessionStart, now - (range === '5M' ? 5 : 30) * 60_000),
        );
  const to = range === 'BREAK' ? Math.max(breakAt, from + 60_000) : now;
  const pct = (ts: number) => ((ts - from) / (to - from)) * 100;

  const visible = clipSegments(shiftSegments, from, now);
  const totals = secondsByState(visible);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => from + f * (to - from));

  return (
    <section aria-label="Dải ca trực" className="vigil-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">Dải ca trực</h2>
        <div role="group" aria-label="Khoảng thời gian" className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={range === r.id}
              onClick={() => setRange(r.id)}
              className={`h-9 rounded-lg px-3 text-sm ${
                range === r.id
                  ? 'bg-[var(--vigil-text)] font-semibold text-[var(--vigil-surface)]'
                  : 'text-[var(--vigil-text-muted)] hover:bg-slate-500/15'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-5 h-24 border-b border-[var(--vigil-text-muted)]" aria-hidden="true">
        {visible.map((seg) => (
          <span
            key={`${seg.startedAt}-${seg.state}`}
            title={`${SHIFT_STATE_LABELS[seg.state]} · ${clock(seg.startedAt, true)} đến ${clock(seg.endedAt, true)} · ${PROVENANCE_LABELS[seg.provenance]}`}
            className={`absolute bottom-0 min-w-[2px] rounded-t-[3px] ${STATE_STYLE[seg.state].className}`}
            style={{
              left: `${pct(seg.startedAt)}%`,
              width: `${pct(seg.endedAt) - pct(seg.startedAt)}%`,
              height: STATE_STYLE[seg.state].height,
            }}
          />
        ))}
        {range === 'BREAK' && (
          <span
            className="absolute inset-y-0 w-px bg-[var(--vigil-text)]"
            style={{ left: `${Math.min(100, pct(now))}%` }}
          >
            <span className="absolute left-2 top-0 whitespace-nowrap text-xs font-semibold">Bây giờ</span>
          </span>
        )}
      </div>
      <div className="mt-1.5 flex justify-between font-mono-tabular text-xs text-[var(--vigil-text-muted)]" aria-hidden="true">
        {ticks.map((t, i) => (
          <span key={i} className={i % 2 === 1 ? 'hidden sm:inline' : ''}>
            {clock(t, to - from <= 5 * 60_000)}
          </span>
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {LEGEND.filter((s) => (totals[s] ?? 0) >= 0.5).map((s) => (
          <li key={s} className="inline-flex items-center gap-2">
            <span className={`h-3 w-3 rounded-[3px] ${STATE_STYLE[s].className}`} aria-hidden="true" />
            {SHIFT_STATE_LABELS[s]}
            <span className="font-mono-tabular text-[var(--vigil-text-muted)]">
              {formatDurationVi(totals[s] ?? 0)}
            </span>
          </li>
        ))}
        <li className="text-[var(--vigil-text-muted)] sm:ml-auto">
          Nguồn:{' '}
          {[...new Set(visible.map((s) => PROVENANCE_LABELS[s.provenance]))].join(' + ') ||
            'chưa có dữ liệu'}
          . Chỉ tính từ lúc mở phiên này.
        </li>
      </ul>
    </section>
  );
};
