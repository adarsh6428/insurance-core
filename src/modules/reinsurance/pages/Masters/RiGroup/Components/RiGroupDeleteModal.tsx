/**
 * RiGroupDeleteModal - Delete confirmation modal for RI Groups
 */
import { ConfirmModal } from '@/components/ui/Modal'
import type { RIGroup } from '@/types/reinsurance'
import { Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface RiGroupDeleteModalProps {
    isOpen: boolean
    group: RIGroup | null
    isDeleting: boolean
    onClose: () => void
    onConfirm: () => void
}

export const RiGroupDeleteModal = ({
    isOpen,
    group,
    isDeleting,
    onClose,
    onConfirm,
}: RiGroupDeleteModalProps) => {
    const { t } = useTranslation()

    if (!group) return null

    // Handle potential different field names if RIGroup is a union without common groupName
    const name = (group as any).groupName || (group as any).xlGroupName || ''

    return (
        <ConfirmModal
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title={t(
                'reinsurance.pages.riGroups.deleteGroup',
                'Delete RI Group'
            )}
            message={t(
                'reinsurance.pages.riGroups.deleteConfirmation',
                'Are you sure you want to delete {{name}}? This action cannot be undone.',
                { name }
            )}
            confirmText={t('common.delete', 'Delete')}
            cancelText={t('common.cancel', 'Cancel')}
            variant="danger"
            icon={<Trash2 className="w-5 h-5" />}
            loading={isDeleting}
        />
    )
}
