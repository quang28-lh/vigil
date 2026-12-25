import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Eye,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { useVigilClock } from '../store/ClockContext';
import { WebcamMonitorCard } from '../components/common/WebcamMonitorCard';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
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
  const earLimitNum = baseline
    ? baseline.alertEar * settings.thresholds.earClosureRatioOfBaseline
    : settings.thresholds.earAbsoluteFallback;
  const earThresholdActive = earLimitNum.toFixed(3);

  const hasValidSample = Boolean(
    currentSample &&
      currentSample.qualityStatus === 'GOOD' &&
      currentSample.faceDetected &&
      !isStaleLiveSample,
  );

  const faceDetectionLabel =
    !currentSample || isStaleLiveSample
      ? 'Chưa đo (không có mẫu hiện hành)'
      : currentSample.provenance === 'DEMO'
        ? currentSample.faceDetected
          ? 'Mô phỏng DEMO (không phải camera thật)'
          : 'Không phát hiện (DEMO)'
        : cameraStatus === 'ACTIVE' && currentSample.faceDetected
          ? 'Có (1 khuôn mặt cục bộ)'
          : 'Không phát hiện khuôn mặt';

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
                <h3 className="text-sm font-bold">Chất lượng dữ liệu, nguồn mẫu &amp; độ mới</h3>
              </div>
              <StatusBadge level={alertEvaluation.level} size="sm" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Phát hiện mặt</div>
                <div className="mt-1 font-bold leading-snug">{faceDetectionLabel}</div>
              </div>
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Độ sáng &amp; độ mới</div>
                <div className="mt-1 font-mono-tabular font-bold">
                  {currentSample ? `${currentSample.brightness} / 255` : 'Chưa đo'}
                </div>
                <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                  {sampleAgeSec !== null ? `Mẫu cách đây ${sampleAgeSec}s` : 'Không có mẫu'}
                </div>
              </div>
              <div className="vigil-card-elevated p-3">
                <div className="text-[var(--vigil-text-muted)]">Tin cậy bám điểm mặt</div>
                <div className="mt-1 font-mono-tabular font-bold">
                  {hasValidSample && currentSample
                    ? `${Math.round(currentSample.trackingConfidence * 100)}%`
                    : 'Chưa đo'}
                </div>
                <div className="mt-0.5 text-[0.75rem] text-[var(--vigil-text-muted)]">
                  ≠ accuracy ngủ gật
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

            {(!currentSample || currentSample.qualityStatus !== 'GOOD' || isStaleLiveSample) && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-500/40 bg-slate-500/10 p-3 text-xs">
                <ShieldAlert className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[var(--vigil-text)]">
                    Trạng thái KHÔNG ĐỦ DỮ LIỆU (GRAY):
                  </strong>{' '}
                  <span className="text-[var(--vigil-text-muted)]">
                    {currentSample?.qualityReason ??
                      alertEvaluation.dataQualityReason ??
                      'Chưa có tín hiệu camera hợp lệ — mọi chỉ số sinh trắc hiển thị "Chưa đo".'}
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
                <span>Ước lượng tư thế đầu (Head Pose)</span>
              </div>
              <InfoTooltip text="Pitch âm cho thấy đầu cúi/gật xuống; Yaw lớn cho thấy quay đầu sang ngang; Roll cho thấy nghiêng đầu." />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular text-xs">
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">PITCH (Gật)</div>
                <div className="mt-0.5 text-sm font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.headPose.pitch.toFixed(1)}°`
                    : 'Chưa đo'}
                </div>
              </div>
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">YAW (Quay)</div>
                <div className="mt-0.5 text-sm font-bold">
                  {hasValidSample && currentSample
                    ? `${currentSample.headPose.yaw.toFixed(1)}°`
                    : 'Chưa đo'}
                </div>
              </div>
              <div className="rounded-md bg-[var(--vigil-surface)] p-2 border border-[var(--vigil-border)]">
                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">ROLL (Nghiêng)</div>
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
                <h3 className="text-sm font-bold">Chi tiết các chỉ báo thị giác</h3>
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
                  <span>EAR (Độ mở mắt)</span>
                  <InfoTooltip text="Eye Aspect Ratio tính từ 6 điểm quanh mỗi mắt. Giá trị giảm mạnh khi mí mắt khép lại." />
                </div>
                <div className={`mt-1.5 font-mono-tabular text-2xl font-bold ${earColorClass}`}>
                  {hasValidSample && currentSample ? currentSample.ear.toFixed(3) : 'Chưa đo'}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Ngưỡng bản mẫu: &lt; {earThresholdActive}
                </div>
              </div>

              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>MAR (Khẩu độ miệng)</span>
                  <InfoTooltip text="Mouth Aspect Ratio ước lượng độ mở miệng hỗ trợ phát hiện ngáp. Một lần ngáp đơn lẻ KHÔNG kích hoạt cảnh báo đỏ." />
                </div>
                <div className={`mt-1.5 font-mono-tabular text-2xl font-bold ${marColorClass}`}>
                  {hasValidSample && currentSample ? currentSample.mar.toFixed(3) : 'Chưa đo'}
                </div>
                <div className="mt-1 text-xs text-[var(--vigil-text-muted)]">
                  Ngưỡng bản mẫu: ≥ {settings.thresholds.marYawnThreshold}
                </div>
              </div>

              <div className="vigil-card-elevated p-3">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>Thời gian nhắm mắt</span>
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
                  <span>Tần suất chớp mắt</span>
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
                  Tham khảo: 12–22/phút
                </div>
              </div>

              <div className="vigil-card-elevated p-3 col-span-2">
                <div className="flex items-center justify-between text-xs text-[var(--vigil-text-muted)]">
                  <span>PERCLOS (Chỉ báo nghiên cứu chưa kiểm định)</span>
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
                <h3 className="text-sm font-bold">Đường cơ sở cá nhân (Tách biệt DEMO / LIVE)</h3>
              </div>
              {baseline && <ProvenanceBadge provenance={baseline.provenance} compact />}
            </div>

            <div className="rounded-lg border border-transparent bg-[var(--vigil-surface-elevated)] p-3 text-xs leading-relaxed text-[var(--vigil-text-muted)]">
              <strong>Quy tắc an toàn &amp; tách nguồn:</strong> Đường cơ sở hiệu chỉnh trong chế độ{' '}
              <strong>DEMO</strong> chỉ áp dụng cho DEMO và <strong>tuyệt đối không</strong> chuyển
              thành đường cơ sở của camera thật (<strong>LIVE</strong>). Chỉ hiệu chỉnh khi đang
              tỉnh táo; KHÔNG cố nhắm mắt lâu hay tự gây thiếu ngủ.
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <div className="vigil-card-elevated p-3 space-y-1">
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Baseline Camera thật (LIVE)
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
                  Baseline Mô phỏng (DEMO)
                </div>
                {demoBaseline ? (
                  <div className="font-mono-tabular text-[var(--vigil-text)]">
                    EAR: <strong>{demoBaseline.alertEar.toFixed(3)}</strong> · Pitch:{' '}
                    <strong>{demoBaseline.neutralPitch}°</strong> (chỉ dùng cho DEMO)
                  </div>
                ) : (
                  <div className="text-[var(--vigil-text-muted)]">Chưa hiệu chỉnh thử trong DEMO</div>
                )}
              </div>
            </div>

            {baseline && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Đang áp dụng đường cơ sở{' '}
                  {baseline.provenance === 'LIVE_PROTOTYPE' ? 'Camera trực tiếp' : 'Mô phỏng DEMO'}.
                </span>
              </div>
            )}

            {isCalibrating && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Đang lấy mẫu trạng thái tỉnh táo ({operationMode})...</span>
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
                    : 'Hiệu chỉnh đường cơ sở Camera thật'}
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
                  Xóa baseline hiện tại
                </button>
              )}

              {operationMode === 'STANDBY' && (
                <button
                  type="button"
                  onClick={() => switchToDemoMode('alert')}
                  className="rounded-lg border border-cyan-500/40 px-3 py-2 text-xs font-semibold text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/10"
                >
                  Dùng chế độ DEMO để hiệu chỉnh thử
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Prototype Threshold Transparency Table */}
      <div className="vigil-card p-5">
        <div className="flex items-start gap-2.5 mb-3">
          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold">
              Bảng ngưỡng thử nghiệm của bản mẫu (Chưa kiểm định thực địa / Chưa có số liệu accuracy ngủ gật)
            </h3>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Tuyệt đối không suy luận một người chắc chắn đang buồn ngủ chỉ dựa trên một chỉ báo
              đơn lẻ, và không đồng nhất độ tin cậy bám điểm mặt MediaPipe với độ chính xác phát hiện
              ngủ gật đã đo.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-4 font-semibold">Chỉ báo</th>
                <th className="py-2 pr-4 font-semibold">Ngưỡng bản mẫu (YELLOW)</th>
                <th className="py-2 pr-4 font-semibold">Ngưỡng bản mẫu (RED)</th>
                <th className="py-2 font-semibold">Ghi chú giới hạn nghiên cứu</th>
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
                  Khác nhau theo hình dạng mắt, kính cận và góc camera — cần đường cơ sở cá nhân.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Thời gian nhắm mắt</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.yellowClosureSec}s</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.redClosureSec}s (kèm chỉ báo phụ)</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Ngưỡng minh họa học thuật, chưa kiểm chứng trên mẫu người trực thực tế.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">PERCLOS (Nghiên cứu)</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.yellowPerclosPct}%</td>
                <td className="py-2.5 pr-4 font-mono-tabular">≥ {settings.thresholds.redPerclosPct}%</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Đo trên cửa sổ trượt 60s; nhạy với che khuất kính/ánh sáng yếu.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">MAR &amp; Tư thế đầu (Pitch)</td>
                <td className="py-2.5 pr-4 font-mono-tabular">
                  MAR ≥ {settings.thresholds.marYawnThreshold} · Pitch ≤ {settings.thresholds.headNodPitchDeg}°
                </td>
                <td className="py-2.5 pr-4 font-mono-tabular">Hội tụ cùng mắt/PERCLOS</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Một lần ngáp hoặc cúi nhìn tài liệu đơn lẻ bị lọc bỏ để tránh báo nhầm.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
