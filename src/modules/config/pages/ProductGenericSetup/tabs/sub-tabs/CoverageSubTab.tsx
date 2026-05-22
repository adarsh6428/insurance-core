import clsx from 'clsx'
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
import {
    RHFTextInput,
    RHFDropdown,
    RHFTextarea,
} from '@/components/ui/form-inputs/rhf'
import { Loader } from '@/components/ui/Loader'
import { Tabs } from '@/components/ui/Tabs'
import { useTranslation } from '@/context/LanguageContext'
import {
    useCoverageMasterList,
    useCoverageMasterFiltered,
    useCoverageGroupMaster,
    useSaveCoverageMaster,
    useSaveProductCoverageMap,
    useSaveCoverageMasterSelected,
    useDeleteProductCoverageMap,
    useDeleteCoverageMaster,
} from '@/modules/config/hooks/ProductGenericSetup/useRiskCoverageMapping'
import {
    getCoveragesMaster,
    getCoverageMasterForLob,
} from '@/modules/config/services/ProductGenericSetup/riskCoverageMappingService'
import type {
    IRiskCoverage,
    CoverageSubTabProps,
    CoverageFormValues,
    CoverageItemWithSelection,
} from '@/modules/config/types/ProductGenericSetup/types'

export const CoverageSubTab: React.FC<CoverageSubTabProps> = ({
    coverageItems,
    onExport,
}) => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [searchQuery, setSearchQuery] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const [selectedCoverages, setSelectedCoverages] = useState<IRiskCoverage[]>(
        []
    )
    const [sidebarTab, setSidebarTab] = useState<'existing' | 'new'>('existing')
    const [deleteUid, setDeleteUid] = useState<string | null>(null)
    const [editItem, setEditItem] = useState<IRiskCoverage | null>(null)
    const isLobSetup = sessionStorage.getItem('configSetupType') === 'LOBSETUP'

    // ============ API CALLS (fetch when sidebar opens) ============
    // LOBSETUP: GetCoverageMaster (lob/sublob only) for master list
    const { data: masterCoverages = [], isLoading: isMasterLoading } =
        useCoverageMasterList(isOpen && isLobSetup)
    // LOBSETUP: GetCoverageMaster filtered (with calcstep/transactioncode)
    useCoverageMasterFiltered(isOpen && isLobSetup)
    // PRODUCTSETUP: GetProductCoverageMap | LOBSETUP: GetCoverageMaster
    const { data: productCoverages = [], isLoading: isProductLoading } =
        useQuery({
            queryKey: [
                'config',
                'riskCoverageMapping',
                'riskCoverages',
                'sidebar',
                isLobSetup ? 'lob' : 'product',
            ],
            queryFn: () =>
                isLobSetup ? getCoverageMasterForLob() : getCoveragesMaster(),
            enabled: isOpen && !isLobSetup,
            select: (data) => data?.response || [],
            ...CACHE_TIMES.STANDARD,
        })

    // ============ MUTATIONS ============
    const { mutateAsync: saveCoverages, isPending: isSaving } =
        useSaveProductCoverageMap()
    const {
        mutateAsync: saveCoverageMasterSelectedFn,
        isPending: isSavingSelected,
    } = useSaveCoverageMasterSelected()
    const { mutateAsync: saveCoverageMasterFn, isPending: isSavingNew } =
        useSaveCoverageMaster()
    const { mutateAsync: deleteProductCoverage, isPending: isDeletingProduct } =
        useDeleteProductCoverageMap()
    const { mutateAsync: deleteCoverageMaster, isPending: isDeletingMaster } =
        useDeleteCoverageMaster()
    const isDeleting = isDeletingProduct || isDeletingMaster

    const coverageForm = useForm<CoverageFormValues>({
        defaultValues: {
            coveragecode: '',
            coveragename: '',
            coveragegroup: '',
            coveragedescription: '',
            coveragetype: '',
            coverageamount: '',
        },
    })

    const { data: coverageGroupOptions = [] } = useCoverageGroupMaster(
        isLobSetup && isOpen
    )

    // Cross-reference master with product coverages to build list with isSelected flag
    const existingCoverageList = useMemo<CoverageItemWithSelection[]>(() => {
        const mappedCodes = new Set([
            ...coverageItems.map((item) => item?.coveragecode),
            ...productCoverages.map((item) => item?.coveragecode),
        ])

        const seen = new Set<string>()
        const result: CoverageItemWithSelection[] = masterCoverages?.map(
            (item: IRiskCoverage) => {
                seen.add(item?.coveragecode)
                return {
                    ...item,
                    isSelected: mappedCodes.has(item?.coveragecode),
                }
            }
        )

        // Add product coverages that aren't already in master
        for (const item of productCoverages) {
            if (!seen.has(item?.coveragecode)) {
                seen.add(item?.coveragecode)
                result.push({
                    ...item,
                    isSelected: true,
                })
            }
        }

        return result
    }, [masterCoverages, coverageItems, productCoverages])

    // Stable string key for pre-selected coverage codes to avoid infinite re-renders
    const preSelectedKey = useMemo(
        () =>
            existingCoverageList
                .filter((item) => item?.isSelected)
                .map((item) => item?.coveragecode)
                .sort()
                .join(','),
        [existingCoverageList]
    )

    // Pre-select items that are already mapped when data loads
    useEffect(() => {
        if (isOpen && existingCoverageList.length > 0) {
            const preSelected: IRiskCoverage[] = existingCoverageList
                .filter((item) => item?.isSelected)
                .map(({ isSelected: _isSelected, ...rest }) => rest)
            setSelectedCoverages(preSelected)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, preSelectedKey])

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

    const columns = useMemo<IDraggableColumn<IRiskCoverage>[]>(
        () => [
            {
                key: 'coveragecode',
                header: t(
                    'config.products.riskCoverage.coveragecode',
                    'Coverage Code'
                ),
                render: (item) => item?.coveragecode,
            },
            {
                key: 'coveragename',
                header: t(
                    'config.products.riskCoverage.coveragename',
                    'Coverage Name'
                ),
                render: (item) => item?.coveragename,
            },
            {
                key: 'coveragegroup',
                header: t(
                    'config.products.riskCoverage.coveragegroup',
                    'Coverage Group'
                ),
                render: (item) => (
                    <span
                        className={clsx(
                            'inline-flex px-2 py-0.5 rounded-full text-xs font-medium',
                            item?.coveragegroup === 'Basic'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
                        )}
                    >
                        {item?.coveragegroup}
                    </span>
                ),
            },
            {
                key: 'actions',
                header: t('config.products.riskCoverage.actions', 'Actions'),
                render: (item) => (
                    <div className="flex gap-1">
                        {isLobSetup ? (
                            <Button
                                size="xs"
                                variant="ghost"
                                icon={<Edit2 className="w-3 h-3" />}
                                onClick={() => {
                                    setEditItem(item)
                                    coverageForm.reset({
                                        coveragecode: item?.coveragecode || '',
                                        coveragename: item?.coveragename || '',
                                        coveragegroup:
                                            item?.coveragegroup || '',
                                        coveragedescription:
                                            (item?.coveragedescription as string) ||
                                            '',
                                        coveragetype:
                                            (item?.coveragetype as string) ||
                                            '',
                                        coverageamount:
                                            (item?.coverageamount as string) ||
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
                                        ? (item?.coveragemasteruid as string)
                                        : item?.productcoveragemapuid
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
                                            from: 'COVERAGE',
                                            coveragecode: item?.coveragecode,
                                            coverageriskcategory: 'COV_ATTR',
                                        },
                                    })
                                }
                            />
                        ) : null}
                    </div>
                ),
            },
        ],
        [t, isLobSetup]
    )

    const existingColumns = useMemo<
        IDraggableColumn<CoverageItemWithSelection>[]
    >(
        () => [
            {
                key: 'select',
                header: (
                    <Checkbox
                        size="sm"
                        checked={
                            selectedCoverages?.length ===
                                existingCoverageList?.length &&
                            existingCoverageList?.length > 0
                        }
                        indeterminate={
                            selectedCoverages?.length > 0 &&
                            selectedCoverages?.length <
                                existingCoverageList?.length
                        }
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setSelectedCoverages(existingCoverageList)
                            } else {
                                setSelectedCoverages([])
                            }
                        }}
                    />
                ),
                render: (item) => (
                    <Checkbox
                        size="sm"
                        checked={selectedCoverages?.some(
                            (c) => c?.coveragecode === item?.coveragecode
                        )}
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setSelectedCoverages([
                                    ...selectedCoverages,
                                    item,
                                ])
                            } else {
                                setSelectedCoverages(
                                    selectedCoverages?.filter(
                                        (c) =>
                                            c?.coveragecode !==
                                            item?.coveragecode
                                    )
                                )
                            }
                        }}
                    />
                ),
            },
            {
                key: 'coveragecode',
                header: t(
                    'config.products.riskCoverage.coverageCode',
                    'Coverage Code'
                ),
                render: (item) => item?.coveragecode,
            },
            {
                key: 'coveragename',
                header: t(
                    'config.products.riskCoverage.coverageName',
                    'Coverage Name'
                ),
                render: (item) => item?.coveragename,
            },
            {
                key: 'coveragegroup',
                header: t(
                    'config.products.riskCoverage.coverageGroup',
                    'Coverage Group'
                ),
                render: (item) => item?.coveragegroup ?? '-',
            },
        ],
        [t, selectedCoverages, existingCoverageList]
    )

    const handleOpenSidebar = () => {
        setEditItem(null)
        setSelectedCoverages([])
        coverageForm.reset()
        setSidebarTab('existing')
        setIsOpen(true)
    }

    return (
        <>
            <DraggableTable<IRiskCoverage>
                columns={columns}
                data={coverageItems}
                keyExtractor={(item) =>
                    isLobSetup
                        ? (item?.coveragemasteruid as string) ||
                          item?.coveragecode
                        : item?.productcoveragemapuid
                }
                emptyMessage={t(
                    'config.products.riskCoverage.emptyMessage',
                    'No risk coverages configured'
                )}
                mobileConfig={{
                    titleKey: 'coverageCode' as const,
                    subtitleKey: 'coverageName' as const,
                }}
                config={{
                    enableSearch: true,
                    enableDownload: true,
                    enablePagination: true,
                }}
                searchTerm={searchQuery}
                onSearchChange={setSearchQuery}
                searchKeys={['coveragecode', 'coveragename', 'coveragegroup']}
                onDownload={onExport}
                toolbarExtra={
                    <TooltipIconButton
                        tooltip={t(
                            'config.products.riskCoverage.addCoverage',
                            'Add Coverage'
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
                              'config.products.riskCoverage.editCoverage',
                              'Edit Coverage'
                          )
                        : t(
                              'config.products.riskCoverage.addCoverage',
                              'Add Coverage'
                          )
                }
                size="wide"
                position="right"
                footer={
                    <div className="flex justify-between items-center w-full px-2 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                            {selectedCoverages.length > 0
                                ? t(
                                      'config.products.riskCoverage.selectedCount',
                                      '{{count}} selected',
                                      { count: selectedCoverages.length }
                                  )
                                : null}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsOpen(false)}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            <Button
                                variant="primary"
                                size="sm"
                                loading={
                                    isSaving || isSavingSelected || isSavingNew
                                }
                                onClick={async () => {
                                    if (sidebarTab === 'existing') {
                                        if (isLobSetup) {
                                            await saveCoverageMasterSelectedFn({
                                                selectedItems:
                                                    selectedCoverages,
                                                existingCoverageItems:
                                                    coverageItems,
                                            })
                                        } else {
                                            await saveCoverages({
                                                selectedItems:
                                                    selectedCoverages,
                                                existingProductCoverages:
                                                    productCoverages,
                                            })
                                        }
                                        setSelectedCoverages([])
                                        setIsOpen(false)
                                    } else {
                                        const values = coverageForm.getValues()
                                        if (
                                            !values.coveragecode?.trim() ||
                                            !values.coveragename?.trim()
                                        ) {
                                            if (!values.coveragecode?.trim()) {
                                                coverageForm.setError(
                                                    'coveragecode',
                                                    {
                                                        message: t(
                                                            'config.products.riskCoverage.coverageCodeRequired',
                                                            'Coverage code is required'
                                                        ),
                                                    }
                                                )
                                            }
                                            if (!values.coveragename?.trim()) {
                                                coverageForm.setError(
                                                    'coveragename',
                                                    {
                                                        message: t(
                                                            'config.products.riskCoverage.coverageNameRequired',
                                                            'Coverage name is required'
                                                        ),
                                                    }
                                                )
                                            }
                                            return
                                        }
                                        await saveCoverageMasterFn({
                                            ...values,
                                            ...(editItem?.coveragemasteruid && {
                                                coveragemasteruid:
                                                    editItem.coveragemasteruid as string,
                                            }),
                                        })
                                        coverageForm.reset()
                                        setEditItem(null)
                                        setIsOpen(false)
                                    }
                                }}
                                disabled={
                                    isSaving || isSavingSelected || isSavingNew
                                }
                            >
                                {sidebarTab === 'existing'
                                    ? t(
                                          'config.products.riskCoverage.addSelected',
                                          'Add Selected'
                                      )
                                    : editItem
                                      ? t('common.update', 'Update')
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
                    {!editItem ? (
                        <Tabs
                            tabs={sidebarTabs}
                            activeTab={sidebarTab}
                            onChange={(tab) =>
                                setSidebarTab(tab as 'existing' | 'new')
                            }
                            size="sm"
                            variant="underline"
                        />
                    ) : null}
                    <div className={editItem ? '' : 'mt-4'}>
                        {sidebarTab === 'existing' ? (
                            isMasterLoading || isProductLoading ? (
                                <div className="flex justify-center py-8">
                                    <Loader size="md" />
                                </div>
                            ) : (
                                <DraggableTable<CoverageItemWithSelection>
                                    columns={existingColumns}
                                    data={existingCoverageList}
                                    keyExtractor={(item) => item?.coveragecode}
                                    config={{
                                        enableSearch: true,
                                        enablePagination: true,
                                    }}
                                    searchKeys={[
                                        'coveragecode',
                                        'coveragename',
                                    ]}
                                    emptyMessage={t(
                                        'config.products.riskCoverage.noCoveragesAvailable',
                                        'No coverages available'
                                    )}
                                />
                            )
                        ) : (
                            <FormProvider {...coverageForm}>
                                <div className="space-y-4">
                                    <RHFTextInput<CoverageFormValues>
                                        name="coveragecode"
                                        label={t(
                                            'config.products.riskCoverage.coverageCode',
                                            'Coverage Code'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterCoverageCode',
                                            'Enter coverage code'
                                        )}
                                        size="sm"
                                        required
                                        disabled={!!editItem}
                                    />
                                    <RHFTextInput<CoverageFormValues>
                                        name="coveragename"
                                        label={t(
                                            'config.products.riskCoverage.coverageName',
                                            'Coverage Name'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterCoverageName',
                                            'Enter coverage name'
                                        )}
                                        size="sm"
                                        required
                                    />
                                    <RHFDropdown<CoverageFormValues>
                                        name="coveragegroup"
                                        label={t(
                                            'config.products.riskCoverage.coverageGroup',
                                            'Coverage Group'
                                        )}
                                        options={coverageGroupOptions}
                                        placeholder={t(
                                            'config.products.riskCoverage.selectCoverageGroup',
                                            'Select coverage group'
                                        )}
                                    />
                                    <RHFTextarea<CoverageFormValues>
                                        name="coveragedescription"
                                        label={t(
                                            'config.products.riskCoverage.coverageDescription',
                                            'Coverage Description'
                                        )}
                                        placeholder={t(
                                            'config.products.riskCoverage.enterCoverageDescription',
                                            'Enter coverage description'
                                        )}
                                        rows={3}
                                    />
                                    <RHFDropdown<CoverageFormValues>
                                        name="coveragetype"
                                        label={t(
                                            'config.products.riskCoverage.coverageType',
                                            'Coverage Type'
                                        )}
                                        options={[
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.baseMandatory',
                                                    'Base Mandatory'
                                                ),
                                                value: 'BASE_MANDATORY',
                                            },
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.baseOptional',
                                                    'Base Optional'
                                                ),
                                                value: 'BASE_OPTIONAL',
                                            },
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.addonOptional',
                                                    'Addon Optional'
                                                ),
                                                value: 'ADDON_OPTIONAL',
                                            },
                                        ]}
                                        placeholder={t(
                                            'config.products.riskCoverage.selectCoverageType',
                                            'Select coverage type'
                                        )}
                                    />
                                    <RHFDropdown<CoverageFormValues>
                                        name="coverageamount"
                                        label={t(
                                            'config.products.riskCoverage.coverageAmount',
                                            'Coverage Amount'
                                        )}
                                        options={[
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.input',
                                                    'Input'
                                                ),
                                                value: 'INPUT',
                                            },
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.output',
                                                    'Output'
                                                ),
                                                value: 'OUTPUT',
                                            },
                                            {
                                                label: t(
                                                    'config.products.riskCoverage.noSepAmount',
                                                    'No Sep Amount'
                                                ),
                                                value: 'NO_SEP_AMOUNT',
                                            },
                                        ]}
                                        placeholder={t(
                                            'config.products.riskCoverage.selectCoverageAmount',
                                            'Select coverage amount'
                                        )}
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
                            await deleteCoverageMaster(deleteUid)
                        } else {
                            await deleteProductCoverage(deleteUid)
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
