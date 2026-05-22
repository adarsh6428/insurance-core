/**
 * MethodCard Component
 * Displays a suggestion method as an interactive card with action buttons
 */

import { useTranslation } from '@/context/LanguageContext'
import { Edit2, Trash2, Link, ChevronRight, Code } from 'lucide-react'
import { Button } from '@/components/ui'
import type { IMethodCardProps } from '../../types/suggestion.types'

export function MethodCard({
    method,
    onSelect,
    onEdit,
    onDelete,
    onManageDependencies,
}: IMethodCardProps) {
    const { t } = useTranslation()

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={onSelect}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect()
                }
            }}
            className="p-4 border border-gray-200 dark:border-gray-700 border-l-4 border-l-primary-400 dark:border-l-primary-600 rounded-xl cursor-pointer shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                            {method.displaytext}
                        </h4>
                        {method.dependency && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-md">
                                <Link className="w-3 h-3" aria-hidden="true" />
                                {t(
                                    'config.suitability.hasDependencies',
                                    'Has Dependencies'
                                )}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                            <Code className="w-3 h-3" aria-hidden="true" />
                            {method.suggestionmethod}
                        </span>
                        <span>•</span>
                        <span>{method.lob}</span>
                        {method.sublob && (
                            <>
                                <span>•</span>
                                <span>{method.sublob}</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                    {method.dependency && (
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Link className="w-4 h-4" />}
                            onClick={(e) => {
                                e.stopPropagation()
                                onManageDependencies()
                            }}
                            aria-label={t(
                                'config.suitability.manageDependencies',
                                'Manage Dependencies'
                            )}
                            className="hover:!text-blue-600 dark:hover:!text-blue-400"
                        />
                    )}
                    <Button
                        variant="ghost-primary"
                        size="xs"
                        icon={<Edit2 className="w-4 h-4" />}
                        onClick={(e) => {
                            e.stopPropagation()
                            onEdit()
                        }}
                        aria-label={t('common.edit', 'Edit')}
                    />
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 className="w-4 h-4" />}
                        onClick={(e) => {
                            e.stopPropagation()
                            onDelete()
                        }}
                        aria-label={t('common.delete', 'Delete')}
                        className="hover:!text-red-600 dark:hover:!text-red-400"
                    />
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </div>
            </div>
        </div>
    )
}
