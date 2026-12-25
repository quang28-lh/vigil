import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BellRing,
  Check,
  CheckCircle2,
  Filter,
  HandHelping,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import type { AlertLevel } from '../types/vigil';
import { ALERT_META, StatusBadge } from '../components/common/StatusBadge';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { Disclosure } from '../components/common/Disclosure';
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

const STATE_SPECS: { level: AlertLevel; title: string; rule: string; action: string }[] = [
  {
    level: 'GREEN',
    title: 'Theo dõi',
    rule: 'Chưa thấy nhiều chỉ báo cùng bất thường. Không khẳng định an toàn.',
    action: 'Tiếp tục theo dõi, nghỉ đúng lịch.',
  },
  {
    level: 'YELLOW',
    title: 'Nguy cơ tăng',
    rule: 'Từ 2 chỉ báo cùng bất thường và kéo dài. Báo nhẹ, có lý do, có chống lặp. Quay mặt đi quá lâu cũng báo mức này.',
    action: 'Chuẩn bị nghỉ hoặc gọi hỗ trợ.',
  },
  {
    level: 'RED',
    title: 'Nguy cơ cao',
    rule: 'Nhắm mắt lâu kèm PERCLOS cao hoặc đầu gật. Không nhấp nháy; tắt tiếng hay chống lặp không che RED.',
    action: 'Bàn giao và nghỉ.',
  },
  {
    level: 'GRAY',
    title: 'Không đủ dữ liệu',
    rule: 'Camera tắt, bị che, thiếu sáng, mất mặt hoặc mẫu quá cũ. Không bao giờ hiện thành GREEN.',
    action: 'Kiểm tra camera. Lịch nghỉ vẫn chạy.',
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
  const shownLevel: AlertLevel = hasUnresolvedRed ? 'RED' : alertEvaluation.level;
  const riskCleared = alertEvaluation.level === 'GREEN' && !hasUnresolvedRed;

  return (
    <div className="space-y-5">
      {/* Current alert, then where it stands: ACK, sound, risk and resolution stay separate */}
        <div className="vigil-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <h3 className="text-sm font-bold">Cảnh báo hiện tại</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AudioStatusBadge audioState={audioState} />
                <ProvenanceBadge provenance={alertEvaluation.provenance} compact />
              </div>
            </div>

            <div className={`rounded-xl border p-4 ${ALERT_META[shownLevel].surfaceClass} ${ALERT_META[shownLevel].borderAccent}`}>
              <div className="text-sm font-bold">
                {hasUnresolvedRed && alertEvaluation.level !== 'RED'
                  ? 'RED chưa xử lý xong'
                  : `${alertEvaluation.level} · ${alertEvaluation.title}`}
              </div>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] min-h-11 px-4 py-2 text-sm font-semibold hover:bg-slate-500/10"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/12 min-h-11 px-4 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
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
                  : alertEvaluation.level === 'YELLOW'
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-slate-600 hover:bg-slate-500'
              }`}
            >
              {hasUnresolvedRed || alertEvaluation.level === 'RED' ? (
                <>
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  Yêu cầu bàn giao
                </>
              ) : (
                <>
                  <HandHelping className="h-4 w-4" aria-hidden="true" />
                  Yêu cầu hỗ trợ
                </>
              )}
            </button>
          </div>
        </div>

        {/* Distinct 4 Alert Lifecycle States (Separate Occurred / ACK / Mute / Resolved!) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div
            className={`rounded-lg border p-3 ${
              isAcked
                ? 'border-cyan-500/45 bg-cyan-500/10'
                : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold">Đã nhận (ACK)</div>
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
                        ? `${fmtTime(activeIncident.acknowledgedAt)} · chưa xử lý xong`
                        : 'Chưa ACK'}
                    </span>
                  </div>
                  {activeIncident.level === 'RED' && (
                    <div>
                      Nhắc lại:{' '}
                      {settings.redReminderIntervalSec > 0
                        ? `${settings.redReminderIntervalSec}s · đã nhắc ${activeIncident.reminderCount} lần`
                        : 'Đang tắt'}
                    </div>
                  )}
                </>
              ) : (
                <div>Không có cảnh báo đang mở</div>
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
              Âm thanh
            </div>
            <div className="mt-1 text-[var(--vigil-text-muted)] space-y-1">
              <div>
                {isMuted
                  ? 'Đang tắt tiếng. RED vẫn hiệu lực'
                  : settings.audioStyle === 'CLASSROOM_GENTLE'
                    ? `Êm dịu · ${Math.round(settings.audioVolume * 100)}%`
                    : `Chuông VIGIL · ${Math.round(settings.audioVolume * 100)}%`}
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
            <div className="font-bold">Nguy cơ và camera</div>
            <div className="mt-1 text-[var(--vigil-text-muted)]">
              {hasUnresolvedRed && alertEvaluation.level === 'GRAY'
                ? 'RED chưa xử lý vẫn hiệu lực · Camera mất tín hiệu'
                : riskCleared
                  ? 'Camera báo GREEN'
                  : `Camera báo ${alertEvaluation.level}${hasUnresolvedRed ? ' · RED chưa đóng' : ''}`}
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              activeHandover
                ? 'border-cyan-500/45 bg-cyan-500/10'
                : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
            }`}
          >
            <div className="font-bold">Xử lý xong</div>
            <div className="mt-1 text-[var(--vigil-text-muted)]">
              {activeHandover
                ? 'Đang bàn giao'
                : hasUnresolvedRed
                  ? 'RED chưa xử lý xong'
                  : 'Không có gì cần xử lý'}
            </div>
          </div>
        </div>


        {/* Quick test state transitions in Demo Mode */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[var(--vigil-text-muted)]">
            Thử bằng DEMO
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => selectDemoScenario('alert')}
              className="rounded border border-emerald-500/40 bg-emerald-500/12 lg:min-h-9 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              GREEN
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('fatigue_signs')}
              className="rounded border border-amber-500/40 bg-amber-500/12 lg:min-h-9 px-3 py-1 font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
            >
              YELLOW
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('high_risk')}
              className="rounded border border-red-500/40 bg-red-500/12 lg:min-h-9 px-3 py-1 font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
            >
              RED
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('camera_occluded')}
              className="rounded border border-slate-500/40 bg-slate-500/12 lg:min-h-9 px-3 py-1 font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-500/20"
            >
              GRAY
            </button>
            <button
              type="button"
              onClick={() => selectDemoScenario('false_alarm')}
              className="rounded border border-cyan-500/40 bg-cyan-500/12 lg:min-h-9 px-3 py-1 font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
            >
              Lọc báo nhầm
            </button>
          </div>
        </div>

      {/* Separate Incident Lifecycle Audit (Occurred vs ACK vs Resolved) */}
      {(activeRedIncident || incidentHistory.length > 0) && (
        <div className="vigil-card p-5 space-y-3">
          <h3 className="text-sm font-bold">
            Vòng đời sự kiện RED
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
            <h3 className="text-sm font-bold">Nhật ký ({alertLogs.length})</h3>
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
            <thead className={alertLogs.length === 0 ? 'sr-only' : undefined}>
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
                    Chưa có sự kiện.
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

      <Disclosure title="Bốn mức cảnh báo nghĩa là gì?">
        <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {STATE_SPECS.map((spec) => (
            <div key={spec.level} className="space-y-1.5">
              <dt>
                <StatusBadge level={spec.level} size="sm" />
              </dt>
              <dd className="text-sm font-semibold">{spec.action}</dd>
              <dd className="text-sm text-[var(--vigil-text-muted)]">{spec.rule}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>

      <Disclosure title="Cách lọc báo nhầm">
        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-[var(--vigil-text-muted)]">Làm mượt (EMA α)</dt>
            <dd className="font-mono-tabular text-lg font-bold">{settings.thresholds.smoothingAlpha}</dd>
          </div>
          <div>
            <dt className="text-[var(--vigil-text-muted)]">Chờ xác nhận YELLOW / RED</dt>
            <dd className="font-mono-tabular text-lg font-bold">
              {(settings.thresholds.yellowDwellMs / 1000).toFixed(1)}s /{' '}
              {(settings.thresholds.redDwellMs / 1000).toFixed(1)}s
            </dd>
          </div>
          <div>
            <dt className="text-[var(--vigil-text-muted)]">Chống lặp YELLOW</dt>
            <dd className="font-mono-tabular text-lg font-bold">
              {Math.round(settings.thresholds.yellowCooldownMs / 1000)}s
              <span className="ml-2 text-sm font-normal text-[var(--vigil-text-muted)]">
                đã lọc {alertEvaluation.suppressedYellowCount} lần
              </span>
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-[var(--vigil-text-muted)]">
          RED luôn hiện ngay. Còi chỉ kêu khi còn dấu hiệu, còn RED ở lại đến khi có người đóng.
        </p>
      </Disclosure>

      <Disclosure title="Nghe thử âm báo">
          {/* Quick Audition Bar for the 4 WAV Sounds (isolated test mode, never triggers operational alerts) */}
          <div className="text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">Chỉ phát âm, không tạo cảnh báo</span>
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
                className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 lg:min-h-9 px-3 py-1 text-[0.75rem] font-semibold text-amber-800 dark:text-amber-300"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                YELLOW
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('RED')}
                className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-600 lg:min-h-9 px-3 py-1 text-[0.75rem] font-bold text-white"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                RED (loop)
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('GRAY')}
                className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-slate-500/12 lg:min-h-9 px-3 py-1 text-[0.75rem] font-semibold"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                GRAY
              </button>
              <button
                type="button"
                onClick={() => void playTestAlarm('ACK')}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 lg:min-h-9 px-3 py-1 text-[0.75rem] font-semibold text-cyan-800 dark:text-cyan-200"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                ACK
              </button>
            </div>
          </div>
      </Disclosure>
    </div>
  );
};
