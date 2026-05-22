import { clsx } from 'clsx'
import { Layers, Plus, Info } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'

import type { ISubSource } from '../../types/Source/source.types'
import type { ISourceSubSourcesPanelProps } from '../../types/Source/sourceComponent.types'

import { StatusDot, ActBtns, TmplPill } from './SourceBadges'

/** Hierarchy label style based on layer index */
const getHierarchyLabelClass = (index: number, hasTemplate: boolean): string =>
    clsx(
        'px-1.5 py-0.5 rounded font-semibold text-2xs',
        index === 0 && 'bg-slate-100 text-slate-500',
        index === 1 && hasTemplate && 'bg-primary-100 text-primary-600',
        index === 1 && !hasTemplate && 'bg-red-50 text-red-500',
        index === 2 && 'bg-violet-100 text-violet-600'
    )

export const SourceSubSourcesPanel: React.FC<ISourceSubSourcesPanelProps> = ({
    source,
    subSources,
}) => {
    const { t } = useTranslation()
    return (
        <div className="bg-white dark:bg-slate-800">
            <div className="px-5 py-3 bg-violet-50 dark:bg-violet-950/20 border-b border-violet-100 dark:border-violet-900/30 flex justify-between items-center">
                <div className="flex items-center gap-2 text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
                    <Layers className="w-4 h-4" />{' '}
                    {t('config.source.subSources', 'Sub-Sources')}
                    <Badge variant="secondary" size="xs">
                        {subSources.length}{' '}
                        {t('config.source.configured', 'configured')}
                    </Badge>
                </div>
                <Button size="xs" icon={<Plus className="w-3 h-3" />}>
                    {t('common.add', 'Add')}
                </Button>
            </div>
            {/* Hierarchy bar */}
            <div className="px-5 py-2 flex items-center gap-1 text-2xs text-slate-500 border-b border-slate-100 dark:border-slate-700 bg-primary-50/50 dark:bg-slate-800/50">
                <Info className="w-4 h-4" />{' '}
                <span className="font-semibold">
                    {t('config.source.hierarchy', 'Hierarchy')}:
                </span>
                {[
                    t('config.source.standardJourney', 'Standard Journey'),
                    source.templateName ||
                        t('config.source.noTemplate', 'No Template'),
                    t('config.source.subSourceOverride', 'Sub-Source Override'),
                ].map((label, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5">
                        {i > 0 && <span className="text-slate-300">→</span>}
                        <span
                            className={getHierarchyLabelClass(
                                i,
                                !!source.templateName
                            )}
                        >
                            {label}
                        </span>
                    </span>
                ))}
            </div>
            {subSources.map((ss: ISubSource, idx: number) => (
                <div
                    key={ss.id}
                    className={clsx(
                        'px-5 py-2.5 flex items-center gap-3 hover:bg-violet-50 dark:hover:bg-violet-950/10 transition-colors',
                        idx < subSources.length - 1 &&
                            'border-b border-slate-100 dark:border-slate-700/50'
                    )}
                >
                    <span
                        className={clsx(
                            'w-2 h-2 rounded-full shrink-0',
                            ss.status === 'active'
                                ? 'bg-violet-400 shadow-[0_0_0_3px_rgba(167,139,250,0.15)]'
                                : 'bg-slate-300'
                        )}
                    />
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                {ss.name}
                            </span>
                            <Badge variant="secondary" size="xs">
                                {ss.region}
                            </Badge>
                            <StatusDot s={ss.status} />
                        </div>
                        <div className="text-2xs text-slate-500 mt-1">
                            {t('config.source.partner', 'Partner')}:{' '}
                            {ss.partner}
                        </div>
                    </div>
                    <div className="min-w-44 text-right">
                        <TmplPill
                            name={ss.templateName}
                            override={!!ss.templateName}
                            parent={source.templateName}
                        />
                    </div>
                    <ActBtns
                        onMap={() => {}}
                        onEdit={() => {}}
                        onDelete={() => {}}
                    />
                </div>
            ))}
        </div>
    )
}
