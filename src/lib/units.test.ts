import { formatWeight, fromLb, KG_PER_LB, toLb } from './units';

describe('toLb / fromLb', () => {
  it('leaves lb unchanged', () => {
    expect(toLb(225, 'lb')).toBe(225);
    expect(fromLb(225, 'lb')).toBe(225);
  });

  it('converts kg to pounds', () => {
    expect(toLb(100, 'kg')).toBeCloseTo(220.462, 3);
  });

  it.each([20, 60, 100, 102.5, 142.5, 1.25])('round-trips %p kg exactly', (kg) => {
    expect(fromLb(toLb(kg, 'kg'), 'kg')).toBe(kg);
  });

  it('rounds to 2 decimals', () => {
    expect(fromLb(225, 'kg')).toBe(102.06);
  });
});

describe('formatWeight', () => {
  it('formats with the unit', () => {
    expect(formatWeight(225, 'lb')).toBe('225 lb');
    expect(formatWeight(toLb(100, 'kg'), 'kg')).toBe('100 kg');
  });

  it('can round to fewer decimals', () => {
    expect(formatWeight(120 / KG_PER_LB, 'kg', 1)).toBe('120 kg');
    expect(formatWeight(225, 'kg', 0)).toBe('102 kg');
  });
});
