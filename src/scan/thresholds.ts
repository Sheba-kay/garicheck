// Indicator limits (spec 0004). Shown on screen; change them here only,
// for example after the mechanic's review.

export const COOLANT_MAX_NORMAL_C = 105;
export const COOLANT_WARMING_BELOW_C = 70;

export const RESTING_MIN_V = 12.4;
export const CHARGING_MIN_V = 13.5;
export const CHARGING_MAX_V = 14.7;
export const STARTING_MIN_V = 9.6;

export type Verdict = 'normal' | 'check';

export const coolantVerdict = (c: number): Verdict => (c > COOLANT_MAX_NORMAL_C ? 'check' : 'normal');
export const restingVerdict = (v: number): Verdict => (v >= RESTING_MIN_V ? 'normal' : 'check');
export const chargingVerdict = (v: number): Verdict =>
  v >= CHARGING_MIN_V && v <= CHARGING_MAX_V ? 'normal' : 'check';
export const startingVerdict = (v: number): Verdict => (v > STARTING_MIN_V ? 'normal' : 'check');
