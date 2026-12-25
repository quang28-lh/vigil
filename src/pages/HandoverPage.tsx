import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  PhoneCall,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import { useExperience } from '../store/ExperienceContext';
import { buildStatusDraft } from '../engine/shiftTimeline';
import type { HandoverStage } from '../types/vigil';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';

const PIPELINE_STEPS: { stage: HandoverStage; label: string }[] = [
  { stage: 'RISK_DETECTED', label: 'Phát hiện' },
  { stage: 'SUPPORT_REQUESTED', label: 'Yêu cầu' },
  { stage: 'AWAITING_PEER', label: 'Chờ nhận' },
  { stage: 'CHECKLIST_IN_PROGRESS', label: 'Kiểm tra' },
  { stage: 'HANDOVER_COMPLETED', label: 'Đã giao' },
  { stage: 'RESTING', label: 'Nghỉ' },
  { stage: 'READINESS_CHECK', label: 'Quay lại' },
];

const READINESS_LABELS: Record<number, string> = {
  1: '1/5 · Rất buồn ngủ (Chặn quay lại)',
  2: '2/5 · Còn mệt mỏi (Chặn quay lại)',
  3: '3/5 · Tạm đủ tỉnh táo',
  4: '4/5 · Tỉnh táo ổn định',
  5: '5/5 · Hoàn toàn tỉnh táo',
};

function getStageRank(stage: HandoverStage | null): number {
  if (!stage || stage === 'IDLE') return 0;
  if (stage === 'NEEDS_MORE_REST' || stage === 'ESCALATED_TO_SUPERVISOR') return 7;
  const idx = PIPELINE_STEPS.findIndex((s) => s.stage === stage);
  return idx >= 0 ? idx + 1 : 0;
}

export const HandoverPage: React.FC = () => {
  const {
    activeHandover,
    handoverHistory,
    handoverRole,
    setHandoverRole,
    alertEvaluation,
    initiateHandover,
    peerAcceptHandover,
    updateHandoverDetails,
    completeHandover,
    enterRestFromHandover,
    enterReadinessCheck,
    completeReadinessAndResume,
    escalateHandoverToSupervisor,
    cancelHandover,
    incidentHistory,
    activeRedIncident,
  } = useVigil();

  const { shiftSegments } = useExperience();
  const [operatorName, setOperatorName] = useState('KTV Trực Ca Đêm #01');
  const [stationName, setStationName] = useState('Phòng điều khiển trung tâm – Trạm #02');
  const [triggerNote, setTriggerNote] = useState('');
  const [peerNameInput, setPeerNameInput] = useState('Đ/c Nguyễn Văn B – Điều hành ca');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Section 2: Readiness score MUST start null (unanswered) — NEVER default to 4/5!
  const [readinessScore, setReadinessScore] = useState<number | null>(null);
  const [readinessNote, setReadinessNote] = useState('');
  const [readinessError, setReadinessError] = useState<string | null>(null);

  // Explicit cancel-with-reason panel
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReasonInput, setCancelReasonInput] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);

  const currentRank = getStageRank(activeHandover?.stage ?? null);

  const handleComplete = () => {
    const res = completeHandover();
    if (!res.ok) {
      setValidationError(res.error ?? 'Không thể hoàn thành bàn giao.');
    } else {
      setValidationError(null);
    }
  };

  const handleConfirmCancel = () => {
    const res = cancelHandover(cancelReasonInput);
    if (!res.ok) {
      setCancelError(res.error ?? 'Vui lòng nhập lý do hủy.');
      return;
    }
    setCancelOpen(false);
    setCancelReasonInput('');
    setCancelError(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--vigil-text-muted)]">
          Bản mẫu trên một máy, không gửi thông báo ra ngoài.
        </p>
        <div className="flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-1">
          <button
            type="button"
            aria-pressed={handoverRole === 'OPERATOR'}
            onClick={() => setHandoverRole('OPERATOR')}
            className={`inline-flex items-center gap-1.5 min-h-11 rounded-md px-3.5 text-sm font-semibold transition-colors ${
              handoverRole === 'OPERATOR'
                ? 'bg-[var(--vigil-text)] text-[var(--vigil-surface)]'
                : 'text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Nhân viên trực
          </button>
          <button
            type="button"
            aria-pressed={handoverRole === 'SUPERVISOR'}
            onClick={() => setHandoverRole('SUPERVISOR')}
            className={`inline-flex items-center gap-1.5 min-h-11 rounded-md px-3.5 text-sm font-semibold transition-colors ${
              handoverRole === 'SUPERVISOR'
                ? 'bg-[var(--vigil-text)] text-[var(--vigil-surface)]'
                : 'text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đồng nghiệp</span>
            {activeHandover?.stage === 'AWAITING_PEER' && handoverRole !== 'SUPERVISOR' && (
              <span className="rounded bg-slate-500/25 px-1.5 py-0.5 text-xs font-bold">
                1<span className="sr-only"> phiếu chờ nhận</span>
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 7-Stage Handover Flow Bar */}
      <ol className="vigil-card grid grid-cols-7 gap-1 px-2 py-4 sm:px-5" aria-label="7 bước bàn giao">
        {PIPELINE_STEPS.map((step, index) => {
          const stepNum = index + 1;
          const isCompleted = currentRank > stepNum;
          const isCurrent = currentRank === stepNum;
          return (
            <li
              key={step.stage}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative flex flex-col items-center gap-1.5 text-center"
            >
              {index > 0 && (
                <span
                  className={`absolute right-1/2 top-4 -z-0 h-0.5 w-full ${
                    currentRank >= stepNum ? 'bg-[var(--vigil-text)]' : 'bg-[var(--vigil-border)]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                  isCurrent || isCompleted
                    ? 'border-[var(--vigil-text)] bg-[var(--vigil-text)] text-[var(--vigil-surface)]'
                    : 'border-[var(--vigil-border)] bg-[var(--vigil-surface)] text-[var(--vigil-text-muted)]'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" aria-label="xong" /> : stepNum}
              </span>
              <span
                className={`text-xs leading-tight sm:text-sm ${
                  isCurrent ? 'font-bold' : 'text-[var(--vigil-text-muted)]'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Main Interactive Area */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {!activeHandover ? (
          <div className="vigil-card p-5 xl:col-span-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <ArrowLeftRight className="h-5 w-5 text-cyan-500" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold">Yêu cầu bàn giao</h2>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Hiện tại: <strong>{alertEvaluation.level}</strong> –{' '}
                  {alertEvaluation.title}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
              <label className="space-y-1">
                <span className="font-semibold">Người trực</span>
                <input
                  type="text"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Vị trí</span>
                <input
                  type="text"
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold">Lý do</span>
              <input
                type="text"
                value={triggerNote}
                onChange={(e) => setTriggerNote(e.target.value)}
                placeholder="VD: Mệt, cần thay 15 phút"
                className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                initiateHandover(
                  triggerNote.trim() ||
                    `Yêu cầu bàn giao từ trạng thái ${alertEvaluation.level} (${alertEvaluation.title})`,
                  operatorName,
                  stationName,
                )
              }
              className="vigil-btn-primary gap-2"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              Gửi yêu cầu hỗ trợ bàn giao
            </button>
          </div>
        ) : (
          <div className="vigil-card p-5 xl:col-span-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--vigil-border)] pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold">Phiếu bàn giao</h2>
                  <ProvenanceBadge provenance={activeHandover.provenance} compact />
                </div>
                <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">
                  {activeHandover.operatorName} · {activeHandover.stationName}
                </p>
                <p className="mt-0.5 text-sm text-[var(--vigil-text-muted)]">
                  Lý do: {activeHandover.triggerReason}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancelOpen((v) => !v);
                  setCancelError(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] min-h-11 px-3.5 text-sm text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Hủy phiếu
              </button>
            </div>

            {/* Cancel-with-reason inline panel */}
            {cancelOpen && (
              <div className="rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-2.5 text-sm">
                <div className="font-bold">
                  Vì sao hủy? (bắt buộc)
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    aria-label="Lý do hủy phiếu bàn giao"
                    value={cancelReasonInput}
                    onChange={(e) => {
                      setCancelReasonInput(e.target.value);
                      setCancelError(null);
                    }}
                    placeholder="VD: Bấm nhầm"
                    className="flex-1 min-w-[220px] rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    className="vigil-btn-primary inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold"
                  >
                    Xác nhận hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelOpen(false)}
                    className="rounded-lg border border-[var(--vigil-border)] px-3 py-2"
                  >
                    Đóng
                  </button>
                </div>
                {cancelError && (
                  <p className="font-medium text-red-700 dark:text-red-300">{cancelError}</p>
                )}
              </div>
            )}

            {/* STAGE: AWAITING PEER */}
            {activeHandover.stage === 'AWAITING_PEER' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Đang chờ người nhận ca
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--vigil-text)]">
                    Giữ vị trí cho đến khi có người nhận. Hệ thống không tự xác nhận thay.
                  </p>
                </div>

                {handoverRole === 'OPERATOR' ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-500/35 bg-cyan-500/8 p-3.5 text-xs">
                    <span className="text-sm">Đóng vai đồng nghiệp để nhận phiếu này.</span>
                    <button
                      type="button"
                      onClick={() => setHandoverRole('SUPERVISOR')}
                      className="vigil-btn-primary inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold"
                    >
                      Chuyển sang góc nhìn Đồng nghiệp →
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-3">
                    <div className="text-sm font-bold">
                      Người nhận ca
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        aria-label="Họ tên người tiếp nhận bàn giao"
                        value={peerNameInput}
                        onChange={(e) => setPeerNameInput(e.target.value)}
                        placeholder="Họ tên"
                        className="flex-1 min-w-[220px] rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => peerAcceptHandover(peerNameInput)}
                        disabled={!peerNameInput.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-45"
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        Xác nhận tiếp nhận bàn giao
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STAGE: CHECKLIST IN PROGRESS & HANDOVER COMPLETED */}
            {(activeHandover.stage === 'CHECKLIST_IN_PROGRESS' ||
              activeHandover.stage === 'HANDOVER_COMPLETED') && (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Người nhận: {activeHandover.peerName}
                  </div>
                  <span className="font-mono-tabular text-xs text-[var(--vigil-text-muted)]">
                    {activeHandover.peerAcceptedAt
                      ? new Date(activeHandover.peerAcceptedAt).toLocaleTimeString('vi-VN', {
                          hour12: false,
                        })
                      : ''}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--vigil-text-muted)]">
                    <ClipboardCheck className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                    4 mục bắt buộc
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="vigil-card-elevated p-3 space-y-2">
                      <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                          checked={activeHandover.checklist.currentStatusConfirmed}
                          onChange={(e) =>
                            updateHandoverDetails({
                              checklist: { currentStatusConfirmed: e.target.checked },
                            })
                          }
                          className="h-5 w-5 shrink-0 accent-cyan-500"
                        />
                        <span>1. Tình trạng vận hành</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú tình trạng vận hành hiện tại"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.currentStatusNote}
                        onChange={(e) =>
                          updateHandoverDetails({ currentStatusNote: e.target.value })
                        }
                        placeholder="Hệ thống đang thế nào?"
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] min-h-11 px-3 text-sm"
                      />
                      {activeHandover.stage !== 'HANDOVER_COMPLETED' && (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={activeHandover.currentStatusNote.trim() !== ''}
                            onClick={() =>
                              updateHandoverDetails({
                                currentStatusNote: buildStatusDraft(
                                  shiftSegments,
                                  activeRedIncident
                                    ? [...incidentHistory, activeRedIncident]
                                    : incidentHistory,
                                  Date.now(),
                                ),
                              })
                            }
                            className="h-11 rounded-lg border border-[var(--vigil-text-muted)] px-3 text-sm font-semibold disabled:opacity-45"
                          >
                            Soạn nháp từ nhật ký phiên
                          </button>
                          <span className="text-sm text-[var(--vigil-text-muted)]">
                            Nhớ đọc lại rồi mới đánh dấu.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="vigil-card-elevated p-3 space-y-2">
                      <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                          checked={activeHandover.checklist.unfinishedTasksConfirmed}
                          onChange={(e) =>
                            updateHandoverDetails({
                              checklist: { unfinishedTasksConfirmed: e.target.checked },
                            })
                          }
                          className="h-5 w-5 shrink-0 accent-cyan-500"
                        />
                        <span>2. Việc còn dở</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú nhiệm vụ chưa hoàn thành"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.unfinishedTasksNote}
                        onChange={(e) =>
                          updateHandoverDetails({ unfinishedTasksNote: e.target.value })
                        }
                        placeholder="Cần theo dõi tiếp việc gì?"
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] min-h-11 px-3 text-sm"
                      />
                    </div>

                    <div className="vigil-card-elevated p-3 space-y-2">
                      <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                          checked={activeHandover.checklist.technicalAlertsChecked}
                          onChange={(e) =>
                            updateHandoverDetails({
                              checklist: { technicalAlertsChecked: e.target.checked },
                            })
                          }
                          className="h-5 w-5 shrink-0 accent-cyan-500"
                        />
                        <span>3. Cảnh báo kỹ thuật</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú cảnh báo kỹ thuật đang tồn tại"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.technicalAlertsNote}
                        onChange={(e) =>
                          updateHandoverDetails({ technicalAlertsNote: e.target.value })
                        }
                        placeholder="Có hoặc không có"
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] min-h-11 px-3 text-sm"
                      />
                    </div>

                    <div className="vigil-card-elevated p-3">
                      <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                          checked={activeHandover.checklist.receiverConfirmed}
                          onChange={(e) =>
                            updateHandoverDetails({
                              checklist: { receiverConfirmed: e.target.checked },
                            })
                          }
                          className="h-5 w-5 shrink-0 accent-cyan-500"
                        />
                        <span>
                          4. {activeHandover.peerName} đã nắm rõ và tiếp quản
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {validationError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{validationError}</span>
                  </div>
                )}

                {activeHandover.stage === 'CHECKLIST_IN_PROGRESS' ? (
                  <button
                    type="button"
                    onClick={handleComplete}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 min-h-11 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Xác nhận hoàn thành bàn giao (đủ 4/4 mục)
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/45 bg-emerald-500/12 p-4">
                    <div className="text-xs">
                      <div className="font-bold text-emerald-700 dark:text-emerald-300">
                        Đã bàn giao đủ 4/4 mục
                      </div>
                      <p className="mt-0.5 text-[var(--vigil-text-muted)]">
                        {activeHandover.peerName} đang giữ vị trí.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterRestFromHandover()}
                      className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
                    >
                      <Coffee className="h-4 w-4" aria-hidden="true" />
                      Chuyển sang nghỉ ngơi →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STAGE: RESTING */}
            {activeHandover.stage === 'RESTING' && (
              <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-4 space-y-3">
                <div className="text-sm font-bold text-cyan-700 dark:text-cyan-300">
                  Đang nghỉ
                </div>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  {activeHandover.peerName} đang giữ vị trí. Nghỉ xong thì tự đánh giá lại.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReadinessScore(null);
                    setReadinessError(null);
                    enterReadinessCheck();
                  }}
                  className="rounded-lg bg-emerald-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  Đánh giá lại để quay lại ca
                </button>
              </div>
            )}

            {/* STAGE: READINESS CHECK */}
            {activeHandover.stage === 'READINESS_CHECK' && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-bold">
                    Bạn tỉnh táo đến mức nào?
                  </h3>
                  <p className="text-sm text-[var(--vigil-text-muted)]">
                    Mức 1–2 chưa được quay lại ca.
                  </p>
                </div>

                <fieldset className="space-y-2 text-xs">
                  <legend className="font-semibold">
                    1 là rất buồn ngủ, 5 là hoàn toàn tỉnh táo
                  </legend>
                  <div className="grid grid-cols-5 gap-2 pt-1">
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
                            setReadinessError(null);
                          }}
                          className={`rounded-lg border py-2.5 font-mono-tabular text-sm font-bold transition-colors ${
                            selected
                              ? val <= 2
                                ? 'border-red-500 bg-red-500/20 text-red-700 dark:text-red-200'
                                : 'border-emerald-500 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                              : 'border-[var(--vigil-border)] bg-[var(--vigil-surface)] text-[var(--vigil-text-muted)] hover:border-cyan-500/50'
                          }`}
                        >
                          {val}/5
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-xs font-medium text-[var(--vigil-text-muted)]">
                    {readinessScore === null
                      ? 'Chưa chọn mức tỉnh táo.'
                      : READINESS_LABELS[readinessScore]}
                  </div>

                  {readinessScore !== null && readinessScore <= 2 && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-red-700 dark:text-red-300 font-medium"
                    >
                      Chưa đủ điều kiện quay lại ca. Hãy nghỉ thêm hoặc báo điều hành.
                    </p>
                  )}
                </fieldset>

                <input
                  type="text"
                  aria-label="Ghi chú đánh giá sẵn sàng hoặc yêu cầu điều hành"
                  value={readinessNote}
                  onChange={(e) => setReadinessNote(e.target.value)}
                  placeholder="Ghi chú (không bắt buộc)"
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-2 text-xs"
                />

                {readinessError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-700 dark:text-red-300"
                  >
                    {readinessError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={readinessScore === null || readinessScore <= 2}
                    onClick={() => {
                      const res = completeReadinessAndResume(readinessScore, readinessNote);
                      if (!res.ok) {
                        setReadinessError(res.error ?? 'Chưa đủ điều kiện quay lại nhiệm vụ.');
                        return;
                      }
                      setReadinessScore(null);
                      setReadinessError(null);
                      setReadinessNote('');
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Quay lại ca
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReadinessError(null);
                      enterRestFromHandover();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-text-muted)] min-h-11 px-3.5 text-sm font-semibold hover:bg-slate-500/25"
                  >
                    <Coffee className="h-4 w-4" aria-hidden="true" />
                    Nghỉ thêm
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      escalateHandoverToSupervisor(readinessScore, readinessNote);
                      setReadinessScore(null);
                      setReadinessNote('');
                      setReadinessError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/12 min-h-11 px-3.5 text-sm font-semibold text-red-800 dark:text-red-300 hover:bg-red-500/20"
                  >
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    Báo điều hành phân ca / thay người
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

          {/* Right Sidebar Guide */}
          <div className="vigil-card p-5 xl:col-span-4 space-y-4 text-xs">
            <h3 className="text-sm font-bold">Chưa có ai nhận ca?</h3>
            <ol className="list-decimal space-y-2 pl-4 text-sm text-[var(--vigil-text-muted)]">
              <li>Không rời vị trí.</li>
              <li>Gọi trưởng ca bằng bộ đàm hoặc điện thoại nội bộ.</li>
              <li>Ghi sẵn việc còn dở.</li>
            </ol>
          </div>
      </div>

      {/* Handover History */}
      <div className="vigil-card p-5">
        <h3 className="text-sm font-bold mb-3">
          Phiếu đã kết thúc ({handoverHistory.length})
        </h3>
        {handoverHistory.length === 0 ? (
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chưa có phiếu nào.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Thời gian</th>
                  <th className="py-2 pr-3 font-semibold">Giao → nhận</th>
                  <th className="py-2 pr-3 font-semibold">Kết quả</th>
                  <th className="py-2 pr-3 font-semibold">Tỉnh táo</th>
                  <th className="py-2 font-semibold">Nguồn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {handoverHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular whitespace-nowrap">
                      {new Date(h.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">
                      {h.operatorName} → {h.peerName || 'Chưa có người nhận'}
                    </td>
                    <td className="py-2.5 pr-3">
                      {h.outcome === 'CANCELLED' ? (
                        <span className="text-slate-600 dark:text-slate-300">
                          Đã hủy: {h.cancelReason || 'Có lý do'}
                        </span>
                      ) : h.outcome === 'ESCALATED' ? (
                        <span className="font-semibold text-red-700 dark:text-red-300">
                          Đã báo điều hành / nghỉ thêm (chưa quay lại ca)
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Đã quay lại ca
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono-tabular">
                      {h.readinessSelfScore !== null && h.readinessSelfScore !== undefined
                        ? `${h.readinessSelfScore}/5`
                        : 'Chưa đánh giá'}
                    </td>
                    <td className="py-2.5">
                      <ProvenanceBadge provenance={h.provenance} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
