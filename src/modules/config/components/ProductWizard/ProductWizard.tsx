/**
 * Product Wizard
 * Multi-step wizard for creating and editing products
 */

import { useState, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import {
    X,
    Package,
    FileText,
    Settings,
    Shield,
    CheckCircle,
    ChevronRight,
    ChevronLeft,
    Save,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useConfigStore } from '../../store'
import { useCreateProduct, useUpdateProduct } from '../../hooks'
import type { SaveProductData } from '../../types'
import {
    productWizardSchema,
    type ProductWizardFormData,
} from '../../schemas/productWizard.schema'
import BasicInfoStep from './BasicInfoStep'
import SettingsStep from './SettingsStep'
import CoverageStep from './CoverageStep'
import ReviewStep from './ReviewStep'

// ============================================================================
// Types
// ============================================================================

interface WizardStep {
    id: string
    title: string
    icon: React.ElementType
    description: string
}

const STEP_FIELDS: Partial<Record<number, Array<keyof ProductWizardFormData>>> =
    {
        0: ['productname', 'lobcode', 'sublobcode'],
    }

const initialFormData: ProductWizardFormData = {
    producttype: 'PRODUCT',
    productname: '',
    productcode: '',
    uin: '',
    lobcode: '',
    sublobcode: '',
    effectivedate: '',
    expirydate: '',
    description: '',
    imageurl: '',
    islocked: false,
    iskypapplicable: false,
    iscisapplicable: false,
    ispasaapplicable: false,
    istransactionapplicable: {
        quotation: true,
        policy: true,
        endorsement: true,
        claim: true,
        renewal: true,
    },
    riskItems: [],
    coverages: [],
}

// ============================================================================
// Step Progress Component
// ============================================================================

interface StepProgressProps {
    steps: WizardStep[]
    currentStep: number
    onStepClick: (step: number) => void
    completedSteps: Set<number>
}

function StepProgress({
    steps,
    currentStep,
    onStepClick,
    completedSteps,
}: StepProgressProps) {
    return (
        <div className="flex items-center justify-center py-6 px-4 bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
            <div className="flex items-center gap-2 sm:gap-4">
                {steps.map((step, index) => {
                    const isActive = index === currentStep
                    const isCompleted = completedSteps.has(index)
                    const isPast = index < currentStep
                    const Icon = step.icon

                    return (
                        <div key={step.id} className="flex items-center">
                            <button
                                onClick={() => onStepClick(index)}
                                disabled={!isCompleted && !isActive && !isPast}
                                className={clsx(
                                    'flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200',
                                    isActive &&
                                        'bg-primary-100 dark:bg-primary-900-20 text-primary-700 dark:text-primary-300 shadow-xs',
                                    isCompleted &&
                                        !isActive &&
                                        'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400',
                                    !isActive &&
                                        !isCompleted &&
                                        isPast &&
                                        'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700',
                                    !isActive &&
                                        !isCompleted &&
                                        !isPast &&
                                        'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
                                        isActive && 'bg-primary-600 text-white',
                                        isCompleted &&
                                            !isActive &&
                                            'bg-emerald-500 text-white',
                                        !isActive &&
                                            !isCompleted &&
                                            'bg-gray-200 dark:bg-slate-600 text-gray-500 dark:text-gray-400'
                                    )}
                                >
                                    {isCompleted && !isActive ? (
                                        <CheckCircle className="w-4 h-4" />
                                    ) : (
                                        <Icon className="w-4 h-4" />
                                    )}
                                </div>
                                <div className="hidden sm:block text-left">
                                    <div className="text-sm font-medium">
                                        {step.title}
                                    </div>
                                    <div className="text-xs opacity-75">
                                        {step.description}
                                    </div>
                                </div>
                            </button>

                            {index < steps.length - 1 && (
                                <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 mx-1 sm:mx-2" />
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// ============================================================================
// Main Wizard Component
// ============================================================================

export default function ProductWizard() {
    const { t } = useTranslation()
    const {
        productWizardOpen,
        productWizardMode,
        productWizardStep,
        selectedProduct,
        setProductWizardStep,
        closeProductWizard,
        markDirty,
        clearAllDirty,
    } = useConfigStore()

    const createProduct = useCreateProduct()
    const updateProduct = useUpdateProduct()

    const form = useForm<ProductWizardFormData>({
        resolver: zodResolver(productWizardSchema),
        defaultValues: initialFormData,
        mode: 'onBlur',
    })

    const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())

    const steps: WizardStep[] = [
        {
            id: 'basic',
            title: t('config.wizard.steps.basicInfo', 'Basic Info'),
            icon: FileText,
            description: t(
                'config.wizard.steps.basicInfoDesc',
                'Product details'
            ),
        },
        {
            id: 'settings',
            title: t('config.wizard.steps.settings', 'Settings'),
            icon: Settings,
            description: t('config.wizard.steps.settingsDesc', 'Configuration'),
        },
        {
            id: 'coverage',
            title: t('config.wizard.steps.coverage', 'Coverage'),
            icon: Shield,
            description: t(
                'config.wizard.steps.coverageDesc',
                'Risk & coverage'
            ),
        },
        {
            id: 'review',
            title: t('config.wizard.steps.review', 'Review'),
            icon: CheckCircle,
            description: t('config.wizard.steps.reviewDesc', 'Confirm & save'),
        },
    ]

    // Initialize form when wizard opens or mode/product changes
    useEffect(() => {
        if (productWizardMode === 'edit' && selectedProduct) {
            form.reset({
                producttype: selectedProduct.producttype,
                productname: selectedProduct.productname,
                productcode: selectedProduct.productcode,
                uin: selectedProduct.uin || '',
                lobcode: selectedProduct.lobcode,
                sublobcode: selectedProduct.sublobcode,
                effectivedate: selectedProduct.effectivedate || '',
                expirydate: selectedProduct.expirydate || '',
                description: selectedProduct.description || '',
                imageurl: selectedProduct.imageurl || '',
                islocked: selectedProduct.islocked,
                iskypapplicable: selectedProduct.iskypapplicable || false,
                iscisapplicable: selectedProduct.iscisapplicable || false,
                ispasaapplicable: selectedProduct.ispasaapplicable || false,
                istransactionapplicable: {
                    quotation: true,
                    policy: true,
                    endorsement: true,
                    claim: true,
                    renewal: true,
                },
                riskItems: [],
                coverages: [],
            })
        } else {
            form.reset(initialFormData)
        }
        setCompletedSteps(new Set())
    }, [productWizardMode, selectedProduct, productWizardOpen, form])

    // Navigate to a specific step (validates current step when moving forward)
    const goToStep = useCallback(
        async (step: number) => {
            if (step < 0 || step >= steps.length) return

            if (step > productWizardStep) {
                const fields = STEP_FIELDS[productWizardStep]
                if (fields) {
                    const isValid = await form.trigger(fields)
                    if (!isValid) return
                }
                setCompletedSteps(
                    (prev) => new Set([...prev, productWizardStep])
                )
            }

            setProductWizardStep(step)
        },
        [productWizardStep, setProductWizardStep, steps.length, form]
    )

    const handleNext = useCallback(() => {
        goToStep(productWizardStep + 1)
        markDirty('productWizard')
    }, [goToStep, productWizardStep, markDirty])

    const handlePrevious = useCallback(() => {
        setProductWizardStep(productWizardStep - 1)
    }, [productWizardStep, setProductWizardStep])

    const onValid = useCallback(
        async (data: ProductWizardFormData) => {
            const productData: SaveProductData = {
                producttype: data.producttype,
                productname: data.productname,
                productcode:
                    data.productcode ||
                    data.productname
                        .toUpperCase()
                        .replace(/\s+/g, '_')
                        .slice(0, 20),
                uin: data.uin,
                lobcode: data.lobcode,
                sublobcode: data.sublobcode,
                effectivedate: data.effectivedate,
                expirydate: data.expirydate,
                description: data.description,
                imageurl: data.imageurl,
                islocked: data.islocked,
                iskypapplicable: data.iskypapplicable,
                iscisapplicable: data.iscisapplicable,
                ispasaapplicable: data.ispasaapplicable,
            }

            try {
                if (productWizardMode === 'edit' && selectedProduct) {
                    await updateProduct.mutateAsync({
                        productId: selectedProduct.productid,
                        data: productData,
                    })
                } else {
                    await createProduct.mutateAsync(productData)
                }

                clearAllDirty()
                closeProductWizard()
            } catch {
                // Error handling is done by the mutation via toast
            }
        },
        [
            productWizardMode,
            selectedProduct,
            createProduct,
            updateProduct,
            clearAllDirty,
            closeProductWizard,
        ]
    )

    const handleSave = useCallback(() => {
        form.handleSubmit(onValid, (errors) => {
            // Navigate to step with first error
            const step0Fields = STEP_FIELDS[0] ?? []
            if (
                step0Fields.some(
                    (f) => errors[f as keyof typeof errors] !== undefined
                )
            ) {
                setProductWizardStep(0)
            }
        })()
    }, [form, onValid, setProductWizardStep])

    const handleClose = useCallback(() => {
        clearAllDirty()
        closeProductWizard()
    }, [clearAllDirty, closeProductWizard])

    if (!productWizardOpen) return null

    const isLastStep = productWizardStep === steps.length - 1
    const isLoading = createProduct.isPending || updateProduct.isPending

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-xs"
                onClick={handleClose}
            />

            {/* Modal */}
            <FormProvider {...form}>
                <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col mx-4">
                    {/* Header */}
                    <div className="relative overflow-hidden">
                        <div className="absolute inset-0 bg-linear-to-br from-primary-600 via-primary-500 to-primary-700" />
                        <div className="absolute inset-0 overflow-hidden pointer-events-none">
                            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
                            <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-purple-300/20 rounded-full blur-3xl" />
                        </div>
                        <div className="relative px-6 py-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                                    <Package className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white">
                                        {productWizardMode === 'edit'
                                            ? t(
                                                  'config.wizard.editTitle',
                                                  'Edit Product'
                                              )
                                            : t(
                                                  'config.wizard.createTitle',
                                                  'Create Product'
                                              )}
                                    </h2>
                                    <p className="text-primary-200 text-sm">
                                        {productWizardMode === 'edit' &&
                                        selectedProduct
                                            ? selectedProduct.productname
                                            : t(
                                                  'config.wizard.createSubtitle',
                                                  'Configure a new insurance product'
                                              )}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleClose}
                                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Step Progress */}
                    <StepProgress
                        steps={steps}
                        currentStep={productWizardStep}
                        onStepClick={goToStep}
                        completedSteps={completedSteps}
                    />

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {productWizardStep === 0 && <BasicInfoStep />}
                        {productWizardStep === 1 && <SettingsStep />}
                        {productWizardStep === 2 && <CoverageStep />}
                        {productWizardStep === 3 && (
                            <ReviewStep onEdit={goToStep} />
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 bg-gray-50 dark:bg-slate-800/50 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
                        <button
                            onClick={handlePrevious}
                            disabled={productWizardStep === 0}
                            className={clsx(
                                'flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all',
                                productWizardStep === 0
                                    ? 'text-gray-400 cursor-not-allowed'
                                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700'
                            )}
                        >
                            <ChevronLeft className="w-4 h-4" />
                            {t('common.previous', 'Previous')}
                        </button>

                        <div className="text-sm text-gray-500 dark:text-gray-400">
                            {t(
                                'wizard.stepIndicator',
                                'Step {{current}} of {{total}}',
                                {
                                    current: productWizardStep + 1,
                                    total: steps.length,
                                }
                            )}
                        </div>

                        {isLastStep ? (
                            <button
                                onClick={handleSave}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium shadow-lg shadow-primary-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        {t('common.saving', 'Saving...')}
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        {t('common.save', 'Save Product')}
                                    </>
                                )}
                            </button>
                        ) : (
                            <button
                                onClick={handleNext}
                                className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-medium shadow-lg shadow-primary-500/25 transition-all"
                            >
                                {t('common.next', 'Next')}
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </FormProvider>
        </div>
    )
}
