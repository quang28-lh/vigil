import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PROTOTYPE_THRESHOLDS,
  LiveBiometricTracker,
  assessDetectionQuality,
  computeBaselineFromSamples,
  computeEyeAspectRatio,
  type Point2D,
} from '../engine/cvMetrics';
import type { BiometricSample } from '../types/vigil';

describe('cvMetrics', () => {
  it('computes higher EAR for open eye and low EAR for closed eye', () => {
    const openEye: Point2D[] = [
      { x: 0.0, y: 0.5 },
      { x: 0.3, y: 0.32 },
      { x: 0.7, y: 0.32 },
      { x: 1.0, y: 0.5 },
      { x: 0.7, y: 0.68 },
      { x: 0.3, y: 0.68 },
    ];
    const closedEye: Point2D[] = [
      { x: 0.0, y: 0.5 },
      { x: 0.3, y: 0.47 },
      { x: 0.7, y: 0.47 },
      { x: 1.0, y: 0.5 },
      { x: 0.7, y: 0.53 },
      { x: 0.3, y: 0.53 },
    ];

    const earOpen = computeEyeAspectRatio(openEye);
    const earClosed = computeEyeAspectRatio(closedEye);

    expect(earOpen).toBeGreaterThan(0.32);
    expect(earClosed).toBeLessThan(0.1);
  });

  it('flags low light, occluded lens, missing face, and extreme yaw as non-GOOD quality', () => {
    expect(
      assessDetectionQuality({
        faceDetected: false,
        brightness: 10,
        trackingConfidence: 0.1,
        headPose: { pitch: 0, yaw: 0, roll: 0 },
        thresholds: DEFAULT_PROTOTYPE_THRESHOLDS,
      }).status,
    ).toBe('OCCLUDED');

    expect(
      assessDetectionQuality({
        faceDetected: true,
        brightness: 28,
        trackingConfidence: 0.85,
        headPose: { pitch: 0, yaw: 0, roll: 0 },
        thresholds: DEFAULT_PROTOTYPE_THRESHOLDS,
      }).status,
    ).toBe('LOW_LIGHT');

    expect(
      assessDetectionQuality({
        faceDetected: true,
        brightness: 130,
        trackingConfidence: 0.9,
        headPose: { pitch: 0, yaw: 42, roll: 0 },
        thresholds: DEFAULT_PROTOTYPE_THRESHOLDS,
      }).status,
    ).toBe('OFF_ANGLE');

    expect(
      assessDetectionQuality({
        faceDetected: true,
        brightness: 130,
        trackingConfidence: 0.9,
        headPose: { pitch: -2, yaw: 5, roll: 1 },
        thresholds: DEFAULT_PROTOTYPE_THRESHOLDS,
      }).status,
    ).toBe('GOOD');
  });

  it('tracks continuous eye closure duration and PERCLOS accurately', () => {
    const tracker = new LiveBiometricTracker();
    tracker.update({ now: 0, ear: 0.32, baseline: null, thresholds: DEFAULT_PROTOTYPE_THRESHOLDS });
    tracker.update({ now: 1000, ear: 0.15, baseline: null, thresholds: DEFAULT_PROTOTYPE_THRESHOLDS });
    const res = tracker.update({
      now: 3500,
      ear: 0.14,
      baseline: null,
      thresholds: DEFAULT_PROTOTYPE_THRESHOLDS,
    });

    expect(res.eyeClosureDurationSec).toBeCloseTo(2.5, 1);
    expect(res.perclos).toBeGreaterThan(60);
  });

  it('computes personal alert baseline from valid GOOD quality samples', () => {
    const samples: BiometricSample[] = Array.from({ length: 8 }, (_, idx) => ({
      timestamp: 1000 + idx * 200,
      ear: 0.33,
      mar: 0.19,
      eyeClosureDurationSec: 0,
      blinkRatePerMin: 16,
      perclos: 3,
      headPose: { pitch: -2, yaw: 0, roll: 0 },
      brightness: 145,
      trackingConfidence: 0.95,
      faceDetected: true,
      qualityStatus: 'GOOD',
      provenance: 'LIVE_PROTOTYPE',
    }));

    const baseline = computeBaselineFromSamples(samples);
    expect(baseline).not.toBeNull();
    expect(baseline?.alertEar).toBeCloseTo(0.33, 2);
    expect(baseline?.neutralPitch).toBe(-2);
    expect(baseline?.sampleCount).toBe(8);
  });
});
