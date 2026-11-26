import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { ADAPTER_KIND } from './config';
import { createAdapter } from './createAdapter';
import { ObdService } from './obdService';
import { DEFAULT_SCENARIO_ID, SCENARIO_LIST } from './simulated/scenarios';
import { SimulatedAdapter } from './simulated/simulatedAdapter';
import type { AdapterKind, ConnectionStatus, ScenarioId, ScenarioSummary } from './types';

type ObdContextValue = {
  kind: AdapterKind;
  isSimulated: boolean;
  status: ConnectionStatus;
  scenarioId: ScenarioId;
  scenarios: ScenarioSummary[];
  /** Applies on the next connect. Ignored while connecting or connected. */
  setScenario: (id: ScenarioId) => void;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  service: ObdService;
};

const ObdContext = createContext<ObdContextValue | null>(null);

export function ObdProvider({ children }: { children: ReactNode }) {
  const [{ adapter, service }] = useState(() => {
    const created = createAdapter(ADAPTER_KIND);
    return { adapter: created, service: new ObdService(created) };
  });
  const [status, setStatus] = useState<ConnectionStatus>(service.status);
  const [scenarioId, setScenarioId] = useState<ScenarioId>(DEFAULT_SCENARIO_ID);

  useEffect(() => service.onStatusChange(setStatus), [service]);

  const simulator = adapter instanceof SimulatedAdapter ? adapter : null;

  const setScenario = (id: ScenarioId) => {
    if (!simulator || service.status === 'connected' || service.status === 'connecting') return;
    simulator.setScenario(id);
    setScenarioId(id);
  };

  const value: ObdContextValue = {
    kind: adapter.kind,
    isSimulated: adapter.kind === 'simulated',
    status,
    scenarioId,
    scenarios: simulator ? SCENARIO_LIST.map(({ id, label, description }) => ({ id, label, description })) : [],
    setScenario,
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
