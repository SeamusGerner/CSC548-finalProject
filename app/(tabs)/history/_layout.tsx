import { Stack } from 'expo-router';

import SignOutButton from '../../../src/components/SignOutButton';

export default function HistoryLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: 'History', headerRight: () => <SignOutButton /> }}
      />
      <Stack.Screen name="past/[workoutId]" options={{ title: 'Workout' }} />
      <Stack.Screen name="edit/[workoutId]" options={{ title: 'Edit Workout' }} />
      <Stack.Screen name="exercise/[exerciseId]" options={{ title: 'Progress' }} />
    </Stack>
  );
}
