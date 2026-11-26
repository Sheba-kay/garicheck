// The only OBD entry point screens may import (AC-1).
export { ObdProvider, useObd } from './ObdProvider';
export type { ObdService } from './obdService';
export {
  AdapterError,
  type AdapterErrorCode,
  type AdapterKind,
  type ConnectionStatus,
  type Dtc,
  type LogEntry,
  type MilAndCounts,
  type Monitor,
  type Reading,
  type ScenarioId,
  type ScenarioSummary,
} from './types';
