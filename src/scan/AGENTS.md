# src/scan: connect, scan, and live readings

The logic behind the Scan screen ([src/app/scan.tsx](../app/scan.tsx)). Governed by [spec 0003](../../docs/specs/0003-connect-scan-flow.md) (flow) and [spec 0004](../../docs/specs/0004-live-coolant-battery-checks.md) (coolant and battery). Both are `Assumed` until `/architect` ratifies them.

## Shape

- [useScan.ts](useScan.ts) owns the flow. It moves through the stages `ready`, `connecting`, `scanning`, `results`, and `lost`, reads every value once into a `ScanResult` (each one a `Reading<T>`), and disconnects when the Scan screen unmounts.
- [useLiveCoolant.ts](useLiveCoolant.ts) polls coolant every `COOLANT_POLL_MS` (2 s) while connected and showing results, and never for a car without coolant support.
- [useBatteryChecks.ts](useBatteryChecks.ts) runs the resting, starting, and charging checks. The starting check reads `ATRV` back to back for 5 s and keeps the lowest value.
- [thresholds.ts](thresholds.ts) holds every indicator limit and the "Looks normal / Worth checking" verdicts. Change limits here only, and keep them visible on screen.
- [format.ts](format.ts): `show()` turns a `Reading<T>` into text, or "not available on this car".

## Rules

- Screens never call `service.read*()` for a scan themselves; they render from these hooks.
- Live coolant pauses while a battery check runs (`polling` in `scan.tsx`), so the starting check gets the adapter to itself.
- Results UI lives in [src/components/results/](../components/results/), one section per feature (codes, readiness, coolant, battery). All wording lives in [src/content/scan.ts](../content/scan.ts).
- Each finished scan is saved once to history by `useSaveFinishedScans` ([src/history/](../history/)).

_Drafted by /sync from the introducing change, worth a quick human pass._
