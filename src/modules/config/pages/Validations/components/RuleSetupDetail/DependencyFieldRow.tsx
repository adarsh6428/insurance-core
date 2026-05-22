import clsx from 'clsx'
import { X } from 'lucide-react'

import { IconButton } from '@/components/ui/Button'
import { Checkbox, Input, Select } from '@/components/ui/form-inputs'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IDependencyFieldRowProps,
    IVarianceDependencyField,
} from '../../../../types'

import { MobileField, RowNumber } from './TableHelpers'

export function DependencyFieldRow({
    dep,
    index,
    isLast,
    isEditing,
    maxMatch,
    gridCols,
    updateDependency,
    removeDependency,
    handleCategoryChange,
    handleKeywordChange,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    COMPARER_OPTIONS,
    CATEGORY_OPTIONS,
    STRATEGY_OPTIONS,
}: IDependencyFieldRowProps) {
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
                    'hidden xl:grid gap-x-3 items-center px-3 py-3',
                    maxMatch && 'min-w-225',
                    gridCols
                )}
            >
                <RowNumber index={index} />

                {/* Classification */}
                <div className="min-w-0">
                    <RadioButton
                        options={CATEGORY_OPTIONS}
                        value={dep.category}
                        onChange={(v) =>
                            handleCategoryChange(
                                dep.id,
                                v as IVarianceDependencyField['category']
                            )
                        }
                        className="w-full h-9"
                        disabled={!isEditing}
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
                            className="w-full h-9 text-xs! font-normal"
                            disabled={!isEditing}
                        />
                    ) : (
                        <Select
                            value={dep.fieldName}
                            onChange={(v) =>
                                handleKeywordChange(dep.id, v as string)
                            }
                            options={KEYWORD_OPTIONS}
                            placeholder={t(
                                'config.rateTables.selectFromMasters',
                                'Select keyword...'
                            )}
                            searchable
                            allowFreeText
                            size="sm"
                            className="w-full h-9 font-normal"
                            disabled={!isEditing}
                        />
                    )}
                </div>

                {/* Data Type */}
                <div className="min-w-0">
                    {dep.category === 'custom' ? (
                        <Select
                            value={dep.dataType}
                            onChange={(v) =>
                                updateDependency(dep.id, 'dataType', v)
                            }
                            options={DATA_TYPE_OPTIONS}
                            placeholder={t(
                                'config.rateTables.selectDataType',
                                'Select data type...'
                            )}
                            allowFreeText
                            size="sm"
                            className="w-full h-9 font-normal"
                            disabled={!isEditing}
                        />
                    ) : (
                        <Input
                            value={dep.dataType}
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

                {/* Strategy */}
                <div className="min-w-0">
                    <RadioButton
                        options={STRATEGY_OPTIONS}
                        value={dep.requirement}
                        onChange={(v) =>
                            updateDependency(dep.id, 'requirement', v)
                        }
                        className="w-full h-9"
                        disabled={!isEditing}
                    />
                </div>

                {/* Comparer */}
                <div className="min-w-0">
                    <Select
                        value={dep.conditionType}
                        onChange={(v) =>
                            updateDependency(dep.id, 'conditionType', v)
                        }
                        options={COMPARER_OPTIONS}
                        allowFreeText
                        size="sm"
                        className="w-full h-9 font-normal"
                        disabled={!isEditing}
                    />
                </div>

                {/* MaxMatch-only columns */}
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
                                className="w-full h-9 text-xs! font-normal"
                                disabled={!isEditing}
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
                                className="w-full h-9 text-xs! font-normal"
                                disabled={!isEditing}
                            />
                        </div>

                        <div className="flex items-center justify-center h-9">
                            <Checkbox
                                label=""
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
                                disabled={!isEditing}
                            />
                        </div>
                    </>
                ) : null}

                {/* Remove */}
                {isEditing ? (
                    <div className="flex items-center justify-center">
                        <IconButton
                            icon={<X className="w-2.5 h-2.5" strokeWidth={2} />}
                            variant="ghost"
                            size="xs"
                            aria-label="Remove"
                            onClick={() => removeDependency(dep.id)}
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all w-5! h-5!"
                        />
                    </div>
                ) : (
                    <span />
                )}
            </div>

            {/* Mobile / Tablet card layout */}
            <div className="xl:hidden px-3 py-3 space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <RowNumber index={index} />
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                            {t(
                                'config.rateTables.classification',
                                'Classification'
                            )}
                        </span>
                    </div>
                    {isEditing ? (
                        <IconButton
                            icon={<X className="w-3 h-3" strokeWidth={2} />}
                            variant="ghost"
                            size="xs"
                            aria-label="Remove"
                            onClick={() => removeDependency(dep.id)}
                            className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 w-6! h-6!"
                        />
                    ) : null}
                </div>

                <RadioButton
                    options={CATEGORY_OPTIONS}
                    value={dep.category}
                    onChange={(v) =>
                        handleCategoryChange(
                            dep.id,
                            v as IVarianceDependencyField['category']
                        )
                    }
                    className="w-full h-9"
                    disabled={!isEditing}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <MobileField
                        label={t('config.rateTables.keyword', 'Keyword')}
                    >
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
                                className="w-full h-9 text-xs! font-normal"
                                disabled={!isEditing}
                            />
                        ) : (
                            <Select
                                value={dep.fieldName}
                                onChange={(v) =>
                                    handleKeywordChange(dep.id, v as string)
                                }
                                options={KEYWORD_OPTIONS}
                                placeholder={t(
                                    'config.rateTables.selectFromMasters',
                                    'Select keyword...'
                                )}
                                searchable
                                size="sm"
                                className="w-full h-9 font-normal"
                                disabled={!isEditing}
                            />
                        )}
                    </MobileField>

                    <MobileField
                        label={t('config.rateTables.dataType', 'Data Type')}
                    >
                        {dep.category === 'custom' ? (
                            <Select
                                value={dep.dataType}
                                onChange={(v) =>
                                    updateDependency(dep.id, 'dataType', v)
                                }
                                options={DATA_TYPE_OPTIONS}
                                placeholder={t(
                                    'config.rateTables.selectDataType',
                                    'Select data type...'
                                )}
                                size="sm"
                                className="w-full h-9 font-normal"
                                disabled={!isEditing}
                            />
                        ) : (
                            <Input
                                value={dep.dataType}
                                size="sm"
                                className="w-full h-9 text-xs! font-normal"
                                locked
                                lockedTooltip={t(
                                    'config.rateTables.autoSetTooltip',
                                    'Auto-set from keyword selection'
                                )}
                            />
                        )}
                    </MobileField>

                    <MobileField
                        label={t('config.rateTables.strategy', 'Strategy')}
                    >
                        <RadioButton
                            options={STRATEGY_OPTIONS}
                            value={dep.requirement}
                            onChange={(v) =>
                                updateDependency(dep.id, 'requirement', v)
                            }
                            className="w-full h-9"
                            disabled={!isEditing}
                        />
                    </MobileField>

                    <MobileField
                        label={t('config.rateTables.comparer', 'Comparer')}
                    >
                        <Select
                            value={dep.conditionType}
                            onChange={(v) =>
                                updateDependency(dep.id, 'conditionType', v)
                            }
                            options={COMPARER_OPTIONS}
                            size="sm"
                            className="w-full h-9 font-normal"
                            disabled={!isEditing}
                        />
                    </MobileField>

                    {maxMatch ? (
                        <>
                            <MobileField
                                label={t(
                                    'config.rateTables.prioritySequence',
                                    'Priority Seq'
                                )}
                            >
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
                                    className="w-full h-9 text-xs! font-normal"
                                    disabled={!isEditing}
                                />
                            </MobileField>

                            <MobileField
                                label={t(
                                    'config.rateTables.priorityScore',
                                    'Priority Score'
                                )}
                            >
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
                                    className="w-full h-9 text-xs! font-normal"
                                    disabled={!isEditing}
                                />
                            </MobileField>

                            <MobileField
                                label={t(
                                    'config.rateTables.isNull',
                                    'Nullable'
                                )}
                            >
                                <div className="flex items-center h-9">
                                    <Checkbox
                                        label=""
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
                                        disabled={!isEditing}
                                    />
                                </div>
                            </MobileField>
                        </>
                    ) : null}
                </div>
            </div>
        </div>
    )
}
