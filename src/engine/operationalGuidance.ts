import type { AlarmIncident, AlertEvaluation, SelfReportedFatigue } from '../types/vigil';

/** Action priority belongs to the unresolved incident, not just the latest camera sample. */
export function getOperationalGuidance(
  evaluation: AlertEvaluation,
  red: AlarmIncident | null,
  fatigue: SelfReportedFatigue | null,
) {
  const highFatigue = fatigue?.severity === 'HIGH' && !fatigue.resolvedAt;
  const unresolvedRed = red !== null && red.resolvedAt === null;
  if (highFatigue || unresolvedRed || evaluation.level === 'RED') {
    return {
      level: 'RED' as const,
      recommendedAction: highFatigue
        ? 'Người trực đã tự báo rất buồn ngủ. Ưu tiên yêu cầu bàn giao nhiệm vụ ngay và nghỉ ngơi phục hồi; chỉ báo camera GREEN/GRAY không hủy yêu cầu hỗ trợ này.'
        : 'Nguy cơ ngủ gật cao. Ưu tiên yêu cầu bàn giao nhiệm vụ ngay và chuyển sang nghỉ ngơi phục hồi (không dùng còi để ép làm tiếp).',
    };
  }
  return { level: evaluation.level, recommendedAction: evaluation.recommendedAction };
}
