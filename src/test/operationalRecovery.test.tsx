import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { VigilProvider, useVigil } from '../store/VigilContext';
import { STORAGE_KEYS } from '../engine/storage';
import { loadOperationalSession, parseOperationalSession } from '../engine/operationalSession';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
});

const mount = () => renderHook(() => useVigil(), { wrapper: VigilProvider });

describe('Operational action priority', () => {
  it.each(['Camera bị che', 'Cảnh báo nhầm (được lọc)'])('keeps banner and guidance urgent after RED, mute, ACK, then %s', async (scenario) => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    await user.click(screen.getByRole('button', { name: /Tắt còi báo động/i }));
    await user.click(screen.getByRole('button', { name: 'Đã nhận cảnh báo' }));
    await user.click(screen.getByRole('button', { name: scenario }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();
    const guidance = screen.getByRole('complementary', { name: 'Hướng dẫn xử lý và tiến độ hỗ trợ' });
    expect(within(guidance).getByText(/Ưu tiên yêu cầu bàn giao nhiệm vụ ngay/)).toBeInTheDocument();
  });
});

describe('Operational session reload', () => {
  it('restores pending peer confirmation without inventing acceptance or checklist completion', () => {
    const first = mount();
    act(() => first.result.current.initiateHandover('QA reload', 'QA operator'));
    const original = first.result.current.activeHandover;
    first.unmount();
    const second = mount();
    expect(second.result.current.activeHandover).toEqual(original);
    expect(second.result.current.activePage).toBe('handover');
    expect(second.result.current.operationMode).toBe('STANDBY');
    expect(second.result.current.currentSample).toBeNull();
    expect(second.result.current.alertEvaluation.level).toBe('GRAY');
    expect(second.result.current.cameraStatus).not.toBe('ACTIVE');
    expect(second.result.current.sessionRecoveryNotice).toMatch(/Đã khôi phục/);
    expect(second.result.current.completeHandover().ok).toBe(false);
  });

  it('retains RED identity, ACK, partial checklist, names, role and notes across remount', () => {
    const first = mount();
    act(() => first.result.current.selectDemoScenario('high_risk'));
    act(() => first.result.current.acknowledgeCurrentAlert('QA ACK'));
    act(() => first.result.current.initiateHandover('QA reload', 'QA operator', 'QA station'));
    act(() => first.result.current.peerAcceptHandover('QA peer'));
    act(() => first.result.current.setHandoverRole('SUPERVISOR'));
    act(() => first.result.current.updateHandoverDetails({ currentStatusNote: 'QA unfinished work', checklist: { currentStatusConfirmed: true } }));
    const request = first.result.current.activeHandover;
    const red = first.result.current.activeRedIncident;
    const ack = first.result.current.alertAcknowledgment;
    expect(red).not.toBeNull();
    first.unmount();
    const second = mount();
    expect(second.result.current.activeHandover).toEqual(request);
    expect(second.result.current.activeRedIncident).toEqual(red);
    expect(second.result.current.alertAcknowledgment).toEqual(ack);
    expect(second.result.current.handoverRole).toBe('SUPERVISOR');
    expect(second.result.current.completeHandover().ok).toBe(false);
    expect(second.result.current.enterRestFromHandover().ok).toBe(false);
  });

  it('preserves rest start time, restores the overlay, and still enforces readiness after reload', () => {
    const first = mount();
    act(() => first.result.current.initiateHandover('QA rest'));
    act(() => first.result.current.peerAcceptHandover('QA peer'));
    act(() => first.result.current.updateHandoverDetails({ checklist: {
      currentStatusConfirmed: true, unfinishedTasksConfirmed: true,
      technicalAlertsChecked: true, receiverConfirmed: true,
    } }));
    act(() => { expect(first.result.current.completeHandover().ok).toBe(true); });
    act(() => { expect(first.result.current.enterRestFromHandover().ok).toBe(true); });
    const startedAt = first.result.current.restStartedAt;
    const id = first.result.current.activeHandover?.id;
    first.unmount();
    const second = mount();
    expect(second.result.current.activeHandover?.id).toBe(id);
    expect(second.result.current.activeHandover?.stage).toBe('RESTING');
    expect(second.result.current.restStartedAt).toBe(startedAt);
    expect(second.result.current.isResting).toBe(true);
    expect(second.result.current.restOverlayOpen).toBe(true);
    act(() => second.result.current.enterReadinessCheck());
    second.unmount();
    const third = mount();
    expect(third.result.current.activeHandover?.stage).toBe('READINESS_CHECK');
    expect(third.result.current.activeHandover?.readinessSelfScore).toBeNull();
    for (const score of [null, 1, 2]) expect(third.result.current.completeReadinessAndResume(score, '').ok).toBe(false);
    act(() => { expect(third.result.current.completeReadinessAndResume(4, 'QA recovered').ok).toBe(true); });
    third.unmount();
    const fourth = mount();
    expect(fourth.result.current.activeHandover).toBeNull();
    expect(fourth.result.current.handoverHistory[0].outcome).toBe('RESUMED');
  });

  it('does not resurrect cancelled handovers or explicitly wiped sessions', () => {
    const first = mount();
    act(() => first.result.current.initiateHandover('QA cancel'));
    act(() => { expect(first.result.current.cancelHandover('QA cancelled').ok).toBe(true); });
    first.unmount();
    const second = mount();
    expect(second.result.current.activeHandover).toBeNull();
    act(() => second.result.current.initiateHandover('QA wipe'));
    act(() => second.result.current.wipeAllLocalData());
    second.unmount();
    const third = mount();
    expect(third.result.current.activeHandover).toBeNull();
    expect(third.result.current.activeRedIncident).toBeNull();
  });

  it('keeps a manual handover through Reset DEMO and removes a DEMO-only handover', () => {
    const first = mount();
    act(() => first.result.current.initiateHandover('QA manual'));
    const id = first.result.current.activeHandover?.id;
    act(() => first.result.current.resetDemo());
    first.unmount();
    const second = mount();
    expect(second.result.current.activeHandover?.id).toBe(id);
    act(() => second.result.current.initiateHandover('DEMO test', 'DEMO operator', 'DEMO station', 'DEMO'));
    act(() => second.result.current.resetDemo());
    second.unmount();
    expect(mount().result.current.activeHandover).toBeNull();
  });

  it.each(['{broken', JSON.stringify({ version: 99 })])('preserves invalid original storage and starts without false GREEN: %s', (raw) => {
    localStorage.setItem(STORAGE_KEYS.operationalSession, raw);
    const { result } = mount();
    expect(result.current.activeHandover).toBeNull();
    expect(result.current.operationMode).toBe('STANDBY');
    expect(result.current.alertEvaluation.level).toBe('GRAY');
    expect(result.current.sessionRecoveryNotice).toMatch(/Không đọc được/);
    expect(localStorage.getItem(STORAGE_KEYS.operationalSession)).toBe(raw);
  });

  it('strips unknown/media fields and rejects a forged completed checklist', () => {
    const first = mount();
    act(() => first.result.current.initiateHandover('QA validation'));
    const saved = loadOperationalSession().session!;
    expect(saved).not.toBeNull();
    const stripped = parseOperationalSession({ ...saved, video: 'unwanted', activeHandover: { ...saved.activeHandover, media: 'unwanted' } });
    expect(stripped).not.toHaveProperty('video');
    expect(stripped.activeHandover).not.toHaveProperty('media');
    expect(() => parseOperationalSession({ ...saved, activeHandover: { ...saved.activeHandover, stage: 'HANDOVER_COMPLETED' } })).toThrow();
  });
});
