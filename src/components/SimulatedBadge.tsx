import { StyleSheet, Text, View } from 'react-native';

import { useObd } from '@/obd';
import { font, radius, space, useTheme } from '@/theme';

/** Shows "Simulated adapter" in the header whenever the active adapter is simulated (spec 0001 AC-8, spec 0002 AC-4). */
export function SimulatedBadge() {
  const { isSimulated } = useObd();
  const t = useTheme();
  if (!isSimulated) return null;

  return (
    <View
      style={[styles.badge, { backgroundColor: t.simBg, borderColor: t.simBorder }]}
      accessible
      accessibilityRole="text"
      accessibilityLabel="Simulated adapter. This is not a real car."
    >
      <Text style={[styles.text, { color: t.simText }]} maxFontSizeMultiplier={1.3} numberOfLines={1}>
        Simulated adapter
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
  },
  text: { fontSize: font.secondary - 1, fontWeight: '700' },
});
