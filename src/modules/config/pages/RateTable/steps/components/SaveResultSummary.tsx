import { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import {
    CheckCircle2,
    AlertTriangle,
    ChevronDown,
    ChevronUp,
    Copy,
    RefreshCw,
} from 'lucide-react'
import { clsx } from 'clsx'
import { toast } from '@/utils/toast'
import type { SaveResultSummaryProps } from '@/modules/config/types/RateTable/SaveResultSummary.types'

export default function SaveResultSummary({
    stats,
    onReupload,
    isSaveSuccessful,
}: SaveResultSummaryProps) {
    const { t } = useTranslation()
    const [isDuplicatesExpanded, setIsDuplicatesExpanded] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const pageSize = 10

    const hasDuplicates =
        (stats.duplicaterowscount ?? 0) > 0 ||
        (stats.duplicateentries?.length ?? 0) > 0
    const totalUploaded = stats.totalrowsuploaded ?? 0
    const rowsAdded = stats.rowsadded ?? 0
    const rowsSkipped = stats.rowsskipped ?? 0
    const duplicateCount = stats.duplicaterowscount ?? 0

    const allEntries = stats.duplicateentries ?? []
    const paginatedEntries = useMemo(
        () =>
            allEntries.slice(
                (currentPage - 1) * pageSize,
                currentPage * pageSize
            ),
        [allEntries, currentPage]
    )

    const uploadResultStats = [
        {
            key: 'totalUploaded',
            label: t('config.rateTables.totalUploaded', 'Total Uploaded'),
            value: totalUploaded,
            colorClass: 'text-primary-600 dark:text-primary-400',
            bgClass:
                'bg-primary-50/50 dark:bg-primary-900/10 border-primary-100 dark:border-primary-900/30',
        },
        {
            key: 'rowsAdded',
            label: t('config.rateTables.rowsAdded', 'Rows Added'),
            value: rowsAdded,
            colorClass: 'text-emerald-600 dark:text-emerald-400',
            bgClass:
                'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30',
        },
        {
            key: 'rowsSkipped',
            label: t('config.rateTables.rowsSkipped', 'Rows Skipped'),
            value: rowsSkipped,
            colorClass: 'text-slate-600 dark:text-slate-400',
            bgClass:
                'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/40',
        },
        {
            key: 'duplicates',
            label: t('config.rateTables.duplicates', 'Duplicates'),
            value: duplicateCount,
            colorClass:
                duplicateCount > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-400',
            bgClass:
                duplicateCount > 0
                    ? 'bg-amber-50/50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30'
                    : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/40',
        },
    ]

    // Don't render if we have no save result data
    if (totalUploaded === 0 && !hasDuplicates) return null

    return (
        <Card
            variant="default"
            padding="none"
            className="overflow-hidden border-slate-200/60 dark:border-slate-800/60 shadow-md bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl animate-in fade-in slide-in-from-bottom-4 duration-500"
        >
            {/* Banner */}
            <div
                className={clsx(
                    'relative px-4 sm:px-5 py-4 border-b',
                    !isSaveSuccessful
                        ? 'bg-linear-to-r from-rose-50 to-rose-50/30 dark:from-rose-900/20 dark:to-rose-900/5 border-rose-100 dark:border-rose-900/20'
                        : hasDuplicates
                          ? 'bg-linear-to-r from-amber-50 to-amber-50/30 dark:from-amber-900/20 dark:to-amber-900/5 border-amber-100 dark:border-amber-900/20'
                          : 'bg-linear-to-r from-emerald-50 to-emerald-50/30 dark:from-emerald-900/20 dark:to-emerald-900/5 border-emerald-100 dark:border-emerald-900/20'
                )}
            >
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div
                            className={clsx(
                                'w-9 h-9 rounded-lg shadow-md flex items-center justify-center shrink-0',
                                !isSaveSuccessful
                                    ? 'bg-rose-500 shadow-rose-500/20'
                                    : hasDuplicates
                                      ? 'bg-amber-500 shadow-amber-500/20'
                                      : 'bg-emerald-500 shadow-emerald-500/20'
                            )}
                        >
                            {!isSaveSuccessful || hasDuplicates ? (
                                <AlertTriangle className="w-5 h-5 text-white" />
                            ) : (
                                <CheckCircle2 className="w-5 h-5 text-white" />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight truncate">
                                {!isSaveSuccessful
                                    ? t(
                                          'config.rateTables.uploadFailed',
                                          'Upload Failed — Duplicates Found'
                                      )
                                    : hasDuplicates
                                      ? t(
                                            'config.rateTables.savedWithDuplicates',
                                            'Saved with Duplicates'
                                        )
                                      : t(
                                            'config.rateTables.savedSuccessfully',
                                            'Saved Successfully'
                                        )}
                            </h3>
                            <p
                                className={clsx(
                                    'text-[10px] font-medium uppercase tracking-widest mt-0.5',
                                    !isSaveSuccessful
                                        ? 'text-rose-600/70 dark:text-rose-400/60'
                                        : hasDuplicates
                                          ? 'text-amber-600/70 dark:text-amber-400/60'
                                          : 'text-emerald-600/70 dark:text-emerald-400/60'
                                )}
                            >
                                {!isSaveSuccessful
                                    ? t(
                                          'config.rateTables.dataNotSaved',
                                          'Data not saved — please fix and re-upload'
                                      )
                                    : t(
                                          'config.rateTables.uploadComplete',
                                          'Upload complete'
                                      )}
                            </p>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        onClick={onReupload}
                        icon={<RefreshCw className="w-3.5 h-3.5" />}
                        className="h-8 px-3.5 rounded-lg text-xs font-semibold tracking-tight text-slate-500 hover:text-primary-600 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs self-start sm:self-auto ml-12 sm:ml-0 shrink-0"
                    >
                        {t('config.rateTables.reuploadData', 'Re-upload')}
                    </Button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="p-4 sm:p-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {uploadResultStats.map((stat) => (
                        <UploadResultStatCard
                            key={stat.key}
                            label={stat.label}
                            value={stat.value}
                            colorClass={stat.colorClass}
                            bgClass={stat.bgClass}
                        />
                    ))}
                </div>
            </div>

            {/* Duplicate Entries — collapsible list */}
            {hasDuplicates && (stats.duplicateentries?.length ?? 0) > 0 ? (
                <div className="px-4 sm:px-5 pb-4">
                    <div className="border border-amber-200 dark:border-amber-800/40 rounded-lg overflow-hidden">
                        {/* Collapsible header */}
                        <Button
                            variant="ghost"
                            onClick={() =>
                                setIsDuplicatesExpanded((prev) => !prev)
                            }
                            className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-none bg-amber-50/80 dark:bg-amber-900/15 hover:bg-amber-50 dark:hover:bg-amber-900/25 transition-colors"
                        >
                            <div className="flex items-center justify-between w-full">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-6 h-6 rounded-md bg-amber-500/15 dark:bg-amber-500/20 flex items-center justify-center">
                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                    </div>
                                    <span className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                        {t(
                                            'config.rateTables.duplicateDataRows',
                                            'Duplicate Data Rows'
                                        )}
                                    </span>
                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-200/60 dark:bg-amber-800/40 text-amber-700 dark:text-amber-300">
                                        {stats.duplicateentries?.length}
                                    </span>
                                </div>
                                {isDuplicatesExpanded ? (
                                    <ChevronUp className="w-4 h-4 text-amber-500" />
                                ) : (
                                    <ChevronDown className="w-4 h-4 text-amber-500" />
                                )}
                            </div>
                        </Button>

                        {/* Expandable list */}
                        {isDuplicatesExpanded ? (
                            <div className="border-t border-amber-200/60 dark:border-amber-800/30">
                                {/* Copy all button */}
                                <div className="flex justify-end px-3 pt-2 pb-1">
                                    <Button
                                        variant="ghost"
                                        onClick={() => {
                                            const text = (
                                                stats.duplicateentries ?? []
                                            ).join('\n')
                                            navigator.clipboard.writeText(text)
                                            toast.success(
                                                t(
                                                    'common.copied',
                                                    'Copied to clipboard'
                                                )
                                            )
                                        }}
                                        icon={<Copy className="w-3 h-3" />}
                                        className="px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        {t(
                                            'config.rateTables.copyAll',
                                            'Copy All'
                                        )}
                                    </Button>
                                </div>

                                {/* Paginated entries */}
                                <div className="px-3 pb-3 space-y-1">
                                    {paginatedEntries.map((entry, index) => {
                                        const globalIndex =
                                            (currentPage - 1) * pageSize + index
                                        return (
                                            <div
                                                key={`dup-${globalIndex}`}
                                                className={clsx(
                                                    'flex items-start gap-2.5 px-3 py-2 rounded-md text-xs',
                                                    index % 2 === 0
                                                        ? 'bg-slate-50/80 dark:bg-slate-800/40'
                                                        : 'bg-white dark:bg-slate-900/20'
                                                )}
                                            >
                                                <span className="shrink-0 w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center text-[10px] font-bold mt-0.5">
                                                    {globalIndex + 1}
                                                </span>
                                                <span className="text-slate-700 dark:text-slate-300 leading-relaxed break-all">
                                                    {entry}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>

                                {/* Pagination */}
                                {allEntries.length > pageSize ? (
                                    <div className="px-3 pb-3 border-t border-amber-200/40 dark:border-amber-800/20 pt-2">
                                        <Pagination
                                            currentPage={currentPage}
                                            pageSize={pageSize}
                                            totalCount={allEntries.length}
                                            onPageChange={setCurrentPage}
                                            showPageInfo={false}
                                        />
                                    </div>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                </div>
            ) : null}
        </Card>
    )
}

/* ─── Upload Result Stat Card Sub-component ─── */

function UploadResultStatCard({
    label,
    value,
    colorClass,
    bgClass,
}: {
    label: string
    value: number
    colorClass: string
    bgClass: string
}) {
    return (
        <div
            className={clsx(
                'flex flex-col items-center gap-1 p-3 rounded-lg border',
                bgClass
            )}
        >
            <span
                className={clsx('text-2xl font-black leading-none', colorClass)}
            >
                {value}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 text-center">
                {label}
            </span>
        </div>
    )
}
