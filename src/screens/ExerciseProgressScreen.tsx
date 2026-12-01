import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import ProgressChart from '../components/ProgressChart';
import { errorMessage } from '../lib/errors';
import { exerciseStats, progressSeries, type DatedSet } from '../lib/progress';
import { useUnit } from '../lib/unit';
import { formatWeight, fromKg } from '../lib/units';
import { formatShortDate, formatWorkoutDate } from '../lib/workoutLogic';
import { getExercise, listExerciseHistory } from '../lib/workouts';
import type { Exercise } from '../types';

export default function ExerciseProgressScreen() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const { unit } = useUnit();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [history, setHistory] = useState<DatedSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [exerciseData, historyData] = await Promise.all([
        getExercise(exerciseId),
        listExerciseHistory([exerciseId]),
      ]);
      setExercise(exerciseData);
      setHistory(historyData);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const series = useMemo(() => progressSeries(history), [history]);
  const stats = useMemo(() => exerciseStats(history), [history]);
  const chartPoints = useMemo(
    () => series.map((p) => ({ label: formatShortDate(p.date), value: fromKg(p.e1rm, unit) })),
    [series, unit],
  );

  if (loading) {
    return <ActivityIndicator style={styles.spinner} />;
  }

  const tiles = [
    {
      label: 'Best e1RM',
      value: stats.bestE1rm === null ? '–' : formatWeight(stats.bestE1rm, unit, 1),
    },
    {
      label: 'Heaviest',
      value: stats.heaviest === null ? '–' : formatWeight(stats.heaviest, unit),
    },
    { label: 'Sessions', value: String(stats.sessions) },
    { label: 'Sets', value: String(stats.totalSets) },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: exercise?.name ?? 'Progress' }} />

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <View key={tile.label} style={styles.tile}>
            <View style={styles.tileInner}>
              <Text style={styles.tileValue}>{tile.value}</Text>
              <Text style={styles.tileLabel}>{tile.label}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Estimated 1RM ({unit})</Text>
        {series.length === 0 ? (
          <Text style={styles.empty}>
            Log a weighted set of this exercise to start tracking progress.
          </Text>
        ) : (
          <ProgressChart
            points={chartPoints}
            formatValue={(value) => String(Math.round(value))}
          />
        )}
      </View>

      {series.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.heading}>Best set by day</Text>
          {[...series].reverse().map((point) => (
            <View key={point.date} style={styles.row}>
              <Text style={styles.rowDate}>{formatWorkoutDate(point.date)}</Text>
              <Text style={styles.rowValue}>
                {formatWeight(point.weight, unit)} × {point.reps}
              </Text>
            </View>
          ))}
        </View>
      )}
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
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 8,
  },
  tile: {
    width: '50%',
    padding: 4,
  },
  tileInner: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tileValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  tileLabel: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  heading: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  empty: {
    color: '#666',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  rowDate: {
    color: '#555',
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '500',
  },
});
