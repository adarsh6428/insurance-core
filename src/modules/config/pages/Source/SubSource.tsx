import { Edit2, Eye, GitBranchPlus, Plus, Trash2 } from 'lucide-react'
import React from 'react'

import { ConfirmModal } from '@/components/ui/Modal'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggablePaginationConfig,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { TooltipIconButton } from '@/components/ui/Tooltip'

import type { ISourceConfigProps } from '../../types/Source/sourceComponent.types'
import { useSubSource } from '../../hooks/SubSource/useSubSource'
import { AddSubSourcePanel } from '../../components/SubSource/AddSubSourcePanel'
import { SubSourceEditModal } from '../../components/SubSource/SubSourceEditModal'
import { SubSourceViewModal } from '../../components/SubSource/SubSourceViewModal'
import type { ISubSource } from '../../types/Source/source.types'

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

// ─── Component ────────────────────────────────────────────────────────────────
export const SubSource: React.FC<ISourceConfigProps> = ({ isSTP = false }) => {
    const {
        t,
        sourceName,
        searchQuery,
        setSearchQuery,
        subSources,
        isLoading,
        dynamicColumns,
        renderExpandedRow,
        searchKeys,
        onReorder,
        // Add panel
        isAddPanelOpen,
        handleOpenAddPanel,
        handleCloseAddPanel,
        subSourceName,
        setSubSourceName,
        keys,
        keyValues,
        handleKeyValueChange,
        companycode,
        isSaving,
        currentStep,
        handleStepChange,
        handleNext,
        sections,
        // View / Edit / Delete
        viewingSubSource,
        viewKeyValues,
        viewTemplateMap,
        handleView,
        handleCloseView,
        editingSubSource,
        editTemplateMap,
        handleEdit,
        handleCloseEdit,
        handleEditSave,
        deletingSubSource,
        handleDelete,
        handleCloseDelete,
        handleConfirmDelete,
        isDeleting,
    } = useSubSource(isSTP)

    // ─── Action buttons config ─────────────────────────────────────────────────
    const getActionButtons = (subSource: ISubSource) => [
        {
            key: 'view',
            tooltip: t('common.view', 'View'),
            icon: <Eye className="w-3.5 h-3.5" />,
            onClick: () => handleView(subSource),
            className:
                '!p-1 text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30',
        },
        {
            key: 'edit',
            tooltip: t('common.edit', 'Edit'),
            icon: <Edit2 className="w-3.5 h-3.5" />,
            onClick: () => handleEdit(subSource),
            className:
                '!p-1 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/30',
        },
        {
            key: 'delete',
            tooltip: t('common.delete', 'Delete'),
            icon: <Trash2 className="w-3.5 h-3.5" />,
            onClick: () => handleDelete(subSource),
            className:
                '!p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30',
        },
    ]

    // Append actions column to dynamic columns
    const columns: IDraggableColumn<ISubSource>[] = [
        ...dynamicColumns,
        {
            key: 'actions',
            header: t('common.actions', 'Actions'),
            align: 'center',
            cellType: 'actions',
            width: '7rem',
            render: (subSource) => (
                <div
                    className="flex gap-1 justify-center"
                    onClick={(e) => e.stopPropagation()}
                >
                    {getActionButtons(subSource).map((action) => (
                        <TooltipIconButton
                            key={action.key}
                            tooltip={action.tooltip}
                            icon={action.icon}
                            onClick={action.onClick}
                            className={action.className}
                        />
                    ))}
                </div>
            ),
        },
    ]

    const headerActions = [
        {
            key: 'add',
            label: t('config.source.addSubSource', 'Add Sub-Source'),
            icon: <Plus className="w-4 h-4" />,
            onClick: handleOpenAddPanel,
            variant: 'primary' as const,
            iconOnly: false,
        },
    ]

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.source.subSources', 'Sub-Sources')}
                subtitle={`${t('config.source.sourceLabel', 'Source')}: ${sourceName}`}
                icon={GitBranchPlus}
                searchValue={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder={t(
                    'config.source.searchSubSource',
                    'Search by name, channel, partner...'
                )}
                actions={headerActions}
            />

            <DraggableTable
                columns={columns}
                data={subSources}
                keyExtractor={(subSource) => subSource?.id}
                onReorder={onReorder}
                config={TABLE_CONFIG}
                pagination={PAGINATION_CONFIG}
                loading={isLoading}
                searchTerm={searchQuery}
                searchKeys={searchKeys}
                renderExpandedRow={renderExpandedRow}
                emptyMessage={t(
                    'config.source.noSubSources',
                    'No sub-sources configured'
                )}
                emptyIcon={
                    <GitBranchPlus className="w-10 h-10 text-violet-300 dark:text-violet-700" />
                }
            />

            {/* Add Sub-Source Slide Panel */}
            <AddSubSourcePanel
                isOpen={isAddPanelOpen}
                onClose={handleCloseAddPanel}
                onNext={handleNext}
                sourceName={sourceName}
                subSourceName={subSourceName}
                onSubSourceNameChange={setSubSourceName}
                keys={keys}
                keyValues={keyValues}
                onKeyValueChange={handleKeyValueChange}
                companycode={companycode}
                isSaving={isSaving}
                currentStep={currentStep}
                onStepChange={handleStepChange}
                sections={sections}
            />

            {/* View Sub-Source Modal */}
            <SubSourceViewModal
                isOpen={!!viewingSubSource}
                onClose={handleCloseView}
                subSource={viewingSubSource}
                sourceName={sourceName}
                keyValues={viewKeyValues}
                templateMap={viewTemplateMap}
                sections={sections}
            />

            {/* Edit Sub-Source Modal */}
            <SubSourceEditModal
                isOpen={!!editingSubSource}
                onClose={handleCloseEdit}
                onSave={handleEditSave}
                subSource={editingSubSource}
                keys={keys}
                companycode={companycode}
                existingTemplateMap={editTemplateMap}
                isSaving={isSaving}
                sections={sections}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmModal
                isOpen={!!deletingSubSource}
                onClose={handleCloseDelete}
                onConfirm={handleConfirmDelete}
                loading={isDeleting}
                title={t('config.source.deleteSubSource', 'Delete Sub-Source')}
                message={t(
                    'config.source.deleteSubSourceWarning',
                    'Are you sure you want to delete this sub-source? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                variant="danger"
                confirmationName={deletingSubSource?.name}
            />
        </div>
    )
}
