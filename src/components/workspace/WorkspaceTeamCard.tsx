/**
 * WorkspaceTeamCard - Team member card for the Team tab
 */
import React from 'react'
import { User, ChevronRight } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { clsx } from 'clsx'
import { Button } from '@/components/ui/Button'
import type { WorkspaceTeamCardProps } from './types'

export const WorkspaceTeamCard: React.FC<WorkspaceTeamCardProps> = ({
    member,
    onClick,
    renderStats,
    animationDelay = 0,
    className,
}) => {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'group relative overflow-hidden rounded-xl',
                'bg-linear-to-br from-white to-gray-50 dark:from-slate-800 dark:to-slate-800/80',
                'border border-gray-200 dark:border-slate-700',
                'p-5 transition-all duration-300',
                'hover:shadow-lg hover:-translate-y-0.5',
                'animate-fade-in',
                className
            )}
            style={{ animationDelay: `${animationDelay}ms` }}
        >
            {/* Decorative accent */}
            <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-primary-500-5 -translate-y-1/2 translate-x-1/2 transition-transform duration-300 group-hover:scale-150" />

            {/* Content */}
            <div className="relative">
                {/* Avatar + Info */}
                <div className="flex items-center gap-3 mb-4">
                    {/* Avatar */}
                    <div className="relative">
                        <div className="w-11 h-11 rounded-full bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                            <User className="w-5 h-5 text-white" />
                        </div>
                        {/* Online indicator */}
                        <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-800" />
                    </div>

                    {/* Name + Role */}
                    <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                            {member.name}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {member.role}
                        </p>
                    </div>
                </div>

                {/* Stats */}
                {renderStats ? (
                    renderStats(member)
                ) : member.stats ? (
                    <div className="flex gap-4 mb-4 pt-3 border-t border-gray-100 dark:border-slate-700">
                        {Object.entries(member.stats).map(([label, value]) => (
                            <div key={label} className="text-center">
                                <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                    {value}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                    {label}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : null}

                {/* View button */}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClick}
                    icon={<ChevronRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full justify-center"
                >
                    {t('workspace.viewQueue', 'View Queue')}
                </Button>
            </div>
        </div>
    )
}
