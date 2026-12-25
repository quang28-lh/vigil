import React, { useEffect, useRef } from 'react';
import { Camera, Lock, ShieldCheck, X } from 'lucide-react';
import { useVigil } from '../../store/VigilContext';

export const CameraConsentModal: React.FC = () => {
  const { cameraConsentOpen, setCameraConsentOpen, confirmCameraConsentAndStart, switchToDemoMode } =
    useVigil();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!cameraConsentOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCameraConsentOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [cameraConsentOpen, setCameraConsentOpen]);

  if (!cameraConsentOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-consent-title"
    >
      <div className="vigil-card w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--vigil-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="camera-consent-title" className="text-base font-bold">
                Xác nhận quyền truy cập Camera cục bộ
              </h2>
              <p className="text-sm text-[var(--vigil-text-muted)]">
                Cam kết bảo vệ quyền riêng tư – VIGIL (Bản mẫu học thuật)
              </p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setCameraConsentOpen(false)}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1.5 text-[var(--vigil-text-muted)] hover:bg-slate-500/15"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-sm">
          <p className="leading-relaxed text-[var(--vigil-text-muted)]">
            VIGIL mặc định tắt camera. Khi bạn đồng ý bật camera, ứng dụng chỉ sử dụng MediaPipe
            Face Landmarker chạy trực tiếp trên trình duyệt của bạn để tính các chỉ báo thử nghiệm
            (EAR, MAR, tư thế đầu, PERCLOS).
          </p>

          <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-3.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Nguyên tắc xử lý dữ liệu hình ảnh
            </div>
            <ul className="space-y-1.5 pl-5 list-disc text-[var(--vigil-text)]">
              <li>100% xử lý cục bộ trên trình duyệt — không gửi hình ảnh lên máy chủ.</li>
              <li>Không ghi hình video, không lưu ảnh khuôn mặt vào ổ đĩa hay bộ nhớ cục bộ.</li>
              <li>Tự động tắt camera ngay khi bạn nhấn Tắt hoặc rời khỏi khu vực giám sát.</li>
              <li>
                <strong>Lưu ý an toàn:</strong> Không tự gây thiếu ngủ hoặc cố nhắm mắt lâu để
                thử nghiệm thiết bị. Bạn có thể dùng Chế độ Mô phỏng (DEMO) mà không cần bật camera.
              </li>
            </ul>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-xs text-[var(--vigil-text-muted)]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>
              Các ngưỡng nhận diện là ngưỡng thử nghiệm bản mẫu ED3280, chưa kiểm định an toàn công
              nghiệp.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--vigil-border)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              setCameraConsentOpen(false);
              switchToDemoMode();
            }}
            className="rounded-lg border border-[var(--vigil-border)] px-3 py-2 text-xs font-semibold hover:bg-slate-500/10 whitespace-nowrap"
          >
            Dùng Chế độ DEMO
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCameraConsentOpen(false)}
              className="rounded-lg border border-[var(--vigil-border)] px-3.5 py-2 text-xs font-semibold text-[var(--vigil-text-muted)] hover:bg-slate-500/10 whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => void confirmCameraConsentAndStart()}
              className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 whitespace-nowrap"
            >
              Tôi đồng ý – Bật Camera cục bộ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
