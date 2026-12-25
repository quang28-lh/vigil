import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  ChevronDown,
  Edit3,
  FileWarning,
  Lightbulb,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { IDEATION_CLUSTERS, useVigil } from '../store/VigilContext';
import type { IdeationClusterId, SessionPurpose, TeamIdea } from '../types/vigil';
import { Disclosure } from '../components/common/Disclosure';
import { TabPanel, Tabs } from '../components/common/Tabs';
import { ProvenanceBadge } from '../components/common/ProvenanceBadge';
import {
  computeOptionTotalScore,
  countScoredCriteria,
  isAcademicCompleteIdea,
  isAcademicEvaluationOption,
  isAcademicIdea,
  isIdeaComplete,
} from '../engine/academicHelpers';

/**
 * Section 5: Strictly grounded in the original ED3280 prompt facts:
 * - Initial idea: vibration wristband waking operator up when drowsy/nodding.
 * - 3 user feedback points from the prompt:
 *   (1) Sudden strong vibration startles/discomforts and disrupts attention during operations.
 *   (2) Frequent false alarms annoy users and cause them to disable/remove the device.
 *   (3) Intervenes too late after severe drowsiness without enabling safe rest/handover.
 * - Explicitly avoids fabricated claims (does NOT claim the wristband used an accelerometer
 *   or uploaded face video to a server).
 */
const SCAMPER_ITEMS = [
  {
    code: 'S',
    shortOld: 'Rung mạnh để đánh thức',
    shortNew: 'Theo dõi không chạm, nhắc nghỉ sớm',
    name: 'Thay thế',
    oldWay: 'Dùng kích thích rung mạnh đột ngột trên vòng tay để đánh thức khi người trực đã buồn ngủ nặng (phản hồi #1 & #3 trong đề).',
    vigilWay:
      'Thay kích thích đánh thức gây giật mình bằng theo dõi thụ động không tiếp xúc (camera cục bộ) kết hợp cảnh báo dịu phân cấp và gợi ý nghỉ sớm.',
  },
  {
    code: 'C',
    shortOld: 'Chỉ đánh thức',
    shortNew: 'Theo dõi, lịch nghỉ và bàn giao ở một chỗ',
    name: 'Kết hợp',
    oldWay: 'Cơ chế đánh thức đơn lẻ tách rời khỏi lịch nghỉ và quy trình thay ca của phòng điều khiển.',
    vigilWay:
      'Kết hợp hội tụ đa chỉ báo hành vi mắt–miệng–đầu + đồng hồ lịch nghỉ phục hồi + quy trình bàn giao 4 hạng mục trong cùng một trạm trực.',
  },
  {
    code: 'A',
    shortOld: 'Ai cũng như nhau',
    shortNew: 'Đo mắt từng người khi tỉnh táo',
    name: 'Thích nghi',
    oldWay: 'Cơ chế phản ứng giống nhau cho mọi người và mọi thời điểm ca trực, dễ báo nhầm khi làm việc bình thường (phản hồi #2).',
    vigilWay:
      'Hiệu chỉnh đường cơ sở cá nhân khi tỉnh táo (tách riêng DEMO/LIVE) và tùy chỉnh chu kỳ trực – nghỉ linh hoạt theo đặc thù ca đêm.',
  },
  {
    code: 'M',
    shortOld: 'Rung, không rõ lý do',
    shortNew: 'Màu, biểu tượng, chữ và lý do',
    name: 'Chỉnh sửa',
    oldWay: 'Tín hiệu rung/đèn đơn kênh không giải thích lý do, gây khó chịu và khiến người trực muốn tắt bỏ (phản hồi #1 & #2).',
    vigilWay:
      'Mã hóa đa kênh dư thừa (màu + biểu tượng + chữ + lý do cụ thể + nút hành động) kèm làm mượt EMA và xác nhận theo thời gian để giảm báo nhầm.',
  },
  {
    code: 'P',
    shortOld: 'Đánh thức để ngồi trực tiếp',
    shortNew: 'Giúp sắp xếp ca và bàn giao',
    name: 'Chuyển mục đích',
    oldWay: 'Vòng rung chỉ nhằm đánh thức tức thời để cố ngồi trực tiếp (phản hồi #3).',
    vigilWay:
      'Chuyển thành công cụ hỗ trợ nhận thức tình huống, điều phối bàn giao đồng nghiệp và ghi nhận dữ liệu tự báo mệt mỏi phục vụ sắp xếp ca.',
  },
  {
    code: 'E',
    shortOld: 'Giật mình, báo lặp',
    shortNew: 'Bỏ rung, bỏ nhấp nháy, không lưu hình',
    name: 'Loại bỏ',
    oldWay: 'Phản xạ giật mình do rung mạnh đột ngột, sự phiền toái từ cảnh báo lặp vô cớ và nguy cơ người trực tắt bỏ công cụ (phản hồi #1 & #2).',
    vigilWay:
      'Loại bỏ rung giật/nhấp nháy gây hoảng loạn, loại bỏ kết luận từ 1 chỉ báo đơn lẻ và cam kết không lưu hay gửi ảnh khuôn mặt lên mạng.',
  },
  {
    code: 'R',
    shortOld: 'Đợi ngủ gật rồi đánh thức',
    shortNew: 'Phát hiện sớm để nghỉ trước',
    name: 'Đảo ngược',
    oldWay: 'Đợi đến khi người trực ngủ gật mới đánh thức để cố làm việc tiếp (phản hồi #3).',
    vigilWay:
      'Đảo ngược mục tiêu: phát hiện sớm trước khi ngủ gật để chủ động bàn giao và nghỉ ngơi an toàn, tôn trọng giới hạn sinh lý con người.',
  },
];

const CRITERIA_LABELS = {
  psychologyFit: 'Đúng cơ chế tâm lý',
  usability: 'Dễ sử dụng',
  lowFalseAlarm: 'Ít báo nhầm/phiền',
  feasibility: 'Tính khả thi',
} as const;

const TRIZ_CONFLICTS = [
  {
    kind: 'Mâu thuẫn kỹ thuật',
    a: 'Nhạy hơn để không bỏ sót',
    b: 'Báo nhầm nhiều hơn',
    solutions: [
      'Cần nhiều chỉ báo cùng bất thường.',
      'So với số đo riêng của từng người, làm mượt trước khi báo.',
      'Chống lặp YELLOW, không bao giờ chặn RED.',
    ],
  },
  {
    kind: 'Mâu thuẫn vật lý',
    a: 'Đủ rõ để người mệt nhận ra',
    b: 'Đủ dịu để không giật mình',
    solutions: [
      'Tách theo điều kiện: YELLOW dịu, RED nổi bật nhưng không nhấp nháy.',
      'Tách theo thời gian: nhắc nghỉ từ sớm nên không cần kích thích mạnh.',
    ],
  },
] as const;

export const IdeationPage: React.FC = () => {
  const {
    storageStatus,
    teamMembers,
    updateTeamMember,
    teamIdeas,
    addTeamIdea,
    updateTeamIdea,
    deleteTeamIdea,
    evaluationOptions,
    addEvaluationOption,
    updateEvaluationScore,
    deleteEvaluationOption,
    evaluationRationale,
    updateEvaluationRationale,
    addDebateEntry,
    deleteDebateEntry,
    userResearch,
    updateUserResearch,
    addRealSurveyFinding,
    deleteRealSurveyFinding,
    thinkAloudSessions,
  } = useVigil();

  const [activeTab, setActiveTab] = useState<'PROBLEM' | 'SCAMPER' | 'TRIZ' | 'KANBAN' | 'MATRIX'>(
    'SCAMPER',
  );

  // Real survey form state
  const [surveyCode, setSurveyCode] = useState('');
  const [surveyShift, setSurveyShift] = useState('');
  const [surveyFinding, setSurveyFinding] = useState('');
  const [surveyPurpose, setSurveyPurpose] = useState<SessionPurpose>('ACADEMIC');

  // Kanban add idea form state
  const [selectedMemberId, setSelectedMemberId] = useState(teamMembers[0]?.id ?? 'm1');
  const [selectedCluster, setSelectedCluster] = useState<IdeationClusterId>('early_detection');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [creativeMech, setCreativeMech] = useState('');
  const [psychMech, setPsychMech] = useState('');
  const [scamperTag, setScamperTag] = useState('');
  const [linkedDecision, setLinkedDecision] = useState('');
  const [ideaPurpose, setIdeaPurpose] = useState<SessionPurpose>('ACADEMIC');
  const [editingMembers, setEditingMembers] = useState(false);

  // Inline editing an existing idea
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<TeamIdea>>({});

  // Matrix add option form state
  const [optName, setOptName] = useState('');
  const [optDesc, setOptDesc] = useState('');
  const [optPurpose, setOptPurpose] = useState<SessionPurpose>('ACADEMIC');

  // Debate entry form
  const [debateTopic, setDebateTopic] = useState('');
  const [debateA, setDebateA] = useState('');
  const [debateB, setDebateB] = useState('');
  const [debateRes, setDebateRes] = useState('');

  const handleAddSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surveyCode.trim() || !surveyFinding.trim()) return;
    addRealSurveyFinding({
      respondentCode: surveyCode.trim(),
      shiftContext: surveyShift.trim() || 'Chưa ghi rõ bối cảnh ca',
      finding: surveyFinding.trim(),
      purpose: surveyPurpose,
    });
    setSurveyCode('');
    setSurveyShift('');
    setSurveyFinding('');
  };

  const handleAddIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaTitle.trim()) return;
    const member = teamMembers.find((m) => m.id === selectedMemberId) ?? teamMembers[0];
    addTeamIdea({
      memberId: member.id,
      memberName: member.name,
      clusterId: selectedCluster,
      title: ideaTitle.trim(),
      creativeMechanism: creativeMech.trim(),
      psychologyMechanism: psychMech.trim(),
      scamperTrizTag: scamperTag.trim(),
      linkedDecisionNote: linkedDecision.trim(),
      purpose: ideaPurpose,
    });
    setIdeaTitle('');
    setCreativeMech('');
    setPsychMech('');
    setScamperTag('');
    setLinkedDecision('');
  };

  const startEditIdea = (idea: TeamIdea) => {
    setEditingIdeaId(idea.id);
    setEditDraft({
      title: idea.title,
      clusterId: idea.clusterId,
      creativeMechanism: idea.creativeMechanism,
      psychologyMechanism: idea.psychologyMechanism,
      scamperTrizTag: idea.scamperTrizTag ?? '',
      linkedDecisionNote: idea.linkedDecisionNote ?? '',
      productChangeNote: idea.productChangeNote ?? '',
      purpose: idea.purpose,
    });
  };

  const saveEditIdea = (id: string) => {
    if (!editDraft.title?.trim()) return;
    updateTeamIdea(id, {
      title: editDraft.title.trim(),
      clusterId: editDraft.clusterId,
      creativeMechanism: (editDraft.creativeMechanism ?? '').trim(),
      psychologyMechanism: (editDraft.psychologyMechanism ?? '').trim(),
      scamperTrizTag: (editDraft.scamperTrizTag ?? '').trim(),
      linkedDecisionNote: (editDraft.linkedDecisionNote ?? '').trim(),
      productChangeNote: (editDraft.productChangeNote ?? '').trim(),
      purpose: editDraft.purpose,
    });
    setEditingIdeaId(null);
    setEditDraft({});
  };

  const handleAddOption = (e: React.FormEvent) => {
    e.preventDefault();
    if (!optName.trim()) return;
    addEvaluationOption({
      name: optName.trim(),
      description: optDesc.trim(),
      purpose: optPurpose,
    });
    setOptName('');
    setOptDesc('');
  };

  const handleAddDebate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!debateTopic.trim() || !debateRes.trim()) return;
    addDebateEntry({
      topic: debateTopic.trim(),
      viewpointA: debateA.trim() || 'Chưa ghi quan điểm A',
      viewpointB: debateB.trim() || 'Chưa ghi quan điểm B',
      resolution: debateRes.trim(),
      purpose: 'ACADEMIC',
    });
    setDebateTopic('');
    setDebateA('');
    setDebateB('');
    setDebateRes('');
  };

  // Strict Academic-only statistics (excludes QA, DEMO, and incomplete Drafts!)
  const academicIdeas = teamIdeas.filter(isAcademicIdea);
  const completeAcademicIdeas = teamIdeas.filter(isAcademicCompleteIdea);
  const draftAcademicIdeas = academicIdeas.filter((i) => !isIdeaComplete(i));
  const qaIdeasCount = teamIdeas.length - academicIdeas.length;

  const activeClusterCount = new Set(completeAcademicIdeas.map((i) => i.clusterId)).size;
  const memberCounts = teamMembers.map((m) => ({
    ...m,
    completeCount: completeAcademicIdeas.filter((i) => i.memberId === m.id).length,
    draftCount: draftAcademicIdeas.filter((i) => i.memberId === m.id).length,
  }));
  const membersMeetingTarget = memberCounts.filter((m) => m.completeCount >= 5).length;

  const academicOptions = evaluationOptions.filter(isAcademicEvaluationOption);
  const qaOptionsCount = evaluationOptions.length - academicOptions.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Tabs
          label="Các mục tư duy sáng tạo ED3280"
          idPrefix="idea"
          value={activeTab}
          onChange={setActiveTab}
          items={
            [
              { id: 'SCAMPER', label: 'SCAMPER' },
              { id: 'TRIZ', label: 'TRIZ' },
              { id: 'PROBLEM', label: 'Bài toán' },
              { id: 'KANBAN', label: `Ý tưởng nhóm (${completeAcademicIdeas.length})` },
              { id: 'MATRIX', label: `Ma trận đánh giá 1–3 (${academicOptions.length})` },
            ] as const
          }
        />
        {storageStatus.lastSavedAt && (
          <span className="text-xs text-[var(--vigil-text-muted)]">
            Đã lưu {new Date(storageStatus.lastSavedAt).toLocaleTimeString('vi-VN', { hour12: false })}
          </span>
        )}
      </div>
      {storageStatus.lastError && (
        <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {storageStatus.lastError}
        </p>
      )}

      {/* TAB 0: PROBLEM REFRAMING, PERSONA HYPOTHESIS VS REAL SURVEY & EDGE CASES (Section 5) */}
      {activeTab === 'PROBLEM' && (
        <TabPanel idPrefix="idea" id="PROBLEM" active>
          {/* Problem Reframing */}
          <div className="vigil-card p-5 space-y-4">
            <h2 className="text-base font-bold">
              Phát biểu lại vấn đề
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <label className="block space-y-2">
                <span className="font-semibold">
                  Ban đầu
                </span>
                <textarea
                  rows={3}
                  value={userResearch.problemReframingBefore}
                  onChange={(e) => updateUserResearch({ problemReframingBefore: e.target.value })}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2.5 text-xs"
                />
              </label>
              <label className="block space-y-2">
                <span className="font-semibold">
                  Đặt lại
                </span>
                <textarea
                  rows={3}
                  value={userResearch.problemReframingAfter}
                  onChange={(e) => updateUserResearch({ problemReframingAfter: e.target.value })}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2.5 text-xs"
                />
              </label>
            </div>
          </div>

          {/* Persona Hypothesis vs Edge Cases */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="vigil-card p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Persona</h3>
                <span className="rounded border border-dashed border-[var(--vigil-text-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--vigil-text-muted)]">
                  Giả định, chưa khảo sát
                </span>
              </div>
              <textarea
                rows={5}
                aria-label="Mô tả Persona giả định ban đầu"
                value={userResearch.personaHypothesis}
                onChange={(e) => updateUserResearch({ personaHypothesis: e.target.value })}
                className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 text-xs leading-relaxed"
              />
            </div>

            <div className="vigil-card p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">Trường hợp biên</h3>
              <ul className="list-disc pl-4 space-y-2 leading-relaxed text-[var(--vigil-text-muted)]">
                {userResearch.edgeCases.map((ec, i) => (
                  <li key={i} className="text-[var(--vigil-text)]">
                    {ec}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Real Survey Findings (Starts empty — zero fabricated survey data!) */}
          <div className="vigil-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Khảo sát thật ({userResearch.realSurveyFindings.filter((f) => f.purpose === 'ACADEMIC').length})
                </h3>
              </div>
              <ProvenanceBadge provenance="USER_INPUT" />
            </div>

            <form onSubmit={handleAddSurvey} className="grid grid-cols-1 gap-3 md:grid-cols-12 text-xs">
              <input
                type="text"
                required
                aria-label="Mã người khảo sát ẩn danh"
                value={surveyCode}
                onChange={(e) => setSurveyCode(e.target.value)}
                placeholder="Mã, VD: U01"
                className="md:col-span-2 min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                aria-label="Bối cảnh công việc ca đêm"
                value={surveyShift}
                onChange={(e) => setSurveyShift(e.target.value)}
                placeholder="Bối cảnh ca trực"
                className="md:col-span-3 min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                aria-label="Phát hiện thực tế từ khảo sát"
                value={surveyFinding}
                onChange={(e) => setSurveyFinding(e.target.value)}
                placeholder="Điều người đó nói"
                className="md:col-span-4 min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
              <select
                aria-label="Mục đích bản ghi khảo sát"
                value={surveyPurpose}
                onChange={(e) => setSurveyPurpose(e.target.value as SessionPurpose)}
                className="md:col-span-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
              >
                <option value="ACADEMIC">Học thuật (ED3280)</option>
                <option value="QA">Kiểm thử phần mềm (QA)</option>
              </select>
              <button
                type="submit"
                className="md:col-span-1 inline-flex items-center justify-center rounded-lg bg-cyan-600 px-3 py-2 font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
              >
                Thêm
              </button>
            </form>

            {userResearch.realSurveyFindings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--vigil-border)] p-4 text-center text-xs text-[var(--vigil-text-muted)]">
                Chưa có khảo sát thật.
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {userResearch.realSurveyFindings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className="font-mono-tabular text-cyan-700 dark:text-cyan-300">
                          {item.respondentCode}
                        </span>
                        <span className="text-[var(--vigil-text-muted)]">· {item.shiftContext}</span>
                        {item.purpose === 'QA' && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[0.75rem] font-bold text-amber-800 dark:text-amber-300">
                            QA · không tính
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--vigil-text)]">{item.finding}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRealSurveyFinding(item.id)}
                      aria-label={`Xóa bản ghi khảo sát ${item.respondentCode}`}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabPanel>
      )}

      {/* TAB 1: SCAMPER (Strictly grounded in ED3280 prompt facts!) */}
      {activeTab === 'SCAMPER' && (
        <TabPanel idPrefix="idea" id="SCAMPER" active>
          <section className="vigil-card p-5 sm:p-6">
            <h2 className="vigil-display text-2xl font-semibold leading-tight">
              Từ vòng rung đánh thức sang nghỉ đúng lúc
            </h2>
            <p className="mt-1 text-sm text-[var(--vigil-text-muted)]">Bấm từng dòng để xem lập luận.</p>
            <div className="mt-4 divide-y divide-[var(--vigil-border-subtle)] border-t border-[var(--vigil-border-subtle)]">
              {SCAMPER_ITEMS.map((item) => (
                <details key={item.code} className="vigil-disclosure">
                  <summary className="grid min-h-14 cursor-pointer grid-cols-[2.5rem_minmax(0,1fr)_1.25rem] items-center gap-3 py-3 md:grid-cols-[2.5rem_9rem_minmax(0,1fr)_1.25rem]">
                    <span
                      className={`vigil-display flex h-10 w-10 items-center justify-center rounded-lg text-xl font-semibold ${
                        item.code === 'R'
                          ? 'bg-[#BD1933] text-white'
                          : 'bg-[var(--vigil-surface-elevated)] text-[var(--vigil-text)]'
                      }`}
                    >
                      {item.code}
                    </span>
                    <span className="hidden text-sm font-bold md:block">{item.name}</span>
                    <span className="flex flex-col gap-x-3 text-sm sm:flex-row sm:flex-wrap sm:items-center">
                      <span className="font-bold md:hidden">{item.name}</span>
                      <span className="text-[var(--vigil-text-muted)] line-through decoration-1">{item.shortOld}</span>
                      <ArrowRight className="hidden h-4 w-4 shrink-0 text-[var(--vigil-text-muted)] sm:block" aria-hidden="true" />
                      <span className="font-medium">{item.shortNew}</span>
                    </span>
                    <ChevronDown className="vigil-chevron h-4 w-4 text-[var(--vigil-text-muted)]" aria-hidden="true" />
                  </summary>
                  <dl className="grid grid-cols-1 gap-4 pb-5 text-sm sm:pl-13 md:grid-cols-2">
                    <div>
                      <dt className="font-semibold">Vòng rung ban đầu</dt>
                      <dd className="mt-0.5 text-[var(--vigil-text-muted)]">{item.oldWay}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">Trong VIGIL</dt>
                      <dd className="mt-0.5 text-[var(--vigil-text-muted)]">{item.vigilWay}</dd>
                    </div>
                  </dl>
                </details>
              ))}
            </div>
          </section>

          <Disclosure title="3 phản hồi trong đề bài">
            <ol className="max-w-[70ch] list-decimal space-y-2 pl-4 text-sm">
              <li>Rung mạnh đột ngột gây giật mình, khó chịu, gián đoạn chú ý.</li>
              <li>Báo nhầm nhiều gây phiền, khiến người trực tắt hoặc tháo thiết bị.</li>
              <li>Can thiệp quá muộn, không giúp bàn giao và nghỉ an toàn.</li>
            </ol>
          </Disclosure>

          <Disclosure title="Bảng so sánh vòng rung và VIGIL">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                    <th className="py-2 pr-4 font-semibold">Tiêu chí</th>
                    <th className="py-2 pr-4 font-semibold">Vòng tay rung ban đầu</th>
                    <th className="py-2 font-semibold">Giải pháp VIGIL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold">Triết lý can thiệp</td>
                    <td className="py-2.5 pr-4 text-[var(--vigil-text-muted)]">
                      Phản ứng muộn – rung mạnh đánh thức để cố làm việc tiếp
                    </td>
                    <td className="py-2.5 font-medium text-emerald-700 dark:text-emerald-300">
                      Phòng ngừa sớm – hỗ trợ bàn giao và nghỉ ngơi phục hồi đúng lúc
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold">Xử lý báo nhầm</td>
                    <td className="py-2.5 pr-4 text-[var(--vigil-text-muted)]">
                      Dễ phát báo nhầm gây phiền và khiến người dùng tháo/tắt thiết bị
                    </td>
                    <td className="py-2.5">
                      Hội tụ đa chỉ báo + đường cơ sở cá nhân + lọc EMA/Dwell + trạng thái GRAY
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold">Tác động tâm lý</td>
                    <td className="py-2.5 pr-4 text-[var(--vigil-text-muted)]">
                      Gây giật mình, tăng hoạt hóa đột ngột (Yerkes–Dodson), gián đoạn chú ý
                    </td>
                    <td className="py-2.5">
                      Phân cấp ổn định không nhấp nháy, giải thích lý do rõ, âm báo êm dịu tùy chọn
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold">An toàn tổ chức</td>
                    <td className="py-2.5 pr-4 text-[var(--vigil-text-muted)]">
                      Không gắn với quy trình thay ca hay đánh giá lại trước khi tiếp tục trực
                    </td>
                    <td className="py-2.5">
                      Quy trình bàn giao 4 hạng mục bắt buộc + đánh giá sẵn sàng chặn mức 1–2/5
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Disclosure>
        </TabPanel>
      )}

      {/* TAB 2: TRIZ & END-TO-END TRACEABILITY CHAIN */}
      {activeTab === 'TRIZ' && (
        <TabPanel idPrefix="idea" id="TRIZ" active>
          <blockquote className="vigil-card p-6">
            <p className="vigil-display max-w-[34ch] text-2xl font-semibold leading-tight sm:text-3xl">
              Người trực được nghỉ trước khi mệt gây ra sai sót, không cần kích thích mạnh.
            </p>
            <footer className="mt-2 text-sm text-[var(--vigil-text-muted)]">Kết quả lý tưởng (IFR)</footer>
          </blockquote>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {TRIZ_CONFLICTS.map((c) => (
              <section key={c.kind} className="vigil-card p-5 sm:p-6">
                <h2 className="text-base font-bold">{c.kind}</h2>
                <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 text-center text-sm font-semibold">
                  <p className="vigil-card-elevated flex h-full items-center justify-center p-3">{c.a}</p>
                  <ArrowLeftRight className="h-5 w-5 text-[var(--vigil-text-muted)]" aria-label="mâu thuẫn với" />
                  <p className="vigil-card-elevated flex h-full items-center justify-center p-3">{c.b}</p>
                </div>
                <h3 className="mt-5 text-sm font-bold">Cách giải</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-[var(--vigil-text-muted)]">
                  {c.solutions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <Disclosure title="Chuỗi liên kết từ ý tưởng đến thử thật" hint="6 bước">
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
              {[
                {
                  step: '1. Tạo hình',
                  val: `${completeAcademicIdeas.length} ý ghi rõ kỹ thuật`,
                },
                {
                  step: '2. Ý tưởng nhóm',
                  val: `${membersMeetingTarget}/8 người đủ 5 ý`,
                },
                {
                  step: '3. SCAMPER / TRIZ',
                  val: '7 bước, 2 mâu thuẫn, IFR',
                },
                {
                  step: '4. Quyết định chọn',
                  val: evaluationRationale.selectedOptionName || 'Chưa chốt',
                },
                {
                  step: '5. Thay đổi sản phẩm',
                  val:
                    evaluationRationale.productChangesApplied ||
                    'V1 chỉ màu → V2 đa kênh',
                },
                {
                  step: '6. Kết quả thử thật',
                  val: `${thinkAloudSessions.filter((s) => s.purpose === 'ACADEMIC').length} biên bản Think Aloud`,
                },
              ].map((node) => (
                <div key={node.step} className="vigil-card-elevated p-3 space-y-1">
                  <div className="font-bold ">{node.step}</div>
                  <div className="text-[var(--vigil-text-muted)] leading-snug">{node.val}</div>
                </div>
              ))}
            </div>
          </Disclosure>
        </TabPanel>
      )}

      {/* TAB 3: TEAM IDEATION KANBAN / AFFINITY MAP (Draft vs Complete, Edit, Move Cluster, Roles & Votes) */}
      {activeTab === 'KANBAN' && (
        <TabPanel idPrefix="idea" id="KANBAN" active>
          <dl className="vigil-card grid grid-cols-3 divide-x divide-[var(--vigil-border-subtle)] py-4 text-center">
            {(
              [
                [`${completeAcademicIdeas.length}/40`, 'ý hoàn chỉnh'],
                [`${membersMeetingTarget}/8`, 'người đủ 5 ý'],
                [`${activeClusterCount}/${IDEATION_CLUSTERS.length}`, 'cụm có ý'],
              ] as const
            ).map(([v, k]) => (
              <div key={k} className="flex flex-col-reverse px-2">
                <dt className="text-xs text-[var(--vigil-text-muted)] sm:text-sm">{k}</dt>
                <dd className="vigil-display text-3xl font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          {(draftAcademicIdeas.length > 0 || qaIdeasCount > 0) && (
            <p className="text-sm text-[var(--vigil-text-muted)]">
              Không tính: {draftAcademicIdeas.length} nháp, {qaIdeasCount} QA.
            </p>
          )}

          <Disclosure title="8 thành viên" hint={`${membersMeetingTarget}/8 đủ 5 ý`}>
            <button
              type="button"
              onClick={() => setEditingMembers((v) => !v)}
              className="mb-3 min-h-11 rounded-lg border border-[var(--vigil-border)] px-4 text-sm font-semibold hover:bg-slate-500/10"
            >
              {editingMembers ? 'Xong' : 'Sửa tên, vai trò, phiếu'}
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {memberCounts.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    m.completeCount >= 5
                      ? 'border-emerald-500/40 bg-emerald-500/8'
                      : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
                  }`}
                >
                  {editingMembers ? (
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        aria-label={`Tên ${m.id}`}
                        value={m.name}
                        onChange={(e) => updateTeamMember(m.id, { name: e.target.value })}
                        placeholder="Họ tên"
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Vai trò của ${m.name}`}
                        value={m.role}
                        onChange={(e) => updateTeamMember(m.id, { role: e.target.value })}
                        placeholder="Vai trò"
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Phiếu biểu quyết cá nhân của ${m.name}`}
                        value={m.individualVote}
                        onChange={(e) => updateTeamMember(m.id, { individualVote: e.target.value })}
                        placeholder="Phiếu chọn"
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Ghi chú đóng góp của ${m.name}`}
                        value={m.contributionNote}
                        onChange={(e) => updateTeamMember(m.id, { contributionNote: e.target.value })}
                        placeholder="Đóng góp"
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="font-semibold truncate">{m.name}</div>
                      {m.role && (
                        <div className="text-[0.75rem] text-cyan-700 dark:text-cyan-300 truncate">
                          Vai trò: {m.role}
                        </div>
                      )}
                      {m.individualVote && (
                        <div className="text-[0.75rem] text-[var(--vigil-text-muted)] truncate">
                          Phiếu chọn: {m.individualVote}
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex items-center justify-between font-mono-tabular text-[0.75rem] pt-1 border-t border-[var(--vigil-border-subtle)]">
                    <span className="text-[var(--vigil-text-muted)]">
                      Ý hoàn chỉnh{m.draftCount > 0 ? ` (+${m.draftCount} nháp)` : ''}
                    </span>
                    <span className={m.completeCount >= 5 ? 'font-bold text-emerald-500' : 'font-bold'}>
                      {m.completeCount} / 5
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Disclosure>

          {/* Add New Idea Form (Draft allowed, complete requires creative + psych mechanisms) */}
          <form onSubmit={handleAddIdea} className="vigil-card p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Thêm ý tưởng
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <span className="text-[var(--vigil-text-muted)]">Mục đích:</span>
                <select
                  aria-label="Mục đích phiên nhập ý tưởng"
                  value={ideaPurpose}
                  onChange={(e) => setIdeaPurpose(e.target.value as SessionPurpose)}
                  className="rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2 py-1 text-xs"
                >
                  <option value="ACADEMIC">Học thuật ED3280</option>
                  <option value="QA">Kiểm thử phần mềm (QA)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Thành viên</span>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold">Cụm</span>
                <select
                  value={selectedCluster}
                  onChange={(e) => setSelectedCluster(e.target.value as IdeationClusterId)}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                >
                  {IDEATION_CLUSTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.number}. {c.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 lg:col-span-2">
                <span className="font-semibold">Ý tưởng</span>
                <input
                  type="text"
                  required
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder="VD: Cảnh báo nhẹ kèm thanh giải thích"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Cách tạo hình ảnh mới</span>
                <input
                  type="text"
                  value={creativeMech}
                  onChange={(e) => setCreativeMech(e.target.value)}
                  placeholder="VD: Chắp ghép / Đảo ngược"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Cơ chế tâm lý</span>
                <input
                  type="text"
                  value={psychMech}
                  onChange={(e) => setPsychMech(e.target.value)}
                  placeholder="VD: Giảm Alarm Fatigue"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Nhãn SCAMPER / TRIZ</span>
                <input
                  type="text"
                  value={scamperTag}
                  onChange={(e) => setScamperTag(e.target.value)}
                  placeholder="Không bắt buộc"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Dẫn tới thay đổi</span>
                <input
                  type="text"
                  value={linkedDecision}
                  onChange={(e) => setLinkedDecision(e.target.value)}
                  placeholder="Không bắt buộc"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 min-h-11 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {creativeMech.trim() && psychMech.trim()
                  ? 'Thêm ý tưởng hoàn chỉnh vào cụm'
                  : 'Lưu dưới dạng Bản nháp'}
              </button>
              {(!creativeMech.trim() || !psychMech.trim()) && (
                <span className="text-sm text-[var(--vigil-text-muted)]">
                  Điền đủ cách tạo hình và cơ chế tâm lý mới được tính.
                </span>
              )}
            </div>
          </form>

          {/* 5-Cluster Kanban / Affinity Board with Inline Edit & Move Cluster */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {IDEATION_CLUSTERS.map((cluster) => {
              const items = teamIdeas.filter((i) => i.clusterId === cluster.id);
              const completeInCluster = items.filter(isAcademicCompleteIdea).length;
              return (
                <div key={cluster.id} className="vigil-card flex flex-col p-3.5 space-y-3">
                  <div className="border-b border-[var(--vigil-border)] pb-2.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400">
                        Cụm {cluster.number}
                      </span>
                      <span className="rounded bg-slate-500/15 px-2 py-0.5 font-mono-tabular text-[0.75rem] font-bold">
                        {completeInCluster}
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-bold" title={cluster.description}>
                      {cluster.title}
                    </h3>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {items.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[var(--vigil-border)] p-3 text-center text-[0.75rem] text-[var(--vigil-text-muted)]">
                        Chưa có ý
                      </div>
                    ) : (
                      items.map((idea) => {
                        const complete = isIdeaComplete(idea);
                        const isEditing = editingIdeaId === idea.id;
                        return (
                          <div
                            key={idea.id}
                            className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${
                              idea.purpose === 'QA'
                                ? 'border-dashed border-[var(--vigil-border)]'
                                : !complete
                                  ? 'border-dashed border-[var(--vigil-text-muted)] bg-[var(--vigil-surface-elevated)]'
                                  : 'border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)]'
                            }`}
                          >
                            {isEditing ? (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  aria-label="Sửa tiêu đề ý tưởng"
                                  value={editDraft.title ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, title: e.target.value }))
                                  }
                                  className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  aria-label="Sửa cách tạo hình ảnh mới"
                                  value={editDraft.creativeMechanism ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({ ...d, creativeMechanism: e.target.value }))
                                  }
                                  placeholder="Cách tạo hình ảnh mới..."
                                  className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  aria-label="Sửa cơ chế tâm lý"
                                  value={editDraft.psychologyMechanism ?? ''}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({
                                      ...d,
                                      psychologyMechanism: e.target.value,
                                    }))
                                  }
                                  placeholder="Cơ chế tâm lý..."
                                  className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                                />
                                <select
                                  aria-label="Chuyển cụm ý tưởng"
                                  value={editDraft.clusterId ?? idea.clusterId}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({
                                      ...d,
                                      clusterId: e.target.value as IdeationClusterId,
                                    }))
                                  }
                                  className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                                >
                                  {IDEATION_CLUSTERS.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      Cụm {c.number}: {c.title}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => saveEditIdea(idea.id)}
                                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[0.75rem] font-bold text-white"
                                  >
                                    <Check className="h-3 w-3" /> Lưu
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingIdeaId(null)}
                                    className="inline-flex items-center gap-1 rounded border border-[var(--vigil-border)] px-2 py-1 text-[0.75rem]"
                                  >
                                    <X className="h-3 w-3" /> Hủy
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-start justify-between gap-1">
                                  <div className="font-semibold leading-snug">{idea.title}</div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => startEditIdea(idea)}
                                      aria-label={`Sửa hoặc chuyển cụm ý tưởng ${idea.title}`}
                                      className="text-slate-400 hover:text-cyan-500"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => deleteTeamIdea(idea.id)}
                                      aria-label={`Xóa ý tưởng ${idea.title}`}
                                      className="text-slate-400 hover:text-red-500"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap gap-1">
                                  {!complete && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[0.75rem] font-bold text-amber-800 dark:text-amber-300">
                                      <FileWarning className="h-3 w-3" aria-hidden="true" />
                                      Bản nháp (chưa tính)
                                    </span>
                                  )}
                                  {idea.purpose === 'QA' && (
                                    <span className="rounded bg-slate-500/20 px-1.5 py-0.5 text-[0.75rem] font-bold text-slate-700 dark:text-slate-300">
                                      QA · không tính
                                    </span>
                                  )}
                                </div>

                                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                                  {idea.memberName}
                                </div>
                                <div className="text-[0.75rem] text-cyan-700 dark:text-cyan-300">
                                  <strong>Tạo hình:</strong>{' '}
                                  {idea.creativeMechanism || (
                                    <span className="italic">
                                      Chưa điền
                                    </span>
                                  )}
                                </div>
                                <div className="text-[0.75rem] text-emerald-700 dark:text-emerald-300">
                                  <strong>Cơ chế tâm lý:</strong>{' '}
                                  {idea.psychologyMechanism || (
                                    <span className="italic">
                                      Chưa điền
                                    </span>
                                  )}
                                </div>

                                {/* Quick move cluster control */}
                                <select
                                  aria-label={`Chuyển cụm nhanh cho ý tưởng ${idea.title}`}
                                  value={idea.clusterId}
                                  onChange={(e) =>
                                    updateTeamIdea(idea.id, {
                                      clusterId: e.target.value as IdeationClusterId,
                                    })
                                  }
                                  className="mt-1 w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-[0.75rem] text-[var(--vigil-text-muted)]"
                                >
                                  {IDEATION_CLUSTERS.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      Cụm {c.number}: {c.title}
                                    </option>
                                  ))}
                                </select>
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </TabPanel>
      )}

      {/* TAB 4: EVALUATION MATRIX (NULL default scores, compute total ONLY when 4/4 scored!) */}
      {activeTab === 'MATRIX' && (
        <TabPanel idPrefix="idea" id="MATRIX" active>
          <div className="vigil-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">
                  Chấm phương án
                </h3>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  1–3 điểm mỗi tiêu chí. Chấm đủ 4 mới có tổng.
                  {qaOptionsCount > 0 ? ` ${qaOptionsCount} phương án QA không tính.` : ''}
                </p>
              </div>
              <ProvenanceBadge provenance="USER_INPUT" />
            </div>

            <form
              onSubmit={handleAddOption}
              className="grid grid-cols-1 gap-2.5 md:grid-cols-12 text-xs"
            >
              <input
                type="text"
                required
                aria-label="Tên phương án cần đánh giá"
                value={optName}
                onChange={(e) => setOptName(e.target.value)}
                placeholder="Tên phương án"
                className="md:col-span-4 min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                aria-label="Mô tả tóm tắt phương án"
                value={optDesc}
                onChange={(e) => setOptDesc(e.target.value)}
                placeholder="Mô tả ngắn"
                className="md:col-span-4 min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
              />
              <select
                aria-label="Mục đích phương án trong ma trận"
                value={optPurpose}
                onChange={(e) => setOptPurpose(e.target.value as SessionPurpose)}
                className="md:col-span-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
              >
                <option value="ACADEMIC">Học thuật (ED3280)</option>
                <option value="QA">Kiểm thử (QA)</option>
              </select>
              <button
                type="submit"
                className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-cyan-600 px-3 py-2 font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Thêm phương án
              </button>
            </form>

            {evaluationOptions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--vigil-border)] p-6 text-center text-xs text-[var(--vigil-text-muted)]">
                Chưa có phương án.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                      <th className="py-2 pr-3 font-semibold">Phương án</th>
                      <th className="py-2 px-2 font-semibold text-center">Đúng tâm lý</th>
                      <th className="py-2 px-2 font-semibold text-center">Dễ dùng</th>
                      <th className="py-2 px-2 font-semibold text-center">Ít báo nhầm</th>
                      <th className="py-2 px-2 font-semibold text-center">Khả thi</th>
                      <th className="py-2 px-2 font-semibold text-center">Tổng /12</th>
                      <th className="py-2 pl-2 font-semibold text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--vigil-border-subtle)]">
                    {evaluationOptions.map((opt) => {
                      const total = computeOptionTotalScore(opt);
                      const scoredCount = countScoredCriteria(opt);
                      return (
                        <tr key={opt.id}>
                          <td className="py-3 pr-3">
                            <div className="flex flex-wrap items-center gap-1.5 font-bold">
                              <span>{opt.name}</span>
                              {opt.purpose === 'QA' && (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[0.75rem] font-bold text-amber-800 dark:text-amber-300">
                                  QA
                                </span>
                              )}
                            </div>
                            {opt.description && (
                              <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                                {opt.description}
                              </div>
                            )}
                          </td>
                          {(
                            [
                              'psychologyFit',
                              'usability',
                              'lowFalseAlarm',
                              'feasibility',
                            ] as const
                          ).map((field) => (
                            <td key={field} className="py-3 px-2 text-center">
                              <div className="inline-flex gap-1" role="group" aria-label={`${opt.name} – ${CRITERIA_LABELS[field]}`}>
                                {([1, 2, 3] as const).map((val) => {
                                  const isSelected = opt.scores[field] === val;
                                  return (
                                    <button
                                      key={val}
                                      type="button"
                                      aria-pressed={isSelected}
                                      aria-label={`Chấm ${opt.name} tiêu chí ${CRITERIA_LABELS[field]}: ${val} trên 3 điểm`}
                                      onClick={() =>
                                        updateEvaluationScore(opt.id, field, isSelected ? null : val)
                                      }
                                      className={`h-9 w-9 rounded font-mono-tabular font-bold border ${
                                        isSelected
                                          ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-200'
                                          : 'border-[var(--vigil-border)] text-[var(--vigil-text-muted)] hover:border-cyan-500/40'
                                      }`}
                                    >
                                      {val}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          ))}
                          <td className="py-3 px-2 text-center font-mono-tabular">
                            {total !== null ? (
                              <span className="text-base font-extrabold text-cyan-600 dark:text-cyan-400">
                                {total}/12
                              </span>
                            ) : (
                              <span className="text-[0.75rem] font-medium text-[var(--vigil-text-muted)]">
                                Chưa chấm đủ ({scoredCount}/4)
                              </span>
                            )}
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => deleteEvaluationOption(opt.id)}
                              className="text-slate-400 hover:text-red-500"
                              aria-label={`Xóa phương án ${opt.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Decision Rationale, Product Changes & Structured Debates */}
          <div className="vigil-card p-5 space-y-4">
            <h3 className="text-sm font-bold">
              Biên bản quyết định
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Chọn</span>
                <input
                  type="text"
                  value={evaluationRationale.selectedOptionName}
                  onChange={(e) =>
                    updateEvaluationRationale({ selectedOptionName: e.target.value })
                  }
                  placeholder="Tên phương án"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Bị loại</span>
                <input
                  type="text"
                  value={evaluationRationale.closestRejectedOptionName}
                  onChange={(e) =>
                    updateEvaluationRationale({ closestRejectedOptionName: e.target.value })
                  }
                  placeholder="Tên phương án"
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Vì sao chọn</span>
                <textarea
                  rows={3}
                  value={evaluationRationale.selectionReason}
                  onChange={(e) => updateEvaluationRationale({ selectionReason: e.target.value })}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Vì sao loại</span>
                <textarea
                  rows={3}
                  value={evaluationRationale.rejectionReason}
                  onChange={(e) => updateEvaluationRationale({ rejectionReason: e.target.value })}
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Sản phẩm thay đổi gì</span>
                <textarea
                  rows={2}
                  value={evaluationRationale.productChangesApplied ?? ''}
                  onChange={(e) =>
                    updateEvaluationRationale({ productChangesApplied: e.target.value })
                  }
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Ý kiến khác</span>
                <textarea
                  rows={2}
                  value={evaluationRationale.dissentingOpinions}
                  onChange={(e) =>
                    updateEvaluationRationale({ dissentingOpinions: e.target.value })
                  }
                  className="w-full min-h-11 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2 text-sm"
                />
              </label>
            </div>

            {/* Structured Group Debate Log */}
            <div className="pt-3 border-t border-[var(--vigil-border)] space-y-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold">
                <MessageSquare className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                Tranh luận trong nhóm ({(evaluationRationale.debates ?? []).length})
              </div>
              <form onSubmit={handleAddDebate} className="grid grid-cols-1 gap-2 md:grid-cols-4">
                <input
                  type="text"
                  required
                  aria-label="Chủ đề tranh luận"
                  value={debateTopic}
                  onChange={(e) => setDebateTopic(e.target.value)}
                  placeholder="Chủ đề"
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <input
                  type="text"
                  aria-label="Quan điểm A"
                  value={debateA}
                  onChange={(e) => setDebateA(e.target.value)}
                  placeholder="Quan điểm A"
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <input
                  type="text"
                  aria-label="Quan điểm B"
                  value={debateB}
                  onChange={(e) => setDebateB(e.target.value)}
                  placeholder="Quan điểm B"
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    aria-label="Kết luận thống nhất của nhóm"
                    value={debateRes}
                    onChange={(e) => setDebateRes(e.target.value)}
                    placeholder="Kết luận"
                    className="flex-1 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-600 px-3 py-2 font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
                  >
                    Lưu
                  </button>
                </div>
              </form>

              {(evaluationRationale.debates ?? []).length > 0 && (
                <div className="space-y-2">
                  {(evaluationRationale.debates ?? []).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold">{d.topic}</div>
                        <div className="text-[var(--vigil-text-muted)]">
                          <strong>A:</strong> {d.viewpointA} · <strong>B:</strong> {d.viewpointB}
                        </div>
                        <div className="text-emerald-700 dark:text-emerald-300">
                          <strong>Thống nhất:</strong> {d.resolution}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDebateEntry(d.id)}
                        aria-label={`Xóa ghi nhận tranh luận ${d.topic}`}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabPanel>
      )}
    </div>
  );
};
