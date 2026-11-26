import { scanCopy } from '@/content/scan';
import type { Reading } from '@/obd';

/** Formats a reading, or "not available on this car" when the car does not report it. */
export function show<T>(reading: Reading<T>, format: (value: T) => string): string {
  return reading.available ? format(reading.value) : scanCopy.notAvailable;
}

export const formatTime = (date: Date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
