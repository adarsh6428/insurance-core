/**
 * useMemberTransform Hook
 *
 * Pure computation hook — transforms raw data using mappings
 * and validates the result. No internal state.
 */
import { useCallback } from 'react'

import {
    transformMemberData,
    validateTransformedMembers,
} from '../../services/ghiSmartMemberService'
import type {
    IRawExcelData,
    IColumnMapping,
    IValueMapping,
    IMemberDataKeyword,
    ITransformResult,
    ITransformValidationError,
} from '../../types/ghiMemberUpload.types'

export function useMemberTransform() {
    /** Transform raw data → backend-ready records */
    const transform = useCallback(
        (
            rawData: IRawExcelData,
            columnMappings: IColumnMapping[],
            valueMappings: IValueMapping[],
            keywords: IMemberDataKeyword[]
        ): ITransformResult => {
            return transformMemberData(
                rawData,
                columnMappings,
                valueMappings,
                keywords
            )
        },
        []
    )

    /** Validate transformed records against keyword rules */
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
