/**
 * BrokerDeleteModal - Delete confirmation modal for brokers
 */
import { ConfirmModal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type { Broker } from '@/types/reinsurance'
import { Trash2 } from 'lucide-react'

interface BrokerDeleteModalProps {
    isOpen: boolean
    broker: Broker | null
    isDeleting: boolean
    onClose: () => void
    onConfirm: () => void
}

export const BrokerDeleteModal = ({
    isOpen,
    broker,
    isDeleting,
    onClose,
    onConfirm,
}: BrokerDeleteModalProps) => {
    const { t } = useLanguage()

    if (!broker) return null

    return (
        <ConfirmModal
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title={t('reinsurance.pages.brokers.deleteBroker', 'Delete Broker')}
            message={t(
                'reinsurance.pages.brokers.deleteConfirmation',
                'Are you sure you want to delete {{name}}? This action cannot be undone.',
                { name: broker.brokerName }
            )}
            confirmText={t('common.delete', 'Delete')}
            cancelText={t('common.cancel', 'Cancel')}
            variant="danger"
            icon={<Trash2 className="w-5 h-5" />}
            loading={isDeleting}
        />
    )
}
