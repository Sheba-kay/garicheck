// Loads react-native-bluetooth-classic only when its native module exists
// (a development build). In Expo Go and on the emulator it is missing, so the
// library is never evaluated and the app keeps running on the simulator (spec 0007).

import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import type RNBluetoothClassicType from 'react-native-bluetooth-classic';

type Module = typeof RNBluetoothClassicType;

let cached: Module | null | undefined;

export function isBluetoothSupported(): boolean {
  return Platform.OS === 'android' && NativeModules.RNBluetoothClassic != null;
}

export function loadBluetooth(): Module | null {
  if (cached !== undefined) return cached;
  if (!isBluetoothSupported()) {
    cached = null;
    return cached;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  cached = (require('react-native-bluetooth-classic') as { default: Module }).default;
  return cached;
}

/** Asks for the Android 12+ Bluetooth permissions. Resolves false if refused. */
export async function ensureBluetoothPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  if (Platform.Version < 31) return true;
  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
  ]);
  return result[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
}

export type PairedDevice = { name: string; address: string };

/** Paired (bonded) devices; likely OBD adapters first. */
export async function listPairedDevices(): Promise<PairedDevice[]> {
  const bt = loadBluetooth();
  if (!bt) return [];
  if (!(await ensureBluetoothPermission())) throw new Error('PERMISSION');
  if (!(await bt.isBluetoothEnabled())) {
    const enabled = await bt.requestBluetoothEnabled().catch(() => false);
    if (!enabled) throw new Error('DISABLED');
  }
  const devices = await bt.getBondedDevices();
  return devices
    .map((d) => ({ name: d.name || d.address, address: d.address }))
    .sort((a, b) => Number(looksLikeObd(b.name)) - Number(looksLikeObd(a.name)));
}

export function looksLikeObd(name: string): boolean {
  return /obd|elm|v-?link|vgate|konnwei|scan/i.test(name);
}

export function openBluetoothSettings(): void {
  loadBluetooth()?.openBluetoothSettings();
}
