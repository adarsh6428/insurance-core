import { ArrowUpRight, Component, Layers } from 'lucide-react'
import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useLanguage } from '@/context/LanguageContext'

import type { IUISectionItem } from '../../../types/Template/template.types'
import type { IPageLevelProps } from '../../../types/Template/templateComponent.types'
import { usePageLevel } from './usePageLevel'

// ─── Accent palette — cycles through for visual variety ─────────────────────

const ACCENTS = [
    {
        border: 'border-l-blue-500',
        bg: 'bg-blue-50/60 dark:bg-blue-950/15',
        icon: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
        badge: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
        hover: 'hover:border-l-blue-600 hover:shadow-blue-100/40 dark:hover:shadow-none',
    },
    {
        border: 'border-l-violet-500',
        bg: 'bg-violet-50/60 dark:bg-violet-950/15',
        icon: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
        badge: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
        hover: 'hover:border-l-violet-600 hover:shadow-violet-100/40 dark:hover:shadow-none',
    },
    {
        border: 'border-l-emerald-500',
        bg: 'bg-emerald-50/60 dark:bg-emerald-950/15',
        icon: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
        badge: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
        hover: 'hover:border-l-emerald-600 hover:shadow-emerald-100/40 dark:hover:shadow-none',
    },
    {
        border: 'border-l-amber-500',
        bg: 'bg-amber-50/60 dark:bg-amber-950/15',
        icon: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
        badge: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
        hover: 'hover:border-l-amber-600 hover:shadow-amber-100/40 dark:hover:shadow-none',
    },
    {
        border: 'border-l-rose-500',
        bg: 'bg-rose-50/60 dark:bg-rose-950/15',
        icon: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
        badge: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
        hover: 'hover:border-l-rose-600 hover:shadow-rose-100/40 dark:hover:shadow-none',
    },
    {
        border: 'border-l-cyan-500',
        bg: 'bg-cyan-50/60 dark:bg-cyan-950/15',
        icon: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
        badge: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300',
        hover: 'hover:border-l-cyan-600 hover:shadow-cyan-100/40 dark:hover:shadow-none',
    },
]

// ─── Section Card ────────────────────────────────────────────────────────────

const SectionCard: React.FC<{
    section: IUISectionItem
    index: number
    onClick: (section: IUISectionItem) => void
}> = ({ section, index, onClick }) => {
    const accent = ACCENTS[index % ACCENTS.length]

    return (
        <Button
            variant="ghost"
            onClick={() => onClick(section)}
            className={`group w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-700/50 border-l-4 ${accent.border} ${accent.hover} ${accent.bg} hover:shadow-md transition-all duration-200 cursor-pointer text-left animate-fade-in`}
            style={{
                animationDelay: `${index * 50}ms`,
                animationFillMode: 'both',
            }}
        >
            {/* Icon */}
            <div
                className={`w-7 h-7 rounded-md ${accent.icon} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
            >
                <Component className="w-3.5 h-3.5" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <span className="font-semibold text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors truncate block text-xs leading-4">
                    {section?.sectionname}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                        className={`font-mono font-medium px-1.5 py-px rounded text-xs leading-4 ${accent.badge}`}
                    >
                        {section?.sectioncode}
                    </span>
                    {section?.module && (
                        <span className="font-medium px-1.5 py-px rounded bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 truncate text-xs leading-4">
                            {section?.module}
                        </span>
                    )}
                </div>
            </div>

            {/* Arrow */}
            <ArrowUpRight className="w-3 h-3 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all duration-200 shrink-0" />
        </Button>
    )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export const PageLevel: React.FC<IPageLevelProps> = ({ templateName }) => {
    const { t } = useLanguage()
    const navigate = useNavigate()
    const { groupCode, templateId } = useParams<{
        groupCode: string
        templateId: string
    }>()
    const { sections, isLoading } = usePageLevel()

    const handleInfo = (section: IUISectionItem) => {
        navigate(
            `/config/template/${groupCode}/${templateId}/section/${section?.sectioncode}`,
            {
                state: { section, templateName, activeTab: 'page-level' },
            }
        )
    }

    if (isLoading) return <SectionLoader />

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/80">
                <div className="w-6 h-6 rounded-md bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                    <Layers className="w-3 h-3 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-xs leading-4">
                    {t(
                        'config.template.detail.pageLevelControls',
                        'Page Level Controls'
                    )}
                </h3>
                {sections?.length > 0 && (
                    <span className="ml-auto font-bold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 text-xs leading-4">
                        {`${sections.length} ${sections.length === 1 ? t('common.section', 'section') : t('common.sections', 'sections')}`}
                    </span>
                )}
            </div>

            {/* Section grid */}
            {sections?.length > 0 ? (
                <div className="p-3 grid grid-cols-1 lg:grid-cols-2 gap-2">
                    {sections.map((section, index) => (
                        <SectionCard
                            key={section?.sectioncode}
                            section={section}
                            index={index}
                            onClick={handleInfo}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-500">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700/40 flex items-center justify-center mb-2.5">
                        <Layers className="w-5 h-5 opacity-40" />
                    </div>
                    <p className="text-xs font-medium">
                        {t(
                            'config.template.detail.noSections',
                            'No sections available'
                        )}
                    </p>
                </div>
            )}
        </div>
    )
}
