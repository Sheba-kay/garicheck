// Owns all OBD knowledge above the raw adapter: init, support detection, the
// one at a time command queue, timeouts, the read only allow list, and a log.

import {
  UNAVAILABLE,
  parseCoolantC,
  parseDistanceKm,
  parseDtcs,
  parseIsCan,
  parseMilAndCounts,
  parseReadiness,
  parseSupportedPids,
  parseVoltage,
  pidHex,
} from './parse';
import {
  AdapterError,
  type ConnectionStatus,
  type Dtc,
  type LogEntry,
  type MilAndCounts,
  type Monitor,
  type ObdAdapter,
  type Reading,
} from './types';

const COMMAND_TIMEOUT_MS = 5000;
const LOG_SIZE = 50;

// Read only guard (AC-9): setup commands, ATRV, mode 01 PIDs, 03 and 07. Nothing else.
const ALLOWED = /^(ATZ|ATE0|ATL0|ATS0|ATH0|ATSP0|ATDPN|ATRV|01[0-9A-F]{2}|03|07)$/;

export class ObdService {
  private _status: ConnectionStatus = 'disconnected';
  private listeners = new Set<(status: ConnectionStatus) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private supported = new Set<number>();
  private isCan = true;
  private log: LogEntry[] = [];

  constructor(private readonly adapter: ObdAdapter) {
    adapter.onStatusChange((status) => {
      // The link being up is not enough: 'connected' waits until init finishes.
      if (status === 'connected') return;
      this.setStatus(status);
    });
  }

  get status(): ConnectionStatus {
    return this._status;
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Resolves once the adapter is set up and the car's supported readings are known. */
  async connect(): Promise<void> {
    if (this._status === 'connected' || this._status === 'connecting') return;
    this.setStatus('connecting');
    this.supported.clear();
    try {
      await this.adapter.connect();
      await this.init();
      this.setStatus('connected');
    } catch (error) {
      await this.adapter.disconnect().catch(() => {});
      this.setStatus('disconnected');
      const detail = error instanceof Error ? error.message : String(error);
      throw new AdapterError('CONNECT_FAILED', `Could not connect: ${detail}`);
    }
  }

  async disconnect(): Promise<void> {
    await this.adapter.disconnect();
    this.setStatus('disconnected');
  }

  private async init(): Promise<void> {
    for (const cmd of ['ATZ', 'ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) await this.send(cmd);

    const isCan = parseIsCan(await this.send('ATDPN'));
    if (isCan === null) throw new Error('Unknown protocol reply.');
    this.isCan = isCan;

    const first = parseSupportedPids(await this.send('0100'), 0x00);
    if (!first) throw new Error('The car did not answer.');
    first.forEach((pid) => this.supported.add(pid));

    if (this.supported.has(0x20)) {
      const second = parseSupportedPids(await this.send('0120'), 0x20);
      second?.forEach((pid) => this.supported.add(pid));
    }
  }

  /**
   * Sends one raw command through the queue. Refuses anything outside the allow
   * list before it reaches the adapter.
   */
  send(command: string): Promise<string> {
    const cmd = command.trim().toUpperCase();
    if (!ALLOWED.test(cmd)) {
      return Promise.reject(new AdapterError('COMMAND_NOT_ALLOWED', `Command not allowed: ${cmd}`));
    }
    const run = this.queue.then(() => this.exec(cmd));
    this.queue = run.catch(() => {});
    return run;
  }

  private async exec(cmd: string): Promise<string> {
    if (this._status === 'lost') throw new AdapterError('CONNECTION_LOST', 'The adapter stopped answering.');
    if (this._status === 'disconnected') throw new AdapterError('NOT_CONNECTED', 'Not connected to an adapter.');

    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new AdapterError('TIMEOUT', `No reply to ${cmd}.`)),
        COMMAND_TIMEOUT_MS,
      );
    });
    try {
      const reply = await Promise.race([this.adapter.send(cmd), timeout]);
      this.record(cmd, reply, started);
      return reply;
    } catch (error) {
      this.record(cmd, error instanceof AdapterError ? `<${error.code}>` : '<ERROR>', started);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private record(command: string, reply: string, started: number): void {
    this.log.push({ command, reply, ms: Date.now() - started });
    if (this.log.length > LOG_SIZE) this.log.shift();
  }

  private setStatus(status: ConnectionStatus): void {
    if (this._status === status) return;
    this._status = status;
    this.listeners.forEach((listener) => listener(status));
  }

  /** Raw mode 01 reply for a PID, or null if the car does not support it (never sent). */
  private async readPid(pid: number): Promise<string | null> {
    if (!this.supported.has(pid)) return null;
    return this.send(`01${pidHex(pid)}`);
  }

  async readMilAndCounts(): Promise<Reading<MilAndCounts>> {
    const reply = await this.readPid(0x01);
    return reply === null ? UNAVAILABLE : parseMilAndCounts(reply);
  }

  async readStoredCodes(): Promise<Reading<Dtc[]>> {
    return parseDtcs(await this.send('03'), 0x03, this.isCan);
  }

  async readPendingCodes(): Promise<Reading<Dtc[]>> {
    return parseDtcs(await this.send('07'), 0x07, this.isCan);
  }

  async readReadiness(): Promise<Reading<Monitor[]>> {
    const reply = await this.readPid(0x01);
    return reply === null ? UNAVAILABLE : parseReadiness(reply);
  }

  async readDistanceSinceClearedKm(): Promise<Reading<number>> {
    const reply = await this.readPid(0x31);
    return reply === null ? UNAVAILABLE : parseDistanceKm(reply);
  }

  async readCoolantC(): Promise<Reading<number>> {
    const reply = await this.readPid(0x05);
    return reply === null ? UNAVAILABLE : parseCoolantC(reply);
  }

  async readVoltage(): Promise<Reading<number>> {
    return parseVoltage(await this.send('ATRV'));
  }

  getLog(): LogEntry[] {
    return [...this.log];
  }
}
