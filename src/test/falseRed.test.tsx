import { describe, expect, it } from 'vitest';
import { FatigueAlertStateMachine } from '../engine/alertStateMachine';
import {
  DEFAULT_PROTOTYPE_THRESHOLDS as T,
  LiveBiometricTracker,
  computeBaselineFromSamples,
  resolveEarLimit,
} from '../engine/cvMetrics';
import type { AlertLevel, BaselineProfile, BiometricSample } from '../types/vigil';

/** Runs the same tracker + state machine pair as the live camera loop, at 10 fps. */
function runLive(earAt: (sec: number) => number, seconds: number, baseline: BaselineProfile | null) {
  const tracker = new LiveBiometricTracker();
  const machine = new FatigueAlertStateMachine(T);
  const levels = new Set<AlertLevel>();
  for (let i = 0; i <= seconds * 10; i += 1) {
    const now = 1_000_000 + i * 100;
    const ear = earAt(i / 10);
    const tracked = tracker.update({ now, ear, baseline, thresholds: T, provenance: 'LIVE_PROTOTYPE' });
    levels.add(machine.evaluate(sample(ear, now, tracked), baseline).level);
  }
  return levels;
}

function sample(ear: number, timestamp: number, over: Partial<BiometricSample> = {}): BiometricSample {
  return {
    timestamp,
    ear,
    mar: 0.32,
    eyeClosureDurationSec: 0,
    blinkRatePerMin: 0,
    perclos: 0,
    headPose: { pitch: 0, yaw: 0, roll: 0 },
    brightness: 59,
    trackingConfidence: 0.9,
    faceDetected: true,
    qualityStatus: 'GOOD',
    provenance: 'LIVE_PROTOTYPE',
    ...over,
  };
}

const narrow = computeBaselineFromSamples(Array.from({ length: 25 }, (_, i) => sample(0.194, i)));
const awake = (sec: number) => (sec % 4 >= 3.8 ? 0.08 : 0.194); // open eyes with normal blinks

describe('No false RED for awake people with a naturally low EAR', () => {
  it('stays out of RED before and after calibration', () => {
    expect(narrow?.alertEar).toBeCloseTo(0.194, 3);
    expect(runLive(awake, 90, null)).not.toContain('RED');
    expect(runLive(awake, 90, narrow)).not.toContain('RED');
  });

  it('never leaves GREEN while the eyes are simply open', () => {
    expect([...runLive(() => 0.194, 60, null)]).toEqual(['GREEN']);
  });

  it('does not read camera height, rare blinks or one yawn as fatigue', () => {
    const tracker = new LiveBiometricTracker();
    const machine = new FatigueAlertStateMachine(T);
    const levels = new Set<AlertLevel>();
    for (let i = 0; i <= 900; i += 1) {
      const now = 1_000_000 + i * 100;
      const ear = i % 120 >= 118 ? 0.08 : 0.194; // 5 blinks a minute
      const tracked = tracker.update({ now, ear, baseline: null, thresholds: T, provenance: 'LIVE_PROTOTYPE' });
      const mar = i > 300 && i < 350 ? 0.8 : 0.2;
      const headPose = { pitch: -20, yaw: 0, roll: 0 };
      levels.add(machine.evaluate(sample(ear, now, { ...tracked, mar, headPose }), null).level);
    }
    expect([...levels]).toEqual(['GREEN']);
  });

  it('does not count time without a face as closed eyes', () => {
    const tracker = new LiveBiometricTracker();
    const p = { ear: 0.08, baseline: null, thresholds: T, provenance: 'LIVE_PROTOTYPE' } as const;
    tracker.update({ ...p, now: 0 });
    expect(tracker.update({ ...p, now: 30_000 }).eyeClosureDurationSec).toBe(0);
  });

  it('still raises RED when the eyes really stay shut', () => {
    const sleeping = (sec: number) => (sec < 10 ? 0.194 : 0.08);
    expect(runLive(sleeping, 20, null)).toContain('RED');
    expect(runLive(sleeping, 20, narrow)).toContain('RED');
  });

  it('keeps the generic limit for DEMO', () => {
    expect(resolveEarLimit(null, T, 'DEMO')).toBe(T.earAbsoluteFallback);
    expect(resolveEarLimit(null, T, 'LIVE_PROTOTYPE')).toBe(0.15);
  });
});
