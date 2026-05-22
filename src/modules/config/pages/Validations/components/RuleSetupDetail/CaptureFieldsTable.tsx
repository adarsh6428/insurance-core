import clsx from 'clsx'
import {
    ClipboardList,
    Database,
    Layers,
    PlusCircle,
    ShieldCheck,
    Sparkles,
} from 'lucide-react'

import { Badge, Button } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type { ICaptureFieldsTableProps } from '../../../../types'

import { CaptureFieldRow } from './CaptureFieldRow'
import { HeaderCell } from './TableHelpers'

export function CaptureFieldsTable({
    captureFields,
    addCaptureField,
    removeCaptureField,
    updateCaptureField,
    handleCategoryChange,
    handleKeywordChange,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    CATEGORY_OPTIONS,
    STRATEGY_OPTIONS,
}: ICaptureFieldsTableProps) {
    const { t } = useTranslation()

    const gridCols = 'xl:grid-cols-[0.3fr_2.5fr_2.5fr_1.5fr_2fr_0.3fr]'

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
                        <ClipboardList className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {t(
                            'config.validations.ruleSetupDetail.valuesToCapture',
                            'Values to Capture for Validation'
                        )}
                    </h4>
                    <Badge
                        variant="success"
                        size="xs"
                        className="h-4 min-w-4 px-1 font-bold"
                    >
                        {captureFields.length}
                    </Badge>
                </div>
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={addCaptureField}
                    icon={<PlusCircle className="w-3.5 h-3.5" />}
                    className="text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-xs uppercase font-bold tracking-wide h-7"
                >
                    {t('common.add', 'Add')}
                </Button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {/* Desktop Header */}
                <div
                    className={clsx(
                        'hidden xl:grid gap-x-3 items-center px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60',
                        gridCols
                    )}
                >
                    <span />
                    <HeaderCell
                        icon={<Database className="w-3 h-3 text-primary-500" />}
                        label={t(
                            'config.rateTables.classification',
                            'Classification'
                        )}
                    />
                    <HeaderCell
                        icon={<Layers className="w-3 h-3 text-indigo-500" />}
                        label={t('config.rateTables.keyword', 'Keyword')}
                    />
                    <HeaderCell
                        icon={<Sparkles className="w-3 h-3 text-amber-500" />}
                        label={t('config.rateTables.dataType', 'Data Type')}
                    />
                    <HeaderCell
                        icon={
                            <ShieldCheck className="w-3 h-3 text-emerald-500" />
                        }
                        label={t('config.rateTables.strategy', 'Strategy')}
                    />
                    <span />
                </div>

                {/* Rows */}
                {captureFields.map((field, index) => (
                    <CaptureFieldRow
                        key={field.id}
                        field={field}
                        index={index}
                        isLast={index === captureFields.length - 1}
                        updateCaptureField={updateCaptureField}
                        removeCaptureField={removeCaptureField}
                        handleCategoryChange={handleCategoryChange}
                        handleKeywordChange={handleKeywordChange}
                        KEYWORD_OPTIONS={KEYWORD_OPTIONS}
                        DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                        CATEGORY_OPTIONS={CATEGORY_OPTIONS}
                        STRATEGY_OPTIONS={STRATEGY_OPTIONS}
                        gridCols={gridCols}
                    />
                ))}
            </div>
        </div>
    )
}
