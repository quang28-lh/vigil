import type {
  AlertEvaluation,
  AlertLevel,
  BaselineProfile,
  BiometricSample,
  PrototypeThresholds,
} from '../types/vigil';
import { DEFAULT_PROTOTYPE_THRESHOLDS, resolveEarLimit } from './cvMetrics';

/**
 * VIGIL Smart Alert State Machine (4 states: GREEN, YELLOW, RED, GRAY)
 *
 * Human Factors & Safety invariants:
 * 1. NEVER infer fatigue/drowsiness from a single isolated cue or transient spike.
 * 2. When sensor quality is insufficient -> strictly GRAY ("Không đủ dữ liệu"), NEVER false GREEN.
 * 3. EMA smoothing + temporal dwell persistence reduce false alarms & alarm fatigue.
 * 4. Anti-alarm-fatigue cooldown only throttles repetitive YELLOW notifications —
 *    it MUST NEVER suppress, hide, or delay escalation to RED (high risk).
 * 5. GREEN never claims "guaranteed safe" — only "no clear risk signs currently detected".
 */
export class FatigueAlertStateMachine {
  private currentLevel: AlertLevel = 'GRAY';
  private smoothedEar = 0.31;
  private smoothedPerclos = 4;
  private smoothedMar = 0.22;
  private hasInitializedSmoothing = false;

  private pendingLevel: AlertLevel | null = null;
  private pendingSince: number | null = null;

  private lastYellowNotificationAt = 0;
  private lastRedNotificationAt = 0;
  private suppressedYellowCount = 0;
  private wasLookingAway = false;

  private thresholds: PrototypeThresholds;

  constructor(thresholds: PrototypeThresholds = DEFAULT_PROTOTYPE_THRESHOLDS) {
    this.thresholds = { ...thresholds };
  }

  updateThresholds(thresholds: PrototypeThresholds): void {
    this.thresholds = { ...thresholds };
  }

  reset(initialLevel: AlertLevel = 'GRAY'): void {
    this.currentLevel = initialLevel;
    this.smoothedEar = 0.31;
    this.smoothedPerclos = 4;
    this.smoothedMar = 0.22;
    this.hasInitializedSmoothing = false;
    this.pendingLevel = null;
    this.pendingSince = null;
    this.lastYellowNotificationAt = 0;
    this.lastRedNotificationAt = 0;
    this.suppressedYellowCount = 0;
    this.wasLookingAway = false;
  }

  getLevel(): AlertLevel {
    return this.currentLevel;
  }

  /**
   * Fatigue first; only when that shows nothing (GREEN) or cannot be judged (GRAY)
   * does a head turned away for too long become a YELLOW about attention.
   * It is a directly timed fact, not an inference of drowsiness, and it never becomes RED.
   */
  evaluate(
    sample: BiometricSample | null,
    baseline: BaselineProfile | null,
    options?: { bypassDwellForScenario?: boolean; lookAwayLimitSec?: number },
  ): AlertEvaluation {
    const fatigue = this.evaluateFatigue(sample, baseline, options);
    const limit = options?.lookAwayLimitSec ?? 0;
    const awaySec = sample?.lookAwaySec ?? 0;
    const lookingAway =
      limit > 0 && awaySec >= limit && (fatigue.level === 'GREEN' || fatigue.level === 'GRAY');
    const entered = lookingAway && !this.wasLookingAway;
    this.wasLookingAway = lookingAway;
    if (!lookingAway) return fatigue;

    return {
      ...fatigue,
      level: 'YELLOW',
      cause: 'LOOK_AWAY',
      title: 'MẤT TẬP TRUNG',
      summary: 'Mặt quay khỏi vị trí trực quá lâu. Đây không phải dấu hiệu buồn ngủ.',
      reasons: [`Quay mặt đi quá ${limit} giây.`],
      recommendedAction: 'Nhìn lại vị trí trực. Nếu cần rời đi, hãy nhờ đồng nghiệp trông thay.',
      activeIndicatorsCount: 1,
      shouldEmitNotification: entered,
    };
  }

  /**
   * Evaluate a biometric sample through smoothing, multi-indicator reasoning,
   * temporal persistence, and safe anti-fatigue cooldown.
   */
  private evaluateFatigue(
    sample: BiometricSample | null,
    baseline: BaselineProfile | null,
    options?: { bypassDwellForScenario?: boolean },
  ): AlertEvaluation {
    const now = sample?.timestamp ?? Date.now();
    const provenance = sample?.provenance ?? 'DEMO';

    // 1. Data quality gate -> GRAY immediately if missing or unreliable
    if (!sample || sample.qualityStatus !== 'GOOD' || !sample.faceDetected) {
      this.currentLevel = 'GRAY';
      this.pendingLevel = null;
      this.pendingSince = null;
      const reason =
        sample?.qualityReason ??
        'Camera đang tắt hoặc chưa có tín hiệu hình ảnh đủ tin cậy để đánh giá.';

      return {
        level: 'GRAY',
        title: 'KHÔNG ĐỦ DỮ LIỆU',
        summary:
          'Hệ thống không thể đánh giá mức độ tỉnh táo do chất lượng dữ liệu chưa đạt yêu cầu.',
        reasons: [reason],
        recommendedAction:
          'Kiểm tra ánh sáng/camera nếu muốn theo dõi trực tiếp. Không dựa vào trạng thái này để suy luận an toàn; vẫn duy trì lịch nghỉ và yêu cầu hỗ trợ khi mệt.',
        activeIndicatorsCount: 0,
        smoothedEar: Number(this.smoothedEar.toFixed(3)),
        smoothedPerclos: Number(this.smoothedPerclos.toFixed(1)),
        smoothedMar: Number(this.smoothedMar.toFixed(3)),
        suppressedYellowCount: this.suppressedYellowCount,
        isCooldownActive: false,
        shouldEmitNotification: false,
        dataQualityReason: reason,
        provenance,
        evaluatedAt: now,
      };
    }

    // 2. Exponential Moving Average (EMA) smoothing
    const alpha = options?.bypassDwellForScenario
      ? 1
      : Math.max(0.1, Math.min(1, this.thresholds.smoothingAlpha));

    if (!this.hasInitializedSmoothing || options?.bypassDwellForScenario) {
      this.smoothedEar = sample.ear;
      this.smoothedPerclos = sample.perclos;
      this.smoothedMar = sample.mar;
      this.hasInitializedSmoothing = true;
    } else {
      this.smoothedEar = alpha * sample.ear + (1 - alpha) * this.smoothedEar;
      this.smoothedPerclos = alpha * sample.perclos + (1 - alpha) * this.smoothedPerclos;
      this.smoothedMar = alpha * sample.mar + (1 - alpha) * this.smoothedMar;
    }

    // 3. Multi-indicator evaluation (relative to personal baseline when available)
    const earThreshold = resolveEarLimit(baseline, this.thresholds, sample.provenance);
    const pitchBaseline = baseline?.neutralPitch ?? 0;
    const relativePitchDrop = sample.headPose.pitch - pitchBaseline;

    const yellowReasons: string[] = [];
    const redReasons: string[] = [];

    const lowEar = this.smoothedEar < earThreshold;
    const yellowEyeClosure = sample.eyeClosureDurationSec >= this.thresholds.yellowClosureSec;
    const redEyeClosure = sample.eyeClosureDurationSec >= this.thresholds.redClosureSec;
    const yellowPerclos = this.smoothedPerclos >= this.thresholds.yellowPerclosPct;
    const redPerclos = this.smoothedPerclos >= this.thresholds.redPerclosPct;
    const yawning = this.smoothedMar >= this.thresholds.marYawnThreshold;
    // A low or high camera shifts pitch for everyone, so a real person's nod needs their own neutral pose
    const isLive = sample.provenance === 'LIVE_PROTOTYPE';
    const headNodding =
      (!isLive || baseline !== null) && relativePitchDrop <= this.thresholds.headNodPitchDeg;
    const abnormalBlink =
      sample.blinkRatePerMin > 0 &&
      // People blink less when they concentrate on a screen: rare blinks are no fatigue cue on camera
      (sample.blinkRatePerMin >= 26 || (!isLive && sample.blinkRatePerMin <= 7));

    if (redEyeClosure) {
      redReasons.push(
        `Thời gian nhắm mắt kéo dài (${sample.eyeClosureDurationSec.toFixed(1)}s ≥ ngưỡng bản mẫu ${this.thresholds.redClosureSec}s).`,
      );
    } else if (yellowEyeClosure || lowEar) {
      yellowReasons.push(
        `Độ mở mắt (EAR) giảm xuống ${this.smoothedEar.toFixed(2)} hoặc nhắm mắt chậm (${sample.eyeClosureDurationSec.toFixed(1)}s).`,
      );
    }

    if (redPerclos) {
      redReasons.push(
        `Chỉ báo PERCLOS tăng cao (${this.smoothedPerclos.toFixed(0)}% ≥ ngưỡng bản mẫu ${this.thresholds.redPerclosPct}%).`,
      );
    } else if (yellowPerclos) {
      yellowReasons.push(
        `Chỉ báo PERCLOS có xu hướng tăng (${this.smoothedPerclos.toFixed(0)}% ≥ ${this.thresholds.yellowPerclosPct}%).`,
      );
    }

    if (headNodding) {
      const msg = `Tư thế đầu có xu hướng cúi/gật (Pitch ${sample.headPose.pitch.toFixed(0)}° so với đường cơ sở).`;
      yellowReasons.push(msg);
      if (redEyeClosure || redPerclos || yellowEyeClosure) {
        redReasons.push(msg);
      }
    }

    if (yawning) {
      yellowReasons.push(
        `Khẩu độ miệng tăng (MAR ${this.smoothedMar.toFixed(2)} — dấu hiệu ngáp).`,
      );
    }

    if (abnormalBlink) {
      yellowReasons.push(
        `Tần suất chớp mắt thay đổi bất thường (${sample.blinkRatePerMin.toFixed(0)} lần/phút).`,
      );
    }

    const activeIndicatorCount = new Set([...yellowReasons, ...redReasons]).size;

    // 4. Multi-indicator candidate state rule:
    // - RED requires EITHER >=2 strong indicators converging (e.g. prolonged closure + PERCLOS/head nod)
    //   OR prolonged eye closure combined with low EAR + another corroborating sign.
    //   Never a single noisy cue!
    // - YELLOW requires >=2 corroborating indicators (never a single isolated cue like one yawn or one blink).
    let candidateLevel: AlertLevel = 'GREEN';

    const hasConvergentRed =
      redReasons.length >= 2 ||
      (redEyeClosure && (yellowPerclos || headNodding || yawning || lowEar)) ||
      (redPerclos && (yellowEyeClosure || headNodding || lowEar));

    const hasConvergentYellow =
      yellowReasons.length >= 2 ||
      (redReasons.length === 1 && yellowReasons.length >= 1);

    if (hasConvergentRed) {
      candidateLevel = 'RED';
    } else if (hasConvergentYellow) {
      candidateLevel = 'YELLOW';
    } else {
      candidateLevel = 'GREEN';
    }

    // 5. Temporal confirmation (dwell time) to eliminate transient spikes / false alarms
    const prevLevel = this.currentLevel;

    if (options?.bypassDwellForScenario) {
      this.currentLevel = candidateLevel;
      this.pendingLevel = null;
      this.pendingSince = null;
    } else if (candidateLevel === this.currentLevel) {
      this.pendingLevel = null;
      this.pendingSince = null;
    } else {
      if (this.pendingLevel !== candidateLevel) {
        this.pendingLevel = candidateLevel;
        this.pendingSince = now;
      }

      const requiredDwell =
        candidateLevel === 'RED'
          ? this.thresholds.redDwellMs
          : candidateLevel === 'YELLOW'
            ? this.thresholds.yellowDwellMs
            : 1200; // smooth de-escalation back to GREEN

      // When recovering from GRAY into active tracking, adopt GREEN immediately
      if (this.currentLevel === 'GRAY' && candidateLevel === 'GREEN') {
        this.currentLevel = 'GREEN';
        this.pendingLevel = null;
        this.pendingSince = null;
      } else if (this.pendingSince !== null && now - this.pendingSince >= requiredDwell) {
        this.currentLevel = candidateLevel;
        this.pendingLevel = null;
        this.pendingSince = null;
      }
    }

    // 6. Anti-alarm-fatigue notification gate:
    // Cooldown ONLY applies to repeated YELLOW prompts; RED ALWAYS notifies immediately.
    let shouldEmitNotification = false;
    let isCooldownActive = false;

    if (this.currentLevel === 'RED') {
      // CRITICAL SAFETY INVARIANT: Never suppress RED due to YELLOW cooldown
      const enteredRed = prevLevel !== 'RED';
      if (enteredRed || now - this.lastRedNotificationAt >= 5_000) {
        shouldEmitNotification = true;
        this.lastRedNotificationAt = now;
      }
    } else if (this.currentLevel === 'YELLOW') {
      const withinCooldown =
        this.lastYellowNotificationAt > 0 &&
        now - this.lastYellowNotificationAt < this.thresholds.yellowCooldownMs;

      if (prevLevel !== 'YELLOW') {
        if (withinCooldown) {
          this.suppressedYellowCount += 1;
          isCooldownActive = true;
          shouldEmitNotification = false;
        } else {
          shouldEmitNotification = true;
          this.lastYellowNotificationAt = now;
        }
      } else {
        isCooldownActive = withinCooldown;
      }
    }

    // 7. Build human-factors compliant response payload
    if (this.currentLevel === 'RED') {
      return {
        level: 'RED',
        title: 'NGUY CƠ CAO',
        summary:
          'Phát hiện nhiều chỉ báo suy giảm tỉnh táo hội tụ kéo dài. Không nên tiếp tục trực đơn độc hoặc dùng kích thích mạnh để ép tỉnh táo.',
        reasons: redReasons.length > 0 ? redReasons : yellowReasons,
        recommendedAction:
          'Nhấn YÊU CẦU BÀN GIAO ngay để đồng nghiệp tiếp nhận vị trí, sau đó chuyển sang nghỉ ngơi phục hồi.',
        activeIndicatorsCount: activeIndicatorCount,
        smoothedEar: Number(this.smoothedEar.toFixed(3)),
        smoothedPerclos: Number(this.smoothedPerclos.toFixed(1)),
        smoothedMar: Number(this.smoothedMar.toFixed(3)),
        suppressedYellowCount: this.suppressedYellowCount,
        isCooldownActive: false, // RED is never throttled by anti-fatigue cooldown
        shouldEmitNotification,
        provenance,
        evaluatedAt: now,
      };
    }

    if (this.currentLevel === 'YELLOW') {
      return {
        level: 'YELLOW',
        title: 'NGUY CƠ TĂNG',
        summary:
          'Xuất hiện các chỉ báo mệt mỏi cần lưu ý. Cảnh báo nhẹ nhằm giúp bạn nhận biết sớm mà không gây giật mình.',
        reasons: yellowReasons.length > 0 ? yellowReasons : ['Nhiều chỉ báo tiệm cận ngưỡng thử nghiệm của bản mẫu.'],
        recommendedAction:
          'Chuẩn bị sắp xếp nghỉ ngắn theo quy trình hoặc nhấn YÊU CẦU HỖ TRỢ nếu cảm thấy giảm tập trung.',
        activeIndicatorsCount: activeIndicatorCount,
        smoothedEar: Number(this.smoothedEar.toFixed(3)),
        smoothedPerclos: Number(this.smoothedPerclos.toFixed(1)),
        smoothedMar: Number(this.smoothedMar.toFixed(3)),
        suppressedYellowCount: this.suppressedYellowCount,
        isCooldownActive,
        shouldEmitNotification,
        provenance,
        evaluatedAt: now,
      };
    }

    // GREEN – Theo dõi (Explicitly never guarantees safety)
    const greenReasons =
      activeIndicatorCount === 1
        ? [
            'Có 1 tín hiệu đơn lẻ biến động ngắn — hệ thống không kết luận buồn ngủ từ một chỉ báo đơn lẻ để tránh báo nhầm.',
          ]
        : [
            'Các chỉ báo mắt, khẩu độ miệng và tư thế đầu hiện ổn định quanh đường cơ sở tham chiếu.',
          ];

    return {
      level: 'GREEN',
      title: 'THEO DÕI',
      summary:
        'Chưa phát hiện dấu hiệu nguy cơ rõ ràng. Hệ thống tiếp tục theo dõi thụ động — không khẳng định trạng thái an toàn tuyệt đối.',
      reasons: greenReasons,
      recommendedAction:
        'Duy trì nhịp làm việc bình thường, tuân thủ lịch nghỉ dự kiến và chủ động tự báo mệt mỏi nếu cảm thấy suy giảm tỉnh táo.',
      activeIndicatorsCount: activeIndicatorCount,
      smoothedEar: Number(this.smoothedEar.toFixed(3)),
      smoothedPerclos: Number(this.smoothedPerclos.toFixed(1)),
      smoothedMar: Number(this.smoothedMar.toFixed(3)),
      suppressedYellowCount: this.suppressedYellowCount,
      isCooldownActive: false,
      shouldEmitNotification: false,
      provenance,
      evaluatedAt: now,
    };
  }
}
