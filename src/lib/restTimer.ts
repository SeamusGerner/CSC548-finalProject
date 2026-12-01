// Pure helpers for the rest timer. The timer stores an end time rather than
// counting down, so it stays correct if the app is backgrounded.

export const REST_PRESETS = [60, 90, 120, 180] as const;
export const DEFAULT_REST_SECONDS = 90;
export const ADJUST_STEP_SECONDS = 15;

/** Formats seconds as m:ss (e.g. 90 -> "1:30"). Negative values show as 0:00. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Whole seconds left until `endsAt` (ms timestamp), rounded up, never negative. */
export function remainingSeconds(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

/** Moves the end time by `deltaSeconds`, but never earlier than `now`. */
export function adjustEndTime(endsAt: number, deltaSeconds: number, now: number): number {
  return Math.max(now, endsAt + deltaSeconds * 1000);
}
