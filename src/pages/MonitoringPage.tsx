import React from 'react';
import {
  Compass,
  Eye,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import { resolveEarLimit } from '../engine/cvMetrics';
import { useVigil } from '../store/VigilContext';
import { useVigilClock } from '../store/ClockContext';
import { WebcamMonitorCard } from '../components/common/WebcamMonitorCard';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { Disclosure } from '../components/common/Disclosure';
import { InfoTooltip } from '../components/common/InfoTooltip';
import { StatusBadge } from '../components/common/StatusBadge';

export const MonitoringPage: React.FC = () => {
  const {
    operationMode,
    cameraStatus,
    currentSample,
    alertEvaluation,
    baseline,
    liveBaseline,
    demoBaseline,
    isCalibrating,
    calibrationProgress,
    startCalibration,
    cancelCalibration,
    clearBaseline,
    settings,
    mediaPipeStatus,
    switchToDemoMode,
  } = useVigil();
  const { now } = useVigilClock();

  // Sample-level provenance (NEVER blindly inferred from screen mode!)
  const sampleProvenance = currentSample?.provenance ?? null;
  const sampleAgeSec =
    currentSample && currentSample.timestamp
      ? Math.max(0, Math.round((now - currentSample.timestamp) / 1000))
      : null;
  const isStaleLiveSample = Boolean(
    operationMode === 'LIVE' && sampleAgeSec !== null && sampleAgeSec > 5,
  );

  // Active mode-isolated baseline threshold
  const earLimitNum = resolveEarLimit(
    baseline,
    settings.thresholds,
    operationMode === 'LIVE' ? 'LIVE_PROTOTYPE' : 'DEMO',
  );
  const earThresholdActive = earLimitNum.toFixed(3);

  const hasValidSample = Boolean(
    currentSample &&
      currentSample.qualityStatus === 'GOOD' &&
      currentSample.faceDetected &&
      !isStaleLiveSample,
  );

  const faceDetectionLabel =
    !currentSample || isStaleLiveSample
      ? 'Chưa đo'
      : currentSample.provenance === 'DEMO'
        ? currentSample.faceDetected
          ? 'Mô phỏng'
          : 'Không thấy (DEMO)'
        : cameraStatus === 'ACTIVE' && currentSample.faceDetected
          ? 'Có'
          : 'Không thấy mặt';

  const earColorClass =
    !hasValidSample || !currentSample
      ? 'text-[var(--vigil-text-muted)]'
      : currentSample.ear < earLimitNum
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-cyan-600 dark:text-cyan-400';

  const marColorClass =
    !hasValidSample || !currentSample
      ? 'text-[var(--vigil-text-muted)]'
      : currentSample.mar >= settings.thresholds.marYawnThreshold
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-[var(--vigil-text)]';

  const closureColorClass =
    !hasValidSample || !currentSample
      ? 'text-[var(--vigil-text-muted)]'
      : currentSample.eyeClosureDurationSec >= settings.thresholds.redClosureSec
        ? 'text-red-600 dark:text-red-400'
        : currentSample.eyeClosureDurationSec >= settings.thresholds.yellowClosureSec
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-[var(--vigil-text)]';

  const perclosColorClass =
    !hasValidSample || !currentSample
      ? 'text-[var(--vigil-text-muted)]'
      : currentSample.perclos >= settings.thresholds.redPerclosPct
        ? 'text-red-600 dark:text-red-400'
        : currentSample.perclos >= settings.thresholds.yellowPerclosPct
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-emerald-600 dark:text-emerald-400';

  const perclosBarClass =
    !hasValidSample || !currentSample
      ? 'bg-slate-500'
      : currentSample.perclos >= settings.thresholds.redPerclosPct
        ? 'bg-red-500'
        : currentSample.perclos >= settings.thresholds.yellowPerclosPct
          ? 'bg-amber-500'
          : 'bg-emerald-500';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7 space-y-4">
          <WebcamMonitorCard />

          {/* Data Quality, Sample Provenance & Freshness Card */}
          <div className="vigil-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <h3 className="text-sm font-bold">Chất lượng dữ liệu</h3>
              </div>
              <StatusBadge
                level={alertEvaluation.level}
                size="sm"
                label={alertEvaluation.cause ? alertEvaluation.title : undefined}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Phát hiện mặt</div>
                <div className="mt-1 font-bold leading-snug">{faceDetectionLabel}</div>
              </div>
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Độ sáng</div>
                <div className="mt-1 font-mono-tabular font-bold">
                  {currentSample ? `${currentSample.brightness} / 255` : 'Chưa đo'}
                </div>
                <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                  {sampleAgeSec !== null ? `${sampleAgeSec}s trước` : 'Không có mẫu'}
                </div>
              </div>
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Bám điểm mặt</div>
                <div className="mt-1 font-mono-tabular font-bold">
                  {hasValidSample && currentSample
                    ? `${Math.round(currentSample.trackingConfidence * 100)}%`
                    : 'Chưa đo'}
                </div>
                <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                  không phải độ chính xác
                </div>
              </div>
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Camera / Engine</div>
                <div className="mt-1 font-bold">
                  {operationMode === 'DEMO'
                    ? 'Mô phỏng DEMO'
                    : cameraStatus === 'DENIED'
                      ? 'Từ chối quyền'
                      : cameraStatus === 'ERROR'
                        ? 'Lỗi khởi tạo'
                        : mediaPipeStatus === 'READY'
                          ? 'MediaPipe Cục bộ'
                          : mediaPipeStatus === 'LOADING'
                            ? 'Đang tải cục bộ...'
                            : mediaPipeStatus === 'UNAVAILABLE'
                              ? 'Không khả dụng'
                              : 'Chờ kích hoạt'}
                </div>
              </div>
            </div>

            {!alertEvaluation.cause &&
              (!currentSample || currentSample.qualityStatus !== 'GOOD' || isStaleLiveSample) && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-500/40 bg-slate-500/10 p-3 text-xs">
                <ShieldAlert className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[var(--vigil-text)]">
                    GRAY:
                  </strong>{' '}
                  <span className="text-[var(--vigil-text-muted)]">
                    {currentSample?.qualityReason ??
                      alertEvaluation.dataQualityReason ??
                      'Chưa có tín hiệu camera hợp lệ.'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Head Pose Estimation */}
          <div className="vigil-card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Compass className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <span>Tư thế đầu</span>
              </div>
              <InfoTooltip text="Pitch âm cho thấy đầu cúi/gật xuống; Yaw lớn cho thấy quay đầu sang ngang; Roll cho thấy nghiêng đầu." />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular text-xs">
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Gật</div>
                <div className="mt-0.5 text-sm font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.headPose.pitch.toFixed(1)}°`
                    : 'Chưa đo'}
                </div>
              </div>
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Quay</div>
                <div className="mt-0.5 text-sm font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.headPose.yaw.toFixed(1)}°`
                    : 'Chưa đo'}
                </div>
              </div>
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">Nghiêng</div>
                <div className="mt-0.5 text-sm font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.headPose.roll.toFixed(1)}°`
                    : 'Chưa đo'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Detailed Biometrics + Strictly Isolated Baselines */}
        <div className="xl:col-span-5 space-y-5">
          {/* Detailed Indicators */}
          <div className="vigil-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <h3 className="text-sm font-bold">Chỉ báo mắt và miệng</h3>
              </div>
              {sampleProvenance ? (
                <ProvenanceBadge provenance={sampleProvenance} compact />
              ) : (
                <span className="rounded border border-slate-500/35 bg-slate-500/10 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:text-slate-300">
                  Chưa có mẫu
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Độ mở mắt (EAR)</span>
                  <InfoTooltip text="Eye Aspect Ratio tính từ 6 điểm quanh mỗi mắt. Giá trị giảm mạnh khi mí mắt khép lại." />
                </div>
                <div className={`mt-1.5 font-mono-tabular text-2xl font-bold ${earColorClass}`}>
                  {hasValidSample && currentSample ? currentSample.ear.toFixed(3) : 'Chưa đo'}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Ngưỡng &lt; {earThresholdActive}
                </div>
              </div>

              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Độ mở miệng (MAR)</span>
                  <InfoTooltip text="Mouth Aspect Ratio ước lượng độ mở miệng hỗ trợ phát hiện ngáp. Một lần ngáp đơn lẻ KHÔNG kích hoạt cảnh báo đỏ." />
                </div>
                <div className={`mt-1.5 font-mono-tabular text-2xl font-bold ${marColorClass}`}>
                  {hasValidSample && currentSample ? currentSample.mar.toFixed(3) : 'Chưa đo'}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Ngưỡng ≥ {settings.thresholds.marYawnThreshold}
                </div>
              </div>

              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Nhắm mắt</span>
                  <InfoTooltip text="Thời gian liên tục độ mở mắt dưới ngưỡng tham chiếu. Kết hợp với các chỉ báo khác để phân biệt chớp mắt bình thường và nhắm mắt kéo dài." />
                </div>
                <div className={`mt-1.5 font-mono-tabular text-2xl font-bold ${closureColorClass}`}>
                  {hasValidSample && currentSample
                    ? `${currentSample.eyeClosureDurationSec.toFixed(2)}s`
                    : 'Chưa đo'}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Y ≥ {settings.thresholds.yellowClosureSec}s · R ≥{' '}
                  {settings.thresholds.redClosureSec}s
                </div>
              </div>

              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Chớp mắt</span>
                  <InfoTooltip text="Số lần chớp mắt trên phút trong cửa sổ trượt 60 giây." />
                </div>
                <div className="mt-1.5 font-mono-tabular text-2xl font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.blinkRatePerMin.toFixed(1)}`
                    : 'Chưa đo'}
                  {hasValidSample && currentSample && (
                    <span className="ml-1 text-xs font-normal text-[var(--vigil-text-muted)]">
                      /phút
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Thường 12–22
                </div>
              </div>

              <div className="vigil-card-elevated p-3 col-span-2">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Khép mắt (PERCLOS)</span>
                  <InfoTooltip text="Tỷ lệ phần trăm khung hình có độ khép mắt vượt ngưỡng trong cửa sổ trượt 60 giây. Chỉ dùng làm chỉ báo nghiên cứu học thuật." />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className={`font-mono-tabular text-2xl font-bold ${perclosColorClass}`}>
                    {hasValidSample && currentSample
                      ? `${currentSample.perclos.toFixed(1)}%`
                      : 'Chưa đo'}
                  </span>
                  <span className="text-xs text-[var(--vigil-text-muted)]">
                    Y ≥ {settings.thresholds.yellowPerclosPct}% · R ≥{' '}
                    {settings.thresholds.redPerclosPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${perclosBarClass}`}
                    style={{
                      width: `${hasValidSample && currentSample ? Math.min(100, currentSample.perclos) : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Strictly Isolated Personal Baseline Calibration Card */}
          <div className="vigil-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <h3 className="text-sm font-bold">Đường cơ sở cá nhân</h3>
              </div>
              {baseline && <ProvenanceBadge provenance={baseline.provenance} compact />}
            </div>

            <p className="text-sm text-[var(--vigil-text-muted)]">
              DEMO và camera thật dùng hai đường cơ sở riêng. Chỉ hiệu chỉnh khi đang tỉnh táo.
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <div className="vigil-card-elevated p-3 space-y-1">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Camera thật (LIVE)
                </div>
                {liveBaseline ? (
                  <div className="font-mono-tabular text-[var(--vigil-text)]">
                    EAR: <strong>{liveBaseline.alertEar.toFixed(3)}</strong> · Pitch:{' '}
                    <strong>{liveBaseline.neutralPitch}°</strong> ({liveBaseline.sampleCount} khung)
                  </div>
                ) : (
                  <div className="text-[var(--vigil-text-muted)]">Chưa hiệu chỉnh từ camera thật</div>
                )}
              </div>

              <div className="vigil-card-elevated p-3 space-y-1">
                <div className="font-semibold text-cyan-700 dark:text-cyan-300">
                  Mô phỏng (DEMO)
                </div>
                {demoBaseline ? (
                  <div className="font-mono-tabular text-[var(--vigil-text)]">
                    EAR: <strong>{demoBaseline.alertEar.toFixed(3)}</strong> · Pitch:{' '}
                    <strong>{demoBaseline.neutralPitch}°</strong>
                  </div>
                ) : (
                  <div className="text-[var(--vigil-text-muted)]">Chưa hiệu chỉnh</div>
                )}
              </div>
            </div>


            {isCalibrating && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Đang lấy mẫu ({operationMode})...</span>
                  <span className="font-mono-tabular">{calibrationProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
                  <div
                    className="h-full rounded-full bg-cyan-500 transition-all duration-200"
                    style={{ width: `${calibrationProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!isCalibrating ? (
                <button
                  type="button"
                  onClick={startCalibration}
                  disabled={operationMode === 'STANDBY' || (operationMode === 'LIVE' && cameraStatus !== 'ACTIVE')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-45 dark:bg-cyan-500 dark:text-slate-950"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {operationMode === 'DEMO'
                    ? 'Hiệu chỉnh thử (DEMO)'
                    : 'Hiệu chỉnh camera thật'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cancelCalibration}
                  className="rounded-lg border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10"
                >
                  Hủy hiệu chỉnh
                </button>
              )}

              {baseline && (
                <button
                  type="button"
                  onClick={() => clearBaseline('ACTIVE')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] px-3 py-2 text-xs font-medium text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Xóa
                </button>
              )}

              {operationMode === 'STANDBY' && (
                <button
                  type="button"
                  onClick={() => switchToDemoMode('alert')}
                  className="rounded-lg border border-cyan-500/40 px-3 py-2 text-xs font-semibold text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/10"
                >
                  Thử bằng DEMO
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Prototype Threshold Transparency Table */}
      <Disclosure title="Ngưỡng bản mẫu" hint="Chưa kiểm định">
        <p className="mb-3 max-w-[70ch] text-sm text-[var(--vigil-text-muted)]">
          Một chỉ báo đơn lẻ không đủ để kết luận ai đó buồn ngủ. Độ bám điểm mặt không phải độ chính
          xác phát hiện ngủ gật.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-4 font-semibold">Chỉ báo</th>
                <th className="py-2 pr-4 font-semibold">YELLOW</th>
                <th className="py-2 pr-4 font-semibold">RED</th>
                <th className="py-2 font-semibold">Giới hạn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
              <tr>
                <td className="py-2.5 pr-4 font-semibold">EAR (Eye Aspect Ratio)</td>
                <td className="py-2.5 pr-4 font-mono-tabular">
                  &lt; {earThresholdActive} ({Math.round(settings.thresholds.earClosureRatioOfBaseline * 100)}% baseline)
                </td>
                <td className="py-2.5 pr-4 font-mono-tabular">Kết hợp nhắm mắt kéo dài</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Đổi theo dáng mắt, kính và góc camera.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Thời gian nhắm mắt</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.yellowClosureSec}s</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.redClosureSec}s (kèm chỉ báo phụ)</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Chưa kiểm chứng trên người trực thật.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">PERCLOS (Nghiên cứu)</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.yellowPerclosPct}%</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.redPerclosPct}%</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Đo trong 60 giây; nhạy với kính và thiếu sáng.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">MAR &amp; Tư thế đầu (Pitch)</td>
                <td className="py-2.5 pr-4 font-mono-tabular">
                  MAR ≥ {settings.thresholds.marYawnThreshold} · Pitch ≤ {settings.thresholds.headNodPitchDeg}°
                </td>
                <td className="py-2.5 pr-4 font-mono-tabular">Hội tụ cùng mắt/PERCLOS</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Một lần ngáp hoặc cúi đọc sẽ bị lọc bỏ.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Disclosure>
    </div>
  );
};
