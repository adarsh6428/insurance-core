/**
 * Motor UW Review Page Hook
 * Fetches all data needed for the 5-tab UW review and exposes workflow action handler
 */
import { useCallback } from 'react'

import {
    useMotorQuotationInfo,
    useMotorAttribute,
    useSaveMotorWorkflowAction,
} from './queries/useMotorQueries'
import { MOTOR_ATTRIBUTE_TYPES } from '../constants/motor'
import type { MotorWorkflowAction } from '../types/motor.types'

const useMotorUWReviewPage = (quotationId: string) => {
    const quotationInfo = useMotorQuotationInfo(quotationId, !!quotationId)
    const vehicleAttr = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.VEHICLE_DATA,
        !!quotationId
    )
    const coverageAttr = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.COVERAGE_CONFIG,
        !!quotationId
    )
    const proposerAttr = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.PROPOSER_DETAIL,
        !!quotationId
    )
    const premiumAttr = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.PREMIUM_RESULT,
        !!quotationId
    )
    const documentsAttr = useMotorAttribute(
        quotationId,
        MOTOR_ATTRIBUTE_TYPES.DOCUMENTS,
        !!quotationId
    )

    const { mutate: saveAction, isPending: isActing } =
        useSaveMotorWorkflowAction()

    const isLoading = [
        quotationInfo,
        vehicleAttr,
        coverageAttr,
        proposerAttr,
        premiumAttr,
    ].some((q) => q.isLoading)

    const handleAction = useCallback(
        (action: MotorWorkflowAction, remarks?: string) => {
            saveAction({ quotationId, action, remarks })
        },
        [quotationId, saveAction]
    )

    return {
        quotationInfo: quotationInfo.data as
            | Record<string, unknown>
            | undefined,
        vehicleData: vehicleAttr.data as Record<string, unknown> | undefined,
        coverageData: coverageAttr.data as Record<string, unknown> | undefined,
        proposerData: proposerAttr.data as Record<string, unknown> | undefined,
        premiumData: premiumAttr.data as Record<string, unknown> | undefined,
        documentsData: documentsAttr.data as
            | Record<string, unknown>
            | undefined,
        isLoading,
        isActing,
        handleAction,
    }
}

export { useMotorUWReviewPage }
