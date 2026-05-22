/**
 * Workflow Action Configuration
 * Shared configuration for workflow action buttons across the application
 * Used by: QuoteActionsModal, ApplicationDetail, BaseReviewStep
 */
import {
  CheckCircle,
  XCircle,
  UserCheck,
  FileCheck,
  Edit,
  AlertCircle,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';

/**
 * Button variant types used across the application
 * - 'primary': Main action (approve, proceed)
 * - 'success': Positive action (approve)
 * - 'danger': Negative action (reject)
 * - 'warning': Caution action
 * - 'secondary': Secondary/referral actions
 * - 'outline': Default/neutral actions
 */
export type ActionButtonVariant = 'primary' | 'success' | 'danger' | 'warning' | 'secondary' | 'outline';

/**
 * Configuration for each workflow action
 */
export interface WorkflowActionConfig {
  /** Lucide icon component */
  icon: LucideIcon;
  /** i18n key for action title */
  titleKey: string;
  /** i18n key for action description */
  descKey: string;
  /** Visual variant for card-style buttons (modal) */
  cardVariant: 'primary' | 'secondary';
  /** Visual variant for inline buttons (header) */
  buttonVariant: ActionButtonVariant;
  /** Sort order for display */
  order: number;
}

/**
 * Action configuration map keyed by action code
 */
export const WORKFLOW_ACTION_CONFIG: Record<string, WorkflowActionConfig> = {
  // New Action
  NEEW: {
    icon: FileCheck,
    titleKey: 'quoteActions.newAction',
    descKey: 'quoteActions.newActionDesc',
    cardVariant: 'primary',
    buttonVariant: 'primary',
    order: 1,
  },
  // Proceed (FINAL)
  PRCD: {
    icon: CheckCircle,
    titleKey: 'quoteActions.proceed',
    descKey: 'quoteActions.proceedDesc',
    cardVariant: 'primary',
    buttonVariant: 'success',
    order: 2,
  },
  // Approve (FINAL)
  APPR: {
    icon: FileCheck,
    titleKey: 'quoteActions.approve',
    descKey: 'quoteActions.approveDesc',
    cardVariant: 'primary',
    buttonVariant: 'success',
    order: 3,
  },
  // Refer to Underwriter (INPR)
  REFUW: {
    icon: UserCheck,
    titleKey: 'quoteActions.referToUW',
    descKey: 'quoteActions.referToUWDesc',
    cardVariant: 'secondary',
    buttonVariant: 'outline',
    order: 4,
  },
  // Refer to Head of UW (INPR)
  REFHOUW: {
    icon: UserCheck,
    titleKey: 'quoteActions.referToHOUW',
    descKey: 'quoteActions.referToHOUWDesc',
    cardVariant: 'secondary',
    buttonVariant: 'outline',
    order: 5,
  },
  // Refer to Sale (INPR)
  REFSALE: {
    icon: UserCheck,
    titleKey: 'quoteActions.referToSale',
    descKey: 'quoteActions.referToSaleDesc',
    cardVariant: 'secondary',
    buttonVariant: 'outline',
    order: 6,
  },
  // Send Back to UW (INPR)
  SNBKUW: {
    icon: Edit,
    titleKey: 'quoteActions.sendBackToUW',
    descKey: 'quoteActions.sendBackToUWDesc',
    cardVariant: 'secondary',
    buttonVariant: 'warning',
    order: 7,
  },
  // Reject (FINAL)
  REJT: {
    icon: XCircle,
    titleKey: 'quoteActions.reject',
    descKey: 'quoteActions.rejectDesc',
    cardVariant: 'secondary',
    buttonVariant: 'danger',
    order: 8,
  },
  // STP Fail (INPR)
  STPFAIL: {
    icon: AlertCircle,
    titleKey: 'quoteActions.stpFail',
    descKey: 'quoteActions.stpFailDesc',
    cardVariant: 'secondary',
    buttonVariant: 'warning',
    order: 9,
  },
};

/**
 * Default configuration for unknown action codes
 */
export const DEFAULT_ACTION_CONFIG: WorkflowActionConfig = {
  icon: ArrowRight,
  titleKey: 'quoteActions.action',
  descKey: 'quoteActions.actionDesc',
  cardVariant: 'secondary',
  buttonVariant: 'outline',
  order: 99,
};

/**
 * Get action configuration by action code
 */
export function getActionConfig(actionCode: string): WorkflowActionConfig {
  return WORKFLOW_ACTION_CONFIG[actionCode] || DEFAULT_ACTION_CONFIG;
}

/**
 * Get button variant for action code (for inline buttons in headers)
 */
export function getActionButtonVariant(actionCode: string): ActionButtonVariant {
  return getActionConfig(actionCode).buttonVariant;
}

/**
 * Get card variant for action code (for modal action cards)
 */
export function getActionCardVariant(actionCode: string): 'primary' | 'secondary' {
  return getActionConfig(actionCode).cardVariant;
}

/**
 * Get icon component for action code
 */
export function getActionIcon(actionCode: string): LucideIcon {
  return getActionConfig(actionCode).icon;
}

/**
 * Workflow type labels for grouping multiple workflows
 */
export const WORKFLOW_LABELS: Record<string, { label: string; labelKey: string; iconKey: 'userCheck' | 'shield' | 'users' }> = {
  UW: { label: 'Underwriter Path', labelKey: 'workflow.underwriterPath', iconKey: 'userCheck' },
  REINSURER: { label: 'Reinsurer Path', labelKey: 'workflow.reinsurerPath', iconKey: 'shield' },
  DEFAULT: { label: 'Actions', labelKey: 'workflow.actions', iconKey: 'users' },
};
