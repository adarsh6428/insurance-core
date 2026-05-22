import { useState, useMemo, useEffect } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'

import { Button, DraggableTable, type IDraggableColumn } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { Input } from '@/components/ui/form-inputs/Input'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import { toast } from '@/utils/toast'
import {
    getAllModelMasterData,
    saveModelMasterRecord,
    deleteModelMasterRecord,
} from '@/modules/config/services/ProductGenericSetup/modelMasterService'
import type {
    MasterTabProps,
    IModelMasterRecord,
    ModelMasterFormData,
} from '../types'
import { modelMasterSchema } from '../schemas/motorMaster.schema'
import {
    MODEL_MASTER_DEFAULT_VALUES,
    MODEL_MASTER_TABLE_CONFIG,
    MODEL_MASTER_PAGINATION,
    MODEL_MASTER_QUERY_KEYS,
} from '../constants/modelMaster.constants'

// ============ COMPONENT ============

export function ModelMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IModelMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<IModelMasterRecord | null>(
        null
    )

    // Search filter (searches across all 4 columns)
    const [filterText, setFilterText] = useState('')

    // ============ QUERY ============

    const { data: modelMasterData = [], isLoading } = useQuery({
        queryKey: [...MODEL_MASTER_QUERY_KEYS.masters],
        queryFn: getAllModelMasterData,
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============

    const { mutate: saveModel, isPending: isSaving } = useMutation({
        mutationFn: saveModelMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...MODEL_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.model.savedSuccess',
                    'Model saved successfully.'
                )
            )
            setIsModalOpen(false)
            setEditItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.model.saveError',
                    'Failed to save model. Please try again.'
                )
            )
        },
    })

    const { mutate: deleteModel, isPending: isDeleting } = useMutation({
        mutationFn: deleteModelMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...MODEL_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.model.deletedSuccess',
                    'Model deleted successfully.'
                )
            )
            setDeleteItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.model.deleteError',
                    'Failed to delete model. Please try again.'
                )
            )
        },
    })

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        const term = (filterText || searchTerm || '').toLowerCase()
        if (!term) return modelMasterData

        return modelMasterData.filter(
            (item) =>
                item.modelcode?.toLowerCase().includes(term) ||
                item.modelname?.toLowerCase().includes(term) ||
                item.makecode?.toLowerCase().includes(term) ||
                item.makename?.toLowerCase().includes(term)
        )
    }, [modelMasterData, searchTerm, filterText])

    // ============ FORM ============

    const form = useForm<ModelMasterFormData>({
        resolver: zodResolver(modelMasterSchema),
        defaultValues: MODEL_MASTER_DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          modelcode: editItem.modelcode ?? '',
                          modelname: editItem.modelname ?? '',
                          makecode: editItem.makecode ?? '',
                          makename: editItem.makename ?? '',
                      }
                    : MODEL_MASTER_DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const isEditMode = !!editItem

    const onValid = (data: ModelMasterFormData) => {
        if (isEditMode) {
            saveModel({
                motmodelmasteruid: editItem.motmodelmasteruid,
                modelname: data.modelname,
            })
        } else {
            saveModel(data)
        }
    }

    const handleDelete = () => {
        if (deleteItem?.motmodelmasteruid) {
            deleteModel(deleteItem.motmodelmasteruid)
        }
    }

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<IModelMasterRecord>[]>(
        () => [
            {
                key: 'modelcode',
                header: t('config.masters.model.modelCode', 'Model Code'),
                sortable: true,
            },
            {
                key: 'modelname',
                header: t('config.masters.model.modelName', 'Model Name'),
                sortable: true,
            },
            {
                key: 'makecode',
                header: t('config.masters.model.makeCode', 'Make Code'),
                sortable: true,
            },
            {
                key: 'makename',
                header: t('config.masters.model.makeName', 'Make Name'),
                sortable: true,
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                align: 'right' as const,
                width: '120px',
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <TooltipIconButton
                            icon={<Pencil className="w-4 h-4" />}
                            tooltip={t('common.edit', 'Edit')}
                            onClick={() => {
                                setEditItem(item)
                                setIsModalOpen(true)
                            }}
                        />
                        <TooltipIconButton
                            icon={<Trash2 className="w-4 h-4" />}
                            className="hover:text-rose-600 dark:hover:text-rose-400"
                            tooltip={t('common.delete', 'Delete')}
                            onClick={() => setDeleteItem(item)}
                        />
                    </div>
                ),
            },
        ],
        [t]
    )

    // ============ RENDER ============

    return (
        <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.model.title', 'Model Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.model.add', 'Add Model')}
                </Button>
            </div>

            {/* Search filter */}
            <div className="flex">
                <Input
                    size="sm"
                    placeholder={t('config.masters.model.search', 'Search...')}
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    clearable
                    onClear={() => setFilterText('')}
                    className="w-full sm:w-64"
                />
            </div>

            <DraggableTable<IModelMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) =>
                    String(item?.motmodelmasteruid ?? item?.modelcode)
                }
                config={MODEL_MASTER_TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.model.noRecords',
                    'No model records found'
                )}
                mobileConfig={{
                    titleKey: 'modelname',
                    subtitleKey: 'makename',
                }}
                pagination={MODEL_MASTER_PAGINATION}
            />

            {/* Add / Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false)
                    setEditItem(null)
                }}
                title={
                    isEditMode
                        ? t('config.masters.model.editTitle', 'Edit Model')
                        : t('config.masters.model.addTitle', 'Add Model')
                }
                size="md"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setIsModalOpen(false)
                                setEditItem(null)
                            }}
                            disabled={isSaving}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={form.handleSubmit(onValid)}
                            loading={isSaving}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                }
            >
                <FormProvider {...form}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <RHFTextInput
                            name="makecode"
                            label={t(
                                'config.masters.model.makeCode',
                                'Make Code'
                            )}
                            required
                            disabled={isEditMode}
                        />
                        <RHFTextInput
                            name="makename"
                            label={t(
                                'config.masters.model.makeName',
                                'Make Name'
                            )}
                            required
                            disabled={isEditMode}
                        />
                        <RHFTextInput
                            name="modelcode"
                            label={t(
                                'config.masters.model.modelCode',
                                'Model Code'
                            )}
                            required
                            disabled={isEditMode}
                        />
                        <RHFTextInput
                            name="modelname"
                            label={t(
                                'config.masters.model.modelName',
                                'Model Name'
                            )}
                            required
                        />
                    </div>
                </FormProvider>
            </Modal>

            {/* Delete Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={isDeleting}
                title={t('config.masters.model.deleteTitle', 'Delete Model')}
                message={t(
                    'config.masters.model.deleteConfirm',
                    'Are you sure you want to delete?'
                )}
            />
        </div>
    )
}
