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
    useMakeMasterData,
    useSaveMakeMaster,
    useDeleteMakeMaster,
} from '../hooks/useMakeMaster'
import type {
    MasterTabProps,
    IMakeMasterRecord,
    MakeMasterFormData,
} from '../types'
import { makeMasterSchema } from '../schemas/motorMaster.schema'

const DEFAULT_VALUES: MakeMasterFormData = {
    makecode: '',
    makename: '',
    makeshortcode: '',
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

export function MakeMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()

    const { data = [], isLoading } = useMakeMasterData()

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IMakeMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<IMakeMasterRecord | null>(null)

    const saveMutation = useSaveMakeMaster({
        onSuccess: () => {
            setIsModalOpen(false)
            setEditItem(null)
        },
    })

    const deleteMutation = useDeleteMakeMaster({
        onSuccess: () => setDeleteItem(null),
    })

    // Column filters
    const [makeCodeFilter, setMakeCodeFilter] = useState('')
    const [makeNameFilter, setMakeNameFilter] = useState('')
    const [makeShortCodeFilter, setMakeShortCodeFilter] = useState('')

    const isEditMode = !!editItem

    // ============ FORM ============

    const form = useForm<MakeMasterFormData>({
        resolver: zodResolver(makeMasterSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isModalOpen) {
            form.reset(
                editItem
                    ? {
                          makecode: editItem.makecode ?? '',
                          makename: editItem.makename ?? '',
                          makeshortcode: editItem.makeshortcode ?? '',
                      }
                    : DEFAULT_VALUES
            )
        }
    }, [isModalOpen, editItem, form])

    const onValid = (formData: MakeMasterFormData) => {
        saveMutation.mutate({
            ...formData,
            ...(editItem
                ? { motmakemasteruid: editItem?.motmakemasteruid }
                : {}),
        })
    }

    const handleDelete = () => {
        if (deleteItem) {
            deleteMutation.mutate(deleteItem.motmakemasteruid)
        }
    }

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = data

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.makecode?.toLowerCase().includes(term) ||
                    item.makename?.toLowerCase().includes(term) ||
                    item.makeshortcode?.toLowerCase().includes(term)
            )
        }

        if (makeCodeFilter) {
            const filter = makeCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.makecode?.toLowerCase().includes(filter)
            )
        }

        if (makeNameFilter) {
            const filter = makeNameFilter.toLowerCase()
            result = result.filter((item) =>
                item.makename?.toLowerCase().includes(filter)
            )
        }

        if (makeShortCodeFilter) {
            const filter = makeShortCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.makeshortcode?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [data, searchTerm, makeCodeFilter, makeNameFilter, makeShortCodeFilter])

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<IMakeMasterRecord>[]>(
        () => [
            {
                key: 'makecode',
                header: t('config.masters.make.makeCode', 'Make Code'),
                sortable: true,
            },
            {
                key: 'makename',
                header: t('config.masters.make.makeName', 'Make Name'),
                sortable: true,
            },
            {
                key: 'makeshortcode',
                header: t('config.masters.make.makeShortCode', 'Short Code'),
                sortable: true,
            },
            {
                key: 'actions',
                header: t('common.actions', 'Actions'),
                align: 'right' as const,
                render: (item) => (
                    <div className="flex items-center justify-end gap-1.5">
                        <TooltipIconButton
                            tooltip={t('common.edit', 'Edit')}
                            icon={<Pencil className="w-4 h-4" />}
                            onClick={() => {
                                setEditItem(item)
                                setIsModalOpen(true)
                            }}
                        />
                        <TooltipIconButton
                            tooltip={t('common.delete', 'Delete')}
                            icon={<Trash2 className="w-4 h-4" />}
                            className="hover:text-rose-600 dark:hover:text-rose-400"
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
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.make.title', 'Make Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.make.add', 'Add Make')}
                </Button>
            </div>

            {/* Filter row */}
            <div className="grid grid-cols-[1fr_1fr_1fr_120px] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.make.filterByCode',
                        'Filter by Make Code'
                    )}
                    value={makeCodeFilter}
                    onChange={(e) => setMakeCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setMakeCodeFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.make.filterByName',
                        'Filter by Make Name'
                    )}
                    value={makeNameFilter}
                    onChange={(e) => setMakeNameFilter(e.target.value)}
                    clearable
                    onClear={() => setMakeNameFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.make.filterByShortCode',
                        'Filter by Short Code'
                    )}
                    value={makeShortCodeFilter}
                    onChange={(e) => setMakeShortCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setMakeShortCodeFilter('')}
                />
                <div />
            </div>

            <DraggableTable<IMakeMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.make.noRecords',
                    'No make records found'
                )}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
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
                        ? t('config.masters.make.editTitle', 'Edit Make')
                        : t('config.masters.make.addTitle', 'Add Make')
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
                            name="makecode"
                            label={t(
                                'config.masters.make.makeCode',
                                'Make Code'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="makename"
                            label={t(
                                'config.masters.make.makeName',
                                'Make Name'
                            )}
                            required
                        />
                        <RHFTextInput
                            name="makeshortcode"
                            label={t(
                                'config.masters.make.makeShortCode',
                                'Make Short Code'
                            )}
                            required
                        />
                    </div>
                </FormProvider>
            </Modal>

            {/* Delete Confirm */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={deleteMutation.isPending}
                title={t('config.masters.make.deleteTitle', 'Delete Make')}
                message={t(
                    'config.masters.make.deleteConfirm',
                    'Are you sure you want to delete make "{{name}}"?',
                    { name: deleteItem?.makename ?? '' }
                )}
            />
        </div>
    )
}
