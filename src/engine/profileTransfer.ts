/**
 * Schema-validated Profile Export & Import with Duplicate-ID Detection,
 * Preview Summary, Explicit Merge Rules, and Strict Exclusion of Webcam Face/Video Data
 * (Section 4 & Section 8).
 */
import type {
  BaselineProfile,
  EvaluationOption,
  EvaluationRationale,
  EvaluationScoreValue,
  EventLogEntry,
  HandoverRequest,
  IdeationClusterId,
  PaperPrototypeImage,
  RestLogEntry,
  SessionPurpose,
  TeamIdea,
  TeamMemberProfile,
  ThinkAloudSession,
  UserResearchData,
} from '../types/vigil';
import { isIdeaComplete } from './academicHelpers';

export const BUNDLE_SCHEMA_VERSION = 2;

export type ImportMergeStrategy = 'SKIP_DUPLICATES' | 'OVERWRITE_DUPLICATES' | 'CLONE_NEW_IDS';

export interface AcademicExportBundle {
  schemaVersion: number;
  project: string;
  exportedAt: string;
  privacyStatement: string;
  containsWebcamMedia: false;
  teamMembers: TeamMemberProfile[];
  userResearch: UserResearchData;
  teamIdeas: TeamIdea[];
  evaluationOptions: EvaluationOption[];
  evaluationRationale: EvaluationRationale;
  thinkAloudSessions: ThinkAloudSession[];
  paperImages: PaperPrototypeImage[];
  liveBaseline: BaselineProfile | null;
  restLogs: RestLogEntry[];
  handoverHistory: HandoverRequest[];
  eventLogs: EventLogEntry[];
}

export interface ImportValidationPreview {
  valid: boolean;
  errors: string[];
  warnings: string[];
  bundle: AcademicExportBundle | null;
  counts: {
    teamIdeas: number;
    completeAcademicIdeas: number;
    evaluationOptions: number;
    thinkAloudSessions: number;
    realSurveyFindings: number;
    paperImages: number;
    restLogs: number;
    handoverHistory: number;
    qaOrDemoItems: number;
  };
  duplicateIds: {
    teamIdeas: string[];
    evaluationOptions: string[];
    thinkAloudSessions: string[];
    restLogs: string[];
    handoverHistory: string[];
  };
}

const VALID_CLUSTERS = new Set<IdeationClusterId>([
  'early_detection',
  'alert_tuning',
  'fatigue_prevention',
  'rest_handover',
  'trust_safety_privacy',
]);

const FORBIDDEN_MEDIA_KEYS = [
  'webcamFrames',
  'faceImages',
  'videoData',
  'videoBlob',
  'faceSnapshot',
  'cameraFrames',
];

export function buildExportBundle(params: {
  includePaperImages?: boolean;
  teamMembers: TeamMemberProfile[];
  userResearch: UserResearchData;
  teamIdeas: TeamIdea[];
  evaluationOptions: EvaluationOption[];
  evaluationRationale: EvaluationRationale;
  thinkAloudSessions: ThinkAloudSession[];
  paperImages: PaperPrototypeImage[];
  liveBaseline: BaselineProfile | null;
  restLogs: RestLogEntry[];
  handoverHistory: HandoverRequest[];
  eventLogs: EventLogEntry[];
}): AcademicExportBundle {
  return {
    schemaVersion: BUNDLE_SCHEMA_VERSION,
    project: 'VIGIL – Trạm trực thông minh hỗ trợ chống ngủ gật (HUST ED3280 – Nhóm 07)',
    exportedAt: new Date().toISOString(),
    privacyStatement:
      'Hồ sơ xuất chỉ chứa dữ liệu phi hình ảnh học thuật (và tùy chọn ảnh chụp bản mẫu giấy do nhóm tải lên). Tuyệt đối không chứa ảnh khuôn mặt hay video từ webcam.',
    containsWebcamMedia: false,
    teamMembers: params.teamMembers,
    userResearch: params.userResearch,
    teamIdeas: params.teamIdeas,
    evaluationOptions: params.evaluationOptions,
    evaluationRationale: params.evaluationRationale,
    thinkAloudSessions: params.thinkAloudSessions,
    paperImages: params.includePaperImages === false ? [] : params.paperImages,
    liveBaseline:
      params.liveBaseline && params.liveBaseline.provenance === 'LIVE_PROTOTYPE'
        ? params.liveBaseline
        : null,
    restLogs: params.restLogs,
    handoverHistory: params.handoverHistory,
    eventLogs: params.eventLogs,
  };
}

function normalizePurpose(val: unknown): SessionPurpose {
  if (val === 'QA' || val === 'DEMO' || val === 'ACADEMIC') return val;
  return 'ACADEMIC';
}

function normalizeScore(val: unknown): EvaluationScoreValue {
  if (val === 1 || val === 2 || val === 3) return val;
  return null;
}

/**
 * Parses and validates an imported JSON profile against schema v2,
 * rejects webcam/face media fields, checks provenance/purpose, and reports duplicate IDs.
 */
export function validateAndPreviewImport(
  rawJson: string,
  existing: {
    teamIdeas: readonly TeamIdea[];
    evaluationOptions: readonly EvaluationOption[];
    thinkAloudSessions: readonly ThinkAloudSession[];
    restLogs: readonly RestLogEntry[];
    handoverHistory: readonly HandoverRequest[];
  },
): ImportValidationPreview {
  const emptyResult = (errors: string[]): ImportValidationPreview => ({
    valid: false,
    errors,
    warnings: [],
    bundle: null,
    counts: {
      teamIdeas: 0,
      completeAcademicIdeas: 0,
      evaluationOptions: 0,
      thinkAloudSessions: 0,
      realSurveyFindings: 0,
      paperImages: 0,
      restLogs: 0,
      handoverHistory: 0,
      qaOrDemoItems: 0,
    },
    duplicateIds: {
      teamIdeas: [],
      evaluationOptions: [],
      thinkAloudSessions: [],
      restLogs: [],
      handoverHistory: [],
    },
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return emptyResult(['Tệp JSON không hợp lệ — không thể phân tích cú pháp.']);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return emptyResult(['Cấu trúc tệp hồ sơ phải là một đối tượng JSON (object).']);
  }

  const obj = parsed as Record<string, unknown>;
  const errors: string[] = [];
  const warnings: string[] = [];

  // Security & Privacy check: reject bundles containing webcam face/video payloads
  for (const key of FORBIDDEN_MEDIA_KEYS) {
    if (key in obj && obj[key]) {
      errors.push(`Tệp chứa trường dữ liệu hình ảnh/video webcam bị cấm ("${key}") — đã từ chối nhập.`);
    }
  }
  if (obj.containsWebcamMedia === true) {
    errors.push('Hồ sơ gắn cờ chứa dữ liệu webcam — bị từ chối theo quy tắc bảo mật VIGIL.');
  }

  const schemaVer = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1;
  if (schemaVer > BUNDLE_SCHEMA_VERSION) {
    errors.push(
      `Phiên bản schema (${schemaVer}) mới hơn phiên bản ứng dụng hỗ trợ (v${BUNDLE_SCHEMA_VERSION}).`,
    );
  } else if (schemaVer === 1) {
    warnings.push('Tệp xuất từ phiên bản v1 cũ — hệ thống sẽ chuẩn hóa trường nguồn & mục đích trước khi hợp nhất.');
  }

  const rawIdeas = Array.isArray(obj.teamIdeas) ? obj.teamIdeas : [];
  const rawOptions = Array.isArray(obj.evaluationOptions) ? obj.evaluationOptions : [];
  const rawTa = Array.isArray(obj.thinkAloudSessions) ? obj.thinkAloudSessions : [];
  const rawRest = Array.isArray(obj.restLogs) ? obj.restLogs : [];
  const rawHandover = Array.isArray(obj.handoverHistory) ? obj.handoverHistory : [];
  const rawEvents = Array.isArray(obj.eventLogs) ? obj.eventLogs : [];
  const rawMembers = Array.isArray(obj.teamMembers) ? obj.teamMembers : [];
  const rawPaperImages = Array.isArray(obj.paperImages) ? obj.paperImages : [];

  if (
    rawIdeas.length === 0 &&
    rawOptions.length === 0 &&
    rawTa.length === 0 &&
    rawRest.length === 0 &&
    rawHandover.length === 0 &&
    !obj.evaluationRationale &&
    !obj.userResearch
  ) {
    errors.push('Không tìm thấy dữ liệu hồ sơ VIGIL hợp lệ nào trong tệp JSON.');
  }

  if (errors.length > 0) {
    return emptyResult(errors);
  }

  let qaOrDemoItems = 0;

  const teamIdeas: TeamIdea[] = rawIdeas
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .map((i, idx) => {
      const cluster = VALID_CLUSTERS.has(i.clusterId as IdeationClusterId)
        ? (i.clusterId as IdeationClusterId)
        : 'early_detection';
      const purpose = normalizePurpose(i.purpose);
      if (purpose !== 'ACADEMIC') qaOrDemoItems += 1;
      const title = typeof i.title === 'string' ? i.title.trim() : '';
      const creativeMechanism = typeof i.creativeMechanism === 'string' ? i.creativeMechanism.trim() : '';
      const psychologyMechanism =
        typeof i.psychologyMechanism === 'string' ? i.psychologyMechanism.trim() : '';
      return {
        id: typeof i.id === 'string' && i.id ? i.id : `imp_idea_${Date.now()}_${idx}`,
        memberId: typeof i.memberId === 'string' ? i.memberId : 'm1',
        memberName: typeof i.memberName === 'string' ? i.memberName : 'Thành viên 1',
        clusterId: cluster,
        title,
        creativeMechanism,
        psychologyMechanism,
        scamperTrizTag: typeof i.scamperTrizTag === 'string' ? i.scamperTrizTag : '',
        linkedDecisionNote: typeof i.linkedDecisionNote === 'string' ? i.linkedDecisionNote : '',
        productChangeNote: typeof i.productChangeNote === 'string' ? i.productChangeNote : '',
        isDraft: !isIdeaComplete({ title, creativeMechanism, psychologyMechanism }),
        createdAt: typeof i.createdAt === 'number' ? i.createdAt : Date.now(),
        provenance: 'USER_INPUT' as const,
        purpose,
        entryMethod: 'IMPORTED' as const,
      };
    })
    .filter((i) => i.title.length > 0);

  const evaluationOptions: EvaluationOption[] = rawOptions
    .filter((o): o is Record<string, unknown> => Boolean(o && typeof o === 'object'))
    .map((o, idx) => {
      const s = (o.scores && typeof o.scores === 'object' ? o.scores : {}) as Record<string, unknown>;
      const purpose = normalizePurpose(o.purpose);
      if (purpose !== 'ACADEMIC') qaOrDemoItems += 1;
      return {
        id: typeof o.id === 'string' && o.id ? o.id : `imp_opt_${Date.now()}_${idx}`,
        name: typeof o.name === 'string' ? o.name.trim() : '',
        description: typeof o.description === 'string' ? o.description.trim() : '',
        scores: {
          psychologyFit: normalizeScore(s.psychologyFit),
          usability: normalizeScore(s.usability),
          lowFalseAlarm: normalizeScore(s.lowFalseAlarm),
          feasibility: normalizeScore(s.feasibility),
        },
        provenance: 'USER_INPUT' as const,
        purpose,
        entryMethod: 'IMPORTED' as const,
      };
    })
    .filter((o) => o.name.length > 0);

  const thinkAloudSessions: ThinkAloudSession[] = rawTa
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => {
      const purpose = normalizePurpose(t.purpose);
      if (purpose !== 'ACADEMIC') qaOrDemoItems += 1;
      const version: 'V1' | 'V2' | 'PAPER' =
        t.prototypeVersion === 'V1' || t.prototypeVersion === 'V2' || t.prototypeVersion === 'PAPER'
          ? t.prototypeVersion
          : 'V2';
      const rt =
        typeof t.responseTimeSec === 'number' && Number.isFinite(t.responseTimeSec) && t.responseTimeSec >= 0
          ? t.responseTimeSec
          : null;
      return {
        id: typeof t.id === 'string' && t.id ? t.id : `imp_ta_${Date.now()}_${idx}`,
        createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
        participantCode: typeof t.participantCode === 'string' ? t.participantCode.trim() : '',
        prototypeVersion: version,
        taskName: typeof t.taskName === 'string' ? t.taskName.trim() : '',
        responseTimeSec: rt,
        alertUnderstanding: typeof t.alertUnderstanding === 'string' ? t.alertUnderstanding : '',
        chosenAction: typeof t.chosenAction === 'string' ? t.chosenAction : '',
        confusionPoints: typeof t.confusionPoints === 'string' ? t.confusionPoints : '',
        participantFeedback: typeof t.participantFeedback === 'string' ? t.participantFeedback : '',
        proposedChanges: typeof t.proposedChanges === 'string' ? t.proposedChanges : '',
        furtherVerificationNeeded:
          typeof t.furtherVerificationNeeded === 'string' ? t.furtherVerificationNeeded : '',
        linkedIdeaOrDecision:
          typeof t.linkedIdeaOrDecision === 'string' ? t.linkedIdeaOrDecision : '',
        provenance: 'USER_INPUT' as const,
        purpose,
        entryMethod: 'IMPORTED' as const,
      };
    })
    .filter((t) => t.participantCode.length > 0 && t.taskName.length > 0);

  const restLogs = rawRest.filter(
    (r): r is RestLogEntry =>
      Boolean(r && typeof r === 'object' && typeof (r as RestLogEntry).id === 'string'),
  );
  const handoverHistory = rawHandover.filter(
    (h): h is HandoverRequest =>
      Boolean(h && typeof h === 'object' && typeof (h as HandoverRequest).id === 'string'),
  );
  const eventLogs = rawEvents.filter(
    (e): e is EventLogEntry =>
      Boolean(e && typeof e === 'object' && typeof (e as EventLogEntry).id === 'string'),
  );

  const paperImages = rawPaperImages.filter(
    (p): p is PaperPrototypeImage =>
      Boolean(
        p &&
          typeof p === 'object' &&
          ((p as PaperPrototypeImage).slot === 'BEFORE' ||
            (p as PaperPrototypeImage).slot === 'AFTER') &&
          typeof (p as PaperPrototypeImage).dataUrl === 'string' &&
          (p as PaperPrototypeImage).dataUrl.startsWith('data:image/'),
      ),
  );

  const existingIdeaIds = new Set(existing.teamIdeas.map((i) => i.id));
  const existingOptIds = new Set(existing.evaluationOptions.map((o) => o.id));
  const existingTaIds = new Set(existing.thinkAloudSessions.map((t) => t.id));
  const existingRestIds = new Set(existing.restLogs.map((r) => r.id));
  const existingHoIds = new Set(existing.handoverHistory.map((h) => h.id));

  const duplicateIds = {
    teamIdeas: teamIdeas.filter((i) => existingIdeaIds.has(i.id)).map((i) => i.id),
    evaluationOptions: evaluationOptions.filter((o) => existingOptIds.has(o.id)).map((o) => o.id),
    thinkAloudSessions: thinkAloudSessions.filter((t) => existingTaIds.has(t.id)).map((t) => t.id),
    restLogs: restLogs.filter((r) => existingRestIds.has(r.id)).map((r) => r.id),
    handoverHistory: handoverHistory.filter((h) => existingHoIds.has(h.id)).map((h) => h.id),
  };

  const totalDupes =
    duplicateIds.teamIdeas.length +
    duplicateIds.evaluationOptions.length +
    duplicateIds.thinkAloudSessions.length +
    duplicateIds.restLogs.length +
    duplicateIds.handoverHistory.length;

  if (totalDupes > 0) {
    warnings.push(
      `Phát hiện ${totalDupes} bản ghi trùng ID với dữ liệu cục bộ hiện có. Vui lòng chọn quy tắc hợp nhất bên dưới trước khi áp dụng.`,
    );
  }
  if (qaOrDemoItems > 0) {
    warnings.push(
      `Hồ sơ nhập chứa ${qaOrDemoItems} bản ghi gắn nhãn QA/DEMO — hệ thống vẫn giữ nhãn nhưng KHÔNG tính vào chỉ tiêu minh chứng học thuật.`,
    );
  }

  const rawResearch =
    obj.userResearch && typeof obj.userResearch === 'object'
      ? (obj.userResearch as Partial<UserResearchData>)
      : null;

  const userResearch: UserResearchData = {
    personaHypothesis: typeof rawResearch?.personaHypothesis === 'string' ? rawResearch.personaHypothesis : '',
    edgeCases: Array.isArray(rawResearch?.edgeCases)
      ? rawResearch.edgeCases.filter((e): e is string => typeof e === 'string')
      : [],
    problemReframingBefore:
      typeof rawResearch?.problemReframingBefore === 'string' ? rawResearch.problemReframingBefore : '',
    problemReframingAfter:
      typeof rawResearch?.problemReframingAfter === 'string' ? rawResearch.problemReframingAfter : '',
    realSurveyFindings: Array.isArray(rawResearch?.realSurveyFindings)
      ? rawResearch.realSurveyFindings
      : [],
  };

  const bundle: AcademicExportBundle = {
    schemaVersion: schemaVer,
    project: typeof obj.project === 'string' ? obj.project : 'VIGIL Profile',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    privacyStatement:
      typeof obj.privacyStatement === 'string' ? obj.privacyStatement : 'Hồ sơ phi hình ảnh webcam',
    containsWebcamMedia: false,
    teamMembers: rawMembers as TeamMemberProfile[],
    userResearch,
    teamIdeas,
    evaluationOptions,
    evaluationRationale:
      obj.evaluationRationale && typeof obj.evaluationRationale === 'object'
        ? (obj.evaluationRationale as EvaluationRationale)
        : {
            selectedOptionName: '',
            selectionReason: '',
            closestRejectedOptionName: '',
            rejectionReason: '',
            dissentingOpinions: '',
            productChangesApplied: '',
            debates: [],
          },
    thinkAloudSessions,
    paperImages,
    liveBaseline: null, // Never silently overwrite active device's live camera baseline on import
    restLogs,
    handoverHistory,
    eventLogs,
  };

  return {
    valid: true,
    errors: [],
    warnings,
    bundle,
    counts: {
      teamIdeas: teamIdeas.length,
      completeAcademicIdeas: teamIdeas.filter((i) => i.purpose === 'ACADEMIC' && isIdeaComplete(i))
        .length,
      evaluationOptions: evaluationOptions.length,
      thinkAloudSessions: thinkAloudSessions.length,
      realSurveyFindings: userResearch.realSurveyFindings.length,
      paperImages: paperImages.length,
      restLogs: restLogs.length,
      handoverHistory: handoverHistory.length,
      qaOrDemoItems,
    },
    duplicateIds,
  };
}

export function mergeById<T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[],
  strategy: ImportMergeStrategy,
): T[] {
  const existingMap = new Map(existing.map((item) => [item.id, item]));
  const result = [...existing];

  incoming.forEach((item, idx) => {
    if (!existingMap.has(item.id)) {
      result.push(item);
      existingMap.set(item.id, item);
      return;
    }

    if (strategy === 'SKIP_DUPLICATES') {
      return;
    }

    if (strategy === 'OVERWRITE_DUPLICATES') {
      const pos = result.findIndex((r) => r.id === item.id);
      if (pos >= 0) result[pos] = item;
      return;
    }

    // CLONE_NEW_IDS
    const cloned = { ...item, id: `${item.id}_imp_${Date.now()}_${idx}` };
    result.push(cloned);
  });

  return result;
}
