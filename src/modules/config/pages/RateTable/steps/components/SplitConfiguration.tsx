import { useTranslation } from '@/context/LanguageContext'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/form-inputs/Select'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    SplitSquareHorizontal,
    Plus,
    Minus,
    CheckCircle2,
    RefreshCw,
    Pencil,
    Loader2,
} from 'lucide-react'
import { clsx } from 'clsx'

import type { SplitConfigurationProps } from '../../../../types/RateTable/UploadDataStep.types'

export default function SplitConfiguration({
    splitRows,
    parameterOptions,
    onAddRow,
    onRemoveRow,
    onRowChange,
    onCheckSplits,
    onReupload,
    splitSaveResult,
    isSavingSplit,
    isEditingSplit,
    onEditSplit,
}: SplitConfigurationProps) {
    const { t } = useTranslation()

    // Show result view when splits are saved and not in edit mode
    const showResultView = !!splitSaveResult && !isEditingSplit

    if (showResultView) {
        const apiResponseArr: Record<string, unknown>[] = Array.isArray(
            splitSaveResult.apiResponse
        )
            ? splitSaveResult.apiResponse
            : []

        return (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Success Response Card */}
                <Card
                    variant="default"
                    padding="none"
                    className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/40 shadow-md bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl"
                >
                    {/* Success Header with Edit Split button */}
                    <div className="px-4 sm:px-5 py-4 border-b border-emerald-100 dark:border-emerald-800/40 bg-linear-to-r from-emerald-50/50 to-slate-50/30 dark:from-emerald-900/10 dark:to-slate-900/20">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-emerald-500 shadow-md shadow-emerald-500/20 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="w-5 h-5 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight truncate">
                                        {t(
                                            'config.rateTables.splitSaved',
                                            'Split Configuration Saved'
                                        )}
                                    </h3>
                                    <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-0.5 truncate">
                                        {splitSaveResult.message}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 pl-12 sm:pl-0 shrink-0">
                                <Button
                                    variant="ghost"
                                    onClick={onEditSplit}
                                    icon={<Pencil className="w-3 h-3" />}
                                    className="h-8 px-3 rounded-lg text-[10px] font-semibold tracking-tight text-slate-600 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 border border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700"
                                >
                                    {t(
                                        'config.rateTables.editSplit',
                                        'Edit Split'
                                    )}
                                </Button>
                                <Badge
                                    variant="primary"
                                    size="xs"
                                    className="uppercase font-bold tracking-widest px-2 py-0.5 bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border-none text-[8px]"
                                >
                                    {splitSaveResult.savedSplits.length}{' '}
                                    {splitSaveResult.savedSplits.length === 1
                                        ? 'Split'
                                        : 'Splits'}
                                </Badge>
                            </div>
                        </div>
                    </div>

                    {/* Saved Split Details with entries & size */}
                    <div className="p-5 space-y-2.5">
                        {splitSaveResult.savedSplits.map((row, index) => {
                            const paramLabel =
                                parameterOptions.find(
                                    (o) => o.value === row.parameter
                                )?.label || row.parameter
                            const apiItem =
                                apiResponseArr[index] || apiResponseArr[0]
                            return (
                                <div
                                    key={row.id}
                                    className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30"
                                >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                                            {index + 1}
                                        </div>
                                        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-4 gap-y-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                    {t(
                                                        'config.rateTables.parameter',
                                                        'Parameter'
                                                    )}
                                                </span>
                                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate max-w-[120px] sm:max-w-[180px]">
                                                    {paramLabel}
                                                </span>
                                            </div>
                                            <div className="hidden sm:block w-px h-4 bg-slate-200 dark:bg-slate-700" />
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                                    {t(
                                                        'config.rateTables.condition',
                                                        'Condition'
                                                    )}
                                                </span>
                                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate max-w-[100px] sm:max-w-[160px]">
                                                    {row.condition}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    {apiItem && (
                                        <div className="flex items-center gap-2.5 shrink-0 pl-9 sm:pl-0">
                                            {apiItem.totalcount !==
                                                undefined && (
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {String(apiItem.totalcount)}{' '}
                                                    {t(
                                                        'config.rateTables.entries',
                                                        'entries'
                                                    )}
                                                </span>
                                            )}
                                            {!!apiItem.maxfilesize && (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
                                                    {String(
                                                        apiItem.maxfilesize
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </div>
        )
    }

    // Form view — configure or edit splits
    return (
        <Card
            variant="default"
            padding="none"
            className="overflow-hidden border-slate-200/60 dark:border-slate-800/60 shadow-md bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-xl animate-in fade-in slide-in-from-bottom-4 duration-500"
        >
            {/* Header */}
            <div className="px-4 sm:px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-linear-to-r from-primary-50/50 to-slate-50/30 dark:from-primary-900/10 dark:to-slate-900/20">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-500 shadow-md shadow-primary-500/20 flex items-center justify-center shrink-0">
                        <SplitSquareHorizontal className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight truncate">
                            {isEditingSplit
                                ? t(
                                      'config.rateTables.editSplits',
                                      'Edit Splits'
                                  )
                                : t(
                                      'config.rateTables.configureSplits',
                                      'Configure Splits'
                                  )}
                        </h3>
                        <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5 truncate">
                            {t(
                                'config.rateTables.splitDescription',
                                'Define parameter conditions for rate table splits'
                            )}
                        </p>
                    </div>
                    <Badge
                        variant="primary"
                        size="xs"
                        className="uppercase font-bold tracking-widest px-2 py-0.5 bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400 border-none text-[8px] shrink-0"
                    >
                        {splitRows.length}{' '}
                        {splitRows.length === 1 ? 'Split' : 'Splits'}
                    </Badge>
                </div>
            </div>

            {/* Split Rows */}
            <div className="p-4 sm:p-5 space-y-3">
                {splitRows.map((row, index) => (
                    <div
                        key={row.id}
                        className="flex flex-col sm:flex-row sm:items-end gap-3 p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60 animate-in fade-in zoom-in-95 duration-300"
                    >
                        <div className="flex items-end gap-3 flex-1 min-w-0">
                            {/* Row Number */}
                            <div className="w-6 h-6 rounded-md bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center text-[10px] font-bold shrink-0 mb-1">
                                {index + 1}
                            </div>

                            {/* Parameter Dropdown */}
                            <div className="flex-1 min-w-0">
                                <Select
                                    value={row.parameter}
                                    onChange={(val) =>
                                        onRowChange(
                                            row.id,
                                            'parameter',
                                            String(val)
                                        )
                                    }
                                    options={parameterOptions}
                                    label={
                                        index === 0
                                            ? t(
                                                  'config.rateTables.parameter',
                                                  'Parameter'
                                              )
                                            : undefined
                                    }
                                    placeholder={t(
                                        'config.rateTables.selectParameter',
                                        'Select parameter...'
                                    )}
                                    size="sm"
                                    searchable
                                    allowFreeText
                                />
                            </div>

                            {/* Condition Input */}
                            <div className="flex-1 min-w-0">
                                <Input
                                    value={row.condition}
                                    onChange={(e) =>
                                        onRowChange(
                                            row.id,
                                            'condition',
                                            e.target.value
                                        )
                                    }
                                    label={
                                        index === 0
                                            ? t(
                                                  'config.rateTables.condition',
                                                  'Condition'
                                              )
                                            : undefined
                                    }
                                    placeholder={t(
                                        'config.rateTables.enterCondition',
                                        'e.g. > 25, = MALE'
                                    )}
                                    size="sm"
                                />
                            </div>
                        </div>

                        {/* Add / Remove buttons */}
                        <div className="flex items-center gap-1.5 shrink-0 mb-1 pl-9 sm:pl-0">
                            <IconButton
                                variant="ghost"
                                size="sm"
                                onClick={onAddRow}
                                icon={<Plus className="w-3.5 h-3.5" />}
                                aria-label={t(
                                    'config.rateTables.addSplit',
                                    'Add split row'
                                )}
                                className="bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-800/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40"
                            />
                            <IconButton
                                variant="ghost"
                                size="sm"
                                onClick={() => onRemoveRow(row.id)}
                                disabled={splitRows.length <= 1}
                                icon={<Minus className="w-3.5 h-3.5" />}
                                aria-label={t(
                                    'config.rateTables.removeSplit',
                                    'Remove split row'
                                )}
                                className={clsx(
                                    splitRows.length <= 1
                                        ? 'bg-slate-50 dark:bg-slate-800/30 text-slate-300 dark:text-slate-600 border-slate-100 dark:border-slate-800 cursor-not-allowed'
                                        : 'bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-800/30 text-rose-600 dark:text-rose-400 border-rose-200/60 dark:border-rose-800/40'
                                )}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer with Check Splits + View Rate Table */}
            <div className="px-4 sm:px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                <Button
                    variant="ghost"
                    onClick={onReupload}
                    icon={<RefreshCw className="w-3.5 h-3.5" />}
                    className="h-9 px-4 rounded-lg text-xs font-semibold tracking-tight text-slate-500 hover:text-primary-600"
                >
                    {t('config.rateTables.reuploadData', 'Re-upload')}
                </Button>
                <Button
                    variant="primary"
                    onClick={onCheckSplits}
                    disabled={isSavingSplit}
                    icon={
                        isSavingSplit ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4" />
                        )
                    }
                    className="h-10 px-8 rounded-lg text-sm font-semibold tracking-tight shadow-md shadow-primary-500/10 active:scale-[0.98] transition-transform"
                >
                    {isSavingSplit
                        ? t('config.rateTables.savingSplits', 'Saving...')
                        : t('config.rateTables.checkSplits', 'Check Splits')}
                </Button>
            </div>
        </Card>
    )
}
