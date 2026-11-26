# 0004 · Live coolant temperature and battery voltage checks

**Status**: Assumed
**Date**: 2026-11-26
**Authorized by**: Sheba-kay, during /develop (unattended overnight build; the engineer approved Claude choosing between /architect and /develop and running what it recommends)

Covers features 7 (coolant temperature) and 8 (battery voltage check). They share the live reading rules, so one record keeps them consistent.

## Owed decision

1. The coolant polling rate ("a sensible polling rate", proposal and scope).
2. The coolant "normal operating range" limit (the proposal says only "flagged when it rises above the normal operating range", to be confirmed in the mechanic's review).
3. How the three voltage checks (resting, starting, charging) are run, and how live polling and the starting check share the one adapter.

## Assumption built on

- **Polling rate: one coolant read every 2 seconds** while connected and showing results. 2 s is the middle of the proposal's 1, 2, 5 s energy experiment. It lives in one constant (`COOLANT_POLL_MS` in `src/scan/useLiveCoolant.ts`) so the deferred "polling interval setting" can change it later. Polling stops when the link is not `connected`, when the screen leaves results, and when the car does not support coolant (PID 05 never sent).
- **Coolant limit: above 105 °C is "Worth checking"; 105 °C or below is "Looks normal".** Most petrol engines run at about 85 to 105 °C. The limit is shown on screen ("Flagged above 105 °C"), as the proposal requires thresholds to be visible. It lives in `src/scan/thresholds.ts` so the mechanic's review can change one number. Below 70 °C the screen adds "Engine still warming up" as plain context, not a warning.
- **Voltage thresholds** come straight from the scope and proposal: resting ≥ 12.4 V, charging 13.5 to 14.7 V, starting stays above 9.6 V. Also in `src/scan/thresholds.ts` and shown on screen.
- **The three voltage checks are guided steps, each with its own button and one line instruction**, in the battery section of the results:
  1. *Resting*: engine off. One `ATRV` read.
  2. *Starting*: tap Start, then start the engine. The app reads `ATRV` back to back as fast as the adapter answers for 5 seconds and reports the lowest value as approximate ("about 10.1 V").
  3. *Charging*: engine running. One `ATRV` read.
  Each shows its value, a Looks normal / Worth checking indicator, and its threshold. The section says this is a voltage check, not a battery health test.
- **Live coolant polling pauses during the starting check** so the voltage samples are not slowed by coolant reads in the one at a time queue.
- The plain "Voltage now" from the scan stays as a first line until the resting check is run.

## Code area

`src/scan/useLiveCoolant.ts`, `src/scan/useBatteryChecks.ts`, `src/scan/thresholds.ts`, `src/components/results/CoolantSection.tsx`, `src/components/results/BatterySection.tsx`, `src/components/results/Indicator.tsx`, `src/app/scan.tsx`, `src/content/scan.ts`

## Requirements

From the scope's Done when:
- Feature 7: the temperature updates live while connected at a sensible polling rate, stops when disconnected, and flags readings above the normal operating range.
- Feature 8: each of the three checks shows its value and indicator; the starting check samples quickly for a few seconds and reports the lowest value as approximate; the screen says this is a voltage check, not a battery health test.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect coolant temperature` (or `battery voltage check`) to deliberate and ratify it, ideally after the mechanic's review confirms the limits. Until then it stays flagged as an owed decision; it does not block marking the features `done`.
