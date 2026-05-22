import { clsx } from 'clsx'
import { Key } from 'lucide-react'
import React from 'react'

import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/context/LanguageContext'

import type { ISourceColumnDefinition } from '../../types/Source/source.types'
import type { ISourceParamsPanelProps } from '../../types/Source/sourceComponent.types'

/** Get display label from API column — uses displayname if available, otherwise formats the keyword */
const getLabel = (col: ISourceColumnDefinition): string => {
    if (col.displayname) return String(col.displayname)
    return col.dependencykeyword
        .replace(/^(ag_|sess_)/, '')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Get icon from API column — uses icon field if available, otherwise derives from keywordtype/datatype */
const getIcon = (col: ISourceColumnDefinition): string => {
    if (col.icon) return String(col.icon)
    if (col.emoji) return String(col.emoji)
    return '📋'
}

export const SourceParamsPanel: React.FC<ISourceParamsPanelProps> = ({
    source,
    additionalColumns,
}) => {
    const { t } = useTranslation()
    const mappedCount = additionalColumns.reduce((n, col) => {
        const val = String(source[col.dependencykeyword] ?? '')
        return n + (val && val !== '—' ? 1 : 0)
    }, 0)

    return (
        <div className="bg-linear-to-br from-primary-50 to-primary-50/30 px-5 py-4 pl-6">
            <div className="text-xs font-bold text-primary-700 mb-2.5 flex items-center gap-1.5 uppercase tracking-wider">
                <Key className="w-4 h-4" />{' '}
                {t(
                    'config.source.additionalParameters',
                    'Additional Parameters'
                )}
                <Badge variant="primary" size="xs">
                    {mappedCount} {t('common.of', 'of')}{' '}
                    {additionalColumns.length}{' '}
                    {t('config.source.mapped', 'mapped')}
                </Badge>
            </div>
            <div className="grid grid-cols-5 gap-px bg-slate-200 dark:bg-slate-700 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                {additionalColumns.map((col) => {
                    const keyword = col.dependencykeyword
                    const val = String(source[keyword] ?? '')
                    const mapped = !!val && val !== '—'
                    return (
                        <div
                            key={keyword}
                            className="px-3 py-2 bg-white dark:bg-slate-800"
                        >
                            <div className="text-xs text-slate-400 font-medium tracking-wider mb-1 flex items-center gap-1">
                                <span className="text-xs">{getIcon(col)}</span>{' '}
                                {getLabel(col)}
                            </div>
                            {/* TODO: In future, add dynamic color badges for specific keywords (e.g. club status) */}
                            <div
                                className={clsx(
                                    'mt-1 font-mono text-sm font-bold',
                                    mapped
                                        ? 'text-slate-900 dark:text-slate-100'
                                        : 'text-slate-300 dark:text-slate-600'
                                )}
                            >
                                {val || '—'}
                            </div>
                        </div>
                    )
                })}
                {Array.from({
                    length: (5 - (additionalColumns.length % 5)) % 5,
                }).map((_, i) => (
                    <div
                        key={`fill-${i}`}
                        className="bg-white dark:bg-slate-800"
                    />
                ))}
            </div>
        </div>
    )
}
