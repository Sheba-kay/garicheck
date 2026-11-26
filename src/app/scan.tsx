// Interim scan screen: the spec 0001 adapter check, moved to /scan by spec 0002.
// Feature 4 (connect & scan flow) replaces it behind the same route.

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { NotDiagnosisNote } from '@/components/NotDiagnosisNote';
import { Notice } from '@/components/Notice';
import { ScenarioPicker } from '@/components/ScenarioPicker';
import { copy } from '@/content/notices';
import { AdapterError, useObd, type Dtc, type Reading } from '@/obd';
import { radius, space, useTheme } from '@/theme';

type Row = { label: string; value: string };

const NOT_AVAILABLE = 'not available on this car';

function show<T>(reading: Reading<T>, format: (value: T) => string): string {
  return reading.available ? format(reading.value) : NOT_AVAILABLE;
}

const codes = (list: Dtc[]) =>
  list.length === 0
    ? 'none'
    : list.map((d) => (d.manufacturerSpecific ? `${d.code} (make specific)` : d.code)).join(', ');

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Scan() {
  const { status, connect, disconnect, service } = useObd();
  const t = useTheme();
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof AdapterError ? `${error.code}: ${error.message}` : String(error));
    } finally {
      setBusy(false);
    }
  };

  const readAll = () =>
    run(async () => {
      setRows([]);
      const mil = await service.readMilAndCounts();
      const stored = await service.readStoredCodes();
      const pending = await service.readPendingCodes();
      const readiness = await service.readReadiness();
      const distance = await service.readDistanceSinceClearedKm();
      const coolant = await service.readCoolantC();
      const voltage = await service.readVoltage();
      setRows([
        { label: 'Check engine light', value: show(mil, (m) => `${m.mil ? 'ON' : 'off'} (${m.storedCount} stored)`) },
        { label: 'Stored codes', value: show(stored, codes) },
        { label: 'Pending codes', value: show(pending, codes) },
        {
          label: 'Readiness',
          value: show(readiness, (list) => list.map((m) => `${m.name}: ${m.ready ? 'ready' : 'NOT ready'}`).join('\n')),
        },
        { label: 'Distance since cleared', value: show(distance, (km) => `${km} km`) },
        { label: 'Coolant', value: show(coolant, (c) => `${c} °C`) },
        { label: 'Battery voltage', value: show(voltage, (v) => `${v.toFixed(1)} V`) },
      ]);
    });

  const startingCheck = () =>
    run(async () => {
      const samples: number[] = [];
      for (let i = 0; i < 10; i++) {
        const reading = await service.readVoltage();
        if (reading.available) samples.push(reading.value);
        await wait(200);
      }
      setRows([
        { label: 'Voltage samples', value: samples.map((v) => v.toFixed(1)).join(', ') || NOT_AVAILABLE },
        { label: 'Lowest (approx.)', value: samples.length ? `${Math.min(...samples).toFixed(1)} V` : NOT_AVAILABLE },
      ]);
    });

  const connected = status === 'connected';

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.status, { color: t.muted }]}>Status: {status}</Text>

      <ScenarioPicker />

      <View style={styles.reminder} accessible accessibilityRole="text">
        <Icon name={{ ios: 'parkingsign.circle.fill', android: 'local_parking' }} color={t.warning} size={20} />
        <Text style={[styles.reminderText, { color: t.warning }]}>{copy.scanParkedReminder}</Text>
      </View>
      <Notice tone="info" body={copy.coverage} icon={{ ios: 'car.fill', android: 'directions_car' }} />

      <View style={styles.buttons}>
        <Button
          label={connected ? 'Disconnect' : 'Connect'}
          disabled={busy || status === 'connecting'}
          onPress={() => run(connected ? disconnect : connect)}
        />
        <Button label="Read all" disabled={busy || !connected} onPress={readAll} />
        <Button label="Starting check" disabled={busy || !connected} onPress={startingCheck} />
      </View>

      {message && (
        <Text
          accessibilityRole="alert"
          style={[styles.error, { color: t.danger, backgroundColor: t.dangerBg }]}
        >
          {message}
        </Text>
      )}

      {rows.length > 0 && (
        <View style={[styles.results, { backgroundColor: t.surface, borderColor: t.border }]}>
          {rows.map((row, i) => (
            <View key={row.label} style={[styles.row, i > 0 && { borderTopWidth: 1, borderColor: t.border }]}>
              <Text style={[styles.rowLabel, { color: t.muted }]}>{row.label}</Text>
              <Text style={[styles.rowValue, { color: t.text }]}>{row.value}</Text>
            </View>
          ))}
        </View>
      )}

      <NotDiagnosisNote />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
  status: { fontSize: 13 },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  reminderText: { flex: 1, fontSize: 16, fontWeight: '700' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  error: { fontSize: 14, fontWeight: '600', padding: space.md, borderRadius: radius.card, overflow: 'hidden' },
  results: { borderWidth: 1, borderRadius: radius.card, paddingHorizontal: space.lg },
  row: { paddingVertical: space.md, gap: 2 },
  rowLabel: { fontSize: 13 },
  rowValue: { fontSize: 16 },
});
