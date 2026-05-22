import { useState, useMemo, useEffect } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import {
    Button,
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { Input } from '@/components/ui/form-inputs/Input'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import {
    useSubLobCategoryMapData,
    useSaveSubLobCategoryMap,
    useDeleteSubLobCategoryMap,
} from '../hooks/useSubLobCategoryMap'
import type {
    MasterTabProps,
    ISubLobCategoryMapRecord,
    SubLobCategoryMapFormData,
} from '../types'
import { subLobCategoryMapSchema } from '../schemas/motorMaster.schema'

const DEFAULT_VALUES: SubLobCategoryMapFormData = {
    sublobcode: '',
    vehiclecategorycode: '',
    vehicleclass: '',
}

// ============ TABLE CONFIG ============

const TABLE_CONFIG: IDraggableTableConfig = {
    enableDragDrop: false,
    enableArrowReorder: false,
    enableSequenceInput: false,
    enableSearch: false,
    enableSave: false,
    enablePagination: true,
    enableSort: true,
}

// ============ COMPONENT ============

export function SubLobCategoryMapTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()

    const { data = [], isLoading } = useSubLobCategoryMapData()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<ISubLobCategoryMapRecord | null>(
        null
    )
    const [deleteItem, setDeleteItem] =
        useState<ISubLobCategoryMapRecord | null>(null)

    const saveMutation = useSaveSubLobCategoryMap({
        onSuccess: () => {
            setIsModalOpen(false)
            setEditItem(null)
        },
    })

    const deleteMutation = useDeleteSubLobCategoryMap({
        onSuccess: () => setDeleteItem(null),
    })

    // Column filters
    const [subLobFilter, setSubLobFilter] = useState('')
    const [categoryFilter, setCategoryFilter] = useState('')
    const [vehicleClassFilter, setVehicleClassFilter] = useState('')

    const isEditMode = !!editItem

    // ============ FORM ============

    const form = useForm<SubLobCategoryMapFormData>({
        resolver: zodResolver(subLobCategoryMapSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          sublobcode: editItem.sublobcode ?? '',
                          vehiclecategorycode:
                              editItem.vehiclecategorycode ?? '',
                          vehicleclass: editItem.vehicleclass ?? '',
                      }
                    : DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const onValid = (formData: SubLobCategoryMapFormData) => {
        saveMutation.mutate({
            ...formData,
            ...(editItem
                ? { motsublobcatmapuid: editItem?.motsublobcatmapuid }
                : {}),
        })
    }

    const handleDelete = () => {
        if (deleteItem) {
            deleteMutation.mutate(deleteItem.motsublobcatmapuid)
        }
    }

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = data

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.sublobcode?.toLowerCase().includes(term) ||
                    item.vehiclecategorycode?.toLowerCase().includes(term) ||
                    item.vehicleclass?.toLowerCase().includes(term)
            )
        }

        if (subLobFilter) {
            const filter = subLobFilter.toLowerCase()
            result = result.filter((item) =>
                item.sublobcode?.toLowerCase().includes(filter)
            )
        }

        if (categoryFilter) {
            const filter = categoryFilter.toLowerCase()
            result = result.filter((item) =>
                item.vehiclecategorycode?.toLowerCase().includes(filter)
            )
        }

        if (vehicleClassFilter) {
            const filter = vehicleClassFilter.toLowerCase()
            result = result.filter((item) =>
                item.vehicleclass?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [data, searchTerm, subLobFilter, categoryFilter, vehicleClassFilter])

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<ISubLobCategoryMapRecord>[]>(
        () => [
            {
                key: 'sublobcode',
                header: t(
                    'config.masters.subLobCategory.subLobCode',
                    'Sub-LOB Code'
                ),
                sortable: true,
            },
            {
                key: 'vehiclecategorycode',
                header: t(
                    'config.masters.subLobCategory.vehicleCategoryCode',
                    'Vehicle Category Code'
                ),
                sortable: true,
            },
            {
                key: 'vehicleclass',
                header: t(
                    'config.masters.subLobCategory.vehicleClass',
                    'Vehicle Class'
                ),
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
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t(
                        'config.masters.subLobCategory.title',
                        'Sub-LOB Category Mapping'
                    )}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.subLobCategory.add', 'Add Mapping')}
                </Button>
            </div>

            <div className="grid grid-cols-[1fr_1fr_1fr_120px] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.subLobCategory.filterBySubLob',
                        'Filter by Sub-LOB Code'
                    )}
                    value={subLobFilter}
                    onChange={(e) => setSubLobFilter(e.target.value)}
                    clearable
                    onClear={() => setSubLobFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.subLobCategory.filterByCategory',
                        'Filter by Category Code'
                    )}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    clearable
                    onClear={() => setCategoryFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.subLobCategory.filterByVehicleClass',
                        'Filter by Vehicle Class'
                    )}
                    value={vehicleClassFilter}
                    onChange={(e) => setVehicleClassFilter(e.target.value)}
                    clearable
                    onClear={() => setVehicleClassFilter('')}
                />
            </div>

            <DraggableTable<ISubLobCategoryMapRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.subLobCategory.noRecords',
                    'No sub-LOB category mappings found'
                )}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
            />

            <Modal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false)
                    setEditItem(null)
                }}
                title={
                    isEditMode
                        ? t(
                              'config.masters.subLobCategory.editTitle',
                              'Edit Mapping'
                          )
                        : t(
                              'config.masters.subLobCategory.addTitle',
                              'Add Mapping'
                          )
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
                            disabled={saveMutation.isPending}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={form.handleSubmit(onValid)}
                            loading={saveMutation.isPending}
                        >
                            {t('common.save', 'Save')}
                        </Button>
                    </div>
                }
            >
                <FormProvider {...form}>
                    <div className="space-y-4">
                        <RHFTextInput
                            name="sublobcode"
                            label={t(
                                'config.masters.subLobCategory.subLobCode',
                                'Sub-LOB Code'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="vehiclecategorycode"
                            label={t(
                                'config.masters.subLobCategory.vehicleCategoryCode',
                                'Vehicle Category Code'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="vehicleclass"
                            label={t(
                                'config.masters.subLobCategory.vehicleClass',
                                'Vehicle Class'
                            )}
                            required
                        />
                    </div>
                </FormProvider>
            </Modal>

            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={deleteMutation.isPending}
                title={t(
                    'config.masters.subLobCategory.deleteTitle',
                    'Delete Mapping'
                )}
                message={t(
                    'config.masters.subLobCategory.deleteConfirm',
                    'Are you sure you want to delete this sub-LOB category mapping?'
                )}
            />
        </div>
    )
}
