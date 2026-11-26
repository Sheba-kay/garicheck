import { StyleSheet, Text, View } from 'react-native';

import { scanCopy } from '@/content/scan';
import { URGENCY_LABEL, type DtcInfo } from '@/obd';
import { radius, space, useTheme } from '@/theme';

import { UrgencyBadge, urgencyColors } from './UrgencyBadge';

/** One fault code: the code, its urgency, and the plain language explanation. */
export function DtcCard({ info }: { info: DtcInfo }) {
  const t = useTheme();
  const { fg } = urgencyColors(t, info.urgency);
  const sourceNote =
    info.source === 'manufacturer'
      ? scanCopy.codes.makeSpecific
      : info.source === 'unknown'
        ? scanCopy.codes.notInList
        : null;
  const spoken = [info.code, URGENCY_LABEL[info.urgency], info.text, sourceNote].filter(Boolean).join('. ');

  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[styles.card, { borderColor: t.border, borderLeftColor: fg, backgroundColor: t.background }]}
    >
      <View style={styles.top}>
        <Text style={[styles.code, { color: t.text }]}>{info.code}</Text>
        <UrgencyBadge urgency={info.urgency} />
      </View>
      <Text style={[styles.text, { color: t.text }]}>{info.text}</Text>
      {sourceNote && <Text style={[styles.note, { color: t.muted }]}>{sourceNote}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderLeftWidth: 4, borderRadius: radius.card, padding: space.md, gap: space.sm },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  code: { fontSize: 18, fontWeight: '700', letterSpacing: 0.5 },
  text: { fontSize: 15, lineHeight: 21 },
  note: { fontSize: 13, fontStyle: 'italic' },
});
