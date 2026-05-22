/**
 * PolicyCoveragesTab — Coverages tab content.
 *
 * Path A: policy.coverages exists → standard Table from polcoverage data
 * Path B: no coverages but modalpoint exists → fetches product config,
 *         constructs coverage data from _FLAG keywords + inputparam values,
 *         renders as card or table view (user-toggleable)
 */
import React, { useMemo, useState } from 'react'
import {
    Layers,
    ShieldCheck,
    ShieldPlus,
    LayoutGrid,
    TableProperties,
    type LucideIcon,
    // Coverage-specific icons (matching quote card pattern)
    Bed,
    Clock,
    Sun,
    Baby,
    Siren,
    HeartPulse,
    TrendingUp,
    AlertTriangle,
    Stethoscope,
    Smile,
    Eye,
    Pill,
    Syringe,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { StatusBadge } from '@/components/ui/Badge'
import { DataEmptyState, Loader } from '@/components/ui'
import { Table, type Column } from '@/components/ui/Table'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { fetchProductConfig } from '@/services/productConfig/api'
import type {
    ProductKeyword,
    ProductCoverageMap,
} from '@/services/productConfig/types'
import type { PolicyDetail } from '@/types/policy.types'
import type { getCoverageColumns } from './columns'
import { Section, SectionSearch, filterBySearch } from './PolicySection'

type TFn = ReturnType<typeof useTranslation>['t']

const COVERAGE_SECTIONS = new Set([
    'COVERAGESECTION',
    'COVERSECTION',
    'COVERAGE_DATA',
    'COVERAGEADDONSECTION',
])

// ============ TYPES ============

interface DetailField {
    label: string
    value: string
}

interface CoverageItem {
    [key: string]: unknown
    id: string
    coveragename: string
    coveragecode: string
    coveragetype: 'BASE' | 'ADDON'
    details: DetailField[]
    detailsText: string
    suminsured: number
    premium: number
}

type ViewMode = 'card' | 'table'

// ============ COVERAGE ICONS (same pattern as quote) ============

const COVERAGE_ICON_PATTERNS: Array<{ pattern: RegExp; icon: LucideIcon }> = [
    { pattern: /room|accommodat/i, icon: Bed },
    { pattern: /pre.*hosp|post.*hosp/i, icon: Clock },
    { pattern: /day\s*care/i, icon: Sun },
    { pattern: /matern|pregnan|baby|newborn|child.*birth/i, icon: Baby },
    { pattern: /ambulance/i, icon: Siren },
    {
        pattern: /health\s*check|checkup|check-up|preventive/i,
        icon: HeartPulse,
    },
    { pattern: /cumulative.*bonus|no.*claim.*bonus|ncb/i, icon: TrendingUp },
    { pattern: /critical.*ill|ci\b/i, icon: AlertTriangle },
    { pattern: /opd|out.*patient|consultation|doctor/i, icon: Stethoscope },
    { pattern: /dental|oral/i, icon: Smile },
    { pattern: /eye|vision|optical/i, icon: Eye },
    { pattern: /pharma|medicine|drug|pill/i, icon: Pill },
    { pattern: /vaccin|immuni|inject/i, icon: Syringe },
]

function getCoverageIcon(name: string, isBase: boolean): LucideIcon {
    for (const { pattern, icon } of COVERAGE_ICON_PATTERNS) {
        if (pattern.test(name)) return icon
    }
    return isBase ? ShieldCheck : ShieldPlus
}

// ============ MAIN COMPONENT ============

interface PolicyCoveragesTabProps {
    policy: PolicyDetail
    t: TFn
    coverageColumns: ReturnType<typeof getCoverageColumns>
    search: string
    onSearchChange: (v: string) => void
}

export const PolicyCoveragesTab: React.FC<PolicyCoveragesTabProps> = ({
    policy,
    t,
    coverageColumns,
    search,
    onSearchChange,
}) => {
    // Standard coverages table (Path A)
    if (policy.coverages?.length) {
        return (
            <Section
                icon={Layers}
                iconColor="text-blue-600 dark:text-blue-400"
                iconBg="bg-blue-50 dark:bg-slate-700"
                title={t('policies.tabs.coverages', 'Coverages')}
                subtitle={t(
                    'policies.coveragesDesc',
                    'Policy coverage details'
                )}
                count={policy.coverages.length}
                action={
                    <SectionSearch value={search} onChange={onSearchChange} />
                }
            >
                <Table
                    columns={coverageColumns}
                    data={filterBySearch(policy.coverages, search)}
                    keyField="polcoverageid"
                />
            </Section>
        )
    }

    // Path B: modalpoint fallback
    const mp = policy.modalpoint
    const hasModalPointData =
        Object.keys(mp?.inputparam || {}).length > 0 ||
        Object.keys(mp?.outputparam || {}).length > 0

    if (!hasModalPointData) {
        return (
            <DataEmptyState
                icon={Layers}
                title={t('policies.noCoveragesTitle', 'No Coverages')}
                message={t(
                    'policies.noCoverages',
                    'No coverage details available for this policy'
                )}
            />
        )
    }

    return (
        <ModalPointCoverages
            policy={policy}
            t={t}
            search={search}
            onSearchChange={onSearchChange}
        />
    )
}

// ============ MODALPOINT COVERAGES ============

const ModalPointCoverages: React.FC<{
    policy: PolicyDetail
    t: TFn
    search: string
    onSearchChange: (v: string) => void
}> = ({ policy, t, search, onSearchChange }) => {
    const mp = policy.modalpoint!
    const [viewMode, setViewMode] = useState<ViewMode>('card')

    const { data: productConfig, isLoading } = useQuery({
        queryKey: [
            'productConfig',
            'coverages',
            mp.productid,
            policy.lob,
            policy.sublob,
        ],
        queryFn: () =>
            fetchProductConfig(mp.productid!, policy.lob, policy.sublob),
        enabled: !!mp.productid,
        staleTime: 10 * 60 * 1000,
    })

    const coverageItems = useMemo(
        () => buildCoverageItems(productConfig, mp),
        [productConfig, mp.inputparam, mp.outputparam]
    )

    const filteredItems = useMemo(() => {
        if (!search.trim()) return coverageItems
        const q = search.toLowerCase()
        return coverageItems.filter(
            (c) =>
                c.coveragename.toLowerCase().includes(q) ||
                c.coveragecode.toLowerCase().includes(q) ||
                c.detailsText.toLowerCase().includes(q)
        )
    }, [coverageItems, search])

    const tableColumns = useMemo(
        (): Column<CoverageItem>[] => [
            {
                key: 'coverage',
                header: t('policies.coverage', 'Coverage'),
                render: (item) => {
                    const Icon = getCoverageIcon(
                        item.coveragename,
                        item.coveragetype === 'BASE'
                    )
                    return (
                        <div className="flex items-center gap-2.5">
                            <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                    item.coveragetype === 'BASE'
                                        ? 'bg-emerald-100 dark:bg-emerald-800/50'
                                        : 'bg-primary-100 dark:bg-primary-800/50'
                                }`}
                            >
                                <Icon
                                    className={`w-3.5 h-3.5 ${
                                        item.coveragetype === 'BASE'
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-primary-600 dark:text-primary-400'
                                    }`}
                                />
                            </div>
                            <div className="min-w-0">
                                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                    {item.coveragename}
                                </div>
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                    {item.coveragecode}
                                </div>
                            </div>
                        </div>
                    )
                },
            },
            {
                key: 'type',
                header: t('policies.type', 'Type'),
                render: (item) => (
                    <StatusBadge
                        status={item.coveragetype}
                        label={
                            item.coveragetype === 'BASE'
                                ? t('common.base', 'Base')
                                : t('common.addon', 'Add-on')
                        }
                        variant={
                            item.coveragetype === 'BASE' ? 'success' : 'primary'
                        }
                    />
                ),
                hideOnMobile: true,
            },
            {
                key: 'details',
                header: t('policies.details', 'Details'),
                render: (item) =>
                    item.details.length > 0 ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                            {item.details.slice(0, 3).map((d, i) => (
                                <span
                                    key={i}
                                    className="text-[11px] text-slate-500 dark:text-slate-400"
                                >
                                    {d.label}:{' '}
                                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                                        {d.value}
                                    </span>
                                </span>
                            ))}
                            {item.details.length > 3 && (
                                <span className="text-[11px] text-slate-400">
                                    +{item.details.length - 3}
                                </span>
                            )}
                        </div>
                    ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                            —
                        </span>
                    ),
                hideOnMobile: true,
            },
            {
                key: 'suminsured',
                header: t('policies.sumInsured', 'Sum Insured'),
                align: 'right',
                render: (item) => (
                    <span className="text-sm font-medium tabular-nums text-slate-800 dark:text-slate-200">
                        {item.suminsured > 0
                            ? formatCurrency(item.suminsured)
                            : '—'}
                    </span>
                ),
            },
            {
                key: 'premium',
                header: t('policies.premium', 'Premium'),
                align: 'right',
                render: (item) => (
                    <span className="text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {item.premium > 0 ? formatCurrency(item.premium) : '—'}
                    </span>
                ),
            },
        ],
        [t]
    )

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-16">
                <Loader size="md" />
            </div>
        )
    }

    if (coverageItems.length === 0) {
        return (
            <DataEmptyState
                icon={Layers}
                title={t('policies.noCoveragesTitle', 'No Coverages')}
                message={t(
                    'policies.noCoverages',
                    'No coverage details available for this policy'
                )}
            />
        )
    }

    const totalSI = coverageItems.reduce((s, c) => s + c.suminsured, 0)
    const totalPremium = coverageItems.reduce((s, c) => s + c.premium, 0)
    const baseItems = filteredItems.filter((c) => c.coveragetype === 'BASE')
    const addonItems = filteredItems.filter((c) => c.coveragetype === 'ADDON')

    return (
        <Section
            icon={Layers}
            iconColor="text-blue-600 dark:text-blue-400"
            iconBg="bg-blue-50 dark:bg-slate-700"
            title={t('policies.tabs.coverages', 'Coverages')}
            subtitle={t('policies.coveragesDesc', 'Policy coverage details')}
            count={coverageItems.length}
            action={
                <div className="flex items-center gap-2">
                    <ViewToggle mode={viewMode} onChange={setViewMode} t={t} />
                    <SectionSearch value={search} onChange={onSearchChange} />
                </div>
            }
        >
            {/* Summary strip */}
            {(totalSI > 0 || totalPremium > 0) && (
                <div className="flex flex-wrap items-center gap-5 px-4 py-2.5 mb-4 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/30">
                    <SummaryPill
                        label={t('policies.totalCoverages', 'Coverages')}
                        value={String(coverageItems.length)}
                        color="text-primary-600 dark:text-primary-400"
                    />
                    {totalSI > 0 && (
                        <SummaryPill
                            label={t('policies.totalSI', 'Total Sum Insured')}
                            value={formatCurrency(totalSI)}
                            color="text-slate-800 dark:text-slate-200"
                        />
                    )}
                    {totalPremium > 0 && (
                        <SummaryPill
                            label={t('policies.totalPremium', 'Total Premium')}
                            value={formatCurrency(totalPremium)}
                            color="text-emerald-600 dark:text-emerald-400"
                        />
                    )}
                </div>
            )}

            {viewMode === 'table' ? (
                <Table
                    columns={tableColumns}
                    data={filteredItems}
                    keyField="id"
                />
            ) : (
                <div className="space-y-5">
                    {/* Base coverages */}
                    {baseItems.length > 0 && (
                        <CoverageGroup
                            label={t(
                                'policies.baseCoverages',
                                'Base Coverages'
                            )}
                            items={baseItems}
                            variant="base"
                            t={t}
                        />
                    )}
                    {/* Add-on coverages */}
                    {addonItems.length > 0 && (
                        <CoverageGroup
                            label={t('policies.addons', 'Add-ons')}
                            items={addonItems}
                            variant="addon"
                            t={t}
                        />
                    )}
                </div>
            )}
        </Section>
    )
}

// ============ VIEW TOGGLE ============

const ViewToggle: React.FC<{
    mode: ViewMode
    onChange: (m: ViewMode) => void
    t: TFn
}> = ({ mode, onChange, t }) => (
    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        <button
            type="button"
            onClick={() => onChange('card')}
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs transition-colors ${
                mode === 'card'
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                    : 'bg-white text-slate-500 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700/50'
            }`}
            title={t('common.cardView', 'Card View')}
        >
            <LayoutGrid className="w-3.5 h-3.5" />
        </button>
        <button
            type="button"
            onClick={() => onChange('table')}
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs border-l border-slate-200 dark:border-slate-700 transition-colors ${
                mode === 'table'
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                    : 'bg-white text-slate-500 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700/50'
            }`}
            title={t('common.tableView', 'Table View')}
        >
            <TableProperties className="w-3.5 h-3.5" />
        </button>
    </div>
)

// ============ COVERAGE GROUP ============

const CoverageGroup: React.FC<{
    label: string
    items: CoverageItem[]
    variant: 'base' | 'addon'
    t: TFn
}> = ({ label, items, variant, t }) => {
    const isBase = variant === 'base'
    const Icon = isBase ? ShieldCheck : ShieldPlus

    return (
        <div
            className={`rounded-xl border ${
                isBase
                    ? 'border-emerald-200/60 dark:border-emerald-800/40'
                    : 'border-slate-200/60 dark:border-slate-700/50'
            }`}
        >
            {/* Group header */}
            <div className="flex items-center gap-2 px-4 py-2.5">
                <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center ${
                        isBase
                            ? 'bg-emerald-100 dark:bg-emerald-800/50'
                            : 'bg-primary-100 dark:bg-primary-800/50'
                    }`}
                >
                    <Icon
                        className={`w-3.5 h-3.5 ${
                            isBase
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-primary-600 dark:text-primary-400'
                        }`}
                    />
                </div>
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {label}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                    ({items.length})
                </span>
            </div>

            {/* Cards grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-3 pb-3">
                {items.map((item, idx) => (
                    <CoverageCardItem
                        key={item.id}
                        item={item}
                        index={idx}
                        variant={variant}
                        t={t}
                    />
                ))}
            </div>
        </div>
    )
}

// ============ COVERAGE CARD (matching quote design) ============

const CoverageCardItem: React.FC<{
    item: CoverageItem
    index: number
    variant: 'base' | 'addon'
    t: TFn
}> = ({ item, index, variant, t }) => {
    const isBase = variant === 'base'
    const Icon = getCoverageIcon(item.coveragename, isBase)

    return (
        <div
            className={`
                group relative rounded-xl border h-full flex flex-col
                transition-all duration-200 ease-out overflow-hidden
                ${
                    isBase
                        ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-700/60'
                        : 'bg-primary-50/30 dark:bg-primary-950/20 border-primary-200 dark:border-primary-700/60'
                }
            `}
            style={{ animationDelay: `${index * 60}ms` }}
        >
            <div className="px-3.5 py-3 flex-1 flex flex-col">
                {/* Header: icon + name + badge */}
                <div className="flex items-center gap-2.5">
                    <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm ${
                            isBase
                                ? 'bg-emerald-100 dark:bg-emerald-800/50 shadow-emerald-200/50 dark:shadow-emerald-800/30'
                                : 'bg-primary-100 dark:bg-primary-800/50 shadow-primary-200/50 dark:shadow-primary-800/30'
                        }`}
                    >
                        <Icon
                            className={`w-4 h-4 ${
                                isBase
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-primary-600 dark:text-primary-400'
                            }`}
                        />
                    </div>

                    <h4
                        className={`text-sm font-semibold leading-snug flex-1 min-w-0 ${
                            isBase
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-primary-700 dark:text-primary-300'
                        }`}
                    >
                        {item.coveragename}
                    </h4>

                    <span
                        className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full shrink-0 ${
                            isBase
                                ? 'bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                                : 'bg-primary-500/10 dark:bg-primary-500/20 text-primary-700 dark:text-primary-400'
                        }`}
                    >
                        {isBase
                            ? t('common.included', 'Included')
                            : t('common.addon', 'Add-on')}
                    </span>
                </div>

                {/* Child detail fields — grid layout like quote */}
                {item.details.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200/40 dark:border-slate-700/30">
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                            {item.details.map((d, i) => (
                                <div key={i} className="min-w-0">
                                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5 truncate">
                                        {d.label}
                                    </div>
                                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                        {d.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* SI + Premium footer */}
                {(item.suminsured > 0 || item.premium > 0) && (
                    <div
                        className={`mt-3 pt-2.5 border-t flex items-center gap-5 ${
                            isBase
                                ? 'border-emerald-200/50 dark:border-emerald-800/40'
                                : 'border-primary-200/50 dark:border-primary-800/40'
                        }`}
                    >
                        {item.suminsured > 0 && (
                            <div>
                                <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium mb-0.5">
                                    {t('policies.sumInsured', 'Sum Insured')}
                                </div>
                                <div className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                                    {formatCurrency(item.suminsured)}
                                </div>
                            </div>
                        )}
                        {item.premium > 0 && (
                            <div>
                                <div className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium mb-0.5">
                                    {t('policies.premium', 'Premium')}
                                </div>
                                <div className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    {formatCurrency(item.premium)}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

// ============ SUMMARY PILL ============

const SummaryPill: React.FC<{
    label: string
    value: string
    color: string
}> = ({ label, value, color }) => (
    <div className="flex flex-col">
        <span className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-medium leading-none mb-0.5">
            {label}
        </span>
        <span className={`text-sm font-bold tabular-nums ${color}`}>
            {value}
        </span>
    </div>
)

// ============ DATA BUILDER ============

function buildCoverageItems(
    productConfig: Awaited<ReturnType<typeof fetchProductConfig>> | undefined,
    mp: NonNullable<PolicyDetail['modalpoint']>
): CoverageItem[] {
    if (!productConfig) return []

    const allParams: Record<string, unknown> = {
        ...(mp.inputparam || {}),
        ...(mp.outputparam || {}),
    }
    const upperParams = new Map<string, unknown>()
    for (const [k, v] of Object.entries(allParams)) {
        upperParams.set(k.toUpperCase(), v)
    }

    const coverageKws: ProductKeyword[] = []
    for (const kw of productConfig.keywords) {
        if (COVERAGE_SECTIONS.has(kw.keywordsection?.toUpperCase())) {
            coverageKws.push(kw)
        }
    }

    const cmByFlag = new Map<string, ProductCoverageMap>()
    const cmByCode = new Map<string, ProductCoverageMap>()
    for (const cm of productConfig.coverageMap || []) {
        if (cm.coverageflag) cmByFlag.set(cm.coverageflag.toUpperCase(), cm)
        if (cm.coveragecode) cmByCode.set(cm.coveragecode.toUpperCase(), cm)
    }

    const flagKws = coverageKws.filter(
        (kw) => kw.keyword.endsWith('_FLAG') && !kw.parentkeyword
    )

    const items: CoverageItem[] = []

    for (const flagKw of flagKws) {
        const val = upperParams.get(flagKw.keyword.toUpperCase())
        const strVal = String(val ?? '').toUpperCase()
        if (strVal !== 'Y' && strVal !== 'YES') continue

        const cm =
            cmByFlag.get(flagKw.keyword.toUpperCase()) ||
            (flagKw.coveragecode
                ? cmByCode.get(flagKw.coveragecode.toUpperCase())
                : undefined)
        const coverageName =
            cm?.coveragename || flagKw.keywordcaption || flagKw.keyword
        const coverageCode =
            cm?.coveragecode || flagKw.coveragecode || flagKw.keyword
        const rawType = cm?.addontype || flagKw.addonstype || 'BASE'
        const coverageType: 'BASE' | 'ADDON' =
            rawType.toUpperCase() === 'ADDON' ? 'ADDON' : 'BASE'

        const childKws = coverageKws.filter(
            (kw) =>
                kw.parentkeyword?.toUpperCase() === flagKw.keyword.toUpperCase()
        )

        const details: DetailField[] = []
        let si = 0
        let prem = 0

        for (const child of childKws) {
            const childVal = upperParams.get(child.keyword.toUpperCase())
            if (childVal == null || childVal === '') continue

            const kwUpper = child.keyword.toUpperCase()
            if (
                kwUpper.includes('CVRAMT') ||
                kwUpper.includes('_SA') ||
                kwUpper.endsWith('_SI') ||
                kwUpper.includes('SUMINSURED')
            ) {
                si = Number(childVal) || 0
            } else if (
                kwUpper.includes('_PREM') ||
                kwUpper.includes('PREMIUM')
            ) {
                prem = Number(childVal) || 0
            } else {
                details.push({
                    label:
                        child.keywordcaption ||
                        child.keyword.replace(/_/g, ' '),
                    value: formatDisplayValue(childVal),
                })
            }
        }

        if (si === 0) {
            const siKey =
                upperParams.get(`${coverageCode.toUpperCase()}_CVRAMT`) ??
                upperParams.get(`${coverageCode.toUpperCase()}_SA`) ??
                upperParams.get(`${coverageCode.toUpperCase()}_SI`)
            if (siKey != null) si = Number(siKey) || 0
        }
        if (prem === 0) {
            const premKey = upperParams.get(
                `${coverageCode.toUpperCase()}_PREM`
            )
            if (premKey != null) prem = Number(premKey) || 0
        }

        items.push({
            id: flagKw.keyword,
            coveragename: coverageName,
            coveragecode: coverageCode,
            coveragetype: coverageType,
            details,
            detailsText: details.map((d) => `${d.label} ${d.value}`).join(' '),
            suminsured: si,
            premium: prem,
        })
    }

    items.sort((a, b) => {
        if (a.coveragetype !== b.coveragetype) {
            return a.coveragetype === 'BASE' ? -1 : 1
        }
        return 0
    })

    return items
}

// ============ HELPERS ============

function formatDisplayValue(val: unknown): string {
    if (val == null) return '-'
    if (typeof val === 'boolean') return val ? 'Yes' : 'No'
    if (typeof val === 'number') {
        return val >= 1000 ? formatCurrency(val) : String(val)
    }
    const str = String(val)
    if (str === 'Y' || str === 'YES') return 'Yes'
    if (str === 'N' || str === 'NO') return 'No'
    return str
}
