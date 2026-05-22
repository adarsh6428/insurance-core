import { clsx } from 'clsx'
import { Layers, Info } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/context/LanguageContext'

import { formatName } from '../../hooks/Source/useSourceConfig'
import type { ISourceHierarchyPanelProps } from '../../types/Source/sourceComponent.types'

export const SourceHierarchyPanel: React.FC<ISourceHierarchyPanelProps> = ({
    source,
    subSources,
}) => {
    const { t } = useTranslation()
    return (
        <div className="bg-linear-to-br from-emerald-50 to-emerald-50/30 dark:from-emerald-950/20 dark:to-emerald-900/10 px-5 py-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-3">
                <Layers className="w-4 h-4" />{' '}
                {t('config.source.templateHierarchy', 'Template Hierarchy')}
            </div>
            <div className="flex items-stretch gap-0">
                {/* Layer 1 */}
                <div className="flex-1 relative">
                    <div className="h-full px-4 py-3 rounded-l-lg bg-linear-to-br from-slate-800 to-primary-600 text-white flex flex-col justify-center">
                        <div className="text-2xs font-medium opacity-70 uppercase tracking-wider">
                            {t('config.source.layer1Base', 'Layer 1 · Base')}
                        </div>
                        <div className="text-xs font-bold mt-1">
                            {t(
                                'config.source.standardJourney',
                                'Standard Journey'
                            )}
                        </div>
                        <div className="text-2xs mt-1 opacity-70">
                            {t(
                                'config.source.defaultFallback',
                                'Default fallback for all sources'
                            )}
                        </div>
                    </div>
                    <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-0 h-0 border-t-10 border-t-transparent border-b-8 border-b-transparent border-l-8 border-l-primary-600 z-2" />
                </div>
                {/* Layer 2 */}
                <div className="flex-1 relative ml-1">
                    <div
                        className={clsx(
                            'h-full px-4 py-3 border-2 flex flex-col justify-center',
                            source.templateName
                                ? 'bg-primary-100 dark:bg-primary-900/30 border-primary-300'
                                : 'bg-red-50 dark:bg-red-900/20 border-red-300'
                        )}
                    >
                        <div
                            className={clsx(
                                'text-2xs font-medium uppercase tracking-wider',
                                source.templateName
                                    ? 'text-primary-700'
                                    : 'text-red-600'
                            )}
                        >
                            {t(
                                'config.source.layer2Source',
                                'Layer 2 · Source'
                            )}
                        </div>
                        <div
                            className={clsx(
                                'text-xs font-bold mt-1',
                                source.templateName
                                    ? 'text-primary-700'
                                    : 'text-red-600'
                            )}
                        >
                            {source.templateName ||
                                t('config.source.notMapped', 'Not Mapped')}
                        </div>
                        <div
                            className={clsx(
                                'text-2xs mt-1',
                                source.templateName
                                    ? 'text-primary-500'
                                    : 'text-red-400'
                            )}
                        >
                            {source.templateName
                                ? `${t('config.source.appliedTo', 'Applied to')} ${formatName(source.sourceName)}`
                                : t(
                                      'config.source.noSourceTemplate',
                                      'No source-level template set'
                                  )}
                        </div>
                    </div>
                    <div
                        className={clsx(
                            'absolute -right-2 top-1/2 -translate-y-1/2 w-0 h-0 border-t-10 border-t-transparent border-b-10 border-b-transparent border-l-8 z-2',
                            source.templateName
                                ? 'border-l-primary-100'
                                : 'border-l-red-50'
                        )}
                    />
                </div>
                {/* Layer 3 */}
                <div className="flex-1 ml-1">
                    <div className="h-full px-4 py-3 rounded-r-lg bg-violet-50 dark:bg-violet-950/20 border border-violet-200">
                        <div className="text-2xs font-medium text-violet-600 uppercase tracking-wider">
                            {t(
                                'config.source.layer3SubSource',
                                'Layer 3 · Sub-Source Overrides'
                            )}
                        </div>
                        {subSources.length > 0 ? (
                            <div className="mt-1.5 flex flex-col gap-1">
                                {subSources.map((ss) => (
                                    <div
                                        key={ss.id}
                                        className="flex items-center justify-between px-2.5 py-1 rounded-md bg-violet-50/50 text-2xs"
                                    >
                                        <span className="text-slate-600 font-medium">
                                            {ss.name}
                                        </span>
                                        {ss.templateName ? (
                                            <Badge
                                                size="xs"
                                                variant="secondary"
                                            >
                                                ⤻ {ss.templateName}
                                            </Badge>
                                        ) : (
                                            <span className="text-2xs text-slate-400 italic">
                                                {t(
                                                    'config.source.inheritsSource',
                                                    'inherits source'
                                                )}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="mt-1 text-xs text-violet-400">
                                {t(
                                    'config.source.noSubSources',
                                    'No sub-sources configured'
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <div className="mt-2 px-3 py-2 rounded-lg bg-emerald-600/5 border border-emerald-600/10 flex items-center gap-1 text-2xs text-emerald-700 dark:text-emerald-400">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                    <strong>
                        {t('config.source.resolution', 'Resolution')}:
                    </strong>{' '}
                    {t(
                        'config.source.resolutionDesc',
                        'Sub-Source override → Source template → Standard Journey (most specific wins)'
                    )}
                </span>
            </div>
        </div>
    )
}
