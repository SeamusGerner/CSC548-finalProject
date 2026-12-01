// Estimated 1RM and personal record (PR) detection. Pure functions, no I/O.

/**
 * Estimated one-rep max using the Epley formula: weight × (1 + reps / 30).
 * A single rep is its own 1RM. Returns null for bodyweight sets or 0 reps.
 * Most accurate up to ~10 reps; higher-rep sets give rougher estimates.
 */
export function estimateOneRepMax(weight: number | null, reps: number | null): number | null {
  if (weight === null || reps === null || weight <= 0 || reps < 1) return null;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export type PrKind = 'weight' | 'e1rm';

/** The fields PR detection needs from a set. */
export interface SetLike {
  id: string;
  exercise_id: string;
  weight: number | null;
  reps: number | null;
}

/** A set from another workout, with that workout's id and date. */
export interface DatedSet extends SetLike {
  workout_id: string;
  /** YYYY-MM-DD */
  date: string;
}

interface Bests {
  weight: number;
  e1rm: number;
}

function bestsOf(sets: readonly SetLike[]): Bests {
  let weight = 0;
  let e1rm = 0;
  for (const set of sets) {
    if (set.weight !== null && (set.reps ?? 0) >= 1) weight = Math.max(weight, set.weight);
    e1rm = Math.max(e1rm, estimateOneRepMax(set.weight, set.reps) ?? 0);
  }
  return { weight, e1rm };
}

/**
 * Finds the PRs set in a workout. For each exercise, the workout's heaviest set
 * is a weight PR, and its best estimated-1RM set is an e1RM PR, if it beats every
 * set from workouts dated before this one. The first time an exercise is done
 * there's nothing to beat, so it isn't a PR. Only the first set to hit the new
 * best gets the badge.
 *
 * Returns the PR kinds for each set id that set one.
 */
export function findPersonalRecords(
  workout: { id: string; date: string },
  sets: readonly SetLike[],
  history: readonly DatedSet[],
): Map<string, PrKind[]> {
  const records = new Map<string, PrKind[]>();
  const add = (setId: string, kind: PrKind) => {
    records.set(setId, [...(records.get(setId) ?? []), kind]);
  };

  const exerciseIds = new Set(sets.map((s) => s.exercise_id));
  for (const exerciseId of exerciseIds) {
    const prior = history.filter(
      (h) => h.exercise_id === exerciseId && h.workout_id !== workout.id && h.date < workout.date,
    );
    if (prior.length === 0) continue;
    const before = bestsOf(prior);

    let bestWeight: { id: string; value: number } | null = null;
    let bestE1rm: { id: string; value: number } | null = null;
    for (const set of sets) {
      if (set.exercise_id !== exerciseId) continue;
      if (set.weight !== null && (set.reps ?? 0) >= 1 && set.weight > (bestWeight?.value ?? 0)) {
        bestWeight = { id: set.id, value: set.weight };
      }
      const e1rm = estimateOneRepMax(set.weight, set.reps);
      if (e1rm !== null && e1rm > (bestE1rm?.value ?? 0)) bestE1rm = { id: set.id, value: e1rm };
    }

    if (bestWeight && bestWeight.value > before.weight) add(bestWeight.id, 'weight');
    if (bestE1rm && bestE1rm.value > before.e1rm) add(bestE1rm.id, 'e1rm');
  }
  return records;
}

/** One point on an exercise's progress chart: the best set from one day. */
export interface ProgressPoint {
  /** YYYY-MM-DD */
  date: string;
  /** Best estimated 1RM that day. */
  e1rm: number;
  /** The set that produced it. */
  weight: number;
  reps: number;
}

/**
 * The best estimated 1RM per day, oldest first, for an exercise's history.
 * Bodyweight sets (no e1RM) are skipped.
 */
export function progressSeries(history: readonly DatedSet[]): ProgressPoint[] {
  const byDate = new Map<string, ProgressPoint>();
  for (const set of history) {
    const e1rm = estimateOneRepMax(set.weight, set.reps);
    if (e1rm === null || set.weight === null || set.reps === null) continue;
    const current = byDate.get(set.date);
    if (!current || e1rm > current.e1rm) {
      byDate.set(set.date, { date: set.date, e1rm, weight: set.weight, reps: set.reps });
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Headline numbers for an exercise's progress screen. */
export interface ExerciseStats {
  bestE1rm: number | null;
  heaviest: number | null;
  sessions: number;
  totalSets: number;
}

export function exerciseStats(history: readonly DatedSet[]): ExerciseStats {
  const { weight, e1rm } = bestsOf(history);
  return {
    bestE1rm: e1rm > 0 ? e1rm : null,
    heaviest: weight > 0 ? weight : null,
    sessions: new Set(history.map((h) => h.workout_id)).size,
    totalSets: history.length,
  };
}

/**
 * The y-axis range for a chart of `values`, padded 10% so points don't sit on
 * the edges. A flat line gets ±10% (or ±1) around its value.
 */
export function chartDomain(values: readonly number[]): { min: number; max: number } {
  if (values.length === 0) return { min: 0, max: 1 };
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = hi > lo ? (hi - lo) * 0.1 : Math.max(Math.abs(hi) * 0.1, 1);
  return { min: Math.max(0, lo - pad), max: hi + pad };
}
