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
    useStateMasterData,
    useDeleteStateMaster,
} from '../../../../services/LobSetup/stateMasterService'
import type { IStateMasterRecord } from '../../../../types/LobSetup'
import type { MasterTabProps } from '../types'
import { AddStateMasterModal } from '../components/AddStateMasterModal'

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

export function StateMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()
    const { data = [], isLoading } = useStateMasterData()

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editItem, setEditItem] = useState<IStateMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<IStateMasterRecord | null>(
        null
    )

    // Column filters
    const [stateNameFilter, setStateNameFilter] = useState('')
    const [stateCodeFilter, setStateCodeFilter] = useState('')
    const [countryCodeFilter, setCountryCodeFilter] = useState('')

    // Delete mutation
    const { mutate: deleteState, isPending: isDeleting } = useDeleteStateMaster(
        {
            onSuccess: () => setDeleteItem(null),
        }
    )

    const handleDelete = () => {
        if (deleteItem) {
            deleteState(deleteItem.id)
        }
    }

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = data

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.statename?.toLowerCase().includes(term) ||
                    item.statecode?.toLowerCase().includes(term) ||
                    item.countrycode?.toLowerCase().includes(term)
            )
        }

        if (stateNameFilter) {
            const filter = stateNameFilter.toLowerCase()
            result = result.filter((item) =>
                item.statename?.toLowerCase().includes(filter)
            )
        }

        if (stateCodeFilter) {
            const filter = stateCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.statecode?.toLowerCase().includes(filter)
            )
        }

        if (countryCodeFilter) {
            const filter = countryCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.countrycode?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [data, searchTerm, stateNameFilter, stateCodeFilter, countryCodeFilter])

    // ============ COLUMNS ============

    const columns: IDraggableColumn<IStateMasterRecord>[] = useMemo(
        () => [
            {
                key: 'statename',
                header: t('config.masters.stateMaster.stateName', 'State Name'),
                width: '35%',
                sortable: true,
                cellType: 'text' as const,
            },
            {
                key: 'statecode',
                header: t('config.masters.stateMaster.stateCode', 'State Code'),
                width: '25%',
                sortable: true,
                cellType: 'text' as const,
            },
            {
                key: 'countrycode',
                header: t(
                    'config.masters.stateMaster.countryCode',
                    'Country Code'
                ),
                width: '25%',
                sortable: true,
                cellType: 'text' as const,
            },
            {
                key: 'actions',
                header: t('config.masters.columns.actions', 'Actions'),
                align: 'right' as const,
                width: '15%',
                render: (item: IStateMasterRecord) => (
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
            {/* Header with Add State button */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {t('config.masters.stateMaster.title', 'State Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsModalOpen(true)
                    }}
                >
                    {t('config.masters.stateMaster.addState', 'Add State')}
                </Button>
            </div>

            {/* Filter row — always visible even when table is empty */}
            <div className="grid grid-cols-[35%_25%_25%_15%] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.stateMaster.filterByStateName',
                        'Filter by State Name'
                    )}
                    value={stateNameFilter}
                    onChange={(e) => setStateNameFilter(e.target.value)}
                    clearable
                    onClear={() => setStateNameFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.stateMaster.filterByStateCode',
                        'Filter by State Code'
                    )}
                    value={stateCodeFilter}
                    onChange={(e) => setStateCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setStateCodeFilter('')}
                />
                <Input
                    size="sm"
                    placeholder={t(
                        'config.masters.stateMaster.filterByCountryCode',
                        'Filter by Country Code'
                    )}
                    value={countryCodeFilter}
                    onChange={(e) => setCountryCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setCountryCodeFilter('')}
                />
                <div />
            </div>

            <DraggableTable<IStateMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t('config.masters.noResults', 'No records found')}
                mobileConfig={{
                    titleKey: 'statename',
                    subtitleKey: 'statecode',
                }}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
            />

            {/* Add/Edit State Modal */}
            <AddStateMasterModal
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
                    'config.masters.stateMaster.deleteTitle',
                    'Delete State'
                )}
                message={t(
                    'config.masters.stateMaster.deleteMessage',
                    'Are you sure you want to delete state "{{name}}"?',
                    { name: deleteItem?.statename ?? '' }
                )}
            />
        </div>
    )
}
