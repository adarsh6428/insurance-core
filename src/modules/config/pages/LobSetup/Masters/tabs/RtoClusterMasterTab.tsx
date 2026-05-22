import { useState, useMemo, useEffect } from 'react'
import { Pencil, Trash2, Search, X } from 'lucide-react'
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
    getAllRtoClusterData,
    saveRtoClusterRecord,
    deleteRtoClusterRecord,
} from '@/modules/config/services/LobSetup/rtoClusterService'
import type {
    MasterTabProps,
    RtoClusterMasterFormData,
    IRtoClusterMasterRecord,
} from '../types'
import { rtoClusterMasterSchema } from '../schemas/motorMaster.schema'
import {
    RTO_CLUSTER_DEFAULT_VALUES,
    RTO_CLUSTER_TABLE_CONFIG,
    RTO_CLUSTER_PAGINATION,
    RTO_CLUSTER_QUERY_KEYS,
} from '../constants/rtoClusterMaster.constants'

// ============ COMPONENT ============

export function RtoClusterMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IRtoClusterMasterRecord | null>(
        null
    )
    const [deleteItem, setDeleteItem] =
        useState<IRtoClusterMasterRecord | null>(null)

    // Search filter
    const [filterTerm, setFilterTerm] = useState('')

    // ============ QUERY ============

    const { data: rtoClusterData = [], isLoading } = useQuery({
        queryKey: [...RTO_CLUSTER_QUERY_KEYS.masters],
        queryFn: getAllRtoClusterData,
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============

    const { mutate: saveCluster, isPending: isSaving } = useMutation({
        mutationFn: saveRtoClusterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...RTO_CLUSTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.rtoCluster.savedSuccess',
                    'RTO Cluster saved successfully.'
                )
            )
            setIsModalOpen(false)
            setEditItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.rtoCluster.saveError',
                    'Failed to save RTO Cluster. Please try again.'
                )
            )
        },
    })

    const { mutate: deleteCluster, isPending: isDeleting } = useMutation({
        mutationFn: deleteRtoClusterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...RTO_CLUSTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.rtoCluster.deletedSuccess',
                    'RTO Cluster deleted successfully.'
                )
            )
            setDeleteItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.rtoCluster.deleteError',
                    'Failed to delete RTO Cluster. Please try again.'
                )
            )
        },
    })

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = rtoClusterData
        const term = (searchTerm || filterTerm)?.toLowerCase()

        if (term) {
            result = result.filter(
                (item) =>
                    item.rtoclustercode?.toLowerCase().includes(term) ||
                    item.rtoclustername?.toLowerCase().includes(term)
            )
        }

        return result
    }, [rtoClusterData, searchTerm, filterTerm])

    // ============ FORM ============

    const form = useForm<RtoClusterMasterFormData>({
        resolver: zodResolver(rtoClusterMasterSchema),
        defaultValues: RTO_CLUSTER_DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          rtoclustercode: editItem.rtoclustercode ?? '',
                          rtoclustername: editItem.rtoclustername ?? '',
                      }
                    : RTO_CLUSTER_DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const isEditMode = !!editItem

    const onValid = (data: RtoClusterMasterFormData) => {
        saveCluster({
            ...(isEditMode && {
                motrtoclustermasteruid: editItem.motrtoclustermasteruid,
            }),
            ...data,
        })
    }

    const handleDelete = () => {
        if (deleteItem?.motrtoclustermasteruid) {
            deleteCluster(deleteItem.motrtoclustermasteruid)
        }
    }

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<IRtoClusterMasterRecord>[]>(
        () => [
            {
                key: 'rtoclustercode',
                header: t(
                    'config.masters.rtoCluster.clusterCode',
                    'RTO Cluster Code'
                ),
                sortable: true,
            },
            {
                key: 'rtoclustername',
                header: t(
                    'config.masters.rtoCluster.clusterName',
                    'RTO Cluster Name'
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
            {/* Header with Add button */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.rtoCluster.title', 'RTO Cluster Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.rtoCluster.add', 'Add RTO Cluster')}
                </Button>
            </div>

            {/* Search bar */}
            <Input
                placeholder={t(
                    'config.masters.rtoCluster.search',
                    'Search by cluster code or name'
                )}
                value={filterTerm}
                onChange={(e) => setFilterTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
                rightIcon={
                    filterTerm ? (
                        <span
                            onClick={() => setFilterTerm('')}
                            className="cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </span>
                    ) : undefined
                }
                rightIconClickable
            />

            <DraggableTable<IRtoClusterMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) =>
                    String(item?.motrtoclustermasteruid ?? item?.rtoclustercode)
                }
                config={RTO_CLUSTER_TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.rtoCluster.noRecords',
                    'No RTO cluster records found'
                )}
                pagination={RTO_CLUSTER_PAGINATION}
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
                        ? t(
                              'config.masters.rtoCluster.editTitle',
                              'Edit RTO Cluster'
                          )
                        : t(
                              'config.masters.rtoCluster.addTitle',
                              'Add RTO Cluster'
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
                        <RHFTextInput
                            name="rtoclustercode"
                            label={t(
                                'config.masters.rtoCluster.clusterCode',
                                'RTO Cluster Code'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="rtoclustername"
                            label={t(
                                'config.masters.rtoCluster.clusterName',
                                'RTO Cluster Name'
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
                title={t(
                    'config.masters.rtoCluster.deleteTitle',
                    'Delete RTO Cluster'
                )}
                message={t(
                    'config.masters.rtoCluster.deleteConfirm',
                    'Are you sure you want to delete RTO cluster "{{name}}"?',
                    { name: deleteItem?.rtoclustername ?? '' }
                )}
            />
        </div>
    )
}
