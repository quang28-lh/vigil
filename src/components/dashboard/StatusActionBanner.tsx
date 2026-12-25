import React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Coffee,
  HandHelping,
  OctagonAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import { ALERT_META } from '../common/StatusBadge';
import { AudioStatusBadge } from '../common/AudioStatusBadge';
import { getOperationalGuidance } from '../../engine/operationalGuidance';

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Full-width top Status & Primary Action Banner.
 * - Combines Icon + Color + Vietnamese Status Text.
 * - Strictly distinguishes: Risk Alert vs Camera Data Loss (GRAY) vs Audio Runtime Status vs ACK vs Mute.
 * - Unresolved RED persists even when camera drops to GRAY (GRAY updates camera quality only, NEVER clears RED!).
 * - Muting NEVER clears RED, NEVER marks ACK, and NEVER closes handover.
 * - Persistent high self-reported fatigue ALWAYS elevates action priority even when CV is GREEN or GRAY.
 */
export const StatusActionBanner: React.FC = () => {
  const {
    alertEvaluation,
    activeRedIncident,
    activeYellowIncident,
    acknowledgeCurrentAlert,
    resolveActiveRedIncident,
    audioState,
    enableAlarmAudio,
    currentSample,
    settings,
    selfReportedFatigue,
    activeHandover,
    initiateHandover,
    setActivePage,
    requestLiveCamera,
    switchToDemoMode,
  } = useVigil();

  const isSelfHighFatigue = selfReportedFatigue?.severity === 'HIGH';
  const hasUnresolvedRed = Boolean(activeRedIncident && activeRedIncident.resolvedAt === null);
  const cameraLostDuringRed = hasUnresolvedRed && alertEvaluation.level === 'GRAY';

  const guidance = getOperationalGuidance(alertEvaluation, activeRedIncident, selfReportedFatigue);
  const effectiveLevel = guidance.level;
  const meta = ALERT_META[effectiveLevel];
  const Icon = isSelfHighFatigue ? OctagonAlert : meta.icon;

  // Sample-level provenance (NEVER blindly inferred from screen mode)
  const provenance = currentSample?.provenance ?? alertEvaluation.provenance;
  const provenanceNote =
    provenance === 'DEMO'
      ? 'Nguồn mẫu: Mô phỏng (DEMO)'
      : provenance === 'LIVE_PROTOTYPE'
        ? 'Nguồn mẫu: Camera cục bộ'
        : 'Nguồn mẫu: Người dùng nhập';

  const activeIncident = activeRedIncident ?? activeYellowIncident;
  const isAcked = Boolean(activeIncident?.acknowledgedAt);
  const isAudioMuted = audioState.muted;

  // Limit to 2–3 concise main reasons
  const displayReasons: string[] = [];
  if (isSelfHighFatigue) {
    displayReasons.push(
      `Người trực đã tự báo rất buồn ngủ${selfReportedFatigue.note ? ` (${selfReportedFatigue.note})` : ''} — trạng thái hành động bền vững dù cảm biến CV hiện là ${alertEvaluation.level}.`,
    );
  }
  if (cameraLostDuringRed && activeRedIncident) {
    displayReasons.push(
      `Sự kiện RED (phát sinh lúc ${formatClock(activeRedIncident.occurredAt)}) chưa được xử lý. Tín hiệu camera hiện mất (GRAY – Chưa đo) chỉ cập nhật chất lượng camera, KHÔNG xóa RED hay ghi nhận hồi phục.`,
    );
  }
  alertEvaluation.reasons.slice(0, displayReasons.length > 0 ? 2 : 3).forEach((r) => {
    if (!displayReasons.includes(r)) displayReasons.push(r);
  });

  const headline = isSelfHighFatigue
    ? 'ƯU TIÊN HỖ TRỢ · NGƯỜI TRỰC TỰ BÁO RẤT BUỒN NGỦ'
    : hasUnresolvedRed && alertEvaluation.level !== 'RED'
      ? 'RED · NGUY CƠ CAO (CHƯA XỬ LÝ)'
      : `${alertEvaluation.level} · ${alertEvaluation.title}`;

  const subline = effectiveLevel === 'RED'
      ? guidance.recommendedAction
      : effectiveLevel === 'YELLOW'
        ? 'Xuất hiện các chỉ báo mệt mỏi cần lưu ý. Chuẩn bị sắp xếp nghỉ sớm hoặc yêu cầu đồng nghiệp sẵn sàng hỗ trợ.'
        : effectiveLevel === 'GREEN'
          ? 'Chưa phát hiện dấu hiệu nguy cơ rõ ràng — không khẳng định trạng thái an toàn tuyệt đối. Tiếp tục theo dõi và tuân thủ lịch nghỉ.'
          : 'Không đủ dữ liệu tin cậy để đánh giá mức tỉnh táo. Không coi đây là trạng thái an toàn và không tự chuyển về GREEN khi dừng âm.';

  const headlineColor =
    effectiveLevel === 'GREEN'
      ? 'text-[var(--vigil-text)]'
      : effectiveLevel === 'YELLOW'
        ? 'text-amber-900 dark:text-amber-300'
        : effectiveLevel === 'RED'
          ? 'text-red-800 dark:text-red-300'
          : 'text-slate-700 dark:text-slate-200';

  const renderPrimaryAction = () => {
    if (activeHandover) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {(hasUnresolvedRed || alertEvaluation.level === 'YELLOW') && !isAcked && (
            <button
              type="button"
              onClick={() => acknowledgeCurrentAlert()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-cyan-500/45 bg-[var(--vigil-surface)] px-3 text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:bg-cyan-500/10 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Đã nhận cảnh báo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActivePage('handover')}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 whitespace-nowrap"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tiếp tục quy trình bàn giao</span>
          </button>
        </div>
      );
    }

    if (effectiveLevel === 'RED') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {hasUnresolvedRed && !isAcked && (
            <button
              type="button"
              onClick={() => acknowledgeCurrentAlert()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-red-500/45 bg-[var(--vigil-surface)] px-3 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/10 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Đã nhận cảnh báo</span>
            </button>
          )}
          {hasUnresolvedRed && alertEvaluation.level === 'GREEN' && (
            <button
              type="button"
              onClick={() =>
                resolveActiveRedIncident('Người trực xác nhận đã xử lý sự kiện RED khi chỉ báo về GREEN')
              }
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Đánh dấu đã xử lý</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              initiateHandover(
                isSelfHighFatigue
                  ? `Người trực tự báo rất buồn ngủ: ${selfReportedFatigue?.note || 'Cần thay ca khẩn cấp'}`
                  : `Cảnh báo RED: ${activeRedIncident?.reason ?? alertEvaluation.reasons[0] ?? 'Nguy cơ ngủ gật cao'}`,
                undefined,
                undefined,
                'USER_INPUT',
              );
              setActivePage('handover');
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-500 whitespace-nowrap"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Yêu cầu bàn giao ngay</span>
          </button>
        </div>
      );
    }

    if (effectiveLevel === 'YELLOW') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {!isAcked && (
            <button
              type="button"
              onClick={() => acknowledgeCurrentAlert()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-amber-500/45 bg-[var(--vigil-surface)] px-3 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Đã nhận cảnh báo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              initiateHandover(
                `Cảnh báo YELLOW: ${alertEvaluation.reasons[0] ?? 'Có dấu hiệu mệt mỏi tăng'}`,
                undefined,
                undefined,
                'USER_INPUT',
              );
              setActivePage('handover');
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-500 whitespace-nowrap"
          >
            <HandHelping className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Yêu cầu hỗ trợ</span>
          </button>
        </div>
      );
    }

    if (effectiveLevel === 'GRAY') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={requestLiveCamera}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 whitespace-nowrap"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bật / Kiểm tra camera</span>
          </button>
          <button
            type="button"
            onClick={() => switchToDemoMode('alert')}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3.5 text-sm font-medium hover:bg-slate-500/10 whitespace-nowrap"
          >
            Dùng DEMO
          </button>
        </div>
      );
    }

    // GREEN
    return (
      <button
        type="button"
        onClick={() => setActivePage('rest')}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-4 text-sm font-semibold text-[var(--vigil-text)] hover:bg-slate-500/10 whitespace-nowrap"
      >
        <Coffee
          className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <span>Theo dõi lịch nghỉ</span>
      </button>
    );
  };

  return (
    <section
      aria-label="Trạng thái hiện tại và hành động ưu tiên"
      data-level={effectiveLevel}
      className="vigil-card vigil-status flex flex-col p-5 sm:p-6"
    >
      <div className="flex flex-1 flex-col justify-between gap-6">
        <div className="flex min-w-0 items-start gap-4">
          <div
            className={`hidden h-14 w-14 shrink-0 items-center justify-center rounded-lg sm:flex ${
              effectiveLevel === 'RED'
                ? 'bg-red-600 text-white'
                : effectiveLevel === 'YELLOW'
                  ? 'bg-amber-500 text-slate-950'
                  : `border ${meta.badgeClass}`
            }`}
          >
            <Icon className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-3">
            <h2 className={`vigil-display text-3xl font-semibold leading-tight sm:text-4xl ${headlineColor}`}>
              {headline}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-xs font-medium text-[var(--vigil-text-muted)]">
                {provenanceNote}
              </span>

              {/* Truthful Audio Runtime Status Badge */}
              <AudioStatusBadge audioState={audioState} />
              <span className="text-xs font-medium text-[var(--vigil-text-muted)]">
                {audioState.profile === 'INDUSTRIAL_SIM' ? 'Chuông gốc VIGIL' : 'Âm êm dịu · khác chuông gốc'}
              </span>

              {/* Explicit ACK Badge (separate from Mute & Resolved!) */}
              {isAcked && activeIncident?.acknowledgedAt && (
                <span className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 px-2 py-0.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  Đã ACK lúc {formatClock(activeIncident.acknowledgedAt)} (chưa hết nguy cơ
                  {activeIncident.level === 'RED' && settings.redReminderIntervalSec > 0
                    ? ` · nhắc sau ${settings.redReminderIntervalSec}s`
                    : ''}
                  )
                </span>
              )}

              {/* Explicit Unacknowledged + Muted Distinction */}
              {isAudioMuted && (effectiveLevel === 'YELLOW' || effectiveLevel === 'RED') && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-500/45 bg-amber-500/12 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                  Đang tắt tiếng (cảnh báo vẫn hiệu lực) · {isAcked ? 'Đã ACK' : 'Chưa ACK'}
                </span>
              )}

              {/* Quick Enable Audio prompt when active alert arrives before audio is armed */}
              {(!audioState.armed || audioState.status === 'AUTOPLAY_BLOCKED') &&
                (effectiveLevel === 'YELLOW' || effectiveLevel === 'RED') && (
                  <button
                    type="button"
                    onClick={() => void enableAlarmAudio()}
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/45 bg-cyan-500/15 px-2 py-0.5 text-xs font-semibold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                    Bật âm cảnh báo
                  </button>
                )}

              {/* Camera Data Loss during unresolved RED */}
              {cameraLostDuringRed && (
                <span className="inline-flex items-center gap-1 rounded border border-slate-500/45 bg-slate-500/15 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <CameraOff className="h-3 w-3" aria-hidden="true" />
                  Chất lượng camera: GRAY (Chưa đo) — RED vẫn giữ hiệu lực
                </span>
              )}

              {selfReportedFatigue?.severity === 'MILD' && !isSelfHighFatigue && (
                <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Đã tự báo mệt nhẹ
                </span>
              )}
            </div>

            <p className="max-w-[65ch] text-base leading-relaxed text-[var(--vigil-text)]">{subline}</p>
            {displayReasons.length > 0 && (
              <ul className="space-y-0.5 pl-4 list-disc text-sm text-[var(--vigil-text-muted)]">
                {displayReasons.slice(0, 3).map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center">{renderPrimaryAction()}</div>
      </div>
    </section>
  );
};
