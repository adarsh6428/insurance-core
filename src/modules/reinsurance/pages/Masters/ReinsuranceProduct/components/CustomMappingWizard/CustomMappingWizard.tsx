/**
 * CustomMappingWizard Component
 * Multi-step wizard for cession rules and program mapping
 */
import { ArrowLeft, ArrowRight, Save, Settings2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import { useCustomMappingWizard } from '../../hooks/useCustomMappingWizard'
import type { IReinsuranceProduct } from '../../types'

import { CessionSetupStep } from './CessionSetupStep'
import { ProgramMappingStep } from './ProgramMappingStep'

interface CustomMappingWizardProps {
    isOpen: boolean
    onClose: () => void
    product: IReinsuranceProduct
    onSaveSuccess: () => void
    isEmbedded?: boolean
}

export function CustomMappingWizard({
    isOpen,
    onClose,
    product,
    onSaveSuccess,
    isEmbedded = false,
}: CustomMappingWizardProps) {
    const { t } = useTranslation()

    const wizard = useCustomMappingWizard({
        product,
        isOpen,
        onClose,
        onSaveSuccess,
    })

    const renderStepContent = () => {
        switch (wizard.currentStep) {
            case 0:
                return (
                    <CessionSetupStep
                        cessionRules={wizard.cessionRules}
                        conditionFields={wizard.conditionFields}
                        errors={wizard.formErrors}
                        onAddCession={wizard.addCession}
                        onUpdateCession={wizard.updateCession}
                        onDeleteCession={wizard.deleteCession}
                        onToggleCessionExpanded={wizard.toggleCessionExpanded}
                        onAddCondition={wizard.addCondition}
                        onUpdateCondition={wizard.updateCondition}
                        onDeleteCondition={wizard.deleteCondition}
                    />
                )
            case 1:
                return (
                    <ProgramMappingStep
                        programMappings={wizard.programMappings}
                        availablePrograms={wizard.availablePrograms}
                        errors={wizard.formErrors}
                        onUpdateMapping={wizard.updateProgramMapping}
                        onToggleVariation={wizard.toggleVariation}
                        onAddVariation={wizard.addVariation}
                        onUpdateVariation={wizard.updateVariation}
                        onDeleteVariation={wizard.deleteVariation}
                    />
                )
            default:
                return null
        }
    }

    const modalTitle = `${t('reinsurance.reinsuranceProduct.customMapping', 'Custom Mapping')} - ${product.productcode} - ${product.productname}`

    const content = (
        <div
            className="flex flex-col -mx-5 -mt-4"
            style={{ height: 'calc(80vh - 60px)', maxHeight: '700px' }}
        >
            {/* Step Indicator */}
            <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                {/* Progress Bar */}
                <div className="relative h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden mb-4">
                    <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-500 ease-out"
                        style={{
                            width: `${((wizard.currentStep + 1) / wizard.steps.length) * 100}%`,
                        }}
                    />
                </div>

                {/* Steps */}
                <div className="flex justify-between">
                    {wizard.steps.map((step, index) => {
                        const isActive = index === wizard.currentStep
                        const isCompleted = step.isComplete
                        const isClickable =
                            index < wizard.currentStep || isCompleted

                        return (
                            <button
                                key={step.id}
                                type="button"
                                onClick={() =>
                                    isClickable && wizard.handleStepClick(index)
                                }
                                disabled={!isClickable}
                                className={`flex flex-row items-start gap-3 flex-1 group ${
                                    isClickable
                                        ? 'cursor-pointer'
                                        : 'cursor-default'
                                }`}
                            >
                                <div
                                    className={`relative w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 flex-shrink-0 ${
                                        isActive
                                            ? 'bg-primary-600 text-white ring-4 ring-primary-100 dark:ring-primary-900'
                                            : isCompleted
                                              ? 'bg-emerald-500 text-white'
                                              : step.hasErrors
                                                ? 'bg-rose-500 text-white'
                                                : 'bg-gray-200 dark:bg-slate-600 text-gray-500 dark:text-gray-400'
                                    }`}
                                >
                                    {index + 1}
                                </div>

                                <div className="text-left">
                                    <span
                                        className={`block text-sm font-medium transition-colors ${
                                            isActive
                                                ? 'text-primary-600 dark:text-primary-400'
                                                : isCompleted
                                                  ? 'text-emerald-600 dark:text-emerald-400'
                                                  : step.hasErrors
                                                    ? 'text-rose-600 dark:text-rose-400'
                                                    : 'text-gray-500 dark:text-gray-400'
                                        }`}
                                    >
                                        {step.title}
                                    </span>
                                    <span className="block text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                        {step.description}
                                    </span>
                                </div>
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Content Area - Scrollable */}
            <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
                {renderStepContent()}

                {/* General Error */}
                {wizard.formErrors.general && (
                    <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                        <p className="text-sm text-rose-600 dark:text-rose-400">
                            {wizard.formErrors.general}
                        </p>
                    </div>
                )}
            </div>

            {/* Footer Navigation */}
            <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
                <div>
                    {wizard.currentStep > 0 && (
                        <Button
                            variant="outline"
                            onClick={wizard.handleBack}
                            disabled={wizard.isSaving}
                            icon={<ArrowLeft className="w-4 h-4" />}
                        >
                            {t('common.back', 'Back')}
                        </Button>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={wizard.isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>

                    {wizard.currentStep === 0 && (
                        <Button
                            variant="outline"
                            onClick={wizard.handleSaveWithoutMapping}
                            loading={wizard.isSaving}
                        >
                            {t(
                                'reinsurance.reinsuranceProduct.saveWithoutMapping',
                                'Save Without Mapping'
                            )}
                        </Button>
                    )}

                    {wizard.currentStep < wizard.steps.length - 1 ? (
                        <Button
                            variant="primary"
                            onClick={wizard.handleNext}
                            disabled={wizard.isSaving}
                            iconPosition="right"
                            icon={<ArrowRight className="w-4 h-4" />}
                        >
                            {t(
                                'reinsurance.reinsuranceProduct.nextMapPrograms',
                                'Next: Map Programs'
                            )}
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            onClick={wizard.handleSaveComplete}
                            loading={wizard.isSaving}
                            icon={<Save className="w-4 h-4" />}
                            className="bg-emerald-600 hover:bg-emerald-700"
                        >
                            {t(
                                'reinsurance.reinsuranceProduct.saveProductSetup',
                                'Save Product Setup'
                            )}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )

    if (isEmbedded) {
        return content
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={modalTitle}
            icon={<Settings2 className="w-5 h-5" />}
            size="full"
            footer={null}
        >
            {content}
        </Modal>
    )
}

export default CustomMappingWizard
