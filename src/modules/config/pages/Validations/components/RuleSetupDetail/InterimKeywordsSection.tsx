import { Minus, Plus } from 'lucide-react'

import { Button, Input, Select } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type { InterimKeywordsSectionProps } from '../../../../types'

const GRID_COLS = 'grid-cols-[2rem_1fr_9rem_1fr_1.75rem]'

export function InterimKeywordsSection({
    interimRules,
    interimDataTypeOptions,
    addInterimRow,
    removeInterimRow,
    updateInterimRow,
}: InterimKeywordsSectionProps) {
    const { t } = useTranslation()

    return (
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {t(
                            'config.validations.ruleSetupDetail.interimKeywords',
                            'Interim Keywords'
                        )}
                    </h4>
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 rounded-full px-2 py-0.5">
                        {interimRules.length}
                    </span>
                </div>
                <Button variant="ghost" size="sm" onClick={addInterimRow}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    {t('config.validations.ruleSetupDetail.addRow', 'Add Row')}
                </Button>
            </div>

            {/* Column headers */}
            <div
                className={`hidden sm:grid ${GRID_COLS} gap-x-2 px-3 py-1.5 bg-slate-50/60 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800`}
            >
                <span />
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t('config.validations.ruleSetupDetail.keyword', 'Keyword')}
                </span>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t(
                        'config.validations.ruleSetupDetail.dataType',
                        'Data Type'
                    )}
                </span>
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    {t(
                        'config.validations.ruleSetupDetail.interimFormula',
                        'Formula'
                    )}
                </span>
                <span />
            </div>

            {/* Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {interimRules.map((row, idx) => (
                    <div
                        key={row.custominterimruleuid ?? idx}
                        className="group"
                    >
                        {/* Desktop row */}
                        <div
                            className={`hidden sm:grid ${GRID_COLS} gap-x-2 items-center px-3 py-2 bg-white dark:bg-slate-900/40 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors`}
                        >
                            <div className="flex items-center justify-center">
                                <span className="flex items-center justify-center w-5 h-5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-primary-600 dark:text-primary-400">
                                    {idx + 1}
                                </span>
                            </div>

                            <div className="min-w-0">
                                <Input
                                    size="sm"
                                    value={row.interimkeyword}
                                    onChange={(e) =>
                                        updateInterimRow(
                                            idx,
                                            'interimkeyword',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'config.validations.ruleSetupDetail.keyword',
                                        'Keyword'
                                    )}
                                    className="w-full h-8 text-xs!"
                                />
                            </div>

                            <div className="min-w-0">
                                <Select
                                    size="sm"
                                    value={row.datatype}
                                    onChange={(val) =>
                                        updateInterimRow(
                                            idx,
                                            'datatype',
                                            String(val)
                                        )
                                    }
                                    options={interimDataTypeOptions}
                                    allowFreeText
                                    className="w-full h-8"
                                />
                            </div>

                            <div className="min-w-0">
                                <Input
                                    size="sm"
                                    value={row.interimrule}
                                    onChange={(e) =>
                                        updateInterimRow(
                                            idx,
                                            'interimrule',
                                            e.target.value
                                        )
                                    }
                                    placeholder={t(
                                        'config.validations.ruleSetupDetail.interimFormula',
                                        'Formula'
                                    )}
                                    className="w-full h-8 text-xs!"
                                />
                            </div>

                            <div className="flex items-center justify-center">
                                <button
                                    type="button"
                                    className="p-1 rounded-md text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-0 disabled:pointer-events-none shrink-0"
                                    onClick={() => removeInterimRow(idx)}
                                    disabled={interimRules.length <= 1}
                                    title={t(
                                        'config.validations.ruleSetupDetail.removeRow',
                                        'Remove row'
                                    )}
                                >
                                    <Minus className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        {/* Mobile card layout */}
                        <div className="sm:hidden px-3 py-2.5 space-y-2 bg-white dark:bg-slate-900/40">
                            <div className="flex items-center justify-between">
                                <span className="flex items-center justify-center w-5 h-5 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-primary-600 dark:text-primary-400">
                                    {idx + 1}
                                </span>
                                <button
                                    type="button"
                                    className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-0 disabled:pointer-events-none"
                                    onClick={() => removeInterimRow(idx)}
                                    disabled={interimRules.length <= 1}
                                >
                                    <Minus className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <div className="space-y-1.5">
                                <div className="space-y-0.5">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                        {t(
                                            'config.validations.ruleSetupDetail.keyword',
                                            'Keyword'
                                        )}
                                    </span>
                                    <Input
                                        size="sm"
                                        value={row.interimkeyword}
                                        onChange={(e) =>
                                            updateInterimRow(
                                                idx,
                                                'interimkeyword',
                                                e.target.value
                                            )
                                        }
                                        className="w-full h-8 text-xs!"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'config.validations.ruleSetupDetail.dataType',
                                                'Data Type'
                                            )}
                                        </span>
                                        <Select
                                            size="sm"
                                            value={row.datatype}
                                            onChange={(val) =>
                                                updateInterimRow(
                                                    idx,
                                                    'datatype',
                                                    String(val)
                                                )
                                            }
                                            options={interimDataTypeOptions}
                                            className="w-full h-8"
                                        />
                                    </div>
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                            {t(
                                                'config.validations.ruleSetupDetail.interimFormula',
                                                'Formula'
                                            )}
                                        </span>
                                        <Input
                                            size="sm"
                                            value={row.interimrule}
                                            onChange={(e) =>
                                                updateInterimRow(
                                                    idx,
                                                    'interimrule',
                                                    e.target.value
                                                )
                                            }
                                            className="w-full h-8 text-xs!"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
