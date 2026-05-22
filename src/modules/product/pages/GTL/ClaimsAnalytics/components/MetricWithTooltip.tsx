/**
 * MetricWithTooltip
 *
 * Reusable wrapper that displays a metric label with an info icon tooltip.
 * Looks up the tooltip text from GTL_METRIC_TOOLTIPS by metricKey.
 */
import { clsx } from 'clsx'
import { Info } from 'lucide-react'
import React from 'react'

import { Tooltip } from '@/components/ui/Tooltip'

import { GTL_METRIC_TOOLTIPS } from '../../constants/gtlClaimsTooltips'

// ============================================================================
// Types
// ============================================================================

interface IMetricWithTooltipProps {
    metricKey: string
    label: string
    className?: string
}

// ============================================================================
// Component
// ============================================================================

export const MetricWithTooltip: React.FC<IMetricWithTooltipProps> = ({
    metricKey,
    label,
    className,
}) => {
    const tooltip = GTL_METRIC_TOOLTIPS[metricKey]
    if (!tooltip) return <span className={className}>{label}</span>

    return (
        <span className={clsx('inline-flex items-center gap-1', className)}>
            {label}
            <Tooltip content={tooltip} position="top" maxWidth={320}>
                <span tabIndex={0} className="cursor-help">
                    <Info className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                </span>
            </Tooltip>
        </span>
    )
}
