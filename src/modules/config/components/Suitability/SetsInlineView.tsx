/**
 * SetsInlineView Component
 * Displays and manages suggestion sets for a specific grid
 */

import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Edit2, Trash2, Package, Settings, Code } from 'lucide-react'
import { Button, SectionLoader, DraggableTable } from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISuggestionSet,
    ISaveSuggestionSetRequest,
    ISetsInlineViewProps,
} from '../../types/suggestion.types'
import { useSuggestSets, useSaveSuggestSets } from '../../hooks/useSuggestion'
import { SuggestionSetEditor } from './SuggestionSetEditor'
import { PATHS } from '@/routes/paths'

export function SetsInlineView({
    method,
    grid,
    onBackToMethods,
    onBackToGrids,
}: ISetsInlineViewProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { showSuccess, showError } = useFeedbackContext()
    const [showSetEditor, setShowSetEditor] = useState(false)
    const [editingSet, setEditingSet] = useState<ISuggestionSet | null>(null)
    const [localSets, setLocalSets] = useState<ISuggestionSet[] | null>(null)

    const navigateToKeywords = useCallback(
        (set: ISuggestionSet) => {
            navigate(
                PATHS.CONFIG.SUITABILITY_KEYWORDS.replace(
                    ':methodId',
                    method.prodsuggestmethodid
                )
                    .replace(':gridId', grid.prodsuggestgridid)
                    .replace(':setId', set.prodsuggestsetid)
            )
        },
        [navigate, method.prodsuggestmethodid, grid.prodsuggestgridid]
    )

    const { data: sets = [], isLoading } = useSuggestSets({
        setcode: grid.setcode,
    })

    const saveSets = useSaveSuggestSets()

    // Sort by sequenceno; use localSets when reordering, otherwise API data
    const sortedSets = useMemo(() => {
        const source = localSets ?? sets
        return [...source].sort(
            (a, b) => (a.sequenceno ?? 0) - (b.sequenceno ?? 0)
        )
    }, [localSets, sets])

    const handleAddSet = () => {
        setEditingSet(null)
        setShowSetEditor(true)
    }

    const handleEditSet = (set: ISuggestionSet) => {
        setEditingSet(set)
        setShowSetEditor(true)
    }

    const handleDeleteSet = (set: ISuggestionSet) => {
        if (
            !window.confirm(
                t(
                    'config.suitability.confirmDeleteSet',
                    `Delete set "${set.suggestname}"? This cannot be undone.`
                )
            )
        )
            return
        saveSets.mutate(
            [
                {
                    ...set,
                    metadata: set.metadata
                        ? JSON.stringify(set.metadata)
                        : '{}',
                    isdeleted: true,
                },
            ],
            {
                onSuccess: () =>
                    showSuccess(
                        t('config.suitability.setDeleted', 'Set deleted')
                    ),
                onError: () =>
                    showError(
                        t(
                            'config.suitability.setDeleteError',
                            'Failed to delete set'
                        )
                    ),
            }
        )
    }

    const handleSaveSet = (data: ISaveSuggestionSetRequest) => {
        saveSets.mutate(
            [
                {
                    prodsuggestsetid: data.prodsuggestsetid,
                    setcode: data.setcode,
                    productid: data.productid,
                    suggestcode: data.suggestcode,
                    suggestname: data.suggestname,
                    sequenceno: data.sequenceno,
                    addlcondition: data.addlcondition,
                    metadata: data.metadata
                        ? JSON.stringify(data.metadata)
                        : '{}',
                },
            ],
            {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.suitability.setSaved',
                            'Set saved successfully'
                        )
                    )
                    setShowSetEditor(false)
                    setEditingSet(null)
                },
                onError: () =>
                    showError(
                        t(
                            'config.suitability.setSaveError',
                            'Failed to save set'
                        )
                    ),
            }
        )
    }

    const handleCloseEditor = () => {
        setShowSetEditor(false)
        setEditingSet(null)
    }

    const handleReorder = useCallback(
        (reordered: ISuggestionSet[]) => {
            // Update local state immediately for UI responsiveness
            const updated = reordered.map((set, idx) => ({
                ...set,
                sequenceno: idx + 1,
            }))
            setLocalSets(updated)

            // Persist new sequence numbers
            saveSets.mutate(
                updated.map((set) => ({
                    ...set,
                    metadata: set.metadata
                        ? JSON.stringify(set.metadata)
                        : '{}',
                })),
                {
                    onSuccess: () => setLocalSets(null),
                    onError: () => {
                        setLocalSets(null)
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
        [saveSets, showError, t]
    )

    const tableConfig: IDraggableTableConfig = useMemo(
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

    const columns: IDraggableColumn<ISuggestionSet>[] = useMemo(
        () => [
            {
                key: 'suggestname',
                header: t('config.suitability.name', 'Name'),
                render: (set) => (
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {set.suggestname}
                        </span>
                        <span
                            className={clsx(
                                'px-2 py-0.5 text-xs font-medium rounded',
                                set.status === 'ACTV'
                                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                            )}
                        >
                            {set.status}
                        </span>
                    </div>
                ),
            },
            {
                key: 'suggestcode',
                header: t('config.suitability.code', 'Code'),
                render: (set) => (
                    <span className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                        <Code className="w-3 h-3" />
                        {set.suggestcode}
                    </span>
                ),
            },
            {
                key: 'productid',
                header: t('config.suitability.productIdLabel', 'Product ID'),
                render: (set) => (
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        {set.productid}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (set) => (
                    <div className="flex items-center gap-1 justify-end">
                        <Button
                            variant="ghost-primary"
                            size="xs"
                            icon={<Edit2 className="w-4 h-4" />}
                            onClick={() => handleEditSet(set)}
                            aria-label={t('common.edit', 'Edit')}
                        />
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Settings className="w-4 h-4" />}
                            onClick={() => navigateToKeywords(set)}
                            aria-label={t(
                                'config.suitability.configureKeywords',
                                'Configure Keywords'
                            )}
                            className="hover:!text-blue-600 dark:hover:!text-blue-400"
                        />
                        <Button
                            variant="ghost"
                            size="xs"
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => handleDeleteSet(set)}
                            aria-label={t('common.delete', 'Delete')}
                            disabled={saveSets.isPending}
                            className="hover:!text-red-600 dark:hover:!text-red-400"
                        />
                    </div>
                ),
            },
        ],
        [t, saveSets.isPending]
    )

    return (
        <>
            <div className="space-y-6 animate-fade-in">
                {/* Content */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {t(
                                'config.suitability.setsDesc',
                                'Map setcodes to products with suggestion codes'
                            )}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            icon={<Plus className="w-4 h-4" />}
                            onClick={handleAddSet}
                        >
                            {t('config.suitability.addSet', 'Add Set')}
                        </Button>
                    </div>

                    {isLoading ? (
                        <SectionLoader />
                    ) : sortedSets.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-4">
                                <Package className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                            </div>
                            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'config.suitability.noSets',
                                    'No suggestion sets configured for this setcode'
                                )}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'config.suitability.addFirstSet',
                                    'Add sets to define product suggestions'
                                )}
                            </p>
                        </div>
                    ) : (
                        <DraggableTable<ISuggestionSet>
                            data={sortedSets}
                            onReorder={handleReorder}
                            columns={columns}
                            keyExtractor={(item) => item.prodsuggestsetid}
                            config={tableConfig}
                            emptyMessage={t(
                                'config.suitability.noSets',
                                'No suggestion sets'
                            )}
                        />
                    )}
                </div>
            </div>

            {/* Set Editor Modal */}
            {showSetEditor && (
                <SuggestionSetEditor
                    set={editingSet}
                    setcode={grid.setcode}
                    onSave={handleSaveSet}
                    onClose={handleCloseEditor}
                />
            )}
        </>
    )
}
