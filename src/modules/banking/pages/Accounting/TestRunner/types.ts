/**
 * Accounting Test Runner Types
 */
import { getTodayApiFormat } from '@/constants/date';

export type InstrumentType = 'PYGT' | 'CHEQ';
export type PurposeType = 'NWBS' | 'CHDP' | 'MIXED';
export type MappingType = 'FULL' | 'PARTIAL' | 'NA';
export type StepStatus = 'pending' | 'running' | 'success' | 'error' | 'skipped';

export interface StepResult {
  stepId: string;
  status: StepStatus;
  response?: Record<string, unknown>;
  error?: string;
  duration?: number;
}

export interface ScenarioExecution {
  scenarioId: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  currentStepIndex: number;
  stepResults: StepResult[];
  /** For receipt tests: receiptid extracted from SaveReceipt response */
  receiptId?: string;
  /** For postaccounting tests: accountsentryid extracted from PostAccountingEntries response */
  accountingEntryId?: string;
  startTime?: number;
  endTime?: number;
}

export type ScenarioStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export interface ScenarioResult {
  scenarioId: string;
  status: ScenarioStatus;
  /** For receipt tests: receiptid */
  receiptId?: string;
  /** For postaccounting tests: accountsentryid */
  accountingEntryId?: string;
  duration?: number;
  error?: string;
  stepResults?: StepResult[];
}

export interface BatchExecution {
  status: 'idle' | 'running' | 'completed' | 'stopped';
  totalScenarios: number;
  completedCount: number;
  passedCount: number;
  failedCount: number;
  currentScenarioIndex: number;
  results: ScenarioResult[];
  startTime?: number;
  endTime?: number;
}

// Default test variables that match Postman collection
// Note: effectivedate is intentionally omitted - it should be set at runtime
// to avoid stale dates when the app stays open across midnight
export const DEFAULT_VARIABLES: Record<string, string> = {
  baseUrl: '',
  proposalid: 'P000000001827',
  policyid: 'P0L0000000953',
  cashdepositaccountno: 'ACD000000000207',
  companycode: 'KIWI',
  regcode: 'KIWI',
  currencycode: 'INR',
};

/** Get current date in API format (YYYY-MM-DD) */
export const getCurrentDate = (): string => getTodayApiFormat();
