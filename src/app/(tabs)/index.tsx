import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NotDiagnosisNote } from '@/components/NotDiagnosisNote';
import { Notice } from '@/components/Notice';
import { copy } from '@/content/notices';
import { font, space, useTheme } from '@/theme';

/** Home: the safety notices around one clear Scan action (spec 0002, AC-1). Notices are never dismissable. */
export default function Home() {
  const t = useTheme();

  return (
    <ScrollView style={{ backgroundColor: t.background }} contentContainerStyle={styles.container}>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.appName, { color: t.text }]}>
          {copy.appName}
        </Text>
        <Text style={[styles.tagline, { color: t.muted }]}>{copy.tagline}</Text>
      </View>

      <Notice
        tone="warning"
        title={copy.parked.title}
        body={copy.parked.body}
        icon={{ ios: 'parkingsign.circle.fill', android: 'local_parking' }}
      />

      <Button
        size="large"
        label={copy.scanButton}
        icon={{ ios: 'car.fill', android: 'directions_car' }}
        accessibilityHint="Opens the scan screen to connect to your car's adapter."
        onPress={() => router.push('/scan')}
      />

      <View style={styles.notes}>
        <Notice tone="info" body={copy.coverage} icon={{ ios: 'car.fill', android: 'directions_car' }} />
        <Notice tone="info" body={copy.readOnly} icon={{ ios: 'eye.fill', android: 'visibility' }} />
        <NotDiagnosisNote />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.lg, gap: space.lg, paddingBottom: space.xl },
  intro: { gap: space.xs, paddingTop: space.xs },
  appName: { fontSize: font.title + 4, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: font.body },
  notes: { gap: space.md, marginTop: space.sm },
});
