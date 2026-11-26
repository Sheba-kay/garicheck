// Feature 10: one saved scan (spec 0005). Always marked as saved, not live.

import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { NotDiagnosisNote } from '@/components/NotDiagnosisNote';
import { Notice } from '@/components/Notice';
import { CodesSection } from '@/components/results/CodesSection';
import { ReadinessSection } from '@/components/results/ReadinessSection';
import { ResultRow, ResultSection } from '@/components/results/ResultSection';
import { formatWhen, historyCopy as c } from '@/content/history';
import { deleteScan, getScan, type SavedScan } from '@/history/scanStore';
import { show } from '@/scan/format';
import { radius, space, useTheme } from '@/theme';

export default function SavedScanScreen() {
  const t = useTheme();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [scan, setScan] = useState<SavedScan | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    getScan(db, Number(id))
      .then((found) => active && setScan(found))
      .catch(() => active && setScan(null));
    return () => {
      active = false;
    };
  }, [db, id]);

  const confirmDelete = () =>
    Alert.alert(c.deleteConfirmTitle, c.deleteConfirmBody, [
      { text: c.cancel, style: 'cancel' },
      {
        text: c.delete,
        style: 'destructive',
        onPress: async () => {
          await deleteScan(db, Number(id)).catch(() => {});
          router.back();
        },
      },
    ]);

  if (scan === undefined) return <View style={{ flex: 1, backgroundColor: t.background }} />;

  if (scan === null) {
    return (
      <View style={[styles.container, { flex: 1, backgroundColor: t.background }]}>
        <Text style={[styles.body, { color: t.text }]}>{c.notFound}</Text>
      </View>
    );
  }

  const { summary } = scan;

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      <Notice
        tone="warning"
        title={c.savedBannerTitle}
        body={c.savedBanner(formatWhen(scan.createdAt))}
        icon={{ ios: 'clock.fill', android: 'history' }}
      />
      {scan.simulated && (
        <Text
          style={[styles.sim, { color: t.simText, backgroundColor: t.simBg, borderColor: t.simBorder }]}
        >
          {c.simulatedNote(scan.scenario)}
        </Text>
      )}

      <CodesSection result={summary} />
      <ReadinessSection result={summary} />
      <ResultSection title={c.atScanTime} icon={{ ios: 'gauge.with.dots.needle.33percent', android: 'speed' }}>
        <ResultRow first label={c.coolant} value={show(summary.coolantC, (v) => `${v} °C`)} />
        <ResultRow label={c.voltage} value={show(summary.voltage, (v) => `${v.toFixed(1)} V`)} />
      </ResultSection>

      <NotDiagnosisNote />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.delete}
        onPress={confirmDelete}
        style={({ pressed }) => [styles.delete, { borderColor: t.danger, opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={[styles.deleteLabel, { color: t.danger }]}>{c.delete}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
  body: { fontSize: 16 },
  sim: {
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.md,
    overflow: 'hidden',
  },
  delete: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: 1.5,
    borderRadius: radius.card,
  },
  deleteLabel: { fontSize: 15, fontWeight: '600' },
});
