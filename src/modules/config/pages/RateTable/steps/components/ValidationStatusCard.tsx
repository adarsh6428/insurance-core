import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import {
    CheckCircle2,
    Loader2,
    RefreshCw,
    Save,
    FileDown,
    AlertTriangle,
} from 'lucide-react'
import { clsx } from 'clsx'
import type {
    StatusProps,
    ValidationStatusCardProps,
} from '@/modules/config/types/RateTable/ValidationStatusCard.types'

export default function ValidationStatusCard({
    stats,
    onReupload,
    onSaveTable,
    onDownloadRecords,
    isSaving,
    isDownloading,
}: ValidationStatusCardProps) {
    const { t } = useTranslation()

    const allFailed = stats.failedRecords > 0 && stats.successRecords === 0
    const hasFailures = stats.failedRecords > 0

    // file upload status configuration
    const fileUploadStatus: {
        count: number
        labelKey: string
        labelDefault: string
        colorScheme: StatusProps['colorScheme']
        recordsType: 'uploaded' | 'success' | 'failed'
    }[] = [
        {
            count: stats?.totalRecords,
            labelKey: 'config.rateTables.uploaded',
            labelDefault: 'Uploaded',
            colorScheme: 'primary',
            recordsType: 'uploaded',
        },
        {
            count: stats?.successRecords,
            labelKey: 'config.rateTables.successful',
            labelDefault: 'Successful',
            colorScheme: 'emerald',
            recordsType: 'success',
        },
        {
            count: stats?.failedRecords,
            labelKey: 'config.rateTables.failed',
            labelDefault: 'Failed',
            colorScheme: 'rose',
            recordsType: 'failed',
        },
    ]

    return (
        <Card
            variant="default"
            padding="none"
            className="overflow-hidden border-slate-200/60 dark:border-slate-800/60 shadow-md bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl animate-in fade-in slide-in-from-bottom-4 duration-500"
        >
            {/* Banner - adapts color based on results */}
            <div
                className={clsx(
                    'relative px-4 sm:px-5 py-4 border-b',
                    allFailed
                        ? 'bg-linear-to-r from-rose-50 to-rose-50/30 dark:from-rose-900/20 dark:to-rose-900/5 border-rose-100 dark:border-rose-900/20'
                        : hasFailures
                          ? 'bg-linear-to-r from-amber-50 to-amber-50/30 dark:from-amber-900/20 dark:to-amber-900/5 border-amber-100 dark:border-amber-900/20'
                          : 'bg-linear-to-r from-emerald-50 to-emerald-50/30 dark:from-emerald-900/20 dark:to-emerald-900/5 border-emerald-100 dark:border-emerald-900/20'
                )}
            >
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div
                            className={clsx(
                                'w-9 h-9 rounded-lg shadow-md flex items-center justify-center shrink-0',
                                allFailed
                                    ? 'bg-rose-500 shadow-rose-500/20'
                                    : hasFailures
                                      ? 'bg-amber-500 shadow-amber-500/20'
                                      : 'bg-emerald-500 shadow-emerald-500/20'
                            )}
                        >
                            {allFailed ? (
                                <AlertTriangle className="w-5 h-5 text-white" />
                            ) : (
                                <CheckCircle2 className="w-5 h-5 text-white" />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight truncate">
                                {allFailed
                                    ? t(
                                          'config.rateTables.validationFailed',
                                          'Validation Failed'
                                      )
                                    : hasFailures
                                      ? t(
                                            'config.rateTables.validationPartial',
                                            'Validated with Errors'
                                        )
                                      : t(
                                            'config.rateTables.rateTableDataUploaded',
                                            'Rate Table Data Uploaded'
                                        )}
                            </h3>
                            <p
                                className={clsx(
                                    'text-[10px] font-medium uppercase tracking-widest mt-0.5',
                                    allFailed
                                        ? 'text-rose-600/70 dark:text-rose-400/60'
                                        : hasFailures
                                          ? 'text-amber-600/70 dark:text-amber-400/60'
                                          : 'text-emerald-600/70 dark:text-emerald-400/60'
                                )}
                            >
                                {t(
                                    'config.rateTables.validationComplete',
                                    'Validation complete'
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

            {/* Status Grid */}
            <div className="p-4 sm:p-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {fileUploadStatus.map((tile) => (
                        <StatTile
                            key={tile.recordsType}
                            count={tile.count}
                            label={t(tile.labelKey, tile.labelDefault)}
                            colorScheme={tile.colorScheme}
                            onDownload={() =>
                                onDownloadRecords(tile.recordsType)
                            }
                            isDownloading={isDownloading}
                        />
                    ))}
                </div>
            </div>

            {/* Footer with Save */}
            <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 flex justify-end">
                <Button
                    variant="primary"
                    onClick={onSaveTable}
                    disabled={isSaving}
                    icon={
                        isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Save className="w-4 h-4" />
                        )
                    }
                    className="h-10 px-8 rounded-lg text-sm font-semibold tracking-tight shadow-md shadow-primary-500/10 active:scale-[0.98] transition-transform"
                >
                    {isSaving
                        ? t('config.rateTables.saving', 'Saving...')
                        : t('config.rateTables.saveTable', 'Save Table')}
                </Button>
            </div>
        </Card>
    )
}

/* ─── Status Sub-component ─── */

const COLOR_MAP = {
    primary: {
        bg: 'bg-primary-50/50 dark:bg-primary-900/10',
        border: 'border-primary-100 dark:border-primary-900/30',
        text: 'text-primary-600 dark:text-primary-400',
        textMuted: 'text-primary-600/70 dark:text-primary-400/70',
        btnBg: 'bg-primary-100 dark:bg-primary-900/30 hover:bg-primary-200 dark:hover:bg-primary-800/40',
        iconColor: 'text-primary-500',
    },
    emerald: {
        bg: 'bg-emerald-50/50 dark:bg-emerald-900/10',
        border: 'border-emerald-100 dark:border-emerald-900/30',
        text: 'text-emerald-600 dark:text-emerald-400',
        textMuted: 'text-emerald-600/70 dark:text-emerald-400/70',
        btnBg: 'bg-emerald-100 dark:bg-emerald-900/30 hover:bg-emerald-200 dark:hover:bg-emerald-800/40',
        iconColor: 'text-emerald-500',
    },
    rose: {
        bg: 'bg-rose-50/50 dark:bg-rose-900/10',
        border: 'border-rose-100 dark:border-rose-900/30',
        text: 'text-rose-600 dark:text-rose-400',
        textMuted: 'text-rose-600/70 dark:text-rose-400/70',
        btnBg: 'bg-rose-100 dark:bg-rose-900/30 hover:bg-rose-200 dark:hover:bg-rose-800/40',
        iconColor: 'text-rose-500',
    },
} as const

function StatTile({
    count,
    label,
    colorScheme,
    onDownload,
    isDownloading,
}: StatusProps) {
    const color = COLOR_MAP[colorScheme]

    return (
        <div
            className={clsx(
                'relative p-4 rounded-xl',
                color.bg,
                `border ${color.border}`
            )}
        >
            <div className="flex items-center justify-between">
                <p
                    className={clsx(
                        'text-2xl font-black leading-none',
                        color.text
                    )}
                >
                    {count}
                </p>
                {count >= 1 && (
                    <IconButton
                        variant="ghost"
                        size="sm"
                        onClick={onDownload}
                        disabled={isDownloading}
                        icon={
                            isDownloading ? (
                                <Loader2
                                    className={clsx(
                                        'w-3.5 h-3.5 animate-spin',
                                        color.iconColor
                                    )}
                                />
                            ) : (
                                <FileDown
                                    className={clsx(
                                        'w-3.5 h-3.5',
                                        color.iconColor
                                    )}
                                />
                            )
                        }
                        aria-label={`Download ${label.toLowerCase()} records`}
                        className={clsx('rounded-md', color.btnBg)}
                    />
                )}
            </div>
            <span
                className={clsx(
                    'text-[11px] font-semibold uppercase tracking-wide mt-2 block',
                    color.textMuted
                )}
            >
                {label}
            </span>
        </div>
    )
}
