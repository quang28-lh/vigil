export type PageId =
  | 'overview'
  | 'monitoring'
  | 'alerts'
  | 'rest'
  | 'handover'
  | 'psychology'
  | 'ideation'
  | 'testing'
  | 'reports'
  | 'settings'
  | 'about';

export type AlertLevel = 'GREEN' | 'YELLOW' | 'RED' | 'GRAY';

export type DataProvenance = 'DEMO' | 'LIVE_PROTOTYPE' | 'USER_INPUT';

/** Distinguishes real course work from software QA runs and presentation DEMO */
export type SessionPurpose = 'ACADEMIC' | 'QA' | 'DEMO';

/** How a record was produced */
export type EntryMethod = 'MANUAL' | 'IMPORTED' | 'SIMULATED' | 'SENSOR';

export type OperationMode = 'DEMO' | 'LIVE' | 'STANDBY';

export type CameraStatus =
  | 'OFF'
  | 'REQUESTING'
  | 'INITIALIZING'
  | 'ACTIVE'
  | 'DENIED'
  | 'ERROR'
  | 'OCCLUDED';

export type MediaPipeEngineStatus = 'IDLE' | 'LOADING' | 'READY' | 'UNAVAILABLE';

export type DetectionQualityStatus =
  | 'GOOD'
  | 'LOW_LIGHT'
  | 'OCCLUDED'
  | 'NO_FACE'
  | 'OFF_ANGLE'
  | 'UNAVAILABLE';

export interface HeadPose {
  pitch: number; // degrees: negative = chin down / nodding
  yaw: number;   // degrees: left/right turn
  roll: number;  // degrees: tilt
}

export interface BiometricSample {
  timestamp: number;
  ear: number;                 // Eye Aspect Ratio (typically ~0.28-0.36 open, <0.20 closed)
  mar: number;                 // Mouth Aspect Ratio (>0.55 yawning)
  eyeClosureDurationSec: number;
  blinkRatePerMin: number;
  perclos: number;             // 0..100 (%) unvalidated research prototype indicator
  headPose: HeadPose;
  brightness: number;          // 0..255 frame luminance estimate
  trackingConfidence: number;  // 0..1 face landmark tracking confidence (NOT measured drowsiness accuracy)
  faceDetected: boolean;
  qualityStatus: DetectionQualityStatus;
  qualityReason?: string;
  /** How long the head has been turned away from the station (live camera only) */
  lookAwaySec?: number;
  provenance: DataProvenance;
}

export interface TelemetryPoint {
  timeLabel: string;
  timestamp: number;
  ear: number | null;
  mar: number | null;
  perclos: number | null;
  closureSec: number | null;
  isGap: boolean;
  gapReason?: string;
  level: AlertLevel;
  provenance: DataProvenance;
}

export interface SelfReportedFatigue {
  id: string;
  severity: 'MILD' | 'HIGH';
  reportedAt: number;
  note: string;
  purpose: SessionPurpose;
  resolvedAt?: number;
  resolutionNote?: string;
}

export interface AlertAcknowledgment {
  eventId: string;
  level: AlertLevel;
  acknowledgedAt: number;
  note?: string;
}

export type AlarmSoundId = 'YELLOW' | 'RED' | 'GRAY' | 'ACK';

export type AudioRuntimeStatus =
  | 'NOT_ENABLED'
  | 'LOADING'
  | 'READY'
  | 'PLAYING'
  | 'MUTED'
  | 'AUTOPLAY_BLOCKED'
  | 'ERROR';

export interface AudioManagerSnapshot {
  armed: boolean;
  muted: boolean;
  status: AudioRuntimeStatus;
  activeSound: AlarmSoundId | null;
  activeMode: 'OPERATIONAL' | 'TEST' | null;
  contextState: AudioContextState | 'unavailable';
  buffersLoaded: boolean;
  loadedSounds: AlarmSoundId[];
  masterGain: number;
  profile: AudioAlarmStyle;
  lastError: string | null;
  backgroundSuspended: boolean;
}

export interface AlarmIncident {
  id: string;
  level: 'YELLOW' | 'RED' | 'GRAY';
  origin: DataProvenance;
  reason: string;
  occurredAt: number;
  acknowledgedAt: number | null;
  ackNote?: string;
  resolvedAt: number | null;
  resolutionReason?: string;
  reminderCount: number;
  lastReminderAt: number | null;
}

export interface BaselineProfile {
  calibratedAt: number;
  alertEar: number;
  alertMar: number;
  neutralPitch: number;
  /** Missing in baselines saved before v4.2.0 */
  neutralYaw?: number;
  baselineBlinkRate: number;
  sampleCount: number;
  /** Strictly isolated: DEMO baseline is NEVER used in LIVE mode, and vice versa */
  provenance: 'DEMO' | 'LIVE_PROTOTYPE';
}

export interface PrototypeThresholds {
  earClosureRatioOfBaseline: number;
  earAbsoluteFallback: number;
  marYawnThreshold: number;
  yellowClosureSec: number;
  redClosureSec: number;
  yellowPerclosPct: number;
  redPerclosPct: number;
  headNodPitchDeg: number;
  lowLightBrightness: number;
  minTrackingConfidence: number;
  smoothingAlpha: number;
  yellowDwellMs: number;
  redDwellMs: number;
  yellowCooldownMs: number;
}

export interface AlertEvaluation {
  level: AlertLevel;
  /** Set when the alert is about attention, not about signs of fatigue */
  cause?: 'LOOK_AWAY';
  title: string;
  summary: string;
  reasons: string[];
  recommendedAction: string;
  activeIndicatorsCount: number;
  smoothedEar: number;
  smoothedPerclos: number;
  smoothedMar: number;
  suppressedYellowCount: number;
  isCooldownActive: boolean;
  shouldEmitNotification: boolean;
  dataQualityReason?: string;
  provenance: DataProvenance;
  evaluatedAt: number;
}

export interface EventLogEntry {
  id: string;
  timestamp: number;
  category: 'ALERT' | 'HANDOVER' | 'REST' | 'SYSTEM' | 'CALIBRATION' | 'SELF_REPORT';
  level: AlertLevel | 'INFO';
  title: string;
  detail: string;
  provenance: DataProvenance;
  purpose?: SessionPurpose;
  entryMethod?: EntryMethod;
}

export type DemoScenarioId =
  | 'alert'
  | 'fatigue_signs'
  | 'high_risk'
  | 'camera_occluded'
  | 'false_alarm'
  | 'peer_confirmed'
  | 'handover_done'
  | 'resting';

export interface AutoDemoStep {
  index: number;
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  targetPage: PageId;
  scenario: DemoScenarioId;
  narration: string;
  psychologyNote: string;
}

export interface RestScheduleConfig {
  workIntervalMin: number;
  suggestedBreakMin: number;
  reminderBeforeMin: number;
  presetLabel: string;
}

export interface RestLogEntry {
  id: string;
  startedAt: number;
  endedAt?: number;
  durationSec: number;
  reason: 'SCHEDULED' | 'EARLY_REQUEST' | 'SELF_REPORT_FATIGUE' | 'HANDOVER_RECOVERY' | 'DEMO';
  note: string;
  readinessConfirmed?: boolean;
  readinessScore?: number | null;
  recovered?: boolean;
  status?: 'RECOVERED' | 'INTERRUPTED' | 'UNCONFIRMED';
  handoverId?: string;
  reliefPeerName?: string;
  provenance: DataProvenance;
  purpose?: SessionPurpose;
  entryMethod?: EntryMethod;
}

export type HandoverStage =
  | 'IDLE'
  | 'RISK_DETECTED'
  | 'SUPPORT_REQUESTED'
  | 'AWAITING_PEER'
  | 'CHECKLIST_IN_PROGRESS'
  | 'HANDOVER_COMPLETED'
  | 'RESTING'
  | 'READINESS_CHECK'
  | 'NEEDS_MORE_REST'
  | 'ESCALATED_TO_SUPERVISOR'
  | 'CANCELLED';

export type HandoverOutcome = 'RESUMED' | 'ESCALATED' | 'CANCELLED';

export type HandoverRole = 'OPERATOR' | 'SUPERVISOR';

export interface HandoverChecklist {
  currentStatusConfirmed: boolean;
  unfinishedTasksConfirmed: boolean;
  technicalAlertsChecked: boolean;
  receiverConfirmed: boolean;
}

export interface HandoverRequest {
  id: string;
  createdAt: number;
  updatedAt: number;
  stage: HandoverStage;
  operatorName: string;
  stationName: string;
  triggerReason: string;
  peerName: string;
  peerAcceptedAt?: number;
  currentStatusNote: string;
  unfinishedTasksNote: string;
  technicalAlertsNote: string;
  checklist: HandoverChecklist;
  completedAt?: number;
  readinessSelfScore?: number | null; // 1..5 or null (never defaults to 4/5)
  readinessNote?: string;
  outcome?: HandoverOutcome;
  cancelReason?: string;
  escalatedAt?: number;
  escalationNote?: string;
  provenance: DataProvenance;
  purpose?: SessionPurpose;
  entryMethod?: EntryMethod;
}

export type IdeationClusterId =
  | 'early_detection'
  | 'alert_tuning'
  | 'fatigue_prevention'
  | 'rest_handover'
  | 'trust_safety_privacy';

export interface TeamMemberProfile {
  id: string;
  name: string;
  role: string;
  individualVote: string;
  contributionNote: string;
}

export interface TeamIdea {
  id: string;
  memberId: string;
  memberName: string;
  clusterId: IdeationClusterId;
  title: string;
  /** Must be filled for a complete idea; empty string allowed for saved draft only */
  creativeMechanism: string;
  /** Must be filled for a complete idea; empty string allowed for saved draft only */
  psychologyMechanism: string;
  scamperTrizTag?: string;
  linkedDecisionNote?: string;
  productChangeNote?: string;
  isDraft?: boolean;
  createdAt: number;
  updatedAt?: number;
  provenance: DataProvenance;
  purpose: SessionPurpose;
  entryMethod: EntryMethod;
}

export type EvaluationScoreValue = 1 | 2 | 3 | null;

export interface EvaluationOption {
  id: string;
  name: string;
  description: string;
  scores: {
    psychologyFit: EvaluationScoreValue;
    usability: EvaluationScoreValue;
    lowFalseAlarm: EvaluationScoreValue;
    feasibility: EvaluationScoreValue;
  };
  provenance: DataProvenance;
  purpose: SessionPurpose;
  entryMethod: EntryMethod;
}

export interface GroupDebateEntry {
  id: string;
  topic: string;
  viewpointA: string;
  viewpointB: string;
  resolution: string;
  recordedAt: number;
  purpose: SessionPurpose;
}

export interface EvaluationRationale {
  selectedOptionName: string;
  selectionReason: string;
  closestRejectedOptionName: string;
  rejectionReason: string;
  dissentingOpinions: string;
  productChangesApplied?: string;
  debates?: GroupDebateEntry[];
}

export interface RealSurveyFinding {
  id: string;
  respondentCode: string;
  shiftContext: string;
  finding: string;
  recordedAt: number;
  purpose: SessionPurpose;
  entryMethod: EntryMethod;
}

export interface UserResearchData {
  personaHypothesis: string;
  edgeCases: string[];
  problemReframingBefore: string;
  problemReframingAfter: string;
  realSurveyFindings: RealSurveyFinding[];
}

export interface ThinkAloudSession {
  id: string;
  createdAt: number;
  participantCode: string;
  prototypeVersion: 'V1' | 'V2' | 'PAPER';
  taskName: string;
  /** Null when not measured — UI shows "Chưa đo", CSV exports empty cell (NEVER 0) */
  responseTimeSec: number | null;
  alertUnderstanding: string;
  chosenAction: string;
  confusionPoints: string;
  participantFeedback: string;
  proposedChanges: string;
  furtherVerificationNeeded: string;
  linkedIdeaOrDecision?: string;
  provenance: 'USER_INPUT';
  purpose: SessionPurpose;
  entryMethod: EntryMethod;
}

export interface PaperPrototypeImage {
  id: string;
  slot: 'BEFORE' | 'AFTER';
  fileName: string;
  caption: string;
  dataUrl: string;
  uploadedAt: number;
  purpose?: SessionPurpose;
  entryMethod?: EntryMethod;
}

export type AudioAlarmStyle = 'INDUSTRIAL_SIM' | 'CLASSROOM_GENTLE';

export interface AppSettings {
  theme: 'dark' | 'light';
  showLandmarks: boolean;
  /** True only when user explicitly muted global audio output (separate from ACK & armed state) */
  audioCueEnabled: boolean;
  /** Software master gain 0.0..1.0 (default 0.35 — NOT calibrated acoustic dB SPL) */
  audioVolume: number;
  audioStyle: AudioAlarmStyle;
  /** Optional unresolved-RED audible reminder interval in seconds (0 = off, e.g. 30/60/120) */
  redReminderIntervalSec: number;
  /** Seconds the head may stay turned away before a short cue (0 = off) */
  lookAwayAlertSec: number;
  audioConfigVersion?: number;
  autoStopCameraOnLeave: boolean;
  thresholds: PrototypeThresholds;
}

export interface StorageStatus {
  lastSavedAt: number | null;
  lastError: string | null;
}
