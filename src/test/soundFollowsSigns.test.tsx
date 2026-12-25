import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { VigilProvider, useVigil } from '../store/VigilContext';
import { alarmAudioManager } from '../engine/alarmAudioManager';

const param = () => ({
  value: 1,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  cancelScheduledValues: vi.fn(),
});
const node = () => ({ connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), gain: param() });

class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  destination = {};
  addEventListener = vi.fn();
  resume = vi.fn(async () => undefined);
  decodeAudioData = vi.fn(async () => ({}));
  createGain = node;
  createBufferSource = node;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
});
afterEach(() => {
  alarmAudioManager.disableAudio();
  vi.unstubAllGlobals();
});

const mount = () => renderHook(() => useVigil(), { wrapper: VigilProvider });
const sound = () => alarmAudioManager.getSnapshot().activeSound;

describe('Alarm sounds only while signs are present', () => {
  it('goes quiet when the signs go, keeps RED open, and rings again when they return', async () => {
    const { result } = mount();
    await act(async () => void (await result.current.enableAlarmAudio()));

    act(() => result.current.selectDemoScenario('high_risk'));
    expect(result.current.alertEvaluation.level).toBe('RED');
    expect(sound()).toBe('RED');
    const id = result.current.activeRedIncident?.id;

    act(() => result.current.selectDemoScenario('false_alarm'));
    expect(result.current.alertEvaluation.level).toBe('GREEN');
    expect(sound()).toBeNull();
    expect(result.current.activeRedIncident).toMatchObject({ id, acknowledgedAt: null, resolvedAt: null });

    act(() => result.current.selectDemoScenario('high_risk'));
    expect(sound()).toBe('RED');

    // An ACK covers this episode only
    act(() => result.current.acknowledgeCurrentAlert());
    expect(sound()).not.toBe('RED');
    act(() => result.current.selectDemoScenario('false_alarm'));
    act(() => result.current.selectDemoScenario('high_risk'));
    expect(sound()).toBe('RED');
    expect(result.current.activeRedIncident).toMatchObject({ id, acknowledgedAt: null });
  });

  it('is silent for lost camera data and for a RED restored after reload', async () => {
    const first = mount();
    await act(async () => void (await first.result.current.enableAlarmAudio()));
    act(() => first.result.current.selectDemoScenario('high_risk'));
    act(() => first.result.current.selectDemoScenario('camera_occluded'));
    expect(first.result.current.alertEvaluation.level).toBe('GRAY');
    expect(sound()).toBeNull();
    first.unmount();

    const second = mount();
    await act(async () => void (await second.result.current.enableAlarmAudio()));
    expect(second.result.current.activeRedIncident).not.toBeNull();
    expect(sound()).toBeNull();
  });
});
