import { ChevronRight, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IRuleSetPanelFooterProps } from '../../../../../types/STPRules/stpRuleDetail.types'

export function RuleSetPanelFooter({
    currentStep,
    isSaving,
    selectedCount,
    mode,
    onNext,
    onSave,
    onCancel,
}: IRuleSetPanelFooterProps) {
    const { t } = useTranslation()

    const isEditMode = mode === 'edit'
    const showNextStep = currentStep === 'basic-details' && !isEditMode
    const showEditSave = currentStep === 'basic-details' && isEditMode
    const showSave = currentStep === 'add-groups'

    return (
        <div className="flex items-center justify-end">
            <div className="flex items-center gap-2.5">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onCancel}
                    disabled={isSaving}
                >
                    {t('common.cancel', 'Cancel')}
                </Button>
                {showEditSave ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onNext}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('common.update', 'Update')}
                    </Button>
                ) : null}
                {showNextStep ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onNext}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('common.save', 'Save')}
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                ) : null}
                {showSave ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onSave}
                        disabled={isSaving || selectedCount === 0}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('config.stp.addRuleSet.saveSet', 'Save Rule Set')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}
