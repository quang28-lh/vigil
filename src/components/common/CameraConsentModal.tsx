import React, { useEffect, useRef } from 'react';
import { Camera, ShieldCheck, X } from 'lucide-react';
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
                Bật camera?
              </h2>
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

        <div className="space-y-4 px-5 py-5 text-sm">
          <ul className="space-y-3">
            {[
              ['Xử lý ngay trên máy', 'Không gửi hình ảnh đi đâu.'],
              ['Không lưu lại', 'Không ghi video, không giữ ảnh khuôn mặt.'],
              ['Tắt bất cứ lúc nào', 'Tự tắt khi bạn rời trang giám sát.'],
            ].map(([k, v]) => (
              <li key={k} className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>
                  <strong>{k}.</strong> {v}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[var(--vigil-text-muted)]">
            Ngưỡng thử nghiệm, chưa kiểm định. Đừng nhịn ngủ để thử, hãy dùng DEMO.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--vigil-border)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              setCameraConsentOpen(false);
              switchToDemoMode();
            }}
            className="rounded-lg border border-[var(--vigil-border)] px-3 min-h-11 py-2 text-sm font-semibold hover:bg-slate-500/10 whitespace-nowrap"
          >
            Dùng DEMO
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCameraConsentOpen(false)}
              className="rounded-lg border border-[var(--vigil-border)] px-3.5 min-h-11 py-2 text-sm font-semibold text-[var(--vigil-text-muted)] hover:bg-slate-500/10 whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => void confirmCameraConsentAndStart()}
              className="rounded-lg bg-cyan-600 px-4 min-h-11 py-2 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400 whitespace-nowrap"
            >
              Tôi đồng ý – Bật Camera cục bộ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
