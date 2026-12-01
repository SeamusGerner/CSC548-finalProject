import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import { clearActiveWorkoutId, getActiveWorkoutId } from '../lib/activeWorkout';
import { errorMessage } from '../lib/errors';
import { formatWorkoutDate, groupSetsByExercise } from '../lib/workoutLogic';
import {
  deleteWorkout,
  getWorkout,
  listSets,
  type LoggedSet,
  type WorkoutWithDay,
} from '../lib/workouts';

export default function WorkoutDetailScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const router = useRouter();
  const [workout, setWorkout] = useState<WorkoutWithDay | null>(null);
  const [sets, setSets] = useState<LoggedSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [workoutData, setData] = await Promise.all([getWorkout(workoutId), listSets(workoutId)]);
      setWorkout(workoutData);
      setSets(setData);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [workoutId]);

  // Reload on focus so edits made on the edit screen show up here.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const groups = useMemo(() => [...groupSetsByExercise(sets).values()], [sets]);

  function confirmDelete() {
    Alert.alert('Delete workout?', 'This workout and all its sets will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWorkout(workoutId);
            if ((await getActiveWorkoutId()) === workoutId) await clearActiveWorkoutId();
            router.back();
          } catch (e) {
            setError(errorMessage(e));
          }
        },
      },
    ]);
  }

  if (loading) {
    return <ActivityIndicator style={styles.spinner} />;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: workout?.split_day?.name ?? 'Workout' }} />

      {error && <Text style={styles.error}>{error}</Text>}
      {workout && <Text style={styles.date}>{formatWorkoutDate(workout.date)}</Text>}

      {groups.length === 0 && <Text style={styles.empty}>No sets logged.</Text>}
      {groups.map((group) => (
        <View key={group[0].exercise_id} style={styles.card}>
          <Text style={styles.name}>{group[0].exercise.name}</Text>
          {group.map((set, index) => (
            <View key={set.id} style={styles.setRow}>
              <Text style={styles.setNo}>{index + 1}</Text>
              <Text style={styles.setText}>
                {set.weight === null ? 'BW' : set.weight} × {set.reps ?? 0}
                {set.rpe !== null && `  @${set.rpe}`}
              </Text>
            </View>
          ))}
        </View>
      ))}

      {workout?.notes && (
        <View style={styles.card}>
          <Text style={styles.name}>Notes</Text>
          <Text style={styles.notes}>{workout.notes}</Text>
        </View>
      )}

      <Button title="Edit Workout" onPress={() => router.push(`/history/edit/${workoutId}`)} />
      <View style={styles.danger}>
        <Button title="Delete Workout" variant="danger" onPress={confirmDelete} />
      </View>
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
  date: {
    color: '#666',
    marginBottom: 12,
  },
  empty: {
    color: '#666',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  setNo: {
    width: 24,
    color: '#666',
    fontWeight: '600',
  },
  setText: {
    fontSize: 16,
  },
  notes: {
    fontSize: 15,
    color: '#333',
  },
  danger: {
    marginTop: 12,
  },
});
