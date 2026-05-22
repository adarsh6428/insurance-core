/**
 * FRN Row Component
 * Displays a single reinsurer item with expand/collapse toggle to show FRN records
 */
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { IReinsurerItem } from '../types'

interface FRNRowProps {
    frn: IReinsurerItem
    isExpanded: boolean
    onToggle: () => void
}

export const FRNRow = ({ frn, isExpanded, onToggle }: FRNRowProps) => {
    const { t } = useTranslation()

    return (
        <div
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
            onClick={onToggle}
            role="button"
            tabIndex={0}
            aria-expanded={isExpanded}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onToggle()
                }
            }}
        >
            {/* Expand Icon */}
            <div className="sm:col-span-1 flex items-center">
                {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-primary-500" />
                ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                )}
            </div>

            {/* Code */}
            <div className="sm:col-span-3 flex items-center">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {frn.reinsurercode}
                </span>
            </div>

            {/* Name */}
            <div className="sm:col-span-5 flex items-center">
                <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                    {frn.reinsurername}
                </p>
            </div>

            {/* Status */}
            <div className="sm:col-span-3 flex items-center justify-end">
                {frn.isactive ? (
                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded">
                        {t('common.active', 'Active')}
                    </span>
                ) : (
                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 rounded">
                        {t('common.inactive', 'Inactive')}
                    </span>
                )}
            </div>
        </div>
    )
}
