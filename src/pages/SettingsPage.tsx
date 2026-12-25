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
  ShieldCheck,
  Sliders,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { estimateLocalStorageUsageKB, hasLegacyBackup } from '../engine/storage';
import { AudioStatusBadge } from '../components/common/AudioStatusBadge';

export const SettingsPage: React.FC = () => {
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
      {/* Section 7: Comprehensive Privacy, Data Governance & Network Transparency */}
      <div className="vigil-card p-5 space-y-4 ">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold">
                Công bố Quyền riêng tư, Dữ liệu &amp; Minh bạch xử lý cục bộ
              </h2>
              <p className="text-sm text-[var(--vigil-text-muted)]">
                Công bố đầy đủ dữ liệu thu thập, mục đích, người xem, nơi lưu, thời hạn, cách xuất/xóa
                và rủi ro trên máy dùng chung.
              </p>
            </div>
          </div>
          {cameraStatus === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => stopLiveCamera('Người dùng tắt camera tại trang Cài đặt & Bảo mật.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
            >
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              Dừng Camera &amp; Giải phóng AI ngay
            </button>
          )}
        </div>

        {/* Structured Privacy Disclosure Matrix (Section 7) */}
        <div className="overflow-x-auto">
          <table className="vigil-stack-table w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-4 font-semibold whitespace-nowrap">Hạng mục công bố</th>
                <th className="py-2 font-semibold">Thông tin chi tiết &amp; giới hạn thực tế</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">Dữ liệu thu thập</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  (1) <strong>Khi bật Camera cục bộ (cần đồng ý):</strong> khung hình video chỉ xử
                  lý tức thời trong RAM bằng MediaPipe WASM cục bộ để tính số học EAR/MAR/PERCLOS/Pose;
                  tuyệt đối KHÔNG lưu ảnh hay video webcam. (2) <strong>Dữ liệu nhóm nhập:</strong>{' '}
                  cài đặt, baseline số học, nhật ký nghỉ/bàn giao, ý tưởng, ma trận, Think Aloud và
                  ảnh chụp bản mẫu giấy (do người dùng chủ động chọn tải). (3){' '}
                  <strong>Tự kiểm tra phản xạ:</strong> thời gian phản hồi của tối đa 20 lần gần
                  nhất, chỉ nằm trên máy này và không đi kèm hồ sơ JSON xuất ra.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">Mục đích sử dụng</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Chỉ phục vụ nghiên cứu, thực hành và trình diễn học phần ED3280 – Tâm lý học ứng
                  dụng (HUST – Nhóm 07). Không dùng cho giám sát nhân sự thật hay chẩn đoán y tế.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">Người có thể xem</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Chỉ người đang trực tiếp sử dụng trình duyệt này. Ứng dụng không có backend, không
                  có tài khoản và không gửi dữ liệu cá nhân hay hình ảnh lên máy chủ bên thứ ba.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">Nơi lưu &amp; Thời hạn lưu</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Lưu hoàn toàn trong <code>window.localStorage</code> của trình duyệt hiện tại cho
                  đến khi người dùng bấm nút <strong>Xóa toàn bộ dữ liệu cục bộ</strong> hoặc dọn bộ
                  nhớ trình duyệt. Tự động sao lưu bản dữ liệu cũ khi nâng cấp schema (không xóa dữ
                  liệu người dùng để chữa lỗi).
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">Cách xuất / Xóa dữ liệu</td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Xuất toàn bộ hồ sơ JSON (v2, kiểm tra schema, không kèm webcam) hoặc CSV tại trang{' '}
                  <strong>Báo cáo</strong>; xóa ngay lập tức bằng nút ở cuối trang này.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap text-amber-700 dark:text-amber-300">
                  Rủi ro máy dùng chung
                </td>
                <td className="py-2.5 text-amber-800 dark:text-amber-200">
                  <strong>Cảnh báo quan trọng:</strong> Nếu mở VIGIL trên máy tính phòng thực hành
                  hoặc máy chiếu dùng chung, dữ liệu trong <code>localStorage</code> vẫn còn lại cho
                  người dùng tiếp theo. Sau khi thuyết trình, hãy <strong>Xuất JSON hồ sơ</strong> về
                  máy cá nhân rồi nhấn <strong>Xóa toàn bộ dữ liệu cục bộ</strong>.
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                  Minh bạch request mạng
                </td>
                <td className="py-2.5 text-[var(--vigil-text-muted)]">
                  Toàn bộ MediaPipe WASM và mô hình <code>face_landmarker.task</code> được đóng gói
                  và nạp 100% từ chính nguồn ứng dụng (<code>/mediapipe/</code>), đã loại bỏ mọi
                  fallback CDN ngoài (<code>storage.googleapis.com</code>). Ngoại lệ tĩnh duy nhất:
                  nếu có kết nối mạng, trình duyệt có thể tải phông chữ tĩnh từ{' '}
                  <code>fonts.googleapis.com</code> / <code>fonts.gstatic.com</code> (chỉ tải font
                  CSS/woff2, không gửi dữ liệu người dùng hay hình ảnh).
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Technology Limitations Disclosure */}
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/8 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Công bố giới hạn công nghệ &amp; điều kiện báo cáo độ chính xác AI
          </div>
          <p className="leading-relaxed text-[var(--vigil-text-muted)]">
            MediaPipe Face Landmarker chỉ ước lượng hình học 2D/3D trên khuôn mặt;{' '}
            <strong>độ tin cậy điểm mặt không phải độ chính xác phát hiện ngủ gật đã đo</strong>.
            Bản mẫu chưa có tập dữ liệu ground-truth ca đêm thực tế nên chưa công bố chỉ số accuracy
            ngủ gật và luôn chuyển sang <strong>GRAY – KHÔNG ĐỦ DỮ LIỆU</strong> khi ánh sáng kém,
            kính phản quang hoặc mất khuôn mặt.
          </p>
        </div>
      </div>

      {/* Interface, Unified Audio Presets & Validated Thresholds */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="vigil-card p-5 space-y-4">
          <h3 className="text-sm font-bold">Giao diện &amp; Cấu hình âm thanh thống nhất</h3>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between vigil-card-elevated p-3">
              <div>
                <div className="font-semibold">Chế độ màu giao diện</div>
                <div className="text-[var(--vigil-text-muted)]">
                  Dark Mode tối ưu phòng trực ca đêm · Light Mode tối ưu phòng học sáng
                </div>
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
                    <Moon className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" /> Dark Mode
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Light Mode
                  </>
                )}
              </button>
            </div>

            <label
              htmlFor="setting-show-landmarks"
              className="flex items-center justify-between vigil-card-elevated p-3 cursor-pointer"
            >
              <div>
                <div className="font-semibold">Hiển thị điểm đặc trưng khuôn mặt (Landmarks)</div>
                <div className="text-[var(--vigil-text-muted)]">
                  Bật/tắt lưới điểm mắt – miệng trên khung giám sát
                </div>
              </div>
              <input
                id="setting-show-landmarks"
                type="checkbox"
                checked={settings.showLandmarks}
                onChange={(e) => updateSettings({ showLandmarks: e.target.checked })}
                className="h-4 w-4 accent-cyan-500"
              />
            </label>

            <label
              htmlFor="setting-autostop-camera"
              className="flex items-center justify-between vigil-card-elevated p-3 cursor-pointer"
            >
              <div>
                <div className="font-semibold">Tự động tắt camera &amp; giải phóng MediaPipe khi rời trang</div>
                <div className="text-[var(--vigil-text-muted)]">
                  Dừng toàn bộ media track và worker ngay khi rời Tổng quan / Giám sát
                </div>
              </div>
              <input
                id="setting-autostop-camera"
                type="checkbox"
                checked={settings.autoStopCameraOnLeave}
                onChange={(e) => updateSettings({ autoStopCameraOnLeave: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            {/* Unified Industrial Simulation Audio Panel (Web Audio WAV Pack + Autoplay-Safe Controls) */}
            <div className="vigil-card-elevated p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">Hệ thống âm thanh cảnh báo (Web Audio WAV)</span>
                  <AudioStatusBadge audioState={audioState} />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {!audioState.armed ||
                  audioState.status === 'AUTOPLAY_BLOCKED' ||
                  audioState.status === 'ERROR' ? (
                    <button
                      type="button"
                      onClick={() => void enableAlarmAudio()}
                      className="inline-flex items-center gap-1 rounded-md bg-cyan-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Bật âm cảnh báo
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => disableAlarmAudio()}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
                    >
                      Tắt hệ thống âm
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[0.75rem] leading-relaxed text-[var(--vigil-text-muted)] space-y-1">
                <p>
                  Trạng thái AudioContext: <strong>{audioState.contextState}</strong> · Tệp WAV đã
                  giải mã: <strong>{audioState.loadedSounds.length}/4</strong> (
                  <code>/audio/*.wav</code>, PCM16 mono 48kHz — tổng hợp nguyên bản cho bản mẫu
                  VIGIL, <strong>không phải</strong> bản ghi nhà máy và <strong>không</strong> gắn
                  nhãn chứng nhận IEC/ISA/SCADA).
                </p>
                {audioState.lastError && (
                  <p className="font-semibold text-red-700 dark:text-red-300">
                    Chi tiết lỗi âm thanh: {audioState.lastError}
                  </p>
                )}
                <p>
                  Lưu ý trình duyệt: âm chỉ sẵn sàng sau khi bạn chủ động bấm{' '}
                  <strong>Bật âm cảnh báo</strong> hoặc <strong>Thử âm</strong>. Không cam kết âm
                  chắc chắn phát khi trình duyệt hoặc hệ điều hành đình chỉ tab chạy nền.
                </p>
              </div>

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
                      Tắt tiếng toàn cục (Global Mute:{' '}
                      {audioState.muted ? 'ĐANG TẮT TIẾNG' : 'Đang mở tiếng'})
                    </span>
                  </div>
                  <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                    Chỉ là điều khiển đầu ra âm thanh — KHÔNG phải ACK, KHÔNG xóa RED hay hoàn tất
                    bàn giao.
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
                  className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                    settings.audioStyle === 'INDUSTRIAL_SIM'
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                      : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                  }`}
                >
                  <div>Chuông gốc VIGIL (Mặc định)</div>
                  <div className="mt-0.5 text-[0.75rem] font-normal opacity-85">
                    Đúng bộ âm trong VIGIL_Alarm_Preview.mp3: vàng, đỏ, mất dữ liệu và xác nhận.
                    Cảnh báo đỏ lặp đúng đoạn chuông đỏ gốc.
                  </div>
                </button>
                <button
                  type="button"
                  aria-pressed={settings.audioStyle === 'CLASSROOM_GENTLE'}
                  onClick={() => {
                    updateSettings({ audioStyle: 'CLASSROOM_GENTLE' });
                  }}
                  className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                    settings.audioStyle === 'CLASSROOM_GENTLE'
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                      : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                  }`}
                >
                  <div>Êm dịu cho lớp học (Khác chuông gốc)</div>
                  <div className="mt-0.5 text-[0.75rem] font-normal opacity-85">
                    Âm sin nhẹ tăng dần biên độ khi cần trình diễn trong phòng học yên tĩnh
                  </div>
                </button>
              </div>

              {/* Software Master Gain Slider 0-100% (Default 35% = 0.35, NOT calibrated dB SPL!) */}
              <div className="space-y-1.5 pt-1 border-t border-[var(--vigil-border-subtle)]">
                <label
                  htmlFor="setting-audio-volume"
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold">
                    Hệ số âm lượng phần mềm (Master Gain):{' '}
                    <span className="font-mono-tabular">
                      {Math.round((settings.audioVolume ?? 0.35) * 100)}% (
                      {(settings.audioVolume ?? 0.35).toFixed(2)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateSettings({ audioVolume: 0.35 })}
                    className="text-[0.75rem] text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    Về mặc định 35%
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
                <p className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                  Phần trăm là hệ số điều khiển phần mềm (mặc định 0,35 / 35%),{' '}
                  <strong>không phải mức đo dB SPL tại tai</strong>; độ lớn thực tế phụ thuộc loa
                  và âm lượng thiết bị.
                </p>
              </div>

              {/* Configurable Unresolved-RED Reminder after ACK */}
              <div className="space-y-1.5 pt-2 border-t border-[var(--vigil-border-subtle)]">
                <div className="text-xs font-semibold">
                  Chính sách nhắc lại RED chưa xử lý sau khi đã ACK
                </div>
                <p className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                  Bấm <strong>Đã nhận cảnh báo (ACK)</strong> sẽ dừng vòng lặp RED của sự kiện đó
                  nhưng giữ nguyên RED, yêu cầu bàn giao và nhật ký. Nếu vẫn chưa xử lý xong:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { sec: 0, label: 'Tắt nhắc lại' },
                    { sec: 30, label: 'Nhắc sau 30s' },
                    { sec: 60, label: 'Nhắc sau 60s (Mặc định)' },
                    { sec: 120, label: 'Nhắc sau 120s' },
                  ].map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      aria-pressed={settings.redReminderIntervalSec === opt.sec}
                      onClick={() => updateSettings({ redReminderIntervalSec: opt.sec })}
                      className={`rounded-md border px-2.5 py-1 text-[0.75rem] font-semibold ${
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

              {/* Audition / Test Every Sound Level + Stop Test (NEVER triggers operational alerts!) */}
              <div className="space-y-2 pt-2 border-t border-[var(--vigil-border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    Nghe thử từng mức âm (không tạo cảnh báo thật)
                  </span>
                  <button
                    type="button"
                    onClick={() => stopTestAlarm()}
                    disabled={audioState.activeMode !== 'TEST'}
                    className="inline-flex items-center gap-1 rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1 text-xs font-semibold disabled:opacity-45 hover:bg-slate-500/10"
                  >
                    <Square className="h-3 w-3" aria-hidden="true" />
                    Dừng thử
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('YELLOW')}
                    className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Thử YELLOW (1,4s)
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('RED')}
                    className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-500"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Thử RED (loop 1,8s)
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('GRAY')}
                    className="inline-flex items-center gap-1 rounded border border-slate-500/40 bg-slate-500/12 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Thử GRAY (0,8s)
                  </button>
                  <button
                    type="button"
                    onClick={() => void playTestAlarm('ACK')}
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/12 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Thử ACK (0,4s)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Prototype Thresholds Tuning with Strict YELLOW < RED Validation & Labels */}
        <div className="vigil-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h3 className="text-sm font-bold">
                Ngưỡng thử nghiệm bản mẫu (Kiểm tra YELLOW &lt; RED)
              </h3>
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

          <div className="space-y-3 text-xs">
            <label htmlFor="thresh-yellow-closure" className="block">
              <div className="flex justify-between font-medium">
                <span>Thời gian nhắm mắt → YELLOW (giây)</span>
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
                <span>Thời gian nhắm mắt → RED (giây — phải lớn hơn YELLOW)</span>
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
                <span>PERCLOS → YELLOW (%)</span>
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
                <span>PERCLOS → RED (% — phải lớn hơn YELLOW)</span>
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
                <span>Hệ số làm mượt EMA (α)</span>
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
                <span>Chống lặp YELLOW Cooldown (giây — KHÔNG bao giờ chặn RED)</span>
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
      </div>

      {/* Local Data Management, Safe Migration Status & Wipe */}
      <div className="vigil-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold">Quản lý dữ liệu phi hình ảnh cục bộ &amp; Sao lưu</h3>
              <p className="text-sm text-[var(--vigil-text-muted)]">
                Dung lượng LocalStorage VIGIL:{' '}
                <strong className="font-mono-tabular">{storageKB} KB</strong> (không gồm video/ảnh
                webcam) ·{' '}
                {backupAvailable ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                    <Database className="h-3 w-3" aria-hidden="true" />
                    Đã giữ bản sao lưu migration v1
                  </span>
                ) : (
                  <span>Schema v2 đang hoạt động</span>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa toàn bộ dữ liệu cục bộ
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-red-600 dark:text-red-300">
                Xác nhận xóa sạch mọi dữ liệu đã lưu trên trình duyệt này?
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
    </div>
  );
};
