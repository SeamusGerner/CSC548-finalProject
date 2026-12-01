import { formatWeight, fromKg, KG_PER_LB, toKg } from './units';

describe('toKg / fromKg', () => {
  it('leaves kg unchanged', () => {
    expect(toKg(102.5, 'kg')).toBe(102.5);
    expect(fromKg(102.5, 'kg')).toBe(102.5);
  });

  it('converts pounds to kg', () => {
    expect(toKg(100, 'lb')).toBeCloseTo(45.359237);
  });

  it.each([45, 135, 225, 227.5, 315, 2.5])('round-trips %p lb exactly', (lb) => {
    expect(fromKg(toKg(lb, 'lb'), 'lb')).toBe(lb);
  });

  it('rounds to 2 decimals', () => {
    expect(fromKg(100, 'lb')).toBe(220.46);
  });
});

describe('formatWeight', () => {
  it('formats with the unit', () => {
    expect(formatWeight(toKg(225, 'lb'), 'lb')).toBe('225 lb');
    expect(formatWeight(100, 'kg')).toBe('100 kg');
  });

  it('can round to fewer decimals', () => {
    expect(formatWeight(262.5 * KG_PER_LB, 'lb', 1)).toBe('262.5 lb');
    expect(formatWeight(100, 'lb', 0)).toBe('220 lb');
  });
});
