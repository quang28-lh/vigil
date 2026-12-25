import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PROTOTYPE_THRESHOLDS,
  validatePrototypeThresholds,
} from '../engine/cvMetrics';
import {
  computeOptionTotalScore,
  formatResponseTimeLabel,
  isAcademicCompleteIdea,
  isAcademicEvaluationOption,
  isAcademicThinkAloud,
  isIdeaComplete,
} from '../engine/academicHelpers';
import {
  STORAGE_KEYS,
  buildFullReportCsv,
  buildThinkAloudCsv,
  migrateStorageIfNeeded,
} from '../engine/storage';
import {
  buildExportBundle,
  mergeById,
  validateAndPreviewImport,
} from '../engine/profileTransfer';
import type { EvaluationOption, TeamIdea, ThinkAloudSession } from '../types/vigil';

beforeEach(() => {
  window.localStorage.clear();
});

describe('Section 8 Acceptance Invariants — Engine, Academic Data & Transfer', () => {
  it('enforces YELLOW < RED threshold ordering and rejects invalid configs', () => {
    const invalidClosure = validatePrototypeThresholds(DEFAULT_PROTOTYPE_THRESHOLDS, {
      yellowClosureSec: 2.8,
      redClosureSec: 2.5,
    });
    expect(invalidClosure.valid).toBe(false);
    expect(invalidClosure.errors[0]).toMatch(/YELLOW.*nhỏ hơn RED/i);

    const invalidPerclos = validatePrototypeThresholds(DEFAULT_PROTOTYPE_THRESHOLDS, {
      yellowPerclosPct: 35,
      redPerclosPct: 32,
    });
    expect(invalidPerclos.valid).toBe(false);
    expect(invalidPerclos.errors[0]).toMatch(/PERCLOS YELLOW.*nhỏ hơn RED/i);

    const validUpdate = validatePrototypeThresholds(DEFAULT_PROTOTYPE_THRESHOLDS, {
      yellowClosureSec: 1.4,
      redClosureSec: 2.6,
      yellowPerclosPct: 20,
      redPerclosPct: 35,
    });
    expect(validUpdate.valid).toBe(true);
    expect(validUpdate.thresholds.yellowClosureSec).toBe(1.4);
  });

  it('matrix option with unscored/null criteria NEVER defaults to 8/12; computes total only when all 4 are scored', () => {
    const newOpt: EvaluationOption = {
      id: 'opt_1',
      name: 'Phương án VIGIL',
      description: 'Đa chỉ báo + bàn giao',
      scores: {
        psychologyFit: null,
        usability: null,
        lowFalseAlarm: null,
        feasibility: null,
      },
      provenance: 'USER_INPUT',
      purpose: 'ACADEMIC',
      entryMethod: 'MANUAL',
    };
    expect(computeOptionTotalScore(newOpt)).toBeNull();

    const partialOpt: EvaluationOption = {
      ...newOpt,
      scores: { psychologyFit: 3, usability: 3, lowFalseAlarm: 3, feasibility: null },
    };
    expect(computeOptionTotalScore(partialOpt)).toBeNull();

    const completeOpt: EvaluationOption = {
      ...newOpt,
      scores: { psychologyFit: 3, usability: 3, lowFalseAlarm: 2, feasibility: 3 },
    };
    expect(computeOptionTotalScore(completeOpt)).toBe(11);
  });

  it('excludes QA_AUDIT / QA / DEMO and incomplete drafts from academic evidence counts', () => {
    const draftIdea: TeamIdea = {
      id: 'i1',
      memberId: 'm1',
      memberName: 'Thành viên 1',
      clusterId: 'early_detection',
      title: 'Ý tưởng mới lưu nháp',
      creativeMechanism: '',
      psychologyMechanism: '',
      createdAt: Date.now(),
      provenance: 'USER_INPUT',
      purpose: 'ACADEMIC',
      entryMethod: 'MANUAL',
    };
    expect(isIdeaComplete(draftIdea)).toBe(false);
    expect(isAcademicCompleteIdea(draftIdea)).toBe(false);

    const qaIdea: TeamIdea = {
      ...draftIdea,
      id: 'i2',
      title: 'QA_AUDIT kiểm thử chức năng thêm ý',
      creativeMechanism: 'Đảo ngược',
      psychologyMechanism: 'Yerkes-Dodson',
      purpose: 'QA',
    };
    expect(isIdeaComplete(qaIdea)).toBe(true);
    expect(isAcademicCompleteIdea(qaIdea)).toBe(false);

    const realIdea: TeamIdea = {
      ...qaIdea,
      id: 'i3',
      title: 'Cảnh báo đa kênh có lý do cụ thể',
      purpose: 'ACADEMIC',
    };
    expect(isAcademicCompleteIdea(realIdea)).toBe(true);

    const qaOption: EvaluationOption = {
      id: 'opt_qa',
      name: 'QA_AUDIT option',
      description: '',
      scores: { psychologyFit: 3, usability: 3, lowFalseAlarm: 3, feasibility: 3 },
      provenance: 'USER_INPUT',
      purpose: 'QA',
      entryMethod: 'MANUAL',
    };
    expect(isAcademicEvaluationOption(qaOption)).toBe(false);

    const qaTa: ThinkAloudSession = {
      id: 'ta_qa',
      createdAt: Date.now(),
      participantCode: 'QA_AUDIT_01',
      prototypeVersion: 'V2',
      taskName: 'Kiểm thử phần mềm',
      responseTimeSec: null,
      alertUnderstanding: '',
      chosenAction: '',
      confusionPoints: '',
      participantFeedback: '',
      proposedChanges: '',
      furtherVerificationNeeded: '',
      provenance: 'USER_INPUT',
      purpose: 'QA',
      entryMethod: 'MANUAL',
    };
    expect(isAcademicThinkAloud(qaTa)).toBe(false);
  });

  it('Think Aloud null responseTimeSec renders "Chưa đo" and exports empty CSV cell (NEVER 0) with valid Vietnamese UTF-8 BOM', () => {
    expect(formatResponseTimeLabel(null)).toBe('Chưa đo');
    expect(formatResponseTimeLabel(0)).toBe('0s');
    expect(formatResponseTimeLabel(3.5)).toBe('3.5s');

    const sessions: ThinkAloudSession[] = [
      {
        id: 'ta_1',
        createdAt: Date.UTC(2026, 10, 28, 10, 0, 0),
        participantCode: 'P01',
        prototypeVersion: 'PAPER',
        taskName: 'Nhận diện trạng thái GRAY khi che camera',
        responseTimeSec: null,
        alertUnderstanding: 'Hiểu ngay là thiếu dữ liệu',
        chosenAction: 'Kiểm tra camera',
        confusionPoints: '',
        participantFeedback: 'Chữ tiếng Việt rõ ràng',
        proposedChanges: 'Giữ nguyên',
        furtherVerificationNeeded: '',
        provenance: 'USER_INPUT',
        purpose: 'ACADEMIC',
        entryMethod: 'MANUAL',
      },
    ];

    const csv = buildThinkAloudCsv(sessions);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Thời gian phản hồi (giây)');
    expect(csv).toContain('Nhận diện trạng thái GRAY khi che camera');
    expect(csv).toContain('HỌC THUẬT (ACADEMIC)');
    // The 6th column (index 5) must be empty "" (between taskName and alertUnderstanding), NOT "0"
    const dataLine = csv.split('\r\n')[1];
    expect(dataLine).toContain('Nhận diện trạng thái GRAY khi che camera,,Hiểu ngay là thiếu dữ liệu');

    const fullCsv = buildFullReportCsv({
      eventLogs: [],
      restLogs: [
        {
          id: 'r1',
          startedAt: Date.now(),
          durationSec: 12,
          reason: 'HANDOVER_RECOVERY',
          note: 'Đóng sớm',
          readinessScore: null,
          recovered: false,
          status: 'INTERRUPTED',
          provenance: 'USER_INPUT',
          purpose: 'ACADEMIC',
        },
      ],
      handoverHistory: [],
    });
    expect(fullCsv.startsWith('\uFEFF')).toBe(true);
    expect(fullCsv).toContain('Gián đoạn – chưa phục hồi');
    expect(fullCsv).toContain('12s');
  });

  it('validates JSON profile import schema, rejects webcam media payloads, previews duplicate IDs and merges safely', () => {
    const forbiddenPayload = JSON.stringify({
      schemaVersion: 2,
      containsWebcamMedia: true,
      webcamFrames: ['data:image/jpeg;base64,abc'],
      teamIdeas: [],
    });
    const rejected = validateAndPreviewImport(forbiddenPayload, {
      teamIdeas: [],
      evaluationOptions: [],
      thinkAloudSessions: [],
      restLogs: [],
      handoverHistory: [],
    });
    expect(rejected.valid).toBe(false);
    expect(rejected.errors.some((e) => /webcam/i.test(e))).toBe(true);

    const existingIdea: TeamIdea = {
      id: 'idea_dup_1',
      memberId: 'm1',
      memberName: 'An',
      clusterId: 'early_detection',
      title: 'Bản gốc cục bộ',
      creativeMechanism: 'Chắp ghép',
      psychologyMechanism: 'Vigilance',
      createdAt: 1000,
      provenance: 'USER_INPUT',
      purpose: 'ACADEMIC',
      entryMethod: 'MANUAL',
    };

    const exported = buildExportBundle({
      teamMembers: [],
      userResearch: {
        personaHypothesis: '',
        edgeCases: [],
        problemReframingBefore: '',
        problemReframingAfter: '',
        realSurveyFindings: [],
      },
      teamIdeas: [{ ...existingIdea, title: 'Bản mới từ tệp nhập' }],
      evaluationOptions: [],
      evaluationRationale: {
        selectedOptionName: '',
        selectionReason: '',
        closestRejectedOptionName: '',
        rejectionReason: '',
        dissentingOpinions: '',
      },
      thinkAloudSessions: [],
      paperImages: [],
      liveBaseline: null,
      restLogs: [],
      handoverHistory: [],
      eventLogs: [],
    });

    expect(exported.containsWebcamMedia).toBe(false);

    const preview = validateAndPreviewImport(JSON.stringify(exported), {
      teamIdeas: [existingIdea],
      evaluationOptions: [],
      thinkAloudSessions: [],
      restLogs: [],
      handoverHistory: [],
    });
    expect(preview.valid).toBe(true);
    expect(preview.duplicateIds.teamIdeas).toEqual(['idea_dup_1']);

    // Skip duplicates keeps original
    const skipped = mergeById([existingIdea], preview.bundle!.teamIdeas, 'SKIP_DUPLICATES');
    expect(skipped).toHaveLength(1);
    expect(skipped[0].title).toBe('Bản gốc cục bộ');

    // Clone creates both without overwriting
    const cloned = mergeById([existingIdea], preview.bundle!.teamIdeas, 'CLONE_NEW_IDS');
    expect(cloned).toHaveLength(2);
  });

  it('backs up v1 storage before migrating legacy DEMO baseline separately from LIVE baseline', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.legacyBaseline,
      JSON.stringify({
        calibratedAt: 12345,
        alertEar: 0.32,
        alertMar: 0.2,
        neutralPitch: -1,
        baselineBlinkRate: 15,
        sampleCount: 5,
        provenance: 'DEMO',
      }),
    );

    const res = migrateStorageIfNeeded();
    expect(res.migrated).toBe(true);
    expect(res.backedUp).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEYS.backupV1)).toBeTruthy();
    // DEMO baseline MUST go ONLY to demoBaseline, NEVER into liveBaseline!
    expect(window.localStorage.getItem(STORAGE_KEYS.demoBaseline)).toContain('"DEMO"');
    expect(window.localStorage.getItem(STORAGE_KEYS.liveBaseline)).toBeNull();
  });
});
