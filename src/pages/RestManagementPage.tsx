import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  Coffee,
  MoonStar,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { ReactionTestCard } from '../components/common/ReactionTest';
import { useVigilClock } from '../store/ClockContext';
import type { RestLogEntry } from '../types/vigil';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';

const REST_REASON_LABELS: Record<RestLogEntry['reason'], string> = {
  SCHEDULED: 'Nghỉ theo lịch',
  EARLY_REQUEST: 'Yêu cầu nghỉ sớm',
  SELF_REPORT_FATIGUE: 'Tự báo mệt mỏi',
  HANDOVER_RECOVERY: 'Phục hồi sau bàn giao',
  DEMO: 'Mô phỏng (DEMO)',
};

function formatHMS(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const REFERENCE_PRESETS = [
  {
    label: 'Gợi ý tham khảo: Ca đêm tải cao (60p / nghỉ 10p)',
    workIntervalMin: 60,
    suggestedBreakMin: 10,
    reminderBeforeMin: 10,
  },
  {
    label: 'Gợi ý tham khảo: Nhịp chuẩn (90p / nghỉ 10p)',
    workIntervalMin: 90,
    suggestedBreakMin: 10,
    reminderBeforeMin: 10,
  },
  {
    label: 'Gợi ý tham khảo: Trực giám sát dài (120p / nghỉ 15p)',
    workIntervalMin: 120,
    suggestedBreakMin: 15,
    reminderBeforeMin: 15,
  },
];

export const RestManagementPage: React.FC = () => {
  const {
    restSchedule,
    updateRestSchedule,
    isResting,
    setRestOverlayOpen,
    canStartStationRest,
    activeHandover,
    startRest,
    selfReportFatigue,
    selfReportedFatigue,
    resolveSelfReportedFatigue,
    restLogs,
    initiateHandover,
    setActivePage,
  } = useVigil();
  const { continuousWorkSec, sinceConfirmedRecoverySec, nextBreakRemainingSec } = useVigilClock();

  const [fatigueSeverity, setFatigueSeverity] = useState<'MILD' | 'HIGH'>('MILD');
  const [fatigueNote, setFatigueNote] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [restGateError, setRestGateError] = useState<string | null>(null);

  const totalIntervalSec = Math.max(60, restSchedule.workIntervalMin * 60);
  const progressPct = Math.min(100, Math.round((sinceConfirmedRecoverySec / totalIntervalSec) * 100));

  const handleSelfReport = (e: React.FormEvent) => {
    e.preventDefault();
    selfReportFatigue(fatigueSeverity, fatigueNote);
    setFeedbackMsg(
      fatigueSeverity === 'HIGH'
        ? 'Đã ghi nhận. Hãy bàn giao và nghỉ ngay.'
        : 'Đã ghi nhận. Nên nghỉ sớm.',
    );
    setFatigueNote('');
  };

  const handleOpenRest = () => {
    const res = startRest(
      'EARLY_REQUEST',
      'Nhân viên chủ động nghỉ phục hồi sau khi đã bàn giao hợp lệ.',
    );
    if (!res.ok) {
      setRestGateError(
        res.error ??
          'Cần bố trí đồng nghiệp tiếp nhận và hoàn tất 4/4 hạng mục bàn giao trước khi mở màn hình nghỉ toàn màn hình.',
      );
    } else {
      setRestGateError(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Persistent High Self-Reported Fatigue Action Card */}
      {selfReportedFatigue?.severity === 'HIGH' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/50 bg-red-500/10 p-4 text-xs"
        >
          <div className="space-y-1">
            <div className="font-bold text-red-800 dark:text-red-300">
              Bạn đã báo rất buồn ngủ
            </div>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Lúc{' '}
              {new Date(selfReportedFatigue.reportedAt).toLocaleTimeString('vi-VN', {
                hour12: false,
              })}
              {selfReportedFatigue.note ? ` · ${selfReportedFatigue.note}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (!activeHandover) {
                  initiateHandover(
                    `Từ tự báo rất buồn ngủ: ${selfReportedFatigue.note || 'Cần thay ca khẩn cấp'}`,
                  );
                }
                setActivePage('handover');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 font-bold text-white hover:bg-red-500"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              {activeHandover ? 'Mở phiếu bàn giao' : 'Yêu cầu bàn giao ngay'}
            </button>
            <button
              type="button"
              onClick={() =>
                resolveSelfReportedFatigue('Người trực chủ động đóng cờ tự báo trên trang Quản lý nghỉ.')
              }
              className="rounded-lg border border-[var(--vigil-border)] px-3 py-2 font-medium hover:bg-slate-500/10"
            >
              Bỏ báo
            </button>
          </div>
        </div>
      )}

      {/* Top Grid: Dual Timers + Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="vigil-card p-5 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h2 className="text-base font-bold">Đồng hồ ca trực</h2>
            </div>
            {isResting && (
              <button
                type="button"
                onClick={() => setRestOverlayOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
                Mở lại màn hình nghỉ
              </button>
            )}
          </div>

          <div>
            <div className="text-sm text-[var(--vigil-text-muted)]">Đến lịch nghỉ</div>
            <div className="vigil-display text-6xl font-semibold leading-none tabular-nums">
              {formatHMS(nextBreakRemainingSec)}
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="h-full rounded-full bg-cyan-600 transition-all duration-500 dark:bg-cyan-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-[var(--vigil-text-muted)]">Trực liên tục</dt>
              <dd className="font-mono-tabular text-xl font-semibold">{formatHMS(continuousWorkSec)}</dd>
            </div>
            <div>
              <dt className="text-[var(--vigil-text-muted)]">Từ lần phục hồi gần nhất</dt>
              <dd className="font-mono-tabular text-xl font-semibold">
                {formatHMS(sinceConfirmedRecoverySec)}
              </dd>
            </div>
          </dl>

          {/* Station Safety Gate Status */}
          <p className="flex items-start gap-2 text-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--vigil-text-muted)]" aria-hidden="true" />
            {canStartStationRest
              ? `Đã bàn giao cho ${activeHandover?.peerName}. Bạn có thể nghỉ.`
              : 'Cần có người nhận ca trước khi nghỉ, để không bỏ trống vị trí.'}
          </p>

          {restGateError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {restGateError}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleOpenRest}
              className={`gap-2 ${canStartStationRest ? 'vigil-btn-primary' : 'vigil-btn-quiet order-2'}`}
            >
              <Coffee className="h-4 w-4" aria-hidden="true" />
              Mở màn hình nghỉ ngơi (cần đã bàn giao)
            </button>

            <button
              type="button"
              onClick={() => {
                setRestGateError(null);
                if (!activeHandover) {
                  initiateHandover('Chủ động đề nghị bàn giao để nghỉ ngơi đúng lúc.');
                }
                setActivePage('handover');
              }}
              className={`gap-2 ${canStartStationRest ? 'vigil-btn-quiet' : 'vigil-btn-primary'}`}
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              {activeHandover ? 'Mở phiếu bàn giao' : 'Bàn giao trước khi nghỉ'}
            </button>
          </div>
        </div>

        {/* Self-Report Fatigue Card */}
        <div className="vigil-card p-5 lg:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Bạn thấy thế nào?</h3>
          </div>
          <p className="mb-4 text-sm text-[var(--vigil-text-muted)]">
            Cảm nhận của bạn luôn được ưu tiên hơn camera.
          </p>

          <form onSubmit={handleSelfReport} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={fatigueSeverity === 'MILD'}
                onClick={() => setFatigueSeverity('MILD')}
                className={`min-h-12 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  fatigueSeverity === 'MILD'
                    ? 'border-[var(--vigil-text)] bg-[var(--vigil-text)] text-[var(--vigil-surface)]'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                Mệt nhẹ
              </button>
              <button
                type="button"
                aria-pressed={fatigueSeverity === 'HIGH'}
                onClick={() => setFatigueSeverity('HIGH')}
                className={`min-h-12 rounded-lg border px-3 py-2 text-sm font-semibold ${
                  fatigueSeverity === 'HIGH'
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                Rất buồn ngủ
              </button>
            </div>

            <textarea
              rows={3}
              aria-label="Mô tả cảm nhận mệt mỏi chủ quan"
              value={fatigueNote}
              onChange={(e) => setFatigueNote(e.target.value)}
              placeholder="Ghi chú (không bắt buộc)"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-xs"
            />

            <button
              type="submit"
              className="vigil-btn-primary min-h-11 w-full rounded-lg px-4 text-sm font-semibold"
            >
              Gửi tự báo
            </button>
          </form>

          {feedbackMsg && (
            <div className="mt-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              {feedbackMsg}
            </div>
          )}
        </div>
      </div>

      <ReactionTestCard />

      {/* Configurable Rest Schedule (All sliders properly labeled!) */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-cyan-500" aria-hidden="true" />
          <h3 className="text-sm font-bold">Lịch nghỉ</h3>
        </div>
        <p className="text-sm text-[var(--vigil-text-muted)]">
          Mốc tham khảo, không phải tiêu chuẩn an toàn. Làm theo quy định đơn vị nếu có.
        </p>

        <div className="flex flex-wrap gap-2">
          {REFERENCE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                updateRestSchedule({
                  workIntervalMin: preset.workIntervalMin,
                  suggestedBreakMin: preset.suggestedBreakMin,
                  reminderBeforeMin: preset.reminderBeforeMin,
                  presetLabel: preset.label,
                })
              }
              className={`min-h-11 rounded-lg border px-3.5 text-sm font-medium ${
                restSchedule.workIntervalMin === preset.workIntervalMin &&
                restSchedule.suggestedBreakMin === preset.suggestedBreakMin
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:bg-slate-500/10'
              }`}
            >
              {preset.workIntervalMin}p trực / {preset.suggestedBreakMin}p nghỉ
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-sm">
          <label className="vigil-card-elevated p-3.5 block">
            <div className="flex justify-between font-semibold">
              <span>Trực</span>
              <span className="font-mono-tabular">
                {restSchedule.workIntervalMin} phút
              </span>
            </div>
            <input
              type="range"
              aria-label="Chu kỳ làm việc dự kiến (phút)"
              min={25}
              max={180}
              step={5}
              value={restSchedule.workIntervalMin}
              onChange={(e) =>
                updateRestSchedule({
                  ...restSchedule,
                  workIntervalMin: Number(e.target.value),
                  presetLabel: 'Tùy chỉnh bởi người dùng',
                })
              }
              className="mt-2.5 w-full accent-cyan-500"
            />
          </label>

          <label className="vigil-card-elevated p-3.5 block">
            <div className="flex justify-between font-semibold">
              <span>Nghỉ</span>
              <span className="font-mono-tabular ">
                {restSchedule.suggestedBreakMin} phút
              </span>
            </div>
            <input
              type="range"
              aria-label="Thời lượng nghỉ gợi ý (phút)"
              min={5}
              max={30}
              step={1}
              value={restSchedule.suggestedBreakMin}
              onChange={(e) =>
                updateRestSchedule({
                  ...restSchedule,
                  suggestedBreakMin: Number(e.target.value),
                  presetLabel: 'Tùy chỉnh bởi người dùng',
                })
              }
              className="mt-2.5 w-full accent-cyan-500"
            />
          </label>

          <label className="vigil-card-elevated p-3.5 block">
            <div className="flex justify-between font-semibold">
              <span>Nhắc trước</span>
              <span className="font-mono-tabular ">
                {restSchedule.reminderBeforeMin} phút
              </span>
            </div>
            <input
              type="range"
              aria-label="Nhắc chuẩn bị trước khi nghỉ (phút)"
              min={2}
              max={20}
              step={1}
              value={restSchedule.reminderBeforeMin}
              onChange={(e) =>
                updateRestSchedule({
                  ...restSchedule,
                  reminderBeforeMin: Number(e.target.value),
                })
              }
              className="mt-2.5 w-full accent-cyan-500"
            />
          </label>
        </div>
      </div>

      {/* Rest Log Table */}
      <div className="vigil-card p-5">
        <h3 className="text-sm font-bold mb-3">Các lần nghỉ ({restLogs.length})</h3>
        {restLogs.length === 0 ? (
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chưa có lần nghỉ nào.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Bắt đầu</th>
                  <th className="py-2 pr-3 font-semibold">Thời lượng</th>
                  <th className="py-2 pr-3 font-semibold">Lý do</th>
                  <th className="py-2 pr-3 font-semibold">Ghi chú</th>
                  <th className="py-2 pr-3 font-semibold">Phục hồi</th>
                  <th className="py-2 font-semibold">Nguồn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {restLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular">
                      {new Date(log.startedAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tabular font-semibold">
                      {Math.floor(log.durationSec / 60)}p {log.durationSec % 60}s
                    </td>
                    <td className="py-2.5 pr-3">{REST_REASON_LABELS[log.reason]}</td>
                    <td className="py-2.5 pr-3 text-[var(--vigil-text-muted)]">{log.note}</td>
                    <td className="py-2.5 pr-3">
                      {log.recovered ? (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Đã phục hồi ({log.readinessScore ?? '≥3'}/5)
                        </span>
                      ) : log.status === 'INTERRUPTED' ? (
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          Gián đoạn – chưa phục hồi
                        </span>
                      ) : (
                        <span className="text-[var(--vigil-text-muted)]">
                          Chưa xác nhận phục hồi
                        </span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <ProvenanceBadge provenance={log.provenance} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
