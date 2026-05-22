/**
 * StepIndicator - Progress indicator for AddProgramModal
 * Connector lines go circle-to-circle (no separate progress bar above)
 */
import { Fragment } from 'react'
import { clsx } from 'clsx'
import { AlertCircle, Check } from 'lucide-react'
import type { StepIndicatorProps } from '../../types'

export function StepIndicator({
    steps,
    currentStep,
    onStepClick,
}: StepIndicatorProps) {
    return (
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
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
                            {/* Connector line between circles */}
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

export default StepIndicator
