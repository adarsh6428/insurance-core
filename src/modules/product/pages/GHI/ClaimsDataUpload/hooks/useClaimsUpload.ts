/**
 * useClaimsUpload Hook — Orchestrator for claims data upload flow
 *
 * Coordinates the 4-step smart claims upload flow:
 * 1. Upload → parse raw Excel
 * 2. Column mapping → fuzzy match + manual adjust
 * 3. Value mapping → for List-type fields
 * 4. Preview → transform, validate, save
 *
 * Unlike member upload, claims keywords come from constants (not ProductConfig).
 */
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import {
    getClaimsDataKeywords,
    parseClaimsExcelRaw,
    fuzzyMatchClaimsColumns,
    autoDetectClaimsValueMappings,
    transformClaimsData,
    validateTransformedClaims,
    generateClaimsTemplate,
    computeClaimsUploadSummary,
} from '../../services/ghiSmartClaimsService'
import { saveQuotationAttribute } from '../../services/ghiQuotationService'
import { GHI_ATTRIBUTE_TYPES } from '../../constants/ghi'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { useMemberMappingPersist } from '../../MemberDataUpload/hooks/useMemberMappingPersist'
import type {
    ClaimsUploadStep,
    IClaimsDataKeyword,
    TransformedClaimsRecord,
    IClaimsUploadSummary,
} from '../../types/ghiClaimsUpload.types'
import type {
    IRawExcelData,
    IColumnMapping,
    IValueMapping,
    ITransformValidationError,
} from '../../types/ghiMemberUpload.types'

interface UseClaimsUploadOptions {
    groupId: string
    onSaveComplete?: (
        claims: TransformedClaimsRecord[],
        summary: IClaimsUploadSummary
    ) => void
}

/** Mapping persistence key suffix to avoid collisions with member mappings */
const CLAIMS_MAPPING_META_KEY = '_claimsMapping'

export function useClaimsUpload({
    groupId,
    onSaveComplete,
}: UseClaimsUploadOptions) {
    // Step state
    const [currentStep, setCurrentStep] = useState<ClaimsUploadStep>('upload')
    const [rawData, setRawData] = useState<IRawExcelData | null>(null)
    const [columnMappings, setColumnMappings] = useState<IColumnMapping[]>([])
    const [valueMappings, setValueMappings] = useState<IValueMapping[]>([])
    const [transformedData, setTransformedData] = useState<
        TransformedClaimsRecord[]
    >([])
    const [validationErrors, setValidationErrors] = useState<
        ITransformValidationError[]
    >([])
    const [isSaving, setIsSaving] = useState(false)
    const [isParsing, setIsParsing] = useState(false)

    // Claims keywords (constant, no dependency on ProductConfig)
    const keywords: IClaimsDataKeyword[] = useMemo(
        () => getClaimsDataKeywords(),
        []
    )

    // Mapping persistence (reuses same hook pattern with different key)
    const mappingPersist = useMemberMappingPersist()
    const [useSavedMapping, setUseSavedMapping] = useState(false)

    // Load saved mapping on mount
    useEffect(() => {
        if (groupId) {
            mappingPersist.loadMapping(`${groupId}${CLAIMS_MAPPING_META_KEY}`)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId])

    // Refs for stable callbacks
    const columnMappingsRef = useRef(columnMappings)
    columnMappingsRef.current = columnMappings
    const valueMappingsRef = useRef(valueMappings)
    valueMappingsRef.current = valueMappings

    // ========================================================================
    // Transform + Preview
    // ========================================================================

    const runTransformAndPreview = useCallback(() => {
        if (!rawData) return

        const result = transformClaimsData(
            rawData,
            columnMappingsRef.current,
            valueMappingsRef.current
        )
        const validationErrs = validateTransformedClaims(result.data)

        // Merge transform errors + validation errors (deduplicate)
        const errorKeys = new Set(
            result.errors.map((e) => `${e.rowIndex}:${e.keyword}`)
        )
        const dedupedValidation = validationErrs.filter(
            (e) => !errorKeys.has(`${e.rowIndex}:${e.keyword}`)
        )

        setTransformedData(result.data)
        setValidationErrors([...result.errors, ...dedupedValidation])
        setCurrentStep('preview')
    }, [rawData])

    // ========================================================================
    // Step 1: Upload
    // ========================================================================

    const handleFileUpload = useCallback(
        async (file: File) => {
            try {
                setIsParsing(true)
                const data = await parseClaimsExcelRaw(file)
                setRawData(data)

                if (data.rowCount === 0) {
                    toast.warning('The uploaded file contains no data rows.')
                    return
                }

                // Auto-detect column mappings
                const savedMap = useSavedMapping
                    ? mappingPersist.savedMapping
                    : null
                const mappings = fuzzyMatchClaimsColumns(
                    data.headers,
                    undefined,
                    savedMap
                )
                setColumnMappings(mappings)
                setCurrentStep('columnMapping')
            } catch (err) {
                logger.error('ClaimsUpload', 'Failed to parse Excel file', err)
                toast.error(
                    'Failed to parse Excel file. Please check the file format.'
                )
            } finally {
                setIsParsing(false)
            }
        },
        [useSavedMapping, mappingPersist.savedMapping]
    )

    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await generateClaimsTemplate()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'ClaimsData_Template.xlsx'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 100)
        } catch (err) {
            logger.error('ClaimsUpload', 'Failed to generate template', err)
            toast.error('Failed to generate template.')
        }
    }, [])

    // ========================================================================
    // Step 2: Column Mapping → Step 3
    // ========================================================================

    const updateColumnMapping = useCallback(
        (sourceIndex: number, targetKeyword: string) => {
            setColumnMappings((prev) => {
                const updated = [...prev]
                // Clear any existing mapping to this target
                for (let i = 0; i < updated.length; i++) {
                    if (
                        updated[i].targetKeyword === targetKeyword &&
                        targetKeyword !== ''
                    ) {
                        updated[i] = {
                            ...updated[i],
                            targetKeyword: '',
                            confidence: 0,
                            isAutoDetected: false,
                        }
                    }
                }
                // Set new mapping
                const idx = updated.findIndex(
                    (m) => m.sourceIndex === sourceIndex
                )
                if (idx >= 0) {
                    updated[idx] = {
                        ...updated[idx],
                        targetKeyword,
                        confidence: targetKeyword ? 1.0 : 0,
                        isAutoDetected: false,
                    }
                }
                return updated
            })
        },
        []
    )

    const handleColumnMappingNext = useCallback(() => {
        if (!rawData) return

        const savedMap = useSavedMapping ? mappingPersist.savedMapping : null
        const vms = autoDetectClaimsValueMappings(
            rawData,
            columnMappings,
            undefined,
            savedMap
        )
        setValueMappings(vms)

        if (vms.length > 0) {
            setCurrentStep('valueMapping')
        } else {
            runTransformAndPreview()
        }
    }, [
        rawData,
        columnMappings,
        useSavedMapping,
        mappingPersist.savedMapping,
        runTransformAndPreview,
    ])

    // ========================================================================
    // Step 3: Value Mapping → Step 4 (Preview)
    // ========================================================================

    const updateValueMapping = useCallback(
        (keyword: string, sourceValue: string, targetValue: string) => {
            setValueMappings((prev) =>
                prev.map((vm) => {
                    if (vm.keyword !== keyword) return vm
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

            await saveQuotationAttribute(
                groupId,
                [
                    {
                        attributetype: GHI_ATTRIBUTE_TYPES.CLAIMS_DATA,
                        data: { CLAIMSDATA: transformedData } as Record<
                            string,
                            unknown
                        >,
                    },
                ],
                true
            )

            // Save mapping for reuse
            await mappingPersist
                .saveMapping(
                    `${groupId}${CLAIMS_MAPPING_META_KEY}`,
                    columnMappings,
                    valueMappings
                )
                .catch((err: unknown) => {
                    logger.warn(
                        'ClaimsUpload',
                        'Failed to persist mapping config (non-blocking)',
                        err
                    )
                })

            const summary = computeClaimsUploadSummary(transformedData)
            toast.success(
                `Successfully saved ${transformedData.length} claims records.`
            )
            onSaveComplete?.(transformedData, summary)
        } catch (err) {
            logger.error('ClaimsUpload', 'Failed to save claims data', err)
            toast.error('Failed to save claims data. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }, [
        transformedData,
        validationErrors,
        groupId,
        columnMappings,
        valueMappings,
        mappingPersist,
        onSaveComplete,
    ])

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
                setCurrentStep(
                    valueMappings.length > 0 ? 'valueMapping' : 'columnMapping'
                )
                break
        }
    }, [currentStep, valueMappings.length])

    const columnMappingStats = useMemo(() => {
        const mapped = columnMappings.filter((m) => m.targetKeyword).length
        const total = columnMappings.length
        const mandatoryKws = keywords.filter((k) => k.isMandatory)
        const mappedKeywords = new Set(
            columnMappings.map((m) => m.targetKeyword).filter(Boolean)
        )
        const mandatoryMissing = mandatoryKws.filter(
            (k) => !mappedKeywords.has(k.keyword)
        )
        return { mapped, total, mandatoryMissing }
    }, [columnMappings, keywords])

    const canProceed = useMemo(() => {
        switch (currentStep) {
            case 'upload':
                return rawData !== null
            case 'columnMapping':
                return columnMappingStats.mandatoryMissing.length === 0
            case 'valueMapping':
                return valueMappings.every(
                    (vm) => vm.unmappedValues.length === 0
                )
            case 'preview':
                return (
                    validationErrors.filter((e) => e.severity === 'hard')
                        .length === 0
                )
            default:
                return false
        }
    }, [
        currentStep,
        rawData,
        columnMappingStats,
        valueMappings,
        validationErrors,
    ])

    const steps = useMemo((): Array<{
        key: ClaimsUploadStep
        label: string
    }> => {
        const result: Array<{ key: ClaimsUploadStep; label: string }> = [
            { key: 'upload', label: 'Upload' },
            { key: 'columnMapping', label: 'Map Columns' },
        ]
        if (valueMappings.length > 0) {
            result.push({ key: 'valueMapping', label: 'Map Values' })
        }
        result.push({ key: 'preview', label: 'Preview & Save' })
        return result
    }, [valueMappings.length])

    return {
        currentStep,
        rawData,
        transformedData,
        validationErrors,
        keywords,
        isSaving,
        isParsing,
        useSavedMapping,
        hasSavedMapping: !!mappingPersist.savedMapping,
        isLoadingMapping: mappingPersist.isLoading,
        steps,
        canProceed,
        columnMappings,
        valueMappings,
        columnMappingStats,

        handleFileUpload,
        handleDownloadTemplate,
        handleColumnMappingNext,
        handleValueMappingNext,
        handleSave,
        goBack,
        resetWizard,
        updateColumnMapping,
        updateValueMapping,
        setUseSavedMapping,
    }
}
