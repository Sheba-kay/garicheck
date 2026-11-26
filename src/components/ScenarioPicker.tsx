import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useObd } from '@/obd';
import { radius, space, useTheme } from '@/theme';

/** Pick a simulated car. Disabled while connecting or connected; applies on the next connect (spec 0001 AC-4). */
export function ScenarioPicker() {
  const { scenarios, scenarioId, setScenario, status } = useObd();
  const t = useTheme();
  if (scenarios.length === 0) return null;

  const disabled = status === 'connected' || status === 'connecting';

  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      <Text style={[styles.heading, { color: t.text }]}>Simulated car</Text>
      {disabled && <Text style={[styles.hint, { color: t.muted }]}>Disconnect to pick a different car.</Text>}
      {scenarios.map((scenario) => {
        const selected = scenario.id === scenarioId;
        return (
          <Pressable
            key={scenario.id}
            onPress={() => setScenario(scenario.id)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityLabel={scenario.label}
            accessibilityState={{ checked: selected, disabled }}
            accessibilityHint={scenario.description}
            style={[
              styles.option,
              {
                backgroundColor: t.surface,
                borderColor: selected ? t.accentText : t.border,
                opacity: disabled ? 0.55 : 1,
              },
            ]}
          >
            <View style={[styles.dot, { borderColor: selected ? t.accentText : t.muted }]}>
              {selected && <View style={[styles.dotFill, { backgroundColor: t.accentText }]} />}
            </View>
            <View style={styles.optionText}>
              <Text style={[styles.label, { color: t.text }]}>{scenario.label}</Text>
              <Text style={[styles.description, { color: t.muted }]}>{scenario.description}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  heading: { fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    padding: space.md,
    borderWidth: 1.5,
    borderRadius: radius.card,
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
