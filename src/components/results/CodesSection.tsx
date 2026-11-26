import { StyleSheet, Text, View } from 'react-native';

import { copy } from '@/content/notices';
import { scanCopy } from '@/content/scan';
import { describeDtc, type Dtc, type DtcInfo, type DtcKind, type Reading, type Urgency } from '@/obd';
import type { ScanResult } from '@/scan/useScan';
import { radius, space, useTheme } from '@/theme';

import { Notice } from '../Notice';
import { DtcCard } from './DtcCard';
import { ResultSection } from './ResultSection';

const ORDER: Record<Urgency, number> = { stop: 0, soon: 1, watch: 2 };

function describeAll(reading: Reading<Dtc[]>, kind: DtcKind): DtcInfo[] | null {
  if (!reading.available) return null;
  return reading.value.map((d) => describeDtc(d, kind)).sort((a, b) => ORDER[a.urgency] - ORDER[b.urgency]);
}

/** Feature 5: check engine light, stored and pending codes with explanation and urgency, and the coverage note. */
export function CodesSection({ result }: { result: Pick<ScanResult, 'mil' | 'stored' | 'pending'> }) {
  const t = useTheme();
  const stored = describeAll(result.stored, 'stored');
  const pending = describeAll(result.pending, 'pending');
  const anyRead = stored !== null || pending !== null;
  const noneFound = anyRead && (stored?.length ?? 0) === 0 && (pending?.length ?? 0) === 0;

  const light = result.mil;
  const lightOn = light.available && light.value.mil;
  const lightColors = !light.available
    ? { fg: t.muted, bg: t.background }
    : lightOn
      ? { fg: t.danger, bg: t.dangerBg }
      : { fg: t.ok, bg: t.okBg };
  const lightText = !light.available
    ? scanCopy.notAvailable
    : lightOn
      ? scanCopy.codes.lightOn
      : scanCopy.codes.lightOff;

  return (
    <ResultSection title={scanCopy.sections.codes} icon={{ ios: 'engine.combustion.fill', android: 'build' }}>
      <View
        accessible
        accessibilityLabel={`${scanCopy.codes.lightLabel}: ${lightText}`}
        style={[styles.light, { backgroundColor: lightColors.bg, borderColor: lightColors.fg }]}
      >
        <Text style={[styles.lightLabel, { color: t.text }]}>{scanCopy.codes.lightLabel}</Text>
        <Text style={[styles.lightValue, { color: lightColors.fg }]}>{lightText}</Text>
      </View>
      {lightOn && <Text style={[styles.note, { color: t.muted }]}>{scanCopy.codes.lightOnNote}</Text>}

      {noneFound ? (
        <Text style={[styles.noneFound, { color: t.ok, backgroundColor: t.okBg }]}>{scanCopy.codes.noneFound}</Text>
      ) : (
        <>
          <CodeGroup title={scanCopy.codes.storedTitle} note={scanCopy.codes.storedNote} list={stored} />
          <CodeGroup title={scanCopy.codes.pendingTitle} note={scanCopy.codes.pendingNote} list={pending} />
        </>
      )}

      <Notice tone="info" body={copy.coverage} icon={{ ios: 'car.fill', android: 'directions_car' }} />
    </ResultSection>
  );
}

function CodeGroup({ title, note, list }: { title: string; note: string; list: DtcInfo[] | null }) {
  const t = useTheme();
  const count = list && list.length > 0 ? ` (${list.length})` : '';
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={[styles.groupTitle, { color: t.text }]}>
        {title + count}
      </Text>
      <Text style={[styles.note, { color: t.muted }]}>{note}</Text>
      {list === null ? (
        <Text style={[styles.empty, { color: t.text }]}>{scanCopy.notAvailable}</Text>
      ) : list.length === 0 ? (
        <Text style={[styles.empty, { color: t.text }]}>{scanCopy.codes.none}</Text>
      ) : (
        list.map((info) => <DtcCard key={`${info.kind}-${info.code}`} info={info} />)
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  light: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.md,
  },
  lightLabel: { fontSize: 16, fontWeight: '600' },
  lightValue: { fontSize: 18, fontWeight: '800' },
  note: { fontSize: 13, lineHeight: 18 },
  noneFound: { fontSize: 15, fontWeight: '600', padding: space.md, borderRadius: radius.card, overflow: 'hidden' },
  group: { gap: space.sm, marginTop: space.sm },
  groupTitle: { fontSize: 16, fontWeight: '700' },
  empty: { fontSize: 15 },
});
