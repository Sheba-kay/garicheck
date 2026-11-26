import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { font, radius, space, useTheme } from '@/theme';

import { Icon, type IconName } from './Icon';

type Props = {
  title: string;
  body: string;
  icon: IconName;
};

/** Placeholder for a tab whose feature ships in a later release. */
export function ComingLater({ title, body, icon }: Props) {
  const t = useTheme();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
        <View style={[styles.iconWrap, { backgroundColor: t.infoBg }]}>
          <Icon name={icon} color={t.info} size={28} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
          {title}
        </Text>
        <Text style={[styles.body, { color: t.muted }]}>{body}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg },
  card: {
    alignItems: 'center',
    gap: space.md,
    padding: space.xl,
    borderWidth: 1,
    borderRadius: radius.card,
  },
  iconWrap: { padding: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  body: { fontSize: font.body - 1, lineHeight: 21, textAlign: 'center' },
});
