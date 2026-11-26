import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { SimulatedBadge } from '@/components/SimulatedBadge';
import { ObdProvider } from '@/obd';
import { DB_NAME, migrateDb } from '@/storage/db';
import { useTheme } from '@/theme';

export default function RootLayout() {
  const scheme = useColorScheme();
  const t = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: t.accent,
      background: t.background,
      card: t.surface,
      text: t.text,
      border: t.border,
      notification: t.danger,
    },
  };

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrateDb}>
      <ObdProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: t.surface },
              headerTintColor: t.text,
              contentStyle: { backgroundColor: t.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            {/* Every route outside (tabs) must set headerRight to the badge (spec 0002 invariant). */}
            <Stack.Screen name="scan" options={{ title: 'Scan', headerRight: () => <SimulatedBadge /> }} />
            <Stack.Screen
              name="scan-history/[id]"
              options={{ title: 'Saved scan', headerRight: () => <SimulatedBadge /> }}
            />
            <Stack.Screen
              name="reminder/[id]"
              options={{ title: 'Reminder', headerRight: () => <SimulatedBadge /> }}
            />
          </Stack>
        </ThemeProvider>
      </ObdProvider>
    </SQLiteProvider>
  );
}
