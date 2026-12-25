import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  ScanFace,
  ShieldAlert,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  computeFaceBoundingBox,
} from '../../engine/cvMetrics';
import { ALERT_META } from './StatusBadge';

interface WebcamMonitorCardProps {
  compact?: boolean;
}

export const WebcamMonitorCard: React.FC<WebcamMonitorCardProps> = ({ compact = false }) => {
  const {
    operationMode,
    cameraStatus,
    cameraError,
    videoStream,
    attachVideoElement,
    subscribeLiveLandmarks,
    requestLiveCamera,
    stopLiveCamera,
    switchToDemoMode,
    currentSample,
    alertEvaluation,
    settings,
    updateSettings,
    demoScenario,
    liveBaseline,
    isCalibrating,
    calibrationProgress,
    calibrationFailed,
    startCalibration,
  } = useVigil();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const showLandmarksRef = useRef(settings.showLandmarks);

  useEffect(() => {
    showLandmarksRef.current = settings.showLandmarks;
  }, [settings.showLandmarks]);

  useEffect(() => {
    const video = videoRef.current;
    attachVideoElement(video);
    if (video && videoStream) {
      video.srcObject = videoStream;
      void video.play().catch(() => {
        // ignore autoplay interruption
      });
    } else if (video) {
      video.srcObject = null;
    }
    return () => {
      attachVideoElement(null);
    };
  }, [attachVideoElement, videoStream]);

  // Ref-based landmark canvas rendering (ZERO React re-renders per camera frame)
  useEffect(() => {
    if (operationMode !== 'LIVE' || cameraStatus !== 'ACTIVE') {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    return subscribeLiveLandmarks((landmarks, level) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!landmarks || landmarks.length === 0) return;

      const w = canvas.width;
      const h = canvas.height;
      const accent = ALERT_META[level].accentHex;

      const box = computeFaceBoundingBox(landmarks);
      if (box) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(box.x * w, box.y * h, box.width * w, box.height * h);
      }

      if (showLandmarksRef.current) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
        for (let i = 0; i < landmarks.length; i += 4) {
          const pt = landmarks[i];
          ctx.beginPath();
          ctx.arc(pt.x * w, pt.y * h, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }

        const drawContour = (indices: readonly number[], color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          indices.forEach((idx, i) => {
            const pt = landmarks[idx];
            if (!pt) return;
            if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
            else ctx.lineTo(pt.x * w, pt.y * h);
          });
          ctx.closePath();
          ctx.stroke();
        };
        drawContour(LEFT_EYE_INDICES, accent);
        drawContour(RIGHT_EYE_INDICES, accent);
      }
    });
  }, [cameraStatus, operationMode, subscribeLiveLandmarks]);

  const accentHex = ALERT_META[alertEvaluation.level].accentHex;
  const hasValidSample = Boolean(
    currentSample && currentSample.qualityStatus === 'GOOD' && currentSample.faceDetected,
  );
  const isOccludedDemo = operationMode === 'DEMO' && demoScenario === 'camera_occluded';
  const isRestingDemo = operationMode === 'DEMO' && demoScenario === 'resting';

  // Camera state descriptive title (distinguishing all 6 real states)
  const cameraStateLabel =
    operationMode === 'DEMO'
      ? 'Mô phỏng (DEMO)'
      : cameraStatus === 'REQUESTING'
        ? 'Đang xin quyền camera...'
        : cameraStatus === 'INITIALIZING'
          ? 'Đang khởi tạo...'
          : cameraStatus === 'ACTIVE'
            ? currentSample && !currentSample.faceDetected
              ? 'Camera bật · Mất khuôn mặt'
              : currentSample && currentSample.qualityStatus !== 'GOOD'
                ? 'Camera bật · Hình kém'
                : 'Camera bật'
            : cameraStatus === 'DENIED'
              ? 'Camera bị từ chối'
              : cameraStatus === 'ERROR'
                ? 'Lỗi camera'
                : 'Camera đang tắt';

  // Smooth biometric parameters strictly ONLY for DEMO mode when face is visible
  const earNormalized =
    operationMode === 'DEMO' && hasValidSample && currentSample
      ? Math.max(0.08, Math.min(1, (currentSample.ear - 0.12) / 0.22))
      : 0.7;
  const mouthOpen =
    operationMode === 'DEMO' && hasValidSample && currentSample
      ? Math.max(0.1, Math.min(1, (currentSample.mar - 0.14) / 0.52))
      : 0.15;
  const headDropPx =
    operationMode === 'DEMO' && hasValidSample && currentSample
      ? Math.max(-8, Math.min(18, -currentSample.headPose.pitch * 0.65))
      : 0;
  const headRollDeg =
    operationMode === 'DEMO' && hasValidSample && currentSample
      ? Math.max(-10, Math.min(10, currentSample.headPose.roll * 0.6))
      : 0;
  const pitchMarkerY =
    operationMode === 'DEMO' && hasValidSample && currentSample
      ? Math.max(16, Math.min(84, 50 - currentSample.headPose.pitch * 1.4))
      : 50;

  return (
    <div className="vigil-card overflow-hidden flex flex-col">
      {/* Header toolbar with clear explicit controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--vigil-border)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <ScanFace className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold truncate">{cameraStateLabel}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateSettings({ showLandmarks: !settings.showLandmarks })}
            aria-pressed={settings.showLandmarks}
            className="inline-flex h-11 items-center gap-1.5 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 text-xs font-medium hover:bg-slate-500/10"
            title="Bật hoặc tắt hiển thị điểm đặc trưng khuôn mặt"
          >
            {settings.showLandmarks ? (
              <>
                <Eye className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <span>Điểm mặt: bật</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                <span>Điểm mặt: tắt</span>
              </>
            )}
          </button>

          {operationMode !== 'DEMO' && (
            <button
              type="button"
              onClick={() => switchToDemoMode('alert')}
              className="inline-flex h-11 items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/18"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chế độ DEMO</span>
            </button>
          )}

          {operationMode === 'LIVE' &&
          (cameraStatus === 'ACTIVE' ||
            cameraStatus === 'REQUESTING' ||
            cameraStatus === 'INITIALIZING') ? (
            <button
              type="button"
              onClick={() => stopLiveCamera('Người dùng nhấn tắt camera.')}
              className="inline-flex h-11 items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-3 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/18"
            >
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tắt camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={requestLiveCamera}
              className="inline-flex h-11 items-center gap-1.5 rounded-md bg-cyan-600 px-3 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bật camera</span>
            </button>
          )}
        </div>
      </div>

      {/* Without a personal baseline the eye limit is only a rough guess: ask for it up front */}
      {operationMode === 'LIVE' && cameraStatus === 'ACTIVE' && !liveBaseline && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-4 py-3"
        >
          <p className="min-w-0 flex-1 basis-56 text-sm">
            <strong>
              {isCalibrating
                ? `Đang đo mắt ${calibrationProgress}%`
                : calibrationFailed
                  ? 'Chưa đo được mắt bạn'
                  : 'Chưa đo mắt bạn, dễ báo sai'}
            </strong>
            <br />
            <span className="text-[var(--vigil-text-muted)]">
              {calibrationFailed && !isCalibrating
                ? 'Bật thêm đèn, ngồi gần hơn rồi thử lại.'
                : 'Nhìn thẳng, mở mắt bình thường vài giây.'}
            </span>
          </p>
          {!isCalibrating && (
            <button type="button" onClick={startCalibration} className="vigil-btn-primary">
              Đo mắt của tôi
            </button>
          )}
        </div>
      )}

      {/* Stable 16:9 viewport */}
      <div
        className={`relative w-full overflow-hidden bg-[#0B1014] ${
          compact ? 'aspect-[16/10] min-h-[280px]' : 'aspect-[16/9] min-h-[300px] max-h-[430px]'
        }`}
      >
        {/* LIVE VIDEO (ACTIVE or INITIALIZING with stream) */}
        {operationMode === 'LIVE' &&
          (cameraStatus === 'ACTIVE' || cameraStatus === 'INITIALIZING') && (
            <>
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
              <canvas
                ref={canvasRef}
                width={640}
                height={360}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              {cameraStatus === 'INITIALIZING' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65 p-4">
                  <div className="flex items-center gap-2.5 rounded-lg border border-cyan-500/40 bg-slate-950/90 px-4 py-3 text-sm text-cyan-200">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Đang khởi tạo...</span>
                  </div>
                </div>
              )}
              {cameraStatus === 'ACTIVE' &&
                currentSample &&
                (!currentSample.faceDetected || currentSample.qualityStatus !== 'GOOD') && (
                  <div className="absolute inset-x-4 top-4 flex items-center gap-2 rounded-lg border border-amber-500/45 bg-slate-950/88 px-3.5 py-2.5 text-xs text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>
                      {(alertEvaluation.cause ? alertEvaluation.reasons[0] : currentSample.qualityReason) ??
                        'Không thấy rõ khuôn mặt, chuyển sang GRAY.'}
                    </span>
                  </div>
                )}
            </>
          )}

        {/* REQUESTING PERMISSION STATE */}
        {operationMode === 'LIVE' && cameraStatus === 'REQUESTING' && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" aria-hidden="true" />
            <p className="text-sm font-semibold">Bấm “Cho phép” trên trình duyệt</p>
            <p className="max-w-md text-sm text-slate-400">Hình chỉ xử lý trên máy này.</p>
          </div>
        )}

        {/* DEMO MODE VISUAL MONITOR (strictly ONLY when operationMode === 'DEMO') */}
        {operationMode === 'DEMO' && (
          <div className="relative flex h-full w-full items-center justify-center px-4 pb-10 pt-10">
            <div
              className="pointer-events-none absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.3) 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            {isOccludedDemo ? (
              <div className="relative z-10 flex max-w-md flex-col items-center gap-2.5 rounded-xl border border-slate-600/60 bg-slate-900/92 px-6 py-5 text-center">
                <ShieldAlert className="h-8 w-8 text-slate-400" aria-hidden="true" />
                <div className="text-sm font-bold text-slate-100">
                  Ống kính bị che (DEMO)
                </div>
                <p className="text-sm leading-relaxed text-slate-400">
                  Không đủ dữ liệu nên hiện GRAY, không báo an toàn giả.
                </p>
              </div>
            ) : isRestingDemo ? (
              <div className="relative z-10 flex max-w-md flex-col items-center gap-2 rounded-xl border border-emerald-500/35 bg-slate-900/88 px-6 py-5 text-center">
                <div className="text-sm font-bold text-emerald-300">
                  Đang nghỉ (DEMO)
                </div>
                <p className="text-sm text-slate-400">
                  Vị trí đã bàn giao, tạm dừng giám sát.
                </p>
              </div>
            ) : (
              <div className="relative z-10 flex w-full max-w-xl items-center justify-between gap-4">
                {/* Eye Aperture Gauge */}
                <div className="hidden sm:flex flex-col items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-xs text-slate-300">
                  <span className="text-[0.75rem] font-medium text-slate-400">Độ mở mắt</span>
                  <div className="relative h-28 w-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="absolute inset-x-0 bottom-0 rounded-full transition-all duration-300"
                      style={{
                        height: `${Math.round(earNormalized * 100)}%`,
                        backgroundColor: accentHex,
                      }}
                    />
                    <div
                      className="absolute inset-x-0 border-t border-dashed border-amber-400"
                      style={{ bottom: '42%' }}
                    />
                  </div>
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {hasValidSample && currentSample ? currentSample.ear.toFixed(2) : 'Chưa đo'}
                  </span>
                </div>

                {/* Schematic Face Tracker (DEMO only) */}
                <div className="flex flex-1 flex-col items-center">
                  <svg
                    viewBox="0 0 280 220"
                    className="h-48 w-60 sm:h-52 sm:w-68"
                    aria-label="Mô phỏng vùng nhận diện khuôn mặt trong Chế độ DEMO"
                  >
                    <g
                      transform={`translate(0, ${headDropPx}) rotate(${headRollDeg}, 140, 108)`}
                      style={{ transition: 'transform 300ms ease' }}
                    >
                      <rect
                        x="60"
                        y="22"
                        width="160"
                        height="172"
                        rx="10"
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="1.5"
                        strokeDasharray="8 5"
                        opacity="0.85"
                      />
                      <path
                        d="M60 42 V22 H80 M200 22 H220 V42 M60 174 V194 H80 M200 194 H220 V174"
                        fill="none"
                        stroke={accentHex}
                        strokeWidth="2.5"
                      />
                      <ellipse
                        cx="140"
                        cy="108"
                        rx="52"
                        ry="66"
                        fill="rgba(17, 30, 46, 0.8)"
                        stroke="rgba(148, 163, 184, 0.45)"
                        strokeWidth="1.4"
                      />
                      <ellipse
                        cx="116"
                        cy="96"
                        rx="14"
                        ry={Math.max(1.8, 8.5 * earNormalized)}
                        fill="rgba(34, 211, 238, 0.12)"
                        stroke={accentHex}
                        strokeWidth="2"
                      />
                      <ellipse
                        cx="164"
                        cy="96"
                        rx="14"
                        ry={Math.max(1.8, 8.5 * earNormalized)}
                        fill="rgba(34, 211, 238, 0.12)"
                        stroke={accentHex}
                        strokeWidth="2"
                      />
                      {earNormalized > 0.25 && (
                        <>
                          <circle cx="116" cy="96" r="2.5" fill={accentHex} />
                          <circle cx="164" cy="96" r="2.5" fill={accentHex} />
                        </>
                      )}
                      <path
                        d="M140 94 L136 118 L144 118"
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.6)"
                        strokeWidth="1.4"
                      />
                      <ellipse
                        cx="140"
                        cy="144"
                        rx="16"
                        ry={Math.max(2.2, 12.5 * mouthOpen)}
                        fill="rgba(245, 158, 11, 0.1)"
                        stroke={
                          currentSample &&
                          currentSample.mar >= settings.thresholds.marYawnThreshold
                            ? '#F59E0B'
                            : 'rgba(148, 163, 184, 0.65)'
                        }
                        strokeWidth="1.8"
                      />
                      {settings.showLandmarks && (
                        <g fill="#8FBAD6" opacity="0.85">
                          {[
                            [102, 96],
                            [116, 89],
                            [130, 96],
                            [116, 103],
                            [150, 96],
                            [164, 89],
                            [178, 96],
                            [164, 103],
                            [140, 62],
                            [140, 116],
                            [140, 174],
                            [124, 144],
                            [156, 144],
                          ].map(([cx, cy], idx) => (
                            <circle key={idx} cx={cx} cy={cy} r="2.0" />
                          ))}
                        </g>
                      )}
                    </g>
                  </svg>
                </div>

                {/* Head Pitch Gauge */}
                <div className="hidden sm:flex flex-col items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-xs text-slate-300">
                  <span className="text-[0.75rem] font-medium text-slate-400">Góc đầu</span>
                  <div className="relative h-28 w-7 rounded border border-slate-800 bg-slate-900">
                    <div className="absolute inset-x-1 top-1/2 border-t border-slate-500/60" />
                    <div className="absolute inset-x-1 top-[72%] border-t border-dashed border-amber-400/70" />
                    <div
                      className="absolute inset-x-1 h-1.5 rounded-full transition-all duration-300"
                      style={{
                        top: `${pitchMarkerY}%`,
                        backgroundColor: accentHex,
                        transform: 'translateY(-50%)',
                      }}
                    />
                  </div>
                  <span className="font-mono-tabular font-semibold text-slate-200">
                    {hasValidSample && currentSample
                      ? `${currentSample.headPose.pitch.toFixed(0)}°`
                      : 'Chưa đo'}
                  </span>
                </div>
              </div>
            )}

            <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md border border-cyan-500/35 bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-cyan-300">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              DEMO · không dùng webcam
            </div>
          </div>
        )}

        {/* STANDBY / CAMERA OFF / DENIED / ERROR — NEVER shows fake DEMO avatar! */}
        {(operationMode === 'STANDBY' ||
          (operationMode === 'LIVE' && (cameraStatus === 'DENIED' || cameraStatus === 'ERROR'))) && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-400">
              <CameraOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <p className="text-base font-semibold text-slate-100">
                {cameraStatus === 'DENIED'
                  ? 'Quyền truy cập camera đã bị từ chối'
                  : cameraStatus === 'ERROR'
                    ? 'Không khởi tạo được camera'
                    : 'Camera đang tắt'}
              </p>
              <p className="text-sm leading-relaxed text-slate-400">
                {cameraError ??
                  'Chưa có số đo. Hình chỉ xử lý trên máy này, không lưu lại.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={requestLiveCamera}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {cameraStatus === 'DENIED' || cameraStatus === 'ERROR'
                  ? 'Thử bật camera lại'
                  : 'Bật camera cục bộ'}
              </button>
              <button
                type="button"
                onClick={() => switchToDemoMode('alert')}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/12 px-4 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/20"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Chuyển sang DEMO
              </button>
            </div>
          </div>
        )}

        {/* Bottom HUD strip — explicitly shows "Chưa đo" when unavailable (Section V) */}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-slate-950/90 px-4 py-2 text-xs text-slate-200">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular">
            <span>
              EAR:{' '}
              <strong className="text-cyan-300">
                {hasValidSample && currentSample ? currentSample.ear.toFixed(3) : 'Chưa đo'}
              </strong>
            </span>
            <span>
              MAR:{' '}
              <strong>
                {hasValidSample && currentSample ? currentSample.mar.toFixed(2) : 'Chưa đo'}
              </strong>
            </span>
            <span>
              PERCLOS:{' '}
              <strong>
                {hasValidSample && currentSample ? `${currentSample.perclos.toFixed(1)}%` : 'Chưa đo'}
              </strong>
            </span>
            <span>
              Nhắm mắt:{' '}
              <strong>
                {hasValidSample && currentSample
                  ? `${currentSample.eyeClosureDurationSec.toFixed(1)}s`
                  : 'Chưa đo'}
              </strong>
            </span>
          </div>
          <span className="text-xs text-slate-400">Không lưu hình</span>
        </div>
      </div>
    </div>
  );
};
