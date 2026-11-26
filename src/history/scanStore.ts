// Save, list, get, and delete saved scans (spec 0005). The summary is the
// parsed readings from a finished scan, never raw adapter replies.

import type { SQLiteDatabase } from 'expo-sqlite';

import type { ScanResult } from '@/scan/useScan';

export type ScanSummary = Omit<ScanResult, 'finishedAt'>;

export type SavedScan = {
  id: number;
  createdAt: Date;
  simulated: boolean;
  scenario: string | null;
  summary: ScanSummary;
};

type Row = { id: number; created_at: string; simulated: number; scenario: string | null; summary: string };

const toSaved = (row: Row): SavedScan => ({
  id: row.id,
  createdAt: new Date(row.created_at),
  simulated: row.simulated === 1,
  scenario: row.scenario,
  summary: JSON.parse(row.summary) as ScanSummary,
});

export async function saveScan(
  db: SQLiteDatabase,
  result: ScanResult,
  source: { simulated: boolean; scenario: string | null },
): Promise<number> {
  const { finishedAt, ...summary } = result;
  const run = await db.runAsync(
    'INSERT INTO scans (created_at, simulated, scenario, summary) VALUES (?, ?, ?, ?)',
    finishedAt.toISOString(),
    source.simulated ? 1 : 0,
    source.scenario,
    JSON.stringify(summary),
  );
  return run.lastInsertRowId;
}

export async function listScans(db: SQLiteDatabase): Promise<SavedScan[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM scans ORDER BY created_at DESC, id DESC');
  return rows.map(toSaved);
}

export async function getScan(db: SQLiteDatabase, id: number): Promise<SavedScan | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM scans WHERE id = ?', id);
  return row ? toSaved(row) : null;
}

export async function deleteScan(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM scans WHERE id = ?', id);
}
