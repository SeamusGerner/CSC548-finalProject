// Weight unit conversion. Weights are stored in kg and shown in the user's unit.

import type { WeightUnit } from '../types';

export const KG_PER_LB = 0.45359237;

/** Converts a weight entered in `unit` to kg for storage. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

/** Converts a stored kg weight to `unit`, rounded to 2 decimals (225 lb round-trips). */
export function fromKg(kg: number, unit: WeightUnit): number {
  const value = unit === 'kg' ? kg : kg / KG_PER_LB;
  return Math.round(value * 100) / 100;
}

/** Formats a stored kg weight in `unit` with at most `decimals` places, e.g. "225 lb". */
export function formatWeight(kg: number, unit: WeightUnit, decimals = 2): string {
  const factor = 10 ** decimals;
  return `${Math.round(fromKg(kg, unit) * factor) / factor} ${unit}`;
}
