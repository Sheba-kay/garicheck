// Classic Bluetooth (RFCOMM) transport to an ELM327 (spec 0007). A raw text
// pipe only: write `cmd\r`, wait for the `>` prompt, strip the echo. All OBD
// knowledge stays in ObdService and parse.ts (spec 0001).

import type { BluetoothDevice } from 'react-native-bluetooth-classic';

import { AdapterError, type ConnectionStatus, type ObdAdapter } from '../types';
import { ensureBluetoothPermission, loadBluetooth } from './native';

type Subscription = { remove: () => void };

export class BluetoothAdapter implements ObdAdapter {
  readonly kind = 'bluetooth' as const;

  private status: ConnectionStatus = 'disconnected';
  private listeners = new Set<(status: ConnectionStatus) => void>();
  private address: string | null = null;
  private device: BluetoothDevice | null = null;
  private subs: Subscription[] = [];
  private pending: { cmd: string; resolve: (reply: string) => void } | null = null;

  /** The paired adapter to use on the next connect. */
  setDevice(address: string | null): void {
    this.address = address;
  }

  get deviceAddress(): string | null {
    return this.address;
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async connect(): Promise<void> {
    if (this.status === 'connected' || this.status === 'connecting') return;
    const bt = loadBluetooth();
    if (!bt) throw new AdapterError('CONNECT_FAILED', 'Bluetooth is not available in this build.');
    if (!this.address) throw new AdapterError('CONNECT_FAILED', 'Pick your adapter first.');
    this.setStatus('connecting');
    try {
      if (!(await ensureBluetoothPermission())) throw new Error('Bluetooth permission was refused.');
      if (!(await bt.isBluetoothEnabled()) && !(await bt.requestBluetoothEnabled())) {
        throw new Error('Bluetooth is turned off.');
      }
      // The ELM327 ends every reply with the '>' prompt, so it is the message delimiter.
      const device = await bt.connectToDevice(this.address, {
        connectorType: 'rfcomm',
        delimiter: '>',
        charset: 'ascii',
      });
      this.device = device;
      this.subs.push(device.onDataReceived((event) => this.onMessage(event.data)));
      this.subs.push(
        bt.onDeviceDisconnected((event) => {
          if (event.device.address === this.address && this.status === 'connected') this.drop();
        }),
      );
      this.setStatus('connected');
    } catch (error) {
      await this.cleanup();
      this.setStatus('disconnected');
      throw new AdapterError('CONNECT_FAILED', error instanceof Error ? error.message : String(error));
    }
  }

  async disconnect(): Promise<void> {
    await this.cleanup();
    this.setStatus('disconnected');
  }

  async send(command: string): Promise<string> {
    if (this.status === 'lost') throw new AdapterError('CONNECTION_LOST', 'The adapter stopped answering.');
    if (this.status !== 'connected' || !this.device) {
      throw new AdapterError('NOT_CONNECTED', 'Not connected to an adapter.');
    }
    const cmd = command.trim().toUpperCase();
    const reply = new Promise<string>((resolve) => {
      this.pending = { cmd, resolve };
    });
    try {
      await this.device.write(`${cmd}\r`, 'ascii');
    } catch {
      this.pending = null;
      this.drop();
      throw new AdapterError('CONNECTION_LOST', 'Could not write to the adapter.');
    }
    // ObdService applies the 5 s timeout around this call.
    return reply;
  }

  private onMessage(raw: string): void {
    const waiting = this.pending;
    // A reply with nobody waiting is a late answer to a timed out command; drop it.
    if (!waiting) return;
    this.pending = null;
    const lines = raw
      .replace(/>/g, '')
      .split(/[\r\n]+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && line.replace(/\s+/g, '').toUpperCase() !== waiting.cmd);
    waiting.resolve(lines.join('\n'));
  }

  private drop(): void {
    this.setStatus('lost');
    void this.cleanup();
  }

  private async cleanup(): Promise<void> {
    this.subs.forEach((s) => s.remove());
    this.subs = [];
    this.pending = null;
    const device = this.device;
    this.device = null;
    if (device) await device.disconnect().catch(() => false);
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.listeners.forEach((listener) => listener(status));
  }
}
