/**
 * DocConfigPage
 * Document Configuration management page.
 * Lists all document configurations with add/edit/delete/configure actions.
 * Add → simple modal (name only). Edit → right drawer (full form).
 */

import { useMemo } from 'react'
import {
    FileText,
    Plus,
    RefreshCw,
    Pencil,
    Trash2,
    Settings2,
    GitBranch,
} from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { Badge, DeleteConfirmModal } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { useDocConfig } from './hooks/useDocConfig'
import { DocConfigAddModal, DocConfigEditor } from './components'
import type { IDocConfigItem } from './types'
import {
    DOC_CONFIG_TABLE_CONFIG,
    getStatusVariant,
    formatDate,
} from './constants'

// ============================================================================
// Main Page
// ============================================================================

export function DocConfigPage() {
    const { t } = useTranslation()

    const {
        items,
        totalCount,
        filteredCount,
        isLoading,
        refetch,
        searchTerm,
        setSearchTerm,
        // Add modal
        addModalOpen,
        setAddModalOpen,
        handleAdd,
        handleSave,
        isSaving,
        // Edit drawer
        editItem,
        editDrawerOpen,
        setEditDrawerOpen,
        handleEdit,
        // Delete
        deleteItem,
        setDeleteItem,
        handleDelete,
        handleConfirmDelete,
        isDeleting,
        // Configure
        handleConfigure,
    } = useDocConfig()

    // ─── Table Columns
    const columns: IDraggableColumn<IDocConfigItem>[] = useMemo(
        () => [
            {
                key: 'configdocname',
                header: t('config.docConfig.docName', 'Document Name'),
                render: (item) => (
                    <span className="text-sm text-slate-800 dark:text-slate-200 font-medium">
                        {item.configdocname}
                    </span>
                ),
            },
            {
                key: 'referredtemplate',
                header: t('config.docConfig.template', 'Template'),
                render: (item) => (
                    <Badge variant="info" size="xs">
                        {item.doccateg || 'CUSTOM'}
                    </Badge>
                ),
            },
            {
                key: 'configdoctype',
                header: t('config.docConfig.configDocType', 'Doc Type'),
                render: (item) =>
                    item.configdoctype ? (
                        <Badge variant="default" size="xs">
                            {item.configdoctype}
                        </Badge>
                    ) : (
                        <span className="text-slate-400 text-xs italic">
                            {t('config.docConfig.notSet', 'Not set')}
                        </span>
                    ),
            },
            {
                key: 'variationtype',
                header: t('config.docConfig.variation', 'Variation'),
                render: (item) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1">
                        <GitBranch className="w-3 h-3" />
                        {item.variationtype || '—'}
                    </span>
                ),
            },
            {
                key: 'statuscode',
                header: t('config.docConfig.status', 'Status'),
                render: (item) => (
                    <Badge
                        variant={getStatusVariant(item.statuscode)}
                        size="xs"
                    >
                        {item.statusname || item.statuscode || '—'}
                    </Badge>
                ),
            },
            {
                key: 'effectivedate',
                header: t(
                    'config.docConfig.effectivePeriod',
                    'Effective Period'
                ),
                render: (item) => (
                    <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-center items-center gap-0.5">
                        <div>{formatDate(item.fromeffectivedate)}</div>
                        <span>-</span>
                        <div className="text-xs text-slate-400">
                            {item.toeffectivedate ? (
                                formatDate(item.toeffectivedate)
                            ) : (
                                <span className="text-emerald-500 font-medium">
                                    {t('config.docConfig.ongoing', 'Ongoing')}
                                </span>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: 'actions',
                header: '',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleConfigure(item)
                            }}
                            title={t('config.docConfig.configure', 'Configure')}
                        >
                            <Settings2 className="w-4 h-4 text-primary-500" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleEdit(item)
                            }}
                            title={t('common.edit', 'Edit')}
                        >
                            <Pencil className="w-3.5 h-3.5 text-slate-500" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleDelete(item)
                            }}
                            title={t('common.delete', 'Delete')}
                        >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                    </div>
                ),
            },
        ],
        [t, handleEdit, handleDelete, handleConfigure]
    )

    // ─── Header Actions
    const headerActions: ListingAction[] = useMemo(
        () => [
            {
                key: 'refresh',
                label: t('common.refresh', 'Refresh'),
                icon: <RefreshCw className="w-4 h-4" />,
                onClick: () => refetch(),
                variant: 'outline',
            },
            {
                key: 'add',
                label: t('config.docConfig.addDoc', 'Add Document'),
                icon: <Plus className="w-4 h-4" />,
                onClick: handleAdd,
                variant: 'primary',
            },
        ],
        [t, refetch, handleAdd]
    )

    return (
        <div className="space-y-0">
            {/* Header */}
            <ListingHeader
                title={t('config.docConfig.title', 'Document Configuration')}
                subtitle={t(
                    'config.docConfig.subtitle',
                    'Manage document requirements and configurations for products and transactions'
                )}
                icon={FileText}
                actions={headerActions}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.docConfig.searchPlaceholder',
                    'Search by name, type, template, status...'
                )}
            />

            {/* Summary badges */}
            <div className="flex flex-wrap items-center gap-2 px-5 py-3 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <Badge variant="default" size="sm">
                    {t('config.docConfig.totalDocs', '{{count}} document(s)', {
                        count: totalCount,
                    })}
                </Badge>
                {searchTerm && filteredCount !== totalCount ? (
                    <Badge variant="info" size="sm">
                        {t('config.docConfig.showing', 'Showing {{count}}', {
                            count: filteredCount,
                        })}
                    </Badge>
                ) : null}
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-800">
                {isLoading ? (
                    <SectionLoader />
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500">
                        <FileText className="w-12 h-12 mb-3 opacity-40" />
                        <p className="text-sm font-medium">
                            {searchTerm
                                ? t(
                                      'config.docConfig.noSearchResults',
                                      'No documents match your search'
                                  )
                                : t(
                                      'config.docConfig.noDocs',
                                      'No document configurations yet'
                                  )}
                        </p>
                        {!searchTerm ? (
                            <p className="text-xs mt-1">
                                {t(
                                    'config.docConfig.addFirst',
                                    'Click "Add Document" to create your first configuration'
                                )}
                            </p>
                        ) : null}
                    </div>
                ) : (
                    <DraggableTable<IDocConfigItem>
                        columns={columns}
                        data={items}
                        keyExtractor={(item) => item.configdocmappingcode}
                        config={DOC_CONFIG_TABLE_CONFIG}
                        pagination={{
                            type: 'arrowpage',
                            pageSize: 10,
                            showPageSize: true,
                        }}
                        className="text-sm"
                    />
                )}
            </div>

            {/* Add Modal — simple name-only form */}
            <DocConfigAddModal
                isOpen={addModalOpen}
                onClose={() => setAddModalOpen(false)}
                onSave={handleSave}
                isSaving={isSaving}
            />

            {/* Edit Drawer — full form (right slide panel) */}
            <DocConfigEditor
                isOpen={editDrawerOpen}
                onClose={() => setEditDrawerOpen(false)}
                editItem={editItem}
                isSaving={false}
            />

            {/* Delete Confirmation */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
                title={t(
                    'config.docConfig.deleteTitle',
                    'Delete Document Configuration'
                )}
                message={t(
                    'config.docConfig.deleteConfirm',
                    'Are you sure you want to delete this document configuration? This action cannot be undone.'
                )}
                details={
                    deleteItem ? (
                        <div className="text-sm">
                            {deleteItem.configdocname}
                        </div>
                    ) : null
                }
            />
        </div>
    )
}
