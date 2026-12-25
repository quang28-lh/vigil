/// <reference types="node" />
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  ALARM_WAV_FILES,
  AlarmAudioManager,
  DEFAULT_MASTER_GAIN,
  YELLOW_COOLDOWN_MS,
  alarmAudioManager,
} from '../engine/alarmAudioManager';
import App from '../App';

interface MockSourceRecord {
  buffer: AudioBuffer | null;
  loop: boolean;
  started: boolean;
  stopped: boolean;
  disconnected: boolean;
  onended: (() => void) | null;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
}

function createMockAudioEnvironment(options?: {
  initialState?: AudioContextState;
  resumeSucceeds?: boolean;
  fetchFails?: boolean;
}) {
  let ctxState: AudioContextState = options?.initialState ?? 'suspended';
  const sources: MockSourceRecord[] = [];
  const gainNodes: Array<{
    gain: {
      value: number;
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      cancelScheduledValues: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  }> = [];

  const mockCtx = {
    get state() {
      return ctxState;
    },
    currentTime: 0,
    destination: {},
    addEventListener: vi.fn(),
    resume: vi.fn(async () => {
      if (options?.resumeSucceeds !== false) {
        ctxState = 'running';
      }
    }),
    decodeAudioData: vi.fn(async (buf: ArrayBuffer) => {
      return {
        duration: 1.4,
        length: buf.byteLength,
        sampleRate: 48000,
        numberOfChannels: 1,
      } as unknown as AudioBuffer;
    }),
    createGain: vi.fn(() => {
      const node = {
        gain: {
          value: 1,
          setValueAtTime: vi.fn((v: number) => {
            node.gain.value = v;
          }),
          linearRampToValueAtTime: vi.fn((v: number) => {
            node.gain.value = v;
          }),
          cancelScheduledValues: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gainNodes.push(node);
      return node;
    }),
    createBufferSource: vi.fn(() => {
      const rec: MockSourceRecord = {
        buffer: null,
        loop: false,
        started: false,
        stopped: false,
        disconnected: false,
        onended: null,
        connect: vi.fn(),
        disconnect: vi.fn(() => {
          rec.disconnected = true;
        }),
        start: vi.fn(() => {
          rec.started = true;
        }),
        stop: vi.fn(() => {
          rec.stopped = true;
        }),
      };
      sources.push(rec);
      return rec;
    }),
  } as unknown as AudioContext;

  const fetchFn = vi.fn(async () => {
    if (options?.fetchFails) {
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) } as Response;
    }
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => new ArrayBuffer(64),
    } as Response;
  }) as unknown as typeof fetch;

  return { mockCtx, sources, gainNodes, fetchFn, setState: (s: AudioContextState) => (ctxState = s) };
}

describe('VIGIL Industrial Simulation WAV Asset Mapping', () => {
  it('keeps all four original alarm-pack recordings byte-for-byte unchanged', () => {
    const originalHashes = {
      'acknowledge.wav': 'b3288b9a9733a3222a87d0fa66a96701c935a3a8e052e2acbd3a30c66a88cae4',
      'caution_yellow.wav': '9934c2a54e9dd9a718eb2e492d209a630f422a934dac450aec56e5aea6ba309f',
      'data_loss_gray.wav': 'fd7759dcf0795519925a2134285a3dfba104da9a059bf7bf083cd517384100a5',
      'warning_red_loop.wav': '02d3e9c1b64b9183777d98ff139832054aacd8ad314acf0362f16a0b1dfaf23f',
    };
    for (const [file, sha] of Object.entries(originalHashes)) {
      expect(createHash('sha256').update(readFileSync(`public/audio/${file}`)).digest('hex')).toBe(sha);
    }
  });
  it('maps exactly 4 individual WAV assets and never references VIGIL_Alarm_Preview.mp3', () => {
    expect(ALARM_WAV_FILES).toEqual({
      YELLOW: 'audio/caution_yellow.wav',
      RED: 'audio/warning_red_loop.wav',
      GRAY: 'audio/data_loss_gray.wav',
      ACK: 'audio/acknowledge.wav',
    });
    for (const relPath of Object.values(ALARM_WAV_FILES)) {
      expect(relPath.endsWith('.wav')).toBe(true);
      expect(relPath).not.toContain('Preview');
    }
  });
});

describe('Mandatory AlarmAudioManager Behavioral & Web Audio Checks', () => {
  it('1. Does NOT auto-play before interaction; explicit enable preloads 4 WAVs ONCE; honestly reports autoplay block & decode errors', async () => {
    const env = createMockAudioEnvironment({ initialState: 'suspended', resumeSucceeds: true });
    let createdCount = 0;
    const mgr = new AlarmAudioManager({
      createAudioContext: () => {
        createdCount += 1;
        return env.mockCtx;
      },
      fetchFn: env.fetchFn,
    });

    // Before explicit activation: NOT_ENABLED, zero AudioContext/source created, triggerRed refused
    expect(mgr.getSnapshot().status).toBe('NOT_ENABLED');
    expect(mgr.getSnapshot().masterGain).toBe(DEFAULT_MASTER_GAIN);
    expect(mgr.triggerRed('red_before_arm')).toBe(false);
    expect(createdCount).toBe(0);
    expect(env.sources).toHaveLength(0);

    // Explicit enable creates SINGLE AudioContext and fetches 4 WAVs ONCE
    const snap = await mgr.enableAudio();
    expect(snap.status).toBe('READY');
    expect(snap.buffersLoaded).toBe(true);
    expect(createdCount).toBe(1);
    expect(env.fetchFn).toHaveBeenCalledTimes(4);

    // Calling enableAudio again does NOT refetch or create another AudioContext
    await mgr.enableAudio();
    expect(createdCount).toBe(1);
    expect(env.fetchFn).toHaveBeenCalledTimes(4);

    // Suspended autoplay block is reported honestly as AUTOPLAY_BLOCKED (never faked READY)
    const blockedEnv = createMockAudioEnvironment({ initialState: 'suspended', resumeSucceeds: false });
    const blockedMgr = new AlarmAudioManager({
      createAudioContext: () => blockedEnv.mockCtx,
      fetchFn: blockedEnv.fetchFn,
    });
    const blockedSnap = await blockedMgr.enableAudio();
    expect(blockedSnap.status).toBe('AUTOPLAY_BLOCKED');

    // Fetch/decode failure is reported honestly as ERROR
    const errEnv = createMockAudioEnvironment({ initialState: 'running', fetchFails: true });
    const errMgr = new AlarmAudioManager({
      createAudioContext: () => errEnv.mockCtx,
      fetchFn: errEnv.fetchFn,
    });
    const errSnap = await errMgr.enableAudio();
    expect(errSnap.status).toBe('ERROR');
    expect(errSnap.lastError).toBeTruthy();
  });

  it('2 & 3. YELLOW plays once with 20s cooldown; RED interrupts YELLOW during cooldown, loops natively, and never spawns duplicate overlapping RED loops', async () => {
    let now = 100_000;
    const env = createMockAudioEnvironment({ initialState: 'running' });
    const mgr = new AlarmAudioManager({
      createAudioContext: () => env.mockCtx,
      fetchFn: env.fetchFn,
      nowFn: () => now,
    });
    await mgr.enableAudio();

    // First YELLOW plays once (loop=false)
    expect(mgr.triggerYellow('yel_1')).toBe(true);
    expect(env.sources).toHaveLength(1);
    expect(env.sources[0].loop).toBe(false);

    // Repeated YELLOW samples within 20s cooldown do NOT spam
    now += 5_000;
    expect(mgr.triggerYellow('yel_2')).toBe(false);
    expect(env.sources).toHaveLength(1);

    // RED arriving DURING active YELLOW cooldown takes immediate precedence & stops YELLOW!
    now += 2_000;
    expect(mgr.triggerRed('red_1')).toBe(true);
    expect(env.sources[0].stopped).toBe(true);
    expect(env.sources).toHaveLength(2);
    expect(env.sources[1].loop).toBe(true); // Native AudioBufferSourceNode.loop!

    // Calling triggerRed again for the SAME active RED incident NEVER spawns a duplicate loop!
    expect(mgr.triggerRed('red_1')).toBe(true);
    expect(env.sources).toHaveLength(2);

    // After RED stops and 20s cooldown passes, a new YELLOW can play once
    mgr.stopOperationalAlarm(true);
    now += YELLOW_COOLDOWN_MS + 1_000;
    expect(mgr.triggerYellow('yel_3')).toBe(true);
    expect(env.sources).toHaveLength(3);
  });

  it('4, 5 & 6. Explicit ACK stops RED loop & plays ACK once without stacking; GRAY does not override RED; volume & test mode work cleanly', async () => {
    const env = createMockAudioEnvironment({ initialState: 'running' });
    const mgr = new AlarmAudioManager({
      createAudioContext: () => env.mockCtx,
      fetchFn: env.fetchFn,
    });
    await mgr.enableAudio();

    // Active RED -> GRAY is suppressed (higher priority active)
    expect(mgr.triggerRed('red_active')).toBe(true);
    expect(mgr.triggerGray('gray_during_red', true)).toBe(false);
    expect(env.sources).toHaveLength(1);

    // Explicit ACK stops RED loop and plays ACK once (loop=false)
    expect(mgr.playExplicitAck(true)).toBe(true);
    expect(env.sources[0].stopped).toBe(true);
    expect(env.sources).toHaveLength(2);
    expect(env.sources[1].loop).toBe(false);

    // Rapid second ACK stops first ACK so ACK never stacks/layers
    expect(mgr.playExplicitAck(false)).toBe(true);
    expect(env.sources[1].stopped).toBe(true);
    expect(env.sources).toHaveLength(3);

    // When no higher-priority alarm is active, GRAY plays once (loop=false)
    expect(mgr.triggerGray('gray_solo', false)).toBe(true);
    expect(env.sources[3].loop).toBe(false);

    // Master gain ramps cleanly without clipping; test sound starts & stops cleanly
    mgr.setMasterGain(0.5);
    expect(mgr.getSnapshot().masterGain).toBe(0.5);
    expect(env.gainNodes[0].gain.linearRampToValueAtTime).toHaveBeenCalled();

    const startedTest = await mgr.playTestSound('RED');
    expect(startedTest).toBe(true);
    expect(mgr.getSnapshot().activeMode).toBe('TEST');
    mgr.stopTestSound(true);
    expect(mgr.getSnapshot().activeMode).toBeNull();
  });
});

describe('Mandatory UI Lifecycle Integration Checks (ACK vs Mute, GRAY during RED, Route/Theme/Reset)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
    alarmAudioManager.disableAudio();
    alarmAudioManager.setMuted(false);
    alarmAudioManager.resetSessionTracking(true);
  });

  it('distinguishes ACK vs Mute, keeps unresolved RED when camera turns GRAY, preserves new RED unacknowledged state, and leaves zero orphan state on route/theme/Reset DEMO', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Initial load: shows "Chưa bật âm" (no auto-play before user gesture!)
    expect(screen.getByText('Chưa bật âm')).toBeInTheDocument();

    // 2. Trigger RED in DEMO
    await user.click(screen.getByRole('button', { name: /Bảng DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();

    // 3. Global Mute is NOT ACK and does NOT clear RED!
    await user.click(screen.getByRole('button', { name: /Tắt còi báo động/i }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();
    expect(screen.getByText(/Chưa ACK/i)).toBeInTheDocument();

    // 4. Camera turns GRAY while RED is unresolved -> RED MUST remain active, camera quality shown separately!
    await user.click(screen.getByRole('button', { name: 'Camera bị che' }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();
    expect(screen.getByText(/Chất lượng camera: GRAY/i)).toBeInTheDocument();

    // 5. Explicit ACK records Đã ACK while keeping RED & handover requirement active!
    await user.click(screen.getByRole('button', { name: /Đã nhận cảnh báo/i }));
    expect(screen.getByText(/Đã ACK lúc/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Yêu cầu bàn giao ngay/i })).toBeInTheDocument();

    // 6. Switch routes and toggle theme -> unresolved RED stays intact without breaking or losing state
    const mainNav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    await user.click(within(mainNav).getByRole('button', { name: /Trung tâm cảnh báo/i }));
    expect(await screen.findByText(/Vòng đời sự kiện RED/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Chuyển đổi giao diện Sáng \/ Tối/i }));
    expect(screen.getByText(/RED chưa xử lý vẫn hiệu lực/i)).toBeInTheDocument();

    // 7. Reset DEMO -> resolves DEMO RED cleanly; a NEW RED afterwards MUST NOT inherit old ACK!
    await user.click(screen.getByRole('button', { name: /Reset DEMO/i }));
    await user.click(screen.getByRole('button', { name: 'Nguy cơ ngủ gật cao' }));
    expect(screen.getByRole('heading', { name: /RED · NGUY CƠ CAO/i })).toBeInTheDocument();
    expect(screen.queryByText(/Đã ACK lúc/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Đã nhận cảnh báo/i })).toBeInTheDocument();
  });
});
