/**
 * PolicyDetailsTab — Details tab content showing policy info,
 * premium breakdown, and plan/rider details.
 */
import React from 'react'
import { FileText, Banknote, Layers } from 'lucide-react'
import { InfoItem } from '@/components/ui/InfoItem'
import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'
import { useFormatDate } from '@/utils/formatters'
import { type PolicyDetail, getBasePlan } from '@/types/policy.types'
import { Section } from './PolicySection'

type FormatDateFn = ReturnType<typeof useFormatDate>
type TFn = ReturnType<typeof useTranslation>['t']

// ============ DETAILS CONTENT ============

export const DetailsContent: React.FC<{
    policy: PolicyDetail
    productName?: string
    t: TFn
    formatDatePref: FormatDateFn
}> = ({ policy, productName, t, formatDatePref }) => (
    <div className="space-y-5">
        {/* Policy Information */}
        <Section
            icon={FileText}
            iconColor="text-primary-600 dark:text-primary-400"
            iconBg="bg-primary-50 dark:bg-slate-700"
            title={t('policies.policyInfo', 'Policy Information')}
            subtitle={t('policies.policyInfoDesc', 'Core policy details')}
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5">
                <InfoItem
                    label={t('policies.policyId', 'Policy ID')}
                    value={
                        <span className="font-semibold tracking-tight">
                            {policy.policyid}
                        </span>
                    }
                />
                <InfoItem
                    label={t('policies.product', 'Product')}
                    value={productName || policy.productname}
                />
                <InfoItem
                    label={t('policies.issuanceDate', 'Issuance Date')}
                    value={formatDatePref(policy.issuancedate)}
                />
                <InfoItem
                    label={t('policies.riskCommencement', 'Risk Commencement')}
                    value={formatDatePref(policy.riskcommencementdate)}
                />
                <InfoItem
                    label={t('policies.policyStart', 'Policy Start')}
                    value={formatDatePref(policy.policystartdate)}
                />
                <InfoItem
                    label={t('policies.policyEnd', 'Policy End')}
                    value={formatDatePref(policy.policyenddate)}
                />
                <InfoItem
                    label={t('policies.maturityDate', 'Maturity Date')}
                    value={formatDatePref(policy.maturitydate)}
                />
                <InfoItem
                    label={t('policies.paidToDate', 'Paid To Date')}
                    value={formatDatePref(policy.paidtodate)}
                />
                <InfoItem
                    label={t('policies.agent', 'Agent')}
                    value={policy.agentname}
                />
                {policy.generatedfrom && (
                    <InfoItem
                        label={t('policies.generatedFrom', 'Generated From')}
                        value={policy.generatedfrom}
                    />
                )}
            </div>
        </Section>

        {/* Premium Breakdown */}
        <PremiumBreakdownSection policy={policy} t={t} />
    </div>
)

// ============ PREMIUM BREAKDOWN ============

const PremiumBreakdownSection: React.FC<{
    policy: PolicyDetail
    t: TFn
}> = ({ policy, t }) => {
    const bp = getBasePlan(policy.modaldetail)
    const basePremium = policy.basepremium || bp?.basepremium || 0
    const netPremium = policy.netpremium || basePremium
    const taxes = (policy.gst || 0) + (policy.stampduty || 0)
    const grossPremium =
        policy.grosspremium || policy.totalpremium || bp?.totalprem || 0

    return (
        <Section
            icon={Banknote}
            iconColor="text-amber-600 dark:text-amber-400"
            iconBg="bg-amber-50 dark:bg-slate-700"
            title={t('policies.premiumBreakdown', 'Premium Breakdown')}
            subtitle={t('policies.premiumBreakdownDesc', 'Premium components')}
        >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5">
                <InfoItem
                    label={t('policies.basePremium', 'Base Premium')}
                    value={
                        <span className="tabular-nums">
                            {formatCurrency(basePremium)}
                        </span>
                    }
                />
                <InfoItem
                    label={t('policies.netPremium', 'Net Premium')}
                    value={
                        <span className="tabular-nums">
                            {formatCurrency(netPremium)}
                        </span>
                    }
                />
                <InfoItem
                    label={t('policies.taxes', 'Taxes & Duties')}
                    value={
                        <span className="tabular-nums">
                            {formatCurrency(taxes)}
                        </span>
                    }
                />
                <InfoItem
                    label={t('policies.grossPremium', 'Gross Premium')}
                    value={
                        <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(grossPremium)}
                        </span>
                    }
                />
            </div>
        </Section>
    )
}

// ============ PLAN & RIDER CONTENT (for separate tab) ============

export const PlanRiderContent: React.FC<{
    policy: PolicyDetail
}> = ({ policy }) => {
    const { t } = useTranslation()
    const formatDatePref = useFormatDate()

    if (!policy.modaldetail?.length) {
        return (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">
                {t(
                    'policies.noPlanDetails',
                    'No plan or rider details available'
                )}
            </div>
        )
    }

    return (
        <Section
            icon={Layers}
            iconColor="text-violet-600 dark:text-violet-400"
            iconBg="bg-violet-50 dark:bg-slate-700"
            title={t('policies.planRiderDetails', 'Plan & Rider Details')}
            subtitle={t(
                'policies.planRiderDetailsDesc',
                'Base plan and rider breakdown'
            )}
            count={policy.modaldetail.length}
        >
            <ModalDetailsTable
                items={policy.modaldetail}
                t={t}
                formatDatePref={formatDatePref}
            />
        </Section>
    )
}

// ============ MODAL DETAILS TABLE ============

const PAYMENT_MODE_MAP: Record<number, string> = {
    1: 'Annual',
    2: 'Semi-Annual',
    4: 'Quarterly',
    12: 'Monthly',
    0: 'Single',
}

const ModalDetailsTable: React.FC<{
    items: NonNullable<PolicyDetail['modaldetail']>
    t: TFn
    formatDatePref: FormatDateFn
}> = ({ items, t, formatDatePref }) => (
    <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-xs">
            <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-700/60">
                    <th className="text-left px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('policies.type', 'Type')}
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('policies.sumAssured', 'Sum Assured')}
                    </th>
                    <th className="text-right px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('policies.premium', 'Premium')}
                    </th>
                    <th className="text-center px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        PT / PPT
                    </th>
                    <th className="text-center px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('policies.mode', 'Mode')}
                    </th>
                    <th className="text-center px-3 py-2.5 font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {t('policies.status', 'Status')}
                    </th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {items.map((item, idx) => (
                    <tr
                        key={idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                        <td className="px-3 py-2.5">
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                                {item.prodtype || '-'}
                            </span>
                            {item.riderattachdate && (
                                <span className="block text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                                    {t('policies.attachedOn', 'Attached')}{' '}
                                    {formatDatePref(item.riderattachdate, {
                                        shortYear: true,
                                    })}
                                </span>
                            )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                            {formatCurrency(item.currentsa ?? item.sa ?? 0)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(
                                item.totalprem ?? item.basepremium ?? 0
                            )}
                        </td>
                        <td className="px-3 py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-400">
                            {item.pt != null || item.ppt != null
                                ? `${item.pt ?? '-'} / ${item.ppt ?? '-'}`
                                : '-'}
                        </td>
                        <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-400">
                            {item.mode != null
                                ? PAYMENT_MODE_MAP[item.mode] ||
                                  String(item.mode)
                                : '-'}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                            {item.status ? (
                                <span
                                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide ${
                                        item.iswaived
                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    }`}
                                >
                                    {item.iswaived
                                        ? t('policies.waived', 'Waived')
                                        : item.status}
                                </span>
                            ) : (
                                '-'
                            )}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
)
