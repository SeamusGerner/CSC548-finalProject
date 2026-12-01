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

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Formats a YYYY-MM-DD date like "Mon, Nov 30, 2026" (read as a local date). */
export function formatWorkoutDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[m - 1]} ${d}, ${y}`;
}

/** Counts the distinct exercises and total sets in a workout. */
export function summarizeSets(sets: readonly { exercise_id: string }[]): {
  exerciseCount: number;
  setCount: number;
} {
  return { exerciseCount: new Set(sets.map((s) => s.exercise_id)).size, setCount: sets.length };
}

/** Formats a YYYY-MM-DD date like "Nov 30" for chart labels. */
export function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}
