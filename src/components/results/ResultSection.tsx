import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { font, radius, space, useTheme } from '@/theme';

import { Icon, type IconName } from '../Icon';

type Props = { title: string; icon: IconName; children: ReactNode };

/** A titled results card. Features 5 to 8 each fill one (spec 0003). */
export function ResultSection({ title, icon, children }: Props) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.header}>
        <Icon name={icon} color={t.accentText} size={20} />
        <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

type RowProps = { label: string; value: string; first?: boolean };

/** One label and value line inside a ResultSection. */
export function ResultRow({ label, value, first = false }: RowProps) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.row, !first && { borderTopWidth: 1, borderColor: t.border }]}
    >
      <Text style={[styles.label, { color: t.muted }]}>{label}</Text>
      <Text style={[styles.value, { color: t.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { fontSize: font.button, fontWeight: '700', flex: 1 },
  row: { paddingVertical: space.sm, gap: 2 },
  label: { fontSize: 13 },
  value: { fontSize: 16 },
});
