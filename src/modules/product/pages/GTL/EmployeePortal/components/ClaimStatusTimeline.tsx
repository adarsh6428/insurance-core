/**
 * ClaimStatusTimeline Component (GTL)
 *
 * Visual step-by-step claim status tracker showing completed,
 * active, and pending steps with dates and remarks.
 */
import { Check } from 'lucide-react'
import React from 'react'

import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import { GTL_CLAIM_STATUS_LABELS } from '../utils/claimStatusUtils'

// ============================================================================
// Types
// ============================================================================

interface IGTLTimelineEntry {
    status: string
    date: string
    remarks?: string
    actor?: string
}

interface IClaimStatusTimelineProps {
    timeline: IGTLTimelineEntry[]
    currentStatus: string
}

interface ITimelineStep {
    status: string
    label: string
    date?: string
    remarks?: string
    state: 'completed' | 'active' | 'pending'
}

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_FLOW = ['FILED', 'UNDER_REVIEW', 'APPROVED', 'PAID']

function getStatusFlow(currentStatus: string): string[] {
    switch (currentStatus) {
        case 'DENIED':
            return ['FILED', 'UNDER_REVIEW', 'DENIED']
        case 'INVESTIGATION':
            return [
                'FILED',
                'UNDER_REVIEW',
                'INVESTIGATION',
                'APPROVED',
                'PAID',
            ]
        default:
            return DEFAULT_FLOW
    }
}

// ============================================================================
// Helpers
// ============================================================================

function buildSteps(
    timeline: IGTLTimelineEntry[],
    currentStatus: string
): ITimelineStep[] {
    const flow = getStatusFlow(currentStatus)
    const map = new Map<string, IGTLTimelineEntry>()
    for (const entry of timeline) {
        map.set(entry.status, entry)
    }

    const currentIdx = flow.indexOf(currentStatus)

    return flow.map((status, idx) => {
        const entry = map.get(status)
        let state: 'completed' | 'active' | 'pending' = 'pending'

        if (idx < currentIdx) state = 'completed'
        else if (idx === currentIdx || status === currentStatus)
            state = 'active'

        return {
            status,
            label: GTL_CLAIM_STATUS_LABELS[status] || status,
            date: entry?.date,
            remarks: entry?.remarks,
            state,
        }
    })
}

// ============================================================================
// Component
// ============================================================================

export const ClaimStatusTimeline: React.FC<IClaimStatusTimelineProps> = ({
    timeline,
    currentStatus,
}) => {
    const { t } = useTranslation()
    const steps = buildSteps(timeline, currentStatus)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <h3 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('gtl.claims.timeline', 'Claim Timeline')}
            </h3>

            {/* Desktop: horizontal */}
            <div className="hidden sm:block">
                <div className="flex items-start justify-between">
                    {steps.map((step, idx) => (
                        <div
                            key={step.status}
                            className="flex flex-1 flex-col items-center"
                        >
                            <div className="flex w-full items-center">
                                {idx > 0 && (
                                    <div
                                        className={
                                            'h-0.5 flex-1 ' +
                                            (step.state === 'completed' ||
                                            step.state === 'active'
                                                ? 'bg-blue-500 dark:bg-blue-400'
                                                : 'bg-slate-200 dark:bg-slate-600')
                                        }
                                    />
                                )}
                                {idx === 0 && <div className="flex-1" />}

                                <div
                                    className={
                                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full ' +
                                        (step.state === 'completed'
                                            ? 'bg-blue-500 text-white dark:bg-blue-400'
                                            : step.state === 'active'
                                              ? 'border-2 border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/30 dark:text-blue-400'
                                              : 'border-2 border-slate-200 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-500')
                                    }
                                >
                                    {step.state === 'completed' ? (
                                        <Check className="h-4 w-4" />
                                    ) : (
                                        <span className="text-xs font-bold">
                                            {idx + 1}
                                        </span>
                                    )}
                                </div>

                                {idx < steps.length - 1 && (
                                    <div
                                        className={
                                            'h-0.5 flex-1 ' +
                                            (step.state === 'completed'
                                                ? 'bg-blue-500 dark:bg-blue-400'
                                                : 'bg-slate-200 dark:bg-slate-600')
                                        }
                                    />
                                )}
                                {idx === steps.length - 1 && (
                                    <div className="flex-1" />
                                )}
                            </div>

                            <p
                                className={
                                    'mt-2 text-center text-xs font-semibold ' +
                                    (step.state !== 'pending'
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-400 dark:text-slate-500')
                                }
                            >
                                {step.label}
                            </p>
                            {step.date && (
                                <p className="mt-0.5 text-center text-[10px] text-slate-500 dark:text-slate-400">
                                    {formatDate(step.date)}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Mobile: vertical */}
            <div className="sm:hidden">
                <div className="space-y-0">
                    {steps.map((step, idx) => (
                        <div key={step.status} className="flex gap-3">
                            <div className="flex flex-col items-center">
                                <div
                                    className={
                                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full ' +
                                        (step.state === 'completed'
                                            ? 'bg-blue-500 text-white dark:bg-blue-400'
                                            : step.state === 'active'
                                              ? 'border-2 border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-blue-900/30 dark:text-blue-400'
                                              : 'border-2 border-slate-200 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-500')
                                    }
                                >
                                    {step.state === 'completed' ? (
                                        <Check className="h-3.5 w-3.5" />
                                    ) : (
                                        <span className="text-[10px] font-bold">
                                            {idx + 1}
                                        </span>
                                    )}
                                </div>
                                {idx < steps.length - 1 && (
                                    <div
                                        className={
                                            'min-h-[24px] w-0.5 flex-1 ' +
                                            (step.state === 'completed'
                                                ? 'bg-blue-500 dark:bg-blue-400'
                                                : 'bg-slate-200 dark:bg-slate-600')
                                        }
                                    />
                                )}
                            </div>
                            <div className="pb-4">
                                <p
                                    className={
                                        'text-sm font-semibold ' +
                                        (step.state !== 'pending'
                                            ? 'text-slate-900 dark:text-slate-100'
                                            : 'text-slate-400 dark:text-slate-500')
                                    }
                                >
                                    {step.label}
                                </p>
                                {step.date && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {formatDate(step.date)}
                                    </p>
                                )}
                                {step.remarks && (
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        {step.remarks}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
