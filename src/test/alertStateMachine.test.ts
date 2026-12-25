import { describe, expect, it } from 'vitest';
import { FatigueAlertStateMachine } from '../engine/alertStateMachine';
import { DEFAULT_PROTOTYPE_THRESHOLDS } from '../engine/cvMetrics';
import type { BiometricSample } from '../types/vigil';

function makeSample(overrides: Partial<BiometricSample> = {}): BiometricSample {
  return {
    timestamp: 10_000,
    ear: 0.32,
    mar: 0.2,
    eyeClosureDurationSec: 0.15,
    blinkRatePerMin: 15,
    perclos: 5,
    headPose: { pitch: -1, yaw: 0, roll: 0 },
    brightness: 140,
    trackingConfidence: 0.92,
    faceDetected: true,
    qualityStatus: 'GOOD',
    provenance: 'DEMO',
    ...overrides,
  };
}

describe('FatigueAlertStateMachine', () => {
  it('returns GRAY (Không đủ dữ liệu) when sample is missing or occluded — never false GREEN', () => {
    const sm = new FatigueAlertStateMachine(DEFAULT_PROTOTYPE_THRESHOLDS);

    const nullEval = sm.evaluate(null, null);
    expect(nullEval.level).toBe('GRAY');
    expect(nullEval.title).toContain('KHÔNG ĐỦ DỮ LIỆU');

    const occEval = sm.evaluate(
      makeSample({
        faceDetected: false,
        brightness: 8,
        qualityStatus: 'OCCLUDED',
        qualityReason: 'Camera bị che',
      }),
      null,
    );
    expect(occEval.level).toBe('GRAY');
    expect(occEval.reasons[0]).toContain('Camera bị che');
  });

  it('keeps GREEN when only ONE isolated cue occurs (never concludes fatigue from single cue)', () => {
    const sm = new FatigueAlertStateMachine({
      ...DEFAULT_PROTOTYPE_THRESHOLDS,
      yellowDwellMs: 500,
    });

    // Establish GREEN baseline first
    sm.evaluate(makeSample({ timestamp: 1000 }), null);

    // Single yawn cue only while eyes, PERCLOS, and head pose are alert
    const yawn1 = sm.evaluate(makeSample({ timestamp: 2000, mar: 0.68 }), null);
    const yawn2 = sm.evaluate(makeSample({ timestamp: 3500, mar: 0.72 }), null);
    const yawn3 = sm.evaluate(makeSample({ timestamp: 5000, mar: 0.72 }), null);

    expect(yawn1.level).toBe('GREEN');
    expect(yawn2.level).toBe('GREEN');
    expect(yawn3.level).toBe('GREEN');
    expect(yawn3.summary).toContain('không khẳng định');
  });

  it('transitions to YELLOW only after multi-indicator convergence persists past dwell time', () => {
    const sm = new FatigueAlertStateMachine({
      ...DEFAULT_PROTOTYPE_THRESHOLDS,
      smoothingAlpha: 1,
      yellowDwellMs: 1500,
    });

    sm.evaluate(makeSample({ timestamp: 1000 }), null);

    const multiCue = {
      ear: 0.19,
      eyeClosureDurationSec: 1.5,
      perclos: 22,
      mar: 0.62,
    };

    // Before dwell completes -> still GREEN
    const t1 = sm.evaluate(makeSample({ ...multiCue, timestamp: 2000 }), null);
    expect(t1.level).toBe('GREEN');

    const t2 = sm.evaluate(makeSample({ ...multiCue, timestamp: 3000 }), null);
    expect(t2.level).toBe('GREEN');

    // Past 1500ms dwell -> confirmed YELLOW
    const t3 = sm.evaluate(makeSample({ ...multiCue, timestamp: 3600 }), null);
    expect(t3.level).toBe('YELLOW');
    expect(t3.shouldEmitNotification).toBe(true);
    expect(t3.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it('anti-alarm-fatigue cooldown throttles repeated YELLOW but NEVER hides or delays RED', () => {
    const sm = new FatigueAlertStateMachine({
      ...DEFAULT_PROTOTYPE_THRESHOLDS,
      smoothingAlpha: 1,
      yellowDwellMs: 500,
      redDwellMs: 500,
      yellowCooldownMs: 30_000,
    });

    const yellowCue = { ear: 0.19, eyeClosureDurationSec: 1.4, perclos: 21 };
    const redCue = {
      ear: 0.14,
      eyeClosureDurationSec: 3.2,
      perclos: 40,
      headPose: { pitch: -22, yaw: 0, roll: 0 },
    };

    // 1. Trigger first YELLOW notification at t=2000
    sm.evaluate(makeSample({ timestamp: 1000 }), null);
    sm.evaluate(makeSample({ ...yellowCue, timestamp: 1400 }), null);
    const firstYellow = sm.evaluate(makeSample({ ...yellowCue, timestamp: 2000 }), null);
    expect(firstYellow.level).toBe('YELLOW');
    expect(firstYellow.shouldEmitNotification).toBe(true);

    // 2. Return to GREEN briefly
    sm.evaluate(makeSample({ timestamp: 4000 }), null);
    sm.evaluate(makeSample({ timestamp: 5500 }), null);
    expect(sm.getLevel()).toBe('GREEN');

    // 3. Re-enter YELLOW within 30s cooldown -> level updates to YELLOW but repeat notification is suppressed
    sm.evaluate(makeSample({ ...yellowCue, timestamp: 7000 }), null);
    const secondYellow = sm.evaluate(makeSample({ ...yellowCue, timestamp: 7600 }), null);
    expect(secondYellow.level).toBe('YELLOW');
    expect(secondYellow.shouldEmitNotification).toBe(false);
    expect(secondYellow.suppressedYellowCount).toBe(1);
    expect(secondYellow.isCooldownActive).toBe(true);

    // 4. Immediately escalate to RED while YELLOW cooldown is STILL active -> MUST notify RED!
    sm.evaluate(makeSample({ ...redCue, timestamp: 8000 }), null);
    const criticalRed = sm.evaluate(makeSample({ ...redCue, timestamp: 8600 }), null);
    expect(criticalRed.level).toBe('RED');
    expect(criticalRed.shouldEmitNotification).toBe(true);
    expect(criticalRed.isCooldownActive).toBe(false);
  });
});
