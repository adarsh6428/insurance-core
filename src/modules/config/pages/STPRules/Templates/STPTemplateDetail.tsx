import { useMemo } from 'react'
import { ChevronRight, FileCode, Plus, Trash2 } from 'lucide-react'

import { ConfirmModal, ListingHeader } from '@/components/ui'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { formatDate } from '@/utils/formatters'

import type { ITemplateMasterItem } from '../../../types/Source/source.types'
import { useSTPTemplateDetail } from '../../../hooks/STPRules/useSTPTemplateDetail'
import { AddTemplateModal } from '../../../components/Template/AddTemplateModal'
import { NewMappingPanel } from '../Mapping/components/NewMappingPanel'
import { MedicalGridTemplatePanel } from './components/MedicalGridTemplatePanel'

export function STPTemplateDetail() {
    const { t } = useTranslation()
    const detail = useSTPTemplateDetail()
    const { handleDelete, handleOpenPanel } = detail

    // ============ COLUMNS ============
    const templateColumns: IDraggableColumn<ITemplateMasterItem>[] = useMemo(
        () => [
            {
                key: 'templatename',
                header: t('config.stp.template.templateName', 'Template Name'),
                sortable: true,
                minWidth: '200px',
                render: (item: ITemplateMasterItem) => (
                    <span className="font-medium text-primary-600 dark:text-primary-400">
                        {item.templatename}
                    </span>
                ),
            },
            {
                key: 'lastEdited',
                header: t('config.stp.template.lastEdited', 'Last Edited'),
                sortable: true,
                minWidth: '150px',
                render: (item: ITemplateMasterItem) => (
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                        {formatDate(
                            (item.updatedon as string) ||
                                (item.addedon as string) ||
                                null
                        )}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: '',
                width: '80px',
                render: (item: ITemplateMasterItem) => (
                    <div className="flex items-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => handleDelete(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.open', 'Open')}
                            icon={<ChevronRight className="w-4 h-4" />}
                            onClick={() => handleOpenPanel(item)}
                        />
                    </div>
                ),
            },
        ],
        [t, handleDelete, handleOpenPanel]
    )

    return (
        <div className="space-y-4">
            <ListingHeader
                title={t('config.stp.templates', 'Templates')}
                subtitle={detail.lobCode}
                icon={FileCode}
                searchValue={detail.searchTerm}
                onSearchChange={detail.onSearchChange}
                searchPlaceholder={t(
                    'config.stp.template.searchPlaceholder',
                    'Search templates...'
                )}
                actions={[
                    {
                        key: 'add-template',
                        label: t(
                            'config.stp.template.addNew',
                            'Add New Template'
                        ),
                        icon: <Plus className="w-4 h-4" />,
                        onClick: detail.handleOpenAdd,
                        variant: 'primary',
                    },
                ]}
                tabGroups={detail.tabGroups}
            />

            <DraggableTable<ITemplateMasterItem>
                columns={templateColumns}
                data={detail.activeData}
                keyExtractor={(item) => item.templateuid}
                loading={detail.isLoading}
                stickyHeader
                emptyMessage={detail.emptyMessage}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                    enablePagination: true,
                }}
                pagination={{
                    type: 'arrowpage' as const,
                    pageSize: 10,
                }}
            />

            {/* Add New Template Modal */}
            <AddTemplateModal
                isOpen={detail.isAddOpen}
                onClose={detail.handleCloseAdd}
                onSave={detail.handleAddTemplate}
                isSaving={detail.isSaving}
                activeTabLabel={detail.activeTabLabel}
                templateOptions={detail.templateOptions}
            />

            {/* Delete Confirmation */}
            <ConfirmModal
                isOpen={!!detail.deletingItem}
                onClose={detail.handleCloseDelete}
                onConfirm={detail.handleConfirmDelete}
                title={t('config.stp.template.deleteTitle', 'Delete Template')}
                message={t(
                    'config.stp.template.deleteWarning',
                    'Are you sure you want to delete this template? This action cannot be undone.'
                )}
                confirmText={t('common.delete', 'Delete')}
                variant="danger"
                loading={detail.isDeleting}
                confirmationName={detail.deletingItem?.templatename}
            />

            {/* STP Mapping Panel (STP Rule tab) */}
            <NewMappingPanel
                isOpen={detail.isMappingOpen}
                onClose={detail.handleCloseMapping}
                lob={detail.lobCode}
                editingItem={detail.editingMapping}
                templateuid={detail.editingTemplateItem?.templateuid}
                forceEditMode={detail.isForceEditMode}
            />

            {/* Medical Grid Template Panel (Medical Grid tab) */}
            <MedicalGridTemplatePanel
                isOpen={detail.isMedicalGridPanelOpen}
                onClose={detail.handleCloseMedicalGridPanel}
                lob={detail.lobCode}
                templateuid={detail.editingTemplateItem?.templateuid}
                editData={detail.editingMedicalGridData}
                forceEditMode={detail.isForceEditMode}
            />
        </div>
    )
}
