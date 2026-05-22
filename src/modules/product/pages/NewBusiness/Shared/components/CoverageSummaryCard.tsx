/**
 * CoverageSummaryCard - Reusable component for displaying coverage summary metrics
 * Used in review steps and coverage steps to show key policy/coverage information
 *
 * Features:
 * - Flexible grid layout (2-4 columns, responsive)
 * - Dark mode support
 * - Optional icon and note
 * - Customizable gradient background
 */
import React from 'react'
import { Shield } from 'lucide-react'

export interface SummaryMetric {
    label: string
    value: string | number
    /** Optional color class for the value (e.g., 'text-primary-700 dark:text-primary-400') */
    valueColor?: string
    /** Optional custom formatter for the value */
    formatter?: (value: string | number) => string
}

export interface CoverageSummaryCardProps {
    /** Title of the summary card */
    title?: string
    /** Icon to display next to title */
    icon?: React.ReactNode
    /** Icon color class (default: 'text-primary-600 dark:text-primary-400') */
    iconColor?: string
    /** Array of metrics to display */
    metrics: SummaryMetric[]
    /** Number of columns in grid (default: 4, responsive) */
    columns?: 2 | 3 | 4
    /** Optional note/disclaimer text */
    note?: string
    /** Custom background gradient classes */
    bgGradient?: string
    /** Custom border color */
    borderColor?: string
    /** Compact mode (smaller padding and text) */
    compact?: boolean
}

export const CoverageSummaryCard: React.FC<CoverageSummaryCardProps> = ({
    title = 'Coverage Summary',
    icon,
    iconColor = 'text-primary-600 dark:text-primary-400',
    metrics,
    columns = 4,
    note,
    bgGradient = 'from-primary-50 to-primary-100 dark:from-slate-800 dark:to-slate-700',
    borderColor = 'border-primary-200 dark:border-slate-600',
    compact = false,
}) => {
    const defaultIcon = icon || <Shield className="w-6 h-6" />

    const gridColsClass = {
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4: 'grid-cols-2 md:grid-cols-4',
    }[columns]

    const paddingClass = compact ? 'p-4' : 'p-4 sm:p-6'
    const gapClass = compact ? 'gap-3 sm:gap-4' : 'gap-4 sm:gap-6'
    const textSize = compact ? 'text-base' : 'text-xl'

    return (
        <div
            className={`bg-linear-to-r ${bgGradient} border ${borderColor} rounded-xl ${paddingClass}`}
        >
            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
                <div className={iconColor}>{defaultIcon}</div>
                <h3 className="text-lg font-semibold text-primary-800 dark:text-primary-300">
                    {title}
                </h3>
            </div>

            {/* Metrics Grid */}
            <div className={`grid ${gridColsClass} ${gapClass}`}>
                {metrics.map((metric, index) => {
                    const displayValue = metric.formatter
                        ? metric.formatter(metric.value)
                        : metric.value

                    const valueColorClass =
                        metric.valueColor || 'text-gray-900 dark:text-white'

                    return (
                        <div key={index}>
                            <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 block">
                                {metric.label}
                            </span>
                            <p
                                className={`${textSize} font-bold ${valueColorClass} mt-0.5`}
                            >
                                {displayValue}
                            </p>
                        </div>
                    )
                })}
            </div>

            {/* Optional Note */}
            {note && (
                <p className="text-xs sm:text-sm text-primary-700 dark:text-primary-400 mt-4">
                    {note}
                </p>
            )}
        </div>
    )
}

export default CoverageSummaryCard
