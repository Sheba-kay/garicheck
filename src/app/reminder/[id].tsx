// Feature 11: add or edit one reminder (spec 0006). `id` is "new" for a new reminder.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { remindersCopy } from '@/content/reminders';
import {
  addReminder,
  deleteReminder,
  getReminder,
  updateReminder,
  type ReminderInput,
  type ReminderKind,
} from '@/reminders/reminderStore';
import { addMonthsIso, isValidIsoDate } from '@/reminders/status';
import { radius, space, useTheme } from '@/theme';

const c = remindersCopy.form;

export default function ReminderForm() {
  const t = useTheme();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  const [loaded, setLoaded] = useState(isNew);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ReminderKind>('date');
  const [date, setDate] = useState('');
  const [km, setKm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isNew) return;
    let active = true;
    getReminder(db, Number(id))
      .then((r) => {
        if (!active) return;
        if (!r) {
          setMissing(true);
        } else {
          setTitle(r.title);
          setKind(r.kind);
          if (r.kind === 'date') setDate(r.dueDate);
          else setKm(String(r.dueKm));
        }
        setLoaded(true);
      })
      .catch(() => active && (setMissing(true), setLoaded(true)));
    return () => {
      active = false;
    };
  }, [db, id, isNew]);

  const save = async () => {
    const name = title.trim();
    if (!name) return setError(c.needTitle);
    let input: ReminderInput;
    if (kind === 'date') {
      if (!isValidIsoDate(date.trim())) return setError(c.badDate);
      input = { title: name, kind: 'date', dueDate: date.trim() };
    } else {
      if (!/^\d+$/.test(km.trim())) return setError(c.badKm);
      input = { title: name, kind: 'mileage', dueKm: Number(km.trim()) };
    }
    setError(null);
    try {
      if (isNew) await addReminder(db, input);
      else await updateReminder(db, Number(id), input);
      router.back();
    } catch {
      setError(c.badKm);
    }
  };

  const confirmDelete = () =>
    Alert.alert(c.deleteConfirmTitle, c.deleteConfirmBody, [
      { text: c.cancel, style: 'cancel' },
      {
        text: c.delete,
        style: 'destructive',
        onPress: async () => {
          await deleteReminder(db, Number(id)).catch(() => {});
          router.back();
        },
      },
    ]);

  const inputStyle = [styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.surface }];

  return (
    <>
      <Stack.Screen options={{ title: isNew ? c.newTitle : c.editTitle }} />
      {!loaded ? (
        <View style={{ flex: 1, backgroundColor: t.background }} />
      ) : missing ? (
        <View style={[styles.container, { flex: 1, backgroundColor: t.background }]}>
          <Text style={[styles.label, { color: t.text }]}>{c.notFound}</Text>
        </View>
      ) : (
        <ScrollView
          style={{ backgroundColor: t.background }}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.label, { color: t.text }]}>{c.what}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={c.titlePlaceholder}
            placeholderTextColor={t.muted}
            accessibilityLabel={c.what}
            style={inputStyle}
          />
          <View style={styles.chips}>
            {c.presets.map((p) => (
              <Chip key={p} label={p} selected={title === p} onPress={() => setTitle(p)} />
            ))}
          </View>

          <Text style={[styles.label, { color: t.text }]}>{c.by}</Text>
          <View accessibilityRole="radiogroup" style={styles.chips}>
            <Chip label={c.byDate} selected={kind === 'date'} onPress={() => setKind('date')} radio />
            <Chip label={c.byMileage} selected={kind === 'mileage'} onPress={() => setKind('mileage')} radio />
          </View>

          {kind === 'date' ? (
            <>
              <Text style={[styles.label, { color: t.text }]}>{c.date}</Text>
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder={c.datePlaceholder}
                placeholderTextColor={t.muted}
                keyboardType="numbers-and-punctuation"
                accessibilityLabel={c.date}
                style={inputStyle}
              />
              <View style={styles.chips}>
                {[1, 3, 6].map((n) => (
                  <Chip key={n} label={c.quick(n)} selected={false} onPress={() => setDate(addMonthsIso(n))} />
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.label, { color: t.text }]}>{c.km}</Text>
              <TextInput
                value={km}
                onChangeText={setKm}
                placeholder={c.kmPlaceholder}
                placeholderTextColor={t.muted}
                keyboardType="number-pad"
                accessibilityLabel={c.km}
                style={inputStyle}
              />
            </>
          )}

          {error && (
            <Text accessibilityRole="alert" style={[styles.error, { color: t.danger, backgroundColor: t.dangerBg }]}>
              {error}
            </Text>
          )}

          <Button size="large" label={c.save} onPress={save} />

          {!isNew && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={c.delete}
              onPress={confirmDelete}
              style={({ pressed }) => [styles.delete, { borderColor: t.danger, opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.deleteLabel, { color: t.danger }]}>{c.delete}</Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; radio?: boolean };

function Chip({ label, selected, onPress, radio = false }: ChipProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityLabel={label}
      accessibilityState={radio ? { checked: selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          borderColor: selected ? t.accentText : t.border,
          backgroundColor: selected ? t.infoBg : t.surface,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.chipLabel, { color: selected ? t.accentText : t.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.md, paddingBottom: space.xl },
  label: { fontSize: 16, fontWeight: '700', marginTop: space.sm },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radius.card, paddingHorizontal: space.md, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  chipLabel: { fontSize: 15, fontWeight: '600' },
  error: { fontSize: 15, fontWeight: '600', padding: space.md, borderRadius: radius.card, overflow: 'hidden' },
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
