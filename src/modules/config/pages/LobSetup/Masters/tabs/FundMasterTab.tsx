import { useState, useMemo, useEffect } from 'react'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
    getAllFundMasterData,
    saveFundMasterRecord,
    deleteFundMasterRecord,
} from '@/modules/config/services/ProductGenericSetup/fundMappingService'
import type { FundMasterRecord } from '@/modules/config/types/ProductGenericSetup/types'
import type { MasterTabProps } from '../types'
import {
    FUND_MASTER_DEFAULT_VALUES,
    FUND_MASTER_TABLE_CONFIG,
    FUND_MASTER_PAGINATION,
    FUND_MASTER_QUERY_KEYS,
} from '../constants/fundMaster.constants'

// ============ SCHEMA ============

const fundMasterSchema = z.object({
    fundcode: z.string().trim().min(1, 'Fund code is required'),
    fundname: z.string().trim().min(1, 'Fund name is required'),
    fundtype: z.string().trim().min(1, 'Fund type is required'),
})

type FundMasterFormData = z.infer<typeof fundMasterSchema>

// ============ COMPONENT ============

export function FundMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<FundMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<FundMasterRecord | null>(null)

    // Column filters
    const [fundNameFilter, setFundNameFilter] = useState('')
    const [fundCodeFilter, setFundCodeFilter] = useState('')
    const [fundTypeFilter, setFundTypeFilter] = useState('')

    // ============ QUERY ============

    const { data: fundMasterData = [], isLoading } = useQuery({
        queryKey: [...FUND_MASTER_QUERY_KEYS.masters],
        queryFn: getAllFundMasterData,
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============

    const { mutate: saveFund, isPending: isSaving } = useMutation({
        mutationFn: saveFundMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...FUND_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.fund.savedSuccess',
                    'Fund saved successfully.'
                )
            )
            setIsModalOpen(false)
            setEditItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.fund.saveError',
                    'Failed to save fund. Please try again.'
                )
            )
        },
    })

    const { mutate: deleteFund, isPending: isDeleting } = useMutation({
        mutationFn: deleteFundMasterRecord,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [...FUND_MASTER_QUERY_KEYS.masters],
            })
            toast.success(
                t(
                    'config.masters.fund.deletedSuccess',
                    'Fund deleted successfully.'
                )
            )
            setDeleteItem(null)
        },
        onError: () => {
            toast.error(
                t(
                    'config.masters.fund.deleteError',
                    'Failed to delete fund. Please try again.'
                )
            )
        },
    })

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = fundMasterData

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.fundname?.toLowerCase().includes(term) ||
                    item.fundcode?.toLowerCase().includes(term) ||
                    item.fundtype?.toLowerCase().includes(term)
            )
        }

        if (fundNameFilter) {
            const filter = fundNameFilter.toLowerCase()
            result = result.filter((item) =>
                item.fundname?.toLowerCase().includes(filter)
            )
        }

        if (fundCodeFilter) {
            const filter = fundCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.fundcode?.toLowerCase().includes(filter)
            )
        }

        if (fundTypeFilter) {
            const filter = fundTypeFilter.toLowerCase()
            result = result.filter((item) =>
                item.fundtype?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [
        fundMasterData,
        searchTerm,
        fundNameFilter,
        fundCodeFilter,
        fundTypeFilter,
    ])

    // ============ FORM ============

    const form = useForm<FundMasterFormData>({
        resolver: zodResolver(fundMasterSchema),
        defaultValues: FUND_MASTER_DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          fundcode: editItem.fundcode ?? '',
                          fundname: editItem.fundname ?? '',
                          fundtype: editItem.fundtype ?? '',
                      }
                    : FUND_MASTER_DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const isEditMode = !!editItem

    const onValid = (data: FundMasterFormData) => {
        saveFund({
            ...(isEditMode && { fundfmcid: editItem.fundfmcid }),
            ...data,
        })
    }

    const handleDelete = () => {
        if (deleteItem?.fundfmcid) {
            deleteFund(deleteItem.fundfmcid)
        }
    }

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<FundMasterRecord>[]>(
        () => [
            {
                key: 'fundname',
                header: t('config.masters.fund.fundName', 'Fund Name'),
                sortable: true,
            },
            {
                key: 'fundcode',
                header: t('config.masters.fund.fundCode', 'Fund Code'),
                sortable: true,
            },
            {
                key: 'fundtype',
                header: t('config.masters.fund.fundType', 'Fund Type'),
                sortable: true,
                render: (item) => item?.fundtype ?? '-',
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
            {/* Header with Add Fund button */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.fund.title', 'Fund Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.fund.add', 'Add Fund')}
                </Button>
            </div>

            {/* Filter row */}
            <div className="grid grid-cols-[1fr_1fr_1fr_120px] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.fund.filterByFundName',
                        'Filter by Fund Name'
                    )}
                    value={fundNameFilter}
                    onChange={(e) => setFundNameFilter(e.target.value)}
                    clearable
                    onClear={() => setFundNameFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.fund.filterByFundCode',
                        'Filter by Fund Code'
                    )}
                    value={fundCodeFilter}
                    onChange={(e) => setFundCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setFundCodeFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.fund.filterByFundType',
                        'Filter by Fund Type'
                    )}
                    value={fundTypeFilter}
                    onChange={(e) => setFundTypeFilter(e.target.value)}
                    clearable
                    onClear={() => setFundTypeFilter('')}
                />
                <div />
            </div>

            <DraggableTable<FundMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) =>
                    String(item?.fundfmcid ?? item?.fundcode)
                }
                config={FUND_MASTER_TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.fund.noRecords',
                    'No fund records found'
                )}
                pagination={FUND_MASTER_PAGINATION}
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
                        ? t('config.masters.fund.editTitle', 'Edit Fund')
                        : t('config.masters.fund.addTitle', 'Add Fund')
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
                            name="fundcode"
                            label={t(
                                'config.masters.fund.fundCode',
                                'Fund Code'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="fundname"
                            label={t(
                                'config.masters.fund.fundName',
                                'Fund Name'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="fundtype"
                            label={t(
                                'config.masters.fund.fundType',
                                'Fund Type'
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
                title={t('config.masters.fund.deleteTitle', 'Delete Fund')}
                message={t(
                    'config.masters.fund.deleteConfirm',
                    'Are you sure you want to delete fund "{{name}}"?',
                    { name: deleteItem?.fundname ?? '' }
                )}
            />
        </div>
    )
}
