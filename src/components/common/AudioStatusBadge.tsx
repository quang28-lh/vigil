import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Radio, Volume2, VolumeX } from 'lucide-react';
import type { AudioManagerSnapshot } from '../../types/vigil';

interface AudioStatusBadgeProps {
  audioState: AudioManagerSnapshot;
  compact?: boolean;
}

/**
 * Truthful Web Audio runtime status badge — NEVER fakes readiness if AudioContext is
 * not enabled, suspended by browser autoplay policy, backgrounded, or failed to decode.
 */
export const AudioStatusBadge: React.FC<AudioStatusBadgeProps> = ({
  audioState,
  compact = false,
}) => {
  const { status, activeSound, activeMode, backgroundSuspended } = audioState;

  if (status === 'ERROR') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-red-500/45 bg-red-500/12 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300"
        title={audioState.lastError ?? 'Lỗi nạp hoặc phát tệp âm thanh WAV'}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Lỗi âm thanh</span>
      </span>
    );
  }

  if (status === 'AUTOPLAY_BLOCKED') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/12 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
        title={
          backgroundSuspended
            ? 'Trình duyệt tạm đình chỉ AudioContext khi tab chạy nền — nhấn Bật âm để kích hoạt lại.'
            : 'Trình duyệt đang chặn tự động phát âm thanh — hãy nhấn chủ động nút Bật âm cảnh báo.'
        }
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Trình duyệt chặn âm</span>
      </span>
    );
  }

  if (status === 'LOADING') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        <span>Đang nạp âm...</span>
      </span>
    );
  }

  if (status === 'MUTED') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/12 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
        title="Âm thanh đang tắt tiếng toàn cục (KHÔNG phải ACK và KHÔNG xóa RED)"
      >
        <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Tắt tiếng</span>
      </span>
    );
  }

  if (status === 'PLAYING') {
    const label =
      activeMode === 'TEST'
        ? `Đang phát thử (${activeSound ?? ''})`
        : activeSound
          ? `Đang phát (${activeSound})`
          : 'Đang phát';
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-red-500/45 bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
        <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Đang phát' : label}</span>
      </span>
    );
  }

  if (status === 'READY') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        title="AudioContext đang chạy và 4 tệp WAV đã nạp sẵn sàng"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Âm sẵn sàng</span>
      </span>
    );
  }

  // NOT_ENABLED (initial state before explicit user activation)
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-slate-500/35 bg-slate-500/10 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
      title="Chưa bật hệ thống âm thanh cảnh báo (tuân thủ chính sách autoplay trình duyệt)"
    >
      <Volume2 className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
      <span>Chưa bật âm</span>
    </span>
  );
};
