/**
 * GTL Plans Manager Step
 * Multi-plan management: demography, coverage/riders, members, calculation
 * This is the most complex step — manages up to 10 plan variants
 */
import React, { useState, useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'

import {
    GTL_PLAN_LIMITS,
    GTL_SA_TYPES,
    GTL_RIDER_LABELS,
} from '../../constants/gtl'
import { useGTLStore } from '../../store/gtlStore'
import type { IGTLPlanVariant } from '../../types/gtl.types'

type ManagerTab = 'demography' | 'coverage' | 'members' | 'calculate'

export const PlansManagerStep: React.FC = () => {
    const { t } = useTranslation()
    const { planVariants, activePlanId, setActivePlanId, isEditingPlan } =
        useGTLStore()

    const [activeTab, setActiveTab] = useState<ManagerTab>('demography')

    const activePlan = useMemo(
        () => planVariants.find((p) => p.quotationid === activePlanId),
        [planVariants, activePlanId]
    )

    const tabs: Array<{ key: ManagerTab; label: string }> = [
        {
            key: 'demography',
            label: t('gtl.wizard.plans.demography', 'Demography'),
        },
        {
            key: 'coverage',
            label: t('gtl.wizard.plans.coverage', 'Coverage & Riders'),
        },
        { key: 'members', label: t('gtl.wizard.plans.members', 'Members') },
        {
            key: 'calculate',
            label: t('gtl.wizard.plans.calculate', 'Calculate'),
        },
    ]

    return (
        <div className="p-6 space-y-6">
            {/* Plan selector bar */}
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                    {t('gtl.wizard.plans.title', 'Plans Manager')}
                </h2>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                        {planVariants.length} / {GTL_PLAN_LIMITS.MAX_PLANS}{' '}
                        {t('gtl.wizard.plans.plans', 'plans')}
                    </span>
                    <Button
                        size="sm"
                        disabled={
                            planVariants.length >= GTL_PLAN_LIMITS.MAX_PLANS
                        }
                        className="text-sm!"
                    >
                        + {t('gtl.wizard.plans.addPlan', 'Add Plan')}
                    </Button>
                </div>
            </div>

            {/* Plan cards grid */}
            {!isEditingPlan && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {planVariants.length === 0 ? (
                        <div className="col-span-full text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                            <p>
                                {t(
                                    'gtl.wizard.plans.noPlan',
                                    'No plans created yet. Click "Add Plan" to start.'
                                )}
                            </p>
                        </div>
                    ) : (
                        planVariants.map((plan) => (
                            <PlanCard
                                key={plan.quotationid}
                                plan={plan}
                                isActive={plan.quotationid === activePlanId}
                                onSelect={() =>
                                    setActivePlanId(plan.quotationid)
                                }
                            />
                        ))
                    )}
                </div>
            )}

            {/* Plan detail view (when editing) */}
            {isEditingPlan && activePlan && (
                <div className="space-y-4">
                    {/* Tab bar */}
                    <div className="flex gap-1 border-b">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                                    activeTab === tab.key
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab content */}
                    <div className="min-h-[400px] rounded-lg border bg-card p-6">
                        {activeTab === 'demography' && (
                            <div className="text-center text-muted-foreground py-12">
                                <p>
                                    {t(
                                        'gtl.wizard.plans.demographyContent',
                                        'Age-band × SA × Occupation Class demography grid'
                                    )}
                                </p>
                            </div>
                        )}
                        {activeTab === 'coverage' && (
                            <div className="space-y-4">
                                <h3 className="text-sm font-medium">
                                    {t(
                                        'gtl.wizard.plans.selectRiders',
                                        'Select Riders & Add-ons'
                                    )}
                                </h3>
                                {Object.entries(GTL_RIDER_LABELS).map(
                                    ([code, label]) => (
                                        <div
                                            key={code}
                                            className="flex items-center justify-between p-3 rounded-lg border"
                                        >
                                            <span className="text-sm">
                                                {label}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-muted-foreground">
                                                    {code}
                                                </span>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                        {activeTab === 'members' && (
                            <div className="text-center text-muted-foreground py-12">
                                <p>
                                    {t(
                                        'gtl.wizard.plans.membersContent',
                                        'Smart member upload wizard (4-step fuzzy matching)'
                                    )}
                                </p>
                            </div>
                        )}
                        {activeTab === 'calculate' && (
                            <div className="text-center text-muted-foreground py-12">
                                <p>
                                    {t(
                                        'gtl.wizard.plans.calculateContent',
                                        'Premium calculation: Frontend calculator + backend EVALUATE_BI fallback'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

/** Plan card component */
const PlanCard: React.FC<{
    plan: IGTLPlanVariant
    isActive: boolean
    onSelect: () => void
}> = ({ plan, isActive, onSelect }) => {
    return (
        <div
            onClick={onSelect}
            className={`cursor-pointer rounded-lg border-2 p-4 transition-all ${
                isActive
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
            }`}
        >
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-sm">{plan.planName}</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                    {plan.status}
                </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div>SA Type: {plan.saType || 'FLAT'}</div>
                <div>Covers: {plan.enabledCoversCount}</div>
                <div>
                    Premium:{' '}
                    {plan.premiumData?.finalPremium?.toLocaleString('en-IN') ||
                        '--'}
                </div>
                <div>Rate: {plan.premiumData?.ratePerMille || '--'} ‰</div>
            </div>
        </div>
    )
}
