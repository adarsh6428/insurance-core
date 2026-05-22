import { ChevronRight, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IPanelFooterProps } from '../../../../../types/STPRules/stpRuleDetail.types'

export function PanelFooter({
    currentStep,
    isSaving,
    selectedCount,
    onNext,
    onSave,
    onCancel,
}: IPanelFooterProps) {
    const { t } = useTranslation()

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
                {currentStep === 'basic-details' ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onNext}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('common.nextStep', 'Next Step')}
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                ) : (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onSave}
                        disabled={isSaving || selectedCount === 0}
                    >
                        {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : null}
                        {t('config.stp.addRuleGroup.saveGroup', 'Save Group')}
                    </Button>
                )}
            </div>
        </div>
    )
}
