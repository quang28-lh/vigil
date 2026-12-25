import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type {
  AlarmIncident,
  AlarmSoundId,
  AlertAcknowledgment,
  AlertEvaluation,
  AlertLevel,
  AppSettings,
  AudioManagerSnapshot,
  BaselineProfile,
  BiometricSample,
  CameraStatus,
  DataProvenance,
  DemoScenarioId,
  EvaluationOption,
  EvaluationRationale,
  EvaluationScoreValue,
  EventLogEntry,
  GroupDebateEntry,
  HandoverChecklist,
  HandoverRequest,
  HandoverRole,
  IdeationClusterId,
  MediaPipeEngineStatus,
  OperationMode,
  PageId,
  PaperPrototypeImage,
  RealSurveyFinding,
  RestLogEntry,
  RestScheduleConfig,
  SelfReportedFatigue,
  SessionPurpose,
  StorageStatus,
  TeamIdea,
  TeamMemberProfile,
  TelemetryPoint,
  ThinkAloudSession,
  UserResearchData,
} from '../types/vigil';
import { FatigueAlertStateMachine } from '../engine/alertStateMachine';
import {
  AUTO_DEMO_STEPS,
  DEMO_SCENARIOS,
  generateDemoBiometricSample,
} from '../engine/demoEngine';
import {
  DEFAULT_PROTOTYPE_THRESHOLDS,
  LiveBiometricTracker,
  assessDetectionQuality,
  computeAverageEAR,
  computeBaselineFromSamples,
  computeMouthAspectRatio,
  estimateHeadPose,
  validatePrototypeThresholds,
  type Point2D,
} from '../engine/cvMetrics';
import { LookAwayTracker } from '../engine/lookAwayTracker';
import { mediaPipeFaceService } from '../engine/mediapipeService';
import { alarmAudioManager } from '../engine/alarmAudioManager';
import {
  DEFAULT_EVALUATION_RATIONALE,
  DEFAULT_REST_SCHEDULE,
  DEFAULT_SETTINGS,
  DEFAULT_TEAM_MEMBERS,
  DEFAULT_USER_RESEARCH_DATA,
  STORAGE_KEYS,
  clearAllVigilLocalData,
  loadFromStorage,
  migrateStorageIfNeeded,
  saveToStorage,
} from '../engine/storage';
import { isIdeaComplete, isQaOrDemoTag } from '../engine/academicHelpers';
import {
  mergeById,
  type AcademicExportBundle,
  type ImportMergeStrategy,
} from '../engine/profileTransfer';
import { VigilClockProvider } from './ClockContext';
import { loadOperationalSession, parseOperationalSession } from '../engine/operationalSession';

export type { TelemetryPoint };

export type LandmarksListener = (landmarks: Point2D[] | null, level: AlertLevel) => void;

export interface FinishRestParams {
  readinessScore: number | null;
  readinessConfirmed: boolean;
  note?: string;
  cancelledEarly?: boolean;
}

interface VigilContextValue {
  // Navigation & layout
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  presentationMode: boolean;
  togglePresentationMode: () => void;

  // Storage health & autosave feedback
  storageStatus: StorageStatus;
  sessionRecoveryNotice: string | null;

  // Operation mode & Demo Mode
  operationMode: OperationMode;
  switchToDemoMode: (scenario?: DemoScenarioId) => void;
  switchToStandby: () => void;
  demoScenario: DemoScenarioId;
  selectDemoScenario: (scenario: DemoScenarioId) => void;
  demoBarExpanded: boolean;
  setDemoBarExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  toggleDemoBar: () => void;
  autoDemoActive: boolean;
  autoDemoPaused: boolean;
  autoDemoStepIndex: number;
  autoDemoStepElapsedSec: number;
  startAutoDemo: () => void;
  pauseAutoDemo: () => void;
  resumeAutoDemo: () => void;
  nextAutoDemoStep: () => void;
  prevAutoDemoStep: () => void;
  resetDemo: () => void;

  // Live Camera & MediaPipe CV
  cameraStatus: CameraStatus;
  cameraError: string | null;
  mediaPipeStatus: MediaPipeEngineStatus;
  cameraConsentOpen: boolean;
  setCameraConsentOpen: (open: boolean) => void;
  requestLiveCamera: () => void;
  confirmCameraConsentAndStart: () => Promise<void>;
  stopLiveCamera: (reason?: string, options?: { keepCurrentMode?: boolean }) => void;
  videoStream: MediaStream | null;
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  subscribeLiveLandmarks: (listener: LandmarksListener) => () => void;

  // Strictly isolated Baselines (DEMO baseline NEVER enters LIVE mode!)
  baseline: BaselineProfile | null;
  liveBaseline: BaselineProfile | null;
  demoBaseline: BaselineProfile | null;
  isCalibrating: boolean;
  /** The last LIVE calibration ended without enough usable open-eye frames */
  calibrationFailed: boolean;
  calibrationProgress: number;
  startCalibration: () => void;
  cancelCalibration: () => void;
  clearBaseline: (scope?: 'ACTIVE' | 'LIVE' | 'DEMO') => void;

  // Biometrics, Alert State Machine, Acknowledgment, Audio Manager, Incidents, Self-report & Logs
  currentSample: BiometricSample | null;
  alertEvaluation: AlertEvaluation;
  alertAcknowledgment: AlertAcknowledgment | null;
  acknowledgeCurrentAlert: (note?: string) => void;
  audioState: AudioManagerSnapshot;
  enableAlarmAudio: () => Promise<AudioManagerSnapshot>;
  disableAlarmAudio: () => void;
  setAudioMuted: (muted: boolean) => void;
  playTestAlarm: (soundId: AlarmSoundId) => Promise<boolean>;
  stopTestAlarm: () => void;
  activeRedIncident: AlarmIncident | null;
  activeYellowIncident: AlarmIncident | null;
  activeGrayIncident: AlarmIncident | null;
  incidentHistory: AlarmIncident[];
  resolveActiveRedIncident: (reason: string) => void;
  telemetryHistory: TelemetryPoint[];
  sessionAlertCount: number;
  supportRequestCount: number;
  selfReportedFatigue: SelfReportedFatigue | null;
  resolveSelfReportedFatigue: (resolutionNote?: string) => void;
  clearSelfReportedFatigue: () => void;
  eventLogs: EventLogEntry[];
  addLog: (entry: Omit<EventLogEntry, 'id' | 'timestamp'>) => void;

  // Rest Management (Unified with Handover safety gate & dual clocks)
  restSchedule: RestScheduleConfig;
  updateRestSchedule: (config: RestScheduleConfig) => void;
  isResting: boolean;
  restOverlayOpen: boolean;
  setRestOverlayOpen: (open: boolean) => void;
  restStartedAt: number | null;
  restReason: RestLogEntry['reason'];
  canStartStationRest: boolean;
  startRest: (
    reason: RestLogEntry['reason'],
    note?: string,
    options?: { allowSimulatedDemo?: boolean },
  ) => { ok: boolean; error?: string };
  finishRest: (params: FinishRestParams) => { ok: boolean; recovered: boolean; error?: string };
  selfReportFatigue: (severity: 'MILD' | 'HIGH', note: string, purpose?: SessionPurpose) => void;
  restLogs: RestLogEntry[];

  // Shift Handover (Unified state machine across all pages)
  activeHandover: HandoverRequest | null;
  handoverHistory: HandoverRequest[];
  handoverRole: HandoverRole;
  setHandoverRole: (role: HandoverRole) => void;
  initiateHandover: (
    triggerReason: string,
    operatorName?: string,
    stationName?: string,
    provenanceOverride?: DataProvenance,
    purposeOverride?: SessionPurpose,
  ) => void;
  peerAcceptHandover: (peerName: string) => void;
  updateHandoverDetails: (patch: {
    currentStatusNote?: string;
    unfinishedTasksNote?: string;
    technicalAlertsNote?: string;
    checklist?: Partial<HandoverChecklist>;
  }) => void;
  completeHandover: () => { ok: boolean; error?: string };
  enterRestFromHandover: () => { ok: boolean; error?: string };
  enterReadinessCheck: () => void;
  completeReadinessAndResume: (
    score: number | null,
    note: string,
  ) => { ok: boolean; error?: string };
  escalateHandoverToSupervisor: (
    score: number | null,
    note: string,
  ) => { ok: boolean; error?: string };
  cancelHandover: (reason: string) => { ok: boolean; error?: string };

  // Team Ideation, Persona/Research & Evaluation Matrix (Real user input — NEVER wiped by Reset DEMO)
  teamMembers: TeamMemberProfile[];
  updateTeamMemberName: (id: string, name: string) => void;
  updateTeamMember: (id: string, patch: Partial<TeamMemberProfile>) => void;
  teamIdeas: TeamIdea[];
  addTeamIdea: (
    idea: Omit<TeamIdea, 'id' | 'createdAt' | 'provenance' | 'isDraft' | 'entryMethod'> & {
      purpose?: SessionPurpose;
    },
  ) => void;
  updateTeamIdea: (
    id: string,
    patch: Partial<
      Pick<
        TeamIdea,
        | 'title'
        | 'clusterId'
        | 'memberId'
        | 'memberName'
        | 'creativeMechanism'
        | 'psychologyMechanism'
        | 'scamperTrizTag'
        | 'linkedDecisionNote'
        | 'productChangeNote'
        | 'purpose'
      >
    >,
  ) => void;
  deleteTeamIdea: (id: string) => void;
  evaluationOptions: EvaluationOption[];
  addEvaluationOption: (option: {
    name: string;
    description: string;
    purpose?: SessionPurpose;
  }) => void;
  updateEvaluationScore: (
    id: string,
    field: keyof EvaluationOption['scores'],
    score: EvaluationScoreValue,
  ) => void;
  deleteEvaluationOption: (id: string) => void;
  evaluationRationale: EvaluationRationale;
  updateEvaluationRationale: (patch: Partial<EvaluationRationale>) => void;
  addDebateEntry: (entry: Omit<GroupDebateEntry, 'id' | 'recordedAt'>) => void;
  deleteDebateEntry: (id: string) => void;

  // User Research (Persona hypothesis vs Real Survey findings)
  userResearch: UserResearchData;
  updateUserResearch: (patch: Partial<UserResearchData>) => void;
  addRealSurveyFinding: (
    finding: Omit<RealSurveyFinding, 'id' | 'recordedAt' | 'entryMethod'>,
  ) => void;
  deleteRealSurveyFinding: (id: string) => void;

  // Think Aloud Testing
  thinkAloudSessions: ThinkAloudSession[];
  addThinkAloudSession: (
    session: Omit<ThinkAloudSession, 'id' | 'createdAt' | 'provenance' | 'entryMethod'> & {
      purpose?: SessionPurpose;
    },
  ) => void;
  deleteThinkAloudSession: (id: string) => void;
  paperImages: PaperPrototypeImage[];
  addPaperImage: (img: Omit<PaperPrototypeImage, 'id' | 'uploadedAt'>) => void;
  deletePaperImage: (id: string) => void;

  // Schema-validated Profile Import
  importAcademicBundle: (
    bundle: AcademicExportBundle,
    strategy: ImportMergeStrategy,
  ) => { ok: boolean; importedCount: number };

  // Settings & Privacy
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateThresholds: (patch: Partial<AppSettings['thresholds']>) => {
    ok: boolean;
    errors: string[];
  };
  resetThresholds: () => void;
  wipeAllLocalData: () => void;
}

const VigilContext = createContext<VigilContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatTimeShort(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('vi-VN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function sampleToTelemetryPoint(sample: BiometricSample, level: AlertLevel): TelemetryPoint {
  const isGap = sample.qualityStatus !== 'GOOD' || !sample.faceDetected;
  return {
    timeLabel: formatTimeShort(sample.timestamp),
    timestamp: sample.timestamp,
    ear: isGap ? null : sample.ear,
    mar: isGap ? null : sample.mar,
    perclos: isGap ? null : sample.perclos,
    closureSec: isGap ? null : sample.eyeClosureDurationSec,
    isGap,
    gapReason: isGap ? sample.qualityReason : undefined,
    level,
    provenance: sample.provenance,
  };
}

function createGapPoint(
  provenance: DataProvenance,
  gapReason: string,
  nowMs = Date.now(),
): TelemetryPoint {
  return {
    timeLabel: formatTimeShort(nowMs),
    timestamp: nowMs,
    ear: null,
    mar: null,
    perclos: null,
    closureSec: null,
    isGap: true,
    gapReason,
    level: 'GRAY',
    provenance,
  };
}

function createInitialDemoHistory(): TelemetryPoint[] {
  const baseNow = Date.now();
  const points: TelemetryPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const t = baseNow - i * 2000;
    const sample = generateDemoBiometricSample('alert', 12 - i, t);
    points.push(sampleToTelemetryPoint(sample, 'GREEN'));
  }
  return points;
}

/** How long RED keeps sounding after the face drops out of a running camera */
const RED_FACE_LOSS_GRACE_MS = 10_000;

export const VigilProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Run safe backup & schema migration ONCE before loading persisted state (never wipes user data)
  useState(() => {
    migrateStorageIfNeeded();
    return true;
  });

  const [sessionRecovery] = useState(loadOperationalSession);
  const restoredSession = sessionRecovery.session;
  const [activePage, setActivePageState] = useState<PageId>(restoredSession?.activeHandover ? 'handover' : 'overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    lastSavedAt: null,
    lastError: null,
  });

  const persist = useCallback(<T,>(key: string, value: T) => {
    const res = saveToStorage(key, value);
    if (res.ok) {
      setStorageStatus({ lastSavedAt: Date.now(), lastError: null });
    } else {
      setStorageStatus((prev) => ({
        lastSavedAt: prev.lastSavedAt,
        lastError: res.error ?? 'Lỗi lưu dữ liệu cục bộ.',
      }));
    }
  }, []);

  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadFromStorage<Partial<AppSettings> & { audioStyle?: string }>(
      STORAGE_KEYS.settings,
      DEFAULT_SETTINGS,
    );
    const normalizedStyle: AppSettings['audioStyle'] =
      loaded.audioStyle === 'CLASSROOM_GENTLE' ? 'CLASSROOM_GENTLE' : 'INDUSTRIAL_SIM';
    // Restore the user's confirmed original WAV pack for existing installations.
    // Preserve volume/mute and unrelated settings; soft tones remain an explicit opt-in.
    if (!loaded.audioConfigVersion || loaded.audioConfigVersion < 7) {
      return {
        ...DEFAULT_SETTINGS,
        ...loaded,
        audioStyle: 'INDUSTRIAL_SIM',
        audioVolume: typeof loaded.audioVolume === 'number' && Number.isFinite(loaded.audioVolume)
          ? Math.max(0, Math.min(1, loaded.audioVolume)) : DEFAULT_SETTINGS.audioVolume,
        redReminderIntervalSec:
          typeof loaded.redReminderIntervalSec === 'number' && loaded.redReminderIntervalSec >= 0
            ? loaded.redReminderIntervalSec
            : 60,
        audioConfigVersion: 7,
        thresholds: { ...DEFAULT_SETTINGS.thresholds, ...(loaded.thresholds ?? {}) },
      };
    }
    return {
      ...DEFAULT_SETTINGS,
      ...loaded,
      audioStyle: normalizedStyle,
      redReminderIntervalSec:
        typeof loaded.redReminderIntervalSec === 'number' && loaded.redReminderIntervalSec >= 0
          ? loaded.redReminderIntervalSec
          : 60,
      thresholds: { ...DEFAULT_SETTINGS.thresholds, ...(loaded.thresholds ?? {}) },
    };
  });

  // Subscribe cleanly to singleton Web Audio Alarm Manager (never auto-plays before explicit user activation!)
  const audioState = useSyncExternalStore(
    alarmAudioManager.subscribe,
    alarmAudioManager.getSnapshot,
  );

  // Sync software master gain, mute flag & profile into singleton audio manager
  useEffect(() => {
    alarmAudioManager.setMasterGain(settings.audioVolume);
  }, [settings.audioVolume]);

  useEffect(() => {
    alarmAudioManager.setProfile(settings.audioStyle);
  }, [settings.audioStyle]);

  useEffect(() => {
    alarmAudioManager.setMuted(!settings.audioCueEnabled);
  }, [settings.audioCueEnabled]);

  const enableAlarmAudio = useCallback(async () => {
    return alarmAudioManager.enableAudio();
  }, []);

  const disableAlarmAudio = useCallback(() => {
    alarmAudioManager.disableAudio();
  }, []);

  const setAudioMuted = useCallback((muted: boolean) => {
    alarmAudioManager.setMuted(muted);
    setSettings((prev) => ({ ...prev, audioCueEnabled: !muted }));
  }, []);

  const playTestAlarm = useCallback(async (soundId: AlarmSoundId) => {
    return alarmAudioManager.playTestSound(soundId);
  }, []);

  const stopTestAlarm = useCallback(() => {
    alarmAudioManager.stopTestSound(false);
  }, []);

  // Sync Presentation Mode class on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (presentationMode) {
      root.classList.add('vigil-presentation');
    } else {
      root.classList.remove('vigil-presentation');
    }
    return () => root.classList.remove('vigil-presentation');
  }, [presentationMode]);

  const togglePresentationMode = useCallback(() => {
    setPresentationMode((prev) => {
      const next = !prev;
      setSidebarCollapsed(next);
      return next;
    });
  }, []);

  // Strictly isolated baselines (Section 1: DEMO baseline NEVER becomes LIVE baseline!)
  const [liveBaseline, setLiveBaseline] = useState<BaselineProfile | null>(() => {
    const loaded = loadFromStorage<BaselineProfile | null>(STORAGE_KEYS.liveBaseline, null);
    return loaded && loaded.provenance === 'LIVE_PROTOTYPE' ? loaded : null;
  });
  const [demoBaseline, setDemoBaseline] = useState<BaselineProfile | null>(() => {
    const loaded = loadFromStorage<BaselineProfile | null>(STORAGE_KEYS.demoBaseline, null);
    return loaded && loaded.provenance === 'DEMO' ? loaded : null;
  });

  const [restSchedule, setRestSchedule] = useState<RestScheduleConfig>(() =>
    loadFromStorage(STORAGE_KEYS.restSchedule, DEFAULT_REST_SCHEDULE),
  );
  const [restLogs, setRestLogs] = useState<RestLogEntry[]>(() =>
    loadFromStorage<RestLogEntry[]>(STORAGE_KEYS.restLogs, []),
  );
  const [eventLogs, setEventLogs] = useState<EventLogEntry[]>(() =>
    loadFromStorage<EventLogEntry[]>(STORAGE_KEYS.eventLogs, []),
  );
  const [handoverHistory, setHandoverHistory] = useState<HandoverRequest[]>(() =>
    loadFromStorage<HandoverRequest[]>(STORAGE_KEYS.handoverHistory, []),
  );
  const [selfReportedFatigue, setSelfReportedFatigue] = useState<SelfReportedFatigue | null>(() =>
    loadFromStorage<SelfReportedFatigue | null>(STORAGE_KEYS.selfReport, null),
  );
  const [teamMembers, setTeamMembers] = useState<TeamMemberProfile[]>(() => {
    const loaded = loadFromStorage<Partial<TeamMemberProfile>[]>(
      STORAGE_KEYS.teamMembers,
      DEFAULT_TEAM_MEMBERS,
    );
    return loaded.map((m, idx) => ({
      id: m.id ?? `m${idx + 1}`,
      name: m.name ?? `Thành viên ${idx + 1}`,
      role: m.role ?? '',
      individualVote: m.individualVote ?? '',
      contributionNote: m.contributionNote ?? '',
    }));
  });
  const [teamIdeas, setTeamIdeas] = useState<TeamIdea[]>(() =>
    loadFromStorage<TeamIdea[]>(STORAGE_KEYS.teamIdeas, []),
  );
  const [evaluationOptions, setEvaluationOptions] = useState<EvaluationOption[]>(() =>
    loadFromStorage<EvaluationOption[]>(STORAGE_KEYS.evaluationOptions, []),
  );
  const [evaluationRationale, setEvaluationRationale] = useState<EvaluationRationale>(() => ({
    ...DEFAULT_EVALUATION_RATIONALE,
    ...loadFromStorage<Partial<EvaluationRationale>>(
      STORAGE_KEYS.evaluationRationale,
      DEFAULT_EVALUATION_RATIONALE,
    ),
  }));
  const [userResearch, setUserResearch] = useState<UserResearchData>(() => ({
    ...DEFAULT_USER_RESEARCH_DATA,
    ...loadFromStorage<Partial<UserResearchData>>(
      STORAGE_KEYS.userResearch,
      DEFAULT_USER_RESEARCH_DATA,
    ),
  }));
  const [thinkAloudSessions, setThinkAloudSessions] = useState<ThinkAloudSession[]>(() =>
    loadFromStorage<ThinkAloudSession[]>(STORAGE_KEYS.thinkAloudSessions, []),
  );
  const [paperImages, setPaperImages] = useState<PaperPrototypeImage[]>(() =>
    loadFromStorage<PaperPrototypeImage[]>(STORAGE_KEYS.paperImages, []),
  );

  // Sync dark/light theme class on documentElement & persist settings
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    persist(STORAGE_KEYS.settings, settings);
  }, [persist, settings]);

  // Persist datasets cleanly with visible storage health updates
  useEffect(() => {
    persist(STORAGE_KEYS.liveBaseline, liveBaseline);
  }, [liveBaseline, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.demoBaseline, demoBaseline);
  }, [demoBaseline, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.selfReport, selfReportedFatigue);
  }, [persist, selfReportedFatigue]);
  useEffect(() => {
    persist(STORAGE_KEYS.restSchedule, restSchedule);
  }, [persist, restSchedule]);
  useEffect(() => {
    persist(STORAGE_KEYS.restLogs, restLogs);
  }, [persist, restLogs]);
  useEffect(() => {
    persist(STORAGE_KEYS.eventLogs, eventLogs.slice(0, 140));
  }, [eventLogs, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.handoverHistory, handoverHistory);
  }, [handoverHistory, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.teamMembers, teamMembers);
  }, [persist, teamMembers]);
  useEffect(() => {
    persist(STORAGE_KEYS.teamIdeas, teamIdeas);
  }, [persist, teamIdeas]);
  useEffect(() => {
    persist(STORAGE_KEYS.evaluationOptions, evaluationOptions);
  }, [evaluationOptions, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.evaluationRationale, evaluationRationale);
  }, [evaluationRationale, persist]);
  useEffect(() => {
    persist(STORAGE_KEYS.userResearch, userResearch);
  }, [persist, userResearch]);
  useEffect(() => {
    persist(STORAGE_KEYS.thinkAloudSessions, thinkAloudSessions);
  }, [persist, thinkAloudSessions]);
  useEffect(() => {
    persist(STORAGE_KEYS.paperImages, paperImages);
  }, [paperImages, persist]);

  // Dual timer versions passed to isolated ClockContext
  const [confirmedRecoveryVersion, setConfirmedRecoveryVersion] = useState<number>(0);
  const [sessionResetVersion, setSessionResetVersion] = useState<number>(0);

  // Operation mode & Demo state
  // Restoring a workflow must never restart a camera or fabricate a fresh GREEN sample.
  const [operationMode, setOperationMode] = useState<OperationMode>(sessionRecovery.needsReview ? 'STANDBY' : 'DEMO');
  const [demoScenario, setDemoScenario] = useState<DemoScenarioId>('alert');
  const [demoBarOverride, setDemoBarOverride] = useState<boolean | null>(null);
  const [autoDemoActive, setAutoDemoActive] = useState<boolean>(false);
  const [autoDemoPaused, setAutoDemoPaused] = useState<boolean>(false);
  const [autoDemoStepIndex, setAutoDemoStepIndex] = useState<number>(0);
  const [autoDemoStepElapsedSec, setAutoDemoStepElapsedSec] = useState<number>(0);

  // Active baseline strictly matches current operation mode (ZERO DEMO->LIVE bleed!)
  const activeBaseline: BaselineProfile | null =
    operationMode === 'LIVE'
      ? liveBaseline
      : operationMode === 'DEMO'
        ? demoBaseline
        : null;

  const demoBarExpanded = demoBarOverride !== null ? demoBarOverride : autoDemoActive;

  const setDemoBarExpanded: React.Dispatch<React.SetStateAction<boolean>> = useCallback(
    (updater) => {
      setDemoBarOverride((prev) => {
        const current = prev !== null ? prev : autoDemoActive;
        return typeof updater === 'function' ? updater(current) : updater;
      });
    },
    [autoDemoActive],
  );

  const toggleDemoBar = useCallback(() => {
    setDemoBarExpanded((v) => !v);
  }, [setDemoBarExpanded]);

  // Camera & CV state
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('OFF');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mediaPipeStatus, setMediaPipeStatus] = useState<MediaPipeEngineStatus>('IDLE');
  const [cameraConsentOpen, setCameraConsentOpen] = useState<boolean>(false);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);

  // Ref-based landmarks pub/sub to avoid React tree re-renders per video frame
  const landmarksListenersRef = useRef<Set<LandmarksListener>>(new Set());
  const subscribeLiveLandmarks = useCallback((listener: LandmarksListener) => {
    landmarksListenersRef.current.add(listener);
    return () => {
      landmarksListenersRef.current.delete(listener);
    };
  }, []);

  const emitLiveLandmarks = useCallback((landmarks: Point2D[] | null, level: AlertLevel) => {
    landmarksListenersRef.current.forEach((cb) => cb(landmarks, level));
  }, []);

  // Baseline calibration
  const [isCalibrating, setIsCalibrating] = useState<boolean>(false);
  const [calibrationFailed, setCalibrationFailed] = useState<boolean>(false);
  const [calibrationProgress, setCalibrationProgress] = useState<number>(0);
  const calibrationSamplesRef = useRef<BiometricSample[]>([]);
  const demoCalibrationTimerRef = useRef<number | null>(null);

  // Alert state machine & biometrics
  const stateMachineRef = useRef<FatigueAlertStateMachine>(
    new FatigueAlertStateMachine(settings.thresholds),
  );
  const liveTrackerRef = useRef<LiveBiometricTracker>(new LiveBiometricTracker());
  const lookAwayTrackerRef = useRef(new LookAwayTracker());
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const demoTickRef = useRef<number>(12);
  const brightnessCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const initialSample = useMemo(
    () => sessionRecovery.needsReview ? null : generateDemoBiometricSample('alert', 12, Date.now()),
    [sessionRecovery.needsReview],
  );
  const [currentSample, setCurrentSample] = useState<BiometricSample | null>(initialSample);
  const [alertEvaluation, setAlertEvaluation] = useState<AlertEvaluation>(() =>
    stateMachineRef.current.evaluate(initialSample, null, { bypassDwellForScenario: true }),
  );
  const [alertAcknowledgment, setAlertAcknowledgment] = useState<AlertAcknowledgment | null>(() => {
    const red = restoredSession?.activeRedIncident;
    return red?.acknowledgedAt ? { eventId: red.id, level: 'RED', acknowledgedAt: red.acknowledgedAt, note: red.ackNote } : null;
  });
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>(
    () => sessionRecovery.needsReview ? [] : createInitialDemoHistory(),
  );
  const [sessionAlertCount, setSessionAlertCount] = useState<number>(0);
  const [supportRequestCount, setSupportRequestCount] = useState<number>(0);

  // Rest & Handover unified state
  const [isResting, setIsResting] = useState<boolean>(restoredSession?.isResting ?? false);
  const [restOverlayOpen, setRestOverlayOpen] = useState<boolean>(restoredSession?.isResting ?? false);
  const [restStartedAt, setRestStartedAt] = useState<number | null>(restoredSession?.restStartedAt ?? null);
  const [restReason, setRestReason] = useState<RestLogEntry['reason']>(restoredSession?.restReason ?? 'SCHEDULED');
  const [restActiveNote, setRestActiveNote] = useState<string>(restoredSession?.restActiveNote ?? '');

  const [activeHandover, setActiveHandover] = useState<HandoverRequest | null>(restoredSession?.activeHandover ?? null);
  const [handoverRole, setHandoverRole] = useState<HandoverRole>(restoredSession?.handoverRole ?? 'OPERATOR');

  // Independent Alarm Incident Lifecycle (Separate timestamps: occurredAt, acknowledgedAt, resolvedAt)
  const [activeRedIncident, setActiveRedIncident] = useState<AlarmIncident | null>(restoredSession?.activeRedIncident ?? null);
  const [activeYellowIncident, setActiveYellowIncident] = useState<AlarmIncident | null>(null);
  const [activeGrayIncident, setActiveGrayIncident] = useState<AlarmIncident | null>(null);
  const [incidentHistory, setIncidentHistory] = useState<AlarmIncident[]>([]);

  const activeRedIncidentRef = useRef<AlarmIncident | null>(restoredSession?.activeRedIncident ?? null);
  const activeYellowIncidentRef = useRef<AlarmIncident | null>(null);
  const activeGrayIncidentRef = useRef<AlarmIncident | null>(null);

  const sessionRecoveryNotice = sessionRecovery.warning ??
    (sessionRecovery.needsReview && (activeHandover || activeRedIncident || isResting)
      ? 'Đã khôi phục phiên trước. Còn cảnh báo hoặc phiếu bàn giao chưa xử lý.'
      : null);

  useEffect(() => {
    // Preserve an unreadable snapshot until an explicit new workflow replaces it.
    if (sessionRecovery.warning && !activeHandover && !activeRedIncident && !isResting) return;
    try {
      const pending = activeHandover || activeRedIncident || isResting;
      const snapshot = pending ? parseOperationalSession({
        version: 1, savedAt: Date.now(), activeHandover, activeRedIncident, handoverRole,
        isResting, restStartedAt, restReason, restActiveNote,
      }) : null;
      persist(STORAGE_KEYS.operationalSession, snapshot);
    } catch {
      setStorageStatus(prev => ({ ...prev, lastError: 'Không lưu được trạng thái phiên hợp lệ. Hồ sơ phiên trước được giữ lại.' }));
    }
  }, [activeHandover, activeRedIncident, handoverRole, isResting, persist,
    restActiveNote, restReason, restStartedAt, sessionRecovery.warning]);

  const commitActiveRed = useCallback((inc: AlarmIncident | null) => {
    activeRedIncidentRef.current = inc;
    setActiveRedIncident(inc);
  }, []);

  const commitActiveYellow = useCallback((inc: AlarmIncident | null) => {
    activeYellowIncidentRef.current = inc;
    setActiveYellowIncident(inc);
  }, []);

  const commitActiveGray = useCallback((inc: AlarmIncident | null) => {
    activeGrayIncidentRef.current = inc;
    setActiveGrayIncident(inc);
  }, []);

  useEffect(() => {
    stateMachineRef.current.updateThresholds(settings.thresholds);
  }, [settings.thresholds]);

  const addLog = useCallback((entry: Omit<EventLogEntry, 'id' | 'timestamp'>) => {
    setEventLogs((prev) => [
      {
        ...entry,
        purpose:
          entry.purpose ??
          (entry.provenance === 'DEMO'
            ? 'DEMO'
            : isQaOrDemoTag(`${entry.title} ${entry.detail}`)
              ? 'QA'
              : 'ACADEMIC'),
        entryMethod:
          entry.entryMethod ??
          (entry.provenance === 'DEMO'
            ? 'SIMULATED'
            : entry.provenance === 'LIVE_PROTOTYPE'
              ? 'SENSOR'
              : 'MANUAL'),
        id: makeId('evt'),
        timestamp: Date.now(),
      },
      ...prev.slice(0, 139),
    ]);
  }, []);

  const resolveActiveRedIncident = useCallback(
    (reason: string, originFilter?: DataProvenance) => {
      const current = activeRedIncidentRef.current;
      if (!current) return;
      if (originFilter && current.origin !== originFilter) return;

      const resolvedAt = Date.now();
      const archived: AlarmIncident = {
        ...current,
        resolvedAt,
        resolutionReason: reason,
      };
      commitActiveRed(null);
      setIncidentHistory((prev) => [archived, ...prev.slice(0, 49)]);
      setAlertAcknowledgment((prev) => (prev?.eventId === current.id ? null : prev));
      alarmAudioManager.stopOperationalAlarm(false);

      addLog({
        category: 'ALERT',
        level: 'INFO',
        title: `Đã xử lý xong sự kiện RED (${current.id.slice(-6)})`,
        detail: `Phát sinh: ${formatTimeShort(current.occurredAt)} · ACK: ${current.acknowledgedAt ? formatTimeShort(current.acknowledgedAt) : 'Chưa ACK'} · Xử lý xong: ${formatTimeShort(resolvedAt)} · Lý do: ${reason}`,
        provenance: current.origin === 'DEMO' ? 'DEMO' : 'USER_INPUT',
      });
    },
    [addLog, commitActiveRed],
  );

  const acknowledgeCurrentAlert = useCallback(
    (note?: string) => {
      // Explicit operator ACK targets highest-priority active incident (RED > YELLOW)
      const targetRed = activeRedIncidentRef.current;
      const targetYellow = activeYellowIncidentRef.current;
      const target = targetRed ?? targetYellow;

      if (!target && alertEvaluation.level !== 'YELLOW' && alertEvaluation.level !== 'RED') {
        return;
      }

      const ackTime = Date.now();
      const targetLevel: AlertLevel = target ? target.level : alertEvaluation.level;
      const eventId = target ? target.id : makeId('inc_ack');

      if (targetRed) {
        const updated: AlarmIncident = {
          ...targetRed,
          acknowledgedAt: ackTime,
          ackNote: note || targetRed.ackNote,
        };
        commitActiveRed(updated);
      } else if (targetYellow) {
        const updated: AlarmIncident = {
          ...targetYellow,
          acknowledgedAt: ackTime,
          ackNote: note || targetYellow.ackNote,
        };
        commitActiveYellow(updated);
      }

      const ack: AlertAcknowledgment = {
        eventId,
        level: targetLevel,
        acknowledgedAt: ackTime,
        note,
      };
      setAlertAcknowledgment(ack);

      // Explicit ACK plays acknowledge.wav ONCE (never stacks) and stops repeating RED loop
      // for THIS incident while KEEPING RED risk, handover requirement, and logs active!
      alarmAudioManager.playExplicitAck(true);

      addLog({
        category: 'ALERT',
        level: 'INFO',
        title: `Đã nhận cảnh báo (ACK) ${targetLevel} — chưa hết nguy cơ`,
        detail: `Sự kiện ${eventId.slice(-6)} · Phát sinh: ${formatTimeShort(target?.occurredAt ?? ackTime)} · ACK: ${formatTimeShort(ackTime)} · Chưa xử lý xong. ${note || 'Đã dừng âm lặp của sự kiện này theo chính sách ACK; cảnh báo nguy cơ và yêu cầu bàn giao vẫn giữ nguyên.'}`,
        provenance:
          (target?.origin ?? alertEvaluation.provenance) === 'DEMO' ? 'DEMO' : 'USER_INPUT',
      });
    },
    [addLog, alertEvaluation.level, alertEvaluation.provenance, commitActiveRed, commitActiveYellow],
  );

  const resolveSelfReportedFatigue = useCallback(
    (resolutionNote?: string) => {
      if (!selfReportedFatigue) return;
      addLog({
        category: 'SELF_REPORT',
        level: 'INFO',
        title: 'Đã ghi nhận kết thúc cờ tự báo mệt mỏi',
        detail: resolutionNote || 'Người trực hoặc điều hành xác nhận đã xử lý trạng thái tự báo mệt mỏi.',
        provenance: 'USER_INPUT',
        purpose: selfReportedFatigue.purpose,
      });
      setSelfReportedFatigue(null);
    },
    [addLog, selfReportedFatigue],
  );

  const clearSelfReportedFatigue = useCallback(() => {
    setSelfReportedFatigue(null);
  }, []);

  // Stop live camera safely — stops ALL media tracks, clears video srcObject, disposes MediaPipe worker!
  const stopLiveCamera = useCallback(
    (reason?: string, options?: { keepCurrentMode?: boolean }) => {
      if (demoCalibrationTimerRef.current !== null) {
        window.clearInterval(demoCalibrationTimerRef.current);
        demoCalibrationTimerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoElRef.current) {
        videoElRef.current.srcObject = null;
      }
      setVideoStream(null);
      emitLiveLandmarks(null, 'GRAY');
      setCameraStatus('OFF');
      setIsCalibrating(false);
      setCalibrationProgress(0);
      liveTrackerRef.current.reset();
      lookAwayTrackerRef.current.reset();

      // Dispose MediaPipe engine/worker when turning off camera to release GPU/WASM resources
      mediaPipeFaceService.dispose();
      setMediaPipeStatus('IDLE');

      if (!options?.keepCurrentMode) {
        setOperationMode('STANDBY');
        setCurrentSample(null);
        stateMachineRef.current.reset('GRAY');
        setAlertEvaluation(stateMachineRef.current.evaluate(null, null));
        setTelemetryHistory((prev) => [
          ...prev.slice(-39),
          createGapPoint('LIVE_PROTOTYPE', reason ?? 'Camera đang tắt'),
        ]);
      }

      if (reason) {
        addLog({
          category: 'SYSTEM',
          level: 'GRAY',
          title: 'Đã tắt camera giám sát & giải phóng bộ nhận diện',
          detail: reason,
          provenance: 'LIVE_PROTOTYPE',
        });
      }
    },
    [addLog, emitLiveLandmarks],
  );

  // Page navigation with mobile drawer close & privacy auto-stop camera guard
  const setActivePage = useCallback(
    (page: PageId) => {
      setActivePageState(page);
      setMobileDrawerOpen(false);
      const isCameraPage = page === 'overview' || page === 'monitoring';
      if (
        !isCameraPage &&
        settings.autoStopCameraOnLeave &&
        (streamRef.current || operationMode === 'LIVE')
      ) {
        stopLiveCamera('Tự động dừng camera & giải phóng MediaPipe khi rời khu vực giám sát (bảo vệ quyền riêng tư).');
      }
    },
    [operationMode, settings.autoStopCameraOnLeave, stopLiveCamera],
  );

  // Apply a Demo Scenario and synchronize all subsystems cleanly
  const applyDemoScenarioInternal = useCallback(
    (scenario: DemoScenarioId, emitLog = true) => {
      setOperationMode('DEMO');
      setDemoScenario(scenario);
      setCameraError(null);
      stopLiveCamera(undefined, { keepCurrentMode: true });

      demoTickRef.current += 1;
      const sample = generateDemoBiometricSample(scenario, demoTickRef.current, Date.now());
      setCurrentSample(sample);

      // Strictly use ONLY demoBaseline in DEMO mode
      const evaluation = stateMachineRef.current.evaluate(sample, demoBaseline, {
        bypassDwellForScenario: true,
      });
      setAlertEvaluation(evaluation);

      if (evaluation.level === 'YELLOW' || evaluation.level === 'RED') {
        setSessionAlertCount((c) => c + 1);
      }

      setTelemetryHistory((prev) => [
        ...prev.slice(-39),
        sampleToTelemetryPoint(sample, evaluation.level),
      ]);

      // Simulated colleague/checklist auto-fill ONLY happens inside DEMO mode!
      if (scenario === 'resting') {
        const doneAt = Date.now() - 10_000;
        setActiveHandover({
          id: makeId('ho_demo'),
          createdAt: doneAt - 60_000,
          updatedAt: Date.now(),
          stage: 'RESTING',
          operatorName: 'KTV Ca đêm A (Mô phỏng)',
          stationName: 'Trạm giám sát SCADA #02 (DEMO)',
          triggerReason: 'Nghỉ ngơi phục hồi sau bàn giao hợp lệ (DEMO).',
          peerName: 'Đ/c Trần Minh B – Điều hành ca (Mô phỏng)',
          peerAcceptedAt: doneAt - 30_000,
          currentStatusNote: 'Hệ thống đang ổn định.',
          unfinishedTasksNote: 'Đã chuyển giao kiểm tra tải 03:00.',
          technicalAlertsNote: 'Đã rà soát cảm biến #04.',
          checklist: {
            currentStatusConfirmed: true,
            unfinishedTasksConfirmed: true,
            technicalAlertsChecked: true,
            receiverConfirmed: true,
          },
          completedAt: doneAt,
          provenance: 'DEMO',
          purpose: 'DEMO',
          entryMethod: 'SIMULATED',
        });
        setIsResting(true);
        setRestOverlayOpen(true);
        setRestStartedAt(Date.now());
        setRestReason('DEMO');
        setRestActiveNote('Nghỉ ngơi phục hồi trong kịch bản trình diễn DEMO (đã bàn giao mô phỏng).');
      } else {
        setIsResting(false);
        setRestOverlayOpen(false);
        setRestStartedAt(null);
      }

      if (scenario === 'peer_confirmed') {
        setSupportRequestCount((c) => Math.max(1, c + 1));
        setActiveHandover({
          id: makeId('ho_demo'),
          createdAt: Date.now() - 45_000,
          updatedAt: Date.now(),
          stage: 'CHECKLIST_IN_PROGRESS',
          operatorName: 'KTV Ca đêm A (Mô phỏng)',
          stationName: 'Trạm giám sát SCADA #02 (DEMO)',
          triggerReason: 'Cảnh báo RED (DEMO): Nhắm mắt kéo dài kết hợp gật đầu.',
          peerName: 'Đ/c Trần Minh B – Điều hành ca (Mô phỏng)',
          peerAcceptedAt: Date.now(),
          currentStatusNote: 'Hệ thống đang vận hành ổn định, chưa có sự cố khẩn cấp.',
          unfinishedTasksNote: 'Kiểm tra biểu đồ tải trạm biến áp lúc 03:00.',
          technicalAlertsNote: '1 cảnh báo bảo trì định kỳ mức thấp ở cảm biến #04.',
          checklist: {
            currentStatusConfirmed: true,
            unfinishedTasksConfirmed: false,
            technicalAlertsChecked: false,
            receiverConfirmed: true,
          },
          provenance: 'DEMO',
          purpose: 'DEMO',
          entryMethod: 'SIMULATED',
        });
      } else if (scenario === 'handover_done') {
        const doneAt = Date.now();
        resolveActiveRedIncident('Hoàn tất bàn giao trong kịch bản DEMO', 'DEMO');
        setActiveHandover({
          id: makeId('ho_demo'),
          createdAt: doneAt - 90_000,
          updatedAt: doneAt,
          stage: 'HANDOVER_COMPLETED',
          operatorName: 'KTV Ca đêm A (Mô phỏng)',
          stationName: 'Trạm giám sát SCADA #02 (DEMO)',
          triggerReason: 'Cảnh báo RED (DEMO): Chủ động bàn giao trước khi xảy ra sai sót.',
          peerName: 'Đ/c Trần Minh B – Điều hành ca (Mô phỏng)',
          peerAcceptedAt: doneAt - 40_000,
          currentStatusNote: 'Toàn bộ thông số vận hành bình thường.',
          unfinishedTasksNote: 'Đã bàn giao lịch kiểm tra tải lúc 03:00 cho người tiếp nhận.',
          technicalAlertsNote: 'Đã rà soát cảnh báo kỹ thuật cảm biến #04.',
          checklist: {
            currentStatusConfirmed: true,
            unfinishedTasksConfirmed: true,
            technicalAlertsChecked: true,
            receiverConfirmed: true,
          },
          completedAt: doneAt,
          provenance: 'DEMO',
          purpose: 'DEMO',
          entryMethod: 'SIMULATED',
        });
      } else if (scenario === 'alert' || scenario === 'resting') {
        resolveActiveRedIncident(
          scenario === 'resting'
            ? 'Đã chuyển sang nghỉ phục hồi trong kịch bản DEMO'
            : 'Chuyển sang kịch bản DEMO tỉnh táo ổn định',
          'DEMO',
        );
        if (scenario === 'alert') {
          setActiveHandover((prev) => (prev?.provenance === 'DEMO' ? null : prev));
        }
      }

      if (emitLog) {
        const meta = DEMO_SCENARIOS.find((s) => s.id === scenario);
        addLog({
          category: scenario === 'resting' ? 'REST' : 'ALERT',
          level: evaluation.level,
          title: `[DEMO] Tình huống: ${meta?.label ?? scenario}`,
          detail: meta?.description ?? evaluation.summary,
          provenance: 'DEMO',
          purpose: 'DEMO',
          entryMethod: 'SIMULATED',
        });
      }
    },
    [addLog, demoBaseline, resolveActiveRedIncident, stopLiveCamera],
  );

  const selectDemoScenario = useCallback(
    (scenario: DemoScenarioId) => {
      setAutoDemoActive(false);
      setAutoDemoPaused(false);
      applyDemoScenarioInternal(scenario, true);
    },
    [applyDemoScenarioInternal],
  );

  const switchToDemoMode = useCallback(
    (scenario: DemoScenarioId = 'alert') => {
      applyDemoScenarioInternal(scenario, true);
    },
    [applyDemoScenarioInternal],
  );

  const switchToStandby = useCallback(() => {
    setAutoDemoActive(false);
    setAutoDemoPaused(false);
    stopLiveCamera();
    addLog({
      category: 'SYSTEM',
      level: 'GRAY',
      title: 'Chuyển sang trạng thái chờ (Camera tắt)',
      detail: 'Không có tín hiệu giám sát — hệ thống hiển thị KHÔNG ĐỦ DỮ LIỆU thay vì an toàn giả.',
      provenance: 'USER_INPUT',
    });
  }, [addLog, stopLiveCamera]);

  // Demo Mode periodic heartbeat (every 2s) — strictly runs ONLY when operationMode === 'DEMO'
  useEffect(() => {
    if (operationMode !== 'DEMO') return;
    const interval = window.setInterval(() => {
      demoTickRef.current += 1;
      const sample = generateDemoBiometricSample(demoScenario, demoTickRef.current, Date.now());
      setCurrentSample(sample);
      const evaluation = stateMachineRef.current.evaluate(sample, demoBaseline, {
        bypassDwellForScenario: true,
      });
      setAlertEvaluation(evaluation);
      setTelemetryHistory((prev) => [
        ...prev.slice(-39),
        sampleToTelemetryPoint(sample, evaluation.level),
      ]);
    }, 2000);
    return () => window.clearInterval(interval);
  }, [demoBaseline, demoScenario, operationMode]);

  // Auto-Presentation Runner (8 steps, ~104 seconds)
  const applyAutoDemoStep = useCallback(
    (index: number) => {
      const step = AUTO_DEMO_STEPS[index];
      if (!step) return;
      setAutoDemoStepIndex(index);
      setAutoDemoStepElapsedSec(0);
      setActivePageState(step.targetPage);
      applyDemoScenarioInternal(step.scenario, true);

      if (step.id === 'request-support') {
        setHandoverRole('OPERATOR');
        setSupportRequestCount((c) => c + 1);
        setActiveHandover({
          id: makeId('ho_demo'),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          stage: 'AWAITING_PEER',
          operatorName: 'KTV Ca đêm A (Mô phỏng)',
          stationName: 'Trạm giám sát SCADA #02 (DEMO)',
          triggerReason: 'Cảnh báo RED (DEMO): Nhắm mắt kéo dài + PERCLOS cao + đầu cúi xuống.',
          peerName: '',
          currentStatusNote: 'Hệ thống đang vận hành bình thường, cần người thay ca tạm 15 phút.',
          unfinishedTasksNote: 'Theo dõi biểu đồ tải trạm biến áp lúc 03:00.',
          technicalAlertsNote: '1 cảnh báo bảo trì định kỳ mức thấp (cảm biến #04).',
          checklist: {
            currentStatusConfirmed: true,
            unfinishedTasksConfirmed: false,
            technicalAlertsChecked: false,
            receiverConfirmed: false,
          },
          provenance: 'DEMO',
          purpose: 'DEMO',
          entryMethod: 'SIMULATED',
        });
      } else if (step.id === 'peer-confirm-handover') {
        setHandoverRole('SUPERVISOR');
      }
    },
    [applyDemoScenarioInternal],
  );

  useEffect(() => {
    if (!autoDemoActive || autoDemoPaused) return;
    const step = AUTO_DEMO_STEPS[autoDemoStepIndex];
    if (!step) return;

    const timer = window.setInterval(() => {
      setAutoDemoStepElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= step.durationSec) {
          if (autoDemoStepIndex < AUTO_DEMO_STEPS.length - 1) {
            window.setTimeout(() => applyAutoDemoStep(autoDemoStepIndex + 1), 0);
          } else {
            setAutoDemoActive(false);
            setAutoDemoPaused(false);
          }
          return step.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [applyAutoDemoStep, autoDemoActive, autoDemoPaused, autoDemoStepIndex]);

  const startAutoDemo = useCallback(() => {
    setAutoDemoActive(true);
    setAutoDemoPaused(false);
    setDemoBarOverride(true);
    applyAutoDemoStep(0);
  }, [applyAutoDemoStep]);

  const pauseAutoDemo = useCallback(() => setAutoDemoPaused(true), []);
  const resumeAutoDemo = useCallback(() => setAutoDemoPaused(false), []);

  const nextAutoDemoStep = useCallback(() => {
    const nextIdx = Math.min(AUTO_DEMO_STEPS.length - 1, autoDemoStepIndex + 1);
    setAutoDemoActive(true);
    applyAutoDemoStep(nextIdx);
  }, [applyAutoDemoStep, autoDemoStepIndex]);

  const prevAutoDemoStep = useCallback(() => {
    const prevIdx = Math.max(0, autoDemoStepIndex - 1);
    setAutoDemoActive(true);
    applyAutoDemoStep(prevIdx);
  }, [applyAutoDemoStep, autoDemoStepIndex]);

  // Reset DEMO strictly preserves ALL group academic records, live baseline & persistent real fatigue!
  // Also cleanly clears DEMO-only incidents & audio nodes without leaving orphan sources.
  const resetDemo = useCallback(() => {
    setAutoDemoActive(false);
    setAutoDemoPaused(false);
    setAutoDemoStepIndex(0);
    setAutoDemoStepElapsedSec(0);
    setSessionResetVersion((v) => v + 1);
    setSessionAlertCount(0);
    setSupportRequestCount(0);
    resolveActiveRedIncident('Reset phiên trình diễn DEMO', 'DEMO');
    commitActiveYellow(null);
    commitActiveGray(null);
    setAlertAcknowledgment((prev) =>
      activeRedIncidentRef.current && prev?.eventId === activeRedIncidentRef.current.id ? prev : null,
    );
    alarmAudioManager.resetSessionTracking(!activeRedIncidentRef.current);
    setActiveHandover((prev) => (prev?.provenance === 'DEMO' ? null : prev));
    setSelfReportedFatigue((prev) => (prev?.purpose === 'DEMO' ? null : prev));
    setIsResting(false);
    setRestOverlayOpen(false);
    setRestStartedAt(null);
    stateMachineRef.current.reset('GREEN');
    setTelemetryHistory(createInitialDemoHistory());
    setActivePageState('overview');
    applyDemoScenarioInternal('alert', true);
  }, [applyDemoScenarioInternal, commitActiveGray, commitActiveYellow, resolveActiveRedIncident]);

  // Live Camera consent & start — strictly preserves data integrity & baseline isolation on failure!
  const requestLiveCamera = useCallback(() => {
    setCameraConsentOpen(true);
  }, []);

  const confirmCameraConsentAndStart = useCallback(async () => {
    setCameraConsentOpen(false);
    setAutoDemoActive(false);
    setAutoDemoPaused(false);
    setCameraError(null);

    // Clear DEMO-only incidents when transitioning from DEMO -> LIVE so DEMO RED never bleeds into LIVE
    resolveActiveRedIncident('Chuyển phiên từ DEMO sang Camera cục bộ', 'DEMO');
    commitActiveYellow(null);
    commitActiveGray(null);
    alarmAudioManager.resetSessionTracking(!activeRedIncidentRef.current);

    // 1. Immediately halt DEMO generator & invalidate old DEMO currentSample BEFORE requesting camera
    setOperationMode('LIVE');
    setCameraStatus('REQUESTING');
    setCurrentSample(null);
    emitLiveLandmarks(null, 'GRAY');
    stateMachineRef.current.reset('GRAY');
    setAlertEvaluation(
      stateMachineRef.current.evaluate(
        {
          timestamp: Date.now(),
          ear: 0,
          mar: 0,
          eyeClosureDurationSec: 0,
          blinkRatePerMin: 0,
          perclos: 0,
          headPose: { pitch: 0, yaw: 0, roll: 0 },
          brightness: 0,
          trackingConfidence: 0,
          faceDetected: false,
          qualityStatus: 'UNAVAILABLE',
          qualityReason: 'Đang xin quyền truy cập camera từ trình duyệt...',
          provenance: 'LIVE_PROTOTYPE',
        },
        liveBaseline,
      ),
    );
    // Keep historical DEMO samples untouched with provenance:'DEMO'; append LIVE gap marker
    setTelemetryHistory((prev) => [
      ...prev.slice(-39),
      createGapPoint('LIVE_PROTOTYPE', 'Chuyển sang camera cục bộ — đang xin quyền'),
    ]);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg =
        'Trình duyệt không hỗ trợ WebRTC getUserMedia hoặc không chạy trong ngữ cảnh bảo mật (HTTPS/localhost).';
      setOperationMode('STANDBY');
      setCameraStatus('ERROR');
      setCameraError(msg);
      setCurrentSample(null);
      setAlertEvaluation(
        stateMachineRef.current.evaluate(
          {
            timestamp: Date.now(),
            ear: 0,
            mar: 0,
            eyeClosureDurationSec: 0,
            blinkRatePerMin: 0,
            perclos: 0,
            headPose: { pitch: 0, yaw: 0, roll: 0 },
            brightness: 0,
            trackingConfidence: 0,
            faceDetected: false,
            qualityStatus: 'UNAVAILABLE',
            qualityReason: msg,
            provenance: 'LIVE_PROTOTYPE',
          },
          liveBaseline,
        ),
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      setVideoStream(stream);
      setCameraStatus('INITIALIZING');
      liveTrackerRef.current.reset();
      lookAwayTrackerRef.current.reset();

      addLog({
        category: 'SYSTEM',
        level: 'INFO',
        title: 'Đã cấp quyền Camera cục bộ',
        detail:
          'Hình ảnh chỉ xử lý trực tiếp trên trình duyệt — đang khởi tạo mô hình MediaPipe Face Landmarker cục bộ.',
        provenance: 'LIVE_PROTOTYPE',
      });

      setMediaPipeStatus('LOADING');
      try {
        await mediaPipeFaceService.initialize();
        setMediaPipeStatus('READY');
        setCameraStatus('ACTIVE');
      } catch (mpErr) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        if (videoElRef.current) {
          videoElRef.current.srcObject = null;
        }
        setVideoStream(null);
        setMediaPipeStatus('UNAVAILABLE');
        setOperationMode('STANDBY');
        setCameraStatus('ERROR');
        const reason =
          mpErr instanceof Error
            ? `Khởi tạo MediaPipe cục bộ thất bại (${mpErr.message}). Trạng thái chuyển sang KHÔNG ĐỦ DỮ LIỆU.`
            : 'MediaPipe Face Landmarker cục bộ không khởi tạo được trên môi trường này.';
        setCameraError(reason);
        setCurrentSample(null);
        stateMachineRef.current.reset('GRAY');
        setAlertEvaluation(
          stateMachineRef.current.evaluate(
            {
              timestamp: Date.now(),
              ear: 0,
              mar: 0,
              eyeClosureDurationSec: 0,
              blinkRatePerMin: 0,
              perclos: 0,
              headPose: { pitch: 0, yaw: 0, roll: 0 },
              brightness: 0,
              trackingConfidence: 0,
              faceDetected: false,
              qualityStatus: 'UNAVAILABLE',
              qualityReason: reason,
              provenance: 'LIVE_PROTOTYPE',
            },
            liveBaseline,
          ),
        );
        setTelemetryHistory((prev) => [
          ...prev.slice(-39),
          createGapPoint('LIVE_PROTOTYPE', reason),
        ]);
        addLog({
          category: 'SYSTEM',
          level: 'GRAY',
          title: 'Lỗi khởi tạo nhận diện khuôn mặt cục bộ',
          detail: reason,
          provenance: 'LIVE_PROTOTYPE',
        });
      }
    } catch (err) {
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      const reason = isDenied
        ? 'Bạn đã từ chối quyền truy cập camera. Không có dữ liệu trực tiếp — chuyển sang trạng thái KHÔNG ĐỦ DỮ LIỆU.'
        : 'Không tìm thấy thiết bị camera hoặc camera đang bị ứng dụng khác chiếm dụng.';
      setOperationMode('STANDBY');
      setCameraStatus(isDenied ? 'DENIED' : 'ERROR');
      setCameraError(reason);
      setCurrentSample(null);
      emitLiveLandmarks(null, 'GRAY');
      stateMachineRef.current.reset('GRAY');
      setAlertEvaluation(
        stateMachineRef.current.evaluate(
          {
            timestamp: Date.now(),
            ear: 0,
            mar: 0,
            eyeClosureDurationSec: 0,
            blinkRatePerMin: 0,
            perclos: 0,
            headPose: { pitch: 0, yaw: 0, roll: 0 },
            brightness: 0,
            trackingConfidence: 0,
            faceDetected: false,
            qualityStatus: 'UNAVAILABLE',
            qualityReason: reason,
            provenance: 'LIVE_PROTOTYPE',
          },
          liveBaseline,
        ),
      );
      setTelemetryHistory((prev) => [
        ...prev.slice(-39),
        createGapPoint('LIVE_PROTOTYPE', reason),
      ]);
      addLog({
        category: 'SYSTEM',
        level: 'GRAY',
        title: isDenied ? 'Người dùng từ chối quyền camera' : 'Không thể khởi động camera',
        detail: reason,
        provenance: 'LIVE_PROTOTYPE',
      });
    }
  }, [
    addLog,
    commitActiveGray,
    commitActiveYellow,
    emitLiveLandmarks,
    liveBaseline,
    resolveActiveRedIncident,
  ]);

  const attachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoElRef.current = el;
  }, []);

  // Live CV inference loop — strictly uses ONLY liveBaseline and enforces frame staleness check!
  useEffect(() => {
    if (operationMode !== 'LIVE' || cameraStatus !== 'ACTIVE' || mediaPipeStatus !== 'READY') {
      return;
    }

    let rafId = 0;
    let lastProcessedMs = 0;
    let lastFrameArrivalMs = Date.now();
    let lastUiCommitMs = 0;
    let lastHistoryPushMs = 0;
    let lastCommittedLevel: AlertLevel = stateMachineRef.current.getLevel();
    let lastQualityStatus = '';

    const estimateBrightness = (video: HTMLVideoElement): number => {
      if (!brightnessCanvasRef.current) {
        brightnessCanvasRef.current = document.createElement('canvas');
        brightnessCanvasRef.current.width = 48;
        brightnessCanvasRef.current.height = 36;
      }
      const ctx = brightnessCanvasRef.current.getContext('2d', { willReadFrequently: true });
      if (!ctx) return 120;
      ctx.drawImage(video, 0, 0, 48, 36);
      const data = ctx.getImageData(0, 0, 48, 36).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      return Math.round(sum / (48 * 36));
    };

    const tick = (perfNow: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (perfNow - lastProcessedMs < 160) return;
      lastProcessedMs = perfNow;

      const nowMs = Date.now();
      const video = videoElRef.current;

      // Freshness watchdog: if video stream stalls > 5s, invalidate sample to GRAY ("Chưa đo")
      if (!video || video.readyState < 2 || video.videoWidth === 0) {
        if (nowMs - lastFrameArrivalMs > 5000 && lastCommittedLevel !== 'GRAY') {
          lastCommittedLevel = 'GRAY';
          setCurrentSample(null);
          emitLiveLandmarks(null, 'GRAY');
          stateMachineRef.current.reset('GRAY');
          setAlertEvaluation(
            stateMachineRef.current.evaluate(
              {
                timestamp: nowMs,
                ear: 0,
                mar: 0,
                eyeClosureDurationSec: 0,
                blinkRatePerMin: 0,
                perclos: 0,
                headPose: { pitch: 0, yaw: 0, roll: 0 },
                brightness: 0,
                trackingConfidence: 0,
                faceDetected: false,
                qualityStatus: 'UNAVAILABLE',
                qualityReason: 'Tín hiệu khung hình camera bị gián đoạn quá 5 giây.',
                provenance: 'LIVE_PROTOTYPE',
              },
              liveBaseline,
            ),
          );
        }
        return;
      }

      lastFrameArrivalMs = nowMs;
      const brightness = estimateBrightness(video);
      const mpResult = mediaPipeFaceService.detect(video, perfNow);

      let ear = 0;
      let mar = 0;
      let headPose = { pitch: 0, yaw: 0, roll: 0 };
      const faceDetected = Boolean(mpResult.landmarks && mpResult.landmarks.length >= 390);

      if (faceDetected && mpResult.landmarks) {
        ear = Number(computeAverageEAR(mpResult.landmarks).toFixed(3));
        mar = Number(computeMouthAspectRatio(mpResult.landmarks).toFixed(3));
        const heuristicPose = estimateHeadPose(mpResult.landmarks);
        headPose = {
          pitch: mpResult.pitchDeg ?? heuristicPose.pitch,
          yaw: mpResult.yawDeg ?? heuristicPose.yaw,
          roll: mpResult.rollDeg ?? heuristicPose.roll,
        };
      }

      const quality = assessDetectionQuality({
        faceDetected,
        brightness,
        trackingConfidence: mpResult.confidence,
        headPose,
        thresholds: settings.thresholds,
      });

      const tracked =
        quality.status === 'GOOD'
          ? liveTrackerRef.current.update({
              now: nowMs,
              ear,
              baseline: liveBaseline,
              thresholds: settings.thresholds,
              provenance: 'LIVE_PROTOTYPE',
            })
          : { eyeClosureDurationSec: 0, blinkRatePerMin: 0, perclos: 0 };

      const sample: BiometricSample = {
        timestamp: nowMs,
        ear,
        mar,
        eyeClosureDurationSec: tracked.eyeClosureDurationSec,
        blinkRatePerMin: tracked.blinkRatePerMin,
        perclos: tracked.perclos,
        headPose,
        brightness,
        trackingConfidence: mpResult.confidence,
        faceDetected,
        qualityStatus: quality.status,
        qualityReason: quality.reason,
        lookAwaySec: lookAwayTrackerRef.current.update(
          nowMs,
          quality.status === 'GOOD' || quality.status === 'OFF_ANGLE' ? headPose.yaw : null,
          liveBaseline?.neutralYaw,
        ),
        provenance: 'LIVE_PROTOTYPE',
      };

      const prevLevel = stateMachineRef.current.getLevel();
      const evaluation = stateMachineRef.current.evaluate(sample, liveBaseline, {
        lookAwayLimitSec: settings.lookAwayAlertSec,
      });

      emitLiveLandmarks(mpResult.landmarks, evaluation.level);

      if (isCalibrating && sample.qualityStatus === 'GOOD') {
        calibrationSamplesRef.current.push(sample);
        const pct = Math.min(100, Math.round((calibrationSamplesRef.current.length / 25) * 100));
        setCalibrationProgress(pct);
        if (calibrationSamplesRef.current.length >= 25) {
          const prof = computeBaselineFromSamples(calibrationSamplesRef.current);
          if (prof && prof.provenance === 'LIVE_PROTOTYPE') {
            setLiveBaseline(prof);
            // Closure time and PERCLOS so far were judged with the old limit
            liveTrackerRef.current.reset();
            lookAwayTrackerRef.current.reset();
            addLog({
              category: 'CALIBRATION',
              level: 'INFO',
              title: 'Hoàn tất hiệu chỉnh đường cơ sở cá nhân (Camera trực tiếp)',
              detail: `EAR tỉnh táo tham chiếu: ${prof.alertEar.toFixed(3)} | Góc đầu trung tính: ${prof.neutralPitch}° (${prof.sampleCount} khung hình).`,
              provenance: 'LIVE_PROTOTYPE',
            });
          } else {
            setCalibrationFailed(true);
          }
          setIsCalibrating(false);
          calibrationSamplesRef.current = [];
        }
      }

      if (evaluation.shouldEmitNotification) {
        setSessionAlertCount((c) => c + 1);
        addLog({
          category: 'ALERT',
          level: evaluation.level,
          title:
            evaluation.cause === 'LOOK_AWAY'
              ? 'Mất tập trung: quay mặt đi'
              : `Chuyển trạng thái ${prevLevel} → ${evaluation.level}`,
          detail: evaluation.reasons.join(' '),
          provenance: 'LIVE_PROTOTYPE',
        });
      }

      const stateChanged =
        evaluation.level !== lastCommittedLevel || sample.qualityStatus !== lastQualityStatus;
      if (stateChanged || nowMs - lastUiCommitMs >= 500) {
        lastUiCommitMs = nowMs;
        lastCommittedLevel = evaluation.level;
        lastQualityStatus = sample.qualityStatus;
        setCurrentSample(sample);
        setAlertEvaluation(evaluation);
      }

      if (nowMs - lastHistoryPushMs >= 1500) {
        lastHistoryPushMs = nowMs;
        setTelemetryHistory((prev) => [
          ...prev.slice(-39),
          sampleToTelemetryPoint(sample, evaluation.level),
        ]);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    addLog,
    cameraStatus,
    emitLiveLandmarks,
    isCalibrating,
    liveBaseline,
    mediaPipeStatus,
    operationMode,
    settings.lookAwayAlertSec,
    settings.thresholds,
  ]);

  // Event-driven Incident Lifecycle & Web Audio WAV Dispatch (Rules #1–#8)
  // - GREEN: no alarm sound; clears YELLOW/GRAY incidents.
  // - YELLOW: one 2-pulse cluster, 20s cooldown, never preempts RED, never spams per render/sample.
  // - RED: interrupts YELLOW/TEST immediately, native loop=true, new incident NEVER inherits old ACK.
  // - GRAY: shown on screen but silent (sound is only for signs seen on a person); NEVER clears unresolved RED!
  const prevAlertLevelRef = useRef<AlertLevel>(alertEvaluation.level);
  const recoveredSinceRedRef = useRef(false);
  useEffect(() => {
    const lvl = alertEvaluation.level;
    const prevLvl = prevAlertLevelRef.current;
    prevAlertLevelRef.current = lvl;

    const origin: DataProvenance =
      alertEvaluation.provenance === 'LIVE_PROTOTYPE' ? 'LIVE_PROTOTYPE' : 'DEMO';
    const primaryReason = alertEvaluation.reasons[0] ?? alertEvaluation.summary;

    if (lvl === 'RED') {
      commitActiveYellow(null);
      commitActiveGray(null);

      // Open a brand-new RED incident with fresh ID & acknowledgedAt = null if none is currently open
      if (!activeRedIncidentRef.current) {
        const nowMs = Date.now();
        const inc: AlarmIncident = {
          id: makeId('inc_red'),
          level: 'RED',
          origin,
          reason: primaryReason,
          occurredAt: nowMs,
          acknowledgedAt: null,
          resolvedAt: null,
          reminderCount: 0,
          lastReminderAt: null,
        };
        commitActiveRed(inc);
        // Never inherit ACK from a previous event!
        setAlertAcknowledgment(null);

        if (!isResting) {
          alarmAudioManager.triggerRed(inc.id);
        }
      } else if (prevLvl !== 'RED') {
        let open = activeRedIncidentRef.current;
        // Signs went away and came back: the earlier ACK does not cover this new episode
        if (open.acknowledgedAt !== null && recoveredSinceRedRef.current) {
          addLog({
            category: 'ALERT',
            level: 'RED',
            title: 'Dấu hiệu RED xuất hiện lại sau khi đã ACK',
            detail: `Sự kiện ${open.id.slice(-6)} đã ACK lúc ${formatTimeShort(open.acknowledgedAt)}, cần xác nhận lại. ${primaryReason}`,
            provenance: origin,
          });
          open = { ...open, acknowledgedAt: null };
          commitActiveRed(open);
          setAlertAcknowledgment(null);
        }
        if (!isResting && open.acknowledgedAt === null) {
          alarmAudioManager.triggerRed(open.id);
        }
      }
      recoveredSinceRedRef.current = false;
      return;
    }

    if (lvl === 'YELLOW') {
      commitActiveGray(null);
      // Unresolved RED stays highest priority — YELLOW never clears or preempts RED
      if (activeRedIncidentRef.current) {
        // The open RED is silent once its signs are gone, so new signs still deserve one short cue
        if (prevLvl !== 'RED' && !isResting) {
          alarmAudioManager.triggerYellow(makeId('yel_cue'));
        }
        return;
      }

      if (!activeYellowIncidentRef.current) {
        const nowMs = Date.now();
        const inc: AlarmIncident = {
          id: makeId('inc_yel'),
          level: 'YELLOW',
          origin,
          reason: primaryReason,
          occurredAt: nowMs,
          acknowledgedAt: null,
          resolvedAt: null,
          reminderCount: 0,
          lastReminderAt: null,
        };
        commitActiveYellow(inc);
        if (!isResting) {
          alarmAudioManager.triggerYellow(inc.id);
        }
      }
      return;
    }

    if (lvl === 'GRAY') {
      commitActiveYellow(null);
      // Rule #6: If an unresolved RED exists, GRAY updates camera quality ONLY and NEVER clears RED or recovery!
      if (!activeGrayIncidentRef.current) {
        const nowMs = Date.now();
        const inc: AlarmIncident = {
          id: makeId('inc_gray'),
          level: 'GRAY',
          origin,
          reason: primaryReason,
          occurredAt: nowMs,
          acknowledgedAt: null,
          resolvedAt: null,
          reminderCount: 0,
          lastReminderAt: null,
        };
        commitActiveGray(inc);
      }
      return;
    }

    // GREEN: never plays alarm audio; clears YELLOW/GRAY incidents cleanly
    recoveredSinceRedRef.current = true;
    if (activeYellowIncidentRef.current) {
      commitActiveYellow(null);
      if (!activeRedIncidentRef.current) {
        alarmAudioManager.stopOperationalAlarm(false);
      }
    }
    if (activeGrayIncidentRef.current) {
      commitActiveGray(null);
      if (!activeRedIncidentRef.current) {
        alarmAudioManager.stopOperationalAlarm(false);
      }
    }
    setAlertAcknowledgment((prev) =>
      activeRedIncidentRef.current && prev?.eventId === activeRedIncidentRef.current.id
        ? prev
        : null,
    );
  }, [
    alertEvaluation.level,
    alertEvaluation.provenance,
    alertEvaluation.reasons,
    alertEvaluation.summary,
    addLog,
    commitActiveGray,
    commitActiveRed,
    commitActiveYellow,
    isResting,
  ]);

  // The RED sound follows the person, not the open incident: it plays only while the signs are there.
  // A head that drops out of the picture is still the same episode, so a running camera gets a short grace.
  const [redFaceLossGrace, setRedFaceLossGrace] = useState(false);
  // A head rolled to the side mid-RED reads as turned away: same grace as a lost face
  const lookingAway = alertEvaluation.cause === 'LOOK_AWAY';
  const faceLostOnLiveCamera =
    (alertEvaluation.level === 'GRAY' || lookingAway) &&
    operationMode === 'LIVE' &&
    cameraStatus === 'ACTIVE';
  const isRedNow = alertEvaluation.level === 'RED';
  useEffect(() => {
    if (isRedNow) {
      setRedFaceLossGrace(true);
      return;
    }
    if (!faceLostOnLiveCamera) {
      setRedFaceLossGrace(false);
      return;
    }
    const timer = window.setTimeout(() => setRedFaceLossGrace(false), RED_FACE_LOSS_GRACE_MS);
    return () => window.clearTimeout(timer);
  }, [isRedNow, faceLostOnLiveCamera]);
  const redSignsPresent =
    isRedNow || (faceLostOnLiveCamera && redFaceLossGrace);

  // Still turned away: repeat the short cue. The audio manager's 20 s cooldown sets the pace.
  const lookAwayAcknowledged = activeYellowIncident?.acknowledgedAt != null;
  useEffect(() => {
    if (!lookingAway || isResting || lookAwayAcknowledged) return;
    const timer = window.setInterval(
      () => alarmAudioManager.triggerYellow(makeId('away_cue')),
      2_000,
    );
    return () => window.clearInterval(timer);
  }, [isResting, lookAwayAcknowledged, lookingAway]);

  // Synchronize RED loop when audio is newly armed, unmuted, or operator enters rest
  // (NEVER cleaned up on route/theme changes — only stops per explicit policy!)
  useEffect(() => {
    if (isResting) {
      alarmAudioManager.stopOperationalAlarm(false);
      return;
    }
    if (activeRedIncident && !redSignsPresent) {
      // Silence only: the incident stays open, unacknowledged and visible until someone handles it
      alarmAudioManager.stopOperationalAlarm(false);
      return;
    }
    if (
      activeRedIncident &&
      activeRedIncident.acknowledgedAt === null &&
      activeRedIncident.resolvedAt === null &&
      audioState.armed &&
      !audioState.muted &&
      audioState.contextState === 'running'
    ) {
      alarmAudioManager.triggerRed(activeRedIncident.id);
    }
  }, [
    activeRedIncident,
    audioState.armed,
    audioState.contextState,
    audioState.muted,
    isResting,
    redSignsPresent,
  ]);

  // Configurable unresolved-RED reminder after ACK, only while the signs are still there
  useEffect(() => {
    if (
      !activeRedIncident ||
      activeRedIncident.acknowledgedAt === null ||
      activeRedIncident.resolvedAt !== null ||
      !redSignsPresent ||
      isResting ||
      settings.redReminderIntervalSec <= 0 ||
      !audioState.armed ||
      audioState.muted ||
      audioState.contextState !== 'running'
    ) {
      return;
    }

    const baseTime = Math.max(
      activeRedIncident.acknowledgedAt,
      activeRedIncident.lastReminderAt ?? 0,
    );
    const delayMs = Math.max(
      1000,
      baseTime + settings.redReminderIntervalSec * 1000 - Date.now(),
    );

    const timer = window.setTimeout(() => {
      const current = activeRedIncidentRef.current;
      if (!current || current.id !== activeRedIncident.id || current.resolvedAt !== null) return;
      const nowMs = Date.now();
      const played = alarmAudioManager.triggerRedReminder(current.id);
      if (played) {
        const updated: AlarmIncident = {
          ...current,
          reminderCount: current.reminderCount + 1,
          lastReminderAt: nowMs,
        };
        commitActiveRed(updated);
        addLog({
          category: 'ALERT',
          level: 'RED',
          title: `Nhắc lại cảnh báo RED chưa xử lý (lần #${updated.reminderCount})`,
          detail: `Sự kiện ${current.id.slice(-6)} đã ACK lúc ${formatTimeShort(current.acknowledgedAt ?? nowMs)} nhưng chưa hoàn tất xử lý/bàn giao sau ${settings.redReminderIntervalSec}s.`,
          provenance: current.origin === 'DEMO' ? 'DEMO' : 'USER_INPUT',
        });
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    activeRedIncident,
    addLog,
    audioState.armed,
    audioState.contextState,
    audioState.muted,
    commitActiveRed,
    isResting,
    redSignsPresent,
    settings.redReminderIntervalSec,
  ]);

  // Baseline calibration — strictly segregated between demoBaseline and liveBaseline!
  const startCalibration = useCallback(() => {
    if (operationMode === 'STANDBY') return;
    if (demoCalibrationTimerRef.current !== null) {
      window.clearInterval(demoCalibrationTimerRef.current);
      demoCalibrationTimerRef.current = null;
    }
    calibrationSamplesRef.current = [];
    setCalibrationProgress(0);
    setCalibrationFailed(false);
    setIsCalibrating(true);

    if (operationMode === 'DEMO') {
      let step = 0;
      demoCalibrationTimerRef.current = window.setInterval(() => {
        step += 1;
        const pct = Math.min(100, step * 20);
        setCalibrationProgress(pct);
        calibrationSamplesRef.current.push(generateDemoBiometricSample('alert', step, Date.now()));
        if (step >= 5) {
          if (demoCalibrationTimerRef.current !== null) {
            window.clearInterval(demoCalibrationTimerRef.current);
            demoCalibrationTimerRef.current = null;
          }
          const prof = computeBaselineFromSamples(calibrationSamplesRef.current);
          if (prof && prof.provenance === 'DEMO') {
            setDemoBaseline(prof);
            addLog({
              category: 'CALIBRATION',
              level: 'INFO',
              title: '[DEMO] Hoàn tất hiệu chỉnh đường cơ sở mô phỏng',
              detail: `EAR tham chiếu (DEMO): ${prof.alertEar.toFixed(3)} | Chỉ áp dụng trong chế độ DEMO, không dùng cho camera thật.`,
              provenance: 'DEMO',
              purpose: 'DEMO',
            });
          }
          setIsCalibrating(false);
          calibrationSamplesRef.current = [];
        }
      }, 450);
    }
  }, [addLog, operationMode]);

  const cancelCalibration = useCallback(() => {
    if (demoCalibrationTimerRef.current !== null) {
      window.clearInterval(demoCalibrationTimerRef.current);
      demoCalibrationTimerRef.current = null;
    }
    setIsCalibrating(false);
    setCalibrationProgress(0);
    calibrationSamplesRef.current = [];
  }, []);

  const clearBaseline = useCallback(
    (scope: 'ACTIVE' | 'LIVE' | 'DEMO' = 'ACTIVE') => {
      const target =
        scope === 'ACTIVE' ? (operationMode === 'DEMO' ? 'DEMO' : 'LIVE') : scope;
      if (target === 'DEMO') {
        setDemoBaseline(null);
        addLog({
          category: 'CALIBRATION',
          level: 'INFO',
          title: 'Đã xóa đường cơ sở mô phỏng (DEMO)',
          detail: 'Chế độ DEMO quay về sử dụng ngưỡng mặc định.',
          provenance: 'DEMO',
          purpose: 'DEMO',
        });
      } else {
        setLiveBaseline(null);
        addLog({
          category: 'CALIBRATION',
          level: 'INFO',
          title: 'Đã xóa đường cơ sở cá nhân (Camera trực tiếp)',
          detail: 'Chế độ camera thật quay về sử dụng ngưỡng thử nghiệm mặc định.',
          provenance: 'USER_INPUT',
        });
      }
    },
    [addLog, operationMode],
  );

  // Unified safety gate: full-screen Rest at the control station REQUIRES valid completed handover!
  const hasValidHandoverForRest = Boolean(
    activeHandover &&
      activeHandover.peerAcceptedAt &&
      activeHandover.peerName.trim() &&
      activeHandover.checklist.currentStatusConfirmed &&
      activeHandover.checklist.unfinishedTasksConfirmed &&
      activeHandover.checklist.technicalAlertsChecked &&
      activeHandover.checklist.receiverConfirmed &&
      (activeHandover.stage === 'HANDOVER_COMPLETED' ||
        activeHandover.stage === 'RESTING' ||
        activeHandover.stage === 'READINESS_CHECK' ||
        activeHandover.stage === 'NEEDS_MORE_REST'),
  );

  const updateRestSchedule = useCallback((config: RestScheduleConfig) => {
    setRestSchedule(config);
  }, []);

  const startRest = useCallback(
    (
      reason: RestLogEntry['reason'],
      note = '',
      options?: { allowSimulatedDemo?: boolean },
    ): { ok: boolean; error?: string } => {
      const isSimulated = reason === 'DEMO' || Boolean(options?.allowSimulatedDemo);
      if (!isSimulated && !hasValidHandoverForRest) {
        return {
          ok: false,
          error:
            'Không thể mở màn hình nghỉ toàn màn hình khi chưa bố trí đồng nghiệp tiếp nhận và xác nhận đủ 4/4 hạng mục bàn giao. Hãy gửi yêu cầu bàn giao trước.',
        };
      }

      setIsResting(true);
      setRestOverlayOpen(true);
      setRestStartedAt(Date.now());
      setRestReason(reason);
      setRestActiveNote(note);
      resolveActiveRedIncident('Đã bàn giao hợp lệ và chuyển sang nghỉ ngơi phục hồi');

      if (activeHandover && activeHandover.stage !== 'RESTING') {
        setActiveHandover({
          ...activeHandover,
          stage: 'RESTING',
          updatedAt: Date.now(),
        });
      }

      const provenance: DataProvenance = isSimulated ? 'DEMO' : 'USER_INPUT';
      addLog({
        category: 'REST',
        level: 'INFO',
        title: 'Bắt đầu phiên nghỉ ngơi phục hồi (đã có bàn giao hợp lệ)',
        detail:
          note ||
          (activeHandover?.peerName
            ? `Đã bàn giao vị trí cho ${activeHandover.peerName}. Màn hình chuyển chế độ tối giản.`
            : 'Màn hình chuyển chế độ tối giản không kích thích mạnh.'),
        provenance,
        purpose: isSimulated ? 'DEMO' : 'ACADEMIC',
      });
      return { ok: true };
    },
    [activeHandover, addLog, hasValidHandoverForRest, resolveActiveRedIncident],
  );

  const finishRest = useCallback(
    (params: FinishRestParams): { ok: boolean; recovered: boolean; error?: string } => {
      const { readinessScore, readinessConfirmed, note = '', cancelledEarly = false } = params;
      const endedAt = Date.now();
      const started = restStartedAt ?? endedAt;
      const durationSec = Math.max(1, Math.floor((endedAt - started) / 1000));
      const provenance: DataProvenance = restReason === 'DEMO' ? 'DEMO' : 'USER_INPUT';

      // Section 2: block unanswered (null) or <= 2/5 from confirming recovery!
      if (!cancelledEarly && readinessConfirmed && (readinessScore === null || readinessScore <= 2)) {
        return {
          ok: false,
          recovered: false,
          error:
            readinessScore === null
              ? 'Vui lòng chủ động chọn mức tỉnh táo từ 1 đến 5 trước khi xác nhận.'
              : `Mức tỉnh táo ${readinessScore}/5 (≤ 2/5) chưa đủ an toàn để xác nhận phục hồi. Hãy tiếp tục nghỉ thêm hoặc báo điều hành phân ca.`,
        };
      }

      const recovered =
        !cancelledEarly && readinessConfirmed && readinessScore !== null && readinessScore >= 3;

      const logItem: RestLogEntry = {
        id: makeId('rest'),
        startedAt: started,
        endedAt,
        durationSec,
        reason: restReason,
        note:
          note ||
          restActiveNote ||
          (recovered
            ? `Hoàn thành phiên nghỉ với mức tỉnh táo ${readinessScore}/5.`
            : 'Phiên nghỉ bị gián đoạn — đóng màn hình trước khi xác nhận phục hồi.'),
        readinessConfirmed: recovered,
        readinessScore: cancelledEarly ? null : readinessScore,
        recovered,
        status: recovered ? 'RECOVERED' : cancelledEarly ? 'INTERRUPTED' : 'UNCONFIRMED',
        handoverId: activeHandover?.id,
        reliefPeerName: activeHandover?.peerName || undefined,
        provenance,
        purpose: provenance === 'DEMO' ? 'DEMO' : 'ACADEMIC',
        entryMethod: provenance === 'DEMO' ? 'SIMULATED' : 'MANUAL',
      };

      setRestLogs((prev) => [logItem, ...prev]);
      setIsResting(false);
      setRestOverlayOpen(false);
      setRestStartedAt(null);

      // Section 2: ONLY reset recovery schedule clock when recovery is genuinely confirmed!
      if (recovered) {
        setConfirmedRecoveryVersion((v) => v + 1);
        setSelfReportedFatigue(null);
      }

      if (activeHandover && activeHandover.stage === 'RESTING') {
        setActiveHandover({
          ...activeHandover,
          stage: 'READINESS_CHECK',
          updatedAt: endedAt,
        });
      }

      addLog({
        category: 'REST',
        level: recovered ? 'GREEN' : 'YELLOW',
        title: recovered
          ? 'Kết thúc phiên nghỉ (Đã xác nhận phục hồi)'
          : 'Nghỉ bị gián đoạn (Chưa xác nhận phục hồi)',
        detail: recovered
          ? `Thời lượng: ${Math.floor(durationSec / 60)}p ${durationSec % 60}s · Mức tỉnh táo: ${readinessScore}/5 · Đã cập nhật mốc phục hồi.`
          : `Thời lượng: ${Math.floor(durationSec / 60)}p ${durationSec % 60}s · KHÔNG đặt lại mốc phục hồi vì chưa xác nhận đủ tỉnh táo.`,
        provenance,
        purpose: provenance === 'DEMO' ? 'DEMO' : 'ACADEMIC',
      });

      return { ok: true, recovered };
    },
    [activeHandover, addLog, restActiveNote, restReason, restStartedAt],
  );

  const selfReportFatigue = useCallback(
    (severity: 'MILD' | 'HIGH', note: string, purpose: SessionPurpose = 'ACADEMIC') => {
      const entry: SelfReportedFatigue = {
        id: makeId('sr'),
        severity,
        reportedAt: Date.now(),
        note: note.trim(),
        purpose,
      };
      setSelfReportedFatigue(entry);
      addLog({
        category: 'SELF_REPORT',
        level: severity === 'HIGH' ? 'RED' : 'YELLOW',
        title:
          severity === 'HIGH'
            ? 'Nhân viên tự báo rất buồn ngủ / mệt mỏi mức cao'
            : 'Nhân viên tự báo bắt đầu mệt mỏi',
        detail:
          note.trim() ||
          (severity === 'HIGH'
            ? 'Tạo trạng thái hành động bền vững: ưu tiên hỗ trợ & bàn giao ngay cả khi CV đang GREEN hoặc camera lỗi.'
            : 'Người trực chủ động ghi nhận tình trạng mệt mỏi để điều phối nghỉ sớm.'),
        provenance: 'USER_INPUT',
        purpose,
      });
      if (severity === 'HIGH') {
        setSupportRequestCount((c) => c + 1);
      }
    },
    [addLog],
  );

  // Handover workflow actions (Unified state machine across all pages!)
  const initiateHandover = useCallback(
    (
      triggerReason: string,
      operatorName = 'Nhân viên trực ca đêm',
      stationName = 'Phòng điều khiển trung tâm – Trạm #01',
      provenanceOverride?: DataProvenance,
      purposeOverride?: SessionPurpose,
    ) => {
      const nowMs = Date.now();
      const provenance: DataProvenance = provenanceOverride ?? 'USER_INPUT';
      const purpose: SessionPurpose =
        purposeOverride ??
        (provenance === 'DEMO'
          ? 'DEMO'
          : isQaOrDemoTag(`${triggerReason} ${operatorName}`)
            ? 'QA'
            : 'ACADEMIC');
      const req: HandoverRequest = {
        id: makeId('ho'),
        createdAt: nowMs,
        updatedAt: nowMs,
        stage: 'AWAITING_PEER',
        operatorName,
        stationName,
        triggerReason,
        peerName: '',
        currentStatusNote: '',
        unfinishedTasksNote: '',
        technicalAlertsNote: '',
        checklist: {
          currentStatusConfirmed: false,
          unfinishedTasksConfirmed: false,
          technicalAlertsChecked: false,
          receiverConfirmed: false,
        },
        readinessSelfScore: null,
        provenance,
        purpose,
        entryMethod: provenance === 'DEMO' ? 'SIMULATED' : 'MANUAL',
      };
      setActiveHandover(req);
      setSupportRequestCount((c) => c + 1);
      addLog({
        category: 'HANDOVER',
        level: 'YELLOW',
        title: 'Gửi yêu cầu hỗ trợ & bàn giao ca trực',
        detail: `Lý do: ${triggerReason}. Đang chờ đồng nghiệp/điều hành xác nhận tiếp nhận (không tự động hoàn thành).`,
        provenance,
        purpose,
      });
    },
    [addLog],
  );

  const peerAcceptHandover = useCallback(
    (peerName: string) => {
      const trimmed = peerName.trim();
      if (!trimmed || !activeHandover) return;
      const nowMs = Date.now();
      setActiveHandover({
        ...activeHandover,
        peerName: trimmed,
        peerAcceptedAt: nowMs,
        updatedAt: nowMs,
        stage: 'CHECKLIST_IN_PROGRESS',
        checklist: {
          ...activeHandover.checklist,
          receiverConfirmed: true,
        },
      });
      addLog({
        category: 'HANDOVER',
        level: 'INFO',
        title: 'Đồng nghiệp / Điều hành xác nhận tiếp nhận',
        detail: `${trimmed} đã nhận yêu cầu bàn giao. Tiến hành đối chiếu 4 hạng mục bắt buộc.`,
        provenance: activeHandover.provenance,
        purpose: activeHandover.purpose,
      });
    },
    [activeHandover, addLog],
  );

  const updateHandoverDetails = useCallback(
    (patch: {
      currentStatusNote?: string;
      unfinishedTasksNote?: string;
      technicalAlertsNote?: string;
      checklist?: Partial<HandoverChecklist>;
    }) => {
      setActiveHandover((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          updatedAt: Date.now(),
          currentStatusNote: patch.currentStatusNote ?? prev.currentStatusNote,
          unfinishedTasksNote: patch.unfinishedTasksNote ?? prev.unfinishedTasksNote,
          technicalAlertsNote: patch.technicalAlertsNote ?? prev.technicalAlertsNote,
          checklist: patch.checklist ? { ...prev.checklist, ...patch.checklist } : prev.checklist,
        };
      });
    },
    [],
  );

  const completeHandover = useCallback((): { ok: boolean; error?: string } => {
    if (!activeHandover) {
      return { ok: false, error: 'Chưa có yêu cầu bàn giao nào đang hoạt động.' };
    }
    if (!activeHandover.peerName.trim() || !activeHandover.peerAcceptedAt) {
      return {
        ok: false,
        error: 'Chưa có đồng nghiệp/điều hành xác nhận tiếp nhận. Không thể tự đánh dấu hoàn thành.',
      };
    }
    const c = activeHandover.checklist;
    if (
      !c.currentStatusConfirmed ||
      !c.unfinishedTasksConfirmed ||
      !c.technicalAlertsChecked ||
      !c.receiverConfirmed
    ) {
      return {
        ok: false,
        error:
          'Cần xác nhận đầy đủ cả 4 hạng mục trong danh sách kiểm tra bàn giao trước khi rời vị trí.',
      };
    }

    const doneAt = Date.now();
    setActiveHandover({
      ...activeHandover,
      stage: 'HANDOVER_COMPLETED',
      completedAt: doneAt,
      updatedAt: doneAt,
    });
    resolveActiveRedIncident(`Đã hoàn tất bàn giao 4/4 cho ${activeHandover.peerName}`);
    addLog({
      category: 'HANDOVER',
      level: 'GREEN',
      title: 'Đã hoàn tất bàn giao vị trí cho người tiếp nhận',
      detail: `Người tiếp nhận: ${activeHandover.peerName}. Đủ 4/4 hạng mục bàn giao — đủ điều kiện chuyển sang nghỉ ngơi phục hồi.`,
      provenance: activeHandover.provenance,
      purpose: activeHandover.purpose,
    });
    return { ok: true };
  }, [activeHandover, addLog, resolveActiveRedIncident]);

  const enterRestFromHandover = useCallback((): { ok: boolean; error?: string } => {
    if (
      !activeHandover ||
      (activeHandover.stage !== 'HANDOVER_COMPLETED' &&
        activeHandover.stage !== 'READINESS_CHECK' &&
        activeHandover.stage !== 'NEEDS_MORE_REST')
    ) {
      return {
        ok: false,
        error: 'Phiếu bàn giao chưa hoàn tất đủ 4/4 hạng mục để chuyển sang nghỉ ngơi.',
      };
    }
    return startRest(
      'HANDOVER_RECOVERY',
      `Nghỉ ngơi phục hồi sau khi bàn giao vị trí cho ${activeHandover.peerName}.`,
    );
  }, [activeHandover, startRest]);

  const enterReadinessCheck = useCallback(() => {
    if (!activeHandover) return;
    setActiveHandover({
      ...activeHandover,
      stage: 'READINESS_CHECK',
      updatedAt: Date.now(),
    });
    setIsResting(false);
    setRestOverlayOpen(false);
    setRestStartedAt(null);
  }, [activeHandover]);

  // Section 2: block unanswered (null) or <= 2/5 from returning to duty!
  const completeReadinessAndResume = useCallback(
    (score: number | null, note: string): { ok: boolean; error?: string } => {
      if (!activeHandover) {
        return { ok: false, error: 'Không có phiếu bàn giao đang chờ đánh giá lại.' };
      }
      if (score === null || !Number.isFinite(score)) {
        return {
          ok: false,
          error: 'Vui lòng tự chọn mức tỉnh táo từ 1/5 đến 5/5 trước khi xác nhận quay lại nhiệm vụ.',
        };
      }
      if (score <= 2) {
        return {
          ok: false,
          error: `Mức tỉnh táo ${score}/5 (≤ 2/5) chưa đủ điều kiện quay lại ca trực. Hãy chọn "Tiếp tục nghỉ thêm" hoặc "Báo điều hành phân ca".`,
        };
      }
      const finished: HandoverRequest = {
        ...activeHandover,
        readinessSelfScore: score,
        readinessNote: note,
        outcome: 'RESUMED',
        updatedAt: Date.now(),
      };
      setHandoverHistory((prev) => [finished, ...prev]);
      setActiveHandover(null);
      setSelfReportedFatigue(null);
      setAlertAcknowledgment(null);
      resolveActiveRedIncident(`Xác nhận sẵn sàng quay lại nhiệm vụ (${score}/5)`);
      setConfirmedRecoveryVersion((v) => v + 1);
      addLog({
        category: 'HANDOVER',
        level: 'GREEN',
        title: 'Xác nhận sẵn sàng & quay lại nhiệm vụ',
        detail: `Mức tỉnh táo tự đánh giá: ${score}/5. ${note || 'Hoàn tất chu trình bàn giao – nghỉ ngơi phục hồi.'}`,
        provenance: finished.provenance,
        purpose: finished.purpose,
      });
      return { ok: true };
    },
    [activeHandover, addLog, resolveActiveRedIncident],
  );

  // Section 2: Escalation branch when still fatigued (NEVER writes "hoàn tất an toàn"!)
  const escalateHandoverToSupervisor = useCallback(
    (score: number | null, note: string): { ok: boolean; error?: string } => {
      if (!activeHandover) {
        return { ok: false, error: 'Không có phiếu bàn giao đang mở.' };
      }
      const nowMs = Date.now();
      const escalationNote =
        note.trim() ||
        `Nhân viên vẫn còn mệt sau khi nghỉ (tự đánh giá: ${score !== null ? `${score}/5` : 'chưa đủ tỉnh táo'}) — đề nghị điều hành kéo dài thời gian nghỉ hoặc điều chuyển người thay ca.`;
      const archived: HandoverRequest = {
        ...activeHandover,
        stage: 'ESCALATED_TO_SUPERVISOR',
        readinessSelfScore: score,
        escalatedAt: nowMs,
        escalationNote,
        outcome: 'ESCALATED',
        updatedAt: nowMs,
      };
      setHandoverHistory((prev) => [archived, ...prev]);
      setActiveHandover(null);
      // Keep persistent HIGH fatigue action banner active because operator is NOT recovered!
      setSelfReportedFatigue({
        id: makeId('sr'),
        severity: 'HIGH',
        reportedAt: nowMs,
        note: escalationNote,
        purpose: archived.purpose ?? 'ACADEMIC',
      });
      addLog({
        category: 'HANDOVER',
        level: 'RED',
        title: 'Chuyển nhánh báo điều hành (Chưa đủ tỉnh táo quay lại ca)',
        detail: escalationNote,
        provenance: archived.provenance,
        purpose: archived.purpose,
      });
      return { ok: true };
    },
    [activeHandover, addLog],
  );

  // Section 2: Cancellation branch requiring explicit reason (logged & archived transparently!)
  const cancelHandover = useCallback(
    (reason: string): { ok: boolean; error?: string } => {
      if (!activeHandover) {
        return { ok: false, error: 'Không có phiếu bàn giao đang mở.' };
      }
      const trimmed = reason.trim();
      if (!trimmed) {
        return {
          ok: false,
          error: 'Vui lòng nhập lý do rõ ràng trước khi hủy yêu cầu bàn giao.',
        };
      }
      const nowMs = Date.now();
      const archived: HandoverRequest = {
        ...activeHandover,
        stage: 'CANCELLED',
        cancelReason: trimmed,
        outcome: 'CANCELLED',
        updatedAt: nowMs,
      };
      setHandoverHistory((prev) => [archived, ...prev]);
      setActiveHandover(null);
      setIsResting(false);
      setRestOverlayOpen(false);
      setRestStartedAt(null);
      addLog({
        category: 'HANDOVER',
        level: 'INFO',
        title: 'Đã hủy yêu cầu bàn giao (có ghi nhận lý do)',
        detail: `Lý do hủy: ${trimmed}`,
        provenance: archived.provenance,
        purpose: archived.purpose,
      });
      return { ok: true };
    },
    [activeHandover, addLog],
  );

  // Team Ideation, Persona/Research & Evaluation Matrix (Real user input only)
  const updateTeamMemberName = useCallback((id: string, name: string) => {
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? { ...m, name } : m)));
  }, []);

  const updateTeamMember = useCallback((id: string, patch: Partial<TeamMemberProfile>) => {
    setTeamMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const addTeamIdea = useCallback(
    (
      idea: Omit<TeamIdea, 'id' | 'createdAt' | 'provenance' | 'isDraft' | 'entryMethod'> & {
        purpose?: SessionPurpose;
      },
    ) => {
      const cleanTitle = idea.title.trim();
      const cleanCreative = idea.creativeMechanism.trim();
      const cleanPsych = idea.psychologyMechanism.trim();
      const purpose: SessionPurpose =
        idea.purpose ??
        (isQaOrDemoTag(`${cleanTitle} ${idea.memberName}`) ? 'QA' : 'ACADEMIC');

      const item: TeamIdea = {
        ...idea,
        title: cleanTitle,
        creativeMechanism: cleanCreative,
        psychologyMechanism: cleanPsych,
        isDraft: !isIdeaComplete({
          title: cleanTitle,
          creativeMechanism: cleanCreative,
          psychologyMechanism: cleanPsych,
        }),
        id: makeId('idea'),
        createdAt: Date.now(),
        provenance: 'USER_INPUT',
        purpose,
        entryMethod: 'MANUAL',
      };
      setTeamIdeas((prev) => [item, ...prev]);
    },
    [],
  );

  const updateTeamIdea = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          TeamIdea,
          | 'title'
          | 'clusterId'
          | 'memberId'
          | 'memberName'
          | 'creativeMechanism'
          | 'psychologyMechanism'
          | 'scamperTrizTag'
          | 'linkedDecisionNote'
          | 'productChangeNote'
          | 'purpose'
        >
      >,
    ) => {
      setTeamIdeas((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const next = {
            ...item,
            ...patch,
            updatedAt: Date.now(),
          };
          next.isDraft = !isIdeaComplete(next);
          return next;
        }),
      );
    },
    [],
  );

  const deleteTeamIdea = useCallback((id: string) => {
    setTeamIdeas((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // Section 4: New matrix option starts with ALL 4 scores as NULL (NEVER 2/3 & 8/12!)
  const addEvaluationOption = useCallback(
    (option: { name: string; description: string; purpose?: SessionPurpose }) => {
      const purpose: SessionPurpose =
        option.purpose ??
        (isQaOrDemoTag(`${option.name} ${option.description}`) ? 'QA' : 'ACADEMIC');
      setEvaluationOptions((prev) => [
        ...prev,
        {
          id: makeId('opt'),
          name: option.name.trim(),
          description: option.description.trim(),
          scores: {
            psychologyFit: null,
            usability: null,
            lowFalseAlarm: null,
            feasibility: null,
          },
          provenance: 'USER_INPUT',
          purpose,
          entryMethod: 'MANUAL',
        },
      ]);
    },
    [],
  );

  const updateEvaluationScore = useCallback(
    (id: string, field: keyof EvaluationOption['scores'], score: EvaluationScoreValue) => {
      setEvaluationOptions((prev) =>
        prev.map((opt) =>
          opt.id === id ? { ...opt, scores: { ...opt.scores, [field]: score } } : opt,
        ),
      );
    },
    [],
  );

  const deleteEvaluationOption = useCallback((id: string) => {
    setEvaluationOptions((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const updateEvaluationRationale = useCallback((patch: Partial<EvaluationRationale>) => {
    setEvaluationRationale((prev) => ({ ...prev, ...patch }));
  }, []);

  const addDebateEntry = useCallback((entry: Omit<GroupDebateEntry, 'id' | 'recordedAt'>) => {
    setEvaluationRationale((prev) => ({
      ...prev,
      debates: [
        { ...entry, id: makeId('deb'), recordedAt: Date.now() },
        ...(prev.debates ?? []),
      ],
    }));
  }, []);

  const deleteDebateEntry = useCallback((id: string) => {
    setEvaluationRationale((prev) => ({
      ...prev,
      debates: (prev.debates ?? []).filter((d) => d.id !== id),
    }));
  }, []);

  // User Research (Persona hypothesis vs Real Survey)
  const updateUserResearch = useCallback((patch: Partial<UserResearchData>) => {
    setUserResearch((prev) => ({ ...prev, ...patch }));
  }, []);

  const addRealSurveyFinding = useCallback(
    (finding: Omit<RealSurveyFinding, 'id' | 'recordedAt' | 'entryMethod'>) => {
      const purpose: SessionPurpose =
        finding.purpose ??
        (isQaOrDemoTag(`${finding.respondentCode} ${finding.finding}`) ? 'QA' : 'ACADEMIC');
      setUserResearch((prev) => ({
        ...prev,
        realSurveyFindings: [
          {
            ...finding,
            purpose,
            entryMethod: 'MANUAL',
            id: makeId('srv'),
            recordedAt: Date.now(),
          },
          ...prev.realSurveyFindings,
        ],
      }));
    },
    [],
  );

  const deleteRealSurveyFinding = useCallback((id: string) => {
    setUserResearch((prev) => ({
      ...prev,
      realSurveyFindings: prev.realSurveyFindings.filter((f) => f.id !== id),
    }));
  }, []);

  // Think Aloud Testing (responseTimeSec: number | null — empty NEVER becomes 0!)
  const addThinkAloudSession = useCallback(
    (
      session: Omit<ThinkAloudSession, 'id' | 'createdAt' | 'provenance' | 'entryMethod'> & {
        purpose?: SessionPurpose;
      },
    ) => {
      const purpose: SessionPurpose =
        session.purpose ??
        (isQaOrDemoTag(`${session.participantCode} ${session.taskName}`) ? 'QA' : 'ACADEMIC');
      setThinkAloudSessions((prev) => [
        {
          ...session,
          id: makeId('ta'),
          createdAt: Date.now(),
          provenance: 'USER_INPUT',
          purpose,
          entryMethod: 'MANUAL',
        },
        ...prev,
      ]);
    },
    [],
  );

  const deleteThinkAloudSession = useCallback((id: string) => {
    setThinkAloudSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const addPaperImage = useCallback((img: Omit<PaperPrototypeImage, 'id' | 'uploadedAt'>) => {
    setPaperImages((prev) => [
      ...prev.filter((p) => p.slot !== img.slot),
      {
        ...img,
        purpose: img.purpose ?? 'ACADEMIC',
        entryMethod: img.entryMethod ?? 'MANUAL',
        id: makeId('img'),
        uploadedAt: Date.now(),
      },
    ]);
  }, []);

  const deletePaperImage = useCallback((id: string) => {
    setPaperImages((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Schema-validated Profile Merge (never silently overwrites!)
  const importAcademicBundle = useCallback(
    (bundle: AcademicExportBundle, strategy: ImportMergeStrategy) => {
      let importedCount = 0;

      if (bundle.teamIdeas.length > 0) {
        setTeamIdeas((prev) => mergeById(prev, bundle.teamIdeas, strategy));
        importedCount += bundle.teamIdeas.length;
      }
      if (bundle.evaluationOptions.length > 0) {
        setEvaluationOptions((prev) => mergeById(prev, bundle.evaluationOptions, strategy));
        importedCount += bundle.evaluationOptions.length;
      }
      if (bundle.thinkAloudSessions.length > 0) {
        setThinkAloudSessions((prev) => mergeById(prev, bundle.thinkAloudSessions, strategy));
        importedCount += bundle.thinkAloudSessions.length;
      }
      if (bundle.restLogs.length > 0) {
        setRestLogs((prev) => mergeById(prev, bundle.restLogs, strategy));
        importedCount += bundle.restLogs.length;
      }
      if (bundle.handoverHistory.length > 0) {
        setHandoverHistory((prev) => mergeById(prev, bundle.handoverHistory, strategy));
        importedCount += bundle.handoverHistory.length;
      }
      if (bundle.userResearch?.realSurveyFindings?.length > 0) {
        setUserResearch((prev) => ({
          ...prev,
          realSurveyFindings: mergeById(
            prev.realSurveyFindings,
            bundle.userResearch.realSurveyFindings,
            strategy,
          ),
        }));
        importedCount += bundle.userResearch.realSurveyFindings.length;
      }
      if (bundle.paperImages.length > 0) {
        setPaperImages((prev) => mergeById(prev, bundle.paperImages, strategy));
        importedCount += bundle.paperImages.length;
      }
      if (bundle.teamMembers.length > 0) {
        setTeamMembers((prev) =>
          prev.map((m) => {
            const incoming = bundle.teamMembers.find((im) => im.id === m.id);
            if (!incoming) return m;
            if (strategy === 'OVERWRITE_DUPLICATES') return { ...m, ...incoming };
            // Fill only blank fields when skipping duplicates
            return {
              ...m,
              name: m.name.startsWith('Thành viên ') && incoming.name ? incoming.name : m.name,
              role: m.role || incoming.role || '',
              individualVote: m.individualVote || incoming.individualVote || '',
              contributionNote: m.contributionNote || incoming.contributionNote || '',
            };
          }),
        );
      }
      if (bundle.evaluationRationale) {
        setEvaluationRationale((prev) => {
          if (strategy === 'OVERWRITE_DUPLICATES') {
            return {
              ...prev,
              ...bundle.evaluationRationale,
              debates: mergeById(
                prev.debates ?? [],
                bundle.evaluationRationale.debates ?? [],
                strategy,
              ),
            };
          }
          return {
            selectedOptionName: prev.selectedOptionName || bundle.evaluationRationale.selectedOptionName,
            selectionReason: prev.selectionReason || bundle.evaluationRationale.selectionReason,
            closestRejectedOptionName:
              prev.closestRejectedOptionName ||
              bundle.evaluationRationale.closestRejectedOptionName,
            rejectionReason: prev.rejectionReason || bundle.evaluationRationale.rejectionReason,
            dissentingOpinions:
              prev.dissentingOpinions || bundle.evaluationRationale.dissentingOpinions,
            productChangesApplied:
              prev.productChangesApplied || bundle.evaluationRationale.productChangesApplied || '',
            debates: mergeById(
              prev.debates ?? [],
              bundle.evaluationRationale.debates ?? [],
              strategy,
            ),
          };
        });
      }

      addLog({
        category: 'SYSTEM',
        level: 'INFO',
        title: `Đã nhập & hợp nhất hồ sơ JSON (${importedCount} mục)`,
        detail: `Quy tắc hợp nhất: ${strategy}. Không chứa ảnh mặt/video webcam.`,
        provenance: 'USER_INPUT',
        purpose: 'ACADEMIC',
        entryMethod: 'IMPORTED',
      });

      return { ok: true, importedCount };
    },
    [addLog],
  );

  // Settings, Validated Thresholds (YELLOW < RED) & Privacy wipe
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateThresholds = useCallback(
    (patch: Partial<AppSettings['thresholds']>): { ok: boolean; errors: string[] } => {
      const validation = validatePrototypeThresholds(settings.thresholds, patch);
      if (!validation.valid) {
        return { ok: false, errors: validation.errors };
      }
      setSettings((prev) => ({
        ...prev,
        thresholds: validation.thresholds,
      }));
      return { ok: true, errors: [] };
    },
    [settings.thresholds],
  );

  const resetThresholds = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      thresholds: { ...DEFAULT_PROTOTYPE_THRESHOLDS },
    }));
  }, []);

  const wipeAllLocalData = useCallback(() => {
    stopLiveCamera();
    clearAllVigilLocalData();
    setSettings(DEFAULT_SETTINGS);
    setLiveBaseline(null);
    setDemoBaseline(null);
    setRestSchedule(DEFAULT_REST_SCHEDULE);
    setRestLogs([]);
    setHandoverHistory([]);
    setActiveHandover(null);
    setSelfReportedFatigue(null);
    setAlertAcknowledgment(null);
    commitActiveRed(null);
    commitActiveYellow(null);
    commitActiveGray(null);
    setIsResting(false);
    setRestOverlayOpen(false);
    setRestStartedAt(null);
    setTeamMembers(DEFAULT_TEAM_MEMBERS);
    setTeamIdeas([]);
    setEvaluationOptions([]);
    setEvaluationRationale(DEFAULT_EVALUATION_RATIONALE);
    setUserResearch(DEFAULT_USER_RESEARCH_DATA);
    setThinkAloudSessions([]);
    setPaperImages([]);
    setSessionAlertCount(0);
    setSupportRequestCount(0);
    setEventLogs([
      {
        id: makeId('evt'),
        timestamp: Date.now(),
        category: 'SYSTEM',
        level: 'INFO',
        title: 'Đã xóa toàn bộ dữ liệu cục bộ',
        detail:
          'Mọi nhật ký, đường cơ sở, ý tưởng và dữ liệu thử nghiệm trong trình duyệt đã được xóa sạch.',
        provenance: 'USER_INPUT',
        purpose: 'ACADEMIC',
        entryMethod: 'MANUAL',
      },
    ]);
  }, [commitActiveGray, commitActiveRed, commitActiveYellow, stopLiveCamera]);

  useEffect(() => {
    return () => {
      if (demoCalibrationTimerRef.current !== null) {
        window.clearInterval(demoCalibrationTimerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      alarmAudioManager.stopOperationalAlarm(true);
      alarmAudioManager.stopTestSound(true);
      alarmAudioManager.stopAckSound(true);
      mediaPipeFaceService.dispose();
    };
  }, []);

  const value = useMemo<VigilContextValue>(
    () => ({
      activePage,
      setActivePage,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileDrawerOpen,
      setMobileDrawerOpen,
      presentationMode,
      togglePresentationMode,
      storageStatus,
      sessionRecoveryNotice,
      operationMode,
      switchToDemoMode,
      switchToStandby,
      demoScenario,
      selectDemoScenario,
      demoBarExpanded,
      setDemoBarExpanded,
      toggleDemoBar,
      autoDemoActive,
      autoDemoPaused,
      autoDemoStepIndex,
      autoDemoStepElapsedSec,
      startAutoDemo,
      pauseAutoDemo,
      resumeAutoDemo,
      nextAutoDemoStep,
      prevAutoDemoStep,
      resetDemo,
      cameraStatus,
      cameraError,
      mediaPipeStatus,
      cameraConsentOpen,
      setCameraConsentOpen,
      requestLiveCamera,
      confirmCameraConsentAndStart,
      stopLiveCamera,
      videoStream,
      attachVideoElement,
      subscribeLiveLandmarks,
      baseline: activeBaseline,
      liveBaseline,
      demoBaseline,
      isCalibrating,
      calibrationFailed,
      calibrationProgress,
      startCalibration,
      cancelCalibration,
      clearBaseline,
      currentSample,
      alertEvaluation,
      alertAcknowledgment,
      acknowledgeCurrentAlert,
      audioState,
      enableAlarmAudio,
      disableAlarmAudio,
      setAudioMuted,
      playTestAlarm,
      stopTestAlarm,
      activeRedIncident,
      activeYellowIncident,
      activeGrayIncident,
      incidentHistory,
      resolveActiveRedIncident,
      telemetryHistory,
      sessionAlertCount,
      supportRequestCount,
      selfReportedFatigue,
      resolveSelfReportedFatigue,
      clearSelfReportedFatigue,
      eventLogs,
      addLog,
      restSchedule,
      updateRestSchedule,
      isResting,
      restOverlayOpen,
      setRestOverlayOpen,
      restStartedAt,
      restReason,
      canStartStationRest: hasValidHandoverForRest,
      startRest,
      finishRest,
      selfReportFatigue,
      restLogs,
      activeHandover,
      handoverHistory,
      handoverRole,
      setHandoverRole,
      initiateHandover,
      peerAcceptHandover,
      updateHandoverDetails,
      completeHandover,
      enterRestFromHandover,
      enterReadinessCheck,
      completeReadinessAndResume,
      escalateHandoverToSupervisor,
      cancelHandover,
      teamMembers,
      updateTeamMemberName,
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
      addThinkAloudSession,
      deleteThinkAloudSession,
      paperImages,
      addPaperImage,
      deletePaperImage,
      importAcademicBundle,
      settings,
      updateSettings,
      updateThresholds,
      resetThresholds,
      wipeAllLocalData,
    }),
    [
      acknowledgeCurrentAlert,
      activeBaseline,
      activeGrayIncident,
      activeHandover,
      activePage,
      activeRedIncident,
      activeYellowIncident,
      addDebateEntry,
      addEvaluationOption,
      addLog,
      addPaperImage,
      addRealSurveyFinding,
      addTeamIdea,
      addThinkAloudSession,
      alertAcknowledgment,
      alertEvaluation,
      attachVideoElement,
      audioState,
      autoDemoActive,
      autoDemoPaused,
      autoDemoStepElapsedSec,
      autoDemoStepIndex,
      calibrationProgress,
      cameraConsentOpen,
      cameraError,
      cameraStatus,
      cancelCalibration,
      cancelHandover,
      clearBaseline,
      clearSelfReportedFatigue,
      completeHandover,
      completeReadinessAndResume,
      confirmCameraConsentAndStart,
      currentSample,
      deleteDebateEntry,
      deleteEvaluationOption,
      deletePaperImage,
      deleteRealSurveyFinding,
      deleteTeamIdea,
      deleteThinkAloudSession,
      demoBarExpanded,
      demoBaseline,
      demoScenario,
      disableAlarmAudio,
      enableAlarmAudio,
      enterReadinessCheck,
      enterRestFromHandover,
      escalateHandoverToSupervisor,
      evaluationOptions,
      evaluationRationale,
      eventLogs,
      finishRest,
      handoverHistory,
      handoverRole,
      hasValidHandoverForRest,
      importAcademicBundle,
      incidentHistory,
      initiateHandover,
      isCalibrating,
      calibrationFailed,
      isResting,
      liveBaseline,
      mediaPipeStatus,
      mobileDrawerOpen,
      nextAutoDemoStep,
      operationMode,
      paperImages,
      pauseAutoDemo,
      peerAcceptHandover,
      playTestAlarm,
      presentationMode,
      prevAutoDemoStep,
      requestLiveCamera,
      resetDemo,
      resetThresholds,
      resolveActiveRedIncident,
      resolveSelfReportedFatigue,
      restLogs,
      restOverlayOpen,
      restReason,
      restSchedule,
      restStartedAt,
      resumeAutoDemo,
      selectDemoScenario,
      selfReportFatigue,
      selfReportedFatigue,
      sessionAlertCount,
      sessionRecoveryNotice,
      setActivePage,
      setAudioMuted,
      setDemoBarExpanded,
      settings,
      sidebarCollapsed,
      startAutoDemo,
      startCalibration,
      startRest,
      stopLiveCamera,
      stopTestAlarm,
      storageStatus,
      subscribeLiveLandmarks,
      supportRequestCount,
      switchToDemoMode,
      switchToStandby,
      teamIdeas,
      teamMembers,
      telemetryHistory,
      thinkAloudSessions,
      toggleDemoBar,
      togglePresentationMode,
      updateEvaluationRationale,
      updateEvaluationScore,
      updateHandoverDetails,
      updateRestSchedule,
      updateSettings,
      updateTeamIdea,
      updateTeamMember,
      updateTeamMemberName,
      updateThresholds,
      updateUserResearch,
      userResearch,
      videoStream,
      wipeAllLocalData,
    ],
  );

  return (
    <VigilContext.Provider value={value}>
      <VigilClockProvider
        isResting={isResting}
        restStartedAt={restStartedAt}
        operationMode={operationMode}
        workIntervalMin={restSchedule.workIntervalMin}
        confirmedRecoveryVersion={confirmedRecoveryVersion}
        sessionResetVersion={sessionResetVersion}
      >
        {children}
      </VigilClockProvider>
    </VigilContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useVigil(): VigilContextValue {
  const ctx = useContext(VigilContext);
  if (!ctx) {
    throw new Error('useVigil must be used within a VigilProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export const IDEATION_CLUSTERS: {
  id: IdeationClusterId;
  number: number;
  title: string;
  description: string;
}[] = [
  {
    id: 'early_detection',
    number: 1,
    title: 'Phát hiện sớm',
    description: 'Nhận diện đa chỉ báo hành vi, sinh lý và đường cơ sở cá nhân.',
  },
  {
    id: 'alert_tuning',
    number: 2,
    title: 'Điều chỉnh cảnh báo',
    description: 'Phân cấp trạng thái, giảm báo nhầm, không gây giật mình và giải thích lý do.',
  },
  {
    id: 'fatigue_prevention',
    number: 3,
    title: 'Phòng ngừa mệt mỏi',
    description: 'Quản lý nhịp ca trực, lịch nghỉ linh hoạt và tự báo mệt mỏi sớm.',
  },
  {
    id: 'rest_handover',
    number: 4,
    title: 'Nghỉ ngơi & Bàn giao',
    description: 'Phối hợp đồng nghiệp tiếp nhận, danh sách kiểm tra 4 hạng mục và đánh giá lại.',
  },
  {
    id: 'trust_safety_privacy',
    number: 5,
    title: 'Tin cậy, An toàn & Quyền riêng tư',
    description: 'Trạng thái GRAY chống an toàn giả, xử lý cục bộ không lưu ảnh khuôn mặt.',
  },
];
