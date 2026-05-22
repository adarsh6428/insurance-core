/**
 * ReviewStep - Life LOB Review Step
 * Uses shared BaseReviewStep with Life-specific step configuration
 * Includes Coverage Summary and Beneficiary Summary sections
 */
import React, { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from '@/context/LanguageContext'
import {
    User,
    Shield,
    Users,
    History,
    Heart,
    FileCheck,
    TrendingUp,
} from 'lucide-react'
import {
    BaseReviewStep,
    TermsStep,
    type ReviewStepConfig,
} from '../../../Shared/components'
import type { LifeFormData } from '../../../Shared/types'
import { useProductConfig } from '@/context/ProductConfigContext'

// Import all step components
import { ProposerInfoStep } from './ProposerInfoStep'
import { CoverageStep } from './CoverageStep'
import { BeneficiaryStep } from './BeneficiaryStep'
import { HistoryStep } from './HistoryStep'

interface ReviewStepProps {
    formData?: LifeFormData
    updateFormData?: (updates: Partial<LifeFormData>) => void
    onEditStep?: (stepIndex: number) => void
    readOnly?: boolean
    /** LOB code for API call */
    lob?: string
    /** Sub-LOB code for API call */
    sublob?: string
    /** Product ID for API call */
    productId?: number
    /** Whether we're in view mode (from ApplicationDetail) - uses modal editing */
    viewMode?: boolean
    /** Wizard type - 'proposal' excludes quotation steps (Proposer, Coverage) from review */
    wizardType?: 'quotation' | 'proposal'
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
    formData: formDataProp,
    updateFormData,
    onEditStep,
    lob,
    sublob,
    productId,
    viewMode = false,
    readOnly = false,
    wizardType = 'quotation',
}) => {
    const { t } = useTranslation()
    const { getKeywordOptions } = useProductConfig()

    // Resolve formData from props or FormProvider context
    const formContext = useFormContext<LifeFormData>()
    const formData: LifeFormData = formDataProp ?? formContext.getValues()

    // Dummy functions for beneficiary management in read-only mode
    const noopFn = () => {}
    const noopFnWithId = (_id: string) => {}
    const noopFnWithIdAndUpdates = (
        _id: string,
        _updates: Record<string, unknown>
    ) => {}
    const defaultUpdateFormData = updateFormData || noopFn
    const defaultOnEditStep = onEditStep || noopFn

    const values = formData as unknown as Record<string, string>

    // Build step configs for Life LOB
    // For proposal wizard, exclude quotation steps (Proposer, Coverage) — they are read-only from approved quote
    const stepConfigs = useMemo<ReviewStepConfig[]>(
        () => [
            // Quotation steps — only shown in quote flow
            ...(wizardType !== 'proposal'
                ? [
                      {
                          stepIndex: 1,
                          stepKey: 'proposer',
                          title: t(
                              'wizard.steps.proposer',
                              'Proposer & Life Assured'
                          ),
                          icon: <User className="w-5 h-5" />,
                          iconColor: 'text-primary-600 dark:text-primary-400',
                          Component: ProposerInfoStep,
                      },
                      {
                          stepIndex: 2,
                          stepKey: 'coverage',
                          title: t(
                              'wizard.steps.coverage',
                              'Coverage & Investment'
                          ),
                          icon: <Shield className="w-5 h-5" />,
                          iconColor: 'text-blue-600 dark:text-blue-400',
                          Component: CoverageStep,
                          componentProps: { sublob },
                      },
                  ]
                : []),
            {
                stepIndex: wizardType === 'proposal' ? 2 : 3,
                stepKey: 'beneficiary',
                title: t('wizard.steps.beneficiary', 'Beneficiaries'),
                icon: <Users className="w-5 h-5" />,
                iconColor: 'text-emerald-600 dark:text-emerald-400',
                Component: BeneficiaryStep,
                componentProps: {
                    addBeneficiary: noopFn,
                    removeBeneficiary: noopFnWithId,
                    updateBeneficiary: noopFnWithIdAndUpdates,
                },
            },
            {
                stepIndex: wizardType === 'proposal' ? 3 : 4,
                stepKey: 'history',
                title: t(
                    'wizard.steps.history',
                    'Previous Policy & Medical History'
                ),
                icon: <History className="w-5 h-5" />,
                iconColor: 'text-purple-600 dark:text-purple-400',
                Component: HistoryStep,
            },
            // In view mode, exclude 'terms' - it's shown in dedicated ApplicationDetail tab
            ...(!viewMode
                ? [
                      {
                          stepIndex: wizardType === 'proposal' ? 4 : 5,
                          stepKey: 'terms',
                          title: t(
                              'wizard.steps.termsConditions',
                              'Terms & Conditions'
                          ),
                          icon: <FileCheck className="w-5 h-5" />,
                          iconColor: 'text-amber-600 dark:text-amber-400',
                          Component: TermsStep,
                          componentProps: {
                              lob,
                              sublob,
                              productId,
                              readOnly: true,
                          },
                      },
                  ]
                : []),
        ],
        [t, lob, sublob, productId, viewMode, wizardType]
    )

    // Calculate summary values
    const totalBeneficiaries = formData.beneficiaries?.length || 0
    const totalNomineeShare =
        formData.beneficiaries?.reduce((sum, b) => {
            return sum + (parseFloat(b.nomineeShare) || 0)
        }, 0) || 0

    // Get coverage details
    const sumAssured =
        values['SUMASSURED'] ||
        values['SUM_ASSURED'] ||
        values['COVERAGEAMOUNT'] ||
        ''
    const premiumFrequency =
        values['PREMIUMFREQUENCY'] || values['PREMIUM_FREQUENCY'] || ''
    const policyTerm = values['POLICYTERM'] || values['POLICY_TERM'] || ''

    // Get premium frequency display
    const premiumFreqOptions = getKeywordOptions('PREMIUMFREQUENCY')
    const premiumFreqOption = premiumFreqOptions.find(
        (opt) => opt.keywordvalue === premiumFrequency
    )
    const premiumFreqDisplay =
        premiumFreqOption?.keyworddisplay || premiumFrequency

    // Coverage Summary render function
    const renderCoverageSummary = () => (
        <div className="bg-linear-to-r from-primary-50 to-emerald-50 dark:from-slate-800 dark:to-slate-700 border border-primary-200 dark:border-slate-600 rounded-xl p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
                <Heart className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                <h3 className="text-lg font-semibold text-primary-800 dark:text-primary-300">
                    {t(
                        'steps.review.lifeCoverageSummary',
                        'Life Coverage Summary'
                    )}
                </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t('steps.review.sumAssured', 'Sum Assured')}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {sumAssured
                            ? `₹${Number(sumAssured).toLocaleString('en-IN')}`
                            : '-'}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t('steps.review.policyTerm', 'Policy Term')}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {policyTerm ? `${policyTerm} Years` : '-'}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t(
                            'steps.review.premiumFrequency',
                            'Premium Frequency'
                        )}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-primary-700 dark:text-primary-300">
                        {premiumFreqDisplay || '-'}
                    </p>
                </div>
                <div>
                    <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                        {t('steps.review.totalBeneficiaries', 'Beneficiaries')}
                    </span>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                        {totalBeneficiaries}
                    </p>
                </div>
            </div>

            {/* Beneficiary Summary */}
            {totalBeneficiaries > 0 && (
                <div className="mt-4 pt-4 border-t border-primary-200 dark:border-slate-600">
                    <div className="flex items-center gap-2 mb-3">
                        <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t(
                                'steps.review.beneficiaryBreakdown',
                                'Beneficiary Breakdown'
                            )}
                        </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {formData.beneficiaries.map((beneficiary, idx) => (
                            <div
                                key={beneficiary.id}
                                className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-lg px-3 py-2 border border-gray-100 dark:border-slate-700"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                        {idx + 1}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[120px]">
                                            {beneficiary.name ||
                                                `Beneficiary ${idx + 1}`}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {beneficiary.relationship || '-'}
                                        </p>
                                    </div>
                                </div>
                                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                    {beneficiary.nomineeShare || '0'}%
                                </span>
                            </div>
                        ))}
                    </div>
                    {/* Total Share Indicator */}
                    <div className="mt-3 flex items-center justify-between bg-gray-50 dark:bg-slate-800 rounded-lg px-3 py-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                            {t(
                                'steps.review.totalNomineeShare',
                                'Total Nominee Share'
                            )}
                        </span>
                        <span
                            className={`text-sm font-bold ${
                                Math.abs(totalNomineeShare - 100) < 0.01
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                            }`}
                        >
                            {totalNomineeShare.toFixed(2)}%
                        </span>
                    </div>
                </div>
            )}

            {/* ULIP Investment Note */}
            <div className="mt-4 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2">
                <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                    {t(
                        'steps.review.ulipDisclaimer',
                        'ULIP investments are subject to market risks. Past performance is not indicative of future returns.'
                    )}
                </span>
            </div>
        </div>
    )

    return (
        <BaseReviewStep
            formData={formData as Record<string, unknown>}
            updateFormData={
                defaultUpdateFormData as (
                    updates: Record<string, unknown>
                ) => void
            }
            onEditStep={defaultOnEditStep}
            editMode="modal"
            lob={lob}
            sublob={sublob}
            productId={productId}
            stepConfigs={stepConfigs}
            viewMode={viewMode}
            readOnly={readOnly}
            autoScrollToCalculate={false}
            renderSummary={
                wizardType !== 'proposal' ? renderCoverageSummary : undefined
            }
            showQuoteSubmission={wizardType !== 'proposal'}
            showProposalSection={wizardType === 'proposal'}
            showPremiumSidebar={wizardType !== 'proposal'}
        />
    )
}

export default ReviewStep
