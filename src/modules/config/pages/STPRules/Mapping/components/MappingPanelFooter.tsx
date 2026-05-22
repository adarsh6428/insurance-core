import { ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { IMappingPanelFooterProps } from '../../../../types/STPRules/stpRuleDetail.types'

export function MappingPanelFooter({
    canContinue,
    isLastStep,
    isSaving,
    onNext,
    onSave,
    onCancel,
}: IMappingPanelFooterProps) {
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
                {isLastStep ? (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onSave}
                        disabled={!canContinue || isSaving}
                        loading={isSaving}
                    >
                        {t(
                            'config.stp.mapping.createMapping',
                            'Create Mapping'
                        )}
                    </Button>
                ) : (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onNext}
                        disabled={!canContinue}
                    >
                        {t('common.continue', 'Continue')}
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                )}
            </div>
        </div>
    )
}
