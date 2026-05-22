/**
 * PolicySummaryStep — Step 1: Review current policy, auto-detected changes, plan selection
 */
import { useState } from 'react'
import {
    Shield,
    Users,
    Calendar,
    IndianRupee,
    Heart,
    ArrowRight,
    CheckCircle2,
    Sparkles,
    AlertTriangle,
    Clock,
} from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { PolicyChangeCard } from '../components/PolicyChangeCard'
import { DEMO_PLAN_OPTIONS } from '../data/renewalDemoData'
import type { IRenewalFormData, IRenewalChange } from '../types'
import type { HealthPlanTier } from '../../types/health.types'

function formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
    }).format(amount)
}

function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function daysUntilExpiry(dateStr: string): number {
    const expiry = new Date(dateStr)
    const today = new Date()
    return Math.ceil(
        (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    )
}

interface PolicySummaryStepProps {
    formData: IRenewalFormData
    renewalChanges: IRenewalChange[]
    onNext: () => void
    onPlanSelect?: (tier: HealthPlanTier) => void
}

export const PolicySummaryStep = ({
    formData,
    renewalChanges,
    onNext,
    onPlanSelect,
}: PolicySummaryStepProps) => {
    const { t } = useTranslation()
    const policy = formData.sourcePolicy
    const [selectedPlan, setSelectedPlan] = useState<HealthPlanTier>(
        policy.planTier
    )
    const daysLeft = daysUntilExpiry(policy.policyEndDate)
    const isExpired = daysLeft < 0
    const isExpiringSoon = daysLeft >= 0 && daysLeft <= 30

    const handlePlanSelect = (tier: HealthPlanTier) => {
        setSelectedPlan(tier)
        onPlanSelect?.(tier)
    }

    return (
        <div className="space-y-6">
            {/* Renewal Alert */}
            {(isExpired || isExpiringSoon) && (
                <div
                    className={`flex items-start gap-3 rounded-xl p-4 border ${
                        isExpired
                            ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/40'
                            : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/40'
                    }`}
                >
                    <AlertTriangle
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                            isExpired ? 'text-red-500' : 'text-amber-500'
                        }`}
                    />
                    <div>
                        <p
                            className={`text-sm font-semibold ${
                                isExpired
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-amber-700 dark:text-amber-400'
                            }`}
                        >
                            {isExpired
                                ? `Policy expired ${Math.abs(daysLeft)} days ago — Renew immediately to avoid coverage gap`
                                : `Policy expiring in ${daysLeft} days — Renew now to ensure continuous coverage`}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isExpired
                                ? 'A break in coverage may result in fresh waiting periods. Grace period of 30 days applies.'
                                : 'Renewing before expiry ensures no break in coverage and continued waiting period benefits.'}
                        </p>
                    </div>
                </div>
            )}

            {/* Policy Snapshot Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                {/* Policy Header */}
                <div className="bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800 px-5 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                                <Shield className="w-5.5 h-5.5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-white">
                                    {policy.planName}
                                </h3>
                                <p className="text-xs text-slate-300">
                                    {policy.policyNumber} ·{' '}
                                    {policy.planType.replace(/_/g, ' ')} ·{' '}
                                    {policy.planTier} · {policy.zone}
                                </p>
                            </div>
                        </div>
                        <div className="text-right hidden sm:block">
                            <p className="text-xs text-slate-400">Insurer</p>
                            <p className="text-sm font-medium text-white">
                                {policy.insurerName || 'Nvest Health Insurance'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* KPI Row */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-px bg-slate-100 dark:bg-slate-700">
                    {[
                        {
                            icon: IndianRupee,
                            label: 'Sum Insured',
                            value: formatINR(policy.sumInsured),
                        },
                        {
                            icon: IndianRupee,
                            label: 'Annual Premium',
                            value: formatINR(policy.totalPremium),
                        },
                        {
                            icon: Users,
                            label: 'Members',
                            value: `${policy.insuredMembers.length} insured`,
                        },
                        {
                            icon: Calendar,
                            label: 'Policy Period',
                            value: `${formatDate(policy.policyStartDate)} to ${formatDate(policy.policyEndDate)}`,
                        },
                        {
                            icon: Heart,
                            label: 'Cum. Bonus',
                            value: `${policy.cumulativeBonusPercentage}% (${formatINR(policy.cumulativeBonus)})`,
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="bg-white dark:bg-slate-800 p-3.5"
                        >
                            <div className="flex items-center gap-1.5 mb-1">
                                <item.icon className="w-3 h-3 text-slate-400" />
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-medium">
                                    {item.label}
                                </span>
                            </div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums leading-tight">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Members Strip */}
                <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium mb-2">
                        Insured Members
                    </p>
                    <div className="flex items-center gap-4 flex-wrap">
                        {policy.insuredMembers.map((member) => (
                            <div
                                key={member.memberId}
                                className="flex items-center gap-2"
                            >
                                <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-xs font-bold text-primary-600 dark:text-primary-400">
                                    {member.name.charAt(0)}
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 leading-tight">
                                        {member.name}
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                        {member.relationship} · {member.age + 1}
                                        y ·{' '}
                                        {member.gender === 'MALE' ? '♂' : '♀'}
                                        {member.preExistingConditions?.length
                                            ? ` · ${member.preExistingConditions.join(', ')}`
                                            : ''}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* What's Changed */}
            <div>
                <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-4.5 h-4.5 text-primary-500" />
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'health.renewal.whatsChanged',
                            "What's changed since last renewal"
                        )}
                    </h3>
                    <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-full font-medium">
                        {renewalChanges.length} changes
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renewalChanges.map((change, i) => (
                        <PolicyChangeCard key={i} change={change} />
                    ))}
                </div>
            </div>

            {/* Plan Selection */}
            <div>
                <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4.5 h-4.5 text-primary-500" />
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {t(
                            'health.renewal.selectPlan',
                            'Select Plan for Renewal'
                        )}
                    </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {DEMO_PLAN_OPTIONS.map((plan) => {
                        const isSelected = selectedPlan === plan.tier
                        return (
                            <button
                                key={plan.tier}
                                type="button"
                                onClick={() => handlePlanSelect(plan.tier)}
                                className={`rounded-xl border p-4 text-left transition-all duration-200 relative ${
                                    isSelected
                                        ? 'border-primary-500 dark:border-primary-400 bg-primary-50/50 dark:bg-primary-900/20 shadow-sm shadow-primary-200/50 dark:shadow-primary-900/30'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                                }`}
                            >
                                {/* Current / Recommended Badge */}
                                <div className="flex items-center gap-1.5 mb-2">
                                    {plan.isCurrent && (
                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400 uppercase tracking-wider">
                                            Current Plan
                                        </span>
                                    )}
                                    {plan.isRecommended && (
                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 uppercase tracking-wider">
                                            Recommended
                                        </span>
                                    )}
                                </div>

                                <h4
                                    className={`text-sm font-bold mb-0.5 ${
                                        isSelected
                                            ? 'text-primary-700 dark:text-primary-300'
                                            : 'text-slate-800 dark:text-slate-200'
                                    }`}
                                >
                                    {plan.name}
                                </h4>
                                <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums mb-2">
                                    {formatINR(plan.sumInsured)}
                                    <span className="text-xs font-normal text-slate-400 ml-1">
                                        sum insured
                                    </span>
                                </p>
                                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mb-3">
                                    {formatINR(plan.premium)}/year
                                </p>

                                {/* Features */}
                                <div className="space-y-1.5">
                                    {plan.features.map((f) => (
                                        <div
                                            key={f}
                                            className="flex items-start gap-1.5"
                                        >
                                            <CheckCircle2 className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                                            <span className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                                                {f}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                {/* Selection Indicator */}
                                {isSelected && (
                                    <div className="absolute top-3 right-3">
                                        <CheckCircle2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                                    </div>
                                )}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Continue */}
            <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-400">
                    Selected:{' '}
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {
                            DEMO_PLAN_OPTIONS.find(
                                (p) => p.tier === selectedPlan
                            )?.name
                        }
                    </span>
                </p>
                <Button
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight />}
                    iconPosition="right"
                    onClick={onNext}
                >
                    {t('health.renewal.reviewMembers', 'Review Members')}
                </Button>
            </div>
        </div>
    )
}
