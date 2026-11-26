// Live coolant polling (spec 0004). Reads PID 05 every COOLANT_POLL_MS while
// enabled and connected; stops on its own when the link is not connected.

import { useEffect, useState } from 'react';

import { useObd, type Reading } from '@/obd';

import type { ScanResult } from './useScan';

export const COOLANT_POLL_MS = 2000;

export type LiveCoolant = { reading: Reading<number>; updatedAt: Date } | null;

type Polled = { scan: ScanResult; reading: Reading<number>; updatedAt: Date };

/**
 * Starts from the scan's own coolant reading, then polls. Polling only runs
 * when the car supports coolant, so an unsupported PID is never sent.
 */
export function useLiveCoolant(scan: ScanResult | null, enabled: boolean): LiveCoolant {
  const { status, service } = useObd();
  const [polled, setPolled] = useState<Polled | null>(null);

  const active = enabled && scan?.coolantC.available === true && status === 'connected';

  useEffect(() => {
    if (!active || !scan) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      try {
        const reading = await service.readCoolantC();
        if (!cancelled) setPolled({ scan, reading, updatedAt: new Date() });
      } catch {
        // The link dropped or a read timed out; the status change stops polling.
        return;
      }
      if (!cancelled) timer = setTimeout(tick, COOLANT_POLL_MS);
    };
    timer = setTimeout(tick, COOLANT_POLL_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, scan, service]);

  if (!scan) return null;
  // A polled value only counts for the scan it came from; a new scan starts from its own reading.
  if (polled && polled.scan === scan) return { reading: polled.reading, updatedAt: polled.updatedAt };
  return { reading: scan.coolantC, updatedAt: scan.finishedAt };
}
