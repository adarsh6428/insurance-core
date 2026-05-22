/**
 * CssConfirmationDialog
 * Simple Yes/No confirmation before CSS save.
 * Matches DB: modal_SaveCssChanges with btn_YesAgreeToApply / btn_NotAgreeToApply
 */

import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface CssConfirmationDialogProps {
    isOpen: boolean
    onConfirm: () => void
    onCancel: () => void
    isLoading: boolean
}

export function CssConfirmationDialog({
    isOpen,
    onConfirm,
    onCancel,
    isLoading,
}: CssConfirmationDialogProps) {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            title={t('config.docConfig.confirmCssSave', 'Save CSS Changes?')}
            icon={<AlertTriangle className="w-5 h-5 text-amber-500" />}
            size="sm"
        >
            <div className="p-4 space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t(
                        'config.docConfig.cssConfirmMessage',
                        'Do you want to save the CSS changes? This will apply the styling to the document.'
                    )}
                </p>
                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={isLoading}
                    >
                        {t('common.no', 'No')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onConfirm}
                        loading={isLoading}
                    >
                        {t('common.yes', 'Yes')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
