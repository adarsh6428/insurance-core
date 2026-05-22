/**
 * useColumnMapping Hook
 *
 * Manages column mapping state for the GTL smart member upload flow.
 * Runs fuzzy matching and allows manual overrides.
 *
 * GTL columns include: insuredName, age, gender, employeeId, salary,
 * sumAssured, occupationClass, nomineeName, nomineeRelationship, nomineeShare.
 */
import { useState, useCallback, useMemo } from 'react'

import { fuzzyMatchColumns } from '../../services/gtlSmartMemberService'

import type {
    IColumnMapping,
    IMemberDataKeyword,
    IMemberMappingConfig,
} from '@/shared/types/ghiMemberUpload.types'

interface IColumnMappingStats {
    total: number
    mapped: number
    autoDetected: number
    mandatoryMissing: string[]
}

export function useColumnMapping() {
    const [mappings, setMappings] = useState<IColumnMapping[]>([])

    /** Run auto-detection on headers against keywords */
    const autoDetect = useCallback(
        (
            headers: string[],
            keywords: IMemberDataKeyword[],
            savedMapping?: IMemberMappingConfig | null
        ) => {
            const result = fuzzyMatchColumns(headers, keywords, savedMapping)
            setMappings(result)
            return result
        },
        []
    )

    /** Manually update a single column's target keyword */
    const updateMapping = useCallback(
        (sourceIndex: number, targetKeyword: string) => {
            setMappings((prev) => {
                const next = prev.map((m) => {
                    // Clear the target from any other column that had it
                    if (
                        targetKeyword &&
                        m.targetKeyword === targetKeyword &&
                        m.sourceIndex !== sourceIndex
                    ) {
                        return {
                            ...m,
                            targetKeyword: '',
                            confidence: 0,
                            isAutoDetected: false,
                        }
                    }
                    // Set the new target for the changed column
                    if (m.sourceIndex === sourceIndex) {
                        return {
                            ...m,
                            targetKeyword,
                            confidence: targetKeyword ? 1.0 : 0,
                            isAutoDetected: false,
                        }
                    }
                    return m
                })
                return next
            })
        },
        []
    )

    /** Get mapping statistics */
    const getMappingStats = useCallback(
        (keywords: IMemberDataKeyword[]): IColumnMappingStats => {
            const mapped = mappings.filter((m) => m.targetKeyword)
            const autoDetected = mapped.filter((m) => m.isAutoDetected)
            const mappedKeywords = new Set(mapped.map((m) => m.targetKeyword))
            const mandatoryMissing = keywords
                .filter((k) => k.isMandatory && !mappedKeywords.has(k.keyword))
                .map((k) => k.caption)

            return {
                total: mappings.length,
                mapped: mapped.length,
                autoDetected: autoDetected.length,
                mandatoryMissing,
            }
        },
        [mappings]
    )

    /** Get list of mapped keywords (for value mapping step) */
    const mappedKeywords = useMemo(
        () =>
            mappings.filter((m) => m.targetKeyword).map((m) => m.targetKeyword),
        [mappings]
    )

    return {
        mappings,
        setMappings,
        autoDetect,
        updateMapping,
        getMappingStats,
        mappedKeywords,
    }
}
