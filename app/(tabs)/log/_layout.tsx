import { Stack } from 'expo-router';

import SignOutButton from '../../../src/components/SignOutButton';

export default function LogLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'Log Workout', headerRight: () => <SignOutButton /> }}
      />
      <Stack.Screen name="session/[workoutId]" options={{ title: 'Workout' }} />
    </Stack>
  );
}
