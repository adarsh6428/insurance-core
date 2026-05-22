/**
 * useClaimsExperience - Hook for claims experience data management
 *
 * Handles download template, upload, parse, Buhlmann computation,
 * analytics derivation, and EMR application.
 */
import { useState, useCallback, useMemo } from 'react'

import { useTranslation } from '@/i18n'
import { logger } from '@/utils/logger'
import { toast } from '@/utils/toast'

import { getGTLDemoMode } from '../../store/gtlDemoStore'
import type {
    IGTLClaimsExperienceData,
    IGTLClaimsExperienceAnalytics,
    IGTLBuhlmannResult,
} from '../../types/gtl.types'

interface IUseClaimsExperienceReturn {
    experienceData: IGTLClaimsExperienceData | null
    buhlmannResult: IGTLBuhlmannResult | null
    analytics: IGTLClaimsExperienceAnalytics | null
    isUploading: boolean
    errors: string[]
    warnings: string[]
    handleDownloadTemplate: (years: number) => void
    handleUpload: (file: File) => void
    handleApplyEMR: () => number | null
    handleClear: () => void
}

export function useClaimsExperience(
    tabularRate?: number
): IUseClaimsExperienceReturn {
    const { t } = useTranslation()
    const [experienceData, setExperienceData] =
        useState<IGTLClaimsExperienceData | null>(null)
    const [buhlmannResult, setBuhlmannResult] =
        useState<IGTLBuhlmannResult | null>(null)
    const [analytics, setAnalytics] =
        useState<IGTLClaimsExperienceAnalytics | null>(null)
    const [isUploading, setIsUploading] = useState(false)
    const [errors, setErrors] = useState<string[]>([])
    const [warnings, setWarnings] = useState<string[]>([])

    const handleDownloadTemplate = useCallback(
        async (years: number) => {
            try {
                const { generateClaimsExperienceTemplate } =
                    await import('../../services/gtlClaimsExperienceService')
                const blob = await generateClaimsExperienceTemplate(years)
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `GTL_Claims_Experience_Template_${years}yr.xlsx`
                link.click()
                URL.revokeObjectURL(url)
                toast.success(
                    t(
                        'gtl.wizard.plans.templateDownloaded',
                        'Template downloaded'
                    )
                )
            } catch (err) {
                logger.error(
                    'useClaimsExperience',
                    'Failed to generate template',
                    err
                )
                toast.error(
                    t(
                        'gtl.wizard.plans.templateFailed',
                        'Failed to generate template'
                    )
                )
            }
        },
        [t]
    )

    const handleUpload = useCallback(
        async (file: File) => {
            setIsUploading(true)
            setErrors([])
            setWarnings([])

            try {
                // If demo mode, load demo data instead
                if (getGTLDemoMode()) {
                    const { buildDemoClaimsExperience } =
                        await import('../../services/demoData/claimsExperienceDemoData')
                    const demoData = buildDemoClaimsExperience()
                    setExperienceData(demoData)

                    // Compute analytics
                    const {
                        computeExperienceAnalytics,
                        calculateBuhlmannCredibility,
                    } =
                        await import('../../services/gtlClaimsExperienceService')
                    const analyticsResult = computeExperienceAnalytics(demoData)
                    setAnalytics(analyticsResult)

                    // Compute Buhlmann
                    const totalLives = demoData.summaryByYear.reduce(
                        (s, y) => s + y.totalLives,
                        0
                    )
                    const totalSA = demoData.summaryByYear.reduce(
                        (s, y) => s + y.totalSA,
                        0
                    )
                    const buhlmann = calculateBuhlmannCredibility(
                        demoData,
                        tabularRate || 1.8,
                        totalLives,
                        totalSA
                    )
                    setBuhlmannResult(buhlmann)

                    toast.success(
                        t(
                            'gtl.wizard.plans.demoDataLoaded',
                            'Demo claims data loaded'
                        )
                    )
                    setIsUploading(false)
                    return
                }

                // Real upload
                const {
                    parseClaimsExperienceExcel,
                    computeExperienceAnalytics,
                    calculateBuhlmannCredibility,
                } = await import('../../services/gtlClaimsExperienceService')

                const result = await parseClaimsExperienceExcel(file)

                if (result.errors.length > 0) {
                    setErrors(result.errors)
                }
                if (result.warnings.length > 0) {
                    setWarnings(result.warnings)
                }

                if (result.summary.length > 0) {
                    const data: IGTLClaimsExperienceData = {
                        summaryByYear: result.summary,
                        details: result.details,
                        uploadedAt: new Date().toISOString(),
                    }
                    setExperienceData(data)

                    const analyticsResult = computeExperienceAnalytics(data)
                    setAnalytics(analyticsResult)

                    const totalLives = data.summaryByYear.reduce(
                        (s, y) => s + y.totalLives,
                        0
                    )
                    const totalSA = data.summaryByYear.reduce(
                        (s, y) => s + y.totalSA,
                        0
                    )
                    const buhlmann = calculateBuhlmannCredibility(
                        data,
                        tabularRate || 1.8,
                        totalLives,
                        totalSA
                    )
                    setBuhlmannResult(buhlmann)

                    toast.success(
                        t(
                            'gtl.wizard.plans.claimsUploaded',
                            'Claims data uploaded: {{years}} years, {{claims}} claims',
                            {
                                years: data.summaryByYear.length,
                                claims: data.details.length,
                            }
                        )
                    )
                }
            } catch (err) {
                logger.error(
                    'useClaimsExperience',
                    'Failed to parse claims data',
                    err
                )
                setErrors([
                    t(
                        'gtl.wizard.plans.parseFailed',
                        'Failed to parse claims file'
                    ),
                ])
                toast.error(
                    t(
                        'gtl.wizard.plans.uploadFailed',
                        'Failed to upload claims data'
                    )
                )
            } finally {
                setIsUploading(false)
            }
        },
        [tabularRate, t]
    )

    const handleApplyEMR = useCallback((): number | null => {
        if (!buhlmannResult) return null
        toast.success(
            t('gtl.wizard.plans.emrApplied', 'EMR {{emr}} applied to pricing', {
                emr: buhlmannResult.emr.toFixed(3),
            })
        )
        return buhlmannResult.emr
    }, [buhlmannResult, t])

    const handleClear = useCallback(() => {
        setExperienceData(null)
        setBuhlmannResult(null)
        setAnalytics(null)
        setErrors([])
        setWarnings([])
        toast.success(
            t('gtl.wizard.plans.claimsCleared', 'Claims data cleared')
        )
    }, [t])

    return {
        experienceData,
        buhlmannResult,
        analytics,
        isUploading,
        errors,
        warnings,
        handleDownloadTemplate,
        handleUpload,
        handleApplyEMR,
        handleClear,
    }
}
