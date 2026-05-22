/**
 * FAQViewer - Accordion-style FAQ viewer
 * Features: Expandable Q&A items, category badges
 */
import React, { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import type { FAQSet } from '../../../../types'

interface FAQViewerProps {
    data: FAQSet
}

export const FAQViewer: React.FC<FAQViewerProps> = ({ data }) => {
    const [expandedId, setExpandedId] = useState<number | null>(
        data.items[0]?.id ?? null
    )

    return (
        <div className="space-y-4">
            {data.introduction && (
                <p className="text-sm text-slate-600 dark:text-slate-400 pb-4 border-b border-slate-200 dark:border-slate-700">
                    {data.introduction}
                </p>
            )}

            <div className="space-y-2">
                {data.items.map((item) => (
                    <div
                        key={item.id}
                        className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                    >
                        <button
                            onClick={() =>
                                setExpandedId(
                                    expandedId === item.id ? null : item.id
                                )
                            }
                            className="w-full p-4 flex items-start gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                            <div
                                className={`p-1 rounded-lg ${
                                    expandedId === item.id
                                        ? 'bg-emerald-100 dark:bg-emerald-900/30'
                                        : 'bg-slate-100 dark:bg-slate-700'
                                }`}
                            >
                                <HelpCircle
                                    className={`w-4 h-4 ${
                                        expandedId === item.id
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-slate-500 dark:text-slate-400'
                                    }`}
                                />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-slate-700 dark:text-slate-200">
                                    {item.question}
                                </p>
                                {item.category && (
                                    <span className="inline-block mt-1 px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs text-slate-500">
                                        {item.category}
                                    </span>
                                )}
                            </div>
                            <ChevronDown
                                className={`w-5 h-5 text-slate-400 transition-transform shrink-0 ${
                                    expandedId === item.id ? 'rotate-180' : ''
                                }`}
                            />
                        </button>

                        {expandedId === item.id && (
                            <div className="px-4 pb-4 pl-12">
                                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                                    {item.answer}
                                </p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    )
}

export default FAQViewer
