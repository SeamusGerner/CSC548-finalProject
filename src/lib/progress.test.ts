import {
  chartDomain,
  estimateOneRepMax,
  exerciseStats,
  findPersonalRecords,
  progressSeries,
  type DatedSet,
} from './progress';

describe('estimateOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimateOneRepMax(225, 5)).toBeCloseTo(262.5);
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(133.33, 2);
  });

  it('returns the weight for a single rep', () => {
    expect(estimateOneRepMax(315, 1)).toBe(315);
  });

  it.each([
    [null, 5],
    [0, 5],
    [100, 0],
    [100, null],
  ])('returns null for weight %p × reps %p', (weight, reps) => {
    expect(estimateOneRepMax(weight, reps)).toBeNull();
  });
});

describe('findPersonalRecords', () => {
  const workout = { id: 'w3', date: '2026-11-30' };
  const history: DatedSet[] = [
    { id: 'h1', workout_id: 'w1', date: '2026-11-20', exercise_id: 'bench', weight: 200, reps: 5 },
    { id: 'h2', workout_id: 'w2', date: '2026-11-25', exercise_id: 'bench', weight: 205, reps: 3 },
  ];
  // Prior bests: heaviest 205; best e1RM 200 × 5 = 233.33.

  it('flags a heavier set as both a weight and an e1RM PR', () => {
    const sets = [{ id: 's1', exercise_id: 'bench', weight: 210, reps: 5 }];
    expect(findPersonalRecords(workout, sets, history)).toEqual(new Map([['s1', ['weight', 'e1rm']]]));
  });

  it('flags a rep PR at a lighter weight as an e1RM PR only', () => {
    const sets = [{ id: 's1', exercise_id: 'bench', weight: 200, reps: 8 }];
    expect(findPersonalRecords(workout, sets, history)).toEqual(new Map([['s1', ['e1rm']]]));
  });

  it('flags a heavy single as a weight PR only', () => {
    const sets = [{ id: 's1', exercise_id: 'bench', weight: 215, reps: 1 }];
    expect(findPersonalRecords(workout, sets, history)).toEqual(new Map([['s1', ['weight']]]));
  });

  it('does not flag ties', () => {
    const sets = [{ id: 's1', exercise_id: 'bench', weight: 205, reps: 3 }];
    expect(findPersonalRecords(workout, sets, history).size).toBe(0);
  });

  it('badges only the first set that hits the new best', () => {
    const sets = [
      { id: 's1', exercise_id: 'bench', weight: 210, reps: 5 },
      { id: 's2', exercise_id: 'bench', weight: 210, reps: 5 },
    ];
    expect([...findPersonalRecords(workout, sets, history).keys()]).toEqual(['s1']);
  });

  it('does not flag the first time an exercise is done', () => {
    const sets = [{ id: 's1', exercise_id: 'squat', weight: 135, reps: 5 }];
    expect(findPersonalRecords(workout, sets, history).size).toBe(0);
  });

  it('ignores this workout and later workouts in the history', () => {
    const withLater: DatedSet[] = [
      ...history,
      { id: 'h3', workout_id: 'w4', date: '2026-12-02', exercise_id: 'bench', weight: 300, reps: 5 },
      { id: 's1', workout_id: 'w3', date: '2026-11-30', exercise_id: 'bench', weight: 210, reps: 5 },
    ];
    const sets = [{ id: 's1', exercise_id: 'bench', weight: 210, reps: 5 }];
    expect(findPersonalRecords(workout, sets, withLater).get('s1')).toEqual(['weight', 'e1rm']);
  });

  it('ignores bodyweight sets', () => {
    const sets = [{ id: 's1', exercise_id: 'bench', weight: null, reps: 20 }];
    expect(findPersonalRecords(workout, sets, history).size).toBe(0);
  });
});

describe('progressSeries', () => {
  const history: DatedSet[] = [
    { id: 'a', workout_id: 'w2', date: '2026-11-25', exercise_id: 'bench', weight: 200, reps: 5 },
    { id: 'b', workout_id: 'w1', date: '2026-11-20', exercise_id: 'bench', weight: 185, reps: 5 },
    { id: 'c', workout_id: 'w2', date: '2026-11-25', exercise_id: 'bench', weight: 210, reps: 2 },
    { id: 'd', workout_id: 'w3', date: '2026-11-28', exercise_id: 'bench', weight: null, reps: 10 },
  ];

  it('keeps the best e1RM set per day, oldest first, skipping bodyweight', () => {
    const series = progressSeries(history);
    expect(series.map((p) => [p.date, p.weight, p.reps])).toEqual([
      ['2026-11-20', 185, 5],
      ['2026-11-25', 200, 5], // 233.3 beats 210 × 2 = 224
    ]);
    expect(series[1].e1rm).toBeCloseTo(233.33, 2);
  });

  it('is empty with no weighted sets', () => {
    expect(progressSeries([])).toEqual([]);
  });
});

describe('exerciseStats', () => {
  it('summarizes best e1RM, heaviest weight, sessions, and sets', () => {
    const history: DatedSet[] = [
      { id: 'a', workout_id: 'w1', date: '2026-11-20', exercise_id: 'bench', weight: 200, reps: 5 },
      { id: 'b', workout_id: 'w1', date: '2026-11-20', exercise_id: 'bench', weight: 215, reps: 1 },
      { id: 'c', workout_id: 'w2', date: '2026-11-25', exercise_id: 'bench', weight: 190, reps: 6 },
    ];
    const stats = exerciseStats(history);
    expect(stats.bestE1rm).toBeCloseTo(233.33, 2);
    expect(stats).toMatchObject({ heaviest: 215, sessions: 2, totalSets: 3 });
  });

  it('returns nulls for no weighted sets', () => {
    expect(exerciseStats([])).toEqual({ bestE1rm: null, heaviest: null, sessions: 0, totalSets: 0 });
  });
});

describe('chartDomain', () => {
  it('pads the range by 10%', () => {
    expect(chartDomain([100, 200])).toEqual({ min: 90, max: 210 });
  });

  it('pads a flat line around its value', () => {
    expect(chartDomain([100])).toEqual({ min: 90, max: 110 });
  });

  it('never goes below zero', () => {
    expect(chartDomain([0, 1]).min).toBe(0);
  });

  it('has a default range when empty', () => {
    expect(chartDomain([])).toEqual({ min: 0, max: 1 });
  });
});
