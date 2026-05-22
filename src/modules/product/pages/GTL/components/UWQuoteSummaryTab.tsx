import React, { useMemo } from 'react'

import { formatCurrency } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import {
    GTL_OCCUPATION_CLASS_LABELS,
    GTL_SA_TYPES,
    GTL_RIDER_LABELS,
} from '../constants/gtl'
import type { IGTLUWQuoteData } from '../types/gtlUW.types'

// =============================================================================
// Types
// =============================================================================

interface IUWQuoteSummaryTabProps {
    quoteData: IGTLUWQuoteData
}

// =============================================================================
// Helpers
// =============================================================================

const InfoItem: React.FC<{ label: string; value: string | number }> = ({
    label,
    value,
}) => (
    <div className="flex flex-col gap-0.5">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
        </span>
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {value ?? '\u2014'}
        </span>
    </div>
)

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 pb-2 border-b border-slate-200 dark:border-slate-700">
        {title}
    </h3>
)

// =============================================================================
// Component
// =============================================================================

export const UWQuoteSummaryTab: React.FC<IUWQuoteSummaryTabProps> = ({
    quoteData,
}) => {
    const { t } = useTranslation()

    const demSummary = useMemo(() => {
        const byAge: Record<
            string,
            { total: number; occupationMix: Record<string, number> }
        > = {}
        let grandTotal = 0
        for (const row of quoteData.demography) {
            const key = `${row.fromAge}-${row.toAge}`
            if (!byAge[key]) byAge[key] = { total: 0, occupationMix: {} }
            byAge[key].total += row.count
            if (row.occupationClass) {
                byAge[key].occupationMix[row.occupationClass] =
                    (byAge[key].occupationMix[row.occupationClass] || 0) +
                    row.count
            }
            grandTotal += row.count
        }
        return { byAge, grandTotal }
    }, [quoteData.demography])

    return (
        <div className="space-y-6">
            {/* Policy Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle
                    title={t('gtl.uw.policyDetails', 'Policy Details')}
                />
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <InfoItem
                        label="Proposer Name"
                        value={quoteData.proposerName}
                    />
                    <InfoItem
                        label="Contact Person"
                        value={quoteData.contactPersonName}
                    />
                    <InfoItem label="Email" value={quoteData.proposerEmail} />
                    <InfoItem
                        label="Policy Start Date"
                        value={quoteData.policyStartDate}
                    />
                    <InfoItem
                        label="Policy End Date"
                        value={quoteData.policyEndDate}
                    />
                    <InfoItem
                        label="Effective Date"
                        value={quoteData.effectiveDate}
                    />
                    <InfoItem
                        label="Business Type"
                        value={quoteData.businessType}
                    />
                    <InfoItem
                        label="Funding Type"
                        value={quoteData.fundingType}
                    />
                    <InfoItem
                        label="Scheme Type"
                        value={quoteData.schemeType}
                    />
                    <InfoItem
                        label="SA Type"
                        value={
                            GTL_SA_TYPES[
                                quoteData.saType as keyof typeof GTL_SA_TYPES
                            ] ?? quoteData.saType
                        }
                    />
                    <InfoItem
                        label="Total SA"
                        value={formatCurrency(quoteData.totalSA)}
                    />
                    <InfoItem
                        label="FCL"
                        value={formatCurrency(quoteData.freeCoverLimit)}
                    />
                </div>
            </div>

            {/* Group Profile */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle
                    title={t('gtl.uw.groupProfile', 'Group Profile')}
                />
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <InfoItem
                        label="Total Lives"
                        value={quoteData.totalLives}
                    />
                    <InfoItem
                        label="Avg Salary"
                        value={formatCurrency(quoteData.avgSalary)}
                    />
                    <InfoItem
                        label="Avg Age"
                        value={`${quoteData.avgAge.toFixed(1)} yrs`}
                    />
                    <InfoItem
                        label="Industry Type"
                        value={quoteData.industryType}
                    />
                    <InfoItem
                        label="Industry Category"
                        value={quoteData.industryCategory}
                    />
                </div>
            </div>

            {/* Demography Summary */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle
                    title={t('gtl.uw.demographySummary', 'Demography Summary')}
                />
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                <th className="pb-2 pr-4">Age Band</th>
                                <th className="pb-2 text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(demSummary.byAge).map(
                                ([key, row]) => (
                                    <tr
                                        key={key}
                                        className="border-b border-slate-100 dark:border-slate-700/50"
                                    >
                                        <td className="py-2 pr-4 text-slate-700 dark:text-slate-300">
                                            {key} yrs
                                        </td>
                                        <td className="py-2 text-right font-semibold text-slate-800 dark:text-slate-200">
                                            {row.total}
                                        </td>
                                    </tr>
                                )
                            )}
                            <tr className="font-bold text-slate-800 dark:text-slate-100">
                                <td className="pt-2 pr-4">Total</td>
                                <td className="pt-2 text-right">
                                    {demSummary.grandTotal}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Coverage Flags */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle
                    title={t('gtl.uw.coverageRiders', 'Coverage & Riders')}
                />
                <div className="flex flex-wrap gap-2">
                    {quoteData.coverageFlags.map((flag) => (
                        <span
                            key={flag.code}
                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${
                                flag.isEnabled
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500'
                            }`}
                        >
                            {flag.isEnabled ? '\u2713' : '\u2717'}{' '}
                            {GTL_RIDER_LABELS[flag.code] ?? flag.label}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    )
}
