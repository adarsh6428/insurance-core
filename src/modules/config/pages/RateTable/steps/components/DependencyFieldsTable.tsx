import clsx from 'clsx'
import {
    PlusCircle,
    Layers,
    Database,
    X,
    Sparkles,
    ShieldCheck,
    Ban,
} from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select, Checkbox } from '@/components/ui/form-inputs'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'
import type { IDependencyFieldsTableProps } from '@/modules/config/types/RateTable/SelectTemplateStep.types'
import type { DependencyField } from '@/modules/config/types/RateTable/RateTableStepper.types'

export const DependencyFieldsTable: React.FC<IDependencyFieldsTableProps> = ({
    dependencies,
    maxMatch,
    isFieldsDisabled,
    CATEGORY_OPTIONS,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    STRATEGY_OPTIONS,
    CONDITION_OPTIONS,
    updateDependency,
    handleCategoryChange,
    handleKeywordChange,
    addDependency,
    removeDependency,
}) => {
    const { t } = useTranslation()

    const gridCols = maxMatch
        ? 'grid-cols-[24px_2.5fr_2.5fr_1.5fr_2fr_2fr_1fr_1fr_0.5fr_28px]'
        : 'grid-cols-[24px_2.5fr_2.5fr_1.5fr_2fr_2fr_28px]'

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">
                        <Database className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {t(
                            'config.rateTables.dependencies',
                            'Dependency Fields'
                        )}
                    </h4>
                    <Badge
                        variant="primary"
                        size="xs"
                        className="h-4 min-w-4 px-1 font-bold"
                    >
                        {dependencies.length}
                    </Badge>
                </div>
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={addDependency}
                    disabled={isFieldsDisabled}
                    icon={<PlusCircle className="w-3.5 h-3.5" />}
                    className="text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 text-xs uppercase font-bold tracking-wide h-7"
                >
                    {t(
                        'config.rateTables.addNewDependency',
                        'Add New Dependency'
                    )}
                </Button>
            </div>

            {/* Horizontally scrollable table — same layout on all screens */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600">
                <div className={maxMatch ? 'min-w-275' : 'min-w-212.5'}>
                    {/* Table Header */}
                    <div
                        className={clsx(
                            'grid gap-x-3 items-center px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60',
                            gridCols
                        )}
                    >
                        <span />
                        <div className="flex items-center gap-1.5">
                            <Database className="w-3 h-3 text-primary-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t(
                                    'config.rateTables.classification',
                                    'Classification'
                                )}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Layers className="w-3 h-3 text-indigo-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t('config.rateTables.keyword', 'Keyword')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t('config.rateTables.dataType', 'Data Type')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t('config.rateTables.strategy', 'Strategy')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <X className="w-3 h-3 text-rose-400 shrink-0" />
                            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                {t('config.rateTables.comparer', 'Comparer')}
                            </span>
                        </div>
                        {maxMatch ? (
                            <>
                                <div className="flex items-center gap-1.5">
                                    <Layers className="w-3 h-3 text-indigo-500 shrink-0" />
                                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                        {t(
                                            'config.rateTables.prioritySequence',
                                            'Pri. Seq'
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                        {t(
                                            'config.rateTables.priorityScore',
                                            'Pri. Score'
                                        )}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Ban className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                                        {t('config.rateTables.isNull', 'Null')}
                                    </span>
                                </div>
                            </>
                        ) : null}
                        <span />
                    </div>

                    {/* Data Rows */}
                    {dependencies.map((dep, index) => (
                        <div
                            key={dep.id}
                            className={clsx(
                                'group grid gap-x-3 items-center px-3 py-2.5 bg-white dark:bg-slate-900/40 hover:bg-primary-50/20 dark:hover:bg-primary-900/10 transition-colors',
                                index < dependencies.length - 1 &&
                                    'border-b border-slate-100 dark:border-slate-800/60',
                                gridCols
                            )}
                        >
                            {/* Row number */}
                            <div className="flex items-center justify-center">
                                <div className="flex items-center justify-center w-5 h-5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-primary-600 dark:text-primary-400">
                                    {index + 1}
                                </div>
                            </div>

                            {/* Classification */}
                            <div className="min-w-0">
                                <RadioButton
                                    options={CATEGORY_OPTIONS}
                                    value={dep.category}
                                    onChange={(v) =>
                                        handleCategoryChange(
                                            dep.id,
                                            v as DependencyField['category']
                                        )
                                    }
                                    className={clsx(
                                        'w-full h-8',
                                        isFieldsDisabled &&
                                            'pointer-events-none opacity-60'
                                    )}
                                />
                            </div>

                            {/* Keyword */}
                            <div className="min-w-0">
                                {dep.category === 'custom' ? (
                                    <Input
                                        value={dep.fieldName}
                                        onChange={(e) =>
                                            updateDependency(
                                                dep.id,
                                                'fieldName',
                                                e.target.value
                                            )
                                        }
                                        placeholder={t(
                                            'config.rateTables.keywordPlaceholder',
                                            'Type keyword...'
                                        )}
                                        size="sm"
                                        className="w-full h-8 text-xs! font-normal"
                                        disabled={isFieldsDisabled}
                                    />
                                ) : (
                                    <Select
                                        value={dep.fieldName}
                                        onChange={(v) =>
                                            handleKeywordChange(
                                                dep.id,
                                                v as string
                                            )
                                        }
                                        options={KEYWORD_OPTIONS}
                                        placeholder={t(
                                            'config.rateTables.selectFromMasters',
                                            'Select...'
                                        )}
                                        searchable
                                        allowFreeText
                                        size="sm"
                                        className="w-full h-8 font-normal"
                                        disabled={isFieldsDisabled}
                                    />
                                )}
                            </div>

                            {/* Data Type */}
                            <div className="min-w-0">
                                {dep.category === 'custom' ? (
                                    <Select
                                        value={dep.dataType}
                                        onChange={(v) =>
                                            updateDependency(
                                                dep.id,
                                                'dataType',
                                                v
                                            )
                                        }
                                        options={DATA_TYPE_OPTIONS}
                                        placeholder={t(
                                            'config.rateTables.selectDataType',
                                            'Select...'
                                        )}
                                        allowFreeText
                                        size="sm"
                                        className="w-full h-8 font-normal"
                                        disabled={isFieldsDisabled}
                                    />
                                ) : (
                                    <Input
                                        value={dep.dataType}
                                        size="sm"
                                        className="w-full h-8 text-xs! font-normal"
                                        locked
                                        lockedTooltip={t(
                                            'config.rateTables.autoSetTooltip',
                                            'Auto-set from keyword selection'
                                        )}
                                        disabled={isFieldsDisabled}
                                    />
                                )}
                            </div>

                            {/* Strategy */}
                            <div className="min-w-0">
                                <RadioButton
                                    options={STRATEGY_OPTIONS}
                                    value={dep.requirement}
                                    onChange={(v) =>
                                        updateDependency(
                                            dep.id,
                                            'requirement',
                                            v
                                        )
                                    }
                                    className={clsx(
                                        'w-full h-8',
                                        isFieldsDisabled &&
                                            'pointer-events-none opacity-60'
                                    )}
                                />
                            </div>

                            {/* Comparer */}
                            <div className="min-w-0">
                                <Select
                                    value={dep.conditionType}
                                    onChange={(v) =>
                                        updateDependency(
                                            dep.id,
                                            'conditionType',
                                            v
                                        )
                                    }
                                    options={CONDITION_OPTIONS}
                                    allowFreeText
                                    size="sm"
                                    className="w-full h-8 font-normal"
                                    disabled={isFieldsDisabled}
                                />
                            </div>

                            {maxMatch ? (
                                <>
                                    <div className="min-w-0">
                                        <Input
                                            type="number"
                                            value={dep.prioritySequence}
                                            onChange={(e) =>
                                                updateDependency(
                                                    dep.id,
                                                    'prioritySequence',
                                                    Number(e.target.value)
                                                )
                                            }
                                            placeholder="0"
                                            size="sm"
                                            className="w-full h-8 text-xs! font-normal"
                                            disabled={isFieldsDisabled}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <Input
                                            type="number"
                                            value={dep.priorityScore}
                                            onChange={(e) =>
                                                updateDependency(
                                                    dep.id,
                                                    'priorityScore',
                                                    Number(e.target.value)
                                                )
                                            }
                                            placeholder="0"
                                            size="sm"
                                            className="w-full h-8 text-xs! font-normal"
                                            disabled={isFieldsDisabled}
                                        />
                                    </div>
                                    <div className="flex items-center justify-center h-8">
                                        <Checkbox
                                            checked={dep.isNullable}
                                            onChange={(e) =>
                                                updateDependency(
                                                    dep.id,
                                                    'isNullable',
                                                    e.target.checked
                                                )
                                            }
                                            className="m-0! p-0! gap-0!"
                                            size="sm"
                                            disabled={isFieldsDisabled}
                                        />
                                    </div>
                                </>
                            ) : null}

                            {/* Remove button */}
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
                                            'config.rateTables.removeModule',
                                            'Remove Module'
                                        )}
                                        onClick={() => removeDependency(dep.id)}
                                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all w-5! h-5!"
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
