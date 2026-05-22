/**
 * DocumentAccordion - Collapsible section for policy document categories.
 *
 * Used for expandable sections like Policy Schedule, COI Generator, etc.
 * Categories: Policy Schedule, COIs, Endorsement Docs, Claim Forms.
 */
import { ChevronDown, ChevronUp } from 'lucide-react'
import React from 'react'

// ============================================================================
// Types
// ============================================================================

export interface IDocumentAccordionProps {
    title: string
    description: string
    icon: React.ReactNode
    isExpanded: boolean
    onToggle: () => void
    children: React.ReactNode
    /** Optional badge count (e.g., number of documents in this category) */
    badgeCount?: number
}

// ============================================================================
// Component
// ============================================================================

export const DocumentAccordion: React.FC<IDocumentAccordionProps> = ({
    title,
    description,
    icon,
    isExpanded,
    onToggle,
    children,
    badgeCount,
}) => (
    <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl overflow-hidden">
        <button
            onClick={onToggle}
            className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 dark:hover:bg-slate-700/80 transition-colors"
        >
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400">
                    {icon}
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900 dark:text-white">
                            {title}
                        </p>
                        {badgeCount !== undefined && badgeCount > 0 && (
                            <span className="text-xs font-medium bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full">
                                {badgeCount}
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {description}
                    </p>
                </div>
            </div>
            {isExpanded ? (
                <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
            ) : (
                <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
            )}
        </button>
        {isExpanded && (
            <div className="border-t border-gray-200 dark:border-slate-700 p-4">
                {children}
            </div>
        )}
    </div>
)
