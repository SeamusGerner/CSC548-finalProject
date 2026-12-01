// Pure helpers for the workout logger.

/** Today's date (or the given date) as a local YYYY-MM-DD string. */
export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The set_no to give the next set of `exerciseId` (one past the highest so far). */
export function nextSetNo(
  sets: readonly { exercise_id: string; set_no: number }[],
  exerciseId: string,
): number {
  let max = 0;
  for (const set of sets) {
    if (set.exercise_id === exerciseId && set.set_no > max) max = set.set_no;
  }
  return max + 1;
}

/**
 * The exercises to show in the logger, in order: planned exercises first, then
 * exercises that already have sets, then ones the user just added. No duplicates.
 */
export function buildExerciseOrder(
  plannedIds: readonly string[],
  sets: readonly { exercise_id: string }[],
  addedIds: readonly string[],
): string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const id of [...plannedIds, ...sets.map((s) => s.exercise_id), ...addedIds]) {
    if (!seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }
  return order;
}

/** Groups sets by exercise, keeping each group sorted by set_no. */
export function groupSetsByExercise<T extends { exercise_id: string; set_no: number }>(
  sets: readonly T[],
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const set of sets) {
    const group = groups.get(set.exercise_id);
    if (group) group.push(set);
    else groups.set(set.exercise_id, [set]);
  }
  for (const group of groups.values()) group.sort((a, b) => a.set_no - b.set_no);
  return groups;
}
