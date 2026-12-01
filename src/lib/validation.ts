// Supabase's default minimum password length.
export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns an error message for the sign-in form, or null if it's valid. */
export function validateSignIn(email: string, password: string): string | null {
  if (!email.trim()) return 'Enter your email.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  return null;
}

/** Returns an error message for the sign-up form, or null if it's valid. */
export function validateSignUp(
  email: string,
  password: string,
  confirmPassword: string,
): string | null {
  const signInError = validateSignIn(email, password);
  if (signInError) return signInError;
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

// Upper bound for target sets/reps, to catch typos like 100 instead of 10.
export const MAX_TARGET = 50;

/** Parses a target sets/reps input. Returns a whole number from 1 to MAX_TARGET, or null. */
export function parseTarget(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= 1 && value <= MAX_TARGET ? value : null;
}

// Upper bounds for a logged set, to catch typos like 2250 instead of 225.
export const MAX_WEIGHT = 2000;
export const MAX_REPS = 100;

/** A logged set parsed from the logger inputs. `weight` is null for bodyweight sets. */
export interface SetInput {
  weight: number | null;
  reps: number;
  rpe: number | null;
}

export type SetInputResult = { ok: true; value: SetInput } | { ok: false; error: string };

/**
 * Parses the weight / reps / RPE inputs for one set. Weight and RPE are optional
 * (blank weight = bodyweight). Accepts a comma as the decimal separator.
 */
export function parseSetInput(weightText: string, repsText: string, rpeText: string): SetInputResult {
  const weightRaw = weightText.trim().replace(',', '.');
  const repsRaw = repsText.trim();
  const rpeRaw = rpeText.trim().replace(',', '.');

  let weight: number | null = null;
  if (weightRaw) {
    if (!/^\d+(\.\d{1,2})?$/.test(weightRaw) || Number(weightRaw) > MAX_WEIGHT) {
      return { ok: false, error: `Weight must be a number from 0 to ${MAX_WEIGHT}.` };
    }
    weight = Number(weightRaw);
  }

  if (!/^\d+$/.test(repsRaw) || Number(repsRaw) < 1 || Number(repsRaw) > MAX_REPS) {
    return { ok: false, error: `Reps must be a whole number from 1 to ${MAX_REPS}.` };
  }
  const reps = Number(repsRaw);

  let rpe: number | null = null;
  if (rpeRaw) {
    const value = Number(rpeRaw);
    if (!/^\d+(\.5)?$/.test(rpeRaw) || value < 1 || value > 10) {
      return { ok: false, error: 'RPE must be from 1 to 10 (half steps allowed).' };
    }
    rpe = value;
  }

  return { ok: true, value: { weight, reps, rpe } };
}
