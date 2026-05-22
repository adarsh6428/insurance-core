/**
 * Workflow Hooks Index
 *
 * Centralized exports for all workflow-related hooks.
 * Each workflow hook manages a specific business process flow.
 */

// New Business workflow (Quote → Approval → Proposal → Payment)
export {
  useNewBusinessWorkflow,
  determineWorkflowStatus,
} from './useNewBusinessWorkflow';

export type {
  NewBusinessWorkflowOptions,
  NewBusinessWorkflowState,
  WorkflowFinalStatus,
} from './useNewBusinessWorkflow';

// Future workflow hooks:
// export { usePayoutWorkflow } from './usePayoutWorkflow';
// export { useServiceRequestWorkflow } from './useServiceRequestWorkflow';
// export { useClaimWorkflow } from './useClaimWorkflow';
