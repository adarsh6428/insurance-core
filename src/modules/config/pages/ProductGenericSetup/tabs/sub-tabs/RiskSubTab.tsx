import { Trash2, Edit2, Plus, Settings } from 'lucide-react'
import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, FormProvider } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { CACHE_TIMES } from '@/lib/queryClient'

import {
    Button,
    Checkbox,
    DraggableTable,
    SlidePanel,
    TooltipIconButton,
    type IDraggableColumn,
} from '@/components/ui'
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal'
import { RHFTextInput } from '@/components/ui/form-inputs/rhf'
import { Loader } from '@/components/ui/Loader'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import {
    useRiskItemMaster,
    useRiskItemMasterFiltered,
    useSaveProductRiskItemMap,
    useDeleteProductRiskItemMap,
} from '@/modules/config/hooks/ProductGenericSetup/useRiskCoverageMapping'
import {
    useSaveRiskItemMaster,
    useSaveRiskItemMasterSelected,
    useDeleteRiskItemMaster,
} from '@/modules/config/hooks/ProductGenericSetup/useRiskItem'
import { getProductRiskItemMap } from '@/modules/config/services/ProductGenericSetup/riskCoverageMappingService'
import type {
    IRiskCoverageMapping,
    IRiskItem,
    RiskFormValues,
    RiskItemBasic,
    RiskItemWithSelection,
    RiskSubTabProps,
} from '@/modules/config/types/ProductGenericSetup/types'

export const RiskSubTab: React.FC<RiskSubTabProps> = ({
    riskItems,
    onExport,
}) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const configSetupType = sessionStorage.getItem('configSetupType')
    const isLobSetup = configSetupType === 'LOBSETUP'
    const [searchQuery, setSearchQuery] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const [selectedRisks, setSelectedRisks] = useState<RiskItemBasic[]>([])
    const [sidebarTab, setSidebarTab] = useState<'existing' | 'new'>('existing')
    const [deleteUid, setDeleteUid] = useState<string | null>(null)
    const [editItem, setEditItem] = useState<IRiskCoverageMapping | null>(null)

    // ============ API CALLS (fetch when sidebar opens) ============
    // GRIM: all risk items master (lob/sublob only)
    const { data: masterRiskItems = [], isLoading: isMasterLoading } =
        useRiskItemMaster(isOpen)
    // Filtered risk items master (with calcstep/transactioncode)
    useRiskItemMasterFiltered(isOpen)
    // SBGRIM: GetProductRiskItemMap (product-specific risk items) — only for PRODUCTSETUP
    const { data: productRiskItems = [] } = useQuery({
        queryKey: [
            'config',
            'riskCoverageMapping',
            'productRiskItemMap',
            'sidebar',
        ],
        queryFn: () => getProductRiskItemMap(),
        enabled: isOpen && !isLobSetup,
        select: (data) => data?.response || [],
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============
    const { mutateAsync: saveRiskItems, isPending: isSaving } =
        useSaveProductRiskItemMap()
    const { mutateAsync: saveRiskMasterSelectedFn, isPending: isSavingMaster } =
        useSaveRiskItemMasterSelected()
    const { mutateAsync: saveRiskMasterFn, isPending: isSavingNew } =
        useSaveRiskItemMaster()
    const { mutateAsync: deleteRiskMaster, isPending: isDeletingMaster } =
        useDeleteRiskItemMaster()
    const { mutateAsync: deleteRiskItem, isPending: isDeletingProduct } =
        useDeleteProductRiskItemMap()
    const isDeleting = isDeletingMaster || isDeletingProduct

    const DEFAULT_RISK_VALUES: RiskFormValues = {
        riskitemcode: '',
        riskitemname: '',
        parentriskitem: '',
        coveragescope: '',
    }

    const riskForm = useForm<RiskFormValues>({
        defaultValues: DEFAULT_RISK_VALUES,
    })

    // Cross-reference GRIM with SBGRIM to build list with isSelected flag
    // For LOB setup: masterRiskItems ARE the configured items (all selected by default)
    // For PRODUCTSETUP: cross-reference master with product risk items
    const existingRiskList = useMemo<RiskItemWithSelection[]>(() => {
        if (isLobSetup) {
            // LOB setup: all master risk items are shown, all are already configured
            return masterRiskItems?.map((item: IRiskItem) => ({
                riskitemcode: item?.riskitemcode,
                riskitemname: item?.riskitemname,
                parentriskitemcode:
                    item?.parentriskitemcode ??
                    (item?.parentriskitem as string | null) ??
                    null,
                coveragescope: item?.coveragescope,
                isSelected: true,
                ...(item?.riskitemmasteruid && {
                    riskitemmasteruid: item.riskitemmasteruid,
                }),
            }))
        }

        // PRODUCTSETUP: cross-reference master + product risk items
        const mappedCodes = new Set([
            ...riskItems.map((item) => item?.riskitemcode),
            ...productRiskItems.map((item) => item?.riskitemcode),
        ])

        const seen = new Set<string>()
        const result: RiskItemWithSelection[] = masterRiskItems?.map(
            (item: IRiskItem) => {
                seen.add(item?.riskitemcode)
                return {
                    riskitemcode: item?.riskitemcode,
                    riskitemname: item?.riskitemname,
                    parentriskitemcode:
                        item?.parentriskitemcode ??
                        (item?.parentriskitem as string | null) ??
                        null,
                    coveragescope: item?.coveragescope,
                    isSelected: mappedCodes.has(item?.riskitemcode),
                    ...(item?.riskitemmasteruid && {
                        riskitemmasteruid: item.riskitemmasteruid,
                    }),
                }
            }
        )

        // Add product risk items that aren't already in master
        for (const item of productRiskItems) {
            if (!seen.has(item?.riskitemcode)) {
                seen.add(item?.riskitemcode)
                result.push({
                    riskitemcode: item?.riskitemcode,
                    riskitemname: item?.riskitemname ?? '',
                    parentriskitemcode: null,
                    coveragescope: null,
                    isSelected: true,
                })
            }
        }

        return result
    }, [masterRiskItems, riskItems, productRiskItems, isLobSetup])

    // Pre-select items that are already mapped when sidebar first opens
    const [hasPreSelected, setHasPreSelected] = useState(false)
    useEffect(() => {
        if (isOpen && existingRiskList.length > 0 && !hasPreSelected) {
            const preSelected: RiskItemBasic[] = existingRiskList
                .filter((item) => item?.isSelected)
                .map(
                    ({
                        riskitemcode,
                        riskitemname,
                        parentriskitemcode,
                        coveragescope,
                        riskitemmasteruid,
                    }) => ({
                        riskitemcode,
                        riskitemname,
                        parentriskitemcode,
                        coveragescope,
                        riskitemmasteruid,
                    })
                )
            setSelectedRisks(preSelected)
            setHasPreSelected(true)
        }
        if (!isOpen) {
            setHasPreSelected(false)
        }
    }, [isOpen, existingRiskList, hasPreSelected])

    const sidebarTabs = useMemo(
        () => [
            {
                id: 'existing' as const,
                label: t(
                    'config.products.riskCoverage.chooseFromExisting',
                    'Choose from Existing'
                ),
            },
            ...(isLobSetup
                ? [
                      {
                          id: 'new' as const,
                          label: t(
                              'config.products.riskCoverage.createNew',
                              'Create New'
                          ),
                      },
                  ]
                : []),
        ],
        [t, isLobSetup]
    )

    const columns = useMemo<IDraggableColumn<IRiskCoverageMapping>[]>(
        () => [
            {
                key: 'riskitemcode',
                header: t(
                    'config.products.riskItem.riskitemcode',
                    'Risk Item Code'
                ),
                render: (item) => item?.riskitemcode,
            },
            {
                key: 'riskitemname',
                header: t(
                    'config.products.riskItem.riskitemname',
                    'Risk Item Name'
                ),
                render: (item) => item?.riskitemname,
            },
            {
                key: 'actions',
                header: t('config.products.riskItem.actions', 'Actions'),
                render: (item) => (
                    <div className="flex gap-1">
                        {isLobSetup ? (
                            <Button
                                size="xs"
                                variant="ghost"
                                icon={<Edit2 className="w-3 h-3" />}
                                onClick={() => {
                                    setEditItem(item)
                                    riskForm.reset({
                                        riskitemcode: item?.riskitemcode ?? '',
                                        riskitemname: item?.riskitemname ?? '',
                                        parentriskitem:
                                            (item?.parentriskitem as string) ??
                                            '',
                                        coveragescope:
                                            (item?.coveragescope as string) ??
                                            '',
                                    })
                                    setSidebarTab('new')
                                    setIsOpen(true)
                                }}
                            />
                        ) : null}
                        <Button
                            size="xs"
                            variant="ghost"
                            icon={<Trash2 className="w-3 h-3" />}
                            onClick={() =>
                                setDeleteUid(
                                    isLobSetup
                                        ? ((item?.riskitemmasteruid as string) ??
                                              '')
                                        : (item?.productriskitemmapuid ?? '')
                                )
                            }
                            className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                        />
                        {isLobSetup ? (
                            <Button
                                size="xs"
                                variant="ghost"
                                icon={<Settings className="w-3 h-3" />}
                                onClick={() =>
                                    navigate('/config/keywords', {
                                        state: {
                                            from: 'RISK',
                                            riskitemcode: item?.riskitemcode,
                                            coverageriskcategory:
                                                'RISKITEM_ATTR',
                                        },
                                    })
                                }
                            />
                        ) : null}
                    </div>
                ),
            },
        ],
        [t, isLobSetup, riskForm]
    )

    const existingColumns = useMemo<IDraggableColumn<RiskItemWithSelection>[]>(
        () => [
            {
                key: 'select',
                header: (
                    <Checkbox
                        size="sm"
                        checked={
                            selectedRisks?.length ===
                                existingRiskList?.length &&
                            existingRiskList?.length > 0
                        }
                        indeterminate={
                            selectedRisks?.length > 0 &&
                            selectedRisks?.length < existingRiskList?.length
                        }
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setSelectedRisks(existingRiskList)
                            } else {
                                setSelectedRisks([])
                            }
                        }}
                    />
                ),
                render: (item) => (
                    <Checkbox
                        size="sm"
                        checked={selectedRisks?.some(
                            (r) => r?.riskitemcode === item?.riskitemcode
                        )}
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setSelectedRisks([...selectedRisks, item])
                            } else {
                                setSelectedRisks(
                                    selectedRisks?.filter(
                                        (r) =>
                                            r?.riskitemcode !==
                                            item?.riskitemcode
                                    )
                                )
                            }
                        }}
                    />
                ),
            },
            {
                key: 'riskitemcode',
                header: t(
                    'config.products.riskCoverage.riskItemCode',
                    'Risk Item Code'
                ),
                render: (item) => item?.riskitemcode,
            },
            {
                key: 'riskitemname',
                header: t(
                    'config.products.riskCoverage.riskItemName',
                    'Risk Item Name'
                ),
                render: (item) => item?.riskitemname,
            },
            {
                key: 'parentriskitemcode',
                header: t(
                    'config.products.riskCoverage.parentRiskItem',
                    'Parent Risk Item'
                ),
                render: (item) => item?.parentriskitemcode ?? '-',
            },
            {
                key: 'coveragescope',
                header: t(
                    'config.products.riskCoverage.coverageScope',
                    'Coverage Scope'
                ),
                render: (item) => item?.coveragescope ?? '-',
            },
        ],
        [t, selectedRisks, existingRiskList]
    )

    const handleOpenSidebar = () => {
        setSelectedRisks([])
        setIsOpen(true)
    }

    return (
        <>
            <DraggableTable<IRiskCoverageMapping>
                columns={columns}
                data={riskItems}
                keyExtractor={(item) =>
                    item?.productriskitemmapuid || item?.riskitemcode
                }
                emptyMessage={t(
                    'config.products.riskItem.emptyMessage',
                    'No risk items configured'
                )}
                mobileConfig={{
                    titleKey: 'riskItemCode' as const,
                    subtitleKey: 'riskItemName' as const,
                }}
                config={{
                    enableSearch: true,
                    enableDownload: true,
                    enablePagination: true,
                }}
                searchTerm={searchQuery}
                onSearchChange={setSearchQuery}
                searchKeys={['riskitemcode', 'riskitemname']}
                onDownload={onExport}
                toolbarExtra={
                    <TooltipIconButton
                        tooltip={t(
                            'config.products.riskCoverage.addRisk',
                            'Add Risk'
                        )}
                        icon={<Plus className="w-4 h-4" />}
                        onClick={handleOpenSidebar}
                    />
                }
            />

            <SlidePanel
                isOpen={isOpen}
                onClose={() => {
                    setIsOpen(false)
                    setEditItem(null)
                }}
                title={
                    editItem
                        ? t(
                              'config.products.riskCoverage.editRisk',
                              'Edit Risk'
                          )
                        : t('config.products.riskCoverage.addRisk', 'Add Risk')
                }
                size="wide"
                position="right"
                footer={
                    <div className="flex justify-between items-center w-full px-2 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                            {!editItem &&
                                selectedRisks.length > 0 &&
                                t(
                                    'config.products.riskCoverage.selectedCount',
                                    '{{count}} selected',
                                    { count: selectedRisks.length }
                                )}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setIsOpen(false)
                                    setEditItem(null)
                                }}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                loading={
                                    isSaving || isSavingMaster || isSavingNew
                                }
                                onClick={async () => {
                                    if (sidebarTab === 'existing') {
                                        if (isLobSetup) {
                                            await saveRiskMasterSelectedFn({
                                                selectedItems: selectedRisks,
                                                existingItems:
                                                    existingRiskList.filter(
                                                        (item) =>
                                                            item.isSelected
                                                    ),
                                            })
                                        } else {
                                            await saveRiskItems({
                                                selectedItems: selectedRisks,
                                                existingProductRiskItems:
                                                    productRiskItems,
                                            })
                                        }
                                        setSelectedRisks([])
                                    } else {
                                        const values = riskForm.getValues()
                                        if (!values.riskitemcode?.trim()) {
                                            riskForm.setError('riskitemcode', {
                                                message: t(
                                                    'config.products.riskCoverage.riskItemCodeRequired',
                                                    'Risk item code is required'
                                                ),
                                            })
                                            return
                                        }
                                        if (!values.riskitemname?.trim()) {
                                            riskForm.setError('riskitemname', {
                                                message: t(
                                                    'config.products.riskCoverage.riskItemNameRequired',
                                                    'Risk item name is required'
                                                ),
                                            })
                                            return
                                        }
                                        if (!values.parentriskitem?.trim()) {
                                            riskForm.setError(
                                                'parentriskitem',
                                                {
                                                    message: t(
                                                        'config.products.riskCoverage.parentRiskItemRequired',
                                                        'Parent risk item is required'
                                                    ),
                                                }
                                            )
                                            return
                                        }
                                        if (!values.coveragescope?.trim()) {
                                            riskForm.setError('coveragescope', {
                                                message: t(
                                                    'config.products.riskCoverage.coverageScopeRequired',
                                                    'Coverage scope is required'
                                                ),
                                            })
                                            return
                                        }
                                        await saveRiskMasterFn({
                                            ...values,
                                            ...(editItem?.riskitemmasteruid && {
                                                riskitemmasteruid:
                                                    editItem.riskitemmasteruid as string,
                                            }),
                                        })
                                        setEditItem(null)
                                    }
                                    riskForm.reset(DEFAULT_RISK_VALUES)
                                    setIsOpen(false)
                                }}
                                disabled={
                                    isSaving || isSavingMaster || isSavingNew
                                }
                            >
                                {sidebarTab === 'existing'
                                    ? t(
                                          'config.products.riskCoverage.addSelected',
                                          'Add Selected'
                                      )
                                    : editItem
                                      ? t('common.update', 'Add risk')
                                      : t(
                                            'config.products.riskCoverage.create',
                                            'Create'
                                        )}
                            </Button>
                        </div>
                    </div>
                }
            >
                <div className="p-4">
                    {!editItem && (
                        <Tabs
                            tabs={sidebarTabs}
                            activeTab={sidebarTab}
                            onChange={(tab) =>
                                setSidebarTab(tab as 'existing' | 'new')
                            }
                            size="sm"
                            variant="underline"
                        />
                    )}
                    <div className={editItem ? '' : 'mt-4'}>
                        {sidebarTab === 'existing' ? (
                            isMasterLoading ? (
                                <div className="flex justify-center py-8">
                                    <Loader size="md" />
                                </div>
                            ) : (
                                <DraggableTable<RiskItemWithSelection>
                                    columns={existingColumns}
                                    data={existingRiskList}
                                    keyExtractor={(item) => item?.riskitemcode}
                                    config={{
                                        enableSearch: true,
                                        enablePagination: true,
                                    }}
                                    searchKeys={[
                                        'riskitemcode',
                                        'riskitemname',
                                    ]}
                                    emptyMessage={t(
                                        'config.products.riskItem.noRisksAvailable',
                                        'No risks available'
                                    )}
                                />
                            )
                        ) : (
                            <FormProvider {...riskForm}>
                                <div className="space-y-4">
                                    <RHFTextInput<RiskFormValues>
                                        name="riskitemcode"
                                        label={t(
                                            'config.products.riskCoverage.riskItemCode',
                                            'Risk Item Code'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterRiskItemCode',
                                            'Enter risk item code'
                                        )}
                                        size="sm"
                                        required
                                        disabled={!!editItem}
                                    />
                                    <RHFTextInput<RiskFormValues>
                                        name="riskitemname"
                                        label={t(
                                            'config.products.riskCoverage.riskItemName',
                                            'Risk Item Name'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterRiskItemName',
                                            'Enter risk item name'
                                        )}
                                        size="sm"
                                        required
                                    />
                                    <RHFTextInput<RiskFormValues>
                                        name="parentriskitem"
                                        label={t(
                                            'config.products.riskCoverage.parentRiskItem',
                                            'Parent Risk Item'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.selectParentRiskItem',
                                            'Select Parent Risk Item'
                                        )}
                                        size="sm"
                                        required
                                    />
                                    <RHFTextInput<RiskFormValues>
                                        name="coveragescope"
                                        label={t(
                                            'config.products.riskCoverage.coverageScope',
                                            'Coverage Scope'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterCoverageScope',
                                            'Enter coverage scope'
                                        )}
                                        size="sm"
                                        required
                                    />
                                </div>
                            </FormProvider>
                        )}
                    </div>
                </div>
            </SlidePanel>

            <DeleteConfirmModal
                isOpen={!!deleteUid}
                onClose={() => setDeleteUid(null)}
                onConfirm={async () => {
                    if (deleteUid) {
                        if (isLobSetup) {
                            await deleteRiskMaster(deleteUid)
                        } else {
                            await deleteRiskItem(deleteUid)
                        }
                        setDeleteUid(null)
                    }
                }}
                isDeleting={isDeleting}
                message={t(
                    'common.deleteConfirm',
                    'Are you sure you want to delete this data?'
                )}
            />
        </>
    )
}
