import { Tabs } from 'expo-router';

import SignOutButton from '../../src/components/SignOutButton';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerRight: () => <SignOutButton /> }}>
      {/* Tabs with their own stack (and header) hide the tab header. */}
      <Tabs.Screen name="(splits)" options={{ title: 'Splits', headerShown: false }} />
      <Tabs.Screen name="log" options={{ title: 'Log Workout', headerShown: false }} />
      <Tabs.Screen name="history" options={{ title: 'History', headerShown: false }} />
      {/* Settings has its own Sign Out button. */}
      <Tabs.Screen name="settings" options={{ title: 'Settings', headerRight: () => null }} />
    </Tabs>
  );
}
