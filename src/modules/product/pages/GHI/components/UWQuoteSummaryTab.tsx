import React, { useMemo } from 'react'

import { formatCurrency } from '@/constants/currency'
import type { IUWQuoteData } from '../types/ghiUW.types'

// =============================================================================
// Types
// =============================================================================

interface UWQuoteSummaryTabProps {
    quoteData: IUWQuoteData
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
            {value ?? '—'}
        </span>
    </div>
)

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 pb-2 border-b border-slate-200 dark:border-slate-700">
        {title}
    </h3>
)

// =============================================================================
// Display Mappings
// =============================================================================

const DISPLAY_MAP: Record<string, Record<string, string>> = {
    fundingType: { NONCONTRIB: 'Non-Contributory', CONTRIB: 'Contributory' },
    planType: { BASE: 'Base', TOPUP: 'Top-Up' },
    businessType: { NEWBUSINESS: 'Fresh', RENEWAL: 'Renewal' },
    calcMethod: {
        PORTFOLIO: 'Portfolio',
        RATCHRATE: 'Ratchrate',
        CLAIM: 'Claim',
        PERLIFE: 'Per Life',
    },
    basisOfRating: { SIAGEBAND_PERLIFE: 'SI & Age Band Per Life' },
    siType: { INFF: 'Individual Floater', INDV: 'Individual', FLAT: 'Flat' },
    industryCategory: {
        CAUTION: 'Caution',
        NORMAL: 'Normal',
        PREFERRED: 'Preferred',
    },
    familyDefinition: {
        EMPSPCHLDPARORPARLAW: 'Emp + Spouse + Children + Parents/In-Laws',
        EMPSPCHLD: 'Emp + Spouse + Children',
        EMPSP: 'Emp + Spouse',
    },
}

const displayValue = (field: string, code: string): string =>
    DISPLAY_MAP[field]?.[code] ?? code

// =============================================================================
// Component
// =============================================================================

export const UWQuoteSummaryTab: React.FC<UWQuoteSummaryTabProps> = ({
    quoteData,
}) => {
    const demSummary = useMemo(() => {
        const byAge: Record<
            string,
            { si200k: number; si500k: number; total: number }
        > = {}
        let grandTotal = 0

        for (const row of quoteData.demography) {
            const key = `${row.fromAge}-${row.toAge}`
            if (!byAge[key]) byAge[key] = { si200k: 0, si500k: 0, total: 0 }
            if (row.si === 200000) byAge[key].si200k += row.count
            else byAge[key].si500k += row.count
            byAge[key].total += row.count
            grandTotal += row.count
        }

        return { byAge, grandTotal }
    }, [quoteData.demography])

    return (
        <div className="space-y-6">
            {/* Policy Details */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle title="Policy Details" />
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
                        label="Contact No."
                        value={quoteData.proposerContact}
                    />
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
                        value={displayValue(
                            'businessType',
                            quoteData.businessType
                        )}
                    />
                    <InfoItem
                        label="Funding Type"
                        value={displayValue(
                            'fundingType',
                            quoteData.fundingType
                        )}
                    />
                    <InfoItem
                        label="Plan Type"
                        value={displayValue('planType', quoteData.planType)}
                    />
                    <InfoItem
                        label="Basis of Rating"
                        value={displayValue(
                            'basisOfRating',
                            quoteData.basisOfRating
                        )}
                    />
                    <InfoItem
                        label="Calc Method"
                        value={displayValue('calcMethod', quoteData.calcMethod)}
                    />
                    <InfoItem
                        label="SI Type"
                        value={displayValue('siType', quoteData.siType)}
                    />
                    <InfoItem
                        label="Avg SI"
                        value={formatCurrency(quoteData.avgSI)}
                    />
                    <InfoItem
                        label="SI Slabs"
                        value={quoteData.prSI
                            .map((s) => formatCurrency(s))
                            .join(', ')}
                    />
                </div>
            </div>

            {/* Group Profile */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle title="Group Profile" />
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <InfoItem
                        label="Total Lives"
                        value={quoteData.totalLives}
                    />
                    <InfoItem label="Employees" value={quoteData.noEmployees} />
                    <InfoItem label="Spouses" value={quoteData.noSpouse} />
                    <InfoItem label="Children" value={quoteData.noChildren} />
                    <InfoItem label="Parents" value={quoteData.noParents} />
                    <InfoItem
                        label="Industry Type"
                        value={displayValue(
                            'industryType',
                            quoteData.industryType
                        )}
                    />
                    <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            Industry Category
                        </span>
                        <span
                            className={`inline-flex items-center gap-1 text-sm font-semibold w-fit px-2 py-0.5 rounded ${
                                quoteData.industryCategory === 'CAUTION'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                            }`}
                        >
                            {displayValue(
                                'industryCategory',
                                quoteData.industryCategory
                            )}
                        </span>
                    </div>
                    <InfoItem label="Location" value={quoteData.location} />
                    <InfoItem
                        label="Renewal Count"
                        value={quoteData.renewalCount}
                    />
                    <InfoItem
                        label="Family Definition"
                        value={displayValue(
                            'familyDefinition',
                            quoteData.familyDefinition
                        )}
                    />
                </div>
            </div>

            {/* Demography Summary */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
                <SectionTitle title="Demography Summary" />
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                <th className="pb-2 pr-4">Age Band</th>
                                <th className="pb-2 pr-4 text-right">SI 2L</th>
                                <th className="pb-2 pr-4 text-right">SI 5L</th>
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
                                        <td className="py-2 pr-4 text-right text-slate-600 dark:text-slate-400">
                                            {row.si200k}
                                        </td>
                                        <td className="py-2 pr-4 text-right text-slate-600 dark:text-slate-400">
                                            {row.si500k}
                                        </td>
                                        <td className="py-2 text-right font-semibold text-slate-800 dark:text-slate-200">
                                            {row.total}
                                        </td>
                                    </tr>
                                )
                            )}
                            <tr className="font-bold text-slate-800 dark:text-slate-100">
                                <td className="pt-2 pr-4">Total</td>
                                <td className="pt-2 pr-4 text-right">
                                    {Object.values(demSummary.byAge).reduce(
                                        (s, r) => s + r.si200k,
                                        0
                                    )}
                                </td>
                                <td className="pt-2 pr-4 text-right">
                                    {Object.values(demSummary.byAge).reduce(
                                        (s, r) => s + r.si500k,
                                        0
                                    )}
                                </td>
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
                <SectionTitle title="Coverage Flags" />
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
                            {flag.isEnabled ? '✓' : '✗'} {flag.label}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    )
}
