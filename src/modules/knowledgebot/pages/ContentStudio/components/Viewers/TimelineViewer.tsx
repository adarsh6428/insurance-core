/**
 * TimelineViewer - Vertical timeline with events
 * Features: Date badges, importance indicators, categories
 */
import React from 'react'
import type { Timeline } from '../../../../types'

interface TimelineViewerProps {
    data: Timeline
}

const IMPORTANCE_COLORS = {
    low: 'bg-slate-400',
    medium: 'bg-amber-500',
    high: 'bg-red-500',
} as const

export const TimelineViewer: React.FC<TimelineViewerProps> = ({ data }) => {
    return (
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {data.description && (
                <p className="text-sm text-slate-600 dark:text-slate-400 pb-4 border-b border-slate-200 dark:border-slate-700">
                    {data.description}
                </p>
            )}

            <div className="relative pl-6">
                {/* Vertical line */}
                <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-linear-to-b from-amber-400 via-orange-400 to-amber-400" />

                <div className="space-y-6">
                    {data.events
                        .sort((a, b) => a.order - b.order)
                        .map((event) => (
                            <div key={event.id} className="relative">
                                {/* Dot */}
                                <div
                                    className={`absolute -left-4 top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-800 ${
                                        IMPORTANCE_COLORS[
                                            event.importance || 'medium'
                                        ]
                                    }`}
                                />

                                <div className="ml-2">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-mono text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded">
                                            {event.date}
                                        </span>
                                        {event.category && (
                                            <span className="text-xs text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                                                {event.category}
                                            </span>
                                        )}
                                    </div>
                                    <h4 className="font-medium text-slate-700 dark:text-slate-200">
                                        {event.title}
                                    </h4>
                                    {event.description && (
                                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                            {event.description}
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

export default TimelineViewer
