import { Pressable, StyleSheet, Text } from 'react-native';

import { font, radius, space, useTheme } from '@/theme';

import { Icon, type IconName } from './Icon';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** `large` is the 56 dp primary action (Scan); `regular` is 48 dp. */
  size?: 'large' | 'regular';
  icon?: IconName;
  accessibilityHint?: string;
};

/** Filled accent button. Always at least a 48 dp touch target (AC-9). */
export function Button({ label, onPress, disabled = false, size = 'regular', icon, accessibilityHint }: Props) {
  const t = useTheme();
  const large = size === 'large';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        large ? styles.large : styles.regular,
        { backgroundColor: t.accent, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
      ]}
    >
      {icon ? <Icon name={icon} color={t.onAccent} size={large ? 24 : 20} /> : null}
      <Text style={[large ? styles.largeLabel : styles.label, { color: t.onAccent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.card,
  },
  large: { minHeight: 56, paddingHorizontal: space.xl, paddingVertical: space.md },
  regular: { minHeight: 48, paddingHorizontal: space.lg, paddingVertical: space.sm },
  largeLabel: { fontSize: font.button, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '600' },
});
