import { scanCopy } from '@/content/scan';
import type { Dtc } from '@/obd';
import { show } from '@/scan/format';
import type { ScanResult } from '@/scan/useScan';

import { ResultRow, ResultSection } from './ResultSection';

const codes = (list: Dtc[]) => (list.length === 0 ? 'none' : list.map((d) => d.code).join(', '));

/** Plain fault code summary. Feature 5 replaces this with explanations and urgency. */
export function CodesSection({ result }: { result: ScanResult }) {
  return (
    <ResultSection title={scanCopy.sections.codes} icon={{ ios: 'engine.combustion.fill', android: 'build' }}>
      <ResultRow first label="Check engine light" value={show(result.mil, (m) => (m.mil ? 'On' : 'Off'))} />
      <ResultRow label="Stored codes" value={show(result.stored, codes)} />
      <ResultRow label="Pending codes" value={show(result.pending, codes)} />
    </ResultSection>
  );
}
