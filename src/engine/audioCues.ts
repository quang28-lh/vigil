/**
 * Compatibility facade forwarding to the singleton `alarmAudioManager`.
 * All audio playback now uses the single shared AudioContext, single master GainNode,
 * and preloaded WAV buffers in `/public/audio/`.
 */
import type { AlarmSoundId, AudioAlarmStyle } from '../types/vigil';
import { alarmAudioManager } from './alarmAudioManager';

export type { AudioAlarmStyle };

export function unlockAudioContext(): void {
  // Intentionally no-op for passive page interactions; explicit activation must call enableAlarmAudio().
}

export async function enableAlarmAudio() {
  return alarmAudioManager.enableAudio();
}

export function stopActiveAlarmSounds(): void {
  alarmAudioManager.stopOperationalAlarm(false);
  alarmAudioManager.stopTestSound(false);
  alarmAudioManager.stopAckSound(false);
}

export function playAlertSound(
  level: AlarmSoundId,
  volume?: number,
  style?: AudioAlarmStyle,
): void {
  if (typeof volume === 'number') alarmAudioManager.setMasterGain(volume);
  if (style) alarmAudioManager.setProfile(style);
  void alarmAudioManager.playTestSound(level);
}

export const playGentleCue = playAlertSound;
