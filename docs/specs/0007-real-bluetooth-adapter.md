# 0007 · Real Bluetooth adapter

**Status**: Assumed
**Date**: 2026-11-26
**Authorized by**: Sheba-kay, during /develop (unattended overnight build; the engineer said the adapter type is not known yet and approved building feature 9 on a Classic Bluetooth assumption)

## Owed decision

1. **Classic Bluetooth or BLE.** The adapter arriving on 2026-11-27 is not identified yet. They need different libraries (spec 0001 follow up).
2. Which library, how the user picks the adapter, and how the app switches between the real and simulated adapter at runtime.

## Assumption built on

- **Classic Bluetooth (SPP over RFCOMM)**, because most cheap ELM327 adapters are Classic: they pair in the phone's Bluetooth settings, often with PIN `1234` or `0000`. **If the adapter turns out to be BLE** (sold as "iOS compatible", e.g. Vgate iCar Pro BLE, OBDLink CX), this transport does not apply: write a BLE `ObdAdapter` with `react-native-ble-plx` behind the same interface; nothing above the adapter changes.
- **Library: `react-native-bluetooth-classic`** (installed `1.73.0-rc.17`, the version the registry served). It is a legacy native module; on React Native 0.88 (New Architecture only) it runs through the interop layer. **This is unverified until the first development build on a phone.** If it fails to load there, that is the first thing to check.
- **Expo Go keeps working.** The library is loaded lazily (`require` inside `src/obd/bluetooth/native.ts`) and only when `NativeModules.RNBluetoothClassic` exists. In Expo Go and on the emulator it does not, so the Bluetooth option is hidden and the app runs the simulator exactly as before.
- **Transport** (`src/obd/bluetooth/bluetoothAdapter.ts`) implements `ObdAdapter` only, as spec 0001 requires: connect over RFCOMM with the delimiter `>` (the ELM327 prompt) and ASCII charset; `send` writes `cmd\r`, waits for the next `>` delimited message, strips the echoed command line and blank lines, and returns the rest. No parsing. One command in flight at a time (the service queue already guarantees this). A native disconnect event while connected sets status `lost`.
- **Picking the adapter: from paired devices.** The Scan screen (ready stage) shows an "Adapter" choice, Simulated or Bluetooth, when Bluetooth is available. Bluetooth lists the phone's paired devices (names like `OBDII`, `OBD2`, `V-LINK`, `ELM327` are preselected) with a Refresh button and an "Open Bluetooth settings" button to pair first. In app discovery and pairing are not built (deferred). The choice lasts for the session.
- **Runtime switch**: `ObdProvider` gains `setKind(kind)` (only while disconnected) and recreates the adapter and service. `config.ts` `ADAPTER_KIND` stays the starting kind (`simulated`). Switching back to simulated is one tap.
- **Permissions**: `app.json` declares `BLUETOOTH_CONNECT` and `BLUETOOTH_SCAN` (Android 12+) plus legacy `BLUETOOTH` and `BLUETOOTH_ADMIN`. `BLUETOOTH_CONNECT` is requested at runtime before listing devices or connecting. If Bluetooth is off, the app asks to turn it on (`requestBluetoothEnabled`).
- **Testing needs a development build** on a physical Android phone (`npx expo run:android` with the phone on USB, or `eas build --profile development`). Steps and a car log template are in `docs/SETUP.md` and `docs/car-tests.md`.

## Code area

`src/obd/bluetooth/`, `src/obd/createAdapter.ts`, `src/obd/ObdProvider.tsx`, `src/obd/index.ts`, `src/components/AdapterPicker.tsx`, `src/app/scan.tsx`, `app.json`, `docs/SETUP.md`, `docs/car-tests.md`

## Requirements

From the scope's Done when:
- On a physical phone, the app finds and connects to the adapter, reads voltage and codes from a real car, and recovers from a dropped link.
- You can switch back to simulated mode.
- Every car tried is noted with make, model, year, and whether it answered.

## Ratify

This decision was recorded by /develop, not deliberated. Once you know the adapter model, run `/architect real bluetooth adapter` to confirm Classic versus BLE and ratify (or replace) this spec. Until then it stays flagged as an owed decision.
