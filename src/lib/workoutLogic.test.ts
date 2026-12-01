import {
  buildExerciseOrder,
  formatShortDate,
  formatWorkoutDate,
  groupSetsByExercise,
  nextSetNo,
  summarizeSets,
  toLocalDateString,
} from './workoutLogic';

describe('toLocalDateString', () => {
  it('formats a local date as YYYY-MM-DD with zero padding', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('nextSetNo', () => {
  const sets = [
    { exercise_id: 'bench', set_no: 1 },
    { exercise_id: 'bench', set_no: 3 },
    { exercise_id: 'squat', set_no: 1 },
  ];

  it('returns one past the highest set_no for the exercise', () => {
    expect(nextSetNo(sets, 'bench')).toBe(4);
  });

  it('starts at 1 for an exercise with no sets', () => {
    expect(nextSetNo(sets, 'row')).toBe(1);
  });
});

describe('buildExerciseOrder', () => {
  it('lists planned, then logged, then added exercises without duplicates', () => {
    const sets = [{ exercise_id: 'curl' }, { exercise_id: 'bench' }, { exercise_id: 'curl' }];
    expect(buildExerciseOrder(['bench', 'squat'], sets, ['dip', 'curl'])).toEqual([
      'bench',
      'squat',
      'curl',
      'dip',
    ]);
  });

  it('handles an empty workout', () => {
    expect(buildExerciseOrder([], [], [])).toEqual([]);
  });
});

describe('groupSetsByExercise', () => {
  it('groups by exercise and sorts each group by set_no', () => {
    const groups = groupSetsByExercise([
      { exercise_id: 'bench', set_no: 2 },
      { exercise_id: 'squat', set_no: 1 },
      { exercise_id: 'bench', set_no: 1 },
    ]);
    expect(groups.get('bench')?.map((s) => s.set_no)).toEqual([1, 2]);
    expect(groups.get('squat')?.map((s) => s.set_no)).toEqual([1]);
    expect(groups.has('row')).toBe(false);
  });
});

describe('formatWorkoutDate', () => {
  it('formats an ISO date with its weekday', () => {
    expect(formatWorkoutDate('2026-11-30')).toBe('Mon, Nov 30, 2026');
  });

  it('reads the date as local, not UTC', () => {
    expect(formatWorkoutDate('2026-01-01')).toBe('Thu, Jan 1, 2026');
  });
});

describe('summarizeSets', () => {
  it('counts distinct exercises and total sets', () => {
    const sets = [{ exercise_id: 'bench' }, { exercise_id: 'bench' }, { exercise_id: 'row' }];
    expect(summarizeSets(sets)).toEqual({ exerciseCount: 2, setCount: 3 });
  });

  it('handles a workout with no sets', () => {
    expect(summarizeSets([])).toEqual({ exerciseCount: 0, setCount: 0 });
  });
});

describe('formatShortDate', () => {
  it('formats month and day', () => {
    expect(formatShortDate('2026-11-05')).toBe('Nov 5');
  });
});
