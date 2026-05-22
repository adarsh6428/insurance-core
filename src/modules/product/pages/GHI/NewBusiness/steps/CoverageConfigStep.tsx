/**
 * CoverageConfigStep - Step 4: Coverage Configuration
 *
 * 3 sub-tabs (managed by BaseQuoteWizard via subSteps config):
 * - Adjustments (sub-tab 0)
 * - Maternity (sub-tab 1)
 * - Add-ons (sub-tab 2): includes legacy OTHER_ADDONS and COMMERCIALS groups
 *
 * ARCHITECTURE:
 * - Coverage sections discovered from _FLAG keywords in COVERAGE_DATA (via getCoverageSections)
 * - Sections grouped into tabs by their order (keysequence) range
 * - Each coverage renders as an expandable card with enable/disable toggle
 * - Enabled coverages show API-driven fields via DynamicSectionRenderer
 * - DynamicSectionRenderer filters by coverageCode within COVERAGE_DATA
 * - Toggle also sets the _FLAG field value (Y/N) for API compatibility
 * - Coverage enable/disable state stored in formData.coverageSections
 */
import clsx from 'clsx'
import { ChevronDown, Check, Shield } from 'lucide-react'
import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'

import { GHI_COVERAGE_GROUPS } from '../../constants/ghi'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import type { CoverageSectionConfig } from '@/services/productConfig'
import { isCalculatedAgeField } from '@/services/productConfig'
import type {
    IGHIFormData,
    IGHICoverageSectionState,
} from '../../types/ghi.types'

import { DynamicSectionRenderer } from '@modules/product/pages/NewBusiness/Shared/components'

import {
    LimitListEditor,
    parseLimitListSchema,
} from './components/LimitListEditor'
import type { LimitListSchema } from './components/LimitListEditor'

// ============================================================================
// Tab Configuration
// ============================================================================

/** Ordered list of tab groups for mapping activeSubStep index to coverage group */
const TAB_GROUPS = [
    GHI_COVERAGE_GROUPS.ADJUSTMENTS,
    GHI_COVERAGE_GROUPS.MATERNITY,
    GHI_COVERAGE_GROUPS.ADDONS,
] as const

// ============================================================================
// CoverageCard Component
// ============================================================================

interface CoverageCardProps {
    section: CoverageSectionConfig
    enabled: boolean
    isMandatory: boolean
    onToggle: (enabled: boolean) => void
    formData: IGHIFormData
    updateFormData: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    limitSchema?: LimitListSchema | null
}

const CoverageCard: React.FC<CoverageCardProps> = ({
    section,
    enabled,
    isMandatory,
    onToggle,
    formData,
    updateFormData,
    errorFields,
    readOnly,
    limitSchema,
}) => {
    const { t } = useTranslation()
    const { getSectionFields, checkFieldVisibility } = useProductConfig()
    const formContext = useFormContext()
    const resolvedFormData = formData ??
        (formContext?.getValues() as unknown as IGHIFormData) ?? {
            demography: [],
            coverageSections: {},
            repeaters: {},
        }
    const resolvedUpdateFormData = useCallback(
        (updates: Partial<IGHIFormData>) => {
            if (updateFormData) {
                updateFormData(updates)
            } else if (formContext) {
                Object.entries(updates).forEach(([key, value]) => {
                    formContext.setValue(key, value)
                })
            }
        },
        [updateFormData, formContext]
    )
    const [expanded, setExpanded] = useState(enabled)

    const formValues = formData as unknown as Record<string, string>

    // Determine if this coverage has any expandable content:
    // 1. Visible dynamic fields (excluding _FLAG and limit keywords)
    // 2. OR a limit schema
    // When false, the card is toggle-only with no expand chevron.
    const hasVisibleFields = useMemo(() => {
        const fields = getSectionFields('COVERAGE_DATA').filter(
            (f) =>
                f.coveragecode === section.code &&
                !f.keyword.endsWith('_FLAG') &&
                !isCalculatedAgeField(f) &&
                f.defaultuibehavior?.toUpperCase() !== 'HIDE' &&
                (!limitSchema?.allKeywords ||
                    !limitSchema.allKeywords.includes(f.keyword))
        )
        return fields.some((f) => checkFieldVisibility(f.keyword, formValues))
    }, [
        getSectionFields,
        section.code,
        limitSchema,
        checkFieldVisibility,
        formValues,
    ])

    const hasContent = hasVisibleFields || !!limitSchema

    // Auto-expand when enabled (only if there's content to show)
    useEffect(() => {
        if (enabled && hasContent) setExpanded(true)
    }, [enabled, hasContent])

    // Handle field changes from DynamicSectionRenderer
    const handleFieldChange = useCallback(
        (keyword: string, value: string) => {
            resolvedUpdateFormData({
                [keyword]: value,
            } as Partial<IGHIFormData>)
        },
        [resolvedUpdateFormData]
    )

    return (
        <div
            className={clsx(
                'rounded-lg border overflow-hidden transition-all duration-200',
                enabled
                    ? 'border-primary-300 dark:border-primary-500 shadow-xs'
                    : 'border-gray-200 dark:border-slate-700'
            )}
        >
            {/* Card Header */}
            <div
                className={clsx(
                    'flex items-center justify-between px-3 py-2.5 select-none transition-colors duration-150',
                    hasContent && 'cursor-pointer',
                    enabled
                        ? 'bg-primary-50 dark:bg-slate-700'
                        : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-750'
                )}
                onClick={() => hasContent && setExpanded(!expanded)}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    {/* Checkbox — single control for enable/disable */}
                    <div
                        role="checkbox"
                        aria-checked={enabled}
                        tabIndex={readOnly ? -1 : 0}
                        onClick={(e) => {
                            e.stopPropagation()
                            if (!readOnly && !isMandatory) onToggle(!enabled)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault()
                                e.stopPropagation()
                                if (!readOnly && !isMandatory)
                                    onToggle(!enabled)
                            }
                        }}
                        className={clsx(
                            'flex items-center justify-center w-5 h-5 rounded border-2 shrink-0 transition-all duration-150',
                            enabled
                                ? 'bg-primary-500 border-primary-500 text-white'
                                : 'border-gray-300 dark:border-slate-500 bg-white dark:bg-slate-800',
                            !readOnly &&
                                !isMandatory &&
                                'cursor-pointer hover:border-primary-400 dark:hover:border-primary-500'
                        )}
                        aria-label={t(
                            'ghi.coverageConfig.toggleCoverage',
                            'Toggle {{name}}',
                            { name: section.name }
                        )}
                    >
                        {enabled && (
                            <Check className="w-3 h-3" strokeWidth={3} />
                        )}
                    </div>

                    {/* Coverage name + code + badge */}
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span
                                className={clsx(
                                    'text-sm font-medium truncate',
                                    enabled
                                        ? 'text-gray-900 dark:text-gray-100'
                                        : 'text-gray-600 dark:text-gray-400'
                                )}
                            >
                                {section.name}
                            </span>
                            <span className="text-[11px] text-gray-400 dark:text-slate-500">
                                {section.code}
                            </span>
                            {isMandatory && (
                                <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300 shrink-0">
                                    {t(
                                        'ghi.coverageConfig.mandatory',
                                        'Required'
                                    )}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Expand chevron — only when there's content to expand into */}
                {hasContent && (
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 text-gray-400 dark:text-slate-500 transition-transform duration-200 shrink-0',
                            expanded && 'rotate-180'
                        )}
                    />
                )}
            </div>

            {/* Expanded content — seamless with header, minimal chrome */}
            {expanded && enabled && hasContent && (
                <div className="px-4 pt-2 pb-3 bg-white dark:bg-slate-800">
                    <DynamicSectionRenderer
                        sections={['COVERAGE_DATA']}
                        coverageCode={section.code}
                        values={formValues}
                        onChange={handleFieldChange}
                        columns={3}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        includeParentedFields={true}
                        excludeKeywords={limitSchema?.allKeywords}
                    />

                    {/* Limit editor — only if this coverage has LIM_ keywords */}
                    {limitSchema && (
                        <div
                            className={clsx(
                                hasVisibleFields &&
                                    'mt-2 pt-2 border-t border-gray-100 dark:border-slate-700'
                            )}
                        >
                            <LimitListEditor
                                schema={limitSchema}
                                value={
                                    formData[limitSchema.apiKey] as
                                        | Record<string, unknown>[]
                                        | undefined
                                }
                                onChange={(entries) =>
                                    resolvedUpdateFormData({
                                        [limitSchema.apiKey]: entries,
                                    } as Partial<IGHIFormData>)
                                }
                                onFormDataChange={(keyword, value) =>
                                    resolvedUpdateFormData({
                                        [keyword]: value,
                                    } as Partial<IGHIFormData>)
                                }
                                demography={resolvedFormData.demography || []}
                                formData={
                                    resolvedFormData as unknown as Record<
                                        string,
                                        unknown
                                    >
                                }
                                readOnly={readOnly}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

// ============================================================================
// CoverageConfigStep Component
// ============================================================================

interface CoverageConfigStepProps {
    formData: IGHIFormData
    updateFormData: (updates: Partial<IGHIFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    activeSubStep?: number
    onSubStepChange?: (subStep: number) => void
}

/**
 * Groups coverage sections into tabs by their uisubsection (group) from metadata.
 * Coverages without a group are appended to the first tab so nothing is lost.
 * Within each tab, coverages are sorted by sectionorder (order field).
 */
function groupCoveragesByTab(
    sections: CoverageSectionConfig[]
): Map<number, CoverageSectionConfig[]> {
    const grouped = new Map<number, CoverageSectionConfig[]>()
    const ungrouped: CoverageSectionConfig[] = []

    // Initialize all tabs with empty arrays
    TAB_GROUPS.forEach((_, index) => {
        grouped.set(index, [])
    })

    // Build groupKey → tabIndex lookup
    const groupKeyToTab = new Map<string, number>()
    TAB_GROUPS.forEach((tab, index) => {
        groupKeyToTab.set(tab.groupKey, index)
    })

    // Alias legacy group keys to ADDONS tab for backward compatibility
    const addonsTabIndex = groupKeyToTab.get('ADDONS')
    if (addonsTabIndex !== undefined) {
        groupKeyToTab.set('OTHER_ADDONS', addonsTabIndex)
        groupKeyToTab.set('COMMERCIALS', addonsTabIndex)
    }

    for (const section of sections) {
        const tabIndex = section.group
            ? groupKeyToTab.get(section.group)
            : undefined
        if (tabIndex !== undefined) {
            const list = grouped.get(tabIndex) ?? []
            list.push(section)
            grouped.set(tabIndex, list)
        } else {
            ungrouped.push(section)
        }
    }

    // Sort each tab by sectionorder
    grouped.forEach((list, key) => {
        grouped.set(
            key,
            list.sort((a, b) => a.order - b.order)
        )
    })

    // Append ungrouped to first tab so no coverages are hidden
    if (ungrouped.length > 0) {
        const firstTab = grouped.get(0) ?? []
        grouped.set(0, [
            ...firstTab,
            ...ungrouped.sort((a, b) => a.order - b.order),
        ])
    }

    return grouped
}

export const CoverageConfigStep: React.FC<CoverageConfigStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly,
    activeSubStep = 0,
    onSubStepChange,
}) => {
    const { t } = useTranslation()

    // Local subtab state for when parent doesn't control tabs (e.g., review mode)
    const [localSubStep, setLocalSubStep] = useState(0)
    const currentSubStep = onSubStepChange ? activeSubStep : localSubStep
    const handleSubStepChange = onSubStepChange ?? setLocalSubStep

    const { getCoverageSections, config, checkFieldVisibility } =
        useProductConfig()

    // Get all coverage sections from API
    const allCoverageSections = getCoverageSections()
    const formValues = formData as unknown as Record<string, string>

    // Filter visible coverages based on:
    // 1. Keyword values: _FLAG must have 'Y' option (if options are defined)
    // 2. defaultuibehavior: HIDE = don't render the coverage card
    // 3. Field dependencies: checkFieldVisibility for the _FLAG keyword
    const coverageSections = useMemo(() => {
        if (!config) return allCoverageSections
        return allCoverageSections.filter((section) => {
            // If _FLAG has explicit keyword values, 'Y' must be among them
            const flagOptions = config.keywordValues[section.keyword] || []
            if (flagOptions.length > 0) {
                const hasYesOption = flagOptions.some(
                    (opt) =>
                        opt.keywordvalue?.toUpperCase() === 'Y' ||
                        opt.keywordvalue?.toUpperCase() === 'YES'
                )
                if (!hasYesOption) return false
            }
            // Respect defaultuibehavior: HIDE means don't show this coverage
            const flagKeyword = config.keywords.find(
                (k) => k.keyword === section.keyword
            )
            if (flagKeyword?.defaultuibehavior?.toUpperCase() === 'HIDE')
                return false
            // Respect field dependencies: if _FLAG is hidden by a dependency, hide the card
            if (!checkFieldVisibility(section.keyword, formValues)) return false
            return true
        })
    }, [allCoverageSections, config, formValues, checkFieldVisibility])

    // Memoized limit schema lookup — computed once per coverage section from product config keywords
    const limitSchemaMap = useMemo(() => {
        if (!config) return new Map<string, LimitListSchema | null>()
        const map = new Map<string, LimitListSchema | null>()
        for (const section of coverageSections) {
            map.set(
                section.code,
                parseLimitListSchema(
                    section.code,
                    config.keywords,
                    config.keywordValues
                )
            )
        }
        return map
    }, [config, coverageSections])

    const groupedCoverages = useMemo(
        () => groupCoveragesByTab(coverageSections),
        [coverageSections]
    )

    // Tab definitions with coverage counts
    const tabs = useMemo(() => {
        return TAB_GROUPS.map((group, index) => ({
            key: index,
            label: group.label,
            count: groupedCoverages.get(index)?.length ?? 0,
            enabledCount: (groupedCoverages.get(index) ?? []).filter(
                (s) => formValues[`${s.code}_FLAG`] === 'Y'
            ).length,
        }))
    }, [groupedCoverages, formValues])

    // Sub-tab navigation bar
    const tabNavigation = (
        <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-slate-700 -mx-1 px-1">
            {tabs.map((tab) => (
                <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSubStepChange(tab.key)}
                    className={clsx(
                        'relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                        currentSubStep === tab.key
                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                            : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-slate-600'
                    )}
                >
                    {tab.label}
                    {tab.count > 0 && (
                        <span
                            className={clsx(
                                'text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                                tab.enabledCount > 0
                                    ? 'bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300'
                                    : 'bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400'
                            )}
                        >
                            {tab.enabledCount > 0
                                ? `${tab.enabledCount}/${tab.count}`
                                : tab.count}
                        </span>
                    )}
                </button>
            ))}
        </div>
    )

    // Get the coverages for the active tab
    const activeCoverages = groupedCoverages.get(currentSubStep) ?? []
    const activeTabGroup = TAB_GROUPS[currentSubStep]

    // Build a stable fingerprint of _FLAG values to detect actual changes
    // This prevents infinite loops in the sync effect below
    const flagFingerprint = useMemo(() => {
        return allCoverageSections
            .map((s) => `${s.code}:${formValues[`${s.code}_FLAG`] ?? ''}`)
            .join(',')
    }, [allCoverageSections, formValues])

    // Sync coverageSections state from _FLAG values for save flow compatibility
    // Also auto-enables mandatory coverages that don't have a _FLAG value yet
    useEffect(() => {
        if (allCoverageSections.length === 0) return
        const currentSections = formData.coverageSections ?? {}
        const synced: Record<string, IGHICoverageSectionState> = {}
        let needsSync = false
        const flagUpdates: Record<string, string> = {}

        for (const section of allCoverageSections) {
            const flagKey = `${section.code}_FLAG`
            const flagValue = formValues[flagKey]
            const shouldBeEnabled = flagValue === 'Y'
            const isEnabled = currentSections[section.code]?.enabled ?? false

            // Force mandatory and defaultSelected coverages to be enabled — override even if getDefaultValues set 'N'
            if (
                (section.isMandatory || section.defaultSelected) &&
                flagValue !== 'Y'
            ) {
                flagUpdates[flagKey] = 'Y'
                synced[section.code] = {
                    enabled: true,
                    values: currentSections[section.code]?.values ?? {},
                }
                needsSync = true
                continue
            }

            synced[section.code] = {
                enabled: shouldBeEnabled,
                values: currentSections[section.code]?.values ?? {},
            }

            if (shouldBeEnabled !== isEnabled) {
                needsSync = true
            }
        }

        if (needsSync) {
            updateFormData({
                coverageSections: synced,
                ...flagUpdates,
            } as Partial<IGHIFormData>)
        }
        // flagFingerprint captures _FLAG changes without depending on full formData (avoids loops)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flagFingerprint, allCoverageSections])

    // Toggle a coverage section on/off — also sets the _FLAG field for API
    // Mandatory coverages cannot be disabled (guard against programmatic calls)
    const handleToggle = useCallback(
        (coverageCode: string, enabled: boolean) => {
            if (!enabled) {
                const section = allCoverageSections.find(
                    (s) => s.code === coverageCode
                )
                if (section?.isMandatory) return
            }
            const currentSections = formData.coverageSections ?? {}
            const currentState = currentSections[coverageCode] ?? {
                enabled: false,
                values: {},
            }

            const updatedSections: Record<string, IGHICoverageSectionState> = {
                ...currentSections,
                [coverageCode]: {
                    ...currentState,
                    enabled,
                },
            }

            // Set both the coverage section state AND the _FLAG keyword value
            const flagKeyword = `${coverageCode}_FLAG`
            updateFormData({
                coverageSections: updatedSections,
                [flagKeyword]: enabled ? 'Y' : 'N',
            } as Partial<IGHIFormData>)
        },
        [formData.coverageSections, updateFormData, allCoverageSections]
    )

    // Check if a coverage is enabled — derived from _FLAG keyword value in formData
    // _FLAG is set by: getDefaultValues() on init, server sync, or user toggle
    const isCoverageEnabled = useCallback(
        (coverageCode: string): boolean => {
            const flagKey = `${coverageCode}_FLAG`
            return formValues[flagKey] === 'Y'
        },
        [formValues]
    )

    // Empty state for tabs with no coverages
    if (activeCoverages.length === 0) {
        return (
            <div className="space-y-4">
                {!onSubStepChange && tabNavigation}
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-8">
                    <div className="flex flex-col items-center text-center">
                        <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-700 flex items-center justify-center mb-3">
                            <Shield className="w-5 h-5 text-gray-400 dark:text-slate-500" />
                        </div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
                            {t(
                                'ghi.coverageConfig.noCoveragesTitle',
                                'No Coverages'
                            )}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                            {t(
                                'ghi.coverageConfig.noCoverages',
                                'No coverage sections available for {{tab}}.',
                                { tab: activeTabGroup?.label ?? '' }
                            )}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    const enabledCount = activeCoverages.filter((s) =>
        isCoverageEnabled(s.code)
    ).length

    return (
        <div className="space-y-4">
            {/* Sub-tab navigation — hidden when parent controls tabs via onSubStepChange */}
            {!onSubStepChange && tabNavigation}

            {/* Tab header with description and enabled count */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                        {activeTabGroup?.label ??
                            t(
                                'ghi.coverageConfig.title',
                                'Coverage Configuration'
                            )}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {t(
                            'ghi.coverageConfig.description',
                            'Enable coverages and configure their parameters. Toggle a coverage to expand and set its fields.'
                        )}
                    </p>
                </div>
                {enabledCount > 0 && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-50 dark:bg-slate-700 border border-primary-200 dark:border-slate-600">
                        <Check className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                        <span className="text-xs font-medium text-primary-700 dark:text-primary-300">
                            {t(
                                'ghi.coverageConfig.enabledCount',
                                '{{count}} enabled',
                                {
                                    count: enabledCount,
                                }
                            )}
                        </span>
                    </div>
                )}
            </div>

            {/* Coverage cards */}
            <div className="space-y-2">
                {activeCoverages.map((section) => (
                    <CoverageCard
                        key={section.code}
                        section={section}
                        enabled={isCoverageEnabled(section.code)}
                        isMandatory={section.isMandatory}
                        onToggle={(enabled) =>
                            handleToggle(section.code, enabled)
                        }
                        formData={formData}
                        updateFormData={updateFormData}
                        errorFields={errorFields}
                        readOnly={readOnly}
                        limitSchema={limitSchemaMap.get(section.code)}
                    />
                ))}
            </div>
        </div>
    )
}

export default CoverageConfigStep
