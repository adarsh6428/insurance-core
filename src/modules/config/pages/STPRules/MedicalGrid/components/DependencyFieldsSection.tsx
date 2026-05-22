import type { LucideIcon } from 'lucide-react'
import { Database, Layers, PlusCircle, Sparkles, Table, X } from 'lucide-react'
import clsx from 'clsx'
import { Badge, Button } from '@/components/ui'
import { useTranslation } from '@/context/LanguageContext'
import type { IDependencyFieldsPanel } from '../../../../types/STPRules/medicalGrid.types'
import { DependencyFieldRow } from './DependencyFieldRow'

// ============ Table Helpers ============

export function HeaderCell({
    icon: Icon,
    iconClassName,
    label,
}: {
    icon: LucideIcon
    iconClassName?: string
    label: string
}) {
    return (
        <div className="flex items-center gap-1.5">
            <Icon className={clsx('w-3 h-3', iconClassName)} />
            <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest whitespace-nowrap">
                {label}
            </span>
        </div>
    )
}

// ============ Grid columns ============

export const GRID_COLS = 'lg:grid-cols-[0.3fr_2.5fr_2.5fr_1.5fr_1.5fr_0.3fr]'

// ============ Dependency Fields Section ============

export function DependencyFieldsSection({
    panel,
}: {
    panel: IDependencyFieldsPanel
}) {
    const { t } = useTranslation()

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <div className="flex items-center gap-2">
                    <div className="p-1 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400">
                        <Database className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                        {t(
                            'config.stp.medicalGrid.dependencyFields',
                            'Dependency Fields'
                        )}
                    </h4>
                    <Badge
                        variant="primary"
                        size="xs"
                        className="h-4 min-w-4 px-1 font-bold"
                    >
                        {panel.parameters.length}
                    </Badge>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={panel.handleAddRow}
                        icon={<PlusCircle className="w-3.5 h-3.5" />}
                        className="text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 text-xs uppercase font-bold tracking-wide h-7"
                    >
                        {t('common.add', 'Add')}
                    </Button>
                    {panel.onSubmitCreateTable && (
                        <Button
                            variant="outline"
                            size="xs"
                            onClick={panel.onSubmitCreateTable}
                            icon={<Table className="w-3.5 h-3.5" />}
                            className="h-7 text-xs font-bold"
                            disabled={panel.isSaving}
                        >
                            {t(
                                'config.stp.medicalGrid.createTable',
                                'Create Table'
                            )}
                        </Button>
                    )}
                </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {/* Desktop Header */}
                <div
                    className={clsx(
                        'hidden lg:grid gap-x-3 items-center px-3 py-2.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700/60',
                        GRID_COLS
                    )}
                >
                    <span />
                    <HeaderCell
                        icon={Database}
                        iconClassName="text-primary-500"
                        label={t(
                            'config.rateTables.classification',
                            'Classification'
                        )}
                    />
                    <HeaderCell
                        icon={Layers}
                        iconClassName="text-indigo-500"
                        label={t('config.rateTables.keyword', 'Keyword')}
                    />
                    <HeaderCell
                        icon={Sparkles}
                        iconClassName="text-amber-500"
                        label={t('config.rateTables.dataType', 'Data Type')}
                    />
                    <HeaderCell
                        icon={X}
                        iconClassName="text-rose-400"
                        label={t('config.rateTables.comparer', 'Comparer')}
                    />
                    <span />
                </div>

                {/* Rows */}
                {panel?.parameters?.map((row, index) => (
                    <DependencyFieldRow
                        key={row.id}
                        row={row}
                        index={index}
                        isLast={index === panel?.parameters?.length - 1}
                        panel={panel}
                    />
                ))}
            </div>
        </div>
    )
}
