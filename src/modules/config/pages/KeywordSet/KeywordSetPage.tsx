/**
 * KeywordSetPage
 * Keyword Set management page.
 * Lists all keyword sets with add/edit/delete actions.
 */

import { useState, useMemo, useCallback } from 'react'
import { Layers, Plus, RefreshCw, Settings } from 'lucide-react'
import { ListingHeader } from '@/components/ui/ListingHeader'
import type { ListingAction } from '@/components/ui/ListingHeader'
import { DeleteConfirmModal } from '@/components/ui'
import { Button } from '@/components/ui/Button'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { SectionLoader } from '@/components/ui/loading/SectionLoader'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'
import { getSelectedConfig } from '@/store/authStore'
import { AddNewInputDrawer } from '../../components/AddNewInputDrawer/AddNewInputDrawer'
import { EditKeywordDrawer } from '../../components/EditKeywordDrawer/EditKeywordDrawer'
import type {
    IProductKeywordFilter,
    ProductKeyword,
} from '../../types/inputKeywords/NewKeywordListV1Types'
import { useKeywordSet } from './hooks/useKeywordSet'
import {
    KeywordSetEditor,
    AddKeywordSetModal,
    KeywordSetKeywordsPanel,
} from './components'
import type { IKeywordSetItem } from './types'

// ─── Table config
const TABLE_CONFIG: IDraggableTableConfig = {
    enableSort: true,
    enableExpandableRows: true,
    expandIconPosition: 'start',
}

// ============================================================================
// Main Page
// ============================================================================

export function KeywordSetPage() {
    const { t } = useTranslation()
    const [configureItem, setConfigureItem] = useState<IKeywordSetItem | null>(
        null
    )
    const [editingKeyword, setEditingKeyword] = useState<ProductKeyword | null>(
        null
    )

    const authConfig = getSelectedConfig()
    const apiFilter: IProductKeywordFilter = useMemo(() => {
        if (!configureItem) {
            return {
                productid: authConfig.productid || null,
                fieldsToMatch: null,
                riderid: authConfig.riderid ? String(authConfig.riderid) : null,
                lob: authConfig.lob || null,
                transactioncode: authConfig.transactioncode || null,
                calcstep: authConfig.calcstep || null,
                sublob: authConfig.sublob || null,
                prodtype: authConfig.prodtype || null,
                companycode: authConfig.companycode || null,
                versionid: authConfig.versionid || null,
                keywordsection: null,
                keywordgroupid: [],
                isdependacy: true,
                keyword: null,
                regcode: authConfig.regcode || null,
            }
        }
        return {
            productid: configureItem.productid ?? authConfig.productid ?? null,
            fieldsToMatch: null,
            riderid: authConfig.riderid ? String(authConfig.riderid) : null,
            lob: configureItem.lob ?? authConfig.lob ?? null,
            transactioncode:
                configureItem.transactioncode ||
                authConfig.transactioncode ||
                null,
            calcstep: configureItem.calcstep || authConfig.calcstep || null,
            sublob: configureItem.sublob ?? authConfig.sublob ?? null,
            prodtype: authConfig.prodtype || null,
            companycode:
                configureItem.companycode || authConfig.companycode || null,
            versionid:
                configureItem.fromversionid ?? authConfig.versionid ?? null,
            keywordsection: null,
            keywordgroupid: [],
            isdependacy: true,
            keyword: null,
            keywordsetcode: configureItem.keywordsetcode || null,
            regcode: authConfig.regcode || null,
        }
    }, [configureItem, authConfig])

    const {
        items,
        isLoading,
        refetch,
        searchTerm,
        setSearchTerm,
        // Editor (add + edit)
        editItem,
        editorOpen,
        setEditorOpen,
        handleEdit,
        handleSave,
        isSaving,
        // Delete
        deleteItem,
        setDeleteItem,
        handleDelete,
        handleConfirmDelete,
        isDeleting,
        // Add keyword group (modal)
        addGroupModalOpen,
        setAddGroupModalOpen,
        handleAddKeywordGroup,
        isAddingGroup,
    } = useKeywordSet()

    // ─── Table columns
    const columns = useMemo<IDraggableColumn<IKeywordSetItem>[]>(
        () => [
            {
                key: 'keywordsetcode',
                header: t('config.keywordSet.setCode', 'Set Code'),
                render: (item) => (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.keywordsetcode}
                    </span>
                ),
            },
            {
                key: 'updateddate',
                header: t('common.updatedDate', 'Updated Date'),
                render: (item) =>
                    formatDate(item.updateddate || item.addeddate),
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                render: (item) => (
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                setConfigureItem(item)
                            }}
                            title={t(
                                'config.keywordSet.configure',
                                'Configure'
                            )}
                        >
                            <Settings className="w-3.5 h-3.5" />
                        </Button>
                        {/* <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation()
                                handleEdit(item)
                            }}
                            title={t('common.edit', 'Edit')}
                        >
                            <Pencil className="w-3.5 h-3.5" />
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
                        </Button> */}
                    </div>
                ),
            },
        ],
        [t, handleEdit, handleDelete, setConfigureItem]
    )

    // ─── Expandable row: show keywords in this set
    const renderExpandedRow = useCallback(
        (item: IKeywordSetItem) => (
            <KeywordSetKeywordsPanel
                keywordSet={item}
                onEditKeyword={(kw) => {
                    setEditingKeyword(kw)
                    setConfigureItem(item)
                }}
            />
        ),
        [setConfigureItem]
    )

    // ─── Header actions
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
                label: t('config.keywordSet.addSet', 'Add Set'),
                icon: <Plus className="w-4 h-4" />,
                onClick: () => setAddGroupModalOpen(true),
                variant: 'primary',
            },
        ],
        [t, refetch, setAddGroupModalOpen]
    )

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.keywordSet.title', 'Keyword Sets')}
                icon={Layers}
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t(
                    'config.keywordSet.searchPlaceholder',
                    'Search keyword sets...'
                )}
                actions={headerActions}
            />

            {isLoading ? (
                <SectionLoader />
            ) : (
                <DraggableTable<IKeywordSetItem>
                    columns={columns}
                    data={items}
                    keyExtractor={(item) => item.keywordsetid}
                    config={TABLE_CONFIG}
                    renderExpandedRow={renderExpandedRow}
                    emptyMessage={t(
                        'config.keywordSet.empty',
                        'No keyword sets found'
                    )}
                />
            )}

            {/* Editor (add + edit) */}
            <KeywordSetEditor
                isOpen={editorOpen}
                onClose={() => setEditorOpen(false)}
                editItem={editItem}
                onSave={handleSave}
                isSaving={isSaving}
            />

            {/* Add Keyword Set */}
            <AddKeywordSetModal
                isOpen={addGroupModalOpen}
                onClose={() => setAddGroupModalOpen(false)}
                onSave={handleAddKeywordGroup}
                isSaving={isAddingGroup}
            />

            {/* Add New Input Keyword (per keyword set) */}
            <AddNewInputDrawer
                isOpen={!!configureItem && !editingKeyword}
                onClose={() => setConfigureItem(null)}
                apiFilter={apiFilter}
                existingKeywords={[]}
            />

            {/* Edit Keyword Drawer */}
            <EditKeywordDrawer
                isOpen={!!editingKeyword}
                onClose={() => {
                    setEditingKeyword(null)
                    setConfigureItem(null)
                }}
                editingKeyword={editingKeyword}
                apiFilter={apiFilter}
            />

            {/* Delete Confirmation */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleConfirmDelete}
                isDeleting={isDeleting}
                title={t('config.keywordSet.deleteTitle', 'Delete Keyword Set')}
                message={t(
                    'config.keywordSet.deleteConfirm',
                    'Are you sure you want to delete "{{name}}"? This action cannot be undone.',
                    { name: deleteItem?.keywordsetcode || '' }
                )}
            />
        </div>
    )
}
