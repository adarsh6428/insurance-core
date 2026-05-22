/**
 * GTL Results Step
 * Post-submission STP evaluation results with premium summary and next actions.
 */
import {
    CheckCircle2,
    AlertTriangle,
    XCircle,
    ArrowRight,
    FileText,
    LayoutGrid,
    Plus,
    Shield,
    IndianRupee,
    TrendingUp,
} from 'lucide-react'
import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/i18n'

import type { ISTPRuleResult } from '../../services/demoData/uwDemoData'
import { useGTLStore } from '../../store/gtlStore'

// =============================================================================
// Types
// =============================================================================

interface IResultsStepProps {
    stpResults: ISTPRuleResult[]
    submittedRefNo: string
}

// =============================================================================
// Sub-components
// =============================================================================

const StatusIcon: React.FC<{ status: 'PASS' | 'FAIL' | 'WARNING' }> = ({
    status,
}) => {
    switch (status) {
        case 'PASS':
            return <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
        case 'WARNING':
            return <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
        case 'FAIL':
            return <XCircle className="w-4.5 h-4.5 text-red-500" />
    }
}

const statusBadgeClass: Record<string, string> = {
    PASS: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
    WARNING:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
    FAIL: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
}

// =============================================================================
// Component
// =============================================================================

export const ResultsStep: React.FC<IResultsStepProps> = ({
    stpResults,
    submittedRefNo,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { planVariants } = useGTLStore()

    // Compute overall STP result
    const overallResult = useMemo(() => {
        if (stpResults.length === 0) return 'PASS' as const
        if (stpResults.some((r) => r.status === 'FAIL')) return 'FAIL' as const
        if (stpResults.some((r) => r.status === 'WARNING'))
            return 'WARNING' as const
        return 'PASS' as const
    }, [stpResults])

    const passCount = stpResults.filter((r) => r.status === 'PASS').length
    const warnCount = stpResults.filter((r) => r.status === 'WARNING').length
    const failCount = stpResults.filter((r) => r.status === 'FAIL').length

    // Premium totals
    const premiumSummary = useMemo(() => {
        let totalBase = 0
        let totalRider = 0
        let totalGST = 0
        let totalFinal = 0
        let totalLives = 0
        let totalSA = 0

        for (const plan of planVariants) {
            if (plan.premiumData) {
                totalBase += plan.premiumData.basePremium
                totalRider += plan.premiumData.totalRiderPremium
                totalGST += plan.premiumData.gstAmount
                totalFinal += plan.premiumData.finalPremium
                totalLives += plan.premiumData.totalLives
                totalSA += plan.premiumData.totalSA
            }
        }

        return {
            totalBase,
            totalRider,
            totalGST,
            totalFinal,
            totalLives,
            totalSA,
        }
    }, [planVariants])

    const formatCurrency = (amount: number) =>
        amount.toLocaleString('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        })

    const overallLabel =
        overallResult === 'PASS'
            ? t('gtl.wizard.results.stpPass', 'STP Cleared — Auto-Approved')
            : overallResult === 'WARNING'
              ? t('gtl.wizard.results.stpRefer', 'Referred to Underwriter')
              : t(
                    'gtl.wizard.results.stpFail',
                    'STP Failed — Manual Review Required'
                )

    const overallBannerClass =
        overallResult === 'PASS'
            ? 'from-emerald-500 to-emerald-600'
            : overallResult === 'WARNING'
              ? 'from-amber-500 to-amber-600'
              : 'from-red-500 to-red-600'

    return (
        <div className="p-6 space-y-6 max-w-4xl mx-auto">
            {/* Success banner */}
            <div
                className={`rounded-xl bg-gradient-to-r ${overallBannerClass} p-6 text-white`}
            >
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                        {overallResult === 'PASS' ? (
                            <CheckCircle2 className="w-7 h-7" />
                        ) : overallResult === 'WARNING' ? (
                            <AlertTriangle className="w-7 h-7" />
                        ) : (
                            <XCircle className="w-7 h-7" />
                        )}
                    </div>
                    <div className="flex-1">
                        <h2 className="text-xl font-bold mb-1">
                            {t(
                                'gtl.wizard.results.submitted',
                                'Quotation Submitted Successfully'
                            )}
                        </h2>
                        <p className="text-white/90 text-sm mb-3">
                            {overallLabel}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm text-white/80">
                            <span>
                                {t('gtl.wizard.results.refNo', 'Ref')}:{' '}
                                <strong className="text-white">
                                    {submittedRefNo}
                                </strong>
                            </span>
                            <span>
                                {t('gtl.wizard.results.plans', 'Plans')}:{' '}
                                <strong className="text-white">
                                    {planVariants.length}
                                </strong>
                            </span>
                            <span>
                                {t(
                                    'gtl.wizard.results.totalPremium',
                                    'Total Premium'
                                )}
                                :{' '}
                                <strong className="text-white">
                                    {formatCurrency(premiumSummary.totalFinal)}
                                </strong>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* STP Evaluation Card */}
            <div className="rounded-xl border bg-card overflow-hidden">
                <div className="px-6 py-4 border-b bg-muted/30 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Shield className="w-4.5 h-4.5 text-primary" />
                        <h3 className="font-semibold text-sm">
                            {t(
                                'gtl.wizard.results.stpEvaluation',
                                'STP Rule Evaluation'
                            )}
                        </h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> {passCount}{' '}
                            {t('gtl.wizard.results.passed', 'passed')}
                        </span>
                        {warnCount > 0 && (
                            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="w-3.5 h-3.5" />{' '}
                                {warnCount}{' '}
                                {t('gtl.wizard.results.warnings', 'warnings')}
                            </span>
                        )}
                        {failCount > 0 && (
                            <span className="flex items-center gap-1 text-red-600 dark:text-red-400">
                                <XCircle className="w-3.5 h-3.5" /> {failCount}{' '}
                                {t('gtl.wizard.results.failed', 'failed')}
                            </span>
                        )}
                    </div>
                </div>
                <div className="divide-y">
                    {stpResults.map((rule) => (
                        <div
                            key={rule.ruleCode}
                            className="px-6 py-3 flex items-center gap-4 hover:bg-muted/20 transition-colors"
                        >
                            <StatusIcon status={rule.status} />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground">
                                    {rule.ruleName}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                    {rule.message}
                                </p>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusBadgeClass[rule.status]}`}
                                >
                                    {rule.status}
                                </span>
                            </div>
                            <div className="text-right flex-shrink-0 hidden sm:block w-28">
                                <p className="text-[10px] text-muted-foreground">
                                    {rule.threshold}
                                </p>
                                <p className="text-xs font-medium">
                                    {rule.actualValue}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Premium Summary Card */}
            <div className="rounded-xl border bg-card overflow-hidden">
                <div className="px-6 py-4 border-b bg-muted/30 flex items-center gap-2">
                    <IndianRupee className="w-4.5 h-4.5 text-primary" />
                    <h3 className="font-semibold text-sm">
                        {t(
                            'gtl.wizard.results.premiumSummary',
                            'Premium Summary'
                        )}
                    </h3>
                </div>
                <div className="p-6">
                    {/* Per-plan breakdown */}
                    <div className="space-y-3 mb-6">
                        {planVariants.map((plan) => (
                            <div
                                key={plan.quotationid}
                                className="flex items-center justify-between py-2 px-4 rounded-lg bg-muted/30"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-medium">
                                        {plan.planName}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 font-medium">
                                        {plan.status}
                                    </span>
                                </div>
                                <div className="flex items-center gap-6 text-xs text-muted-foreground">
                                    <span>
                                        {plan.premiumData?.totalLives ?? 0}{' '}
                                        lives
                                    </span>
                                    <span>
                                        {formatCurrency(
                                            plan.premiumData?.totalSA ?? 0
                                        )}{' '}
                                        SA
                                    </span>
                                    <span className="text-sm font-semibold text-foreground">
                                        {formatCurrency(
                                            plan.premiumData?.finalPremium ?? 0
                                        )}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Totals grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
                        {[
                            {
                                label: t(
                                    'gtl.wizard.results.basePremium',
                                    'Base Premium'
                                ),
                                value: formatCurrency(premiumSummary.totalBase),
                                icon: IndianRupee,
                            },
                            {
                                label: t(
                                    'gtl.wizard.results.riderPremium',
                                    'Rider Premium'
                                ),
                                value: formatCurrency(
                                    premiumSummary.totalRider
                                ),
                                icon: Shield,
                            },
                            {
                                label: t('gtl.wizard.results.gst', 'GST (18%)'),
                                value: formatCurrency(premiumSummary.totalGST),
                                icon: TrendingUp,
                            },
                            {
                                label: t(
                                    'gtl.wizard.results.totalPremiumLabel',
                                    'Total Premium'
                                ),
                                value: formatCurrency(
                                    premiumSummary.totalFinal
                                ),
                                icon: IndianRupee,
                                highlight: true,
                            },
                        ].map((item) => (
                            <div
                                key={item.label}
                                className={`rounded-lg p-3 ${item.highlight ? 'bg-primary/5 border-2 border-primary/20' : 'bg-muted/30 border border-border'}`}
                            >
                                <div className="flex items-center gap-1.5 mb-1">
                                    <item.icon
                                        className={`w-3.5 h-3.5 ${item.highlight ? 'text-primary' : 'text-muted-foreground'}`}
                                    />
                                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                                        {item.label}
                                    </p>
                                </div>
                                <p
                                    className={`text-sm font-bold ${item.highlight ? 'text-primary text-base' : ''}`}
                                >
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Next Actions */}
            <div className="rounded-xl border bg-card p-6">
                <h3 className="font-semibold text-sm mb-4">
                    {t('gtl.wizard.results.nextActions', 'Next Actions')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            const firstPlanGroupId =
                                planVariants[0]?.quotationid
                            if (firstPlanGroupId) {
                                navigate(
                                    `/product/gtl/quotation/${firstPlanGroupId}`
                                )
                            }
                        }}
                        className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left"
                    >
                        <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                            <FileText className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">
                                {t(
                                    'gtl.wizard.results.viewDetail',
                                    'View Quotation'
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t(
                                    'gtl.wizard.results.viewDetailDesc',
                                    'Review full quotation details'
                                )}
                            </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </button>

                    <button
                        type="button"
                        onClick={() => navigate('/product/gtl/workspace')}
                        className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left"
                    >
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                            <LayoutGrid className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">
                                {t(
                                    'gtl.wizard.results.goToWorkspace',
                                    'Go to Workspace'
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t(
                                    'gtl.wizard.results.goToWorkspaceDesc',
                                    'View all quotations'
                                )}
                            </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            useGTLStore.getState().reset()
                            navigate(`/product/quote/LIFE/GTL/27019?sublob=GTL`)
                        }}
                        className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-all group text-left"
                    >
                        <div className="w-9 h-9 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center flex-shrink-0">
                            <Plus className="w-4.5 h-4.5 text-violet-600 dark:text-violet-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">
                                {t(
                                    'gtl.wizard.results.newQuotation',
                                    'New Quotation'
                                )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t(
                                    'gtl.wizard.results.newQuotationDesc',
                                    'Create another GTL quote'
                                )}
                            </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </button>
                </div>
            </div>
        </div>
    )
}
