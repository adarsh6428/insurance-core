/**
 * useMemberUpload Hook — Orchestrator
 *
 * Coordinates the 4-step smart member upload flow:
 * 1. Upload → parse raw Excel
 * 2. Column mapping → fuzzy match + manual adjust
 * 3. Value mapping → for List-type fields
 * 4. Preview → transform, validate, save
 *
 * Uses ProductConfig from context (already loaded in wizard journey).
 */
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useProductConfig } from '@/context/ProductConfigContext'
import {
    getMemberDataKeywords,
    parseMemberExcelRaw,
    generateDemographyFromMembers,
    generateDynamicMemberTemplate,
    autoNumberRelationships,
} from '../../services/ghiSmartMemberService'
import { saveQuotationAttribute } from '../../services/ghiQuotationService'
import { GHI_ATTRIBUTE_TYPES, GHI_PRODUCT } from '../../constants/ghi'
import { getGHIProductParams } from '../../services/ghiServiceUtils'
import { toast } from '@/utils/toast'
import { logger } from '@/utils/logger'
import { useColumnMapping } from './useColumnMapping'
import { useValueMapping } from './useValueMapping'
import { useMemberTransform } from './useMemberTransform'
import { useMemberMappingPersist } from './useMemberMappingPersist'
import type {
    MemberUploadStep,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
    IMemberDataKeyword,
} from '../../types/ghiMemberUpload.types'
import type { IDemographyRow } from '../../types/ghi.types'

interface UseMemberUploadOptions {
    groupId: string
    quotationId?: string
    onSaveComplete?: (
        members: TransformedMemberRecord[],
        demography?: IDemographyRow[]
    ) => void
}

export function useMemberUpload({
    groupId,
    quotationId,
    onSaveComplete,
}: UseMemberUploadOptions) {
    // Step state
    const [currentStep, setCurrentStep] = useState<MemberUploadStep>('upload')
    const [rawData, setRawData] = useState<IRawExcelData | null>(null)
    const [transformedData, setTransformedData] = useState<
        TransformedMemberRecord[]
    >([])
    const [validationErrors, setValidationErrors] = useState<
        ITransformValidationError[]
    >([])
    const [isSaving, setIsSaving] = useState(false)
    const [isParsing, setIsParsing] = useState(false)
    const [generateDemography, setGenerateDemography] = useState(true)
    const [generatedDemography, setGeneratedDemography] = useState<
        IDemographyRow[]
    >([])
    const [useSavedMapping, setUseSavedMapping] = useState(false)

    // Sub-hooks
    const { config, loadConfig } = useProductConfig()

    // Auto-load GHI product config when not already loaded.
    // In wizard context (drawer), config is pre-loaded by BaseQuoteWizard's ProductConfigProvider.
    // On standalone page (/product/ghi/member-upload/:id), config must be loaded here.
    useEffect(() => {
        if (config) return // Config already loaded by parent context
        const productId = getGHIProductParams().productid
        if (!productId) return // No productId in sessionStorage yet — wait
        loadConfig(
            productId,
            GHI_PRODUCT.LOB,
            GHI_PRODUCT.SUBLOB,
            undefined,
            GHI_PRODUCT.TRANSACTION_CODE,
            GHI_PRODUCT.CALC_STEP
        )
    }, [config, loadConfig])

    const columnMapping = useColumnMapping()
    const valueMapping = useValueMapping()
    const memberTransform = useMemberTransform()
    const mappingPersist = useMemberMappingPersist()

    // Refs for stable callbacks
    const columnMappingRef = useRef(columnMapping)
    columnMappingRef.current = columnMapping
    const valueMappingRef = useRef(valueMapping)
    valueMappingRef.current = valueMapping

    // Extract MEMBERDATA keywords from already-loaded ProductConfig
    const keywords: IMemberDataKeyword[] = useMemo(() => {
        if (!config) return []
        return getMemberDataKeywords(config)
    }, [config])

    // Load saved mapping on mount
    useEffect(() => {
        if (groupId) {
            mappingPersist.loadMapping(groupId)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId])

    // ========================================================================
    // Shared: Transform + Preview (used by both column mapping next and value mapping next)
    // ========================================================================

    const runTransformAndPreview = useCallback(() => {
        if (!rawData) return

        const result = memberTransform.transform(
            rawData,
            columnMappingRef.current.mappings,
            valueMappingRef.current.valueMappings,
            keywords
        )

        // Auto-number relationship values per employee group
        const relationshipKw = keywords.find((kw) => kw.groupedOptions)
        let numberedData = result.data
        const allErrors: ITransformValidationError[] = [...result.errors]

        if (relationshipKw) {
            const numbered = autoNumberRelationships(
                result.data,
                relationshipKw.keyword,
                relationshipKw.options // original numbered options for valid value lookup
            )
            numberedData = numbered.data
            // Auto-numbering errors first (EMPLOYEEID missing / overflow)
            if (numbered.errors.length > 0) {
                allErrors.unshift(...numbered.errors)
            }
        }

        // Validate — but skip rows/keywords already reported by auto-numbering
        const autoErrorRows = new Set(
            allErrors.map((e) => `${e.rowIndex}:${e.keyword}`)
        )
        const validationErrors = memberTransform
            .validate(numberedData, keywords)
            .filter((e) => !autoErrorRows.has(`${e.rowIndex}:${e.keyword}`))
        allErrors.push(...validationErrors)

        setTransformedData(numberedData)
        setValidationErrors(allErrors)

        if (generateDemography && numberedData.length > 0) {
            const demography = generateDemographyFromMembers(numberedData)
            setGeneratedDemography(demography)
        }

        setCurrentStep('preview')
    }, [rawData, keywords, memberTransform, generateDemography])

    // ========================================================================
    // Inline field correction (Step 4: Preview error fixing)
    // ========================================================================

    /** Update a single field in a transformed record and re-validate */
    const updateMemberField = useCallback(
        (rowIndex: number, keyword: string, newValue: string | number) => {
            // Build updated array from latest state
            const updated = [...transformedData]
            updated[rowIndex] = { ...updated[rowIndex], [keyword]: newValue }

            // Re-validate hard constraints with updated data
            const revalidated = memberTransform.validate(updated, keywords)

            // Preserve transform-time warnings (severity: 'warning') — they
            // originate from the parsing step and aren't re-derivable here.
            // Only exclude warnings for the specific field being edited.
            const preservedWarnings = validationErrors.filter(
                (e) =>
                    e.severity === 'warning' &&
                    !(e.rowIndex === rowIndex && e.keyword === keyword)
            )

            setTransformedData(updated)
            setValidationErrors([...preservedWarnings, ...revalidated])
        },
        [transformedData, validationErrors, keywords, memberTransform]
    )

    // ========================================================================
    // Step 1: Upload
    // ========================================================================

    /** Parse uploaded Excel file */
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

                // Auto-detect column mappings
                const savedMap = useSavedMapping
                    ? mappingPersist.savedMapping
                    : null
                columnMapping.autoDetect(data.headers, keywords, savedMap)

                setCurrentStep('columnMapping')
            } catch (err) {
                logger.error('MemberUpload', 'Failed to parse Excel file', err)
                toast.error(
                    'Failed to parse Excel file. Please check the file format.'
                )
            } finally {
                setIsParsing(false)
            }
        },
        [keywords, useSavedMapping, mappingPersist.savedMapping, columnMapping]
    )

    /** Download dynamic template */
    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await generateDynamicMemberTemplate(keywords)
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'MemberData_Template.xlsx'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
        } catch (err) {
            logger.error('MemberUpload', 'Failed to generate template', err)
            toast.error('Failed to generate template.')
        }
    }, [keywords])

    // ========================================================================
    // Step 2: Column Mapping → Step 3
    // ========================================================================

    /** Proceed from column mapping to value mapping (or preview) */
    const handleColumnMappingNext = useCallback(() => {
        if (!rawData) return

        // Auto-detect value mappings
        const savedMap = useSavedMapping ? mappingPersist.savedMapping : null
        const vms = valueMapping.autoDetect(
            rawData,
            columnMapping.mappings,
            keywords,
            savedMap
        )

        if (vms.length > 0) {
            setCurrentStep('valueMapping')
        } else {
            // Skip value mapping if no List-type fields are mapped
            runTransformAndPreview()
        }
    }, [
        rawData,
        keywords,
        columnMapping.mappings,
        useSavedMapping,
        mappingPersist.savedMapping,
        valueMapping,
        runTransformAndPreview,
    ])

    // ========================================================================
    // Step 3: Value Mapping → Step 4 (Preview)
    // ========================================================================

    /** Proceed from value mapping to preview */
    const handleValueMappingNext = useCallback(() => {
        runTransformAndPreview()
    }, [runTransformAndPreview])

    // ========================================================================
    // Step 4: Save
    // ========================================================================

    /** Save transformed member data to API */
    const handleSave = useCallback(async () => {
        // Block save if there are hard errors
        const hardErrors = validationErrors.filter((e) => e.severity === 'hard')
        if (hardErrors.length > 0) {
            toast.error(
                `Cannot save: ${hardErrors.length} validation error(s) must be resolved.`
            )
            return
        }

        try {
            setIsSaving(true)

            // Build MEMBERDATA attribute payload
            const memberDataPayload = {
                MEMBERDATA: transformedData,
            }

            // Save at group level (no quotationId) — member data is shared across all plans
            await saveQuotationAttribute(
                groupId,
                [
                    {
                        attributetype: GHI_ATTRIBUTE_TYPES.MEMBER_DATA,
                        data: memberDataPayload as Record<string, unknown>,
                    },
                ],
                true // isreplace
            )

            // Save mapping for reuse
            await mappingPersist
                .saveMapping(
                    groupId,
                    columnMapping.mappings,
                    valueMapping.valueMappings
                )
                .catch((saveErr: unknown) => {
                    logger.warn(
                        'MemberUpload',
                        'Failed to persist mapping config (non-blocking)',
                        saveErr
                    )
                })

            toast.success(
                `Successfully saved ${transformedData.length} member records.`
            )

            // Notify parent
            onSaveComplete?.(
                transformedData,
                generateDemography ? generatedDemography : undefined
            )
        } catch (err) {
            logger.error('MemberUpload', 'Failed to save member data', err)
            toast.error('Failed to save member data. Please try again.')
        } finally {
            setIsSaving(false)
        }
    }, [
        transformedData,
        validationErrors,
        groupId,
        columnMapping.mappings,
        valueMapping.valueMappings,
        mappingPersist,
        generateDemography,
        generatedDemography,
        onSaveComplete,
    ])

    // ========================================================================
    // Navigation
    // ========================================================================

    /** Reset wizard to initial upload step */
    const resetWizard = useCallback(() => {
        setCurrentStep('upload')
        setRawData(null)
        setTransformedData([])
        setValidationErrors([])
        setGeneratedDemography([])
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
                if (valueMapping.hasValueMappings) {
                    setCurrentStep('valueMapping')
                } else {
                    setCurrentStep('columnMapping')
                }
                break
        }
    }, [currentStep, valueMapping.hasValueMappings])

    const canProceed = useMemo(() => {
        switch (currentStep) {
            case 'upload':
                return rawData !== null
            case 'columnMapping': {
                const stats = columnMapping.getMappingStats(keywords)
                return stats.mandatoryMissing.length === 0
            }
            case 'valueMapping':
                return valueMapping.isAllComplete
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
        columnMapping,
        valueMapping,
        validationErrors,
        keywords,
    ])

    // ========================================================================
    // Step info for wizard indicator
    // ========================================================================

    const steps = useMemo((): Array<{
        key: MemberUploadStep
        label: string
    }> => {
        const result: Array<{ key: MemberUploadStep; label: string }> = [
            { key: 'upload', label: 'Upload' },
            { key: 'columnMapping', label: 'Map Columns' },
        ]
        if (valueMapping.hasValueMappings) {
            result.push({ key: 'valueMapping', label: 'Map Values' })
        }
        result.push({ key: 'preview', label: 'Preview & Save' })
        return result
    }, [valueMapping.hasValueMappings])

    return {
        // State
        currentStep,
        rawData,
        transformedData,
        validationErrors,
        keywords,
        isSaving,
        isParsing,
        generateDemography,
        generatedDemography,
        useSavedMapping,
        hasSavedMapping: !!mappingPersist.savedMapping,
        isLoadingMapping: mappingPersist.isLoading,
        steps,
        canProceed,

        // Sub-hook state
        columnMappings: columnMapping.mappings,
        valueMappings: valueMapping.valueMappings,
        columnMappingStats: columnMapping.getMappingStats(keywords),
        valueMappingCompleteness: valueMapping.getCompleteness(keywords),

        // Actions
        handleFileUpload,
        handleDownloadTemplate,
        handleColumnMappingNext,
        handleValueMappingNext,
        handleSave,
        goBack,
        resetWizard,
        updateColumnMapping: columnMapping.updateMapping,
        updateValueMapping: valueMapping.updateValueMapping,
        setGenerateDemography,
        setUseSavedMapping,
        updateMemberField,
    }
}
