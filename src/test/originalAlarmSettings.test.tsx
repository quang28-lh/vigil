import { beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { VigilProvider, useVigil } from '../store/VigilContext';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../engine/storage';

beforeEach(() => { localStorage.clear(); window.scrollTo = vi.fn(); });

it('restores original alarm pack for existing soft-profile installations without changing volume, mute, thresholds or other preferences', () => {
  const saved = { ...DEFAULT_SETTINGS, audioConfigVersion: 6, audioStyle: 'CLASSROOM_GENTLE',
    audioVolume: 0.62, audioCueEnabled: false, redReminderIntervalSec: 120, theme: 'light',
    thresholds: { ...DEFAULT_SETTINGS.thresholds, yellowPerclos: 0.23 } };
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(saved));
  const { result, unmount } = renderHook(() => useVigil(), { wrapper: VigilProvider });
  expect(result.current.settings).toEqual({ ...saved, audioConfigVersion: 7, audioStyle: 'INDUSTRIAL_SIM' });
  expect(result.current.audioState.profile).toBe('INDUSTRIAL_SIM');
  expect(result.current.audioState.masterGain).toBe(0.62);
  expect(result.current.audioState.muted).toBe(true);
  expect(result.current.audioState.armed).toBe(false);
  unmount();
  const remount = renderHook(() => useVigil(), { wrapper: VigilProvider });
  expect(remount.result.current.settings.audioStyle).toBe('INDUSTRIAL_SIM');
});

it('only changes away from original alarm pack after an explicit new profile choice', () => {
  const { result, unmount } = renderHook(() => useVigil(), { wrapper: VigilProvider });
  expect(result.current.settings.audioStyle).toBe('INDUSTRIAL_SIM');
  act(() => result.current.updateSettings({ audioStyle: 'CLASSROOM_GENTLE' }));
  unmount();
  const remount = renderHook(() => useVigil(), { wrapper: VigilProvider });
  expect(remount.result.current.settings.audioStyle).toBe('CLASSROOM_GENTLE');
  expect(remount.result.current.audioState.profile).toBe('CLASSROOM_GENTLE');
});
