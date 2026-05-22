/**
 * useMemberUpload Hook — Orchestrator
 *
 * Coordinates the 4-step smart member upload flow:
 * 1. Upload -> parse raw Excel
 * 2. Column mapping -> fuzzy match + manual adjust
 * 3. Value mapping -> for List-type fields
 * 4. Preview -> transform, validate, save
 *
 * Uses ProductConfig from context (already loaded in wizard journey).
 * GTL-specific: employee-only (no family hierarchy), SA calculation,
 * occupation class, nomination management.
 */
import { useState, useCallback, useMemo, useEffect, useRef } from 'react'

import { useProductConfig } from '@/context/ProductConfigContext'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { GTL_ATTRIBUTE_TYPES, GTL_PRODUCT } from '../../constants/gtl'
import { toMemberDataKeywords } from '../../constants/gtlMembers'
import {
    saveQuotationAttribute,
    getQuotationGroup,
} from '../../services/gtlQuotationService'
import {
    getMemberDataKeywords,
    parseMemberExcelRaw,
    generateDemographyFromMembers,
    generateDynamicMemberTemplate,
} from '../../services/gtlSmartMemberService'
import type { IGTLDemographyRow } from '../../types/gtl.types'

import { useColumnMapping } from './useColumnMapping'
import { useMemberMappingPersist } from './useMemberMappingPersist'
import { useMemberTransform } from './useMemberTransform'
import { useValueMapping } from './useValueMapping'

import type {
    MemberUploadStep,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
    IMemberDataKeyword,
} from '@/shared/types/ghiMemberUpload.types'

interface IUseMemberUploadOptions {
    groupId: string
    quotationId?: string
    onSaveComplete?: (
        members: TransformedMemberRecord[],
        demography?: IGTLDemographyRow[]
    ) => void
}

export function useMemberUpload({
    groupId,
    quotationId,
    onSaveComplete,
}: IUseMemberUploadOptions) {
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
        IGTLDemographyRow[]
    >([])
    const [useSavedMapping, setUseSavedMapping] = useState(false)
    const [saConfig, setSaConfig] = useState<{
        saType?: string
        saMultiplier?: number
    }>({})

    // Sub-hooks
    const { config, loadConfig } = useProductConfig()

    // Auto-load GTL product config on standalone page where config isn't pre-loaded
    useEffect(() => {
        loadConfig(
            GTL_PRODUCT.PRODUCT_ID,
            GTL_PRODUCT.LOB,
            GTL_PRODUCT.SUBLOB,
            undefined,
            GTL_PRODUCT.TRANSACTION_CODE,
            GTL_PRODUCT.CALC_STEP
        )
    }, [loadConfig])

    const columnMapping = useColumnMapping()
    const valueMapping = useValueMapping()
    const memberTransform = useMemberTransform()
    const mappingPersist = useMemberMappingPersist()

    // Refs for stable callbacks
    const columnMappingRef = useRef(columnMapping)
    columnMappingRef.current = columnMapping
    const valueMappingRef = useRef(valueMapping)
    valueMappingRef.current = valueMapping

    // Extract MEMBERDATA keywords from already-loaded ProductConfig (fallback to hardcoded)
    const keywords: IMemberDataKeyword[] = useMemo(() => {
        if (!config) return toMemberDataKeywords()
        return getMemberDataKeywords(config)
    }, [config])

    // Load saved mapping and SA config on mount
    useEffect(() => {
        if (groupId) {
            mappingPersist.loadMapping(groupId)
            // Load SA config from quotation group metadata
            getQuotationGroup(groupId)
                .then((group) => {
                    if (group?.metadata) {
                        try {
                            const metadata =
                                typeof group.metadata === 'string'
                                    ? JSON.parse(group.metadata as string)
                                    : group.metadata
                            if (metadata?.saType) {
                                setSaConfig({
                                    saType: metadata.saType,
                                    saMultiplier: metadata.saMultiplier,
                                })
                            }
                        } catch {
                            // Ignore parse errors
                        }
                    }
                })
                .catch(() => {
                    // Non-blocking
                })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [groupId])

    // ========================================================================
    // Shared: Transform + Preview
    // ========================================================================

    const runTransformAndPreview = useCallback(() => {
        if (!rawData) return

        const result = memberTransform.transform(
            rawData,
            columnMappingRef.current.mappings,
            valueMappingRef.current.valueMappings,
            keywords,
            saConfig
        )

        const allErrors: ITransformValidationError[] = [...result.errors]

        // Validate
        const validationErrors = memberTransform.validate(result.data, keywords)
        allErrors.push(...validationErrors)

        setTransformedData(result.data)
        setValidationErrors(allErrors)

        if (generateDemography && result.data.length > 0) {
            const demography = generateDemographyFromMembers(result.data)
            setGeneratedDemography(demography)
        }

        setCurrentStep('preview')
    }, [rawData, keywords, memberTransform, generateDemography, saConfig])

    // ========================================================================
    // Inline field correction (Step 4: Preview error fixing)
    // ========================================================================

    const updateMemberField = useCallback(
        (rowIndex: number, keyword: string, newValue: string | number) => {
            const updated = [...transformedData]
            updated[rowIndex] = { ...updated[rowIndex], [keyword]: newValue }

            const revalidated = memberTransform.validate(updated, keywords)

            // Preserve transform-time warnings for fields not being edited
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
                logger.error(
                    'GTLMemberUpload',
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
        [keywords, useSavedMapping, mappingPersist.savedMapping, columnMapping]
    )

    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await generateDynamicMemberTemplate(keywords)
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'GTL_MemberData_Template.xlsx'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
        } catch (err) {
            logger.error('GTLMemberUpload', 'Failed to generate template', err)
            toast.error('Failed to generate template.')
        }
    }, [keywords])

    // ========================================================================
    // Step 2: Column Mapping -> Step 3
    // ========================================================================

    const handleColumnMappingNext = useCallback(() => {
        if (!rawData) return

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
    // Step 3: Value Mapping -> Step 4 (Preview)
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

            const memberDataPayload = JSON.stringify({
                MEMBERDATA: transformedData,
            })

            await saveQuotationAttribute(
                groupId,
                [
                    {
                        attributetype: GTL_ATTRIBUTE_TYPES.MEMBER_DATA,
                        quotationdata: memberDataPayload,
                    },
                ],
                'Y'
            )

            // Save mapping for reuse (non-blocking)
            mappingPersist
                .saveMapping(
                    groupId,
                    columnMapping.mappings,
                    valueMapping.valueMappings
                )
                .catch((saveErr: unknown) => {
                    logger.warn(
                        'GTLMemberUpload',
                        'Failed to persist mapping config (non-blocking)',
                        saveErr
                    )
                })

            toast.success(
                `Successfully saved ${transformedData.length} member records.`
            )

            onSaveComplete?.(
                transformedData,
                generateDemography ? generatedDemography : undefined
            )
        } catch (err) {
            logger.error('GTLMemberUpload', 'Failed to save member data', err)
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
