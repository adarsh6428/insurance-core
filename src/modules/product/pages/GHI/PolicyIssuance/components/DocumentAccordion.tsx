import React from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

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
                    <p className="font-medium text-gray-900 dark:text-white">
                        {title}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {description}
                    </p>
                </div>
            </div>
            {isExpanded ? (
                <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
                <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
        </button>
        {isExpanded && (
            <div className="border-t border-gray-200 dark:border-slate-700 p-4">
                {children}
            </div>
        )}
    </div>
)
