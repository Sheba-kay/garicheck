import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { useObd } from '@/obd';

/** Pick a simulated car. Disabled while connecting or connected; applies on the next connect (AC-4). */
export function ScenarioPicker() {
  const { scenarios, scenarioId, setScenario, status } = useObd();
  const dark = useColorScheme() === 'dark';
  if (scenarios.length === 0) return null;

  const disabled = status === 'connected' || status === 'connecting';
  const colors = dark ? darkColors : lightColors;

  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      <Text style={[styles.heading, { color: colors.text }]}>Simulated car</Text>
      {disabled && (
        <Text style={[styles.hint, { color: colors.muted }]}>Disconnect to pick a different car.</Text>
      )}
      {scenarios.map((scenario) => {
        const selected = scenario.id === scenarioId;
        return (
          <Pressable
            key={scenario.id}
            onPress={() => setScenario(scenario.id)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            accessibilityHint={scenario.description}
            style={[
              styles.option,
              { borderColor: selected ? colors.accent : colors.border, opacity: disabled ? 0.55 : 1 },
            ]}
          >
            <View style={[styles.dot, { borderColor: colors.accent }]}>
              {selected && <View style={[styles.dotFill, { backgroundColor: colors.accent }]} />}
            </View>
            <View style={styles.optionText}>
              <Text style={[styles.label, { color: colors.text }]}>{scenario.label}</Text>
              <Text style={[styles.description, { color: colors.muted }]}>{scenario.description}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const lightColors = { text: '#111827', muted: '#4B5563', border: '#D1D5DB', accent: '#1D4ED8' };
const darkColors = { text: '#F9FAFB', muted: '#D1D5DB', border: '#4B5563', accent: '#93C5FD' };

const styles = StyleSheet.create({
  group: { gap: 8 },
  heading: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    padding: 12,
    borderWidth: 1.5,
    borderRadius: 10,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotFill: { width: 10, height: 10, borderRadius: 5 },
  optionText: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontWeight: '600' },
  description: { fontSize: 13 },
});
