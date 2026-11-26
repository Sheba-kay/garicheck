import { Pressable, StyleSheet, Text, View } from 'react-native';

import { scanCopy } from '@/content/scan';
import type { Reading } from '@/obd';
import { show } from '@/scan/format';
import {
  CHARGING_MAX_V,
  CHARGING_MIN_V,
  RESTING_MIN_V,
  STARTING_MIN_V,
  chargingVerdict,
  restingVerdict,
  startingVerdict,
  type Verdict,
} from '@/scan/thresholds';
import type { CheckId, StartingResult } from '@/scan/useBatteryChecks';
import type { ScanResult } from '@/scan/useScan';
import { radius, space, useTheme } from '@/theme';

import { Indicator } from './Indicator';
import { ResultRow, ResultSection } from './ResultSection';

const c = scanCopy.battery;

type Props = {
  result: ScanResult;
  resting?: Reading<number>;
  starting?: StartingResult;
  charging?: Reading<number>;
  busy: CheckId | null;
  failed: boolean;
  /** False while the link is not connected: checks cannot run. */
  canRun: boolean;
  onRun: (id: CheckId) => void;
};

const volts = (v: number) => v.toFixed(1);

/** Feature 8: resting, starting, and charging voltage checks with indicators (spec 0004). */
export function BatterySection({ result, resting, starting, charging, busy, failed, canRun, onRun }: Props) {
  const t = useTheme();

  const readingLine = (r: Reading<number> | undefined, verdict: (v: number) => Verdict) =>
    r === undefined
      ? { text: c.notRun, verdict: null }
      : r.available
        ? { text: `${volts(r.value)} V`, verdict: verdict(r.value) }
        : { text: scanCopy.notAvailable, verdict: null };

  const startingLine =
    starting === undefined
      ? { text: c.notRun, verdict: null }
      : starting.lowest === null
        ? { text: c.noSamples, verdict: null }
        : { text: c.approx(volts(starting.lowest)), verdict: startingVerdict(starting.lowest) };

  const restingLine = readingLine(resting, restingVerdict);
  const chargingLine = readingLine(charging, chargingVerdict);

  return (
    <ResultSection
      title={scanCopy.sections.battery}
      icon={{ ios: 'minus.plus.batteryblock.fill', android: 'battery_full' }}
    >
      <Text style={[styles.intro, { color: t.text }]}>{c.intro}</Text>
      {resting === undefined && (
        <ResultRow first label={c.voltageNow} value={show(result.voltage, (v) => `${volts(v)} V`)} />
      )}

      <Check
        title={c.resting.title}
        how={c.resting.how}
        limit={c.resting.limit(RESTING_MIN_V)}
        line={restingLine}
        buttonLabel={busy === 'resting' ? c.running : resting ? c.again : c.run}
        disabled={!canRun || busy !== null}
        onPress={() => onRun('resting')}
      />
      <Check
        title={c.starting.title}
        how={busy === 'starting' ? c.starting.watching : c.starting.how}
        limit={c.starting.limit(STARTING_MIN_V)}
        line={startingLine}
        buttonLabel={busy === 'starting' ? c.running : c.starting.button}
        disabled={!canRun || busy !== null}
        onPress={() => onRun('starting')}
        highlight={busy === 'starting'}
      />
      <Check
        title={c.charging.title}
        how={c.charging.how}
        limit={c.charging.limit(CHARGING_MIN_V, CHARGING_MAX_V)}
        line={chargingLine}
        buttonLabel={busy === 'charging' ? c.running : charging ? c.again : c.run}
        disabled={!canRun || busy !== null}
        onPress={() => onRun('charging')}
      />
      {failed && <Text style={[styles.failed, { color: t.danger }]}>{c.failed}</Text>}
    </ResultSection>
  );
}

type CheckProps = {
  title: string;
  how: string;
  limit: string;
  line: { text: string; verdict: Verdict | null };
  buttonLabel: string;
  disabled: boolean;
  onPress: () => void;
  highlight?: boolean;
};

function Check({ title, how, limit, line, buttonLabel, disabled, onPress, highlight = false }: CheckProps) {
  const t = useTheme();
  return (
    <View style={[styles.check, { borderColor: highlight ? t.warning : t.border }]}>
      <Text accessibilityRole="header" style={[styles.checkTitle, { color: t.text }]}>
        {title}
      </Text>
      <Text style={[styles.how, { color: highlight ? t.warning : t.muted }]}>{how}</Text>
      <View style={styles.valueRow} accessible accessibilityLabel={`${title}: ${line.text}`}>
        <Text style={[styles.value, { color: t.text }]}>{line.text}</Text>
        {line.verdict && <Indicator verdict={line.verdict} />}
      </View>
      <Text style={[styles.limit, { color: t.muted }]}>{limit}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${buttonLabel}: ${title}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { borderColor: t.accentText, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={[styles.buttonLabel, { color: t.accentText }]}>{buttonLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, lineHeight: 20 },
  check: { borderWidth: 1, borderRadius: radius.card, padding: space.md, gap: space.xs },
  checkTitle: { fontSize: 16, fontWeight: '700' },
  how: { fontSize: 13, lineHeight: 18 },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.xs,
  },
  value: { fontSize: 18, fontWeight: '700', flexShrink: 1 },
  limit: { fontSize: 13 },
  button: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: 1.5,
    borderRadius: radius.card,
    marginTop: space.sm,
  },
  buttonLabel: { fontSize: 15, fontWeight: '600' },
  failed: { fontSize: 14, fontWeight: '600' },
});
