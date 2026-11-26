import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { SimulatedBadge } from '@/components/SimulatedBadge';
import { copy } from '@/content/notices';
import { space, useTheme } from '@/theme';

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon name={name} color={color} size={size} />;
  };

export default function TabsLayout() {
  const t = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.surface },
        headerTintColor: t.text,
        headerRight: () => <SimulatedBadge />,
        headerRightContainerStyle: { paddingRight: space.lg },
        tabBarActiveTintColor: t.accentText,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border },
        tabBarItemStyle: { minHeight: 48 },
        sceneStyle: { backgroundColor: t.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: copy.tabs.home, tabBarIcon: icon({ ios: 'house', android: 'home' }) }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: copy.tabs.history, tabBarIcon: icon({ ios: 'clock.arrow.circlepath', android: 'history' }) }}
      />
      <Tabs.Screen
        name="reminders"
        options={{ title: copy.tabs.reminders, tabBarIcon: icon({ ios: 'bell', android: 'notifications' }) }}
      />
    </Tabs>
  );
}
