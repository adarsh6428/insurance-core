/**
 * useSmartEndorsementUpload - 4-step orchestration hook for smart endorsement member upload
 *
 * Mirrors useSmartClaimsUpload pattern for MEMBER_ADDITION endorsement data:
 * 1. Upload -> parse raw Excel
 * 2. Column mapping -> fuzzy match + manual adjust
 * 3. Value mapping -> for List-type fields
 * 4. Preview -> transform, validate, save
 *
 * Demo mode: handleLoadDemoData() skips steps 1-3 and goes directly to Preview.
 */
import { useState, useCallback, useMemo, useRef } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { generateEndorsementTemplate } from '../../services/gtlEndorsementUploadService'
import {
    getEndorsementAdditionKeywords,
    parseMemberExcelRaw,
    fuzzyMatchColumns,
    autoDetectValueMappings,
    transformMemberData,
    validateTransformedMembers,
    convertTransformedToEndorsementMembers,
    buildDemoTransformedEndorsementData,
} from '../../services/gtlSmartEndorsementService'
import type { IGTLEndorsementUploadMember } from '../../types/gtl.types'

import type {
    MemberUploadStep,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
    IColumnMapping,
    IValueMapping,
} from '@/shared/types/ghiMemberUpload.types'

// ============================================================================
// Types
// ============================================================================

export interface IUseSmartEndorsementUploadOptions {
    onSaveComplete: (members: IGTLEndorsementUploadMember[]) => void
}

// ============================================================================
// Hook
// ============================================================================

export function useSmartEndorsementUpload({
    onSaveComplete,
}: IUseSmartEndorsementUploadOptions) {
    const [currentStep, setCurrentStep] = useState<MemberUploadStep>('upload')
    const [rawData, setRawData] = useState<IRawExcelData | null>(null)
    const [columnMappings, setColumnMappings] = useState<IColumnMapping[]>([])
    const [valueMappings, setValueMappings] = useState<IValueMapping[]>([])
    const [transformedData, setTransformedData] = useState<
        TransformedMemberRecord[]
    >([])
    const [validationErrors, setValidationErrors] = useState<
        ITransformValidationError[]
    >([])
    const [isSaving, setIsSaving] = useState(false)
    const [isParsing, setIsParsing] = useState(false)

    const columnMappingsRef = useRef(columnMappings)
    columnMappingsRef.current = columnMappings
    const valueMappingsRef = useRef(valueMappings)
    valueMappingsRef.current = valueMappings

    const keywords = useMemo(() => getEndorsementAdditionKeywords(), [])

    // ========================================================================
    // Column mapping stats
    // ========================================================================

    const columnMappingStats = useMemo(() => {
        const mapped = columnMappings.filter((m) => m.targetKeyword)
        const autoDetected = mapped.filter((m) => m.isAutoDetected)
        const mappedKeywords = new Set(mapped.map((m) => m.targetKeyword))
        const mandatoryMissing = keywords
            .filter((k) => k.isMandatory && !mappedKeywords.has(k.keyword))
            .map((k) => k.caption)

        return {
            total: columnMappings.length,
            mapped: mapped.length,
            autoDetected: autoDetected.length,
            mandatoryMissing,
            totalColumns: columnMappings.length,
            mappedColumns: mapped.length,
            autoMatchedCount: autoDetected.length,
        }
    }, [columnMappings, keywords])

    // ========================================================================
    // Transform + Preview
    // ========================================================================

    const runTransformAndPreview = useCallback(() => {
        if (!rawData) return

        const result = transformMemberData(
            rawData,
            columnMappingsRef.current,
            valueMappingsRef.current,
            keywords
        )

        const allErrors: ITransformValidationError[] = [...result.errors]
        const valErrors = validateTransformedMembers(result.data, keywords)
        allErrors.push(...valErrors)

        setTransformedData(result.data)
        setValidationErrors(allErrors)
        setCurrentStep('preview')
    }, [rawData, keywords])

    // ========================================================================
    // Step 1: Upload
    // ========================================================================

    const handleFileUpload = useCallback(
        async (file: File) => {
            try {
                setIsParsing(true)
                const data = await parseMemberExcelRaw(file)
                setRawData(data)

                if (data.rowCount === 0) {
                    toast.warning('The uploaded file contains no data rows.')
                    return
                }

                const mappings = fuzzyMatchColumns(data.headers, keywords)
                setColumnMappings(mappings)
                setCurrentStep('columnMapping')
            } catch (err) {
                logger.error(
                    'useSmartEndorsementUpload',
                    'Failed to parse Excel file',
                    err
                )
                toast.error(
                    'Failed to parse Excel file. Please check the file format.'
                )
            } finally {
                setIsParsing(false)
            }
        },
        [keywords]
    )

    /** Always downloads the MEMBER_ADDITION template — no demo mode override */
    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await generateEndorsementTemplate('MEMBER_ADDITION')
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'GTL_Endorsement_Addition_Template.xlsx'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
            toast.success('Template downloaded')
        } catch (err) {
            logger.error(
                'useSmartEndorsementUpload',
                'Failed to generate template',
                err
            )
            toast.error('Failed to generate template.')
        }
    }, [])

    /** Demo mode: load 10 sample members directly into preview (skips upload & mapping) */
    const handleLoadDemoData = useCallback(() => {
        const demoData = buildDemoTransformedEndorsementData()
        setTransformedData(demoData)
        setValidationErrors([])
        setCurrentStep('preview')
        toast.success(`Loaded ${demoData.length} demo members`)
    }, [])

    // ========================================================================
    // Step 2: Column Mapping -> Step 3 (or Preview)
    // ========================================================================

    const handleColumnMappingNext = useCallback(() => {
        if (!rawData) return

        const vms = autoDetectValueMappings(rawData, columnMappings, keywords)
        setValueMappings(vms)

        if (vms.length > 0) {
            setCurrentStep('valueMapping')
        } else {
            runTransformAndPreview()
        }
    }, [rawData, columnMappings, keywords, runTransformAndPreview])

    // ========================================================================
    // Step 3: Value Mapping -> Preview
    // ========================================================================

    const handleValueMappingNext = useCallback(() => {
        runTransformAndPreview()
    }, [runTransformAndPreview])

    // ========================================================================
    // Step 4: Save
    // ========================================================================

    const handleSave = useCallback(async () => {
        const hardErrors = validationErrors.filter((e) => e.severity === 'hard')
        if (hardErrors.length > 0) {
            toast.error(
                `Cannot save: ${hardErrors.length} validation error(s) must be resolved.`
            )
            return
        }

        try {
            setIsSaving(true)
            const members =
                convertTransformedToEndorsementMembers(transformedData)
            toast.success(`Successfully processed ${members.length} members.`)
            onSaveComplete(members)
        } catch (err) {
            logger.error(
                'useSmartEndorsementUpload',
                'Failed to save members',
                err
            )
            toast.error('Failed to save members. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }, [transformedData, validationErrors, onSaveComplete])

    // ========================================================================
    // Navigation
    // ========================================================================

    const resetWizard = useCallback(() => {
        setCurrentStep('upload')
        setRawData(null)
        setColumnMappings([])
        setValueMappings([])
        setTransformedData([])
        setValidationErrors([])
        setIsParsing(false)
    }, [])

    const goBack = useCallback(() => {
        switch (currentStep) {
            case 'columnMapping':
                setCurrentStep('upload')
                break
            case 'valueMapping':
                setCurrentStep('columnMapping')
                break
            case 'preview':
                if (valueMappings.length > 0) {
                    setCurrentStep('valueMapping')
                } else {
                    setCurrentStep('columnMapping')
                }
                break
        }
    }, [currentStep, valueMappings.length])

    const canProceed = useMemo(() => {
        switch (currentStep) {
            case 'upload':
                return rawData !== null
            case 'columnMapping':
                return columnMappingStats.mandatoryMissing.length === 0
            case 'valueMapping':
                return true
            case 'preview':
                return (
                    validationErrors.filter((e) => e.severity === 'hard')
                        .length === 0
                )
            default:
                return false
        }
    }, [currentStep, rawData, columnMappingStats, validationErrors])

    const steps = useMemo((): Array<{
        key: MemberUploadStep
        label: string
    }> => {
        const result: Array<{ key: MemberUploadStep; label: string }> = [
            { key: 'upload', label: 'Upload' },
            { key: 'columnMapping', label: 'Map Columns' },
        ]
        if (valueMappings.length > 0) {
            result.push({ key: 'valueMapping', label: 'Map Values' })
        }
        result.push({ key: 'preview', label: 'Preview & Save' })
        return result
    }, [valueMappings.length])

    const updateColumnMapping = useCallback(
        (sourceIndex: number, targetKeyword: string) => {
            setColumnMappings((prev) =>
                prev.map((m, i) =>
                    i === sourceIndex
                        ? {
                              ...m,
                              targetKeyword: targetKeyword || '',
                              isAutoDetected: false,
                          }
                        : m
                )
            )
        },
        []
    )

    const updateValueMapping = useCallback(
        (keyword: string, sourceValue: string, targetValue: string) => {
            setValueMappings((prev) =>
                prev.map((vm) => {
                    if (vm.keyword !== keyword) return vm
                    return {
                        ...vm,
                        mappings: {
                            ...vm.mappings,
                            [sourceValue]: targetValue,
                        },
                        unmappedValues: vm.unmappedValues.filter(
                            (v) => v !== sourceValue
                        ),
                    }
                })
            )
        },
        []
    )

    const updateTransformedField = useCallback(
        (rowIndex: number, keyword: string, value: string | number) => {
            setTransformedData((prev) =>
                prev.map((row, i) =>
                    i === rowIndex ? { ...row, [keyword]: value } : row
                )
            )
        },
        []
    )

    return {
        currentStep,
        rawData,
        columnMappings,
        valueMappings,
        transformedData,
        validationErrors,
        keywords,
        isSaving,
        isParsing,
        steps,
        canProceed,
        columnMappingStats,
        handleFileUpload,
        handleDownloadTemplate,
        handleLoadDemoData,
        handleColumnMappingNext,
        handleValueMappingNext,
        handleSave,
        goBack,
        resetWizard,
        updateColumnMapping,
        updateValueMapping,
        updateTransformedField,
    }
}
