# src/obd: OBD adapter layer

Everything that talks to the car's OBD plug. Governed by [spec 0001](../../docs/specs/0001-adapter-layer-simulated-adapter.md).

## Shape

- `ObdAdapter` ([types.ts](types.ts)) is a raw ELM327 text pipe: `connect`, `send(command) → raw reply`, `disconnect`, `onStatusChange`. Adapters hold no OBD knowledge.
- [obdService.ts](obdService.ts) owns all OBD knowledge: the init sequence, support bitmasks, CAN detection (`ATDPN`), a one at a time command queue, the 5 s timeout, the read only allow list, and a log of the last 50 exchanges.
- [parse.ts](parse.ts) holds pure functions that turn raw replies into typed readings.
- [ObdProvider.tsx](ObdProvider.tsx) exposes it all as `useObd()`.
- [config.ts](config.ts): `ADAPTER_KIND` is the one line that picks the implementation. [createAdapter.ts](createAdapter.ts) maps it to a class.
- [simulated/](simulated/) is the emulator stand in: [scenarios.ts](simulated/scenarios.ts) holds the four demo cars, and [simulatedAdapter.ts](simulated/simulatedAdapter.ts) answers in real ELM327 text (no spaces, no headers) and models engine state for voltage and coolant.

## Rules

- Screens (`src/app/`) and components import only from `@/obd` ([index.ts](index.ts)), never from the simulator, the parser, or the service file directly.
- Screens read data through typed `service.read*()` calls and never see hex. Use `service.send()` only for debugging; it still goes through the allow list.
- A reading the car does not support is `{ available: false }` (`Reading<T>`), never 0, an empty list, or a guess. Screens show it as "not available on this car".
- A PID missing from the support mask is never sent. Add a new reading as a parser function plus a service method, and gate it on `supported`.
- The allow list in `obdService.ts` keeps the app read only. Never add mode `04` (clear codes) or any other write command.
- Show `SimulatedBadge` ([src/components/SimulatedBadge.tsx](../components/SimulatedBadge.tsx)) wherever OBD data appears, so simulated data is never mistaken for a real car. `ScenarioPicker` sits beside it and only works while disconnected.
- A new adapter (Bluetooth, feature 9) implements `ObdAdapter` only: write `cmd\r`, read until `>`, strip the echo and prompt, and emit status. No parsing goes in the adapter.

_Drafted by /sync from the introducing change, worth a quick human pass._
