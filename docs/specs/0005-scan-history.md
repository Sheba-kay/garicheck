# 0005 · Scan history on the phone

**Status**: Assumed
**Date**: 2026-11-26
**Authorized by**: Sheba-kay, during /develop (unattended overnight build; the engineer approved Claude choosing between /architect and /develop and running what it recommends)

## Owed decision

Where scans are stored, what a saved "summary" holds, when a scan is saved, and how history is shown so an old scan is never mistaken for live data.

## Assumption built on

- **Storage: `expo-sqlite`** (the proposal names on device SQLite; it is included in Expo Go for SDK 58). One database `garicheck.db`, opened once by `SQLiteProvider` in the root layout. Migrations run in `onInit` using `PRAGMA user_version` (`src/storage/db.ts`). Nothing leaves the phone.
- **Table `scans`**: `id INTEGER PRIMARY KEY AUTOINCREMENT`, `created_at TEXT` (ISO time the scan finished), `simulated INTEGER` (1 when the simulated adapter produced it), `scenario TEXT` (the simulated car's label, or null), `summary TEXT` (JSON).
- **The summary is the parsed readings, not raw replies**: check engine light and count, stored and pending codes, readiness monitors, distance since cleared, coolant at scan time, and voltage at scan time, each kept as `Reading<T>` so "not available on this car" survives saving. No live coolant samples and no adapter log.
- **When**: every finished scan is saved automatically, once, the moment it finishes. A scan cut off by a dropped link is not saved. The battery checks run after the scan and are not part of the saved summary in this release.
- **Simulated scans are saved too and always labelled "Simulated"** in the list and the detail, so the demo history is never mistaken for a real car.
- **History tab** lists saved scans newest first: date and time, Simulated tag, check engine light, and the number of codes. Empty state says no scans are saved yet.
- **Detail route `/scan-history/[id]`** (outside the tabs, so it sets `headerRight` to `SimulatedBadge` like every non tab route). It opens with a warning banner "Saved scan from <date and time>. This is old data, not a live reading." and reuses the fault code and readiness sections; coolant and voltage show as single "at scan time" values.
- **Delete**: each saved scan can be deleted from its detail screen (with a confirm). No bulk delete in this release.
- Code lives in `src/storage/` (database open and migration) and `src/history/` (save, list, get, delete).

## Code area

`src/storage/`, `src/history/`, `src/app/_layout.tsx`, `src/app/(tabs)/history.tsx`, `src/app/scan-history/[id].tsx`, `src/app/scan.tsx`, `src/content/history.ts`

## Requirements

From the scope's Done when:
- Each finished scan is saved as a summary (not every raw reading).
- A history list opens offline.
- An old scan is clearly marked as saved, not live.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect scan history on the phone` to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
