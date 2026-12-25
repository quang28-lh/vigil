import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  MoonStar,
  PhoneCall,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import { useVigilClock } from '../../store/ClockContext';

function formatMMSS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const READINESS_LABELS: Record<number, string> = {
  1: '1/5 · Rất buồn ngủ',
  2: '2/5 · Còn mệt mỏi',
  3: '3/5 · Tạm ổn',
  4: '4/5 · Tỉnh táo',
  5: '5/5 · Hoàn toàn tỉnh táo',
};

/**
 * Minimalist low-stimulation Rest Screen Overlay (Section 2 & Section 7).
 * - NEVER defaults readiness score to 4/5 (starts null / unanswered).
 * - Blocks confirming recovery when score is null or <= 2/5.
 * - Closing early logs INTERRUPTED rest without resetting recovery schedule.
 * - Provides escalation branch ("Báo điều hành phân ca") when still fatigued.
 */
export const RestScreenOverlay: React.FC = () => {
  const {
    isResting,
    restOverlayOpen,
    restSchedule,
    finishRest,
    activeHandover,
    enterReadinessCheck,
    escalateHandoverToSupervisor,
    initiateHandover,
    setActivePage,
  } = useVigil();
  const { restElapsedSec } = useVigilClock();

  // Section 2: MUST start unanswered (null), NEVER default to 4/5!
  const [readinessScore, setReadinessScore] = useState<number | null>(null);
  const [readinessChecked, setReadinessChecked] = useState(false);
  const [returnNote, setReturnNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isResting || !restOverlayOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    setReadinessScore(null);
    setReadinessChecked(false);
    setReturnNote('');
    setErrorMsg(null);
    headingRef.current?.focus();

    return () => {
      prevFocusRef.current?.focus();
    };
  }, [isResting, restOverlayOpen]);

  if (!isResting || !restOverlayOpen) return null;

  const targetSec = Math.max(60, restSchedule.suggestedBreakMin * 60);
  const pct = Math.min(100, Math.round((restElapsedSec / targetSec) * 100));

  const breathPhase = restElapsedSec % 10;
  const breathText =
    breathPhase < 4
      ? 'Hít vào chậm rãi (4 giây)...'
      : breathPhase < 6
        ? 'Giữ nhịp nhẹ nhàng...'
        : 'Thở ra từ từ, thả lỏng vùng mắt (4 giây)...';

  const isScoreTooLow = readinessScore !== null && readinessScore <= 2;
  const canConfirmRecovery =
    readinessChecked && readinessScore !== null && readinessScore >= 3;

  const handleConfirmRecovery = () => {
    const res = finishRest({
      readinessScore,
      readinessConfirmed: readinessChecked,
      note: returnNote,
      cancelledEarly: false,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Không thể xác nhận phục hồi.');
      return;
    }
    setReadinessScore(null);
    setReadinessChecked(false);
    setReturnNote('');
    setErrorMsg(null);
  };

  const handleCloseInterrupted = () => {
    finishRest({
      readinessScore: null,
      readinessConfirmed: false,
      note:
        returnNote.trim() ||
        'Nghỉ bị gián đoạn — đóng màn hình nghỉ trước khi xác nhận phục hồi (không đặt lại lịch nghỉ).',
      cancelledEarly: true,
    });
    setReadinessScore(null);
    setReadinessChecked(false);
    setReturnNote('');
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1014] p-4 sm:p-6 text-slate-100 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rest-overlay-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#121920] p-6 sm:p-8 text-center space-y-5 shadow-2xl my-auto">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <MoonStar className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
            Màn hình nghỉ ngơi tối giản · Phục hồi nhận thức
          </p>
          <h2
            id="rest-overlay-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-xl sm:text-2xl font-bold tracking-tight focus:outline-none"
          >
            Hãy để mắt và não bộ phục hồi đúng lúc
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            {activeHandover?.peerName
              ? `Vị trí trực đã được bàn giao cho ${activeHandover.peerName}.`
              : 'Rời mắt khỏi bảng điều khiển, hít thở đều và vận động nhẹ.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/75 px-6 py-5">
          <div className="font-mono-tabular text-5xl font-bold tracking-tight text-emerald-400">
            {formatMMSS(restElapsedSec)}
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Mục tiêu tham khảo: {restSchedule.suggestedBreakMin}:00 ({pct}%)
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500/85 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-1 text-xs text-cyan-300">
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{breathText}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-left space-y-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Đánh giá mức tỉnh táo trước khi quay lại nhiệm vụ
          </div>

          {activeHandover && activeHandover.stage === 'RESTING' ? (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-slate-300">
                Bạn đang trong chu trình bàn giao ca trực với{' '}
                <strong>{activeHandover.peerName}</strong>. Khi nghỉ xong, chuyển sang bước{' '}
                <strong>7. Đánh giá lại</strong> để tự chấm mức tỉnh táo (không mặc định sẵn điểm)
                trước khi tiếp quản lại vị trí.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCloseInterrupted}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Đóng tạm (chưa xác nhận phục hồi)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    finishRest({
                      readinessScore: null,
                      readinessConfirmed: false,
                      note:
                        returnNote ||
                        'Chuyển sang bước Đánh giá lại của quy trình bàn giao (chưa xác nhận phục hồi).',
                      cancelledEarly: true,
                    });
                    enterReadinessCheck();
                    setActivePage('handover');
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Sang bước Đánh giá lại bàn giao
                </button>
              </div>
            </div>
          ) : (
            <>
              <fieldset className="space-y-2 text-xs">
                <legend className="font-semibold text-slate-200">
                  Chọn mức tỉnh táo hiện tại (bắt buộc tự chọn · không có giá trị mặc định):
                </legend>
                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((val) => {
                    const selected = readinessScore === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={selected}
                        aria-label={`Chọn mức tỉnh táo ${val} trên 5: ${READINESS_LABELS[val]}`}
                        onClick={() => {
                          setReadinessScore(val);
                          setErrorMsg(null);
                        }}
                        className={`rounded-lg border py-2 font-mono-tabular text-sm font-bold transition-colors ${
                          selected
                            ? val <= 2
                              ? 'border-red-500 bg-red-500/25 text-red-200'
                              : 'border-emerald-500 bg-emerald-500/25 text-emerald-200'
                            : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-cyan-500/50'
                        }`}
                      >
                        {val}/5
                      </button>
                    );
                  })}
                </div>
                <div className="text-[0.75rem] text-slate-400">
                  {readinessScore === null
                    ? 'Chưa chọn mức tỉnh táo — nút xác nhận phục hồi đang khóa.'
                    : READINESS_LABELS[readinessScore]}
                </div>
                {isScoreTooLow && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-500/45 bg-red-500/12 p-2.5 text-xs text-red-200">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-red-400 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      Mức {readinessScore}/5 <strong>chưa đủ sẵn sàng</strong> quay lại ca trực. Hệ
                      thống chặn xác nhận phục hồi ở mức 1–2/5 — hãy tiếp tục nghỉ thêm hoặc báo
                      điều hành bố trí thay ca.
                    </span>
                  </div>
                )}
              </fieldset>

              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={readinessChecked}
                  onChange={(e) => {
                    setReadinessChecked(e.target.checked);
                    setErrorMsg(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-emerald-500"
                />
                <span>
                  Tôi xác nhận đã nghỉ đủ, mắt dễ chịu hơn và đánh giá trung thực mức sẵn sàng của
                  bản thân.
                </span>
              </label>

              <input
                type="text"
                aria-label="Ghi chú ngắn sau phiên nghỉ"
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                placeholder="Ghi chú ngắn sau phiên nghỉ (tùy chọn)..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
              />

              {errorMsg && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/12 p-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCloseInterrupted}
                  className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Đóng (chưa xác nhận phục hồi)
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {isScoreTooLow && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseInterrupted();
                        if (activeHandover) {
                          escalateHandoverToSupervisor(readinessScore, returnNote);
                        } else {
                          initiateHandover(
                            `Sau khi nghỉ vẫn còn mệt (tự đánh giá ${readinessScore}/5) — cần điều hành bố trí thay ca.`,
                            undefined,
                            undefined,
                            'USER_INPUT',
                          );
                        }
                        setActivePage('handover');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500"
                    >
                      {activeHandover ? (
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Báo điều hành / Bàn giao
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!canConfirmRecovery}
                    onClick={handleConfirmRecovery}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Xác nhận phục hồi &amp; Kết thúc nghỉ
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
