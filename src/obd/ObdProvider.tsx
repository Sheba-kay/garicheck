import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { BluetoothAdapter } from './bluetooth/bluetoothAdapter';
import { isBluetoothSupported, listPairedDevices, openBluetoothSettings, type PairedDevice } from './bluetooth/native';
import { ADAPTER_KIND } from './config';
import { createAdapter } from './createAdapter';
import { ObdService } from './obdService';
import { DEFAULT_SCENARIO_ID, SCENARIO_LIST } from './simulated/scenarios';
import { SimulatedAdapter } from './simulated/simulatedAdapter';
import type { AdapterKind, ConnectionStatus, ObdAdapter, ScenarioId, ScenarioSummary } from './types';

type ObdContextValue = {
  kind: AdapterKind;
  isSimulated: boolean;
  status: ConnectionStatus;
  scenarioId: ScenarioId;
  scenarios: ScenarioSummary[];
  /** Applies on the next connect. Ignored while connecting or connected. */
  setScenario: (id: ScenarioId) => void;
  /** True only in a development build with the Bluetooth module (never in Expo Go). */
  bluetoothSupported: boolean;
  /** Switches adapter implementation. Ignored unless disconnected (spec 0007). */
  setKind: (kind: AdapterKind) => void;
  /** The paired Bluetooth adapter to use, or null. */
  deviceAddress: string | null;
  setDevice: (address: string | null) => void;
  listPairedDevices: () => Promise<PairedDevice[]>;
  openBluetoothSettings: () => void;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  service: ObdService;
};

const ObdContext = createContext<ObdContextValue | null>(null);

type Wired = { adapter: ObdAdapter; service: ObdService };

const wire = (kind: AdapterKind): Wired => {
  const adapter = createAdapter(kind);
  return { adapter, service: new ObdService(adapter) };
};

export function ObdProvider({ children }: { children: ReactNode }) {
  const [{ adapter, service }, setWired] = useState<Wired>(() => wire(ADAPTER_KIND));
  // Status is tracked per service, so switching adapters never shows the old one's status.
  const [tracked, setTracked] = useState<{ service: ObdService; status: ConnectionStatus }>({
    service,
    status: service.status,
  });
  const status = tracked.service === service ? tracked.status : service.status;
  const [scenarioId, setScenarioId] = useState<ScenarioId>(DEFAULT_SCENARIO_ID);
  const [deviceAddress, setDeviceAddress] = useState<string | null>(null);

  useEffect(() => service.onStatusChange((next) => setTracked({ service, status: next })), [service]);

  const simulator = adapter instanceof SimulatedAdapter ? adapter : null;
  const idle = () => service.status === 'disconnected' || service.status === 'lost';

  const setScenario = (id: ScenarioId) => {
    if (!simulator || !idle()) return;
    simulator.setScenario(id);
    setScenarioId(id);
  };

  const setKind = (kind: AdapterKind) => {
    if (kind === adapter.kind || !idle()) return;
    if (kind === 'bluetooth' && !isBluetoothSupported()) return;
    void service.disconnect().catch(() => {});
    const next = wire(kind);
    if (next.adapter instanceof SimulatedAdapter) next.adapter.setScenario(scenarioId);
    if (next.adapter instanceof BluetoothAdapter) next.adapter.setDevice(deviceAddress);
    setWired(next);
  };

  const setDevice = (address: string | null) => {
    setDeviceAddress(address);
    if (adapter instanceof BluetoothAdapter) adapter.setDevice(address);
  };

  const value: ObdContextValue = {
    kind: adapter.kind,
    isSimulated: adapter.kind === 'simulated',
    status,
    scenarioId,
    scenarios: simulator ? SCENARIO_LIST.map(({ id, label, description }) => ({ id, label, description })) : [],
    setScenario,
    bluetoothSupported: isBluetoothSupported(),
    setKind,
    deviceAddress,
    setDevice,
    listPairedDevices,
    openBluetoothSettings,
    connect: () => service.connect(),
    disconnect: () => service.disconnect(),
    service,
  };

  return <ObdContext value={value}>{children}</ObdContext>;
}

export function useObd(): ObdContextValue {
  const value = use(ObdContext);
  if (!value) throw new Error('useObd must be used inside ObdProvider.');
  return value;
}
