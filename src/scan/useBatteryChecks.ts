// The three voltage checks (spec 0004): resting, starting, charging.
// The starting check reads ATRV back to back for STARTING_SAMPLE_MS and keeps the lowest.

import { useCallback, useState } from 'react';

import { useObd, type Reading } from '@/obd';

import type { ScanResult } from './useScan';

export const STARTING_SAMPLE_MS = 5000;

export type CheckId = 'resting' | 'starting' | 'charging';

export type StartingResult = { lowest: number; samples: number } | { lowest: null; samples: 0 };

type Results = {
  scan: ScanResult | null;
  resting?: Reading<number>;
  starting?: StartingResult;
  charging?: Reading<number>;
};

export function useBatteryChecks(scan: ScanResult | null) {
  const { service } = useObd();
  const [results, setResults] = useState<Results>({ scan: null });
  const [busy, setBusy] = useState<CheckId | null>(null);
  const [failed, setFailed] = useState(false);

  // Results only count for the scan they were taken in.
  const current: Results = results.scan === scan ? results : { scan };

  const run = useCallback(
    async (id: CheckId) => {
      setBusy(id);
      setFailed(false);
      try {
        if (id === 'starting') {
          const end = Date.now() + STARTING_SAMPLE_MS;
          let lowest: number | null = null;
          let samples = 0;
          while (Date.now() < end) {
            const reading = await service.readVoltage();
            if (reading.available) {
              samples += 1;
              lowest = lowest === null ? reading.value : Math.min(lowest, reading.value);
            }
          }
          const starting: StartingResult = lowest === null ? { lowest: null, samples: 0 } : { lowest, samples };
          setResults((prev) => ({ ...(prev.scan === scan ? prev : { scan }), starting }));
        } else {
          const reading = await service.readVoltage();
          setResults((prev) => ({ ...(prev.scan === scan ? prev : { scan }), [id]: reading }));
        }
      } catch {
        // The link dropped mid check; the scan screen shows the lost banner.
        setFailed(true);
      } finally {
        setBusy(null);
      }
    },
    [scan, service],
  );

  return { resting: current.resting, starting: current.starting, charging: current.charging, busy, failed, run };
}
