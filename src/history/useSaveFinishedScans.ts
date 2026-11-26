// Saves every finished scan once, the moment it finishes (spec 0005).

import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';

import { useObd } from '@/obd';
import type { ScanResult } from '@/scan/useScan';

import { saveScan } from './scanStore';

export function useSaveFinishedScans(result: ScanResult | null): void {
  const db = useSQLiteContext();
  const { isSimulated, scenarios, scenarioId } = useObd();
  const saved = useRef<ScanResult | null>(null);

  const scenario = isSimulated ? (scenarios.find((s) => s.id === scenarioId)?.label ?? null) : null;

  useEffect(() => {
    if (!result || saved.current === result) return;
    saved.current = result;
    saveScan(db, result, { simulated: isSimulated, scenario }).catch(() => {
      // Saving is best effort: a failed save never blocks the results on screen.
    });
  }, [db, isSimulated, result, scenario]);
}
