import React from 'react';
import { ArrowRight, Check, Clock } from 'lucide-react';
import { useVigil } from '../../store/VigilContext';
import type { PageId } from '../../types/vigil';
import {
  computeOptionTotalScore,
  isAcademicCompleteIdea,
  isAcademicEvaluationOption,
  isAcademicThinkAloud,
} from '../../engine/academicHelpers';

/**
 * Section 5 Rubric Mapping (Exact weights 1.5 + 2.5 + 2 + 1 + 1.5 + 1.5 = 10.0)
 * + Separate 4 Mandatory Safety & Ethics Gates (NOT compensable by UI score!).
 * - Strictly excludes QA_AUDIT / QA / DEMO / Draft entries from academic counts.
 * - NEVER auto-marks "đáp ứng an toàn" solely because UI components exist!
 */
export const RubricChecklistCard: React.FC = () => {
  const {
    teamMembers,
    teamIdeas,
    evaluationOptions,
    evaluationRationale,
    userResearch,
    thinkAloudSessions,
    paperImages,
    setActivePage,
  } = useVigil();

  // Strictly ACADEMIC & COMPLETE records ONLY (QA, DEMO, and Drafts excluded!)
  const academicCompleteIdeas = teamIdeas.filter(isAcademicCompleteIdea);
  const academicOptions = evaluationOptions.filter(isAcademicEvaluationOption);
  const scoredAcademicOptions = academicOptions.filter(
    (o) => computeOptionTotalScore(o) !== null,
  );
  const academicThinkAloud = thinkAloudSessions.filter(isAcademicThinkAloud);
  const academicSurveyCount = userResearch.realSurveyFindings.filter(
    (f) => f.purpose === 'ACADEMIC',
  ).length;
  const membersMeeting5 = teamMembers.filter(
    (m) => academicCompleteIdeas.filter((i) => i.memberId === m.id).length >= 5,
  ).length;
  const membersWithVote = teamMembers.filter((m) => m.individualVote.trim().length > 0).length;
  const hasRationale =
    Boolean(evaluationRationale.selectedOptionName.trim()) &&
    Boolean(evaluationRationale.selectionReason.trim());

  const mandatoryGates = [
    {
      gate: 'Không ép thức',
      prototypeRule: 'Không nhấp nháy, không rung. RED hướng tới bàn giao và nghỉ.',
      verificationNeed: 'Thử nghiệm Think Aloud tại lớp',
    },
    {
      gate: 'Không báo an toàn giả',
      prototypeRule: 'Cần nhiều chỉ báo; lỗi camera thì hiện GRAY; tách baseline DEMO/LIVE.',
      verificationNeed: 'Kiểm định trên người trực thật',
    },
    {
      gate: 'Bàn giao có người nhận',
      prototypeRule: 'Khóa khi chưa đủ người nhận và 4 mục; chặn quay lại ca ở mức 1–2/5.',
      verificationNeed: 'Minh chứng đóng vai của nhóm',
    },
    {
      gate: 'Riêng tư và trung thực',
      prototypeRule: 'Camera mặc định tắt, không lưu hình; QA và DEMO không được tính.',
      verificationNeed: 'Khảo sát, ý tưởng, biểu quyết thật của nhóm',
    },
  ];

  const rows: {
    criterion: string;
    weight: string;
    prototypeEvidence: string;
    honestStatus: string;
    statusTone: 'PENDING' | 'PROTOTYPE_ONLY' | 'GROUP_DATA_READY';
    targetPage: PageId;
    ctaLabel: string;
  }[] = [
    {
      criterion: '1. Hiểu người dùng và đặt lại vấn đề',
      weight: '1,5 điểm',
      prototypeEvidence: `Khảo sát thật: ${academicSurveyCount}. Persona hiện là giả định.`,
      honestStatus:
        academicSurveyCount >= 1
          ? 'Đã có khảo sát, cần đối chiếu biên bản'
          : 'Cần nhập khảo sát thật',
      statusTone: academicSurveyCount >= 1 ? 'GROUP_DATA_READY' : 'PENDING',
      targetPage: 'ideation',
      ctaLabel: 'Mở Persona',
    },
    {
      criterion: '2. Vận dụng tưởng tượng và sáng tạo',
      weight: '2,5 điểm',
      prototypeEvidence: `Ý hoàn chỉnh: ${academicCompleteIdeas.length}/40. Thành viên đủ 5 ý: ${membersMeeting5}/8.`,
      honestStatus:
        membersMeeting5 === 8 && academicCompleteIdeas.length >= 40
          ? 'Đủ số lượng, chờ giảng viên đánh giá'
          : 'Chưa đủ ý của từng người',
      statusTone:
        membersMeeting5 === 8 && academicCompleteIdeas.length >= 40 ? 'GROUP_DATA_READY' : 'PENDING',
      targetPage: 'ideation',
      ctaLabel: 'Nhập ý tưởng',
    },
    {
      criterion: '3. Căn cứ tâm lý học',
      weight: '2,0 điểm',
      prototypeEvidence:
        '6 mô hình minh họa, có trích dẫn.',
      honestStatus:
        'Là lý thuyết, nhóm cần thuyết minh',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'psychology',
      ctaLabel: 'Xem Tâm lý học',
    },
    {
      criterion: '4. Phù hợp và an toàn',
      weight: '1,0 điểm',
      prototypeEvidence:
        'GRAY, tách baseline, khóa bàn giao 4/4.',
      honestStatus:
        'Chưa kiểm định, phụ thuộc 4 điều kiện bắt buộc',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'settings',
      ctaLabel: 'Xem riêng tư',
    },
    {
      criterion: '5. Quá trình trao đổi và hoàn thiện',
      weight: '1,5 điểm',
      prototypeEvidence: `Ma trận ${scoredAcademicOptions.length}/${academicOptions.length} · Phiếu ${membersWithVote}/8 · Biên bản: ${hasRationale ? 'có' : 'chưa'} · Think Aloud ${academicThinkAloud.length} · Ảnh giấy ${paperImages.length}/2`,
      honestStatus:
        scoredAcademicOptions.length >= 2 &&
        hasRationale &&
        academicThinkAloud.length >= 1 &&
        paperImages.length >= 2
          ? 'Đủ minh chứng, chờ đánh giá'
          : 'Cần nhóm bổ sung minh chứng',
      statusTone:
        scoredAcademicOptions.length >= 2 &&
        hasRationale &&
        academicThinkAloud.length >= 1 &&
        paperImages.length >= 2
          ? 'GROUP_DATA_READY'
          : 'PENDING',
      targetPage: 'testing',
      ctaLabel: 'Mở Think Aloud',
    },
    {
      criterion: '6. Sản phẩm và trình bày',
      weight: '1,5 điểm',
      prototypeEvidence:
        'Web 11 trang, DEMO tự động, xuất JSON/CSV/PDF.',
      honestStatus:
        'Phụ thuộc phần thuyết trình của nhóm',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'overview',
      ctaLabel: 'Mở Tổng quan',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="vigil-card p-5">
        <h2 className="text-base font-bold">6 tiêu chí · 10 điểm</h2>
        <p className="mb-2 text-sm text-[var(--vigil-text-muted)]">
          Chỉ đếm dữ liệu học thuật hoàn chỉnh. Không tự chấm điểm.
        </p>
        <ul className="divide-y divide-[var(--vigil-border-subtle)]">
          {rows.map((row) => (
            <li
              key={row.criterion}
              className="grid grid-cols-1 gap-x-5 gap-y-2 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center"
            >
              <span className="vigil-display text-2xl font-semibold">
                {row.weight.replace(' điểm', '')}
                <span className="ml-1 text-sm font-normal text-[var(--vigil-text-muted)]">điểm</span>
              </span>
              <div>
                <h3 className="text-sm font-bold">{row.criterion.replace(/^\d\. /, '')}</h3>
                <p className="text-sm text-[var(--vigil-text-muted)]">{row.prototypeEvidence}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium">
                  {row.statusTone === 'GROUP_DATA_READY' ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Clock className="h-4 w-4 shrink-0 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                  )}
                  {row.honestStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage(row.targetPage)}
                className="vigil-btn-quiet no-print inline-flex h-11 items-center gap-1.5 justify-self-start rounded-lg px-3.5 text-sm font-semibold"
              >
                {row.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="vigil-card p-5">
        <h2 className="text-base font-bold">4 điều kiện bắt buộc</h2>
        <p className="mb-3 text-sm text-[var(--vigil-text-muted)]">
          Xét riêng, không bù bằng điểm. VIGIL không tự nhận là đạt an toàn.
        </p>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
          {mandatoryGates.map((g) => (
            <li key={g.gate} className="text-sm">
              <h3 className="font-bold">{g.gate}</h3>
              <p className="text-[var(--vigil-text-muted)]">{g.prototypeRule}</p>
              <p className="mt-0.5">Còn thiếu: {g.verificationNeed.charAt(0).toLowerCase() + g.verificationNeed.slice(1)}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
