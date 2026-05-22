/**
 * Suitability/Suggestion Configuration Page
 * Manages product suggestion methods, grids, dependencies, sets, and details
 */

import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import {
    ChevronRight,
    Edit2,
    Lightbulb,
    Link,
    Plus,
    RefreshCw,
    Trash2,
} from 'lucide-react'
import { Badge, SectionLoader } from '@/components/ui'
import {
    DraggableTable,
    type IDraggablePaginationConfig,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISuggestionMethod,
    ISaveSuggestionMethodRequest,
} from '../types/suggestion.types'
import {
    SuggestionMethodEditor,
    DependenciesModal,
} from '../components/Suitability'
import {
    useSuggestMethods,
    useSaveSuggestMethods,
    useSuggestDependencies,
} from '../hooks/useSuggestion'
import { useLobSubLobMaster } from '@/hooks/queries/useLobSubLobMaster'
import { getLobDisplay, getSubLobDisplay } from '@/services/lobService'
import { getLobUI } from '@/constants/lobConstants'
import { PATHS } from '@/routes/paths'

// ─── Table config ─────────────────────────────────────────────────────────────
const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
    enableExpandableRows: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

const SEARCH_KEYS: (keyof ISuggestionMethod)[] = [
    'suggestionmethod',
    'displaytext',
    'lob',
]

/** Shows dependency count, fetching from API for methods with dependency=true */
function DependencyCount({ method }: { method: ISuggestionMethod }) {
    const { data: deps = [] } = useSuggestDependencies(
        { prodsuggestmethodid: method.prodsuggestmethodid },
        method.dependency
    )
    const count = method.dependency ? deps.length : 0

    return count > 0 ? (
        <span className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 cursor-pointer hover:text-blue-800 dark:hover:text-blue-300">
            <Link className="w-3 h-3" />
            <span className="font-medium">{count} deps</span>
        </span>
    ) : (
        <span className="text-slate-400 text-xs">0 deps</span>
    )
}

/** Inline expanded row showing dependency details */
function ExpandedDependencyRow({ method }: { method: ISuggestionMethod }) {
    const { t } = useTranslation()
    const { data: deps = [], isLoading } = useSuggestDependencies({
        prodsuggestmethodid: method.prodsuggestmethodid,
    })

    if (isLoading) return <SectionLoader />

    if (deps.length === 0) {
        return (
            <p className="text-xs text-slate-400 italic px-2 py-3">
                {t(
                    'config.suitability.noDependencies',
                    'No dependencies configured'
                )}
            </p>
        )
    }

    return (
        <div className="px-2 py-3">
            <div className="flex items-center gap-2 mb-2">
                <Link className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {t('config.suitability.dependencies', 'Dependencies')}
                    <span className="ml-1.5 text-slate-400 normal-case font-normal">
                        {deps.length}{' '}
                        {t('config.suitability.defined', 'defined')}
                    </span>
                </span>
            </div>
            <div className="grid grid-cols-[1fr_100px_80px_80px] gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 pb-1 border-b border-slate-100 dark:border-slate-700/40">
                <span>{t('config.suitability.keyword', 'Keyword')}</span>
                <span>{t('config.suitability.datatype', 'Data Type')}</span>
                <span>{t('config.suitability.comparer', 'Comparer')}</span>
                <span>
                    {t('config.suitability.fieldSource', 'Field Source')}
                </span>
            </div>
            {deps.map((dep) => (
                <div
                    key={dep.prodsuggestdependencyid}
                    className="grid grid-cols-[1fr_100px_80px_80px] gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 border-b border-slate-50 dark:border-slate-700/20 last:border-b-0"
                >
                    <span className="font-mono font-medium">
                        {dep.dependencykeyword}
                    </span>
                    <span>{dep.datatype}</span>
                    <span>{dep.comparer}</span>
                    <span>{dep.chkfieldsource ? 'Yes' : 'No'}</span>
                </div>
            ))}
        </div>
    )
}

export function SuitabilityList() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { showSuccess, showError } = useFeedbackContext()
    const [searchTerm, setSearchTerm] = useState('')
    const [filterLob, setFilterLob] = useState('')
    const [filterSubLob, setFilterSubLob] = useState('')
    const [showMethodEditor, setShowMethodEditor] = useState(false)
    const [editingMethod, setEditingMethod] =
        useState<ISuggestionMethod | null>(null)
    const [managingDependenciesForMethod, setManagingDependenciesForMethod] =
        useState<ISuggestionMethod | null>(null)

    const navigateToGrids = useCallback(
        (method: ISuggestionMethod) => {
            navigate(
                PATHS.CONFIG.SUITABILITY_GRIDS.replace(
                    ':methodId',
                    method.prodsuggestmethodid
                )
            )
        },
        [navigate]
    )

    // Fetch all methods (no LOB filter — API returns all)
    const {
        data: methods = [],
        isLoading,
        isFetching,
        refetch,
    } = useSuggestMethods({})
    const saveMethods = useSaveSuggestMethods()
    const { data: lobSubLobData = [] } = useLobSubLobMaster()

    // Derive unique LOB/SubLOB options from data with display names
    const availableLobs = useMemo(() => {
        const lobs = new Set<string>()
        methods.forEach((m) => {
            if (m.lob) lobs.add(m.lob)
        })
        return Array.from(lobs)
            .map((code) => ({
                value: code,
                label: getLobDisplay(lobSubLobData, code),
            }))
            .sort((a, b) => a.label.localeCompare(b.label))
    }, [methods, lobSubLobData])

    const availableSubLobs = useMemo(() => {
        if (!filterLob) return []
        const sublobs = new Set<string>()
        methods.forEach((m) => {
            if (m.lob === filterLob && m.sublob) sublobs.add(m.sublob)
        })
        return Array.from(sublobs)
            .map((code) => ({
                value: code,
                label: getSubLobDisplay(lobSubLobData, code),
            }))
            .sort((a, b) => a.label.localeCompare(b.label))
    }, [methods, filterLob, lobSubLobData])

    // Client-side LOB/SubLOB filtering (text search handled by DraggableTable)
    const filteredMethods = useMemo(() => {
        let result = methods
        if (filterLob) result = result.filter((m) => m.lob === filterLob)
        if (filterSubLob)
            result = result.filter((m) => m.sublob === filterSubLob)
        return result
    }, [methods, filterLob, filterSubLob])

    // Handlers
    const handleAdd = useCallback(() => {
        setEditingMethod(null)
        setShowMethodEditor(true)
    }, [])

    const handleSaveMethod = (data: ISaveSuggestionMethodRequest) => {
        saveMethods.mutate(
            [
                {
                    prodsuggestmethodid: data.prodsuggestmethodid,
                    lob: data.lob,
                    sublob: data.sublob,
                    suggestionmethod: data.suggestionmethod,
                    displaytext: data.displaytext,
                    metadata: data.metadata
                        ? JSON.stringify(data.metadata)
                        : '{}',
                    dependency: data.dependency,
                    filtercondition: data.filtercondition,
                },
            ],
            {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.suitability.methodSaved',
                            'Method saved successfully'
                        )
                    )
                    setShowMethodEditor(false)
                    setEditingMethod(null)
                },
                onError: () =>
                    showError(
                        t(
                            'config.suitability.methodSaveError',
                            'Failed to save method'
                        )
                    ),
            }
        )
    }

    const handleDeleteMethod = (method: ISuggestionMethod) => {
        if (
            !window.confirm(
                t(
                    'config.suitability.confirmDeleteMethod',
                    `Delete method "${method.displaytext}"? This cannot be undone.`
                )
            )
        )
            return
        saveMethods.mutate(
            [
                {
                    ...method,
                    metadata: method.metadata
                        ? JSON.stringify(method.metadata)
                        : '{}',
                    isdeleted: true,
                },
            ],
            {
                onSuccess: () =>
                    showSuccess(
                        t('config.suitability.methodDeleted', 'Method deleted')
                    ),
                onError: () =>
                    showError(
                        t(
                            'config.suitability.methodDeleteError',
                            'Failed to delete method'
                        )
                    ),
            }
        )
    }

    const handleCloseEditor = () => {
        setShowMethodEditor(false)
        setEditingMethod(null)
    }

    // ListingHeader config
    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: (
                    <RefreshCw
                        className={clsx(
                            'w-4 h-4',
                            isFetching && 'animate-spin'
                        )}
                    />
                ),
                onClick: () => refetch(),
                variant: 'outline',
                disabled: isFetching,
            },
            {
                key: 'add',
                label: t('config.suitability.addMethod', 'Add Method'),
                icon: <Plus className="w-4 h-4" />,
                onClick: handleAdd,
                variant: 'primary',
            },
        ],
        [t, isFetching, refetch, handleAdd]
    )

    const filterFields = useMemo(
        () => [
            {
                id: 'lob',
                label: t('config.suitability.lob', 'LOB'),
                type: 'select' as const,
                options: availableLobs,
            },
            ...(availableSubLobs.length > 0
                ? [
                      {
                          id: 'sublob',
                          label: t('config.suitability.sublob', 'Sub-LOB'),
                          type: 'select' as const,
                          options: availableSubLobs,
                      },
                  ]
                : []),
        ],
        [t, availableLobs, availableSubLobs]
    )

    const filterValues = useMemo(
        () => ({
            lob: filterLob,
            sublob: filterSubLob,
        }),
        [filterLob, filterSubLob]
    )

    const handleFilterChange = (id: string, value: string) => {
        if (id === 'lob') {
            setFilterLob(value)
            setFilterSubLob('')
        }
        if (id === 'sublob') setFilterSubLob(value)
    }

    const handleFilterClear = () => {
        setFilterLob('')
        setFilterSubLob('')
    }

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.nav.suitability', 'Suggestion/Suitability')}
                subtitle={t(
                    'config.suitability.selectLobSubLob',
                    'Configure product suggestion rules, grids, sets, and keyword mappings'
                )}
                icon={Lightbulb}
                actions={headerActions}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('common.search', 'Search methods...')}
                filters={filterFields}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                onFilterClear={handleFilterClear}
                filterMode="inline"
            />

            {/* Content */}
            {isLoading ? (
                <SectionLoader />
            ) : (
                <>
                    <DraggableTable<ISuggestionMethod>
                        columns={[
                            {
                                key: 'displaytext',
                                header: t(
                                    'config.suitability.methodName',
                                    'Method Name'
                                ),
                                render: (method) => (
                                    <button
                                        type="button"
                                        className="text-left group flex items-center gap-2"
                                        onClick={() => navigateToGrids(method)}
                                    >
                                        <span className="font-semibold text-slate-800 dark:text-slate-100 text-xs group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                            {method.displaytext}
                                        </span>
                                        <span className="text-2xs text-slate-400 font-mono">
                                            {method.suggestionmethod}
                                        </span>
                                    </button>
                                ),
                            },
                            {
                                key: 'lob',
                                header: t('config.suitability.lob', 'LOB'),
                                render: (method) => {
                                    const lobUI = getLobUI(method.lob)
                                    return (
                                        <span
                                            className={clsx(
                                                'inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full',
                                                lobUI.bgColor,
                                                lobUI.iconColor
                                            )}
                                        >
                                            {getLobDisplay(
                                                lobSubLobData,
                                                method.lob
                                            )}
                                        </span>
                                    )
                                },
                            },
                            {
                                key: 'sublob',
                                header: t(
                                    'config.suitability.sublob',
                                    'Sub-LOB'
                                ),
                                render: (method) =>
                                    method.sublob ? (
                                        <Badge size="xs" variant="outline">
                                            {getSubLobDisplay(
                                                lobSubLobData,
                                                method.sublob
                                            )}
                                        </Badge>
                                    ) : (
                                        <span className="text-slate-400 text-xs">
                                            —
                                        </span>
                                    ),
                            },
                            {
                                key: 'dependency',
                                header: t(
                                    'config.suitability.dependencies',
                                    'Dependencies'
                                ),
                                expandable: true,
                                width: '7rem',
                                render: (method) => (
                                    <DependencyCount method={method} />
                                ),
                            },
                            {
                                key: 'actions',
                                header: t('common.actions', 'Actions'),
                                align: 'center',
                                cellType: 'actions',
                                width: '9rem',
                                render: (method) => (
                                    <div
                                        className="flex gap-1 justify-center"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {method.dependency && (
                                            <TooltipIconButton
                                                tooltip={t(
                                                    'config.suitability.manageDependencies',
                                                    'Manage Dependencies'
                                                )}
                                                icon={
                                                    <Link className="w-3.5 h-3.5" />
                                                }
                                                onClick={() =>
                                                    setManagingDependenciesForMethod(
                                                        method
                                                    )
                                                }
                                                className="p-1! text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30"
                                            />
                                        )}
                                        <TooltipIconButton
                                            tooltip={t('common.edit', 'Edit')}
                                            icon={
                                                <Edit2 className="w-3.5 h-3.5" />
                                            }
                                            onClick={() => {
                                                setEditingMethod(method)
                                                setShowMethodEditor(true)
                                            }}
                                            className="p-1! text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/30"
                                        />
                                        <TooltipIconButton
                                            tooltip={t(
                                                'common.delete',
                                                'Delete'
                                            )}
                                            icon={
                                                <Trash2 className="w-3.5 h-3.5" />
                                            }
                                            onClick={() =>
                                                handleDeleteMethod(method)
                                            }
                                            className="p-1! text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30"
                                        />
                                        <TooltipIconButton
                                            tooltip={t(
                                                'config.suitability.viewGrids',
                                                'View Grids'
                                            )}
                                            icon={
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            }
                                            onClick={() =>
                                                navigateToGrids(method)
                                            }
                                            className="p-1! text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30"
                                        />
                                    </div>
                                ),
                            },
                        ]}
                        data={filteredMethods}
                        keyExtractor={(m) => m.prodsuggestmethodid}
                        config={TABLE_CONFIG}
                        pagination={PAGINATION_CONFIG}
                        searchTerm={searchTerm}
                        searchKeys={SEARCH_KEYS}
                        renderExpandedRow={(method) =>
                            method.dependency ? (
                                <ExpandedDependencyRow method={method} />
                            ) : null
                        }
                        emptyMessage={t(
                            'config.suitability.noMethods',
                            'No suggestion methods configured'
                        )}
                        emptyIcon={
                            <Lightbulb className="w-10 h-10 text-amber-300 dark:text-amber-700" />
                        }
                    />

                    {/* Method Editor Modal */}
                    {showMethodEditor && (
                        <SuggestionMethodEditor
                            method={editingMethod}
                            onSave={handleSaveMethod}
                            onClose={handleCloseEditor}
                        />
                    )}

                    {/* Dependencies Management Modal */}
                    {managingDependenciesForMethod && (
                        <DependenciesModal
                            method={managingDependenciesForMethod}
                            onClose={() =>
                                setManagingDependenciesForMethod(null)
                            }
                        />
                    )}
                </>
            )}
        </div>
    )
}
