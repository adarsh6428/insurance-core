/**
 * StepIndicator - 3-step progress indicator for AddTreatyModal
 * Supports both horizontal (top) and vertical (left) orientations
 */
import { Fragment } from 'react'
import { clsx } from 'clsx'
import { Check, AlertCircle } from 'lucide-react'
import type { WizardStep } from '../../types'

interface StepIndicatorProps {
    steps: WizardStep[]
    currentStep: number
    onStepClick?: (stepIndex: number) => void
    /** Compact mode for fullscreen modals */
    compact?: boolean
    /** Orientation: horizontal (top) or vertical (left) */
    orientation?: 'horizontal' | 'vertical'
}

export function StepIndicator({
    steps,
    currentStep,
    onStepClick,
    compact = false,
    orientation = 'vertical', // Default to left (vertical)
}: StepIndicatorProps) {
    const progressPercentage = ((currentStep + 1) / steps.length) * 100

    // Vertical (Left) Orientation
    if (orientation === 'vertical') {
        return (
            <div
                className={clsx(
                    'border-r border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50',
                    'flex',
                    compact
                        ? 'px-3 py-4 min-w-[200px]'
                        : 'px-4 py-6 min-w-[240px]'
                )}
            >
                {/* Progress Bar - Vertical */}
                <div
                    className={clsx(
                        'relative bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mr-4',
                        compact ? 'w-1' : 'w-2'
                    )}
                >
                    <div
                        className="absolute inset-x-0 top-0 bg-linear-to-b from-primary-500 to-primary-600 rounded-full transition-all duration-500 ease-out"
                        style={{ height: `${progressPercentage}%` }}
                    />
                </div>

                {/* Vertical Steps */}
                <div className="flex flex-col gap-6 flex-1">
                    {steps.map((step, index) => {
                        const isActive = index === currentStep
                        const isCompleted = step.isComplete
                        const isClickable =
                            onStepClick && (index < currentStep || isCompleted)

                        return (
                            <button
                                key={step.id}
                                type="button"
                                onClick={() =>
                                    isClickable && onStepClick(index)
                                }
                                disabled={!isClickable}
                                className={clsx(
                                    'flex items-start gap-3 group text-left',
                                    isClickable && 'cursor-pointer',
                                    !isClickable && 'cursor-default'
                                )}
                            >
                                {/* Step Circle */}
                                <div
                                    className={clsx(
                                        'relative rounded-full flex items-center justify-center font-semibold transition-all duration-300 shrink-0',
                                        compact
                                            ? 'w-8 h-8 text-xs'
                                            : 'w-10 h-10 text-sm',
                                        isActive && [
                                            'bg-primary-600 text-white',
                                            'ring-4 ring-primary-100 dark:ring-primary-900',
                                        ],
                                        isCompleted &&
                                            !isActive &&
                                            'bg-emerald-500 text-white',
                                        step.hasErrors &&
                                            !isActive &&
                                            'bg-rose-500 text-white',
                                        !isActive &&
                                            !isCompleted &&
                                            !step.hasErrors && [
                                                'bg-slate-200 dark:bg-slate-600',
                                                'text-slate-500 dark:text-slate-400',
                                            ],
                                        isClickable &&
                                            'hover:ring-2 hover:ring-primary-300 dark:hover:ring-primary-700'
                                    )}
                                >
                                    {isCompleted && !isActive ? (
                                        <Check
                                            className={
                                                compact ? 'w-4 h-4' : 'w-5 h-5'
                                            }
                                        />
                                    ) : step.hasErrors && !isActive ? (
                                        <AlertCircle
                                            className={
                                                compact ? 'w-4 h-4' : 'w-5 h-5'
                                            }
                                        />
                                    ) : (
                                        index + 1
                                    )}
                                    {step.hasErrors && !isActive && (
                                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-rose-500 rounded-full border-2 border-white dark:border-slate-800" />
                                    )}
                                </div>

                                {/* Step Info */}
                                <div className="flex-1 min-w-0 pt-1">
                                    <span
                                        className={clsx(
                                            'block font-semibold transition-colors',
                                            compact ? 'text-sm' : 'text-base',
                                            isActive &&
                                                'text-primary-600 dark:text-primary-400',
                                            isCompleted &&
                                                !isActive &&
                                                'text-emerald-600 dark:text-emerald-400',
                                            step.hasErrors &&
                                                !isActive &&
                                                'text-rose-600 dark:text-rose-400',
                                            !isActive &&
                                                !isCompleted &&
                                                !step.hasErrors &&
                                                'text-slate-600 dark:text-slate-400'
                                        )}
                                    >
                                        {step.title}
                                    </span>
                                    <span
                                        className={clsx(
                                            'block text-slate-500 dark:text-slate-400 mt-0.5',
                                            compact ? 'text-xs' : 'text-sm'
                                        )}
                                    >
                                        {step.description}
                                    </span>
                                </div>
                            </button>
                        )
                    })}
                </div>
            </div>
        )
    }

    // Horizontal (Top) Orientation — connector lines go circle-to-circle
    return (
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            {/* Steps row: circles connected by lines, labels below each circle */}
            <div className="flex items-start">
                {steps.map((step, index) => {
                    const isActive = index === currentStep
                    const isCompleted = step.isComplete
                    const isClickable =
                        onStepClick && (index < currentStep || isCompleted)
                    const prevCompleted =
                        index > 0 && steps[index - 1].isComplete

                    return (
                        <Fragment key={step.id}>
                            {/* Connector line between circles — sits at circle mid-height */}
                            {index > 0 && (
                                <div
                                    className="flex-1 flex items-center"
                                    style={{ paddingTop: '13px' }}
                                >
                                    <div
                                        className={clsx(
                                            'w-full h-px transition-colors duration-500',
                                            prevCompleted
                                                ? 'bg-primary-500 dark:bg-primary-500'
                                                : 'bg-slate-200 dark:bg-slate-600'
                                        )}
                                    />
                                </div>
                            )}

                            {/* Step button: circle + label */}
                            <button
                                type="button"
                                onClick={() =>
                                    isClickable && onStepClick(index)
                                }
                                disabled={!isClickable}
                                className={clsx(
                                    'flex flex-col items-center gap-1 shrink-0 group',
                                    isClickable
                                        ? 'cursor-pointer'
                                        : 'cursor-default'
                                )}
                            >
                                {/* Circle */}
                                <div
                                    className={clsx(
                                        'relative w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-300',
                                        isActive && [
                                            'bg-primary-600 text-white',
                                            'ring-2 ring-primary-200 dark:ring-primary-900',
                                        ],
                                        isCompleted &&
                                            !isActive &&
                                            'bg-emerald-500 text-white',
                                        step.hasErrors &&
                                            !isActive &&
                                            'bg-rose-500 text-white',
                                        !isActive &&
                                            !isCompleted &&
                                            !step.hasErrors && [
                                                'bg-slate-200 dark:bg-slate-600',
                                                'text-slate-500 dark:text-slate-400',
                                            ],
                                        isClickable &&
                                            'hover:ring-2 hover:ring-primary-300 dark:hover:ring-primary-700'
                                    )}
                                >
                                    {isCompleted && !isActive ? (
                                        <Check className="w-3.5 h-3.5" />
                                    ) : step.hasErrors && !isActive ? (
                                        <AlertCircle className="w-3.5 h-3.5" />
                                    ) : (
                                        index + 1
                                    )}
                                    {step.hasErrors && !isActive && (
                                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white dark:border-slate-800" />
                                    )}
                                </div>

                                {/* Label */}
                                <span
                                    className={clsx(
                                        'text-xs font-medium whitespace-nowrap transition-colors',
                                        isActive &&
                                            'text-primary-600 dark:text-primary-400',
                                        isCompleted &&
                                            !isActive &&
                                            'text-emerald-600 dark:text-emerald-400',
                                        step.hasErrors &&
                                            !isActive &&
                                            'text-rose-600 dark:text-rose-400',
                                        !isActive &&
                                            !isCompleted &&
                                            !step.hasErrors &&
                                            'text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {step.title}
                                </span>
                            </button>
                        </Fragment>
                    )
                })}
            </div>
        </div>
    )
}
