import { BluetoothAdapter } from './bluetooth/bluetoothAdapter';
import { SimulatedAdapter } from './simulated/simulatedAdapter';
import type { AdapterKind, ObdAdapter } from './types';

export function createAdapter(kind: AdapterKind): ObdAdapter {
  switch (kind) {
    case 'simulated':
      return new SimulatedAdapter();
    case 'bluetooth':
      // The native library loads only on connect, so creating this is safe in Expo Go.
      return new BluetoothAdapter();
  }
}
