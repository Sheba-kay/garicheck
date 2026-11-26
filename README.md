# garicheck

An Android app that connects to a low cost OBD-II adapter and tells everyday Ugandan drivers, in plain language, what their car is reporting: engine fault codes with an urgency level, readiness monitors, coolant temperature, and a battery voltage check. It is read only, works offline, and keeps everything on the phone.

Built with Expo (SDK 58), React Native, Expo Router, TypeScript, and pnpm. Project proposal: [docs/Vehicle Diagnostics Reader Project Proposal.pdf](docs/Vehicle%20Diagnostics%20Reader%20Project%20Proposal.pdf).

## What it does

| Feature | Status |
|---|---|
| Connect and scan, with a clear message and Reconnect when the link drops | Done |
| Fault codes (stored and pending) with plain explanations and an urgency level: **Stop now**, **Check soon**, **Keep an eye on it** | Done |
| Check engine light status | Done |
| Readiness monitors and distance since codes were cleared, with a note on what a recent clear can mean | Done |
| Live coolant temperature with a "Looks normal / Worth checking" indicator | Done |
| Battery voltage check: resting, starting, and charging | Done |
| Scan history, saved on the phone and viewable offline | Done |
| Maintenance reminders by date or by mileage | Done |
| Real Bluetooth OBD adapter (Classic Bluetooth, ELM327) | Built, not yet tested on a real car |

### Simulated adapter

The emulator and Expo Go have no Bluetooth, so the app ships with a **simulated adapter** that answers like a real ELM327 chip. On the Scan screen you can pick one of four simulated cars:

- **Healthy car**: no faults, every reading available
- **Faults present**: check engine light on, stored and pending codes, codes recently cleared
- **Older car, limited support**: an older protocol with fewer readings, so you can see "not available on this car"
- **Connection drops**: the link fails partway through the first scan, so you can see the reconnect flow

A yellow **Simulated adapter** badge shows on every screen while it is in use, and saved simulated scans are labelled "Simulated", so demo data is never mistaken for a real car.

### Safety rules built in

- Read only: the app never clears codes or sends any write command.
- Says clearly that it covers engine and emissions faults only (not airbags, ABS, or gearbox).
- Shows "not available on this car" instead of a blank or a wrong value.
- Marks saved scans as old data, not live readings.
- Reminds you to park with the handbrake on before scanning.
- States that results are information, not a diagnosis.

## Getting started

### What you need

- [Node.js](https://nodejs.org) (LTS) and [pnpm](https://pnpm.io)
- [Android Studio](https://developer.android.com/studio) with an Android emulator (this project uses a Pixel 8, API 36)
- The **Expo Go** app on the emulator (installed for you the first time you run the app)

Full Windows setup, step by step: [docs/SETUP.md](docs/SETUP.md).

### Run it on the emulator

1. Start the emulator from Android Studio (**Device Manager → Pixel 8 → Start**).
2. Install dependencies (first time only):
   ```bash
   pnpm install
   ```
3. Start the app (Android Studio):
   ```bash
   pnpm run android
   ```
   This starts the Expo dev server and opens the app in Expo Go on the emulator. Saving a file reloads the app automatically.
   
4. Start the app (using in-built Expo Go if Android Studio not installed):
   ```bash
   pnpm start
   ```
   This starts the Expo dev server and opens the app in Expo Go client.

If the app shows an error that a file "could not be found" right after you add new files or folders, restart the dev server with a clean cache:

```bash
pnpm start --clear
```

Then press `a` in the terminal to open the app on the emulator.

### Try it

1. On **Home**, tap **Scan my car**.
2. Pick a simulated car, then tap **Connect and scan**.
3. Scroll through the fault codes, readiness, live coolant, and battery checks. Tap **Start check** under Starting voltage to simulate starting the engine, and watch the coolant warm up.
4. Open the **History** tab to see the scan you just saved, and the **Reminders** tab to add an oil change reminder.

### Use a real OBD adapter

A real adapter needs a **development build** on a physical Android phone (Expo Go cannot use Bluetooth). The short version:

```bash
npx expo run:android --device
```

Then pair the adapter in the phone's Bluetooth settings (PIN usually `1234` or `0000`), and on the Scan screen choose **Adapter: Bluetooth OBD adapter**. Full steps and troubleshooting are in section 9 of [docs/SETUP.md](docs/SETUP.md). Please log every car you test in [docs/car-tests.md](docs/car-tests.md).

## Checks

```bash
pnpm exec tsc --noEmit    # typecheck
pnpm run lint             # lint
pnpm dlx expo-doctor      # dependency and config health
```

Add packages with `npx expo install <package>`, so their versions match the Expo SDK.

## Project structure

```
src/
  app/            Screens and navigation (Expo Router; every file is a route)
    (tabs)/       Home, History, and Reminders tabs
    scan.tsx      The connect and scan flow
    scan-history/ One saved scan
    reminder/     Add or edit a reminder
  obd/            OBD adapter layer: the simulated and Bluetooth adapters, the ELM327 parser,
                  the read only command service, and the fault code table
  scan/           Scan flow, live coolant polling, battery checks, indicator thresholds
  history/        Saving and reading scan history
  reminders/      Reminder storage and due date rules
  storage/        The on device SQLite database and its migrations
  components/     Shared UI (buttons, notices, results sections)
  content/        All on screen wording, in one place per area
  theme/          Colors and spacing for light and dark mode
docs/
  scope/scope.md  Feature plan and progress
  specs/          Design decisions, one file per feature
  SETUP.md        Development setup and real adapter testing
  car-tests.md    Log of cars tested with a real adapter
design.md         Visual design rules
```

Each main area has an `AGENTS.md` file that explains its rules, for example [src/obd/AGENTS.md](src/obd/AGENTS.md).

## Known limits

- The real Bluetooth adapter assumes a **Classic Bluetooth** ELM327. A BLE adapter (often sold as "iOS compatible") would need a different library. See [spec 0007](docs/specs/0007-real-bluetooth-adapter.md).
- The Bluetooth library (`react-native-bluetooth-classic`) is not yet confirmed to work on React Native's New Architecture; this gets tested on the first phone build.
- Indicator limits (coolant flagged above 105 °C, the voltage thresholds) are starting values and still need to be confirmed by a mechanic. They live in [src/scan/thresholds.ts](src/scan/thresholds.ts).
- Reminders show inside the app only; there are no push notifications yet.
- Android is the target platform. iOS is not set up.
