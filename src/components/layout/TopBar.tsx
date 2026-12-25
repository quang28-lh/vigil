import React from 'react';
import {
  BellRing,
  Camera,
  CameraOff,
  FlaskConical,
  Menu,
  Moon,
  Presentation,
  Search,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import { useExperience } from '../../store/ExperienceContext';
import { useVigilClock } from '../../store/ClockContext';
import { AudioStatusBadge } from '../common/AudioStatusBadge';
import { NAV_ITEMS } from './Sidebar';

/**
 * Isolated secondary clock display — subscribes ONLY to ClockContext,
 * intentionally has NO aria-live so screen readers are never spammed every second.
 */
const SecondaryHeaderClock: React.FC = () => {
  const { now } = useVigilClock();
  const timeStr = new Date(now).toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateStr = new Date(now).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div
      className="hidden md:flex flex-col items-end pl-3 border-l border-[var(--vigil-border)] text-[var(--vigil-text-muted)]"
      aria-label="Đồng hồ thời gian thực"
    >
      <span className="font-mono-tabular text-sm font-semibold text-[var(--vigil-text)] leading-none">
        {timeStr}
      </span>
      <span className="mt-1 text-xs leading-none">{dateStr}</span>
    </div>
  );
};

export const TopBar: React.FC = () => {
  const {
    activePage,
    setMobileDrawerOpen,
    operationMode,
    cameraStatus,
    alertEvaluation,
    activeRedIncident,
    activeHandover,
    audioState,
    enableAlarmAudio,
    setAudioMuted,
    settings,
    updateSettings,
    demoBarExpanded,
    toggleDemoBar,
    presentationMode,
    togglePresentationMode,
  } = useVigil();

  const { setPaletteOpen } = useExperience();
  const currentNav = NAV_ITEMS.find((item) => item.id === activePage);
  const stationInfo =
    activeHandover?.stationName ?? 'Ca trực đêm · Phòng điều khiển trung tâm · Nhóm 07';

  const needsEnable =
    !audioState.armed ||
    audioState.status === 'AUTOPLAY_BLOCKED' ||
    audioState.status === 'ERROR';
  const hasRed = alertEvaluation.level === 'RED' || Boolean(activeRedIncident);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--vigil-border)] bg-[var(--vigil-surface)]/95 px-4 py-3 backdrop-blur-xs lg:px-6">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Left: Mobile drawer button + Clean Title + Station context */}
        <div className="flex min-w-0 items-center gap-3 max-sm:grow max-sm:basis-[calc(100%-3.5rem)] lg:grow lg:basis-56">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Mở menu điều hướng"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--vigil-border)] text-[var(--vigil-text)] hover:bg-slate-500/10 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="vigil-display truncate text-2xl font-semibold leading-tight">
              {currentNav?.pageTitle ?? 'Tổng quan trạm trực'}
            </h1>
            <p className="hidden truncate text-sm text-[var(--vigil-text-muted)] sm:block">
              {stationInfo}
            </p>
          </div>
        </div>

        {/* Right: Source indicator + DEMO + Truthful Audio Controls + Theme + Clock */}
        <div className="flex flex-wrap items-center gap-2 max-sm:contents">
          {/* Single authoritative mode/source badge */}
          <span
            className={`inline-flex h-9 items-center max-sm:order-2 gap-1.5 rounded-lg border px-2 text-sm font-medium max-lg:h-11 sm:px-3 ${
              operationMode === 'DEMO'
                ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                : operationMode === 'LIVE' && cameraStatus === 'ACTIVE'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-500/35 bg-slate-500/10 text-slate-600 dark:text-slate-300'
            }`}
          >
            {operationMode === 'DEMO' ? (
              <>
                <FlaskConical className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
                <span>DEMO</span>
              </>
            ) : operationMode === 'LIVE' && cameraStatus === 'ACTIVE' ? (
              <>
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Camera trực tiếp</span>
              </>
            ) : operationMode === 'LIVE' &&
              (cameraStatus === 'REQUESTING' || cameraStatus === 'INITIALIZING') ? (
              <>
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đang khởi tạo</span>
              </>
            ) : (
              <>
                <CameraOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Camera tắt</span>
              </>
            )}
          </span>

          {/* Toggle DEMO Panel */}
          <button
            type="button"
            onClick={toggleDemoBar}
            aria-expanded={demoBarExpanded}
            aria-label="Bảng DEMO"
            className={`inline-flex h-9 items-center max-sm:order-2 gap-1.5 rounded-lg border justify-center px-3 text-sm font-medium transition-colors ${
              demoBarExpanded
                ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                : 'border-[var(--vigil-border)] text-[var(--vigil-text)] hover:bg-slate-500/10'
            }`}
            title="Mở hoặc thu gọn bảng điều khiển trình diễn DEMO"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Bảng DEMO</span>
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Mở bảng lệnh nhanh"
            title="Tìm trang hoặc lệnh (Ctrl+K)"
            className="hidden h-9 items-center gap-2 rounded-lg border border-[var(--vigil-border)] px-3 text-sm text-[var(--vigil-text-muted)] hover:bg-slate-500/10 sm:inline-flex"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <kbd className="hidden font-sans min-[1400px]:inline">Ctrl K</kbd>
          </button>

          {/* Presentation mode toggle */}
          <button
            type="button"
            aria-label="Trình bày"
            onClick={togglePresentationMode}
            aria-pressed={presentationMode}
            className={`hidden md:inline-flex h-9 items-center max-sm:order-2 gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${
              presentationMode
                ? 'border-[#BD1933] bg-[#BD1933] text-white'
                : 'border-[var(--vigil-border)] text-[var(--vigil-text)] hover:bg-slate-500/10'
            }`}
            title="Chế độ trình bày: thu gọn sidebar, tăng cỡ chữ, giảm chi tiết phụ"
          >
            <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          {/* Truthful Audio Runtime Status Badge + Explicit Activation Button */}
          {needsEnable ? (
            <button
              type="button"
              onClick={() => void enableAlarmAudio()}
              className="inline-flex h-9 items-center max-sm:order-2 gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/12 px-2 text-sm font-medium text-cyan-700 sm:px-3 dark:text-cyan-300 hover:bg-cyan-500/20"
              title="Kích hoạt AudioContext và nạp sẵn 4 tệp WAV cảnh báo (chỉ phát sau thao tác chủ động)"
            >
              <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Bật âm<span className="hidden min-[1400px]:inline"> cảnh báo</span>
              </span>
            </button>
          ) : (
            <div className="hidden lg:inline-flex items-center">
              <AudioStatusBadge audioState={audioState} compact />
            </div>
          )}

          {/* Global Mute / Unmute Toggle (Audio control ONLY — NEVER ACK, NEVER clears RED!) */}
          <button
            type="button"
            onClick={() => setAudioMuted(!audioState.muted)}
            aria-pressed={audioState.muted}
            aria-label={audioState.muted ? 'Bỏ tắt tiếng (Bật còi báo động)' : 'Tắt còi báo động (Tắt tiếng)'}
            title={
              audioState.muted
                ? 'Đang tắt tiếng toàn cục (nhấn để bỏ tắt tiếng; tắt tiếng KHÔNG phải ACK và KHÔNG xóa RED)'
                : 'Tắt tiếng cảnh báo (chỉ tắt âm lượng — KHÔNG phải ACK và KHÔNG xóa trạng thái RED)'
            }
            className={`inline-flex h-9 items-center max-sm:order-2 gap-1.5 rounded-lg border px-2 text-sm font-medium transition-colors sm:px-3 ${
              !audioState.muted && hasRed && audioState.status === 'PLAYING'
                ? 'border-red-600 bg-red-600 text-white hover:bg-red-500'
                : audioState.muted
                  ? 'border-amber-500/45 bg-amber-500/12 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
                  : 'border-[var(--vigil-border)] text-[var(--vigil-text)] hover:bg-slate-500/10'
            }`}
          >
            {audioState.muted ? (
              <>
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Bỏ tắt tiếng</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tắt tiếng</span>
              </>
            )}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            title={settings.theme === 'dark' ? 'Chuyển sang Light Mode' : 'Chuyển sang Dark Mode'}
            className="max-sm:order-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--vigil-border)] text-[var(--vigil-text)] hover:bg-slate-500/10"
          >
            {settings.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
            )}
          </button>

          <SecondaryHeaderClock />
        </div>
      </div>
    </header>
  );
};
