import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import Button from '../components/Button';
import SetSummary from '../components/SetSummary';
import { clearActiveWorkoutId, getActiveWorkoutId } from '../lib/activeWorkout';
import { errorMessage } from '../lib/errors';
import { findPersonalRecords, type DatedSet } from '../lib/progress';
import { formatWorkoutDate, groupSetsByExercise } from '../lib/workoutLogic';
import {
  deleteWorkout,
  getWorkout,
  listExerciseHistory,
  listSets,
  type LoggedSet,
  type WorkoutWithDay,
} from '../lib/workouts';

export default function WorkoutDetailScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const router = useRouter();
  const [workout, setWorkout] = useState<WorkoutWithDay | null>(null);
  const [sets, setSets] = useState<LoggedSet[]>([]);
  const [history, setHistory] = useState<DatedSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [workoutData, setData] = await Promise.all([getWorkout(workoutId), listSets(workoutId)]);
      setWorkout(workoutData);
      setSets(setData);
      setError(null);
      // PRs are a bonus; don't fail the screen if history can't load.
      const exerciseIds = [...new Set(setData.map((s) => s.exercise_id))];
      setHistory(await listExerciseHistory(exerciseIds).catch(() => []));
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
  const records = useMemo(
    () => (workout ? findPersonalRecords(workout, sets, history) : new Map<string, never[]>()),
    [workout, sets, history],
  );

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${group[0].exercise.name} progress`}
            onPress={() => router.push(`/history/exercise/${group[0].exercise_id}`)}
            style={styles.nameRow}
          >
            <Text style={styles.name}>{group[0].exercise.name}</Text>
            <Text style={styles.progressLink}>Progress ›</Text>
          </Pressable>
          {group.map((set, index) => (
            <SetSummary
              key={set.id}
              set={set}
              number={index + 1}
              records={records.get(set.id)}
            />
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
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    flexShrink: 1,
  },
  progressLink: {
    color: '#1a73e8',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
  notes: {
    fontSize: 15,
    color: '#333',
  },
  danger: {
    marginTop: 12,
  },
});
