import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getOperationalGuidance } from '../engine/operationalGuidance';
import { appendSegment, type ShiftSegment } from '../engine/shiftTimeline';
import { useVigil } from './VigilContext';

interface ExperienceContextValue {
  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  pvtOpen: boolean;
  setPvtOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** Level history of this session, kept in memory only */
  shiftSegments: ShiftSegment[];
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

/** Read-only observer of the station state plus UI switches; it never changes an alert. */
export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { alertEvaluation, activeRedIncident, selfReportedFatigue, isResting } = useVigil();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pvtOpen, setPvtOpen] = useState(false);
  const [shiftSegments, setShiftSegments] = useState<ShiftSegment[]>([]);

  const guidance = getOperationalGuidance(alertEvaluation, activeRedIncident, selfReportedFatigue);
  const highFatigue = selfReportedFatigue?.severity === 'HIGH' && !selfReportedFatigue.resolvedAt;
  const state = isResting ? 'REST' : guidance.level;
  const provenance = highFatigue
    ? 'USER_INPUT'
    : (activeRedIncident?.origin ?? alertEvaluation.provenance);

  useEffect(() => {
    setShiftSegments((prev) => appendSegment(prev, state, provenance, Date.now()));
  }, [state, provenance]);

  const value = useMemo(
    () => ({ paletteOpen, setPaletteOpen, pvtOpen, setPvtOpen, shiftSegments }),
    [paletteOpen, pvtOpen, shiftSegments],
  );
  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error('useExperience must be used within an ExperienceProvider');
  return ctx;
}
