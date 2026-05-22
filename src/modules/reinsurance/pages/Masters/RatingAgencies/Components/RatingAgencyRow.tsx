import type { RatingAuthority } from '@/types/reinsurance'
import {
    Check,
    ChevronDown,
    ChevronUp,
    Globe,
    Pencil,
    Trash2,
    X,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'

interface RatingAgencyRowProps {
    agency: RatingAuthority
    isExpanded: boolean
    onToggle: () => void
    onEdit: (agency: RatingAuthority) => void
    onDelete: (agency: RatingAuthority) => void
}

export const RatingAgencyRow = ({
    agency,
    isExpanded,
    onToggle,
    onEdit,
    onDelete,
}: RatingAgencyRowProps) => {
    const { t } = useTranslation()

    return (
        <div
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 px-4 py-2 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
            onClick={onToggle}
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
            <div className="sm:col-span-2 flex items-center">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded">
                    {agency.authorityCode}
                </span>
            </div>

            {/* Name */}
            <div className="sm:col-span-3">
                <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                    {agency.authorityName}
                </p>
            </div>

            {/* Country */}
            <div className="sm:col-span-2 flex items-center">
                {agency.countryCode ? (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                        <Globe className="w-3 h-3" />
                        {agency.countryCode}
                    </span>
                ) : (
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                        -
                    </span>
                )}
            </div>

            {/* Status */}
            <div className="sm:col-span-1 flex items-center">
                {agency.isActive ? (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                        Active
                    </span>
                ) : (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400">
                        Inactive
                    </span>
                )}
            </div>

            {/* IRDAI Recognized */}
            <div className="sm:col-span-1 flex items-center">
                {agency.isIrdaiRecognized ? (
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    </span>
                ) : (
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-rose-100 dark:bg-rose-900/30">
                        <X className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                    </span>
                )}
            </div>

            {/* Actions */}
            <div className="sm:col-span-2 flex items-center justify-end gap-1">
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onEdit(agency)
                    }}
                    className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded transition-colors"
                    title={t('common.edit', 'Edit')}
                >
                    <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onDelete(agency)
                    }}
                    className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded transition-colors"
                    title={t('common.delete', 'Delete')}
                >
                    <Trash2 className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    )
}
