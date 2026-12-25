import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  Filter,
  Printer,
  Upload,
} from 'lucide-react';
import { useVigil } from '../store/VigilContext';
import type { DataProvenance } from '../types/vigil';
import { Disclosure } from '../components/common/Disclosure';
import { TabPanel, Tabs } from '../components/common/Tabs';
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

const REPORT_TABS = [
  { id: 'summary', label: 'Tổng hợp' },
  { id: 'rubric', label: 'Tiêu chí chấm' },
  { id: 'log', label: 'Nhật ký' },
  { id: 'import', label: 'Nhập hồ sơ' },
] as const;

export const ReportsPage: React.FC = () => {
  const [tab, setTab] = useState<(typeof REPORT_TABS)[number]['id']>('summary');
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

  const sources: { badge: React.ReactNode; rows: [string, string | number][] }[] = [
    {
      badge: <ProvenanceBadge provenance="USER_INPUT" />,
      rows: [
        ['Ý tưởng hoàn chỉnh', academicCompleteIdeas.length],
        ['Bản nháp (không tính)', academicDraftIdeasCount],
        ['Cụm ý tưởng', `${distinctClusters}/5`],
        ['Phương án', academicOptions.length],
        ['Think Aloud', academicThinkAloud.length],
        ['Khảo sát thật', userResearch.realSurveyFindings.filter((f) => f.purpose === 'ACADEMIC').length],
        ['Nhật ký', userLogCount],
      ],
    },
    {
      badge: <ProvenanceBadge provenance="LIVE_PROTOTYPE" />,
      rows: [
        ['Sự kiện camera', liveLogCount],
        ['Đường cơ sở', liveBaseline ? `EAR ${liveBaseline.alertEar.toFixed(3)}` : 'Chưa có'],
        ['Lượt nghỉ', restLogs.length],
        ['Tổng nghỉ', `${Math.floor(totalRestSec / 60)}p ${totalRestSec % 60}s`],
        ['Phiếu bàn giao', handoverHistory.length],
      ],
    },
    {
      badge: <ProvenanceBadge provenance="DEMO" />,
      rows: [['Sự kiện mô phỏng', demoLogCount]],
    },
    {
      badge: (
        <span className="inline-flex rounded-md border border-[var(--vigil-border)] px-2.5 py-1 text-xs font-semibold text-[var(--vigil-text-muted)]">
          Kiểm thử QA · không tính
        </span>
      ),
      rows: [
        ['Ý tưởng', qaIdeasCount],
        ['Think Aloud', qaThinkAloudCount],
        ['Nhật ký', qaLogCount],
      ],
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="vigil-display text-2xl font-semibold">Báo cáo nhóm 07 · ED3280</h2>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportFullReportToCsv({ eventLogs, restLogs, handoverHistory })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/12 min-h-11 px-4 py-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            Xuất JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] min-h-11 px-4 py-2 text-sm font-semibold hover:bg-slate-500/10"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            In / Lưu PDF
          </button>
        </div>
      </div>

      <Tabs label="Phần của báo cáo" idPrefix="rep" items={REPORT_TABS} value={tab} onChange={setTab} />

      <TabPanel idPrefix="rep" id="summary" active={tab === 'summary'}>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {sources.map((src, i) => (
            <div key={i} className="vigil-card p-5">
              {src.badge}
              <dl className="mt-3 divide-y divide-[var(--vigil-border-subtle)] text-sm">
                {src.rows.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-3 py-2">
                    <dt className="text-[var(--vigil-text-muted)]">{k}</dt>
                    <dd className="font-mono-tabular font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <div className="vigil-card p-5 space-y-3 text-sm">
          <h2 className="text-base font-bold">Phương án nhóm đã chọn</h2>
          <div className="space-y-2">
            <div>
              <strong>Chọn:</strong>{' '}
              {evaluationRationale.selectedOptionName || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
            <div>
              <strong>Lý do:</strong>{' '}
              {evaluationRationale.selectionReason || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
            <div>
              <strong>Bị loại:</strong>{' '}
              {evaluationRationale.closestRejectedOptionName || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
            <div>
              <strong>Thay đổi:</strong>{' '}
              {evaluationRationale.productChangesApplied || (
                <span className="text-[var(--vigil-text-muted)]">Chưa nhập</span>
              )}
            </div>
          </div>
          {academicThinkAloud.some((x) => x.proposedChanges) && (
            <ul className="list-disc space-y-1 pl-4">
              {academicThinkAloud
                .filter((x) => x.proposedChanges)
                .map((x) => (
                  <li key={x.id}>
                    Think Aloud {x.participantCode}: {x.proposedChanges}
                  </li>
                ))}
            </ul>
          )}
        </div>

        <Disclosure title="Giới hạn của bản mẫu" hint="Chưa kiểm chứng">
          <ul className="max-w-[70ch] list-disc space-y-2 pl-4 text-sm">
            <li>Chưa đo độ chính xác phát hiện ngủ gật. Độ bám điểm mặt không phải con số đó.</li>
            <li>Chỉ đánh giá hiện tại, không dự báo trước nhiều phút.</li>
            <li>Kính phản quang, phòng tối hoặc góc lệch sẽ đưa hệ thống về GRAY.</li>
            <li>Không kết nối SCADA/PLC hay hệ thống gọi điều hành thật.</li>
          </ul>
        </Disclosure>
      </TabPanel>

      <TabPanel idPrefix="rep" id="rubric" active={tab === 'rubric'}>
        <RubricChecklistCard />
      </TabPanel>

      <TabPanel idPrefix="rep" id="log" active={tab === 'log'}>
      <div className="vigil-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="text-sm font-bold">
              Nhật ký theo nguồn ({filteredEvents.length})
            </h3>
          </div>
          <div className="no-print flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['ALL', 'Tất cả'],
                ['USER_INPUT', 'Người dùng nhập'],
                ['LIVE_PROTOTYPE', 'Camera'],
                ['DEMO', 'DEMO'],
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
            Chưa có bản ghi.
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
      </TabPanel>

      <TabPanel idPrefix="rep" id="import" active={tab === 'import'}>
      <div className="no-print vigil-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Nhập hồ sơ nhóm</h2>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Xem trước rồi mới hợp nhất, không tự ghi đè.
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
              <span>Xuất JSON kèm ảnh bản mẫu giấy</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 font-semibold hover:bg-slate-500/10">
              <Upload className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
              <span>Chọn tệp JSON</span>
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
                  ? 'Xem trước'
                  : 'Không nhập được tệp này'}
              </strong>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="text-xs text-[var(--vigil-text-muted)] hover:underline"
              >
                Đóng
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
                    <span className="font-semibold">Khi trùng ID:</span>
                    <select
                      aria-label="Chọn quy tắc hợp nhất khi trùng ID"
                      value={mergeStrategy}
                      onChange={(e) => setMergeStrategy(e.target.value as ImportMergeStrategy)}
                      className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2.5 py-1.5"
                    >
                      <option value="SKIP_DUPLICATES">Giữ bản hiện có</option>
                      <option value="OVERWRITE_DUPLICATES">Thay bằng tệp nhập</option>
                      <option value="CLONE_NEW_IDS">Giữ cả hai</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500"
                  >
                    Hợp nhất
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      </TabPanel>
    </div>
  );
};
