import clsx from 'clsx'
import { PlusCircle, Layers, Download, X, Sparkles } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/form-inputs'
import { useTranslation } from '@/context/LanguageContext'
import type { IFetchFieldsTableProps } from '@/modules/config/types/RateTable/SelectTemplateStep.types'

export const FetchFieldsTable: React.FC<IFetchFieldsTableProps> = ({
    fetchFields,
    isFieldsDisabled,
    DATA_TYPE_OPTIONS,
    updateFetch,
    addFetch,
    removeFetch,
}) => {
    const { t } = useTranslation()

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
                        <Download className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {t('config.rateTables.fetch', 'Fetch Fields')}
                    </h4>
                    <Badge
                        variant="success"
                        size="xs"
                        className="h-4 min-w-4 px-1 font-bold"
                    >
                        {fetchFields.length}
                    </Badge>
                </div>
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={addFetch}
                    disabled={isFieldsDisabled}
                    icon={<PlusCircle className="w-3.5 h-3.5" />}
                    className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-xs uppercase font-bold tracking-wide h-7"
                >
                    {t('config.rateTables.addNewFetch', 'Add New Fetch')}
                </Button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                <div className="min-w-fit">
                    {/* Table Header */}
                    <div className="grid grid-cols-[24px_3fr_1fr_28px] gap-x-3 items-center px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60">
                        <span />
                        <div className="flex items-center gap-1.5">
                            <Layers className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t(
                                    'config.rateTables.targetIdentity',
                                    'Target Identity'
                                )}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t('config.rateTables.dataType', 'Data Type')}
                            </span>
                        </div>
                        <span />
                    </div>

                    {/* Data Rows */}
                    {fetchFields.map((f, index) => (
                        <div
                            key={f.id}
                            className={clsx(
                                'group grid grid-cols-[24px_3fr_1fr_28px] gap-x-3 items-center px-3 py-2.5 bg-white dark:bg-slate-900/40 hover:bg-emerald-50/20 dark:hover:bg-emerald-900/10 transition-colors',
                                index < fetchFields.length - 1 &&
                                    'border-b border-slate-100 dark:border-slate-800/60'
                            )}
                        >
                            <div className="flex items-center justify-center">
                                <div className="flex items-center justify-center w-5 h-5 rounded-md bg-emerald-50 dark:bg-emerald-900/40 border border-emerald-100 dark:border-emerald-800/60 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                    {index + 1}
                                </div>
                            </div>
                            <div className="min-w-0">
                                <Input
                                    value={f.fieldName}
                                    onChange={(e) =>
                                        updateFetch(
                                            f.id,
                                            'fieldName',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'config.rateTables.fetchFieldPlaceholder',
                                        'Enter fetch field identity...'
                                    )}
                                    size="sm"
                                    className="w-full h-8 text-xs! font-normal"
                                    disabled={isFieldsDisabled}
                                />
                            </div>
                            <div className="min-w-0">
                                <Select
                                    value={f.dataType}
                                    onChange={(v) =>
                                        updateFetch(f.id, 'dataType', v)
                                    }
                                    options={DATA_TYPE_OPTIONS}
                                    allowFreeText
                                    size="sm"
                                    className="w-full h-8 font-normal"
                                    disabled={isFieldsDisabled}
                                />
                            </div>
                            <div className="flex items-center justify-center">
                                {!isFieldsDisabled ? (
                                    <IconButton
                                        icon={
                                            <X
                                                className="w-2.5 h-2.5"
                                                strokeWidth={2}
                                            />
                                        }
                                        variant="ghost"
                                        size="xs"
                                        aria-label={t(
                                            'config.rateTables.removeFetch',
                                            'Remove Fetch'
                                        )}
                                        onClick={() => removeFetch(f.id)}
                                        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all w-5! h-5!"
                                    />
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
