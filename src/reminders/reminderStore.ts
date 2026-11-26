// Reminders and the hand entered odometer (spec 0006). All on the phone.

import type { SQLiteDatabase } from 'expo-sqlite';

export type ReminderKind = 'date' | 'mileage';

export type Reminder =
  | { id: number; title: string; kind: 'date'; dueDate: string }
  | { id: number; title: string; kind: 'mileage'; dueKm: number };

export type ReminderInput =
  | { title: string; kind: 'date'; dueDate: string }
  | { title: string; kind: 'mileage'; dueKm: number };

type Row = { id: number; title: string; kind: string; due_date: string | null; due_km: number | null };

const toReminder = (row: Row): Reminder =>
  row.kind === 'mileage'
    ? { id: row.id, title: row.title, kind: 'mileage', dueKm: row.due_km ?? 0 }
    : { id: row.id, title: row.title, kind: 'date', dueDate: row.due_date ?? '' };

const columns = (input: ReminderInput) =>
  input.kind === 'date' ? { dueDate: input.dueDate, dueKm: null } : { dueDate: null, dueKm: input.dueKm };

export async function listReminders(db: SQLiteDatabase): Promise<Reminder[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM reminders');
  return rows.map(toReminder);
}

export async function getReminder(db: SQLiteDatabase, id: number): Promise<Reminder | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM reminders WHERE id = ?', id);
  return row ? toReminder(row) : null;
}

export async function addReminder(db: SQLiteDatabase, input: ReminderInput): Promise<number> {
  const { dueDate, dueKm } = columns(input);
  const run = await db.runAsync(
    'INSERT INTO reminders (title, kind, due_date, due_km, created_at) VALUES (?, ?, ?, ?, ?)',
    input.title,
    input.kind,
    dueDate,
    dueKm,
    new Date().toISOString(),
  );
  return run.lastInsertRowId;
}

export async function updateReminder(db: SQLiteDatabase, id: number, input: ReminderInput): Promise<void> {
  const { dueDate, dueKm } = columns(input);
  await db.runAsync(
    'UPDATE reminders SET title = ?, kind = ?, due_date = ?, due_km = ? WHERE id = ?',
    input.title,
    input.kind,
    dueDate,
    dueKm,
    id,
  );
}

export async function deleteReminder(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reminders WHERE id = ?', id);
}

export async function getOdometerKm(db: SQLiteDatabase): Promise<number | null> {
  const row = await db.getFirstAsync<{ value: string | null }>(
    "SELECT value FROM settings WHERE key = 'odometer_km'",
  );
  const n = row?.value ? Number(row.value) : NaN;
  return Number.isFinite(n) ? n : null;
}

export async function setOdometerKm(db: SQLiteDatabase, km: number): Promise<void> {
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('odometer_km', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    String(km),
  );
}
