import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  Coffee,
  Info,
  MoonStar,
  ShieldAlert,
  Sliders,
  Timer,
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
        ? 'Đã ghi nhận tự báo mệt mỏi mức cao (trạng thái bền vững). Hãy mở yêu cầu bàn giao và nghỉ ngay.'
        : 'Đã ghi nhận tự báo mệt mỏi nhẹ. Bạn có thể sắp xếp bàn giao nghỉ sớm.',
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
      {/* Important Human Factors Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-4 text-xs leading-relaxed">
        <Info className="h-4 w-4 text-[var(--vigil-text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[var(--vigil-text)]">
            Không áp đặt một khoảng nghỉ cố định làm tiêu chuẩn an toàn chung:
          </strong>{' '}
          <span className="text-[var(--vigil-text-muted)]">
            Mức độ mệt mỏi phụ thuộc giờ sinh học, tải nhận thức, giấc ngủ trước ca và quy định từng
            đơn vị. Mọi đường mở màn hình nghỉ toàn màn hình tại trạm trực đều kiểm tra đã bố trí
            người thay thế &amp; bàn giao 4/4 hợp lệ, và tách riêng đồng hồ hoạt động liên tục với
            thời gian kể từ lần nghỉ phục hồi đã xác nhận.
          </span>
        </div>
      </div>

      {/* Persistent High Self-Reported Fatigue Action Card */}
      {selfReportedFatigue?.severity === 'HIGH' && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/50 bg-red-500/10 p-4 text-xs"
        >
          <div className="space-y-1">
            <div className="font-bold text-red-800 dark:text-red-300">
              Đang có cờ tự báo RẤT BUỒN NGỦ (trạng thái hành động bền vững)
            </div>
            <p className="text-[var(--vigil-text-muted)]">
              Ghi nhận lúc{' '}
              {new Date(selfReportedFatigue.reportedAt).toLocaleTimeString('vi-VN', {
                hour12: false,
              })}
              {selfReportedFatigue.note ? ` · ${selfReportedFatigue.note}` : ''}. Trạng thái này giữ
              hiệu lực ngay cả khi CV đang GREEN hoặc camera lỗi.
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
              {activeHandover ? 'Mở phiếu bàn giao đang chạy' : 'Yêu cầu bàn giao ngay'}
            </button>
            <button
              type="button"
              onClick={() =>
                resolveSelfReportedFatigue('Người trực chủ động đóng cờ tự báo trên trang Quản lý nghỉ.')
              }
              className="rounded-lg border border-[var(--vigil-border)] px-3 py-2 font-medium hover:bg-slate-500/10"
            >
              Đóng cờ tự báo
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
              <h2 className="text-base font-bold">Đồng hồ ca trực &amp; mốc phục hồi (Tách riêng 2 đồng hồ)</h2>
            </div>
            {isResting && (
              <button
                type="button"
                onClick={() => setRestOverlayOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
                Mở lại màn hình nghỉ ngơi
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="vigil-card-elevated p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[var(--vigil-text-muted)]">
                <Timer className="h-3.5 w-3.5 text-cyan-500 shrink-0" aria-hidden="true" />
                <span>Hoạt động liên tục</span>
              </div>
              <div className="mt-2 font-mono-tabular text-2xl font-bold">
                {formatHMS(continuousWorkSec)}
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Tổng thời gian trực trong phiên
              </div>
            </div>

            <div className="vigil-card-elevated p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[var(--vigil-text-muted)]">
                <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                <span>Từ nghỉ phục hồi</span>
              </div>
              <div className="mt-2 font-mono-tabular text-2xl font-bold">
                {formatHMS(sinceConfirmedRecoverySec)}
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Chỉ reset khi xác nhận phục hồi ≥ 3/5
              </div>
            </div>

            <div className="vigil-card-elevated p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[var(--vigil-text-muted)]">
                <Coffee className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                <span>Đến lịch nghỉ tới</span>
              </div>
              <div className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatHMS(nextBreakRemainingSec)}
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Chu kỳ {restSchedule.workIntervalMin}p / nghỉ {restSchedule.suggestedBreakMin}p
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[var(--vigil-text-muted)]">
                Tiến độ từ lần nghỉ phục hồi đã xác nhận gần nhất
              </span>
              <span className="font-mono-tabular font-semibold">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Station Safety Gate Status */}
          <div
            className={`rounded-lg border p-3 text-xs flex items-start gap-2 ${
              canStartStationRest
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
            }`}
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              {canStartStationRest ? (
                <span>
                  <strong>Đủ điều kiện mở màn hình nghỉ:</strong> Đã bàn giao hợp lệ (4/4 mục) cho{' '}
                  <strong>{activeHandover?.peerName}</strong>.
                </span>
              ) : (
                <span>
                  <strong>Cổng an toàn trạm trực:</strong> Chưa có đồng nghiệp xác nhận tiếp nhận và
                  hoàn tất bàn giao 4/4 hạng mục — không thể mở màn hình nghỉ toàn màn hình trực
                  tiếp để tránh bỏ trống vị trí.
                </span>
              )}
            </div>
          </div>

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
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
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
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/12 px-4 py-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              {activeHandover ? 'Mở phiếu bàn giao hiện tại' : 'Đề nghị bàn giao trước khi nghỉ'}
            </button>
          </div>
        </div>

        {/* Self-Report Fatigue Card */}
        <div className="vigil-card p-5 lg:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Tự báo mệt mỏi (Chủ động bởi người trực)</h3>
          </div>
          <p className="text-sm leading-relaxed text-[var(--vigil-text-muted)] mb-4">
            Cảm nhận chủ quan của con người luôn được ưu tiên, đặc biệt khi camera tắt/lỗi hoặc CV
            vẫn đang GREEN. Tự báo mức cao sẽ tạo trạng thái hành động bền vững cho đến khi xử lý.
          </p>

          <form onSubmit={handleSelfReport} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={fatigueSeverity === 'MILD'}
                onClick={() => setFatigueSeverity('MILD')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  fatigueSeverity === 'MILD'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                Mệt nhẹ / Giảm tập trung
              </button>
              <button
                type="button"
                aria-pressed={fatigueSeverity === 'HIGH'}
                onClick={() => setFatigueSeverity('HIGH')}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  fatigueSeverity === 'HIGH'
                    ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                Rất buồn ngủ / Cần thay ca
              </button>
            </div>

            <textarea
              rows={3}
              aria-label="Mô tả cảm nhận mệt mỏi chủ quan"
              value={fatigueNote}
              onChange={(e) => setFatigueNote(e.target.value)}
              placeholder="Mô tả nhanh cảm nhận (VD: mỏi mắt sau 2 giờ theo dõi bảng thông số, cần nghỉ 10 phút)..."
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-xs"
            />

            <button
              type="submit"
              className="w-full rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-500"
            >
              Ghi nhận tự báo mệt mỏi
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
          <h3 className="text-sm font-bold">Cấu hình lịch nghỉ linh hoạt theo ca trực</h3>
        </div>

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
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          <label className="vigil-card-elevated p-3.5 block">
            <div className="flex justify-between font-semibold">
              <span>Chu kỳ làm việc dự kiến</span>
              <span className="font-mono-tabular text-cyan-600 dark:text-cyan-400">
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
              <span>Thời lượng nghỉ gợi ý</span>
              <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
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
              className="mt-2.5 w-full accent-emerald-500"
            />
          </label>

          <label className="vigil-card-elevated p-3.5 block">
            <div className="flex justify-between font-semibold">
              <span>Nhắc chuẩn bị trước khi nghỉ</span>
              <span className="font-mono-tabular text-amber-600 dark:text-amber-400">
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
              className="mt-2.5 w-full accent-amber-500"
            />
          </label>
        </div>
      </div>

      {/* Rest Log Table */}
      <div className="vigil-card p-5">
        <h3 className="text-sm font-bold mb-3">Nhật ký các lần nghỉ ({restLogs.length})</h3>
        {restLogs.length === 0 ? (
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chưa có phiên nghỉ nào được ghi nhận trong phiên này. Hoàn tất bàn giao 4/4 để bắt đầu
            nghỉ phục hồi an toàn.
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
                  <th className="py-2 pr-3 font-semibold">Trạng thái phục hồi</th>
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
                          Đã xác nhận phục hồi ({log.readinessScore ?? '≥3'}/5)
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
