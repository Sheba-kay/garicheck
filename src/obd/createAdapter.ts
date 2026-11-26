import { SimulatedAdapter } from './simulated/simulatedAdapter';
import type { AdapterKind, ObdAdapter } from './types';

export function createAdapter(kind: AdapterKind): ObdAdapter {
  switch (kind) {
    case 'simulated':
      return new SimulatedAdapter();
    case 'bluetooth':
      throw new Error('The Bluetooth adapter is feature 9 and is not built yet.');
  }
}
