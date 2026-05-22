/**
 * FCLIndicator - Free Cover Limit status display
 *
 * Shows FCL amount, count of members above FCL with color-coded severity,
 * percentage of members above the limit, and UW edit capability.
 */
import clsx from 'clsx'
import {
    Shield,
    AlertTriangle,
    CheckCircle2,
    Pencil,
    Check,
    X,
} from 'lucide-react'
import React, { useMemo, useState, useCallback } from 'react'

import { IconButton } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

interface IFCLIndicatorProps {
    freeCoverLimit: number
    totalMembers: number
    membersAboveFCL: number
    totalAboveFCLSA?: number
    onFCLChange?: (newFCL: number) => void
    isEditable?: boolean
}

type FCLSeverity = 'safe' | 'warning' | 'danger'

const SEVERITY_CONFIG: Record<
    FCLSeverity,
    {
        bg: string
        border: string
        text: string
        icon: string
    }
> = {
    safe: {
        bg: 'bg-green-50 dark:bg-green-900/10',
        border: 'border-green-200 dark:border-green-800/40',
        text: 'text-green-700 dark:text-green-400',
        icon: 'text-green-500',
    },
    warning: {
        bg: 'bg-amber-50 dark:bg-amber-900/10',
        border: 'border-amber-200 dark:border-amber-800/40',
        text: 'text-amber-700 dark:text-amber-400',
        icon: 'text-amber-500',
    },
    danger: {
        bg: 'bg-red-50 dark:bg-red-900/10',
        border: 'border-red-200 dark:border-red-800/40',
        text: 'text-red-700 dark:text-red-400',
        icon: 'text-red-500',
    },
}

export const FCLIndicator: React.FC<IFCLIndicatorProps> = ({
    freeCoverLimit,
    totalMembers,
    membersAboveFCL,
    totalAboveFCLSA,
    onFCLChange,
    isEditable,
}) => {
    const { t } = useTranslation()
    const [isEditing, setIsEditing] = useState(false)
    const [editValue, setEditValue] = useState(freeCoverLimit)

    const severity = useMemo<FCLSeverity>(() => {
        if (membersAboveFCL === 0) return 'safe'
        if (membersAboveFCL <= 5) return 'warning'
        return 'danger'
    }, [membersAboveFCL])

    const percentage = useMemo(() => {
        if (totalMembers === 0) return 0
        return Math.round((membersAboveFCL / totalMembers) * 100)
    }, [membersAboveFCL, totalMembers])

    const config = SEVERITY_CONFIG[severity]
    const StatusIcon = severity === 'safe' ? CheckCircle2 : AlertTriangle

    const handleStartEdit = useCallback(() => {
        setEditValue(freeCoverLimit)
        setIsEditing(true)
    }, [freeCoverLimit])

    const handleApply = useCallback(() => {
        if (editValue > 0 && onFCLChange) {
            onFCLChange(editValue)
        }
        setIsEditing(false)
    }, [editValue, onFCLChange])

    const handleCancel = useCallback(() => {
        setIsEditing(false)
        setEditValue(freeCoverLimit)
    }, [freeCoverLimit])

    return (
        <div
            className={clsx(
                'rounded-lg border p-3 transition-all',
                config.bg,
                config.border
            )}
        >
            <div className="flex items-center gap-3">
                {/* FCL Icon */}
                <div className="flex-shrink-0">
                    <div
                        className={clsx(
                            'w-8 h-8 rounded-full flex items-center justify-center',
                            severity === 'safe'
                                ? 'bg-green-100 dark:bg-green-900/20'
                                : '',
                            severity === 'warning'
                                ? 'bg-amber-100 dark:bg-amber-900/20'
                                : '',
                            severity === 'danger'
                                ? 'bg-red-100 dark:bg-red-900/20'
                                : ''
                        )}
                    >
                        <Shield className={clsx('w-4 h-4', config.icon)} />
                    </div>
                </div>

                {/* FCL Amount */}
                <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium">
                        {t(
                            'gtl.wizard.plans.freeCoverLimit',
                            'Free Cover Limit'
                        )}
                    </p>
                    {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <input
                                type="number"
                                value={editValue}
                                onChange={(e) =>
                                    setEditValue(Number(e.target.value))
                                }
                                className="text-sm font-bold border border-gray-300 dark:border-slate-600 rounded px-2 py-0.5 bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 w-36"
                                autoFocus
                            />
                            <IconButton
                                icon={<Check />}
                                variant="ghost"
                                size="sm"
                                onClick={handleApply}
                                className="text-green-600! hover:bg-green-100! dark:hover:bg-green-900/30!"
                                aria-label="Apply"
                            />
                            <IconButton
                                icon={<X />}
                                variant="ghost"
                                size="sm"
                                onClick={handleCancel}
                                className="text-gray-400! hover:bg-gray-100! dark:hover:bg-slate-700!"
                                aria-label="Cancel"
                            />
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                {formatAmount(freeCoverLimit)}
                            </p>
                            {isEditable && onFCLChange && (
                                <IconButton
                                    icon={<Pencil />}
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleStartEdit}
                                    className="text-gray-400! hover:text-primary-600! hover:bg-gray-100! dark:hover:bg-slate-700!"
                                    aria-label="Edit FCL"
                                />
                            )}
                        </div>
                    )}
                </div>

                {/* Above FCL count */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusIcon className={clsx('w-4 h-4', config.icon)} />
                    <div className="text-right">
                        <p className={clsx('text-sm font-bold', config.text)}>
                            {membersAboveFCL}
                        </p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                            {t('gtl.wizard.plans.aboveFCL', 'above FCL')}
                        </p>
                    </div>
                </div>

                {/* Percentage */}
                <div className="flex-shrink-0 text-right">
                    <p className={clsx('text-sm font-bold', config.text)}>
                        {percentage}%
                    </p>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                        {t('gtl.wizard.plans.ofMembers', 'of members')}
                    </p>
                </div>
            </div>

            {/* Above FCL SA total */}
            {totalAboveFCLSA !== undefined && totalAboveFCLSA > 0 && (
                <div className="mt-2 flex items-center gap-2 text-[11px]">
                    <span className="text-gray-500 dark:text-gray-400">
                        {t(
                            'gtl.wizard.plans.totalAboveFCLSA',
                            'Total SA above FCL'
                        )}
                        :
                    </span>
                    <span className={clsx('font-semibold', config.text)}>
                        {formatAmount(totalAboveFCLSA)}
                    </span>
                </div>
            )}

            {/* Warning message */}
            {membersAboveFCL > 0 && (
                <p className={clsx('text-[11px] mt-2', config.text)}>
                    {t(
                        'gtl.wizard.plans.fclWarning',
                        '{{count}} member(s) exceed the free cover limit. Medical evidence required for underwriting.',
                        { count: membersAboveFCL }
                    )}
                </p>
            )}
        </div>
    )
}
