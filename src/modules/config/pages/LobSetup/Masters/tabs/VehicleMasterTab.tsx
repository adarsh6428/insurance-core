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
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { Input } from '@/components/ui/form-inputs/Input'
import {
    RHFTextInput,
    RHFDropdown,
    RHFNumberInput,
} from '@/components/ui/form-inputs/rhf'
import { TooltipIconButton } from '@/components/ui/Tooltip'
import { useTranslation } from '@/context/LanguageContext'
import {
    useVehicleMasterData,
    useSaveVehicleMaster,
    useDeleteVehicleMaster,
} from '../hooks/useVehicleMaster'
import type {
    MasterTabProps,
    IVehicleMasterRecord,
    VehicleMasterFormData,
} from '../types'
import { vehicleMasterSchema } from '../schemas/motorMaster.schema'

const DEFAULT_VALUES: VehicleMasterFormData = {
    vehiclecode: '',
    catcode: '',
    makecode: '',
    modelcode: '',
    variant: '',
    cubiccapacity: 0,
    wheels: 0,
    carryingcapacity: 0,
    seatcapacity: 0,
    grossweight: 0,
    horsepower: 0,
    fueltype: '',
    bodystylecode: '',
    iibcode: '',
    blacklist: '',
}

// ============ MOCK OPTIONS ============

const FUEL_TYPE_OPTIONS = [
    { label: 'Petrol', value: 'PETROL' },
    { label: 'Diesel', value: 'DIESEL' },
    { label: 'CNG', value: 'CNG' },
    { label: 'Electric', value: 'ELECTRIC' },
    { label: 'Hybrid', value: 'HYBRID' },
    { label: 'LPG', value: 'LPG' },
]

const BLACKLIST_OPTIONS = [
    { label: 'Yes', value: 'Y' },
    { label: 'No', value: 'N' },
]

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

export function VehicleMasterTab({ searchTerm }: MasterTabProps) {
    const { t } = useTranslation()

    const { data = [], isLoading } = useVehicleMasterData()
    const makeOptions: { label: string; value: string }[] = [] // TODO: Fetch from MakeMaster API
    const modelOptions: { label: string; value: string }[] = [] // TODO: Fetch from ModelMaster API

    const [isPanelOpen, setIsPanelOpen] = useState(false)
    const [editItem, setEditItem] = useState<IVehicleMasterRecord | null>(null)
    const [deleteItem, setDeleteItem] = useState<IVehicleMasterRecord | null>(
        null
    )

    const saveMutation = useSaveVehicleMaster({
        onSuccess: () => {
            setIsPanelOpen(false)
            setEditItem(null)
        },
    })

    const deleteMutation = useDeleteVehicleMaster({
        onSuccess: () => setDeleteItem(null),
    })

    // Column filters
    const [vehicleCodeFilter, setVehicleCodeFilter] = useState('')
    const [makeFilter, setMakeFilter] = useState('')
    const [modelFilter, setModelFilter] = useState('')
    const [fuelTypeFilter, setFuelTypeFilter] = useState('')

    const isEditMode = !!editItem

    // ============ FORM ============

    const form = useForm<VehicleMasterFormData>({
        resolver: zodResolver(vehicleMasterSchema),
        defaultValues: DEFAULT_VALUES,
    })

    useEffect(() => {
        if (isPanelOpen) {
            form.reset(
                editItem
                    ? {
                          vehiclecode: editItem.vehiclecode ?? '',
                          catcode: editItem.catcode ?? '',
                          makecode: editItem.makecode ?? '',
                          modelcode: editItem.modelcode ?? '',
                          variant: editItem.variant ?? '',
                          cubiccapacity: editItem.cubiccapacity ?? 0,
                          wheels: editItem.wheels ?? 0,
                          carryingcapacity: editItem.carryingcapacity ?? 0,
                          seatcapacity: editItem.seatcapacity ?? 0,
                          grossweight: editItem.grossweight ?? 0,
                          horsepower: editItem.horsepower ?? 0,
                          fueltype: editItem.fueltype ?? '',
                          bodystylecode: editItem.bodystylecode ?? '',
                          iibcode: editItem.iibcode ?? '',
                          blacklist: editItem.blacklist ?? '',
                      }
                    : DEFAULT_VALUES
            )
        }
    }, [isPanelOpen, editItem, form])

    const onValid = (formData: VehicleMasterFormData) => {
        saveMutation.mutate({
            ...formData,
            ...(editItem
                ? { motvehiclemasteruid: editItem?.motvehiclemasteruid }
                : {}),
        })
    }

    const handleDelete = () => {
        if (deleteItem) {
            deleteMutation.mutate(deleteItem.motvehiclemasteruid)
        }
    }

    // ============ FILTERS ============

    const filteredData = useMemo(() => {
        let result = data

        if (searchTerm) {
            const term = searchTerm.toLowerCase()
            result = result.filter(
                (item) =>
                    item.vehiclecode?.toLowerCase().includes(term) ||
                    item.make?.toLowerCase().includes(term) ||
                    item.modelname?.toLowerCase().includes(term) ||
                    item.variant?.toLowerCase().includes(term)
            )
        }

        if (vehicleCodeFilter) {
            const filter = vehicleCodeFilter.toLowerCase()
            result = result.filter((item) =>
                item.vehiclecode?.toLowerCase().includes(filter)
            )
        }

        if (makeFilter) {
            const filter = makeFilter.toLowerCase()
            result = result.filter((item) =>
                item.make?.toLowerCase().includes(filter)
            )
        }

        if (modelFilter) {
            const filter = modelFilter.toLowerCase()
            result = result.filter((item) =>
                item.modelname?.toLowerCase().includes(filter)
            )
        }

        if (fuelTypeFilter) {
            const filter = fuelTypeFilter.toLowerCase()
            result = result.filter((item) =>
                item.fueltype?.toLowerCase().includes(filter)
            )
        }

        return result
    }, [
        data,
        searchTerm,
        vehicleCodeFilter,
        makeFilter,
        modelFilter,
        fuelTypeFilter,
    ])

    // ============ COLUMNS ============

    const columns = useMemo<IDraggableColumn<IVehicleMasterRecord>[]>(
        () => [
            {
                key: 'vehiclecode',
                header: t('config.masters.vehicle.vehicleCode', 'Vehicle Code'),
                sortable: true,
            },
            {
                key: 'catcode',
                header: t('config.masters.vehicle.catCode', 'Category Code'),
                sortable: true,
            },
            {
                key: 'make',
                header: t('config.masters.vehicle.make', 'Make'),
                sortable: true,
            },
            {
                key: 'modelname',
                header: t('config.masters.vehicle.modelName', 'Model'),
                sortable: true,
            },
            {
                key: 'variant',
                header: t('config.masters.vehicle.variant', 'Variant'),
                sortable: true,
                render: (item) => item?.variant ?? '-',
            },
            {
                key: 'cubiccapacity',
                header: t('config.masters.vehicle.cubicCapacity', 'CC'),
                sortable: true,
                render: (item) => item?.cubiccapacity ?? '-',
            },
            {
                key: 'fueltype',
                header: t('config.masters.vehicle.fuelType', 'Fuel'),
                sortable: true,
                render: (item) => item?.fueltype ?? '-',
            },
            {
                key: 'seatcapacity',
                header: t('config.masters.vehicle.seatCapacity', 'Seats'),
                sortable: true,
                render: (item) => item?.seatcapacity ?? '-',
            },
            {
                key: 'blacklist',
                header: t('config.masters.vehicle.blacklist', 'Blacklist'),
                sortable: true,
                render: (item) => item?.blacklist ?? '-',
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
                                setIsPanelOpen(true)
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
                    {t('config.masters.vehicle.title', 'Vehicle Master')}
                </h3>
                <Button
                    variant="primary"
                    onClick={() => {
                        setEditItem(null)
                        setIsPanelOpen(true)
                    }}
                >
                    {t('config.masters.vehicle.add', 'Add Vehicle')}
                </Button>
            </div>

            {/* Filter row */}
            <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr_1fr_120px] gap-3 bg-slate-50 dark:bg-slate-800/50 border border-b-0 border-slate-200 dark:border-slate-700 rounded-t-lg px-4 py-2.5">
                <Input
                    size="sm"
                    placeholder="Vehicle Code"
                    value={vehicleCodeFilter}
                    onChange={(e) => setVehicleCodeFilter(e.target.value)}
                    clearable
                    onClear={() => setVehicleCodeFilter('')}
                />
                <Input
                    size="sm"
                    placeholder="Make"
                    value={makeFilter}
                    onChange={(e) => setMakeFilter(e.target.value)}
                    clearable
                    onClear={() => setMakeFilter('')}
                />
                <Input
                    size="sm"
                    placeholder="Model"
                    value={modelFilter}
                    onChange={(e) => setModelFilter(e.target.value)}
                    clearable
                    onClear={() => setModelFilter('')}
                />
                <Input
                    size="sm"
                    placeholder="Fuel"
                    value={fuelTypeFilter}
                    onChange={(e) => setFuelTypeFilter(e.target.value)}
                    clearable
                    onClear={() => setFuelTypeFilter('')}
                />
            </div>

            <DraggableTable<IVehicleMasterRecord>
                columns={columns}
                data={filteredData}
                keyExtractor={(item) => String(item.id)}
                config={TABLE_CONFIG}
                loading={isLoading}
                emptyMessage={t(
                    'config.masters.vehicle.noRecords',
                    'No vehicle records found'
                )}
                mobileConfig={{ titleKey: 'make', subtitleKey: 'modelname' }}
                pagination={{
                    type: 'arrowpage',
                    pageSize: 10,
                    pageSizeOptions: [10, 25, 50],
                }}
            />

            {/* SlidePanel for many fields */}
            <SlidePanel
                isOpen={isPanelOpen}
                onClose={() => {
                    setIsPanelOpen(false)
                    setEditItem(null)
                }}
                title={
                    isEditMode
                        ? t('config.masters.vehicle.editTitle', 'Edit Vehicle')
                        : t('config.masters.vehicle.addTitle', 'Add Vehicle')
                }
                size="lg"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setIsPanelOpen(false)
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
                    <div className="space-y-6">
                        {/* Basic Info */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                                Basic Information
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <RHFTextInput
                                    name="vehiclecode"
                                    label={t(
                                        'config.masters.vehicle.vehicleCode',
                                        'Vehicle Code'
                                    )}
                                    required
                                />
                                <RHFTextInput
                                    name="catcode"
                                    label={t(
                                        'config.masters.vehicle.catCode',
                                        'Category Code'
                                    )}
                                    required
                                />
                            </div>
                        </div>

                        {/* Make & Model */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                                Make & Model
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <RHFDropdown
                                    name="makecode"
                                    label={t(
                                        'config.masters.vehicle.makeCode',
                                        'Make Code'
                                    )}
                                    options={makeOptions}
                                    required
                                />
                                <RHFDropdown
                                    name="modelcode"
                                    label={t(
                                        'config.masters.vehicle.modelCode',
                                        'Model Code'
                                    )}
                                    options={modelOptions}
                                    required
                                />
                                <div className="sm:col-span-2">
                                    <RHFTextInput
                                        name="variant"
                                        label={t(
                                            'config.masters.vehicle.variant',
                                            'Variant'
                                        )}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Specifications */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                                Specifications
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <RHFNumberInput
                                    name="cubiccapacity"
                                    label={t(
                                        'config.masters.vehicle.cubicCapacity',
                                        'Cubic Capacity (cc)'
                                    )}
                                />
                                <RHFNumberInput
                                    name="wheels"
                                    label={t(
                                        'config.masters.vehicle.wheels',
                                        'Wheels'
                                    )}
                                />
                                <RHFNumberInput
                                    name="carryingcapacity"
                                    label={t(
                                        'config.masters.vehicle.carryingCapacity',
                                        'Carrying Capacity'
                                    )}
                                />
                                <RHFNumberInput
                                    name="seatcapacity"
                                    label={t(
                                        'config.masters.vehicle.seatCapacity',
                                        'Seat Capacity'
                                    )}
                                />
                                <RHFNumberInput
                                    name="grossweight"
                                    label={t(
                                        'config.masters.vehicle.grossWeight',
                                        'Gross Weight'
                                    )}
                                />
                                <RHFNumberInput
                                    name="horsepower"
                                    label={t(
                                        'config.masters.vehicle.horsepower',
                                        'Horsepower'
                                    )}
                                />
                            </div>
                        </div>

                        {/* Classification */}
                        <div className="space-y-4">
                            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2">
                                Classification
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <RHFDropdown
                                    name="fueltype"
                                    label={t(
                                        'config.masters.vehicle.fuelType',
                                        'Fuel Type'
                                    )}
                                    options={FUEL_TYPE_OPTIONS}
                                />
                                <RHFTextInput
                                    name="bodystylecode"
                                    label={t(
                                        'config.masters.vehicle.bodyStyleCode',
                                        'Body Style Code'
                                    )}
                                />
                                <RHFTextInput
                                    name="iibcode"
                                    label={t(
                                        'config.masters.vehicle.iibCode',
                                        'IIB Code'
                                    )}
                                />
                                <RHFDropdown
                                    name="blacklist"
                                    label={t(
                                        'config.masters.vehicle.blacklist',
                                        'Blacklist'
                                    )}
                                    options={BLACKLIST_OPTIONS}
                                />
                            </div>
                        </div>
                    </div>
                </FormProvider>
            </SlidePanel>

            <DeleteConfirmModal
                isOpen={!!deleteItem}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                isDeleting={deleteMutation.isPending}
                title={t(
                    'config.masters.vehicle.deleteTitle',
                    'Delete Vehicle'
                )}
                message={t(
                    'config.masters.vehicle.deleteConfirm',
                    'Are you sure you want to delete vehicle "{{name}}"?',
                    { name: deleteItem?.vehiclecode ?? '' }
                )}
            />
        </div>
    )
}
