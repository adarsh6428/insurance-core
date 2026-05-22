import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from '@/context/LanguageContext'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/form-inputs/Input'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import {
    DraggableTable,
    type IDraggableColumn,
    type IDraggableTableConfig,
} from '@/components/ui/DraggableTable'
import {
    useCountryMasterData,
    useDeleteCountryMaster,
} from '../../../../services/LobSetup/countryMasterService'
import type { ICountryMasterRecord } from '../../../../types/LobSetup'
import type { MasterTabProps } from '../types'
import { AddCountryMasterModal } from '../components/AddCountryMasterModal'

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

export function CountryMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const { data = [], isLoading } = useCountryMasterData()

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<ICountryMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<ICountryMasterRecord | null>(
        null
    )

    // Column filters
    const [countryNameFilter, setCountryNameFilter] = useState('')
    const [countryCodeFilter, setCountryCodeFilter] = useState('')

    // Delete mutation
    const { mutate: deleteCountry, isPending: isDeleting } =
        useDeleteCountryMaster({
            onSuccess: () => setDeleteItem(null),
        })

    const handleDelete = () => {
        if (deleteItem) {
            deleteCountry(deleteItem.id)
        }
    }

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = data

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.countryname?.toLowerCase().includes(term) ||
                    item.countrycode?.toLowerCase().includes(term)
            )
        }

        if (countryNameFilter) {
            const filter = countryNameFilter.toLowerCase()
            result = result.filter((item) =>
                item.countryname?.toLowerCase().includes(filter)
            )
        }

        if (countryCodeFilter) {
            const filter = countryCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.countrycode?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [data, searchTerm, countryNameFilter, countryCodeFilter])

    // ============ COLUMNS ============

    const columns: IDraggableColumn<ICountryMasterRecord>[] = useMemo(
        () => [
            {
                key: 'countryname',
                header: t(
                    'config.masters.countryMaster.countryName',
                    'Country Name'
                ),
                width: '40%',
                sortable: true,
                cellType: 'text' as const,
            },
            {
                key: 'countrycode',
                header: t(
                    'config.masters.countryMaster.countryCode',
                    'Country Code'
                ),
                width: '40%',
                sortable: true,
                cellType: 'text' as const,
            },
            {
                key: 'actions',
                header: t('config.masters.columns.actions', 'Actions'),
                align: 'right' as const,
                width: '20%',
                render: (item: ICountryMasterRecord) => (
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
            {/* Header with Add Country button */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.countryMaster.title', 'Country Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t(
                        'config.masters.countryMaster.addCountry',
                        'Add Country'
                    )}
                </Button>
            </div>

            {/* Filter row */}
            <div className="grid grid-cols-[40%_40%_20%] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.countryMaster.filterByCountryName',
                        'Filter by Country Name'
                    )}
                    value={countryNameFilter}
                    onChange={(e) => setCountryNameFilter(e.target.value)}
                    clearable
                    onClear={() => setCountryNameFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.countryMaster.filterByCountryCode',
                        'Filter by Country Code'
                    )}
                    value={countryCodeFilter}
                    onChange={(e) => setCountryCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setCountryCodeFilter('')}
                />
                <div />
            </div>

            <DraggableTable<ICountryMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t('config.masters.noResults', 'No records found')}
                mobileConfig={{
                    titleKey: 'countryname',
                    subtitleKey: 'countrycode',
                }}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
            />

            {/* Add/Edit Country Modal */}
            <AddCountryMasterModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false)
                    setEditItem(null)
                }}
                editItem={editItem}
            />

            {/* Delete Confirm Modal */}
            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={isDeleting}
                title={t(
                    'config.masters.countryMaster.deleteTitle',
                    'Delete Country'
                )}
                message={t(
                    'config.masters.countryMaster.deleteMessage',
                    'Are you sure you want to delete country "{{name}}"?',
                    { name: deleteItem?.countryname ?? '' }
                )}
            />
        </div>
    )
}
