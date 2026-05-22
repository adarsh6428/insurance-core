/**
 * PeriodDeleteModal - Delete confirmation modal for periods
 */
import { ConfirmModal } from '@/components/ui/Modal'
import { useLanguage } from '@/context/LanguageContext'
import type { Period } from '@/types/reinsurance'
import { Trash2 } from 'lucide-react'

interface PeriodDeleteModalProps {
    isOpen: boolean
    period: Period | null
    isDeleting: boolean
    onClose: () => void
    onConfirm: () => void
}

export const PeriodDeleteModal = ({
    isOpen,
    period,
    isDeleting,
    onClose,
    onConfirm,
}: PeriodDeleteModalProps) => {
    const { t } = useLanguage()

    if (!period) return null

    return (
        <ConfirmModal
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title={t('reinsurance.pages.periods.deletePeriod', 'Delete Period')}
            message={t(
                'reinsurance.pages.periods.deleteConfirmation',
                'Are you sure you want to delete "{{name}}"? This action cannot be undone.',
                { name: period.periodName }
            )}
            confirmText={t('common.delete', 'Delete')}
            cancelText={t('common.cancel', 'Cancel')}
            variant="danger"
            icon={<Trash2 className="w-5 h-5" />}
            loading={isDeleting}
        />
    )
}
