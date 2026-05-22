/**
 * Premium Summary Panel
 * Sticky right-column card for the Customise step.
 * Shows a full breakdown: OD → add-ons → NCB → TP → net → GST → total.
 */
import { ArrowRight, Car, CheckCircle, Loader2, Sparkles } from 'lucide-react'
import React from 'react'
import { clsx } from 'clsx'

import { formatCurrencyByCode } from '@/constants/currency'
import { useTranslation } from '@/context/LanguageContext'

import type {
    IMotorPremiumBreakdown,
    MotorCoverageType,
} from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

interface IPremiumSummaryPanelProps {
    registrationNumber?: string
    coverageType: MotorCoverageType | null
    selectedPackage: string | null
    premiumBreakdown: IMotorPremiumBreakdown | null
    isCalculating: boolean
    canContinue: boolean
    onContinue: () => void
    continueLabel?: string
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const PanelRow: React.FC<{
    label: React.ReactNode
    amount: number
    indent?: boolean
    muted?: boolean
    green?: boolean
    bold?: boolean
}> = React.memo(({ label, amount, indent, muted, green, bold }) => (
    <div
        className={clsx(
            'flex items-baseline justify-between gap-2 py-0.5',
            indent && 'pl-3'
        )}
    >
        <span
            className={clsx(
                'text-sm leading-5',
                green
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : muted
                      ? 'text-gray-400 dark:text-slate-500'
                      : 'text-gray-600 dark:text-slate-300',
                bold && 'font-semibold'
            )}
        >
            {label}
        </span>
        <span
            className={clsx(
                'text-sm tabular-nums shrink-0',
                green
                    ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                    : muted
                      ? 'text-gray-400 dark:text-slate-500'
                      : 'text-gray-800 dark:text-slate-200',
                bold && 'font-semibold'
            )}
        >
            {green && amount > 0 ? `−${fmt(amount)}` : fmt(amount)}
        </span>
    </div>
))

const BreakdownSection: React.FC<{
    breakdown: IMotorPremiumBreakdown
}> = ({ breakdown }) => (
    <div className="space-y-2.5 px-5 py-4">
        {/* OD Block */}
        {breakdown.odPremium > 0 && (
            <div className="space-y-1">
                <PanelRow
                    label="Own Damage (OD)"
                    amount={breakdown.odPremium}
                    bold
                />
                {breakdown.addOnPremiums.map((a) => (
                    <PanelRow
                        key={a.addOnCode}
                        label={
                            <span className="flex items-center gap-1">
                                <span className="text-gray-300 dark:text-slate-600">
                                    ↳
                                </span>
                                {a.addOnName}
                            </span>
                        }
                        amount={a.amount}
                        indent
                        muted
                    />
                ))}
                {breakdown.ncbDiscount > 0 && (
                    <PanelRow
                        label={
                            <span className="flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                NCB saved
                            </span>
                        }
                        amount={breakdown.ncbDiscount}
                        indent
                        green
                    />
                )}
            </div>
        )}

        {/* TP */}
        {breakdown.tpPremium > 0 && (
            <PanelRow
                label="Third Party (TP)"
                amount={breakdown.tpPremium}
                bold
            />
        )}

        {/* Divider */}
        <div className="border-t border-dashed border-gray-200 dark:border-slate-700 pt-1" />

        {/* Net + GST */}
        <div className="space-y-1">
            <PanelRow
                label="Net Premium (before tax)"
                amount={breakdown.netPremium}
                muted
            />
            <PanelRow label="GST (18%)" amount={breakdown.gst} muted />
        </div>
    </div>
)

const EmptyState: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-10 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-slate-800 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-gray-400 dark:text-slate-500" />
            </div>
            <p className="text-sm text-gray-400 dark:text-slate-500 leading-relaxed max-w-[200px]">
                {t(
                    'motor.customise.selectPlanForBreakdown',
                    'Select a plan above to see your full premium breakdown here.'
                )}
            </p>
        </div>
    )
}

const LoadingState: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-10 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            <p className="text-sm text-gray-400 dark:text-slate-500">
                {t(
                    'motor.customise.calculatingPremium',
                    'Calculating premium…'
                )}
            </p>
        </div>
    )
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

const PremiumSummaryPanel: React.FC<IPremiumSummaryPanelProps> = ({
    registrationNumber,
    coverageType,
    selectedPackage,
    premiumBreakdown,
    isCalculating,
    canContinue,
    onContinue,
    continueLabel,
}) => {
    const { t } = useTranslation()

    const planName = premiumBreakdown ? selectedPackage : null
    const label =
        continueLabel ?? t('motor.customise.reviewQuote', 'Review Quote')

    return (
        <div className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-md overflow-hidden flex flex-col">
            {/* ── Header ── */}
            <div className="bg-gradient-to-br from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-900 px-5 py-4">
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                        <Car className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                        {registrationNumber ? (
                            <p className="font-mono text-base font-bold text-white tracking-wide uppercase leading-tight">
                                {registrationNumber}
                            </p>
                        ) : (
                            <p className="text-sm text-white/60 italic">
                                No vehicle yet
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {coverageType && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/20 text-white leading-none">
                                    {coverageType}
                                </span>
                            )}
                            {planName && (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/10 text-white/80 leading-none">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    {planName}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Breakdown body ── */}
            <div className="flex-1">
                {isCalculating ? (
                    <LoadingState />
                ) : premiumBreakdown ? (
                    <BreakdownSection breakdown={premiumBreakdown} />
                ) : (
                    <EmptyState />
                )}
            </div>

            {/* ── Total band ── */}
            {premiumBreakdown && !isCalculating && (
                <div className="border-t-2 border-primary-100 dark:border-primary-900 bg-primary-50 dark:bg-primary-950/40 px-5 py-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                            {t('motor.premium.totalPayable', 'Total Payable')}
                        </span>
                        <span className="text-xl font-bold tabular-nums text-primary-700 dark:text-primary-300">
                            {fmt(premiumBreakdown.totalPremium)}
                            <span className="text-xs font-normal ml-0.5 opacity-70">
                                /yr
                            </span>
                        </span>
                    </div>
                </div>
            )}

            {/* ── CTA button ── */}
            <div className="px-5 py-4 border-t border-gray-100 dark:border-slate-800">
                <button
                    type="button"
                    onClick={onContinue}
                    disabled={!canContinue}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl
                               bg-primary-600 hover:bg-primary-700 active:bg-primary-800
                               dark:bg-primary-500 dark:hover:bg-primary-600
                               text-white font-semibold text-sm
                               transition-all duration-150
                               disabled:opacity-40 disabled:cursor-not-allowed
                               shadow-sm hover:shadow-md disabled:shadow-none"
                >
                    {isCalculating ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>
                                {t(
                                    'motor.customise.calculating',
                                    'Calculating…'
                                )}
                            </span>
                        </>
                    ) : (
                        <>
                            <span>{label}</span>
                            <ArrowRight className="w-4 h-4" />
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}

export { PremiumSummaryPanel }
