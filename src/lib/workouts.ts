// Supabase queries for logging workouts. Each function throws on error.

import type { Exercise, SplitDay, Workout, WorkoutSet } from '../types';
import { check, currentUserId, unwrap } from './db';
import type { DatedSet } from './progress';
import type { SetInput } from './validation';
import { supabase } from './supabase';
import { toLocalDateString } from './workoutLogic';

/** A workout with its split day's name joined in (null for an empty workout). */
export interface WorkoutWithDay extends Workout {
  split_day: Pick<SplitDay, 'name'> | null;
}

/** A logged set with its exercise details joined in. */
export interface LoggedSet extends WorkoutSet {
  exercise: Exercise;
}

/** A split with its days, for choosing what to train. */
export interface SplitWithDays {
  id: string;
  name: string;
  split_days: Pick<SplitDay, 'id' | 'name' | 'day_order'>[];
}

export async function listSplitsWithDays(): Promise<SplitWithDays[]> {
  const splits: SplitWithDays[] = unwrap(
    await supabase.from('splits').select('id, name, split_days(id, name, day_order)').order('name'),
  );
  for (const split of splits) split.split_days.sort((a, b) => a.day_order - b.day_order);
  return splits;
}

// Workouts

/** Starts a workout dated today (local time), optionally for a split day. */
export async function createWorkout(splitDayId: string | null): Promise<Workout> {
  const userId = await currentUserId();
  return unwrap(
    await supabase
      .from('workouts')
      .insert({ user_id: userId, split_day_id: splitDayId, date: toLocalDateString() })
      .select()
      .single(),
  );
}

/** A workout in the history list, with just enough of its sets to summarize it. */
export interface WorkoutSummary extends WorkoutWithDay {
  sets: Pick<WorkoutSet, 'exercise_id'>[];
}

/** All of the user's workouts, newest first. */
export async function listWorkouts(): Promise<WorkoutSummary[]> {
  return unwrap(
    await supabase
      .from('workouts')
      .select('*, split_day:split_days(name), sets(exercise_id)')
      .order('date', { ascending: false }),
  );
}

export async function getWorkout(id: string): Promise<WorkoutWithDay> {
  return unwrap(
    await supabase.from('workouts').select('*, split_day:split_days(name)').eq('id', id).single(),
  );
}

export async function updateWorkoutNotes(id: string, notes: string | null): Promise<void> {
  check(await supabase.from('workouts').update({ notes }).eq('id', id));
}

export async function deleteWorkout(id: string): Promise<void> {
  check(await supabase.from('workouts').delete().eq('id', id));
}

export async function getExercise(id: string): Promise<Exercise> {
  return unwrap(await supabase.from('exercises').select('*').eq('id', id).single());
}

// Sets

export async function listSets(workoutId: string): Promise<LoggedSet[]> {
  return unwrap(
    await supabase
      .from('sets')
      .select('*, exercise:exercises(*)')
      .eq('workout_id', workoutId)
      .order('set_no'),
  );
}

export async function addSet(
  workoutId: string,
  exerciseId: string,
  setNo: number,
  input: SetInput,
): Promise<LoggedSet> {
  return unwrap(
    await supabase
      .from('sets')
      .insert({ workout_id: workoutId, exercise_id: exerciseId, set_no: setNo, ...input })
      .select('*, exercise:exercises(*)')
      .single(),
  );
}

export async function updateSet(id: string, input: SetInput): Promise<void> {
  check(await supabase.from('sets').update(input).eq('id', id));
}

export async function deleteSet(id: string): Promise<void> {
  check(await supabase.from('sets').delete().eq('id', id));
}

/** Every logged set of the given exercises, with its workout's date, for PRs and progress. */
export async function listExerciseHistory(exerciseIds: readonly string[]): Promise<DatedSet[]> {
  if (exerciseIds.length === 0) return [];
  // workout_id is a many-to-one foreign key, so `workout` is one row (the
  // untyped client infers an array).
  type Row = Omit<DatedSet, 'date'> & { workout: { date: string } };
  const rows = unwrap(
    await supabase
      .from('sets')
      .select('id, workout_id, exercise_id, weight, reps, workout:workouts(date)')
      .in('exercise_id', exerciseIds),
  ) as unknown as Row[];
  return rows.map(({ workout, ...set }) => ({ ...set, date: workout.date }));
}
