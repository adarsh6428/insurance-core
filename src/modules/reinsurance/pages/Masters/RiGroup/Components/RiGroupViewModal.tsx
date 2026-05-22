/**
 * RiGroupViewModal - Modal for viewing RI Group details
 */
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import type { RIGroup } from '@/types/reinsurance'
import { clsx } from 'clsx'
import {
    Calendar,
    FileText,
    GitBranch,
    Layers,
    Save,
    TrendingUp,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface RiGroupViewModalProps {
    isOpen: boolean
    group: RIGroup | null
    onClose: () => void
    onEdit: () => void
}

const formatDate = (date?: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const InfoItem = ({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode
    label: string
    value: string
}) => (
    <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
        <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg text-slate-500 dark:text-slate-400">
            {icon}
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                {label}
            </p>
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                {value || '-'}
            </p>
        </div>
    </div>
)

export const RiGroupViewModal = ({
    isOpen,
    group,
    onClose,
    onEdit,
}: RiGroupViewModalProps) => {
    const { t } = useTranslation()

    if (!group) return null

    const isProportional = group.groupType === 'PROP'
    const anyGroup = group as any
    const code = isProportional
        ? anyGroup.groupCode
        : anyGroup.xlGroupCode || anyGroup.groupCode
    const name = isProportional
        ? anyGroup.groupName
        : anyGroup.xlGroupName || anyGroup.groupName
    const Icon = isProportional ? Layers : TrendingUp

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                'reinsurance.pages.riGroups.viewGroup',
                'RI Group Details'
            )}
            icon={<GitBranch className="w-5 h-5" />}
            size="lg"
            footer={
                <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={onClose}>
                        {t('common.close', 'Close')}
                    </Button>
                    <Button variant="primary" onClick={onEdit} icon={<Save />}>
                        {t('common.edit', 'Edit')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-6">
                {/* Header Card */}
                <div className="flex items-start gap-4 p-4 bg-linear-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-100 dark:border-blue-800/30">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/40 rounded-xl">
                        <Icon className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-sm font-medium text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded">
                                {code}
                            </span>
                            <span
                                className={clsx(
                                    'px-2 py-0.5 text-xs font-medium rounded-full',
                                    group.isActive
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                )}
                            >
                                {group.isActive
                                    ? t('reinsurance.filters.active', 'Active')
                                    : t(
                                          'reinsurance.filters.inactive',
                                          'Inactive'
                                      )}
                            </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white truncate">
                            {name}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 capitalize">
                            {group.groupType === 'PROP'
                                ? 'Proportional'
                                : 'Non-Proportional'}
                        </p>
                    </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <InfoItem
                        icon={<Calendar className="w-4 h-4" />}
                        label={t(
                            'reinsurance.common.effectiveFrom',
                            'Effective From'
                        )}
                        value={formatDate(anyGroup.effectiveFrom)}
                    />

                    <InfoItem
                        icon={<Calendar className="w-4 h-4" />}
                        label={t(
                            'reinsurance.common.effectiveTo',
                            'Effective To'
                        )}
                        value={formatDate(anyGroup.effectiveTo)}
                    />
                    {group.description && (
                        <div className="sm:col-span-2">
                            <InfoItem
                                icon={<FileText className="w-4 h-4" />}
                                label={t(
                                    'reinsurance.common.description',
                                    'Description'
                                )}
                                value={group.description}
                            />
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    )
}
