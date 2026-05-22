import { X } from 'lucide-react'
import clsx from 'clsx'
import { IconButton } from '@/components/ui/Button'
import { FormField } from '@/components/ui/form-inputs/FormField'
import { Input } from '@/components/ui/form-inputs/Input'
import { Select } from '@/components/ui/form-inputs/Select'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'
import type {
    IDependencyFieldsPanel,
    IParameterRow,
} from '../../../../types/STPRules/medicalGrid.types'
import { GRID_COLS } from './DependencyFieldsSection'

// ============ Row Number ============

function RowNumber({ index }: { index: number }) {
    return (
        <div className="flex items-center justify-center">
            <div className="flex items-center justify-center w-5 h-5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-primary-600 dark:text-primary-400">
                {index + 1}
            </div>
        </div>
    )
}

// ============ Dependency Field Row ============

export function DependencyFieldRow({
    row,
    index,
    isLast,
    panel,
}: {
    row: IParameterRow
    index: number
    isLast: boolean
    panel: IDependencyFieldsPanel
}) {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'group bg-white dark:bg-slate-900/40 hover:bg-primary-50/20 dark:hover:bg-primary-900/10 transition-colors',
                !isLast && 'border-b border-slate-100 dark:border-slate-800/60'
            )}
        >
            {/* Desktop row */}
            <div
                className={clsx(
                    'hidden lg:grid gap-x-3 items-center px-3 py-3',
                    GRID_COLS
                )}
            >
                <RowNumber index={index} />

                {/* Classification */}
                <div className="min-w-0">
                    <RadioButton
                        options={panel.categoryOptions}
                        value={row.inputOrOutput}
                        onChange={(v) => panel.handleCategoryChange(row.id, v)}
                        className="w-full h-9"
                    />
                </div>

                {/* Keyword */}
                <div className="min-w-0">
                    {row.inputOrOutput === 'custom' ? (
                        <Input
                            value={row.keyword}
                            onChange={(e) =>
                                panel.handleRowChange(
                                    row.id,
                                    'keyword',
                                    e.target.value
                                )
                            }
                            placeholder={t(
                                'config.rateTables.typeKeyword',
                                'Type keyword...'
                            )}
                            size="sm"
                            className="w-full h-9 text-xs! font-normal"
                        />
                    ) : (
                        <Select
                            value={row.keyword}
                            onChange={(v) =>
                                panel.handleKeywordChange(row.id, String(v))
                            }
                            options={panel.keywordOptions}
                            placeholder={t(
                                'config.rateTables.selectKeyword',
                                'Select keyword...'
                            )}
                            searchable
                            allowFreeText
                            size="sm"
                            className="w-full h-9 font-normal"
                        />
                    )}
                </div>

                {/* Data Type */}
                <div className="min-w-0">
                    {row.inputOrOutput === 'custom' ? (
                        <Select
                            value={row.datatype}
                            onChange={(v) =>
                                panel.handleRowChange(
                                    row.id,
                                    'datatype',
                                    String(v)
                                )
                            }
                            options={panel.dataTypeOptions}
                            placeholder={t(
                                'config.rateTables.selectDataType',
                                'Data type...'
                            )}
                            allowFreeText
                            size="sm"
                            className="w-full h-9 font-normal"
                        />
                    ) : (
                        <Input
                            value={row.datatype}
                            size="sm"
                            className="w-full h-9 text-xs! font-normal"
                            locked
                            lockedTooltip={t(
                                'config.rateTables.autoSetTooltip',
                                'Auto-set from keyword selection'
                            )}
                        />
                    )}
                </div>

                {/* Comparer */}
                <div className="min-w-0">
                    <Select
                        value={row.comparer}
                        onChange={(v) =>
                            panel.handleRowChange(row.id, 'comparer', String(v))
                        }
                        options={panel.comparerOptions}
                        allowFreeText
                        size="sm"
                        className="w-full h-9 font-normal"
                        placeholder={t(
                            'config.rateTables.selectComparer',
                            'Select comparer...'
                        )}
                    />
                </div>

                {/* Remove */}
                <div className="flex items-center justify-center">
                    <IconButton
                        icon={<X className="w-2.5 h-2.5" strokeWidth={2} />}
                        variant="ghost"
                        size="xs"
                        aria-label={t('common.remove', 'Remove')}
                        onClick={() => panel.handleRemoveRow(row.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all w-5! h-5!"
                    />
                </div>
            </div>

            {/* Mobile / Tablet card layout */}
            <div className="lg:hidden px-3 py-3 space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <RowNumber index={index} />
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                            {t('config.stp.medicalGrid.parameter', 'Parameter')}{' '}
                            {index + 1}
                        </span>
                    </div>
                    <IconButton
                        icon={<X className="w-3 h-3" />}
                        variant="ghost"
                        size="xs"
                        aria-label={t('common.remove', 'Remove')}
                        onClick={() => panel.handleRemoveRow(row.id)}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 w-6! h-6!"
                    />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                        <FormField
                            label={t(
                                'config.rateTables.classification',
                                'Classification'
                            )}
                            size="sm"
                        >
                            <RadioButton
                                options={panel.categoryOptions}
                                value={row.inputOrOutput}
                                onChange={(v) =>
                                    panel.handleCategoryChange(row.id, v)
                                }
                                size="sm"
                            />
                        </FormField>
                    </div>
                    <FormField
                        label={t('config.rateTables.keyword', 'Keyword')}
                        size="sm"
                    >
                        {row.inputOrOutput === 'custom' ? (
                            <Input
                                value={row.keyword}
                                onChange={(e) =>
                                    panel.handleRowChange(
                                        row.id,
                                        'keyword',
                                        e.target.value
                                    )
                                }
                                placeholder={t(
                                    'config.rateTables.typeKeyword',
                                    'Type keyword...'
                                )}
                                size="sm"
                            />
                        ) : (
                            <Select
                                value={row.keyword}
                                onChange={(v) =>
                                    panel.handleKeywordChange(row.id, String(v))
                                }
                                options={panel.keywordOptions}
                                placeholder={t(
                                    'config.rateTables.selectKeyword',
                                    'Select keyword...'
                                )}
                                searchable
                                allowFreeText
                                size="sm"
                            />
                        )}
                    </FormField>
                    <FormField
                        label={t('config.rateTables.dataType', 'Data Type')}
                        size="sm"
                    >
                        {row.inputOrOutput === 'custom' ? (
                            <Select
                                value={row.datatype}
                                onChange={(v) =>
                                    panel.handleRowChange(
                                        row.id,
                                        'datatype',
                                        String(v)
                                    )
                                }
                                options={panel.dataTypeOptions}
                                placeholder={t(
                                    'config.rateTables.selectDataType',
                                    'Data type...'
                                )}
                                allowFreeText
                                size="sm"
                            />
                        ) : (
                            <Input
                                value={row.datatype}
                                size="sm"
                                locked
                                lockedTooltip={t(
                                    'config.rateTables.autoSetTooltip',
                                    'Auto-set from keyword selection'
                                )}
                            />
                        )}
                    </FormField>
                    <FormField
                        label={t('config.rateTables.comparer', 'Comparer')}
                        size="sm"
                    >
                        <Select
                            value={row.comparer}
                            onChange={(v) =>
                                panel.handleRowChange(
                                    row.id,
                                    'comparer',
                                    String(v)
                                )
                            }
                            options={panel.comparerOptions}
                            allowFreeText
                            size="sm"
                            placeholder={t(
                                'config.rateTables.selectComparer',
                                'Select comparer...'
                            )}
                        />
                    </FormField>
                </div>
            </div>
        </div>
    )
}
