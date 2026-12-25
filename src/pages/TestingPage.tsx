import React, { useState } from 'react';
import {
  Download,
  FlaskConical,
  ImagePlus,
  Info,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import type { AlertLevel, SessionPurpose } from '../types/vigil';
import { ALERT_META, StatusBadge } from '../components/common/StatusBadge';
import { Disclosure } from '../components/common/Disclosure';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { exportThinkAloudToCsv } from '../engine/storage';
import { formatResponseTimeLabel, isAcademicThinkAloud } from '../engine/academicHelpers';

const V2_COPY: Record<AlertLevel, { reason: string; action: string; btn: string }> = {
  GREEN: {
    reason: 'Chỉ báo ổn định.',
    action: 'Tiếp tục, nghỉ đúng lịch.',
    btn: 'Tự báo mệt mỏi',
  },
  YELLOW: {
    reason: 'Mắt khép dần trong hơn 2 giây.',
    action: 'Sắp xếp nghỉ sớm.',
    btn: 'Yêu cầu hỗ trợ',
  },
  RED: {
    reason: 'Nhắm mắt lâu và cúi đầu.',
    action: 'Bàn giao rồi nghỉ.',
    btn: 'Yêu cầu bàn giao',
  },
  GRAY: {
    reason: 'Ống kính bị che hoặc thiếu sáng.',
    action: 'Kiểm tra camera, đừng coi là an toàn.',
    btn: 'Kiểm tra camera',
  },
};

export const TestingPage: React.FC = () => {
  const {
    thinkAloudSessions,
    addThinkAloudSession,
    deleteThinkAloudSession,
    paperImages,
    addPaperImage,
    deletePaperImage,
  } = useVigil();

  const [previewLevel, setPreviewLevel] = useState<AlertLevel>('YELLOW');

  // Think Aloud real entry form (strictly empty — blank responseTimeSec saves as NULL, never 0!)
  const [participantCode, setParticipantCode] = useState('');
  const [prototypeVersion, setPrototypeVersion] = useState<'V1' | 'V2' | 'PAPER'>('V2');
  const [taskName, setTaskName] = useState('');
  const [responseTimeSec, setResponseTimeSec] = useState('');
  const [alertUnderstanding, setAlertUnderstanding] = useState('');
  const [chosenAction, setChosenAction] = useState('');
  const [confusionPoints, setConfusionPoints] = useState('');
  const [participantFeedback, setParticipantFeedback] = useState('');
  const [proposedChanges, setProposedChanges] = useState('');
  const [furtherVerificationNeeded, setFurtherVerificationNeeded] = useState('');
  const [linkedIdeaOrDecision, setLinkedIdeaOrDecision] = useState('');
  const [sessionPurpose, setSessionPurpose] = useState<SessionPurpose>('ACADEMIC');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleSubmitSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantCode.trim() || !taskName.trim()) return;

    // Section 4: Empty time field MUST stay null (NOT 0)!
    const trimmedTime = responseTimeSec.trim();
    const parsedTime =
      trimmedTime === ''
        ? null
        : Number.isFinite(Number(trimmedTime)) && Number(trimmedTime) >= 0
          ? Number(trimmedTime)
          : null;

    addThinkAloudSession({
      participantCode: participantCode.trim(),
      prototypeVersion,
      taskName: taskName.trim(),
      responseTimeSec: parsedTime,
      alertUnderstanding: alertUnderstanding.trim(),
      chosenAction: chosenAction.trim(),
      confusionPoints: confusionPoints.trim(),
      participantFeedback: participantFeedback.trim(),
      proposedChanges: proposedChanges.trim(),
      furtherVerificationNeeded: furtherVerificationNeeded.trim(),
      linkedIdeaOrDecision: linkedIdeaOrDecision.trim(),
      purpose: sessionPurpose,
    });
    setParticipantCode('');
    setTaskName('');
    setResponseTimeSec('');
    setAlertUnderstanding('');
    setChosenAction('');
    setConfusionPoints('');
    setParticipantFeedback('');
    setProposedChanges('');
    setFurtherVerificationNeeded('');
    setLinkedIdeaOrDecision('');
  };

  const handleImageUpload = (slot: 'BEFORE' | 'AFTER', file: File | undefined) => {
    if (!file) return;
    if (file.size > 1.8 * 1024 * 1024) {
      setUploadError('Ảnh vượt quá 1,8 MB — vui lòng chọn ảnh nhẹ hơn để lưu ổn định cục bộ.');
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addPaperImage({
          slot,
          fileName: file.name,
          caption:
            slot === 'BEFORE' ? 'Bản mẫu giấy trước khi sửa' : 'Bản mẫu giấy sau khi cải tiến',
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const beforeImg = paperImages.find((img) => img.slot === 'BEFORE');
  const afterImg = paperImages.find((img) => img.slot === 'AFTER');
  const meta = ALERT_META[previewLevel];
  const v2Info = V2_COPY[previewLevel];

  const academicSessionsCount = thinkAloudSessions.filter(isAcademicThinkAloud).length;
  const qaSessionsCount = thinkAloudSessions.length - academicSessionsCount;

  return (
    <div className="space-y-5">
      {/* Prototype V1 vs V2 Interactive Comparison */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              Cùng một cảnh báo, hai cách hiển thị
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['GREEN', 'YELLOW', 'RED', 'GRAY'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={previewLevel === lvl}
                onClick={() => setPreviewLevel(lvl)}
                className={`min-h-11 rounded-md border px-3.5 text-sm font-semibold ${
                  previewLevel === lvl
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-5 flex flex-col justify-between gap-4">
            <h3 className="text-sm font-bold">V1 · chỉ có màu</h3>
            <div className="flex justify-center py-4">
              <div
                className="h-20 w-20 rounded-full"
                style={{ backgroundColor: meta.accentHex }}
                role="img"
                aria-label={`Prototype V1 chỉ báo màu ${previewLevel}`}
              />
            </div>
            <p className="text-sm text-[var(--vigil-text-muted)]">Vì sao? Làm gì tiếp? Không rõ.</p>
          </div>

          <div
            className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${meta.surfaceClass} ${meta.borderAccent}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">V2 · màu, chữ, lý do, nút</h3>
              <StatusBadge level={previewLevel} size="sm" />
            </div>

            <div className="space-y-2 text-base">
              <div>
                <strong>Vì sao:</strong> {v2Info.reason}
              </div>
              <div>
                <strong>Làm gì:</strong> {v2Info.action}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <span className="rounded-lg bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-950">
                {v2Info.btn}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Paper Prototype Before & After Uploads */}
      <div className="vigil-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold">Ảnh bản mẫu giấy</h3>
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Chỉ ảnh bản vẽ giấy, không dùng ảnh khuôn mặt.
          </p>
        </div>

        {uploadError && (
          <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
            {uploadError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              { slot: 'BEFORE' as const, title: 'Trước khi sửa', img: beforeImg },
              { slot: 'AFTER' as const, title: 'Sau khi sửa', img: afterImg },
            ]
          ).map(({ slot, title, img }) => (
            <div
              key={slot}
              className="rounded-xl border border-dashed border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{title}</span>
                {img && (
                  <button
                    type="button"
                    onClick={() => deletePaperImage(img.id)}
                    className="inline-flex items-center gap-1 text-red-500 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Xóa ảnh
                  </button>
                )}
              </div>

              {img ? (
                <div className="space-y-2">
                  <img
                    src={img.dataUrl}
                    alt={`Bản mẫu giấy ${title.toLowerCase()}`}
                    className="max-h-56 w-full rounded-lg object-contain bg-slate-950/30"
                  />
                  <div className="text-xs text-[var(--vigil-text-muted)]">Tệp: {img.fileName}</div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 py-8 text-xs text-[var(--vigil-text-muted)] hover:text-cyan-500">
                  <ImagePlus className="h-7 w-7" aria-hidden="true" />
                  <span>Chọn ảnh (tối đa 1,8 MB)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(slot, e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
          ))}
        </div>
      </div>

      <p className="flex items-start gap-2 text-sm text-[var(--vigil-text-muted)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Thử bằng bản giấy hoặc đóng vai. Không gây thiếu ngủ, không thử trên thiết bị đang vận hành.
      </p>

      {/* Think Aloud Recording Form */}
      <form onSubmit={handleSubmitSession} className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Ghi biên bản Think Aloud</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-[var(--vigil-text-muted)]">Mục đích:</span>
              <select
                aria-label="Mục đích phiên thử nghiệm Think Aloud"
                value={sessionPurpose}
                onChange={(e) => setSessionPurpose(e.target.value as SessionPurpose)}
                className="min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 text-sm"
              >
                <option value="ACADEMIC">Học thuật ED3280</option>
                <option value="QA">Kiểm thử phần mềm (QA)</option>
              </select>
            </label>
            <ProvenanceBadge provenance="USER_INPUT" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4 text-sm">
          <label className="space-y-1">
            <span className="font-semibold">Mã người thử</span>
            <input
              type="text"
              required
              value={participantCode}
              onChange={(e) => setParticipantCode(e.target.value)}
              placeholder="VD: P01, P02"
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Mẫu thử</span>
            <select
              value={prototypeVersion}
              onChange={(e) => setPrototypeVersion(e.target.value as 'V1' | 'V2' | 'PAPER')}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            >
              <option value="V1">V1 · chỉ màu</option>
              <option value="V2">V2 · đa kênh</option>
              <option value="PAPER">Bản giấy / đóng vai</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Nhiệm vụ</span>
            <input
              type="text"
              required
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="VD: Nhận diện RED và bấm bàn giao"
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Phản hồi (giây)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={responseTimeSec}
              onChange={(e) => setResponseTimeSec(e.target.value)}
              placeholder="Trống = chưa đo"
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-sm">
          <label className="space-y-1">
            <span className="font-semibold">Người thử hiểu thế nào?</span>
            <input
              type="text"
              value={alertUnderstanding}
              onChange={(e) => setAlertUnderstanding(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Người thử đã làm gì?</span>
            <input
              type="text"
              value={chosenAction}
              onChange={(e) => setChosenAction(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Nhầm lẫn ở đâu?</span>
            <textarea
              rows={2}
              value={confusionPoints}
              onChange={(e) => setConfusionPoints(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Nhóm sẽ sửa gì?</span>
            <textarea
              rows={2}
              value={proposedChanges}
              onChange={(e) => setProposedChanges(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
        </div>

        <Disclosure title="Ghi thêm" hint="Không bắt buộc" className="vigil-card-elevated">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-sm">
          <label className="space-y-1">
            <span className="font-semibold">Lời người thử nói</span>
            <textarea
              rows={2}
              value={participantFeedback}
              onChange={(e) => setParticipantFeedback(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Cần thử thêm gì?</span>
            <textarea
              rows={2}
              value={furtherVerificationNeeded}
              onChange={(e) => setFurtherVerificationNeeded(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold">Liên quan ý tưởng nào?</span>
            <input
              type="text"
              value={linkedIdeaOrDecision}
              onChange={(e) => setLinkedIdeaOrDecision(e.target.value)}
              className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
        </div>
        </Disclosure>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Lưu biên bản thử nghiệm thực tế
        </button>
      </form>

      {/* Recorded Sessions Table + Export */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">
              Các phiên đã ghi ({academicSessionsCount}
              {qaSessionsCount > 0 ? ` + ${qaSessionsCount} QA` : ''})
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={thinkAloudSessions.length === 0}
              onClick={() => exportThinkAloudToCsv(thinkAloudSessions)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Xuất CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] px-3 py-1.5 text-xs font-semibold hover:bg-slate-500/10"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              In / Lưu PDF
            </button>
          </div>
        </div>

        {thinkAloudSessions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--vigil-border)] p-6 text-center text-xs text-[var(--vigil-text-muted)]">
            Chưa có phiên nào. Chỉ ghi kết quả thật.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Mã</th>
                  <th className="py-2 pr-3 font-semibold">Mẫu</th>
                  <th className="py-2 pr-3 font-semibold">Nhiệm vụ</th>
                  <th className="py-2 pr-3 font-semibold">Giây</th>
                  <th className="py-2 pr-3 font-semibold">Nhầm lẫn &amp; Nhận xét</th>
                  <th className="py-2 pr-3 font-semibold">Đề xuất sửa</th>
                  <th className="py-2 pr-3 font-semibold">Mục đích</th>
                  <th className="py-2 text-right font-semibold">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {thinkAloudSessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular font-bold">{s.participantCode}</td>
                    <td className="py-2.5 pr-3">{s.prototypeVersion}</td>
                    <td className="py-2.5 pr-3 font-medium">{s.taskName}</td>
                    <td className="py-2.5 pr-3 font-mono-tabular">
                      {formatResponseTimeLabel(s.responseTimeSec)}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--vigil-text-muted)]">
                      <div>
                        <strong>Hiểu:</strong> {s.alertUnderstanding || '--'} ·{' '}
                        <strong>Chọn:</strong> {s.chosenAction || '--'}
                      </div>
                      <div>
                        <strong>Nhầm:</strong> {s.confusionPoints || '--'}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--vigil-text-muted)]">
                      {s.proposedChanges || '--'}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {s.purpose === 'QA' ? (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[0.75rem] font-bold text-amber-800 dark:text-amber-300">
                          QA (Loại)
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[0.75rem] font-bold text-emerald-700 dark:text-emerald-300">
                          Học thuật
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteThinkAloudSession(s.id)}
                        className="text-slate-400 hover:text-red-500"
                        aria-label={`Xóa phiên thử nghiệm ${s.participantCode}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
