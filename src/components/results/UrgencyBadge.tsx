import { StyleSheet, Text, View } from 'react-native';

import { URGENCY_LABEL, type Urgency } from '@/obd';
import { radius, space, useTheme, type Tokens } from '@/theme';

/** Foreground and background token pair per urgency (design.md status pairs). */
export function urgencyColors(t: Tokens, urgency: Urgency) {
  if (urgency === 'stop') return { fg: t.danger, bg: t.dangerBg };
  if (urgency === 'soon') return { fg: t.warning, bg: t.warningBg };
  return { fg: t.info, bg: t.infoBg };
}

/** A pill with the urgency label: Stop now, Check soon, or Keep an eye on it. */
export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const t = useTheme();
  const { fg, bg } = urgencyColors(t, urgency);
  return (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: fg }]}>
      <Text style={[styles.label, { color: fg }]}>{URGENCY_LABEL[urgency]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 3,
  },
  label: { fontSize: 13, fontWeight: '700' },
});
