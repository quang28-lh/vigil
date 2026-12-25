/**
 * VIGIL Industrial Simulation Web Audio Alarm Manager (Singleton).
 *
 * Provenance & Scope:
 * - Uses original procedurally synthesized WAV assets in `/audio/` (PCM16 mono 48 kHz):
 *   - caution_yellow.wav (1.4s, two 800Hz pulses, loop=false, 20s cooldown)
 *   - warning_red_loop.wav (1.8s, six alternating 620/950Hz pulses + silence, native loop=true)
 *   - data_loss_gray.wav (0.8s, short descending 480/390Hz equipment-status cue, loop=false)
 *   - acknowledge.wav (0.4s, short 780/1040Hz explicit operator ACK cue, loop=false)
 * - NEVER uses VIGIL_Alarm_Preview.mp3.
 * - NOT a factory recording and NOT IEC/ISA/SCADA-certified.
 *
 * Web Audio Best Practices:
 * - Single shared AudioContext & single master GainNode across the entire SPA.
 * - Preloads & decodes WAV assets ONCE into AudioBuffer cache (never per camera frame/render).
 * - Strict autoplay compliance: starts NOT_ENABLED until explicit user activation ("Bật âm cảnh báo" / "Thử âm").
 * - Native AudioBufferSourceNode.loop = true for RED (no overlapping setInterval loops).
 * - Short 15ms gain ramps on volume changes & stops to eliminate pops/clicks without delaying RED.
 * - Tracks and stops/disconnects every AudioNode cleanly; handles suspended/interrupted context & background tabs.
 */
import type {
  AlarmSoundId,
  AudioAlarmStyle,
  AudioManagerSnapshot,
  AudioRuntimeStatus,
} from '../types/vigil';

export const ALARM_WAV_FILES: Record<AlarmSoundId, string> = {
  YELLOW: 'audio/caution_yellow.wav',
  RED: 'audio/warning_red_loop.wav',
  GRAY: 'audio/data_loss_gray.wav',
  ACK: 'audio/acknowledge.wav',
};

export const YELLOW_COOLDOWN_MS = 20_000;
export const DEFAULT_MASTER_GAIN = 0.35;
const GAIN_RAMP_SEC = 0.015; // 15ms click-free ramp — zero noticeable RED delay

const SOUND_PRIORITY: Record<Exclude<AlarmSoundId, 'ACK'>, number> = {
  GRAY: 1,
  YELLOW: 2,
  RED: 3,
};

interface ActiveChannel {
  id: AlarmSoundId;
  eventId?: string;
  priority: number;
  stop: (immediate?: boolean) => void;
}

type SnapshotListener = (snapshot: AudioManagerSnapshot) => void;

function resolveAssetUrl(relativePath: string): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, '')}`;
}

export interface AlarmAudioManagerDeps {
  createAudioContext?: () => AudioContext | null;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
}

export class AlarmAudioManager {
  private ctx: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private buffers = new Map<AlarmSoundId, AudioBuffer>();
  private loadPromise: Promise<boolean> | null = null;

  private armed = false;
  private loading = false;
  private muted = false;
  private masterGain = DEFAULT_MASTER_GAIN;
  private profile: AudioAlarmStyle = 'INDUSTRIAL_SIM';
  private lastError: string | null = null;
  private backgroundSuspended = false;

  private activeOperational: ActiveChannel | null = null;
  private activeAck: ActiveChannel | null = null;
  private activeTest: ActiveChannel | null = null;

  private lastYellowPlayedAt = 0;
  private lastYellowEventId: string | null = null;
  private lastGrayEventId: string | null = null;
  private activeRedEventId: string | null = null;

  private listeners = new Set<SnapshotListener>();
  private visibilityListenerAttached = false;
  private contextListenerAttached = false;

  private readonly createAudioContextFn: () => AudioContext | null;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => number;

  // Cached snapshot reference for React useSyncExternalStore stability
  private cachedSnapshot: AudioManagerSnapshot;

  constructor(deps: AlarmAudioManagerDeps = {}) {
    this.createAudioContextFn =
      deps.createAudioContext ??
      (() => {
        if (typeof window === 'undefined') return null;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        return new AudioCtx();
      });
    this.fetchFn = deps.fetchFn ?? ((...args) => globalThis.fetch(...args));
    this.nowFn = deps.nowFn ?? (() => Date.now());
    this.cachedSnapshot = this.computeSnapshot();
  }

  public subscribe = (listener: SnapshotListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): AudioManagerSnapshot => this.cachedSnapshot;

  private emit(): void {
    this.cachedSnapshot = this.computeSnapshot();
    this.listeners.forEach((fn) => fn(this.cachedSnapshot));
  }

  private computeSnapshot(): AudioManagerSnapshot {
    const contextState: AudioContextState | 'unavailable' = this.ctx ? this.ctx.state : 'unavailable';
    const loadedSounds = Array.from(this.buffers.keys());
    const buffersLoaded = loadedSounds.length === 4;

    let status: AudioRuntimeStatus = 'NOT_ENABLED';
    if (this.lastError) {
      status = 'ERROR';
    } else if (this.loading) {
      status = 'LOADING';
    } else if (!this.armed) {
      status = 'NOT_ENABLED';
    } else if (contextState === 'suspended' || (contextState as string) === 'interrupted') {
      status = 'AUTOPLAY_BLOCKED';
    } else if (this.muted) {
      status = 'MUTED';
    } else if (this.activeOperational || this.activeTest || this.activeAck) {
      status = 'PLAYING';
    } else if (contextState === 'running' && (buffersLoaded || this.profile === 'CLASSROOM_GENTLE')) {
      status = 'READY';
    } else {
      status = 'AUTOPLAY_BLOCKED';
    }

    const activeMode: 'OPERATIONAL' | 'TEST' | null = this.activeOperational
      ? 'OPERATIONAL'
      : this.activeTest
        ? 'TEST'
        : null;
    const activeSound: AlarmSoundId | null =
      this.activeOperational?.id ?? this.activeTest?.id ?? this.activeAck?.id ?? null;

    return {
      armed: this.armed,
      muted: this.muted,
      status,
      activeSound,
      activeMode,
      contextState,
      buffersLoaded,
      loadedSounds,
      masterGain: this.masterGain,
      profile: this.profile,
      lastError: this.lastError,
      backgroundSuspended: this.backgroundSuspended,
    };
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.ctx.state !== 'closed') {
      return this.ctx;
    }
    try {
      const created = this.createAudioContextFn();
      if (!created) {
        this.lastError = 'Trình duyệt không hỗ trợ Web Audio API.';
        this.emit();
        return null;
      }
      this.ctx = created;
      this.masterGainNode = created.createGain();
      const targetGain = this.muted ? 0 : this.masterGain;
      this.masterGainNode.gain.setValueAtTime(targetGain, created.currentTime);
      this.masterGainNode.connect(created.destination);

      if (!this.contextListenerAttached && typeof created.addEventListener === 'function') {
        created.addEventListener('statechange', this.handleContextStateChange);
        this.contextListenerAttached = true;
      }
      this.attachVisibilityListener();
      return created;
    } catch (err) {
      this.lastError =
        err instanceof Error ? `Không thể khởi tạo AudioContext: ${err.message}` : 'Không thể khởi tạo AudioContext.';
      this.emit();
      return null;
    }
  }

  private attachVisibilityListener(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.visibilityListenerAttached = true;
  }

  private handleContextStateChange = (): void => {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      if (typeof document !== 'undefined' && document.hidden) {
        this.backgroundSuspended = true;
      }
    } else if (this.ctx.state === 'running') {
      this.backgroundSuspended = false;
    }
    this.emit();
  };

  private handleVisibilityChange = (): void => {
    if (!this.armed || !this.ctx) return;
    if (document.hidden) {
      if (this.ctx.state !== 'running') {
        this.backgroundSuspended = true;
        this.emit();
      }
    } else if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          this.backgroundSuspended = this.ctx?.state !== 'running';
          this.emit();
        })
        .catch(() => {
          this.backgroundSuspended = true;
          this.emit();
        });
    }
  };

  /** Preload and decode all 4 WAV buffers ONCE */
  public async preloadBuffers(): Promise<boolean> {
    if (this.buffers.size === 4) return true;
    if (this.loadPromise) return this.loadPromise;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.loading = true;
    this.lastError = null;
    this.emit();

    this.loadPromise = (async () => {
      try {
        const entries = Object.entries(ALARM_WAV_FILES) as [AlarmSoundId, string][];
        await Promise.all(
          entries.map(async ([soundId, relPath]) => {
            if (this.buffers.has(soundId)) return;
            const url = resolveAssetUrl(relPath);
            const res = await this.fetchFn(url);
            if (!res.ok) {
              throw new Error(`Không tải được tệp ${relPath} (HTTP ${res.status})`);
            }
            const arrayBuf = await res.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
            this.buffers.set(soundId, decoded);
          }),
        );
        this.lastError = null;
        return true;
      } catch (err) {
        this.lastError =
          err instanceof Error
            ? `Lỗi nạp/giải mã âm thanh WAV: ${err.message}`
            : 'Lỗi nạp hoặc giải mã bộ âm thanh WAV.';
        return false;
      } finally {
        this.loading = false;
        this.loadPromise = null;
        this.emit();
      }
    })();

    return this.loadPromise;
  }

  /**
   * Explicit user gesture entry point ("Bật âm cảnh báo" / "Thử âm").
   * Never lies about readiness if browser keeps AudioContext suspended or decode fails.
   */
  public async enableAudio(): Promise<AudioManagerSnapshot> {
    this.lastError = null;
    const ctx = this.ensureContext();
    if (!ctx) {
      return this.getSnapshot();
    }

    this.armed = true;

    try {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        await ctx.resume();
      }
    } catch {
      // Browser blocked autoplay — status check below reports AUTOPLAY_BLOCKED honestly
    }

    if (ctx.state !== 'running') {
      this.emit();
      return this.getSnapshot();
    }

    this.backgroundSuspended = false;
    await this.preloadBuffers();
    this.applyMasterGain(this.muted ? 0 : this.masterGain);
    this.emit();
    return this.getSnapshot();
  }

  /** Disable audio explicitly (stops all channels and disarms until re-enabled) */
  public disableAudio(): void {
    this.stopOperationalAlarm(true);
    this.stopTestSound(true);
    this.stopAckSound(true);
    this.armed = false;
    this.activeRedEventId = null;
    this.emit();
  }

  /** Global Mute toggle — audio control ONLY, NEVER ACK, NEVER clears RED! */
  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.applyMasterGain(0);
      this.stopOperationalAlarm(false);
      this.stopTestSound(false);
      this.stopAckSound(false);
    } else {
      this.applyMasterGain(this.masterGain);
    }
    this.emit();
  }

  /** Set software master gain (0.0 .. 1.0) with short click-free ramp */
  public setMasterGain(gain: number): void {
    const clamped = Number.isFinite(gain) ? Math.max(0, Math.min(1, gain)) : DEFAULT_MASTER_GAIN;
    this.masterGain = clamped;
    if (!this.muted) {
      this.applyMasterGain(clamped);
    }
    this.emit();
  }

  /** Switch profile between INDUSTRIAL_SIM (WAV pack) and CLASSROOM_GENTLE (soft sine) */
  public setProfile(profile: AudioAlarmStyle): void {
    if (this.profile === profile) return;
    const prevOperational = this.activeOperational;
    this.profile = profile;
    // Stop test sound cleanly on profile switch; keep operational event id intact for caller resync
    this.stopTestSound(false);
    if (prevOperational && prevOperational.id === 'RED' && prevOperational.eventId) {
      const eventId = prevOperational.eventId;
      this.stopOperationalAlarm(false);
      this.activeRedEventId = null;
      if (this.armed && !this.muted) {
        this.triggerRed(eventId);
      }
    }
    this.emit();
  }

  private applyMasterGain(target: number): void {
    if (!this.ctx || !this.masterGainNode) return;
    const now = this.ctx.currentTime;
    try {
      this.masterGainNode.gain.cancelScheduledValues(now);
      this.masterGainNode.gain.setValueAtTime(this.masterGainNode.gain.value, now);
      this.masterGainNode.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, target)), now + GAIN_RAMP_SEC);
    } catch {
      this.masterGainNode.gain.value = target;
    }
  }

  private canProduceAudio(): boolean {
    if (!this.armed || this.muted || !this.ctx || !this.masterGainNode) return false;
    if (this.ctx.state !== 'running') {
      this.emit();
      return false;
    }
    return true;
  }

  /** Play a decoded WAV buffer with click-free stop and guaranteed node disconnect */
  private startBufferPlayback(
    soundId: AlarmSoundId,
    loop: boolean,
    onEnded?: () => void,
  ): ActiveChannel['stop'] | null {
    if (!this.ctx || !this.masterGainNode) return null;
    const buffer = this.buffers.get(soundId);
    if (!buffer) return null;

    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;

    const channelGain = ctx.createGain();
    const now = ctx.currentTime;
    // Immediate onset for RED (no sluggish fade-in), tiny 4ms anti-click edge for others
    if (soundId === 'RED') {
      channelGain.gain.setValueAtTime(1.0, now);
    } else {
      channelGain.gain.setValueAtTime(0.001, now);
      channelGain.gain.linearRampToValueAtTime(1.0, now + 0.004);
    }

    source.connect(channelGain);
    channelGain.connect(this.masterGainNode);

    let stopped = false;
    const cleanup = () => {
      try {
        source.disconnect();
      } catch {
        // already disconnected
      }
      try {
        channelGain.disconnect();
      } catch {
        // already disconnected
      }
    };

    source.onended = () => {
      cleanup();
      if (!stopped) {
        stopped = true;
        onEnded?.();
      }
    };

    source.start(now);

    return (immediate = false) => {
      if (stopped) return;
      stopped = true;
      source.onended = null;
      const stopNow = ctx.currentTime;
      try {
        if (immediate) {
          source.stop(stopNow);
          cleanup();
        } else {
          channelGain.gain.cancelScheduledValues(stopNow);
          channelGain.gain.setValueAtTime(channelGain.gain.value, stopNow);
          channelGain.gain.linearRampToValueAtTime(0.0001, stopNow + GAIN_RAMP_SEC);
          source.stop(stopNow + GAIN_RAMP_SEC + 0.005);
          if (typeof window !== 'undefined') {
            window.setTimeout(cleanup, 40);
          } else {
            cleanup();
          }
        }
      } catch {
        cleanup();
      }
    };
  }

  /** Optional soft classroom sine profile (shares the SAME AudioContext & master GainNode!) */
  private startGentlePlayback(
    soundId: AlarmSoundId,
    loop: boolean,
    onEnded?: () => void,
  ): ActiveChannel['stop'] | null {
    if (!this.ctx || !this.masterGainNode) return null;
    const ctx = this.ctx;
    const channelGain = ctx.createGain();
    channelGain.gain.setValueAtTime(0.65, ctx.currentTime);
    channelGain.connect(this.masterGainNode);

    let stopped = false;
    let activeOscs: OscillatorNode[] = [];
    let activeEnvGains: GainNode[] = [];
    let loopTimer: number | null = null;

    const scheduleCluster = () => {
      if (stopped) return;
      const now = ctx.currentTime + 0.005;
      const notes =
        soundId === 'YELLOW'
          ? [
              { offset: 0, freq: 523.25, dur: 0.45, peak: 0.45 },
              { offset: 0.25, freq: 659.25, dur: 0.55, peak: 0.5 },
            ]
          : soundId === 'RED'
            ? [
                { offset: 0, freq: 659.25, dur: 0.35, peak: 0.65 },
                { offset: 0.26, freq: 783.99, dur: 0.35, peak: 0.7 },
                { offset: 0.52, freq: 659.25, dur: 0.45, peak: 0.65 },
              ]
            : soundId === 'GRAY'
              ? [
                  { offset: 0, freq: 440, dur: 0.22, peak: 0.38 },
                  { offset: 0.2, freq: 370, dur: 0.3, peak: 0.34 },
                ]
              : [{ offset: 0, freq: 740, dur: 0.2, peak: 0.35 }];

      notes.forEach((n) => {
        const env = ctx.createGain();
        env.connect(channelGain);
        env.gain.setValueAtTime(0.0001, now + n.offset);
        env.gain.linearRampToValueAtTime(n.peak, now + n.offset + 0.06);
        env.gain.exponentialRampToValueAtTime(0.0001, now + n.offset + n.dur);

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        osc.connect(env);
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.02);
        activeOscs.push(osc);
        activeEnvGains.push(env);
      });

      const clusterMs = soundId === 'RED' ? 1800 : soundId === 'YELLOW' ? 900 : 560;
      if (loop) {
        loopTimer = window.setTimeout(() => {
          activeOscs = [];
          activeEnvGains = [];
          scheduleCluster();
        }, clusterMs);
      } else {
        loopTimer = window.setTimeout(() => {
          if (!stopped) {
            stopped = true;
            try {
              channelGain.disconnect();
            } catch {
              // ignore
            }
            onEnded?.();
          }
        }, clusterMs);
      }
    };

    scheduleCluster();

    return (immediate = false) => {
      if (stopped) return;
      stopped = true;
      if (loopTimer !== null) {
        window.clearTimeout(loopTimer);
        loopTimer = null;
      }
      const stopNow = ctx.currentTime;
      try {
        if (!immediate) {
          channelGain.gain.cancelScheduledValues(stopNow);
          channelGain.gain.setValueAtTime(channelGain.gain.value, stopNow);
          channelGain.gain.linearRampToValueAtTime(0.0001, stopNow + GAIN_RAMP_SEC);
        }
        activeOscs.forEach((o) => {
          try {
            o.stop(immediate ? stopNow : stopNow + GAIN_RAMP_SEC + 0.005);
            o.disconnect();
          } catch {
            // ignore
          }
        });
        activeEnvGains.forEach((g) => {
          try {
            g.disconnect();
          } catch {
            // ignore
          }
        });
        channelGain.disconnect();
      } catch {
        // ignore
      }
      activeOscs = [];
      activeEnvGains = [];
    };
  }

  private playInternal(
    soundId: AlarmSoundId,
    loop: boolean,
    onEnded?: () => void,
  ): ActiveChannel['stop'] | null {
    if (this.profile === 'CLASSROOM_GENTLE') {
      return this.startGentlePlayback(soundId, loop, onEnded);
    }
    if (this.buffers.has(soundId)) {
      return this.startBufferPlayback(soundId, loop, onEnded);
    }
    // If buffers failed to load, NEVER silently pretend WAV played — surface error honestly
    if (!this.lastError) {
      this.lastError = `Tệp âm thanh ${soundId} chưa được nạp vào bộ nhớ đệm.`;
    }
    this.emit();
    return null;
  }

  /**
   * Trigger operational RED (highest priority).
   * - Interrupts any YELLOW/GRAY/TEST immediately.
   * - NEVER blocked by YELLOW cooldown.
   * - Uses native AudioBufferSourceNode.loop = true (no duplicate overlapping RED loops!).
   */
  public triggerRed(eventId: string, options?: { forceRestart?: boolean }): boolean {
    if (!this.canProduceAudio()) return false;
    // Prevent duplicate overlapping RED loops for the same active RED incident!
    if (
      !options?.forceRestart &&
      this.activeOperational?.id === 'RED' &&
      this.activeRedEventId === eventId
    ) {
      return true;
    }

    this.stopTestSound(true);
    this.stopOperationalAlarm(true);

    const stopFn = this.playInternal('RED', true, () => {
      if (this.activeOperational?.eventId === eventId) {
        this.activeOperational = null;
        this.activeRedEventId = null;
        this.emit();
      }
    });
    if (!stopFn) return false;

    this.activeRedEventId = eventId;
    this.activeOperational = {
      id: 'RED',
      eventId,
      priority: SOUND_PRIORITY.RED,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  /**
   * Play a single non-looping unresolved-RED reminder pulse (after ACK if reminder policy is enabled).
   */
  public triggerRedReminder(eventId: string): boolean {
    if (!this.canProduceAudio()) return false;
    if (this.activeOperational?.id === 'RED') return false;
    this.stopTestSound(true);
    this.stopOperationalAlarm(false);

    const stopFn = this.playInternal('RED', false, () => {
      if (this.activeOperational?.eventId === `rem_${eventId}`) {
        this.activeOperational = null;
        this.emit();
      }
    });
    if (!stopFn) return false;

    this.activeOperational = {
      id: 'RED',
      eventId: `rem_${eventId}`,
      priority: SOUND_PRIORITY.RED,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  /**
   * Trigger operational YELLOW (one 2-pulse cluster, 20-second cooldown, never preempts RED).
   */
  public triggerYellow(eventId: string): boolean {
    if (!this.canProduceAudio()) return false;
    if (this.activeOperational && this.activeOperational.priority >= SOUND_PRIORITY.RED) {
      return false;
    }

    const now = this.nowFn();
    if (
      this.lastYellowEventId === eventId ||
      (this.lastYellowPlayedAt > 0 && now - this.lastYellowPlayedAt < YELLOW_COOLDOWN_MS)
    ) {
      return false;
    }

    this.stopTestSound(true);
    this.stopOperationalAlarm(false);

    const stopFn = this.playInternal('YELLOW', false, () => {
      if (this.activeOperational?.eventId === eventId) {
        this.activeOperational = null;
        this.emit();
      }
    });
    if (!stopFn) return false;

    this.lastYellowPlayedAt = now;
    this.lastYellowEventId = eventId;
    this.activeOperational = {
      id: 'YELLOW',
      eventId,
      priority: SOUND_PRIORITY.YELLOW,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  /**
   * Trigger operational GRAY once for a new camera/data fault.
   * ONLY plays when NO higher-priority active audible event (RED/YELLOW) and NO unresolved RED exists.
   */
  public triggerGray(eventId: string, hasHigherPriorityActive: boolean): boolean {
    if (!this.canProduceAudio()) return false;
    if (hasHigherPriorityActive) return false;
    if (this.activeOperational && this.activeOperational.priority >= SOUND_PRIORITY.YELLOW) {
      return false;
    }
    if (this.lastGrayEventId === eventId) return false;

    this.stopTestSound(true);
    this.stopOperationalAlarm(false);

    const stopFn = this.playInternal('GRAY', false, () => {
      if (this.activeOperational?.eventId === eventId) {
        this.activeOperational = null;
        this.emit();
      }
    });
    if (!stopFn) return false;

    this.lastGrayEventId = eventId;
    this.activeOperational = {
      id: 'GRAY',
      eventId,
      priority: SOUND_PRIORITY.GRAY,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  /**
   * Explicit operator ACK sound: plays ONCE only on explicit user acknowledgement,
   * never stacks/layers, and stops the active repeating RED/YELLOW audio for the acknowledged event.
   */
  public playExplicitAck(stopCurrentOperationalLoop = true): boolean {
    if (stopCurrentOperationalLoop) {
      this.stopOperationalAlarm(false);
      this.activeRedEventId = null;
    }
    if (!this.canProduceAudio()) {
      this.emit();
      return false;
    }

    // Stop any previous ACK sound immediately so ACK never layers
    this.stopAckSound(true);

    const stopFn = this.playInternal('ACK', false, () => {
      this.activeAck = null;
      this.emit();
    });
    if (!stopFn) return false;

    this.activeAck = {
      id: 'ACK',
      priority: 0,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  /**
   * Audition/Test a sound level without triggering any operational alert, log, or handover.
   * Explicit user click also arms & preloads Web Audio cleanly.
   */
  public async playTestSound(soundId: AlarmSoundId): Promise<boolean> {
    const snap = await this.enableAudio();
    if (snap.status === 'ERROR' || snap.status === 'AUTOPLAY_BLOCKED') {
      return false;
    }
    if (this.muted) {
      this.emit();
      return false;
    }
    // Never override an active higher-priority operational RED alarm with a test click
    if (this.activeOperational?.id === 'RED') {
      return false;
    }

    // Stop any lower-priority finishing operational cue & previous test cue so test audio never overlaps
    this.stopOperationalAlarm(true);
    this.stopTestSound(true);
    const shouldLoop = soundId === 'RED';
    const stopFn = this.playInternal(soundId, shouldLoop, () => {
      if (this.activeTest?.id === soundId) {
        this.activeTest = null;
        this.emit();
      }
    });
    if (!stopFn) return false;

    this.activeTest = {
      id: soundId,
      priority: 0,
      stop: stopFn,
    };
    this.emit();
    return true;
  }

  public stopTestSound(immediate = false): void {
    if (!this.activeTest) return;
    const ch = this.activeTest;
    this.activeTest = null;
    ch.stop(immediate);
    this.emit();
  }

  public stopOperationalAlarm(immediate = false): void {
    if (!this.activeOperational) return;
    const ch = this.activeOperational;
    this.activeOperational = null;
    if (ch.id === 'RED') {
      this.activeRedEventId = null;
    }
    ch.stop(immediate);
    this.emit();
  }

  public stopAckSound(immediate = false): void {
    if (!this.activeAck) return;
    const ch = this.activeAck;
    this.activeAck = null;
    ch.stop(immediate);
    this.emit();
  }

  /** Reset cooldown tracking for a fresh DEMO session without leaving orphan audio nodes */
  public resetSessionTracking(stopActiveOperational = true): void {
    if (stopActiveOperational) {
      this.stopOperationalAlarm(false);
    }
    this.stopTestSound(false);
    this.lastYellowPlayedAt = 0;
    this.lastYellowEventId = null;
    this.lastGrayEventId = null;
    this.activeRedEventId = null;
    this.emit();
  }

  public clearError(): void {
    this.lastError = null;
    this.emit();
  }
}

export const alarmAudioManager = new AlarmAudioManager();
