# 0006 · Maintenance reminders

**Status**: Assumed
**Date**: 2026-11-26
**Authorized by**: Sheba-kay, during /develop (unattended overnight build; the engineer approved Claude choosing between /architect and /develop and running what it recommends)

## Owed decision

How reminders are stored, how "due by mileage" works when the app cannot read the odometer, what counts as "due" versus "overdue", and whether reminders notify outside the app.

## Assumption built on

- **Storage**: the same `garicheck.db` (spec 0005), migration 2 adds:
  - `reminders`: `id INTEGER PRIMARY KEY AUTOINCREMENT`, `title TEXT NOT NULL`, `kind TEXT NOT NULL` (`date` or `mileage`), `due_date TEXT` (`YYYY-MM-DD`, for `date`), `due_km INTEGER` (for `mileage`), `created_at TEXT NOT NULL`.
  - `settings`: `key TEXT PRIMARY KEY`, `value TEXT`. Holds `odometer_km`.
- **One trigger per reminder**: by date or by mileage, not both. Keeps the form and the status simple.
- **Mileage needs your odometer, typed in.** OBD has no standard odometer reading, so the Reminders tab has a "Your odometer" card you update by hand. Mileage reminders show "Enter your odometer to see if this is due" until it is set.
- **Status rules**:
  - Date: *Overdue* when the due date is before today; *Due soon* within 14 days; otherwise *Later*.
  - Mileage: *Overdue* when odometer ≥ due km; *Due soon* within 500 km; otherwise *Later*.
  - Overdue uses the `danger` tokens, Due soon `warning`, Later neutral. The list is sorted Overdue, Due soon, Later, then by due value.
- **In app only, no push notifications** in this release (they would need `expo-notifications`, a permission prompt, and scheduling; deferred). The Home tab is unchanged.
- **Add and edit share one route** `/reminder/[id]` (`id` is `new` for a new reminder), outside the tabs, so it sets `headerRight` to `SimulatedBadge` like every non tab route. Quick title chips: Oil change, Oil filter, Air filter, Service. Dates are typed as `YYYY-MM-DD` with quick buttons (+1, +3, +6 months), so no date picker dependency. Delete is on the edit screen with a confirm.
- Code lives in `src/reminders/` (store and status) plus the routes.

## Code area

`src/storage/db.ts`, `src/reminders/`, `src/app/(tabs)/reminders.tsx`, `src/app/reminder/[id].tsx`, `src/app/_layout.tsx`, `src/content/reminders.ts`

## Requirements

From the scope's Done when:
- You can add, edit, and delete a reminder by date or mileage.
- Due and overdue reminders stand out.
- It all works offline.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect maintenance reminders` to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
