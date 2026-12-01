import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import {
  clearActiveWorkoutId,
  getActiveWorkoutId,
  setActiveWorkoutId,
} from '../lib/activeWorkout';
import { errorMessage } from '../lib/errors';
import {
  createWorkout,
  getWorkout,
  listSplitsWithDays,
  type SplitWithDays,
  type WorkoutWithDay,
} from '../lib/workouts';

export default function StartWorkoutScreen() {
  const router = useRouter();
  const [splits, setSplits] = useState<SplitWithDays[]>([]);
  const [active, setActive] = useState<WorkoutWithDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [splitData, activeId] = await Promise.all([listSplitsWithDays(), getActiveWorkoutId()]);
      setSplits(splitData);
      let activeWorkout: WorkoutWithDay | null = null;
      if (activeId) {
        try {
          activeWorkout = await getWorkout(activeId);
        } catch {
          // Deleted, or saved by a different account on this device.
          await clearActiveWorkoutId();
        }
      }
      setActive(activeWorkout);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function start(splitDayId: string | null) {
    setBusy(true);
    try {
      const workout = await createWorkout(splitDayId);
      await setActiveWorkoutId(workout.id);
      setError(null);
      router.push(`/log/session/${workout.id}`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function confirmStart(splitDayId: string | null) {
    if (!active) {
      start(splitDayId);
      return;
    }
    Alert.alert(
      'Start a new workout?',
      'Your workout in progress is saved and stays in History.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start New', onPress: () => start(splitDayId) },
      ],
    );
  }

  if (loading) {
    return <ActivityIndicator style={styles.spinner} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {error && <Text style={styles.error}>{error}</Text>}

      {active && (
        <View style={styles.activeCard}>
          <Text style={styles.activeLabel}>In progress</Text>
          <Text style={styles.activeName}>{active.split_day?.name ?? 'Workout'}</Text>
          <Button title="Resume Workout" onPress={() => router.push(`/log/session/${active.id}`)} />
        </View>
      )}

      <Text style={styles.heading}>Start from a split</Text>
      {splits.length === 0 && (
        <Text style={styles.empty}>No splits yet. Build one in the Splits tab.</Text>
      )}
      {splits.map((split) => (
        <View key={split.id} style={styles.split}>
          <Text style={styles.splitName}>{split.name}</Text>
          {split.split_days.length === 0 && <Text style={styles.empty}>No days in this split.</Text>}
          {split.split_days.map((day) => (
            <Pressable
              key={day.id}
              accessibilityRole="button"
              onPress={() => confirmStart(day.id)}
              disabled={busy}
              style={({ pressed }) => [styles.dayRow, pressed && styles.dayRowPressed]}
            >
              <Text style={styles.dayName}>{day.name}</Text>
              <Text style={styles.chevron}>Start ›</Text>
            </Pressable>
          ))}
        </View>
      ))}

      <Text style={styles.heading}>Or</Text>
      <Button
        title="Start Empty Workout"
        variant="secondary"
        onPress={() => confirmStart(null)}
        loading={busy}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  spinner: {
    marginTop: 32,
  },
  error: {
    color: '#d93025',
    marginBottom: 12,
  },
  activeCard: {
    backgroundColor: '#e8f0fe',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  activeLabel: {
    color: '#1a73e8',
    fontWeight: '600',
    fontSize: 13,
  },
  activeName: {
    fontSize: 18,
    fontWeight: '600',
    marginVertical: 8,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 8,
  },
  empty: {
    color: '#666',
    marginBottom: 8,
  },
  split: {
    marginBottom: 16,
  },
  splitName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    marginBottom: 6,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  dayRowPressed: {
    backgroundColor: '#f1f3f4',
  },
  dayName: {
    fontSize: 16,
  },
  chevron: {
    color: '#1a73e8',
    fontWeight: '600',
  },
});
