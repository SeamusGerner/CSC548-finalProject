// Weight unit conversion. Weights are stored in lb and shown in the user's unit.

import type { WeightUnit } from '../types';

export const KG_PER_LB = 0.45359237;

/** Converts a weight entered in `unit` to lb for storage. */
export function toLb(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? value : value / KG_PER_LB;
}

/** Converts a stored lb weight to `unit`, rounded to 2 decimals (102.5 kg round-trips). */
export function fromLb(lb: number, unit: WeightUnit): number {
  const value = unit === 'lb' ? lb : lb * KG_PER_LB;
  return Math.round(value * 100) / 100;
}

/** Formats a stored lb weight in `unit` with at most `decimals` places, e.g. "225 lb". */
export function formatWeight(lb: number, unit: WeightUnit, decimals = 2): string {
  const factor = 10 ** decimals;
  return `${Math.round(fromLb(lb, unit) * factor) / factor} ${unit}`;
}
