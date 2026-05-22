import React, { useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import type { ExportFormat } from '@/hooks/useListingExport'

interface ExportDropdownProps {
    isOpen: boolean
    onToggle: () => void
    onClose: () => void
    onExport: (format: ExportFormat) => void
    isExporting: boolean
}

export const ExportDropdown: React.FC<ExportDropdownProps> = ({
    isOpen,
    onToggle,
    onClose,
    onExport,
    isExporting,
}) => {
    const { t } = useTranslation()
    const dropdownRef = useRef<HTMLDivElement>(null)

    // Close on outside click
    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                onClose()
            }
        }

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose()
            }
        }

        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleEscape)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen, onClose])

    return (
        <div ref={dropdownRef} className="relative">
            {/* Trigger button — matches ListingHeader action button styling */}
            <button
                type="button"
                onClick={onToggle}
                disabled={isExporting}
                aria-label={t('common.export', 'Export')}
                className={clsx(
                    'inline-flex items-center justify-center',
                    'rounded-lg cursor-pointer',
                    'transition-all duration-200',
                    'border-2',
                    'active:scale-95',
                    'hidden sm:inline-flex',
                    'w-9 h-9',
                    'bg-white dark:bg-slate-800',
                    'border-slate-200 dark:border-slate-700',
                    'text-slate-600 dark:text-slate-400',
                    'hover:border-slate-300 dark:hover:border-slate-600',
                    'hover:text-slate-700 dark:hover:text-slate-300',
                    'hover:bg-slate-50 dark:hover:bg-slate-800/80',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
            >
                {isExporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <Download className="w-4 h-4" />
                )}
            </button>

            {/* Dropdown menu */}
            {isOpen && (
                <div
                    className={clsx(
                        'absolute right-0 top-full mt-1 z-50',
                        'w-44 py-1 rounded-xl',
                        'bg-white dark:bg-slate-800',
                        'border border-slate-200 dark:border-slate-700',
                        'shadow-xl shadow-slate-200/50 dark:shadow-slate-900/50',
                        'animate-fade-in'
                    )}
                >
                    <button
                        type="button"
                        onClick={() => onExport('csv')}
                        className={clsx(
                            'w-full flex items-center gap-3 px-4 py-2.5',
                            'text-sm text-slate-700 dark:text-slate-300',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-colors'
                        )}
                    >
                        <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                        {t('common.exportCsv', 'Export as CSV')}
                    </button>
                    <button
                        type="button"
                        onClick={() => onExport('excel')}
                        className={clsx(
                            'w-full flex items-center gap-3 px-4 py-2.5',
                            'text-sm text-slate-700 dark:text-slate-300',
                            'hover:bg-slate-50 dark:hover:bg-slate-700',
                            'transition-colors'
                        )}
                    >
                        <FileSpreadsheet className="w-4 h-4 text-primary-500 shrink-0" />
                        {t('common.exportExcel', 'Export as Excel')}
                    </button>
                </div>
            )}
        </div>
    )
}
