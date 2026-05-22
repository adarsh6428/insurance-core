import React, { useCallback, useMemo } from 'react'
import { clsx } from 'clsx'
import { FunctionSquare, Repeat2, User, BarChart3 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import {
    Button,
    IconButton,
    Tooltip,
    OverflowActionsMenu,
} from '@/components/ui'
import { Select, type SelectValue } from '@/components/ui/form-inputs'
import type {
    IFormulaTabConfig,
    IFormulaTabBarProps,
    EditabilityFilter,
} from '@/modules/config/types'

export type {
    IFormulaTabConfig,
    IFormulaTabBarProps,
} from '@/modules/config/types'

// ============================================================================
// Constants
// ============================================================================

export const FORMULA_TABS: IFormulaTabConfig[] = [
    { id: 'generic', label: 'Generic', icon: FunctionSquare },
    { id: 'loop', label: 'Loop', icon: Repeat2 },
    { id: 'individual', label: 'Individual', icon: User },
    { id: 'aggregate', label: 'Aggregate', icon: BarChart3 },
]

// ============================================================================
// Component
// ============================================================================

export const FormulaTabBar: React.FC<IFormulaTabBarProps> = React.memo(
    ({
        activeTab,
        onTabChange,
        enabledTabs,
        tabCounts,
        primaryActions,
        overflowActions,
        isDirty,
        editabilityFilter,
        onEditabilityFilterChange,
        editabilityCounts,
    }) => {
        const { t } = useTranslation()

        const handleEditabilityChange = useCallback(
            (val: SelectValue | SelectValue[]) =>
                onEditabilityFilterChange(val as EditabilityFilter),
            [onEditabilityFilterChange]
        )

        const editabilityOptions = useMemo(
            () => [
                {
                    value: 'all',
                    label: `${t('common.all', 'All')} (${editabilityCounts.all})`,
                },
                {
                    value: 'editable',
                    label: `${t('config.formula.currentLevel', 'Current Level')} (${editabilityCounts.editable})`,
                },
                {
                    value: 'non-editable',
                    label: `${t('config.formula.higherLevel', 'Higher Level')} (${editabilityCounts.nonEditable})`,
                },
            ],
            [t, editabilityCounts]
        )

        return (
            <div
                className={clsx(
                    'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4',
                    'bg-white rounded-xl',
                    'border border-slate-200',
                    'px-2 py-1.5 shadow-xs'
                )}
            >
                {/* Tabs — only show tabs that have data or are allowed by LOB */}
                <div className="grid grid-cols-2 gap-1 sm:flex sm:items-center sm:overflow-x-auto sm:scrollbar-hide">
                    {FORMULA_TABS.filter(
                        (tab) =>
                            enabledTabs.has(tab.id) || tabCounts[tab.id] > 0
                    ).map((tab) => {
                        const isActive = activeTab === tab.id
                        const count = tabCounts[tab.id]
                        const TabIcon = tab.icon

                        return (
                            <Button
                                key={tab.id}
                                type="button"
                                onClick={() => onTabChange(tab.id)}
                                variant="primary"
                                className={clsx(
                                    'inline-flex! items-center justify-center sm:justify-start! gap-1.5 px-3! py-1.5! rounded-md! text-xs! font-medium transition-all border! whitespace-nowrap sm:shrink-0',
                                    isActive
                                        ? 'bg-primary-600! text-white! border-primary-600! shadow-xs!'
                                        : 'text-slate-600! hover:bg-slate-100! border-transparent! bg-transparent! shadow-none!'
                                )}
                            >
                                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                                {tab.label}
                                {count > 0 ? (
                                    <span
                                        className={clsx(
                                            'px-1.5 py-0.5 text-[10px] font-semibold rounded-full min-w-[16px] text-center',
                                            isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-slate-100 text-slate-500'
                                        )}
                                    >
                                        {count}
                                    </span>
                                ) : null}
                            </Button>
                        )
                    })}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <div className="w-[150px]">
                        <Select
                            options={editabilityOptions}
                            value={editabilityFilter}
                            onChange={handleEditabilityChange}
                            size="sm"
                        />
                    </div>
                    <div className="w-px h-5 bg-slate-200" />
                    {isDirty ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-primary-600 font-medium mr-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
                            {t('config.formula.unsaved', 'Unsaved')}
                        </span>
                    ) : null}
                    {primaryActions.map((action) => {
                        const Icon = action.icon
                        return action.isPrimary ? (
                            <Button
                                key={action.key}
                                variant="toolbar-primary"
                                size="sm"
                                icon={<Icon />}
                                onClick={action.onClick}
                                disabled={action.disabled}
                                className="text-xs!"
                            >
                                {action.label}
                            </Button>
                        ) : (
                            <Tooltip key={action.key} content={action.label}>
                                <IconButton
                                    variant="toolbar-outline"
                                    size="sm"
                                    icon={<Icon size={16} />}
                                    onClick={action.onClick}
                                    disabled={action.disabled}
                                    aria-label={action.label}
                                    className="rounded-lg!"
                                />
                            </Tooltip>
                        )
                    })}
                    <div className="w-px h-5 bg-slate-200" />
                    <OverflowActionsMenu actions={overflowActions} />
                </div>
            </div>
        )
    }
)

FormulaTabBar.displayName = 'FormulaTabBar'
