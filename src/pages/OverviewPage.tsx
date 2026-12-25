import React from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ClipboardCheck,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { WebcamMonitorCard } from '../components/common/WebcamMonitorCard';
import { StatusActionBanner } from '../components/dashboard/StatusActionBanner';
import { ShiftClockPanel } from '../components/dashboard/ShiftClockPanel';
import { ShiftStrip } from '../components/dashboard/ShiftStrip';
import { Disclosure } from '../components/common/Disclosure';
import { TelemetryChartsPanel } from '../components/dashboard/TelemetryChartsPanel';
import { EventLogTable } from '../components/dashboard/EventLogTable';
import type { HandoverStage } from '../types/vigil';
import { resolveEarLimit } from '../engine/cvMetrics';
import { getOperationalGuidance } from '../engine/operationalGuidance';

const HANDOVER_STAGE_LABELS: Record<HandoverStage, string> = {
  IDLE: 'Chưa mở yêu cầu',
  RISK_DETECTED: 'Bước 1/7 · Phát hiện nguy cơ',
  SUPPORT_REQUESTED: 'Bước 2/7 · Yêu cầu hỗ trợ',
  AWAITING_PEER: 'Bước 3/7 · Chờ đồng nghiệp xác nhận',
  CHECKLIST_IN_PROGRESS: 'Bước 4/7 · Kiểm tra 4 hạng mục',
  HANDOVER_COMPLETED: 'Bước 5/7 · Đã bàn giao, được nghỉ',
  RESTING: 'Bước 6/7 · Đang nghỉ',
  READINESS_CHECK: 'Bước 7/7 · Đánh giá lại',
  NEEDS_MORE_REST: 'Nghỉ thêm · Chưa đủ tỉnh táo',
  ESCALATED_TO_SUPERVISOR: 'Đã báo điều hành phân ca / thay người',
  CANCELLED: 'Đã hủy có lý do',
};

export const OverviewPage: React.FC = () => {
  const {
    currentSample,
    alertEvaluation,
    activeRedIncident,
    telemetryHistory,
    settings,
    baseline,
    activeHandover,
    selfReportedFatigue,
    selfReportFatigue,
    eventLogs,
    setActivePage,
    presentationMode,
    operationMode,
    cameraStatus,
    sessionAlertCount,
    supportRequestCount,
  } = useVigil();

  const guidance = getOperationalGuidance(alertEvaluation, activeRedIncident, selfReportedFatigue);

  const hasValidSample = Boolean(
    currentSample && currentSample.qualityStatus === 'GOOD' && currentSample.faceDetected,
  );

  const checkedCount = activeHandover
    ? [
        activeHandover.checklist.currentStatusConfirmed,
        activeHandover.checklist.unfinishedTasksConfirmed,
        activeHandover.checklist.technicalAlertsChecked,
        activeHandover.checklist.receiverConfirmed,
      ].filter(Boolean).length
    : 0;

  const cameraLabel =
    operationMode === 'DEMO'
      ? hasValidSample
        ? 'Mô phỏng · Tốt'
        : 'Mô phỏng · Thiếu dữ liệu'
      : cameraStatus === 'ACTIVE'
        ? hasValidSample
          ? 'Đang nhận hình · Tốt'
          : 'Đang nhận hình · Kém'
        : cameraStatus === 'REQUESTING'
          ? 'Đang xin quyền'
          : cameraStatus === 'INITIALIZING'
            ? 'Đang khởi tạo'
            : cameraStatus === 'DENIED'
              ? 'Bị từ chối quyền'
              : cameraStatus === 'ERROR'
                ? 'Lỗi khởi tạo'
                : 'Đang tắt';

  const measure = (value: (sample: NonNullable<typeof currentSample>) => string) =>
    hasValidSample && currentSample ? value(currentSample) : 'Chưa đo';

  const technicalRows: [string, string][] = [
    ['EAR (mở mắt)', measure((v) => v.ear.toFixed(3))],
    ['MAR (mở miệng)', measure((v) => v.mar.toFixed(3))],
    ['PERCLOS', measure((v) => `${v.perclos.toFixed(1)}%`)],
    ['Chớp mắt', measure((v) => `${v.blinkRatePerMin.toFixed(1)}/phút`)],
    ['Góc cúi đầu', measure((v) => `${v.headPose.pitch.toFixed(1)}°`)],
    ['Bám điểm mặt', measure((v) => `${Math.round(v.trackingConfidence * 100)}%`)],
  ];

  return (
    <div className="space-y-5">
      {/* 1. What is happening now + what to do, beside the shift clocks */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <StatusActionBanner />
        <ShiftClockPanel />
      </div>

      {/* 2. How the shift has gone so far */}
      <ShiftStrip />

      {/* 3. Camera and next step */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WebcamMonitorCard />
        </div>

        <aside
          aria-label="Hướng dẫn xử lý và tiến độ hỗ trợ"
          className="vigil-card lg:col-span-5 p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold">Việc cần làm</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
                {guidance.level === 'GREEN'
                  ? 'Nghỉ đúng lịch. Tự báo khi thấy mệt.'
                  : guidance.recommendedAction}
              </p>
            </div>

            {/* Active Handover Progress Block (when a request exists) */}
            {activeHandover ? (
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/8 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-800 dark:text-cyan-300">
                    <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Bàn giao
                  </span>
                  <span className="font-mono-tabular text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                    {checkedCount}/4 mục
                  </span>
                </div>
                <p className="text-sm font-medium">
                  {HANDOVER_STAGE_LABELS[activeHandover.stage]}
                </p>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Người tiếp nhận:{' '}
                  <strong className="text-[var(--vigil-text)]">
                    {activeHandover.peerName || 'Chưa có'}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage('handover')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cyan-600 px-3 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Mở phiếu bàn giao
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selfReportedFatigue?.severity === 'HIGH' ? (
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Đã ghi nhận tự báo. Hãy bàn giao ngay.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      selfReportFatigue(
                        'HIGH',
                        'Tự báo rất buồn ngủ trực tiếp từ trang Tổng quan trạm trực.',
                      )
                    }
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/12 px-4 text-sm font-semibold text-amber-900 hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Tự báo rất buồn ngủ
                  </button>
                )}
              </div>
            )}

            <dl className="divide-y divide-[var(--vigil-border-subtle)] text-sm">
              {(
                [
                  ['Camera', cameraLabel],
                  ['Cảnh báo trong phiên', String(sessionAlertCount)],
                  ['Lần gọi hỗ trợ', String(supportRequestCount)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-[var(--vigil-text-muted)]">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {!presentationMode && (
            <Disclosure
              title="Thông số kỹ thuật"
              className="rounded-lg border border-[var(--vigil-border)]"
            >
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {technicalRows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-[var(--vigil-text-muted)]">{k}</dt>
                    <dd className="font-mono-tabular font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </Disclosure>
          )}
        </aside>
      </div>

      {/* 4. Telemetry */}
      <TelemetryChartsPanel
        telemetryHistory={telemetryHistory}
        thresholds={settings.thresholds}
        earLimit={Number(
          resolveEarLimit(
            baseline,
            settings.thresholds,
            operationMode === 'LIVE' ? 'LIVE_PROTOTYPE' : 'DEMO',
          ).toFixed(3),
        )}
      />

      {/* 5. Event log */}
      <EventLogTable eventLogs={eventLogs} onNavigate={setActivePage} />
    </div>
  );
};
