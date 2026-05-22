/**
 * GHISummaryBanner - Quote summary statistics banner for GHI ReviewStep
 * Displays coverage count, total lives, SI levels, age bands, and business type.
 * Used as renderSummary prop in BaseReviewStep.
 */
import { Users, Shield, Settings, FileText, BarChart3 } from 'lucide-react'
import React, { useMemo } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import type { IGHIFormData } from '../../types/ghi.types'

interface GHISummaryBannerProps {
    formData: IGHIFormData
    totalCoverages: number
    enabledCoverages: number
}

export const GHISummaryBanner: React.FC<GHISummaryBannerProps> = ({
    formData,
    totalCoverages,
    enabledCoverages,
}) => {
    const { t } = useTranslation()

    const demographySummary = useMemo(() => {
        const demography = formData.demography || []
        const totalLives = demography.reduce(
            (sum, r) => sum + r.countOfMembers,
            0
        )
        const uniqueSI = new Set(demography.map((r) => r.sumInsured))
        const ageBands = new Set(
            demography.map((r) => `${r.fromAge}-${r.toAge}`)
        )
        return { totalLives, siLevels: uniqueSI.size, ageBands: ageBands.size }
    }, [formData.demography])

    const businessType = (formData as unknown as Record<string, string>)
        .TYPEOFBUSINESS
    const businessTypeLabel = useMemo(() => {
        if (!businessType) return '-'
        const labels: Record<string, string> = {
            NEWBUSINESS: t('ghi.review.bizNew', 'New Business'),
            ROLLOVER: t('ghi.review.bizRollover', 'Rollover'),
            RENEWAL: t('ghi.review.bizRenewal', 'Renewal'),
        }
        return labels[businessType] || businessType
    }, [businessType, t])

    const stats = [
        {
            label: t('ghi.review.coverages', 'Coverages'),
            value: `${enabledCoverages} / ${totalCoverages}`,
            icon: Settings,
        },
        {
            label: t('ghi.review.totalLives', 'Total Lives'),
            value: String(demographySummary.totalLives),
            icon: Users,
        },
        {
            label: t('ghi.review.siLevels', 'SI Levels'),
            value: String(demographySummary.siLevels),
            icon: BarChart3,
        },
        {
            label: t('ghi.review.ageBands', 'Age Bands'),
            value: String(demographySummary.ageBands),
            icon: BarChart3,
        },
        {
            label: t('ghi.review.businessType', 'Business Type'),
            value: businessTypeLabel,
            icon: FileText,
        },
    ]

    return (
        <div className="bg-linear-to-r from-primary-50 to-primary-100 dark:from-slate-800 dark:to-slate-750 rounded-xl border border-primary-200 dark:border-slate-600 p-4">
            <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <h3 className="text-sm font-semibold text-primary-800 dark:text-primary-300">
                    {t('ghi.review.quoteSummary', 'Quote Summary')}
                </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {stats.map((stat) => (
                    <div key={stat.label} className="flex items-start gap-2">
                        <div className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                            <stat.icon className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                        </div>
                        <div className="min-w-0">
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-tight">
                                {stat.label}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                {stat.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

GHISummaryBanner.displayName = 'GHISummaryBanner'
