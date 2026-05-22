import { Layers, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { useAddRulesToGroupPanel } from '../../../../hooks/STPRules/useAddRulesToGroupPanel'
import type {
    ISTPRule,
    ISTPRuleGroup,
} from '../../../../types/STPRules/stpRuleDetail.types'
import { AddRulesStep } from './AddRuleGroupPanel/AddRulesStep'

interface AddRulesToGroupPanelProps {
    isOpen: boolean
    onClose: () => void
    group: ISTPRuleGroup | null
    availableRules: ISTPRule[]
    isLoadingRules: boolean
}

export function AddRulesToGroupPanel({
    isOpen,
    onClose,
    group,
    availableRules,
    isLoadingRules,
}: AddRulesToGroupPanelProps) {
    const { t } = useTranslation()
    const panel = useAddRulesToGroupPanel(isOpen, onClose, group)

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={`${t('config.stp.addRulesToGroup', 'Add Rules')} — ${group?.validationgroupcode ?? ''}`}
            headerIcon={<Layers className="w-5 h-5" />}
            size="wide"
            contentClassName="px-4 sm:px-6 py-5"
            footer={
                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={panel.handleClose}
                        disabled={panel.isSaving}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={panel.handleSave}
                        disabled={
                            panel.isSaving ||
                            panel.selectedRuleUids.length === 0
                        }
                    >
                        {panel.isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('config.stp.addRuleGroup.saveGroup', 'Save Group')}
                    </Button>
                </div>
            }
        >
            <AddRulesStep
                availableRules={availableRules}
                isLoadingRules={isLoadingRules}
                selectedRuleUids={panel.selectedRuleUids}
                onToggleRule={panel.handleToggleRule}
                onSelectAll={panel.handleSelectAllRules}
            />
        </SlidePanel>
    )
}
