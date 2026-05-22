/**
 * useGHIWorkflow - GHI workflow state machine for quotation lifecycle transitions
 *
 * Manages workflow state transitions:
 *   DRAFT -> [Submit] -> QUOTE-SALES
 *   QUOTE-SALES + STP PASS  -> [PRCD]  -> APPROVED
 *   QUOTE-SALES + STP PASS  -> [REFUW] -> UW-PENDING
 *   QUOTE-SALES + STP FAIL  -> [REFUW] -> UW-PENDING (mandatory)
 *   UW-PENDING -> [APPR]    -> APPROVED
 *   UW-PENDING -> [REJT]    -> REJECTED
 *   UW-PENDING -> [REFSALE] -> QUOTE-SALES (back to agent)
 */
import { useState, useCallback } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { saveWorkflowAction, getAvailableActions } from '../../services'
import {
    GHI_WORKFLOW_ACTIONS,
    GHI_STP_RESULTS,
    GHI_STAGE_CODES,
} from '../../constants/ghi'
import type { IGHIWorkflowAction } from '../../types/ghi.types'
import { useUIStore } from '@/store'
import { logger } from '@/utils'

// ============================================================================
// Types
// ============================================================================

/** Workflow states in the GHI quotation lifecycle */
type WorkflowState =
    | 'DRAFT'
    | 'QUOTE-SALES'
    | 'UW-PENDING'
    | 'APPROVED'
    | 'REJECTED'
    | 'PROCEEDED'
    | 'MEMBER_REVIEW'
    | 'MEMBER_APPROVED'
    | 'FINALIZED'

/** STP evaluation result */
type STPResult = 'NEEW' | 'STPFAIL' | null

interface QuotationWorkflowData {
    wfrequestid?: number
    currentState?: string
    lastActionCode?: string
}

/** State transition map: actioncode -> next state */
const STATE_TRANSITIONS: Record<string, Record<string, WorkflowState>> = {
    DRAFT: {
        [GHI_STAGE_CODES.SUBMIT_QUOTE]: 'QUOTE-SALES',
    },
    'QUOTE-SALES': {
        [GHI_WORKFLOW_ACTIONS.PROCEED]: 'APPROVED',
        [GHI_WORKFLOW_ACTIONS.REFER_TO_UW]: 'UW-PENDING',
    },
    'UW-PENDING': {
        [GHI_WORKFLOW_ACTIONS.APPROVE]: 'APPROVED',
        [GHI_WORKFLOW_ACTIONS.REJECT]: 'REJECTED',
        [GHI_WORKFLOW_ACTIONS.REFER_TO_SALES]: 'QUOTE-SALES',
    },
    APPROVED: {
        [GHI_WORKFLOW_ACTIONS.PROCEED]: 'PROCEEDED',
    },
    MEMBER_REVIEW: {
        [GHI_WORKFLOW_ACTIONS.APPROVE]: 'MEMBER_APPROVED',
        [GHI_WORKFLOW_ACTIONS.REJECT]: 'REJECTED',
        [GHI_WORKFLOW_ACTIONS.REFER_TO_SALES]: 'PROCEEDED',
    },
    PROCEEDED: {},
    MEMBER_VALIDATED: {},
    MEMBER_APPROVED: {},
    FINALIZED: {},
    REJECTED: {},
}

// ============================================================================
// Hook
// ============================================================================

/**
 * Hook for managing GHI workflow state machine transitions
 */
export function useGHIWorkflow() {
    const { t } = useTranslation()
    const { showToast } = useUIStore()

    const [wfrequestid, setWfrequestid] = useState<number | null>(null)
    const [currentState, setCurrentState] = useState<WorkflowState>('DRAFT')
    const [lastActionCode, setLastActionCode] = useState<string>('')
    const [stpResult, setStpResult] = useState<STPResult>(null)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

    /**
     * Initialize workflow state from a loaded quotation
     */
    const initializeFromQuotation = useCallback(
        (quotationData: QuotationWorkflowData): void => {
            if (quotationData.wfrequestid !== undefined) {
                setWfrequestid(quotationData.wfrequestid)
            }
            if (quotationData.currentState) {
                setCurrentState(quotationData.currentState as WorkflowState)
            }
            if (quotationData.lastActionCode) {
                setLastActionCode(quotationData.lastActionCode)

                // Derive STP result from the last action code
                if (quotationData.lastActionCode === GHI_STP_RESULTS.NEW) {
                    setStpResult(GHI_STP_RESULTS.NEW)
                } else if (
                    quotationData.lastActionCode === GHI_STP_RESULTS.STP_FAIL
                ) {
                    setStpResult(GHI_STP_RESULTS.STP_FAIL)
                }
            }

            logger.debug('GHI', 'Workflow initialized from quotation', {
                wfrequestid: quotationData.wfrequestid,
                currentState: quotationData.currentState,
                lastActionCode: quotationData.lastActionCode,
            })
        },
        []
    )

    /**
     * Get available workflow actions for the current state and role
     */
    const getActions = useCallback(
        (rolecode: string): IGHIWorkflowAction[] => {
            return getAvailableActions(currentState, lastActionCode, rolecode)
        },
        [currentState, lastActionCode]
    )

    /**
     * Execute a workflow action and transition state
     * Returns true on success, false on failure
     */
    const submitAction = useCallback(
        async (
            actioncode: string,
            rolecode: string,
            quotationRefNo: string,
            remarks?: string
        ): Promise<boolean> => {
            setIsSubmitting(true)

            try {
                const response = await saveWorkflowAction(
                    actioncode,
                    rolecode,
                    quotationRefNo,
                    wfrequestid ?? undefined,
                    remarks
                )

                const responseData = response.data.response

                if (!responseData) {
                    const errorMsg =
                        response.data.statusMsg ||
                        t('workflow.actionFailed', 'Workflow action failed')
                    showToast(errorMsg, 'error')
                    logger.error(
                        'GHI',
                        'Workflow action returned no response data',
                        {
                            actioncode,
                            statusMsg: response.data.statusMsg,
                        }
                    )
                    return false
                }

                // Update state from response
                setWfrequestid(responseData.wfrequestid)
                setLastActionCode(actioncode)

                // Derive STP result from action result if present
                if (responseData.actionresult === GHI_STP_RESULTS.NEW) {
                    setStpResult(GHI_STP_RESULTS.NEW)
                } else if (
                    responseData.actionresult === GHI_STP_RESULTS.STP_FAIL
                ) {
                    setStpResult(GHI_STP_RESULTS.STP_FAIL)
                }

                // Transition to the next state based on the action
                const transitions = STATE_TRANSITIONS[currentState]
                if (transitions && transitions[actioncode]) {
                    setCurrentState(transitions[actioncode])
                }

                logger.info('GHI', 'Workflow action completed', {
                    actioncode,
                    newWfrequestid: responseData.wfrequestid,
                    actionresult: responseData.actionresult,
                })

                return true
            } catch (error: unknown) {
                const errorMessage =
                    error instanceof Error
                        ? error.message
                        : t(
                              'workflow.unexpectedError',
                              'An unexpected error occurred'
                          )

                showToast(errorMessage, 'error')
                logger.error('GHI', 'Workflow action failed', {
                    actioncode,
                    rolecode,
                    quotationRefNo,
                    error,
                })

                return false
            } finally {
                setIsSubmitting(false)
            }
        },
        [wfrequestid, currentState, showToast, t]
    )

    /**
     * Check if a specific action is available for the given role in the current state
     */
    const isActionAvailable = useCallback(
        (actioncode: string, rolecode: string): boolean => {
            const actions = getAvailableActions(
                currentState,
                lastActionCode,
                rolecode
            )
            return actions.some((action) => action.actioncode === actioncode)
        },
        [currentState, lastActionCode]
    )

    return {
        // State
        wfrequestid,
        currentState,
        lastActionCode,
        stpResult,
        isSubmitting,

        // Functions
        initializeFromQuotation,
        getActions,
        submitAction,
        isActionAvailable,
    }
}

export default useGHIWorkflow
