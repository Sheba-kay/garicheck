# 0003 · Connect & scan flow

**Status**: Assumed
**Date**: 2026-11-26
**Authorized by**: Sheba-kay, during /develop (unattended overnight build; the engineer approved Claude choosing between /architect and /develop and running what it recommends)

## Owed decision

How the scan screen is laid out and moves from connecting to results, where the scan logic lives, what the results screen is made of (features 5 to 8 each fill a part of it), and whether leaving the Scan screen disconnects (spec 0002 left this to feature 4).

## Assumption built on

- **One route, stages instead of extra routes.** `/scan` stays the only scan route. It moves through stages: `ready` (disconnected), `connecting`, `scanning`, `results`, `lost`. No separate results route, so the back arrow always means "leave the scan".
- **Scan logic lives in a hook outside `src/app/`.** `useScan()` in `src/scan/useScan.ts` owns the stage, runs the scan, and returns a `ScanResult`: every reading as a `Reading<T>` (check engine light and counts, stored codes, pending codes, readiness, distance since cleared, coolant, voltage) plus `finishedAt`. Screens never call `service.read*()` themselves for the scan.
- **A scan is one tap.** "Connect and scan" connects, then reads everything at once. Only readings the car reports as supported are asked for (the service already skips the rest). "Scan again" reruns the reads on the live link.
- **The results screen is a stack of sections.** `src/components/results/ResultSection.tsx` is a titled card. Feature 4 ships plain sections (fault codes, readiness, coolant, battery) that show each value or "not available on this car". Features 5 to 8 each replace one section with their richer view, without changing the flow.
- **A lost connection keeps the screen.** When the status turns `lost` (during or after a scan), the screen shows a danger banner "The adapter stopped answering" with a Reconnect button. A scan cut off part way shows no partial results. Results from a finished scan stay on screen with a note that they were read before the link dropped.
- **Leaving the Scan screen disconnects.** The hook disconnects on unmount, so the adapter is never left connected in the background (this also stops live coolant polling for feature 7).
- **Before connect** the screen shows the parked reminder, the coverage notice, and the `ScenarioPicker` (simulated only), then the Connect button. `NotDiagnosisNote` sits under the results.
- **Wording** for the flow lives in `src/content/scan.ts`.
- The temporary adapter check rows and the raw "Starting check" button from spec 0001 are removed; feature 8 owns the starting check.

## Code area

`src/app/scan.tsx`, `src/scan/`, `src/components/results/`, `src/content/scan.ts`

## Requirements

From the scope's Done when:
- You can connect to the simulated adapter, run a scan, see a results screen, and disconnect cleanly.
- A dropped connection shows a message and lets you reconnect.
- Unsupported readings show "not available on this car".

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect connect & scan flow` to deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking the feature `done`.
