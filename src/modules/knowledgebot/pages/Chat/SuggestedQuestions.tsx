/**
 * SuggestedQuestions - Smart follow-up and suggestion chips with improved UX
 * Shows initial suggestions or context-aware follow-ups after AI responses
 */
import React from 'react'
import {
    Sparkles,
    HelpCircle,
    ArrowRight,
    Lightbulb,
    Loader2,
} from 'lucide-react'
import { clsx } from 'clsx'

interface SuggestedQuestionsProps {
    suggestions: string[]
    followUps: string[]
    onSelect: (text: string) => void
    disabled?: boolean
    isLoading?: boolean
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
    suggestions,
    followUps,
    onSelect,
    disabled = false,
    isLoading = false,
}) => {
    const displayItems = followUps.length > 0 ? followUps : suggestions
    const isFollowUp = followUps.length > 0

    // Don't render if no items and not loading
    if (displayItems.length === 0 && !isLoading) return null

    // Show loading skeleton while fetching suggestions (only for initial load, not follow-ups)
    if (isLoading && !isFollowUp && displayItems.length === 0) {
        return (
            <div className="px-3 py-2 border-t border-slate-200/60 dark:border-slate-700/60 bg-slate-50/30 dark:bg-slate-900/30">
                <div className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 text-violet-500 animate-spin shrink-0" />
                    <div className="flex gap-2 overflow-hidden">
                        {[1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-7 w-32 rounded-full bg-slate-200/50 dark:bg-slate-700/50 animate-pulse shrink-0"
                            />
                        ))}
                    </div>
                </div>
            </div>
        )
    }

    if (displayItems.length === 0) return null

    return (
        <div
            className={clsx(
                'px-3 py-2 border-t transition-all duration-300',
                isFollowUp
                    ? 'bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200/40 dark:border-emerald-800/30'
                    : 'bg-slate-50/30 dark:bg-slate-900/30 border-slate-200/60 dark:border-slate-700/60'
            )}
        >
            {/* Wrapping chips */}
            <div className="flex items-start gap-2 flex-wrap">
                {/* Label */}
                <div
                    className={clsx(
                        'flex items-center gap-1 shrink-0 mt-1.5',
                        isFollowUp
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-violet-600 dark:text-violet-400'
                    )}
                >
                    {isFollowUp ? (
                        <Lightbulb className="w-3.5 h-3.5" />
                    ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                    )}
                </div>

                {/* Question Chips */}
                {displayItems.slice(0, 4).map((item, idx) => (
                    <button
                        key={idx}
                        onClick={() => onSelect(item)}
                        disabled={disabled}
                        className={clsx(
                            'group flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                            'disabled:opacity-50 disabled:cursor-not-allowed',
                            isFollowUp
                                ? 'bg-white dark:bg-slate-800 border border-emerald-200/60 dark:border-emerald-700/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 hover:border-emerald-400 dark:hover:border-emerald-500'
                                : 'bg-white dark:bg-slate-800 border border-violet-200/60 dark:border-violet-700/40 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-900/30 hover:border-violet-400 dark:hover:border-violet-500'
                        )}
                    >
                        <HelpCircle className="w-3 h-3 shrink-0" />
                        <span>{item}</span>
                        <ArrowRight className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                ))}
            </div>
        </div>
    )
}

export default SuggestedQuestions
