/**
 * AttrMapDeleteModal
 * Confirmation dialog before deleting an attribute mapping row
 */
import { AlertTriangle, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useTranslation } from '@/context/LanguageContext'

import type { IRICessionGroupAttrMap } from '../types'

interface AttrMapDeleteModalProps {
    isOpen: boolean
    isDeleting: boolean
    item: IRICessionGroupAttrMap | null
    onConfirm: () => void
    onCancel: () => void
}

export function AttrMapDeleteModal({
    isOpen,
    isDeleting,
    item,
    onConfirm,
    onCancel,
}: AttrMapDeleteModalProps) {
    const { t } = useTranslation()

    return (
        <Modal
            isOpen={isOpen}
            onClose={onCancel}
            title={t(
                'reinsurance.attrMap.deleteTitle',
                'Delete Attribute Mapping'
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
                    'reinsurance.attrMap.deleteConfirm',
                    'Are you sure you want to delete this attribute mapping?'
                )}
            </p>
            {item && (
                <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm space-y-1">
                    <div>
                        <span className="text-gray-500 dark:text-gray-400">
                            Type:{' '}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white">
                            {item.attributetype}
                        </span>
                    </div>
                    <div>
                        <span className="text-gray-500 dark:text-gray-400">
                            Source:{' '}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white">
                            {item.sourcetype}
                        </span>
                    </div>
                    {item.attributekey && (
                        <div>
                            <span className="text-gray-500 dark:text-gray-400">
                                Key:{' '}
                            </span>
                            <span className="font-mono font-semibold text-gray-900 dark:text-white">
                                {item.attributekey}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </Modal>
    )
}
