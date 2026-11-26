# 0001. Raw ELM327 adapter interface with a scenario driven simulator

**Date**: 2026-11-26
**Status**: Accepted

## Summary

Every screen talks to one small adapter (the piece that talks to the OBD plug) through a `useObd()` hook. The adapter only sends text commands and returns the raw text reply, exactly as a real ELM327 chip does. One shared service turns those replies into codes, readiness, coolant, and voltage. Tonight a simulator plays four realistic cars in real ELM327 text, so the same parsing code that runs tonight will read a real car tomorrow. The only change then is a new adapter class.

## Context

Tonight's demo runs on the Pixel 8 emulator in Expo Go, which has no Bluetooth. Tomorrow the same app must read a real car through a cheap ELM327 adapter on a physical phone. That leaves one evening of slack, so whatever works tonight must carry over with almost no rework.

The highest risk tomorrow is not the Bluetooth link. It is making sense of real replies: hex bytes, `NO DATA`, older non CAN cars (CAN is the modern car network; many older imports in Uganda use older protocols that format replies differently), and support bitmasks (a set of yes or no bits saying which readings the car offers). Any code path first run tomorrow will be debugged with a car idling in front of you.

The proposal's ground rules bind this layer: read only (never clear codes), "not available on this car" instead of a blank or wrong value, and simulated data always labelled as simulated. Features 4 to 8 (scan flow, codes, readiness, coolant, voltage) all sit on top of this layer, so its shape decides how much of them changes tomorrow.

## Requirements

**User stories**:
- As the developer, I want every screen to work on the emulator tonight, so I can demo the full scan flow without an adapter.
- As the developer, I want the real adapter to plug in tomorrow with no screen or parsing changes, so my only unknown is the Bluetooth link.
- As the lecturer watching the demo, I want to see healthy, faulty, limited, and dropped connection cases, and always know the data is simulated.

**Acceptance criteria**:
- **AC-1**: Screens reach OBD data only through `useObd()`. Nothing under `src/app/` imports a concrete adapter, the simulator, or the parser.
- **AC-2**: `ADAPTER_KIND` in `src/obd/config.ts` is the one line that picks the implementation.
- **AC-3**: The simulated adapter answers in real ELM327 text, and the shared service parses it into: check engine light (MIL) on or off, stored codes, pending codes, readiness monitors, distance since codes cleared (km), coolant temperature (°C), and battery voltage (V).
- **AC-4**: Four scenarios (Healthy car, Faults present, Older car with limited support, Connection drops) can be picked in the app while disconnected. The pick applies on the next connect.
- **AC-5**: A reading the car does not support comes back as `{ available: false }`, never as 0, an empty list, or a guess. Support is decided by the car's support bitmask or a `NO DATA` reply.
- **AC-6**: In the Connection drops scenario the link fails partway through the first scan: status becomes `lost`, the in flight command and every later one reject with `CONNECTION_LOST`, and connecting again works and stays stable.
- **AC-7**: Simulated voltage follows an engine state: resting value while off; rapid sampling (as the starting check does) plays a cranking dip and then switches to running; while running it returns the charging value and coolant warms up.
- **AC-8**: A `SimulatedBadge` component renders "Simulated adapter" whenever the active adapter is simulated, and renders nothing for a real adapter.
- **AC-9**: The service refuses any command outside a fixed allow list, so mode 04 (clear codes) can never be sent.

## Options considered

### Option 1: Raw ELM327 transport plus a shared parser

The adapter is a pipe: `send("0105")` returns `"41 05 7B"`. A service above it holds all OBD knowledge (init, support bitmasks, decoding). The simulator imitates the ELM327 chip.

**Pros**:
- Parsing is written and exercised tonight; tomorrow only the Bluetooth transport is new.
- The real adapter is tiny: write `cmd\r`, read until the `>` prompt.

**Cons**:
- The simulator must produce correct hex, which takes more care than returning objects.

### Option 2: Typed methods on the adapter

The adapter exposes `readCodes()`, `readCoolant()`, and so on; the simulator returns ready made objects.

**Pros**:
- Fastest to build tonight; the simulator is trivial.

**Cons**:
- All decoding is written for the first time tomorrow inside the Bluetooth adapter, debugged against a live car.
- Every new reading means touching both adapters.

## Decision

**Chosen option**: Option 1: Raw ELM327 transport plus a shared parser.

The adapter interface is connect, send raw text, disconnect, and status; one `ObdService` owns init, support detection, decoding, the command queue, and the read only guard; a React context exposes it as `useObd()`.

## Rationale

The real risk tomorrow is reply parsing, not the link. Option 1 moves all of that risk to tonight, when the emulator is the only thing on the table. The extra cost is writing correct hex in the simulator, a few hours at most, and that same hex doubles as test data for the parser. Option 2 is faster tonight but leaves the hardest code untested until a car is idling in front of you, which is the worst time to debug byte layouts.

Smaller calls (decided here, runner up in brackets):
- **Command queue in the service** (in each adapter): an ELM327 handles one command at a time, and coolant polling will overlap with other reads. One queue covers both adapters.
- **Detect CAN vs older protocols with `ATDPN`** (guess from reply shape): mode 03 replies carry a count byte only on CAN, so guessing would misread codes on older cars.
- **Drop once, then stable** (drop on every connect): the demo can show the error and then a full recovery.
- **Allow list in the service** (block only `04`): an allow list also stops any future accidental write command.
- **In memory log of the last 50 exchanges** (no log): tomorrow you must note which cars answered; raw replies make that quick.

## Feature design

**Data model sketch** (in memory TypeScript types only, no persistence):

```ts
type AdapterKind = 'simulated' | 'bluetooth';
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'lost';
type AdapterErrorCode = 'CONNECT_FAILED' | 'NOT_CONNECTED' | 'CONNECTION_LOST' | 'TIMEOUT' | 'COMMAND_NOT_ALLOWED';
class AdapterError extends Error { code: AdapterErrorCode }

interface ObdAdapter {               // the only thing feature 9 implements
  readonly kind: AdapterKind;
  connect(): Promise<void>;
  send(command: string): Promise<string>;   // raw reply, '>' prompt and echo stripped
  disconnect(): Promise<void>;
  onStatusChange(listener: (s: ConnectionStatus) => void): () => void;
}

type Reading<T> = { available: true; value: T } | { available: false };
type Dtc = { code: string; system: 'P' | 'C' | 'B' | 'U'; manufacturerSpecific: boolean };
type Monitor = { name: string; ready: boolean };  // only monitors the car supports

type ScenarioId = 'healthy' | 'faults' | 'limited' | 'drops';
type Scenario = {
  id: ScenarioId; label: string; description: string;
  protocol: string;                     // ATDPN reply, e.g. 'A6' (CAN) or 'A3' (ISO 9141-2)
  supportedPids: number[];              // drives the 0100 / 0120 bitmasks
  mil: boolean; stored: string[]; pending: string[];
  notReadyMonitors: string[];
  distanceSinceClearedKm: number;
  coolantStartC: number; coolantMaxC: number;
  restingV: number; crankMinV: number; chargingV: number;
  dropAfterCommands?: number;           // counted after init, first connection only
};
```

Scenario values:

| | healthy | faults | limited | drops |
|---|---|---|---|---|
| Protocol | `A6` CAN | `A6` CAN | `A3` ISO 9141 (non CAN) | `A6` CAN |
| MIL | off | on | on | off |
| Stored | none | P0301, P0171 | P0133 | none |
| Pending | none | P0420, P1234 | `NO DATA` | none |
| Not ready | none | catalyst, EVAP | catalyst | none |
| Distance since cleared | 4820 km | 37 km | PID 0x31 unsupported | 4820 km |
| Coolant | 70 → 90 °C | 75 → 108 °C | PID 0x05 unsupported | 70 → 90 °C |
| Resting / crank min / charging | 12.6 / 10.1 / 14.1 V | 12.2 / 9.3 / 13.2 V | 12.5 / 9.9 / 14.0 V | 12.6 / 10.1 / 14.1 V |
| Drop | | | | after 4 commands |

Every code used here must exist in feature 2's table (P1234 checks the "specific to the make" label).

**State transitions**:
- Connection: `disconnected → connecting → connected → disconnected` (on `disconnect()`); `connecting → disconnected` (on `CONNECT_FAILED`); `connected → lost` (link dropped); `lost → connecting` (on `connect()`).
- Simulated engine: `off → cranking → running`. `off → cranking` when two `ATRV` arrive under 500 ms apart. Cranking lasts 1.5 s by wall clock: 0 to 300 ms gives a value between resting and the minimum, 300 to 800 ms gives `crankMinV`, 800 to 1500 ms gives 11.8 V, then `running`. Resets to `off` on every connect. Coolant rises 1 °C per second while `running`, capped at `coolantMaxC`; while off it holds `coolantStartC`.

**API surface** (in app functions, no network):

| Function | Inputs | Outputs | Errors |
|---|---|---|---|
| `useObd()` | none | `{ kind, isSimulated, status, scenarioId, scenarios, setScenario, connect, disconnect, service }` | throws if used outside `ObdProvider` |
| `connect()` | none | resolves once init is done and support is known | `CONNECT_FAILED` |
| `setScenario(id)` | `ScenarioId` | none; applies on next connect | ignored while connected |
| `service.readMilAndCounts()` | none | `Reading<{ mil: boolean; storedCount: number }>` | `NOT_CONNECTED`, `CONNECTION_LOST`, `TIMEOUT` |
| `service.readStoredCodes()` | none | `Reading<Dtc[]>` | same |
| `service.readPendingCodes()` | none | `Reading<Dtc[]>` | same |
| `service.readReadiness()` | none | `Reading<Monitor[]>` | same |
| `service.readDistanceSinceClearedKm()` | none | `Reading<number>` | same |
| `service.readCoolantC()` | none | `Reading<number>` | same |
| `service.readVoltage()` | none | `Reading<number>` | same |
| `service.getLog()` | none | last 50 `{ command, reply, ms }` | none |

Simulator ELM327 replies (with `ATE0 ATL0 ATS0 ATH0` set, so no spaces or headers): `ATZ` → `ELM327 v1.5`, other `AT` setup → `OK`, `ATDPN` → scenario protocol, `ATRV` → e.g. `12.6V`, unsupported PID → `NO DATA`, unknown command → `?`. Latency: 80 to 250 ms per command, 800 ms for `ATZ`, 1200 ms for connect.

Init sequence on connect: `ATZ`, `ATE0`, `ATL0`, `ATS0`, `ATH0`, `ATSP0`, `ATDPN`, `0100`, then `0120` only if PID 0x20 is set in the `0100` mask.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| connect | supported PIDs | `0100` reply bytes A to D, bit 31 = PID 0x01 … bit 0 = PID 0x20; `0120` likewise for 0x21 to 0x40 |
| connect | is CAN | `ATDPN` reply, protocol number 6 to 9 (after an optional `A`) means CAN |
| readMilAndCounts | MIL, stored count | `0101` byte A: bit 7 = MIL, bits 0 to 6 = count |
| readStoredCodes / readPendingCodes | codes | `03` / `07` payload after `43` / `47`; on CAN skip the count byte; 2 bytes per code, drop `0000`; join multi frame lines (`0:`, `1:` prefixes) first |
| Dtc.code | letter and digits | first byte bits 7 to 6 → P C B U, bits 5 to 4 → first digit, rest as hex (`0301` → P0301) |
| Dtc.manufacturerSpecific | flag | first digit is 1 or 3 (P1xxx, P3xxx) |
| readReadiness | monitors | `0101` bytes B to D per SAE J1979; byte B bit 3 picks the spark or compression monitor table; bit set in "incomplete" = not ready |
| readDistanceSinceClearedKm | km | `0131`: 256·A + B |
| readCoolantC | °C | `0105`: A − 40 |
| readVoltage | V | `ATRV` text, number before `V`; unparseable → unavailable |
| isSimulated, badge | flag | `adapter.kind === 'simulated'` |
| scenario label | text | `src/obd/simulated/scenarios.ts` |

**Key invariants**:
- At most one command in flight; the service queues the rest in order.
- A PID missing from the support mask is never sent; the read returns `{ available: false }`.
- Every command passes the allow list: `ATZ ATE0 ATL0 ATS0 ATH0 ATSP0 ATDPN ATRV`, mode `01` PIDs, `03`, `07`. Anything else throws `COMMAND_NOT_ALLOWED` before reaching the adapter.
- Each command times out after 5 s (`TIMEOUT`). The simulator never hits it.
- After `lost`, every send rejects with `CONNECTION_LOST` until a new `connect()` succeeds.
- `src/app/` imports only from `src/obd/index.ts` (`ObdProvider`, `useObd`, types) and `src/components/`.

**Security model**: Nothing sensitive is stored or sent; all data stays in memory on the phone. The only safety rule is read only access to the car, enforced by the allow list.

**Configuration required**: none. `ADAPTER_KIND` is a code constant, not an env var.

**Critical test scenarios**:
- Happy path: Healthy car, connect, read all seven values, every one is available and matches the table, verifies **AC-1**, **AC-3**.
- Unsupported: Older car, distance and coolant come back unavailable, pending codes unavailable, stored code P0133 decoded through the non CAN path, verifies **AC-5**, **AC-3**.
- Failure case: Connection drops, the 4th command after init rejects `CONNECTION_LOST`, status is `lost`, connecting again reads everything, verifies **AC-6**.
- Voltage: resting read gives 12.6; ten reads 200 ms apart dip to 10.1, then settle at 14.1, verifies **AC-7**.
- Read only: `service` refuses `04` with `COMMAND_NOT_ALLOWED` and the adapter never sees it, verifies **AC-9**.

## Build plan

Skateboard: a thin but complete path (one healthy simulated car read end to end through the real parser) first, then the remaining cases.

1. Create `src/obd/types.ts` (interface, errors, `Reading`, `Dtc`, `Monitor`) and `src/obd/config.ts` with `ADAPTER_KIND = 'simulated'`, satisfies **AC-2**.
2. Write `src/obd/parse.ts`: support bitmask, protocol, MIL and count, DTC decode (CAN and non CAN, multi frame), readiness (spark and compression tables), distance, coolant, voltage, `NO DATA`, satisfies **AC-3**, **AC-5**.
3. Build `src/obd/simulated/simulatedAdapter.ts` and `scenarios.ts` with the Healthy car only, including latency and status events, satisfies **AC-3**.
4. Build `src/obd/obdService.ts` (init sequence, support detection, queue, timeout, allow list, log) and `src/obd/ObdProvider.tsx` with `useObd()`; export through `src/obd/index.ts`; wrap the `Stack` in `src/app/_layout.tsx`, satisfies **AC-1**, **AC-2**, **AC-9**.
5. Add a temporary check on `src/app/index.tsx` (connect, read all seven values, show them) so the path runs on the emulator; feature 3 replaces it, satisfies **AC-1**, **AC-3**.
6. Add Faults present and Older car (non CAN protocol, missing PIDs, `NO DATA` on `07`), plus `setScenario`, satisfies **AC-4**, **AC-5**.
7. Add Connection drops (first connection only, after 4 commands), `lost` status, and rejecting later sends, satisfies **AC-6**.
8. Add the engine state model: crank detection, voltage curve, coolant warming, satisfies **AC-7**.
9. Add `src/components/SimulatedBadge.tsx` and `src/components/ScenarioPicker.tsx` (disabled while connected), satisfies **AC-8**, **AC-4**.
10. Run `pnpm expo lint` and `pnpm exec tsc --noEmit`, satisfies **AC-1**.

## Consequences

**Positive**:
- Feature 9 only writes a Bluetooth transport: write `cmd\r`, buffer until `>`, emit status.
- Features 4 to 8 call typed `service` reads and never see hex.
- The demo can show every edge case live, with no code changes.

**Negative / tradeoffs**:
- The simulator encodes protocol details by hand; a mistake there could hide a matching parser mistake (both written by the same person). Tomorrow's first real car is the true test.
- The command queue serialises everything, so fast coolant polling during other reads slows the scan slightly.
- The CAN layout and multi frame handling are modelled on the ELM327 datasheet, not checked against a real reply yet.

**Neutral**:
- No new packages; plain React context and TypeScript.
- The temporary check screen from task 5 is throwaway.

## Follow-up

- [ ] Feature 2: make sure P0301, P0171, P0420, P0133 are in the table and P1234 hits the manufacturer label.
- [ ] Feature 9: implement `ObdAdapter` over Bluetooth and add the runtime switch; confirm whether tomorrow's adapter is BLE or Classic Bluetooth (they need different libraries).
- [ ] Feature 3: give `SimulatedBadge` its permanent place in the layout and replace the task 5 check screen.
- [ ] Tomorrow: save `service.getLog()` output for each car tried, to check the parser against real replies.
