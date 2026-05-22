/**
 * Premium Step Progress Bar Component
 * Fluid animations, sophisticated visual hierarchy, and refined interactions
 * Optimized with React.memo to prevent unnecessary re-renders
 */
import React, { useCallback } from 'react'
import { Check, LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'

/**
 * Step categories for organizing wizard flow:
 * - data: Data collection steps (shown in progress bar)
 * - process: Processing steps like Review, Payment (hidden from progress bar)
 * - completion: Final completion step (hidden from progress bar)
 */
export type StepCategory = 'data' | 'review' | 'process' | 'completion'

export interface StepDefinition {
    id: number
    name: string
    /** Unique key for component lookup (language-agnostic) */
    key?: string
    icon?: LucideIcon
    description?: string
    /** Step category - defaults to 'data' if not specified */
    category?: StepCategory
    /**
     * ProductConfig sections this step owns (for partial saves).
     * Fields with keywordsection matching these values belong to this step.
     * If empty/undefined, step saves all data (full save).
     */
    sections?: string[]
    /**
     * Sub-steps within this step (e.g., tabs like ['coverage', 'fund', 'riders']).
     * If defined, Next/Previous buttons will navigate through these first before
     * moving to the next/previous wizard step.
     * The wizard passes activeSubStep index to renderStep for tab control.
     */
    subSteps?: string[]
    /**
     * Map of sub-step names to their ProductConfig sections.
     * Used for per-tab validation when navigating between sub-steps.
     * Example: { coverage: ['COVERAGESECTION'], fund: ['FUNDSTRATEGY'], riders: ['RIDERS'] }
     */
    subStepSections?: Record<string, string[]>
}

interface StepProgressBarProps {
    steps: StepDefinition[]
    currentStep: number
    onStepClick?: (stepId: number) => void
    variant?: 'numbered' | 'icons' | 'minimal'
    allowForwardNavigation?: boolean
}

const StepProgressBarComponent: React.FC<StepProgressBarProps> = ({
    steps,
    currentStep,
    onStepClick,
    variant = 'numbered',
    allowForwardNavigation = false,
}) => {
    // Memoize callbacks to prevent unnecessary re-renders
    const handleStepClick = useCallback(
        (stepId: number) => {
            if (!onStepClick) return
            if (stepId < currentStep || allowForwardNavigation) {
                onStepClick(stepId)
            }
        },
        [onStepClick, currentStep, allowForwardNavigation]
    )

    const getStepState = useCallback(
        (stepId: number) => {
            if (stepId < currentStep) return 'completed'
            if (stepId === currentStep) return 'active'
            return 'pending'
        },
        [currentStep]
    )

    // Minimal variant - compact pills
    if (variant === 'minimal') {
        return (
            <div className="bg-white/80 dark:bg-slate-800 backdrop-blur-xs border-b border-slate-200/60 dark:border-slate-700/60 px-4 md:px-6 py-3">
                <div className="flex items-center justify-center gap-2">
                    {steps.map((step) => {
                        const state = getStepState(step.id)
                        const canClick =
                            step.id < currentStep || allowForwardNavigation

                        return (
                            <React.Fragment key={step.id}>
                                <button
                                    onClick={() => handleStepClick(step.id)}
                                    disabled={!canClick}
                                    className={clsx(
                                        'w-2.5 h-2.5 rounded-full transition-all duration-300',
                                        state === 'active' &&
                                            'w-8 bg-primary-500 dark:bg-primary-400 shadow-md shadow-primary-500-30',
                                        state === 'completed' &&
                                            'bg-emerald-500 dark:bg-emerald-400',
                                        state === 'pending' &&
                                            'bg-slate-200 dark:bg-slate-600',
                                        canClick &&
                                            'cursor-pointer hover:scale-125',
                                        !canClick && 'cursor-default'
                                    )}
                                    aria-label={step.name}
                                />
                            </React.Fragment>
                        )
                    })}
                </div>
            </div>
        )
    }

    // Icons variant - adapts based on step count
    if (variant === 'icons') {
        const isCompact = steps.length > 5 // Use compact mode for 6+ steps

        // Compact mode for many steps - evenly distributed across full width
        if (isCompact) {
            return (
                <div className="bg-white/90 dark:bg-slate-800 backdrop-blur-xs border-b border-slate-200/60 dark:border-slate-700/60 px-2 py-2.5">
                    <div className="overflow-x-auto scrollbar-hide">
                        <div className="flex items-center justify-between px-2">
                            {steps.map((step, index) => {
                                const StepIcon = step.icon
                                const state = getStepState(step.id)
                                const canClick =
                                    step.id < currentStep ||
                                    allowForwardNavigation

                                return (
                                    <React.Fragment key={step.id}>
                                        <button
                                            onClick={() =>
                                                handleStepClick(step.id)
                                            }
                                            disabled={!canClick}
                                            className={clsx(
                                                'flex items-center gap-1.5 px-2 py-1.5 rounded-md',
                                                'transition-all duration-200 ease-out',
                                                'group shrink-0',
                                                state === 'active' && [
                                                    'bg-primary-100 dark:bg-slate-700',
                                                    'text-primary-700 dark:text-primary-300',
                                                ],
                                                state === 'completed' && [
                                                    'text-emerald-600 dark:text-emerald-400',
                                                    'hover:bg-emerald-50 dark:hover:bg-slate-700',
                                                ],
                                                state === 'pending' && [
                                                    'text-slate-400 dark:text-slate-500',
                                                ],
                                                canClick && 'cursor-pointer',
                                                !canClick && 'cursor-default'
                                            )}
                                        >
                                            {/* Small icon */}
                                            <div
                                                className={clsx(
                                                    'w-5 h-5 rounded flex items-center justify-center shrink-0',
                                                    'transition-all duration-200',
                                                    state === 'active' &&
                                                        'bg-primary-500 dark:bg-primary-600 text-white',
                                                    state === 'completed' &&
                                                        'bg-emerald-500 dark:bg-emerald-600 text-white',
                                                    state === 'pending' &&
                                                        'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500'
                                                )}
                                            >
                                                {state === 'completed' ? (
                                                    <Check
                                                        className="w-3 h-3"
                                                        strokeWidth={3}
                                                    />
                                                ) : StepIcon ? (
                                                    <StepIcon className="w-3 h-3" />
                                                ) : (
                                                    <span className="text-[10px] font-bold">
                                                        {step.id}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Step name - show abbreviated on mobile, full on larger */}
                                            <span
                                                className={clsx(
                                                    'text-xs font-medium whitespace-nowrap',
                                                    state === 'active' &&
                                                        'font-semibold'
                                                )}
                                            >
                                                {step.name}
                                            </span>
                                        </button>

                                        {/* Flexible connector */}
                                        {index < steps.length - 1 && (
                                            <div
                                                className={clsx(
                                                    'flex-1 min-w-2 max-w-16 h-px',
                                                    'transition-all duration-300',
                                                    state === 'completed'
                                                        ? 'bg-emerald-400 dark:bg-emerald-500'
                                                        : 'bg-slate-200 dark:bg-slate-600'
                                                )}
                                            />
                                        )}
                                    </React.Fragment>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )
        }

        // Expanded mode for fewer steps - show all step names
        return (
            <div className="bg-white/90 dark:bg-slate-800 backdrop-blur-xs border-b border-slate-200/60 dark:border-slate-700/60 px-4 py-3">
                <div className="flex items-center justify-center gap-2">
                    {steps.map((step, index) => {
                        const StepIcon = step.icon
                        const state = getStepState(step.id)
                        const canClick =
                            step.id < currentStep || allowForwardNavigation

                        return (
                            <React.Fragment key={step.id}>
                                <button
                                    onClick={() => handleStepClick(step.id)}
                                    disabled={!canClick}
                                    className={clsx(
                                        'flex items-center gap-2 px-3 py-2 rounded-lg',
                                        'transition-all duration-300 ease-out',
                                        'group',
                                        state === 'active' && [
                                            'bg-primary-50 dark:bg-slate-700',
                                            'text-primary-700 dark:text-primary-300',
                                            'border border-primary-200 dark:border-primary-700',
                                        ],
                                        state === 'completed' && [
                                            'bg-emerald-50 dark:bg-slate-700 text-emerald-700 dark:text-emerald-300',
                                            'hover:bg-emerald-100 dark:hover:bg-slate-600',
                                        ],
                                        state === 'pending' && [
                                            'text-slate-400 dark:text-slate-500',
                                        ],
                                        canClick && 'cursor-pointer',
                                        !canClick && 'cursor-default'
                                    )}
                                >
                                    {/* Step icon */}
                                    <div
                                        className={clsx(
                                            'w-7 h-7 rounded-lg flex items-center justify-center',
                                            'transition-all duration-300',
                                            state === 'active' &&
                                                'bg-primary-500 dark:bg-primary-600 text-white',
                                            state === 'completed' &&
                                                'bg-emerald-500 dark:bg-emerald-600 text-white',
                                            state === 'pending' &&
                                                'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500',
                                            'group-hover:scale-105'
                                        )}
                                    >
                                        {state === 'completed' ? (
                                            <Check
                                                className="w-4 h-4"
                                                strokeWidth={3}
                                            />
                                        ) : StepIcon ? (
                                            <StepIcon className="w-4 h-4" />
                                        ) : (
                                            <span className="text-xs font-bold">
                                                {step.id}
                                            </span>
                                        )}
                                    </div>

                                    {/* Step name */}
                                    <span className="text-sm font-medium whitespace-nowrap">
                                        {step.name}
                                    </span>
                                </button>

                                {/* Connector */}
                                {index < steps.length - 1 && (
                                    <div
                                        className={clsx(
                                            'w-8 h-0.5 rounded-full',
                                            'transition-all duration-500',
                                            state === 'completed'
                                                ? 'bg-emerald-400 dark:bg-emerald-500'
                                                : 'bg-slate-200 dark:bg-slate-600'
                                        )}
                                    />
                                )}
                            </React.Fragment>
                        )
                    })}
                </div>
            </div>
        )
    }

    // Default: numbered variant with sophisticated design
    return (
        <div className="bg-linear-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800 border-b border-slate-200/60 px-4 md:px-8 py-5 md:py-6">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between">
                    {steps.map((step, index) => {
                        const state = getStepState(step.id)
                        const canClick =
                            step.id < currentStep || allowForwardNavigation

                        return (
                            <React.Fragment key={step.id}>
                                {/* Step */}
                                <div className="flex flex-col items-center relative group">
                                    {/* Step indicator */}
                                    <button
                                        onClick={() => handleStepClick(step.id)}
                                        disabled={!canClick}
                                        className={clsx(
                                            'relative w-10 h-10 md:w-12 md:h-12 rounded-xl',
                                            'flex items-center justify-center',
                                            'transition-all duration-300 ease-out',
                                            'font-bold text-sm md:text-base',
                                            state === 'active' && [
                                                'bg-secondary-500 dark:bg-secondary-400',
                                                'text-white shadow-lg shadow-secondary-500-30',
                                                'scale-110',
                                            ],
                                            state === 'completed' && [
                                                'bg-linear-to-br from-emerald-500 to-emerald-600',
                                                'text-white shadow-md shadow-emerald-500/20',
                                            ],
                                            state === 'pending' && [
                                                'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500',
                                                'border-2 border-slate-200 dark:border-slate-600',
                                            ],
                                            canClick &&
                                                'cursor-pointer hover:scale-105',
                                            !canClick && 'cursor-default'
                                        )}
                                    >
                                        {state === 'completed' ? (
                                            <Check
                                                className="w-5 h-5 md:w-6 md:h-6"
                                                strokeWidth={3}
                                            />
                                        ) : (
                                            step.id
                                        )}

                                        {/* Active pulse ring */}
                                        {state === 'active' && (
                                            <span className="absolute inset-0 rounded-xl animate-ping bg-secondary-400-30" />
                                        )}
                                    </button>

                                    {/* Step label */}
                                    <div className="mt-3 text-center">
                                        <p
                                            className={clsx(
                                                'text-xs md:text-sm font-medium transition-colors duration-200',
                                                'max-w-[80px] md:max-w-[100px] leading-tight',
                                                state === 'active' &&
                                                    'text-secondary-700 dark:text-secondary-400',
                                                state === 'completed' &&
                                                    'text-emerald-700 dark:text-emerald-400',
                                                state === 'pending' &&
                                                    'text-slate-400 dark:text-slate-500'
                                            )}
                                        >
                                            {step.name}
                                        </p>
                                    </div>
                                </div>

                                {/* Connector line */}
                                {index < steps.length - 1 && (
                                    <div className="flex-1 mx-2 md:mx-4 h-1 relative -mt-6 md:-mt-8">
                                        {/* Background track */}
                                        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-700 rounded-full" />

                                        {/* Progress fill */}
                                        <div
                                            className={clsx(
                                                'absolute inset-y-0 left-0 rounded-full',
                                                'transition-all duration-500 ease-out',
                                                state === 'completed'
                                                    ? 'bg-linear-to-r from-emerald-500 to-emerald-400 w-full'
                                                    : 'w-0'
                                            )}
                                        />

                                        {/* Animated progress for active step */}
                                        {state === 'active' && (
                                            <div
                                                className={clsx(
                                                    'absolute inset-y-0 left-0 rounded-full',
                                                    'bg-secondary-400 dark:bg-secondary-500',
                                                    'w-1/2',
                                                    'animate-pulse'
                                                )}
                                            />
                                        )}
                                    </div>
                                )}
                            </React.Fragment>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

// Memoize to prevent re-renders when props haven't changed
export const StepProgressBar = React.memo(
    StepProgressBarComponent,
    (prevProps, nextProps) => {
        return (
            prevProps.currentStep === nextProps.currentStep &&
            prevProps.variant === nextProps.variant &&
            prevProps.allowForwardNavigation ===
                nextProps.allowForwardNavigation &&
            prevProps.steps.length === nextProps.steps.length
        )
    }
)

StepProgressBar.displayName = 'StepProgressBar'

export default StepProgressBar
