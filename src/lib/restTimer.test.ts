import { adjustEndTime, formatDuration, remainingSeconds } from './restTimer';

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [90, '1:30'],
    [180, '3:00'],
    [-4, '0:00'],
  ])('formats %p seconds as %p', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});

describe('remainingSeconds', () => {
  it('rounds partial seconds up', () => {
    expect(remainingSeconds(10_000, 8_500)).toBe(2);
  });

  it('is zero once the end time has passed', () => {
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });
});

describe('adjustEndTime', () => {
  it('adds and removes time', () => {
    expect(adjustEndTime(60_000, 15, 0)).toBe(75_000);
    expect(adjustEndTime(60_000, -15, 0)).toBe(45_000);
  });

  it('never moves the end time before now', () => {
    expect(adjustEndTime(10_000, -15, 5_000)).toBe(5_000);
  });
});
