import { scanCopy } from '@/content/scan';
import { show } from '@/scan/format';
import type { ScanResult } from '@/scan/useScan';

import { ResultRow, ResultSection } from './ResultSection';

/** Plain coolant reading. Feature 7 replaces this with a live value and indicator. */
export function CoolantSection({ result }: { result: ScanResult }) {
  return (
    <ResultSection title={scanCopy.sections.coolant} icon={{ ios: 'thermometer.medium', android: 'thermostat' }}>
      <ResultRow first label="Coolant" value={show(result.coolantC, (c) => `${c} °C`)} />
    </ResultSection>
  );
}
