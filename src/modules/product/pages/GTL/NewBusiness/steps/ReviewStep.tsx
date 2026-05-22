/**
 * GTL Review Step
 * Pre-submission review with multi-plan premium comparison, validation checklist,
 * and prominent submit CTA.
 */
import {
    CheckCircle2,
    AlertCircle,
    IndianRupee,
    Shield,
    Users,
    Send,
} from 'lucide-react'
import React, { useMemo } from 'react'

import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/i18n'

import { GTL_RIDER_LABELS } from '../../constants/gtl'
import { useGTLStore } from '../../store/gtlStore'

interface IReviewStepProps {
    onSubmit?: () => void
}

export const ReviewStep: React.FC<IReviewStepProps> = ({ onSubmit }) => {
    const { t } = useTranslation()
    const { planVariants } = useGTLStore()

    const totalFinalPremium = planVariants.reduce(
        (sum, plan) => sum + (plan.premiumData?.finalPremium ?? 0),
        0
    )

    // Validation checks
    const checks = useMemo(() => {
        const hasPlans = planVariants.length > 0
        const allCalculated =
            hasPlans && planVariants.every((p) => p.premiumData)
        const someCalculated =
            hasPlans && planVariants.some((p) => p.premiumData)
        const hasDemography =
            hasPlans &&
            planVariants.some((p) => (p.planDemography?.length ?? 0) > 0)

        return [
            {
                label: t(
                    'gtl.wizard.review.checkPlans',
                    'At least 1 plan created'
                ),
                passed: hasPlans,
            },
            {
                label: t(
                    'gtl.wizard.review.checkDemography',
                    'Demography data populated'
                ),
                passed: hasDemography,
            },
            {
                label: t(
                    'gtl.wizard.review.checkCalculated',
                    'All plans calculated'
                ),
                passed: allCalculated,
                warning: someCalculated && !allCalculated,
            },
        ]
    }, [planVariants, t])

    const allChecksPassed = checks.every((c) => c.passed)
    const canSubmit =
        planVariants.length > 0 && planVariants.some((p) => p.premiumData)

    const formatCurrency = (amount: number) =>
        amount.toLocaleString('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        })

    return (
        <div className="p-6 space-y-6 max-w-4xl mx-auto">
            <h2 className="text-lg font-semibold">
                {t('gtl.wizard.review.title', 'Review & Submit')}
            </h2>

            {/* Validation Checklist */}
            <div className="rounded-lg border bg-card p-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    {t(
                        'gtl.wizard.review.validationChecklist',
                        'Pre-Submission Checklist'
                    )}
                </h3>
                <div className="space-y-2">
                    {checks.map((check) => (
                        <div
                            key={check.label}
                            className="flex items-center gap-2.5"
                        >
                            {check.passed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                            ) : check.warning ? (
                                <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                            )}
                            <span
                                className={`text-sm ${check.passed ? 'text-foreground' : 'text-muted-foreground'}`}
                            >
                                {check.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Plans summary */}
            <div className="space-y-4">
                {planVariants.map((plan) => (
                    <div
                        key={plan.quotationid}
                        className="rounded-lg border bg-card overflow-hidden"
                    >
                        <div className="flex items-center justify-between px-6 py-3 bg-muted/30 border-b">
                            <div className="flex items-center gap-3">
                                <h3 className="font-medium text-sm">
                                    {plan.planName}
                                </h3>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted font-medium">
                                    {plan.status}
                                </span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    {plan.premiumData?.totalLives ??
                                        plan.planDemography?.reduce(
                                            (s, r) => s + r.countOfMembers,
                                            0
                                        ) ??
                                        0}{' '}
                                    lives
                                </span>
                                <span className="flex items-center gap-1">
                                    <Shield className="w-3 h-3" />
                                    {
                                        Object.values(
                                            plan.riderConfigs || {}
                                        ).filter((r) => r.enabled).length
                                    }{' '}
                                    riders
                                </span>
                            </div>
                        </div>

                        {plan.premiumData ? (
                            <div className="p-6">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                    <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">
                                            Base Premium
                                        </p>
                                        <p className="font-semibold text-sm">
                                            {formatCurrency(
                                                plan.premiumData.basePremium
                                            )}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">
                                            Rider Premium
                                        </p>
                                        <p className="font-semibold text-sm">
                                            {formatCurrency(
                                                plan.premiumData
                                                    .totalRiderPremium
                                            )}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">
                                            GST (18%)
                                        </p>
                                        <p className="font-semibold text-sm">
                                            {formatCurrency(
                                                plan.premiumData.gstAmount
                                            )}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs text-muted-foreground">
                                            Final Premium
                                        </p>
                                        <p className="text-base font-bold text-primary">
                                            {formatCurrency(
                                                plan.premiumData.finalPremium
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Rider breakdown */}
                                {plan.premiumData.riderPremiums &&
                                    plan.premiumData.riderPremiums.length >
                                        0 && (
                                        <div className="pt-3 border-t">
                                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                                Rider Breakdown
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {plan.premiumData.riderPremiums
                                                    .filter(
                                                        (rp) => rp.premium > 0
                                                    )
                                                    .map((rp) => (
                                                        <span
                                                            key={rp.riderCode}
                                                            className="text-xs px-2 py-1 rounded bg-muted"
                                                        >
                                                            {GTL_RIDER_LABELS[
                                                                rp.riderCode
                                                            ] || rp.riderName}
                                                            :{' '}
                                                            {formatCurrency(
                                                                rp.premium
                                                            )}
                                                        </span>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        ) : (
                            <div className="px-6 py-4">
                                <p className="text-sm text-muted-foreground flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 text-amber-500" />
                                    {t(
                                        'gtl.wizard.review.notCalculated',
                                        'Premium not yet calculated — go back to calculate'
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                ))}

                {planVariants.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                        <p>
                            {t(
                                'gtl.wizard.review.noPlans',
                                'No plans to review. Please go back and create plans.'
                            )}
                        </p>
                    </div>
                )}
            </div>

            {/* Total premium summary */}
            {totalFinalPremium > 0 && (
                <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <IndianRupee className="w-5 h-5 text-primary" />
                        <span className="text-sm font-medium text-muted-foreground">
                            {t(
                                'gtl.wizard.review.totalPremium',
                                'Total Premium (all plans)'
                            )}
                        </span>
                    </div>
                    <span className="text-2xl font-bold text-primary">
                        {formatCurrency(totalFinalPremium)}
                    </span>
                </div>
            )}

            {/* Submit CTA */}
            <div className="flex items-center justify-between pt-2">
                <div>
                    {!allChecksPassed && canSubmit && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {t(
                                'gtl.wizard.review.partialWarning',
                                'Some checks incomplete — you can still submit'
                            )}
                        </p>
                    )}
                </div>
                <Button
                    onClick={onSubmit}
                    disabled={!canSubmit}
                    className="px-8! py-3! text-sm! font-semibold!"
                >
                    <Send className="w-4 h-4" />
                    {t('gtl.wizard.review.submit', 'Submit for Evaluation')}
                </Button>
            </div>
        </div>
    )
}
