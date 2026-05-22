/**
 * Premium Result Card
 * Hero premium display with expandable breakdown and STP badge
 */
import { ChevronDown, Clock, Edit2, Share2, ShieldCheck } from 'lucide-react'
import React, { useState } from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatCurrencyByCode } from '@/constants/currency'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

import type { IMotorPremiumBreakdown } from '../../types/motor.types'

interface IPremiumResultCardProps {
    breakdown: IMotorPremiumBreakdown
    onProceedToProposal: () => void
    onShare: () => void
    onEditVehicle: () => void
    onEditCustomise: () => void
}

const PremiumResultCard: React.FC<IPremiumResultCardProps> = ({
    breakdown,
    onProceedToProposal,
    onShare,
    onEditVehicle,
    onEditCustomise,
}) => {
    const { t } = useTranslation()
    const [isBreakdownOpen, setIsBreakdownOpen] = useState(false)

    const isSTP = breakdown.stpResult === 'STP'

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Hero Card */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 overflow-hidden shadow-sm">
                {/* STP Banner */}
                <div
                    className={`px-6 py-3 flex items-center gap-2 ${
                        isSTP
                            ? 'bg-green-50 dark:bg-green-900/20'
                            : 'bg-amber-50 dark:bg-amber-900/20'
                    }`}
                >
                    {isSTP ? (
                        <ShieldCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
                    ) : (
                        <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    )}
                    <span
                        className={`text-sm font-semibold ${
                            isSTP
                                ? 'text-green-700 dark:text-green-300'
                                : 'text-amber-700 dark:text-amber-300'
                        }`}
                    >
                        {isSTP
                            ? t('motor.premium.autoApproved', 'Auto-Approved')
                            : t(
                                  'motor.premium.referredUW',
                                  'Referred for UW Review'
                              )}
                    </span>
                    {!isSTP && breakdown.stpFailureReason && (
                        <span className="text-xs text-amber-600 dark:text-amber-400 ml-2">
                            — {breakdown.stpFailureReason}
                        </span>
                    )}
                </div>

                <div className="p-6">
                    {/* Total Premium */}
                    <div className="text-center mb-6">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                            {t(
                                'motor.premium.totalAnnual',
                                'Total Annual Premium'
                            )}
                        </p>
                        <p className="text-5xl font-bold text-gray-900 dark:text-gray-100">
                            {fmt(breakdown.totalPremium)}
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                            {t('motor.premium.perYear', 'per year')}
                        </p>
                    </div>

                    {/* Expandable Breakdown */}
                    <button
                        type="button"
                        onClick={() => setIsBreakdownOpen((v) => !v)}
                        className="w-full flex items-center justify-between py-3 border-t
                                   border-gray-100 dark:border-slate-700
                                   text-sm font-medium text-gray-600 dark:text-gray-400
                                   hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                    >
                        {t(
                            'motor.premium.viewBreakdown',
                            'View Premium Breakdown'
                        )}
                        <ChevronDown
                            className={`w-4 h-4 transition-transform ${isBreakdownOpen ? 'rotate-180' : ''}`}
                        />
                    </button>

                    {isBreakdownOpen && (
                        <div className="space-y-2 py-3 border-t border-gray-100 dark:border-slate-700">
                            {/* OD Premium */}
                            {breakdown.odPremium > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {t(
                                            'motor.premium.odPremium',
                                            'OD Premium'
                                        )}
                                    </span>
                                    <span className="text-gray-900 dark:text-gray-100">
                                        {fmt(breakdown.odPremium)}
                                    </span>
                                </div>
                            )}

                            {/* TP Premium */}
                            {breakdown.tpPremium > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {t(
                                            'motor.premium.tpPremium',
                                            'TP Premium'
                                        )}
                                    </span>
                                    <span className="text-gray-900 dark:text-gray-100">
                                        {fmt(breakdown.tpPremium)}
                                    </span>
                                </div>
                            )}

                            {/* Add-ons */}
                            {breakdown.addOnPremiums.map((addOn) => (
                                <div
                                    key={addOn.addOnCode}
                                    className="flex justify-between text-sm"
                                >
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {addOn.addOnName}
                                    </span>
                                    <span className="text-gray-900 dark:text-gray-100">
                                        {fmt(addOn.amount)}
                                    </span>
                                </div>
                            ))}

                            {/* NCB Discount */}
                            {breakdown.ncbDiscount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {t(
                                            'motor.premium.ncbDiscount',
                                            'NCB Discount'
                                        )}
                                    </span>
                                    <span className="text-green-600 dark:text-green-400 font-medium">
                                        -{fmt(breakdown.ncbDiscount)}
                                    </span>
                                </div>
                            )}

                            {/* Net Premium */}
                            <div className="flex justify-between text-sm font-medium border-t border-gray-100 dark:border-slate-700 pt-2 mt-2">
                                <span className="text-gray-700 dark:text-gray-300">
                                    {t(
                                        'motor.premium.netPremium',
                                        'Net Premium'
                                    )}
                                </span>
                                <span className="text-gray-900 dark:text-gray-100">
                                    {fmt(breakdown.netPremium)}
                                </span>
                            </div>

                            {/* GST */}
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">
                                    {t('motor.premium.gst', 'GST (18%)')}
                                </span>
                                <span className="text-gray-900 dark:text-gray-100">
                                    {fmt(breakdown.gst)}
                                </span>
                            </div>

                            {/* Total */}
                            <div className="flex justify-between font-bold border-t border-gray-200 dark:border-slate-600 pt-2 mt-1">
                                <span className="text-gray-900 dark:text-gray-100">
                                    {t('motor.premium.total', 'Total Premium')}
                                </span>
                                <span className="text-primary-700 dark:text-primary-300 text-base">
                                    {fmt(breakdown.totalPremium)}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="px-6 pb-6 flex flex-col sm:flex-row gap-3">
                    <button
                        type="button"
                        onClick={onProceedToProposal}
                        className="flex-1 py-3 px-6 rounded-xl
                                   bg-primary-600 hover:bg-primary-700
                                   dark:bg-primary-500 dark:hover:bg-primary-600
                                   text-white font-semibold text-sm transition-colors"
                    >
                        {t(
                            'motor.premium.proceedToProposal',
                            'Proceed to Proposal'
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={onShare}
                        className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl
                                   border border-gray-300 dark:border-slate-600
                                   text-gray-700 dark:text-gray-300
                                   hover:bg-gray-50 dark:hover:bg-slate-700
                                   font-medium text-sm transition-colors"
                    >
                        <Share2 className="w-4 h-4" />
                        {t('motor.premium.share', 'Share with Customer')}
                    </button>
                </div>
            </div>

            {/* Edit links */}
            <div className="flex gap-4 justify-center">
                <button
                    type="button"
                    onClick={onEditVehicle}
                    className="flex items-center gap-1.5 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                    <Edit2 className="w-3.5 h-3.5" />
                    {t('motor.premium.editVehicle', 'Edit Vehicle')}
                </button>
                <button
                    type="button"
                    onClick={onEditCustomise}
                    className="flex items-center gap-1.5 text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                    <Edit2 className="w-3.5 h-3.5" />
                    {t('motor.premium.editCustomise', 'Edit Customisation')}
                </button>
            </div>
        </div>
    )
}

export { PremiumResultCard }
