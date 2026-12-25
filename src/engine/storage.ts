import type {
  AppSettings,
  BaselineProfile,
  EvaluationOption,
  EvaluationRationale,
  EvaluationScoreValue,
  EventLogEntry,
  HandoverRequest,
  PaperPrototypeImage,
  RestLogEntry,
  RestScheduleConfig,
  SelfReportedFatigue,
  TeamIdea,
  TeamMemberProfile,
  ThinkAloudSession,
  UserResearchData,
} from '../types/vigil';
import { DEFAULT_PROTOTYPE_THRESHOLDS } from './cvMetrics';
import {
  DEFAULT_TEAM_MEMBERS,
  DEFAULT_USER_RESEARCH_DATA,
  isIdeaComplete,
  isQaOrDemoTag,
} from './academicHelpers';

const STORAGE_PREFIX = 'vigil_ed3280_v1_';
export const STORAGE_SCHEMA_VERSION = 2;

export const STORAGE_KEYS = {
  schemaVersion: `${STORAGE_PREFIX}schema_version`,
  backupV1: `vigil_ed3280_backup_v1`,
  settings: `${STORAGE_PREFIX}settings`,
  /** Legacy key kept for read-only migration; live & demo baselines now strictly separated */
  legacyBaseline: `${STORAGE_PREFIX}baseline`,
  liveBaseline: `${STORAGE_PREFIX}baseline_live`,
  demoBaseline: `${STORAGE_PREFIX}baseline_demo`,
  selfReport: `${STORAGE_PREFIX}self_report`,
  restSchedule: `${STORAGE_PREFIX}rest_schedule`,
  restLogs: `${STORAGE_PREFIX}rest_logs`,
  eventLogs: `${STORAGE_PREFIX}event_logs`,
  handoverHistory: `${STORAGE_PREFIX}handover_history`,
  operationalSession: `${STORAGE_PREFIX}operational_session`,
  teamMembers: `${STORAGE_PREFIX}team_members`,
  teamIdeas: `${STORAGE_PREFIX}team_ideas`,
  evaluationOptions: `${STORAGE_PREFIX}evaluation_options`,
  evaluationRationale: `${STORAGE_PREFIX}evaluation_rationale`,
  userResearch: `${STORAGE_PREFIX}user_research`,
  thinkAloudSessions: `${STORAGE_PREFIX}think_aloud`,
  paperImages: `${STORAGE_PREFIX}paper_images`,
  /** Self-check reaction results: numbers only, stays on this device */
  pvtResults: `${STORAGE_PREFIX}pvt_results`,
} as const;

export { DEFAULT_TEAM_MEMBERS, DEFAULT_USER_RESEARCH_DATA };

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  showLandmarks: true,
  audioCueEnabled: true,
  audioVolume: 0.35,
  audioStyle: 'INDUSTRIAL_SIM',
  redReminderIntervalSec: 60,
  lookAwayAlertSec: 5,
  audioConfigVersion: 7,
  autoStopCameraOnLeave: true,
  thresholds: { ...DEFAULT_PROTOTYPE_THRESHOLDS },
};

export const DEFAULT_REST_SCHEDULE: RestScheduleConfig = {
  workIntervalMin: 90,
  suggestedBreakMin: 10,
  reminderBeforeMin: 10,
  presetLabel: 'Gợi ý tham khảo: Nhịp trực 90 phút / nghỉ ngắn 10 phút',
};

export const DEFAULT_EVALUATION_RATIONALE: EvaluationRationale = {
  selectedOptionName: '',
  selectionReason: '',
  closestRejectedOptionName: '',
  rejectionReason: '',
  dissentingOpinions: '',
  productChangesApplied: '',
  debates: [],
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const msg =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Bộ nhớ LocalStorage của trình duyệt đã đầy — hãy xuất hồ sơ JSON và xóa bớt ảnh dung lượng lớn.'
        : 'Không thể lưu vào bộ nhớ cục bộ của trình duyệt (kiểm tra chế độ ẩn danh hoặc quyền lưu trữ).';
    return { ok: false, error: msg };
  }
}

/**
 * Section 7: Safely backs up legacy v1 data before migrating to schema v2.
 * NEVER wipes existing user data to recover from version changes.
 */
export function migrateStorageIfNeeded(): { migrated: boolean; backedUp: boolean } {
  try {
    const currentVer = loadFromStorage<number>(STORAGE_KEYS.schemaVersion, 1);
    if (currentVer >= STORAGE_SCHEMA_VERSION) {
      return { migrated: false, backedUp: false };
    }

    // 1. Snapshot all existing v1 keys into a backup key before touching anything
    const rawSnapshot: Record<string, string> = {};
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k === STORAGE_KEYS.backupV1 || k === STORAGE_KEYS.schemaVersion) return;
      const val = window.localStorage.getItem(k);
      if (val !== null) {
        rawSnapshot[k] = val;
      }
    });

    const hasLegacyData = Object.keys(rawSnapshot).length > 0;
    if (hasLegacyData && !window.localStorage.getItem(STORAGE_KEYS.backupV1)) {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.backupV1,
          JSON.stringify({ backedUpAt: Date.now(), fromVersion: currentVer, data: rawSnapshot }),
        );
      } catch {
        // Backup best-effort if quota tight — still never delete legacy data
      }
    }

    // 2. Migrate legacy single baseline into strictly separated liveBaseline / demoBaseline
    const legacyBase = loadFromStorage<BaselineProfile | null>(STORAGE_KEYS.legacyBaseline, null);
    if (legacyBase) {
      if (legacyBase.provenance === 'LIVE_PROTOTYPE') {
        if (!window.localStorage.getItem(STORAGE_KEYS.liveBaseline)) {
          saveToStorage(STORAGE_KEYS.liveBaseline, legacyBase);
        }
      } else if (legacyBase.provenance === 'DEMO') {
        if (!window.localStorage.getItem(STORAGE_KEYS.demoBaseline)) {
          saveToStorage(STORAGE_KEYS.demoBaseline, legacyBase);
        }
      }
    }

    // 3. Migrate teamMembers from { id, name } to full TeamMemberProfile
    const rawMembers = loadFromStorage<Partial<TeamMemberProfile>[]>(STORAGE_KEYS.teamMembers, []);
    if (rawMembers.length > 0) {
      const migratedMembers: TeamMemberProfile[] = rawMembers.map((m, idx) => ({
        id: m.id ?? `m${idx + 1}`,
        name: m.name ?? `Thành viên ${idx + 1}`,
        role: m.role ?? '',
        individualVote: m.individualVote ?? '',
        contributionNote: m.contributionNote ?? '',
      }));
      saveToStorage(STORAGE_KEYS.teamMembers, migratedMembers);
    }

    // 4. Migrate teamIdeas to include purpose, entryMethod, and honest draft flag
    const rawIdeas = loadFromStorage<Partial<TeamIdea>[]>(STORAGE_KEYS.teamIdeas, []);
    if (rawIdeas.length > 0) {
      const migratedIdeas: TeamIdea[] = rawIdeas.map((idea) => {
        const cleanCreative =
          idea.creativeMechanism === 'Chưa ghi rõ cách tạo hình ảnh mới'
            ? ''
            : (idea.creativeMechanism ?? '');
        const cleanPsych =
          idea.psychologyMechanism === 'Chưa ghi rõ cơ chế tâm lý'
            ? ''
            : (idea.psychologyMechanism ?? '');
        const title = idea.title ?? '';
        const qa = isQaOrDemoTag(`${title} ${idea.memberName ?? ''}`);
        return {
          id: idea.id ?? `idea_${Date.now()}`,
          memberId: idea.memberId ?? 'm1',
          memberName: idea.memberName ?? 'Thành viên 1',
          clusterId: idea.clusterId ?? 'early_detection',
          title,
          creativeMechanism: cleanCreative,
          psychologyMechanism: cleanPsych,
          scamperTrizTag: idea.scamperTrizTag ?? '',
          linkedDecisionNote: idea.linkedDecisionNote ?? '',
          productChangeNote: idea.productChangeNote ?? '',
          isDraft: !isIdeaComplete({
            title,
            creativeMechanism: cleanCreative,
            psychologyMechanism: cleanPsych,
          }),
          createdAt: idea.createdAt ?? Date.now(),
          updatedAt: idea.updatedAt,
          provenance: idea.provenance ?? 'USER_INPUT',
          purpose: idea.purpose ?? (qa ? 'QA' : 'ACADEMIC'),
          entryMethod: idea.entryMethod ?? 'MANUAL',
        };
      });
      saveToStorage(STORAGE_KEYS.teamIdeas, migratedIdeas);
    }

    // 5. Migrate evaluationOptions to support nullable scores & purpose
    const rawOptions = loadFromStorage<Partial<EvaluationOption>[]>(
      STORAGE_KEYS.evaluationOptions,
      [],
    );
    if (rawOptions.length > 0) {
      const normalizeScore = (v: unknown): EvaluationScoreValue =>
        v === 1 || v === 2 || v === 3 ? v : null;
      const migratedOptions: EvaluationOption[] = rawOptions.map((opt) => {
        const qa = isQaOrDemoTag(`${opt.name ?? ''} ${opt.description ?? ''}`);
        return {
          id: opt.id ?? `opt_${Date.now()}`,
          name: opt.name ?? '',
          description: opt.description ?? '',
          scores: {
            psychologyFit: normalizeScore(opt.scores?.psychologyFit),
            usability: normalizeScore(opt.scores?.usability),
            lowFalseAlarm: normalizeScore(opt.scores?.lowFalseAlarm),
            feasibility: normalizeScore(opt.scores?.feasibility),
          },
          provenance: opt.provenance ?? 'USER_INPUT',
          purpose: opt.purpose ?? (qa ? 'QA' : 'ACADEMIC'),
          entryMethod: opt.entryMethod ?? 'MANUAL',
        };
      });
      saveToStorage(STORAGE_KEYS.evaluationOptions, migratedOptions);
    }

    // 6. Migrate Think Aloud sessions (preserve explicit numbers, null stays null, stamp purpose)
    const rawTa = loadFromStorage<Partial<ThinkAloudSession>[]>(
      STORAGE_KEYS.thinkAloudSessions,
      [],
    );
    if (rawTa.length > 0) {
      const migratedTa: ThinkAloudSession[] = rawTa.map((s) => {
        const qa = isQaOrDemoTag(`${s.participantCode ?? ''} ${s.taskName ?? ''}`);
        return {
          id: s.id ?? `ta_${Date.now()}`,
          createdAt: s.createdAt ?? Date.now(),
          participantCode: s.participantCode ?? '',
          prototypeVersion: s.prototypeVersion ?? 'V2',
          taskName: s.taskName ?? '',
          responseTimeSec:
            typeof s.responseTimeSec === 'number' && Number.isFinite(s.responseTimeSec)
              ? s.responseTimeSec
              : null,
          alertUnderstanding: s.alertUnderstanding ?? '',
          chosenAction: s.chosenAction ?? '',
          confusionPoints: s.confusionPoints ?? '',
          participantFeedback: s.participantFeedback ?? '',
          proposedChanges: s.proposedChanges ?? '',
          furtherVerificationNeeded: s.furtherVerificationNeeded ?? '',
          linkedIdeaOrDecision: s.linkedIdeaOrDecision ?? '',
          provenance: 'USER_INPUT',
          purpose: s.purpose ?? (qa ? 'QA' : 'ACADEMIC'),
          entryMethod: s.entryMethod ?? 'MANUAL',
        };
      });
      saveToStorage(STORAGE_KEYS.thinkAloudSessions, migratedTa);
    }

    saveToStorage(STORAGE_KEYS.schemaVersion, STORAGE_SCHEMA_VERSION);
    return { migrated: true, backedUp: hasLegacyData };
  } catch {
    return { migrated: false, backedUp: false };
  }
}

export function clearAllVigilLocalData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
}

export function estimateLocalStorageUsageKB(): number {
  let bytes = 0;
  Object.values(STORAGE_KEYS).forEach((key) => {
    const val = window.localStorage.getItem(key);
    if (val) {
      bytes += key.length * 2 + val.length * 2;
    }
  });
  return Number((bytes / 1024).toFixed(1));
}

export function hasLegacyBackup(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEYS.backupV1));
  } catch {
    return false;
  }
}

export interface VigilPersistedSnapshot {
  settings: AppSettings;
  liveBaseline: BaselineProfile | null;
  demoBaseline: BaselineProfile | null;
  selfReportedFatigue: SelfReportedFatigue | null;
  restSchedule: RestScheduleConfig;
  restLogs: RestLogEntry[];
  eventLogs: EventLogEntry[];
  handoverHistory: HandoverRequest[];
  teamMembers: TeamMemberProfile[];
  teamIdeas: TeamIdea[];
  evaluationOptions: EvaluationOption[];
  evaluationRationale: EvaluationRationale;
  userResearch: UserResearchData;
  thinkAloudSessions: ThinkAloudSession[];
  paperImages: PaperPrototypeImage[];
}

export function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  const text = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Builds Think Aloud CSV string (exported as pure function for testing & download).
 * Section 4 & 8: Empty responseTimeSec (null) exports as empty cell "", NEVER 0!
 */
export function buildThinkAloudCsv(sessions: readonly ThinkAloudSession[]): string {
  const headers = [
    'ID',
    'Thời gian',
    'Mã người thử',
    'Phiên bản bản mẫu',
    'Nhiệm vụ thử nghiệm',
    'Thời gian phản hồi (giây)',
    'Cách hiểu cảnh báo',
    'Hành động lựa chọn',
    'Điểm gây nhầm lẫn',
    'Phản hồi người thử',
    'Thay đổi đề xuất',
    'Điều cần kiểm chứng thêm',
    'Liên kết ý tưởng / quyết định',
    'Nguồn dữ liệu',
    'Mục đích phiên',
    'Cách nhập',
  ];

  const rows = sessions.map((s) =>
    [
      s.id,
      new Date(s.createdAt).toLocaleString('vi-VN'),
      s.participantCode,
      s.prototypeVersion,
      s.taskName,
      s.responseTimeSec === null || s.responseTimeSec === undefined ? '' : s.responseTimeSec,
      s.alertUnderstanding,
      s.chosenAction,
      s.confusionPoints,
      s.participantFeedback,
      s.proposedChanges,
      s.furtherVerificationNeeded,
      s.linkedIdeaOrDecision ?? '',
      'NGƯỜI DÙNG NHẬP',
      s.purpose === 'QA' ? 'KIỂM THỬ PHẦN MỀM (QA)' : 'HỌC THUẬT (ACADEMIC)',
      s.entryMethod ?? 'MANUAL',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  // UTF-8 BOM for clean Vietnamese rendering in Microsoft Excel
  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
}

export function exportThinkAloudToCsv(sessions: readonly ThinkAloudSession[]): void {
  const csv = buildThinkAloudCsv(sessions);
  downloadTextFile(
    `vigil-think-aloud-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
    'text/csv;charset=utf-8;',
  );
}

export function buildFullReportCsv(params: {
  eventLogs: readonly EventLogEntry[];
  restLogs: readonly RestLogEntry[];
  handoverHistory: readonly HandoverRequest[];
}): string {
  const headers = [
    'Loại bản ghi',
    'Thời gian',
    'Mức độ / Trạng thái',
    'Tiêu đề',
    'Chi tiết',
    'Điểm sẵn sàng (/5)',
    'Nguồn dữ liệu',
    'Mục đích phiên',
  ];

  const provenanceLabel = (p: string) =>
    p === 'DEMO'
      ? 'MÔ PHỎNG (DEMO)'
      : p === 'LIVE_PROTOTYPE'
        ? 'TRỰC TIẾP (BẢN MẪU)'
        : 'NGƯỜI DÙNG NHẬP';

  const purposeLabel = (purpose?: string, provenance?: string) => {
    if (purpose === 'QA') return 'KIỂM THỬ (QA)';
    if (purpose === 'DEMO' || provenance === 'DEMO') return 'TRÌNH DIỄN (DEMO)';
    return 'HỌC THUẬT (ACADEMIC)';
  };

  const rows: string[] = [];

  params.eventLogs.forEach((e) => {
    rows.push(
      [
        `Nhật ký (${e.category})`,
        new Date(e.timestamp).toLocaleString('vi-VN'),
        e.level,
        e.title,
        e.detail,
        '',
        provenanceLabel(e.provenance),
        purposeLabel(e.purpose, e.provenance),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  });

  const restReasonLabel = (reason: RestLogEntry['reason']) => {
    switch (reason) {
      case 'SCHEDULED':
        return 'Nghỉ theo lịch';
      case 'EARLY_REQUEST':
        return 'Yêu cầu nghỉ sớm';
      case 'SELF_REPORT_FATIGUE':
        return 'Tự báo mệt mỏi';
      case 'HANDOVER_RECOVERY':
        return 'Phục hồi sau bàn giao';
      case 'DEMO':
        return 'Mô phỏng (DEMO)';
    }
  };

  params.restLogs.forEach((r) => {
    const statusText = r.recovered
      ? 'Đã xác nhận phục hồi'
      : r.status === 'INTERRUPTED'
        ? 'Gián đoạn – chưa phục hồi'
        : 'Chưa xác nhận phục hồi';
    rows.push(
      [
        'Lần nghỉ',
        new Date(r.startedAt).toLocaleString('vi-VN'),
        `${restReasonLabel(r.reason)} (${statusText})`,
        `Nghỉ ${Math.floor(r.durationSec / 60)} phút ${r.durationSec % 60} giây (${r.durationSec}s)`,
        r.note,
        r.readinessScore === null || r.readinessScore === undefined ? '' : r.readinessScore,
        provenanceLabel(r.provenance),
        purposeLabel(r.purpose, r.provenance),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  });

  params.handoverHistory.forEach((h) => {
    const outcomeText =
      h.outcome === 'CANCELLED'
        ? `Đã hủy (${h.cancelReason ?? 'có lý do'})`
        : h.outcome === 'ESCALATED'
          ? 'Đã báo điều hành / nghỉ thêm'
          : 'Đã đánh giá sẵn sàng & quay lại';
    rows.push(
      [
        'Bàn giao ca',
        new Date(h.createdAt).toLocaleString('vi-VN'),
        outcomeText,
        `${h.operatorName} → ${h.peerName || 'Chưa có người nhận'}`,
        h.triggerReason,
        h.readinessSelfScore === null || h.readinessSelfScore === undefined
          ? ''
          : h.readinessSelfScore,
        provenanceLabel(h.provenance),
        purposeLabel(h.purpose, h.provenance),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  });

  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
}

export function exportFullReportToCsv(params: {
  eventLogs: readonly EventLogEntry[];
  restLogs: readonly RestLogEntry[];
  handoverHistory: readonly HandoverRequest[];
}): void {
  const csv = buildFullReportCsv(params);
  downloadTextFile(
    `vigil-bao-cao-tong-hop-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
    'text/csv;charset=utf-8;',
  );
}
