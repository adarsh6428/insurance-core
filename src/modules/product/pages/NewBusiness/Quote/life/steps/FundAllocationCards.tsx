/**
 * FundAllocationCards - Premium Fund Allocation UI for ULIP Products
 *
 * Design: Refined Luxury Fintech
 * - Circular progress ring for total allocation
 * - Elegant glass-morphism fund cards
 * - Visual risk level indicators
 * - Smooth micro-interactions
 * - Full dark mode & theme support
 */
import React, { useMemo, useEffect, useCallback, useRef } from 'react'
import { Check, AlertCircle, TrendingUp, Shield, Zap } from 'lucide-react'
import type { TFunction } from '@/context/LanguageContext'

// Fund utilities from centralized location
import { getFundAllocKey } from '../../../Shared/utils/fundTransform'

// Risk level config with colors and icons
const getRiskConfig = (level: string | null | undefined) => {
    const normalizedLevel = (level || '').toLowerCase()
    if (
        normalizedLevel.includes('low') ||
        normalizedLevel.includes('conservative')
    ) {
        return { color: 'emerald', icon: Shield, label: 'Low Risk' }
    }
    if (
        normalizedLevel.includes('high') ||
        normalizedLevel.includes('aggressive')
    ) {
        return { color: 'rose', icon: Zap, label: 'High Risk' }
    }
    return { color: 'amber', icon: TrendingUp, label: 'Medium Risk' }
}

// Fund type color mapping (semantically relevant colors)
// Equity/Growth = Blue (sky/growth), Balanced = Violet (blend)
// Debt/Income = Emerald (stable/safe), Liquid = Cyan (water/liquidity)
const FUND_TYPE_COLOR_MAP: Record<string, string> = {
    equity: 'blue',
    balanced: 'violet',
    debt: 'emerald',
    liquid: 'cyan',
    growth: 'blue',
    income: 'emerald',
}

const getFundTypeColor = (fundType: string | undefined): string => {
    if (!fundType) return 'primary'
    // Normalize to lowercase for matching
    const normalized = fundType.toLowerCase()
    return FUND_TYPE_COLOR_MAP[normalized] || 'primary'
}

export interface FundAllocationCardsProps {
    funds: Array<{
        fundname: string
        fundcode: string
        funduin?: string
        risklevel?: string | null
        fmcbasecharge?: number
        guaranteecharge?: number
        fundtype?: string
    }>
    values: Record<string, unknown>
    onChange: (keyword: string, value: string) => void
    readOnly?: boolean
    t: TFunction
}

// Allocation Progress Bar Component
const AllocationProgress: React.FC<{
    percentage: number
    isValid: boolean
    isOver: boolean
    t: TFunction
}> = ({ percentage, isValid, isOver, t }) => {
    const progress = Math.min(percentage, 100)

    return (
        <div className="flex-1 space-y-2">
            {/* Progress Bar */}
            <div className="allocation-progress-track">
                <div
                    className={`allocation-progress-fill ${
                        isValid
                            ? 'allocation-progress-success'
                            : isOver
                              ? 'allocation-progress-error'
                              : 'allocation-progress-pending'
                    }`}
                    style={{ width: `${progress}%` }}
                />
                {/* 100% marker */}
                <div className="allocation-progress-marker" />
            </div>

            {/* Labels */}
            <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">0%</span>
                <span
                    className={`font-medium ${
                        isValid
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                    }`}
                >
                    {t('steps.coverage.target', 'Target')}: 100%
                </span>
            </div>
        </div>
    )
}

export const FundAllocationCards: React.FC<FundAllocationCardsProps> = ({
    funds,
    values,
    onChange,
    readOnly = false,
    t,
}) => {
    // Track if initialization has been done to prevent re-running
    const initializedRef = useRef(false)

    // Initialize fund allocation keys on mount (so validation can detect funds section is shown)
    // Uses ref to prevent re-initialization and avoid stale closure issues
    useEffect(() => {
        if (readOnly || initializedRef.current || funds.length === 0) return

        // Check if any allocation keys already exist
        const hasAllocKeys = funds.some(
            (fund) => values[getFundAllocKey(fund.fundcode)] !== undefined
        )

        // If no keys exist, initialize 4 random funds to 25% each (demo default)
        if (!hasAllocKeys) {
            initializedRef.current = true

            // Select 4 random funds (or all if less than 4 available)
            const fundCount = Math.min(4, funds.length)
            const shuffled = [...funds].sort(() => Math.random() - 0.5)
            const selectedFundCodes = new Set(
                shuffled.slice(0, fundCount).map((f) => f.fundcode)
            )

            funds.forEach((fund) => {
                const isSelected = selectedFundCodes.has(fund.fundcode)
                onChange(
                    getFundAllocKey(fund.fundcode),
                    isSelected ? '25' : '0'
                )
            })
        } else {
            initializedRef.current = true
        }
    }, [funds, values, onChange, readOnly])

    // Calculate total allocation
    const totalAllocation = useMemo(() => {
        return funds.reduce((sum, fund) => {
            const allocKey = getFundAllocKey(fund.fundcode)
            const alloc = Number(values[allocKey]) || 0
            return sum + alloc
        }, 0)
    }, [funds, values])

    const isValidAllocation = totalAllocation === 100
    const isOverAllocation = totalAllocation > 100

    // Handle allocation change - memoized to prevent unnecessary re-renders
    const handleAllocationChange = useCallback(
        (fundCode: string, value: string) => {
            const numValue =
                value === ''
                    ? ''
                    : Math.max(0, Math.min(100, Number(value) || 0)).toString()
            onChange(getFundAllocKey(fundCode), numValue)
        },
        [onChange]
    )

    // Toggle fund selection - memoized
    const toggleFund = useCallback(
        (fundCode: string) => {
            const allocKey = getFundAllocKey(fundCode)
            const currentValue = values[allocKey]
            if (currentValue && Number(currentValue) > 0) {
                onChange(allocKey, '0')
            } else {
                // Calculate remaining at toggle time to get fresh value
                const currentTotal = funds.reduce((sum, fund) => {
                    return (
                        sum +
                        (Number(values[getFundAllocKey(fund.fundcode)]) || 0)
                    )
                }, 0)
                const remaining = 100 - currentTotal
                onChange(
                    allocKey,
                    remaining > 0 ? Math.min(remaining, 25).toString() : '0'
                )
            }
        },
        [funds, values, onChange]
    )

    // Count selected funds
    const selectedCount = useMemo(() => {
        return funds.filter((fund) => {
            const allocKey = getFundAllocKey(fund.fundcode)
            return Number(values[allocKey]) > 0
        }).length
    }, [funds, values])

    return (
        <div className="space-y-6">
            {/* Allocation Summary Header */}
            <div className="fund-allocation-header">
                {/* Top Row: Title, Stats, Status */}
                <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                        <h3
                            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
                            style={{ fontFamily: 'var(--font-display)' }}
                        >
                            {t(
                                'steps.coverage.totalAllocation',
                                'Total Allocation'
                            )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            {selectedCount}{' '}
                            {t(
                                'steps.coverage.fundsSelected',
                                'funds selected'
                            )}
                        </p>
                    </div>

                    {/* Percentage Display & Status */}
                    <div className="text-right">
                        <div
                            className={`text-3xl font-bold tracking-tight ${
                                isValidAllocation
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isOverAllocation
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-secondary-600 dark:text-secondary-400'
                            }`}
                            style={{ fontFamily: 'var(--font-display)' }}
                        >
                            {totalAllocation}%
                        </div>
                        <div
                            className={`inline-flex items-center gap-1.5 mt-1 text-xs font-medium ${
                                isValidAllocation
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isOverAllocation
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-secondary-600 dark:text-secondary-400'
                            }`}
                        >
                            {isValidAllocation ? (
                                <>
                                    <Check className="w-3.5 h-3.5" />
                                    {t(
                                        'steps.coverage.allocationComplete',
                                        'Allocation complete'
                                    )}
                                </>
                            ) : isOverAllocation ? (
                                <>
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {t(
                                        'steps.coverage.allocationOver',
                                        'Exceeds 100%'
                                    )}
                                </>
                            ) : (
                                <>
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    {100 - totalAllocation}%{' '}
                                    {t('steps.coverage.remaining', 'remaining')}
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <AllocationProgress
                    percentage={totalAllocation}
                    isValid={isValidAllocation}
                    isOver={isOverAllocation}
                    t={t}
                />
            </div>

            {/* Fund Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {funds.map((fund, index) => {
                    const allocKey = getFundAllocKey(fund.fundcode)
                    const allocation = Number(values[allocKey]) || 0
                    const isSelected = allocation > 0
                    const riskConfig = getRiskConfig(fund.risklevel)
                    const RiskIcon = riskConfig.icon
                    const fundTypeColor = getFundTypeColor(fund.fundtype)

                    return (
                        <div
                            key={fund.fundcode}
                            className={`fund-card group ${isSelected ? 'fund-card-active' : ''}`}
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            {/* Allocation Progress Bar (background) */}
                            <div
                                className="fund-card-progress"
                                style={{ width: `${allocation}%` }}
                            />

                            {/* Card Content */}
                            <div className="relative flex items-center gap-4">
                                {/* Selection Checkbox */}
                                <button
                                    type="button"
                                    disabled={readOnly}
                                    onClick={() => toggleFund(fund.fundcode)}
                                    className={`fund-checkbox ${isSelected ? 'fund-checkbox-active' : ''} ${readOnly ? 'cursor-not-allowed opacity-50' : ''}`}
                                    aria-label={
                                        isSelected
                                            ? t('common.deselect', 'Deselect')
                                            : t('common.select', 'Select')
                                    }
                                >
                                    <Check
                                        className={`w-3.5 h-3.5 transition-all duration-200 ${isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}
                                    />
                                </button>

                                {/* Fund Info */}
                                <div className="flex-1 min-w-0">
                                    {/* Fund Name with Type Badge inline */}
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-semibold text-slate-900 dark:text-slate-100 truncate text-sm leading-tight">
                                            {fund.fundname}
                                        </h4>
                                        {fund.fundtype && (
                                            <span
                                                className={`fund-badge fund-badge-${fundTypeColor} shrink-0`}
                                            >
                                                {fund.fundtype}
                                            </span>
                                        )}
                                    </div>
                                    {/* Risk Level Badge */}
                                    {fund.risklevel &&
                                        fund.risklevel !== 'NULL' && (
                                            <div className="flex items-center gap-1.5 mt-1">
                                                <span
                                                    className={`fund-badge fund-badge-risk-${riskConfig.color}`}
                                                >
                                                    <RiskIcon className="w-3 h-3" />
                                                    {fund.risklevel}
                                                </span>
                                            </div>
                                        )}
                                </div>

                                {/* Allocation Input */}
                                <div className="flex items-center gap-2">
                                    <div className="fund-input-wrapper">
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="5"
                                            value={allocation || ''}
                                            onChange={(e) =>
                                                handleAllocationChange(
                                                    fund.fundcode,
                                                    e.target.value
                                                )
                                            }
                                            disabled={readOnly}
                                            className={`fund-input ${isSelected ? 'fund-input-active' : ''}`}
                                            placeholder="0"
                                        />
                                        <span className="fund-input-suffix">
                                            %
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Allocation Tip */}
            <div className="fund-tip">
                <div className="flex gap-3">
                    <div className="fund-tip-icon">
                        <TrendingUp className="w-4 h-4" />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {t(
                            'steps.coverage.fundAllocationNote',
                            'Total fund allocation must equal 100%. You can choose to allocate your premium across multiple funds based on your risk appetite.'
                        )}
                    </p>
                </div>
            </div>
        </div>
    )
}

export default FundAllocationCards
