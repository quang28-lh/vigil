import type { AlarmIncident, HandoverRequest, HandoverRole, RestLogEntry } from '../types/vigil';
import { STORAGE_KEYS } from './storage';

export interface OperationalSession {
  version: 1;
  savedAt: number;
  activeHandover: HandoverRequest | null;
  activeRedIncident: AlarmIncident | null;
  handoverRole: HandoverRole;
  restStartedAt: number | null;
  isResting: boolean;
  restReason: RestLogEntry['reason'];
  restActiveNote: string;
}

export interface SessionRecovery {
  session: OperationalSession | null;
  needsReview: boolean;
  warning: string | null;
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string';
const time = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;
const nullableTime = (value: unknown) => value === null || time(value);
const origins = ['DEMO', 'LIVE_PROTOTYPE', 'USER_INPUT'];
const stages = ['IDLE', 'RISK_DETECTED', 'SUPPORT_REQUESTED', 'AWAITING_PEER',
  'CHECKLIST_IN_PROGRESS', 'HANDOVER_COMPLETED', 'RESTING', 'READINESS_CHECK', 'NEEDS_MORE_REST'];
const restReasons = ['SCHEDULED', 'EARLY_REQUEST', 'SELF_REPORT_FATIGUE', 'HANDOVER_RECOVERY', 'DEMO'];

function parseHandover(value: unknown): HandoverRequest | null {
  if (value === null) return null;
  if (!record(value) || !record(value.checklist)) throw new Error('handover');
  for (const key of ['id', 'operatorName', 'stationName', 'triggerReason', 'peerName',
    'currentStatusNote', 'unfinishedTasksNote', 'technicalAlertsNote']) {
    if (!text(value[key])) throw new Error(key);
  }
  if (!value.id || !time(value.createdAt) || !time(value.updatedAt) || value.outcome !== undefined ||
      !stages.includes(String(value.stage)) || !origins.includes(String(value.provenance))) throw new Error('handover');
  const checklist = value.checklist;
  for (const key of ['currentStatusConfirmed', 'unfinishedTasksConfirmed', 'technicalAlertsChecked', 'receiverConfirmed']) {
    if (typeof checklist[key] !== 'boolean') throw new Error('checklist');
  }
  if (value.peerAcceptedAt !== undefined && !time(value.peerAcceptedAt)) throw new Error('peer');
  if (value.completedAt !== undefined && !time(value.completedAt)) throw new Error('completion');
  if (value.readinessSelfScore !== undefined && value.readinessSelfScore !== null &&
      !(Number.isInteger(value.readinessSelfScore) && Number(value.readinessSelfScore) >= 1 && Number(value.readinessSelfScore) <= 5)) throw new Error('readiness');
  if (value.readinessNote !== undefined && !text(value.readinessNote)) throw new Error('note');
  if (value.purpose !== undefined && !['ACADEMIC', 'QA', 'DEMO'].includes(String(value.purpose))) throw new Error('purpose');
  if (value.entryMethod !== undefined && !['MANUAL', 'IMPORTED', 'SIMULATED', 'SENSOR'].includes(String(value.entryMethod))) throw new Error('method');
  const request = value as unknown as HandoverRequest;
  if (['HANDOVER_COMPLETED', 'RESTING', 'READINESS_CHECK', 'NEEDS_MORE_REST'].includes(request.stage) &&
      (!request.peerName.trim() || !request.peerAcceptedAt || !request.completedAt ||
       !Object.values(checklist).every(v => v === true))) throw new Error('incomplete handover');
  // Explicit field allowlist: never restore/persist media or arbitrary imported properties.
  return {
    id: request.id, createdAt: request.createdAt, updatedAt: request.updatedAt, stage: request.stage,
    operatorName: request.operatorName, stationName: request.stationName, triggerReason: request.triggerReason,
    peerName: request.peerName, peerAcceptedAt: request.peerAcceptedAt,
    currentStatusNote: request.currentStatusNote, unfinishedTasksNote: request.unfinishedTasksNote,
    technicalAlertsNote: request.technicalAlertsNote,
    checklist: { currentStatusConfirmed: request.checklist.currentStatusConfirmed,
      unfinishedTasksConfirmed: request.checklist.unfinishedTasksConfirmed,
      technicalAlertsChecked: request.checklist.technicalAlertsChecked, receiverConfirmed: request.checklist.receiverConfirmed },
    completedAt: request.completedAt, readinessSelfScore: request.readinessSelfScore ?? null,
    readinessNote: request.readinessNote, provenance: request.provenance, purpose: request.purpose,
    entryMethod: request.entryMethod,
  };
}

function parseRed(value: unknown): AlarmIncident | null {
  if (value === null) return null;
  if (!record(value) || !text(value.id) || !value.id || value.level !== 'RED' ||
      !origins.includes(String(value.origin)) || !text(value.reason) || !time(value.occurredAt) ||
      !nullableTime(value.acknowledgedAt) || value.resolvedAt !== null ||
      !Number.isInteger(value.reminderCount) || Number(value.reminderCount) < 0 ||
      !nullableTime(value.lastReminderAt) || (value.ackNote !== undefined && !text(value.ackNote))) throw new Error('incident');
  const red = value as unknown as AlarmIncident;
  return { id: red.id, level: 'RED', origin: red.origin, reason: red.reason, occurredAt: red.occurredAt,
    acknowledgedAt: red.acknowledgedAt, ackNote: red.ackNote, resolvedAt: null,
    reminderCount: red.reminderCount, lastReminderAt: red.lastReminderAt };
}

export function parseOperationalSession(value: unknown): OperationalSession {
  if (!record(value) || value.version !== 1 || !time(value.savedAt) ||
      !['OPERATOR', 'SUPERVISOR'].includes(String(value.handoverRole)) ||
      typeof value.isResting !== 'boolean' || !nullableTime(value.restStartedAt) ||
      !restReasons.includes(String(value.restReason)) || !text(value.restActiveNote)) throw new Error('session');
  const handover = parseHandover(value.activeHandover);
  const red = parseRed(value.activeRedIncident);
  if (value.isResting && (!time(value.restStartedAt) ||
      (handover ? handover.stage !== 'RESTING' : value.restReason !== 'DEMO'))) throw new Error('rest');
  if (handover?.stage === 'RESTING' && !value.isResting) throw new Error('rest');
  return {
    version: 1, savedAt: value.savedAt, activeHandover: handover, activeRedIncident: red,
    handoverRole: value.handoverRole as HandoverRole, isResting: value.isResting,
    restStartedAt: value.isResting ? value.restStartedAt as number : null,
    restReason: value.restReason as RestLogEntry['reason'], restActiveNote: value.restActiveNote,
  };
}

export function loadOperationalSession(): SessionRecovery {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.operationalSession);
    if (!raw || raw === 'null') return { session: null, needsReview: false, warning: null };
    const session = parseOperationalSession(JSON.parse(raw));
    if (!session.activeHandover && !session.activeRedIncident && !session.isResting) {
      return { session: null, needsReview: false, warning: null };
    }
    return { session, needsReview: true, warning: null };
  } catch {
    return { session: null, needsReview: true,
      warning: 'Không đọc được hồ sơ phiên trước. Dữ liệu gốc được giữ lại; hãy kiểm tra phiên bàn giao trước khi bắt đầu phiên mới.' };
  }
}
