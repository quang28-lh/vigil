import { describe, expect, it } from 'vitest';
import { FatigueAlertStateMachine } from '../engine/alertStateMachine';
import { LookAwayTracker } from '../engine/lookAwayTracker';
import type { BiometricSample } from '../types/vigil';

/** Feeds one yaw per 100 ms (null = no usable face) and returns the seconds after each step */
const run = (t: LookAwayTracker, yaw: number | null, from: number, sec: number, neutral = 0) => {
  let away = 0;
  for (let ms = 0; ms <= sec * 1000; ms += 100) away = t.update(from + ms, yaw, neutral);
  return away;
};

const sample = (over: Partial<BiometricSample>): BiometricSample => ({
  timestamp: 1000,
  ear: 0.3,
  mar: 0.2,
  eyeClosureDurationSec: 0,
  blinkRatePerMin: 0,
  perclos: 0,
  headPose: { pitch: 0, yaw: 0, roll: 0 },
  brightness: 120,
  trackingConfidence: 0.9,
  faceDetected: true,
  qualityStatus: 'OFF_ANGLE',
  provenance: 'LIVE_PROTOTYPE',
  ...over,
});

describe('Turning away', () => {
  it('times a turned head, also once the face is out of sight, and stops on return', () => {
    const t = new LookAwayTracker();
    expect(run(t, 45, 0, 2)).toBeCloseTo(2);
    expect(run(t, null, 2100, 4)).toBeGreaterThan(5);
    expect(run(t, 5, 6200, 0)).toBe(0);
  });

  it('never starts from an empty chair and gives up 10 s after the face was last seen', () => {
    expect(run(new LookAwayTracker(), null, 0, 30)).toBe(0);
    const t = new LookAwayTracker();
    run(t, 45, 0, 2);
    expect(run(t, null, 2100, 12)).toBe(0);
  });

  it('measures from the calibrated straight-ahead direction', () => {
    expect(run(new LookAwayTracker(), 30, 0, 8, 25)).toBe(0);
    expect(run(new LookAwayTracker(), -15, 0, 8, 25)).toBeCloseTo(8);
  });

  it('is a YELLOW about attention, logged once, and never RED', () => {
    const m = new FatigueAlertStateMachine();
    const opts = { lookAwayLimitSec: 5 };
    expect(m.evaluate(sample({ lookAwaySec: 4.9 }), null, opts).level).toBe('GRAY');
    const first = m.evaluate(sample({ lookAwaySec: 5 }), null, opts);
    expect(first).toMatchObject({ level: 'YELLOW', cause: 'LOOK_AWAY', shouldEmitNotification: true });
    expect(m.evaluate(sample({ lookAwaySec: 600 }), null, opts)).toMatchObject({
      level: 'YELLOW',
      shouldEmitNotification: false,
    });
    const back = m.evaluate(sample({ lookAwaySec: 0, qualityStatus: 'GOOD' }), null, opts);
    expect(back.level).toBe('GREEN');
    expect(back.cause).toBeUndefined();
  });

  it('can be switched off', () => {
    const m = new FatigueAlertStateMachine();
    expect(m.evaluate(sample({ lookAwaySec: 60 }), null, { lookAwayLimitSec: 0 }).level).toBe('GRAY');
  });
});
