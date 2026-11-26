import { StyleSheet, Text, View } from 'react-native';

import { font, radius, space, useTheme } from '@/theme';

import { Icon, type IconName as SymbolName } from './Icon';

type Props = {
  tone: 'warning' | 'info';
  title?: string;
  body: string;
  /** Decorative icon, hidden from screen readers. Defaults per tone. */
  icon?: SymbolName;
};

const defaultIcon: Record<Props['tone'], SymbolName> = {
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  info: { ios: 'info.circle.fill', android: 'info' },
};

/** A themed safety or information card. Wording comes from `@/content/notices`. */
export function Notice({ tone, title, body, icon }: Props) {
  const t = useTheme();
  const fg = tone === 'warning' ? t.warning : t.info;
  const bg = tone === 'warning' ? t.warningBg : t.infoBg;

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={title ? `${title}. ${body}` : body}
      style={[styles.card, { backgroundColor: bg, borderLeftColor: fg }]}
    >
      <Icon name={icon ?? defaultIcon[tone]} color={fg} size={22} style={styles.icon} />
      <View style={styles.textBlock}>
        {title ? <Text style={[styles.title, { color: fg }]}>{title}</Text> : null}
        <Text style={[styles.body, { color: t.text }]}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderLeftWidth: 4,
  },
  icon: { marginTop: 1 },
  textBlock: { flex: 1, gap: space.xs },
  title: { fontSize: font.button, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
});
