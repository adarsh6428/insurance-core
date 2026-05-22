/**
 * GridsPanel Component
 * Displays and manages suggestion grids for a selected method
 */

import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useTranslation } from '@/context/LanguageContext'
import { Plus, Edit2, Trash2, Grid3x3, Package } from 'lucide-react'
import { Button, SectionLoader, SectionHeader } from '@/components/ui'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type {
    ISuggestionGrid,
    ISaveSuggestionGridRequest,
    IGridsPanelProps,
} from '../../types/suggestion.types'
import {
    useSuggestGrids,
    useSaveSuggestGrids,
    useSuggestDependencies,
} from '../../hooks/useSuggestion'
import { SuggestionGridEditor } from './SuggestionGridEditor'
import { PATHS } from '@/routes/paths'

/** Extracts a metadata value for a specific key from a grid's metadata */
function getMetadataValue(
    metadata: ISuggestionGrid['metadata'],
    key: string
): string {
    if (!metadata) return '-'
    try {
        const parsed =
            typeof metadata === 'string' ? JSON.parse(metadata) : metadata
        if (!Array.isArray(parsed) || parsed.length === 0) return '-'
        const value = (parsed[0] as Record<string, unknown>)[key]
        return value != null ? String(value) : '-'
    } catch {
        return '-'
    }
}

/** Collects all unique metadata keys from grids (fallback when no dependencies) */
function getMetadataKeys(grids: ISuggestionGrid[]): string[] {
    const keys = new Set<string>()
    for (const grid of grids) {
        if (!grid.metadata) continue
        try {
            const parsed =
                typeof grid.metadata === 'string'
                    ? JSON.parse(grid.metadata)
                    : grid.metadata
            if (Array.isArray(parsed) && parsed.length > 0) {
                Object.keys(parsed[0] as Record<string, unknown>).forEach((k) =>
                    keys.add(k)
                )
            }
        } catch {
            // skip
        }
    }
    return Array.from(keys)
}

export function GridsPanel({ method, onBack }: IGridsPanelProps) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const { showSuccess, showError } = useFeedbackContext()
    const [showGridEditor, setShowGridEditor] = useState(false)
    const [editingGrid, setEditingGrid] = useState<ISuggestionGrid | null>(null)

    const navigateToSets = useCallback(
        (grid: ISuggestionGrid) => {
            navigate(
                PATHS.CONFIG.SUITABILITY_SETS.replace(
                    ':methodId',
                    method.prodsuggestmethodid
                ).replace(':gridId', grid.prodsuggestgridid)
            )
        },
        [navigate, method.prodsuggestmethodid]
    )

    const { data: grids = [], isLoading: isLoadingGrids } = useSuggestGrids({
        prodsuggestmethodid: method.prodsuggestmethodid,
    })

    const { data: dependencies = [] } = useSuggestDependencies({
        prodsuggestmethodid: method.prodsuggestmethodid,
    })

    // Use dependency keywords as columns; fallback to keys found in metadata
    const metadataColumns =
        dependencies.length > 0
            ? dependencies.map((d) => d.dependencykeyword)
            : getMetadataKeys(grids)

    const saveGrids = useSaveSuggestGrids()

    const handleAddGrid = () => {
        setEditingGrid(null)
        setShowGridEditor(true)
    }

    const handleEditGrid = (grid: ISuggestionGrid) => {
        setEditingGrid(grid)
        setShowGridEditor(true)
    }

    const handleDeleteGrid = (grid: ISuggestionGrid) => {
        if (
            !window.confirm(
                t(
                    'config.suitability.confirmDeleteGrid',
                    `Delete grid "${grid.setcode}"? This cannot be undone.`
                )
            )
        )
            return
        saveGrids.mutate(
            [
                {
                    ...grid,
                    metadata: grid.metadata
                        ? JSON.stringify(grid.metadata)
                        : '{}',
                    isdeleted: true,
                },
            ],
            {
                onSuccess: () =>
                    showSuccess(
                        t('config.suitability.gridDeleted', 'Grid deleted')
                    ),
                onError: () =>
                    showError(
                        t(
                            'config.suitability.gridDeleteError',
                            'Failed to delete grid'
                        )
                    ),
            }
        )
    }

    const handleSaveGrid = (data: ISaveSuggestionGridRequest) => {
        saveGrids.mutate(
            [
                {
                    prodsuggestgridid: data.prodsuggestgridid,
                    prodsuggestmethodid: data.prodsuggestmethodid,
                    setcode: data.setcode,
                    metadata: data.metadata
                        ? JSON.stringify(data.metadata)
                        : '{}',
                },
            ],
            {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.suitability.gridSaved',
                            'Grid saved successfully'
                        )
                    )
                    setShowGridEditor(false)
                    setEditingGrid(null)
                },
                onError: () =>
                    showError(
                        t(
                            'config.suitability.gridSaveError',
                            'Failed to save grid'
                        )
                    ),
            }
        )
    }

    const handleCloseEditor = () => {
        setShowGridEditor(false)
        setEditingGrid(null)
    }

    return (
        <>
            <div className="space-y-6 animate-fade-in">
                {/* Grids Content */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                    <SectionHeader
                        icon={<Grid3x3 className="w-5 h-5" />}
                        title={t(
                            'config.suitability.grids',
                            'Grids Configuration'
                        )}
                        subtitle={t(
                            'config.suitability.gridsDesc',
                            'Map setcodes with metadata filters for this method'
                        )}
                        variant="minimal"
                        action={
                            <Button
                                variant="primary"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={handleAddGrid}
                            >
                                {t('config.suitability.addGrid', 'Add Grid')}
                            </Button>
                        }
                    />

                    {isLoadingGrids ? (
                        <SectionLoader />
                    ) : grids.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-4">
                                <Grid3x3 className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                            </div>
                            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                {t(
                                    'config.suitability.noGrids',
                                    'No grids configured for this method'
                                )}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t(
                                    'config.suitability.addFirstGrid',
                                    'Add a grid to define setcode mappings'
                                )}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                                        <th className="text-left px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">
                                            {t(
                                                'config.suitability.setcode',
                                                'Setcode'
                                            )}
                                        </th>
                                        <th className="text-left px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">
                                            {t(
                                                'config.suitability.status',
                                                'Status'
                                            )}
                                        </th>
                                        {metadataColumns.map((col) => (
                                            <th
                                                key={col}
                                                className="text-left px-4 py-3 font-semibold text-gray-700 dark:text-gray-300 capitalize"
                                            >
                                                {col}
                                            </th>
                                        ))}
                                        <th className="text-right px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">
                                            {t('common.actions', 'Actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {grids.map((grid) => (
                                        <tr
                                            key={grid.prodsuggestgridid}
                                            className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                                        >
                                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                                                {grid.setcode}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={clsx(
                                                        'px-2 py-0.5 text-xs font-medium rounded',
                                                        grid.status === 'ACTV'
                                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                                                    )}
                                                >
                                                    {grid.status}
                                                </span>
                                            </td>
                                            {metadataColumns.map((col) => (
                                                <td
                                                    key={col}
                                                    className="px-4 py-3 text-gray-700 dark:text-gray-300"
                                                >
                                                    {getMetadataValue(
                                                        grid.metadata,
                                                        col
                                                    )}
                                                </td>
                                            ))}
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="xs"
                                                        icon={
                                                            <Package className="w-4 h-4" />
                                                        }
                                                        onClick={() =>
                                                            navigateToSets(grid)
                                                        }
                                                        aria-label={t(
                                                            'config.suitability.manageSets',
                                                            'Manage Suggestion Sets'
                                                        )}
                                                        className="hover:!text-purple-600 dark:hover:!text-purple-400"
                                                    />
                                                    <Button
                                                        variant="ghost-primary"
                                                        size="xs"
                                                        icon={
                                                            <Edit2 className="w-4 h-4" />
                                                        }
                                                        onClick={() =>
                                                            handleEditGrid(grid)
                                                        }
                                                        aria-label={t(
                                                            'common.edit',
                                                            'Edit'
                                                        )}
                                                    />
                                                    <Button
                                                        variant="ghost"
                                                        size="xs"
                                                        icon={
                                                            <Trash2 className="w-4 h-4" />
                                                        }
                                                        onClick={() =>
                                                            handleDeleteGrid(
                                                                grid
                                                            )
                                                        }
                                                        aria-label={t(
                                                            'common.delete',
                                                            'Delete'
                                                        )}
                                                        disabled={
                                                            saveGrids.isPending
                                                        }
                                                        className="hover:!text-red-600 dark:hover:!text-red-400"
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Grid Editor Modal */}
            {showGridEditor && (
                <SuggestionGridEditor
                    grid={editingGrid}
                    methodId={method.prodsuggestmethodid}
                    onSave={handleSaveGrid}
                    onClose={handleCloseEditor}
                />
            )}
        </>
    )
}
