// The one on device database (spec 0005). Opened by SQLiteProvider in the
// root layout; screens get it with useSQLiteContext().

import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'garicheck.db';

const MIGRATIONS: string[] = [
  // 1: scan history (feature 10)
  `CREATE TABLE IF NOT EXISTS scans (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     simulated INTEGER NOT NULL,
     scenario TEXT,
     summary TEXT NOT NULL
   );`,
  // 2: maintenance reminders (feature 11)
  `CREATE TABLE IF NOT EXISTS reminders (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     kind TEXT NOT NULL,
     due_date TEXT,
     due_km INTEGER,
     created_at TEXT NOT NULL
   );
   CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value TEXT
   );`,
];

/** Runs each migration newer than the database's user_version, in order. */
export async function migrateDb(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.execAsync(MIGRATIONS[version]);
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
