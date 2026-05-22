/**
 * useSmartClaimsUpload - Orchestration hook for 4-step smart claims upload
 *
 * Mirrors useMemberUpload pattern for claims data:
 * 1. Upload -> parse raw Excel
 * 2. Column mapping -> fuzzy match + manual adjust
 * 3. Value mapping -> for List-type fields
 * 4. Preview -> transform, validate, save
 */
import { useState, useCallback, useMemo, useRef } from 'react'

import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import {
    getClaimsDataKeywords,
    parseClaimsExcelRaw,
    generateClaimsTemplate,
    fuzzyMatchClaimsColumns,
    autoDetectClaimsValueMappings,
    transformClaimsData,
    validateTransformedClaims,
    computeClaimsUploadSummary,
} from '../../../services/gtlSmartClaimsService'
import type { IGTLClaimsExperienceData } from '../../../types/gtl.types'

import type { IClaimsDataKeyword } from '@/shared/types/ghiClaimsUpload.types'
import type {
    MemberUploadStep,
    IRawExcelData,
    TransformedMemberRecord,
    ITransformValidationError,
    IColumnMapping,
    IValueMapping,
} from '@/shared/types/ghiMemberUpload.types'

interface IClaimsUploadSummary {
    totalClaims: number
    totalClaimAmount: number
    yearRange: string
    avgClaimSize: number
}

interface IUseSmartClaimsUploadOptions {
    onSaveComplete?: (data: IGTLClaimsExperienceData) => void
}

export function useSmartClaimsUpload({
    onSaveComplete,
}: IUseSmartClaimsUploadOptions) {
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
    const [uploadSummary, setUploadSummary] =
        useState<IClaimsUploadSummary | null>(null)

    const columnMappingsRef = useRef(columnMappings)
    columnMappingsRef.current = columnMappings
    const valueMappingsRef = useRef(valueMappings)
    valueMappingsRef.current = valueMappings

    const keywords = useMemo(() => getClaimsDataKeywords(), [])

    // ========================================================================
    // Column mapping stats
    // ========================================================================

    const columnMappingStats = useMemo(() => {
        const mapped = columnMappings.filter((m) => m.targetKeyword)
        const autoDetected = mapped.filter((m) => m.isAutoDetected)
        const mappedKeywords = new Set(mapped.map((m) => m.targetKeyword))
        const mandatoryMissing = keywords
            .filter(
                (k: IClaimsDataKeyword) =>
                    k.isMandatory && !mappedKeywords.has(k.keyword)
            )
            .map((k: IClaimsDataKeyword) => k.caption)

        return {
            total: columnMappings.length,
            mapped: mapped.length,
            autoDetected: autoDetected.length,
            mandatoryMissing,
            // Extra fields for internal use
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

        const result = transformClaimsData(
            rawData,
            columnMappingsRef.current,
            valueMappingsRef.current,
            keywords
        )

        const allErrors: ITransformValidationError[] = [...result.errors]
        const valErrors = validateTransformedClaims(result.data, keywords)
        allErrors.push(...valErrors)

        setTransformedData(result.data)
        setValidationErrors(allErrors)

        if (result.data.length > 0) {
            const summary = computeClaimsUploadSummary(result.data)
            setUploadSummary({
                totalClaims: summary.totalClaims,
                totalClaimAmount: summary.totalClaimedAmount,
                yearRange: '',
                avgClaimSize:
                    summary.totalClaims > 0
                        ? summary.totalClaimedAmount / summary.totalClaims
                        : 0,
            })
        }

        setCurrentStep('preview')
    }, [rawData, keywords])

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

                const mappings = fuzzyMatchClaimsColumns(data.headers, keywords)
                setColumnMappings(mappings)
                setCurrentStep('columnMapping')
            } catch (err) {
                logger.error(
                    'useSmartClaimsUpload',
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

    const handleDownloadTemplate = useCallback(async () => {
        try {
            const blob = await generateClaimsTemplate()
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = 'GTL_Claims_Template.xlsx'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
        } catch (err) {
            logger.error(
                'useSmartClaimsUpload',
                'Failed to generate template',
                err
            )
            toast.error('Failed to generate template.')
        }
    }, [])

    // ========================================================================
    // Step 2: Column Mapping -> Step 3
    // ========================================================================

    const handleColumnMappingNext = useCallback(() => {
        if (!rawData) return

        const vms = autoDetectClaimsValueMappings(
            rawData,
            columnMappings,
            keywords
        )
        setValueMappings(vms)

        if (vms.length > 0) {
            setCurrentStep('valueMapping')
        } else {
            runTransformAndPreview()
        }
    }, [rawData, columnMappings, keywords, runTransformAndPreview])

    // ========================================================================
    // Step 3: Value Mapping -> Step 4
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

            // Build IGTLClaimsExperienceData from transformed records
            const summaryByYear: Record<
                string,
                {
                    year: number
                    totalLives: number
                    totalSA: number
                    totalPremium: number
                    claimCount: number
                    claimAmount: number
                }
            > = {}

            for (const record of transformedData) {
                const year = Number(
                    record['CLAIM_YEAR'] ||
                        record['YEAR'] ||
                        new Date().getFullYear()
                )
                if (!summaryByYear[year]) {
                    summaryByYear[year] = {
                        year,
                        totalLives: 0,
                        totalSA: 0,
                        totalPremium: 0,
                        claimCount: 0,
                        claimAmount: 0,
                    }
                }
                summaryByYear[year].claimCount += 1
                summaryByYear[year].claimAmount += Number(
                    record['CLAIM_AMOUNT'] || record['CLAIMAMOUNT'] || 0
                )
                summaryByYear[year].totalSA += Number(
                    record['SUM_ASSURED'] || record['SUMASSURED'] || 0
                )
            }

            const experienceData: IGTLClaimsExperienceData = {
                summaryByYear: Object.values(summaryByYear).map((y) => ({
                    year: y.year,
                    totalLives: y.totalLives || transformedData.length,
                    totalSA: y.totalSA,
                    totalPremium: y.totalPremium,
                    claimCount: y.claimCount,
                    claimAmount: y.claimAmount,
                    icr:
                        y.totalPremium > 0 ? y.claimAmount / y.totalPremium : 0,
                })),
                details: transformedData.map((record, idx) => ({
                    claimId: String(
                        record['CLAIM_ID'] ||
                            record['CLAIMID'] ||
                            `CLM-${idx + 1}`
                    ),
                    employeeId: String(
                        record['EMPLOYEE_ID'] || record['EMPLOYEEID'] || ''
                    ),
                    insuredName: String(
                        record['INSURED_NAME'] || record['INSUREDNAME'] || ''
                    ),
                    age: Number(record['AGE'] || 0),
                    gender: String(record['GENDER'] || ''),
                    causeOfDeath: String(
                        record['CAUSE_OF_DEATH'] ||
                            record['CAUSEOFDEATH'] ||
                            record['CAUSE'] ||
                            ''
                    ),
                    dateOfDeath: String(
                        record['DATE_OF_DEATH'] || record['DATEOFDEATH'] || ''
                    ),
                    claimAmount: Number(
                        record['CLAIM_AMOUNT'] || record['CLAIMAMOUNT'] || 0
                    ),
                    sumAssured: Number(
                        record['SUM_ASSURED'] || record['SUMASSURED'] || 0
                    ),
                    status: String(
                        record['STATUS'] || record['CLAIM_STATUS'] || 'Settled'
                    ),
                    occupationClass: String(
                        record['OCCUPATION_CLASS'] ||
                            record['OCCUPATIONCLASS'] ||
                            ''
                    ),
                })),
                uploadedAt: new Date().toISOString(),
            }

            toast.success(
                `Successfully processed ${transformedData.length} claims records.`
            )
            onSaveComplete?.(experienceData)
        } catch (err) {
            logger.error(
                'useSmartClaimsUpload',
                'Failed to save claims data',
                err
            )
            toast.error('Failed to save claims data. Please try again.')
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
        setUploadSummary(null)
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

    return {
        currentStep,
        rawData,
        transformedData,
        validationErrors,
        keywords,
        isSaving,
        isParsing,
        steps,
        canProceed,
        uploadSummary,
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
    }
}
