/**
 * BrokerRow - Expandable row component for displaying broker information
 */
import { useLanguage } from '@/context/LanguageContext'
import type { Broker } from '@/types/reinsurance'
import {
    ChevronDown,
    ChevronUp,
    Eye,
    FileCheck,
    Pencil,
    Trash2,
    Users,
} from 'lucide-react'
import { ActiveBadge } from '../../../shared'

interface BrokerRowProps {
    broker: Broker
    isExpanded: boolean
    onToggle: () => void
    onView?: () => void
    onEdit?: () => void
    onDelete?: () => void
}

export const BrokerRow = ({
    broker,
    isExpanded,
    onToggle,
    onView,
    onEdit,
    onDelete,
}: BrokerRowProps) => {
    const { t } = useLanguage()

    return (
        <>
            {/* Desktop Layout */}
            <div
                className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                onClick={onToggle}
            >
                {/* Expand Icon + Code */}
                <div className="col-span-2 flex items-center gap-2 min-w-0">
                    {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-primary-500 shrink-0" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0" />
                    )}
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded truncate">
                        {broker.brokerCode}
                    </span>
                </div>

                {/* Name */}
                <div className="col-span-3 flex items-center min-w-0">
                    <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                        {broker.brokerName}
                    </p>
                </div>

                {/* Type */}
                <div className="col-span-2 flex items-center min-w-0">
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                        {broker.brokerType}
                    </p>
                </div>

                {/* License */}
                <div className="col-span-2 flex items-center min-w-0">
                    {broker.licenseNumber ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                            <FileCheck className="w-4 h-4 text-primary-500 shrink-0" />
                            <p className="text-xs text-gray-900 dark:text-white truncate">
                                {broker.licenseNumber}
                            </p>
                        </div>
                    ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                            {t(
                                'reinsurance.pages.brokers.noLicense',
                                'No license'
                            )}
                        </span>
                    )}
                </div>

                {/* Status */}
                <div className="col-span-1 flex items-center">
                    <ActiveBadge isActive={broker.isActive} />
                </div>

                {/* Actions */}
                <div className="col-span-2">
                    <div className="flex items-center justify-end gap-1">
                        {onView && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onView()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                title={t('common.view', 'View')}
                            >
                                <Eye className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {onEdit && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onEdit()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                title={t('common.edit', 'Edit')}
                            >
                                <Pencil className="w-3.5 h-3.5" />
                            </button>
                        )}
                        {onDelete && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onDelete()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                                title={t('common.delete', 'Delete')}
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile & Tablet Layout - Card Style */}
            <div
                className="md:hidden px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                onClick={onToggle}
            >
                {/* Top Row: Expand + Code + Status */}
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-primary-500" />
                        ) : (
                            <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        )}
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                            {broker.brokerCode}
                        </span>
                    </div>
                    <ActiveBadge isActive={broker.isActive} />
                </div>

                {/* Middle Row: Icon + Name + Type */}
                <div className="flex items-start gap-2 mb-2">
                    <div className="p-1.5 bg-primary-100 dark:bg-primary-900/30 rounded-lg shrink-0">
                        <Users className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {broker.brokerName}
                        </p>
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 capitalize mt-0.5">
                            {broker.brokerType}
                        </span>
                    </div>
                </div>

                {/* Bottom Row: License + Actions */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center">
                        {broker.licenseNumber ? (
                            <div className="flex items-center gap-1.5">
                                <FileCheck className="w-4 h-4 text-primary-500 shrink-0" />
                                <p className="text-xs text-gray-900 dark:text-white truncate">
                                    {broker.licenseNumber}
                                </p>
                            </div>
                        ) : (
                            <span className="text-xs text-gray-400 dark:text-gray-500">
                                {t(
                                    'reinsurance.pages.brokers.noLicense',
                                    'No license'
                                )}
                            </span>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                        {onView && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onView()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                title={t('common.view', 'View')}
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                        )}
                        {onEdit && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onEdit()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                                title={t('common.edit', 'Edit')}
                            >
                                <Pencil className="w-4 h-4" />
                            </button>
                        )}
                        {onDelete && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onDelete()
                                }}
                                className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                                title={t('common.delete', 'Delete')}
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
