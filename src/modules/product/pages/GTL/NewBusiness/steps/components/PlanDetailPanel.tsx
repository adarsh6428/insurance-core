/**
 * PlanDetailPanel - Expanded plan detail/edit view for GTL Plans Manager
 *
 * Shows plan name (editable), SA type selector, tab navigation
 * (Demography, Coverage, Members, Calculate), and back button to grid view.
 */
import clsx from 'clsx'
import { ArrowLeft, Shield, UserPlus, FileBarChart } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'
import { formatAmount } from '@/utils/formatters'

import { GTL_SA_TYPES } from '../../../constants/gtl'
import type {
    IGTLPlanVariant,
    IGTLDemographyRow,
    IGTLRiderConfig,
} from '../../../types/gtl.types'

type DetailTab = 'coverage' | 'members' | 'claims'

interface IPlanDetailPanelProps {
    plan: IGTLPlanVariant
    onBack: () => void
    onPlanNameChange?: (name: string) => void
    onSATypeChange?: (saType: string) => void
    onDemographyChange?: (rows: IGTLDemographyRow[]) => void
    onRiderToggle?: (code: string, enabled: boolean) => void
    onRiderConfigChange?: (
        code: string,
        updates: Partial<IGTLRiderConfig>
    ) => void
    onCalculate?: () => void
    readOnly?: boolean
    renderTabContent?: (tab: DetailTab) => React.ReactNode
    /** Controlled active tab (from wizard flow). Falls back to local state if not provided. */
    activeTab?: DetailTab
    /** Callback when tab changes (controlled mode). */
    onTabChange?: (tab: DetailTab) => void
}

const TABS: Array<{
    key: DetailTab
    label: string
    icon: React.FC<{ className?: string }>
}> = [
    { key: 'coverage', label: 'Coverage & Riders', icon: Shield },
    { key: 'members', label: 'Members', icon: UserPlus },
    { key: 'claims', label: 'Claims', icon: FileBarChart },
]

const SA_TYPE_LABELS: Record<string, string> = {
    [GTL_SA_TYPES.FLAT]: 'Flat SA',
    [GTL_SA_TYPES.MULTIPLE_OF_SALARY]: 'Salary Multiple',
    [GTL_SA_TYPES.DESIGNATION]: 'Designation SA',
    [GTL_SA_TYPES.CUSTOM_UPLOAD]: 'Custom Upload',
}

export const PlanDetailPanel: React.FC<IPlanDetailPanelProps> = ({
    plan,
    onBack,
    onPlanNameChange,
    onSATypeChange,
    readOnly,
    renderTabContent,
    activeTab: controlledTab,
    onTabChange,
}) => {
    const { t } = useTranslation()
    const [localTab, setLocalTab] = useState<DetailTab>('coverage')
    const activeTab = controlledTab ?? localTab
    const handleTabChange = onTabChange ?? setLocalTab
    const [isEditingName, setIsEditingName] = useState(false)
    const [nameValue, setNameValue] = useState(plan.planName)

    const handleNameSubmit = useCallback(() => {
        setIsEditingName(false)
        if (nameValue.trim() && nameValue !== plan.planName) {
            onPlanNameChange?.(nameValue.trim())
        } else {
            setNameValue(plan.planName)
        }
    }, [nameValue, plan.planName, onPlanNameChange])

    const totalLives = useMemo(() => {
        return (
            plan.planDemography?.reduce(
                (sum, r) => sum + r.countOfMembers,
                0
            ) ?? 0
        )
    }, [plan.planDemography])

    const totalSA = useMemo(() => {
        return (
            plan.planDemography?.reduce(
                (sum, r) => sum + r.sumAssured * r.countOfMembers,
                0
            ) ?? 0
        )
    }, [plan.planDemography])

    return (
        <div className="space-y-4">
            {/* Header bar */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onBack}
                        className="text-xs! text-gray-600! dark:text-gray-400!"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {t('gtl.wizard.plans.backToGrid', 'Back to Plans')}
                    </Button>
                    <div className="h-5 w-px bg-gray-200 dark:bg-slate-700" />
                    {/* Plan name (editable) */}
                    {isEditingName && !readOnly ? (
                        <input
                            type="text"
                            value={nameValue}
                            onChange={(e) => setNameValue(e.target.value)}
                            onBlur={handleNameSubmit}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleNameSubmit()
                                if (e.key === 'Escape') {
                                    setNameValue(plan.planName)
                                    setIsEditingName(false)
                                }
                            }}
                            autoFocus
                            className="text-base font-semibold bg-transparent border-b-2 border-primary-500 outline-none text-gray-900 dark:text-gray-100"
                        />
                    ) : (
                        <button
                            type="button"
                            onClick={() => !readOnly && setIsEditingName(true)}
                            className={clsx(
                                'text-base font-semibold text-gray-900 dark:text-gray-100',
                                !readOnly &&
                                    'hover:text-primary-600 dark:hover:text-primary-400 cursor-pointer'
                            )}
                            title={
                                readOnly
                                    ? undefined
                                    : t(
                                          'gtl.wizard.plans.clickToRename',
                                          'Click to rename'
                                      )
                            }
                        >
                            {plan.planName}
                        </button>
                    )}
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                        {plan.quotationid}
                    </span>
                </div>

                {/* Quick stats */}
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                        {t('gtl.wizard.plans.saTypeLabel', 'SA')}:{' '}
                        {SA_TYPE_LABELS[plan.saType || GTL_SA_TYPES.FLAT] ||
                            'Flat'}
                        {onSATypeChange && !readOnly && (
                            <select
                                value={plan.saType || GTL_SA_TYPES.FLAT}
                                onChange={(e) => onSATypeChange(e.target.value)}
                                className="ml-1 text-[10px] border-none bg-transparent text-primary-600 dark:text-primary-400 cursor-pointer outline-none"
                            >
                                {Object.entries(SA_TYPE_LABELS).map(
                                    ([val, label]) => (
                                        <option key={val} value={val}>
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
                        )}
                    </span>
                    <span>
                        {totalLives} {t('gtl.wizard.plans.lives', 'lives')}
                    </span>
                    {totalSA > 0 && <span>SA: {formatAmount(totalSA)}</span>}
                    {plan.premiumData && (
                        <span className="font-medium text-green-600 dark:text-green-400">
                            {formatAmount(plan.premiumData.finalPremium)}
                        </span>
                    )}
                </div>
            </div>

            {/* Tab navigation */}
            <div className="flex gap-1 border-b border-gray-200 dark:border-slate-700">
                {TABS.map((tab) => {
                    const Icon = tab.icon
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => handleTabChange(tab.key)}
                            className={clsx(
                                'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px',
                                activeTab === tab.key
                                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-slate-600'
                            )}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {t(`gtl.wizard.plans.${tab.key}`, tab.label)}
                        </button>
                    )
                })}
            </div>

            {/* Tab content */}
            <div className="min-h-[400px]">
                {renderTabContent ? (
                    renderTabContent(activeTab)
                ) : (
                    <div className="flex items-center justify-center py-16 text-gray-400 dark:text-gray-500">
                        <p className="text-sm">
                            {t(
                                'gtl.wizard.plans.tabPlaceholder',
                                'Tab content will be rendered here'
                            )}
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
