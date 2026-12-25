import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { WebcamMonitorCard } from '../components/common/WebcamMonitorCard';
import { StatusActionBanner } from '../components/dashboard/StatusActionBanner';
import { ShiftClockPanel } from '../components/dashboard/ShiftClockPanel';
import { ShiftStrip } from '../components/dashboard/ShiftStrip';
import { SummaryCardsGrid } from '../components/dashboard/SummaryCardsGrid';
import { TelemetryChartsPanel } from '../components/dashboard/TelemetryChartsPanel';
import { EventLogTable } from '../components/dashboard/EventLogTable';
import type { HandoverStage } from '../types/vigil';
import { getOperationalGuidance } from '../engine/operationalGuidance';

const HANDOVER_STAGE_LABELS: Record<HandoverStage, string> = {
  IDLE: 'Chưa mở yêu cầu',
  RISK_DETECTED: 'Bước 1/7 · Phát hiện nguy cơ',
  SUPPORT_REQUESTED: 'Bước 2/7 · Yêu cầu hỗ trợ',
  AWAITING_PEER: 'Bước 3/7 · Đang chờ đồng nghiệp xác nhận',
  CHECKLIST_IN_PROGRESS: 'Bước 4/7 · Đang kiểm tra danh sách 4 hạng mục',
  HANDOVER_COMPLETED: 'Bước 5/7 · Đã bàn giao vị trí — đủ điều kiện nghỉ',
  RESTING: 'Bước 6/7 · Đang nghỉ ngơi phục hồi',
  READINESS_CHECK: 'Bước 7/7 · Đánh giá lại trước khi quay lại ca',
  NEEDS_MORE_REST: 'Nhánh nghỉ thêm · Chưa đủ tỉnh táo quay lại ca',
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
  } = useVigil();

  const [techExpanded, setTechExpanded] = useState(false);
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

  return (
    <div className="space-y-5">
      {/* 1. What is happening now + what to do, beside the shift clocks */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <StatusActionBanner />
        <ShiftClockPanel />
      </div>

      {/* 2. How the shift has gone so far */}
      <ShiftStrip />

      {/* 3. Main Monitoring Area: 7-col Camera + 5-col Operational Guidance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WebcamMonitorCard />
        </div>

        {/* Operational Guidance Panel (5 cols) — concise, non-duplicative actions */}
        <aside
          aria-label="Hướng dẫn xử lý và tiến độ hỗ trợ"
          className="vigil-card lg:col-span-5 p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold">Hướng dẫn hành động tiếp theo</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
                {guidance.recommendedAction}
              </p>
            </div>

            {/* Active Handover Progress Block (when a request exists) */}
            {activeHandover ? (
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/8 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-800 dark:text-cyan-300">
                    <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Tiến độ hỗ trợ / bàn giao
                  </span>
                  <span className="font-mono-tabular text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                    Checklist {checkedCount}/4
                  </span>
                </div>
                <p className="text-sm font-medium">
                  {HANDOVER_STAGE_LABELS[activeHandover.stage]}
                </p>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Người tiếp nhận:{' '}
                  <strong className="text-[var(--vigil-text)]">
                    {activeHandover.peerName || 'Chưa có người tiếp nhận (không tự hoàn thành)'}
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
              <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Báo cáo chủ quan của người trực</span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--vigil-text-muted)]">
                  Nếu bạn cảm thấy rất buồn ngủ bất kể chỉ báo camera hiện tại (kể cả GREEN hay
                  GRAY), hãy tự báo ngay để hệ thống ưu tiên hỗ trợ và bàn giao.
                </p>
                {selfReportedFatigue?.severity === 'HIGH' ? (
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Đã ghi nhận tự báo rất buồn ngủ — hãy nhấn &ldquo;Yêu cầu bàn giao ngay&rdquo;
                    ở dải trạng thái phía trên.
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
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-amber-500/45 bg-amber-500/12 px-3 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-500/20"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Tự báo rất buồn ngủ
                  </button>
                )}
              </div>
            )}

            {/* Collapsible Detailed Technical Parameters (keeps main view uncluttered) */}
            {!presentationMode && (
              <div className="rounded-lg border border-[var(--vigil-border)]">
                <button
                  type="button"
                  onClick={() => setTechExpanded((v) => !v)}
                  aria-expanded={techExpanded}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-semibold hover:bg-slate-500/5"
                >
                  <span>Thông số kỹ thuật chi tiết</span>
                  {techExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                  )}
                </button>
                {techExpanded && (
                  <div className="border-t border-[var(--vigil-border)] px-3.5 py-3 space-y-2.5 text-xs">
                    <div className="grid grid-cols-2 gap-2 font-mono-tabular">
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">EAR: </span>
                        <strong>{hasValidSample && currentSample ? currentSample.ear.toFixed(3) : 'Chưa đo'}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">MAR: </span>
                        <strong>{hasValidSample && currentSample ? currentSample.mar.toFixed(3) : 'Chưa đo'}</strong>
                      </div>
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">PERCLOS: </span>
                        <strong>
                          {hasValidSample && currentSample
                            ? `${currentSample.perclos.toFixed(1)}%`
                            : 'Chưa đo'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">Chớp mắt: </span>
                        <strong>
                          {hasValidSample && currentSample
                            ? `${currentSample.blinkRatePerMin.toFixed(1)}/p`
                            : 'Chưa đo'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">Tư thế đầu (Pitch): </span>
                        <strong>
                          {hasValidSample && currentSample
                            ? `${currentSample.headPose.pitch.toFixed(1)}°`
                            : 'Chưa đo'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[var(--vigil-text-muted)]">Độ tin cậy điểm mặt: </span>
                        <strong>
                          {hasValidSample && currentSample
                            ? `${Math.round(currentSample.trackingConfidence * 100)}%`
                            : 'Chưa đo'}
                        </strong>
                      </div>
                    </div>
                    <p className="text-[0.75rem] leading-relaxed text-[var(--vigil-text-muted)]">
                      Lưu ý: Độ tin cậy bám điểm đặc trưng khuôn mặt chỉ phản ánh chất lượng ảnh,
                      không đồng nghĩa độ chính xác chẩn đoán buồn ngủ.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="border-t border-[var(--vigil-border)] pt-3 text-sm text-[var(--vigil-text-muted)]">
            Không sử dụng màu sắc làm tín hiệu duy nhất · Tắt còi không xóa trạng thái RED hay đóng
            yêu cầu hỗ trợ.
          </p>
        </aside>
      </div>

      <SummaryCardsGrid />

      {/* 4. Three Small Synchronized Telemetry Charts (EAR, MAR, PERCLOS %) */}
      <TelemetryChartsPanel
        telemetryHistory={telemetryHistory}
        thresholds={settings.thresholds}
        baselineEar={baseline?.alertEar ?? null}
      />

      {/* 5. Structured 6-Column Filterable Event Log Table */}
      <EventLogTable eventLogs={eventLogs} onNavigate={setActivePage} />
    </div>
  );
};
