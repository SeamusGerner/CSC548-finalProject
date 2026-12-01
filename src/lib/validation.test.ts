import {
  MAX_REPS,
  MAX_TARGET,
  MAX_WEIGHT,
  MIN_PASSWORD_LENGTH,
  parseSetInput,
  parseTarget,
  validateSignIn,
  validateSignUp,
} from './validation';

describe('validateSignIn', () => {
  it('accepts a valid email and password', () => {
    expect(validateSignIn('lifter@example.com', 'secret')).toBeNull();
  });

  it('ignores surrounding whitespace in the email', () => {
    expect(validateSignIn('  lifter@example.com ', 'secret')).toBeNull();
  });

  it('requires an email', () => {
    expect(validateSignIn('   ', 'secret')).toBe('Enter your email.');
  });

  it('rejects a malformed email', () => {
    expect(validateSignIn('lifter@example', 'secret')).toBe('Enter a valid email address.');
  });

  it('requires a password', () => {
    expect(validateSignIn('lifter@example.com', '')).toBe('Enter your password.');
  });
});

describe('validateSignUp', () => {
  it('accepts matching passwords of the minimum length', () => {
    const password = 'a'.repeat(MIN_PASSWORD_LENGTH);
    expect(validateSignUp('lifter@example.com', password, password)).toBeNull();
  });

  it('rejects a short password', () => {
    expect(validateSignUp('lifter@example.com', 'abc', 'abc')).toBe(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
  });

  it('rejects mismatched passwords', () => {
    expect(validateSignUp('lifter@example.com', 'secret1', 'secret2')).toBe(
      'Passwords do not match.',
    );
  });

  it('reports email errors before password errors', () => {
    expect(validateSignUp('', 'abc', 'xyz')).toBe('Enter your email.');
  });
});

describe('parseTarget', () => {
  it('parses a whole number', () => {
    expect(parseTarget('8')).toBe(8);
  });

  it('trims whitespace', () => {
    expect(parseTarget(' 12 ')).toBe(12);
  });

  it('accepts the bounds', () => {
    expect(parseTarget('1')).toBe(1);
    expect(parseTarget(String(MAX_TARGET))).toBe(MAX_TARGET);
  });

  it.each(['', '0', '-3', '2.5', 'ten', String(MAX_TARGET + 1)])('rejects %p', (input) => {
    expect(parseTarget(input)).toBeNull();
  });
});

describe('parseSetInput', () => {
  it('parses weight, reps, and RPE', () => {
    expect(parseSetInput('225', '5', '8')).toEqual({
      ok: true,
      value: { weight: 225, reps: 5, rpe: 8 },
    });
  });

  it('treats blank weight and RPE as null', () => {
    expect(parseSetInput('', '12', ' ')).toEqual({
      ok: true,
      value: { weight: null, reps: 12, rpe: null },
    });
  });

  it('accepts decimals and a comma separator', () => {
    expect(parseSetInput('102,5', '3', '7.5')).toEqual({
      ok: true,
      value: { weight: 102.5, reps: 3, rpe: 7.5 },
    });
  });

  it.each(['-5', 'abc', '1.234', String(MAX_WEIGHT + 1)])('rejects weight %p', (weight) => {
    expect(parseSetInput(weight, '5', '')).toEqual({
      ok: false,
      error: `Weight must be a number from 0 to ${MAX_WEIGHT}.`,
    });
  });

  it.each(['', '0', '2.5', String(MAX_REPS + 1)])('rejects reps %p', (reps) => {
    expect(parseSetInput('100', reps, '')).toEqual({
      ok: false,
      error: `Reps must be a whole number from 1 to ${MAX_REPS}.`,
    });
  });

  it.each(['0', '11', '7.3', 'hard'])('rejects RPE %p', (rpe) => {
    expect(parseSetInput('100', '5', rpe)).toEqual({
      ok: false,
      error: 'RPE must be from 1 to 10 (half steps allowed).',
    });
  });
});
