import { Layers, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'

import { useEditRuleGroupPanel } from '../../../../hooks/STPRules/useEditRuleGroupPanel'
import type { IEditRuleGroupPanelProps } from '../../../../types/STPRules/stpRuleDetail.types'
import { BasicDetailsStep } from './AddRuleGroupPanel/BasicDetailsStep'

export function EditRuleGroupPanel({
    isOpen,
    onClose,
    group,
    lob,
}: IEditRuleGroupPanelProps) {
    const { t } = useTranslation()
    const panel = useEditRuleGroupPanel(isOpen, onClose, group, lob)

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={panel.handleClose}
            title={t('config.stp.editRuleGroup.title', 'Edit Rule Group')}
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
                        disabled={panel.isSaving}
                    >
                        {panel.isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('common.update', 'Update')}
                    </Button>
                </div>
            }
        >
            <BasicDetailsStep form={panel.form} panel={panel} />
        </SlidePanel>
    )
}
