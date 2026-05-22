/**
 * KnowledgeUnitPicker - Multi-select knowledge unit picker
 * Features: Scrollable list, search, checkbox selection
 */
import React, { useState, useMemo } from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { CheckCircle2, Search, BookOpen } from 'lucide-react'
import { SectionLoader } from '@/components/ui'
import type { KnowledgeUnit } from '../../../../types'

interface KnowledgeUnitPickerProps {
    units: KnowledgeUnit[]
    selectedUnits: KnowledgeUnit[]
    onToggleUnit: (unit: KnowledgeUnit) => void
    isLoading?: boolean
    maxHeight?: string
}

export const KnowledgeUnitPicker: React.FC<KnowledgeUnitPickerProps> = ({
    units,
    selectedUnits,
    onToggleUnit,
    isLoading,
    maxHeight = '12rem',
}) => {
    const { t } = useTranslation()
    const [searchTerm, setSearchTerm] = useState('')

    const filteredUnits = useMemo(() => {
        if (!searchTerm.trim()) return units
        const term = searchTerm.toLowerCase()
        return units.filter(
            (unit) =>
                unit.title.toLowerCase().includes(term) ||
                unit.summary?.toLowerCase().includes(term) ||
                unit.categorycode?.toLowerCase().includes(term)
        )
    }, [units, searchTerm])

    const isSelected = (unit: KnowledgeUnit) =>
        selectedUnits.some((u) => u.id === unit.id)

    if (isLoading) {
        return (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                <SectionLoader size="sm" />
            </div>
        )
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t(
                        'knowledgehub.contentStudio.selectUnits',
                        'Select Knowledge Units'
                    )}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedUnits.length}{' '}
                    {selectedUnits.length === 1
                        ? t('knowledgehub.contentStudio.selected', 'selected')
                        : t(
                              'knowledgehub.contentStudio.selectedPlural',
                              'selected'
                          )}
                </span>
            </div>

            {/* Search */}
            {units.length > 5 && (
                <div className="relative mb-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t(
                            'knowledgehub.contentStudio.searchUnits',
                            'Search units...'
                        )}
                        className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                    />
                </div>
            )}

            <div
                className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden"
                style={{ maxHeight }}
            >
                {filteredUnits.length === 0 ? (
                    <div className="p-4 text-center">
                        <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                        <p className="text-sm text-slate-500">
                            {searchTerm
                                ? t(
                                      'knowledgehub.contentStudio.noMatchingUnits',
                                      'No matching units found'
                                  )
                                : t(
                                      'knowledgehub.contentStudio.noUnits',
                                      'No knowledge units available'
                                  )}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-y-auto" style={{ maxHeight }}>
                        <div className="divide-y divide-slate-100 dark:divide-slate-700">
                            {filteredUnits.map((unit) => {
                                const selected = isSelected(unit)
                                return (
                                    <button
                                        key={unit.id}
                                        type="button"
                                        onClick={() => onToggleUnit(unit)}
                                        className={`w-full p-3 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${
                                            selected
                                                ? 'bg-purple-50 dark:bg-purple-900/20'
                                                : ''
                                        }`}
                                    >
                                        <div
                                            className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                                                selected
                                                    ? 'bg-purple-500 border-purple-500 text-white'
                                                    : 'border-slate-300 dark:border-slate-600'
                                            }`}
                                        >
                                            {selected && (
                                                <CheckCircle2 className="w-3 h-3" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                                                {unit.title}
                                            </p>
                                            {unit.summary && (
                                                <p className="text-xs text-slate-500 truncate">
                                                    {unit.summary}
                                                </p>
                                            )}
                                        </div>
                                        {unit.categorycode && (
                                            <span className="px-2 py-0.5 text-2xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded">
                                                {unit.categorycode}
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Selected chips */}
            {selectedUnits.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                    {selectedUnits.map((unit) => (
                        <button
                            key={unit.id}
                            type="button"
                            onClick={() => onToggleUnit(unit)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-xs hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
                        >
                            {unit.title.length > 20
                                ? `${unit.title.slice(0, 20)}...`
                                : unit.title}
                            <span className="text-purple-400">&times;</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

export default KnowledgeUnitPicker
