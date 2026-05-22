/**
 * ContentTypeSelector - Card-based content type selection
 * Features: Multi-select support, selected cards expanded at top, others as compact chips
 */
import React from 'react'
import { useTranslation } from '@/context/LanguageContext'
import { CheckCircle2, X, Sparkles, Layers } from 'lucide-react'
import type { ContentType, ContentTypeInfo } from '../../../../types'
import {
    CONTENT_TYPE_ICONS,
    CONTENT_TYPE_COLORS,
} from '../../constants/contentTypeConfig'

interface ContentTypeSelectorProps {
    contentTypes: ContentTypeInfo[]
    selectedType: ContentType | null
    selectedTypes?: ContentType[]
    onSelectType: (type: ContentType | null) => void
    onToggleType?: (type: ContentType) => void
    multiSelect?: boolean
}

export const ContentTypeSelector: React.FC<ContentTypeSelectorProps> = ({
    contentTypes,
    selectedType,
    selectedTypes = [],
    onSelectType,
    onToggleType,
    multiSelect = false,
}) => {
    const { t } = useTranslation()

    const selectedCt = selectedType
        ? contentTypes.find((ct) => ct.type === selectedType)
        : null
    const selectedCts = multiSelect
        ? contentTypes.filter((ct) =>
              selectedTypes.includes(ct.type as ContentType)
          )
        : []

    const handleSelect = (type: ContentType) => {
        if (multiSelect && onToggleType) {
            onToggleType(type)
        } else {
            onSelectType(type)
        }
    }

    const handleDeselect = (type: ContentType) => {
        if (multiSelect && onToggleType) {
            onToggleType(type)
        } else {
            onSelectType(null)
        }
    }

    const isSelected = (type: ContentType) => {
        if (multiSelect) {
            return selectedTypes.includes(type)
        }
        return selectedType === type
    }

    return (
        <div className="p-3 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-md">
                        <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200">
                            {t(
                                'knowledgehub.contentStudio.contentType',
                                'Content Type'
                            )}
                        </h3>
                    </div>
                </div>
                {multiSelect && selectedTypes.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
                        <Layers className="w-3 h-3" />
                        {selectedTypes.length} selected
                    </span>
                )}
            </div>

            {/* Multi-select: Selected Cards */}
            {multiSelect && selectedCts.length > 0 && (
                <div className="space-y-2 mb-2">
                    {selectedCts.map((ct) => {
                        const colors =
                            CONTENT_TYPE_COLORS[ct.type] ||
                            CONTENT_TYPE_COLORS.flashcards
                        return (
                            <div
                                key={ct.type}
                                className={`relative p-2.5 rounded-lg border-2 ${colors.bg} ${
                                    colors.text
                                        .replace('text-', 'border-')
                                        .split(' ')[0]
                                }-200 dark:${colors.text
                                    .replace('text-', 'border-')
                                    .split(' ')[0]
                                    .replace('dark:', '')}-800`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                                        <span
                                            className={`${colors.text} [&>svg]:w-4 [&>svg]:h-4`}
                                        >
                                            {CONTENT_TYPE_ICONS[ct.type]}
                                        </span>
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                            {ct.name}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                            {ct.description}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <CheckCircle2 className="w-4 h-4 text-blue-500" />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDeselect(
                                                    ct.type as ContentType
                                                )
                                            }
                                            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                                            title={t(
                                                'knowledgehub.contentStudio.removeFromBatch',
                                                'Remove from batch'
                                            )}
                                        >
                                            <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Single-select: Selected Card - Expanded */}
            {!multiSelect &&
                selectedCt &&
                (() => {
                    const colors =
                        CONTENT_TYPE_COLORS[selectedCt.type] ||
                        CONTENT_TYPE_COLORS.flashcards
                    return (
                        <div
                            className={`relative p-2.5 rounded-lg border-2 ${colors.bg} ${
                                colors.text
                                    .replace('text-', 'border-')
                                    .split(' ')[0]
                            }-200 dark:${colors.text
                                .replace('text-', 'border-')
                                .split(' ')[0]
                                .replace('dark:', '')}-800 mb-2`}
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-md bg-white dark:bg-slate-800 flex items-center justify-center shadow-xs">
                                    <span
                                        className={`${colors.text} [&>svg]:w-4 [&>svg]:h-4`}
                                    >
                                        {CONTENT_TYPE_ICONS[selectedCt.type]}
                                    </span>
                                </div>
                                <div className="flex-1">
                                    <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                        {selectedCt.name}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                        {selectedCt.description}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-blue-500" />
                                    <button
                                        type="button"
                                        onClick={() => onSelectType(null)}
                                        className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                                        title={t(
                                            'knowledgehub.contentStudio.clearSelection',
                                            'Clear selection'
                                        )}
                                    >
                                        <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                })()}

            {/* Other Options - Compact chips when selected, full cards when not */}
            <div
                className={`${
                    (multiSelect ? selectedTypes.length > 0 : selectedType)
                        ? 'flex flex-wrap gap-2'
                        : 'grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2'
                }`}
            >
                {contentTypes
                    .filter(
                        (ct) =>
                            ct.isenabled && !isSelected(ct.type as ContentType)
                    )
                    .map((ct) => {
                        const colors =
                            CONTENT_TYPE_COLORS[ct.type] ||
                            CONTENT_TYPE_COLORS.flashcards
                        const hasSelection = multiSelect
                            ? selectedTypes.length > 0
                            : selectedType
                        return (
                            <button
                                key={ct.type}
                                type="button"
                                onClick={() =>
                                    handleSelect(ct.type as ContentType)
                                }
                                className={`relative rounded-lg border transition-all duration-200 text-left group border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                                    hasSelection
                                        ? 'flex items-center gap-2 px-2.5 py-1.5'
                                        : 'p-2.5'
                                }`}
                            >
                                {hasSelection ? (
                                    <>
                                        <span
                                            className={`${colors.text} [&>svg]:w-4 [&>svg]:h-4`}
                                        >
                                            {CONTENT_TYPE_ICONS[ct.type]}
                                        </span>
                                        <span className="text-xs text-slate-600 dark:text-slate-300">
                                            {ct.name}
                                        </span>
                                        {multiSelect && (
                                            <span className="text-2xs text-slate-400">
                                                +
                                            </span>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-700/50 flex items-center justify-center mb-1.5">
                                            <span
                                                className={`${colors.text} [&>svg]:w-4 [&>svg]:h-4`}
                                            >
                                                {CONTENT_TYPE_ICONS[ct.type]}
                                            </span>
                                        </div>
                                        <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                            {ct.name}
                                        </div>
                                    </>
                                )}
                            </button>
                        )
                    })}
            </div>
        </div>
    )
}

export default ContentTypeSelector
