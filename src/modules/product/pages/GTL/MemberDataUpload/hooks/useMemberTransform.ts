/**
 * useMemberTransform Hook
 *
 * Pure computation hook -- transforms raw data using mappings
 * and validates the result. No internal state.
 *
 * GTL-specific transformations:
 * - Salary -> SA calculation (multiplier or flat)
 * - Nomination validation (shares must total 100%)
 * - Age/gender validation (18-65 range)
 * - Occupation class validation (CLASS1-CLASS4)
 * - Minor nominee appointee enforcement
 */
import { useCallback } from 'react'

import {
    transformMemberData,
    validateTransformedMembers,
} from '../../services/gtlSmartMemberService'

import type {
    IRawExcelData,
    IColumnMapping,
    IValueMapping,
    IMemberDataKeyword,
    ITransformResult,
    ITransformValidationError,
} from '@/shared/types/ghiMemberUpload.types'

export function useMemberTransform() {
    /** Transform raw data -> backend-ready records with GTL SA computation */
    const transform = useCallback(
        (
            rawData: IRawExcelData,
            columnMappings: IColumnMapping[],
            valueMappings: IValueMapping[],
            keywords: IMemberDataKeyword[],
            saConfig?: { saType?: string; saMultiplier?: number }
        ): ITransformResult => {
            return transformMemberData(
                rawData,
                columnMappings,
                valueMappings,
                keywords,
                saConfig
            )
        },
        []
    )

    /** Validate transformed records against keyword rules + GTL-specific checks */
    const validate = useCallback(
        (
            data: ITransformResult['data'],
            keywords: IMemberDataKeyword[]
        ): ITransformValidationError[] => {
            return validateTransformedMembers(data, keywords)
        },
        []
    )

    return { transform, validate }
}
