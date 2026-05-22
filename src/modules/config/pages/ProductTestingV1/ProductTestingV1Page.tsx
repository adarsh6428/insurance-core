/**
 * ProductTestingV1Page
 * Wizard-style testing page for product keywords, dependencies, and premium calculation.
 * Uses step-based navigation (Input → Review & Calculate → Results).
 *
 * Uses production DynamicSectionRenderer (via ProductConfigProvider) for Step 1,
 * replacing the custom KeywordInputForm/TestingRepeater components.
 */

import React, { useMemo } from 'react'
import { FormProvider } from 'react-hook-form'
import { clsx } from 'clsx'
import {
    FlaskConical,
    Play,
    RotateCcw,
    FormInput,
    ClipboardCheck,
    BarChart3,
    ChevronLeft,
    ChevronRight,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Check,
    Layers,
} from 'lucide-react'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { useTranslation } from '@/context/LanguageContext'
import { ProductConfigProvider } from '@/context/ProductConfigContext'
import {
    DynamicSectionRenderer,
    Section,
} from '@/components/shared/DynamicSectionRenderer'
import { useAuthStore } from '@/store/authStore'
import { JsonPanel } from './components/JsonPanel'
import { ResponseSummary } from './components/ResponseSummary'
import { useProductTesting, WIZARD_STEPS } from './hooks/useProductTestingV1'

// ============================================================================
// Step definitions with icons
// ============================================================================

const STEP_ICONS = [FormInput, ClipboardCheck, BarChart3] as const

// ============================================================================
// StepProgressBar
// ============================================================================

const StepProgress = React.memo(function StepProgress({
    currentStep,
    onStepClick,
}: {
    currentStep: number
    onStepClick: (step: number) => void
}) {
    return (
        <div className="flex items-center justify-center gap-1 py-4 px-6 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
            {WIZARD_STEPS.map((step, idx) => {
                const Icon = STEP_ICONS[idx]
                const isActive = step.id === currentStep
                const isCompleted = step.id < currentStep
                const isClickable = step.id <= currentStep

                return (
                    <React.Fragment key={step.id}>
                        {idx > 0 ? (
                            <div
                                className={clsx(
                                    'h-0.5 w-8 sm:w-16 transition-colors duration-300',
                                    isCompleted
                                        ? 'bg-primary-500'
                                        : 'bg-slate-200 dark:bg-slate-700'
                                )}
                            />
                        ) : null}

                        <Button
                            variant="ghost"
                            onClick={() => isClickable && onStepClick(step.id)}
                            disabled={!isClickable}
                            className={clsx(
                                'flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200',
                                isActive &&
                                    'bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800 shadow-sm',
                                isCompleted &&
                                    !isActive &&
                                    'hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer',
                                !isActive &&
                                    !isCompleted &&
                                    'opacity-50 cursor-not-allowed'
                            )}
                        >
                            <div
                                className={clsx(
                                    'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300',
                                    isActive &&
                                        'bg-primary-600 text-white shadow-md shadow-primary-600/30',
                                    isCompleted &&
                                        !isActive &&
                                        'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400',
                                    !isActive &&
                                        !isCompleted &&
                                        'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {isCompleted && !isActive ? (
                                    <Check className="w-4 h-4" />
                                ) : (
                                    <Icon className="w-4 h-4" />
                                )}
                            </div>
                            <span
                                className={clsx(
                                    'hidden sm:inline text-xs font-semibold',
                                    isActive &&
                                        'text-primary-700 dark:text-primary-300',
                                    isCompleted &&
                                        !isActive &&
                                        'text-slate-600 dark:text-slate-400',
                                    !isActive &&
                                        !isCompleted &&
                                        'text-slate-400 dark:text-slate-500'
                                )}
                            >
                                {step.name}
                            </span>
                        </Button>
                    </React.Fragment>
                )
            })}
        </div>
    )
})

// ============================================================================
// WizardFooter
// ============================================================================

const TestingWizardFooter = React.memo(function TestingWizardFooter({
    currentStep,
    totalSteps,
    onPrevious,
    onNext,
    onCalculate,
    isCalculating,
    isLastStep,
}: {
    currentStep: number
    totalSteps: number
    onPrevious: () => void
    onNext: () => void
    onCalculate: () => void
    isCalculating: boolean
    isLastStep: boolean
}) {
    const { t } = useTranslation()

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-slate-700 px-6 pb-6">
            <Button
                variant="outline"
                onClick={onPrevious}
                disabled={currentStep === 1}
                icon={<ChevronLeft className="w-4 h-4" />}
                className="w-full sm:w-auto order-2 sm:order-1"
            >
                {t('common.previous', 'Previous')}
            </Button>

            <div className="text-sm text-gray-500 dark:text-gray-400 order-1 sm:order-2">
                {t('config.testing.stepOf', 'Step {{current}} of {{total}}', {
                    current: currentStep,
                    total: totalSteps,
                })}
            </div>

            {currentStep === 2 ? (
                <Button
                    variant="primary"
                    onClick={onCalculate}
                    loading={isCalculating}
                    icon={
                        isCalculating ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Play className="w-4 h-4" />
                        )
                    }
                    className="w-full sm:w-auto order-3"
                >
                    {isCalculating
                        ? t('config.testing.calculating', 'Calculating...')
                        : t(
                              'config.testing.validateCalculate',
                              'Validate & Calculate'
                          )}
                </Button>
            ) : isLastStep ? (
                <div className="w-full sm:w-auto order-3" />
            ) : (
                <Button
                    onClick={onNext}
                    icon={<ChevronRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full sm:w-auto order-3"
                >
                    {t('common.next', 'Next')}
                </Button>
            )}
        </div>
    )
})

// ============================================================================
// Step 2: Review Summary — shows filled values grouped by section
// ============================================================================

function ReviewSummary({
    inputValues,
    keywordsBySection,
    filledCount,
    mandatoryErrors,
    isFieldVisible,
    repeaterKeywords,
    childKeywords,
    repeaterData,
}: {
    inputValues: Record<string, unknown>
    keywordsBySection: Record<
        string,
        Array<{
            keyword: string
            keywordcaption?: string
            ismandatory?: boolean
            keywordtype?: string
        }>
    >
    filledCount: { filled: number; total: number }
    mandatoryErrors: string[]
    isFieldVisible?: (keyword: string) => boolean
    repeaterKeywords?: Set<string>
    childKeywords?: Set<string>
    repeaterData?: Record<string, Array<{ id: string; [k: string]: string }>>
}) {
    const { t } = useTranslation()
    const sections = Object.entries(keywordsBySection)

    return (
        <div className="space-y-4">
            {/* Summary badges */}
            <div className="flex flex-wrap items-center gap-3">
                <Badge variant="info" size="md">
                    {t(
                        'config.testing.fieldsFilled',
                        '{{filled}} / {{total}} fields filled',
                        { filled: filledCount.filled, total: filledCount.total }
                    )}
                </Badge>
                {mandatoryErrors.length > 0 ? (
                    <Badge variant="danger" size="md">
                        <AlertCircle className="w-3.5 h-3.5 mr-1" />
                        {t(
                            'config.testing.mandatoryMissing',
                            '{{count}} mandatory field(s) missing',
                            { count: mandatoryErrors.length }
                        )}
                    </Badge>
                ) : (
                    <Badge variant="success" size="md">
                        <span className="flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            {t(
                                'config.testing.allMandatoryFilled',
                                'All mandatory fields filled'
                            )}
                        </span>
                    </Badge>
                )}
            </div>

            {/* Sections with key-value summary */}
            {sections.map(([sectionName, keywords]) => {
                const visibleKeywords = keywords.filter((kw) => {
                    if (repeaterKeywords?.has(kw.keyword)) return false
                    if (childKeywords?.has(kw.keyword)) return false
                    if (isFieldVisible && !isFieldVisible(kw.keyword))
                        return false
                    return true
                })

                const sectionRepeaters = repeaterKeywords
                    ? keywords.filter(
                          (kw) =>
                              repeaterKeywords.has(kw.keyword) &&
                              (!isFieldVisible || isFieldVisible(kw.keyword))
                      )
                    : []

                if (
                    visibleKeywords.length === 0 &&
                    sectionRepeaters.length === 0
                )
                    return null

                const sectionFilled = visibleKeywords.filter((kw) => {
                    const val = inputValues[kw.keyword]
                    return (
                        val !== undefined &&
                        val !== null &&
                        String(val).trim() !== ''
                    )
                })

                return (
                    <div key={sectionName} className="space-y-3">
                        {visibleKeywords.length > 0 ? (
                            <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50">
                                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                                        {sectionName}
                                    </span>
                                    <Badge variant="default" size="xs">
                                        {sectionFilled.length} /{' '}
                                        {visibleKeywords.length}
                                    </Badge>
                                </div>
                                <div className="p-3">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                        {visibleKeywords.map((kw) => {
                                            const val = inputValues[kw.keyword]
                                            const displayVal =
                                                val !== undefined &&
                                                val !== null &&
                                                String(val).trim() !== ''
                                                    ? String(val)
                                                    : '—'
                                            const isEmpty = displayVal === '—'
                                            const isMandatoryMissing =
                                                kw.ismandatory && isEmpty

                                            return (
                                                <div
                                                    key={kw.keyword}
                                                    className={clsx(
                                                        'flex items-start gap-2 px-2.5 py-1.5 rounded-md text-xs',
                                                        isMandatoryMissing &&
                                                            'bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/50',
                                                        !isMandatoryMissing &&
                                                            isEmpty &&
                                                            'bg-slate-50 dark:bg-slate-800/30',
                                                        !isEmpty &&
                                                            !isMandatoryMissing &&
                                                            'bg-white dark:bg-slate-800/50'
                                                    )}
                                                >
                                                    <span
                                                        className={clsx(
                                                            'font-medium shrink-0 w-35 truncate',
                                                            isMandatoryMissing
                                                                ? 'text-red-600 dark:text-red-400'
                                                                : 'text-slate-500 dark:text-slate-400'
                                                        )}
                                                        title={
                                                            kw.keywordcaption ||
                                                            kw.keyword
                                                        }
                                                    >
                                                        {kw.keywordcaption ||
                                                            kw.keyword}
                                                        {kw.ismandatory ? (
                                                            <span className="text-red-500">
                                                                *
                                                            </span>
                                                        ) : null}
                                                    </span>
                                                    <span
                                                        className={clsx(
                                                            'truncate',
                                                            isEmpty
                                                                ? 'text-slate-300 dark:text-slate-600'
                                                                : 'text-slate-700 dark:text-slate-200 font-semibold'
                                                        )}
                                                        title={displayVal}
                                                    >
                                                        {displayVal}
                                                    </span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        {/* Repeater summaries */}
                        {sectionRepeaters.map((rep) => {
                            const records = repeaterData?.[rep.keyword] || []
                            return (
                                <div
                                    key={rep.keyword}
                                    className="border border-primary-200 dark:border-primary-800 rounded-lg overflow-hidden"
                                >
                                    <div className="flex items-center justify-between px-4 py-2.5 bg-primary-50 dark:bg-primary-900/20">
                                        <span className="text-xs font-bold text-primary-700 dark:text-primary-300 uppercase tracking-wider">
                                            {rep.keywordcaption || rep.keyword}
                                        </span>
                                        <Badge
                                            variant={
                                                records.length > 0
                                                    ? 'info'
                                                    : 'default'
                                            }
                                            size="xs"
                                        >
                                            {t(
                                                'config.testing.recordCount',
                                                '{{count}} record(s)',
                                                { count: records.length }
                                            )}
                                        </Badge>
                                    </div>
                                    {records.length === 0 ? (
                                        <div className="p-3 text-xs text-slate-400 text-center">
                                            {t(
                                                'config.testing.noRecordsAdded',
                                                'No records added'
                                            )}
                                        </div>
                                    ) : (
                                        <div className="p-3 space-y-2">
                                            {records.map((rec, idx) => {
                                                const fieldEntries =
                                                    Object.entries(rec).filter(
                                                        ([k]) => k !== 'id'
                                                    )
                                                return (
                                                    <div
                                                        key={rec.id}
                                                        className="bg-slate-50 dark:bg-slate-800/30 rounded-md p-2"
                                                    >
                                                        <span className="text-[10px] font-semibold text-slate-500 uppercase">
                                                            {t(
                                                                'config.testing.recordNumber',
                                                                'Record {{number}}',
                                                                {
                                                                    number:
                                                                        idx + 1,
                                                                }
                                                            )}
                                                        </span>
                                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 mt-1">
                                                            {fieldEntries.map(
                                                                ([k, v]) => (
                                                                    <div
                                                                        key={k}
                                                                        className="text-xs"
                                                                    >
                                                                        <span className="text-slate-400">
                                                                            {k}:
                                                                        </span>{' '}
                                                                        <span className="text-slate-700 dark:text-slate-200 font-medium">
                                                                            {v ||
                                                                                '—'}
                                                                        </span>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )
            })}
        </div>
    )
}

// ============================================================================
// Main Page Content (inside ProductConfigProvider)
// ============================================================================

function ProductTestingContent() {
    const { t } = useTranslation()
    const { selectedConfig } = useAuthStore()

    const {
        form,
        stepContainerRef,
        configLoading,
        configError,
        configReady,
        currentStep,
        goToStep,
        nextStep,
        prevStep,
        totalSteps,
        allSections,
        formDataAsStrings,
        handleFieldChange,
        handleRepeaterChange,
        keywordsBySection,
        isFieldVisible,
        getFilledFieldCount,
        getMandatoryErrors,
        inputValues,
        repeaterKeywords,
        childKeywords,
        repeaterData,
        errorFields,
        disabledFields,
        isCalculating,
        calcRequestJson,
        calcResponseJson,
        calcCurlCommand,
        calcResponse,
        handleValidateAndCalculate,
        handleReset,
    } = useProductTesting()

    const productName =
        selectedConfig.productname || `Product ${selectedConfig.productid}`

    const filledCount = useMemo(
        () => getFilledFieldCount(),
        [getFilledFieldCount]
    )
    const mandatoryErrors = useMemo(
        () => getMandatoryErrors(),
        [getMandatoryErrors]
    )

    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'reset',
                label: t('common.reset', 'Reset'),
                icon: <RotateCcw className="w-4 h-4" />,
                onClick: handleReset,
                variant: 'ghost',
            },
        ],
        [t, handleReset]
    )

    return (
        <div className="max-w-350 mx-auto animate-fade-in-stable">
            {/* Header */}
            <ListingHeader
                variant="premium"
                title={t('config.testing.title', 'Product Testing')}
                subtitle={`${productName} | ${selectedConfig.lob || '—'} - ${selectedConfig.sublob || '—'}`}
                icon={FlaskConical}
                actions={headerActions}
                hiddenControls={['search', 'filter', 'sort']}
            />

            {/* Product Context Info */}
            <div className="flex flex-wrap items-center gap-2 px-5 py-3 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <Badge variant="info" size="sm">
                    LOB: {selectedConfig.lob || '—'}
                </Badge>
                <Badge variant="info" size="sm">
                    Sub-LOB: {selectedConfig.sublob || '—'}
                </Badge>
                <Badge variant="info" size="sm">
                    Product ID: {selectedConfig.productid || '—'}
                </Badge>
                <Badge variant="default" size="sm">
                    Transaction: {selectedConfig.transactioncode || 'ISSU'}
                </Badge>
                <Badge variant="default" size="sm">
                    Calc Step: {selectedConfig.calcstep || 'NBQUOTE'}
                </Badge>
            </div>

            {/* Step Progress Bar */}
            <StepProgress currentStep={currentStep} onStepClick={goToStep} />

            {/* Step Content */}
            <FormProvider {...form}>
                <div
                    ref={stepContainerRef}
                    className="bg-white dark:bg-slate-800 p-4 md:p-6"
                >
                    <div
                        key={`step-${currentStep}`}
                        className="animate-fade-in-up"
                        style={{ animationDuration: '300ms' }}
                    >
                        {/* Step 1: Input Form — uses production DynamicSectionRenderer */}
                        {currentStep === 1 ? (
                            <>
                                {configLoading ? (
                                    <div className="flex items-center justify-center py-16">
                                        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                                        <span className="ml-3 text-sm text-slate-500">
                                            {t('common.loading', 'Loading...')}
                                        </span>
                                    </div>
                                ) : configError ? (
                                    <div className="flex flex-col items-center justify-center py-16 text-red-500">
                                        <AlertCircle className="w-8 h-8 mb-2" />
                                        <p className="text-sm">{configError}</p>
                                    </div>
                                ) : configReady && allSections.length > 0 ? (
                                    <div className="space-y-4">
                                        {allSections.map((sectionName) => (
                                            <Section
                                                key={sectionName}
                                                title={sectionName}
                                                icon={
                                                    <Layers className="w-4 h-4" />
                                                }
                                                iconColor="text-primary-600 dark:text-primary-400"
                                                collapsible
                                            >
                                                <DynamicSectionRenderer
                                                    sections={sectionName}
                                                    values={formDataAsStrings}
                                                    onChange={handleFieldChange}
                                                    columns={3}
                                                    errorFields={errorFields}
                                                    disabledFields={
                                                        disabledFields
                                                    }
                                                    fieldSize="sm"
                                                    repeaters={repeaterData}
                                                    onRepeaterChange={
                                                        handleRepeaterChange
                                                    }
                                                />
                                            </Section>
                                        ))}
                                    </div>
                                ) : configReady ? (
                                    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                        <p className="text-sm">
                                            {t(
                                                'config.testing.noData',
                                                'No product data found. Ensure product is properly configured.'
                                            )}
                                        </p>
                                    </div>
                                ) : null}
                            </>
                        ) : null}

                        {/* Step 2: Review & Calculate */}
                        {currentStep === 2 ? (
                            <div className="space-y-6">
                                <ReviewSummary
                                    inputValues={inputValues}
                                    keywordsBySection={keywordsBySection()}
                                    filledCount={filledCount}
                                    mandatoryErrors={mandatoryErrors}
                                    isFieldVisible={isFieldVisible}
                                    repeaterKeywords={repeaterKeywords}
                                    childKeywords={childKeywords}
                                    repeaterData={repeaterData}
                                />

                                {calcRequestJson || calcResponse ? (
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                                        <JsonPanel
                                            title={t(
                                                'config.testing.requestPayload',
                                                'Request Payload'
                                            )}
                                            json={calcRequestJson}
                                            className="min-h-75"
                                        />
                                        <ResponseSummary
                                            response={calcResponse}
                                        />
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {/* Step 3: Results */}
                        {currentStep === 3 ? (
                            <div className="space-y-4">
                                {calcResponse ? (
                                    <div
                                        className={clsx(
                                            'flex items-center gap-3 px-4 py-3 rounded-lg border',
                                            calcResponse.statusCode === 200
                                                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                                                : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
                                        )}
                                    >
                                        {calcResponse.statusCode === 200 ? (
                                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                                        ) : (
                                            <AlertCircle className="w-5 h-5 shrink-0" />
                                        )}
                                        <span className="text-sm font-medium">
                                            {calcResponse.statusCode === 200
                                                ? t(
                                                      'config.testing.calcSuccess',
                                                      'Validation and calculation completed successfully'
                                                  )
                                                : t(
                                                      'config.testing.calcFailed',
                                                      'Validation failed — check details below'
                                                  )}
                                        </span>
                                        <Badge
                                            variant={
                                                calcResponse.statusCode === 200
                                                    ? 'success'
                                                    : 'danger'
                                            }
                                            size="sm"
                                            className="ml-auto"
                                        >
                                            {calcResponse.statusCode}
                                        </Badge>
                                    </div>
                                ) : null}

                                <JsonPanel
                                    title={t(
                                        'config.testing.fullResponse',
                                        'Full API Response'
                                    )}
                                    json={calcResponseJson}
                                    className="min-h-125"
                                />

                                {calcRequestJson ? (
                                    <JsonPanel
                                        title={t(
                                            'config.testing.requestPayload',
                                            'Request Payload'
                                        )}
                                        json={calcRequestJson}
                                        className="min-h-75"
                                    />
                                ) : null}

                                {calcCurlCommand ? (
                                    <JsonPanel
                                        title={t(
                                            'config.testing.curlCommand',
                                            'cURL Command'
                                        )}
                                        json={calcCurlCommand}
                                        className="min-h-50"
                                    />
                                ) : null}
                            </div>
                        ) : null}

                        {currentStep === 3 &&
                        !calcResponse &&
                        !calcResponseJson ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
                                <BarChart3 className="w-12 h-12 mb-3 opacity-50" />
                                <p className="text-sm font-medium">
                                    {t(
                                        'config.testing.noResults',
                                        'No results yet'
                                    )}
                                </p>
                                <p className="text-xs mt-1">
                                    {t(
                                        'config.testing.goBackToStep2',
                                        'Go back to Step 2 and run Validate & Calculate'
                                    )}
                                </p>
                            </div>
                        ) : null}
                    </div>
                </div>
            </FormProvider>

            {/* Footer Navigation */}
            <div className="bg-gray-50 dark:bg-slate-800 rounded-b-xl">
                <TestingWizardFooter
                    currentStep={currentStep}
                    totalSteps={totalSteps}
                    onPrevious={prevStep}
                    onNext={nextStep}
                    onCalculate={handleValidateAndCalculate}
                    isCalculating={isCalculating}
                    isLastStep={currentStep === totalSteps}
                />
            </div>
        </div>
    )
}

// ============================================================================
// Page Component (wraps content with ProductConfigProvider)
// ============================================================================

export function ProductTestingPage() {
    return (
        <ProductConfigProvider>
            <ProductTestingContent />
        </ProductConfigProvider>
    )
}

export default ProductTestingPage
