import clsx from 'clsx'
import {
    Loader2,
    UserCog,
    Users,
    Building2,
    Receipt,
    MapPin,
    Phone,
    Landmark,
    Settings,
    DollarSign,
    Shield,
    Check,
    ChevronDown,
    Briefcase,
} from 'lucide-react'
import React, { useState, useEffect, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { DocumentsPanel } from '@/components/Documents/DocumentsPanel'
import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/DynamicSectionRenderer'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { SectionLoader } from '@/components/ui/loading'
import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import type { CoverageSectionConfig } from '@/services/productConfig/types'

import type {
    IGTLUWDemographyRow,
    GTLEditDrawerType,
} from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWEditDrawerProps {
    isOpen: boolean
    drawerType: GTLEditDrawerType | null
    onClose: () => void
    productId: number
    lob: string
    sublob: string
    inputData: Record<string, unknown>
    demography?: IGTLUWDemographyRow[]
    groupId?: string
    onSaveGroupAttribute: (
        items: Array<{ attributetype: string; data: Record<string, unknown> }>
    ) => Promise<void>
    onSavePlanInput: (data: Record<string, unknown>) => Promise<void>
    isSaving: boolean
}

// =============================================================================
// Constants
// =============================================================================

const DRAWER_CONFIG: Record<
    GTLEditDrawerType,
    { title: string; size: 'default' | 'lg' | 'xl' | '2xl' }
> = {
    proposer: { title: 'Edit Group Details', size: '2xl' },
    rmImd: { title: 'Edit Group Details', size: '2xl' },
    policyConfig: { title: 'Edit Policy Configuration', size: '2xl' },
    demography: { title: 'Edit Demography', size: 'xl' },
    coverage: { title: 'Edit Coverage Configuration', size: '2xl' },
}

const GROUP_ATTRIBUTE_TYPES = [
    'RMDETAIL',
    'IMDDETAIL',
    'CLIENTDETAIL',
    'GSTDETAIL',
    'ADDRESSDETAIL',
    'CONTACTDETAIL',
    'BANKINGDETAIL',
]

interface IGroupEditTab {
    key: number
    labelKey: string
    labelDefault: string
}

const GROUP_EDIT_TABS: IGroupEditTab[] = [
    { key: 0, labelKey: 'gtl.steps.rmImd', labelDefault: 'RM / IMD' },
    { key: 1, labelKey: 'gtl.steps.client', labelDefault: 'Client Details' },
    { key: 2, labelKey: 'gtl.steps.documents', labelDefault: 'Documents' },
]

const INITIAL_TAB_FOR_TYPE: Record<string, number> = {
    rmImd: 0,
    proposer: 1,
}

// =============================================================================
// CoverageEditCard
// =============================================================================

interface ICoverageEditCardProps {
    section: CoverageSectionConfig
    enabled: boolean
    onToggle: (enabled: boolean) => void
    formValues: Record<string, string>
    onChange: (keyword: string, value: string) => void
}

const CoverageEditCard: React.FC<ICoverageEditCardProps> = ({
    section,
    enabled,
    onToggle,
    formValues,
    onChange,
}) => {
    const [expanded, setExpanded] = useState(enabled)

    useEffect(() => {
        if (enabled) setExpanded(true)
    }, [enabled])

    return (
        <div
            className={clsx(
                'rounded-lg border overflow-hidden transition-all duration-200',
                enabled
                    ? 'border-primary-300 dark:border-primary-500 shadow-sm'
                    : 'border-gray-200 dark:border-slate-700'
            )}
        >
            <div
                className={clsx(
                    'flex items-center justify-between px-3 py-2.5 select-none cursor-pointer transition-colors duration-150',
                    enabled
                        ? 'bg-primary-50 dark:bg-slate-700'
                        : 'bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-750'
                )}
                onClick={() => setExpanded(!expanded)}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        role="checkbox"
                        aria-checked={enabled}
                        tabIndex={0}
                        onClick={(e) => {
                            e.stopPropagation()
                            if (!section.isMandatory) onToggle(!enabled)
                        }}
                        onKeyDown={(e) => {
                            if (e.key === ' ' || e.key === 'Enter') {
                                e.preventDefault()
                                e.stopPropagation()
                                if (!section.isMandatory) onToggle(!enabled)
                            }
                        }}
                        className={clsx(
                            'flex items-center justify-center w-5 h-5 rounded border-2 flex-shrink-0 transition-all duration-150',
                            enabled
                                ? 'bg-primary-500 border-primary-500 text-white'
                                : 'border-gray-300 dark:border-slate-500 bg-white dark:bg-slate-800',
                            !section.isMandatory &&
                                'cursor-pointer hover:border-primary-400 dark:hover:border-primary-500'
                        )}
                    >
                        {enabled && (
                            <Check className="w-3 h-3" strokeWidth={3} />
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-primary-500 dark:text-primary-400" />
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
                        {section.isMandatory && (
                            <span className="text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-primary-100 dark:bg-slate-600 text-primary-700 dark:text-primary-300 flex-shrink-0">
                                Required
                            </span>
                        )}
                    </div>
                </div>
                <ChevronDown
                    className={clsx(
                        'w-4 h-4 text-gray-400 dark:text-slate-500 transition-transform duration-200 flex-shrink-0',
                        expanded && 'rotate-180'
                    )}
                />
            </div>

            {expanded && enabled && (
                <div className="px-4 pt-2 pb-3 bg-white dark:bg-slate-800 space-y-3">
                    <DynamicSectionRenderer
                        sections={['COVERAGE_DATA']}
                        coverageCode={section.code}
                        values={formValues}
                        onChange={onChange}
                        columns={3}
                    />
                </div>
            )}
        </div>
    )
}

// =============================================================================
// UWEditDrawerContent (inner)
// =============================================================================

interface IUWEditDrawerContentProps {
    drawerType: GTLEditDrawerType
    productId: number
    lob: string
    sublob: string
    inputData: Record<string, unknown>
    demography?: IGTLUWDemographyRow[]
    groupId?: string
    onSaveGroupAttribute: (
        items: Array<{ attributetype: string; data: Record<string, unknown> }>
    ) => Promise<void>
    onSavePlanInput: (data: Record<string, unknown>) => Promise<void>
    isSaving: boolean
    onClose: () => void
}

const UWEditDrawerContent: React.FC<IUWEditDrawerContentProps> = ({
    drawerType,
    productId,
    lob,
    sublob,
    inputData,
    demography,
    groupId,
    onSaveGroupAttribute,
    onSavePlanInput,
    isSaving,
    onClose,
}) => {
    const { t } = useTranslation()
    const { config, loadConfig, loading: isConfigLoading } = useProductConfig()

    const isGroupEdit = drawerType === 'proposer' || drawerType === 'rmImd'

    const [activeGroupTab, setActiveGroupTab] = useState(
        INITIAL_TAB_FOR_TYPE[drawerType] ?? 0
    )

    useEffect(() => {
        if (productId && lob && sublob) {
            loadConfig(productId, lob, sublob)
        }
    }, [productId, lob, sublob, loadConfig])

    // Flatten inputData into form values
    const initialValues = useMemo(() => {
        const result: Record<string, string> = {}
        for (const [key, value] of Object.entries(inputData)) {
            if (value === null || value === undefined) continue
            if (Array.isArray(value)) {
                if (value.length > 0 && typeof value[0] !== 'object') {
                    result[key] = value.join(',')
                }
                continue
            }
            if (typeof value === 'object') continue
            result[key] = String(value)
        }
        return result
    }, [inputData])

    const [formValues, setFormValues] =
        useState<Record<string, string>>(initialValues)

    useEffect(() => {
        setFormValues(initialValues)
    }, [initialValues])

    const handleChange = useCallback((keyword: string, value: string) => {
        setFormValues((prev) => ({ ...prev, [keyword]: value }))
    }, [])

    // Coverage sections
    const coverageSections = useMemo<CoverageSectionConfig[]>(() => {
        if (drawerType !== 'coverage' || !config) return []
        return Object.values(config.coverageSections).sort(
            (a, b) => a.order - b.order
        )
    }, [drawerType, config])

    const handleCoverageToggle = useCallback(
        (code: string, enabled: boolean) => {
            setFormValues((prev) => ({
                ...prev,
                [`${code}_FLAG`]: enabled ? 'Y' : 'N',
            }))
        },
        []
    )

    // Demography state for editing
    const initialDemographyRows = useMemo(() => {
        if (!demography) return []
        return demography.map((d) => ({
            fromAge: d.fromAge,
            toAge: d.toAge,
            sumAssured: d.sumAssured,
            countOfMembers: d.count,
            occupationClass: d.occupationClass,
        }))
    }, [demography])

    const [demographyRows, setDemographyRows] = useState(initialDemographyRows)

    useEffect(() => {
        setDemographyRows(initialDemographyRows)
    }, [initialDemographyRows])

    // Changed fields
    const getChangedValues = useCallback((): Record<string, unknown> => {
        const changed: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(formValues)) {
            if (String(initialValues[key] ?? '') !== value) {
                changed[key] = value
            }
        }
        return changed
    }, [formValues, initialValues])

    // Save handler
    const handleSave = useCallback(async () => {
        switch (drawerType) {
            case 'proposer':
            case 'rmImd': {
                const changedValues = getChangedValues()
                if (Object.keys(changedValues).length === 0) {
                    onClose()
                    return
                }
                await onSaveGroupAttribute(
                    GROUP_ATTRIBUTE_TYPES.map((type) => ({
                        attributetype: type,
                        data: changedValues,
                    }))
                )
                break
            }
            case 'policyConfig': {
                await onSavePlanInput({ ...formValues })
                break
            }
            case 'demography': {
                const demographyDetails = demographyRows.map((row) => ({
                    SADEMOGRAPHY: String(row.sumAssured),
                    FROMAGEDEMOGRAPHY: String(row.fromAge),
                    TOAGEDEMOGRAPHY: String(row.toAge),
                    COUNTOFMEMBERS: String(row.countOfMembers),
                    OCCUPATIONCLASS: row.occupationClass || '',
                }))
                await onSavePlanInput({ DEMOGRAPHYDETAILS: demographyDetails })
                break
            }
            case 'coverage': {
                await onSavePlanInput({ ...formValues })
                break
            }
        }
    }, [
        drawerType,
        getChangedValues,
        onSaveGroupAttribute,
        onSavePlanInput,
        formValues,
        demographyRows,
        onClose,
    ])

    if (drawerType !== 'demography' && isConfigLoading && !config) {
        return <SectionLoader size="md" padding="md" />
    }

    const sectionProps = {
        values: formValues,
        onChange: handleChange,
        columns: 3 as const,
    }

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4">
                {/* Group Edit (proposer / rmImd) */}
                {isGroupEdit && (
                    <div className="space-y-4">
                        <div className="flex gap-1 border-b border-slate-200 dark:border-slate-700">
                            {GROUP_EDIT_TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveGroupTab(tab.key)}
                                    className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                                        activeGroupTab === tab.key
                                            ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                                    }`}
                                >
                                    {t(tab.labelKey, tab.labelDefault)}
                                </button>
                            ))}
                        </div>

                        {activeGroupTab === 0 && (
                            <div className="space-y-4">
                                <Section
                                    icon={<UserCog />}
                                    title={t(
                                        'gtl.proposer.rmTitle',
                                        'RM Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.rmSubtitle',
                                        'Relationship manager information'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['RMDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                                <Section
                                    icon={<Users />}
                                    title={t(
                                        'gtl.proposer.imdTitle',
                                        'IMD Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.imdSubtitle',
                                        'Intermediary details'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['IMDDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                            </div>
                        )}

                        {activeGroupTab === 1 && (
                            <div className="space-y-4">
                                <Section
                                    icon={<Building2 />}
                                    title={t(
                                        'gtl.proposer.clientTitle',
                                        'Client Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.clientSubtitle',
                                        'Company and proposer information'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['CLIENTDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                                <Section
                                    icon={<Receipt />}
                                    title={t(
                                        'gtl.proposer.gstTitle',
                                        'GST Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.gstSubtitle',
                                        'Tax registration and exemption'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['GSTDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                                <Section
                                    icon={<MapPin />}
                                    title={t(
                                        'gtl.proposer.addressTitle',
                                        'Address Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.addressSubtitle',
                                        'Registered address'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['ADDRESSDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                                <Section
                                    icon={<Phone />}
                                    title={t(
                                        'gtl.proposer.contactTitle',
                                        'Contact Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.contactSubtitle',
                                        'Contact persons'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['CONTACTDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                                <Section
                                    icon={<Landmark />}
                                    title={t(
                                        'gtl.proposer.bankingTitle',
                                        'Banking Details'
                                    )}
                                    subtitle={t(
                                        'gtl.proposer.bankingSubtitle',
                                        'Bank account information'
                                    )}
                                >
                                    <DynamicSectionRenderer
                                        sections={['BANKINGDETAIL']}
                                        {...sectionProps}
                                    />
                                </Section>
                            </div>
                        )}

                        {activeGroupTab === 2 && groupId && (
                            <DocumentsPanel
                                referenceIdKey="quotationid"
                                referenceIdValue={groupId}
                                compact
                                collapsible
                                defaultExpanded
                            />
                        )}
                    </div>
                )}

                {/* Policy Config */}
                {drawerType === 'policyConfig' && (
                    <div className="space-y-4">
                        <Section
                            icon={<Settings />}
                            title={t(
                                'gtl.policyConfig.title',
                                'Policy Configuration'
                            )}
                            subtitle={t(
                                'gtl.policyConfig.subtitle',
                                'Policy dates and type settings'
                            )}
                        >
                            <DynamicSectionRenderer
                                sections={['POLICYCONFIG']}
                                {...sectionProps}
                            />
                        </Section>
                        <Section
                            icon={<DollarSign />}
                            title={t('gtl.saConfig.title', 'SA Configuration')}
                            subtitle={t(
                                'gtl.saConfig.subtitle',
                                'Sum assured type and slabs'
                            )}
                        >
                            <DynamicSectionRenderer
                                sections={['SACONFIG']}
                                {...sectionProps}
                            />
                        </Section>
                        <Section
                            icon={<Briefcase />}
                            title={t(
                                'gtl.occupationConfig.title',
                                'Occupation Configuration'
                            )}
                            subtitle={t(
                                'gtl.occupationConfig.subtitle',
                                'Occupation class and loading settings'
                            )}
                        >
                            <DynamicSectionRenderer
                                sections={['OCCUPATIONCONFIG']}
                                {...sectionProps}
                            />
                        </Section>
                    </div>
                )}

                {/* Demography */}
                {drawerType === 'demography' && (
                    <div className="space-y-4">
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {t(
                                'gtl.uw.editDemographyHint',
                                'Edit age-band counts and occupation class assignments below.'
                            )}
                        </p>
                        <div className="overflow-hidden rounded-xl border border-slate-200/60 dark:border-slate-700/60">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-xs font-semibold uppercase tracking-wider text-white bg-gradient-to-r from-primary-600 to-primary-700">
                                        <th className="px-4 py-3">Age Band</th>
                                        <th className="px-4 py-3 text-right">
                                            Sum Assured
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Count
                                        </th>
                                        <th className="px-4 py-3">
                                            Occupation Class
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {demographyRows.map((row, idx) => (
                                        <tr
                                            key={`${row.fromAge}-${row.toAge}-${idx}`}
                                            className="border-b border-slate-100 dark:border-slate-700/50 last:border-0"
                                        >
                                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                                                {row.fromAge} \u2013 {row.toAge}{' '}
                                                yrs
                                            </td>
                                            <td className="px-4 py-2.5 text-right">
                                                <input
                                                    type="number"
                                                    value={row.sumAssured}
                                                    onChange={(e) => {
                                                        const val =
                                                            parseFloat(
                                                                e.target.value
                                                            ) || 0
                                                        setDemographyRows(
                                                            (prev) =>
                                                                prev.map(
                                                                    (r, i) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...r,
                                                                                  sumAssured:
                                                                                      val,
                                                                              }
                                                                            : r
                                                                )
                                                        )
                                                    }}
                                                    className="w-28 px-2 py-1 text-xs text-right rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                                                />
                                            </td>
                                            <td className="px-4 py-2.5 text-right">
                                                <input
                                                    type="number"
                                                    value={row.countOfMembers}
                                                    onChange={(e) => {
                                                        const val =
                                                            parseInt(
                                                                e.target.value
                                                            ) || 0
                                                        setDemographyRows(
                                                            (prev) =>
                                                                prev.map(
                                                                    (r, i) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...r,
                                                                                  countOfMembers:
                                                                                      val,
                                                                              }
                                                                            : r
                                                                )
                                                        )
                                                    }}
                                                    className="w-20 px-2 py-1 text-xs text-right rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                                                />
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <select
                                                    value={
                                                        row.occupationClass ||
                                                        ''
                                                    }
                                                    onChange={(e) => {
                                                        setDemographyRows(
                                                            (prev) =>
                                                                prev.map(
                                                                    (r, i) =>
                                                                        i ===
                                                                        idx
                                                                            ? {
                                                                                  ...r,
                                                                                  occupationClass:
                                                                                      e
                                                                                          .target
                                                                                          .value,
                                                                              }
                                                                            : r
                                                                )
                                                        )
                                                    }}
                                                    className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                                                >
                                                    <option value="">
                                                        All Classes
                                                    </option>
                                                    <option value="CLASS1">
                                                        Class I
                                                    </option>
                                                    <option value="CLASS2">
                                                        Class II
                                                    </option>
                                                    <option value="CLASS3">
                                                        Class III
                                                    </option>
                                                    <option value="CLASS4">
                                                        Class IV
                                                    </option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Coverage */}
                {drawerType === 'coverage' && (
                    <div className="space-y-3">
                        {coverageSections.map((section) => {
                            const isCoverageEnabled =
                                formValues[`${section.code}_FLAG`] === 'Y'
                            return (
                                <CoverageEditCard
                                    key={section.code}
                                    section={section}
                                    enabled={isCoverageEnabled}
                                    onToggle={(enabled) =>
                                        handleCoverageToggle(
                                            section.code,
                                            enabled
                                        )
                                    }
                                    formValues={formValues}
                                    onChange={handleChange}
                                />
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Footer */}
            {!(isGroupEdit && activeGroupTab === 2) && (
                <div className="border-t border-slate-200 dark:border-slate-700 p-4">
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={isSaving}
                        loadingText={t('common.saving', 'Saving...')}
                        className="w-full!"
                    >
                        {t('common.save', 'Save')}
                    </Button>
                </div>
            )}
        </div>
    )
}

// =============================================================================
// Component (outer)
// =============================================================================

export const UWEditDrawer: React.FC<IUWEditDrawerProps> = ({
    isOpen,
    drawerType,
    onClose,
    productId,
    lob,
    sublob,
    inputData,
    demography,
    groupId,
    onSaveGroupAttribute,
    onSavePlanInput,
    isSaving,
}) => {
    const config = drawerType
        ? DRAWER_CONFIG[drawerType]
        : { title: '', size: 'default' as const }

    return (
        <InformationSidebar
            isOpen={isOpen}
            onClose={onClose}
            title={config.title}
            size={config.size}
        >
            {drawerType && isOpen && (
                <ProductConfigProvider>
                    <UWEditDrawerContent
                        drawerType={drawerType}
                        productId={productId}
                        lob={lob}
                        sublob={sublob}
                        inputData={inputData}
                        demography={demography}
                        groupId={groupId}
                        onSaveGroupAttribute={onSaveGroupAttribute}
                        onSavePlanInput={onSavePlanInput}
                        isSaving={isSaving}
                        onClose={onClose}
                    />
                </ProductConfigProvider>
            )}
        </InformationSidebar>
    )
}
