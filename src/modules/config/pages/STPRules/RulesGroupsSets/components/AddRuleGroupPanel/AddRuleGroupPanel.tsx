import { ClipboardList, FileText, Layers } from 'lucide-react'

import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import { useAddRuleGroupPanel } from '../../../../../hooks/STPRules/useAddRuleGroupPanel'
import type { IAddRuleGroupPanelProps } from '../../../../../types/STPRules/stpRuleDetail.types'

import { AddRulesStep } from './AddRulesStep'
import { BasicDetailsStep } from './BasicDetailsStep'
import { PanelFooter } from './PanelFooter'

const STEP_ICONS = {
    'basic-details': <FileText className="w-4 h-4" />,
    'add-rules': <ClipboardList className="w-4 h-4" />,
}

export function AddRuleGroupPanel({
    isOpen,
    onClose,
    lob,
    availableRules,
    isLoadingRules,
}: IAddRuleGroupPanelProps) {
    const { t } = useTranslation()
    const panel = useAddRuleGroupPanel(isOpen, onClose, lob)

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={t('config.stp.addRuleGroup.title', 'Add New Group')}
            headerIcon={<Layers className="w-5 h-5" />}
            size="wide"
            contentClassName="px-4 sm:px-6 py-5"
            footer={
                <PanelFooter
                    currentStep={panel.currentStep}
                    isSaving={panel.isSaving}
                    selectedCount={panel.selectedRuleUids.length}
                    onNext={panel.handleNextStep}
                    onSave={panel.handleSave}
                    onCancel={panel.handleClose}
                />
            }
        >
            {/* Step Indicator */}
            <div className="pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
                <StepIndicator
                    steps={panel.steps}
                    currentStep={panel.currentStep}
                    visitedSteps={panel.visitedSteps}
                    onStepClick={panel.handleStepClick}
                    stepIcons={STEP_ICONS}
                    variant="bar"
                    compact
                />
            </div>

            {panel.currentStep === 'basic-details' ? (
                <BasicDetailsStep form={panel.form} panel={panel} />
            ) : (
                <AddRulesStep
                    availableRules={availableRules}
                    isLoadingRules={isLoadingRules}
                    selectedRuleUids={panel.selectedRuleUids}
                    onToggleRule={panel.handleToggleRule}
                    onSelectAll={panel.handleSelectAllRules}
                />
            )}
        </SlidePanel>
    )
}
