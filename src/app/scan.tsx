// The connect and scan flow (spec 0003): one route that moves through
// ready → connecting → scanning → results, with a lost stage for a dropped link.

import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdapterPicker } from '@/components/AdapterPicker';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { NotDiagnosisNote } from '@/components/NotDiagnosisNote';
import { Notice } from '@/components/Notice';
import { ScenarioPicker } from '@/components/ScenarioPicker';
import { BatterySection } from '@/components/results/BatterySection';
import { CodesSection } from '@/components/results/CodesSection';
import { CoolantSection } from '@/components/results/CoolantSection';
import { ReadinessSection } from '@/components/results/ReadinessSection';
import { copy } from '@/content/notices';
import { scanCopy } from '@/content/scan';
import { useSaveFinishedScans } from '@/history/useSaveFinishedScans';
import { useObd } from '@/obd';
import { formatTime } from '@/scan/format';
import { useBatteryChecks } from '@/scan/useBatteryChecks';
import { useLiveCoolant } from '@/scan/useLiveCoolant';
import { useScan } from '@/scan/useScan';
import { radius, space, useTheme } from '@/theme';

export default function Scan() {
  const t = useTheme();
  const { stage, result, error, cutOff, connectAndScan, rescan, disconnect } = useScan();
  const { kind, deviceAddress } = useObd();
  const needsDevice = kind === 'bluetooth' && !deviceAddress;

  const busy = stage === 'connecting' || stage === 'scanning';
  const showResults = result !== null && (stage === 'results' || stage === 'lost');
  useSaveFinishedScans(result);
  const battery = useBatteryChecks(result);
  // The starting check needs the adapter to itself, so live coolant pauses while any check runs.
  const polling = stage === 'results' && battery.busy === null;
  const coolant = useLiveCoolant(result, polling);

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      {stage === 'ready' && (
        <>
          <View style={styles.reminder} accessible accessibilityRole="text">
            <Icon name={{ ios: 'parkingsign.circle.fill', android: 'local_parking' }} color={t.warning} size={20} />
            <Text style={[styles.reminderText, { color: t.warning }]}>{copy.scanParkedReminder}</Text>
          </View>
          <Notice tone="info" body={copy.coverage} icon={{ ios: 'car.fill', android: 'directions_car' }} />
          <AdapterPicker />
          <ScenarioPicker />
          <Text style={[styles.hint, { color: t.muted }]}>{scanCopy.readyHint}</Text>
          {error === 'connectFailed' && (
            <Text accessibilityRole="alert" style={[styles.error, { color: t.danger, backgroundColor: t.dangerBg }]}>
              {scanCopy.connectFailed}
            </Text>
          )}
          <Button
            size="large"
            label={scanCopy.connectButton}
            icon={{ ios: 'antenna.radiowaves.left.and.right', android: 'bluetooth_searching' }}
            onPress={connectAndScan}
            disabled={needsDevice}
          />
          {needsDevice && <Text style={[styles.hint, { color: t.muted }]}>{scanCopy.adapter.pickFirst}</Text>}
        </>
      )}

      {busy && (
        <View style={styles.progress} accessible accessibilityRole="progressbar" accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" color={t.accent} />
          <Text style={[styles.progressText, { color: t.text }]}>
            {stage === 'connecting' ? scanCopy.connecting : scanCopy.scanning}
          </Text>
        </View>
      )}

      {stage === 'lost' && (
        <View
          accessible
          accessibilityRole="alert"
          style={[styles.lost, { backgroundColor: t.dangerBg, borderLeftColor: t.danger }]}
        >
          <Text style={[styles.lostTitle, { color: t.danger }]}>{scanCopy.lostTitle}</Text>
          <Text style={[styles.lostBody, { color: t.text }]}>{scanCopy.lostBody}</Text>
          <Text style={[styles.lostBody, { color: t.text }]}>
            {cutOff || !result ? scanCopy.lostDuringScan : scanCopy.lostAfterScan}
          </Text>
        </View>
      )}

      {stage === 'lost' && (
        <View style={styles.actions}>
          <Button label={scanCopy.reconnectButton} onPress={connectAndScan} />
          <Button label={scanCopy.disconnectButton} onPress={disconnect} />
        </View>
      )}

      {showResults && result && (
        <>
          <Text style={[styles.meta, { color: t.muted }]}>{scanCopy.scannedAt(formatTime(result.finishedAt))}</Text>
          <CodesSection result={result} />
          <ReadinessSection result={result} />
          <CoolantSection live={coolant} polling={polling} paused={battery.busy === 'starting'} />
          <BatterySection
            result={result}
            resting={battery.resting}
            starting={battery.starting}
            charging={battery.charging}
            busy={battery.busy}
            failed={battery.failed}
            canRun={stage === 'results'}
            onRun={battery.run}
          />
        </>
      )}

      {stage === 'results' && (
        <View style={styles.actions}>
          <Button label={scanCopy.rescanButton} onPress={rescan} disabled={battery.busy !== null} />
          <Button label={scanCopy.disconnectButton} onPress={disconnect} />
        </View>
      )}

      {showResults && <NotDiagnosisNote />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  reminderText: { flex: 1, fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 15 },
  error: { fontSize: 15, fontWeight: '600', padding: space.md, borderRadius: radius.card, overflow: 'hidden' },
  progress: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
  progressText: { fontSize: 16, fontWeight: '600' },
  lost: { padding: space.lg, borderRadius: radius.card, borderLeftWidth: 4, gap: space.xs },
  lostTitle: { fontSize: 17, fontWeight: '700' },
  lostBody: { fontSize: 15, lineHeight: 21 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  meta: { fontSize: 13 },
});
