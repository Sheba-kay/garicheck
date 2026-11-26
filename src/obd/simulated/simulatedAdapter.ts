// Imitates an ELM327 chip in a parked car, in real ELM327 text, so the shared
// parser runs tonight exactly as it will against a real adapter (spec 0001).
// Assumes ATE0 ATL0 ATS0 ATH0: no echo, no spaces, no headers.

import { CONTINUOUS_MONITORS, SPARK_MONITORS, pidHex } from '../parse';
import {
  AdapterError,
  type ConnectionStatus,
  type ObdAdapter,
  type Scenario,
  type ScenarioId,
} from '../types';
import { DEFAULT_SCENARIO_ID, SCENARIOS } from './scenarios';

const INIT_COMMANDS = new Set(['ATZ', 'ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0', 'ATDPN', '0100', '0120']);
const CONNECT_MS = 1200;
const ATZ_MS = 800;
const CRANK_TRIGGER_MS = 500;
const CRANK_MS = 1500;
const NO_DATA = 'NO DATA';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const randomLatency = () => 80 + Math.floor(Math.random() * 171);
const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');

function encodeDtc(code: string): number[] {
  const system = 'PCBU'.indexOf(code[0]);
  const firstDigit = parseInt(code[1], 10);
  const rest = parseInt(code.slice(2), 16);
  return [(system << 6) | (firstDigit << 4) | (rest >> 8), rest & 0xff];
}

/** Bit for each named monitor in a mode 01 PID 01 table. */
function monitorBit(table: (string | null)[], name: string): number {
  const bit = table.indexOf(name);
  return bit < 0 ? 0 : 1 << bit;
}

// Non continuous monitors every simulated (spark ignition) car supports.
const SIM_NON_CONTINUOUS = ['Catalyst', 'EVAP system', 'Oxygen sensor', 'Oxygen sensor heater'];

export class SimulatedAdapter implements ObdAdapter {
  readonly kind = 'simulated' as const;

  private status: ConnectionStatus = 'disconnected';
  private listeners = new Set<(status: ConnectionStatus) => void>();
  private nextScenario: Scenario = SCENARIOS[DEFAULT_SCENARIO_ID];
  private scenario: Scenario = this.nextScenario;
  private hasDropped = false;
  private postInitCount = 0;
  private lastAtrvAt = -Infinity;
  private crankStartedAt: number | null = null;

  /** Applies on the next connect. */
  setScenario(id: ScenarioId): void {
    this.nextScenario = SCENARIOS[id];
    this.hasDropped = false;
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async connect(): Promise<void> {
    if (this.status === 'connected' || this.status === 'connecting') return;
    this.setStatus('connecting');
    await delay(CONNECT_MS);
    // disconnect() may have run during the delay.
    if (this.currentStatus() !== 'connecting') throw new AdapterError('CONNECT_FAILED', 'Connect was cancelled.');
    this.scenario = this.nextScenario;
    this.postInitCount = 0;
    this.lastAtrvAt = -Infinity;
    this.crankStartedAt = null;
    this.setStatus('connected');
  }

  async disconnect(): Promise<void> {
    this.setStatus('disconnected');
  }

  async send(command: string): Promise<string> {
    this.assertConnected();
    const cmd = command.trim().toUpperCase();
    const arrivedAt = Date.now();
    if (cmd === 'ATRV') this.noteVoltageRequest(arrivedAt);

    const latency = cmd === 'ATZ' ? ATZ_MS : randomLatency();

    if (!INIT_COMMANDS.has(cmd)) {
      this.postInitCount += 1;
      const dropAt = this.scenario.dropAfterCommands;
      if (dropAt !== undefined && !this.hasDropped && this.postInitCount >= dropAt) {
        await delay(latency / 2);
        this.hasDropped = true;
        this.setStatus('lost');
        throw new AdapterError('CONNECTION_LOST', 'The adapter stopped answering.');
      }
    }

    await delay(latency);
    this.assertConnected();
    return this.reply(cmd, Date.now());
  }

  private currentStatus(): ConnectionStatus {
    return this.status;
  }

  private assertConnected(): void {
    if (this.status === 'lost') throw new AdapterError('CONNECTION_LOST', 'The adapter stopped answering.');
    if (this.status !== 'connected') throw new AdapterError('NOT_CONNECTED', 'Not connected to an adapter.');
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.listeners.forEach((listener) => listener(status));
  }

  // Engine model: off → cranking → running. Two ATRV under 500 ms apart start a crank.
  private noteVoltageRequest(now: number): void {
    if (this.crankStartedAt === null && now - this.lastAtrvAt < CRANK_TRIGGER_MS) {
      this.crankStartedAt = now;
    }
    this.lastAtrvAt = now;
  }

  private voltageAt(now: number): number {
    const s = this.scenario;
    if (this.crankStartedAt === null) return s.restingV;
    const elapsed = now - this.crankStartedAt;
    if (elapsed < 300) return s.restingV + (s.crankMinV - s.restingV) * (elapsed / 300);
    if (elapsed < 800) return s.crankMinV;
    if (elapsed < CRANK_MS) return 11.8;
    return s.chargingV;
  }

  private coolantAt(now: number): number {
    const s = this.scenario;
    if (this.crankStartedAt === null) return s.coolantStartC;
    const runningMs = now - this.crankStartedAt - CRANK_MS;
    if (runningMs <= 0) return s.coolantStartC;
    return Math.min(s.coolantMaxC, s.coolantStartC + Math.floor(runningMs / 1000));
  }

  private isCan(): boolean {
    const digit = this.scenario.protocol.replace(/^A/, '');
    const n = parseInt(digit, 16);
    return n >= 6 && n <= 9;
  }

  private reply(cmd: string, now: number): string {
    const s = this.scenario;
    if (cmd === 'ATZ') return 'ELM327 v1.5';
    if (cmd === 'ATDPN') return s.protocol;
    if (cmd === 'ATRV') return `${this.voltageAt(now).toFixed(1)}V`;
    if (INIT_COMMANDS.has(cmd) && cmd.startsWith('AT')) return 'OK';
    if (cmd === '03') return this.dtcReply(0x43, s.stored);
    if (cmd === '07') return s.pending === null ? NO_DATA : this.dtcReply(0x47, s.pending);

    const mode01 = /^01([0-9A-F]{2})$/.exec(cmd);
    if (mode01) return this.mode01Reply(parseInt(mode01[1], 16), now);
    return '?';
  }

  private supports(pid: number): boolean {
    if (pid === 0x00) return true;
    if (pid === 0x20) return this.scenario.supportedPids.some((p) => p > 0x20 && p <= 0x40);
    return this.scenario.supportedPids.includes(pid);
  }

  private supportMask(base: number): number {
    let mask = 0;
    for (let i = 1; i <= 32; i++) {
      if (this.supports(base + i)) mask |= 1 << (32 - i);
    }
    return mask >>> 0;
  }

  private mode01Reply(pid: number, now: number): string {
    if (!this.supports(pid)) return NO_DATA;
    const s = this.scenario;
    let data: number[];
    switch (pid) {
      case 0x00:
      case 0x20: {
        const mask = this.supportMask(pid);
        data = [mask >>> 24, (mask >>> 16) & 0xff, (mask >>> 8) & 0xff, mask & 0xff];
        break;
      }
      case 0x01:
        data = this.statusBytes();
        break;
      case 0x05:
        data = [Math.round(this.coolantAt(now)) + 40];
        break;
      case 0x31:
        data = [s.distanceSinceClearedKm >> 8, s.distanceSinceClearedKm & 0xff];
        break;
      default:
        return NO_DATA;
    }
    return ['41', pidHex(pid), ...data.map(hex2)].join('');
  }

  /** Mode 01 PID 01: A = MIL + count; B, C, D = readiness (spark ignition). */
  private statusBytes(): number[] {
    const s = this.scenario;
    const notReady = new Set(s.notReadyMonitors);
    const a = (s.mil ? 0x80 : 0) | Math.min(s.stored.length, 0x7f);
    let b = 0;
    CONTINUOUS_MONITORS.forEach((name, bit) => {
      b |= 1 << bit;
      if (notReady.has(name)) b |= 1 << (bit + 4);
    });
    let c = 0;
    let d = 0;
    for (const name of SIM_NON_CONTINUOUS) {
      c |= monitorBit(SPARK_MONITORS, name);
      if (notReady.has(name)) d |= monitorBit(SPARK_MONITORS, name);
    }
    return [a, b, c, d];
  }

  /** Mode 03 / 07 reply in the format the scenario's protocol uses. */
  private dtcReply(header: number, codes: string[]): string {
    const codeBytes = codes.flatMap(encodeDtc);

    if (!this.isCan()) {
      // Older protocols: no count byte, three codes per line, padded with 0000.
      const lines: string[] = [];
      for (let i = 0; i === 0 || i < codeBytes.length; i += 6) {
        const chunk = codeBytes.slice(i, i + 6);
        while (chunk.length < 6) chunk.push(0);
        lines.push([header, ...chunk].map(hex2).join(''));
      }
      return lines.join('\r');
    }

    const message = [header, codes.length, ...codeBytes];
    if (message.length <= 7) return message.map(hex2).join('');

    // ISO-TP multi frame as the ELM327 shows it with headers off:
    // byte count line, then '0:' with 6 bytes, '1:' '2:' ... with 7 bytes each.
    const lines = [message.length.toString(16).toUpperCase().padStart(3, '0')];
    lines.push(`0:${message.slice(0, 6).map(hex2).join('')}`);
    for (let i = 6, n = 1; i < message.length; i += 7, n++) {
      const chunk = message.slice(i, i + 7);
      while (chunk.length < 7) chunk.push(0);
      lines.push(`${(n % 16).toString(16).toUpperCase()}:${chunk.map(hex2).join('')}`);
    }
    return lines.join('\r');
  }
}
