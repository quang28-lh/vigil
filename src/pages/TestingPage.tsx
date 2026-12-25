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
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { exportThinkAloudToCsv } from '../engine/storage';
import { formatResponseTimeLabel, isAcademicThinkAloud } from '../engine/academicHelpers';

const V2_COPY: Record<AlertLevel, { reason: string; action: string; btn: string }> = {
  GREEN: {
    reason: 'Các chỉ báo ổn định quanh đường cơ sở — không khẳng định an toàn tuyệt đối.',
    action: 'Duy trì nhịp trực bình thường và tuân thủ lịch nghỉ dự kiến.',
    btn: 'Tự báo mệt mỏi',
  },
  YELLOW: {
    reason: 'EAR giảm kèm PERCLOS tăng trong hơn 2 giây (cảnh báo nhẹ không gây giật mình).',
    action: 'Chuẩn bị sắp xếp nghỉ sớm hoặc gọi đồng nghiệp sẵn sàng hỗ trợ.',
    btn: 'YÊU CẦU HỖ TRỢ',
  },
  RED: {
    reason: 'Nhắm mắt kéo dài kết hợp cúi đầu & PERCLOS cao — nguy cơ ngủ gật cao.',
    action: 'Ngưng trực đơn độc, thực hiện bàn giao 4 bước rồi nghỉ ngơi phục hồi.',
    btn: 'YÊU CẦU BÀN GIAO',
  },
  GRAY: {
    reason: 'Ống kính bị che / thiếu sáng — không thể đánh giá chính xác mức tỉnh táo.',
    action: 'Kiểm tra camera; không coi đây là an toàn; vẫn dùng lịch nghỉ & hỗ trợ.',
    btn: 'Kiểm tra thiết bị / Gọi hỗ trợ',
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
      {/* Course Compliance Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-4 text-xs leading-relaxed">
        <Info className="h-4 w-4 text-[var(--vigil-text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[var(--vigil-text)]">
            Lưu ý phương pháp kiểm chứng môn học ED3280:
          </strong>{' '}
          <span className="text-[var(--vigil-text-muted)]">
            Hoạt động kiểm chứng thực tế cho bài tập phải thực hiện trên{' '}
            <strong>bản mẫu giấy hoặc đóng vai an toàn trong lớp</strong>, không tự điền số liệu
            thử nghiệm giả, không gây thiếu ngủ và không thử trên thiết bị vận hành thật. Nếu chưa
            đo thời gian phản hồi, hãy để trống (hệ thống lưu <code>null</code>, hiển thị{' '}
            <strong>Chưa đo</strong> và để trống ô CSV — không chuyển thành 0).
          </span>
        </div>
      </div>

      {/* Prototype V1 vs V2 Interactive Comparison */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              So sánh tương tác: Prototype V1 (Chỉ màu) vs. Prototype V2 (Đa kênh + Hành động)
            </h2>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Chọn 1 trong 4 trạng thái để quan sát sự khác biệt về khả năng hiểu cảnh báo giữa V1 và
              V2.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['GREEN', 'YELLOW', 'RED', 'GRAY'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={previewLevel === lvl}
                onClick={() => setPreviewLevel(lvl)}
                className={`rounded-md border px-2.5 py-1 font-semibold ${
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
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--vigil-text-muted)]">
                Prototype V1 (Chỉ tín hiệu màu)
              </span>
              <span className="rounded bg-red-500/15 px-2 py-0.5 text-[0.75rem] font-semibold text-red-600 dark:text-red-300">
                Điểm yếu công thái học
              </span>
            </div>

            <div className="flex flex-col items-center justify-center py-6 gap-3">
              <div
                className="h-20 w-20 rounded-full border-4 border-white/20 shadow-inner"
                style={{ backgroundColor: meta.accentHex }}
                aria-label={`Prototype V1 chỉ báo màu ${previewLevel}`}
              />
              <span className="text-xs text-[var(--vigil-text-muted)]">
                (Không có biểu tượng, không giải thích lý do, không nút hành động)
              </span>
            </div>

            <p className="text-sm text-[var(--vigil-text-muted)]">
              Hạn chế: Người thử khó phân biệt ngay nguyên nhân cảnh báo, dễ nhầm lẫn nếu rối loạn
              sắc giác và không rõ bước xử lý tiếp theo.
            </p>
          </div>

          <div
            className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${meta.surfaceClass} ${meta.borderAccent}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">
                Prototype V2 (VIGIL cải tiến)
              </span>
              <StatusBadge level={previewLevel} size="sm" />
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <strong>Lý do rõ ràng:</strong> {v2Info.reason}
              </div>
              <div>
                <strong>Hướng dẫn hành động:</strong> {v2Info.action}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--vigil-border)]">
              <span className="text-xs text-[var(--vigil-text-muted)]">
                Đa kênh: Màu + Biểu tượng + Chữ + Nút
              </span>
              <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-950">
                {v2Info.btn}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Paper Prototype Before & After Uploads */}
      <div className="vigil-card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold">Ảnh bản mẫu giấy trước và sau khi chỉnh sửa</h3>
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Tải lên ảnh chụp bản vẽ giấy thực tế của Nhóm 07 (chỉ là ảnh bản vẽ/giao diện giấy, tuyệt
            đối không tải ảnh khuôn mặt từ webcam).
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
              { slot: 'BEFORE' as const, title: 'Bản mẫu giấy TRƯỚC khi sửa', img: beforeImg },
              { slot: 'AFTER' as const, title: 'Bản mẫu giấy SAU khi sửa', img: afterImg },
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
                    alt={title}
                    className="max-h-56 w-full rounded-lg object-contain bg-slate-950/30"
                  />
                  <div className="text-xs text-[var(--vigil-text-muted)]">Tệp: {img.fileName}</div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 py-8 text-xs text-[var(--vigil-text-muted)] hover:text-cyan-500">
                  <ImagePlus className="h-7 w-7" aria-hidden="true" />
                  <span>Chọn ảnh bản mẫu giấy (.png, .jpg, ≤ 1,8 MB)</span>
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

      {/* Think Aloud Recording Form */}
      <form onSubmit={handleSubmitSession} className="vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Ghi nhận biên bản thử nghiệm Think Aloud</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-[var(--vigil-text-muted)]">Mục đích:</span>
              <select
                aria-label="Mục đích phiên thử nghiệm Think Aloud"
                value={sessionPurpose}
                onChange={(e) => setSessionPurpose(e.target.value as SessionPurpose)}
                className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2 py-1 text-xs"
              >
                <option value="ACADEMIC">Học thuật ED3280</option>
                <option value="QA">Kiểm thử phần mềm (QA)</option>
              </select>
            </label>
            <ProvenanceBadge provenance="USER_INPUT" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Mã người thử ẩn danh *</span>
            <input
              type="text"
              required
              value={participantCode}
              onChange={(e) => setParticipantCode(e.target.value)}
              placeholder="VD: P01, P02..."
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Mẫu thử nghiệm</span>
            <select
              value={prototypeVersion}
              onChange={(e) => setPrototypeVersion(e.target.value as 'V1' | 'V2' | 'PAPER')}
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            >
              <option value="V1">Prototype V1 (Chỉ màu)</option>
              <option value="V2">Prototype V2 (VIGIL đa kênh)</option>
              <option value="PAPER">Bản mẫu giấy / Đóng vai lớp học</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Nhiệm vụ thử nghiệm *</span>
            <input
              type="text"
              required
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="VD: Nhận diện RED và bấm bàn giao"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Thời gian phản hồi (giây — để trống nếu chưa đo)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={responseTimeSec}
              onChange={(e) => setResponseTimeSec(e.target.value)}
              placeholder="Để trống = Chưa đo"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <label className="space-y-1">
            <span className="font-semibold">Cách hiểu cảnh báo của người thử</span>
            <input
              type="text"
              value={alertUnderstanding}
              onChange={(e) => setAlertUnderstanding(e.target.value)}
              placeholder="Người thử diễn giải cảnh báo đó nghĩa là gì?"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Hành động được lựa chọn</span>
            <input
              type="text"
              value={chosenAction}
              onChange={(e) => setChosenAction(e.target.value)}
              placeholder="Người thử đã chọn nút hoặc thao tác nào?"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Điểm gây nhầm lẫn</span>
            <textarea
              rows={2}
              value={confusionPoints}
              onChange={(e) => setConfusionPoints(e.target.value)}
              placeholder="Ghi rõ chỗ người thử ngập ngừng, hỏi lại hoặc hiểu sai..."
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Phản hồi nguyên văn / nhận xét của người thử</span>
            <textarea
              rows={2}
              value={participantFeedback}
              onChange={(e) => setParticipantFeedback(e.target.value)}
              placeholder="Trích lại phát biểu Think Aloud của người tham gia..."
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Thay đổi được đề xuất</span>
            <textarea
              rows={2}
              value={proposedChanges}
              onChange={(e) => setProposedChanges(e.target.value)}
              placeholder="Nhóm sẽ chỉnh sửa chi tiết nào sau phiên thử này?"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Điều cần kiểm chứng thêm</span>
            <textarea
              rows={2}
              value={furtherVerificationNeeded}
              onChange={(e) => setFurtherVerificationNeeded(e.target.value)}
              placeholder="Giả thuyết nào vẫn cần thử thêm ở vòng tiếp theo?"
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold">Liên kết với ý tưởng / quyết định SCAMPER–TRIZ (tùy chọn)</span>
            <input
              type="text"
              value={linkedIdeaOrDecision}
              onChange={(e) => setLinkedIdeaOrDecision(e.target.value)}
              placeholder="VD: Kiểm chứng quyết định thêm nút Yêu cầu bàn giao trên banner RED..."
              className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
            />
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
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
              Danh sách phiên thử nghiệm Think Aloud ({academicSessionsCount} học thuật
              {qaSessionsCount > 0 ? ` · ${qaSessionsCount} QA` : ''})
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
              Xuất CSV (Excel)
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
            Chưa có số liệu thử nghiệm nào. Hệ thống giữ bảng trống để đảm bảo trung thực học thuật
            — chỉ ghi nhận kết quả thật do nhóm thực hiện.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Mã</th>
                  <th className="py-2 pr-3 font-semibold">Mẫu</th>
                  <th className="py-2 pr-3 font-semibold">Nhiệm vụ</th>
                  <th className="py-2 pr-3 font-semibold">Phản hồi (s)</th>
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
