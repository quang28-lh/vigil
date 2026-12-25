import type {
  BaselineProfile,
  BiometricSample,
  DetectionQualityStatus,
  HeadPose,
  PrototypeThresholds,
} from '../types/vigil';

export interface Point2D {
  x: number;
  y: number;
  z?: number;
}

// Standard MediaPipe Face Mesh landmark indices
export const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144] as const;
export const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380] as const;
// Inner mouth vertical (13, 14) + outer corners (78, 308) + upper/lower auxiliary (82, 87, 312, 317)
export const MOUTH_INDICES = {
  leftCorner: 78,
  rightCorner: 308,
  upperInner: 13,
  lowerInner: 14,
  upperLeft: 82,
  lowerLeft: 87,
  upperRight: 312,
  lowerRight: 317,
} as const;

export const POSE_INDICES = {
  noseTip: 1,
  chin: 152,
  leftEyeOuter: 33,
  rightEyeOuter: 263,
  forehead: 10,
} as const;

export const DEFAULT_PROTOTYPE_THRESHOLDS: PrototypeThresholds = {
  earClosureRatioOfBaseline: 0.72,
  earAbsoluteFallback: 0.21,
  marYawnThreshold: 0.58,
  yellowClosureSec: 1.2,
  redClosureSec: 2.5,
  yellowPerclosPct: 18,
  redPerclosPct: 32,
  headNodPitchDeg: -15,
  lowLightBrightness: 38,
  minTrackingConfidence: 0.55,
  smoothingAlpha: 0.35,
  yellowDwellMs: 1800,
  redDwellMs: 1600,
  yellowCooldownMs: 20000,
};

/** Lowest EAR limit in use: at or below this the eyelids are clearly closed, whatever the eye shape. */
export const CLEARLY_CLOSED_EAR = 0.15;

/**
 * EAR limit below which the eyes count as closed.
 * A real person who has not been calibrated may have a naturally low EAR with open eyes
 * (0.19 is common), so the generic fallback would read as "eyes shut" and raise a false RED.
 * Until there is a personal baseline, only a clearly closed eye counts for LIVE samples.
 */
export function resolveEarLimit(
  baseline: BaselineProfile | null,
  thresholds: PrototypeThresholds,
  provenance?: BiometricSample['provenance'],
): number {
  if (baseline) {
    return Math.max(CLEARLY_CLOSED_EAR, baseline.alertEar * thresholds.earClosureRatioOfBaseline);
  }
  return provenance === 'LIVE_PROTOTYPE'
    ? Math.min(CLEARLY_CLOSED_EAR, thresholds.earAbsoluteFallback)
    : thresholds.earAbsoluteFallback;
}

export function euclideanDistance(a: Point2D, b: Point2D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Eye Aspect Ratio (EAR) from 6 eye contour landmarks [p1, p2, p3, p4, p5, p6]
 * EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)
 */
export function computeEyeAspectRatio(eyePoints: readonly Point2D[]): number {
  if (eyePoints.length < 6) return 0;
  const [p1, p2, p3, p4, p5, p6] = eyePoints;
  const verticalA = euclideanDistance(p2, p6);
  const verticalB = euclideanDistance(p3, p5);
  const horizontal = euclideanDistance(p1, p4);
  if (horizontal <= 1e-6) return 0;
  return (verticalA + verticalB) / (2 * horizontal);
}

export function computeAverageEAR(landmarks: readonly Point2D[]): number {
  if (landmarks.length < 390) return 0;
  const left = LEFT_EYE_INDICES.map((i) => landmarks[i]);
  const right = RIGHT_EYE_INDICES.map((i) => landmarks[i]);
  return (computeEyeAspectRatio(left) + computeEyeAspectRatio(right)) / 2;
}

/**
 * Mouth Aspect Ratio (MAR) for yawn estimation
 */
export function computeMouthAspectRatio(landmarks: readonly Point2D[]): number {
  if (landmarks.length < 320) return 0;
  const left = landmarks[MOUTH_INDICES.leftCorner];
  const right = landmarks[MOUTH_INDICES.rightCorner];
  const vCenter = euclideanDistance(
    landmarks[MOUTH_INDICES.upperInner],
    landmarks[MOUTH_INDICES.lowerInner],
  );
  const vLeft = euclideanDistance(
    landmarks[MOUTH_INDICES.upperLeft],
    landmarks[MOUTH_INDICES.lowerLeft],
  );
  const vRight = euclideanDistance(
    landmarks[MOUTH_INDICES.upperRight],
    landmarks[MOUTH_INDICES.lowerRight],
  );
  const width = euclideanDistance(left, right);
  if (width <= 1e-6) return 0;
  return (vCenter + vLeft + vRight) / (3 * width);
}

/**
 * Lightweight 2D/2.5D head pose heuristic from canonical face landmarks
 * Pitch < 0 indicates chin dropping / nodding forward
 */
export function estimateHeadPose(landmarks: readonly Point2D[]): HeadPose {
  if (landmarks.length < 270) {
    return { pitch: 0, yaw: 0, roll: 0 };
  }
  const nose = landmarks[POSE_INDICES.noseTip];
  const chin = landmarks[POSE_INDICES.chin];
  const forehead = landmarks[POSE_INDICES.forehead];
  const leftEye = landmarks[POSE_INDICES.leftEyeOuter];
  const rightEye = landmarks[POSE_INDICES.rightEyeOuter];

  const eyeMidX = (leftEye.x + rightEye.x) / 2;
  const eyeMidY = (leftEye.y + rightEye.y) / 2;
  const interOcular = Math.max(euclideanDistance(leftEye, rightEye), 1e-4);

  // Roll from eye line angle
  const roll = (Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) / Math.PI;

  // Yaw from nose horizontal offset relative to eye midpoint
  const yawNormalized = (nose.x - eyeMidX) / (interOcular * 0.5);
  const yaw = Math.max(-55, Math.min(55, yawNormalized * 42));

  // Pitch from vertical ratio of nose between forehead and chin
  const faceHeight = Math.max(chin.y - forehead.y, 1e-4);
  const noseRatio = (nose.y - eyeMidY) / faceHeight;
  // Neutral noseRatio is roughly ~0.24; higher means looking down (negative pitch)
  const pitch = Math.max(-45, Math.min(45, (0.24 - noseRatio) * 145));

  return {
    pitch: Number(pitch.toFixed(1)),
    yaw: Number(yaw.toFixed(1)),
    roll: Number(roll.toFixed(1)),
  };
}

export function computeFaceBoundingBox(landmarks: readonly Point2D[]): {
  x: number;
  y: number;
  width: number;
  height: number;
} | null {
  if (landmarks.length === 0) return null;
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const pt of landmarks) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  const padX = (maxX - minX) * 0.08;
  const padY = (maxY - minY) * 0.1;
  return {
    x: Math.max(0, minX - padX),
    y: Math.max(0, minY - padY),
    width: Math.min(1, maxX + padX) - Math.max(0, minX - padX),
    height: Math.min(1, maxY + padY) - Math.max(0, minY - padY),
  };
}

/**
 * Evaluate frame/detection data quality. If unreliable, return non-GOOD status so
 * alert engine enters GRAY ("Không đủ dữ liệu") instead of issuing false safety.
 */
export function assessDetectionQuality(params: {
  faceDetected: boolean;
  brightness: number;
  trackingConfidence: number;
  headPose: HeadPose;
  thresholds: PrototypeThresholds;
}): { status: DetectionQualityStatus; reason?: string } {
  const { faceDetected, brightness, trackingConfidence, headPose, thresholds } = params;

  if (brightness < thresholds.lowLightBrightness) {
    return {
      status: brightness < 15 ? 'OCCLUDED' : 'LOW_LIGHT',
      reason:
        brightness < 15
          ? 'Ống kính có thể đang bị che hoặc khung hình quá tối.'
          : 'Ánh sáng môi trường không đủ để nhận diện khuôn mặt ổn định.',
    };
  }

  if (!faceDetected) {
    return {
      status: 'NO_FACE',
      reason: 'Không phát hiện khuôn mặt trong vùng quan sát của camera.',
    };
  }

  if (trackingConfidence < thresholds.minTrackingConfidence) {
    return {
      status: 'OCCLUDED',
      reason: 'Độ tin cậy nhận diện điểm đặc trưng thấp (có thể bị khuất, đeo kính phản quang hoặc rung lắc).',
    };
  }

  if (Math.abs(headPose.yaw) > 36) {
    return {
      status: 'OFF_ANGLE',
      reason: 'Góc quay đầu quá lớn khỏi camera nên không thể đánh giá chính xác vùng mắt.',
    };
  }

  return { status: 'GOOD' };
}

/** Blink rate means nothing over a few seconds: one normal blink would already look abnormal. */
const MIN_BLINK_OBSERVATION_MS = 30_000;
/** Until a real camera has seen this much, PERCLOS counts the unseen part as open eyes. */
const MIN_PERCLOS_WINDOW_MS = 20_000;
/** After a longer gap without usable frames, an eye closure is timed from scratch. */
const MAX_FRAME_GAP_MS = 3_000;

/**
 * Sliding-window tracker for live CV blink rate, eye closure duration, and PERCLOS
 */
export class LiveBiometricTracker {
  private earHistory: { t: number; closed: boolean }[] = [];
  private blinkTimestamps: number[] = [];
  private eyeClosedSince: number | null = null;
  private wasClosed = false;

  reset(): void {
    this.earHistory = [];
    this.blinkTimestamps = [];
    this.eyeClosedSince = null;
    this.wasClosed = false;
  }

  update(params: {
    now: number;
    ear: number;
    baseline: BaselineProfile | null;
    thresholds: PrototypeThresholds;
    provenance?: BiometricSample['provenance'];
  }): {
    eyeClosureDurationSec: number;
    blinkRatePerMin: number;
    perclos: number;
  } {
    const { now, ear, baseline, thresholds, provenance } = params;
    const earLimit = resolveEarLimit(baseline, thresholds, provenance);

    const isClosed = ear > 0 && ear < earLimit;

    const lastSeen = this.earHistory[this.earHistory.length - 1]?.t;
    if (lastSeen !== undefined && now - lastSeen > MAX_FRAME_GAP_MS) {
      this.eyeClosedSince = null;
      this.wasClosed = false;
    }

    if (isClosed) {
      if (this.eyeClosedSince === null) {
        this.eyeClosedSince = now;
      }
    } else {
      if (this.wasClosed && this.eyeClosedSince !== null) {
        const closedMs = now - this.eyeClosedSince;
        if (closedMs >= 70 && closedMs <= 650) {
          this.blinkTimestamps.push(now);
        }
      }
      this.eyeClosedSince = null;
    }
    this.wasClosed = isClosed;

    const windowMs = 60_000;
    this.earHistory.push({ t: now, closed: isClosed });
    while (this.earHistory.length > 0 && now - this.earHistory[0].t > windowMs) {
      this.earHistory.shift();
    }
    while (this.blinkTimestamps.length > 0 && now - this.blinkTimestamps[0] > windowMs) {
      this.blinkTimestamps.shift();
    }

    const observedMs = now - this.earHistory[0].t;
    const closedFrames = this.earHistory.filter((item) => item.closed).length;
    const perclos =
      (closedFrames / this.earHistory.length) *
      100 *
      (provenance === 'LIVE_PROTOTYPE' ? Math.min(1, observedMs / MIN_PERCLOS_WINDOW_MS) : 1);

    // 0 means "not measured yet"
    const blinkRatePerMin =
      observedMs >= MIN_BLINK_OBSERVATION_MS
        ? (this.blinkTimestamps.length / observedMs) * 60_000
        : 0;

    const eyeClosureDurationSec =
      this.eyeClosedSince !== null ? (now - this.eyeClosedSince) / 1000 : 0;

    return {
      eyeClosureDurationSec: Number(eyeClosureDurationSec.toFixed(2)),
      blinkRatePerMin: Number(blinkRatePerMin.toFixed(1)),
      perclos: Number(perclos.toFixed(1)),
    };
  }
}

export function computeBaselineFromSamples(samples: readonly BiometricSample[]): BaselineProfile | null {
  const valid = samples.filter(
    (s) =>
      s.qualityStatus === 'GOOD' &&
      s.ear > 0.16 &&
      (s.provenance === 'DEMO' || s.provenance === 'LIVE_PROTOTYPE'),
  );
  if (valid.length < 5) return null;

  const provenance = valid[0].provenance as 'DEMO' | 'LIVE_PROTOTYPE';
  // Never mix DEMO and LIVE samples inside the same baseline profile
  const homogeneous = valid.filter((s) => s.provenance === provenance);
  if (homogeneous.length < 5) return null;

  const avgEar = homogeneous.reduce((sum, s) => sum + s.ear, 0) / homogeneous.length;
  const avgMar = homogeneous.reduce((sum, s) => sum + s.mar, 0) / homogeneous.length;
  const avgPitch = homogeneous.reduce((sum, s) => sum + s.headPose.pitch, 0) / homogeneous.length;
  const avgYaw = homogeneous.reduce((sum, s) => sum + s.headPose.yaw, 0) / homogeneous.length;
  const avgBlink =
    homogeneous.reduce((sum, s) => sum + s.blinkRatePerMin, 0) / homogeneous.length;

  return {
    calibratedAt: Date.now(),
    alertEar: Number(avgEar.toFixed(3)),
    alertMar: Number(avgMar.toFixed(3)),
    neutralPitch: Number(avgPitch.toFixed(1)),
    neutralYaw: Number(avgYaw.toFixed(1)),
    baselineBlinkRate: Number(Math.max(10, avgBlink || 15).toFixed(1)),
    sampleCount: homogeneous.length,
    provenance,
  };
}

export interface ThresholdValidationResult {
  valid: boolean;
  thresholds: PrototypeThresholds;
  errors: string[];
}

/**
 * Validates prototype threshold edits to enforce YELLOW < RED ordering and finite bounds.
 */
export function validatePrototypeThresholds(
  current: PrototypeThresholds,
  patch: Partial<PrototypeThresholds>,
): ThresholdValidationResult {
  const merged: PrototypeThresholds = { ...current, ...patch };
  const errors: string[] = [];

  const finiteFields: (keyof PrototypeThresholds)[] = [
    'earClosureRatioOfBaseline',
    'earAbsoluteFallback',
    'marYawnThreshold',
    'yellowClosureSec',
    'redClosureSec',
    'yellowPerclosPct',
    'redPerclosPct',
    'headNodPitchDeg',
    'lowLightBrightness',
    'minTrackingConfidence',
    'smoothingAlpha',
    'yellowDwellMs',
    'redDwellMs',
    'yellowCooldownMs',
  ];

  for (const key of finiteFields) {
    if (!Number.isFinite(merged[key])) {
      errors.push(`Giá trị cấu hình "${key}" không hợp lệ.`);
    }
  }

  if (merged.yellowClosureSec < 0.4 || merged.yellowClosureSec > 4.0) {
    errors.push('Ngưỡng nhắm mắt YELLOW phải nằm trong khoảng 0.4s – 4.0s.');
  }
  if (merged.redClosureSec < 0.8 || merged.redClosureSec > 6.0) {
    errors.push('Ngưỡng nhắm mắt RED phải nằm trong khoảng 0.8s – 6.0s.');
  }
  if (merged.yellowClosureSec >= merged.redClosureSec) {
    errors.push(
      `Thứ tự ngưỡng không hợp lệ: Thời gian nhắm mắt YELLOW (${merged.yellowClosureSec}s) phải nhỏ hơn RED (${merged.redClosureSec}s).`,
    );
  }

  if (merged.yellowPerclosPct < 5 || merged.yellowPerclosPct > 70) {
    errors.push('Ngưỡng PERCLOS YELLOW phải nằm trong khoảng 5% – 70%.');
  }
  if (merged.redPerclosPct < 10 || merged.redPerclosPct > 90) {
    errors.push('Ngưỡng PERCLOS RED phải nằm trong khoảng 10% – 90%.');
  }
  if (merged.yellowPerclosPct >= merged.redPerclosPct) {
    errors.push(
      `Thứ tự ngưỡng không hợp lệ: PERCLOS YELLOW (${merged.yellowPerclosPct}%) phải nhỏ hơn RED (${merged.redPerclosPct}%).`,
    );
  }

  if (merged.smoothingAlpha < 0.1 || merged.smoothingAlpha > 1.0) {
    errors.push('Hệ số làm mượt EMA (α) phải nằm trong khoảng 0.10 – 1.00.');
  }
  if (merged.yellowCooldownMs < 5000 || merged.yellowCooldownMs > 120000) {
    errors.push('Thời gian chống lặp YELLOW Cooldown phải nằm trong khoảng 5s – 120s.');
  }

  return {
    valid: errors.length === 0,
    thresholds: errors.length === 0 ? merged : current,
    errors,
  };
}
