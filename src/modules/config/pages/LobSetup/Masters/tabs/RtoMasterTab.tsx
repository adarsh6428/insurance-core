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
    getAllRtoMasterData,
    saveRtoMasterRecord,
    deleteRtoMasterRecord,
} from '@/modules/config/services/ProductGenericSetup/rtoMasterService'
import type {
    MasterTabProps,
    IRtoMasterRecord,
    RtoMasterFormData,
} from '../types'
import { rtoMasterSchema } from '../schemas/motorMaster.schema'
import {
    RTO_MASTER_DEFAULT_VALUES,
    RTO_MASTER_TABLE_CONFIG,
    RTO_MASTER_PAGINATION,
    RTO_MASTER_QUERY_KEYS,
} from '../constants/rtoMaster.constants'

// ============ COMPONENT ============

export function RtoMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IRtoMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<IRtoMasterRecord | null>(null)

    // Search filter (searches across all columns)
    const [filterText, setFilterText] = useState('')

    // ============ QUERY ============

    const { data: rtoMasterData = [], isLoading } = useQuery({
        queryKey: [...RTO_MASTER_QUERY_KEYS.masters],
        queryFn: getAllRtoMasterData,
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============

    const { mutate: saveRto, isPending: isSaving } = useMutation({
        mutationFn: saveRtoMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...RTO_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t('config.masters.rto.savedSuccess', 'RTO saved successfully.')
            )
            setIsModalOpen(false)
            setEditItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.rto.saveError',
                    'Failed to save RTO. Please try again.'
                )
            )
        },
    })

    const { mutate: deleteRto, isPending: isDeleting } = useMutation({
        mutationFn: deleteRtoMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...RTO_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.rto.deletedSuccess',
                    'RTO deleted successfully.'
                )
            )
            setDeleteItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.rto.deleteError',
                    'Failed to delete RTO. Please try again.'
                )
            )
        },
    })

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        const term = (filterText || searchTerm || '').toLowerCase()
        if (!term) return rtoMasterData

        return rtoMasterData.filter(
            (item) =>
                item.rtolocationcode?.toLowerCase().includes(term) ||
                item.rtolocationname?.toLowerCase().includes(term) ||
                item.rtoregcode?.toLowerCase().includes(term) ||
                item.irdaizone1?.toLowerCase().includes(term) ||
                item.irdaizone2?.toLowerCase().includes(term) ||
                String(item.pincode ?? '')
                    .toLowerCase()
                    .includes(term) ||
                item.addressline1?.toLowerCase().includes(term) ||
                item.addressline2?.toLowerCase().includes(term) ||
                item.addressline3?.toLowerCase().includes(term) ||
                item.citycode?.toLowerCase().includes(term) ||
                item.statecode?.toLowerCase().includes(term) ||
                item.statename?.toLowerCase().includes(term) ||
                item.countrycode?.toLowerCase().includes(term)
        )
    }, [rtoMasterData, searchTerm, filterText])

    // ============ FORM ============

    const form = useForm<RtoMasterFormData>({
        resolver: zodResolver(rtoMasterSchema),
        defaultValues: RTO_MASTER_DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          rtolocationcode: editItem.rtolocationcode ?? '',
                          rtolocationname: editItem.rtolocationname ?? '',
                          rtoregcode: editItem.rtoregcode ?? '',
                          irdaizone1: editItem.irdaizone1 ?? '',
                          irdaizone2: editItem.irdaizone2 ?? '',
                          addressline1: editItem.addressline1 ?? '',
                          addressline2: editItem.addressline2 ?? '',
                          addressline3: editItem.addressline3 ?? '',
                          pincode: String(editItem.pincode ?? ''),
                          citycode: editItem.citycode ?? '',
                          statecode: editItem.statecode ?? '',
                          statename: editItem.statename ?? '',
                          countrycode: editItem.countrycode ?? '',
                      }
                    : RTO_MASTER_DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const isEditMode = !!editItem

    const onValid = (data: RtoMasterFormData) => {
        if (isEditMode) {
            saveRto({
                motrtomasteruid: editItem.motrtomasteruid,
                rtolocationname: data.rtolocationname,
                irdaizone1: data.irdaizone1,
            })
        } else {
            saveRto(data)
        }
    }

    const handleDelete = () => {
        if (deleteItem?.motrtomasteruid) {
            deleteRto(deleteItem.motrtomasteruid)
        }
    }

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<IRtoMasterRecord>[]>(
        () => [
            {
                key: 'rtolocationcode',
                header: t('config.masters.rto.locationCode', 'Location Code'),
                sortable: true,
            },
            {
                key: 'rtolocationname',
                header: t('config.masters.rto.locationName', 'Location Name'),
                sortable: true,
            },
            {
                key: 'irdaizone1',
                header: t('config.masters.rto.irdaiZone1', 'IRDAI Zone 1'),
                sortable: true,
                render: (item) => item?.irdaizone1 ?? '-',
            },
            {
                key: 'irdaizone2',
                header: t('config.masters.rto.irdaiZone2', 'IRDAI Zone 2'),
                sortable: true,
                render: (item) => item?.irdaizone2 ?? '-',
            },
            {
                key: 'pincode',
                header: t('config.masters.rto.pincode', 'Pincode'),
                sortable: true,
                render: (item) => item?.pincode ?? '-',
            },
            {
                key: 'statename',
                header: t('config.masters.rto.stateName', 'State'),
                sortable: true,
                render: (item) => item?.statename ?? '-',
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
                    {t('config.masters.rto.title', 'RTO Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.rto.add', 'Add RTO')}
                </Button>
            </div>

            {/* Search filter */}
            <div className="flex">
                <Input
                    size="sm"
                    placeholder={t('config.masters.rto.search', 'Search...')}
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    clearable
                    onClear={() => setFilterText('')}
                    className="w-full sm:w-64"
                />
            </div>

            <DraggableTable<IRtoMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) =>
                    String(item?.motrtomasteruid ?? item?.rtolocationcode)
                }
                config={RTO_MASTER_TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.rto.noRecords',
                    'No RTO records found'
                )}
                mobileConfig={{
                    titleKey: 'rtolocationname',
                    subtitleKey: 'statename',
                }}
                pagination={RTO_MASTER_PAGINATION}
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
                        ? t('config.masters.rto.editTitle', 'Edit RTO')
                        : t('config.masters.rto.addTitle', 'Add RTO')
                }
                size="lg"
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
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFTextInput
                                name="rtolocationcode"
                                label={t(
                                    'config.masters.rto.locationCode',
                                    'RTO Location Code'
                                )}
                                required
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="rtolocationname"
                                label={t(
                                    'config.masters.rto.locationName',
                                    'RTO Location Name'
                                )}
                                required
                            />
                            <RHFTextInput
                                name="rtoregcode"
                                label={t(
                                    'config.masters.rto.rtoRegCode',
                                    'RTO Reg Code'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="irdaizone1"
                                label={t(
                                    'config.masters.rto.irdaiZone1',
                                    'IRDAI Zone 1'
                                )}
                            />
                            <RHFTextInput
                                name="irdaizone2"
                                label={t(
                                    'config.masters.rto.irdaiZone2',
                                    'IRDAI Zone 2'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="pincode"
                                label={t(
                                    'config.masters.rto.pincode',
                                    'Pincode'
                                )}
                                transform={(v) =>
                                    v.replace(/\D/g, '').slice(0, 6)
                                }
                                disabled={isEditMode}
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            <RHFTextInput
                                name="addressline1"
                                label={t(
                                    'config.masters.rto.address1',
                                    'Address Line 1'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="addressline2"
                                label={t(
                                    'config.masters.rto.address2',
                                    'Address Line 2'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="addressline3"
                                label={t(
                                    'config.masters.rto.address3',
                                    'Address Line 3'
                                )}
                                disabled={isEditMode}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFTextInput
                                name="citycode"
                                label={t(
                                    'config.masters.rto.cityCode',
                                    'City Code'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="statecode"
                                label={t(
                                    'config.masters.rto.stateCode',
                                    'State Code'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="statename"
                                label={t(
                                    'config.masters.rto.stateName',
                                    'State Name'
                                )}
                                disabled={isEditMode}
                            />
                            <RHFTextInput
                                name="countrycode"
                                label={t(
                                    'config.masters.rto.countryCode',
                                    'Country Code'
                                )}
                                disabled={isEditMode}
                            />
                        </div>
                    </div>
                </FormProvider>
            </Modal>

            {/* Delete Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={isDeleting}
                title={t('config.masters.rto.deleteTitle', 'Delete RTO')}
                message={t(
                    'config.masters.rto.deleteConfirm',
                    'Are you sure you want to delete?'
                )}
            />
        </div>
    )
}
