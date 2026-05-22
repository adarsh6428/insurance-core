import { useCallback } from 'react'
import { ChevronRight, Grid3X3, Layers } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import { useMedicalGridTemplatePanel } from '../../../../hooks/STPRules/useMedicalGridTemplatePanel'
import type { MedicalGridTemplatePanelProps } from '../../../../types/STPRules/medicalGridTemplate.types'
import { ParameterSetStep } from './ParameterSetStep'
import { MedicalGridStep } from './MedicalGridStep'

// ============================================================================
// Step Icons
// ============================================================================

const STEP_ICONS = {
    'parameter-set': <Layers className="w-4 h-4" />,
    'medical-grid': <Grid3X3 className="w-4 h-4" />,
}

// ============================================================================
// Component
// ============================================================================

export function MedicalGridTemplatePanel({
    isOpen,
    onClose,
    lob,
    templateuid,
    editData,
    forceEditMode,
}: MedicalGridTemplatePanelProps) {
    const { t } = useTranslation()
    const panel = useMedicalGridTemplatePanel(
        isOpen,
        onClose,
        lob,
        templateuid,
        editData,
        forceEditMode
    )

    const title = panel.isEditMode
        ? t('config.stp.template.editParameterSet', 'Edit Parameter Set')
        : t('config.stp.template.chooseParameterSet', 'Choose Parameter Set')

    const isCardMode = panel.viewMode === 'card'

    // ============ CARD MODE: Render step content ============
    const renderStepContent = useCallback(
        (stepId: string) => {
            switch (stepId) {
                case 'parameter-set':
                    return (
                        <ParameterSetStep
                            parameterSets={panel.filteredParameterSets}
                            isLoading={panel.isLoadingParameterSets}
                            selectedUid={panel.selectedParameterSetUid}
                            onSelect={panel.handleSelectParameterSet}
                            search={panel.parameterSetSearch}
                            onSearchChange={panel.setParameterSetSearch}
                        />
                    )
                case 'medical-grid':
                    return (
                        <MedicalGridStep
                            medicalGrids={panel.filteredMedicalGrids}
                            isLoading={panel.isLoadingMedicalGrids}
                            selectedUid={panel.selectedMedicalGridUid}
                            onSelect={panel.handleSelectMedicalGrid}
                            search={panel.medicalGridSearch}
                            onSearchChange={panel.setMedicalGridSearch}
                        />
                    )
                default:
                    return null
            }
        },
        [panel]
    )

    // ============ CARD MODE: Render step footer ============
    const renderStepFooter = useCallback(
        (stepId: string) => {
            const isLast = stepId === 'medical-grid'
            return (
                <div className="flex justify-end pt-2">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={
                            isLast ? panel.handleSave : panel.handleNextStep
                        }
                        disabled={!panel.canContinue || panel.isSaving}
                        loading={isLast && panel.isSaving}
                    >
                        {isLast
                            ? t('common.save', 'Save')
                            : t('common.continue', 'Continue')}
                        {!isLast ? <ChevronRight className="w-4 h-4" /> : null}
                    </Button>
                </div>
            )
        },
        [
            panel.handleNextStep,
            panel.handleSave,
            panel.canContinue,
            panel.isSaving,
            t,
        ]
    )

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={title}
            subtitle={lob}
            headerIcon={<Grid3X3 className="w-5 h-5" />}
            size="wide"
            preventBodyScroll
            contentClassName="px-4 sm:px-6 py-5"
            footer={
                !isCardMode ? (
                    <div className="flex items-center justify-end">
                        <div className="flex items-center gap-2.5">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={panel.handleClose}
                                disabled={panel.isSaving}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            {panel.isLastStep ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={panel.handleSave}
                                    disabled={
                                        !panel.canContinue || panel.isSaving
                                    }
                                    loading={panel.isSaving}
                                >
                                    {t('common.save', 'Save')}
                                </Button>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={panel.handleNextStep}
                                    disabled={!panel.canContinue}
                                >
                                    {t('common.continue', 'Continue')}
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                ) : null
            }
        >
            {/* Card Mode */}
            {isCardMode ? (
                <StepIndicator
                    steps={panel.steps}
                    currentStep={panel.currentStep}
                    visitedSteps={panel.visitedSteps}
                    onStepClick={panel.handleStepClick}
                    stepIcons={STEP_ICONS}
                    variant="bar"
                    compact
                    showViewToggle={panel.isEditMode}
                    viewMode={panel.viewMode}
                    onViewModeChange={panel.setViewMode}
                    renderStepContent={renderStepContent}
                    renderStepFooter={renderStepFooter}
                />
            ) : null}

            {/* Stepper Mode */}
            {!isCardMode ? (
                <>
                    <div className="pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                        <StepIndicator
                            steps={panel.steps}
                            currentStep={panel.currentStep}
                            visitedSteps={panel.visitedSteps}
                            onStepClick={panel.handleStepClick}
                            stepIcons={STEP_ICONS}
                            variant="bar"
                            compact
                            showViewToggle={panel.isEditMode}
                            viewMode={panel.viewMode}
                            onViewModeChange={panel.setViewMode}
                        />
                    </div>

                    {panel.currentStep === 'parameter-set' ? (
                        <ParameterSetStep
                            parameterSets={panel.filteredParameterSets}
                            isLoading={panel.isLoadingParameterSets}
                            selectedUid={panel.selectedParameterSetUid}
                            onSelect={panel.handleSelectParameterSet}
                            search={panel.parameterSetSearch}
                            onSearchChange={panel.setParameterSetSearch}
                        />
                    ) : null}

                    {panel.currentStep === 'medical-grid' ? (
                        <MedicalGridStep
                            medicalGrids={panel.filteredMedicalGrids}
                            isLoading={panel.isLoadingMedicalGrids}
                            selectedUid={panel.selectedMedicalGridUid}
                            onSelect={panel.handleSelectMedicalGrid}
                            search={panel.medicalGridSearch}
                            onSearchChange={panel.setMedicalGridSearch}
                        />
                    ) : null}
                </>
            ) : null}
        </SlidePanel>
    )
}
