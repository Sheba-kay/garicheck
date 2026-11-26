import { StyleSheet, Text, View } from 'react-native';

import { useObd } from '@/obd';

/** Shows "Simulated adapter" whenever the active adapter is simulated (AC-8). */
export function SimulatedBadge() {
  const { isSimulated } = useObd();
  if (!isSimulated) return null;

  return (
    <View style={styles.badge} accessible accessibilityRole="text" accessibilityLabel="Simulated adapter. This is not a real car.">
      <Text style={styles.text}>Simulated adapter</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FDE68A',
    borderColor: '#B45309',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  text: {
    color: '#78350F',
    fontSize: 13,
    fontWeight: '700',
  },
});
