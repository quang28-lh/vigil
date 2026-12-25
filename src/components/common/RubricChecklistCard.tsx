import React from 'react';
import { ArrowRight, Clock, FileCheck2, ShieldAlert } from 'lucide-react';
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
      gate: 'Cổng #1: Không ép thức bằng kích thích mạnh',
      prototypeRule:
        'Đã bỏ nhấp nháy & rung giật; mặc định âm báo êm dịu lớp học; RED khuyến nghị bàn giao & nghỉ.',
      verificationNeed: 'Cần giảng viên & thử nghiệm Think Aloud lớp học xác nhận cảm nhận thực tế.',
    },
    {
      gate: 'Cổng #2: Không suy luận đơn lẻ & không báo an toàn giả',
      prototypeRule:
        'Máy trạng thái hội tụ đa chỉ báo; thiếu sáng/che/lỗi camera → GRAY + "Chưa đo"; tách baseline DEMO/LIVE.',
      verificationNeed: 'Chưa kiểm định độ chính xác phát hiện ngủ gật trên webcam & người trực ca đêm thật.',
    },
    {
      gate: 'Cổng #3: Bàn giao có xác nhận người nhận & đánh giá lại an toàn',
      prototypeRule:
        'Chặn hoàn thành khi thiếu người nhận/4 mục; chặn mở nghỉ toàn màn hình khi chưa bàn giao; chặn quay lại ở mức 1–2/5 hoặc chưa trả lời.',
      verificationNeed: 'Cần minh chứng đóng vai bàn giao thực tế của nhóm (không kết nối SCADA thật).',
    },
    {
      gate: 'Cổng #4: An toàn nghiên cứu, trung thực học thuật & quyền riêng tư',
      prototypeRule:
        'Camera mặc định tắt, xử lý cục bộ không lưu ảnh mặt; loại QA/DEMO khỏi số đếm học thuật; không tạo dữ liệu giả.',
      verificationNeed: 'Nhóm phải tự nhập khảo sát thật, ≥5 ý/người, biểu quyết cá nhân và Think Aloud giấy.',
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
      prototypeEvidence: `Đã có Persona giả định, 5 trường hợp biên, phát biểu lại vấn đề. Dữ liệu khảo sát thật nhóm nhập: ${academicSurveyCount} bản ghi.`,
      honestStatus:
        academicSurveyCount >= 1
          ? `Đã có ${academicSurveyCount} ghi nhận khảo sát thật (cần đối chiếu biên bản phỏng vấn nhóm)`
          : 'Mới có Persona giả định — nhóm cần nhập dữ liệu khảo sát/phỏng vấn thật',
      statusTone: academicSurveyCount >= 1 ? 'GROUP_DATA_READY' : 'PENDING',
      targetPage: 'ideation',
      ctaLabel: 'Mở Bài toán & Persona',
    },
    {
      criterion: '2. Vận dụng tưởng tượng và sáng tạo',
      weight: '2,5 điểm',
      prototypeEvidence: `SCAMPER 7 bước bám đề + TRIZ 2 mâu thuẫn + IFR. Ý học thuật hoàn chỉnh: ${academicCompleteIdeas.length}/40 (${membersMeeting5}/8 thành viên đạt ≥5 ý).`,
      honestStatus:
        membersMeeting5 === 8 && academicCompleteIdeas.length >= 40
          ? 'Đã nhập đủ chỉ tiêu ≥5 ý hoàn chỉnh/người (chờ giảng viên đánh giá chất lượng)'
          : `Chưa đủ minh chứng cá nhân (${academicCompleteIdeas.length}/40 ý hoàn chỉnh, ${membersMeeting5}/8 thành viên đạt ≥5 ý)`,
      statusTone:
        membersMeeting5 === 8 && academicCompleteIdeas.length >= 40 ? 'GROUP_DATA_READY' : 'PENDING',
      targetPage: 'ideation',
      ctaLabel: 'Nhập ý tưởng',
    },
    {
      criterion: '3. Căn cứ tâm lý học',
      weight: '2,0 điểm',
      prototypeEvidence:
        '6 mô hình minh họa tương tác có trích dẫn học thuật (Mackworth, Yerkes–Dodson, Sendelbach, Parasuraman/Lee & See, Endsley, Wickens).',
      honestStatus:
        'Đã có phần minh họa lý thuyết & trích dẫn (không phải kết quả thực nghiệm VIGIL; nhóm cần thuyết minh lập luận)',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'psychology',
      ctaLabel: 'Xem Tâm lý học',
    },
    {
      criterion: '4. Phù hợp và an toàn',
      weight: '1,0 điểm',
      prototypeEvidence:
        'Đã cài đặt ràng buộc an toàn bản mẫu (GRAY, tách baseline, khóa bàn giao 4/4, chặn 1–2/5, công bố quyền riêng tư).',
      honestStatus:
        'Chưa tự khẳng định "đáp ứng an toàn" — đây là bản mẫu học thuật chưa kiểm định thực địa, phụ thuộc 4 cổng bắt buộc ở trên',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'settings',
      ctaLabel: 'Xem Bảo mật',
    },
    {
      criterion: '5. Quá trình trao đổi và hoàn thiện',
      weight: '1,5 điểm',
      prototypeEvidence: `Ma trận đã chấm đủ 4/4: ${scoredAcademicOptions.length}/${academicOptions.length} · Phiếu cá nhân: ${membersWithVote}/8 · Biên bản chọn/loại: ${hasRationale ? 'Có' : 'Chưa'} · Think Aloud học thuật: ${academicThinkAloud.length} · Ảnh giấy: ${paperImages.length}/2.`,
      honestStatus:
        scoredAcademicOptions.length >= 2 &&
        hasRationale &&
        academicThinkAloud.length >= 1 &&
        paperImages.length >= 2
          ? 'Đã có minh chứng ma trận, biên bản, Think Aloud & ảnh giấy trước/sau (chờ đánh giá)'
          : 'Cần nhóm bổ sung chấm điểm ma trận đủ 4/4, phiếu cá nhân, Think Aloud thật & ảnh bản mẫu giấy trước/sau',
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
        'Bản mẫu web 11 trang chạy cục bộ, DEMO MODE ~104s (Pause/Resume/Prev/Next/Reset), xuất JSON/CSV/PDF, hướng dẫn DEMO_GUIDE.md.',
      honestStatus:
        'Đã sẵn sàng công cụ trình diễn — chất lượng trình bày phụ thuộc phần thuyết trình & hỏi đáp thực tế của Nhóm 07',
      statusTone: 'PROTOTYPE_ONLY',
      targetPage: 'overview',
      ctaLabel: 'Mở Dashboard',
    },
  ];

  return (
    <div className="space-y-5">
      {/* SEPARATE 4 MANDATORY GATES TABLE (Section 5: never compensated by UI points!) */}
      <div className="vigil-card p-5 space-y-3 ">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold">
              Cổng 4 yêu cầu bắt buộc (Đánh giá ĐỘC LẬP — KHÔNG bù bằng điểm giao diện)
            </h3>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Bốn yêu cầu an toàn &amp; đạo đức là điều kiện cổng riêng. Hệ thống tuyệt đối{' '}
              <strong>không tự gắn nhãn &ldquo;đáp ứng an toàn&rdquo;</strong> chỉ vì giao diện có
              đủ component.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-3 font-semibold">Yêu cầu cổng bắt buộc</th>
                <th className="py-2 pr-3 font-semibold">Cài đặt kỹ thuật trên bản mẫu</th>
                <th className="py-2 font-semibold">Điều kiện xác minh chưa thể tự chấm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
              {mandatoryGates.map((g) => (
                <tr key={g.gate}>
                  <td className="py-2.5 pr-3 font-bold">{g.gate}</td>
                  <td className="py-2.5 pr-3 text-[var(--vigil-text)]">{g.prototypeRule}</td>
                  <td className="py-2.5 text-amber-800 dark:text-amber-300">{g.verificationNeed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6 WEIGHTED CRITERIA TABLE (1.5 + 2.5 + 2.0 + 1.0 + 1.5 + 1.5 = 10.0) */}
      <div className="vigil-card p-5 space-y-4">
        <div className="flex items-start gap-2">
          <FileCheck2 className="h-4 w-4 text-[#BD1933] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold">
              Ánh xạ 6 tiêu chí Mục 7 đúng trọng số (1,5 · 2,5 · 2,0 · 1,0 · 1,5 · 1,5 = 10,0 điểm)
            </h3>
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Chỉ đếm bản ghi <strong>Học thuật (ACADEMIC) hoàn chỉnh</strong> — tự động loại bỏ
              bản ghi <code>QA_AUDIT / QA</code>, <code>DEMO</code> và bản nháp. Không tự chấm điểm.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                <th className="py-2 pr-3 font-semibold">Tiêu chí Mục 7</th>
                <th className="py-2 pr-3 font-semibold whitespace-nowrap">Trọng số</th>
                <th className="py-2 pr-3 font-semibold">Minh chứng học thuật hiện có</th>
                <th className="py-2 pr-3 font-semibold">Tình trạng trung thực</th>
                <th className="no-print py-2 text-right font-semibold whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
              {rows.map((row) => (
                <tr key={row.criterion}>
                  <td className="py-3 pr-3 font-bold">{row.criterion}</td>
                  <td className="py-3 pr-3 font-mono-tabular whitespace-nowrap font-semibold text-[#BD1933] dark:text-rose-300">
                    {row.weight}
                  </td>
                  <td className="py-3 pr-3 text-[var(--vigil-text-muted)]">
                    {row.prototypeEvidence}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-start gap-1.5">
                      <Clock
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          row.statusTone === 'GROUP_DATA_READY'
                            ? 'text-emerald-500'
                            : row.statusTone === 'PROTOTYPE_ONLY'
                              ? 'text-cyan-500'
                              : 'text-amber-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={
                          row.statusTone === 'GROUP_DATA_READY'
                            ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                            : row.statusTone === 'PROTOTYPE_ONLY'
                              ? 'text-cyan-800 dark:text-cyan-300 font-medium'
                              : 'text-amber-800 dark:text-amber-300 font-medium'
                        }
                      >
                        {row.honestStatus}
                      </span>
                    </div>
                  </td>
                  <td className="no-print py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setActivePage(row.targetPage)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--vigil-border)] px-2.5 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:border-cyan-500/50 hover:bg-cyan-500/10"
                    >
                      {row.ctaLabel}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
