import clsx from 'clsx'
import { Trash2, Edit2, Plus, Settings } from 'lucide-react'
import { Radio } from '@/components/ui/form-inputs/Radio'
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
import { RHFTextInput, RHFDropdown } from '@/components/ui/form-inputs/rhf'
import { Loader } from '@/components/ui/Loader'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { useTranslation } from '@/context/LanguageContext'
import {
    useSaveProductCoverageRiskMap,
    useSaveCoverageRiskItemMap,
    useUpdateCoverageRiskItemMap,
    useDeleteProductCoverageRiskMap,
    useDeleteCoverageRiskItemMap,
} from '@/modules/config/hooks/ProductGenericSetup/useRiskCoverageMapping'
import {
    getProductRiskItemMap,
    getRiskItemMaster,
} from '@/modules/config/services/ProductGenericSetup/riskCoverageMappingService'
import type {
    IRiskCoverage,
    IRiskCoverageMapping,
    IRiskItem,
    CommonCRUDApiResponse,
    RiskCoverageMappingFormValues,
    RiskCoverageMappingEditFormValues,
    RiskCoverageMappingSubTabProps,
} from '@/modules/config/types/ProductGenericSetup/types'

const EDIT_DEFAULT_VALUES: RiskCoverageMappingEditFormValues = {
    riskitemcode: '',
    riskitemname: '',
    coveragecode: '',
    coveragename: '',
}

export const RiskCoverageMappingSubTab: React.FC<
    RiskCoverageMappingSubTabProps
> = ({ riskItems, coverageItems, riskCoverageItems, onExport }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [searchQuery, setSearchQuery] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [editItem, setEditItem] = useState<IRiskCoverageMapping | null>(null)
    const [mappingStep, setMappingStep] = useState<
        'select_risk' | 'select_coverage'
    >('select_risk')
    const [mappingSelectedRisks, setMappingSelectedRisks] = useState<string[]>(
        []
    )
    const [mappingSelectedCoverages, setMappingSelectedCoverages] = useState<
        string[]
    >([])
    const [deleteUid, setDeleteUid] = useState<string | null>(null)
    const isLobSetup = sessionStorage.getItem('configSetupType') === 'LOBSETUP'

    // ============ API CALLS (fetch when sidebar opens) ============
    const { data: sidebarRiskItems = [], isLoading: isRiskLoading } = useQuery<
        CommonCRUDApiResponse<IRiskCoverageMapping | IRiskItem>,
        Error,
        IRiskCoverageMapping[]
    >({
        queryKey: [
            'config',
            'riskCoverageMapping',
            'productRiskItemMap',
            'mappingSidebar',
            isLobSetup ? 'lob' : 'product',
        ],
        queryFn: () =>
            isLobSetup
                ? (getRiskItemMaster() as Promise<
                      CommonCRUDApiResponse<IRiskCoverageMapping | IRiskItem>
                  >)
                : (getProductRiskItemMap() as Promise<
                      CommonCRUDApiResponse<IRiskCoverageMapping | IRiskItem>
                  >),
        enabled: isOpen,
        select: (data) => (data?.response || []) as IRiskCoverageMapping[],
        ...CACHE_TIMES.STANDARD,
    })

    // ============ MUTATIONS ============
    const {
        mutateAsync: saveProductCoverageRiskMap,
        isPending: isSavingProduct,
    } = useSaveProductCoverageRiskMap()
    const { mutateAsync: saveCoverageRiskItemMap, isPending: isSavingLob } =
        useSaveCoverageRiskItemMap()
    const { mutateAsync: updateCoverageRiskItemMap, isPending: isUpdating } =
        useUpdateCoverageRiskItemMap()
    const {
        mutateAsync: deleteProductCoverageRiskMap,
        isPending: isDeletingProduct,
    } = useDeleteProductCoverageRiskMap()
    const { mutateAsync: deleteCoverageRiskItemMap, isPending: isDeletingLob } =
        useDeleteCoverageRiskItemMap()

    const isSaving = isSavingProduct || isSavingLob
    const isDeleting = isDeletingProduct || isDeletingLob

    const mappingForm = useForm<RiskCoverageMappingFormValues>({
        defaultValues: { riskSearch: '', coverageSearch: '' },
    })
    const mappingRiskSearch = mappingForm.watch('riskSearch')
    const mappingCoverageSearch = mappingForm.watch('coverageSearch')

    const editForm = useForm<RiskCoverageMappingEditFormValues>({
        defaultValues: EDIT_DEFAULT_VALUES,
    })

    // Reset edit form when edit panel opens with item data
    useEffect(() => {
        if (isEditOpen && editItem) {
            editForm.reset({
                riskitemcode: editItem.riskitemcode || '',
                riskitemname: editItem.riskitemname || '',
                coveragecode: editItem.coveragecode || '',
                coveragename: editItem.coveragename || '',
            })
        }
    }, [isEditOpen, editItem, editForm])

    // Auto-fill riskitemname when riskitemcode changes
    const watchedRiskCode = editForm.watch('riskitemcode')
    useEffect(() => {
        if (!isEditOpen || !watchedRiskCode) return
        const found = riskItems.find((r) => r?.riskitemcode === watchedRiskCode)
        if (found) {
            editForm.setValue('riskitemname', found.riskitemname || '')
        }
    }, [watchedRiskCode, isEditOpen, riskItems, editForm])

    // Auto-fill coveragename when coveragecode changes
    const watchedCoverageCode = editForm.watch('coveragecode')
    useEffect(() => {
        if (!isEditOpen || !watchedCoverageCode) return
        const found = coverageItems.find(
            (c) => c?.coveragecode === watchedCoverageCode
        )
        if (found) {
            editForm.setValue('coveragename', found.coveragename || '')
        }
    }, [watchedCoverageCode, isEditOpen, coverageItems, editForm])

    const resetState = () => {
        setIsOpen(false)
        setMappingStep('select_risk')
        setMappingSelectedRisks([])
        setMappingSelectedCoverages([])
        mappingForm.reset()
    }

    const resetEditState = () => {
        setIsEditOpen(false)
        setEditItem(null)
        editForm.reset(EDIT_DEFAULT_VALUES)
    }

    /* ------------------------------ Dropdown options ------------------------------ */
    const riskOptions = useMemo(
        () =>
            riskItems?.map((item) => ({
                label: `${item?.riskitemcode} - ${item?.riskitemname}`,
                value: item?.riskitemcode,
            })) ?? [],
        [riskItems]
    )

    const coverageOptions = useMemo(
        () =>
            coverageItems?.map((item) => ({
                label: `${item?.coveragecode} - ${item?.coveragename}`,
                value: item?.coveragecode,
            })) ?? [],
        [coverageItems]
    )

    /* ------------------------------ Filtered Risk Items for sidebar ------------------------------ */
    const filteredProductRisks = useMemo(() => {
        const items =
            isOpen && sidebarRiskItems.length > 0 ? sidebarRiskItems : riskItems
        return items?.filter((item) => item?.lob) ?? []
    }, [riskItems, sidebarRiskItems, isOpen])

    /* ------------------------------ Main Table Columns ------------------------------ */
    const columns = useMemo<IDraggableColumn<IRiskCoverageMapping>[]>(
        () => [
            {
                key: 'coveragecode',
                header: t(
                    'config.products.riskMapping.coverageCode',
                    'Coverage Code'
                ),
                render: (item) => item?.coveragecode,
            },
            {
                key: 'coveragename',
                header: t(
                    'config.products.riskMapping.coverageName',
                    'Coverage Name'
                ),
                render: (item) => item?.coveragename,
            },
            {
                key: 'riskitemcode',
                header: t(
                    'config.products.riskMapping.riskItemCode',
                    'Risk Item Code'
                ),
                render: (item) => item?.riskitemcode,
            },
            {
                key: 'riskitemname',
                header: t('config.products.riskMapping.riskName', 'Risk Name'),
                render: (item) => item?.riskitemname,
            },
            {
                key: 'actions',
                header: t('config.products.riskMapping.actions', 'Actions'),
                render: (item) => (
                    <div className="flex gap-1">
                        {isLobSetup ? (
                            <Button
                                size="xs"
                                variant="ghost"
                                icon={<Edit2 className="w-3 h-3" />}
                                onClick={() => {
                                    setEditItem(item)
                                    setIsEditOpen(true)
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
                                        ? (item?.coverageriskitemmapuid as string)
                                        : item?.productcoverageriskmapuid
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
                                            from: 'RISKANDCOVERAGE',
                                            riskitemcode: item?.riskitemcode,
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

    /* ------------------------------ Sidebar Columns ------------------------------ */
    const riskSelectColumns = useMemo<IDraggableColumn<IRiskCoverageMapping>[]>(
        () => [
            {
                key: 'select',
                header: isLobSetup ? (
                    t('common.select', 'Select')
                ) : (
                    <Checkbox
                        size="sm"
                        checked={
                            filteredProductRisks?.length > 0 &&
                            mappingSelectedRisks?.length ===
                                filteredProductRisks?.length
                        }
                        indeterminate={
                            mappingSelectedRisks?.length > 0 &&
                            mappingSelectedRisks?.length <
                                filteredProductRisks?.length
                        }
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setMappingSelectedRisks(
                                    filteredProductRisks?.map(
                                        (r) => r?.riskitemcode
                                    )
                                )
                            } else {
                                setMappingSelectedRisks([])
                            }
                        }}
                    />
                ),
                render: (item) =>
                    isLobSetup ? (
                        <Radio
                            label=""
                            name="riskItemSelect"
                            checked={
                                mappingSelectedRisks?.[0] === item?.riskitemcode
                            }
                            onChange={() =>
                                setMappingSelectedRisks([item?.riskitemcode])
                            }
                        />
                    ) : (
                        <Checkbox
                            size="sm"
                            checked={mappingSelectedRisks?.includes(
                                item?.riskitemcode
                            )}
                            onChange={(e) => {
                                if ((e.target as HTMLInputElement).checked) {
                                    setMappingSelectedRisks([
                                        ...mappingSelectedRisks,
                                        item?.riskitemcode,
                                    ])
                                } else {
                                    setMappingSelectedRisks(
                                        mappingSelectedRisks?.filter(
                                            (r) => r !== item?.riskitemcode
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
        ],
        [t, isLobSetup, mappingSelectedRisks, filteredProductRisks]
    )

    const coverageSelectColumns = useMemo<IDraggableColumn<IRiskCoverage>[]>(
        () => [
            {
                key: 'select',
                header: (
                    <Checkbox
                        size="sm"
                        checked={
                            coverageItems?.length > 0 &&
                            mappingSelectedCoverages?.length ===
                                coverageItems?.length
                        }
                        indeterminate={
                            mappingSelectedCoverages?.length > 0 &&
                            mappingSelectedCoverages?.length <
                                coverageItems?.length
                        }
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setMappingSelectedCoverages(
                                    coverageItems?.map((c) => c?.coveragecode)
                                )
                            } else {
                                setMappingSelectedCoverages([])
                            }
                        }}
                    />
                ),
                render: (item) => (
                    <Checkbox
                        size="sm"
                        checked={mappingSelectedCoverages?.includes(
                            item?.coveragecode
                        )}
                        onChange={(e) => {
                            if ((e.target as HTMLInputElement).checked) {
                                setMappingSelectedCoverages([
                                    ...mappingSelectedCoverages,
                                    item?.coveragecode,
                                ])
                            } else {
                                setMappingSelectedCoverages(
                                    mappingSelectedCoverages?.filter(
                                        (c) => c !== item?.coveragecode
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
        ],
        [t, mappingSelectedCoverages, coverageItems]
    )

    /* ------------------------------ Filtered Data ------------------------------ */
    const filteredRisks = useMemo(() => {
        if (!mappingRiskSearch.trim()) return filteredProductRisks
        const riskSearch = mappingRiskSearch.toLowerCase()
        return filteredProductRisks?.filter(
            (risk) =>
                risk?.riskitemcode?.toLowerCase()?.includes(riskSearch) ||
                risk?.riskitemname?.toLowerCase()?.includes(riskSearch)
        )
    }, [filteredProductRisks, mappingRiskSearch])

    /* ------------------------------ Coverage Pre-selection ------------------------------ */
    const validNGCM = useMemo(
        () =>
            riskCoverageItems?.filter(
                (item) => item?.coveragecode && item?.riskitemcode && item?.lob
            ) ?? [],
        [riskCoverageItems]
    )

    const finalCoverageData = useMemo(() => {
        const selectedRiskCodes = new Set(mappingSelectedRisks)
        return coverageItems?.map((item) => ({
            ...item,
            isPreSelected: validNGCM.some(
                (ngcm) =>
                    ngcm?.coveragecode === item?.coveragecode &&
                    selectedRiskCodes.has(ngcm?.riskitemcode)
            ),
        }))
    }, [coverageItems, validNGCM, mappingSelectedRisks])

    const filteredCoverages = useMemo(() => {
        if (!mappingCoverageSearch.trim()) return finalCoverageData
        const coverageSearch = mappingCoverageSearch.toLowerCase()
        return finalCoverageData?.filter(
            (coverage) =>
                coverage?.coveragecode
                    ?.toLowerCase()
                    ?.includes(coverageSearch) ||
                coverage?.coveragename?.toLowerCase()?.includes(coverageSearch)
        )
    }, [finalCoverageData, mappingCoverageSearch])

    const handleNextStep = () => {
        const preSelectedCodes = finalCoverageData
            ?.filter((item) => item?.isPreSelected)
            ?.map((item) => item?.coveragecode)
        setMappingSelectedCoverages(preSelectedCodes ?? [])
        setMappingStep('select_coverage')
    }

    const handleSaveMapping = async () => {
        const selectedCovs = coverageItems.filter((c) =>
            mappingSelectedCoverages.includes(c?.coveragecode)
        )
        const selectedRisks = riskItems.filter((r) =>
            mappingSelectedRisks.includes(r?.riskitemcode)
        )

        if (isLobSetup) {
            await saveCoverageRiskItemMap({
                selectedCoverages: selectedCovs,
                selectedRiskItems: selectedRisks,
                existingMappings: riskCoverageItems,
            })
        } else {
            await saveProductCoverageRiskMap({
                selectedCoverages: selectedCovs,
                selectedRiskItems: selectedRisks,
            })
        }
        resetState()
    }

    const handleUpdate = async () => {
        if (!editItem?.coverageriskitemmapuid) return

        const values = editForm.getValues()
        // Auto-fill names from dropdowns
        const selectedRisk = riskItems.find(
            (r) => r?.riskitemcode === values.riskitemcode
        )
        const selectedCoverage = coverageItems.find(
            (c) => c?.coveragecode === values.coveragecode
        )

        await updateCoverageRiskItemMap({
            coverageriskitemmapuid: editItem.coverageriskitemmapuid,
            riskitemcode: values.riskitemcode,
            riskitemname:
                selectedRisk?.riskitemname || values.riskitemname || '',
            coveragecode: values.coveragecode,
            coveragename:
                selectedCoverage?.coveragename || values.coveragename || '',
        })
        resetEditState()
    }

    const handleDelete = async () => {
        if (deleteUid) {
            if (isLobSetup) {
                await deleteCoverageRiskItemMap(deleteUid)
            } else {
                await deleteProductCoverageRiskMap(deleteUid)
            }
            setDeleteUid(null)
        }
    }

    return (
        <>
            <DraggableTable<IRiskCoverageMapping>
                columns={columns}
                data={riskCoverageItems}
                keyExtractor={(item) =>
                    isLobSetup
                        ? (item?.coverageriskitemmapuid as string) ||
                          `${item?.coveragecode}-${item?.riskitemcode}`
                        : item?.productcoverageriskmapuid
                }
                emptyMessage={t(
                    'config.products.riskMapping.emptyMessage',
                    'No risk coverage mappings configured'
                )}
                mobileConfig={{
                    titleKey: 'coverageCode' as const,
                    subtitleKey: 'riskName' as const,
                }}
                config={{
                    enableSearch: true,
                    enableDownload: true,
                    enablePagination: true,
                }}
                searchTerm={searchQuery}
                onSearchChange={setSearchQuery}
                searchKeys={[
                    'coveragecode',
                    'coveragename',
                    'riskitemcode',
                    'riskitemname',
                ]}
                onDownload={onExport}
                toolbarExtra={
                    <TooltipIconButton
                        tooltip={t(
                            'config.products.riskCoverage.addMapping',
                            'Add Mapping'
                        )}
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => setIsOpen(true)}
                    />
                }
            />

            {/* ============ ADD MAPPING PANEL ============ */}
            <SlidePanel
                isOpen={isOpen}
                onClose={resetState}
                title={t(
                    'config.products.riskCoverage.addMapping',
                    'Add Risk Coverage Mapping'
                )}
                size="wide"
                position="right"
                footer={
                    <div className="flex justify-between items-center w-full px-2 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                            {mappingStep === 'select_risk' &&
                            mappingSelectedRisks.length > 0
                                ? t(
                                      'config.products.riskCoverage.selectedCount',
                                      '{{count}} selected',
                                      { count: mappingSelectedRisks.length }
                                  )
                                : null}
                            {mappingStep === 'select_coverage' &&
                            mappingSelectedCoverages.length > 0
                                ? t(
                                      'config.products.riskCoverage.selectedCount',
                                      '{{count}} selected',
                                      { count: mappingSelectedCoverages.length }
                                  )
                                : null}
                        </span>
                        <div className="flex gap-2">
                            {mappingStep === 'select_coverage' ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setMappingStep('select_risk')
                                    }
                                >
                                    {t('common.back', 'Back')}
                                </Button>
                            ) : null}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetState}
                            >
                                {t('common.cancel', 'Cancel')}
                            </Button>
                            {mappingStep === 'select_risk' ? (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={handleNextStep}
                                    disabled={mappingSelectedRisks.length === 0}
                                >
                                    {t('common.next', 'Next')}
                                </Button>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    disabled={
                                        mappingSelectedCoverages.length === 0 ||
                                        isSaving
                                    }
                                    loading={isSaving}
                                    onClick={handleSaveMapping}
                                >
                                    {t(
                                        'config.products.riskCoverage.createMapping',
                                        'Create Mapping'
                                    )}
                                </Button>
                            )}
                        </div>
                    </div>
                }
            >
                <FormProvider {...mappingForm}>
                    <div className="p-4 space-y-4">
                        <StepIndicator
                            steps={[
                                {
                                    id: 'select_risk',
                                    label: t(
                                        'config.products.riskCoverage.selectRisk',
                                        'Select Risk'
                                    ),
                                    isComplete:
                                        mappingStep === 'select_coverage',
                                },
                                {
                                    id: 'select_coverage',
                                    label: t(
                                        'config.products.riskCoverage.selectCoverages',
                                        'Select Coverages'
                                    ),
                                    isComplete: false,
                                },
                            ]}
                            currentStep={mappingStep}
                            onStepClick={(stepId) => {
                                if (stepId === 'select_risk') {
                                    setMappingStep('select_risk')
                                } else if (
                                    stepId === 'select_coverage' &&
                                    mappingSelectedRisks?.length > 0
                                ) {
                                    setMappingStep('select_coverage')
                                }
                            }}
                            variant="bar"
                            compact
                        />

                        {mappingStep === 'select_risk' ? (
                            <div className="space-y-3">
                                <RHFTextInput<RiskCoverageMappingFormValues>
                                    name="riskSearch"
                                    placeholder={t(
                                        'common.searchRisks',
                                        'Search risks...'
                                    )}
                                    size="sm"
                                />
                                {isRiskLoading ? (
                                    <div className="flex justify-center py-8">
                                        <Loader size="md" />
                                    </div>
                                ) : (
                                    <DraggableTable<IRiskCoverageMapping>
                                        columns={riskSelectColumns}
                                        data={filteredRisks}
                                        keyExtractor={(item) =>
                                            item?.riskitemcode
                                        }
                                        config={{ enablePagination: true }}
                                        rowClassName={(item) =>
                                            mappingSelectedRisks?.includes(
                                                item?.riskitemcode
                                            )
                                                ? 'bg-primary-50 dark:bg-primary-900/20'
                                                : ''
                                        }
                                        emptyMessage={t(
                                            'config.products.riskItem.noRisksAvailable',
                                            'No risks found'
                                        )}
                                    />
                                )}
                            </div>
                        ) : null}

                        {mappingStep === 'select_coverage' ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-lg">
                                    <span className="font-medium">
                                        {t(
                                            'config.products.riskCoverage.selectedRisks',
                                            'Selected Risks'
                                        )}
                                        :
                                    </span>
                                    <span className="text-primary-600 dark:text-primary-400 font-semibold">
                                        {mappingSelectedRisks.join(', ')}
                                    </span>
                                </div>
                                <RHFTextInput<RiskCoverageMappingFormValues>
                                    name="coverageSearch"
                                    placeholder={t(
                                        'common.searchCoverages',
                                        'Search coverages...'
                                    )}
                                    size="sm"
                                />
                                <DraggableTable
                                    columns={coverageSelectColumns}
                                    data={filteredCoverages}
                                    keyExtractor={(item) => item?.coveragecode}
                                    config={{ enablePagination: true }}
                                    rowClassName={(item) =>
                                        mappingSelectedCoverages?.includes(
                                            item?.coveragecode
                                        )
                                            ? 'bg-primary-50 dark:bg-primary-900/20'
                                            : ''
                                    }
                                    emptyMessage={t(
                                        'config.products.riskCoverage.noCoveragesAvailable',
                                        'No coverages found'
                                    )}
                                />
                            </div>
                        ) : null}
                    </div>
                </FormProvider>
            </SlidePanel>

            {/* ============ EDIT MAPPING PANEL (LOB only) ============ */}
            <SlidePanel
                isOpen={isEditOpen}
                onClose={resetEditState}
                title={t(
                    'config.products.riskCoverage.editMapping',
                    'Edit Risk Coverage Mapping'
                )}
                size="wide"
                position="right"
                footer={
                    <div className="flex justify-end gap-2 w-full px-2 py-3 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md border-t border-slate-200 dark:border-slate-700">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={resetEditState}
                            disabled={isUpdating}
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            loading={isUpdating}
                            disabled={isUpdating}
                            onClick={handleUpdate}
                        >
                            {t('common.update', 'Update')}
                        </Button>
                    </div>
                }
            >
                <FormProvider {...editForm}>
                    <div className="p-4 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <RHFDropdown<RiskCoverageMappingEditFormValues>
                                name="riskitemcode"
                                label={t(
                                    'config.products.riskCoverage.riskItemCode',
                                    'Risk Item Code'
                                )}
                                options={riskOptions}
                                placeholder={t(
                                    'config.products.riskCoverage.selectRiskItem',
                                    'Select risk item'
                                )}
                                required
                            />
                            <RHFTextInput<RiskCoverageMappingEditFormValues>
                                name="riskitemname"
                                label={t(
                                    'config.products.riskCoverage.riskItemName',
                                    'Risk Item Name'
                                )}
                                disabled
                            />
                            <RHFDropdown<RiskCoverageMappingEditFormValues>
                                name="coveragecode"
                                label={t(
                                    'config.products.riskCoverage.coverageCode',
                                    'Coverage Code'
                                )}
                                options={coverageOptions}
                                placeholder={t(
                                    'config.products.riskCoverage.selectCoverage',
                                    'Select coverage'
                                )}
                                required
                            />
                            <RHFTextInput<RiskCoverageMappingEditFormValues>
                                name="coveragename"
                                label={t(
                                    'config.products.riskCoverage.coverageName',
                                    'Coverage Name'
                                )}
                                disabled
                            />
                        </div>
                    </div>
                </FormProvider>
            </SlidePanel>

            <DeleteConfirmModal
                isOpen={!!deleteUid}
                onClose={() => setDeleteUid(null)}
                onConfirm={handleDelete}
                isDeleting={isDeleting}
                message={t(
                    'common.deleteConfirm',
                    'Are you sure you want to delete this data?'
                )}
            />
        </>
    )
}
