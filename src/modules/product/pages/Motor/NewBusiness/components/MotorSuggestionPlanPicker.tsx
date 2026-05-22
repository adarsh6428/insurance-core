/**
 * Motor Suggestion Plan Picker
 * Renders API-driven plan cards from getproductsuggestion response.
 * Shows skeleton loading, error state, and empty state as appropriate.
 */
import { AlertCircle, Check, RefreshCw } from 'lucide-react'
import React, { useMemo } from 'react'

import { formatCurrencyByCode } from '@/constants/currency'
import type { ProductConfig } from '@/services/productConfig/types'

import { MOTOR_MAIN_PR_KEYS } from '../../constants/motor'
import type { IMotorSuggestionPlan } from '../../types/motor.types'

const fmt = (n: number) => formatCurrencyByCode(n, 'INR', true, 0)

/** Convert "DRIVELITE" → "Drive Lite", "DRIVESECURE" → "Drive Secure", etc. */
function formatPlanName(code: string): string {
    return (
        code
            .replace(/([A-Z][a-z]+)/g, '$1 ')
            .replace(/([A-Z]+)(?=[A-Z][a-z])/g, '$1 ')
            .trim()
            .split(/\s+/)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join(' ') || code
    )
}

function extractActiveAddOnCodes(
    inputparams: Record<string, string | number | boolean | unknown[]>
): string[] {
    return Object.entries(inputparams)
        .filter(([k, v]) => k.endsWith('_FLAG') && v === 'Y')
        .map(([k]) => k.replace('_FLAG', ''))
}

const PlanSkeleton: React.FC = () => (
    <div className="animate-pulse rounded-xl border border-gray-200 dark:border-slate-700 p-5 space-y-4">
        <div className="h-5 w-24 bg-gray-200 dark:bg-slate-700 rounded" />
        <div className="h-10 w-32 bg-gray-200 dark:bg-slate-700 rounded mx-auto" />
        <div className="h-4 w-full bg-gray-200 dark:bg-slate-700 rounded" />
        <div className="h-4 w-3/4 bg-gray-200 dark:bg-slate-700 rounded" />
    </div>
)

interface IMotorSuggestionPlanPickerProps {
    plans: IMotorSuggestionPlan[]
    isLoading: boolean
    hasError: boolean
    selectedCode: string | null
    onSelect: (
        plan: IMotorSuggestionPlan,
        addOnCodes: string[],
        idv: number
    ) => void
    onRetry?: () => void
    productData: ProductConfig | null
}

const MotorSuggestionPlanPicker: React.FC<IMotorSuggestionPlanPickerProps> = ({
    plans,
    isLoading,
    hasError,
    selectedCode,
    onSelect,
    onRetry,
    productData,
}) => {
    // Build O(1) lookup map from coverageMap once — avoids O(n*m) find() per add-on per render
    const coverageNameMap = useMemo(
        () =>
            new Map(
                productData?.coverageMap.map((c) => [
                    c.coveragecode,
                    c.coveragename,
                ]) ?? []
            ),
        [productData]
    )

    const getAddOnDisplayName = (code: string) =>
        coverageNameMap.get(code) ?? code

    const handleCardClick = (
        plan: IMotorSuggestionPlan,
        addOnCodes: string[]
    ) => {
        const pr = plan.suggestionoutput.calcoutput.PR
        const idv = (pr.VEHICLE_IDV_Y1?.['0'] as number) ?? 0
        onSelect(plan, addOnCodes, idv)
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                Choose a Plan
            </h3>

            {/* Loading */}
            {isLoading && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <PlanSkeleton />
                    <PlanSkeleton />
                    <PlanSkeleton />
                </div>
            )}

            {/* Error */}
            {!isLoading && hasError && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <AlertCircle className="w-8 h-8 text-red-400" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Failed to load plans. Please try again.
                    </p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg
                                       border border-gray-300 dark:border-slate-600
                                       text-sm text-gray-700 dark:text-gray-300
                                       hover:bg-gray-50 dark:hover:bg-slate-700
                                       transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Retry
                        </button>
                    )}
                </div>
            )}

            {/* Empty */}
            {!isLoading && !hasError && plans.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <p className="text-sm text-gray-400 dark:text-gray-500">
                        No plans available for the selected vehicle and
                        coverage.
                    </p>
                </div>
            )}

            {/* Plan Cards */}
            {!isLoading && !hasError && plans.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {plans.map((plan) => {
                        const pr = plan.suggestionoutput.calcoutput.PR
                        const get = (key: string) =>
                            (pr[key]?.['0'] as number) ?? 0

                        const totalPremium = get('PREMIUM_WITH_TAX')
                        const odPremium = get('NET_OD_PREM')
                        const tpPremium = get('NET_TP_PREM')
                        const gst = get('TAX_AMOUNT')

                        const coveragePremiums = Object.entries(pr)
                            .filter(
                                ([k, v]) =>
                                    k.endsWith('_PREM') &&
                                    !MOTOR_MAIN_PR_KEYS.has(k) &&
                                    typeof v?.['0'] === 'number' &&
                                    (v['0'] as number) > 0
                            )
                            .map(([k, v]) => ({
                                code: k.replace('_PREM', ''),
                                amount: v!['0'] as number,
                            }))

                        // Extract once — reused for both render and click handler
                        const activeAddOnCodes = extractActiveAddOnCodes(
                            plan.suggestionoutput.inputstring.inputparams
                        )

                        const isSelected = selectedCode === plan.suggestioncode

                        return (
                            <div
                                key={plan.suggestioncode}
                                onClick={() =>
                                    handleCardClick(plan, activeAddOnCodes)
                                }
                                className={`relative rounded-xl border-2 p-5 cursor-pointer
                                    transition-all space-y-4
                                    ${
                                        isSelected
                                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/10'
                                            : 'border-gray-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700'
                                    }`}
                            >
                                {/* Selected checkmark */}
                                {isSelected && (
                                    <div className="absolute top-3 right-3">
                                        <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                                            <Check className="w-3 h-3 text-white" />
                                        </div>
                                    </div>
                                )}

                                {/* Plan name */}
                                <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">
                                    {formatPlanName(plan.suggestioncode)}
                                </p>

                                {/* Hero premium */}
                                <div className="text-center">
                                    <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                                        {fmt(totalPremium)}
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                        per year (incl. GST)
                                    </p>
                                </div>

                                {/* Breakdown row */}
                                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-slate-700 pt-3">
                                    {odPremium > 0 && (
                                        <span>OD: {fmt(odPremium)}</span>
                                    )}
                                    {tpPremium > 0 && (
                                        <span>TP: {fmt(tpPremium)}</span>
                                    )}
                                    {gst > 0 && <span>GST: {fmt(gst)}</span>}
                                </div>

                                {/* Coverage-wise add-on premiums */}
                                {coveragePremiums.length > 0 && (
                                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                        {coveragePremiums
                                            .slice(0, 3)
                                            .map(({ code, amount }) => (
                                                <span key={code}>
                                                    {getAddOnDisplayName(code)}:{' '}
                                                    {fmt(amount)}
                                                </span>
                                            ))}
                                        {coveragePremiums.length > 3 && (
                                            <span className="text-gray-400 dark:text-gray-500">
                                                +{coveragePremiums.length - 3}{' '}
                                                more
                                            </span>
                                        )}
                                    </div>
                                )}

                                {/* Included add-ons */}
                                {activeAddOnCodes.length > 0 && (
                                    <div className="space-y-1">
                                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                            Included:
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                            {activeAddOnCodes
                                                .slice(0, 4)
                                                .map((code) => (
                                                    <span
                                                        key={code}
                                                        className="inline-block text-xs px-2 py-0.5 rounded-full
                                                                   bg-green-100 dark:bg-green-900/20
                                                                   text-green-700 dark:text-green-400"
                                                    >
                                                        {getAddOnDisplayName(
                                                            code
                                                        )}
                                                    </span>
                                                ))}
                                            {activeAddOnCodes.length > 4 && (
                                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                                    +
                                                    {activeAddOnCodes.length -
                                                        4}{' '}
                                                    more
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Select button */}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleCardClick(plan, activeAddOnCodes)
                                    }}
                                    className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors
                                        ${
                                            isSelected
                                                ? 'bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white'
                                                : 'border border-primary-400 dark:border-primary-600 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/10'
                                        }`}
                                >
                                    {isSelected
                                        ? '✓ Selected'
                                        : 'Select This Plan'}
                                </button>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export { MotorSuggestionPlanPicker }
