import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getOperationalGuidance } from '../../engine/operationalGuidance';
import {
  PVT_DURATION_MS,
  PVT_LAPSE_MS,
  PVT_MAX_SAVED,
  PVT_TIMEOUT_MS,
  classifyResponse,
  nextWaitMs,
  summarizePvt,
  type PvtResult,
  type PvtTrial,
} from '../../engine/pvt';
import { STORAGE_KEYS, loadFromStorage, saveToStorage } from '../../engine/storage';
import { useExperience } from '../../store/ExperienceContext';
import { useVigil } from '../../store/VigilContext';
import { useDialogFocus } from './useDialogFocus';

type Phase = 'INTRO' | 'RUNNING' | 'DONE' | 'STOPPED_BY_RED';

const ms = (value: number | null) => (value === null ? 'Chưa đo' : `${value} ms`);

/** One mark per trial; lapses are both taller and hollow so colour is not the only cue. */
const TrialMarks: React.FC<{ trials: PvtTrial[] }> = ({ trials }) => (
  <div className="flex h-20 items-end gap-1" aria-hidden="true">
    {trials.map((t, i) => {
      if (t.kind === 'FALSE_START') {
        return <span key={i} className="h-1 flex-1 rounded-sm bg-[var(--vigil-text-muted)]" />;
      }
      const rt = t.kind === 'TIMEOUT' ? 1000 : Math.min(1000, t.rtMs);
      const lapse = t.kind === 'TIMEOUT' || t.rtMs >= PVT_LAPSE_MS;
      return (
        <span
          key={i}
          style={{ height: `${Math.max(10, rt / 10)}%` }}
          className={`flex-1 rounded-sm ${
            lapse ? 'border-2 border-amber-500' : 'bg-cyan-600 dark:bg-cyan-400'
          }`}
        />
      );
    })}
  </div>
);

const ReactionDialog: React.FC = () => {
  const { setPvtOpen } = useExperience();
  const { alertEvaluation, activeRedIncident, selfReportedFatigue, setActivePage } = useVigil();
  const redActive =
    getOperationalGuidance(alertEvaluation, activeRedIncident, selfReportedFatigue).level === 'RED';

  const [phase, setPhase] = useState<Phase>('INTRO');
  const [stimulusOn, setStimulusOn] = useState(false);
  const [feedback, setFeedback] = useState('Chờ số xuất hiện…');
  const [remainingSec, setRemainingSec] = useState(PVT_DURATION_MS / 1000);
  const [result, setResult] = useState<PvtResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [history, setHistory] = useState<PvtResult[]>(() =>
    loadFromStorage<PvtResult[]>(STORAGE_KEYS.pvtResults, []),
  );

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const trialsRef = useRef<PvtTrial[]>([]);
  const shownAtRef = useRef<number | null>(null);
  const endsAtRef = useRef(0);
  const waitTimer = useRef<number | undefined>(undefined);
  const missTimer = useRef<number | undefined>(undefined);

  const close = useCallback(() => setPvtOpen(false), [setPvtOpen]);
  useDialogFocus(dialogRef, true, close);

  const clearTimers = useCallback(() => {
    window.clearTimeout(waitTimer.current);
    window.clearTimeout(missTimer.current);
  }, []);
  useEffect(() => clearTimers, [clearTimers]);
  useEffect(() => primaryRef.current?.focus(), [phase]);

  const finish = useCallback(() => {
    clearTimers();
    shownAtRef.current = null;
    setStimulusOn(false);
    const next: PvtResult = {
      id: `pvt_${Date.now()}`,
      takenAt: Date.now(),
      trials: trialsRef.current,
      ...summarizePvt(trialsRef.current),
    };
    const saved = [
      ...loadFromStorage<PvtResult[]>(STORAGE_KEYS.pvtResults, []),
      next,
    ].slice(-PVT_MAX_SAVED);
    const res = saveToStorage(STORAGE_KEYS.pvtResults, saved);
    setSaveError(res.ok ? null : (res.error ?? 'Không lưu được kết quả.'));
    setHistory(saved);
    setResult(next);
    setPhase('DONE');
  }, [clearTimers]);

  const scheduleNext = useCallback(() => {
    clearTimers();
    shownAtRef.current = null;
    setStimulusOn(false);
    const wait = nextWaitMs();
    if (performance.now() + wait >= endsAtRef.current) {
      waitTimer.current = window.setTimeout(
        finish,
        Math.max(0, endsAtRef.current - performance.now()),
      );
      return;
    }
    waitTimer.current = window.setTimeout(() => {
      setStimulusOn(true);
      shownAtRef.current = performance.now();
      missTimer.current = window.setTimeout(() => {
        trialsRef.current = [...trialsRef.current, { kind: 'TIMEOUT' }];
        setFeedback('Không có phản hồi: tính là một lần lỡ nhịp.');
        scheduleNext();
      }, PVT_TIMEOUT_MS);
    }, wait);
  }, [clearTimers, finish]);

  const start = () => {
    trialsRef.current = [];
    endsAtRef.current = performance.now() + PVT_DURATION_MS;
    setFeedback('Chờ số xuất hiện…');
    setRemainingSec(PVT_DURATION_MS / 1000);
    setPhase('RUNNING');
    scheduleNext();
  };

  const respond = useCallback(() => {
    const shownAt = shownAtRef.current;
    const trial: PvtTrial =
      shownAt === null
        ? { kind: 'FALSE_START' }
        : classifyResponse(performance.now() - shownAt);
    trialsRef.current = [...trialsRef.current, trial];
    setFeedback(
      trial.kind === 'VALID' ? `${Math.round(trial.rtMs)} ms` : 'Bấm sớm. Hãy chờ số xuất hiện.',
    );
    scheduleNext();
  }, [scheduleNext]);

  // The counter is written straight to the DOM so React re-renders do not add delay.
  useEffect(() => {
    if (phase !== 'RUNNING') return;
    let frame = 0;
    const tick = () => {
      const t = performance.now();
      if (counterRef.current && shownAtRef.current !== null) {
        counterRef.current.textContent = String(Math.round(t - shownAtRef.current));
      }
      setRemainingSec(Math.max(0, Math.ceil((endsAtRef.current - t) / 1000)));
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  // A real RED always wins over the self-check.
  useEffect(() => {
    if (redActive && phase === 'RUNNING') {
      clearTimers();
      shownAtRef.current = null;
      setPhase('STOPPED_BY_RED');
    }
  }, [redActive, phase, clearTimers]);

  const previous = result ? history.filter((h) => h.id !== result.id).slice(-1)[0] : undefined;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pvt-title"
      className="no-print fixed inset-0 z-[60] overflow-y-auto bg-[var(--vigil-bg)]"
    >
      <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 py-6 sm:py-10">
        <div className="flex items-start justify-between gap-4">
          <h2 id="pvt-title" className="vigil-display text-3xl font-semibold">
            Kiểm tra phản xạ 60 giây
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng bài kiểm tra phản xạ"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-slate-500/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {(phase === 'INTRO' || phase === 'STOPPED_BY_RED') && (
          <div className="mt-6 space-y-5 text-base leading-relaxed">
            {redActive ? (
              <>
                <p role="alert" className="rounded-lg bg-red-500/15 p-4 font-semibold text-red-800 dark:text-red-200">
                  Đang có cảnh báo RED hoặc tự báo rất buồn ngủ.{' '}
                  {phase === 'STOPPED_BY_RED' ? 'Bài kiểm tra đã dừng, không lưu kết quả. ' : ''}
                  Hãy xử lý việc này trước.
                </p>
                <button
                  ref={primaryRef}
                  type="button"
                  onClick={() => {
                    close();
                    setActivePage('overview');
                  }}
                  className="vigil-btn-primary"
                >
                  Về trang Tổng quan
                </button>
              </>
            ) : (
              <>
                <p>
                  Khi số bắt đầu chạy trên màn hình, chạm vào khung hoặc nhấn phím cách càng nhanh
                  càng tốt. Bấm trước khi số xuất hiện được tính là bấm sớm.
                </p>
                <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--vigil-text-muted)]">
                  <li>Chỉ làm khi đã có người trông vị trí, hoặc khi thử trong lớp học.</li>
                  <li>
                    Bài này phỏng theo Psychomotor Vigilance Task (Dinges &amp; Powell, 1985), rút
                    gọn để học tập. Nó không phải bài đo chuẩn và chưa được nhóm kiểm chứng.
                  </li>
                  <li>
                    Kết quả không đổi mức cảnh báo và không xác nhận bạn đủ tỉnh táo để quay lại ca.
                  </li>
                </ul>
                <button ref={primaryRef} type="button" onClick={start} className="vigil-btn-primary">
                  Bắt đầu
                </button>
              </>
            )}
          </div>
        )}

        {phase === 'RUNNING' && (
          <div className="mt-6 flex flex-1 flex-col gap-4">
            <button
              ref={primaryRef}
              type="button"
              aria-label="Phản hồi khi số xuất hiện"
              onPointerDown={(e) => {
                e.preventDefault();
                respond();
              }}
              onKeyDown={(e) => {
                if (e.key !== ' ' && e.key !== 'Enter') return;
                e.preventDefault();
                if (!e.repeat) respond();
              }}
              className="flex min-h-[46vh] w-full flex-1 touch-none select-none items-center justify-center rounded-xl bg-[var(--vigil-surface)] focus-visible:outline-none"
            >
              {stimulusOn ? (
                <span ref={counterRef} className="vigil-display text-8xl font-semibold tabular-nums">
                  0
                </span>
              ) : (
                <span className="h-3 w-3 rounded-full bg-[var(--vigil-text-muted)]" aria-hidden="true" />
              )}
            </button>
            <div className="flex justify-between text-sm text-[var(--vigil-text-muted)]">
              <span>{feedback}</span>
              <span className="font-mono-tabular">Còn {remainingSec} giây</span>
            </div>
          </div>
        )}

        {phase === 'DONE' && result && (
          <div className="mt-6 space-y-6">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-[var(--vigil-text-muted)]">Phản xạ trung vị</dt>
                <dd className="vigil-display text-4xl font-semibold">{ms(result.medianMs)}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--vigil-text-muted)]">Lỡ nhịp (từ {PVT_LAPSE_MS} ms)</dt>
                <dd className="vigil-display text-4xl font-semibold">{result.lapses}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--vigil-text-muted)]">Bấm sớm</dt>
                <dd className="vigil-display text-4xl font-semibold">{result.falseStarts}</dd>
              </div>
            </dl>
            <div>
              <TrialMarks trials={result.trials} />
              <p className="mt-2 text-sm text-[var(--vigil-text-muted)]">
                Mỗi cột là một lần phản hồi, càng cao càng chậm. Cột rỗng là lỡ nhịp. Nhanh nhất{' '}
                {ms(result.fastestMs)}, chậm nhất {ms(result.slowestMs)}.
              </p>
            </div>
            {previous && (
              <p className="text-sm">
                Lần trước ({new Date(previous.takenAt).toLocaleString('vi-VN', { hour12: false })}):
                trung vị {ms(previous.medianMs)}, {previous.lapses} lần lỡ nhịp.
              </p>
            )}
            <p className="rounded-lg bg-[var(--vigil-surface)] p-4 text-sm leading-relaxed">
              Kết quả này không cho biết bạn có an toàn để tiếp tục trực hay không. Nếu thấy mệt, hãy
              tự báo và bàn giao, kể cả khi phản xạ vẫn nhanh.
            </p>
            {saveError && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                {saveError}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                ref={primaryRef}
                type="button"
                onClick={() => {
                  close();
                  setActivePage('rest');
                }}
                className="vigil-btn-primary"
              >
                Về trang nghỉ và tự báo
              </button>
              <button type="button" onClick={start} disabled={redActive} className="vigil-btn-quiet">
                Làm lại
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ReactionTest: React.FC = () => {
  const { pvtOpen } = useExperience();
  return pvtOpen ? <ReactionDialog /> : null;
};

/** Entry point on the Rest page, with the most recent saved result. */
export const ReactionTestCard: React.FC = () => {
  const { pvtOpen, setPvtOpen } = useExperience();
  const [last, setLast] = useState<PvtResult | undefined>(undefined);
  useEffect(() => {
    if (!pvtOpen) setLast(loadFromStorage<PvtResult[]>(STORAGE_KEYS.pvtResults, []).slice(-1)[0]);
  }, [pvtOpen]);

  return (
    <section
      aria-label="Tự kiểm tra phản xạ"
      className="vigil-card flex flex-wrap items-center justify-between gap-4 p-5"
    >
      <div className="max-w-2xl">
        <h2 className="text-base font-bold">Tự kiểm tra phản xạ</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--vigil-text-muted)]">
          {last
            ? `Lần gần nhất ${new Date(last.takenAt).toLocaleString('vi-VN', { hour12: false })}: trung vị ${ms(last.medianMs)}, ${last.lapses} lần lỡ nhịp.`
            : 'Bài 60 giây phỏng theo Psychomotor Vigilance Task. Chưa có kết quả nào trên máy này.'}{' '}
          Chỉ để tự quan sát, không thay cho tự báo mệt mỏi.
        </p>
      </div>
      <button type="button" onClick={() => setPvtOpen(true)} className="vigil-btn-quiet">
        Bắt đầu bài 60 giây
      </button>
    </section>
  );
};
