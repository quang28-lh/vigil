import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BellRing,
  Check,
  CheckCircle2,
  Filter,
  HandHelping,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import type { AlertLevel } from '../types/vigil';
import { ALERT_META, StatusBadge } from '../components/common/StatusBadge';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { AudioStatusBadge } from '../components/common/AudioStatusBadge';

function fmtTime(ts: number | null): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const STATE_SPECS: {
  level: AlertLevel;
  title: string;
  rule: string;
  principle: string;
  action: string;
}[] = [
  {
    level: 'GREEN',
    title: 'Theo dõi',
    rule: 'Chưa phát hiện dấu hiệu nguy cơ rõ ràng từ hội tụ đa chỉ báo.',
    principle:
      'Không bao giờ khẳng định "chắc chắn an toàn" để ngăn tâm lý quá tin cậy vào tự động hóa.',
    action: 'Tiếp tục theo dõi thụ động và nhắc nghỉ theo kế hoạch.',
  },
  {
    level: 'YELLOW',
    title: 'Nguy cơ tăng',
    rule: '≥ 2 chỉ báo hội tụ (VD: EAR giảm + PERCLOS tăng hoặc nhắm mắt chậm + ngáp) duy trì qua thời gian xác nhận.',
    principle:
      'Cảnh báo nhẹ, không giật mình, giải thích rõ lý do; có chống lặp thông báo để tránh Alarm Fatigue.',
    action: 'Khuyến nghị chuẩn bị nghỉ và cung cấp nút YÊU CẦU HỖ TRỢ.',
  },
  {
    level: 'RED',
    title: 'Nguy cơ cao',
    rule: 'Nhắm mắt kéo dài kết hợp PERCLOS cao hoặc đầu gật xuống duy trì rõ ràng.',
    principle:
      'Nổi bật nhưng KHÔNG nhấp nháy; cơ chế chống lặp và Mute KHÔNG BAO GIỜ che giấu hay xóa trạng thái RED.',
    action: 'Khuyến nghị YÊU CẦU BÀN GIAO và nghỉ ngơi; không kích thích mạnh để ép làm tiếp.',
  },
  {
    level: 'GRAY',
    title: 'Không đủ dữ liệu',
    rule: 'Camera tắt, bị che, thiếu sáng, mất khuôn mặt, quay đầu quá góc hoặc mẫu đã quá cũ.',
    principle:
      'Minh bạch nguyên nhân không thể đánh giá; tuyệt đối không hiển thị kết luận GREEN sai lệch.',
    action: 'Duy trì đồng hồ nhắc nghỉ và nút yêu cầu hỗ trợ độc lập với camera.',
  },
];

export const AlertsPage: React.FC = () => {
  const {
    alertEvaluation,
    activeRedIncident,
    activeYellowIncident,
    incidentHistory,
    acknowledgeCurrentAlert,
    resolveActiveRedIncident,
    audioState,
    enableAlarmAudio,
    setAudioMuted,
    playTestAlarm,
    stopTestAlarm,
    activeHandover,
    eventLogs,
    settings,
    initiateHandover,
    setActivePage,
    selectDemoScenario,
  } = useVigil();

  const [filterLevel, setFilterLevel] = useState<'ALL' | AlertLevel>('ALL');

  const alertLogs = eventLogs.filter((e) => {
    if (filterLevel === 'ALL') return true;
    return e.level === filterLevel;
  });

  const activeIncident = activeRedIncident ?? activeYellowIncident;
  const hasUnresolvedRed = Boolean(activeRedIncident && activeRedIncident.resolvedAt === null);
  const isMuted = audioState.muted;
  const isAcked = Boolean(activeIncident?.acknowledgedAt);
  const riskCleared = alertEvaluation.level === 'GREEN' && !hasUnresolvedRed;

  return (
    <div className="space-y-5">
      {/* 4-State Machine Overview */}
      <div className="vigil-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold">Máy trạng thái cảnh báo thông minh (4 trạng thái)</h2>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Trạng thái hiện tại được làm nổi bật ổn định (không nhấp nháy), tách bạch rõ nguy cơ,
              mất dữ liệu camera (GRAY), ACK và trạng thái âm thanh Web Audio WAV.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AudioStatusBadge audioState={audioState} />
            <StatusBadge level={hasUnresolvedRed ? 'RED' : alertEvaluation.level} size="lg" />
          </div>
        </div>

        {/* Distinct 4 Alert Lifecycle States (Separate Occurred / ACK / Mute / Resolved!) */}
        <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div
            className={`rounded-lg border p-3 ${
              isAcked
                ? 'border-cyan-500/45 bg-cyan-500/10'
                : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold">1. Xác nhận đã nhận (ACK)</div>
            <div className="mt-1 text-[var(--vigil-text-muted)] space-y-0.5">
              {activeIncident ? (
                <>
                  <div>
                    Phát sinh: <span className="font-mono-tabular">{fmtTime(activeIncident.occurredAt)}</span>
                  </div>
                  <div>
                    ACK:{' '}
                    <span className="font-mono-tabular font-semibold">
                      {activeIncident.acknowledgedAt
                        ? `${fmtTime(activeIncident.acknowledgedAt)} (chưa xử lý xong)`
                        : 'Chưa ACK'}
                    </span>
                  </div>
                  {activeIncident.level === 'RED' && (
                    <div>
                      Nhắc lại sau ACK:{' '}
                      {settings.redReminderIntervalSec > 0
                        ? `${settings.redReminderIntervalSec}s (đã nhắc ${activeIncident.reminderCount} lần)`
                        : 'Đang tắt'}
                    </div>
                  )}
                </>
              ) : (
                <div>Không có sự kiện YELLOW/RED đang mở</div>
              )}
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              isMuted
                ? 'border-amber-500/45 bg-amber-500/10'
                : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold flex items-center gap-1">
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
              )}
              2. Trạng thái âm thanh &amp; Tắt tiếng
            </div>
            <div className="mt-1 text-[var(--vigil-text-muted)] space-y-1">
              <div>
                {isMuted
                  ? 'Đang Tắt tiếng — KHÔNG phải ACK và KHÔNG xóa RED'
                  : settings.audioStyle === 'CLASSROOM_GENTLE'
                    ? `Êm dịu lớp học · Gain ${Math.round(settings.audioVolume * 100)}%`
                    : `Bộ WAV mô phỏng CN · Gain ${Math.round(settings.audioVolume * 100)}%`}
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(!audioState.armed ||
                  audioState.status === 'AUTOPLAY_BLOCKED' ||
                  audioState.status === 'ERROR') && (
                  <button
                    type="button"
                    onClick={() => void enableAlarmAudio()}
                    className="rounded border border-cyan-500/45 bg-cyan-500/15 px-2 py-0.5 text-[0.75rem] font-semibold text-cyan-800 dark:text-cyan-200"
                  >
                    Bật âm cảnh báo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAudioMuted(!isMuted)}
                  className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-0.5 text-[0.75rem] font-semibold hover:bg-slate-500/10"
                >
                  {isMuted ? 'Bỏ tắt tiếng' : 'Tắt tiếng'}
                </button>
              </div>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              riskCleared
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : hasUnresolvedRed
                  ? 'border-red-500/45 bg-red-500/10'
                  : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold">3. Nguy cơ vs Chất lượng camera</div>
            <div className="mt-1 text-[var(--vigil-text-muted)]">
              {hasUnresolvedRed && alertEvaluation.level === 'GRAY'
                ? 'RED chưa xử lý vẫn hiệu lực · Camera hiện mất tín hiệu (GRAY — không tự xóa RED)'
                : riskCleared
                  ? 'CV hiện ở GREEN (không đồng nghĩa an toàn tuyệt đối)'
                  : `CV: ${alertEvaluation.level}${hasUnresolvedRed ? ' · RED chưa đóng' : ''}`}
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              activeHandover
                ? 'border-cyan-500/45 bg-cyan-500/10'
                : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold">4. Xử lý xong / Bàn giao</div>
            <div className="mt-1 text-[var(--vigil-text-muted)]">
              {activeHandover
                ? `Đang xử lý bàn giao: ${activeHandover.stage}`
                : hasUnresolvedRed
                  ? 'Chưa hoàn tất xử lý sự kiện RED'
                  : 'Chưa mở phiếu bàn giao'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {STATE_SPECS.map((spec) => {
            const meta = ALERT_META[spec.level];
            const Icon = meta.icon;
            const isActive = alertEvaluation.level === spec.level;
            return (
              <div
                key={spec.level}
                className={`rounded-xl border p-4 transition-all ${
                  isActive
                    ? `${meta.surfaceClass} ring-2 ring-offset-1 ring-offset-[var(--vigil-surface)]`
                    : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] opacity-85'
                }`}
                style={isActive ? { borderColor: meta.accentHex } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {spec.level} · {spec.title}
                    </span>
                  </div>
                  {isActive && (
                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[0.75rem] font-bold text-cyan-700 dark:text-cyan-300">
                      HIỆN TẠI
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[var(--vigil-text)]">Điều kiện: </span>
                    <span className="text-[var(--vigil-text-muted)]">{spec.rule}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--vigil-text)]">Nguyên tắc: </span>
                    <span className="text-[var(--vigil-text-muted)]">{spec.principle}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--vigil-text)]">Hành động: </span>
                    <span className="text-[var(--vigil-text-muted)]">{spec.action}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick test state transitions in Demo Mode */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3.5 py-2.5 text-xs">
          <span className="font-medium text-[var(--vigil-text-muted)]">
            Kiểm tra chuyển đổi 4 trạng thái nhanh (DEMO):
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => selectDemoScenario('alert')}
              className="rounded border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              GREEN · Theo dõi
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('fatigue_signs')}
              className="rounded border border-amber-500/40 bg-amber-500/12 px-2.5 py-1 font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
            >
              YELLOW · Nguy cơ tăng
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('high_risk')}
              className="rounded border border-red-500/40 bg-red-500/12 px-2.5 py-1 font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
            >
              RED · Nguy cơ cao
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('camera_occluded')}
              className="rounded border border-slate-500/40 bg-slate-500/12 px-2.5 py-1 font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-500/20"
            >
              GRAY · Không đủ dữ liệu
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('false_alarm')}
              className="rounded border border-cyan-500/40 bg-cyan-500/12 px-2.5 py-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
            >
              Thử lọc báo nhầm (1 chỉ báo)
            </button>
          </div>
        </div>
      </div>

      {/* Smoothing & Anti-Alarm-Fatigue Diagnostics + Active Action Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="vigil-card p-5 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">
              Cơ chế làm mượt dữ liệu, xác nhận theo thời gian &amp; chống mệt mỏi cảnh báo
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="vigil-card-elevated p-3">
              <div className="text-[var(--vigil-text-muted)]">Hệ số làm mượt EMA (α)</div>
              <div className="mt-1 font-mono-tabular text-base font-bold">
                {settings.thresholds.smoothingAlpha}
              </div>
              <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                EAR làm mượt: {alertEvaluation.level === 'GRAY' ? 'Chưa đo' : alertEvaluation.smoothedEar.toFixed(3)}
              </div>
            </div>
            <div className="vigil-card-elevated p-3">
              <div className="text-[var(--vigil-text-muted)]">Thời gian xác nhận (Dwell)</div>
              <div className="mt-1 font-mono-tabular text-base font-bold">
                {(settings.thresholds.yellowDwellMs / 1000).toFixed(1)}s /{' '}
                {(settings.thresholds.redDwellMs / 1000).toFixed(1)}s
              </div>
              <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Loại bỏ nhiễu thoáng qua
              </div>
            </div>
            <div className="vigil-card-elevated p-3">
              <div className="text-[var(--vigil-text-muted)]">Chống lặp YELLOW (Cooldown)</div>
              <div className="mt-1 font-mono-tabular text-base font-bold">
                {Math.round(settings.thresholds.yellowCooldownMs / 1000)} giây
              </div>
              <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Đã giảm lặp: {alertEvaluation.suppressedYellowCount} lần
              </div>
            </div>
            <div className="vigil-card-elevated p-3">
              <div className="text-[var(--vigil-text-muted)]">Bất biến an toàn RED</div>
              <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                Ưu tiên tuyệt đối
              </div>
              <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Cooldown &amp; Mute không che RED
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-3 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Cam kết thiết kế chống che giấu nguy cơ cao
            </div>
            <p className="mt-1 text-[var(--vigil-text-muted)]">
              Ngay cả khi cơ chế chống lặp đang giữ yên thông báo YELLOW lặp lại hoặc loa đang tắt
              tiếng (Mute), bất kỳ tình huống hội tụ nguy cơ cao nào cũng lập tức phát trạng thái
              RED kèm nút Yêu cầu bàn giao.
            </p>
          </div>
        </div>

        <div className="vigil-card p-5 lg:col-span-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <h3 className="text-sm font-bold">Chi tiết cảnh báo hiện hành</h3>
              </div>
              <ProvenanceBadge provenance={alertEvaluation.provenance} compact />
            </div>

            <div className={`rounded-xl border p-4 ${ALERT_META[alertEvaluation.level].surfaceClass} ${ALERT_META[alertEvaluation.level].borderAccent}`}>
              <div className="text-sm font-bold">
                {alertEvaluation.level} · {alertEvaluation.title}
              </div>
              <p className="mt-1 text-sm leading-relaxed">{alertEvaluation.summary}</p>
              <ul className="mt-2.5 list-disc pl-4 space-y-1 text-sm">
                {alertEvaluation.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(hasUnresolvedRed || alertEvaluation.level === 'YELLOW') && !isAcked && (
              <button
                type="button"
                onClick={() => acknowledgeCurrentAlert()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-slate-500/10"
              >
                <Check className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                Đã nhận cảnh báo (ACK)
              </button>
            )}
            {hasUnresolvedRed && alertEvaluation.level === 'GREEN' && (
              <button
                type="button"
                onClick={() =>
                  resolveActiveRedIncident('Người trực xác nhận đã xử lý sự kiện RED tại Trung tâm cảnh báo')
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Đánh dấu đã xử lý RED
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                initiateHandover(
                  `Từ Trung tâm cảnh báo (${hasUnresolvedRed ? 'RED' : alertEvaluation.level}): ${activeRedIncident?.reason ?? alertEvaluation.reasons[0] ?? 'Yêu cầu hỗ trợ'}`,
                );
                setActivePage('handover');
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white ${
                hasUnresolvedRed || alertEvaluation.level === 'RED'
                  ? 'bg-red-600 hover:bg-red-500'
                  : 'bg-amber-600 hover:bg-amber-500'
              }`}
            >
              {hasUnresolvedRed || alertEvaluation.level === 'RED' ? (
                <>
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  YÊU CẦU BÀN GIAO
                </>
              ) : (
                <>
                  <HandHelping className="h-4 w-4" aria-hidden="true" />
                  YÊU CẦU HỖ TRỢ
                </>
              )}
            </button>
          </div>

          {/* Quick Audition Bar for the 4 WAV Sounds (isolated test mode, never triggers operational alerts) */}
          <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">Thử nhanh 4 tệp âm WAV (không tạo cảnh báo thật):</span>
              <button
                type="button"
                onClick={() => stopTestAlarm()}
                disabled={audioState.activeMode !== 'TEST'}
                className="inline-flex items-center gap-1 rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-0.5 text-[0.75rem] font-semibold disabled:opacity-45"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                Dừng thử
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void playTestAlarm('YELLOW')}
                className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[0.75rem] font-semibold text-amber-800 dark:text-amber-300"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                YELLOW
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('RED')}
                className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-600 px-2 py-1 text-[0.75rem] font-bold text-white"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                RED (loop)
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('GRAY')}
                className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-slate-500/12 px-2 py-1 text-[0.75rem] font-semibold"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                GRAY
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('ACK')}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 px-2 py-1 text-[0.75rem] font-semibold text-cyan-800 dark:text-cyan-200"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                ACK
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Separate Incident Lifecycle Audit (Occurred vs ACK vs Resolved) */}
      {(activeRedIncident || incidentHistory.length > 0) && (
        <div className="vigil-card p-5 space-y-3">
          <h3 className="text-sm font-bold">
            Vòng đời sự kiện RED (Tách riêng thời điểm Phát sinh · ACK · Xử lý xong)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Mã sự kiện</th>
                  <th className="py-2 pr-3 font-semibold">Phát sinh</th>
                  <th className="py-2 pr-3 font-semibold">Thời điểm ACK</th>
                  <th className="py-2 pr-3 font-semibold">Xử lý xong</th>
                  <th className="py-2 pr-3 font-semibold">Nhắc lại</th>
                  <th className="py-2 font-semibold">Ghi chú / Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {[...(activeRedIncident ? [activeRedIncident] : []), ...incidentHistory]
                  .slice(0, 12)
                  .map((inc) => (
                    <tr key={inc.id}>
                      <td className="py-2 pr-3 font-mono-tabular font-semibold">
                        {inc.id.slice(-8)} ({inc.origin === 'DEMO' ? 'DEMO' : 'LIVE'})
                      </td>
                      <td className="py-2 pr-3 font-mono-tabular">{fmtTime(inc.occurredAt)}</td>
                      <td className="py-2 pr-3 font-mono-tabular">
                        {inc.acknowledgedAt ? fmtTime(inc.acknowledgedAt) : 'Chưa ACK'}
                      </td>
                      <td className="py-2 pr-3 font-mono-tabular">
                        {inc.resolvedAt ? fmtTime(inc.resolvedAt) : 'Chưa xử lý'}
                      </td>
                      <td className="py-2 pr-3 font-mono-tabular">{inc.reminderCount}</td>
                      <td className="py-2 text-[var(--vigil-text-muted)]">
                        {inc.resolutionReason ?? inc.reason}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Alert & Event Log History */}
      <div className="vigil-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Nhật ký trạng thái &amp; cảnh báo ({alertLogs.length})</h3>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['ALL', 'GREEN', 'YELLOW', 'RED', 'GRAY'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterLevel(lvl)}
                className={`rounded-md border px-2.5 py-1 font-medium ${
                  filterLevel === lvl
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:bg-slate-500/10'
                }`}
              >
                {lvl === 'ALL' ? 'Tất cả' : lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-3 font-semibold">Thời gian</th>
                <th className="py-2 pr-3 font-semibold">Mức độ</th>
                <th className="py-2 pr-3 font-semibold">Sự kiện</th>
                <th className="py-2 pr-3 font-semibold">Chi tiết</th>
                <th className="py-2 font-semibold">Nguồn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
              {alertLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-[var(--vigil-text-muted)]">
                    Chưa có sự kiện nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                alertLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap text-[var(--vigil-text-muted)]">
                      {new Date(log.timestamp).toLocaleTimeString('vi-VN', { hour12: false })}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {log.level === 'INFO' ? (
                        <span className="rounded bg-slate-500/15 px-2 py-0.5 text-[0.75rem] font-semibold">
                          INFO
                        </span>
                      ) : (
                        <StatusBadge level={log.level} size="sm" showCode={false} />
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{log.title}</td>
                    <td className="py-2.5 pr-3 text-[var(--vigil-text-muted)]">{log.detail}</td>
                    <td className="py-2.5 whitespace-nowrap">
                      <ProvenanceBadge provenance={log.provenance} compact />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
