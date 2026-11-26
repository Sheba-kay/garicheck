import { StyleSheet, Text, View } from 'react-native';

import { scanCopy } from '@/content/scan';
import type { Monitor } from '@/obd';
import { show } from '@/scan/format';
import type { ScanResult } from '@/scan/useScan';
import { radius, space, useTheme } from '@/theme';

import { Notice } from '../Notice';
import { ResultRow, ResultSection } from './ResultSection';

const c = scanCopy.readiness;

/** Feature 6: each supported monitor ready or not, distance since cleared, and what a recent clear means. */
export function ReadinessSection({ result }: { result: Pick<ScanResult, 'readiness' | 'distanceKm'> }) {
  const t = useTheme();
  const monitors = result.readiness;
  // Not ready first: those are the ones worth reading.
  const sorted: Monitor[] = monitors.available ? [...monitors.value].sort((a, b) => Number(a.ready) - Number(b.ready)) : [];
  const readyCount = sorted.filter((m) => m.ready).length;

  return (
    <ResultSection title={scanCopy.sections.readiness} icon={{ ios: 'checklist', android: 'checklist' }}>
      <Text style={[styles.intro, { color: t.muted }]}>{c.intro}</Text>

      {monitors.available ? (
        <>
          <Text style={[styles.summary, { color: t.text }]}>{c.summary(readyCount, sorted.length)}</Text>
          <View style={styles.list}>
            {sorted.map((m, i) => {
              const fg = m.ready ? t.ok : t.warning;
              const bg = m.ready ? t.okBg : t.warningBg;
              const label = m.ready ? c.ready : c.notReady;
              return (
                <View
                  key={m.name}
                  accessible
                  accessibilityLabel={`${m.name}: ${label}`}
                  style={[styles.monitor, { borderColor: t.border }, i === sorted.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <Text style={[styles.monitorName, { color: t.text }]}>{m.name}</Text>
                  <Text style={[styles.status, { color: fg, backgroundColor: bg }]}>{label}</Text>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <ResultRow first label="Monitors" value={scanCopy.notAvailable} />
      )}

      <ResultRow label={c.distanceLabel} value={show(result.distanceKm, (km) => `${km.toLocaleString()} km`)} />

      <Notice tone="info" title={c.clearNoteTitle} body={c.clearNote} />
    </ResultSection>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 13, lineHeight: 18 },
  summary: { fontSize: 16, fontWeight: '700' },
  list: { gap: space.xs },
  monitor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
  },
  monitorName: { fontSize: 15, flexShrink: 1 },
  status: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: space.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
