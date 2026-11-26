// Feature 11: maintenance reminders by date or mileage (spec 0006). Offline.

import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { remindersCopy as c } from '@/content/reminders';
import {
  getOdometerKm,
  listReminders,
  setOdometerKm,
  type Reminder,
} from '@/reminders/reminderStore';
import { daysUntil, dueStatus, sortReminders, type DueStatus } from '@/reminders/status';
import { radius, space, useTheme, type Tokens } from '@/theme';

function statusColors(t: Tokens, status: DueStatus) {
  if (status === 'overdue') return { fg: t.danger, bg: t.dangerBg, border: t.danger };
  if (status === 'soon') return { fg: t.warning, bg: t.warningBg, border: t.warning };
  return { fg: t.muted, bg: t.surface, border: t.border };
}

export default function Reminders() {
  const t = useTheme();
  const db = useSQLiteContext();
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [odometer, setOdometer] = useState<number | null>(null);
  const [odometerText, setOdometerText] = useState('');
  const [odometerError, setOdometerError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([listReminders(db), getOdometerKm(db)])
        .then(([list, km]) => {
          if (!active) return;
          setReminders(list);
          setOdometer(km);
          setOdometerText(km === null ? '' : String(km));
        })
        .catch(() => active && setReminders([]));
      return () => {
        active = false;
      };
    }, [db]),
  );

  const saveOdometer = async () => {
    const km = Number(odometerText.trim());
    if (!/^\d+$/.test(odometerText.trim()) || !Number.isFinite(km)) {
      setOdometerError(true);
      return;
    }
    setOdometerError(false);
    await setOdometerKm(db, km).catch(() => {});
    setOdometer(km);
  };

  const sorted = reminders ? sortReminders(reminders, odometer) : [];

  return (
    <ScrollView
      style={{ backgroundColor: t.background }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.intro, { color: t.muted }]}>{c.intro}</Text>

      <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: t.text }]}>
          {c.odometerTitle}
        </Text>
        <Text style={[styles.small, { color: t.muted }]}>{c.odometerHint}</Text>
        <Text style={[styles.odometer, { color: t.text }]}>
          {odometer === null ? c.odometerUnset : `${odometer.toLocaleString()} km`}
        </Text>
        <View style={styles.odometerRow}>
          <TextInput
            value={odometerText}
            onChangeText={setOdometerText}
            keyboardType="number-pad"
            placeholder={c.odometerPlaceholder}
            placeholderTextColor={t.muted}
            accessibilityLabel={c.odometerTitle}
            style={[styles.input, { color: t.text, borderColor: odometerError ? t.danger : t.border, backgroundColor: t.background }]}
          />
          <Button label={c.odometerSave} onPress={saveOdometer} />
        </View>
        {odometerError && <Text style={[styles.small, { color: t.danger }]}>{c.form.badOdometer}</Text>}
      </View>

      <Button
        size="large"
        label={c.add}
        icon={{ ios: 'plus', android: 'add' }}
        onPress={() => router.push({ pathname: '/reminder/[id]', params: { id: 'new' } })}
      />

      {reminders !== null && reminders.length === 0 && (
        <Text style={[styles.empty, { color: t.text, backgroundColor: t.surface, borderColor: t.border }]}>
          {c.empty}
        </Text>
      )}

      {sorted.map((r) => (
        <ReminderRow key={r.id} reminder={r} odometer={odometer} />
      ))}
    </ScrollView>
  );
}

function ReminderRow({ reminder, odometer }: { reminder: Reminder; odometer: number | null }) {
  const t = useTheme();
  const status = dueStatus(reminder, odometer);
  const colors = statusColors(t, status);
  const due =
    reminder.kind === 'date' ? c.dueOn(reminder.dueDate) : c.dueAt(reminder.dueKm.toLocaleString());
  const left =
    reminder.kind === 'date'
      ? c.daysLeft(daysUntil(reminder.dueDate))
      : odometer === null
        ? null
        : c.kmLeft(reminder.dueKm - odometer);
  const label = [reminder.title, c.status[status], due, left].filter(Boolean).join('. ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push({ pathname: '/reminder/[id]', params: { id: String(reminder.id) } })}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: status === 'later' || status === 'unknown' ? t.surface : colors.bg,
          borderColor: colors.border,
          borderLeftColor: colors.fg,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={[styles.rowTitle, { color: t.text }]}>{reminder.title}</Text>
          {(status === 'overdue' || status === 'soon') && (
            <Text style={[styles.badge, { color: colors.fg, borderColor: colors.fg }]}>{c.status[status]}</Text>
          )}
        </View>
        <Text style={[styles.small, { color: t.text }]}>{due}</Text>
        {left && <Text style={[styles.small, { color: colors.fg }]}>{left}</Text>}
        {status === 'unknown' && <Text style={[styles.small, { color: t.muted }]}>{c.status.unknown}</Text>}
      </View>
      <Icon name={{ ios: 'chevron.right', android: 'chevron_right' }} color={t.muted} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.md, paddingBottom: space.xl },
  intro: { fontSize: 14, lineHeight: 20 },
  card: { borderWidth: 1, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18 },
  odometer: { fontSize: 22, fontWeight: '700' },
  odometerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  input: {
    flexGrow: 1,
    minWidth: 140,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
  empty: { fontSize: 15, lineHeight: 21, borderWidth: 1, borderRadius: radius.card, padding: space.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: radius.card,
    padding: space.lg,
  },
  rowText: { flex: 1, gap: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  rowTitle: { fontSize: 16, fontWeight: '700' },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
  },
});
