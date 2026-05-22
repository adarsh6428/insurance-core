/**
 * ClaimsSectionNav
 *
 * Navigation tabs for GTL claims analytics sections.
 * Sections: Overview, Mortality, Severity, Large Claims, Trends.
 * Uses IntersectionObserver for active section tracking.
 */
import { clsx } from 'clsx'
import React, { useState, useEffect, useCallback, useRef } from 'react'

import { useTranslation } from '@/context/LanguageContext'

// ============================================================================
// Types
// ============================================================================

interface IClaimsSectionNavProps {
    sections?: ISectionDef[]
}

interface ISectionDef {
    id: string
    label: string
}

// ============================================================================
// Default sections (GTL-specific)
// ============================================================================

const DEFAULT_SECTIONS: ISectionDef[] = [
    { id: 'gtl-claims-overview', label: 'Overview' },
    { id: 'gtl-claims-mortality', label: 'Mortality' },
    { id: 'gtl-claims-severity', label: 'Severity' },
    { id: 'gtl-claims-large', label: 'Large Claims' },
    { id: 'gtl-claims-trends', label: 'Trends' },
]

// ============================================================================
// Component
// ============================================================================

export const ClaimsSectionNav: React.FC<IClaimsSectionNavProps> = ({
    sections = DEFAULT_SECTIONS,
}) => {
    const { t } = useTranslation()
    const [activeSection, setActiveSection] = useState(sections[0]?.id ?? '')
    const isClickScrolling = useRef(false)

    // IntersectionObserver to detect which section is in view
    useEffect(() => {
        const sectionIds = sections.map((s) => s.id)
        const elements = sectionIds
            .map((id) => document.getElementById(id))
            .filter(Boolean) as HTMLElement[]

        if (elements.length === 0) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (isClickScrolling.current) return
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setActiveSection(entry.target.id)
                        break
                    }
                }
            },
            { rootMargin: '-80px 0px -60% 0px', threshold: 0.1 }
        )

        elements.forEach((el) => observer.observe(el))
        return () => observer.disconnect()
    }, [sections])

    const handleClick = useCallback((sectionId: string) => {
        setActiveSection(sectionId)
        isClickScrolling.current = true
        const el = document.getElementById(sectionId)
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            setTimeout(() => {
                isClickScrolling.current = false
            }, 800)
        } else {
            isClickScrolling.current = false
        }
    }, [])

    return (
        <div className="sticky top-0 z-10 -mx-1 border-b border-slate-200 bg-white/80 px-1 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/80">
            <div className="scrollbar-thin flex items-center gap-1 overflow-x-auto py-2">
                {sections.map((section) => {
                    const isActive = activeSection === section.id
                    return (
                        <button
                            key={section.id}
                            type="button"
                            onClick={() => handleClick(section.id)}
                            className={clsx(
                                'whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-all',
                                isActive
                                    ? 'bg-primary-600 text-white shadow-sm'
                                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700/50'
                            )}
                        >
                            {t(
                                `gtl.claimsAnalytics.section.${section.id}`,
                                section.label
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
