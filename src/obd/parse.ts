// Turns raw ELM327 replies into typed readings. Pure functions, no I/O.
// Anything unexpected becomes { available: false }, never a guess (spec 0001, AC-5).

import type { Dtc, DtcSystem, MilAndCounts, Monitor, Reading } from './types';

export const UNAVAILABLE: Reading<never> = { available: false };

export function available<T>(value: T): Reading<T> {
  return { available: true, value };
}

const DTC_SYSTEMS: DtcSystem[] = ['P', 'C', 'B', 'U'];

// SAE J1979 mode 01 PID 01, bytes C (supported) and D (incomplete), by bit.
export const SPARK_MONITORS: (string | null)[] = [
  'Catalyst',
  'Heated catalyst',
  'EVAP system',
  'Secondary air',
  'A/C refrigerant',
  'Oxygen sensor',
  'Oxygen sensor heater',
  'EGR system',
];

export const COMPRESSION_MONITORS: (string | null)[] = [
  'NMHC catalyst',
  'NOx/SCR monitor',
  null,
  'Boost pressure',
  null,
  'Exhaust gas sensor',
  'PM filter',
  'EGR/VVT system',
];

// Byte B: bits 0 to 2 supported, bits 4 to 6 incomplete.
export const CONTINUOUS_MONITORS = ['Misfire', 'Fuel system', 'Components'];

/** Splits a reply into clean lines: no spaces, upper case, no SEARCHING... noise. */
export function replyLines(reply: string): string[] {
  return reply
    .split(/[\r\n]+/)
    .map((line) => line.replace(/\s+/g, '').toUpperCase())
    .filter((line) => line.length > 0 && !line.startsWith('SEARCHING'));
}

export function isNoData(reply: string): boolean {
  return replyLines(reply).some((line) => line === 'NODATA');
}

function hexToBytes(hex: string): number[] | null {
  if (hex.length % 2 !== 0 || !/^[0-9A-F]*$/.test(hex)) return null;
  const bytes: number[] = [];
  for (let i = 0; i < hex.length; i += 2) bytes.push(parseInt(hex.slice(i, i + 2), 16));
  return bytes;
}

export function pidHex(pid: number): string {
  return pid.toString(16).toUpperCase().padStart(2, '0');
}

/**
 * Splits a reply into messages. Multi frame CAN replies ('0:', '1:' lines, an optional
 * byte count line first) are joined into one; otherwise each line is its own message.
 */
function replyMessages(reply: string): number[][] {
  const lines = replyLines(reply);
  const frames = lines.filter((line) => /^[0-9A-F]:/.test(line));
  if (frames.length > 0) {
    const countLine = lines.find((line) => /^[0-9A-F]{3}$/.test(line));
    const joined = hexToBytes(frames.map((frame) => frame.slice(2)).join(''));
    if (!joined) return [];
    const total = countLine ? parseInt(countLine, 16) : joined.length;
    return [joined.slice(0, total)];
  }
  return lines.map(hexToBytes).filter((bytes): bytes is number[] => bytes !== null);
}

/** Data bytes after '41 <pid>' for a mode 01 request, or null if the reply has none. */
export function parseMode01(reply: string, pid: number): number[] | null {
  for (const msg of replyMessages(reply)) {
    if (msg[0] === 0x41 && msg[1] === pid) return msg.slice(2);
  }
  return null;
}

/**
 * PIDs flagged in a 0100 / 0120 support bitmask. Bit 31 of A..D is base + 1,
 * bit 0 is base + 0x20.
 */
export function parseSupportedPids(reply: string, base: 0x00 | 0x20): number[] | null {
  const bytes = parseMode01(reply, base);
  if (!bytes || bytes.length < 4) return null;
  const mask = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  const pids: number[] = [];
  for (let i = 0; i < 32; i++) {
    if ((mask >>> (31 - i)) & 1) pids.push(base + i + 1);
  }
  return pids;
}

/** ATDPN reply → is the protocol CAN (6 to 9, after an optional 'A' for auto)? */
export function parseIsCan(reply: string): boolean | null {
  const line = replyLines(reply)[0];
  if (!line) return null;
  const digit = line.length === 2 && line.startsWith('A') ? line[1] : line;
  if (!/^[0-9A-C]$/.test(digit)) return null;
  const n = parseInt(digit, 16);
  return n >= 6 && n <= 9;
}

export function parseMilAndCounts(reply: string): Reading<MilAndCounts> {
  const bytes = parseMode01(reply, 0x01);
  if (!bytes || bytes.length < 1) return UNAVAILABLE;
  return available({ mil: (bytes[0] & 0x80) !== 0, storedCount: bytes[0] & 0x7f });
}

export function parseReadiness(reply: string): Reading<Monitor[]> {
  const bytes = parseMode01(reply, 0x01);
  if (!bytes || bytes.length < 4) return UNAVAILABLE;
  const [, b, c, d] = bytes;
  const monitors: Monitor[] = [];
  CONTINUOUS_MONITORS.forEach((name, bit) => {
    if ((b >> bit) & 1) monitors.push({ name, ready: ((b >> (bit + 4)) & 1) === 0 });
  });
  const table = (b & 0x08) !== 0 ? COMPRESSION_MONITORS : SPARK_MONITORS;
  table.forEach((name, bit) => {
    if (name && (c >> bit) & 1) monitors.push({ name, ready: ((d >> bit) & 1) === 0 });
  });
  return available(monitors);
}

export function decodeDtc(b1: number, b2: number): Dtc {
  const system = DTC_SYSTEMS[b1 >> 6];
  const firstDigit = (b1 >> 4) & 0x03;
  const rest = ((b1 & 0x0f) << 8) | b2;
  const code = `${system}${firstDigit}${rest.toString(16).toUpperCase().padStart(3, '0')}`;
  return { code, system, manufacturerSpecific: firstDigit === 1 || firstDigit === 3 };
}

/**
 * Mode 03 / 07 reply → codes. On CAN each message carries a count byte after the
 * mode byte; older protocols do not. Two bytes per code, 0000 is padding.
 */
export function parseDtcs(reply: string, mode: 0x03 | 0x07, isCan: boolean): Reading<Dtc[]> {
  if (isNoData(reply)) return UNAVAILABLE;
  const header = mode + 0x40;
  const messages = replyMessages(reply).filter((msg) => msg[0] === header);
  if (messages.length === 0) return UNAVAILABLE;
  const codes: Dtc[] = [];
  for (const msg of messages) {
    const payload = msg.slice(isCan ? 2 : 1);
    for (let i = 0; i + 1 < payload.length; i += 2) {
      if (payload[i] === 0 && payload[i + 1] === 0) continue;
      codes.push(decodeDtc(payload[i], payload[i + 1]));
    }
  }
  return available(codes);
}

export function parseDistanceKm(reply: string): Reading<number> {
  const bytes = parseMode01(reply, 0x31);
  if (!bytes || bytes.length < 2) return UNAVAILABLE;
  return available(bytes[0] * 256 + bytes[1]);
}

export function parseCoolantC(reply: string): Reading<number> {
  const bytes = parseMode01(reply, 0x05);
  if (!bytes || bytes.length < 1) return UNAVAILABLE;
  return available(bytes[0] - 40);
}

export function parseVoltage(reply: string): Reading<number> {
  const match = /^(\d+(?:\.\d+)?)V$/.exec(replyLines(reply)[0] ?? '');
  return match ? available(parseFloat(match[1])) : UNAVAILABLE;
}
