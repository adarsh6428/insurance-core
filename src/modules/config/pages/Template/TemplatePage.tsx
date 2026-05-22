import { ChevronRight, FileCode, Plus, Trash2 } from 'lucide-react'
import React from 'react'

import {
    DraggableTable,
    type IDraggableTableConfig,
    type IDraggablePaginationConfig,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { ConfirmModal } from '@/components/ui/Modal'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { Tabs } from '@/components/ui/Tabs'
import { TooltipIconButton } from '@/components/ui/Tooltip'

import { AddTemplateModal } from '../../components/Template/AddTemplateModal'
import { TabbedTemplateTable } from '../../components/Template/TabbedTemplateTable'
import { useTemplate } from '../../hooks/Template/useTemplate'
import type { ITemplateRow } from '../../types/Template/template.types'

// ─── Table config ─────────────────────────────────────────────────────────────
const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enablePagination: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

// ─── Component ────────────────────────────────────────────────────────────────
export const TemplatePage: React.FC = () => {
    const {
        t,
        // Tabs
        tabs,
        activeTab,
        setActiveTab,
        // Sub-tabs
        hasSubTabs,
        subTabs,
        activeSubTab,
        setActiveSubTab,
        // Search
        searchQuery,
        setSearchQuery,
        // Table
        templates,
        columns,
        searchKeys,
        isLoading,
        // Add modal
        activeTabLabel,
        isAddModalOpen,
        isSaving,
        templateOptions,
        handleAddTemplate,
        handleCloseAddModal,
        handleSaveTemplate,
        // Row click
        handleRowClick,
        // Delete
        deletingTemplate,
        isDeleting,
        handleDelete,
        handleCloseDelete,
        handleConfirmDelete,
    } = useTemplate()

    // Append action columns (delete + navigate arrow)
    const tableColumns: IDraggableColumn<ITemplateRow>[] = [
        ...columns,
        {
            key: 'actions',
            header: '',
            align: 'right',
            width: '5.5rem',
            cellType: 'actions',
            render: (template: ITemplateRow) => (
                <div
                    className="flex gap-0.5 justify-end items-center"
                    onClick={(e) => e.stopPropagation()}
                >
                    <TooltipIconButton
                        tooltip={t('common.delete', 'Delete')}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleDelete(template)}
                        className="p-1.5! rounded-md text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors duration-150"
                    />
                    <TooltipIconButton
                        tooltip={t('common.view', 'View')}
                        icon={<ChevronRight className="w-3.5 h-3.5" />}
                        onClick={() => handleRowClick(template)}
                        className="p-1.5! rounded-md text-slate-400 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-900/30 dark:hover:text-primary-400 transition-colors duration-150"
                    />
                </div>
            ),
        },
    ]

    const headerActions = [
        {
            key: 'add',
            label: t('config.template.addNew', 'Add New Template'),
            icon: <Plus className="w-4 h-4" />,
            onClick: handleAddTemplate,
            variant: 'primary' as const,
            iconOnly: false,
        },
    ]

    return (
        <div className="space-y-3">
            {/* Header: Title + Search + Add Button */}
            <ListingHeader
                title={t('config.template.title', 'Templates')}
                icon={FileCode}
                searchValue={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder={t(
                    'config.template.searchPlaceholder',
                    'Search...'
                )}
                actions={headerActions}
                hiddenControls={['filter', 'sort']}
            />

            {/* Main Tabs: Journey | Product | Content */}
            <Tabs
                tabs={tabs}
                activeTab={activeTab}
                onChange={setActiveTab}
                variant="pills"
                size="sm"
            />

            {/* Content: Sub-tabbed table or regular table */}
            {hasSubTabs ? (
                <TabbedTemplateTable
                    tabs={subTabs}
                    activeTab={activeSubTab}
                    onTabChange={setActiveSubTab}
                    data={templates}
                    isLoading={isLoading}
                    searchTerm={searchQuery}
                    onRowClick={handleRowClick}
                    onDelete={handleDelete}
                    emptyMessage={t(
                        'config.template.noTemplates',
                        'No templates found'
                    )}
                />
            ) : (
                <DraggableTable
                    columns={tableColumns}
                    data={templates}
                    keyExtractor={(item) => item.templateuid}
                    config={TABLE_CONFIG}
                    pagination={PAGINATION_CONFIG}
                    loading={isLoading}
                    searchTerm={searchQuery}
                    searchKeys={searchKeys}
                    onRowClick={handleRowClick}
                    emptyMessage={t(
                        'config.template.noTemplates',
                        'No templates found'
                    )}
                    emptyIcon={
                        <FileCode className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    }
                />
            )}

            {/* Add New Template Modal */}
            <AddTemplateModal
                isOpen={isAddModalOpen}
                onClose={handleCloseAddModal}
                onSave={handleSaveTemplate}
                isSaving={isSaving}
                activeTabLabel={activeTabLabel}
                templateOptions={templateOptions}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmModal
                isOpen={!!deletingTemplate}
                onClose={handleCloseDelete}
                onConfirm={handleConfirmDelete}
                title={t('config.template.deleteTitle', 'Delete Template')}
                message={t(
                    'config.template.deleteMessage',
                    'Are you sure you want to delete this template? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                variant="danger"
                loading={isDeleting}
                confirmationName={deletingTemplate?.templatename}
            />
        </div>
    )
}
