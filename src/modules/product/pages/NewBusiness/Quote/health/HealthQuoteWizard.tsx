/**
 * Health Quote Wizard (Quotation Page)
 * Handles HLTH LOB products (Health Edge, ProHealth Prime)
 *
 * 3-step quotation flow: CoverageType -> PolicyInputs+Insured -> Coverage & Add-ons (with QuotePremiumSection)
 *
 * PHASE 3 MIGRATION: Now uses CRC's QuotationWizard instead of local BaseQuoteWizard.
 * All form state is managed by CRC's wizard — this component only defines steps and rendering.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Shield,
    ClipboardList,
    Users,
    ShieldPlus,
    FileCheck,
} from 'lucide-react'

import {
    QuotationWizard,
    type FormValues,
    type RenderStepFn,
    type StepDefinition,
    type StepButtonConfig,
    type ValidationResult,
} from '@nvest-solutions/common-react-components'

import { useTranslation } from '@/context/LanguageContext'
import {
    ProductConfigProvider,
    useProductConfig,
} from '@/context/ProductConfigContext'
import { useQuoteRouteParams } from '@/hooks/useQuoteRouteParams'
import { encryptForUrl } from '@/hooks/useSecureUrl'
import { useHasTemplateAccess } from '@/store/templateAccessStore'

import { useWizardSaveAdapter } from '../../Shared/hooks/useWizardSaveAdapter'
import { useWizardUrlStep } from '../../Shared/hooks/useWizardUrlStep'
import { IC_FIELD_COMPONENTS } from '../../Shared/components/crc-field-components'
import {
    IC_WIZARD_SLOTS,
    icValidationError,
    enrichConfigForCRC,
} from '../../Shared/components/wizard-slots'

// Health-specific steps
import { CoverageTypeStep } from './steps/CoverageTypeStep'
import { InsuredDetailsStep } from './steps/InsuredDetailsStep'
import { CoverageAddonsStep } from './steps/CoverageAddonsStep'
import { ReviewStep } from './steps/ReviewStep'

// Shared components
import { StickyPremiumBar, QuoteSummaryDrawer } from '../../Shared/components'
import { QuotePremiumSection } from '../shared/components'

// Health validation
import { validateHealthInsured } from './utils/healthValidation'

// Types
import type { HealthFormData } from '@/types'

import { derivePremiumDisplayInfo } from '../../Shared/utils'

// Initial form data
const initialFormData: HealthFormData = {
    repeaters: {},
}

// Inner component that uses the config context
const COVERAGE_TYPE_KEYWORD = 'COVERAGETYPE'

const HealthQuoteContent: React.FC = () => {
    const { lob, sublob, productId, productName } = useQuoteRouteParams()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { initialStep, onStepChange } = useWizardUrlStep()
    const hasAccess = useHasTemplateAccess()
    const showSuggestions = hasAccess('product-suggestions')
    const {
        config,
        loadConfig,
        getInsuredCategories,
        getInsuredTotalLimits,
        getKeywordOptions,
    } = useProductConfig()

    // Load product config on mount (was previously done by BaseQuoteWizard internally)
    useEffect(() => {
        if (!config && productId && lob && sublob) {
            loadConfig(parseInt(productId, 10), lob, sublob, productName)
        }
    }, [config, productId, lob, sublob, productName, loadConfig])

    // Step validation — runs health-specific validations on step 2 (Insured Details)
    const validateStep = useCallback(
        (step: number, formData: FormValues): ValidationResult => {
            // Only validate up to step 3 (last data step) — step 4 is review
            if (step > 3) return { valid: true }

            if (step !== 2 || !config) return { valid: true }

            const data = formData as unknown as Record<string, unknown>
            const coverageType = (
                (data[COVERAGE_TYPE_KEYWORD] as string) || ''
            ).toUpperCase()
            if (!coverageType) return { valid: true }

            // Get all insuredcategory rows for this coveragetype (excludes Total_*)
            const allCategories = getInsuredCategories(coverageType)

            // Only validate categories that exist in keyword values (UI-visible categories)
            // The insuredcategory table may have extra rows (e.g., P/Primary) that aren't
            // available as INSUREDCATEGORY dropdown options, so records never contain them
            const categoryKeywordValues = getKeywordOptions('INSUREDCATEGORY')
            const visibleCategorySet = new Set(
                categoryKeywordValues.map((kv) => kv.keywordvalue)
            )
            const validatableCategories = allCategories.filter((ic) =>
                visibleCategorySet.has(ic.category)
            )

            const totalLimits = getInsuredTotalLimits(coverageType)
            const relationshipValues = getKeywordOptions('INSUREDRELATIONSHIP')
            const familyIdValues = getKeywordOptions('FAMILYID')

            return validateHealthInsured({
                formData: data,
                categories: validatableCategories,
                totalLimits,
                relationshipValues,
                familyIdValues,
            })
        },
        [config, getInsuredCategories, getInsuredTotalLimits, getKeywordOptions]
    )

    // Submit handler — save progress then navigate to proposal page
    const handleSubmit = useCallback(
        async (_formData: FormValues) => {
            const encryptedProductId = await encryptForUrl(productId || '')
            navigate(`/product/proposal/${lob}/${sublob}/${encryptedProductId}`)
        },
        [lob, sublob, productId, navigate]
    )

    // Hide Next/Submit on the review step — QuoteSubmissionSection handles submission there
    const stepButtonConfigs = useMemo<Record<number, StepButtonConfig>>(
        () => ({
            3: { hideNextButton: true },
            4: { hideNextButton: true },
        }),
        []
    )

    // Summary drawer state
    const [summaryOpen, setSummaryOpen] = useState(false)

    // Build summary sections from form data
    const buildSummarySections = useCallback(
        (fd: HealthFormData) => {
            const data = fd as unknown as Record<string, unknown>
            const sections: Array<{
                key: string
                label: string
                icon?: React.ComponentType<{ className?: string }>
                stepId: number
                items: Array<{
                    label: string
                    value: string | number | null | undefined
                    type?: 'text' | 'currency' | 'badge'
                }>
            }> = []

            // Step 1: Coverage Type
            const coverageType = data[COVERAGE_TYPE_KEYWORD] as
                | string
                | undefined
            if (coverageType) {
                const opts = getKeywordOptions(COVERAGE_TYPE_KEYWORD)
                const selected = opts.find(
                    (o) => o.keywordvalue === coverageType
                )
                sections.push({
                    key: 'coveragetype',
                    label: t(
                        'quote.health.steps.coverageType',
                        'Coverage Type'
                    ),
                    icon: Shield,
                    stepId: 1,
                    items: [
                        {
                            label: t(
                                'quote.health.coverageType.title',
                                'Coverage Type'
                            ),
                            value: selected?.keyworddisplay || coverageType,
                            type: 'badge',
                        },
                    ],
                })
            }

            // Step 2: Policy Details
            const policyItems: Array<{
                label: string
                value: string | number | null | undefined
                type?: 'text' | 'currency' | 'badge'
            }> = []

            // Sum Insured — check common keywords, pass as number for formatting
            for (const kw of ['SUMINSURED', 'PR_SI', 'SI']) {
                if (data[kw]) {
                    const rawVal = data[kw] as string
                    const numVal = Number(rawVal)
                    policyItems.push({
                        label: t('quote.health.sumInsured', 'Sum Insured'),
                        value: !isNaN(numVal) ? numVal : rawVal,
                        type: 'currency',
                    })
                    break
                }
            }

            // Plan Variant
            for (const kw of ['PLANVARIANT', 'PR_VARIANT', 'VARIANT']) {
                if (data[kw]) {
                    policyItems.push({
                        label: t('quote.health.planVariant', 'Plan Variant'),
                        value: data[kw] as string,
                        type: 'badge',
                    })
                    break
                }
            }

            // Insured members count
            const repeaters = fd.repeaters?.INSUREDDETAILS || []
            if (repeaters.length > 0) {
                policyItems.push({
                    label: t('quote.health.members', 'Members'),
                    value: `${repeaters.length} ${t('common.member', 'member')}${repeaters.length > 1 ? 's' : ''}`,
                })
            }

            if (policyItems.length > 0) {
                sections.push({
                    key: 'policydetails',
                    label: t(
                        'quote.health.steps.insuredDetails',
                        'Policy & Insured'
                    ),
                    stepId: 2,
                    items: policyItems,
                })
            }

            // Step 3: Add-ons — show count + first few names
            const addonKeys = Object.keys(data).filter(
                (k) =>
                    (data[k] === 'Y' || data[k] === 'YES') &&
                    k !== COVERAGE_TYPE_KEYWORD
            )
            if (addonKeys.length > 0) {
                sections.push({
                    key: 'addons',
                    label: t(
                        'quote.health.steps.coverageAddons',
                        'Coverage & Add-ons'
                    ),
                    stepId: 3,
                    items: [
                        {
                            label: t(
                                'quote.health.addonsEnabled',
                                'Add-ons enabled'
                            ),
                            value: `${addonKeys.length} ${t('common.selected', 'selected')}`,
                            type: 'badge',
                        },
                    ],
                })
            }

            return sections
        },
        [t, getKeywordOptions]
    )

    // Health quotation steps — CoverageType -> PolicyInputs+Insured -> Coverage & Add-ons -> Review
    const steps: StepDefinition[] = [
        {
            id: 1,
            key: 'coveragetype',
            name: t('quote.health.steps.coverageType', 'Coverage Type'),
            icon: Shield,
            category: 'data' as const,
            sections: ['COVERAGETYPESECTION'],
        },
        {
            id: 2,
            key: 'insureddetails',
            name: t('quote.health.steps.insuredDetails', 'Policy & Insured'),
            icon: Users,
            category: 'data' as const,
            sections: ['PRODUCTINPUTSECTION', 'INSUREDSECTION'],
        },
        {
            id: 3,
            key: 'coverageaddons',
            name: t('quote.health.steps.coverageAddons', 'Coverage & Add-ons'),
            icon: ShieldPlus,
            category: 'data' as const,
            sections: ['COVERAGESECTION'],
        },
        {
            id: 4,
            key: 'review',
            name: t('wizard.steps.review', 'Review & Submit'),
            icon: FileCheck,
            category: 'review' as const,
            sections: [],
        },
    ]

    const { onStepSave } = useWizardSaveAdapter({
        lob,
        sublob,
        productId: productId || '',
        steps,
    })

    // Render step content — CRC RenderStepFn signature (options bag)
    const renderStep: RenderStepFn = (
        stepId: number,
        formData: FormValues,
        updateFormData: (updates: FormValues) => void,
        errorFields: Set<string>,
        options
    ): React.ReactNode => {
        const { readOnly } = options
        const healthData = formData as unknown as HealthFormData
        const healthUpdate = updateFormData as unknown as (
            updates: Partial<HealthFormData>
        ) => void

        switch (stepId) {
            case 1:
                return (
                    <CoverageTypeStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 2:
                return (
                    <InsuredDetailsStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        errorFields={errorFields}
                        readOnly={readOnly}
                    />
                )
            case 3: {
                const fd = formData as unknown as Record<string, unknown>
                const ufd = updateFormData as unknown as (
                    updates: Record<string, unknown>
                ) => void
                return (
                    <QuotePremiumSection
                        formData={fd}
                        updateFormData={ufd}
                        lob={lob}
                        sublob={sublob}
                        productId={productId ? parseInt(productId, 10) : 0}
                        readOnly={readOnly}
                        viewMode={readOnly}
                        suggestionExcludeSections={
                            showSuggestions ? ['COVERAGESECTION'] : undefined
                        }
                        sidebarPortalId="premium-sidebar-portal"
                    >
                        <CoverageAddonsStep
                            formData={healthData}
                            updateFormData={healthUpdate}
                            errorFields={errorFields}
                            readOnly={readOnly}
                        />
                    </QuotePremiumSection>
                )
            }
            case 4:
                return (
                    <ReviewStep
                        formData={healthData}
                        updateFormData={healthUpdate}
                        lob={lob}
                        sublob={sublob}
                        productId={
                            productId ? parseInt(productId, 10) : undefined
                        }
                        viewMode={readOnly}
                        readOnly={readOnly}
                    />
                )
            default:
                return null
        }
    }

    if (!config) {
        return (
            <div className="flex items-center justify-center min-h-100">
                <div className="text-center space-y-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto" />
                    <h2 className="text-lg font-medium text-foreground">
                        Loading Product Configuration...
                    </h2>
                </div>
            </div>
        )
    }

    return (
        <QuotationWizard
            config={enrichConfigForCRC(config)}
            wizardConfig={{
                lob,
                sublob,
                productId: productId || '',
                productName,
                companycode: '',
            }}
            steps={steps}
            initialFormData={initialFormData as unknown as FormValues}
            renderStep={renderStep}
            initialStep={initialStep}
            onStepChange={onStepChange}
            onStepSave={onStepSave}
            renderStickyBar={(stepId, fd) => {
                if (stepId < 2) return null
                const data = fd as unknown as Record<string, unknown>
                const premiumAmount =
                    (data.premiumAmount as number | null | undefined) ?? null

                // Don't render the bar until premium is actually calculated
                if (!premiumAmount || premiumAmount <= 0) return null

                const display = derivePremiumDisplayInfo(
                    data,
                    getKeywordOptions
                )

                return (
                    <StickyPremiumBar
                        premiumAmount={premiumAmount}
                        isCalculating={false}
                        premiumModeLabel={display.premiumModeLabel}
                        monthlyAmount={display.monthlyAmount}
                        savingsAmount={display.savingsAmount}
                        savingsLabel={display.savingsLabel}
                    />
                )
            }}
            renderSummaryPanel={(fd, goToStep, currentStep) => {
                if (currentStep < 2) return null
                const data = fd as unknown as Record<string, unknown>
                const premiumAmount =
                    (data.premiumAmount as number | null | undefined) ?? null
                const display = derivePremiumDisplayInfo(
                    data,
                    getKeywordOptions
                )

                return (
                    <>
                        {/* Floating summary trigger — compact pill */}
                        {!summaryOpen && (
                            <button
                                type="button"
                                onClick={() => setSummaryOpen(true)}
                                className="fixed right-4 bottom-28 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-lg shadow-slate-900/10 dark:shadow-black/30 border border-slate-200 dark:border-slate-700 hover:shadow-xl hover:border-primary-300 dark:hover:border-primary-600 transition-all duration-200 animate-fade-in-up sm:right-6 sm:bottom-32"
                            >
                                <ClipboardList className="w-3.5 h-3.5 text-primary-500" />
                                {t('quote.summary.viewSummary', 'Summary')}
                            </button>
                        )}
                        <QuoteSummaryDrawer
                            isOpen={summaryOpen}
                            onClose={() => setSummaryOpen(false)}
                            sections={buildSummarySections(fd)}
                            onEditStep={(stepId) => goToStep(stepId)}
                            premiumAmount={premiumAmount}
                            premiumModeLabel={display.premiumModeLabel}
                        />
                    </>
                )
            }}
            renderStepFooter={() => null}
            validateStep={validateStep}
            onSubmit={handleSubmit}
            showViewAllMode={true}
            stepButtonConfigs={stepButtonConfigs}
            icon={<Shield className="w-5 h-5 md:w-6 md:h-6" />}
            slots={IC_WIZARD_SLOTS}
            onValidationError={icValidationError}
            fieldComponents={IC_FIELD_COMPONENTS}
            columns={3}
        />
    )
}

// Main component with provider
export const HealthQuoteWizard: React.FC = () => {
    return (
        <ProductConfigProvider>
            <HealthQuoteContent />
        </ProductConfigProvider>
    )
}

export default HealthQuoteWizard
