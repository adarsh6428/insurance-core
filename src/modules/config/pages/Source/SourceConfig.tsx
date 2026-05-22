import { AlertTriangle, DatabaseZap, Settings } from 'lucide-react'
import React from 'react'

import { toast } from '@/utils/toast'

import { DraggableTable } from '@/components/ui/DraggableTable'
import type {
    IDraggableTableConfig,
    IDraggablePaginationConfig,
} from '@/components/ui/DraggableTable'
import { ListingHeader } from '@/components/ui/ListingHeader'
import { PageLoader } from '@/components/ui/loading/PageLoader'
import { ConfirmModal } from '@/components/ui/Modal'

import { DefineKeysPanel } from '../../components/Source/DefineKeysPanel'
import { SourceFormModal } from '../../components/Source/SourceFormModal'
import { SourceTemplateModal } from '../../components/Source/SourceTemplateModal'
import { useSourceConfig, formatName } from '../../hooks/Source/useSourceConfig'
import type { ISourceConfigProps } from '../../types/Source/sourceComponent.types'

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableExpandableRows: true,
    enablePagination: true,
}

const PAGINATION_CONFIG: IDraggablePaginationConfig = {
    type: 'arrowpage',
    pageSize: 10,
}

export const SourceConfig: React.FC<ISourceConfigProps> = ({
    isSTP = false,
    partnerKey,
}) => {
    const {
        t,
        searchQuery,
        setSearchQuery,
        sources,
        searchKeys,
        headerActions,
        onReorder,
        isFormModalOpen,
        editingSource,
        onSaveSource,
        onCloseFormModal,
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        deletingSource,
        onConfirmDelete,
        isDeleting,
        isTemplateModalOpen,
        setIsTemplateModalOpen,
        mappingSource,
        companycode,
        pendingMap,
        activatedSections,
        searchMap,
        editingSections,
        savedMap,
        hasChanged,
        mappedCount,
        isLoadingAssignments,
        activateSection,
        handleDropdownSelect,
        handleStartEdit,
        handleSearch,
        handleTemplateSave,
        isSavingTemplate,
        isGenerateKeysOpen,
        setIsGenerateKeysOpen,
        generateKeysSource,
        keyRows,
        keyRowErrors,
        addKeyRow,
        updateKeyRow,
        removeKeyRow,
        handleSaveKeys,
        isSavingKeys,
        isLoadingSourceTemp,
        isLoadingSavedKeys,
        comparorOptions,
        isLoadingComparor,
        mandatoryColumns,
        additionalColumns,
        register,
        handleSubmit,
        setValue,
        watch,
        errors,
        dynamicOptions,
        isSaving,
        draggableColumns,
        renderExpandedRow,
        keywordOptions,
        isLoadingSources,
        isLoadingDynamicColumns,
        hasNoDynamicColumns,
        sections,
    } = useSourceConfig(isSTP, partnerKey)

    if (isLoadingDynamicColumns) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('config.source.title', 'Source Configuration')}
                    subtitle={t(
                        'config.source.subtitle',
                        'Source & Sub-Source Management'
                    )}
                    icon={Settings}
                />
                <PageLoader />
            </div>
        )
    }

    if (hasNoDynamicColumns) {
        return (
            <div className="space-y-4">
                <ListingHeader
                    title={t('config.source.title', 'Source Configuration')}
                    subtitle={t(
                        'config.source.subtitle',
                        'Source & Sub-Source Management'
                    )}
                    icon={Settings}
                    actions={headerActions.map((action) => ({
                        ...action,
                        onClick: () =>
                            toast.warning(
                                t(
                                    'config.source.contactAdmin',
                                    'Please contact your system administrator to set up keys to enable this functionality.'
                                )
                            ),
                    }))}
                />
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50">
                    <div className="flex flex-col items-center justify-center py-24 text-center">
                        <DatabaseZap className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                        <p className="text-sm text-slate-400 dark:text-slate-500">
                            {t('common.noDataAvailable', 'No data available')}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header with search & Add Source action */}
            <ListingHeader
                title={t('config.source.title', 'Source Configuration')}
                subtitle={t(
                    'config.source.subtitle',
                    'Source & Sub-Source Management'
                )}
                icon={Settings}
                searchValue={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder={t(
                    'config.source.searchPlaceholder',
                    'Search by name, key...'
                )}
                actions={headerActions}
            />

            {/* Draggable Table */}
            <DraggableTable
                columns={draggableColumns}
                data={sources}
                keyExtractor={(item) => item.id}
                onReorder={onReorder}
                config={TABLE_CONFIG}
                pagination={PAGINATION_CONFIG}
                searchTerm={searchQuery}
                searchKeys={searchKeys}
                renderExpandedRow={renderExpandedRow}
                emptyMessage={t('config.source.noSources', 'No sources found')}
                loading={isLoadingSources}
            />

            {/* Add / Edit Source Modal */}
            <SourceFormModal
                isOpen={isFormModalOpen}
                onClose={onCloseFormModal}
                onSave={handleSubmit(onSaveSource)}
                mandatoryColumns={mandatoryColumns}
                additionalColumns={additionalColumns}
                register={register}
                setValue={setValue}
                watch={watch}
                errors={errors}
                dynamicOptions={dynamicOptions}
                isSaving={isSaving}
                isEditing={!!editingSource}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={onConfirmDelete}
                title={t('config.source.deleteTitle', 'Delete source')}
                message={`${t('config.source.deleteConfirm', 'Delete')} "${deletingSource ? formatName(deletingSource.sourceName) : ''}"?`}
                variant="danger"
                icon={<AlertTriangle className="w-5 h-5" />}
                confirmText={t('common.delete', 'Delete')}
                cancelText={t('common.cancel', 'Cancel')}
                loading={isDeleting}
                closeOnBackdropClick
                confirmationName={formatName(deletingSource?.sourceName ?? '')}
            />

            {/* Map Template Modal */}
            <SourceTemplateModal
                isOpen={isTemplateModalOpen}
                onClose={() => setIsTemplateModalOpen(false)}
                onSave={handleTemplateSave}
                source={mappingSource}
                companycode={companycode}
                pendingMap={pendingMap}
                activatedSections={activatedSections}
                searchMap={searchMap}
                editingSections={editingSections}
                savedMap={savedMap}
                hasChanged={hasChanged}
                mappedCount={mappedCount}
                isLoadingAssignments={isLoadingAssignments}
                isSavingTemplate={isSavingTemplate}
                activateSection={activateSection}
                handleDropdownSelect={handleDropdownSelect}
                handleStartEdit={handleStartEdit}
                handleSearch={handleSearch}
                sections={sections}
            />

            {/* Define Keys Sidebar */}
            <DefineKeysPanel
                isOpen={isGenerateKeysOpen}
                onClose={() => setIsGenerateKeysOpen(false)}
                sourceName={
                    generateKeysSource?.sourceName ||
                    formatName(String(generateKeysSource?.['sourcename'] ?? ''))
                }
                keyRows={keyRows}
                keyRowErrors={keyRowErrors}
                addKeyRow={addKeyRow}
                updateKeyRow={updateKeyRow}
                removeKeyRow={removeKeyRow}
                onSave={handleSaveKeys}
                isSavingKeys={isSavingKeys}
                isLoadingKeys={isLoadingSourceTemp || isLoadingSavedKeys}
                comparorOptions={comparorOptions}
                isLoadingComparor={isLoadingComparor}
                keywordOptions={keywordOptions}
            />
        </div>
    )
}
