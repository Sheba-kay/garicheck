import { StyleSheet, Text, View } from 'react-native';

import { scanCopy } from '@/content/scan';
import { formatTime } from '@/scan/format';
import {
  COOLANT_MAX_NORMAL_C,
  COOLANT_WARMING_BELOW_C,
  coolantVerdict,
} from '@/scan/thresholds';
import type { LiveCoolant } from '@/scan/useLiveCoolant';
import { radius, space, useTheme } from '@/theme';

import { Indicator } from './Indicator';
import { ResultRow, ResultSection } from './ResultSection';

const c = scanCopy.coolant;

type Props = { live: LiveCoolant; polling: boolean; paused: boolean };

/** Feature 7: live coolant temperature with a Looks normal / Worth checking indicator (spec 0004). */
export function CoolantSection({ live, polling, paused }: Props) {
  const t = useTheme();
  const reading = live?.reading;

  return (
    <ResultSection title={scanCopy.sections.coolant} icon={{ ios: 'thermometer.medium', android: 'thermostat' }}>
      {!reading || !reading.available ? (
        <ResultRow first label={c.label} value={scanCopy.notAvailable} />
      ) : (
        <>
          <View
            accessible
            accessibilityLabel={`${c.label}: ${reading.value} degrees Celsius`}
            accessibilityLiveRegion="polite"
            style={styles.valueRow}
          >
            <Text style={[styles.value, { color: t.text }]}>{reading.value} °C</Text>
            <Indicator verdict={coolantVerdict(reading.value)} />
          </View>
          <Text style={[styles.meta, { color: t.muted }]}>
            {paused ? c.paused : polling && live ? c.live(formatTime(live.updatedAt)) : c.stopped}
          </Text>
          {coolantVerdict(reading.value) === 'check' ? (
            <Text style={[styles.hot, { color: t.warning, backgroundColor: t.warningBg }]}>{c.hot}</Text>
          ) : reading.value < COOLANT_WARMING_BELOW_C ? (
            <Text style={[styles.meta, { color: t.text }]}>{c.warming}</Text>
          ) : null}
          <Text style={[styles.meta, { color: t.muted }]}>{c.limit(COOLANT_MAX_NORMAL_C)}</Text>
        </>
      )}
    </ResultSection>
  );
}

const styles = StyleSheet.create({
  valueRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  value: { fontSize: 34, fontWeight: '700' },
  meta: { fontSize: 13, lineHeight: 18 },
  hot: { fontSize: 15, fontWeight: '600', lineHeight: 21, padding: space.md, borderRadius: radius.card, overflow: 'hidden' },
});
