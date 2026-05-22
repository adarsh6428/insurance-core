import { FunctionSquare, Plus, Edit, Trash2, Settings } from 'lucide-react'
import React, { useState, useMemo, useCallback } from 'react'
import { useLocation } from 'react-router-dom'

import {
    DraggableTable,
    IconButton,
    Tooltip,
    DeleteConfirmModal,
    ListingHeader,
} from '@/components/ui'
import type {
    IDraggableColumn,
    IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import FunctionsEditModal from '@/modules/config/components/Functions/FunctionsEditModal'
import { FunctionSettingsPanel } from '@/modules/config/components/Functions/FunctionSettingsPanel'
import {
    useFunctions,
    useDeleteFunction,
} from '@/modules/config/hooks/useFunctions'
import { useFeedbackContext } from '@/components/ui/feedback/FeedbackProvider'
import type { IFunctionItem } from '@/modules/config/types/functions'

// ============================================================================
// Component
// ============================================================================

export const FunctionsList: React.FC = () => {
    const { t } = useTranslation()
    const location = useLocation()
    const routeServiceCode = (location.state as { servicecode?: string })
        ?.servicecode
    const servicecode = routeServiceCode || 'productconfig'
    const { showSuccess, showError } = useFeedbackContext()
    const [searchValue, setSearchValue] = useState('')
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingFunction, setEditingFunction] =
        useState<IFunctionItem | null>(null)
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
    const [deletingFunction, setDeletingFunction] =
        useState<IFunctionItem | null>(null)
    const [settingsFunction, setSettingsFunction] =
        useState<IFunctionItem | null>(null)
    const [isSettingsPanelOpen, setIsSettingsPanelOpen] = useState(false)

    // Use React Query hooks
    const { data: functions = [], isLoading } = useFunctions(servicecode)
    const deleteFunction = useDeleteFunction()

    // Filter functions based on search
    const filteredFunctions = useMemo(() => {
        if (!searchValue) return functions

        const term = searchValue.toLowerCase()
        return functions.filter(
            (fn) =>
                fn.functionname?.toLowerCase().includes(term) ||
                fn.lob?.toLowerCase().includes(term) ||
                fn.sublob?.toLowerCase().includes(term) ||
                fn.transactioncode?.toLowerCase().includes(term) ||
                String(fn.productid)?.toLowerCase().includes(term)
        )
    }, [functions, searchValue])

    // Table configuration
    const tableConfig: IDraggableTableConfig = useMemo(
        () => ({
            enableDragDrop: false,
            enableArrowReorder: false,
            enableSequenceInput: false,
            enableSearch: false,
            enableSave: false,
            enablePagination: true,
            enableExpandableRows: false,
        }),
        []
    )

    // Table columns
    const columns: IDraggableColumn<IFunctionItem>[] = useMemo(
        () => [
            {
                key: 'functionname',
                header: t('config.formula.functionName', 'Function Name'),
                minWidth: '200px',
                render: (item) => (
                    <div className="flex items-center gap-2">
                        <FunctionSquare className="w-4 h-4 text-primary-500" />
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                            {item.functionname || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'lob',
                header: t('config.formula.lob', 'LOB'),
                width: '120px',
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                        {item.lob || '—'}
                    </span>
                ),
            },
            {
                key: 'sublob',
                header: t('config.formula.subLob', 'SUB LOB'),
                width: '120px',
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                        {item.sublob || '—'}
                    </span>
                ),
            },
            {
                key: 'transactioncode',
                header: t('config.formula.transactionCode', 'Transaction Code'),
                width: '150px',
                render: (item) => (
                    <code className="px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded">
                        {item.transactioncode || '—'}
                    </code>
                ),
            },
            {
                key: 'productid',
                header: t('config.formula.productId', 'Product Id'),
                width: '100px',
                render: (item) => (
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                        {item.productid || '—'}
                    </span>
                ),
            },
            {
                key: '_actions',
                header: '',
                width: '120px',
                align: 'center' as const,
                render: (item) => (
                    <div className="flex items-center justify-center gap-1">
                        <Tooltip content={t('common.edit', 'Edit')}>
                            <IconButton
                                variant="ghost-primary"
                                size="sm"
                                icon={<Edit size={14} />}
                                onClick={() => handleEditFunction(item)}
                                aria-label={t('common.edit', 'Edit')}
                            />
                        </Tooltip>
                        <Tooltip content={t('common.delete', 'Delete')}>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Trash2 size={14} />}
                                onClick={() => handleDeleteFunction(item)}
                                className="!text-red-400 hover:!text-red-600 hover:!bg-red-50 dark:hover:!text-red-400 dark:hover:!bg-red-900/20"
                                aria-label={t('common.delete', 'Delete')}
                            />
                        </Tooltip>
                        <Tooltip content={t('common.settings', 'Settings')}>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                icon={<Settings size={14} />}
                                onClick={() => handleSettingsFunction(item)}
                                aria-label={t('common.settings', 'Settings')}
                            />
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t]
    )

    const handleAddFunction = useCallback(() => {
        setModalMode('create')
        setEditingFunction(null)
        setIsModalOpen(true)
    }, [])

    const handleEditFunction = useCallback((functionItem: IFunctionItem) => {
        setModalMode('edit')
        setEditingFunction(functionItem)
        setIsModalOpen(true)
    }, [])

    const handleDeleteFunction = useCallback((functionItem: IFunctionItem) => {
        if (!functionItem.id) return
        setDeletingFunction(functionItem)
    }, [])

    const handleSettingsFunction = useCallback(
        (functionItem: IFunctionItem) => {
            setSettingsFunction(functionItem)
            setIsSettingsPanelOpen(true)
        },
        []
    )

    const handleCloseSettingsPanel = useCallback(() => {
        setIsSettingsPanelOpen(false)
        setSettingsFunction(null)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingFunction?.id) return

        try {
            deleteFunction.mutate(String(deletingFunction.id), {
                onSuccess: () => {
                    showSuccess(
                        t(
                            'config.formula.functionDeleted',
                            'Function deleted successfully'
                        )
                    )
                    setDeletingFunction(null)
                },
                onError: () => {
                    showError(
                        t(
                            'config.formula.errorDeletingFunction',
                            'Error deleting function'
                        )
                    )
                    setDeletingFunction(null)
                },
            })
        } catch (error) {
            showError(
                t(
                    'config.formula.errorDeletingFunction',
                    'Error deleting function'
                )
            )
            setDeletingFunction(null)
        }
    }, [deletingFunction, deleteFunction, showSuccess, showError, t])

    const handleCancelDelete = useCallback(() => {
        setDeletingFunction(null)
    }, [])

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false)
        setEditingFunction(null)
        // React Query will automatically refetch data
    }, [])

    return (
        <div className="max-w-7xl mx-auto space-y-4">
            <ListingHeader
                title={t('config.formula.functions', 'Functions')}
                subtitle={t(
                    'config.formula.functionsSubtitle',
                    'Manage function configurations and settings'
                )}
                icon={FunctionSquare}
                searchValue={searchValue}
                onSearchChange={setSearchValue}
                searchPlaceholder={t(
                    'config.formula.searchFunctions',
                    'Search function name, LOB, or transaction code...'
                )}
                actions={[
                    {
                        key: 'add',
                        label: t('config.formula.addFunction', 'Add Function'),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: handleAddFunction,
                        variant: 'primary',
                    },
                ]}
            />

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                {isLoading ? (
                    <div className="p-8">
                        <SectionLoader size="lg" padding="lg" />
                    </div>
                ) : filteredFunctions.length === 0 ? (
                    <div className="p-8 text-center">
                        <FunctionSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-slate-600 dark:text-slate-300 mb-2">
                            {searchValue
                                ? t(
                                      'config.formula.noFunctionsFound',
                                      'No functions found'
                                  )
                                : t(
                                      'config.formula.noFunctionsYet',
                                      'No functions added yet'
                                  )}
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {searchValue
                                ? t(
                                      'config.formula.tryDifferentSearch',
                                      'Try a different search term'
                                  )
                                : t(
                                      'config.formula.startByAdding',
                                      'Start by adding your first function using the button above'
                                  )}
                        </p>
                    </div>
                ) : (
                    <DraggableTable<IFunctionItem>
                        data={filteredFunctions}
                        onReorder={() => {}}
                        columns={columns}
                        keyExtractor={(item) => String(item.id)}
                        config={tableConfig}
                        stickyHeader
                        emptyMessage={t(
                            'config.formula.noFunctionsFound',
                            'No functions found'
                        )}
                    />
                )}
            </div>

            {/* Functions Edit Modal */}
            <FunctionsEditModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                functionData={editingFunction}
                mode={modalMode}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                isOpen={!!deletingFunction}
                onClose={handleCancelDelete}
                onConfirm={handleConfirmDelete}
                isDeleting={deleteFunction.isPending}
                title={t('config.formula.deleteFunction', 'Delete Function')}
                message={t(
                    'config.formula.confirmDeleteFunction',
                    'Are you sure you want to delete'
                )}
            />

            {/* Settings Panel */}
            <FunctionSettingsPanel
                isOpen={isSettingsPanelOpen}
                onClose={handleCloseSettingsPanel}
                functionData={settingsFunction}
            />
        </div>
    )
}

export default FunctionsList
