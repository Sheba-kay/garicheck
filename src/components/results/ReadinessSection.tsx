import { scanCopy } from '@/content/scan';
import { show } from '@/scan/format';
import type { ScanResult } from '@/scan/useScan';

import { ResultRow, ResultSection } from './ResultSection';

/** Plain readiness summary. Feature 6 replaces this with per monitor status and a note. */
export function ReadinessSection({ result }: { result: ScanResult }) {
  return (
    <ResultSection title={scanCopy.sections.readiness} icon={{ ios: 'checklist', android: 'checklist' }}>
      <ResultRow
        first
        label="Monitors ready"
        value={show(result.readiness, (list) => `${list.filter((m) => m.ready).length} of ${list.length}`)}
      />
      <ResultRow label="Distance since codes cleared" value={show(result.distanceKm, (km) => `${km} km`)} />
    </ResultSection>
  );
}
