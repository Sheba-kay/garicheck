# src/storage: on device database

Everything the app keeps on the phone lives in one SQLite database, `garicheck.db` (`expo-sqlite`, included in Expo Go). Nothing leaves the phone. Governed by [spec 0005](../../docs/specs/0005-scan-history.md) (scan history) and [spec 0006](../../docs/specs/0006-maintenance-reminders.md) (reminders), both `Assumed`.

## Shape

- [db.ts](db.ts): `DB_NAME` and `migrateDb`. `SQLiteProvider` in [src/app/_layout.tsx](../app/_layout.tsx) opens the database once and runs `migrateDb` in `onInit`. Screens get it with `useSQLiteContext()`.
- Each feature keeps its queries in its own folder and takes the database as an argument:
  - [src/history/scanStore.ts](../history/scanStore.ts): saved scans (table `scans`). The summary is the parsed `Reading<T>` values as JSON, never raw adapter replies.
  - [src/reminders/reminderStore.ts](../reminders/reminderStore.ts): reminders (table `reminders`) and the hand entered odometer (table `settings`, key `odometer_km`). Due rules are in [src/reminders/status.ts](../reminders/status.ts).

## Rules

- Schema changes go in as a **new entry appended** to `MIGRATIONS` in `db.ts`. It runs once, tracked by `PRAGMA user_version`. Never edit or reorder an entry that has shipped.
- Bind values with `?` (`runAsync(sql, ...values)`); never build SQL by joining in user input.
- A saved scan from the simulator is stored with `simulated = 1` and is always labelled "Simulated". Saved data is always shown as old, not live.

## Agent skills

- [expo-sqlite](../../.agents/skills/expo-sqlite/): `expo/expo`, Expo's own conventions for `expo-sqlite`: queries, `SQLiteProvider`, migrations, transactions.

_Drafted by /sync from the introducing change, worth a quick human pass._
