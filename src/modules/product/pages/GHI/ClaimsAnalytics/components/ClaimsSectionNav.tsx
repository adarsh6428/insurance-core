/**
 * ClaimsSectionNav
 *
 * Sticky horizontal pill-based section navigator.
 * Uses IntersectionObserver to track which section is in view
 * and highlights the active pill accordingly.
 */
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { clsx } from 'clsx'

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
// Default sections
// ============================================================================

const DEFAULT_SECTIONS: ISectionDef[] = [
    { id: 'claims-overview', label: 'Overview' },
    { id: 'claims-risk-medical', label: 'Risk & Medical' },
    { id: 'claims-financial', label: 'Financial' },
    { id: 'claims-detailed-data', label: 'Detailed Data' },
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
            // Allow observer to resume after scroll settles
            setTimeout(() => {
                isClickScrolling.current = false
            }, 800)
        } else {
            isClickScrolling.current = false
        }
    }, [])

    return (
        <div className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 -mx-1 px-1">
            <div className="flex items-center gap-1 py-2 overflow-x-auto scrollbar-thin">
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
                                `ghi.claimsAnalytics.section.${section.id}`,
                                section.label
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
