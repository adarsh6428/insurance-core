/**
 * DeleteRIProductConfigModal - Confirmation modal for deleting RI Product Group
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'
import { AlertTriangle, Trash2 } from 'lucide-react'
import type { IRIProductGroupMaster } from './types'

interface DeleteRIProductConfigModalProps {
    isOpen: boolean
    group: IRIProductGroupMaster | null
    isDeleting: boolean
    onClose: () => void
    onConfirm: () => void
}

export function DeleteRIProductConfigModal({
    isOpen,
    group,
    isDeleting,
    onClose,
    onConfirm,
}: DeleteRIProductConfigModalProps) {
    const { t } = useTranslation()

    if (!group) return null

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.riProductConfig.deleteGroup',
                'Delete Product Group'
            )}
            icon={<Trash2 className="w-5 h-5 text-rose-500" />}
            size="xl"
            className="h-[600px]"
            footer={
                <div className="flex justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isDeleting}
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
            <div className="space-y-4">
                {/* Warning */}
                <div className="flex items-start gap-3 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div className="text-sm text-rose-700 dark:text-rose-300">
                        <p className="font-medium mb-1">
                            {t(
                                'reinsurance.riProductConfig.deleteWarningTitle',
                                'This action cannot be undone'
                            )}
                        </p>
                        <p>
                            {t(
                                'reinsurance.riProductConfig.deleteWarningMessage',
                                'Deleting this product group will remove all associated product mappings.'
                            )}
                        </p>
                    </div>
                </div>

                {/* Group Details */}
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                        {t(
                            'reinsurance.riProductConfig.groupToDelete',
                            'Group to delete'
                        )}
                        :
                    </p>
                    <div className="flex items-center gap-3">
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">
                                {group.riproductgroupname}
                            </p>
                            <p className="text-sm font-mono text-gray-500 dark:text-gray-400">
                                {group.riproductgroupcode}
                            </p>
                        </div>
                    </div>
                    {group.productMappedCount &&
                        group.productMappedCount > 0 && (
                            <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">
                                {t(
                                    'reinsurance.riProductConfig.mappingsWillBeDeleted',
                                    '{{count}} product mappings will also be deleted',
                                    {
                                        count: group.productMappedCount,
                                    }
                                )}
                            </p>
                        )}
                </div>

                {/* Confirmation */}
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t(
                        'reinsurance.riProductConfig.confirmDelete',
                        'Are you sure you want to delete this product group?'
                    )}
                </p>
            </div>
        </Modal>
    )
}
