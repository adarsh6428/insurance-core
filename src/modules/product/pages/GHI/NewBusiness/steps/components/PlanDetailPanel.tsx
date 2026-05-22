/**
 * PlanDetailPanel - Read-only panel showing Risk Page + Cover Page for a plan
 *
 * Used inside InformationSidebar to display plan-level RISKPAGE and COVERSECTION data
 * without entering the wizard. When planVariant is provided, data is derived from
 * in-memory state instead of API calls.
 */
import clsx from 'clsx'
import {
    Settings,
    Shield,
    Users,
    FileText,
    CheckCircle2,
    XCircle,
} from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import { SectionLoader } from '@/components/ui'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { useGHIQuotationAttribute } from '../../../hooks/queries/useGHIQueries'
import type { IGHIPlanVariant } from '../../../types/ghi.types'

import {
    buildCoverageListFromVariant,
    buildCoverageListFromAPI,
} from '../../utils/coverageDetail'
import type {
    ICoverageItem,
    CoverageMapEntry,
} from '../../utils/coverageDetail'

import { KeyValueGrid, LimitDisplay } from './CoverageDetailDisplay'

interface PlanDetailPanelProps {
    groupId: string
    quotationId: string
    planName: string
    onClose: () => void
    planVariant?: IGHIPlanVariant
    coverageMap?: CoverageMapEntry[]
}

type DetailTab = 'riskPage' | 'coverages'

/** Keys to exclude from the risk-page key-value grid */
const RISK_PAGE_EXCLUDE_KEYS = new Set(['DEMOGRAPHYDETAILS'])

/** Risk page section grouping config */
const RISK_PAGE_SECTIONS: Array<{
    key: string
    label: string
    icon: React.FC<{ className?: string }>
}> = [
    { key: 'POLICYCONFIG', label: 'Policy Configuration', icon: Settings },
    { key: 'FAMILYCONFIG', label: 'Family Structure', icon: Users },
    { key: 'SICONFIG', label: 'Sum Insured', icon: Shield },
]

/** Render demography table if present */
const DemographyDisplay: React.FC<{ rows: Array<Record<string, unknown>> }> = ({
    rows,
}) => {
    const { t } = useTranslation()

    if (rows.length === 0) return null

    return (
        <div className="mt-4">
            <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                {t('ghi.plans.demography', 'Demography')}
            </h4>
            <div className="rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                {t('ghi.demography.fromAge', 'From Age')}
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                {t('ghi.demography.toAge', 'To Age')}
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                {t('ghi.demography.sumInsured', 'Sum Insured')}
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                                {t('ghi.demography.members', 'Members')}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, idx) => (
                            <tr
                                key={`${row.FROMAGEDEMOGRAPHY}-${row.TOAGEDEMOGRAPHY}-${idx}`}
                                className="border-b border-gray-100 dark:border-slate-800 last:border-0"
                            >
                                <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                    {String(row.FROMAGEDEMOGRAPHY ?? '-')}
                                </td>
                                <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                    {String(row.TOAGEDEMOGRAPHY ?? '-')}
                                </td>
                                <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                    {row.SIDEMOGRAPHY
                                        ? formatCurrency(
                                              Number(row.SIDEMOGRAPHY)
                                          )
                                        : '-'}
                                </td>
                                <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                    {String(row.COUNTOFMEMBERS ?? '-')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export const PlanDetailPanel: React.FC<PlanDetailPanelProps> = ({
    groupId,
    quotationId,
    planName: _planName,
    onClose: _onClose,
    planVariant,
    coverageMap,
}) => {
    const { t } = useTranslation()
    const { getKeywordOptions, getKeywordByCode, getSectionFields } =
        useProductConfig()
    const [activeTab, setActiveTab] = useState<DetailTab>('riskPage')

    const resolveDisplayValue = useCallback(
        (key: string, value: unknown): string | null => {
            if (value === null || value === undefined || value === '')
                return null
            const options = getKeywordOptions(key)
            if (options.length === 0) return null

            const strValue = String(value)

            if (strValue.includes(',')) {
                const parts = strValue.split(',')
                const resolved = parts.map((part) => {
                    const opt = options.find(
                        (o) => o.keywordvalue === part.trim()
                    )
                    return opt?.keyworddisplay || part.trim()
                })
                return resolved.join(', ')
            }

            const opt = options.find((o) => o.keywordvalue === strValue)
            return opt?.keyworddisplay || null
        },
        [getKeywordOptions]
    )

    const resolveLabel = useCallback(
        (key: string): string | null => {
            return getKeywordByCode(key)?.keywordcaption || null
        },
        [getKeywordByCode]
    )

    // Skip API fetches when planVariant is provided (empty string disables the query)
    const { data: riskPageData, isLoading: isRiskLoading } =
        useGHIQuotationAttribute(
            planVariant ? '' : groupId,
            ['RISKPAGE'],
            quotationId
        )

    const { data: coverData, isLoading: isCoverLoading } =
        useGHIQuotationAttribute(
            planVariant ? '' : groupId,
            ['COVERSECTION'],
            quotationId
        )

    // Parse risk page data - from planVariant or API
    const riskPage = useMemo(() => {
        if (planVariant) {
            const hasRiskData =
                Object.keys(planVariant.riskPageValues).length > 0
            const hasDemography = (planVariant.planDemography?.length ?? 0) > 0
            if (!hasRiskData && !hasDemography) return null
            const data: Record<string, unknown> = {
                ...planVariant.riskPageValues,
            }
            if (planVariant.planDemography?.length) {
                data.DEMOGRAPHYDETAILS = planVariant.planDemography.map(
                    (row) => ({
                        FROMAGEDEMOGRAPHY: row.fromAge,
                        TOAGEDEMOGRAPHY: row.toAge,
                        SIDEMOGRAPHY: row.sumInsured,
                        COUNTOFMEMBERS: row.countOfMembers,
                    })
                )
            }
            return data
        }
        if (!riskPageData) return null
        const item = riskPageData.find((a) => a.attributetype === 'RISKPAGE')
        return (item?.data as Record<string, unknown>) || null
    }, [planVariant, riskPageData])

    // Extract demography rows from risk page
    const demographyRows = useMemo<Array<Record<string, unknown>>>(() => {
        if (!riskPage) return []
        const demo = riskPage.DEMOGRAPHYDETAILS
        if (Array.isArray(demo)) return demo as Array<Record<string, unknown>>
        return []
    }, [riskPage])

    // Group risk page fields by section
    const groupedRiskData = useMemo(() => {
        if (!riskPage) return []

        const keywordToSection = new Map<string, string>()
        for (const section of RISK_PAGE_SECTIONS) {
            const fields = getSectionFields(section.key)
            for (const field of fields) {
                keywordToSection.set(field.keyword, section.key)
            }
        }

        const groups: Record<string, Record<string, unknown>> = {}
        const ungrouped: Record<string, unknown> = {}

        for (const [key, value] of Object.entries(riskPage)) {
            if (RISK_PAGE_EXCLUDE_KEYS.has(key)) continue
            if (
                value === null ||
                value === undefined ||
                value === '' ||
                typeof value === 'object'
            )
                continue

            const section = keywordToSection.get(key)
            if (section) {
                if (!groups[section]) groups[section] = {}
                groups[section][key] = value
            } else {
                ungrouped[key] = value
            }
        }

        const result = RISK_PAGE_SECTIONS.filter(
            (s) => groups[s.key] && Object.keys(groups[s.key]).length > 0
        ).map((s) => ({ ...s, data: groups[s.key] }))

        if (Object.keys(ungrouped).length > 0) {
            result.push({
                key: 'OTHER',
                label: 'Other Details',
                icon: FileText,
                data: ungrouped,
            })
        }

        return result
    }, [riskPage, getSectionFields])

    // Parse coverage data (API path only)
    const coverages = useMemo(() => {
        if (planVariant) return null
        if (!coverData) return null
        const item = coverData.find((a) => a.attributetype === 'COVERSECTION')
        return (item?.data as Record<string, unknown>) || null
    }, [planVariant, coverData])

    // Build coverage list - from planVariant or API
    const coverageList = useMemo<ICoverageItem[]>(() => {
        if (planVariant)
            return buildCoverageListFromVariant(planVariant, coverageMap)
        if (coverages) return buildCoverageListFromAPI(coverages, coverageMap)
        return []
    }, [planVariant, coverageMap, coverages])

    const isLoading = !planVariant && (isRiskLoading || isCoverLoading)

    const tabs = useMemo<
        Array<{ key: DetailTab; label: string; icon: React.ReactNode }>
    >(
        () => [
            {
                key: 'riskPage',
                label: t('ghi.plans.policyConfig', 'Policy Config'),
                icon: <Settings className="w-3.5 h-3.5" />,
            },
            {
                key: 'coverages',
                label: t('ghi.plans.coverages', 'Coverages'),
                icon: <Shield className="w-3.5 h-3.5" />,
            },
        ],
        [t]
    )

    return (
        <div>
            {/* Tabs */}
            <div className="flex border-b border-gray-200 dark:border-slate-700">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={clsx(
                            'flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px',
                            activeTab === tab.key
                                ? 'border-primary-500 text-primary-700 dark:text-primary-400'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                        )}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto">
                {activeTab === 'riskPage' && (
                    <>
                        {isLoading ? (
                            <SectionLoader />
                        ) : groupedRiskData.length > 0 ? (
                            <div className="space-y-4">
                                {groupedRiskData.map((section) => {
                                    const Icon = section.icon
                                    return (
                                        <div
                                            key={section.key}
                                            className="rounded-lg border border-gray-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/50 overflow-hidden"
                                        >
                                            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-slate-800 border-b border-gray-200/60 dark:border-slate-700/40">
                                                <div className="w-6 h-6 rounded-md bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
                                                    <Icon className="w-3.5 h-3.5 text-primary-500 dark:text-primary-400" />
                                                </div>
                                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                                    {section.label}
                                                </span>
                                            </div>
                                            <div className="p-3">
                                                <KeyValueGrid
                                                    data={section.data}
                                                    resolveDisplayValue={
                                                        resolveDisplayValue
                                                    }
                                                    resolveLabel={resolveLabel}
                                                />
                                            </div>
                                        </div>
                                    )
                                })}
                                <DemographyDisplay rows={demographyRows} />
                            </div>
                        ) : (
                            <p className="text-sm text-gray-400 dark:text-gray-500 italic text-center py-4">
                                {t(
                                    'ghi.plans.noRiskPageData',
                                    'No policy configuration data available'
                                )}
                            </p>
                        )}
                    </>
                )}

                {activeTab === 'coverages' && (
                    <>
                        {isLoading ? (
                            <SectionLoader />
                        ) : coverageList.length > 0 ? (
                            <div className="space-y-2">
                                {coverageList.map((cov) =>
                                    cov.enabled ? (
                                        <div
                                            key={cov.code}
                                            className="rounded-lg border border-green-200 dark:border-green-800/30 bg-green-50/30 dark:bg-green-900/5 p-3"
                                        >
                                            <div className="flex items-center gap-2 mb-1">
                                                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                                                <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                    {cov.name}
                                                </span>
                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                    {t(
                                                        'common.enabled',
                                                        'Enabled'
                                                    )}
                                                </span>
                                            </div>

                                            {Object.keys(cov.values).length >
                                                0 && (
                                                <div className="ml-6 mt-2">
                                                    <h5 className="text-[10px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                                                        {t(
                                                            'ghi.plans.configuration',
                                                            'Configuration'
                                                        )}
                                                    </h5>
                                                    <KeyValueGrid
                                                        data={cov.values}
                                                        resolveDisplayValue={
                                                            resolveDisplayValue
                                                        }
                                                        resolveLabel={
                                                            resolveLabel
                                                        }
                                                    />
                                                </div>
                                            )}

                                            {cov.limits.length > 0 && (
                                                <div className="ml-6 mt-2">
                                                    <LimitDisplay
                                                        limits={cov.limits}
                                                        coverageCode={cov.code}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div
                                            key={cov.code}
                                            className="rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-800/30 px-3 py-2 flex items-center gap-2"
                                        >
                                            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                                {cov.name}
                                            </span>
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-400">
                                                {t(
                                                    'common.disabled',
                                                    'Disabled'
                                                )}
                                            </span>
                                        </div>
                                    )
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-400 dark:text-gray-500 italic text-center py-4">
                                {t(
                                    'ghi.plans.noCoverageData',
                                    'No coverage data available'
                                )}
                            </p>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}
