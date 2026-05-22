import { type FC, type ReactNode } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

interface DeleteConfirmModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
    isDeleting: boolean
    title?: string
    message?: string
    /** Content displayed in the highlighted danger zone (e.g. item name/details) */
    details?: ReactNode
}

export const DeleteConfirmModal: FC<DeleteConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    isDeleting,
    title,
    message,
    details,
}) => {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title || t('common.deleteTitle', 'Delete')}
            icon={<AlertTriangle className="w-5 h-5 text-rose-500" />}
            size="sm"
            closable={!isDeleting}
            footer={
                <div className="flex items-center justify-end gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isDeleting}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={onConfirm}
                        loading={isDeleting}
                        icon={!isDeleting ? undefined : <Loader2 />}
                    >
                        {t('common.delete', 'Delete')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-3">
                <p className="text-sm text-gray-600 dark:text-slate-400">
                    {message ||
                        t(
                            'common.deleteWarning',
                            'Are you sure you want to delete this item? This action cannot be undone.'
                        )}
                </p>
                {details && (
                    <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800">
                        {details}
                    </div>
                )}
            </div>
        </Modal>
    )
}
