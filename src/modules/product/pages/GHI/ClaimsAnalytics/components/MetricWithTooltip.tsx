/**
 * MetricWithTooltip
 *
 * Reusable wrapper that displays a metric label with an info icon tooltip.
 * Looks up the tooltip text from METRIC_TOOLTIPS by metricKey.
 */
import React from 'react'
import { Info } from 'lucide-react'
import { clsx } from 'clsx'

import { Tooltip } from '@/components/ui/Tooltip'
import { METRIC_TOOLTIPS } from '../../constants/ghiClaimsTooltips'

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
    const tooltip = METRIC_TOOLTIPS[metricKey]
    if (!tooltip) return <span className={className}>{label}</span>

    return (
        <span className={clsx('inline-flex items-center gap-1', className)}>
            {label}
            <Tooltip content={tooltip} position="top" maxWidth={320}>
                <span tabIndex={0} className="cursor-help">
                    <Info className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
                </span>
            </Tooltip>
        </span>
    )
}
