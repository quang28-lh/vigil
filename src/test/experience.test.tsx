import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { classifyResponse, nextWaitMs, summarizePvt } from '../engine/pvt';
import {
  appendSegment,
  buildStatusDraft,
  clipSegments,
  formatDurationVi,
  secondsByState,
  type ShiftSegment,
} from '../engine/shiftTimeline';
import { STORAGE_KEYS, clearAllVigilLocalData } from '../engine/storage';
import type { AlarmIncident } from '../types/vigil';

beforeEach(() => {
  window.localStorage.clear();
  window.scrollTo = vi.fn();
});

describe('Shift timeline', () => {
  const t0 = 1_000_000;
  const segs: ShiftSegment[] = [
    { state: 'GREEN', provenance: 'DEMO', startedAt: t0 },
    { state: 'RED', provenance: 'DEMO', startedAt: t0 + 60_000 },
    { state: 'GRAY', provenance: 'LIVE_PROTOTYPE', startedAt: t0 + 90_000 },
  ];

  it('adds a segment only on change and never merges DEMO with LIVE', () => {
    expect(appendSegment(segs, 'GRAY', 'LIVE_PROTOTYPE', t0 + 95_000)).toBe(segs);
    expect(appendSegment(segs, 'GRAY', 'DEMO', t0 + 95_000)).toHaveLength(4);
  });

  it('clips to the window and leaves time before the session empty', () => {
    const clipped = clipSegments(segs, t0 - 600_000, t0 + 100_000);
    expect(clipped[0].startedAt).toBe(t0);
    expect(secondsByState(clipped)).toEqual({ GREEN: 60, RED: 30, GRAY: 10 });
    expect(secondsByState(clipSegments(segs, t0 + 70_000, t0 + 80_000))).toEqual({ RED: 10 });
  });

  it('formats durations without rolling into 60 seconds', () => {
    expect(formatDurationVi(59.6)).toBe('1 phút');
    expect(formatDurationVi(3_660)).toBe('1 giờ 1 phút');
  });

  it('drafts a handover note with its sources and an unresolved RED, without claiming safety', () => {
    const red: AlarmIncident = {
      id: 'r1',
      level: 'RED',
      origin: 'DEMO',
      reason: 'x',
      occurredAt: t0 + 60_000,
      acknowledgedAt: t0 + 61_000,
      resolvedAt: null,
      reminderCount: 0,
      lastReminderAt: null,
    };
    const draft = buildStatusDraft(segs, [red], t0 + 100_000);
    expect(draft).toContain('mô phỏng DEMO + camera cục bộ');
    expect(draft).toContain('nguy cơ cao 30 giây');
    expect(draft).toContain('đã nhận cảnh báo, chưa xử lý xong');
    expect(draft).not.toMatch(/an toàn|ổn định/i);
    expect(buildStatusDraft([], [], t0)).toContain('chưa ghi nhận dữ liệu');
  });
});

describe('Reaction self-check scoring', () => {
  it('counts lapses from 500 ms, includes timeouts, and separates false starts', () => {
    const s = summarizePvt([
      { kind: 'VALID', rtMs: 250 },
      { kind: 'VALID', rtMs: 350 },
      { kind: 'VALID', rtMs: 500 },
      { kind: 'VALID', rtMs: 300 },
      { kind: 'TIMEOUT' },
      { kind: 'FALSE_START' },
    ]);
    expect(s).toMatchObject({ medianMs: 325, validCount: 4, lapses: 2, falseStarts: 1 });
  });

  it('keeps an empty run as null (never 0 ms) and treats under 100 ms as a false start', () => {
    expect(summarizePvt([]).medianMs).toBeNull();
    expect(classifyResponse(99).kind).toBe('FALSE_START');
    expect(classifyResponse(100).kind).toBe('VALID');
    expect(nextWaitMs(() => 0)).toBe(1_000);
    expect(nextWaitMs(() => 1)).toBe(4_000);
  });

  it('is removed by "Xóa toàn bộ dữ liệu cục bộ"', () => {
    window.localStorage.setItem(STORAGE_KEYS.pvtResults, '[]');
    clearAllVigilLocalData();
    expect(window.localStorage.getItem(STORAGE_KEYS.pvtResults)).toBeNull();
  });
});

describe('New station features in the app', () => {
  it('Ctrl+K finds a page without Vietnamese marks and opens it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard('{Control>}k{/Control}');
    await user.type(screen.getByRole('combobox', { name: /Tìm trang hoặc lệnh/i }), 'ban giao ca');
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Bàn giao ca trực' })).toBeInTheDocument();
  });

  it('Escape closes the palette without running anything', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.keyboard('{Control>}k{/Control}');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /GREEN · THEO DÕI/i })).toBeInTheDocument();
  });

  it('refuses the reaction check while RED is unresolved', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    await user.keyboard('{Control>}k{/Control}');
    await user.click(screen.getByRole('option', { name: /Kiểm tra phản xạ 60 giây/i }));
    const dialog = screen.getByRole('dialog', { name: /Kiểm tra phản xạ/i });
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/Đang có cảnh báo RED/i);
    expect(within(dialog).queryByRole('button', { name: 'Bắt đầu' })).not.toBeInTheDocument();
  });

  it('handover draft fills the note but never ticks the checklist', async () => {
    const user = userEvent.setup();
    render(<App />);
    // An unresolved RED must appear in the draft, not only incidents already closed
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    await user.click(screen.getByRole('button', { name: /Bàn giao ca trực/i }));
    await user.click(await screen.findByRole('button', { name: /Gửi yêu cầu hỗ trợ bàn giao/i }));
    await user.click(screen.getByRole('button', { name: /Chuyển sang góc nhìn Đồng nghiệp/i }));
    await user.click(screen.getByRole('button', { name: /Xác nhận tiếp nhận bàn giao/i }));
    const before = screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked);
    await user.click(screen.getByRole('button', { name: /Soạn nháp từ nhật ký phiên/i }));
    const note = screen.getByLabelText(/Ghi chú tình trạng vận hành hiện tại/i);
    expect((note as HTMLInputElement).value).toMatch(/mô phỏng DEMO.*Sự kiện RED gần nhất.*chưa xử lý xong/);
    expect(screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked)).toEqual(before);
  });
});
