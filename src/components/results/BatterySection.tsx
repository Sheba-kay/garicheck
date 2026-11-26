import { scanCopy } from '@/content/scan';
import { show } from '@/scan/format';
import type { ScanResult } from '@/scan/useScan';

import { ResultRow, ResultSection } from './ResultSection';

/** Plain voltage reading. Feature 8 replaces this with the three voltage checks. */
export function BatterySection({ result }: { result: ScanResult }) {
  return (
    <ResultSection title={scanCopy.sections.battery} icon={{ ios: 'minus.plus.batteryblock.fill', android: 'battery_full' }}>
      <ResultRow first label="Voltage now" value={show(result.voltage, (v) => `${v.toFixed(1)} V`)} />
    </ResultSection>
  );
}
