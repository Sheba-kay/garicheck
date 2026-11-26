import type { ComponentProps } from 'react';
import { Platform, useWindowDimensions, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { SymbolView } from 'expo-symbols';

export type IconName = Extract<ComponentProps<typeof SymbolView>['name'], object>;

type Props = {
  name: IconName;
  color: ColorValue;
  size: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Decorative SymbolView, hidden from screen readers.
 * On Android the symbol is a font glyph that grows with the system font size while
 * SymbolView's box stays fixed, so the glyph clips. Scaling the box by fontScale keeps it whole.
 */
export function Icon({ name, color, size, style }: Props) {
  const { fontScale } = useWindowDimensions();
  const box = Platform.OS === 'android' ? size * fontScale : size;

  return (
    <SymbolView
      name={name}
      tintColor={color}
      size={size}
      style={[{ width: box, height: box }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
