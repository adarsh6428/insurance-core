/**
 * DeleteConfirmModal
 * Confirmation dialog before deleting a cession group
 */
import { AlertTriangle, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

interface DeleteConfirmModalProps {
    isOpen: boolean
    isDeleting: boolean
    cessionname: string | null
    cessiongroupcode: string
    onConfirm: () => void
    onCancel: () => void
}

export function DeleteConfirmModal({
    isOpen,
    isDeleting,
    cessionname,
    cessiongroupcode,
    onConfirm,
    onCancel,
}: DeleteConfirmModalProps) {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            title={t(
                'reinsurance.cessionConfig.deleteTitle',
                'Delete Cession Group'
            )}
            icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
            size="sm"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={isDeleting}
                        icon={<X />}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="danger"
                        onClick={onConfirm}
                        loading={isDeleting}
                        icon={<Trash2 className="w-4 h-4" />}
                    >
                        {t('common.delete', 'Delete')}
                    </Button>
                </div>
            }
        >
            <p className="text-sm text-gray-600 dark:text-gray-400">
                {t(
                    'reinsurance.cessionConfig.deleteConfirm',
                    'Are you sure you want to delete the cession group'
                )}{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                    {cessionname || cessiongroupcode}
                </span>{' '}
                {cessionname && (
                    <>
                        (
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                            {cessiongroupcode}
                        </span>
                        ){' '}
                    </>
                )}
                ?{' '}
                {t(
                    'reinsurance.cessionConfig.deleteWarning',
                    'This action cannot be undone.'
                )}
            </p>
        </Modal>
    )
}
