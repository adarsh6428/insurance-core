import { useMemo } from 'react'
import {
    CheckCircle,
    Clock,
    Download,
    Eye,
    FlaskConical,
    Loader2,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react'

import { Button, DeleteConfirmModal } from '@/components/ui'
import { Badge } from '@/components/ui/Badge'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'
import { useMedicalGridListsTab } from '../../../../hooks/STPRules/useMedicalGridListsTab'
import type { IMedicalGrid } from '../../../../types/STPRules/medicalGrid.types'
import { CreateMedicalGridPanel } from './CreateMedicalGridPanel'
import { MedicalGridPreviewPanel } from './MedicalGridPreviewPanel'
import { MedicalTestsPanel } from './MedicalTestsPanel'

export function MedicalGridListsTab({ lob }: { lob: string }) {
    const { t } = useTranslation()
    const tab = useMedicalGridListsTab(lob)

    const columns: IDraggableColumn<IMedicalGrid>[] = useMemo(
        () => [
            {
                key: 'medicalgridcode',
                header: t('config.stp.medicalGrid.gridName', 'Grid Name'),
                sortable: true,
                minWidth: '200px',
            },
            {
                key: 'parameter01',
                header: t('config.stp.medicalGrid.parameter01', 'Parameter 01'),
                sortable: true,
                minWidth: '160px',
                render: (item: IMedicalGrid) =>
                    item.dependencies?.[0]?.dependencykeyword ?? '-',
            },
            {
                key: 'parameter02',
                header: t('config.stp.medicalGrid.parameter02', 'Parameter 02'),
                sortable: true,
                minWidth: '160px',
                render: (item: IMedicalGrid) =>
                    item.dependencies?.[1]?.dependencykeyword ?? '-',
            },
            {
                key: 'status',
                header: t('config.stp.medicalGrid.status', 'Status'),
                sortable: true,
                minWidth: '160px',
                render: (item: IMedicalGrid) => {
                    const isUploaded = item.showpreview === true
                    return (
                        <Badge
                            variant={isUploaded ? 'success' : 'warning'}
                            icon={
                                isUploaded ? (
                                    <CheckCircle className="w-3.5 h-3.5" />
                                ) : (
                                    <Clock className="w-3.5 h-3.5" />
                                )
                            }
                        >
                            {isUploaded
                                ? t(
                                      'config.stp.medicalGrid.fileUploaded',
                                      'File is Uploaded'
                                  )
                                : t(
                                      'config.stp.medicalGrid.filePending',
                                      'File Upload is Pending'
                                  )}
                        </Badge>
                    )
                },
            },
            {
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '160px',
                render: (item: IMedicalGrid) => (
                    <div className="flex items-center justify-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.edit', 'Edit')}
                            icon={<Pencil className="w-4 h-4" />}
                            onClick={() => tab.handleEdit(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => tab.handleDelete(item)}
                            className="text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300"
                        />
                        <TooltipIconButton
                            tooltip={t('common.view', 'View')}
                            icon={<Eye className="w-4 h-4" />}
                            onClick={() => tab.handleView(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.download', 'Download')}
                            icon={
                                tab.isDownloading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Download className="w-4 h-4" />
                                )
                            }
                            onClick={() => tab.handleDownload(item)}
                            disabled={tab.isDownloading}
                        />
                    </div>
                ),
            },
        ],
        [t, tab]
    )

    return (
        <>
            <div className="flex items-center justify-end gap-3">
                <Button
                    variant="outline"
                    size="sm"
                    icon={<FlaskConical />}
                    onClick={() => tab.setIsMedicalTestsPanelOpen(true)}
                >
                    {t(
                        'config.stp.medicalGrid.addMedicalTest',
                        'Add Medical Test'
                    )}
                </Button>
                <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus />}
                    onClick={tab.handleCreate}
                >
                    {t(
                        'config.stp.medicalGrid.createNewGrid',
                        'Create New Grid'
                    )}
                </Button>
            </div>
            {/* listing */}
            <DraggableTable<IMedicalGrid>
                columns={columns}
                data={tab.gridLists}
                keyExtractor={(item) => item.medicalgriduid}
                loading={tab.isLoading}
                stickyHeader
                emptyMessage={t(
                    'config.stp.medicalGrid.noGridLists',
                    'No medical grid lists found'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                }}
            />
            {/* delete confirm modal */}
            <DeleteConfirmModal
                isOpen={!!tab.deletingGrid}
                onClose={tab.handleCloseDelete}
                onConfirm={tab.handleConfirmDelete}
                isDeleting={tab.isDeleting}
                title={t(
                    'config.stp.medicalGrid.deleteGridTitle',
                    'Delete Medical Grid'
                )}
                message={t(
                    'config.stp.medicalGrid.deleteGridWarning',
                    'Are you sure you want to delete this medical grid? All associated dependencies and data will be removed. This action cannot be undone.'
                )}
                details={
                    tab.deletingGrid ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {tab.deletingGrid.medicalgridcode}
                        </p>
                    ) : null
                }
            />
            {/* create / edit medical grid panel */}
            <CreateMedicalGridPanel
                isOpen={tab.isPanelOpen}
                onClose={tab.handleClosePanel}
                lob={lob}
                editingGrid={tab.editingGrid}
            />
            {/* preview panel (eye icon) */}
            <MedicalGridPreviewPanel
                isOpen={!!tab.viewingGrid}
                onClose={tab.handleCloseView}
                medicalgriduid={tab.viewingGrid?.medicalgriduid ?? null}
                gridCode={tab.viewingGrid?.medicalgridcode ?? ''}
            />
            {/* medical tests panel */}
            <MedicalTestsPanel
                isOpen={tab.isMedicalTestsPanelOpen}
                onClose={() => tab.setIsMedicalTestsPanelOpen(false)}
                tests={tab.medicalTestMastersList}
                isLoading={tab.isLoadingMedicalTests}
                onSaveNewTest={tab.handleSaveNewTest}
                isSavingTest={tab.isSavingTest}
                isAddModalOpen={tab.isAddTestModalOpen}
                onOpenAddModal={() => tab.setIsAddTestModalOpen(true)}
                onCloseAddModal={() => tab.setIsAddTestModalOpen(false)}
            />
        </>
    )
}
