import { useState, useEffect } from 'react'

import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { type Step } from '@/types/stepIndicator.types'
import { useTranslation } from '@/context/LanguageContext'
import type { InsuredCategorySidePanelProps } from '@/modules/config/types/ProductGenericSetup/types'
import { InsuredCategoryTab } from './InsuredCategoryTab'
import { FamilyComboTab } from './FamilyComboTab'

type StepType = 'insuredCategory' | 'familyCombo'

export const InsuredCategorySidePanel: React.FC<
    InsuredCategorySidePanelProps
> = ({
    isOpen,
    onClose,
    coverageType,
    coverageTypeDisplay,
    hasFamilyCombo,
}) => {
    const { t } = useTranslation()
    const [currentStep, setCurrentStep] = useState<StepType>('insuredCategory')
    const [saveResponseData, setSaveResponseData] = useState<unknown>(null)

    // Reset step when panel opens or coverageType changes
    useEffect(() => {
        if (isOpen) {
            setCurrentStep('insuredCategory')
            setSaveResponseData(null)
        }
    }, [isOpen, coverageType])

    const steps: Step[] = [
        {
            id: 'insuredCategory',
            label: t(
                'config.products.insuredCategory.title',
                'Insured Category'
            ),
            description: t(
                'config.products.insuredCategory.description',
                'Configure insured categories and their properties'
            ),
            isComplete: false,
        },
        ...(hasFamilyCombo
            ? [
                  {
                      id: 'familyCombo',
                      label: t(
                          'config.products.familyCombo.title',
                          'Family Combo'
                      ),
                      description: t(
                          'config.products.familyCombo.description',
                          'Configure family combinations and rules'
                      ),
                      isComplete: false,
                  },
              ]
            : []),
    ]

    const handleStepClick = (stepId: string) => {
        setCurrentStep(stepId as StepType)
    }

    const renderStepContent = () => {
        switch (currentStep) {
            case 'insuredCategory':
                return (
                    <InsuredCategoryTab
                        coverageType={coverageType || ''}
                        coverageTypeDisplay={coverageTypeDisplay}
                        onNextStep={(responseData) => {
                            if (hasFamilyCombo) {
                                setSaveResponseData(responseData)
                                handleStepClick('familyCombo')
                            } else {
                                onClose()
                            }
                        }}
                    />
                )
            case 'familyCombo':
                return (
                    <FamilyComboTab
                        coverageType={coverageType}
                        onCompleteSetup={onClose}
                        insuredCategorySaveResponse={saveResponseData}
                    />
                )
            default:
                return (
                    <InsuredCategoryTab
                        coverageType={coverageType || ''}
                        coverageTypeDisplay={coverageTypeDisplay}
                        onNextStep={(responseData) => {
                            if (hasFamilyCombo) {
                                setSaveResponseData(responseData)
                                handleStepClick('familyCombo')
                            } else {
                                onClose()
                            }
                        }}
                    />
                )
        }
    }

    if (!isOpen) return null

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'config.products.coverageType.manageSetup',
                'Manage Setup'
            )}
            subtitle={coverageType ? `Coverage Type: ${coverageType}` : ''}
            size="full"
            className="w-[100vw] md:w-[80vw]"
            contentClassName="px-4 sm:px-6 lg:px-5 py-6"
        >
            {/* Horizontal Stepper - matching RateTable styling */}
            <div className="pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <StepIndicator
                    steps={steps}
                    currentStep={currentStep}
                    onStepClick={handleStepClick}
                    variant="bar"
                    compact={true}
                />
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-auto">{renderStepContent()}</div>
        </SlidePanel>
    )
}
