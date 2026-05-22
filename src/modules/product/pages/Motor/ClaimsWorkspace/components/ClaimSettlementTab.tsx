/**
 * ClaimSettlementTab
 * Settlement breakdown and payment details for a claim.
 */

import { Banknote } from 'lucide-react'
import React from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type { IMotorFullClaim } from '../../types/motor.types'

// ─── Props ────────────────────────────────────────────────────────────────────

interface ClaimSettlementTabProps {
    claim: IMotorFullClaim
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClaimSettlementTab: React.FC<ClaimSettlementTabProps> = ({
    claim,
}) => {
    const { t } = useTranslation()
    const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

    if (!claim.settlementDetails) {
        return (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-12 text-center">
                <Banknote className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t(
                        'motor.claims.settlement.empty',
                        'Settlement details not yet available.'
                    )}
                </p>
            </div>
        )
    }

    const s = claim.settlementDetails

    const breakdownRows = [
        {
            label: t('motor.claims.settlement.claimAmount', 'Claim Amount'),
            value: fmt(s.claimAmount),
            isBold: false,
            isDeduction: false,
        },
        {
            label: t('motor.claims.settlement.deductible', 'Less: Deductible'),
            value: `(${fmt(s.deductible)})`,
            isBold: false,
            isDeduction: true,
        },
        {
            label: t(
                'motor.claims.settlement.depreciation',
                'Less: Depreciation'
            ),
            value: `(${fmt(s.depreciation)})`,
            isBold: false,
            isDeduction: true,
        },
        {
            label: t(
                'motor.claims.settlement.approvedAmount',
                'Approved Amount'
            ),
            value: fmt(s.approvedAmount),
            isBold: false,
            isDeduction: false,
        },
        {
            label: t(
                'motor.claims.settlement.salvageValue',
                'Less: Salvage Value'
            ),
            value: `(${fmt(s.salvageValue)})`,
            isBold: false,
            isDeduction: true,
        },
        {
            label: t('motor.claims.settlement.netPayable', 'Net Payable'),
            value: fmt(s.netPayable),
            isBold: true,
            isDeduction: false,
        },
    ]

    return (
        <div className="space-y-6">
            {/* Settlement Breakdown */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {t(
                            'motor.claims.settlement.breakdown',
                            'Settlement Breakdown'
                        )}
                    </h4>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    {breakdownRows.map((row) => (
                        <div
                            key={row.label}
                            className={`flex justify-between items-center px-6 py-3 ${
                                row.isBold
                                    ? 'bg-emerald-50 dark:bg-emerald-900/10'
                                    : ''
                            }`}
                        >
                            <span
                                className={`text-sm ${
                                    row.isBold
                                        ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                        : 'text-gray-600 dark:text-gray-400'
                                }`}
                            >
                                {row.label}
                            </span>
                            <span
                                className={`text-sm font-medium ${
                                    row.isBold
                                        ? 'text-emerald-700 dark:text-emerald-400 text-lg font-bold'
                                        : row.isDeduction
                                          ? 'text-red-600 dark:text-red-400'
                                          : 'text-gray-900 dark:text-gray-100'
                                }`}
                            >
                                {row.value}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Payment Details */}
            {s.paymentRef && (
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700 pb-2 mb-4">
                        {t(
                            'motor.claims.settlement.paymentDetails',
                            'Payment Details'
                        )}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                {t(
                                    'motor.claims.settlement.paymentRef',
                                    'Payment Reference'
                                )}
                            </p>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {s.paymentRef}
                            </p>
                        </div>
                        {s.paymentDate && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                    {t(
                                        'motor.claims.settlement.paymentDate',
                                        'Payment Date'
                                    )}
                                </p>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {s.paymentDate}
                                </p>
                            </div>
                        )}
                        {s.bankName && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                    {t(
                                        'motor.claims.settlement.bankName',
                                        'Bank Name'
                                    )}
                                </p>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {s.bankName}
                                </p>
                            </div>
                        )}
                        {s.accountNumber && (
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                    {t(
                                        'motor.claims.settlement.accountNumber',
                                        'Account Number'
                                    )}
                                </p>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                    {s.accountNumber}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
