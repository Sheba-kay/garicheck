// The connect and scan flow (spec 0003). Owns the stage and the last finished
// scan. Screens render from this and never call service.read*() for a scan.

import { useCallback, useEffect, useRef, useState } from 'react';

import { useObd, type Dtc, type MilAndCounts, type Monitor, type Reading } from '@/obd';

export type ScanResult = {
  finishedAt: Date;
  mil: Reading<MilAndCounts>;
  stored: Reading<Dtc[]>;
  pending: Reading<Dtc[]>;
  readiness: Reading<Monitor[]>;
  distanceKm: Reading<number>;
  coolantC: Reading<number>;
  voltage: Reading<number>;
};

export type ScanStage = 'ready' | 'connecting' | 'scanning' | 'results' | 'lost';

export type ScanError = 'connectFailed' | null;

export function useScan() {
  const { status, connect, disconnect, service } = useObd();
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<ScanError>(null);
  // Set when the link dropped while a scan was running, so the screen can say why nothing shows.
  const [cutOff, setCutOff] = useState(false);
  const mounted = useRef(true);

  const runScan = useCallback(async () => {
    setScanning(true);
    setCutOff(false);
    try {
      // One at a time: the service queue serializes anyway, and this keeps the order readable.
      const mil = await service.readMilAndCounts();
      const stored = await service.readStoredCodes();
      const pending = await service.readPendingCodes();
      const readiness = await service.readReadiness();
      const distanceKm = await service.readDistanceSinceClearedKm();
      const coolantC = await service.readCoolantC();
      const voltage = await service.readVoltage();
      if (!mounted.current) return;
      setResult({ finishedAt: new Date(), mil, stored, pending, readiness, distanceKm, coolantC, voltage });
    } catch {
      // A failed read during a scan means the link dropped; status turns 'lost' on its own.
      if (mounted.current) setCutOff(true);
    } finally {
      if (mounted.current) setScanning(false);
    }
  }, [service]);

  /** Connects (if needed) and scans. Also used to reconnect after a drop. */
  const connectAndScan = useCallback(async () => {
    setError(null);
    if (service.status !== 'connected') {
      if (service.status === 'lost') await disconnect().catch(() => {});
      setResult(null);
      try {
        await connect();
      } catch {
        if (mounted.current) setError('connectFailed');
        return;
      }
    }
    await runScan();
  }, [connect, disconnect, runScan, service]);

  const end = useCallback(async () => {
    await disconnect().catch(() => {});
    setResult(null);
    setCutOff(false);
    setError(null);
  }, [disconnect]);

  // Leaving the Scan screen disconnects (spec 0003).
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      service.disconnect().catch(() => {});
    };
  }, [service]);

  let stage: ScanStage;
  if (status === 'lost') stage = 'lost';
  else if (status === 'connecting') stage = 'connecting';
  else if (scanning) stage = 'scanning';
  else if (status === 'connected') stage = 'results';
  else stage = 'ready';

  return { stage, result, error, cutOff, connectAndScan, rescan: runScan, disconnect: end };
}
