import React, { createContext, useContext, useEffect, useState } from 'react';
import type { OperationMode } from '../types/vigil';

interface VigilClockContextValue {
  now: number;
  /** Continuous active operating time in current session (pauses only while resting) */
  continuousWorkSec: number;
  /** Elapsed time since last CONFIRMED recovery rest (ONLY resets after verified recovery >= 3/5) */
  sinceConfirmedRecoverySec: number;
  restElapsedSec: number;
  /** Countdown to next suggested break based on sinceConfirmedRecoverySec */
  nextBreakRemainingSec: number;
}

const VigilClockContext = createContext<VigilClockContextValue | null>(null);

interface VigilClockProviderProps {
  children: React.ReactNode;
  isResting: boolean;
  restStartedAt: number | null;
  operationMode: OperationMode;
  workIntervalMin: number;
  /** Incremented ONLY on confirmed recovery rest (readiness >= 3/5 & confirmed) or DEMO reset */
  confirmedRecoveryVersion: number;
  /** Incremented ONLY on explicit session/DEMO reset */
  sessionResetVersion: number;
}

/**
 * Isolated 1-second clock & dual-timer context (Section 2):
 * - Separates continuous active shift time from time since last confirmed recovery.
 * - Opening and closing the rest overlay for a few seconds without confirmed recovery
 *   NEVER resets `sinceConfirmedRecoverySec` or `nextBreakRemainingSec`.
 * - Scopes 1-second re-renders ONLY to clock/timer widgets.
 */
export const VigilClockProvider: React.FC<VigilClockProviderProps> = ({
  children,
  isResting,
  restStartedAt,
  operationMode,
  workIntervalMin,
  confirmedRecoveryVersion,
  sessionResetVersion,
}) => {
  const [now, setNow] = useState<number>(() => Date.now());
  const [continuousWorkSec, setContinuousWorkSec] = useState<number>(0);
  const [sinceConfirmedRecoverySec, setSinceConfirmedRecoverySec] = useState<number>(0);
  const [restElapsedSec, setRestElapsedSec] = useState<number>(0);

  useEffect(() => {
    setSinceConfirmedRecoverySec(0);
  }, [confirmedRecoveryVersion]);

  useEffect(() => {
    setContinuousWorkSec(0);
    setSinceConfirmedRecoverySec(0);
  }, [sessionResetVersion]);

  useEffect(() => {
    if (!isResting || restStartedAt === null) {
      setRestElapsedSec(0);
    }
  }, [isResting, restStartedAt]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (isResting && restStartedAt !== null) {
        setRestElapsedSec(Math.max(0, Math.floor((t - restStartedAt) / 1000)));
      } else if (operationMode !== 'STANDBY') {
        setContinuousWorkSec((prev) => prev + 1);
        setSinceConfirmedRecoverySec((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isResting, operationMode, restStartedAt]);

  const nextBreakRemainingSec = Math.max(0, workIntervalMin * 60 - sinceConfirmedRecoverySec);

  return (
    <VigilClockContext.Provider
      value={{
        now,
        continuousWorkSec,
        sinceConfirmedRecoverySec,
        restElapsedSec,
        nextBreakRemainingSec,
      }}
    >
      {children}
    </VigilClockContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useVigilClock(): VigilClockContextValue {
  const ctx = useContext(VigilClockContext);
  if (!ctx) {
    throw new Error('useVigilClock must be used within a VigilClockProvider');
  }
  return ctx;
}
