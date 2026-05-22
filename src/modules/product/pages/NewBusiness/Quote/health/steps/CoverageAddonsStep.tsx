/**
 * CoverageAddonsStep - Coverage & Add-ons for Health LOB
 *
 * Data sources:
 * - PRODUCTCOVERAGEMAP (config.coverageMap): keyword→coverage mapping via coverageflag/coveragecode
 * - GetCoverageMaster API: coverage descriptions for card UI
 * - GetCoverageGroupMaster API: group display names for section headers
 *
 * Layout:
 * - Required coverages (SYS_MAND or Y-only): emerald included cards
 * - Optional add-ons: toggleable cards grouped by coveragegroup
 * - Each card shows ONLY its own child fields via excludeKeywords
 * - Standalone non-yesno fields: separate "Coverage Limits" section
 */
import React, { useMemo, useCallback, useState, useEffect } from 'react'
import {
    ShieldCheck,
    ShieldPlus,
    SlidersHorizontal,
    Check,
    Plus,
    X,
    ChevronDown,
    Info,
    Bed,
    Clock,
    Stethoscope,
    Baby,
    Siren,
    HeartPulse,
    TrendingUp,
    Sun,
    AlertTriangle,
    Pill,
    Eye,
    Smile,
    Syringe,
    type LucideIcon,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import type {
    ProductKeyword,
    ProductKeywordValue,
    ProductCoverageMap,
    CoverageMasterDTO,
    CoverageGroupMasterDTO,
} from '@/services/productConfig/types'
import {
    getCoverageMaster,
    getCoverageGroupMaster,
} from '@/services/quoteCalculationService'
import type { ParsedPremiumData } from '@/services/quoteCalculationService'
import { formatCurrency } from '@/constants/currency'

import { logger } from '@/utils/logger'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { Badge } from '@/components/ui/Badge'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { HealthFormData } from '@/types'

const COVERAGE_SECTION = 'COVERAGESECTION'

// ─── Types ───────────────────────────────────────────────────────────────────

interface CoverageItem {
    field: ProductKeyword
    isRequired: boolean
    childKeywords: string[]
    yesValue: string
    noValue: string
    coverageCode?: string
    coverageName?: string
    coverageGroup?: string
    /** Metadata-driven recommended flag for UI badge */
    isRecommended?: boolean
}

/** Async data from GetCoverageMaster + GetCoverageGroupMaster APIs */
interface CoverageMetadata {
    /** coveragecode → description */
    descriptions: Map<string, string>
    /** coveragegroupcode → display name */
    groupNames: Map<string, string>
}

// ─── Hook: useCoverageMetadata ───────────────────────────────────────────────

function useCoverageMetadata(
    lob: string | undefined,
    sublob: string | undefined
): CoverageMetadata {
    const [descriptions, setDescriptions] = useState<Map<string, string>>(
        () => new Map()
    )
    const [groupNames, setGroupNames] = useState<Map<string, string>>(
        () => new Map()
    )

    useEffect(() => {
        if (!lob || !sublob) return

        let cancelled = false

        Promise.all([
            getCoverageMaster(lob, sublob),
            getCoverageGroupMaster(lob, sublob),
        ])
            .then(
                ([coverages, groups]: [
                    CoverageMasterDTO[],
                    CoverageGroupMasterDTO[],
                ]) => {
                    if (cancelled) return

                    const descMap = new Map<string, string>()
                    for (const m of coverages) {
                        if (m.coveragedescription) {
                            descMap.set(m.coveragecode, m.coveragedescription)
                        }
                    }
                    setDescriptions(descMap)

                    const grpMap = new Map<string, string>()
                    for (const g of groups) {
                        grpMap.set(g.coveragegroupcode, g.coveragegroupname)
                    }
                    setGroupNames(grpMap)
                }
            )
            .catch((err) => {
                if (!cancelled) {
                    logger.error(
                        'CoverageAddonsStep',
                        'Failed to fetch coverage metadata',
                        err
                    )
                }
            })

        return () => {
            cancelled = true
        }
    }, [lob, sublob])

    return { descriptions, groupNames }
}

// ─── Hook: useCoverageItems ──────────────────────────────────────────────────

function useCoverageItems(values: Record<string, string>) {
    const {
        config,
        getSectionFields,
        getFieldUIType,
        getChildFields,
        getKeywordOptions,
        checkFieldVisibility,
    } = useProductConfig()

    // Index PRODUCTCOVERAGEMAP by coverageflag + coveragecode for O(1) lookup
    const coverageMapIndex = useMemo(() => {
        const map = new Map<string, ProductCoverageMap>()
        if (!config?.coverageMap) return map
        for (const cm of config.coverageMap) {
            if (cm.coverageflag) map.set(cm.coverageflag, cm)
            if (cm.coveragecode) map.set(cm.coveragecode, cm)
        }
        return map
    }, [config?.coverageMap])

    // Build coverage items from config keywords + coverage map enrichment
    const { coverages, detailKeywords, allKeywordsInSection } = useMemo(() => {
        if (!config) {
            return {
                coverages: [] as CoverageItem[],
                detailKeywords: [] as string[],
                allKeywordsInSection: [] as string[],
            }
        }

        const allFields = getSectionFields(COVERAGE_SECTION, {
            excludeParentedFields: false,
        })
        const allKws = allFields.map((f) => f.keyword)
        const rootFields = allFields.filter((f) => !f.parentkeyword)

        const items: CoverageItem[] = []
        const details: string[] = []

        for (const f of rootFields) {
            if (!checkFieldVisibility(f.keyword, values)) continue

            const uiType = getFieldUIType(f)
            if (uiType !== 'yesno') {
                details.push(f.keyword)
                continue
            }

            const options = getKeywordOptions(f.keyword)
            const yesOpt = options.find(
                (o: ProductKeywordValue) =>
                    o.keywordvalue === 'Y' ||
                    o.keywordvalue === 'YES' ||
                    o.keyworddisplay?.toUpperCase() === 'YES'
            )
            const noOpt = options.find(
                (o: ProductKeywordValue) =>
                    o.keywordvalue === 'N' ||
                    o.keywordvalue === 'NO' ||
                    o.keyworddisplay?.toUpperCase() === 'NO'
            )

            // Enrich from PRODUCTCOVERAGEMAP — try keyword, then field's coveragecode
            const cm =
                coverageMapIndex.get(f.keyword) ||
                (f.coveragecode
                    ? coverageMapIndex.get(f.coveragecode)
                    : undefined)

            const isSysMand = cm?.coverageflag === 'SYS_MAND'
            const children = getChildFields(f.keyword)

            // Check for recommended flag in coverage map metadata or field metadata
            let isRecommended = false
            try {
                const cmMeta = (cm as Record<string, unknown>)?.metadata
                const fMeta = f.metadata
                const metaStr = cmMeta || fMeta
                if (metaStr && typeof metaStr === 'string') {
                    const parsed = JSON.parse(metaStr)
                    isRecommended =
                        parsed.recommended === true || parsed.popular === true
                } else if (metaStr && typeof metaStr === 'object') {
                    const parsed = metaStr as Record<string, unknown>
                    isRecommended =
                        parsed.recommended === true || parsed.popular === true
                }
            } catch {
                /* ignore metadata parse errors */
            }

            items.push({
                field: f,
                isRequired: (!!yesOpt && !noOpt) || isSysMand,
                childKeywords: children.map((c) => c.keyword),
                yesValue: yesOpt?.keywordvalue || 'Y',
                noValue: noOpt?.keywordvalue || 'N',
                coverageCode: cm?.coveragecode || f.coveragecode,
                coverageName: cm?.coveragename,
                coverageGroup: cm?.coveragegroup,
                isRecommended,
            })
        }

        items.sort((a, b) => {
            if (a.isRequired !== b.isRequired) return a.isRequired ? -1 : 1
            return a.field.keysequence - b.field.keysequence
        })

        return {
            coverages: items,
            detailKeywords: details,
            allKeywordsInSection: allKws,
        }
    }, [
        config,
        getSectionFields,
        getFieldUIType,
        getKeywordOptions,
        getChildFields,
        checkFieldVisibility,
        values,
        coverageMapIndex,
    ])

    // Group: required vs optional (by coverageGroup)
    const groupedCoverages = useMemo(() => {
        const required = coverages.filter((c) => c.isRequired)
        const optional = coverages.filter((c) => !c.isRequired)

        const groups = new Map<string, CoverageItem[]>()
        for (const item of optional) {
            const key = item.coverageGroup || 'OTHER'
            if (!groups.has(key)) groups.set(key, [])
            groups.get(key)!.push(item)
        }

        return { required, optionalGroups: groups }
    }, [coverages])

    return {
        groupedCoverages,
        detailKeywords,
        allKeywordsInSection,
        checkFieldVisibility,
    }
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface CoverageAddonsStepProps {
    formData: HealthFormData
    updateFormData: (updates: Partial<HealthFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
}

export const CoverageAddonsStep: React.FC<CoverageAddonsStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const { lob, sublob } = useQuoteRouteParams()
    const { config } = useProductConfig()

    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    const metadata = useCoverageMetadata(lob, sublob)
    const {
        groupedCoverages,
        detailKeywords,
        allKeywordsInSection,
        checkFieldVisibility,
    } = useCoverageItems(values)

    // Build coverage-code-to-premium map from last calculated premium data
    const premiumDataValue = (formData as unknown as Record<string, unknown>)
        .premiumData as ParsedPremiumData | null | undefined
    const coveragePremiumMap = useMemo(() => {
        if (!premiumDataValue?.addonPremiums) return new Map<string, number>()
        return new Map(
            premiumDataValue.addonPremiums.map((ap) => [ap.code, ap.premium])
        )
    }, [premiumDataValue])

    const handleToggle = useCallback(
        (keyword: string, yesValue: string, noValue: string) => {
            const current = values[keyword]
            const isYes =
                current === yesValue || current === 'Y' || current === 'YES'
            handleFieldChange(keyword, isYes ? noValue : yesValue)
        },
        [values, handleFieldChange]
    )

    if (!config) return <ConfigLoadingSpinner />

    const { required, optionalGroups } = groupedCoverages
    const hasAnyFields = allKeywordsInSection.length > 0

    return (
        <div className="space-y-6">
            <StepHeader
                title={t('steps.coverageAddons.title', 'Coverage & Add-ons')}
                subtitle={t(
                    'steps.coverageAddons.subtitle',
                    'Select additional coverages and add-on benefits'
                )}
            />

            {!hasAnyFields && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
                    <p>
                        {t(
                            'steps.coverageAddons.noFieldsConfigured',
                            'No fields configured for Coverage section.'
                        )}
                    </p>
                </div>
            )}

            {/* Included Coverages */}
            {required.length > 0 && (
                <Section
                    title={t(
                        'steps.coverageAddons.requiredCoverages',
                        'Included Coverages'
                    )}
                    icon={<ShieldCheck className="w-5 h-5" />}
                    iconColor="text-emerald-600 dark:text-emerald-400"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {required.map((item, index) => (
                            <CoverageCard
                                key={item.field.keyword}
                                item={item}
                                index={index}
                                description={metadata.descriptions.get(
                                    item.coverageCode || ''
                                )}
                                values={values}
                                handleFieldChange={handleFieldChange}
                                errorFields={errorFields}
                                readOnly={readOnly}
                                allKeywordsInSection={allKeywordsInSection}
                                checkFieldVisibility={checkFieldVisibility}
                                t={t}
                            />
                        ))}
                    </div>
                </Section>
            )}

            {/* Optional Add-ons — grouped by coverageGroup */}
            {optionalGroups.size > 0 && (
                <>
                    {Array.from(optionalGroups.entries()).map(
                        ([groupCode, items]) => (
                            <Section
                                key={groupCode}
                                title={
                                    metadata.groupNames.get(groupCode) ||
                                    t(
                                        'steps.coverageAddons.optionalAddons',
                                        'Optional Add-ons'
                                    )
                                }
                                icon={<ShieldPlus className="w-5 h-5" />}
                                iconColor="text-primary-600 dark:text-primary-400"
                                collapsible
                            >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {items.map((item, index) => (
                                        <CoverageCard
                                            key={item.field.keyword}
                                            item={item}
                                            index={index}
                                            description={metadata.descriptions.get(
                                                item.coverageCode || ''
                                            )}
                                            values={values}
                                            handleFieldChange={
                                                handleFieldChange
                                            }
                                            handleToggle={handleToggle}
                                            errorFields={errorFields}
                                            readOnly={readOnly}
                                            allKeywordsInSection={
                                                allKeywordsInSection
                                            }
                                            checkFieldVisibility={
                                                checkFieldVisibility
                                            }
                                            premiumDelta={coveragePremiumMap.get(
                                                item.coverageCode || ''
                                            )}
                                            t={t}
                                        />
                                    ))}
                                </div>
                            </Section>
                        )
                    )}
                </>
            )}

            {/* Standalone Coverage Limits */}
            {detailKeywords.length > 0 && (
                <Section
                    title={t(
                        'steps.coverageAddons.coverageLimits',
                        'Coverage Limits'
                    )}
                    icon={<SlidersHorizontal className="w-5 h-5" />}
                    iconColor="text-blue-600 dark:text-blue-400"
                >
                    <DynamicSectionRenderer
                        sections={COVERAGE_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        excludeKeywords={allKeywordsInSection.filter(
                            (kw) => !detailKeywords.includes(kw)
                        )}
                    />
                </Section>
            )}

            {/* Coverage Summary — shows enabled add-ons as colored pills (like ENGR's Risk Summary) */}
            {(required.length > 0 || optionalGroups.size > 0) &&
                (() => {
                    const allOptional = Array.from(
                        optionalGroups.values()
                    ).flat()
                    const enabledAddons = allOptional.filter((item) => {
                        const v = values[item.field.keyword]
                        return v === item.yesValue || v === 'Y' || v === 'YES'
                    })
                    if (enabledAddons.length === 0 && required.length === 0)
                        return null
                    return (
                        <div className="bg-primary-50 dark:bg-slate-800 border border-primary-200 dark:border-slate-600 rounded-xl p-4">
                            <h4 className="font-medium text-primary-800 dark:text-primary-200 mb-3 flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4" />
                                {t(
                                    'steps.coverageAddons.coverageSummary',
                                    'Coverage Summary'
                                )}
                            </h4>
                            <div className="flex items-baseline gap-4 text-sm mb-3">
                                <span className="text-slate-500 dark:text-slate-400 text-xs">
                                    {required.length}{' '}
                                    {t(
                                        'steps.coverageAddons.included',
                                        'included'
                                    )}
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                    ·
                                </span>
                                <span className="text-slate-500 dark:text-slate-400 text-xs">
                                    {enabledAddons.length} /{' '}
                                    {allOptional.length}{' '}
                                    {t(
                                        'steps.coverageAddons.addonsSelected',
                                        'add-ons selected'
                                    )}
                                </span>
                                {detailKeywords.length > 0 && (
                                    <>
                                        <span className="text-slate-300 dark:text-slate-600">
                                            ·
                                        </span>
                                        <span className="text-slate-500 dark:text-slate-400 text-xs">
                                            {
                                                detailKeywords.filter(
                                                    (kw) => !!values[kw]
                                                ).length
                                            }{' '}
                                            / {detailKeywords.length}{' '}
                                            {t(
                                                'steps.coverageAddons.limitsSet',
                                                'limits set'
                                            )}
                                        </span>
                                    </>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {required.map((item) => (
                                    <span
                                        key={item.field.keyword}
                                        className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-medium"
                                    >
                                        {item.coverageName ||
                                            item.field.keywordcaption ||
                                            item.field.keyword}
                                    </span>
                                ))}
                                {enabledAddons.map((item) => (
                                    <span
                                        key={item.field.keyword}
                                        className="px-2.5 py-0.5 bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 rounded-full text-xs font-medium"
                                    >
                                        {item.coverageName ||
                                            item.field.keywordcaption ||
                                            item.field.keyword}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )
                })()}
        </div>
    )
}

// ─── Coverage Description (collapsible "What's covered") ─────────────────────

const CoverageDescription: React.FC<{
    description: string
    t: (key: string, fallback: string) => string
}> = ({ description, t }) => {
    // Open by default — user can collapse
    const [expanded, setExpanded] = useState(true)

    return (
        <div className="mt-3">
            <p
                className={clsx(
                    'overflow-hidden transition-all duration-300 ease-out text-sm leading-relaxed text-slate-500 dark:text-slate-400',
                    expanded ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'
                )}
            >
                {description}
            </p>
            <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
            >
                {expanded
                    ? t('common.showLess', 'Show less')
                    : t('coverage.whatsCovered', "What's covered")}
                <ChevronDown
                    className={clsx(
                        'w-3 h-3 transition-transform duration-200',
                        expanded && 'rotate-180'
                    )}
                />
            </button>
        </div>
    )
}

// ─── Coverage Card ───────────────────────────────────────────────────────────

// ── Coverage icon mapper — matches coverage name patterns to relevant icons ──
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

function getCoverageIcon(
    coverageName?: string,
    isRequired?: boolean
): LucideIcon {
    if (coverageName) {
        for (const { pattern, icon } of COVERAGE_ICON_PATTERNS) {
            if (pattern.test(coverageName)) return icon
        }
    }
    return isRequired ? ShieldCheck : ShieldPlus
}

interface CoverageCardProps {
    item: CoverageItem
    index: number
    description?: string
    values: Record<string, string>
    handleFieldChange: (keyword: string, value: string) => void
    handleToggle?: (keyword: string, yesValue: string, noValue: string) => void
    errorFields?: Set<string>
    readOnly: boolean
    allKeywordsInSection: string[]
    checkFieldVisibility: (
        keyword: string,
        formData: Record<string, string>
    ) => boolean
    /** Coverage-specific premium from last calculation */
    premiumDelta?: number
    t: (key: string, fallback: string) => string
}

const CoverageCard: React.FC<CoverageCardProps> = ({
    item,
    index,
    description,
    values,
    handleFieldChange,
    handleToggle,
    errorFields,
    readOnly,
    allKeywordsInSection,
    checkFieldVisibility,
    premiumDelta,
    t,
}) => {
    const val = values[item.field.keyword]
    const isActive = val === item.yesValue || val === 'Y' || val === 'YES'
    const displayName = item.coverageName || item.field.keywordcaption
    const CoverageIcon = getCoverageIcon(displayName, item.isRequired)

    const hasVisibleChildren =
        item.childKeywords.length > 0 &&
        item.childKeywords.some((kw) => checkFieldVisibility(kw, values))

    const childExcludeList = useMemo(
        () =>
            allKeywordsInSection.filter(
                (kw) => !item.childKeywords.includes(kw)
            ),
        [allKeywordsInSection, item.childKeywords]
    )

    // ── Required (included) card ──
    if (item.isRequired) {
        return (
            <div
                className={clsx(
                    'group relative rounded-xl border px-3.5 py-3 h-full flex flex-col',
                    'transition-all duration-200 ease-out overflow-hidden',
                    'bg-emerald-50/30 dark:bg-emerald-950/20',
                    'border-emerald-200 dark:border-emerald-700/60',
                    'hover:shadow-sm hover:shadow-emerald-100/60 dark:hover:shadow-emerald-900/20',
                    'animate-fade-in-up'
                )}
                style={{ animationDelay: `${index * 80}ms` }}
            >
                <div className="relative flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-800/50 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-200/50 dark:shadow-emerald-800/30">
                        <CoverageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>

                    <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 leading-snug flex-1 min-w-0">
                        {displayName}
                    </h4>

                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 shrink-0">
                        {t('common.included', 'Included')}
                    </span>
                </div>

                {description && (
                    <CoverageDescription description={description} t={t} />
                )}

                {isActive && hasVisibleChildren && (
                    <div className="relative mt-3 pt-3 border-t border-emerald-200/60 dark:border-emerald-800/40">
                        <DynamicSectionRenderer
                            sections={COVERAGE_SECTION}
                            values={values}
                            onChange={handleFieldChange}
                            columns={2}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            includeParentedFields
                            excludeKeywords={childExcludeList}
                            labelClassName="text-xs font-medium text-slate-500 dark:text-slate-400"
                            fieldSize="sm"
                        />
                    </div>
                )}
            </div>
        )
    }

    // ── Optional (toggleable) card ──
    const toggleButton = readOnly ? (
        <span
            className={clsx(
                'px-2.5 py-1 text-xs font-semibold rounded-lg shrink-0',
                isActive
                    ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
            )}
        >
            {isActive ? t('common.yes', 'Yes') : t('common.no', 'No')}
        </span>
    ) : (
        <button
            type="button"
            onClick={() =>
                handleToggle?.(item.field.keyword, item.yesValue, item.noValue)
            }
            className={clsx(
                'inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold',
                'transition-all duration-200 shrink-0',
                'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1 dark:focus:ring-offset-slate-800',
                isActive
                    ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30'
                    : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:border-primary-300 dark:hover:border-primary-600 hover:text-primary-600 dark:hover:text-primary-400'
            )}
        >
            {isActive ? (
                <>
                    <X className="w-3.5 h-3.5" />
                    {t('common.remove', 'Remove')}
                </>
            ) : (
                <>
                    <Plus className="w-3.5 h-3.5" />
                    {t('common.add', 'Add')}
                </>
            )}
        </button>
    )

    return (
        <div
            className={clsx(
                'group relative rounded-xl border h-full flex flex-col',
                'transition-all duration-200 ease-out overflow-hidden',
                'animate-fade-in-up',
                isActive
                    ? [
                          'border-primary-300 dark:border-primary-500',
                          'bg-primary-50/30 dark:bg-primary-950/20',
                          'shadow-sm shadow-primary-500/5 dark:shadow-primary-400/5',
                      ]
                    : [
                          'border-slate-200 dark:border-slate-700/80',
                          'bg-white dark:bg-slate-800/90',
                          'hover:border-slate-300 dark:hover:border-slate-600',
                          'hover:shadow-sm',
                      ]
            )}
            style={{ animationDelay: `${index * 80}ms` }}
        >
            <div className="relative px-3.5 py-3 flex-1 flex flex-col">
                {/* Header row: icon + name + badge + toggle button */}
                <div className="flex items-center gap-2.5">
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300',
                            isActive
                                ? 'bg-primary-100 dark:bg-primary-800/50 text-primary-600 dark:text-primary-300 shadow-sm shadow-primary-200/50 dark:shadow-primary-800/30'
                                : 'bg-slate-100 dark:bg-slate-700/70 text-slate-400 dark:text-slate-500 group-hover:bg-primary-50 dark:group-hover:bg-primary-900/30 group-hover:text-primary-500 dark:group-hover:text-primary-400'
                        )}
                    >
                        <CoverageIcon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                            <h4
                                className={clsx(
                                    'text-sm font-semibold leading-snug transition-colors duration-300',
                                    isActive
                                        ? 'text-primary-700 dark:text-primary-300'
                                        : 'text-slate-800 dark:text-slate-200'
                                )}
                            >
                                {displayName}
                            </h4>
                            {item.isRecommended && (
                                <Badge variant="warning" size="xs">
                                    {t('common.recommended', 'Recommended')}
                                </Badge>
                            )}
                        </div>
                        {/* Premium as secondary line under name */}
                        {premiumDelta != null && premiumDelta > 0 && (
                            <p className="text-xs font-medium tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                                {formatCurrency(premiumDelta)}/
                                {t('premium.year', 'yr')}
                            </p>
                        )}
                    </div>

                    {toggleButton}
                </div>

                {/* What's covered — expandable description */}
                {description && (
                    <CoverageDescription description={description} t={t} />
                )}
            </div>

            {/* Expanded child fields */}
            {isActive && hasVisibleChildren && (
                <div className="relative px-3.5 pb-3">
                    <div className="pt-3 border-t border-primary-200/50 dark:border-primary-800/40">
                        <DynamicSectionRenderer
                            sections={COVERAGE_SECTION}
                            values={values}
                            onChange={handleFieldChange}
                            columns={2}
                            errorFields={errorFields}
                            readOnly={readOnly}
                            includeParentedFields
                            excludeKeywords={childExcludeList}
                            labelClassName="text-xs font-medium text-slate-500 dark:text-slate-400"
                            fieldSize="sm"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
