import React from 'react'
import clsx from 'clsx'
import { Info, FileText, BarChart3, ShieldCheck } from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import type { GroupSubTab } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWGroupSubTabsProps {
    activeSubTab: GroupSubTab
    onSubTabChange: (tab: GroupSubTab) => void
}

// =============================================================================
// Constants
// =============================================================================

const GROUP_SUB_TAB_ORDER: GroupSubTab[] = [
    'groupInfo',
    'previousPolicy',
    'claims',
    'dataQuality',
]

const GROUP_SUB_TAB_ICONS: Record<
    GroupSubTab,
    React.FC<{ className?: string }>
> = {
    groupInfo: Info,
    previousPolicy: FileText,
    claims: BarChart3,
    dataQuality: ShieldCheck,
}

const GROUP_SUB_TAB_LABELS: Record<GroupSubTab, string> = {
    groupInfo: 'Group Info',
    previousPolicy: 'Previous Policy',
    claims: 'Claims',
    dataQuality: 'Data Quality',
}

// =============================================================================
// Component
// =============================================================================

export const UWGroupSubTabs: React.FC<UWGroupSubTabsProps> = ({
    activeSubTab,
    onSubTabChange,
}) => {
    const { t } = useTranslation()

    return (
        <div className="flex items-center gap-1 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl px-2 py-1 overflow-x-auto border border-slate-200/60 dark:border-slate-700/60">
            {GROUP_SUB_TAB_ORDER.map((tabId) => {
                const Icon = GROUP_SUB_TAB_ICONS[tabId]
                const isActive = activeSubTab === tabId
                return (
                    <button
                        key={tabId}
                        type="button"
                        onClick={() => onSubTabChange(tabId)}
                        className={clsx(
                            'flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap',
                            isActive
                                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50'
                        )}
                    >
                        <div
                            className={clsx(
                                'w-6 h-6 rounded-md flex items-center justify-center transition-all',
                                isActive
                                    ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-sm'
                                    : 'bg-slate-200/60 dark:bg-slate-600/60 text-slate-500 dark:text-slate-400'
                            )}
                        >
                            <Icon className="w-3 h-3" />
                        </div>
                        {t(
                            `ghi.uw.groupSubTabs.${tabId}`,
                            GROUP_SUB_TAB_LABELS[tabId]
                        )}
                    </button>
                )
            })}
        </div>
    )
}
