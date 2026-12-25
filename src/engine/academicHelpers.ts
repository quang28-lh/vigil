import type {
  EvaluationOption,
  SessionPurpose,
  TeamIdea,
  TeamMemberProfile,
  ThinkAloudSession,
  UserResearchData,
} from '../types/vigil';

const LEGACY_PLACEHOLDERS = [
  'chưa ghi rõ cách tạo hình ảnh mới',
  'chưa ghi rõ cơ chế tâm lý',
];

function isMeaningfulText(val: string | undefined | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !LEGACY_PLACEHOLDERS.includes(trimmed.toLowerCase());
}

/**
 * Section 4: Allows saving drafts, but does NOT count an idea missing
 * creative mechanism ("cách tạo hình") or psychological mechanism ("cơ chế tâm lý")
 * as a complete idea.
 */
export function isIdeaComplete(idea: Pick<TeamIdea, 'title' | 'creativeMechanism' | 'psychologyMechanism'>): boolean {
  return (
    isMeaningfulText(idea.title) &&
    isMeaningfulText(idea.creativeMechanism) &&
    isMeaningfulText(idea.psychologyMechanism)
  );
}

/**
 * Detects whether a record belongs to QA software testing (e.g., QA_AUDIT) or DEMO
 * so it is STRICTLY excluded from academic evidence totals.
 */
export function isQaOrDemoTag(text?: string | null): boolean {
  if (!text) return false;
  return /\bQA_AUDIT\b|\bQA_TEST\b|^\[DEMO\]/i.test(text.trim());
}

export function isAcademicPurpose(purpose?: SessionPurpose, checkText?: string): boolean {
  if (purpose === 'QA' || purpose === 'DEMO') return false;
  if (isQaOrDemoTag(checkText)) return false;
  return purpose === 'ACADEMIC' || purpose === undefined;
}

export function isAcademicIdea(idea: TeamIdea): boolean {
  return (
    idea.provenance === 'USER_INPUT' &&
    isAcademicPurpose(idea.purpose, `${idea.title} ${idea.memberName}`)
  );
}

export function isAcademicCompleteIdea(idea: TeamIdea): boolean {
  return isAcademicIdea(idea) && isIdeaComplete(idea);
}

export function isAcademicEvaluationOption(opt: EvaluationOption): boolean {
  return (
    opt.provenance === 'USER_INPUT' &&
    isAcademicPurpose(opt.purpose, `${opt.name} ${opt.description}`)
  );
}

export function isAcademicThinkAloud(session: ThinkAloudSession): boolean {
  return (
    session.provenance === 'USER_INPUT' &&
    isAcademicPurpose(session.purpose, `${session.participantCode} ${session.taskName}`)
  );
}

/**
 * Section 4: New matrix options start with null scores.
 * Total (/12) is computed ONLY after ALL 4 criteria are actively scored.
 */
export function computeOptionTotalScore(option: Pick<EvaluationOption, 'scores'>): number | null {
  const { psychologyFit, usability, lowFalseAlarm, feasibility } = option.scores;
  if (
    psychologyFit === null ||
    usability === null ||
    lowFalseAlarm === null ||
    feasibility === null
  ) {
    return null;
  }
  return psychologyFit + usability + lowFalseAlarm + feasibility;
}

export function countScoredCriteria(option: Pick<EvaluationOption, 'scores'>): number {
  const { psychologyFit, usability, lowFalseAlarm, feasibility } = option.scores;
  return [psychologyFit, usability, lowFalseAlarm, feasibility].filter((v) => v !== null).length;
}

/**
 * Section 4: Empty Think Aloud response time stays null; UI displays "Chưa đo", NEVER "0s".
 */
export function formatResponseTimeLabel(sec: number | null | undefined): string {
  if (sec === null || sec === undefined || Number.isNaN(sec)) {
    return 'Chưa đo';
  }
  return `${sec}s`;
}

export const DEFAULT_TEAM_MEMBERS: TeamMemberProfile[] = [
  { id: 'm1', name: 'Thành viên 1', role: '', individualVote: '', contributionNote: '' },
  { id: 'm2', name: 'Thành viên 2', role: '', individualVote: '', contributionNote: '' },
  { id: 'm3', name: 'Thành viên 3', role: '', individualVote: '', contributionNote: '' },
  { id: 'm4', name: 'Thành viên 4', role: '', individualVote: '', contributionNote: '' },
  { id: 'm5', name: 'Thành viên 5', role: '', individualVote: '', contributionNote: '' },
  { id: 'm6', name: 'Thành viên 6', role: '', individualVote: '', contributionNote: '' },
  { id: 'm7', name: 'Thành viên 7', role: '', individualVote: '', contributionNote: '' },
  { id: 'm8', name: 'Thành viên 8', role: '', individualVote: '', contributionNote: '' },
];

export const DEFAULT_USER_RESEARCH_DATA: UserResearchData = {
  personaHypothesis:
    '[GIẢ THUYẾT PERSONA – CHƯA PHẢI KHẢO SÁT THẬT] Kỹ thuật viên vận hành phòng điều khiển ca đêm (22:00–06:00), theo dõi nhiều màn hình SCADA/giám sát trong môi trường ánh sáng dịu, nhiệm vụ đơn điệu kéo dài và chịu áp lực không được bỏ trống vị trí trực khi chưa có người thay.',
  edgeCases: [
    'Người trực đeo kính cận phản quang hoặc ánh sáng phòng trực rất tối/ngược sáng khiến camera mất điểm đặc trưng mắt (phải chuyển GRAY, không báo GREEN giả).',
    'Người trực cảm thấy rất buồn ngủ nhưng vẫn cố mở mắt nhìn màn hình nên CV còn GREEN (cần nút Tự báo rất buồn ngủ nâng ưu tiên hỗ trợ ngay).',
    'Phát sinh nguy cơ RED nhưng chưa có đồng nghiệp trực sẵn tại chỗ để thay ca (không tự hoàn tất bàn giao, giữ trạng thái chờ và hướng dẫn liên hệ điều hành).',
    'Người trực mở màn hình nghỉ nhưng mới vài giây buộc phải đóng do công việc đột xuất (ghi nhận nghỉ gián đoạn, KHÔNG đặt lại lịch nghỉ phục hồi).',
    'Sau phiên nghỉ, người trực tự đánh giá tỉnh táo chỉ ở mức 1/5 hoặc 2/5 (chặn quay lại ca, chuyển nhánh nghỉ thêm hoặc báo điều hành phân ca).',
  ],
  problemReframingBefore:
    'Làm sao đánh thức nhân viên trực phòng điều khiển ngay khi họ đã bắt đầu ngủ gật (vòng rung mạnh đánh thức)?',
  problemReframingAfter:
    'Làm sao giúp nhân viên phòng điều khiển ca đêm nhận biết sớm dấu hiệu suy giảm tỉnh táo mà không gây giật mình hay mệt mỏi cảnh báo, đồng thời tổ chức bàn giao có xác nhận để nghỉ ngơi phục hồi đúng lúc?',
  realSurveyFindings: [],
};
