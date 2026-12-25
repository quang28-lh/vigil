import React from 'react';
import { OctagonAlert } from 'lucide-react';
import { useVigil } from '../../store/VigilContext';

/** Pages that already show the open RED incident with its own buttons */
const PAGES_WITH_OWN_CONTROLS = ['overview', 'alerts'];

/**
 * The sound stops when the signs go away, but an open RED stays on screen until someone handles it.
 * Same steps as the Overview: ACK, and closing only once the current reading is GREEN.
 */
export const AlarmReasonBar: React.FC = () => {
  const {
    activePage,
    activeRedIncident,
    alertEvaluation,
    acknowledgeCurrentAlert,
    resolveActiveRedIncident,
    setActivePage,
  } = useVigil();

  if (
    !activeRedIncident ||
    activeRedIncident.resolvedAt !== null ||
    PAGES_WITH_OWN_CONTROLS.includes(activePage)
  ) {
    return null;
  }

  const time = new Date(activeRedIncident.occurredAt).toLocaleTimeString('vi-VN', {
    hour12: false,
  });
  const isGreenNow = alertEvaluation.level === 'GREEN';

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/50 bg-red-500/10 p-4"
    >
      <p className="flex min-w-0 flex-1 basis-64 items-start gap-2.5 text-sm">
        <OctagonAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
        <span>
          <strong>Cảnh báo RED lúc {time} chưa đóng.</strong>{' '}
          {isGreenNow ? 'Hết dấu hiệu mệt nên còi đã im.' : `Hiện tại: ${alertEvaluation.level}.`}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        {activeRedIncident.acknowledgedAt === null && (
          <button type="button" onClick={() => acknowledgeCurrentAlert()} className="vigil-btn-quiet">
            {alertEvaluation.level === 'RED' ? 'Đã nhận, dừng còi' : 'Đã nhận cảnh báo'}
          </button>
        )}
        {isGreenNow ? (
          <button
            type="button"
            onClick={() =>
              resolveActiveRedIncident('Người trực xác nhận vẫn tỉnh táo, đóng RED khi chỉ báo về GREEN')
            }
            className="vigil-btn-primary"
          >
            Tôi tỉnh táo, đóng cảnh báo
          </button>
        ) : (
          activePage !== 'handover' && (
            <button type="button" onClick={() => setActivePage('handover')} className="vigil-btn-primary">
              Mở trang bàn giao
            </button>
          )
        )}
      </div>
    </div>
  );
};
