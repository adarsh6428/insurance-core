/**
 * useGTLWorkflow - GTL workflow state machine for quotation lifecycle transitions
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
import { useUIStore } from '@/store'
import { logger } from '@/utils'

import {
    GTL_WORKFLOW_ACTIONS,
    GTL_STP_RESULTS,
    GTL_STAGE_CODES,
} from '../../constants/gtl'
import { saveWorkflowAction, getAvailableActions } from '../../services/index'
import type { IGTLWorkflowAction, GTLSTPResult } from '../../types/gtl.types'

// ============================================================================
// Types
// ============================================================================

/** Workflow states in the GTL quotation lifecycle */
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

interface QuotationWorkflowData {
    wfrequestid?: number
    currentState?: string
    lastActionCode?: string
}

interface IUseGTLWorkflowReturn {
    wfrequestid: number | null
    currentState: WorkflowState
    lastActionCode: string
    stpResult: GTLSTPResult
    isSubmitting: boolean
    initializeFromQuotation: (quotationData: QuotationWorkflowData) => void
    getActions: (rolecode: string) => Promise<IGTLWorkflowAction[]>
    submitAction: (
        actioncode: string,
        rolecode: string,
        quotationRefNo: string,
        remarks?: string
    ) => Promise<boolean>
    isActionAvailable: (
        actioncode: string,
        rolecode: string
    ) => Promise<boolean>
}

/** State transition map: actioncode -> next state */
const STATE_TRANSITIONS: Record<string, Record<string, WorkflowState>> = {
    DRAFT: {
        [GTL_STAGE_CODES.SUBMIT_QUOTE]: 'QUOTE-SALES',
    },
    'QUOTE-SALES': {
        [GTL_WORKFLOW_ACTIONS.PROCEED]: 'APPROVED',
        [GTL_WORKFLOW_ACTIONS.REFER_TO_UW]: 'UW-PENDING',
    },
    'UW-PENDING': {
        [GTL_WORKFLOW_ACTIONS.APPROVE]: 'APPROVED',
        [GTL_WORKFLOW_ACTIONS.REJECT]: 'REJECTED',
        [GTL_WORKFLOW_ACTIONS.REFER_TO_SALES]: 'QUOTE-SALES',
    },
    APPROVED: {
        [GTL_WORKFLOW_ACTIONS.PROCEED]: 'PROCEEDED',
    },
    MEMBER_REVIEW: {
        [GTL_WORKFLOW_ACTIONS.APPROVE]: 'MEMBER_APPROVED',
        [GTL_WORKFLOW_ACTIONS.REJECT]: 'REJECTED',
        [GTL_WORKFLOW_ACTIONS.REFER_TO_SALES]: 'PROCEEDED',
    },
    PROCEEDED: {},
    MEMBER_APPROVED: {},
    FINALIZED: {},
    REJECTED: {},
}

// ============================================================================
// Hook
// ============================================================================

export function useGTLWorkflow(): IUseGTLWorkflowReturn {
    const { t } = useTranslation()
    const { showToast } = useUIStore()

    const [wfrequestid, setWfrequestid] = useState<number | null>(null)
    const [currentState, setCurrentState] = useState<WorkflowState>('DRAFT')
    const [lastActionCode, setLastActionCode] = useState<string>('')
    const [stpResult, setStpResult] = useState<GTLSTPResult>(null)
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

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

                if (quotationData.lastActionCode === GTL_STP_RESULTS.NEW) {
                    setStpResult(GTL_STP_RESULTS.NEW)
                } else if (
                    quotationData.lastActionCode === GTL_STP_RESULTS.STP_FAIL
                ) {
                    setStpResult(GTL_STP_RESULTS.STP_FAIL)
                }
            }

            logger.debug('GTL', 'Workflow initialized from quotation', {
                wfrequestid: quotationData.wfrequestid,
                currentState: quotationData.currentState,
                lastActionCode: quotationData.lastActionCode,
            })
        },
        []
    )

    const getActions = useCallback(
        async (rolecode: string): Promise<IGTLWorkflowAction[]> => {
            if (!wfrequestid) return []
            try {
                const actions = await getAvailableActions('', wfrequestid)
                return actions
                    .filter(
                        (a) =>
                            !rolecode || a.rolecode === rolecode || !a.rolecode
                    )
                    .map((a) => ({
                        actioncode: a.actioncode,
                        actionname: a.actionname,
                        rolecode: a.rolecode,
                    }))
            } catch (error) {
                logger.error('GTL', 'Failed to fetch available actions', error)
                return []
            }
        },
        [wfrequestid]
    )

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
                    wfrequestid ?? 0,
                    remarks
                )

                const responseData = response as Record<string, unknown>

                if (!responseData) {
                    showToast(
                        t('workflow.actionFailed', 'Workflow action failed'),
                        'error'
                    )
                    logger.error(
                        'GTL',
                        'Workflow action returned no response data',
                        { actioncode }
                    )
                    return false
                }

                if (typeof responseData.wfrequestid === 'number') {
                    setWfrequestid(responseData.wfrequestid)
                }
                setLastActionCode(actioncode)

                if (responseData.actionresult === GTL_STP_RESULTS.NEW) {
                    setStpResult(GTL_STP_RESULTS.NEW)
                } else if (
                    responseData.actionresult === GTL_STP_RESULTS.STP_FAIL
                ) {
                    setStpResult(GTL_STP_RESULTS.STP_FAIL)
                }

                const transitions = STATE_TRANSITIONS[currentState]
                if (transitions && transitions[actioncode]) {
                    setCurrentState(transitions[actioncode])
                }

                logger.info('GTL', 'Workflow action completed', {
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
                logger.error('GTL', 'Workflow action failed', {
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

    const isActionAvailable = useCallback(
        async (actioncode: string, rolecode: string): Promise<boolean> => {
            const actions = await getActions(rolecode)
            return actions.some((action) => action.actioncode === actioncode)
        },
        [getActions]
    )

    return {
        wfrequestid,
        currentState,
        lastActionCode,
        stpResult,
        isSubmitting,
        initializeFromQuotation,
        getActions,
        submitAction,
        isActionAvailable,
    }
}
