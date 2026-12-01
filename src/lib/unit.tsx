import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import type { WeightUnit } from '../types';
import { useAuth } from './auth';
import { getProfile, updateUnit } from './profile';

interface UnitState {
  unit: WeightUnit;
  /** Saves the new unit to the profile. Throws (and reverts) if the save fails. */
  setUnit: (unit: WeightUnit) => Promise<void>;
}

const UnitContext = createContext<UnitState>({ unit: 'lb', setUnit: async () => {} });

/** Provides the signed-in user's weight unit (from their profile, default lb). */
export function UnitProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [unit, setUnitState] = useState<WeightUnit>('lb');

  useEffect(() => {
    setUnitState('lb');
    if (!userId) return;
    let cancelled = false;
    getProfile()
      .then((profile) => {
        if (!cancelled) setUnitState(profile.unit);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setUnit = useCallback(
    async (next: WeightUnit) => {
      const previous = unit;
      setUnitState(next);
      try {
        await updateUnit(next);
      } catch (e) {
        setUnitState(previous);
        throw e;
      }
    },
    [unit],
  );

  return <UnitContext.Provider value={{ unit, setUnit }}>{children}</UnitContext.Provider>;
}

export function useUnit(): UnitState {
  return useContext(UnitContext);
}
