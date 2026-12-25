/**
 * Bài tự kiểm tra phản xạ, phỏng theo Psychomotor Vigilance Task (Dinges & Powell, 1985).
 * Bản rút gọn 60 giây để học tập: không phải PVT chuẩn, không có ngưỡng "đạt / không đạt".
 */
export const PVT_DURATION_MS = 60_000;
/** Foreperiod range used by the brief PVT (Basner, Mollicone & Dinges, 2011). */
export const PVT_MIN_WAIT_MS = 1_000;
export const PVT_MAX_WAIT_MS = 4_000;
/** Responses under 100 ms are anticipations; 500 ms and above count as lapses. */
export const PVT_FALSE_START_MS = 100;
export const PVT_LAPSE_MS = 500;
/** With no response after this long, the trial ends and counts as a lapse. */
export const PVT_TIMEOUT_MS = 3_000;
export const PVT_MAX_SAVED = 20;

export type PvtTrial =
  | { kind: 'VALID'; rtMs: number }
  | { kind: 'FALSE_START' }
  | { kind: 'TIMEOUT' };

export interface PvtSummary {
  /** Null when there was no valid response — UI shows "Chưa đo", never 0. */
  medianMs: number | null;
  fastestMs: number | null;
  slowestMs: number | null;
  validCount: number;
  lapses: number;
  falseStarts: number;
}

export interface PvtResult extends PvtSummary {
  id: string;
  takenAt: number;
  trials: PvtTrial[];
}

export function classifyResponse(rtMs: number): PvtTrial {
  return rtMs < PVT_FALSE_START_MS ? { kind: 'FALSE_START' } : { kind: 'VALID', rtMs };
}

export function nextWaitMs(random: () => number = Math.random): number {
  return PVT_MIN_WAIT_MS + random() * (PVT_MAX_WAIT_MS - PVT_MIN_WAIT_MS);
}

export function summarizePvt(trials: PvtTrial[]): PvtSummary {
  const rts = trials
    .flatMap((t) => (t.kind === 'VALID' ? [t.rtMs] : []))
    .sort((a, b) => a - b);
  const mid = Math.floor(rts.length / 2);
  const median =
    rts.length === 0 ? null : rts.length % 2 === 1 ? rts[mid] : (rts[mid - 1] + rts[mid]) / 2;
  return {
    medianMs: median === null ? null : Math.round(median),
    fastestMs: rts.length ? Math.round(rts[0]) : null,
    slowestMs: rts.length ? Math.round(rts[rts.length - 1]) : null,
    validCount: rts.length,
    lapses:
      rts.filter((rt) => rt >= PVT_LAPSE_MS).length +
      trials.filter((t) => t.kind === 'TIMEOUT').length,
    falseStarts: trials.filter((t) => t.kind === 'FALSE_START').length,
  };
}
