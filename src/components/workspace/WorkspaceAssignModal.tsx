/**
 * WorkspaceAssignModal — Assignment routing for workspace items
 *
 * Design: Refined fintech utility modal — clean hierarchy, decisive action cards,
 * precise typography. Swiss banking clarity meets modern interaction design.
 */
import React from 'react'
import { UserPlus, RotateCcw, Users, ChevronRight } from 'lucide-react'
import { clsx } from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui'
import type { WorkspaceAssignModalProps } from './types'

// ─── Action Card ─────────────────────────────────────────────────────────────
// Reusable card for quick-action buttons (Assign to Me, Release to Pool)

interface ActionCardProps {
    icon: React.ReactNode
    label: string
    description: string
    onClick: () => void
    disabled: boolean
    color: 'primary' | 'amber'
}

const ActionCard: React.FC<ActionCardProps> = ({
    icon,
    label,
    description,
    onClick,
    disabled,
    color,
}) => {
    const palette = {
        primary: {
            border: 'border-primary-200/80 dark:border-primary-800/60',
            hoverBorder:
                'hover:border-primary-400 dark:hover:border-primary-600',
            bg: 'bg-primary-50/60 dark:bg-primary-950/20',
            hoverBg: 'hover:bg-primary-50 dark:hover:bg-primary-950/40',
            iconBg: 'bg-primary-100 dark:bg-primary-900/50',
            iconText: 'text-primary-600 dark:text-primary-400',
            label: 'text-primary-800 dark:text-primary-200',
            desc: 'text-primary-600/60 dark:text-primary-400/50',
            chevron:
                'text-primary-300 dark:text-primary-700 group-hover:text-primary-500 dark:group-hover:text-primary-400',
            shadow: 'hover:shadow-md hover:shadow-primary-500/8',
        },
        amber: {
            border: 'border-amber-200/80 dark:border-amber-800/60',
            hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-600',
            bg: 'bg-amber-50/60 dark:bg-amber-950/20',
            hoverBg: 'hover:bg-amber-50 dark:hover:bg-amber-950/40',
            iconBg: 'bg-amber-100 dark:bg-amber-900/50',
            iconText: 'text-amber-600 dark:text-amber-400',
            label: 'text-amber-800 dark:text-amber-200',
            desc: 'text-amber-600/60 dark:text-amber-400/50',
            chevron:
                'text-amber-300 dark:text-amber-700 group-hover:text-amber-500 dark:group-hover:text-amber-400',
            shadow: 'hover:shadow-md hover:shadow-amber-500/8',
        },
    }[color]

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={clsx(
                'flex-1 group relative rounded-xl p-3.5',
                'border',
                palette.border,
                palette.bg,
                palette.hoverBorder,
                palette.hoverBg,
                palette.shadow,
                'transition-all duration-200',
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none'
            )}
        >
            <div className="flex items-center gap-3">
                <div
                    className={clsx(
                        'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                        palette.iconBg,
                        palette.iconText,
                        'group-hover:scale-105 transition-transform duration-200'
                    )}
                >
                    {icon}
                </div>
                <div className="text-start flex-1 min-w-0">
                    <span
                        className={clsx('text-sm font-semibold', palette.label)}
                    >
                        {label}
                    </span>
                    <p
                        className={clsx(
                            'text-xs mt-0.5 truncate',
                            palette.desc
                        )}
                    >
                        {description}
                    </p>
                </div>
                <ChevronRight
                    className={clsx(
                        'w-4 h-4 shrink-0',
                        palette.chevron,
                        'group-hover:translate-x-0.5 transition-all duration-200'
                    )}
                />
            </div>
        </button>
    )
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

export const WorkspaceAssignModal: React.FC<WorkspaceAssignModalProps> = ({
    isOpen,
    onClose,
    title,
    itemId,
    itemLabel,
    teamMembers,
    selectedMemberId,
    onMemberSelect,
    onAssignToSelf,
    onReleaseToPool,
    onAssign,
    isAssigning,
    excludeMemberId,
}) => {
    const { t } = useTranslation()

    const availableMembers = excludeMemberId
        ? teamMembers.filter((m) => m.id !== excludeMemberId)
        : teamMembers

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            subtitle={
                itemId
                    ? t(
                          'workspace.assignSubtitle',
                          '{{itemLabel}} {{itemId}}',
                          { itemLabel, itemId }
                      )
                    : undefined
            }
            icon={
                <UserPlus className="w-4.5 h-4.5 text-primary-600 dark:text-primary-400" />
            }
            size="sm"
        >
            <div className="space-y-4">
                {/* Quick action cards */}
                <div className="flex flex-col gap-2.5">
                    <ActionCard
                        icon={<UserPlus className="w-4.5 h-4.5" />}
                        label={t('workspace.assignToMe', 'Assign to Me')}
                        description={t(
                            'workspace.assignToMeDesc',
                            'Take ownership of this item'
                        )}
                        onClick={onAssignToSelf}
                        disabled={isAssigning}
                        color="primary"
                    />

                    {onReleaseToPool && (
                        <ActionCard
                            icon={<RotateCcw className="w-4.5 h-4.5" />}
                            label={t(
                                'workspace.releaseToPool',
                                'Release to Pool'
                            )}
                            description={t(
                                'workspace.releaseToPoolDesc',
                                'Make available for others'
                            )}
                            onClick={onReleaseToPool}
                            disabled={isAssigning}
                            color="amber"
                        />
                    )}
                </div>

                {/* OR divider */}
                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-200/80 dark:border-slate-700/60" />
                    </div>
                    <div className="relative flex justify-center">
                        <span className="px-3 bg-white dark:bg-slate-800 text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400 dark:text-slate-500">
                            {t('common.or', 'or')}
                        </span>
                    </div>
                </div>

                {/* Team member assignment */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            {t('workspace.assignTo', 'Assign to')}
                        </span>
                    </div>
                    <Select
                        value={selectedMemberId}
                        onChange={(value) =>
                            onMemberSelect(String(value ?? ''))
                        }
                        options={availableMembers.map((m) => ({
                            value: m.id,
                            label: m.name,
                        }))}
                        placeholder={t(
                            'workspace.selectTeamMember',
                            'Select team member...'
                        )}
                        searchable={availableMembers.length > 5}
                        clearable
                    />
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isAssigning}
                    >
                        {t('common.cancel', 'Cancel')}
                    </Button>
                    <Button
                        variant="primary"
                        onClick={onAssign}
                        disabled={!selectedMemberId || isAssigning}
                        loading={isAssigning}
                        icon={<UserPlus className="w-4 h-4" />}
                    >
                        {t('workspace.assign', 'Assign')}
                    </Button>
                </div>
            </div>
        </Modal>
    )
}
