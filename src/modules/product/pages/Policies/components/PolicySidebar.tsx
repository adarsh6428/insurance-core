/**
 * PolicySidebar - Compact right sidebar for policy detail page
 * Shows summary metrics and classification info
 */
import React from 'react'
import { BookOpen, Layers, Calendar, Clock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { formatCurrency } from '@/constants/currency'
import {
    type PolicyDetail,
    getBasePlan,
    getCoverageCount,
} from '@/types/policy.types'
import type { TFunction } from '@/context/LanguageContext'

type FormatDateFn = (
    date: string | null | undefined,
    options?: { shortYear?: boolean }
) => string

// Payment mode mapping
const PAYMENT_MODES: Record<number, string> = {
    1: 'Annual',
    2: 'Semi-Annual',
    4: 'Quarterly',
    12: 'Monthly',
    0: 'Single',
}

interface PolicySidebarProps {
    policy: PolicyDetail
    lobName: string
    subLobName: string
    productName: string
    t: TFunction
    formatDatePref: FormatDateFn
}

export const PolicySidebar: React.FC<PolicySidebarProps> = ({
    policy,
    lobName,
    subLobName,
    productName,
    t,
    formatDatePref,
}) => {
    const basePlan = getBasePlan(policy.modaldetail)

    return (
        <div className="space-y-4">
            {/* Quick Summary Card */}
            <Card padding="sm">
                <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-linear-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-sm shadow-primary-500/20">
                        <BookOpen className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {t('policies.summary', 'Summary')}
                    </h3>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                    <SummaryRow
                        label={t('policies.sumInsured', 'Sum Insured')}
                        value={formatCurrency(
                            basePlan?.currentsa ?? policy.suminsured
                        )}
                    />
                    <SummaryRow
                        label={t('policies.totalPremium', 'Total Premium')}
                        value={formatCurrency(
                            basePlan?.totalprem ?? policy.totalpremium
                        )}
                        highlight
                    />
                    {basePlan?.pt != null && (
                        <SummaryRow
                            label={t('policies.policyTerm', 'Policy Term')}
                            value={`${basePlan.pt} ${t('common.years', 'years')}`}
                        />
                    )}
                    {basePlan?.ppt != null && (
                        <SummaryRow
                            label={t(
                                'policies.premiumPayingTerm',
                                'Premium Paying Term'
                            )}
                            value={`${basePlan.ppt} ${t('common.years', 'years')}`}
                        />
                    )}
                    {basePlan?.mode != null && (
                        <SummaryRow
                            label={t('policies.paymentMode', 'Payment Mode')}
                            value={
                                PAYMENT_MODES[basePlan.mode] ||
                                String(basePlan.mode)
                            }
                        />
                    )}
                    <SummaryRow
                        label={t('policies.coverages', 'Coverages')}
                        value={String(getCoverageCount(policy))}
                    />
                </div>
            </Card>

            {/* Key Dates Card */}
            <Card padding="sm">
                <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-slate-700 flex items-center justify-center">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {t('policies.keyDates', 'Key Dates')}
                    </h3>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                    <DateRow
                        label={t('policies.issuanceDate', 'Issuance')}
                        value={formatDatePref(policy.issuancedate, {
                            shortYear: true,
                        })}
                    />
                    {policy.riskcommencementdate && (
                        <DateRow
                            label={t(
                                'policies.riskCommencement',
                                'Risk Commencement'
                            )}
                            value={formatDatePref(policy.riskcommencementdate, {
                                shortYear: true,
                            })}
                        />
                    )}
                    <DateRow
                        label={t('policies.maturityDate', 'Maturity')}
                        value={formatDatePref(policy.maturitydate, {
                            shortYear: true,
                        })}
                    />
                    {policy.paidtodate && (
                        <DateRow
                            label={t('policies.paidToDate', 'Paid To')}
                            value={formatDatePref(policy.paidtodate, {
                                shortYear: true,
                            })}
                        />
                    )}
                </div>
            </Card>

            {/* Classification Card */}
            <Card
                padding="sm"
                className="bg-linear-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-800"
            >
                <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-slate-700 flex items-center justify-center">
                        <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {t('policies.classification', 'Classification')}
                    </h3>
                </div>
                <div className="space-y-2">
                    <ClassificationRow
                        label={t('policies.lob', 'LOB')}
                        value={lobName || policy.lob}
                    />
                    <ClassificationRow
                        label={t('policies.subLob', 'Sub-LOB')}
                        value={subLobName || policy.sublob}
                    />
                    <ClassificationRow
                        label={t('policies.product', 'Product')}
                        value={productName || policy.productname}
                    />
                    {policy.generatedfrom && (
                        <ClassificationRow
                            label={t('policies.source', 'Source')}
                            value={policy.generatedfrom}
                        />
                    )}
                </div>
            </Card>
        </div>
    )
}

// ============ HELPERS ============

const SummaryRow: React.FC<{
    label: string
    value: string
    highlight?: boolean
}> = ({ label, value, highlight }) => (
    <div className="flex justify-between items-center py-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span
            className={`text-xs font-semibold tabular-nums ${
                highlight
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-800 dark:text-slate-200'
            }`}
        >
            {value}
        </span>
    </div>
)

const DateRow: React.FC<{
    label: string
    value: string
}> = ({ label, value }) => (
    <div className="flex justify-between items-center py-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
            {value || '-'}
        </span>
    </div>
)

const ClassificationRow: React.FC<{
    label: string
    value: string | undefined
}> = ({ label, value }) => (
    <div className="flex justify-between items-center">
        <span className="text-xs text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {value || '-'}
        </span>
    </div>
)
