/**
 * useValueMapping Hook
 *
 * Manages value mapping state for List-type keyword fields.
 * Runs auto-detection and allows manual overrides.
 *
 * GTL-specific value mappings:
 * - Gender: M/Male -> MALE, F/Female -> FEMALE
 * - Occupation class: 1/I/Class1 -> CLASS1, etc.
 * - Nominee relationship: Wife/Spouse -> SPOUSE, etc.
 */
import { useState, useCallback, useMemo } from 'react'

import { autoDetectValueMappings } from '../../services/gtlSmartMemberService'

import type {
    IValueMapping,
    IColumnMapping,
    IMemberDataKeyword,
    IRawExcelData,
    IMemberMappingConfig,
} from '@/shared/types/ghiMemberUpload.types'

/** Sentinel value for "skip this source value" (maps to empty on transform) */
export const SKIP_VALUE = '__SKIP__'

interface IValueMappingCompleteness {
    keyword: string
    caption: string
    totalValues: number
    mappedValues: number
    unmappedValues: string[]
    isComplete: boolean
}

export function useValueMapping() {
    const [valueMappings, setValueMappings] = useState<IValueMapping[]>([])

    /** Run auto-detection for all List-type mapped keywords */
    const autoDetect = useCallback(
        (
            rawData: IRawExcelData,
            columnMappings: IColumnMapping[],
            keywords: IMemberDataKeyword[],
            savedMapping?: IMemberMappingConfig | null
        ) => {
            const result = autoDetectValueMappings(
                rawData,
                columnMappings,
                keywords,
                savedMapping
            )
            setValueMappings(result)
            return result
        },
        []
    )

    /** Manually update a single value mapping (empty string = unmap, SKIP_VALUE = skip) */
    const updateValueMapping = useCallback(
        (keyword: string, sourceValue: string, targetValue: string) => {
            setValueMappings((prev) =>
                prev.map((vm) => {
                    if (vm.keyword !== keyword) return vm

                    // If user clears selection, re-add to unmapped
                    if (!targetValue) {
                        const { [sourceValue]: _, ...remaining } = vm.mappings
                        const newUnmapped = vm.unmappedValues.includes(
                            sourceValue
                        )
                            ? vm.unmappedValues
                            : [...vm.unmappedValues, sourceValue]
                        return {
                            ...vm,
                            mappings: remaining,
                            unmappedValues: newUnmapped,
                        }
                    }

                    // Set mapping (could be a real value or SKIP_VALUE)
                    const newMappings = {
                        ...vm.mappings,
                        [sourceValue]: targetValue,
                    }
                    const newUnmapped = vm.unmappedValues.filter(
                        (v) => v !== sourceValue
                    )
                    return {
                        ...vm,
                        mappings: newMappings,
                        unmappedValues: newUnmapped,
                    }
                })
            )
        },
        []
    )

    /** Get completeness statistics per keyword */
    const getCompleteness = useCallback(
        (keywords: IMemberDataKeyword[]): IValueMappingCompleteness[] => {
            const keywordMap = new Map(keywords.map((k) => [k.keyword, k]))

            return valueMappings.map((vm) => {
                const kw = keywordMap.get(vm.keyword)
                const totalValues =
                    Object.keys(vm.mappings).length + vm.unmappedValues.length
                const mappedValues = Object.keys(vm.mappings).length

                return {
                    keyword: vm.keyword,
                    caption: kw?.caption || vm.keyword,
                    totalValues,
                    mappedValues,
                    unmappedValues: vm.unmappedValues,
                    isComplete: vm.unmappedValues.length === 0,
                }
            })
        },
        [valueMappings]
    )

    /** Check if all value mappings are complete */
    const isAllComplete = useMemo(
        () => valueMappings.every((vm) => vm.unmappedValues.length === 0),
        [valueMappings]
    )

    /** Check if there are any List-type fields that need value mapping */
    const hasValueMappings = useMemo(
        () => valueMappings.length > 0,
        [valueMappings]
    )

    return {
        valueMappings,
        setValueMappings,
        autoDetect,
        updateValueMapping,
        getCompleteness,
        isAllComplete,
        hasValueMappings,
    }
}
