import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import { AUTO_DEMO_STEPS, DEMO_SCENARIOS } from '../../engine/demoEngine';
import { ALERT_META } from '../common/StatusBadge';

export const DemoControlBar: React.FC = () => {
  const {
    demoBarExpanded,
    toggleDemoBar,
    presentationMode,
    togglePresentationMode,
    operationMode,
    demoScenario,
    selectDemoScenario,
    autoDemoActive,
    autoDemoPaused,
    autoDemoStepIndex,
    autoDemoStepElapsedSec,
    startAutoDemo,
    pauseAutoDemo,
    resumeAutoDemo,
    nextAutoDemoStep,
    prevAutoDemoStep,
    resetDemo,
  } = useVigil();

  if (!demoBarExpanded) return null;

  const currentStep = AUTO_DEMO_STEPS[autoDemoStepIndex];
  const totalDuration = AUTO_DEMO_STEPS.reduce((s, step) => s + step.durationSec, 0);
  const completedBefore = AUTO_DEMO_STEPS.slice(0, autoDemoStepIndex).reduce(
    (s, step) => s + step.durationSec,
    0,
  );
  const overallElapsed = Math.min(totalDuration, completedBefore + autoDemoStepElapsedSec);
  const overallPct = Math.round((overallElapsed / totalDuration) * 100);

  return (
    <section
      aria-label="Bảng điều khiển chế độ trình diễn DEMO MODE"
      className="no-print border-b border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-4 py-3 lg:px-6"
    >
      <div className="mx-auto max-w-[1680px] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Bảng DEMO · Dữ liệu mô phỏng
            </span>
            <span className="hidden xl:inline text-xs text-[var(--vigil-text-muted)]">
              Hoạt động không cần webcam · Reset DEMO không xóa hồ sơ nhóm.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!autoDemoActive ? (
              <button
                type="button"
                onClick={startAutoDemo}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#BD1933] px-3 text-xs font-semibold text-white hover:bg-[#a1152b]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Trình diễn tự động (~104s)
              </button>
            ) : autoDemoPaused ? (
              <button
                type="button"
                onClick={resumeAutoDemo}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Tiếp tục
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseAutoDemo}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-500"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Tạm dừng
              </button>
            )}

            <button
              type="button"
              onClick={prevAutoDemoStep}
              disabled={autoDemoStepIndex <= 0}
              title="Bước trước (Alt + ←)"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 text-xs font-medium hover:bg-slate-500/10 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Bước trước</span>
            </button>

            <button
              type="button"
              onClick={nextAutoDemoStep}
              disabled={autoDemoStepIndex >= AUTO_DEMO_STEPS.length - 1}
              title="Bước tiếp (Alt + →)"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 text-xs font-medium hover:bg-slate-500/10 disabled:opacity-40"
            >
              <span className="hidden sm:inline">Bước tiếp</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={resetDemo}
              title="Đặt lại kịch bản DEMO (không xóa dữ liệu nhóm)"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 text-xs font-medium hover:bg-slate-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset DEMO</span>
            </button>

            <button
              type="button"
              onClick={togglePresentationMode}
              aria-pressed={presentationMode}
              className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium md:hidden ${
                presentationMode
                  ? 'border-[#BD1933] bg-[#BD1933] text-white'
                  : 'border-[var(--vigil-border)] bg-[var(--vigil-surface)]'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trình bày</span>
            </button>

            <button
              type="button"
              onClick={toggleDemoBar}
              aria-label="Thu gọn bảng DEMO"
              title="Thu gọn bảng DEMO"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--vigil-text-muted)] hover:bg-slate-500/10 hover:text-[var(--vigil-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 8 Scenario Triggers */}
        <div className="flex flex-wrap gap-1.5">
          {DEMO_SCENARIOS.map((sc) => {
            const isSelected = operationMode === 'DEMO' && demoScenario === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectDemoScenario(sc.id)}
                title={sc.description}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? `${ALERT_META[sc.expectedLevel].badgeClass} font-semibold`
                    : 'border-[var(--vigil-border)] bg-[var(--vigil-surface)] text-[var(--vigil-text-muted)] hover:border-cyan-500/40 hover:text-[var(--vigil-text)]'
                }`}
              >
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: ALERT_META[sc.expectedLevel].accentHex }} />
                {sc.label}
              </button>
            );
          })}
        </div>

        {/* Active Auto Presentation Progress & Narration */}
        {autoDemoActive && currentStep && (
          <div className="rounded-lg border border-cyan-500/35 bg-[var(--vigil-surface)] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-cyan-700 dark:text-cyan-300">
                <span>
                  Bước {autoDemoStepIndex + 1}/{AUTO_DEMO_STEPS.length}: {currentStep.title}
                </span>
                {autoDemoPaused && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Đang tạm dừng
                  </span>
                )}
              </div>
              <span className="font-mono-tabular text-xs text-[var(--vigil-text-muted)]">
                {overallElapsed}s / {totalDuration}s ({overallPct}%)
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-12 text-sm">
              <p className="lg:col-span-8 leading-relaxed text-[var(--vigil-text)]">
                {currentStep.narration}
              </p>
              <p className="lg:col-span-4 rounded-md bg-cyan-500/8 px-3 py-2 text-sm leading-relaxed text-cyan-800 dark:text-cyan-300">
                <strong>Liên hệ tâm lý học:</strong> {currentStep.psychologyNote}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
