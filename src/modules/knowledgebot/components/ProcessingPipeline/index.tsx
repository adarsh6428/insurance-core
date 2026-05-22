/**
 * ProcessingPipeline - Step-by-step processing status visualization
 * Shows: Upload → Extract Text → Chunk → Generate Embeddings → Complete
 */
import React from 'react'
import { CheckCircle, Loader2, AlertCircle, Circle, Timer } from 'lucide-react'
import type { ProcessingStatus } from '@/modules/knowledgebot/types'

interface ProcessingPipelineProps {
    status: ProcessingStatus
    compact?: boolean
}

const STEPS = [
    'Upload',
    'Extract Text',
    'Chunk',
    'Generate Embeddings',
    'Complete',
] as const

const mapCurrentStep = (currentstep?: string): number => {
    if (!currentstep) return 0
    const step = currentstep.toLowerCase()
    if (step.includes('upload')) return 0
    if (step.includes('extract') || step.includes('text')) return 1
    if (step.includes('chunk')) return 2
    if (step.includes('embed') || step.includes('vector')) return 3
    if (step.includes('complete') || step.includes('done')) return 4
    return 0
}

const isTimeoutError = (msg?: string): boolean => {
    if (!msg) return false
    const lower = msg.toLowerCase()
    return (
        lower.includes('timed out') ||
        lower.includes('timeout') ||
        lower.includes('stale')
    )
}

export const ProcessingPipeline: React.FC<ProcessingPipelineProps> = ({
    status,
    compact = false,
}) => {
    const isFailed = status.status === 'failed'
    const isCompleted = status.status === 'completed'
    const isTimeout = isFailed && isTimeoutError(status.errormessage)
    const activeStepIndex = isCompleted
        ? STEPS.length
        : mapCurrentStep(status.currentstep)

    return (
        <div className="space-y-3">
            {/* Step indicators */}
            <div className={`flex items-center ${compact ? 'gap-1' : 'gap-2'}`}>
                {STEPS.map((step, idx) => {
                    const isActive =
                        idx === activeStepIndex && !isCompleted && !isFailed
                    const isDone = idx < activeStepIndex || isCompleted
                    const isFailedStep = isFailed && idx === activeStepIndex

                    return (
                        <React.Fragment key={step}>
                            {idx > 0 && (
                                <div
                                    className={`flex-1 h-0.5 rounded ${
                                        isDone
                                            ? 'bg-emerald-400 dark:bg-emerald-500'
                                            : isFailedStep
                                              ? 'bg-red-300 dark:bg-red-700'
                                              : 'bg-slate-200 dark:bg-slate-700'
                                    }`}
                                />
                            )}
                            <div className="flex flex-col items-center">
                                <div
                                    className={`flex items-center justify-center ${compact ? 'w-6 h-6' : 'w-8 h-8'} rounded-full transition-all ${
                                        isDone
                                            ? 'bg-emerald-100 dark:bg-emerald-900/40'
                                            : isActive
                                              ? 'bg-amber-100 dark:bg-amber-900/40'
                                              : isFailedStep
                                                ? 'bg-red-100 dark:bg-red-900/40'
                                                : 'bg-slate-100 dark:bg-slate-800'
                                    }`}
                                >
                                    {isDone ? (
                                        <CheckCircle
                                            className={`${compact ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5'} text-emerald-600 dark:text-emerald-400`}
                                        />
                                    ) : isActive ? (
                                        <Loader2
                                            className={`${compact ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5'} text-amber-600 dark:text-amber-400 animate-spin`}
                                        />
                                    ) : isFailedStep && isTimeout ? (
                                        <Timer
                                            className={`${compact ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5'} text-amber-600 dark:text-amber-400`}
                                        />
                                    ) : isFailedStep ? (
                                        <AlertCircle
                                            className={`${compact ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5'} text-red-600 dark:text-red-400`}
                                        />
                                    ) : (
                                        <Circle
                                            className={`${compact ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5'} text-slate-400 dark:text-slate-500`}
                                        />
                                    )}
                                </div>
                                {!compact && (
                                    <span
                                        className={`text-2xs mt-1 font-medium text-center whitespace-nowrap ${
                                            isDone
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : isActive
                                                  ? 'text-amber-600 dark:text-amber-400'
                                                  : isFailedStep
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-slate-400 dark:text-slate-500'
                                        }`}
                                    >
                                        {step}
                                    </span>
                                )}
                            </div>
                        </React.Fragment>
                    )
                })}
            </div>

            {/* Progress bar within current step */}
            {!isCompleted && !isFailed && status.progress > 0 && (
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-linear-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                        style={{ width: `${status.progress}%` }}
                    />
                </div>
            )}

            {/* Error message */}
            {isFailed && status.errormessage && (
                <div
                    className={`flex items-start gap-2 p-3 border rounded-lg ${
                        isTimeout
                            ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50'
                            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50'
                    }`}
                >
                    {isTimeout ? (
                        <Timer className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    )}
                    <p
                        className={`text-xs ${isTimeout ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400'}`}
                    >
                        {status.errormessage}
                    </p>
                </div>
            )}
        </div>
    )
}

export default ProcessingPipeline
