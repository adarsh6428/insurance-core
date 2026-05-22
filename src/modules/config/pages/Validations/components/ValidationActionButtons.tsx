import { Plus, Save } from 'lucide-react'

import { Button } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type { ValidationActionButtonsProps } from '../../../types'

export function ValidationActionButtons({
    activeTab,
    isSequenceDirty,
    onAddRule,
    onSaveSequence,
}: ValidationActionButtonsProps) {
    const { t } = useTranslation()

    const showAddRule = activeTab === 'product-rules'
    const showSaveSequence = isSequenceDirty

    if (!showAddRule && !showSaveSequence) return null

    return (
        <div className="flex items-center gap-2 mb-4">
            {showAddRule ? (
                <Button variant="outline" size="sm" onClick={onAddRule}>
                    <Plus className="w-4 h-4" />
                    {t('config.validations.addNewRule', 'Add New Rule')}
                </Button>
            ) : null}
            {showSaveSequence ? (
                <Button variant="outline" size="sm" onClick={onSaveSequence}>
                    <Save className="w-4 h-4" />
                    {t('config.validations.saveSequence', 'Save Sequence')}
                </Button>
            ) : null}
        </div>
    )
}
