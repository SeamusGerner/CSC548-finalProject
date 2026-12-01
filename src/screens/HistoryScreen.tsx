import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import ExercisePicker from '../components/ExercisePicker';
import { errorMessage } from '../lib/errors';
import { formatWorkoutDate, summarizeSets } from '../lib/workoutLogic';
import { listWorkouts, type WorkoutSummary } from '../lib/workouts';

export default function HistoryScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setWorkouts(await listWorkouts());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload on focus so newly logged or deleted workouts show up.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) {
    return <ActivityIndicator style={styles.spinner} />;
  }

  return (
    <>
      <FlatList
        contentContainerStyle={styles.container}
        data={workouts}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          load();
        }}
        ListHeaderComponent={
          <>
            {error && <Text style={styles.error}>{error}</Text>}
            <Button
              title="Exercise Progress"
              variant="secondary"
              onPress={() => setPickerOpen(true)}
            />
          </>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No workouts yet. Log one in the Log Workout tab.</Text>
        }
        renderItem={({ item }) => {
          const { exerciseCount, setCount } = summarizeSets(item.sets);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/history/past/${item.id}`)}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.rowText}>
                <Text style={styles.name}>{item.split_day?.name ?? 'Workout'}</Text>
                <Text style={styles.meta}>{formatWorkoutDate(item.date)}</Text>
                <Text style={styles.meta}>
                  {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'} · {setCount}{' '}
                  {setCount === 1 ? 'set' : 'sets'}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        }}
      />
      <ExercisePicker
        visible={pickerOpen}
        title="Exercise Progress"
        excludeIds={[]}
        onSelect={(exercise) => {
          setPickerOpen(false);
          router.push(`/history/exercise/${exercise.id}`);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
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
  empty: {
    color: '#666',
    textAlign: 'center',
    marginTop: 32,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  rowPressed: {
    backgroundColor: '#f1f3f4',
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  meta: {
    color: '#666',
    fontSize: 13,
    marginTop: 2,
  },
  chevron: {
    fontSize: 24,
    color: '#999',
  },
});
