import React from 'react'
import clsx from 'clsx'
import {
    Settings,
    Users,
    Shield,
    DollarSign,
    TableProperties,
    AlertTriangle,
    Clock,
    FileCheck,
    ShieldCheck,
} from 'lucide-react'

import { useTranslation } from '@/context/LanguageContext'
import { CountBadge } from '@/components/ui/Badge'
import type { PlanSubTab } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWPlanSubTabsProps {
    activeSubTab: PlanSubTab
    onSubTabChange: (tab: PlanSubTab) => void
    stpCount: number
    memberValidationFailCount?: number
    showMemberValidation?: boolean
}

// =============================================================================
// Constants
// =============================================================================

const BASE_SUB_TAB_ORDER: PlanSubTab[] = [
    'policyConfig',
    'demography',
    'covers',
    'pricing',
    'rates',
    'stpRules',
    'timeline',
    'tnc',
]

const SUB_TAB_ICONS: Record<PlanSubTab, React.FC<{ className?: string }>> = {
    policyConfig: Settings,
    demography: Users,
    covers: Shield,
    pricing: DollarSign,
    rates: TableProperties,
    stpRules: AlertTriangle,
    memberValidation: ShieldCheck,
    timeline: Clock,
    tnc: FileCheck,
}

const SUB_TAB_LABELS: Record<PlanSubTab, string> = {
    policyConfig: 'Policy Config',
    demography: 'Demography',
    covers: 'Covers & Limits',
    pricing: 'Pricing',
    rates: 'Endorsement Rates',
    stpRules: 'STP Rules',
    memberValidation: 'Member Validation',
    timeline: 'Timeline',
    tnc: 'T&C',
}

// =============================================================================
// Component
// =============================================================================

export const UWPlanSubTabs: React.FC<UWPlanSubTabsProps> = ({
    activeSubTab,
    onSubTabChange,
    stpCount,
    memberValidationFailCount = 0,
    showMemberValidation = false,
}) => {
    const { t } = useTranslation()

    // Only show member validation tab when plan has member validation data
    const tabOrder = showMemberValidation
        ? [
              ...BASE_SUB_TAB_ORDER.slice(0, 6),
              'memberValidation' as PlanSubTab,
              ...BASE_SUB_TAB_ORDER.slice(6),
          ]
        : BASE_SUB_TAB_ORDER

    return (
        <div className="flex items-center gap-1 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl px-2 py-1 overflow-x-auto border border-slate-200/60 dark:border-slate-700/60">
            {tabOrder.map((tabId) => {
                const Icon = SUB_TAB_ICONS[tabId]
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
                        {t(`ghi.uw.subTabs.${tabId}`, SUB_TAB_LABELS[tabId])}
                        {tabId === 'stpRules' && stpCount > 0 && (
                            <CountBadge
                                count={stpCount}
                                variant="warning"
                                size="xs"
                            />
                        )}
                        {tabId === 'memberValidation' &&
                            memberValidationFailCount > 0 && (
                                <CountBadge
                                    count={memberValidationFailCount}
                                    variant="danger"
                                    size="xs"
                                />
                            )}
                    </button>
                )
            })}
        </div>
    )
}
