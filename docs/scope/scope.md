# Scope: garicheck

An Android app that connects to a low cost OBD-II adapter and tells everyday Ugandan drivers, in plain language, what their car is reporting: engine fault codes with an urgency level, readiness, coolant temperature, and a battery voltage check. It is read only, offline, and keeps everything on the phone. Source: `docs/Vehicle Diagnostics Reader Project Proposal.pdf`.

**Build approach:** Skateboard (ship the thinnest usable whole first, then grow it release by release).
**Workflow:** Prototype (nothing runs after `/develop` except its own build time self check). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· Alpha`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

**Ground rules for every feature** (from the proposal): read only, never clears codes; says it covers engine and emissions faults only; shows "not available on this car" instead of a blank or wrong value; marks saved data as old, not live; shows a parked only warning; simulated data is always clearly labelled as simulated and never presented as a real connection.

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| A | App scaffold | Existing | existing |
| 1 | Adapter layer & simulated adapter | Foundation | done |
| 2 | Fault code table | Foundation | done |
| 3 | App shell & safety notices | Foundation | done |
| 4 | Connect & scan flow | Release 1: tonight's demo | done |
| 5 | Fault codes & check engine light | Release 1: tonight's demo | done |
| 6 | Readiness & distance since cleared | Release 1: tonight's demo | done |
| 7 | Coolant temperature | Release 1: tonight's demo | done |
| 8 | Battery voltage check | Release 1: tonight's demo | done |
| 9 | Real Bluetooth adapter | Release 2: real adapter | in-progress |
| 10 | Scan history on the phone | Release 3: history & reminders | done |
| 11 | Maintenance reminders | Release 3: history & reminders | done |

## Already built

### A. App scaffold · existing
Expo SDK 58 with Expo Router, TypeScript, pnpm. Boilerplate removed; it shows a blank screen on the Pixel 8 emulator in Expo Go. code in `src/app/`

## Foundations

### 1. Adapter layer & simulated adapter · done
One small adapter interface (connect, send a command, read the reply, disconnect) that every screen talks to, plus a simulated adapter behind it so the whole app runs on the emulator tonight. The real Bluetooth adapter (feature 9) plugs in behind the same interface tomorrow with no screen changes. Keep it thin.
**Done when:** screens only ever talk to the adapter interface; the simulated adapter returns realistic replies for codes, readiness, coolant, and voltage (including an "unsupported" case and a dropped connection case); a clear "Simulated adapter" label shows whenever it is active; switching implementations is a one line change.
spec [0001](../specs/0001-adapter-layer-simulated-adapter.md) · code in `src/obd/`
- [x] Design it (spec): `/architect adapter layer & simulated adapter`
- [x] Build it: `/develop adapter layer & simulated adapter`
  - [x] Types, config, and ELM327 parser (AC-2, AC-3, AC-5)
  - [x] Healthy car end to end: simulator, service, `useObd()` provider, temporary check screen (AC-1, AC-3, AC-9)
  - [x] Remaining scenarios: faults, older car, connection drops (AC-4, AC-5, AC-6)
  - [x] Engine state voltage and coolant model, `SimulatedBadge`, `ScenarioPicker` (AC-7, AC-8, AC-4)

### 2. Fault code table · done
A bundled table of the most common generic P0xxx codes, each with plain language text and one of three urgency levels (Stop now, Check soon, Keep an eye on it). Unknown codes fall back to "Check soon, see a mechanic"; manufacturer specific codes are labelled as such, not guessed.
**Done when:** a lookup returns text and urgency for known codes, the fallback for unknown ones, and the "specific to the make" label for manufacturer codes; pending codes default to Keep an eye on it.
code in `src/obd/faultCodes.ts`
- [x] Build it: `/develop fault code table`

### 3. App shell & safety notices · done
Home screen and navigation, a light consistent look, and the safety notices the proposal requires: parked only warning, engine and emissions only coverage message, "information, not a diagnosis".
**Done when:** the app opens to a home screen with a Scan entry point; the parked only and coverage notices are visible before a scan; the simulated label from feature 1 has a home in the layout.
spec [0002](../specs/0002-app-shell-safety-notices.md) · code in `src/app/`, `src/theme/`, `src/content/`, `src/components/`
- [x] Design it (spec): `/architect app shell & safety notices`
- [x] Build it: `/develop app shell & safety notices`
  - [x] Theme tokens, `useTheme()`, and `design.md` (AC-7, AC-8)
  - [x] Tab shell (Home, History, Reminders), Scan route above the tabs, badge in every header (AC-2, AC-3, AC-4)
  - [x] Home with the four notices, `Notice`, `NotDiagnosisNote`, and the Scan button (AC-1, AC-5, AC-6, AC-9)
  - [x] Scan screen, `ScenarioPicker`, and badge on the theme, plus parked reminder and coverage notice; dark mode and large font check (AC-3, AC-6, AC-7, AC-9)

## Release 1: tonight's demo (simulated adapter)

### 4. Connect & scan flow · done
Pick the adapter (simulated for now), connect, ask the car what it supports, read only that, then show the results. Handles a lost connection with a clear message.
**Done when:** you can connect to the simulated adapter, run a scan, see a results screen, and disconnect cleanly; a dropped connection shows a message and lets you reconnect; unsupported readings show "not available on this car".
spec [0003](../specs/0003-connect-scan-flow.md) (assumed decision, owes `/architect` ratification) · code in `src/app/scan.tsx`, `src/scan/`, `src/components/results/`, `src/content/scan.ts`
- [x] Build it: `/develop connect & scan flow`

### 5. Fault codes & check engine light · done
Shows the check engine light status and every stored and pending code, each with its plain explanation and urgency level.
**Done when:** the results show light on or off, stored and pending codes separately, each with explanation and urgency badge; "no codes found" renders cleanly; the coverage note sits on this screen.
code in `src/components/results/CodesSection.tsx`, `DtcCard.tsx`, `UrgencyBadge.tsx`
- [x] Build it: `/develop fault codes & check engine light`

### 6. Readiness & distance since cleared · done
Shows readiness monitor status and the distance driven since codes were last cleared, so a buyer can see if faults may have been wiped recently.
**Done when:** each supported monitor shows ready or not ready, distance since cleared shows in km, and a short note explains what a recent clear can mean.
code in `src/components/results/ReadinessSection.tsx`
- [x] Build it: `/develop readiness & distance since cleared`

### 7. Coolant temperature · done
Live engine coolant temperature with a simple "looks normal / worth checking" indicator.
**Done when:** the temperature updates live while connected at a sensible polling rate, stops when disconnected, and flags readings above the normal operating range.
spec [0004](../specs/0004-live-coolant-battery-checks.md) (assumed decision, owes `/architect` ratification) · code in `src/scan/useLiveCoolant.ts`, `src/scan/thresholds.ts`, `src/components/results/CoolantSection.tsx`
- [x] Build it: `/develop coolant temperature`

### 8. Battery voltage check · done
Resting, starting, and charging voltage read from the adapter, each with a "looks normal / worth checking" indicator against the stated thresholds (resting ≥ 12.4 V, charging 13.5 to 14.7 V, starting stays above 9.6 V).
**Done when:** each of the three checks shows its value and indicator; the starting check samples quickly for a few seconds and reports the lowest value as approximate; the screen says this is a voltage check, not a battery health test.
spec [0004](../specs/0004-live-coolant-battery-checks.md) (assumed decision, owes `/architect` ratification) · code in `src/scan/useBatteryChecks.ts`, `src/scan/thresholds.ts`, `src/components/results/BatterySection.tsx`
- [x] Build it: `/develop battery voltage check`

## Release 2: real adapter (tomorrow, physical phone)

### 9. Real Bluetooth adapter · in-progress (built, untested on hardware)
A real adapter implementation behind the feature 1 interface, tested on a physical Android phone with a development build (Expo Go and the emulator cannot do Bluetooth). The simulated adapter stays available as a switch.
**Done when:** on a physical phone, the app finds and connects to the adapter, reads voltage and codes from a real car, and recovers from a dropped link; you can switch back to simulated mode; every car tried is noted with make, model, year, and whether it answered.
spec [0007](../specs/0007-real-bluetooth-adapter.md) (assumed: Classic Bluetooth; owes `/architect` once the adapter model is known) · code in `src/obd/bluetooth/`, `src/components/AdapterPicker.tsx` · test steps in `docs/SETUP.md` section 9, car log in `docs/car-tests.md`
- [ ] Design it (spec): `/architect real bluetooth adapter` (confirm Classic vs BLE, ratify spec 0007)
- [x] Build it: `/develop real bluetooth adapter` (typechecks; the simulator still runs in Expo Go; not yet run on a phone)

## Release 3: history & reminders

### 10. Scan history on the phone · done
Save a summary of each scan on the phone so you can review it later with no adapter and no internet.
**Done when:** each finished scan is saved as a summary (not every raw reading); a history list opens offline; an old scan is clearly marked as saved, not live.
spec [0005](../specs/0005-scan-history.md) (assumed decision, owes `/architect` ratification) · code in `src/storage/`, `src/history/`, `src/app/(tabs)/history.tsx`, `src/app/scan-history/[id].tsx`
- [ ] Design it (spec): `/architect scan history on the phone` (ratify the assumed spec 0005)
- [x] Build it: `/develop scan history on the phone`

### 11. Maintenance reminders · done
Set reminders for oil, filters, or service by date or by mileage you enter. Works without the adapter.
**Done when:** you can add, edit, and delete a reminder by date or mileage; due and overdue reminders stand out; it all works offline.
spec [0006](../specs/0006-maintenance-reminders.md) (assumed decision, owes `/architect` ratification) · code in `src/reminders/`, `src/app/(tabs)/reminders.tsx`, `src/app/reminder/[id].tsx`
- [ ] Design it (spec): `/architect maintenance reminders` (ratify the assumed spec 0006)
- [x] Build it: `/develop maintenance reminders`

## Deferred
Out of scope for the current build pass, kept so the plan stays honest.
- **Read the VIN**: fill in vehicle details automatically (proposal: if time allows)
- **Share a scan report**: send a scan to a mechanic (proposal: if time allows)
- **Voltage calibration & manual entry**: apply a multimeter correction, or type a reading when the adapter gives none
- **Polling interval setting**: let the energy experiment switch between 1, 2, and 5 seconds
- **Cached AI explanations**: for codes not in the bundled table · needs a decision
- **Local language wording**: Luganda or Swahili

## Legend

**The decision box.** Every designed feature carries exactly one sub task whose label ends with `(spec)`. Skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it` Alpha+, `Test it` Beta+, `Review it` + `Document it` GA) |
| `in-progress` (building) | `/develop` | milestone sub boxes tick one by one; code pointer filled |
| `done` | **you, when you decide it is**; `/sync` reconciles | at the Prototype tier, after `/develop` is the suggested point to call it done |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop`. The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (pre workflow) and `dropped` (de-scoped, kept for history).
- **Approach tag** beside a heading overrides the project default for that feature; no tag = inherits it.
- **Workflow tier tag** beside a heading (e.g. `· Alpha`) sets that one feature's rigor; no tag inherits the default.
- **Workflow** (header line): **Prototype** = nothing after `/develop`; **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
