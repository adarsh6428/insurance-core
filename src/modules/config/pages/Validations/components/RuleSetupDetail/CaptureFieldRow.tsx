import clsx from 'clsx'
import { X } from 'lucide-react'

import { IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/form-inputs'
import { RadioButton } from '@/components/ui/RadioButton'
import { useTranslation } from '@/context/LanguageContext'

import type {
    ICaptureFieldRowProps,
    IVarianceCaptureField,
} from '../../../../types'

import { MobileField, RowNumber } from './TableHelpers'

export function CaptureFieldRow({
    field,
    index,
    isLast,
    updateCaptureField,
    removeCaptureField,
    handleCategoryChange,
    handleKeywordChange,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    CATEGORY_OPTIONS,
    STRATEGY_OPTIONS,
    gridCols,
}: ICaptureFieldRowProps) {
    const { t } = useTranslation()

    return (
        <div
            className={clsx(
                'group bg-white dark:bg-slate-900/40 hover:bg-emerald-50/20 dark:hover:bg-emerald-900/10 transition-colors',
                !isLast && 'border-b border-slate-100 dark:border-slate-800/60'
            )}
        >
            {/* Desktop row */}
            <div
                className={clsx(
                    'hidden xl:grid gap-x-3 items-center px-3 py-3',
                    gridCols
                )}
            >
                <RowNumber index={index} />

                {/* Classification */}
                <div className="min-w-0">
                    <RadioButton
                        options={CATEGORY_OPTIONS}
                        value={field.category}
                        onChange={(v) =>
                            handleCategoryChange(
                                field.id,
                                v as IVarianceCaptureField['category']
                            )
                        }
                        className="w-full h-9"
                    />
                </div>

                {/* Keyword */}
                <div className="min-w-0">
                    {field.category === 'custom' ? (
                        <Input
                            value={field.fieldName}
                            onChange={(e) =>
                                updateCaptureField(
                                    field.id,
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
                        />
                    ) : (
                        <Select
                            value={field.fieldName}
                            onChange={(v) =>
                                handleKeywordChange(field.id, v as string)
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
                        />
                    )}
                </div>

                {/* Data Type */}
                <div className="min-w-0">
                    {field.category === 'custom' ? (
                        <Select
                            value={field.dataType}
                            onChange={(v) =>
                                updateCaptureField(field.id, 'dataType', v)
                            }
                            options={DATA_TYPE_OPTIONS}
                            placeholder={t(
                                'config.rateTables.selectDataType',
                                'Select data type...'
                            )}
                            size="sm"
                            className="w-full h-9 font-normal"
                        />
                    ) : (
                        <Input
                            value={field.dataType}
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
                        value={field.requirement}
                        onChange={(v) =>
                            updateCaptureField(field.id, 'requirement', v)
                        }
                        className="w-full h-9"
                    />
                </div>

                {/* Remove */}
                <div className="flex items-center justify-center">
                    <IconButton
                        icon={<X className="w-2.5 h-2.5" strokeWidth={2} />}
                        variant="ghost"
                        size="xs"
                        aria-label="Remove"
                        onClick={() => removeCaptureField(field.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all w-5! h-5!"
                    />
                </div>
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
                    <IconButton
                        icon={<X className="w-3 h-3" strokeWidth={2} />}
                        variant="ghost"
                        size="xs"
                        aria-label="Remove"
                        onClick={() => removeCaptureField(field.id)}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 w-6! h-6!"
                    />
                </div>

                <RadioButton
                    options={CATEGORY_OPTIONS}
                    value={field.category}
                    onChange={(v) =>
                        handleCategoryChange(
                            field.id,
                            v as IVarianceCaptureField['category']
                        )
                    }
                    className="w-full h-9"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <MobileField
                        label={t('config.rateTables.keyword', 'Keyword')}
                    >
                        {field.category === 'custom' ? (
                            <Input
                                value={field.fieldName}
                                onChange={(e) =>
                                    updateCaptureField(
                                        field.id,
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
                            />
                        ) : (
                            <Select
                                value={field.fieldName}
                                onChange={(v) =>
                                    handleKeywordChange(field.id, v as string)
                                }
                                options={KEYWORD_OPTIONS}
                                placeholder={t(
                                    'config.rateTables.selectFromMasters',
                                    'Select keyword...'
                                )}
                                searchable
                                size="sm"
                                className="w-full h-9 font-normal"
                            />
                        )}
                    </MobileField>

                    <MobileField
                        label={t('config.rateTables.dataType', 'Data Type')}
                    >
                        {field.category === 'custom' ? (
                            <Select
                                value={field.dataType}
                                onChange={(v) =>
                                    updateCaptureField(field.id, 'dataType', v)
                                }
                                options={DATA_TYPE_OPTIONS}
                                placeholder={t(
                                    'config.rateTables.selectDataType',
                                    'Select data type...'
                                )}
                                allowFreeText
                                size="sm"
                                className="w-full h-9 font-normal"
                            />
                        ) : (
                            <Input
                                value={field.dataType}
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
                            value={field.requirement}
                            onChange={(v) =>
                                updateCaptureField(field.id, 'requirement', v)
                            }
                            className="w-full h-9"
                        />
                    </MobileField>
                </div>
            </div>
        </div>
    )
}
