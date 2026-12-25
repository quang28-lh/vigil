import type { AlarmIncident, AlertLevel, DataProvenance } from '../types/vigil';

/** What the station strip shows at a point in time. REST = người trực đang nghỉ (đã bàn giao). */
export type ShiftState = AlertLevel | 'REST';

export interface ShiftSegment {
  state: ShiftState;
  provenance: DataProvenance;
  startedAt: number;
}

export interface ClippedSegment extends ShiftSegment {
  endedAt: number;
}

const MAX_SEGMENTS = 400;

export const SHIFT_STATE_LABELS: Record<ShiftState, string> = {
  GREEN: 'Theo dõi',
  YELLOW: 'Nguy cơ tăng',
  RED: 'Nguy cơ cao',
  GRAY: 'Không đủ dữ liệu',
  REST: 'Đang nghỉ',
};

export const PROVENANCE_LABELS: Record<DataProvenance, string> = {
  DEMO: 'mô phỏng DEMO',
  LIVE_PROTOTYPE: 'camera cục bộ',
  USER_INPUT: 'người trực tự báo',
};

/** Adds a segment only when state or source changes; DEMO and LIVE are never merged together. */
export function appendSegment(
  segments: ShiftSegment[],
  state: ShiftState,
  provenance: DataProvenance,
  at: number,
): ShiftSegment[] {
  const last = segments[segments.length - 1];
  if (last && last.state === state && last.provenance === provenance) return segments;
  return [...segments.slice(-(MAX_SEGMENTS - 1)), { state, provenance, startedAt: at }];
}

/** Segments visible in [from, to]. Time before the first segment stays empty (never back-filled). */
export function clipSegments(segments: ShiftSegment[], from: number, to: number): ClippedSegment[] {
  return segments
    .map((seg, i) => ({
      ...seg,
      startedAt: Math.max(seg.startedAt, from),
      endedAt: Math.min(segments[i + 1]?.startedAt ?? to, to),
    }))
    .filter((seg) => seg.endedAt > seg.startedAt);
}

export function secondsByState(clipped: ClippedSegment[]): Partial<Record<ShiftState, number>> {
  const totals: Partial<Record<ShiftState, number>> = {};
  for (const seg of clipped) {
    totals[seg.state] = (totals[seg.state] ?? 0) + (seg.endedAt - seg.startedAt) / 1000;
  }
  return totals;
}

export function formatDurationVi(totalSec: number): string {
  const sec = Math.round(totalSec);
  if (sec < 60) return `${sec} giây`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
  const s = sec % 60;
  return s > 0 ? `${m} phút ${s} giây` : `${m} phút`;
}

function clock(ts: number): string {
  return new Date(ts).toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Drafts the "current status" handover note from what this session actually recorded.
 * It is text for a person to check: it never ticks the checklist and never says the station is safe.
 */
export function buildStatusDraft(
  segments: ShiftSegment[],
  incidents: AlarmIncident[],
  now: number,
): string {
  if (segments.length === 0) {
    return 'Phiên này chưa ghi nhận dữ liệu giám sát. Người giao tự mô tả tình trạng.';
  }
  const from = segments[0].startedAt;
  const clipped = clipSegments(segments, from, now);
  const totals = secondsByState(clipped);
  const order: ShiftState[] = ['RED', 'YELLOW', 'GRAY', 'GREEN', 'REST'];
  const parts = order
    .filter((s) => (totals[s] ?? 0) >= 1)
    .map((s) => `${SHIFT_STATE_LABELS[s].toLowerCase()} ${formatDurationVi(totals[s] ?? 0)}`);
  const sources = [...new Set(clipped.map((s) => PROVENANCE_LABELS[s.provenance]))].join(' + ');

  const reds = incidents.filter((i) => i.level === 'RED');
  const lastRed = reds.reduce<AlarmIncident | null>(
    (latest, i) => (!latest || i.occurredAt > latest.occurredAt ? i : latest),
    null,
  );
  const redText = lastRed
    ? ` Sự kiện RED gần nhất lúc ${clock(lastRed.occurredAt)}: ${
        lastRed.acknowledgedAt ? 'đã nhận cảnh báo' : 'chưa nhận cảnh báo'
      }, ${lastRed.resolvedAt ? 'đã xử lý' : 'chưa xử lý xong'}.`
    : '';

  return `Từ ${clock(from)} đến ${clock(now)} (nguồn: ${sources}): ${
    parts.length > 0 ? parts.join(', ') : 'chưa đủ 1 giây dữ liệu'
  }.${redText}`;
}
