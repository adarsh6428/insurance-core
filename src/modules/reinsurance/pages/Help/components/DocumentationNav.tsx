/**
 * Documentation Navigation Component
 */
import { ChevronRight } from 'lucide-react'
import type React from 'react'

interface INavSection {
    id: string
    title: string
    icon?: React.ComponentType<{ className?: string }>
    subsections?: INavSection[]
}

interface IDocumentationNavProps {
    sections: INavSection[]
    activeSection: string | null
    onSectionClick: (sectionId: string) => void
}

export const DocumentationNav: React.FC<IDocumentationNavProps> = ({
    sections,
    activeSection,
    onSectionClick,
}) => {
    const renderNavItem = (section: INavSection, level = 0) => {
        const isActive = activeSection === section.id
        const Icon = section.icon
        const paddingClass =
            level === 0 ? 'pl-0' : level === 1 ? 'pl-4' : 'pl-8'

        return (
            <div key={section.id}>
                <button
                    type="button"
                    onClick={() => onSectionClick(section.id)}
                    className={`w-full flex items-center gap-2 py-2 px-3 ${paddingClass} text-left rounded-md transition-colors ${
                        isActive
                            ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-medium'
                            : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                >
                    {Icon && <Icon className="w-4 h-4 shrink-0" />}
                    <span className="flex-1 text-sm">{section.title}</span>
                    {section.subsections && (
                        <ChevronRight className="w-4 h-4" />
                    )}
                </button>
                {section.subsections && (
                    <div className="mt-1">
                        {section.subsections.map((sub) =>
                            renderNavItem(sub, level + 1)
                        )}
                    </div>
                )}
            </div>
        )
    }

    return (
        <nav className="space-y-1 pr-4">
            <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                Contents
            </div>
            {sections.map((section) => renderNavItem(section))}
        </nav>
    )
}
