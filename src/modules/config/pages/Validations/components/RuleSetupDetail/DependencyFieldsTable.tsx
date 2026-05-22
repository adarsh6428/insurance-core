import clsx from 'clsx'
import {
    Ban,
    Database,
    Hash,
    Layers,
    PlusCircle,
    ShieldCheck,
    Sparkles,
    Trophy,
    X,
} from 'lucide-react'

import { Badge, Button } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'

import type { IDependencyFieldsTableProps } from '../../../../types'

import { DependencyFieldRow } from './DependencyFieldRow'
import { HeaderCell } from './TableHelpers'

export function DependencyFieldsTable({
    dependencies,
    addDependency,
    removeDependency,
    updateDependency,
    handleCategoryChange,
    handleKeywordChange,
    KEYWORD_OPTIONS,
    DATA_TYPE_OPTIONS,
    COMPARER_OPTIONS,
    CATEGORY_OPTIONS,
    STRATEGY_OPTIONS,
    maxMatch,
}: IDependencyFieldsTableProps) {
    const { t } = useTranslation()

    const gridCols = maxMatch
        ? 'xl:grid-cols-[0.3fr_1.8fr_2fr_1fr_1.5fr_1.2fr_0.8fr_0.8fr_0.4fr_0.3fr]'
        : 'xl:grid-cols-[0.3fr_2.5fr_2.5fr_1.5fr_2fr_1.5fr_0.3fr]'

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">
                        <Database className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {t(
                            'config.validations.ruleSetupDetail.dependencyFields',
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
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={addDependency}
                        icon={<PlusCircle className="w-3.5 h-3.5" />}
                        className="text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 text-xs uppercase font-bold tracking-wide h-7"
                    >
                        {t('common.add', 'Add')}
                    </Button>
                </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {/* Desktop Header */}
                <div
                    className={clsx(
                        'hidden xl:grid gap-x-3 items-center px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60',
                        maxMatch && 'min-w-225',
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
                    <HeaderCell
                        icon={<X className="w-3 h-3 text-rose-400" />}
                        label={t('config.rateTables.comparer', 'Comparer')}
                    />
                    {maxMatch ? (
                        <>
                            <HeaderCell
                                icon={
                                    <Hash className="w-3 h-3 text-indigo-400" />
                                }
                                label={t(
                                    'config.rateTables.prioritySequence',
                                    'Priority Seq'
                                )}
                            />
                            <HeaderCell
                                icon={
                                    <Trophy className="w-3 h-3 text-amber-400" />
                                }
                                label={t(
                                    'config.rateTables.priorityScore',
                                    'Priority Score'
                                )}
                            />
                            <HeaderCell
                                icon={
                                    <Ban className="w-3 h-3 text-slate-400" />
                                }
                                label={t(
                                    'config.rateTables.isNull',
                                    'Nullable'
                                )}
                            />
                        </>
                    ) : null}
                    <span />
                </div>

                {/* Rows */}
                {dependencies.map((dep, index) => (
                    <DependencyFieldRow
                        key={dep.id}
                        dep={dep}
                        index={index}
                        isLast={index === dependencies.length - 1}
                        isEditing
                        maxMatch={maxMatch}
                        gridCols={gridCols}
                        updateDependency={updateDependency}
                        removeDependency={removeDependency}
                        handleCategoryChange={handleCategoryChange}
                        handleKeywordChange={handleKeywordChange}
                        KEYWORD_OPTIONS={KEYWORD_OPTIONS}
                        DATA_TYPE_OPTIONS={DATA_TYPE_OPTIONS}
                        COMPARER_OPTIONS={COMPARER_OPTIONS}
                        CATEGORY_OPTIONS={CATEGORY_OPTIONS}
                        STRATEGY_OPTIONS={STRATEGY_OPTIONS}
                    />
                ))}
            </div>
        </div>
    )
}
