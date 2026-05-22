/**
 * StepIndicator - Premium step wizard indicator
 *
 * Design: Refined fintech aesthetic with smooth transitions
 * Features:
 * - Default: Horizontal layout with connecting line through steps
 * - Bar: Top progress bar with detached steps text (variant="bar")
 * - Card: Accordion-style cards with expandable step content (viewMode="card")
 */
import {
    Fragment,
    memo,
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FC,
    type ReactNode,
} from 'react'
import { clsx } from 'clsx'
import { Check, ListOrdered, LayoutGrid } from 'lucide-react'
import type { Step, StepIndicatorProps } from '@/types/stepIndicator.types'
import { Button, IconButton } from './Button'
import { Badge } from './Badge'
import { AccordionItem } from './Accordion'

// ── Shared state type ──
type StepState = 'completed' | 'current' | 'upcoming'

// ── State → color mappings (single source of truth) ──
const circleStyles: Record<StepState, string> = {
    completed: 'bg-emerald-500 border-emerald-500 text-white shadow-xs',
    current: clsx(
        'bg-primary-600 border-primary-600 text-white',
        'ring-4 ring-primary-100 dark:ring-primary-900/40',
        'shadow-md shadow-primary-500/20'
    ),
    upcoming: clsx(
        'bg-white dark:bg-slate-800',
        'border-slate-300 dark:border-slate-600',
        'text-slate-400 dark:text-slate-500'
    ),
}

const labelStyles: Record<StepState, string> = {
    completed: 'text-emerald-600 dark:text-emerald-400',
    current: 'text-primary-600 dark:text-primary-400',
    upcoming: 'text-slate-400 dark:text-slate-500',
}

const cardBorderStyles: Record<StepState, string> = {
    current:
        'ring-2 ring-primary-500/40 dark:ring-primary-400/30 border-primary-200 dark:border-primary-700 shadow-xs shadow-primary-500/5',
    completed: 'border-emerald-200 dark:border-emerald-800/60',
    upcoming: 'border-slate-200 dark:border-slate-700',
}

const cardHeaderBgStyles: Record<StepState, string> = {
    current: 'bg-primary-50/80 dark:bg-primary-900/20',
    completed: 'bg-emerald-50/40 dark:bg-emerald-900/10',
    upcoming: 'bg-slate-50/50 dark:bg-slate-800/50',
}

// ══════════════════════════════════════════════
// Shared sub-components
// ══════════════════════════════════════════════

/** Unified step circle rendered identically in every layout mode */
const StepCircle: FC<{
    index: number
    state: StepState
    compact?: boolean
    icon?: ReactNode
    image?: string
    imageAlt?: string
    className?: string
}> = ({ index, state, compact, icon, image, imageAlt, className }) => (
    <div
        className={clsx(
            'rounded-full flex items-center justify-center shrink-0',
            'border-2 font-bold transition-all duration-300 overflow-hidden',
            compact ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm',
            circleStyles[state],
            className
        )}
    >
        {state === 'completed' ? (
            <Check
                className={clsx(compact ? 'w-4 h-4' : 'w-5 h-5')}
                strokeWidth={2.5}
            />
        ) : icon ? (
            icon
        ) : image ? (
            <img
                src={image}
                alt={imageAlt}
                className="w-full h-full object-cover"
            />
        ) : (
            <span>{index + 1}</span>
        )}
    </div>
)

/** Unified step label used in horizontal / vertical stepper modes */
const StepLabel: FC<{
    label: string
    description?: string
    state: StepState
    compact?: boolean
}> = ({ label, description, state, compact }) => (
    <div
        className={clsx(
            'mt-2 px-1 text-center transition-colors duration-200',
            compact ? 'max-w-20' : 'max-w-28'
        )}
    >
        <span
            className={clsx(
                'block font-semibold uppercase tracking-wide',
                'text-xs',
                labelStyles[state]
            )}
        >
            {label}
        </span>
        {!compact && description && (
            <span
                className={clsx(
                    'block mt-0.5 text-xs leading-tight',
                    state === 'upcoming'
                        ? 'text-slate-400 dark:text-slate-500'
                        : 'text-slate-500 dark:text-slate-400'
                )}
            >
                {description}
            </span>
        )}
    </div>
)

// ══════════════════════════════════════════════
// Main component
// ══════════════════════════════════════════════

export const StepIndicator: FC<StepIndicatorProps> = memo(
    ({
        steps,
        currentStep,
        onStepClick,
        restrictNavigation = true,
        visitedSteps = [],
        compact = false,
        className,
        variant = 'default',
        orientation = 'horizontal',
        showViewToggle = false,
        viewMode = 'stepper',
        onViewModeChange,
        stepIcons,
        renderStepContent,
        renderStepFooter,
    }) => {
        const currentIndex = useMemo(
            () => steps.findIndex((s) => s.id === currentStep),
            [steps, currentStep]
        )

        // ── Effective view mode & resolved layout key (needed by getEffectiveState) ──
        const effectiveViewMode = showViewToggle ? viewMode : 'stepper'

        const layout =
            effectiveViewMode === 'card'
                ? ('card' as const)
                : orientation === 'vertical'
                  ? ('vertical' as const)
                  : variant

        // ── Unified state resolver ──
        const getEffectiveState = useCallback(
            (index: number, step: Step): StepState => {
                if (index === currentIndex) return 'current'
                // Card mode: only explicit isComplete counts (no index-based completion)
                if (layout === 'card')
                    return step.isComplete === true ? 'completed' : 'upcoming'
                // Stepper modes: isComplete prop wins, otherwise index-based
                if (step.isComplete === true || index < currentIndex)
                    return 'completed'
                return 'upcoming'
            },
            [currentIndex, layout]
        )

        const canClick = useCallback(
            (index: number): boolean => {
                if (!onStepClick) return false
                if (!restrictNavigation) return true

                const step = steps[index]
                if (step.isComplete) return true
                if (visitedSteps.includes(step.id)) return true

                return index <= currentIndex
            },
            [onStepClick, restrictNavigation, steps, visitedSteps, currentIndex]
        )

        // ── Accordion state (for card mode) ──
        const [expandedSteps, setExpandedSteps] = useState<Set<string>>(
            () => new Set([currentStep])
        )

        useEffect(() => {
            if (viewMode === 'card') {
                setExpandedSteps(new Set([currentStep]))
            }
        }, [currentStep, viewMode])

        const toggleExpanded = useCallback((stepId: string) => {
            setExpandedSteps((prev) => {
                if (prev.has(stepId)) {
                    return new Set<string>()
                }
                return new Set([stepId])
            })
        }, [])

        const progressPercentage = (currentIndex / (steps.length - 1)) * 100

        // ── Toggle UI ──
        const renderToggle = () => {
            if (!showViewToggle) return null
            return (
                <div className="flex justify-end mb-3">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-0.5">
                        <IconButton
                            icon={<ListOrdered />}
                            aria-label="Stepper view"
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewModeChange?.('stepper')}
                            className={clsx(
                                'rounded-md! transition-all duration-200',
                                effectiveViewMode === 'stepper'
                                    ? 'bg-white! dark:bg-slate-700! text-primary-600! dark:text-primary-400! shadow-xs'
                                    : 'text-slate-400! dark:text-slate-500! hover:text-slate-600! dark:hover:text-slate-300! hover:bg-transparent!'
                            )}
                        />
                        <IconButton
                            icon={<LayoutGrid />}
                            aria-label="Card view"
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewModeChange?.('card')}
                            className={clsx(
                                'rounded-md! transition-all duration-200',
                                effectiveViewMode === 'card'
                                    ? 'bg-white! dark:bg-slate-700! text-primary-600! dark:text-primary-400! shadow-xs'
                                    : 'text-slate-400! dark:text-slate-500! hover:text-slate-600! dark:hover:text-slate-300! hover:bg-transparent!'
                            )}
                        />
                    </div>
                </div>
            )
        }

        return (
            <div
                className={clsx(
                    layout === 'vertical' && 'flex flex-col gap-2',
                    layout !== 'vertical' && layout !== 'card' && 'relative',
                    className
                )}
            >
                {renderToggle()}

                {(() => {
                    switch (layout) {
                        // ══════════════════════════════════════════════
                        // CARD / ACCORDION MODE
                        // ══════════════════════════════════════════════
                        case 'card':
                            return (
                                <div className="flex flex-col gap-3">
                                    {steps.map((step, index) => {
                                        const state = getEffectiveState(
                                            index,
                                            step
                                        )
                                        const clickable = canClick(index)

                                        return (
                                            <AccordionItem
                                                key={step.id}
                                                id={step.id}
                                                isOpen={expandedSteps.has(
                                                    step.id
                                                )}
                                                onToggle={() => {
                                                    toggleExpanded(step.id)
                                                    if (clickable)
                                                        onStepClick?.(step.id)
                                                }}
                                                className={clsx(
                                                    'rounded-xl border transition-all duration-200 overflow-hidden',
                                                    cardBorderStyles[state],
                                                    !clickable && 'opacity-60'
                                                )}
                                                headerClassName={clsx(
                                                    'gap-3 px-4 py-3 transition-colors duration-200',
                                                    cardHeaderBgStyles[state],
                                                    !clickable
                                                        ? 'cursor-not-allowed!'
                                                        : ''
                                                )}
                                                header={
                                                    <div className="flex items-center gap-3">
                                                        <StepCircle
                                                            index={index}
                                                            state={state}
                                                            compact
                                                            icon={
                                                                stepIcons?.[
                                                                    step.id
                                                                ]
                                                            }
                                                            image={step.image}
                                                            imageAlt={
                                                                step.label
                                                            }
                                                        />

                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-2">
                                                                <span
                                                                    className={clsx(
                                                                        'text-xs font-semibold uppercase tracking-wider',
                                                                        labelStyles[
                                                                            state
                                                                        ]
                                                                    )}
                                                                >
                                                                    Step{' '}
                                                                    {index + 1}
                                                                </span>
                                                                {state ===
                                                                    'completed' && (
                                                                    <Badge
                                                                        variant="success"
                                                                        size="xs"
                                                                    >
                                                                        Done
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <p
                                                                className={clsx(
                                                                    'text-sm truncate mt-0.5',
                                                                    state ===
                                                                        'current'
                                                                        ? 'text-slate-800 dark:text-slate-100 font-medium'
                                                                        : 'text-slate-600 dark:text-slate-300'
                                                                )}
                                                            >
                                                                {step.label}
                                                            </p>
                                                        </div>
                                                    </div>
                                                }
                                            >
                                                <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                                                    {renderStepContent?.(
                                                        step.id
                                                    )}
                                                </div>
                                                {renderStepFooter && (
                                                    <div className="px-4 pb-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                                                        {renderStepFooter(
                                                            step.id
                                                        )}
                                                    </div>
                                                )}
                                            </AccordionItem>
                                        )
                                    })}
                                </div>
                            )

                        // ══════════════════════════════════════════════
                        // VERTICAL STEPPER
                        // ══════════════════════════════════════════════
                        case 'vertical':
                            return (
                                <>
                                    {steps.map((step, index) => {
                                        const state = getEffectiveState(
                                            index,
                                            step
                                        )
                                        const clickable = canClick(index)

                                        return (
                                            <div
                                                key={step.id}
                                                className="relative"
                                            >
                                                <Button
                                                    onClick={() =>
                                                        clickable &&
                                                        onStepClick?.(step.id)
                                                    }
                                                    disabled={!clickable}
                                                    className={clsx(
                                                        'relative w-full text-left group transition-all duration-500 rounded-xl p-3 flex items-center gap-3',
                                                        state === 'current'
                                                            ? 'bg-white dark:bg-slate-800 shadow-lg dark:shadow-none border border-primary-100 dark:border-primary-900/30 font-medium z-10'
                                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 border border-transparent',
                                                        clickable
                                                            ? 'cursor-pointer'
                                                            : 'cursor-default'
                                                    )}
                                                >
                                                    <StepCircle
                                                        index={index}
                                                        state={state}
                                                        icon={
                                                            stepIcons?.[step.id]
                                                        }
                                                        image={step.image}
                                                        imageAlt={step.label}
                                                        className={
                                                            clickable &&
                                                            state === 'upcoming'
                                                                ? 'group-hover:border-primary-200'
                                                                : undefined
                                                        }
                                                    />

                                                    <div className="flex flex-col flex-1 min-w-0 font-display">
                                                        <span
                                                            className={clsx(
                                                                'text-xs font-bold uppercase tracking-wider transition-colors duration-300',
                                                                labelStyles[
                                                                    state
                                                                ]
                                                            )}
                                                        >
                                                            {step.label}
                                                        </span>
                                                        {step.description ? (
                                                            <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold truncate mt-0.5">
                                                                {
                                                                    step.description
                                                                }
                                                            </span>
                                                        ) : null}
                                                    </div>

                                                    {state === 'current' ? (
                                                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-500 rounded-l-full" />
                                                    ) : null}
                                                </Button>

                                                {index < steps.length - 1 ? (
                                                    <div className="flex justify-start pl-8">
                                                        <div
                                                            className={clsx(
                                                                'w-0.5 h-4 ml-[calc(1.25rem-0.125rem)]',
                                                                state ===
                                                                    'completed'
                                                                    ? 'bg-emerald-500/20'
                                                                    : 'bg-slate-100 dark:bg-slate-800/60'
                                                            )}
                                                        />
                                                    </div>
                                                ) : null}
                                            </div>
                                        )
                                    })}
                                </>
                            )

                        // ══════════════════════════════════════════════
                        // BAR VARIANT (horizontal)
                        // ══════════════════════════════════════════════
                        case 'bar':
                            return (
                                <div
                                    className={clsx(
                                        'flex items-start w-full',
                                        showViewToggle && 'pt-0'
                                    )}
                                >
                                    {steps.map((step, index) => {
                                        const state = getEffectiveState(
                                            index,
                                            step
                                        )
                                        const clickable = canClick(index)

                                        return (
                                            <Fragment key={step.id}>
                                                {index > 0 ? (
                                                    <div
                                                        className={clsx(
                                                            'flex-1 h-[2px] rounded-full transition-colors duration-500 ease-out',
                                                            compact
                                                                ? 'mt-4'
                                                                : 'mt-5',
                                                            getEffectiveState(
                                                                index - 1,
                                                                steps[index - 1]
                                                            ) === 'completed'
                                                                ? 'bg-emerald-500'
                                                                : 'bg-slate-200 dark:bg-slate-700'
                                                        )}
                                                    />
                                                ) : null}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        clickable &&
                                                        onStepClick?.(step.id)
                                                    }
                                                    disabled={!clickable}
                                                    className={clsx(
                                                        'flex flex-col items-center group shrink-0',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg',
                                                        clickable
                                                            ? 'cursor-pointer'
                                                            : 'cursor-default'
                                                    )}
                                                >
                                                    <StepCircle
                                                        index={index}
                                                        state={state}
                                                        compact={compact}
                                                        icon={
                                                            stepIcons?.[step.id]
                                                        }
                                                        image={step.image}
                                                        imageAlt={step.label}
                                                    />
                                                    <StepLabel
                                                        label={step.label}
                                                        state={state}
                                                        compact={compact}
                                                    />
                                                </button>
                                            </Fragment>
                                        )
                                    })}
                                </div>
                            )

                        // ══════════════════════════════════════════════
                        // DEFAULT VARIANT (horizontal)
                        // ══════════════════════════════════════════════
                        case 'default':
                        default:
                            return (
                                <>
                                    {/* Background connector line */}
                                    <div
                                        className={clsx(
                                            'absolute top-1/2 left-0 right-0 h-0.5 -translate-y-1/2',
                                            'bg-slate-200 dark:bg-slate-700'
                                        )}
                                        aria-hidden="true"
                                    />

                                    {/* Progress fill */}
                                    <div
                                        className={clsx(
                                            'absolute top-1/2 left-0 h-0.5 -translate-y-1/2',
                                            'bg-linear-to-r from-emerald-500 to-emerald-600',
                                            'dark:from-emerald-400 dark:to-emerald-500',
                                            'transition-all duration-500 ease-out'
                                        )}
                                        style={{
                                            width: `${progressPercentage}%`,
                                        }}
                                        aria-hidden="true"
                                    />

                                    {/* Steps */}
                                    <div className="relative flex justify-between">
                                        {steps.map((step, index) => {
                                            const state = getEffectiveState(
                                                index,
                                                step
                                            )
                                            const clickable = canClick(index)

                                            return (
                                                <button
                                                    key={step.id}
                                                    type="button"
                                                    onClick={() =>
                                                        clickable &&
                                                        onStepClick?.(step.id)
                                                    }
                                                    disabled={!clickable}
                                                    className={clsx(
                                                        'group flex flex-col items-center',
                                                        'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500',
                                                        'focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900',
                                                        'rounded-lg',
                                                        clickable
                                                            ? 'cursor-pointer'
                                                            : 'cursor-default'
                                                    )}
                                                >
                                                    <StepCircle
                                                        index={index}
                                                        state={state}
                                                        compact={compact}
                                                        icon={
                                                            stepIcons?.[step.id]
                                                        }
                                                        image={step.image}
                                                        imageAlt={step.label}
                                                        className={
                                                            clickable &&
                                                            state !== 'current'
                                                                ? 'group-hover:scale-105 group-hover:shadow-md'
                                                                : undefined
                                                        }
                                                    />
                                                    <StepLabel
                                                        label={step.label}
                                                        description={
                                                            step.description
                                                        }
                                                        state={state}
                                                        compact={compact}
                                                    />
                                                </button>
                                            )
                                        })}
                                    </div>
                                </>
                            )
                    }
                })()}
            </div>
        )
    }
)

export default StepIndicator
