// Due status rules (spec 0006). Pure functions, so they are easy to change.

import type { Reminder } from './reminderStore';

export const DUE_SOON_DAYS = 14;
export const DUE_SOON_KM = 500;

export type DueStatus = 'overdue' | 'soon' | 'later' | 'unknown';

const ORDER: Record<DueStatus, number> = { overdue: 0, soon: 1, later: 2, unknown: 3 };

/** Today as YYYY-MM-DD in the phone's own time zone. */
export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole days from today to an ISO date (negative when past). */
export function daysUntil(dueDate: string, now = new Date()): number {
  const [y, m, d] = dueDate.split('-').map(Number);
  const due = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due - today) / 86_400_000);
}

export function dueStatus(r: Reminder, odometerKm: number | null, now = new Date()): DueStatus {
  if (r.kind === 'date') {
    const days = daysUntil(r.dueDate, now);
    if (days < 0) return 'overdue';
    return days <= DUE_SOON_DAYS ? 'soon' : 'later';
  }
  if (odometerKm === null) return 'unknown';
  const left = r.dueKm - odometerKm;
  if (left <= 0) return 'overdue';
  return left <= DUE_SOON_KM ? 'soon' : 'later';
}

/** Overdue first, then due soon, then later; within a group, soonest first. */
export function sortReminders(list: Reminder[], odometerKm: number | null, now = new Date()): Reminder[] {
  const key = (r: Reminder) =>
    r.kind === 'date' ? daysUntil(r.dueDate, now) : odometerKm === null ? r.dueKm : r.dueKm - odometerKm;
  return [...list].sort((a, b) => {
    const s = ORDER[dueStatus(a, odometerKm, now)] - ORDER[dueStatus(b, odometerKm, now)];
    return s !== 0 ? s : key(a) - key(b);
  });
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Today plus N months, as YYYY-MM-DD (day clamped to the month's end). */
export function addMonthsIso(months: number, now = new Date()): string {
  const target = new Date(now.getFullYear(), now.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(now.getDate(), lastDay));
  return todayIso(target);
}
