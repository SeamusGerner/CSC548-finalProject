import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import Button from '../components/Button';
import ExerciseLogCard from '../components/ExerciseLogCard';
import ExercisePicker from '../components/ExercisePicker';
import RestTimer from '../components/RestTimer';
import TextField from '../components/TextField';
import { clearActiveWorkoutId, getActiveWorkoutId } from '../lib/activeWorkout';
import { errorMessage } from '../lib/errors';
import { findPersonalRecords, type DatedSet } from '../lib/progress';
import { adjustEndTime, DEFAULT_REST_SECONDS } from '../lib/restTimer';
import { listPlannedExercises, type PlannedExercise } from '../lib/splits';
import type { SetInput } from '../lib/validation';
import {
  buildExerciseOrder,
  formatWorkoutDate,
  groupSetsByExercise,
  nextSetNo,
} from '../lib/workoutLogic';
import {
  addSet,
  deleteSet,
  deleteWorkout,
  getWorkout,
  listExerciseHistory,
  listSets,
  updateSet,
  updateWorkoutNotes,
  type LoggedSet,
  type WorkoutWithDay,
} from '../lib/workouts';
import type { Exercise } from '../types';

export default function WorkoutLoggerScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId: string }>();
  const router = useRouter();
  const [workout, setWorkout] = useState<WorkoutWithDay | null>(null);
  const [sets, setSets] = useState<LoggedSet[]>([]);
  const [planned, setPlanned] = useState<PlannedExercise[]>([]);
  // Exercises added during this session that don't have a set yet.
  const [added, setAdded] = useState<Exercise[]>([]);
  // Past sets of the exercises on screen, for PR detection.
  const [history, setHistory] = useState<DatedSet[]>([]);
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [restSeconds, setRestSeconds] = useState(DEFAULT_REST_SECONDS);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [workoutData, setData, activeId] = await Promise.all([
        getWorkout(workoutId),
        listSets(workoutId),
        getActiveWorkoutId(),
      ]);
      setWorkout(workoutData);
      setSets(setData);
      setNotes(workoutData.notes ?? '');
      setIsActive(activeId === workoutId);
      setPlanned(workoutData.split_day_id ? await listPlannedExercises(workoutData.split_day_id) : []);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [workoutId]);

  useEffect(() => {
    load();
  }, [load]);

  const exercises = useMemo(() => {
    const byId = new Map<string, Exercise>();
    for (const p of planned) byId.set(p.exercise_id, p.exercise);
    for (const s of sets) byId.set(s.exercise_id, s.exercise);
    for (const e of added) byId.set(e.id, e);
    const order = buildExerciseOrder(
      planned.map((p) => p.exercise_id),
      sets,
      added.map((e) => e.id),
    );
    return order.map((id) => byId.get(id)).filter((e): e is Exercise => e !== undefined);
  }, [planned, sets, added]);

  const setsByExercise = useMemo(() => groupSetsByExercise(sets), [sets]);

  // Load history whenever the set of exercises on screen changes. PRs are only a
  // bonus, so a failure here is ignored rather than shown.
  const exerciseKey = exercises.map((e) => e.id).sort().join(',');
  useEffect(() => {
    if (!exerciseKey) return;
    let cancelled = false;
    listExerciseHistory(exerciseKey.split(','))
      .then((rows) => {
        if (!cancelled) setHistory(rows);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [exerciseKey]);

  const records = useMemo(
    () => (workout ? findPersonalRecords(workout, sets, history) : new Map<string, never[]>()),
    [workout, sets, history],
  );

  /** Runs a save, shows any error, and reloads from the server if it fails. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
      load();
    } finally {
      setBusy(false);
    }
  }

  function handleSaveSet(exercise: Exercise, input: SetInput, editing: LoggedSet | null) {
    if (editing) {
      setSets(sets.map((s) => (s.id === editing.id ? { ...s, ...input } : s)));
      run(() => updateSet(editing.id, input));
      return;
    }
    run(async () => {
      const saved = await addSet(workoutId, exercise.id, nextSetNo(sets, exercise.id), input);
      setSets((current) => [...current, saved]);
      if (isActive) setRestEndsAt(Date.now() + restSeconds * 1000);
    });
  }

  function handleDeleteSet(set: LoggedSet) {
    setSets(sets.filter((s) => s.id !== set.id));
    run(() => deleteSet(set.id));
  }

  function handleSelectExercise(exercise: Exercise) {
    setPickerOpen(false);
    setAdded([...added, exercise]);
  }

  /** Saves the notes if they changed. */
  async function saveNotes() {
    const trimmed = notes.trim();
    if (!workout || trimmed === (workout.notes ?? '')) return;
    await updateWorkoutNotes(workout.id, trimmed || null);
    setWorkout({ ...workout, notes: trimmed || null });
  }

  function handleFinish() {
    run(async () => {
      await saveNotes();
      if (isActive) await clearActiveWorkoutId();
      router.back();
    });
  }

  function confirmDiscard() {
    Alert.alert('Discard workout?', 'This workout and all its sets will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await deleteWorkout(workoutId);
            await clearActiveWorkoutId();
            router.back();
          }),
      },
    ]);
  }

  if (loading) {
    return <ActivityIndicator style={styles.spinner} />;
  }

  const title = workout?.split_day?.name ?? 'Workout';
  const plannedById = new Map(planned.map((p) => [p.exercise_id, p]));

  return (
    <>
      <Stack.Screen options={{ title }} />
      {/* The rest timer (in-progress workouts only) is the first child so it sticks
          to the top while scrolling. */}
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={isActive ? [0] : undefined}
      >
        {isActive && (
          <View style={styles.timer}>
            <RestTimer
              endsAt={restEndsAt}
              duration={restSeconds}
              onChangeDuration={setRestSeconds}
              onStart={() => setRestEndsAt(Date.now() + restSeconds * 1000)}
              onAdjust={(delta) =>
                setRestEndsAt((endsAt) =>
                  endsAt === null ? null : adjustEndTime(endsAt, delta, Date.now()),
                )
              }
              onStop={() => setRestEndsAt(null)}
            />
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
        {workout && <Text style={styles.date}>{formatWorkoutDate(workout.date)}</Text>}

        {exercises.length === 0 && (
          <Text style={styles.empty}>No exercises yet. Add one to start logging sets.</Text>
        )}
        {exercises.map((exercise) => {
          const plan = plannedById.get(exercise.id);
          return (
            <ExerciseLogCard
              key={exercise.id}
              exercise={exercise}
              target={plan ? { sets: plan.target_sets, reps: plan.target_reps } : null}
              sets={setsByExercise.get(exercise.id) ?? []}
              records={records}
              disabled={busy}
              onSave={(input, editing) => handleSaveSet(exercise, input, editing)}
              onDelete={handleDeleteSet}
              onInvalid={setError}
            />
          );
        })}

        <Button title="Add Exercise" variant="secondary" onPress={() => setPickerOpen(true)} />

        <TextField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          onEndEditing={() => run(saveNotes)}
          placeholder="How did it go?"
          multiline
          style={styles.notes}
        />

        <Button title={isActive ? 'Finish Workout' : 'Done'} onPress={handleFinish} loading={busy} />
        {isActive && (
          <View style={styles.danger}>
            <Button title="Discard Workout" variant="danger" onPress={confirmDiscard} />
          </View>
        )}

        <ExercisePicker
          visible={pickerOpen}
          excludeIds={exercises.map((e) => e.id)}
          onSelect={handleSelectExercise}
          onClose={() => setPickerOpen(false)}
        />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  timer: {
    backgroundColor: '#f2f2f2',
    paddingTop: 4,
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
  notes: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  danger: {
    marginTop: 12,
  },
});
