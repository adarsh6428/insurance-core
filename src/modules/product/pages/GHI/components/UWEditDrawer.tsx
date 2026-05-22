import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { FormProvider, useForm, type DefaultValues } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import {
    UserCog,
    Users,
    Building2,
    Receipt,
    MapPin,
    Phone,
    Landmark,
    Settings,
    UsersRound,
    DollarSign,
    Shield,
    Check,
    ChevronDown,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import InformationSidebar from '@/components/ui/InformationSidebar'
import { SectionLoader } from '@/components/ui/loading'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/DynamicSectionRenderer'
import { DemographyTable } from '../NewBusiness/steps/components/DemographyTable'
import {
    LimitListEditor,
    parseLimitListSchema,
} from '../NewBusiness/steps/components/LimitListEditor'
import { DocumentsPanel } from '@/components/Documents/DocumentsPanel'
import type { LimitListSchema } from '../NewBusiness/steps/components/LimitListEditor'
import type { IDemographyRow } from '../types/ghi.types'
import type { EditDrawerType, IUWDemographyRow } from '../types/ghiUW.types'
import type { CoverageSectionConfig } from '@/services/productConfig/types'

// =============================================================================
// Types
// =============================================================================

interface UWEditDrawerProps {
    isOpen: boolean
    drawerType: EditDrawerType | null
    onClose: () => void
    productId: number
    lob: string
    sublob: string
    inputData: Record<string, unknown>
    demography?: IUWDemographyRow[]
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
    EditDrawerType,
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

const GROUP_EDIT_TAB_IDS = {
    rmImd: 'rmImd',
    client: 'client',
    documents: 'documents',
} as const

type GroupEditTabId =
    (typeof GROUP_EDIT_TAB_IDS)[keyof typeof GROUP_EDIT_TAB_IDS]

const INITIAL_TAB_FOR_TYPE: Record<string, GroupEditTabId> = {
    rmImd: 'rmImd',
    proposer: 'client',
}

// =============================================================================
// CoverageEditCard — reusable card for coverage editing in drawer
// =============================================================================

interface CoverageEditCardProps {
    section: CoverageSectionConfig
    enabled: boolean
    onToggle: (enabled: boolean) => void
    formValues: Record<string, string>
    onChange: (keyword: string, value: string) => void
    limitSchema: LimitListSchema | null
    limitValue: Record<string, unknown>[] | undefined
    onLimitChange: (entries: Record<string, unknown>[]) => void
    demography: Array<{
        fromAge: number
        toAge: number
        sumInsured: number
        countOfMembers: number
    }>
}

const CoverageEditCard: React.FC<CoverageEditCardProps> = ({
    section,
    enabled,
    onToggle,
    formValues,
    onChange,
    limitSchema,
    limitValue,
    onLimitChange,
    demography,
}) => {
    const [expanded, setExpanded] = useState(enabled)
    const hasContent = !!limitSchema || enabled

    useEffect(() => {
        if (enabled && hasContent) setExpanded(true)
    }, [enabled, hasContent])

    return (
        <div
            className={clsx(
                'rounded-lg border overflow-hidden transition-all duration-200',
                enabled
                    ? 'border-primary-300 dark:border-primary-500 shadow-sm'
                    : 'border-gray-200 dark:border-slate-700'
            )}
        >
            {/* Card header */}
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
                {hasContent && (
                    <ChevronDown
                        className={clsx(
                            'w-4 h-4 text-gray-400 dark:text-slate-500 transition-transform duration-200 flex-shrink-0',
                            expanded && 'rotate-180'
                        )}
                    />
                )}
            </div>

            {/* Expanded content */}
            {expanded && enabled && (
                <div className="px-4 pt-2 pb-3 bg-white dark:bg-slate-800 space-y-3">
                    <DynamicSectionRenderer
                        sections={['COVERAGE_DATA']}
                        coverageCode={section.code}
                        values={formValues}
                        onChange={onChange}
                        columns={3}
                        excludeKeywords={limitSchema?.allKeywords}
                    />

                    {limitSchema && (
                        <LimitListEditor
                            schema={limitSchema}
                            value={limitValue}
                            onChange={onLimitChange}
                            onFormDataChange={onChange}
                            demography={demography}
                            formData={formValues as Record<string, unknown>}
                        />
                    )}
                </div>
            )}
        </div>
    )
}

// =============================================================================
// UWEditDrawerContent (inner — uses ProductConfig context)
// =============================================================================

interface UWEditDrawerContentProps {
    drawerType: EditDrawerType
    productId: number
    lob: string
    sublob: string
    inputData: Record<string, unknown>
    demography?: IUWDemographyRow[]
    groupId?: string
    onSaveGroupAttribute: (
        items: Array<{ attributetype: string; data: Record<string, unknown> }>
    ) => Promise<void>
    onSavePlanInput: (data: Record<string, unknown>) => Promise<void>
    isSaving: boolean
    onClose: () => void
}

const UWEditDrawerContent: React.FC<UWEditDrawerContentProps> = ({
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

    // Internal tab state for group editing
    const [activeGroupTab, setActiveGroupTab] = useState<GroupEditTabId>(
        INITIAL_TAB_FOR_TYPE[drawerType] ?? 'rmImd'
    )

    // Load product config on mount
    useEffect(() => {
        if (productId && lob && sublob) {
            loadConfig(productId, lob, sublob)
        }
    }, [productId, lob, sublob, loadConfig])

    // Form values — flatten inputData to Record<string, string>
    const initialValues = useMemo(() => {
        const result: Record<string, string> = {}
        for (const [key, value] of Object.entries(inputData)) {
            if (value === null || value === undefined) continue
            // Flat arrays (multiselect like ["A","B"]) → comma-separated string
            // Skip arrays of objects (LIM_*_LIST) — handled by coverageLimits state
            if (Array.isArray(value)) {
                if (value.length > 0 && typeof value[0] !== 'object') {
                    result[key] = value.join(',')
                }
                continue
            }
            // Skip non-array objects (DEMOGRAPHYDETAILS etc.)
            if (typeof value === 'object') continue
            result[key] = String(value)
        }

        // Derive missing LIM_*_VARIAB from RULE_LIST dimension keys (coverage drawer only)
        if (drawerType === 'coverage') {
            for (const [key, value] of Object.entries(inputData)) {
                if (
                    !key.startsWith('LIM_') ||
                    !Array.isArray(value) ||
                    value.length === 0
                )
                    continue
                if (typeof value[0] !== 'object') continue

                // Top-level RULE_LIST: LIM_ROOMRENT_RULE_LIST → derive LIM_ROOMRENT_VARIAB
                if (key.endsWith('_RULE_LIST')) {
                    const prefix = key.replace('_RULE_LIST', '')
                    const variabKey = `${prefix}_VARIAB`
                    if (!result[variabKey]) {
                        const firstEntry = value[0] as Record<string, unknown>
                        const dims = Object.keys(firstEntry).filter(
                            (k) =>
                                !k.startsWith('LIM_') &&
                                !k.startsWith('DISPLAY_')
                        )
                        if (dims.length > 0) result[variabKey] = dims.join(',')
                    }
                    continue
                }

                // Nested RULE_LIST inside LIM_*_LIST: LIM_ROOMRENT_LIST[0].LIM_ROOMRENT_RULE_LIST
                if (key.endsWith('_LIST')) {
                    const coverCode = key.slice(4, -5) // LIM_ROOMRENT_LIST → ROOMRENT
                    const prefix = `LIM_${coverCode}`
                    const variabKey = `${prefix}_VARIAB`
                    if (result[variabKey]) continue

                    const firstListEntry = value[0] as Record<string, unknown>
                    const nestedRules = firstListEntry[`${prefix}_RULE_LIST`]
                    if (!Array.isArray(nestedRules) || nestedRules.length === 0)
                        continue

                    const firstRule = nestedRules[0] as Record<string, unknown>
                    const dims = Object.keys(firstRule).filter(
                        (k) =>
                            !k.startsWith('LIM_') && !k.startsWith('DISPLAY_')
                    )
                    if (dims.length > 0) result[variabKey] = dims.join(',')
                }
            }
        }

        return result
    }, [inputData, drawerType])

    const dynamicFormSchema = useMemo(
        () => z.record(z.string(), z.string()),
        []
    )

    type DynamicFormValues = z.infer<typeof dynamicFormSchema>

    const form = useForm<DynamicFormValues>({
        resolver: zodResolver(dynamicFormSchema),
        defaultValues: initialValues as DefaultValues<DynamicFormValues>,
    })

    const [formValues, setFormValues] =
        useState<Record<string, string>>(initialValues)

    // Re-initialize when inputData changes (e.g., drawer reopened with fresh data)
    useEffect(() => {
        form.reset(initialValues)
        setFormValues(initialValues)
    }, [form, initialValues])

    // Keep a stable "values" object for DynamicSectionRenderer dependencies/options.
    // We intentionally subscribe via watch(callback) rather than watch() with no args in render.
    useEffect(() => {
        const subscription = form.watch((values) => {
            setFormValues(values as Record<string, string>)
        })
        return () => subscription.unsubscribe()
    }, [form])

    const handleChange = useCallback(
        (keyword: string, value: string) => {
            form.setValue(keyword, value, {
                shouldDirty: true,
                shouldTouch: true,
            })
        },
        [form]
    )

    // Coverage limit list data (for coverage drawer — keyed by LIM_*_LIST)
    const [coverageLimits, setCoverageLimits] = useState<
        Record<string, unknown>
    >(() => {
        if (drawerType !== 'coverage') return {}
        const limData: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(inputData)) {
            if (
                key.startsWith('LIM_') &&
                key.endsWith('_LIST') &&
                Array.isArray(value)
            ) {
                limData[key] = value
            }
        }
        return limData
    })

    // Coverage sections from product config
    const coverageSections = useMemo<CoverageSectionConfig[]>(() => {
        if (drawerType !== 'coverage' || !config) return []
        return Object.values(config.coverageSections).sort(
            (a, b) => a.order - b.order
        )
    }, [drawerType, config])

    // Limit schemas per coverage
    const limitSchemas = useMemo<Map<string, LimitListSchema>>(() => {
        const map = new Map<string, LimitListSchema>()
        if (drawerType !== 'coverage' || !config) return map
        for (const section of coverageSections) {
            const schema = parseLimitListSchema(
                section.code,
                config.keywords,
                config.keywordValues
            )
            if (schema) map.set(section.code, schema)
        }
        return map
    }, [drawerType, config, coverageSections])

    // Demography rows for LimitListEditor
    const limitEditorDemography = useMemo(() => {
        if (!demography) return []
        return demography.map((d) => ({
            fromAge: d.fromAge,
            toAge: d.toAge,
            sumInsured: d.si,
            countOfMembers: d.count,
        }))
    }, [demography])

    // Handle coverage toggle (enable/disable)
    const handleCoverageToggle = useCallback(
        (code: string, enabled: boolean) => {
            form.setValue(`${code}_FLAG`, enabled ? 'Y' : 'N', {
                shouldDirty: true,
                shouldTouch: true,
            })
        },
        [form]
    )

    // Handle limit list change for a coverage
    const handleLimitListChange = useCallback(
        (apiKey: string, entries: Record<string, unknown>[]) => {
            setCoverageLimits((prev) => ({ ...prev, [apiKey]: entries }))
        },
        []
    )

    // Demography state
    const initialDemographyRows = useMemo<IDemographyRow[]>(() => {
        if (!demography) return []
        return demography.map((d) => ({
            fromAge: d.fromAge,
            toAge: d.toAge,
            sumInsured: d.si,
            countOfMembers: d.count,
        }))
    }, [demography])

    const [demographyRows, setDemographyRows] = useState<IDemographyRow[]>(
        initialDemographyRows
    )

    useEffect(() => {
        setDemographyRows(initialDemographyRows)
    }, [initialDemographyRows])

    // SI levels for demography table
    const siLevels = useMemo(() => {
        if (!demography || demography.length === 0) return []
        return Array.from(new Set(demography.map((d) => d.si)))
            .filter((s) => s > 0)
            .sort((a, b) => a - b)
    }, [demography])

    // Get changed fields only (compare with initial)
    const getChangedValues = useCallback((): Record<string, unknown> => {
        const changed: Record<string, unknown> = {}
        const values = form.getValues()
        for (const [key, value] of Object.entries(values)) {
            if (String(initialValues[key] ?? '') !== value) {
                changed[key] = value
            }
        }
        return changed
    }, [form, initialValues])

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
                // Send ALL form values (complete data for merge into RISKPAGE)
                await onSavePlanInput({ ...form.getValues() })
                break
            }
            case 'demography': {
                const demographyDetails = demographyRows.map((row) => ({
                    SIDEMOGRAPHY: String(row.sumInsured),
                    FROMAGEDEMOGRAPHY: String(row.fromAge),
                    TOAGEDEMOGRAPHY: String(row.toAge),
                    COUNTOFMEMBERS: String(row.countOfMembers),
                }))
                await onSavePlanInput({ DEMOGRAPHYDETAILS: demographyDetails })
                break
            }
            case 'coverage': {
                // Send ALL form values + limit lists (complete COVERSECTION data, matching NB pattern)
                const payload: Record<string, unknown> = { ...form.getValues() }
                for (const [key, value] of Object.entries(coverageLimits)) {
                    payload[key] = value
                }
                await onSavePlanInput(payload)
                break
            }
        }
    }, [
        drawerType,
        getChangedValues,
        onSaveGroupAttribute,
        onSavePlanInput,
        form,
        demographyRows,
        coverageLimits,
        onClose,
    ])

    // Show loader while config loads (not needed for demography)
    if (drawerType !== 'demography' && isConfigLoading && !config) {
        return <SectionLoader size="md" padding="md" />
    }

    // Common props for DynamicSectionRenderer
    const sectionProps = {
        values: formValues,
        onChange: handleChange,
        columns: 3 as const,
    }

    return (
        <FormProvider {...form}>
            <div className="flex flex-col h-full">
                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4">
                    {/* ── Group Edit (proposer / rmImd) — tabbed NB-like structure ── */}
                    {isGroupEdit && (
                        <div className="space-y-4">
                            {/* Tab navigation */}
                            <Tabs
                                tabs={[
                                    {
                                        id: GROUP_EDIT_TAB_IDS.rmImd,
                                        label: t('ghi.steps.rmImd', 'RM / IMD'),
                                    },
                                    {
                                        id: GROUP_EDIT_TAB_IDS.client,
                                        label: t(
                                            'ghi.steps.client',
                                            'Client Details'
                                        ),
                                    },
                                    {
                                        id: GROUP_EDIT_TAB_IDS.documents,
                                        label: t(
                                            'ghi.steps.documents',
                                            'Documents'
                                        ),
                                    },
                                ]}
                                activeTab={activeGroupTab}
                                onChange={(id) =>
                                    setActiveGroupTab(id as GroupEditTabId)
                                }
                                variant="underline"
                            />

                            {/* Tab: RM / IMD */}
                            {activeGroupTab === GROUP_EDIT_TAB_IDS.rmImd && (
                                <div className="space-y-4">
                                    <Section
                                        icon={<UserCog />}
                                        title={t(
                                            'ghi.proposer.rmTitle',
                                            'RM Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.rmSubtitle',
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
                                            'ghi.proposer.imdTitle',
                                            'IMD Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.imdSubtitle',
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

                            {/* Tab: Client Details */}
                            {activeGroupTab === GROUP_EDIT_TAB_IDS.client && (
                                <div className="space-y-4">
                                    <Section
                                        icon={<Building2 />}
                                        title={t(
                                            'ghi.proposer.clientTitle',
                                            'Client Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.clientSubtitle',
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
                                            'ghi.proposer.gstTitle',
                                            'GST Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.gstSubtitle',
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
                                            'ghi.proposer.addressTitle',
                                            'Address Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.addressSubtitle',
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
                                            'ghi.proposer.contactTitle',
                                            'Contact Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.contactSubtitle',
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
                                            'ghi.proposer.bankingTitle',
                                            'Banking Details'
                                        )}
                                        subtitle={t(
                                            'ghi.proposer.bankingSubtitle',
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

                            {/* Tab: Documents */}
                            {activeGroupTab === GROUP_EDIT_TAB_IDS.documents &&
                                groupId && (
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

                    {/* ── Policy Config — NB PlansManagerStep sections ── */}
                    {drawerType === 'policyConfig' && (
                        <div className="space-y-4">
                            <Section
                                icon={<Settings />}
                                title={t(
                                    'ghi.policyConfig.title',
                                    'Policy Configuration'
                                )}
                                subtitle={t(
                                    'ghi.policyConfig.subtitle',
                                    'Policy dates and type settings'
                                )}
                            >
                                <DynamicSectionRenderer
                                    sections={['POLICYCONFIG']}
                                    {...sectionProps}
                                />
                            </Section>

                            <Section
                                icon={<UsersRound />}
                                title={t(
                                    'ghi.familyConfig.title',
                                    'Family Structure'
                                )}
                                subtitle={t(
                                    'ghi.familyConfig.subtitle',
                                    'Family definition and member counts'
                                )}
                            >
                                <DynamicSectionRenderer
                                    sections={['FAMILYCONFIG']}
                                    {...sectionProps}
                                />
                            </Section>

                            <Section
                                icon={<DollarSign />}
                                title={t(
                                    'ghi.siConfig.title',
                                    'SI Configuration'
                                )}
                                subtitle={t(
                                    'ghi.siConfig.subtitle',
                                    'Sum insured slabs and rating basis'
                                )}
                            >
                                <DynamicSectionRenderer
                                    sections={['SICONFIG']}
                                    {...sectionProps}
                                />
                            </Section>
                        </div>
                    )}

                    {/* ── Demography ── */}
                    {drawerType === 'demography' && (
                        <DemographyTable
                            rows={demographyRows}
                            siLevels={siLevels}
                            onChange={setDemographyRows}
                        />
                    )}

                    {/* ── Coverage Configuration ── */}
                    {drawerType === 'coverage' && (
                        <div className="space-y-3">
                            {coverageSections.map((section) => {
                                const isCoverageEnabled =
                                    formValues[`${section.code}_FLAG`] === 'Y'
                                const schema = limitSchemas.get(section.code)
                                const limApiKey =
                                    schema?.apiKey || `LIM_${section.code}_LIST`
                                const limValue = coverageLimits[limApiKey] as
                                    | Record<string, unknown>[]
                                    | undefined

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
                                        limitSchema={schema ?? null}
                                        limitValue={limValue}
                                        onLimitChange={(entries) =>
                                            handleLimitListChange(
                                                limApiKey,
                                                entries
                                            )
                                        }
                                        demography={limitEditorDemography}
                                    />
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Footer with Save button (not shown on Documents tab) */}
                {!(
                    isGroupEdit &&
                    activeGroupTab === GROUP_EDIT_TAB_IDS.documents
                ) && (
                    <div className="border-t border-slate-200 dark:border-slate-700 p-4">
                        <Button
                            variant="primary"
                            onClick={handleSave}
                            loading={isSaving}
                            className="w-full"
                        >
                            {isSaving
                                ? t('common.saving', 'Saving...')
                                : t('common.save', 'Save')}
                        </Button>
                    </div>
                )}
            </div>
        </FormProvider>
    )
}

// =============================================================================
// Component (outer — wraps with ProductConfigProvider)
// =============================================================================

export const UWEditDrawer: React.FC<UWEditDrawerProps> = ({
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
