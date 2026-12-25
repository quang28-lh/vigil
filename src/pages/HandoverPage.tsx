import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  PhoneCall,
  ShieldAlert,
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
  { stage: 'RISK_DETECTED', label: '1. Phát hiện nguy cơ' },
  { stage: 'SUPPORT_REQUESTED', label: '2. Yêu cầu hỗ trợ' },
  { stage: 'AWAITING_PEER', label: '3. Chờ đồng nghiệp xác nhận' },
  { stage: 'CHECKLIST_IN_PROGRESS', label: '4. Kiểm tra checklist 4/4' },
  { stage: 'HANDOVER_COMPLETED', label: '5. Đã bàn giao vị trí' },
  { stage: 'RESTING', label: '6. Nghỉ ngơi phục hồi' },
  { stage: 'READINESS_CHECK', label: '7. Đánh giá lại & quay lại' },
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
      {/* Local prototype safety boundary notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-500 shrink-0" aria-hidden="true" />
          <span>
            <strong>Máy trạng thái bàn giao &amp; nghỉ thống nhất:</strong> Không kết nối thiết bị
            công nghiệp thật, không gửi thông báo ngoài mạng, và{' '}
            <strong>không bao giờ tự đánh dấu hoàn thành</strong> hay cho quay lại ca ở mức 1–2/5.
          </span>
        </div>

        {/* Dual-Role Simulator Switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-1">
          <button
            type="button"
            onClick={() => setHandoverRole('OPERATOR')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              handoverRole === 'OPERATOR'
                ? 'bg-cyan-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                : 'text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Góc nhìn: Nhân viên trực
          </button>
          <button
            type="button"
            onClick={() => setHandoverRole('SUPERVISOR')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              handoverRole === 'SUPERVISOR'
                ? 'bg-[#BD1933] text-white'
                : 'text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Góc nhìn: Người điều hành / Đồng nghiệp</span>
            {activeHandover?.stage === 'AWAITING_PEER' && handoverRole !== 'SUPERVISOR' && (
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[0.75rem] font-bold text-amber-700 dark:text-amber-300">
                1 chờ nhận
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 7-Stage Handover Flow Bar */}
      <div className="vigil-card p-4">
        <div className="text-xs font-bold text-[var(--vigil-text-muted)] mb-3">
          Chu trình bàn giao – nghỉ – đánh giá lại (kèm nhánh nghỉ thêm / điều hành &amp; hủy có lý do)
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {PIPELINE_STEPS.map((step, index) => {
            const stepNum = index + 1;
            const isCompleted = currentRank > stepNum;
            const isCurrent = currentRank === stepNum;
            return (
              <div
                key={step.stage}
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium leading-snug ${
                  isCurrent
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 font-bold'
                    : isCompleted
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] text-[var(--vigil-text-muted)]'
                }`}
              >
                {step.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Area */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {!activeHandover ? (
          <div className="vigil-card p-5 xl:col-span-8 space-y-4">
            <div className="flex items-center gap-2.5">
              <ArrowLeftRight className="h-5 w-5 text-cyan-500" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold">Tạo yêu cầu hỗ trợ &amp; bàn giao ca trực</h2>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Trạng thái giám sát hiện tại: <strong>{alertEvaluation.level}</strong> –{' '}
                  {alertEvaluation.title}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Nhân viên đang trực</span>
                <input
                  type="text"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Vị trí / Trạm trực</span>
                <input
                  type="text"
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Lý do yêu cầu hỗ trợ / bàn giao</span>
              <input
                type="text"
                value={triggerNote}
                onChange={(e) => setTriggerNote(e.target.value)}
                placeholder="VD: Có dấu hiệu mệt mỏi / Cảnh báo RED — cần đồng nghiệp thay ca 15 phút để nghỉ."
                className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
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
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500"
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
                  <h2 className="text-base font-bold">Phiếu bàn giao đang hoạt động</h2>
                  <ProvenanceBadge provenance={activeHandover.provenance} compact />
                </div>
                <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">
                  {activeHandover.operatorName} · {activeHandover.stationName}
                </p>
                <p className="mt-0.5 text-sm text-amber-700 dark:text-amber-300">
                  Lý do: {activeHandover.triggerReason}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancelOpen((v) => !v);
                  setCancelError(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--vigil-border)] px-3 py-1.5 text-xs text-[var(--vigil-text-muted)] hover:bg-slate-500/10"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Hủy có lý do
              </button>
            </div>

            {/* Cancel-with-reason inline panel */}
            {cancelOpen && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2.5 text-xs">
                <div className="font-bold text-amber-900 dark:text-amber-300">
                  Xác nhận hủy phiếu bàn giao (bắt buộc nêu lý do để lưu lịch sử minh bạch)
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
                    placeholder="VD: Điều hành chuyển ca sang kíp khác / Bấm nhầm trong lúc thử..."
                    className="flex-1 min-w-[220px] rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmCancel}
                    className="rounded-lg bg-amber-600 px-3.5 py-2 font-bold text-white hover:bg-amber-500"
                  >
                    Xác nhận hủy phiếu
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
                <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
                    <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Đang chờ đồng nghiệp / người điều hành xác nhận tiếp nhận
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--vigil-text)]">
                    Chưa có người tiếp nhận nhiệm vụ. Hệ thống tuyệt đối{' '}
                    <strong>không tự động đánh dấu hoàn thành bàn giao</strong> và chặn mở màn hình
                    nghỉ toàn màn hình khi chưa có người thay thế hợp lệ.
                  </p>
                </div>

                {handoverRole === 'OPERATOR' ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-500/35 bg-cyan-500/8 p-3.5 text-xs">
                    <span>
                      Để mô phỏng đồng nghiệp xác nhận yêu cầu này trong bản mẫu, hãy chuyển sang
                      góc nhìn <strong>Người điều hành / Đồng nghiệp</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => setHandoverRole('SUPERVISOR')}
                      className="rounded-lg bg-[#BD1933] px-3 py-1.5 font-semibold text-white hover:bg-[#a1152b]"
                    >
                      Chuyển sang góc nhìn Đồng nghiệp →
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#BD1933]/40 bg-[#BD1933]/8 p-4 space-y-3">
                    <div className="text-xs font-bold text-[#BD1933] dark:text-rose-300">
                      BẢNG TIẾP NHẬN – NGƯỜI ĐIỀU HÀNH / ĐỒNG NGHIỆP
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        aria-label="Họ tên người tiếp nhận bàn giao"
                        value={peerNameInput}
                        onChange={(e) => setPeerNameInput(e.target.value)}
                        placeholder="Nhập họ tên người tiếp nhận..."
                        className="flex-1 min-w-[220px] rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => peerAcceptHandover(peerNameInput)}
                        disabled={!peerNameInput.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-45"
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
                    Người tiếp nhận đã xác nhận: {activeHandover.peerName}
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
                    Danh sách kiểm tra bàn giao bắt buộc (4 hạng mục)
                  </div>

                  <div className="space-y-2.5 text-xs">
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
                          className="h-4 w-4 accent-cyan-500"
                        />
                        <span>1. Xác nhận tình trạng vận hành hiện tại</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú tình trạng vận hành hiện tại"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.currentStatusNote}
                        onChange={(e) =>
                          updateHandoverDetails({ currentStatusNote: e.target.value })
                        }
                        placeholder="Ghi ngắn gọn trạng thái hệ thống hiện tại..."
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1.5 text-xs"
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
                            className="h-9 rounded-lg border border-[var(--vigil-text-muted)] px-3 text-sm font-semibold disabled:opacity-45"
                          >
                            Soạn nháp từ nhật ký phiên
                          </button>
                          <span className="text-sm text-[var(--vigil-text-muted)]">
                            Đọc lại và sửa trước khi đánh dấu. Bản nháp không tự xác nhận mục này.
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
                          className="h-4 w-4 accent-cyan-500"
                        />
                        <span>2. Xác nhận các nhiệm vụ chưa hoàn thành</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú nhiệm vụ chưa hoàn thành"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.unfinishedTasksNote}
                        onChange={(e) =>
                          updateHandoverDetails({ unfinishedTasksNote: e.target.value })
                        }
                        placeholder="Ghi rõ các đầu việc cần theo dõi tiếp..."
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1.5 text-xs"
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
                          className="h-4 w-4 accent-cyan-500"
                        />
                        <span>3. Kiểm tra các cảnh báo kỹ thuật đang tồn tại</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Ghi chú cảnh báo kỹ thuật đang tồn tại"
                        disabled={activeHandover.stage === 'HANDOVER_COMPLETED'}
                        value={activeHandover.technicalAlertsNote}
                        onChange={(e) =>
                          updateHandoverDetails({ technicalAlertsNote: e.target.value })
                        }
                        placeholder="Ghi rõ cảnh báo kỹ thuật hoặc xác nhận không có..."
                        className="w-full rounded-md border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1.5 text-xs"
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
                          className="h-4 w-4 accent-cyan-500"
                        />
                        <span>
                          4. Xác nhận người tiếp nhận nhiệm vụ ({activeHandover.peerName}) đã nắm rõ
                          và tiếp quản trực tiếp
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
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Xác nhận hoàn thành bàn giao (đủ 4/4 mục)
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/45 bg-emerald-500/12 p-4">
                    <div className="text-xs">
                      <div className="font-bold text-emerald-700 dark:text-emerald-300">
                        Đã bàn giao vị trí hợp lệ (đủ 4/4 mục)
                      </div>
                      <p className="mt-0.5 text-[var(--vigil-text-muted)]">
                        Vị trí đã được {activeHandover.peerName} tiếp quản. Chuyển sang nghỉ ngơi
                        phục hồi (chưa ghi nhận quay lại ca cho đến khi đánh giá sẵn sàng ≥ 3/5).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterRestFromHandover()}
                      className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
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
                  Nhân viên đang trong giai đoạn nghỉ ngơi phục hồi
                </div>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Sau khi nghỉ đủ thời gian, chuyển sang bước đánh giá lại tỉnh táo trước khi tiếp
                  quản lại vị trí từ {activeHandover.peerName}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReadinessScore(null);
                    setReadinessError(null);
                    enterReadinessCheck();
                  }}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  Chuyển sang Đánh giá lại trước khi quay lại nhiệm vụ
                </button>
              </div>
            )}

            {/* STAGE: READINESS CHECK */}
            {activeHandover.stage === 'READINESS_CHECK' && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-bold">
                    Đánh giá lại mức độ tỉnh táo trước khi quay lại nhiệm vụ
                  </h3>
                  <p className="text-sm text-[var(--vigil-text-muted)]">
                    Bắt buộc tự chọn mức tỉnh táo (1–5, không có điểm mặc định). Mức ≤ 2/5 hoặc chưa
                    trả lời sẽ bị chặn quay lại ca.
                  </p>
                </div>

                <fieldset className="space-y-2 text-xs">
                  <legend className="font-semibold">
                    Mức tỉnh táo tự đánh giá trước khi quay lại ca:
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
                      ? 'Chưa chọn mức tỉnh táo — nút quay lại ca đang bị khóa.'
                      : READINESS_LABELS[readinessScore]}
                  </div>

                  {readinessScore !== null && readinessScore <= 2 && (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-red-700 dark:text-red-300 font-medium"
                    >
                      Chưa đủ điều kiện quay lại ca: Mức tỉnh táo {readinessScore}/5 (≤ 2/5) bị chặn
                      quay lại nhiệm vụ và KHÔNG ghi nhận hoàn tất an toàn. Hãy chọn &ldquo;Tiếp tục
                      nghỉ thêm&rdquo; hoặc &ldquo;Báo điều hành phân ca&rdquo;.
                    </p>
                  )}
                </fieldset>

                <input
                  type="text"
                  aria-label="Ghi chú đánh giá sẵn sàng hoặc yêu cầu điều hành"
                  value={readinessNote}
                  onChange={(e) => setReadinessNote(e.target.value)}
                  placeholder="Ghi chú xác nhận bàn giao ngược từ đồng nghiệp hoặc lý do cần nghỉ thêm..."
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
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Hoàn tất đánh giá &amp; Quay lại giám sát
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReadinessError(null);
                      enterRestFromHandover();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/12 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-500/20"
                  >
                    <Coffee className="h-4 w-4" aria-hidden="true" />
                    Tiếp tục nghỉ thêm
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      escalateHandoverToSupervisor(readinessScore, readinessNote);
                      setReadinessScore(null);
                      setReadinessNote('');
                      setReadinessError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/45 bg-red-500/12 px-3.5 py-2 text-xs font-semibold text-red-800 dark:text-red-300 hover:bg-red-500/20"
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
            <h3 className="text-sm font-bold">Quy trình dự phòng khi chưa có người tiếp nhận</h3>
            <ol className="list-decimal pl-4 space-y-2 leading-relaxed text-[var(--vigil-text-muted)]">
              <li>Giữ nguyên vị trí giám sát — tuyệt đối không bỏ trống trạm điều khiển.</li>
              <li>
                Liên hệ trực tiếp Trưởng ca / Điều hành trung tâm qua bộ đàm hoặc điện thoại nội bộ
                theo quy trình chuẩn của đơn vị.
              </li>
              <li>
                Ghi chú sẵn tình trạng vận hành và các đầu việc dở dang để bàn giao nhanh khi đồng
                nghiệp có mặt.
              </li>
              <li>
                Chỉ rời vị trí sau khi người tiếp nhận xác nhận trực tiếp cả 4 hạng mục bàn giao.
              </li>
              <li>
                Nếu nghỉ xong vẫn còn mệt (≤ 2/5), bắt buộc chọn <strong>Tiếp tục nghỉ thêm</strong>{' '}
                hoặc <strong>Báo điều hành phân ca</strong> — không cố quay lại vị trí.
              </li>
            </ol>
          </div>
      </div>

      {/* Handover History */}
      <div className="vigil-card p-5">
        <h3 className="text-sm font-bold mb-3">
          Lịch sử phiếu bàn giao ({handoverHistory.length})
        </h3>
        {handoverHistory.length === 0 ? (
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chưa có phiếu bàn giao nào kết thúc trong phiên này.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Thời gian</th>
                  <th className="py-2 pr-3 font-semibold">Người giao → Người nhận</th>
                  <th className="py-2 pr-3 font-semibold">Kết quả / Nhánh</th>
                  <th className="py-2 pr-3 font-semibold">Sẵn sàng quay lại</th>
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
                          Xác nhận sẵn sàng &amp; quay lại ca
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
