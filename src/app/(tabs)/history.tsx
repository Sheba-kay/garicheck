// Feature 10: saved scans, newest first (spec 0005). Works with no adapter and no internet.

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { formatWhen, historyCopy as c } from '@/content/history';
import { listScans, type SavedScan } from '@/history/scanStore';
import { radius, space, useTheme } from '@/theme';

export default function History() {
  const t = useTheme();
  const db = useSQLiteContext();
  const [scans, setScans] = useState<SavedScan[] | null>(null);

  // Reload whenever the tab comes into view, so a scan saved a moment ago shows up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      listScans(db)
        .then((list) => active && setScans(list))
        .catch(() => active && setScans([]));
      return () => {
        active = false;
      };
    }, [db]),
  );

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.intro, { color: t.muted }]}>{c.intro}</Text>
      {scans !== null && scans.length === 0 && (
        <View style={[styles.empty, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Icon name={{ ios: 'clock.arrow.circlepath', android: 'history' }} color={t.muted} size={28} />
          <Text style={[styles.emptyText, { color: t.text }]}>{c.empty}</Text>
        </View>
      )}
      {scans?.map((scan) => <ScanRow key={scan.id} scan={scan} />)}
    </ScrollView>
  );
}

function ScanRow({ scan }: { scan: SavedScan }) {
  const t = useTheme();
  const { mil, stored, pending } = scan.summary;
  const codeCount = (stored.available ? stored.value.length : 0) + (pending.available ? pending.value.length : 0);
  const lightOn = mil.available && mil.value.mil;
  const light = !mil.available ? c.lightUnknown : lightOn ? c.lightOn : c.lightOff;
  const when = formatWhen(scan.createdAt);
  const label = [when, scan.simulated ? c.simulated : null, light, c.codes(codeCount)].filter(Boolean).join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push({ pathname: '/scan-history/[id]', params: { id: String(scan.id) } })}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={[styles.when, { color: t.text }]}>{when}</Text>
          {scan.simulated && (
            <Text style={[styles.sim, { color: t.simText, backgroundColor: t.simBg, borderColor: t.simBorder }]}>
              {c.simulated}
            </Text>
          )}
        </View>
        <Text style={[styles.detail, { color: lightOn ? t.danger : t.muted }]}>{light}</Text>
        <Text style={[styles.detail, { color: t.muted }]}>{c.codes(codeCount)}</Text>
      </View>
      <Icon name={{ ios: 'chevron.right', android: 'chevron_right' }} color={t.muted} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.md, paddingBottom: space.xl },
  intro: { fontSize: 14 },
  empty: { borderWidth: 1, borderRadius: radius.card, padding: space.xl, gap: space.md, alignItems: 'center' },
  emptyText: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: space.lg,
  },
  rowText: { flex: 1, gap: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  when: { fontSize: 16, fontWeight: '700' },
  sim: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  detail: { fontSize: 14 },
});
