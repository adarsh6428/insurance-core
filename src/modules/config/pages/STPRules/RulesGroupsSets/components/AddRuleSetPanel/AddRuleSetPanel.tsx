import { ClipboardList, FileText, FolderOpen } from 'lucide-react'

import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'

import { useAddRuleSetPanel } from '../../../../../hooks/STPRules/useAddRuleSetPanel'
import type { IAddRuleSetPanelProps } from '../../../../../types/STPRules/stpRuleDetail.types'

import { AddGroupsStep } from './AddGroupsStep'
import { RuleSetBasicDetailsStep } from './RuleSetBasicDetailsStep'
import { RuleSetPanelFooter } from './RuleSetPanelFooter'

const STEP_ICONS = {
    'basic-details': <FileText className="w-4 h-4" />,
    'add-groups': <ClipboardList className="w-4 h-4" />,
}

const TITLE_MAP = {
    add: 'Add New Set',
    edit: 'Edit Rule Set',
    'add-group': 'Add Groups to Set',
}

export function AddRuleSetPanel({
    isOpen,
    onClose,
    lob,
    availableGroups,
    isLoadingGroups,
    editingRuleSet,
    mode = 'add',
}: IAddRuleSetPanelProps) {
    const { t } = useTranslation()
    const panel = useAddRuleSetPanel(isOpen, onClose, lob, editingRuleSet, mode)

    const title = t(`config.stp.ruleSetPanel.${mode}`, TITLE_MAP[mode])
    const showStepper = mode === 'add'

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={title}
            headerIcon={<FolderOpen className="w-5 h-5" />}
            size="wide"
            contentClassName="px-4 sm:px-6 py-5"
            footer={
                <RuleSetPanelFooter
                    currentStep={panel.currentStep}
                    isSaving={panel.isSaving}
                    selectedCount={panel.selectedGroupUids.length}
                    mode={mode}
                    onNext={panel.handleNextStep}
                    onSave={panel.handleSave}
                    onCancel={panel.handleClose}
                />
            }
        >
            {/* Step Indicator — only in add mode (both steps) */}
            {showStepper ? (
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
            ) : null}

            {panel.currentStep === 'basic-details' ? (
                <RuleSetBasicDetailsStep form={panel.form} panel={panel} />
            ) : (
                <AddGroupsStep
                    availableGroups={availableGroups}
                    isLoadingGroups={isLoadingGroups}
                    selectedGroupUids={panel.selectedGroupUids}
                    onToggleGroup={panel.handleToggleGroup}
                    onSelectAll={panel.handleSelectAllGroups}
                />
            )}
        </SlidePanel>
    )
}
