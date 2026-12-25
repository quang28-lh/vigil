import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileBarChart2,
  FileJson,
  Filter,
  Printer,
  Upload,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import type { DataProvenance } from '../types/vigil';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import { RubricChecklistCard } from '../components/common/RubricChecklistCard';
import { downloadTextFile, exportFullReportToCsv } from '../engine/storage';
import {
  buildExportBundle,
  validateAndPreviewImport,
  type ImportMergeStrategy,
  type ImportValidationPreview,
} from '../engine/profileTransfer';
import {
  isAcademicCompleteIdea,
  isAcademicEvaluationOption,
  isAcademicIdea,
  isAcademicThinkAloud,
} from '../engine/academicHelpers';

export const ReportsPage: React.FC = () => {
  const {
    eventLogs,
    restLogs,
    handoverHistory,
    teamMembers,
    teamIdeas,
    evaluationOptions,
    evaluationRationale,
    userResearch,
    thinkAloudSessions,
    paperImages,
    liveBaseline,
    importAcademicBundle,
  } = useVigil();

  const [provenanceFilter, setProvenanceFilter] = useState<'ALL' | DataProvenance>('ALL');
  const [includePaperImages, setIncludePaperImages] = useState(true);
  const [importPreview, setImportPreview] = useState<ImportValidationPreview | null>(null);
  const [mergeStrategy, setMergeStrategy] = useState<ImportMergeStrategy>('SKIP_DUPLICATES');
  const [importDoneNotice, setImportDoneNotice] = useState<string | null>(null);

  const filteredEvents = eventLogs.filter((e) =>
    provenanceFilter === 'ALL' ? true : e.provenance === provenanceFilter,
  );

  // Strict Academic vs QA vs DEMO separation
  const academicCompleteIdeas = teamIdeas.filter(isAcademicCompleteIdea);
  const academicDraftIdeasCount =
    teamIdeas.filter(isAcademicIdea).length - academicCompleteIdeas.length;
  const qaIdeasCount = teamIdeas.filter((i) => i.purpose === 'QA').length;
  const academicOptions = evaluationOptions.filter(isAcademicEvaluationOption);
  const academicThinkAloud = thinkAloudSessions.filter(isAcademicThinkAloud);
  const qaThinkAloudCount = thinkAloudSessions.length - academicThinkAloud.length;

  const demoLogCount = eventLogs.filter((e) => e.provenance === 'DEMO').length;
  const liveLogCount = eventLogs.filter((e) => e.provenance === 'LIVE_PROTOTYPE').length;
  const userLogCount = eventLogs.filter(
    (e) => e.provenance === 'USER_INPUT' && e.purpose !== 'QA',
  ).length;
  const qaLogCount = eventLogs.filter((e) => e.purpose === 'QA').length;

  const distinctClusters = new Set(academicCompleteIdeas.map((i) => i.clusterId)).size;
  const totalRestSec = restLogs.reduce((acc, r) => acc + r.durationSec, 0);

  const handleExportJson = () => {
    const bundle = buildExportBundle({
      includePaperImages,
      teamMembers,
      userResearch,
      teamIdeas,
      evaluationOptions,
      evaluationRationale,
      thinkAloudSessions,
      paperImages,
      liveBaseline,
      restLogs,
      handoverHistory,
      eventLogs,
    });
    downloadTextFile(
      `vigil-ho-so-nhom07-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    setImportDoneNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const preview = validateAndPreviewImport(reader.result, {
          teamIdeas,
          evaluationOptions,
          thinkAloudSessions,
          restLogs,
          handoverHistory,
        });
        setImportPreview(preview);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleApplyImport = () => {
    if (!importPreview?.valid || !importPreview.bundle) return;
    const res = importAcademicBundle(importPreview.bundle, mergeStrategy);
    setImportDoneNotice(
      `Đã hợp nhất thành công ${res.importedCount} bản ghi theo quy tắc "${
        mergeStrategy === 'SKIP_DUPLICATES'
          ? 'Giữ bản hiện có khi trùng ID'
          : mergeStrategy === 'OVERWRITE_DUPLICATES'
            ? 'Cập nhật bản trùng ID'
            : 'Tạo bản sao ID mới'
      }".`,
    );
    setImportPreview(null);
  };

  const totalDuplicates = importPreview
    ? importPreview.duplicateIds.teamIdeas.length +
      importPreview.duplicateIds.evaluationOptions.length +
      importPreview.duplicateIds.thinkAloudSessions.length +
      importPreview.duplicateIds.restLogs.length +
      importPreview.duplicateIds.handoverHistory.length
    : 0;

  return (
    <div className="space-y-5">
      {/* Header & Export Toolbar */}
      <div className="vigil-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-500">
            <FileBarChart2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold">
              Báo cáo tổng hợp học thuật – VIGIL (ED3280 · Nhóm 07)
            </h2>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Phân tách minh bạch Học thuật (ACADEMIC), Kiểm thử phần mềm (QA), Trực tiếp bản mẫu
              (LIVE) và Mô phỏng (DEMO).
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportFullReportToCsv({ eventLogs, restLogs, handoverHistory })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất CSV nhật ký
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/12 px-3.5 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất JSON hồ sơ (v2)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] px-3.5 py-2 text-xs font-semibold hover:bg-slate-500/10"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            In / Lưu PDF
          </button>
        </div>
      </div>

      {/* Schema-Validated Profile Export / Import with Preview & Merge Rules (Section 4) */}
      <div className="no-print vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">
              Xuất / Nhập hồ sơ nhóm (Kiểm tra schema v2, phát hiện trùng ID, xem trước &amp; hợp nhất)
            </h3>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Hồ sơ xuất cam kết <strong>không chứa ảnh khuôn mặt hay video webcam</strong>. Khi nhập
              lại, hệ thống kiểm tra cấu trúc, hiển thị xem trước và không bao giờ âm thầm ghi đè.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includePaperImages}
                onChange={(e) => setIncludePaperImages(e.target.checked)}
                className="h-4 w-4 accent-cyan-500"
              />
              <span>Kèm ảnh bản mẫu giấy (không gồm webcam)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 font-semibold hover:bg-slate-500/10">
              <Upload className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
              <span>Chọn tệp JSON để xem trước &amp; nhập</span>
              <input
                type="file"
                accept="application/json,.json"
                aria-label="Chọn tệp JSON hồ sơ VIGIL để nhập"
                className="hidden"
                onChange={(e) => {
                  handleImportFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {importDoneNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importDoneNotice}</span>
          </div>
        )}

        {importPreview && (
          <div className="rounded-xl border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm">
                {importPreview.valid
                  ? 'Xem trước hồ sơ nhập (Schema hợp lệ)'
                  : 'Từ chối nhập hồ sơ (Lỗi kiểm tra schema / bảo mật)'}
              </strong>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="text-xs text-[var(--vigil-text-muted)] hover:underline"
              >
                Đóng xem trước
              </button>
            </div>

            {importPreview.errors.length > 0 && (
              <ul role="alert" className="list-disc pl-4 space-y-1 text-red-600 dark:text-red-300 font-medium">
                {importPreview.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}

            {importPreview.warnings.length > 0 && (
              <ul className="list-disc pl-4 space-y-1 text-amber-800 dark:text-amber-300">
                {importPreview.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}

            {importPreview.valid && (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono-tabular">
                  <div className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2">
                    Ý tưởng: <strong>{importPreview.counts.teamIdeas}</strong> (
                    {importPreview.counts.completeAcademicIdeas} hoàn chỉnh)
                  </div>
                  <div className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2">
                    Phương án ma trận: <strong>{importPreview.counts.evaluationOptions}</strong>
                  </div>
                  <div className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2">
                    Think Aloud: <strong>{importPreview.counts.thinkAloudSessions}</strong>
                  </div>
                  <div className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2">
                    Trùng ID: <strong>{totalDuplicates}</strong> · QA/DEMO:{' '}
                    <strong>{importPreview.counts.qaOrDemoItems}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vigil-border)]">
                  <label className="flex items-center gap-2">
                    <span className="font-semibold">Quy tắc hợp nhất khi trùng ID:</span>
                    <select
                      aria-label="Chọn quy tắc hợp nhất khi trùng ID"
                      value={mergeStrategy}
                      onChange={(e) => setMergeStrategy(e.target.value as ImportMergeStrategy)}
                      className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1.5"
                    >
                      <option value="SKIP_DUPLICATES">Giữ bản hiện có (Bỏ qua bản trùng ID)</option>
                      <option value="OVERWRITE_DUPLICATES">Cập nhật bản trùng ID bằng tệp nhập</option>
                      <option value="CLONE_NEW_IDS">Giữ cả hai (Tạo ID mới cho bản nhập)</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500"
                  >
                    Xác nhận hợp nhất vào hồ sơ cục bộ
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 4-Way Provenance & Purpose Breakdown */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="vigil-card p-4 space-y-2">
          <ProvenanceBadge provenance="USER_INPUT" />
          <div className="text-xs text-[var(--vigil-text-muted)] space-y-1 pt-1">
            <div>
              Ý tưởng học thuật hoàn chỉnh:{' '}
              <strong className="text-[var(--vigil-text)]">{academicCompleteIdeas.length}</strong> (
              {distinctClusters}/5 cụm, {academicDraftIdeasCount} nháp chưa tính)
            </div>
            <div>
              Phương án ma trận học thuật:{' '}
              <strong className="text-[var(--vigil-text)]">{academicOptions.length}</strong>
            </div>
            <div>
              Think Aloud học thuật:{' '}
              <strong className="text-[var(--vigil-text)]">{academicThinkAloud.length}</strong>
            </div>
            <div>
              Khảo sát thật nhóm nhập:{' '}
              <strong className="text-[var(--vigil-text)]">
                {userResearch.realSurveyFindings.filter((f) => f.purpose === 'ACADEMIC').length}
              </strong>{' '}
              · Log: {userLogCount}
            </div>
          </div>
        </div>

        <div className="vigil-card p-4 space-y-2">
          <span className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/12 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
            KIỂM THỬ PHẦN MỀM (QA · Loại khỏi minh chứng)
          </span>
          <div className="text-xs text-[var(--vigil-text-muted)] space-y-1 pt-1">
            <div>
              Ý tưởng QA: <strong className="text-[var(--vigil-text)]">{qaIdeasCount}</strong>
            </div>
            <div>
              Think Aloud QA: <strong className="text-[var(--vigil-text)]">{qaThinkAloudCount}</strong>
            </div>
            <div>
              Nhật ký QA: <strong className="text-[var(--vigil-text)]">{qaLogCount}</strong>
            </div>
            <div>Không được tính vào chỉ tiêu học phần ED3280.</div>
          </div>
        </div>

        <div className="vigil-card p-4 space-y-2">
          <ProvenanceBadge provenance="LIVE_PROTOTYPE" />
          <div className="text-xs text-[var(--vigil-text-muted)] space-y-1 pt-1">
            <div>
              Sự kiện phiên webcam cục bộ:{' '}
              <strong className="text-[var(--vigil-text)]">{liveLogCount}</strong>
            </div>
            <div>
              Baseline camera thật (LIVE):{' '}
              <strong className="text-[var(--vigil-text)]">
                {liveBaseline
                  ? `Đã hiệu chỉnh (EAR ${liveBaseline.alertEar.toFixed(3)})`
                  : 'Chưa hiệu chỉnh từ webcam thật'}
              </strong>
            </div>
            <div>Không lưu ảnh/video khuôn mặt; baseline DEMO không dùng cho LIVE.</div>
          </div>
        </div>

        <div className="vigil-card p-4 space-y-2">
          <ProvenanceBadge provenance="DEMO" />
          <div className="text-xs text-[var(--vigil-text-muted)] space-y-1 pt-1">
            <div>
              Sự kiện trình diễn mô phỏng:{' '}
              <strong className="text-[var(--vigil-text)]">{demoLogCount}</strong>
            </div>
            <div>
              Tổng lượt nghỉ đã ghi: <strong className="text-[var(--vigil-text)]">{restLogs.length}</strong> (
              {Math.floor(totalRestSec / 60)}p {totalRestSec % 60}s)
            </div>
            <div>
              Phiếu bàn giao đã lưu:{' '}
              <strong className="text-[var(--vigil-text)]">{handoverHistory.length}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Key Decision & Unverified Limitations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="vigil-card p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold">Kết quả lựa chọn phương án &amp; Cải tiến bản mẫu</h3>
          <div className="vigil-card-elevated p-3 space-y-1.5">
            <div>
              <strong>Phương án lựa chọn:</strong>{' '}
              {evaluationRationale.selectedOptionName || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập trong Ma trận đánh giá</span>
              )}
            </div>
            <div>
              <strong>Lý do chọn:</strong>{' '}
              {evaluationRationale.selectionReason || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
            <div>
              <strong>Phương án gần nhất bị loại:</strong>{' '}
              {evaluationRationale.closestRejectedOptionName || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
            <div>
              <strong>Thay đổi sản phẩm:</strong>{' '}
              {evaluationRationale.productChangesApplied || (
                <span className="text-[var(--vigil-text-muted)]">Chưa ghi nhận riêng</span>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold">Các cải tiến bản mẫu V1 → V2 &amp; từ Think Aloud:</div>
            <ul className="list-disc pl-4 space-y-1 text-[var(--vigil-text-muted)]">
              <li>Chuyển từ chỉ báo màu đơn lẻ (V1) sang đa kênh màu + biểu tượng + giải thích + hành động (V2).</li>
              <li>Bổ sung trạng thái GRAY – Không đủ dữ liệu ngăn hiểu nhầm an toàn khi camera bị che/lỗi.</li>
              <li>Bắt buộc bàn giao 4/4 hạng mục trước khi nghỉ toàn màn hình và chặn quay lại ca ở mức 1–2/5.</li>
              {academicThinkAloud
                .filter((s) => s.proposedChanges)
                .map((s) => (
                  <li key={s.id} className="text-[var(--vigil-text)]">
                    [Think Aloud {s.participantCode}] {s.proposedChanges}
                  </li>
                ))}
            </ul>
          </div>
        </div>

        <div className="vigil-card p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">Các giới hạn chưa được kiểm chứng (Minh bạch khoa học)</h3>
          </div>
          <ul className="list-disc pl-4 space-y-2 leading-relaxed text-[var(--vigil-text-muted)]">
            <li>
              <strong className="text-[var(--vigil-text)]">Chưa có số liệu accuracy ngủ gật đã đo:</strong>{' '}
              Không đồng nhất độ tin cậy bám điểm mặt MediaPipe với độ chính xác phát hiện ngủ gật.
              Chưa có tập dữ liệu ground-truth ca đêm thực tế.
            </li>
            <li>
              <strong className="text-[var(--vigil-text)]">Không dự báo trước nhiều phút:</strong>{' '}
              Bản mẫu hiện chỉ đánh giá chỉ báo hiện thời và xu hướng ngắn hạn — không quảng bá tính
              năng dự báo ngủ gật trước nhiều phút.
            </li>
            <li>
              <strong className="text-[var(--vigil-text)]">Giới hạn thị giác máy tính:</strong> Kính
              phản quang, phòng trực tối, góc camera lệch làm giảm chất lượng điểm mặt và đưa hệ
              thống về GRAY.
            </li>
            <li>
              <strong className="text-[var(--vigil-text)]">Không thay thế tổ chức vận hành:</strong>{' '}
              VIGIL không kết nối SCADA/PLC hay hệ thống gọi điều hành thật.
            </li>
          </ul>
        </div>
      </div>

      {/* Filtered Event Provenance Audit Table */}
      <div className="vigil-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">
              Tra cứu nhật ký phân tách theo nguồn dữ liệu ({filteredEvents.length})
            </h3>
          </div>
          <div className="no-print flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['ALL', 'Tất cả'],
                ['USER_INPUT', 'Người dùng nhập'],
                ['LIVE_PROTOTYPE', 'Trực tiếp (Bản mẫu)'],
                ['DEMO', 'Mô phỏng (DEMO)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProvenanceFilter(key)}
                className={`rounded-md border px-2.5 py-1 font-medium ${
                  provenanceFilter === key
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:bg-slate-500/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <p className="text-sm text-[var(--vigil-text-muted)]">
            Không có bản ghi nào thuộc nguồn dữ liệu đang chọn.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">Thời gian</th>
                  <th className="py-2 pr-3 font-semibold">Sự kiện</th>
                  <th className="py-2 pr-3 font-semibold">Chi tiết</th>
                  <th className="py-2 font-semibold">Nguồn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                {filteredEvents.slice(0, 20).map((evt) => (
                  <tr key={evt.id}>
                    <td className="py-2 pr-3 font-mono-tabular whitespace-nowrap text-[var(--vigil-text-muted)]">
                      {new Date(evt.timestamp).toLocaleTimeString('vi-VN', { hour12: false })}
                    </td>
                    <td className="py-2 pr-3 font-semibold">{evt.title}</td>
                    <td className="py-2 pr-3 text-[var(--vigil-text-muted)]">{evt.detail}</td>
                    <td className="py-2 whitespace-nowrap">
                      <ProvenanceBadge provenance={evt.provenance} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Separate 4 Mandatory Gates + 6 Weighted Rubric Section 7 Matrix */}
      <RubricChecklistCard />
    </div>
  );
};
