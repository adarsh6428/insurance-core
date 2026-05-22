/**
 * useNewBusinessWorkflow - Hook for New Business quote-to-payment workflow
 *
 * Manages the complete quote submission flow:
 * 1. Execute workflow action (APPR/REJT/REF*) via referToUW API
 * 2. Detect CMPL status → transition to proposal submission
 * 3. Handle proposal submission (FINALIZEQUOTE + saveProposal with DECLARATION)
 * 4. Navigate to payment step in quote wizard
 *
 * Architecture:
 * - Shared between ApplicationDetail and BaseReviewStep
 * - Single source of truth for workflow state transitions
 * - Handles storage updates for payment step continuity
 *
 * Related workflows (future):
 * - usePayoutWorkflow - Finance payout approval workflow
 * - useServiceRequestWorkflow - Operations SR workflow
 * - useClaimWorkflow - Claims processing workflow
 */
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/context/LanguageContext';
import { logger } from '@/utils/logger';
import { storage } from '@/hooks/useStorage';
import { getTodayApiFormat } from '@/constants/date';
import { encryptForUrl } from '@/hooks/useSecureUrl';
import { referToUW, submitQuote, saveProposal } from '@/services/applicationService';
import { useUIStore } from '@/store';

/** Workflow final status after action execution */
export type WorkflowFinalStatus = 'COMPLETE' | 'IN_PROGRESS' | 'REJECTED';

/** Response from referToUW API */
interface WorkflowActionResponse {
  wfrequestid?: number;
  wfstatus?: string;
  proposalid?: string;
  allowedactionresponse?: unknown[];
  workflowresponse?: unknown;
}

export interface NewBusinessWorkflowOptions {
  /** Quotation ID */
  quotationId: string | null;
  /** LOB code */
  lob: string;
  /** Sub-LOB code */
  sublob: string;
  /** Product ID */
  productId: number | string;
  /** Current user ID */
  userId: string;
  /** Current user role code */
  userRole: string;
  /** Effective date for quote submission */
  effectiveDate?: string;
  /** Proposer name for declaration display */
  proposerName?: string;
  /** Callback when workflow completes (optional) */
  onWorkflowComplete?: () => void;
  /** Callback when proposal is submitted (optional) */
  onProposalSubmitted?: (proposalId: string) => void;
}

export interface NewBusinessWorkflowState {
  // State
  quoteSubmitted: boolean;
  proposalSubmitted: boolean;
  declaration: boolean;
  isExecutingAction: boolean;
  isSubmittingProposal: boolean;
  proposalId: string | null;
  workflowError: string | null;

  // Handlers
  executeWorkflowAction: (
    actionCode: string,
    wfRequestId: number,
    comment?: string
  ) => Promise<WorkflowFinalStatus>;
  setDeclaration: (checked: boolean) => void;
  submitProposal: () => Promise<void>;
  navigateToReview: (options?: { quoteSubmitted?: boolean }) => Promise<void>;
  navigateToPayment: () => Promise<void>;

  // Reset (for when user navigates away and back)
  resetState: () => void;
}

/**
 * Determine workflow status from API response
 */
export function determineWorkflowStatus(response: WorkflowActionResponse | null): WorkflowFinalStatus {
  if (!response) return 'IN_PROGRESS';

  const wfStatus = response.wfstatus?.toUpperCase();

  if (wfStatus === 'CMPL' || wfStatus === 'COMPLETE' || wfStatus === 'APPROVED') {
    return 'COMPLETE';
  }

  if (wfStatus === 'REJT' || wfStatus === 'REJECTED') {
    return 'REJECTED';
  }

  return 'IN_PROGRESS';
}

/**
 * Hook for managing New Business workflow from quote to payment
 */
export function useNewBusinessWorkflow(options: NewBusinessWorkflowOptions): NewBusinessWorkflowState {
  const {
    quotationId,
    lob,
    sublob,
    productId,
    userId,
    userRole,
    effectiveDate,
    onWorkflowComplete,
    onProposalSubmitted,
  } = options;

  const navigate = useNavigate();
  const { t } = useTranslation();
  const { showToast } = useUIStore();

  // State
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [proposalSubmitted, setProposalSubmitted] = useState(false);
  const [declaration, setDeclaration] = useState(false);
  const [isExecutingAction, setIsExecutingAction] = useState(false);
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);
  const [proposalId, setProposalId] = useState<string | null>(null);
  const [workflowError, setWorkflowError] = useState<string | null>(null);

  /**
   * Execute workflow action and determine next step
   */
  const executeWorkflowAction = useCallback(async (
    actionCode: string,
    wfRequestId: number,
    comment?: string
  ): Promise<WorkflowFinalStatus> => {
    if (!quotationId) {
      throw new Error(t('workflow.quoteIdRequired', 'Quote ID is required'));
    }

    setIsExecutingAction(true);
    setWorkflowError(null);

    try {
      // Save comment if provided (before workflow action)
      if (comment?.trim()) {
        try {
          const { saveActivityComment } = await import('@/components/CommentSection/commentServices');
          await saveActivityComment({
            comments: comment.trim(),
            createdby: userId,
            filterparam: { quotationid: quotationId },
          });
        } catch (err) {
          logger.warn('useNewBusinessWorkflow', 'Failed to save comment', err);
        }
      }

      // Execute workflow action
      const response = await referToUW({
        quotationid: quotationId,
        userid: userId,
        rolecode: userRole,
        wfrequestid: wfRequestId,
        actioncode: actionCode,
      }) as WorkflowActionResponse;

      const status = determineWorkflowStatus(response);

      if (status === 'COMPLETE') {
        // Store proposalid from response if present
        if (response?.proposalid) {
          setProposalId(response.proposalid);

          // Update storage for payment step
          const existingConfig = storage.getData<Record<string, unknown>>('selectedConfig') || {};
          storage.setData('selectedConfig', {
            ...existingConfig,
            proposalid: response.proposalid,
          });
        }

        setQuoteSubmitted(true);
        onWorkflowComplete?.();
      }

      return status;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Action failed';
      setWorkflowError(errorMessage);
      logger.error('useNewBusinessWorkflow', 'Workflow action failed', err);
      throw err;
    } finally {
      setIsExecutingAction(false);
    }
  }, [quotationId, userId, userRole, t, onWorkflowComplete]);

  /**
   * Submit proposal - calls FINALIZEQUOTE then saveProposal with declaration
   */
  const submitProposal = useCallback(async () => {
    if (!quotationId || !declaration) {
      showToast(t('workflow.declarationRequired', 'Please accept the declaration'), 'error');
      return;
    }

    setIsSubmittingProposal(true);
    setWorkflowError(null);

    try {
      // Step 1: Call FINALIZEQUOTE to finalize proposal and get proposalid
      const response = await submitQuote({
        quotationid: quotationId,
        userid: userId,
        effectivedate: effectiveDate || getTodayApiFormat(),
        stagecode: 'FINALIZEQUOTE',
      });

      const newProposalId = response?.proposalid;

      if (newProposalId) {
        // Update storage for payment step
        const existingConfig = storage.getData<Record<string, unknown>>('selectedConfig') || {};
        storage.setData('selectedConfig', {
          ...existingConfig,
          proposalid: newProposalId,
        });
        setProposalId(newProposalId);

        // Step 2: Call saveProposal with declaration data
        await saveProposal({
          proposalid: newProposalId,
          quotationid: quotationId,
          userid: userId,
          stagecode: 'DECLARATION',
          proposalformdata: {
            declaration: true,
            declarationAcceptedAt: new Date().toISOString(),
            declarationAcceptedBy: userId,
          },
        });
      }

      setProposalSubmitted(true);
      onProposalSubmitted?.(newProposalId || '');

      showToast(t('workflow.proposalSubmitted', 'Proposal submitted successfully'), 'success');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to submit proposal';
      setWorkflowError(errorMessage);
      showToast(errorMessage, 'error');
      logger.error('useNewBusinessWorkflow', 'Proposal submission failed', err);
    } finally {
      setIsSubmittingProposal(false);
    }
  }, [quotationId, declaration, userId, effectiveDate, t, showToast, onProposalSubmitted]);

  /**
   * Navigate to review step in quote wizard
   * Used when continuing from ApplicationDetail after workflow completion
   */
  const navigateToReview = useCallback(async (options?: { quoteSubmitted?: boolean }) => {
    const reviewStepId = lob === 'ENGR' ? 11 : 7;

    // Ensure storage has latest config with workflow state
    const existingConfig = storage.getData<Record<string, unknown>>('selectedConfig') || {};
    storage.setData('selectedConfig', {
      ...existingConfig,
      quotationid: quotationId,
      lob,
      sublob,
      productid: productId,
      // Pass workflow state so ReviewStep knows quote is already submitted
      ...(options?.quoteSubmitted && { quoteSubmitted: true }),
    });

    // Encrypt and navigate
    const [encryptedProductId, encryptedStep] = await Promise.all([
      encryptForUrl(productId),
      encryptForUrl(reviewStepId),
    ]);

    // No mode param = normal wizard flow (owner continuing)
    const url = `/quote/${lob}/${sublob}/${encryptedProductId}?s=${encryptedStep}`;
    navigate(url);
  }, [lob, sublob, productId, quotationId, navigate]);

  /**
   * Navigate to payment step in quote wizard
   */
  const navigateToPayment = useCallback(async () => {
    // Review step is 7 for Fire, 11 for ENGR
    // Payment step is Review + 1
    const reviewStepId = lob === 'ENGR' ? 11 : 7;
    const paymentStepId = reviewStepId + 1;

    // Ensure storage has latest config
    const existingConfig = storage.getData<Record<string, unknown>>('selectedConfig') || {};
    storage.setData('selectedConfig', {
      ...existingConfig,
      quotationid: quotationId,
      lob,
      sublob,
      productid: productId,
    });

    // Encrypt and navigate
    const [encryptedProductId, encryptedStep] = await Promise.all([
      encryptForUrl(productId),
      encryptForUrl(paymentStepId),
    ]);

    const url = `/quote/${lob}/${sublob}/${encryptedProductId}?s=${encryptedStep}`;
    navigate(url);
  }, [lob, sublob, productId, quotationId, navigate]);

  /**
   * Reset state (useful when component unmounts/remounts)
   */
  const resetState = useCallback(() => {
    setQuoteSubmitted(false);
    setProposalSubmitted(false);
    setDeclaration(false);
    setIsExecutingAction(false);
    setIsSubmittingProposal(false);
    setProposalId(null);
    setWorkflowError(null);
  }, []);

  return {
    // State
    quoteSubmitted,
    proposalSubmitted,
    declaration,
    isExecutingAction,
    isSubmittingProposal,
    proposalId,
    workflowError,

    // Handlers
    executeWorkflowAction,
    setDeclaration,
    submitProposal,
    navigateToReview,
    navigateToPayment,
    resetState,
  };
}
