import { useCallback, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button, DeleteConfirmModal } from '@/components/ui'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { useTranslation } from '@/context/LanguageContext'

import {
    useMedicalParameterSets,
    useDeleteMedicalParameterSet,
} from '../../../../hooks/STPRules/useMedicalGrid'
import type { IMedicalParameterSet } from '../../../../types/STPRules/medicalGrid.types'
import { CreateParameterSetPanel } from './CreateParameterSetPanel'

export function ParameterSetsTab({ lob }: { lob: string }) {
    const { t } = useTranslation()
    const { data: parameterSets = [], isLoading } = useMedicalParameterSets(lob)
    const deleteMutation = useDeleteMedicalParameterSet(lob)

    const [deletingSet, setDeletingSet] = useState<IMedicalParameterSet | null>(
        null
    )
    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editingSet, setEditingSet] = useState<IMedicalParameterSet | null>(
        null
    )

    const handleEdit = useCallback((item: IMedicalParameterSet) => {
        setEditingSet(item)
        setIsPanelOpen(true)
    }, [])

    const handleDelete = useCallback((item: IMedicalParameterSet) => {
        setDeletingSet(item)
    }, [])

    const handleConfirmDelete = useCallback(async () => {
        if (!deletingSet) return
        await deleteMutation.mutateAsync(deletingSet.medicalparametersetuid)
        setDeletingSet(null)
    }, [deletingSet, deleteMutation])

    const handleCloseDelete = useCallback(() => {
        setDeletingSet(null)
    }, [])

    const columns: IDraggableColumn<IMedicalParameterSet>[] = useMemo(
        () => [
            {
                key: 'medicalparametercode',
                header: t('config.stp.medicalGrid.setName', 'Set Name'),
                sortable: true,
                minWidth: '200px',
            },
            {
                key: 'parametersIncluded',
                header: t(
                    'config.stp.medicalGrid.parametersIncluded',
                    'Parameters Included'
                ),
                sortable: true,
                minWidth: '160px',
                render: (item: IMedicalParameterSet) =>
                    String(item.parameters?.length ?? 0),
            },
            {
                key: 'totalValues',
                header: t('config.stp.medicalGrid.totalValues', 'Total Values'),
                sortable: true,
                minWidth: '140px',
                render: (item: IMedicalParameterSet) =>
                    String(item.metadata?.length ?? 0),
            },
            {
                key: 'actions',
                header: '',
                align: 'center' as const,
                width: '90px',
                render: (item: IMedicalParameterSet) => (
                    <div className="flex items-center justify-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.edit', 'Edit')}
                            icon={<Pencil className="w-4 h-4" />}
                            onClick={() => handleEdit(item)}
                        />
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => handleDelete(item)}
                            className="text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300"
                        />
                    </div>
                ),
            },
        ],
        [t, handleEdit, handleDelete]
    )

    return (
        <>
            <div className="flex items-center justify-end gap-3">
                <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus />}
                    onClick={() => {
                        setEditingSet(null)
                        setIsPanelOpen(true)
                    }}
                >
                    {t('config.stp.medicalGrid.createNewSet', 'Create New Set')}
                </Button>
            </div>
            {/* listing */}
            <DraggableTable<IMedicalParameterSet>
                columns={columns}
                data={parameterSets}
                keyExtractor={(item) => item.medicalparametersetuid}
                loading={isLoading}
                stickyHeader
                emptyMessage={t(
                    'config.stp.medicalGrid.noParameterSets',
                    'No parameter sets found'
                )}
                config={{
                    enableDragDrop: false,
                    enableSearch: false,
                }}
            />
            {/* delete confirmation modal */}
            <DeleteConfirmModal
                isOpen={!!deletingSet}
                onClose={handleCloseDelete}
                onConfirm={handleConfirmDelete}
                isDeleting={deleteMutation.isPending}
                title={t(
                    'config.stp.medicalGrid.deleteSetTitle',
                    'Delete Parameter Set'
                )}
                message={t(
                    'config.stp.medicalGrid.deleteSetWarning',
                    'Are you sure you want to delete this parameter set? All associated parameters and data will be removed. This action cannot be undone.'
                )}
                details={
                    deletingSet ? (
                        <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
                            {deletingSet.medicalparametercode}
                        </p>
                    ) : null
                }
            />
            {/* create parameter set panel */}
            <CreateParameterSetPanel
                isOpen={isPanelOpen}
                onClose={() => {
                    setIsPanelOpen(false)
                    setEditingSet(null)
                }}
                lob={lob}
                editingSet={editingSet}
            />
        </>
    )
}
