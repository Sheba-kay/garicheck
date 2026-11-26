// Shared OBD types. The adapter is a raw ELM327 text pipe; all OBD knowledge
// lives in ObdService and parse.ts (spec 0001).

export type AdapterKind = 'simulated' | 'bluetooth';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'lost';

export type AdapterErrorCode =
  | 'CONNECT_FAILED'
  | 'NOT_CONNECTED'
  | 'CONNECTION_LOST'
  | 'TIMEOUT'
  | 'COMMAND_NOT_ALLOWED';

export class AdapterError extends Error {
  readonly code: AdapterErrorCode;

  constructor(code: AdapterErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'AdapterError';
    this.code = code;
  }
}

/** The only thing a new adapter (e.g. Bluetooth, feature 9) has to implement. */
export interface ObdAdapter {
  readonly kind: AdapterKind;
  connect(): Promise<void>;
  /** Sends one ELM327 command and resolves with the raw reply, '>' prompt and echo stripped. */
  send(command: string): Promise<string>;
  disconnect(): Promise<void>;
  onStatusChange(listener: (status: ConnectionStatus) => void): () => void;
}

export type Reading<T> = { available: true; value: T } | { available: false };

export type DtcSystem = 'P' | 'C' | 'B' | 'U';

export type Dtc = { code: string; system: DtcSystem; manufacturerSpecific: boolean };

/** Only monitors the car reports as supported. */
export type Monitor = { name: string; ready: boolean };

export type MilAndCounts = { mil: boolean; storedCount: number };

export type LogEntry = { command: string; reply: string; ms: number };

export type ScenarioId = 'healthy' | 'faults' | 'limited' | 'drops';

export type Scenario = {
  id: ScenarioId;
  label: string;
  description: string;
  /** ATDPN reply, e.g. 'A6' (CAN) or 'A3' (ISO 9141-2). */
  protocol: string;
  /** Drives the 0100 / 0120 support bitmasks. */
  supportedPids: number[];
  mil: boolean;
  stored: string[];
  /** null means the car answers mode 07 with NO DATA. */
  pending: string[] | null;
  /** Monitor names as listed in parse.ts monitor tables. */
  notReadyMonitors: string[];
  distanceSinceClearedKm: number;
  coolantStartC: number;
  coolantMaxC: number;
  restingV: number;
  crankMinV: number;
  chargingV: number;
  /** Counted after init, first connection only. */
  dropAfterCommands?: number;
};

export type ScenarioSummary = Pick<Scenario, 'id' | 'label' | 'description'>;
