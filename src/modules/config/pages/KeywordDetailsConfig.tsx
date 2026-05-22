/**
 * Keyword Details Configuration Page
 * Manages keyword configurations for a specific suggestion set
 */

import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import {
    Settings,
    Search,
    Plus,
    Edit2,
    Trash2,
    Code,
    AlertCircle,
    ChevronDown,
    CheckCircle,
} from 'lucide-react'
import { SectionLoader, Input, Button, DraggableTable } from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISuggestionMethod,
    ISuggestionGrid,
    ISuggestionSet,
    ISuggestionDetail,
    ISaveSuggestionDetailRequest,
} from '../types/suggestion.types'
import { useSaveSuggestDetails } from '../hooks/useSuggestion'
import { useKeywordDetails } from '../hooks/useKeywordDetails'
import { SuggestionKeywordEditor as KeywordEditor } from '../components/Suitability'

type AddScope = 'specific' | 'allSets' | 'allGrids'

interface IKeywordDetailsConfigProps {
    method: ISuggestionMethod
    grid: ISuggestionGrid
    set: ISuggestionSet
    onBackToMethods: () => void
    onBackToGrids: () => void
    onBackToSets: () => void
}

export function KeywordDetailsConfig({
    method,
    grid,
    set,
    onBackToMethods,
    onBackToGrids,
    onBackToSets,
}: IKeywordDetailsConfigProps) {
    const { t } = useTranslation()
    const { showSuccess, showError } = useFeedbackContext()
    const [searchTerm, setSearchTerm] = useState('')
    const [showKeywordEditor, setShowKeywordEditor] = useState(false)
    const [editingKeyword, setEditingKeyword] =
        useState<ISuggestionDetail | null>(null)
    const [addScope, setAddScope] = useState<AddScope>('specific')
    const [showScopeDropdown, setShowScopeDropdown] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    const {
        isLoading,
        winnerIds,
        filteredSpecific,
        filteredDefault,
        hasResults,
        getScopeConfig,
    } = useKeywordDetails(set, method, grid, searchTerm)

    const saveKeywords = useSaveSuggestDetails()

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setShowScopeDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () =>
            document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleAddWithScope = (scope: AddScope) => {
        setAddScope(scope)
        setEditingKeyword(null)
        setShowScopeDropdown(false)
        setShowKeywordEditor(true)
    }

    const handleSave = (data: ISaveSuggestionDetailRequest) => {
        saveKeywords.mutate(
            [{ ...data, prodsuggestdetailid: data.prodsuggestdetailid || '' }],
            {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.suitability.keywordSaved',
                            'Keyword saved successfully'
                        )
                    )
                    setShowKeywordEditor(false)
                    setEditingKeyword(null)
                },
                onError: () =>
                    showError(
                        t(
                            'config.suitability.keywordSaveError',
                            'Failed to save keyword'
                        )
                    ),
            }
        )
    }

    const handleDelete = (keyword: ISuggestionDetail) => {
        if (
            !window.confirm(
                t(
                    'config.suitability.confirmDeleteKeyword',
                    `Delete keyword "${keyword.keyword}"? This cannot be undone.`
                )
            )
        )
            return
        saveKeywords.mutate(
            [
                {
                    ...keyword,
                    prodsuggestdetailid: keyword.prodsuggestdetailid,
                    isdeleted: true,
                },
            ],
            {
                onSuccess: () =>
                    showSuccess(
                        t(
                            'config.suitability.keywordDeleted',
                            'Keyword deleted'
                        )
                    ),
                onError: () =>
                    showError(
                        t(
                            'config.suitability.keywordDeleteError',
                            'Failed to delete keyword'
                        )
                    ),
            }
        )
    }

    const scopeConfig = getScopeConfig(addScope)

    const [localSpecific, setLocalSpecific] = useState<
        ISuggestionDetail[] | null
    >(null)

    const displaySpecific = localSpecific ?? filteredSpecific

    const handleReorder = useCallback(
        (reordered: ISuggestionDetail[]) => {
            const updated = reordered.map((kw, idx) => ({
                ...kw,
                sequenceno: idx + 1,
            }))
            setLocalSpecific(updated)

            saveKeywords.mutate(
                updated.map((kw) => ({
                    ...kw,
                    prodsuggestdetailid: kw.prodsuggestdetailid,
                })),
                {
                    onSuccess: () => setLocalSpecific(null),
                    onError: () => {
                        setLocalSpecific(null)
                        showError(
                            t(
                                'config.suitability.reorderError',
                                'Failed to save sequence'
                            )
                        )
                    },
                }
            )
        },
        [saveKeywords, showError, t]
    )

    const keywordTableConfig: IDraggableTableConfig = useMemo(
        () => ({
            enableDragDrop: true,
            enableArrowReorder: true,
            enableSequenceInput: true,
            enablePagination: false,
            enableSearch: false,
            enableSave: false,
        }),
        []
    )

    const keywordColumns: IDraggableColumn<ISuggestionDetail>[] = useMemo(
        () => [
            {
                key: 'keyword',
                header: t('config.suitability.keyword', 'Keyword'),
                render: (kw) => (
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 dark:text-gray-100 font-mono">
                            {kw.keyword}
                        </span>
                        {winnerIds.has(kw.prodsuggestdetailid) && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded flex items-center gap-1">
                                <CheckCircle
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                />
                                {t('config.suitability.activeBadge', 'Active')}
                            </span>
                        )}
                        {kw.isformula && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded flex items-center gap-1">
                                <Code className="w-3 h-3" aria-hidden="true" />
                                {t('config.suitability.formula', 'Formula')}
                            </span>
                        )}
                        <ScopeBadge keyword={kw} />
                    </div>
                ),
            },
            {
                key: 'keywordvalue',
                header: t('config.suitability.value', 'Value'),
                render: (kw) => (
                    <code
                        className={clsx(
                            'text-sm',
                            kw.isformula
                                ? 'text-purple-700 dark:text-purple-300 font-mono'
                                : 'text-gray-900 dark:text-gray-100'
                        )}
                    >
                        {kw.keywordvalue}
                    </code>
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (kw) => (
                    <div className="flex items-center gap-1 justify-end">
                        <Button
                            variant="ghost-primary"
                            size="xs"
                            icon={<Edit2 className="w-4 h-4" />}
                            onClick={() => {
                                setEditingKeyword(kw)
                                setShowKeywordEditor(true)
                            }}
                            aria-label={t(
                                'config.suitability.editKeywordAria',
                                `Edit keyword ${kw.keyword}`
                            )}
                        />
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => handleDelete(kw)}
                            aria-label={t(
                                'config.suitability.deleteKeywordAria',
                                `Delete keyword ${kw.keyword}`
                            )}
                            className="hover:!text-rose-600 hover:!bg-rose-50 dark:hover:!bg-rose-900/20"
                        />
                    </div>
                ),
            },
        ],
        [t, winnerIds]
    )

    return (
        <>
            <div className="space-y-6 animate-fade-in">
                {/* Info Banner */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl px-4 py-3">
                    <div className="flex gap-3">
                        <AlertCircle
                            className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                        />
                        <div className="text-sm">
                            <p className="font-medium text-blue-900 dark:text-blue-100">
                                {t(
                                    'config.suitability.formulaSupport',
                                    'Formula Support'
                                )}
                            </p>
                            <p className="text-blue-700 dark:text-blue-300">
                                {t(
                                    'config.suitability.formulaSupportDesc',
                                    'Use @KEYWORD syntax in formulas. Enable "Is Formula" to evaluate JavaScript expressions. Example: @VEHICLE_VALUE * 1.2'
                                )}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Keywords Content */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                    {/* Search and Add */}
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex-1 max-w-md">
                            <Input
                                type="search"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={t(
                                    'config.suitability.searchKeywords',
                                    'Search keywords...'
                                )}
                                aria-label={t(
                                    'config.suitability.searchKeywords',
                                    'Search keywords'
                                )}
                                leftIcon={<Search className="w-4 h-4" />}
                                size="sm"
                            />
                        </div>

                        {/* Scope Dropdown */}
                        <div className="relative ml-4" ref={dropdownRef}>
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={() =>
                                    setShowScopeDropdown(!showScopeDropdown)
                                }
                                aria-haspopup="true"
                                aria-expanded={showScopeDropdown}
                            >
                                {t(
                                    'config.suitability.addKeyword',
                                    'Add Keyword'
                                )}
                                <ChevronDown
                                    className="w-3.5 h-3.5 ml-1"
                                    aria-hidden="true"
                                />
                            </Button>

                            {showScopeDropdown && (
                                <div
                                    role="menu"
                                    className="absolute right-0 top-full mt-1 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-10"
                                >
                                    <div className="p-2">
                                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide px-2 py-1">
                                            {t(
                                                'config.suitability.applyKeywordTo',
                                                'Apply keyword to'
                                            )}
                                        </p>
                                        <button
                                            role="menuitem"
                                            onClick={() =>
                                                handleAddWithScope('specific')
                                            }
                                            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                        >
                                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                {t(
                                                    'config.suitability.scopeThisSet',
                                                    'This set only'
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                {set.suggestcode} ·{' '}
                                                {grid.setcode}
                                            </div>
                                        </button>
                                        <button
                                            role="menuitem"
                                            onClick={() =>
                                                handleAddWithScope('allSets')
                                            }
                                            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                        >
                                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                {t(
                                                    'config.suitability.scopeAllSets',
                                                    'All sets in this grid'
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                {grid.setcode} ·{' '}
                                                {t(
                                                    'config.suitability.anySuggestCode',
                                                    'any suggest code'
                                                )}
                                            </div>
                                        </button>
                                        <button
                                            role="menuitem"
                                            onClick={() =>
                                                handleAddWithScope('allGrids')
                                            }
                                            className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                        >
                                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                {t(
                                                    'config.suitability.scopeGlobal',
                                                    'Global default'
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                {method.displaytext} ·{' '}
                                                {t(
                                                    'config.suitability.allGridsAndSets',
                                                    'all grids & sets'
                                                )}
                                            </div>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Keywords List */}
                    {isLoading ? (
                        <SectionLoader />
                    ) : !hasResults ? (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-4">
                                <Settings
                                    className="w-8 h-8 text-gray-400 dark:text-gray-500"
                                    aria-hidden="true"
                                />
                            </div>
                            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'config.suitability.noKeywords',
                                    'No keywords configured'
                                )}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'config.suitability.addFirstKeyword',
                                    'Add your first keyword to configure values for this product suggestion'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {displaySpecific.length > 0 && (
                                <div>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider px-1">
                                            {t(
                                                'config.suitability.configuredForSet',
                                                'Configured for this set'
                                            )}
                                        </span>
                                        <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                                    </div>
                                    <DraggableTable<ISuggestionDetail>
                                        data={displaySpecific}
                                        onReorder={handleReorder}
                                        columns={keywordColumns}
                                        keyExtractor={(item) =>
                                            item.prodsuggestdetailid
                                        }
                                        config={keywordTableConfig}
                                        emptyMessage={t(
                                            'config.suitability.noKeywords',
                                            'No keywords'
                                        )}
                                    />
                                </div>
                            )}

                            {filteredDefault.length > 0 && (
                                <div>
                                    <div className="flex items-center gap-3 mb-3 mt-2">
                                        <div className="h-px flex-1 bg-gray-200/70 dark:bg-gray-700/70" />
                                        <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider px-1">
                                            {t(
                                                'config.suitability.inheritedDefaults',
                                                'Inherited defaults'
                                            )}
                                        </span>
                                        <div className="h-px flex-1 bg-gray-200/70 dark:bg-gray-700/70" />
                                    </div>
                                    <div className="space-y-2">
                                        {filteredDefault.map((keyword) => (
                                            <KeywordCard
                                                key={
                                                    keyword.prodsuggestdetailid
                                                }
                                                keyword={keyword}
                                                isWinner={winnerIds.has(
                                                    keyword.prodsuggestdetailid
                                                )}
                                                onEdit={() => {
                                                    setEditingKeyword(keyword)
                                                    setShowKeywordEditor(true)
                                                }}
                                                onDelete={() =>
                                                    handleDelete(keyword)
                                                }
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Keyword Editor Modal */}
            {showKeywordEditor && (
                <KeywordEditor
                    keyword={editingKeyword}
                    set={set}
                    suggestmethodid={method.prodsuggestmethodid}
                    scope={editingKeyword ? undefined : scopeConfig}
                    onSave={handleSave}
                    onClose={() => {
                        setShowKeywordEditor(false)
                        setEditingKeyword(null)
                    }}
                />
            )}
        </>
    )
}

// ========== Scope Badge Component ==========
interface IScopeBadgeProps {
    keyword: ISuggestionDetail
}

function ScopeBadge({ keyword }: IScopeBadgeProps) {
    const { t } = useTranslation()
    if (!keyword.setcodes && !keyword.suggestcodes) {
        return (
            <span
                title={t(
                    'config.suitability.scopeGlobalTooltip',
                    'Applies to all grids and all sets globally'
                )}
                className="px-2 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded cursor-help"
            >
                {t('config.suitability.scopeGlobalBadge', 'Global')}
            </span>
        )
    }
    if (!keyword.suggestcodes) {
        return (
            <span
                title={t(
                    'config.suitability.scopeGridTooltip',
                    `Applies to all sets within grid "${keyword.setcodes}"`
                )}
                className="px-2 py-0.5 text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded cursor-help"
            >
                {t('config.suitability.scopeGridBadge', 'Grid-wide')}
            </span>
        )
    }
    return (
        <span
            title={t(
                'config.suitability.scopeSpecificTooltip',
                `Applies specifically to set "${keyword.suggestcodes}" in grid "${keyword.setcodes}"`
            )}
            className="px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded cursor-help"
        >
            {t('config.suitability.scopeSpecificBadge', 'Specific')}
        </span>
    )
}

// ========== Keyword Card Helpers ==========
function getKeywordBorderClass(
    keyword: ISuggestionDetail,
    isWinner: boolean
): string {
    if (isWinner) {
        if (keyword.suggestcodes)
            return 'border-l-green-500 dark:border-l-green-400'
        if (keyword.setcodes) return 'border-l-blue-500 dark:border-l-blue-400'
        return 'border-l-teal-500 dark:border-l-teal-400'
    }
    if (keyword.suggestcodes) return 'border-l-blue-300 dark:border-l-blue-700'
    if (keyword.setcodes) return 'border-l-amber-300 dark:border-l-amber-700'
    return 'border-l-gray-300 dark:border-l-gray-600'
}

// ========== Keyword Card Component ==========
interface IKeywordCardProps {
    keyword: ISuggestionDetail
    isWinner: boolean
    onEdit: () => void
    onDelete: () => void
}

function KeywordCard({
    keyword,
    isWinner,
    onEdit,
    onDelete,
}: IKeywordCardProps) {
    const { t } = useTranslation()
    const borderColorClass = getKeywordBorderClass(keyword, isWinner)

    return (
        <div
            className={clsx(
                'p-4 border border-gray-200 dark:border-gray-700 border-l-4 rounded-xl shadow-sm hover:shadow-md transition-all duration-200',
                borderColorClass,
                isWinner
                    ? 'bg-green-50/40 dark:bg-green-900/5'
                    : 'bg-white dark:bg-gray-800'
            )}
        >
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 font-mono">
                            {keyword.keyword}
                        </h4>
                        {isWinner && (
                            <span
                                title={t(
                                    'config.suitability.activeBadgeTooltip',
                                    'This row wins — highest specificity for this keyword, used at runtime'
                                )}
                                className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded flex items-center gap-1 cursor-help"
                            >
                                <CheckCircle
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                />
                                {t('config.suitability.activeBadge', 'Active')}
                            </span>
                        )}
                        {keyword.isformula && (
                            <span
                                title={t(
                                    'config.suitability.formulaBadgeTooltip',
                                    'Keyword value is evaluated as a JavaScript expression at runtime. Use @KEYWORD to reference other keywords.'
                                )}
                                className="px-2 py-0.5 text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded flex items-center gap-1 cursor-help"
                            >
                                <Code className="w-3 h-3" aria-hidden="true" />
                                {t('config.suitability.formula', 'Formula')}
                            </span>
                        )}
                        <ScopeBadge keyword={keyword} />
                        <span
                            title={
                                keyword.keywordtype === 'REPEATER'
                                    ? t(
                                          'config.suitability.repeaterTooltip',
                                          'Value repeats for each iteration in a loop'
                                      )
                                    : t(
                                          'config.suitability.stringTooltip',
                                          'Single static string value'
                                      )
                            }
                            className="px-2 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded cursor-help"
                        >
                            {keyword.keywordtype}
                        </span>
                    </div>
                    <div className="flex items-start gap-3">
                        <span className="text-sm text-gray-500 dark:text-gray-400 shrink-0">
                            {t('config.suitability.value', 'Value')}:
                        </span>
                        <code
                            className={clsx(
                                'text-sm flex-1',
                                keyword.isformula
                                    ? 'text-purple-700 dark:text-purple-300 font-mono'
                                    : 'text-gray-900 dark:text-gray-100'
                            )}
                        >
                            {keyword.keywordvalue}
                        </code>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-2">
                        <span>
                            {t('config.suitability.seq', 'Seq')}:{' '}
                            {keyword.sequenceno}
                        </span>
                        {keyword.addlcondition && (
                            <>
                                <span>•</span>
                                <span className="font-mono">
                                    {t('config.suitability.skipIf', 'Skip if')}:{' '}
                                    {keyword.addlcondition}
                                </span>
                            </>
                        )}
                        {keyword.usepackageconfigonly && (
                            <>
                                <span>•</span>
                                <span className="text-blue-600 dark:text-blue-400">
                                    {t(
                                        'config.suitability.packageConfigOnly',
                                        'Package config only'
                                    )}
                                </span>
                            </>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1 ml-4">
                    <Button
                        variant="ghost-primary"
                        size="xs"
                        icon={<Edit2 className="w-4 h-4" />}
                        onClick={onEdit}
                        aria-label={t(
                            'config.suitability.editKeywordAria',
                            `Edit keyword ${keyword.keyword}`
                        )}
                    />
                    <Button
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 className="w-4 h-4" />}
                        onClick={onDelete}
                        aria-label={t(
                            'config.suitability.deleteKeywordAria',
                            `Delete keyword ${keyword.keyword}`
                        )}
                        className="hover:!text-rose-600 hover:!bg-rose-50 dark:hover:!bg-rose-900/20"
                    />
                </div>
            </div>
        </div>
    )
}
