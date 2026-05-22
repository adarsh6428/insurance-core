/**
 * Motor Workflow Service
 * Workflow actions, proposal creation, policy finalization
 */
import { apiClient } from '@/utils/apiClient'
import { API_ENDPOINTS } from '@/constants/api'

import type {
    MotorWorkflowAction,
    IMotorWorkflowState,
} from '../types/motor.types'

export const motorWorkflowService = {
    /** Save a workflow action (APPR / REJT / REFUW / PRCD) */
    saveWorkflowAction: (data: {
        quotationid: string
        wfRequestId?: string
        action: MotorWorkflowAction
        remarks?: string
    }): Promise<IMotorWorkflowState> =>
        apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_WF_ACTION, data),

    /** Create a proposal from a finalized quote (FINALIZEQUOTE stage) */
    createProposal: (data: {
        quotationid: string
        stagecode: string
        effectivedate: string
        userid: string
        customerid?: string
    }) => apiClient.post(API_ENDPOINTS.APPLICATIONS.SAVE_PROPOSAL, data),

    /** Finalize policy issuance */
    finalizePolicy: (data: {
        quotationid: string
        paymentInfo: Record<string, unknown>
    }) => apiClient.post(API_ENDPOINTS.APPLICATIONS.ISSUE_POLICY, data),

    /** Generate a shareable quote token */
    generateShareToken: (data: { quotationid: string; expiryHours: number }) =>
        apiClient.post(API_ENDPOINTS.MOTOR.GENERATE_SHARE_TOKEN, data),
}
