import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Edit3,
  FileWarning,
  GitCompare,
  Layers,
  Lightbulb,
  MessageSquare,
  Plus,
  Save,
  Scale,
  Sparkles,
  Target,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { IDEATION_CLUSTERS, useVigil } from '../store/VigilContext';
import type { IdeationClusterId, SessionPurpose, TeamIdea } from '../types/vigil';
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
    name: 'Substitute (Thay thế)',
    oldWay: 'Dùng kích thích rung mạnh đột ngột trên vòng tay để đánh thức khi người trực đã buồn ngủ nặng (phản hồi #1 & #3 trong đề).',
    vigilWay:
      'Thay kích thích đánh thức gây giật mình bằng theo dõi thụ động không tiếp xúc (camera cục bộ) kết hợp cảnh báo dịu phân cấp và gợi ý nghỉ sớm.',
  },
  {
    code: 'C',
    name: 'Combine (Kết hợp)',
    oldWay: 'Cơ chế đánh thức đơn lẻ tách rời khỏi lịch nghỉ và quy trình thay ca của phòng điều khiển.',
    vigilWay:
      'Kết hợp hội tụ đa chỉ báo hành vi mắt–miệng–đầu + đồng hồ lịch nghỉ phục hồi + quy trình bàn giao 4 hạng mục trong cùng một trạm trực.',
  },
  {
    code: 'A',
    name: 'Adapt (Thích nghi)',
    oldWay: 'Cơ chế phản ứng giống nhau cho mọi người và mọi thời điểm ca trực, dễ báo nhầm khi làm việc bình thường (phản hồi #2).',
    vigilWay:
      'Hiệu chỉnh đường cơ sở cá nhân khi tỉnh táo (tách riêng DEMO/LIVE) và tùy chỉnh chu kỳ trực – nghỉ linh hoạt theo đặc thù ca đêm.',
  },
  {
    code: 'M',
    name: 'Modify (Chỉnh sửa / Tối ưu)',
    oldWay: 'Tín hiệu rung/đèn đơn kênh không giải thích lý do, gây khó chịu và khiến người trực muốn tắt bỏ (phản hồi #1 & #2).',
    vigilWay:
      'Mã hóa đa kênh dư thừa (màu + biểu tượng + chữ + lý do cụ thể + nút hành động) kèm làm mượt EMA và xác nhận theo thời gian để giảm báo nhầm.',
  },
  {
    code: 'P',
    name: 'Put to another use (Chuyển mục đích)',
    oldWay: 'Vòng rung chỉ nhằm đánh thức tức thời để cố ngồi trực tiếp (phản hồi #3).',
    vigilWay:
      'Chuyển thành công cụ hỗ trợ nhận thức tình huống, điều phối bàn giao đồng nghiệp và ghi nhận dữ liệu tự báo mệt mỏi phục vụ sắp xếp ca.',
  },
  {
    code: 'E',
    name: 'Eliminate (Loại bỏ)',
    oldWay: 'Phản xạ giật mình do rung mạnh đột ngột, sự phiền toái từ cảnh báo lặp vô cớ và nguy cơ người trực tắt bỏ công cụ (phản hồi #1 & #2).',
    vigilWay:
      'Loại bỏ rung giật/nhấp nháy gây hoảng loạn, loại bỏ kết luận từ 1 chỉ báo đơn lẻ và cam kết không lưu hay gửi ảnh khuôn mặt lên mạng.',
  },
  {
    code: 'R',
    name: 'Reverse (Đảo ngược tư duy)',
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
      {/* Persistent Autosave / Storage Error Status Bar (Section 4) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-[var(--vigil-text-muted)]">
          <Save className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
          <span>
            {storageStatus.lastSavedAt
              ? `Đã tự lưu cục bộ lúc ${new Date(storageStatus.lastSavedAt).toLocaleTimeString('vi-VN', { hour12: false })}`
              : 'Tự động lưu vào bộ nhớ cục bộ (LocalStorage) sau mỗi thao tác.'}
          </span>
        </div>
        {storageStatus.lastError && (
          <span role="alert" className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {storageStatus.lastError}
          </span>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Các mục tư duy sáng tạo ED3280">
        {(
          [
            { id: 'PROBLEM', label: 'Bài toán & Persona', icon: UserCheck },
            { id: 'SCAMPER', label: 'SCAMPER (7 thành phần)', icon: Sparkles },
            { id: 'TRIZ', label: 'TRIZ & Chuỗi liên kết', icon: Target },
            {
              id: 'KANBAN',
              label: `Ý tưởng nhóm (${completeAcademicIdeas.length} hoàn chỉnh${draftAcademicIdeas.length ? ` · ${draftAcademicIdeas.length} nháp` : ''})`,
              icon: Layers,
            },
            {
              id: 'MATRIX',
              label: `Ma trận đánh giá 1–3 (${academicOptions.length})`,
              icon: Scale,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-[var(--vigil-border)] bg-[var(--vigil-surface)] text-[var(--vigil-text-muted)] hover:text-[var(--vigil-text)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: PROBLEM REFRAMING, PERSONA HYPOTHESIS VS REAL SURVEY & EDGE CASES (Section 5) */}
      {activeTab === 'PROBLEM' && (
        <div className="space-y-5">
          {/* Problem Reframing */}
          <div className="vigil-card p-5 space-y-4">
            <h2 className="text-base font-bold">
              Phát biểu lại vấn đề (Problem Reframing – Bám sát đề ED3280)
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <label className="rounded-xl border border-red-500/30 bg-red-500/6 p-4 space-y-2 block">
                <span className="font-bold uppercase text-red-700 dark:text-red-300">
                  Cách đặt vấn đề ban đầu (Ý tưởng vòng rung cũ)
                </span>
                <textarea
                  rows={3}
                  value={userResearch.problemReframingBefore}
                  onChange={(e) => updateUserResearch({ problemReframingBefore: e.target.value })}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface)] p-2.5 text-xs"
                />
              </label>
              <label className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4 space-y-2 block">
                <span className="font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Phát biểu lại vấn đề theo Tâm lý học ứng dụng (VIGIL)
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
                <h3 className="text-sm font-bold">Persona giả định (Giả thuyết thiết kế ban đầu)</h3>
                <span className="rounded border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 text-[0.75rem] font-bold text-amber-800 dark:text-amber-300">
                  GIẢ THUYẾT · CHƯA PHẢI KHẢO SÁT THẬT
                </span>
              </div>
              <textarea
                rows={5}
                aria-label="Mô tả Persona giả định ban đầu"
                value={userResearch.personaHypothesis}
                onChange={(e) => updateUserResearch({ personaHypothesis: e.target.value })}
                className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-3 text-xs leading-relaxed"
              />
              <p className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                Nhóm phải phân tách rạch ròi giả thuyết thiết kế trên với kết quả phỏng vấn/khảo sát
                thật ở bảng bên dưới.
              </p>
            </div>

            <div className="vigil-card p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">Các trường hợp biên (Edge Cases) đã xác định</h3>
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
                  Dữ liệu khảo sát / phỏng vấn người dùng THẬT do nhóm tự nhập (
                  {userResearch.realSurveyFindings.filter((f) => f.purpose === 'ACADEMIC').length})
                </h3>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Khởi đầu trống hoàn toàn để đảm bảo trung thực học thuật — nhóm tự nhập ghi nhận
                  từ người tham gia khảo sát thực tế.
                </p>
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
                placeholder="Mã người khảo sát (VD: U01)..."
                className="md:col-span-2 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
              />
              <input
                type="text"
                aria-label="Bối cảnh công việc ca đêm"
                value={surveyShift}
                onChange={(e) => setSurveyShift(e.target.value)}
                placeholder="Bối cảnh trực (VD: Trực mạng ca 22h–6h)..."
                className="md:col-span-3 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
              />
              <input
                type="text"
                required
                aria-label="Phát hiện thực tế từ khảo sát"
                value={surveyFinding}
                onChange={(e) => setSurveyFinding(e.target.value)}
                placeholder="Ghi nhận nguyên văn / nhu cầu thật từ phỏng vấn..."
                className="md:col-span-4 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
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
                Chưa có bản ghi khảo sát thật nào. Hiện tại chỉ có Persona giả định ở phía trên.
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
                            QA (Không tính minh chứng)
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
        </div>
      )}

      {/* TAB 1: SCAMPER (Strictly grounded in ED3280 prompt facts!) */}
      {activeTab === 'SCAMPER' && (
        <div className="space-y-5">
          {/* Paradigm Shift Highlight + 3 Prompt Feedbacks */}
          <div className="vigil-card p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
              <span className="rounded-md bg-red-500/15 px-2.5 py-1 text-red-700 dark:text-red-300">
                Ý tưởng ban đầu (Đề ED3280): Vòng tay rung đánh thức khi ngủ gật
              </span>
              <ArrowRight className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                Giải pháp VIGIL: Phát hiện sớm → Phòng ngừa → Bàn giao &amp; Nghỉ ngơi an toàn
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3 text-xs">
              <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-2.5">
                <strong>Phản hồi đề bài #1:</strong> Rung mạnh đột ngột gây giật mình, khó chịu và
                làm gián đoạn sự chú ý khi đang thao tác.
              </div>
              <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-2.5">
                <strong>Phản hồi đề bài #2:</strong> Báo nhầm nhiều gây phiền toái, làm giảm tin cậy
                và khiến người trực muốn tắt hoặc tháo thiết bị.
              </div>
              <div className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] p-2.5">
                <strong>Phản hồi đề bài #3:</strong> Chỉ đánh thức muộn sau khi đã buồn ngủ sâu mà
                không hỗ trợ bàn giao và nghỉ phục hồi an toàn.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {SCAMPER_ITEMS.map((item) => {
              const isReverse = item.code === 'R';
              return (
                <div
                  key={item.code}
                  className={`vigil-card p-4 flex flex-col justify-between gap-3 ${
                    isReverse
                      ? 'md:col-span-2 xl:col-span-3 border-cyan-500/45'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-extrabold border ${
                          isReverse
                            ? 'bg-[#BD1933] text-white border-[#BD1933]'
                            : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/35'
                        }`}
                      >
                        {item.code}
                      </div>
                      <h3 className="text-sm font-bold">{item.name}</h3>
                    </div>
                    {isReverse && (
                      <span className="rounded bg-[#BD1933]/15 px-2.5 py-0.5 text-xs font-bold text-[#BD1933] dark:bg-[#BD1933]/30 dark:text-rose-200">
                        Chuyển đổi tư duy cốt lõi: Đánh thức → Phòng ngừa &amp; Nghỉ đúng lúc
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-xs ${
                      isReverse ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'space-y-2'
                    }`}
                  >
                    <div className="rounded-lg border border-red-500/25 bg-red-500/6 p-2.5">
                      <div className="text-[0.75rem] font-bold uppercase text-red-600 dark:text-red-300">
                        Vòng rung ban đầu &amp; phản hồi đề bài
                      </div>
                      <p className="mt-0.5 text-[var(--vigil-text-muted)]">{item.oldWay}</p>
                    </div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-2.5">
                      <div className="text-[0.75rem] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        Chuyển hóa trong VIGIL
                      </div>
                      <p className="mt-0.5 text-[var(--vigil-text)]">{item.vigilWay}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Direct comparison table (zero fabricated claims!) */}
          <div className="vigil-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <GitCompare className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h3 className="text-sm font-bold">
                So sánh tổng thể: Vòng tay rung ban đầu (theo đề bài) vs. Trạm trực thông minh VIGIL
              </h3>
            </div>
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
          </div>
        </div>
      )}

      {/* TAB 2: TRIZ & END-TO-END TRACEABILITY CHAIN */}
      {activeTab === 'TRIZ' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="vigil-card p-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                MÂU THUẪN KỸ THUẬT (TRIZ)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/8 p-3">
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    Thông số muốn cải thiện (+)
                  </div>
                  <p className="mt-1">
                    Tăng độ nhạy phát hiện sớm dấu hiệu mệt mỏi, tránh bỏ sót nguy cơ ngủ gật.
                  </p>
                </div>
                <div className="rounded-lg border border-red-500/35 bg-red-500/8 p-3">
                  <div className="font-bold text-red-700 dark:text-red-300">
                    Thông số bị xấu đi (−)
                  </div>
                  <p className="mt-1">
                    Nguy cơ tăng mạnh cảnh báo nhầm (false alarms) dẫn tới mệt mỏi cảnh báo.
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-cyan-700 dark:text-cyan-300">
                  Hướng giải quyết áp dụng trong VIGIL
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[var(--vigil-text)]">
                  <li>Kết hợp đa chỉ báo (EAR + MAR + PERCLOS + tư thế đầu), cấm kết luận từ 1 tín hiệu.</li>
                  <li>Hiệu chỉnh đường cơ sở cá nhân (tách riêng LIVE/DEMO) + làm mượt EMA + Dwell.</li>
                  <li>Phân biệt điều kiện cảnh báo YELLOW (chống lặp) với RED (ưu tiên tuyệt đối).</li>
                </ul>
              </div>
            </div>

            <div className="vigil-card p-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                MÂU THUẪN VẬT LÝ (TRIZ)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-cyan-500/35 bg-cyan-500/8 p-3">
                  <div className="font-bold text-cyan-700 dark:text-cyan-300">Yêu cầu A</div>
                  <p className="mt-1">
                    Tín hiệu cảnh báo phải <strong>đủ rõ ràng</strong> để người đang mệt nhận ra ngay.
                  </p>
                </div>
                <div className="rounded-lg border border-indigo-500/35 bg-indigo-500/8 p-3">
                  <div className="font-bold text-indigo-700 dark:text-indigo-300">Yêu cầu B</div>
                  <p className="mt-1">
                    Tín hiệu phải <strong>đủ dịu nhẹ</strong> để không gây giật mình hay làm nhiễu
                    phòng điều khiển.
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Nguyên tắc tách theo thời gian và theo điều kiện
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[var(--vigil-text)]">
                  <li>
                    <strong>Tách theo điều kiện:</strong> YELLOW nhắc dịu + giải thích; RED nổi bật
                    ổn định không nhấp nháy + nút bàn giao ngay.
                  </li>
                  <li>
                    <strong>Tách theo thời gian:</strong> Nhắc lịch nghỉ từ sớm trước khi suy giảm
                    nặng nên không cần kích thích mạnh đột ngột.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="vigil-card p-6 border-2 border-[#BD1933]/50">
            <div className="text-xs font-extrabold uppercase tracking-widest text-[#BD1933] dark:text-rose-300">
              Kết quả lý tưởng cuối cùng (IFR – Ideal Final Result)
            </div>
            <blockquote className="mt-2 text-lg font-bold leading-relaxed">
              &ldquo;Người dùng được nghỉ trước khi sự suy giảm tỉnh táo gây ra sai sót, không cần
              kích thích mạnh để tiếp tục làm việc.&rdquo;
            </blockquote>
          </div>

          {/* Traceability Chain (Section 5) */}
          <div className="vigil-card p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold">
              Chuỗi liên kết sáng tạo ED3280 (Tạo hình → Ý tưởng → SCAMPER/TRIZ → Quyết định → Thay đổi → Thử thật)
            </h3>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-6">
              {[
                {
                  step: '1. Kỹ thuật tạo hình',
                  val: `${completeAcademicIdeas.length} ý đã ghi rõ kỹ thuật tưởng tượng`,
                },
                {
                  step: '2. Ý tưởng nhóm',
                  val: `${membersMeetingTarget}/8 thành viên đạt ≥ 5 ý hoàn chỉnh`,
                },
                {
                  step: '3. SCAMPER / TRIZ',
                  val: '7 thành phần SCAMPER + 2 mâu thuẫn TRIZ + IFR',
                },
                {
                  step: '4. Quyết định chọn',
                  val: evaluationRationale.selectedOptionName || 'Chưa chốt trong Ma trận',
                },
                {
                  step: '5. Thay đổi sản phẩm',
                  val:
                    evaluationRationale.productChangesApplied ||
                    'V1 (chỉ màu) → V2 (đa kênh + GRAY + bàn giao 4/4)',
                },
                {
                  step: '6. Kết quả thử thật',
                  val: `${thinkAloudSessions.filter((s) => s.purpose === 'ACADEMIC').length} biên bản Think Aloud học thuật`,
                },
              ].map((node) => (
                <div key={node.step} className="vigil-card-elevated p-3 space-y-1">
                  <div className="font-bold text-cyan-700 dark:text-cyan-300">{node.step}</div>
                  <div className="text-[var(--vigil-text-muted)] leading-snug">{node.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TEAM IDEATION KANBAN / AFFINITY MAP (Draft vs Complete, Edit, Move Cluster, Roles & Votes) */}
      {activeTab === 'KANBAN' && (
        <div className="space-y-5">
          {/* Live Real Stats Header */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="vigil-card p-3.5">
              <div className="text-xs text-[var(--vigil-text-muted)]">Ý tưởng học thuật hoàn chỉnh</div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                {completeAcademicIdeas.length}
                <span className="ml-1 text-xs font-normal text-[var(--vigil-text-muted)]">/ 40 mục tiêu</span>
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Nháp (chưa tính): {draftAcademicIdeas.length}
                {qaIdeasCount > 0 ? ` · QA (loại): ${qaIdeasCount}` : ''}
              </div>
            </div>
            <div className="vigil-card p-3.5">
              <div className="text-xs text-[var(--vigil-text-muted)]">Cụm Affinity Map (cấu trúc app)</div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold">
                {activeClusterCount} / {IDEATION_CLUSTERS.length}
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                5 cụm gợi ý của app (khác chỉ tiêu cá nhân đề gốc)
              </div>
            </div>
            <div className="vigil-card p-3.5">
              <div className="text-xs text-[var(--vigil-text-muted)]">Thành viên đạt ≥ 5 ý hoàn chỉnh</div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {membersMeetingTarget} / 8
              </div>
              <div className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Chỉ tính ý đủ tên + tạo hình + cơ chế tâm lý
              </div>
            </div>
            <div className="vigil-card p-3.5 flex flex-col justify-between">
              <div className="text-xs text-[var(--vigil-text-muted)]">Trung thực dữ liệu</div>
              <div className="mt-1">
                <ProvenanceBadge provenance="USER_INPUT" compact />
              </div>
              <p className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                Loại bản ghi QA/DEMO &amp; nháp khỏi chỉ tiêu
              </p>
            </div>
          </div>

          {/* 8 Members Tracker with Roles, Individual Votes & Contribution Notes */}
          <div className="vigil-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Users className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                Đóng góp cá nhân, vai trò &amp; phiếu biểu quyết 8 thành viên Nhóm 07 (≥ 5 ý hoàn chỉnh/người)
              </div>
              <button
                type="button"
                onClick={() => setEditingMembers((v) => !v)}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                {editingMembers ? 'Xong chỉnh sửa hồ sơ thành viên' : 'Sửa tên, vai trò & phiếu cá nhân'}
              </button>
            </div>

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
                        placeholder="Họ tên thành viên..."
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Vai trò của ${m.name}`}
                        value={m.role}
                        onChange={(e) => updateTeamMember(m.id, { role: e.target.value })}
                        placeholder="Vai trò (VD: Nhóm trưởng / Think Aloud)..."
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Phiếu biểu quyết cá nhân của ${m.name}`}
                        value={m.individualVote}
                        onChange={(e) => updateTeamMember(m.id, { individualVote: e.target.value })}
                        placeholder="Phiếu chọn phương án..."
                        className="w-full rounded border border-[var(--vigil-border)] bg-[var(--vigil-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        aria-label={`Ghi chú đóng góp của ${m.name}`}
                        value={m.contributionNote}
                        onChange={(e) => updateTeamMember(m.id, { contributionNote: e.target.value })}
                        placeholder="Đóng góp cụ thể..."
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
                      Hoàn chỉnh{m.draftCount > 0 ? ` (+${m.draftCount} nháp)` : ''}:
                    </span>
                    <span className={m.completeCount >= 5 ? 'font-bold text-emerald-500' : 'font-bold'}>
                      {m.completeCount} / 5
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add New Idea Form (Draft allowed, complete requires creative + psych mechanisms) */}
          <form onSubmit={handleAddIdea} className="vigil-card p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Nhập ý tưởng mới của thành viên (Cho phép lưu nháp; chỉ tính hoàn chỉnh khi đủ 3 trường)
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
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold">Cụm Affinity Map (5 cụm gợi ý)</span>
                <select
                  value={selectedCluster}
                  onChange={(e) => setSelectedCluster(e.target.value as IdeationClusterId)}
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                >
                  {IDEATION_CLUSTERS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.number}. {c.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 lg:col-span-2">
                <span className="font-semibold">Nội dung ý tưởng *</span>
                <input
                  type="text"
                  required
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder="VD: Cảnh báo nhẹ kèm thanh giải thích nguyên nhân thay vì nhấp nháy..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Cách tạo hình ảnh mới (Bắt buộc để hoàn chỉnh)</span>
                <input
                  type="text"
                  value={creativeMech}
                  onChange={(e) => setCreativeMech(e.target.value)}
                  placeholder="VD: Chắp ghép / Đảo ngược chức năng..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Cơ chế tâm lý (Bắt buộc để hoàn chỉnh)</span>
                <input
                  type="text"
                  value={psychMech}
                  onChange={(e) => setPsychMech(e.target.value)}
                  placeholder="VD: Giảm Alarm Fatigue, giữ hoạt hóa tối ưu..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Nhãn SCAMPER / TRIZ (tùy chọn)</span>
                <input
                  type="text"
                  value={scamperTag}
                  onChange={(e) => setScamperTag(e.target.value)}
                  placeholder="VD: SCAMPER-R, TRIZ Vật lý..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Liên kết quyết định / thay đổi (tùy chọn)</span>
                <input
                  type="text"
                  value={linkedDecision}
                  onChange={(e) => setLinkedDecision(e.target.value)}
                  placeholder="VD: Đưa vào Prototype V2..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500 dark:bg-cyan-500 dark:text-slate-950"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {creativeMech.trim() && psychMech.trim()
                  ? 'Thêm ý tưởng hoàn chỉnh vào cụm'
                  : 'Lưu dưới dạng Bản nháp (chưa tính chỉ tiêu)'}
              </button>
              {(!creativeMech.trim() || !psychMech.trim()) && (
                <span className="text-xs text-amber-700 dark:text-amber-300">
                  Thiếu &ldquo;Cách tạo hình&rdquo; hoặc &ldquo;Cơ chế tâm lý&rdquo; → sẽ lưu là Bản
                  nháp và không tính vào tiến độ 40 ý.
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
                        {completeInCluster} hoàn chỉnh
                      </span>
                    </div>
                    <h4 className="mt-0.5 text-sm font-bold">{cluster.title}</h4>
                    <p className="mt-1 text-[0.75rem] text-[var(--vigil-text-muted)]">
                      {cluster.description}
                    </p>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {items.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[var(--vigil-border)] p-3 text-center text-[0.75rem] text-[var(--vigil-text-muted)]">
                        Chưa có ý tưởng nào trong cụm này.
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
                                ? 'border-amber-500/40 bg-amber-500/6'
                                : !complete
                                  ? 'border-dashed border-amber-500/50 bg-[var(--vigil-surface-elevated)]'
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
                                      Chuyển sang Cụm {c.number}: {c.title}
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
                                      QA (không tính minh chứng)
                                    </span>
                                  )}
                                </div>

                                <div className="text-[0.75rem] text-[var(--vigil-text-muted)]">
                                  <strong>Tác giả:</strong> {idea.memberName}
                                </div>
                                <div className="text-[0.75rem] text-cyan-700 dark:text-cyan-300">
                                  <strong>Tạo hình:</strong>{' '}
                                  {idea.creativeMechanism || (
                                    <span className="italic text-amber-600 dark:text-amber-300">
                                      Chưa điền
                                    </span>
                                  )}
                                </div>
                                <div className="text-[0.75rem] text-emerald-700 dark:text-emerald-300">
                                  <strong>Cơ chế tâm lý:</strong>{' '}
                                  {idea.psychologyMechanism || (
                                    <span className="italic text-amber-600 dark:text-amber-300">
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
        </div>
      )}

      {/* TAB 4: EVALUATION MATRIX (NULL default scores, compute total ONLY when 4/4 scored!) */}
      {activeTab === 'MATRIX' && (
        <div className="space-y-5">
          <div className="vigil-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">
                  Ma trận đánh giá &amp; lựa chọn phương án (Thang điểm 1–3 · Mặc định chưa chấm)
                </h3>
                <p className="text-sm text-[var(--vigil-text-muted)]">
                  Phương án mới khởi tạo điểm <strong>trống (null)</strong> — KHÔNG tự điền 2/3 hay
                  tổng 8/12. Chỉ tính tổng (/12) sau khi chủ động chấm đủ cả 4 tiêu chí.
                  {qaOptionsCount > 0 ? ` (${qaOptionsCount} phương án QA không tính minh chứng)` : ''}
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
                placeholder="Tên phương án (VD: Phương án A – Trạm trực VIGIL đa chỉ báo + bàn giao)"
                className="md:col-span-4 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
              />
              <input
                type="text"
                aria-label="Mô tả tóm tắt phương án"
                value={optDesc}
                onChange={(e) => setOptDesc(e.target.value)}
                placeholder="Mô tả tóm tắt phương án..."
                className="md:col-span-4 rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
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
                Chưa có phương án nào trong ma trận đánh giá. Hãy thêm các phương án nhóm thảo luận
                để chủ động chấm điểm thang 1–3.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--vigil-border)] text-[var(--vigil-text-muted)]">
                      <th className="py-2 pr-3 font-semibold">Phương án</th>
                      <th className="py-2 px-2 font-semibold text-center">Đúng cơ chế tâm lý (1–3)</th>
                      <th className="py-2 px-2 font-semibold text-center">Dễ sử dụng (1–3)</th>
                      <th className="py-2 px-2 font-semibold text-center">Ít báo nhầm/phiền (1–3)</th>
                      <th className="py-2 px-2 font-semibold text-center">Tính khả thi (1–3)</th>
                      <th className="py-2 px-2 font-semibold text-center">Tổng (/12)</th>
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
                                      className={`h-7 w-7 rounded font-mono-tabular font-bold border ${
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
              Biên bản lựa chọn phương án, thay đổi sản phẩm &amp; tranh luận nhóm
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Phương án được lựa chọn</span>
                <input
                  type="text"
                  value={evaluationRationale.selectedOptionName}
                  onChange={(e) =>
                    updateEvaluationRationale({ selectedOptionName: e.target.value })
                  }
                  placeholder="Nhập tên phương án nhóm thống nhất chọn..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Phương án gần nhất bị loại</span>
                <input
                  type="text"
                  value={evaluationRationale.closestRejectedOptionName}
                  onChange={(e) =>
                    updateEvaluationRationale({ closestRejectedOptionName: e.target.value })
                  }
                  placeholder="Nhập tên phương án đối trọng gần nhất..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Lý do lựa chọn phương án chính</span>
                <textarea
                  rows={3}
                  value={evaluationRationale.selectionReason}
                  onChange={(e) => updateEvaluationRationale({ selectionReason: e.target.value })}
                  placeholder="Nêu rõ căn cứ tâm lý học, tính an toàn và kết quả thảo luận nhóm..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Lý do loại phương án gần nhất</span>
                <textarea
                  rows={3}
                  value={evaluationRationale.rejectionReason}
                  onChange={(e) => updateEvaluationRationale({ rejectionReason: e.target.value })}
                  placeholder="Điểm yếu về báo nhầm, chi phí, hoặc tính an toàn của phương án bị loại..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Thay đổi sản phẩm cụ thể từ quyết định này</span>
                <textarea
                  rows={2}
                  value={evaluationRationale.productChangesApplied ?? ''}
                  onChange={(e) =>
                    updateEvaluationRationale({ productChangesApplied: e.target.value })
                  }
                  placeholder="VD: Bỏ rung giật, thêm trạng thái GRAY và quy trình bàn giao 4/4..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Tóm tắt ý kiến khác nhau / phản biện nội bộ</span>
                <textarea
                  rows={2}
                  value={evaluationRationale.dissentingOpinions}
                  onChange={(e) =>
                    updateEvaluationRationale({ dissentingOpinions: e.target.value })
                  }
                  placeholder="Ghi nhận trung thực ý kiến tranh luận và cách nhóm dung hòa..."
                  className="w-full rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-3 py-2"
                />
              </label>
            </div>

            {/* Structured Group Debate Log */}
            <div className="pt-3 border-t border-[var(--vigil-border)] space-y-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold">
                <MessageSquare className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                Nhật ký tranh luận thiết kế trong nhóm ({(evaluationRationale.debates ?? []).length})
              </div>
              <form onSubmit={handleAddDebate} className="grid grid-cols-1 gap-2 md:grid-cols-4">
                <input
                  type="text"
                  required
                  aria-label="Chủ đề tranh luận"
                  value={debateTopic}
                  onChange={(e) => setDebateTopic(e.target.value)}
                  placeholder="Chủ đề tranh luận (VD: Có nên bật âm mặc định?)..."
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <input
                  type="text"
                  aria-label="Quan điểm A"
                  value={debateA}
                  onChange={(e) => setDebateA(e.target.value)}
                  placeholder="Quan điểm A..."
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <input
                  type="text"
                  aria-label="Quan điểm B"
                  value={debateB}
                  onChange={(e) => setDebateB(e.target.value)}
                  placeholder="Quan điểm B..."
                  className="rounded-lg border border-[var(--vigil-border)] bg-[var(--vigil-surface-elevated)] px-2.5 py-2"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    aria-label="Kết luận thống nhất của nhóm"
                    value={debateRes}
                    onChange={(e) => setDebateRes(e.target.value)}
                    placeholder="Kết luận thống nhất..."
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
        </div>
      )}
    </div>
  );
};
