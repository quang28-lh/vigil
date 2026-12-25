import React, { useState } from 'react';
import {
  AlertTriangle,
  CameraOff,
  CheckCircle2,
  Database,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Sliders,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { estimateLocalStorageUsageKB, hasLegacyBackup } from '../engine/storage';
import { TabPanel, Tabs } from '../components/common/Tabs';
import { AudioStatusBadge } from '../components/common/AudioStatusBadge';

const SETTING_TABS = [
  { id: 'general', label: 'Chung' },
  { id: 'audio', label: 'Âm thanh' },
  { id: 'thresholds', label: 'Ngưỡng' },
  { id: 'privacy', label: 'Riêng tư' },
] as const;

const PRIVACY_FACTS: [string, string][] = [
  ['Camera', 'Chỉ bật khi bạn đồng ý. Khung hình xử lý ngay trong máy, không lưu ảnh hay video.'],
  ['Được lưu lại', 'Cài đặt, số đo cơ sở, nhật ký, nội dung và ảnh bản mẫu giấy nhóm tự nhập, 20 kết quả phản xạ gần nhất.'],
  ['Nơi lưu', 'Bộ nhớ của trình duyệt này, đến khi bạn xóa. Không có tài khoản hay máy chủ.'],
  ['Mục đích', 'Học phần ED3280. Không dùng để giám sát nhân sự hay chẩn đoán y tế.'],
  ['Kết nối mạng', 'Mô hình AI nằm sẵn trong ứng dụng. Chỉ phông chữ tải từ Google Fonts.'],
  ['Giới hạn', 'Chưa đo độ chính xác phát hiện ngủ gật. Thiếu sáng hoặc mất mặt thì hiện GRAY.'],
];

export const SettingsPage: React.FC = () => {
  const [tab, setTab] = useState<(typeof SETTING_TABS)[number]['id']>('general');
  const {
    settings,
    updateSettings,
    updateThresholds,
    resetThresholds,
    wipeAllLocalData,
    cameraStatus,
    stopLiveCamera,
    storageStatus,
    audioState,
    enableAlarmAudio,
    disableAlarmAudio,
    setAudioMuted,
    playTestAlarm,
    stopTestAlarm,
  } = useVigil();

  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipedNotice, setWipedNotice] = useState(false);
  const [thresholdErrors, setThresholdErrors] = useState<string[]>([]);

  const storageKB = estimateLocalStorageUsageKB();
  const backupAvailable = hasLegacyBackup();

  const applyThresholdPatch = (patch: Partial<typeof settings.thresholds>) => {
    const res = updateThresholds(patch);
    if (!res.ok) {
      setThresholdErrors(res.errors);
    } else {
      setThresholdErrors([]);
    }
  };

  return (
    <div className="space-y-5">
      <Tabs label="Nhóm cài đặt" idPrefix="set" items={SETTING_TABS} value={tab} onChange={setTab} />

      <TabPanel idPrefix="set" id="general" active={tab === 'general'}>
        <div className="vigil-card divide-y divide-[var(--vigil-border-subtle)] px-5 text-sm">
            <div className="flex items-center justify-between min-h-14 py-3">
              <div>
                <div className="font-semibold">Màu giao diện</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-1.5 font-semibold"
              >
                {settings.theme === 'dark' ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" /> Tối
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Sáng
                  </>
                )}
              </button>
            </div>

            <label
              htmlFor="setting-show-landmarks"
              className="flex items-center justify-between min-h-14 py-3 cursor-pointer"
            >
              <div>
                <div className="font-semibold">Hiện điểm trên khuôn mặt</div>
              </div>
              <input
                id="setting-show-landmarks"
                type="checkbox"
                checked={settings.showLandmarks}
                onChange={(e) => updateSettings({ showLandmarks: e.target.checked })}
                className="h-5 w-5 accent-cyan-500"
              />
            </label>

            <label
              htmlFor="setting-autostop-camera"
              className="flex items-center justify-between min-h-14 py-3 cursor-pointer"
            >
              <div>
                <div className="font-semibold">Tự tắt camera khi rời trang giám sát</div>
              </div>
              <input
                id="setting-autostop-camera"
                type="checkbox"
                checked={settings.autoStopCameraOnLeave}
                onChange={(e) => updateSettings({ autoStopCameraOnLeave: e.target.checked })}
                className="h-5 w-5 accent-emerald-500"
              />
            </label>
        </div>
      </TabPanel>

      <TabPanel idPrefix="set" id="audio" active={tab === 'audio'}>
            <div className="vigil-card p-5 space-y-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold">Âm cảnh báo</h2>
                  <AudioStatusBadge audioState={audioState} />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {!audioState.armed ||
                  audioState.status === 'AUTOPLAY_BLOCKED' ||
                  audioState.status === 'ERROR' ? (
                    <button
                      type="button"
                      onClick={() => void enableAlarmAudio()}
                      className="inline-flex items-center gap-1 rounded-md bg-cyan-600 lg:min-h-9 px-3 py-1 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Bật âm cảnh báo
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => disableAlarmAudio()}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] lg:min-h-9 px-3 py-1 text-sm font-semibold text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
                    >
                      Tắt âm
                    </button>
                  )}
                </div>
              </div>

              {audioState.lastError && (
                <p role="alert" className="font-semibold text-red-700 dark:text-red-300">
                  Lỗi âm thanh: {audioState.lastError}
                </p>
              )}

              {/* Separate Global Mute Checkbox (Audio control ONLY — NOT ACK, NOT resolve!) */}
              <label
                htmlFor="setting-audio-enabled"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2.5 cursor-pointer"
              >
                <div>
                  <div className="font-semibold flex items-center gap-1.5">
                    {audioState.muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    )}
                    <span>
                      Tắt tiếng
                    </span>
                  </div>
                  <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                    Không phải ACK, không xóa RED.
                  </div>
                </div>
                <input
                  id="setting-audio-enabled"
                  type="checkbox"
                  aria-label="Tắt tiếng toàn cục cho âm thanh cảnh báo"
                  checked={audioState.muted}
                  onChange={(e) => setAudioMuted(e.target.checked)}
                  className="h-4 w-4 accent-amber-500 shrink-0"
                />
              </label>

              {/* Sound Profile Selector */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={settings.audioStyle === 'INDUSTRIAL_SIM'}
                  onClick={() => {
                    updateSettings({ audioStyle: 'INDUSTRIAL_SIM' });
                  }}
                  className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold ${
                    settings.audioStyle === 'INDUSTRIAL_SIM'
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                      : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                  }`}
                >
                  <div>Chuông gốc VIGIL</div>
                </button>
                <button
                  type="button"
                  aria-pressed={settings.audioStyle === 'CLASSROOM_GENTLE'}
                  onClick={() => {
                    updateSettings({ audioStyle: 'CLASSROOM_GENTLE' });
                  }}
                  className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold ${
                    settings.audioStyle === 'CLASSROOM_GENTLE'
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                      : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                  }`}
                >
                  <div>Êm dịu cho lớp học</div>
                </button>
              </div>

              {/* Software Master Gain Slider 0-100% (Default 35% = 0.35, NOT calibrated dB SPL!) */}
              <div className="space-y-1.5 pt-1 border-t border-[var(--vigil-border-subtle)]">
                <label
                  htmlFor="setting-audio-volume"
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-semibold">
                    Âm lượng{' '}
                    <span className="font-mono-tabular">
                      {Math.round((settings.audioVolume ?? 0.35) * 100)}%
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateSettings({ audioVolume: 0.35 })}
                    className="text-[0.75rem] text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    Về 35%
                  </button>
                </label>
                <input
                  id="setting-audio-volume"
                  type="range"
                  aria-label="Điều chỉnh hệ số âm lượng phần mềm 0 đến 100 phần trăm"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.audioVolume ?? 0.35}
                  onChange={(e) => updateSettings({ audioVolume: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>

              {/* Configurable Unresolved-RED Reminder after ACK */}
              <div className="space-y-1.5 pt-2 border-t border-[var(--vigil-border-subtle)]">
                <div className="text-sm font-semibold">
                  Nhắc lại RED sau khi đã ACK
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { sec: 0, label: 'Không nhắc' },
                    { sec: 30, label: '30 giây' },
                    { sec: 60, label: '60 giây' },
                    { sec: 120, label: '120 giây' },
                  ].map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      aria-pressed={settings.redReminderIntervalSec === opt.sec}
                      onClick={() => updateSettings({ redReminderIntervalSec: opt.sec })}
                      className={`rounded-md border px-2.5 py-1 text-sm font-semibold ${
                        settings.redReminderIntervalSec === opt.sec
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                          : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:bg-slate-500/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--vigil-border-subtle)]">
                <div className="text-sm font-semibold">Báo khi quay mặt đi quá</div>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 5, 10, 20].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={settings.lookAwayAlertSec === sec}
                      onClick={() => updateSettings({ lookAwayAlertSec: sec })}
                      className={`rounded-md border px-2.5 py-1 text-sm font-semibold ${
                        settings.lookAwayAlertSec === sec
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                          : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:bg-slate-500/10'
                      }`}
                    >
                      {sec === 0 ? 'Không báo' : `${sec} giây`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Audition / Test Every Sound Level + Stop Test (NEVER triggers operational alerts!) */}
              <div className="space-y-2 pt-2 border-t border-[var(--vigil-border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    Nghe thử
                  </span>
                  <button
                    type="button"
                    onClick={() => stopTestAlarm()}
                    disabled={audioState.activeMode !== 'TEST'}
                    className="inline-flex items-center gap-1 rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] lg:min-h-9 px-3 py-1 text-sm font-semibold disabled:opacity-45 hover:bg-slate-500/10"
                  >
                    <Square className="h-3 w-3" aria-hidden="true" />
                    Dừng
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('YELLOW')}
                    className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 lg:min-h-9 px-3 py-1 text-sm font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    YELLOW
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('RED')}
                    className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-600 lg:min-h-9 px-3 py-1 text-sm font-bold text-white hover:bg-red-500"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    RED
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('GRAY')}
                    className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-slate-500/12 lg:min-h-9 px-3 py-1 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    GRAY
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('ACK')}
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 lg:min-h-9 px-3 py-1 text-sm font-semibold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    ACK
                  </button>
                </div>
              </div>
            </div>
        <p className="text-sm text-[var(--vigil-text-muted)]">
          Âm tự tổng hợp cho bản mẫu, không phải âm chứng nhận IEC/ISA/SCADA. Trình duyệt có thể tắt
          tiếng khi tab chạy nền.
        </p>
      </TabPanel>

      <TabPanel idPrefix="set" id="thresholds" active={tab === 'thresholds'}>
        <div className="vigil-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h2 className="text-base font-bold">Ngưỡng bản mẫu</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                resetThresholds();
                setThresholdErrors([]);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Mặc định
            </button>
          </div>

          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chưa kiểm định. RED phải cao hơn YELLOW. Chống lặp không chặn RED.
          </p>

          {thresholdErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/45 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300 space-y-1"
            >
              {thresholdErrors.map((err, idx) => (
                <div key={idx}>{err}</div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-x-8 gap-y-5 text-sm md:grid-cols-2">
            <label htmlFor="thresh-yellow-closure" className="block">
              <div className="flex justify-between font-medium">
                <span>Nhắm mắt → YELLOW</span>
                <span className="font-mono-tabular">{settings.thresholds.yellowClosureSec}s</span>
              </div>
              <input
                id="thresh-yellow-closure"
                type="range"
                aria-label="Ngưỡng thời gian nhắm mắt mức YELLOW (giây)"
                min={0.6}
                max={3.0}
                step={0.1}
                value={settings.thresholds.yellowClosureSec}
                onChange={(e) => applyThresholdPatch({ yellowClosureSec: Number(e.target.value) })}
                className="w-full accent-amber-500 mt-1"
              />
            </label>

            <label htmlFor="thresh-red-closure" className="block">
              <div className="flex justify-between font-medium">
                <span>Nhắm mắt → RED</span>
                <span className="font-mono-tabular">{settings.thresholds.redClosureSec}s</span>
              </div>
              <input
                id="thresh-red-closure"
                type="range"
                aria-label="Ngưỡng thời gian nhắm mắt mức RED (giây)"
                min={1.0}
                max={4.5}
                step={0.1}
                value={settings.thresholds.redClosureSec}
                onChange={(e) => applyThresholdPatch({ redClosureSec: Number(e.target.value) })}
                className="w-full accent-red-500 mt-1"
              />
            </label>

            <label htmlFor="thresh-yellow-perclos" className="block">
              <div className="flex justify-between font-medium">
                <span>PERCLOS → YELLOW</span>
                <span className="font-mono-tabular">{settings.thresholds.yellowPerclosPct}%</span>
              </div>
              <input
                id="thresh-yellow-perclos"
                type="range"
                aria-label="Ngưỡng PERCLOS mức YELLOW (phần trăm)"
                min={10}
                max={50}
                step={1}
                value={settings.thresholds.yellowPerclosPct}
                onChange={(e) => applyThresholdPatch({ yellowPerclosPct: Number(e.target.value) })}
                className="w-full accent-amber-500 mt-1"
              />
            </label>

            <label htmlFor="thresh-red-perclos" className="block">
              <div className="flex justify-between font-medium">
                <span>PERCLOS → RED</span>
                <span className="font-mono-tabular">{settings.thresholds.redPerclosPct}%</span>
              </div>
              <input
                id="thresh-red-perclos"
                type="range"
                aria-label="Ngưỡng PERCLOS mức RED (phần trăm)"
                min={15}
                max={65}
                step={1}
                value={settings.thresholds.redPerclosPct}
                onChange={(e) => applyThresholdPatch({ redPerclosPct: Number(e.target.value) })}
                className="w-full accent-red-500 mt-1"
              />
            </label>

            <label htmlFor="thresh-ema" className="block">
              <div className="flex justify-between font-medium">
                <span>Làm mượt (EMA α)</span>
                <span className="font-mono-tabular">{settings.thresholds.smoothingAlpha}</span>
              </div>
              <input
                id="thresh-ema"
                type="range"
                aria-label="Hệ số làm mượt EMA alpha"
                min={0.15}
                max={0.8}
                step={0.05}
                value={settings.thresholds.smoothingAlpha}
                onChange={(e) => applyThresholdPatch({ smoothingAlpha: Number(e.target.value) })}
                className="w-full accent-cyan-500 mt-1"
              />
            </label>

            <label htmlFor="thresh-cooldown" className="block">
              <div className="flex justify-between font-medium">
                <span>Chống lặp YELLOW</span>
                <span className="font-mono-tabular">
                  {Math.round(settings.thresholds.yellowCooldownMs / 1000)}s
                </span>
              </div>
              <input
                id="thresh-cooldown"
                type="range"
                aria-label="Thời gian chống lặp YELLOW Cooldown (giây)"
                min={5}
                max={60}
                step={5}
                value={Math.round(settings.thresholds.yellowCooldownMs / 1000)}
                onChange={(e) =>
                  applyThresholdPatch({ yellowCooldownMs: Number(e.target.value) * 1000 })
                }
                className="w-full accent-cyan-500 mt-1"
              />
            </label>
          </div>
        </div>
      </TabPanel>

      <TabPanel idPrefix="set" id="privacy" active={tab === 'privacy'}>
        <div className="vigil-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold">Hình ảnh không rời khỏi máy bạn</h2>
          {cameraStatus === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => stopLiveCamera('Người dùng tắt camera tại trang Cài đặt & Bảo mật.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
            >
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              Tắt camera ngay
            </button>
          )}
          </div>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm md:grid-cols-2">
            {PRIVACY_FACTS.map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold">{k}</dt>
                <dd className="mt-0.5 text-[var(--vigil-text-muted)]">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="flex items-start gap-2 rounded-lg bg-[var(--vigil-surface-elevated)] p-3 text-sm font-medium">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Máy dùng chung? Xuất JSON rồi xóa dữ liệu trước khi rời đi.
          </p>
        </div>

      <div className="vigil-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold">Dữ liệu trên máy này</h2>
              <p className="text-sm text-[var(--vigil-text-muted)]">
                <strong className="font-mono-tabular">{storageKB} KB</strong>, không có hình webcam.
                {backupAvailable && (
                  <span className="ml-1 inline-flex items-center gap-1 font-medium">
                    <Database className="h-3 w-3" aria-hidden="true" />
                    Còn bản sao lưu v1
                  </span>
                )}
              </p>
              {storageStatus.lastError && (
                <p role="alert" className="mt-1 text-sm font-semibold text-red-600 dark:text-red-300">
                  {storageStatus.lastError}
                </p>
              )}
            </div>
          </div>

          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 min-h-11 px-4 py-2 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa toàn bộ dữ liệu cục bộ
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-red-600 dark:text-red-300">
                Xóa hết, không khôi phục được?
              </span>
              <button
                type="button"
                onClick={() => {
                  wipeAllLocalData();
                  setConfirmWipe(false);
                  setWipedNotice(true);
                }}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
              >
                Xóa ngay
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="rounded-lg border border-[var(--vigil-border)] px-3 py-1.5 text-xs"
              >
                Hủy
              </button>
            </div>
          )}
        </div>

        {wipedNotice && (
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Đã xóa sạch toàn bộ dữ liệu cục bộ của VIGIL trên trình duyệt này.</span>
          </div>
        )}
      </div>
      </TabPanel>
    </div>
  );
};
