import React, { useState } from 'react';
import {
  BellRing,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';

export const SummaryCardsGrid: React.FC = () => {
  const {
    operationMode,
    cameraStatus,
    currentSample,
    sessionAlertCount,
    supportRequestCount,
    alertEvaluation,
    activeHandover,
    presentationMode,
  } = useVigil();

  const [detailsOpen, setDetailsOpen] = useState(false);

  const hasValidSample = Boolean(
    currentSample && currentSample.qualityStatus === 'GOOD' && currentSample.faceDetected,
  );

  const cameraSummaryValue =
    operationMode === 'DEMO'
      ? currentSample?.qualityStatus === 'GOOD'
        ? 'Mô phỏng · Tốt'
        : 'Mô phỏng · Thiếu dữ liệu'
      : cameraStatus === 'ACTIVE'
        ? hasValidSample
          ? 'Đang nhận hình · Tốt'
          : 'Đang nhận hình · Kém'
        : cameraStatus === 'REQUESTING'
          ? 'Đang xin quyền'
          : cameraStatus === 'INITIALIZING'
            ? 'Đang khởi tạo AI'
            : cameraStatus === 'DENIED'
              ? 'Bị từ chối quyền'
              : cameraStatus === 'ERROR'
                ? 'Lỗi khởi tạo'
                : 'Camera đang tắt';

  const cameraSummarySub =
    hasValidSample && currentSample
      ? `Tin cậy điểm mặt: ${Math.round(currentSample.trackingConfidence * 100)}% (≠ accuracy ngủ gật)`
      : 'Chưa đo điểm mặt · không lưu ảnh/video.';

  return (
    <section aria-label="Chất lượng dữ liệu và số lượt trong phiên" className="space-y-2.5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Card 3: Camera & Data Quality */}
        <div className="vigil-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-sm font-medium text-[var(--vigil-text-muted)]">
            <span>Camera &amp; chất lượng dữ liệu</span>
            <Camera
              className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="text-xl font-bold tracking-tight leading-snug">{cameraSummaryValue}</div>
          <p className="text-sm text-[var(--vigil-text-muted)]">{cameraSummarySub}</p>
        </div>

        {/* Card 4: Session Alerts & Support Requests (honest total-in-session label) */}
        <div className="vigil-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-sm font-medium text-[var(--vigil-text-muted)]">
            <span>Lượt cảnh báo &amp; hỗ trợ (phiên)</span>
            <BellRing className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="font-mono-tabular text-2xl font-bold tracking-tight">
            {sessionAlertCount}{' '}
            <span className="text-sm font-normal text-[var(--vigil-text-muted)]">cảnh báo</span> ·{' '}
            {supportRequestCount}{' '}
            <span className="text-sm font-normal text-[var(--vigil-text-muted)]">hỗ trợ</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--vigil-text-muted)]">
            <span className="truncate">Tổng lượt ghi nhận trong phiên</span>
            {!presentationMode && (
              <button
                type="button"
                onClick={() => setDetailsOpen((v) => !v)}
                aria-expanded={detailsOpen}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 font-semibold text-cyan-700 dark:text-cyan-400 hover:underline"
              >
                <span>{detailsOpen ? 'Ẩn phụ' : 'Chi tiết'}</span>
                {detailsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Optional Secondary Metrics Expander */}
      {detailsOpen && !presentationMode && (
        <div className="vigil-card-elevated px-4 py-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div>
            <span className="text-[var(--vigil-text-muted)]">Chỉ báo vượt ngưỡng bản mẫu: </span>
            <strong className="font-mono-tabular">{alertEvaluation.activeIndicatorsCount}</strong>
          </div>
          <div>
            <span className="text-[var(--vigil-text-muted)]">Lượt lọc lặp YELLOW (cooldown): </span>
            <strong className="font-mono-tabular">{alertEvaluation.suppressedYellowCount}</strong>
          </div>
          <div>
            <span className="text-[var(--vigil-text-muted)]">Phiếu bàn giao đang mở: </span>
            <strong>
              {activeHandover
                ? `${activeHandover.stage} (${activeHandover.peerName || 'Chờ người nhận'})`
                : 'Không có'}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
};
