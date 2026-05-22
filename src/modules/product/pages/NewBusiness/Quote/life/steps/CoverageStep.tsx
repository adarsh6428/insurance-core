/**
 * CoverageStep - Coverage/Investment selection for Life LOB
 *
 * ARCHITECTURE:
 * - Tabbed interface: Coverage | Fund (linked products: ULIP, ILAP) | Riders
 * - Tab visibility driven by sub-LOB config (lifeConfig.ts)
 * - Uses DynamicSectionRenderer for dynamic field rendering
 * - Section names from API:
 *   - COVERAGESECTION - Basic coverage details
 *   - ADDITIONALSECTION - Additional/Channel details (generic section)
 *   - PREMIUMSECTION - Premium options
 *   - INVESTMENTSECTION - Investment options (linked products)
 *   - FUNDSTRATEGY - Fund allocation (linked products)
 *   - FUNDVALUE - Fund value details (linked products)
 *   - RIDERS - Riders/Add-on benefits
 * - All fields come dynamically from GetProductInitialData API
 * - NO HARDCODED FIELDS - everything from API
 */
import React, { useState, useMemo, useCallback } from 'react'
import {
    Shield,
    TrendingUp,
    DollarSign,
    Plus,
    Target,
    Coins,
    Check,
    Settings2,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { useProductConfig } from '@/context/ProductConfigContext'
import { TabButton } from '@/components/ui'
import {
    Section,
    StepHeader,
    DynamicSectionRenderer,
    ConfigLoadingSpinner,
} from '../../../Shared/components'
import { useStepFieldHandler } from '../../../Shared/hooks'
import type { LifeFormData } from '../../../Shared/types'
import { hasFundAllocation } from '../../../Shared/config/lifeConfig'
import { FundAllocationCards } from './FundAllocationCards'

// Section names from API
const COVERAGE_SECTION = 'COVERAGESECTION'
const ADDITIONAL_SECTION = 'ADDITIONALSECTION'
const INVESTMENT_SECTION = 'INVESTMENTSECTION'
const FUND_ALLOCATION_SECTION = 'FUNDSTRATEGY'
const PREMIUM_SECTION = 'PREMIUMSECTION'
const RIDERS_SECTION = 'RIDERS'

// Tab identifiers
type TabId = 'coverage' | 'fund' | 'riders'

interface CoverageStepProps {
    formData?: LifeFormData
    updateFormData?: (updates: Partial<LifeFormData>) => void
    errorFields?: Set<string>
    readOnly?: boolean
    /** SubLOB code to determine sub-LOB-specific features (e.g., fund allocation for ULIP/ILAP) */
    sublob?: string
    /**
     * Active sub-step index (controlled by wizard).
     * If undefined, component manages its own tab state (uncontrolled mode).
     * If defined, tab state is controlled by the wizard via Next/Previous buttons.
     */
    activeSubStep?: number
    /** Callback to sync tab clicks with wizard's subStep state */
    onSubStepChange?: (subStep: number) => void
}

export const CoverageStep: React.FC<CoverageStepProps> = ({
    formData,
    updateFormData,
    errorFields,
    readOnly = false,
    sublob,
    activeSubStep,
    onSubStepChange,
}) => {
    const { t } = useTranslation()
    const { config, getSectionFields, getKeywordOptions } = useProductConfig()
    // Local state for uncontrolled mode (when activeSubStep is undefined) — UI-only, not form state
    const [localActiveTab, setLocalActiveTab] = useState<TabId>('coverage')

    // Get fund strategy field from section (first field with options in FUNDSTRATEGY section)
    const fundStrategyField = useMemo(() => {
        const fields = getSectionFields(FUND_ALLOCATION_SECTION)
        return fields.find((f) => f.keyword) || null
    }, [getSectionFields])

    // Get fund strategy options for card selector
    const fundStrategyOptions = useMemo(() => {
        if (!fundStrategyField) return []
        return getKeywordOptions(fundStrategyField.keyword)
    }, [fundStrategyField, getKeywordOptions])

    // Props mode — receives formData from CRC QuotationWizard's renderStep
    const { handleFieldChange, values } = useStepFieldHandler({
        formData,
        updateFormData,
        errorFields,
        readOnly,
    })

    // Check if this sub-LOB has fund allocation (linked products: ULIP, ILAP)
    const hasFunds = hasFundAllocation(sublob)

    // Check if product has riders from API
    const hasRiders = (config?.riders?.length ?? 0) > 0

    // Get fields from API sections
    const coverageFields = useMemo(
        () => getSectionFields(COVERAGE_SECTION),
        [getSectionFields]
    )
    const additionalFields = useMemo(
        () => getSectionFields(ADDITIONAL_SECTION),
        [getSectionFields]
    )
    const premiumFields = useMemo(
        () => getSectionFields(PREMIUM_SECTION),
        [getSectionFields]
    )
    const investmentFields = useMemo(
        () => getSectionFields(INVESTMENT_SECTION),
        [getSectionFields]
    )
    const ridersFields = useMemo(
        () => getSectionFields(RIDERS_SECTION),
        [getSectionFields]
    )

    const hasCoverageFields = coverageFields.length > 0
    const hasAdditionalFields = additionalFields.length > 0
    const hasPremiumFields = premiumFields.length > 0
    const hasInvestmentFields = investmentFields.length > 0
    const hasRidersFields = ridersFields.length > 0

    // Define available tabs
    const tabs = useMemo(() => {
        const tabList: { id: TabId; label: string; icon: React.ReactNode }[] = [
            {
                id: 'coverage',
                label: t('steps.coverage.tabs.coverage', 'Coverage'),
                icon: <Shield className="w-4 h-4" />,
            },
        ]

        // Fund tab only for linked products (ULIP, ILAP)
        if (hasFunds) {
            tabList.push({
                id: 'fund',
                label: t('steps.coverage.tabs.fund', 'Fund Allocation'),
                icon: <Target className="w-4 h-4" />,
            })
        }

        // Riders tab only when product has riders
        if (hasRiders) {
            tabList.push({
                id: 'riders',
                label: t('steps.coverage.tabs.riders', 'Riders'),
                icon: <Plus className="w-4 h-4" />,
            })
        }

        return tabList
    }, [hasFunds, hasRiders, t])

    /**
     * Determine active tab from wizard's activeSubStep (controlled) or local state (uncontrolled)
     * - Controlled mode: wizard manages tab navigation via Next/Prev buttons
     * - Uncontrolled mode: component manages its own tab state
     */
    const activeTab = useMemo(() => {
        if (activeSubStep !== undefined && tabs.length > 0) {
            // Controlled mode: derive tab from wizard's subStep, clamped to available tabs
            const clampedIndex = Math.max(
                0,
                Math.min(activeSubStep, tabs.length - 1)
            )
            return tabs[clampedIndex].id
        }
        // Uncontrolled mode: use local state
        return localActiveTab
    }, [activeSubStep, tabs, localActiveTab])

    /**
     * Tab click handler - syncs with wizard's subStep state
     * When user clicks a tab directly:
     * 1. Updates wizard's subStep (so Next button knows where we are)
     * 2. Updates local state (for uncontrolled mode fallback)
     */
    const handleTabClick = useCallback(
        (tabId: TabId) => {
            const tabIndex = tabs.findIndex((t) => t.id === tabId)
            if (tabIndex < 0) return // Invalid tab

            // Update wizard's subStep if callback provided (controlled mode)
            if (onSubStepChange) {
                onSubStepChange(tabIndex)
            }
            // Also update local state for uncontrolled mode
            setLocalActiveTab(tabId)
        },
        [tabs, onSubStepChange]
    )

    if (!config) {
        return <ConfigLoadingSpinner />
    }

    // Render empty state for sections without fields
    const renderEmptyState = (sectionName: string, keywordSection: string) => (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
            <p>
                {t('steps.coverage.noFieldsConfigured', {
                    section: sectionName,
                    defaultValue: `No fields configured for ${sectionName} section.`,
                })}
            </p>
            <p className="text-sm mt-2">
                {t(
                    'steps.coverage.configureKeywords',
                    'Configure keywords with'
                )}{' '}
                <code className="bg-gray-100 dark:bg-slate-700 px-1 rounded">
                    keywordsection = '{keywordSection}'
                </code>
            </p>
        </div>
    )

    // Coverage Tab Content
    const renderCoverageTab = () => (
        <div className="space-y-6">
            {/* Coverage Details */}
            <Section
                title={t('steps.coverage.coverageInfo', 'Coverage Details')}
                icon={<Shield className="w-5 h-5" />}
                iconColor="text-primary-600 dark:text-primary-400"
            >
                {hasCoverageFields ? (
                    <DynamicSectionRenderer
                        sections={COVERAGE_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    renderEmptyState('Coverage', COVERAGE_SECTION)
                )}
            </Section>

            {/* Additional Details - Generic section for channel/other config */}
            {hasAdditionalFields && (
                <Section
                    title={t(
                        'steps.coverage.additionalDetails',
                        'Additional Details'
                    )}
                    icon={<Settings2 className="w-5 h-5" />}
                    iconColor="text-slate-600 dark:text-slate-400"
                >
                    <DynamicSectionRenderer
                        sections={ADDITIONAL_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                </Section>
            )}

            {/* Premium Options */}
            <Section
                title={t('steps.coverage.premiumOptions', 'Premium Options')}
                icon={<DollarSign className="w-5 h-5" />}
                iconColor="text-amber-600 dark:text-amber-400"
            >
                {hasPremiumFields ? (
                    <DynamicSectionRenderer
                        sections={PREMIUM_SECTION}
                        values={values}
                        onChange={handleFieldChange}
                        columns={4}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                ) : (
                    renderEmptyState('Premium', PREMIUM_SECTION)
                )}
            </Section>
        </div>
    )

    // Get selected fund strategy and check if manual fund input is required
    const selectedFundStrategy = useMemo(() => {
        const strategyKeyword = fundStrategyField?.keyword || ''
        return strategyKeyword ? (values[strategyKeyword] as string) || '' : ''
    }, [fundStrategyField, values])

    const showFundsSection = useMemo(() => {
        const selectedOption = fundStrategyOptions.find(
            (opt) => opt.keywordvalue === selectedFundStrategy
        )
        if (!selectedOption?.metadata) return false
        try {
            const meta = JSON.parse(selectedOption.metadata)
            return meta.isinput === 'Y'
        } catch {
            return false
        }
    }, [fundStrategyOptions, selectedFundStrategy])

    // Fund Tab Content (ULIP only)
    const renderFundTab = () => {
        const strategyKeyword = fundStrategyField?.keyword || ''

        return (
            <div className="space-y-6">
                {/* Investment Options */}
                {hasInvestmentFields && (
                    <Section
                        title={t(
                            'steps.coverage.investmentOptions',
                            'Investment Options'
                        )}
                        icon={<TrendingUp className="w-5 h-5" />}
                        iconColor="text-emerald-600 dark:text-emerald-400"
                    >
                        <DynamicSectionRenderer
                            sections={INVESTMENT_SECTION}
                            values={values}
                            onChange={handleFieldChange}
                            columns={4}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    </Section>
                )}

                {/* Fund Strategy - Card Selector */}
                <Section
                    title={t('steps.coverage.fundStrategy', 'Fund Strategy')}
                    icon={<Target className="w-5 h-5" />}
                    iconColor="text-blue-600 dark:text-blue-400"
                >
                    {fundStrategyOptions.length > 0 ? (
                        <div className="grid-cards-3">
                            {fundStrategyOptions.map((option) => {
                                const isSelected =
                                    selectedFundStrategy === option.keywordvalue
                                return (
                                    <button
                                        key={option.keywordvalue}
                                        type="button"
                                        disabled={readOnly}
                                        onClick={() =>
                                            strategyKeyword &&
                                            handleFieldChange(
                                                strategyKeyword,
                                                option.keywordvalue
                                            )
                                        }
                                        className={`card-lg card-selectable text-left ${isSelected ? 'selected' : ''} ${readOnly ? 'cursor-not-allowed opacity-60' : ''}`}
                                    >
                                        {/* Selection indicator */}
                                        <div
                                            className={`absolute top-3 right-3 selection-indicator ${isSelected ? 'selected' : ''}`}
                                        >
                                            {isSelected && (
                                                <Check className="w-4 h-4" />
                                            )}
                                        </div>

                                        {/* Strategy name */}
                                        <h4
                                            className={`font-semibold text-base pr-8 ${isSelected ? 'text-primary-700 dark:text-primary-300' : 'text-gray-900 dark:text-gray-100'}`}
                                        >
                                            {option.keyworddisplay}
                                        </h4>
                                    </button>
                                )
                            })}
                        </div>
                    ) : (
                        renderEmptyState(
                            'Fund Strategy',
                            FUND_ALLOCATION_SECTION
                        )
                    )}

                    {/* Strategy Note */}
                    <div className="mt-4 info-box info-box-info">
                        <p>
                            {t(
                                'steps.coverage.fundStrategyNote',
                                'Select a fund strategy that matches your investment goals and risk appetite.'
                            )}
                        </p>
                    </div>
                </Section>

                {/* Funds - Only shown for Self Managed Strategy (isinput: Y) */}
                {showFundsSection && (
                    <Section
                        title={t('steps.coverage.funds', 'Funds')}
                        icon={<Coins className="w-5 h-5" />}
                        iconColor="text-indigo-600 dark:text-indigo-400"
                    >
                        {config?.funds && config.funds.length > 0 ? (
                            <FundAllocationCards
                                funds={config.funds}
                                values={values}
                                onChange={handleFieldChange}
                                readOnly={readOnly}
                                t={t}
                            />
                        ) : (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg">
                                <p>
                                    {t(
                                        'steps.coverage.noFundsConfigured',
                                        'No funds configured for this product.'
                                    )}
                                </p>
                            </div>
                        )}
                    </Section>
                )}

                {/* ULIP Investment Disclaimer */}
                <div className="bg-linear-to-r from-emerald-50 to-blue-50 border border-emerald-200 rounded-xl p-4 dark:from-slate-800 dark:to-slate-700 dark:border-emerald-800">
                    <div className="flex items-start gap-3">
                        <TrendingUp className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 dark:text-emerald-400" />
                        <div>
                            <h4 className="font-medium text-emerald-800 dark:text-emerald-300">
                                {t(
                                    'steps.coverage.ulipNote',
                                    'ULIP Investment Note'
                                )}
                            </h4>
                            <p className="text-sm text-emerald-700 mt-1 dark:text-emerald-400">
                                {t(
                                    'steps.coverage.ulipNoteText',
                                    'Unit Linked Insurance Plans are subject to market risks. Please read all scheme-related documents carefully before investing. Past performance is not indicative of future returns.'
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // Riders Tab Content
    const renderRidersTab = () => (
        <div className="space-y-6">
            <Section
                title={t('steps.coverage.riders', 'Riders / Add-on Benefits')}
                icon={<Plus className="w-5 h-5" />}
                iconColor="text-purple-600 dark:text-purple-400"
            >
                {hasRidersFields ? (
                    <>
                        <DynamicSectionRenderer
                            sections={RIDERS_SECTION}
                            values={values}
                            onChange={handleFieldChange}
                            columns={4}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                        {/* Riders Note */}
                        <div className="mt-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3">
                            <p className="text-sm text-purple-700 dark:text-purple-400">
                                {t(
                                    'steps.coverage.ridersNote',
                                    'Riders provide additional coverage at an extra premium. Review each rider carefully to understand the benefits and exclusions.'
                                )}
                            </p>
                        </div>
                    </>
                ) : (
                    renderEmptyState('Riders', RIDERS_SECTION)
                )}
            </Section>
        </div>
    )

    // Render content based on active tab
    const renderTabContent = () => {
        switch (activeTab) {
            case 'coverage':
                return renderCoverageTab()
            case 'fund':
                return renderFundTab()
            case 'riders':
                return renderRidersTab()
            default:
                return null
        }
    }

    // View All mode: activeSubStep is undefined AND we have multiple tabs
    // In this mode, render ALL tab contents so all fields are in DOM for validation
    const isViewAllMode = activeSubStep === undefined && tabs.length > 1

    // Render all tabs for View All mode
    const renderAllTabs = () => (
        <div className="space-y-6">
            {/* Coverage Section */}
            <div className="border border-gray-200 dark:border-slate-700 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    {t('steps.coverage.tabs.coverage', 'Coverage')}
                </h4>
                {renderCoverageTab()}
            </div>

            {/* Fund Section (linked products: ULIP, ILAP) */}
            {hasFunds && (
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                        <Target className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        {t('steps.coverage.tabs.fund', 'Fund Allocation')}
                    </h4>
                    {renderFundTab()}
                </div>
            )}

            {/* Riders Section */}
            {hasRiders && (
                <div className="border border-gray-200 dark:border-slate-700 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        {t('steps.coverage.tabs.riders', 'Riders')}
                    </h4>
                    {renderRidersTab()}
                </div>
            )}
        </div>
    )

    return (
        <div className="space-y-4">
            <StepHeader
                title={t(
                    'steps.coverage.title',
                    'Coverage & Investment Selection'
                )}
                subtitle={t(
                    'steps.coverage.subtitle',
                    'Choose your coverage amount and investment preferences'
                )}
            />

            {isViewAllMode ? (
                // View All mode: render all sections without tabs
                renderAllTabs()
            ) : (
                <>
                    {/* Tab Navigation */}
                    <div className="border-b border-gray-200 dark:border-slate-700">
                        <div className="flex gap-1 -mb-px">
                            {tabs.map((tab) => (
                                <TabButton
                                    key={tab.id}
                                    active={activeTab === tab.id}
                                    icon={tab.icon}
                                    label={tab.label}
                                    onClick={() => handleTabClick(tab.id)}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Tab Content */}
                    <div className="pt-2">{renderTabContent()}</div>
                </>
            )}
        </div>
    )
}

export default CoverageStep
