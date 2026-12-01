import { estimateOneRepMax, findPersonalRecords, type DatedSet } from './progress';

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
