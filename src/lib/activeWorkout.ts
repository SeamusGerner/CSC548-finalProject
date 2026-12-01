// Remembers the in-progress workout on this device, so it can be resumed after
// leaving the Log tab or restarting the app.

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'vector.activeWorkoutId';

export async function getActiveWorkoutId(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export async function setActiveWorkoutId(id: string): Promise<void> {
  await AsyncStorage.setItem(KEY, id);
}

export async function clearActiveWorkoutId(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
