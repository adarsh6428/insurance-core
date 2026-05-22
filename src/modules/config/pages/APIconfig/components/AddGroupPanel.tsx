/**
 * AddGroupPanel - SlidePanel for creating a new API Group
 *
 * Two tab-steps:
 *  1. Basic Details (Group Name, Group Code, Group Masters, API Level)
 *  2. Add Rules
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { Save, ListChecks } from 'lucide-react'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { Button } from '@/components/ui/Button'
import {
    RHFTextInput,
    RHFDropdown,
    RHFSelect,
    RHFRadio,
} from '@/components/ui/form-inputs/rhf'
import { FormLayout } from '@/components/ui/form-inputs/FormLayout'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Badge } from '@/components/ui/Badge'
import {
    DraggableTable,
    type IDraggableColumn,
} from '@/components/ui/DraggableTable'
import { Checkbox } from '@/components/ui/form-inputs/Checkbox'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore, getUser } from '@/store/authStore'
import {
    useApiConfigMasters,
    MASTER_TYPES,
    useApiList,
} from '../../../hooks/APIconfig/useApiConfig'
import { useLobSubLobFieldMasters } from '../../../hooks/ProductSetup/useLobSubLobFieldMasters'
import {
    saveGroupDetails,
    updateGroupDetails,
} from '../../../services/APIconfig/ApiConfigService'
import { toast } from '@/utils/toast'
import type {
    ApiConfigMasterValidOption,
    ApiListItem,
    AddGroupFormData,
    AddGroupPanelProps,
} from '../../../types/apiConfig/apiConfig.types'

// ============================================================================
// Steps
// ============================================================================

const STEPS = [
    { id: 'basic', label: 'Basic Details' },
    { id: 'rules', label: 'Add Rules' },
] as const

const DEFAULT_VALUES: AddGroupFormData = {
    groupName: '',
    groupCode: 'STANDARD',
    groupMasters: '',
    apiLevel: '',
    stepCode: '',
    stepName: '',
    lob: 'All',
    sublob: 'All',
    transactionCode: 'All',
    productId: 'All',
}

// ============================================================================
// Component
// ============================================================================

export function AddGroupPanel({
    isOpen,
    onClose,
    onSave,
    editingGroup,
    mode = 'add',
}: AddGroupPanelProps) {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [currentStep, setCurrentStep] = useState<string>(STEPS[0].id)
    const [visitedSteps, setVisitedSteps] = useState<Set<string>>(
        new Set([STEPS[0].id])
    )
    const currentIndex = STEPS.findIndex((s) => s.id === currentStep)
    const isFirstStep = currentIndex === 0
    const isLastStep = currentIndex === STEPS.length - 1

    const form = useForm<AddGroupFormData>({
        defaultValues: DEFAULT_VALUES,
    })

    // Reset on open — if editingGroup provided, pre-fill and start on rules step
    useEffect(() => {
        if (isOpen) {
            if (editingGroup) {
                const hasCustomStep = !!editingGroup.stepcode

                // Derive apiLevel from which fields have values
                // productid → 'productid', transaction → 'transaction', sublob → 'sublob', lob → 'lob'
                let derivedApiLevel = ''
                if (editingGroup.productid) derivedApiLevel = 'productid'
                else if (editingGroup.transactioncode)
                    derivedApiLevel = 'transaction'
                else if (editingGroup.sublob) derivedApiLevel = 'sublob'
                else if (editingGroup.lob) derivedApiLevel = 'lob'

                form.reset({
                    ...DEFAULT_VALUES,
                    groupName: editingGroup.groupname || '',
                    groupCode: hasCustomStep ? 'CUSTOM' : 'STANDARD',
                    stepCode: editingGroup.stepcode || '',
                    stepName: editingGroup.stepname || '',
                    apiLevel: derivedApiLevel,
                    lob: editingGroup.lob || 'All',
                    sublob: editingGroup.sublob || 'All',
                    transactionCode: editingGroup.transactioncode || 'All',
                    productId: editingGroup.productid
                        ? String(editingGroup.productid)
                        : 'All',
                })
                // Sync cascade ref so the reset effect doesn't clear pre-filled values
                prevValuesRef.current = {
                    apiLevel: derivedApiLevel,
                    lob: editingGroup.lob || 'All',
                    sublob: editingGroup.sublob || 'All',
                    transaction: editingGroup.transactioncode || 'All',
                }

                // Pre-select APIs from stepapimaprequests
                if (editingGroup.stepapimaprequests?.length) {
                    const ids = new Set(
                        editingGroup.stepapimaprequests.map(
                            (api) => api.jsonuploadid
                        )
                    )
                    setSelectedApiIds(ids)
                }
                // edit → start on basic details, addApi → start on rules
                const startStep = mode === 'edit' ? 'basic' : 'rules'
                setCurrentStep(startStep)
                setVisitedSteps(new Set(['basic', 'rules']))
            } else {
                form.reset(DEFAULT_VALUES)
                setCurrentStep(STEPS[0].id)
                setVisitedSteps(new Set([STEPS[0].id]))
                setSelectedApiIds(new Set())
            }
        }
    }, [isOpen, form, editingGroup, mode])

    const selectedConfig = useAuthStore((s) => s.selectedConfig)

    // API Level options
    const { data: apiLevelData } = useApiConfigMasters(MASTER_TYPES.APILEVEL)
    const apiLevelOptions =
        apiLevelData?.[0]?.validoptions?.map(
            (option: ApiConfigMasterValidOption) => ({
                value: option.code,
                label: option.display,
            })
        ) || []

    // Transaction options
    const { data: transactionMasterData } = useApiConfigMasters(
        MASTER_TYPES.TRANSACTIONMASTER
    )
    const transactionOptions = (() => {
        const allOption = { value: 'All', label: 'All' }
        const apiOptions =
            transactionMasterData?.[0]?.validoptions?.map(
                (option: ApiConfigMasterValidOption) => ({
                    value: String(
                        option['transactioncode'] || option.code || ''
                    ),
                    label: String(
                        option['transactionname'] || option.display || ''
                    ),
                })
            ) || []
        return [allOption, ...apiOptions]
    })()

    // Product ID options (filtered by companycode)
    const { data: productMasterData } = useApiConfigMasters(
        MASTER_TYPES.PRODUCTMASTER
    )
    const productOptions = useMemo(() => {
        const allOption = { value: 'All', label: 'All' }
        const validOptions = productMasterData?.[0]?.validoptions || []
        const companycode = selectedConfig?.companycode
        const filtered = companycode
            ? validOptions.filter(
                  (option: ApiConfigMasterValidOption) =>
                      option['companycode'] === companycode
              )
            : validOptions
        const apiOptions = filtered.map(
            (option: ApiConfigMasterValidOption) => ({
                value: String(
                    option['productid'] ||
                        option.keywordvalue ||
                        option.code ||
                        ''
                ),
                label: String(
                    option['productname'] ||
                        option.keyworddisplay ||
                        option.display ||
                        ''
                ),
            })
        )
        return [allOption, ...apiOptions]
    }, [productMasterData, selectedConfig?.companycode])

    // Group Masters options
    const { data: groupMasterData } = useApiConfigMasters(
        MASTER_TYPES.GROUPMASTER
    )
    const groupMasterOptions = useMemo(() => {
        if (!groupMasterData || groupMasterData.length === 0) return []
        const validOptions = groupMasterData[0]?.validoptions || []
        return validOptions
            .map((option: ApiConfigMasterValidOption) => ({
                value: String(option['stepcode'] || option.code || ''),
                label: String(option['stepname'] || option.display || ''),
            }))
            .filter((o) => o.value && o.label)
    }, [groupMasterData])

    // Cascading fields based on API Level
    const apiLevel = form.watch('apiLevel')
    const selectedLob = form.watch('lob')
    const selectedSublob = form.watch('sublob')
    const selectedTransactionCode = form.watch('transactionCode')

    const API_LEVEL_HIERARCHY: string[] = [
        'lob',
        'sublob',
        'transaction',
        'productid',
    ]
    const levelIndex = API_LEVEL_HIERARCHY.indexOf(apiLevel)
    const showLob = levelIndex >= 0
    const showSublob = levelIndex >= 1
    const showTransaction = levelIndex >= 2
    const showProduct = levelIndex >= 3

    // Fetch LOB & SubLOB options
    const { lobOptions: rawLobOptions, sublobOptions: rawSublobOptions } =
        useLobSubLobFieldMasters({
            selectedConfig,
            selectedLob: selectedLob === 'All' ? null : selectedLob || null,
        })
    const lobOptions = useMemo(
        () => [{ value: 'All', label: 'All' }, ...rawLobOptions],
        [rawLobOptions]
    )
    const sublobOptions = useMemo(
        () => [{ value: 'All', label: 'All' }, ...rawSublobOptions],
        [rawSublobOptions]
    )

    // Clear child values when parent changes
    const prevValuesRef = useRef({
        apiLevel,
        lob: selectedLob,
        sublob: selectedSublob,
        transaction: selectedTransactionCode,
    })

    useEffect(() => {
        const prev = prevValuesRef.current
        const cascadeFields = [
            'lob',
            'sublob',
            'transactionCode',
            'productId',
        ] as const
        let clearFromIndex = -1
        if (prev.apiLevel !== apiLevel) clearFromIndex = 0
        else if (prev.lob !== selectedLob) clearFromIndex = 1
        else if (prev.sublob !== selectedSublob) clearFromIndex = 2
        else if (prev.transaction !== selectedTransactionCode)
            clearFromIndex = 3

        if (clearFromIndex >= 0) {
            for (let i = clearFromIndex; i < cascadeFields.length; i++) {
                form.setValue(cascadeFields[i], 'All')
            }
        }
        prevValuesRef.current = {
            apiLevel,
            lob: selectedLob,
            sublob: selectedSublob,
            transaction: selectedTransactionCode,
        }
    }, [apiLevel, selectedLob, selectedSublob, selectedTransactionCode, form])

    // ============ ADD RULES — API List ============
    const apiParams = {
        productid: null,
        lob: null,
        sublob: null,
        transactioncode: selectedConfig?.transactioncode || null,
        effectivedate: null,
        versionid: Number(selectedConfig?.versionid || 1),
        companycode: selectedConfig?.companycode || '',
        filterparam: { noofrecord: -1 },
    }
    const { data: apiListData = [] } = useApiList(apiParams, null)

    const [selectedApiIds, setSelectedApiIds] = useState<Set<string>>(new Set())
    const [ruleSearch, setRuleSearch] = useState('')

    // Reset selection when panel opens
    useEffect(() => {
        if (isOpen) {
            setSelectedApiIds(new Set())
            setRuleSearch('')
        }
    }, [isOpen])

    const filteredApiList = useMemo(() => {
        if (!ruleSearch) return apiListData
        const term = ruleSearch.toLowerCase()
        return apiListData.filter(
            (item) =>
                (item.apiname || '').toLowerCase().includes(term) ||
                (item.apicode || '').toLowerCase().includes(term)
        )
    }, [apiListData, ruleSearch])

    const allFilteredIds = filteredApiList.map((item) => item.id)
    const isAllSelected =
        allFilteredIds.length > 0 &&
        allFilteredIds.every((id) => selectedApiIds.has(id))

    const handleSelectAll = useCallback(() => {
        setSelectedApiIds((prev) => {
            const next = new Set(prev)
            if (isAllSelected) {
                for (const id of allFilteredIds) next.delete(id)
            } else {
                for (const id of allFilteredIds) next.add(id)
            }
            return next
        })
    }, [isAllSelected, allFilteredIds])

    const handleToggleApi = useCallback((id: string) => {
        setSelectedApiIds((prev) => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })
    }, [])

    const ruleColumns: IDraggableColumn<ApiListItem>[] = useMemo(
        () => [
            {
                key: 'select',
                header: (
                    <Checkbox
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                        size="sm"
                    />
                ) as unknown as string,
                width: '40px',
                render: (item) => (
                    <Checkbox
                        checked={selectedApiIds.has(item.id)}
                        onChange={() => handleToggleApi(item.id)}
                        size="sm"
                    />
                ),
            },
            {
                key: 'apipurpose',
                header: t('config.apiConfig.apiType', 'API Type'),
                width: '100px',
                render: (item) => (
                    <Badge variant="outline" size="xs">
                        {item.apipurpose || 'null'}
                    </Badge>
                ),
            },
            {
                key: 'apiname',
                header: t('config.apiConfig.apiName', 'API Name'),
                render: (item) => (
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                        {item.apiname || '—'}
                    </span>
                ),
            },
            {
                key: 'apicode',
                header: t('config.apiConfig.apiCode', 'API Code'),
                width: '120px',
                render: (item) => (
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {item.apicode}
                    </span>
                ),
            },
            {
                key: 'lob',
                header: t('config.apiConfig.addApi.lob', 'LOB'),
                width: '100px',
                render: (item) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {item.lob || ''}
                    </span>
                ),
            },
            {
                key: 'sublob',
                header: t('config.apiConfig.addApi.sublob', 'Sub LOB'),
                width: '100px',
                render: (item) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {item.sublob || ''}
                    </span>
                ),
            },
            {
                key: 'transactioncode',
                header: t(
                    'config.apiConfig.addApi.transaction',
                    'Transaction Code'
                ),
                width: '140px',
                render: (item) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {item.transactioncode || ''}
                    </span>
                ),
            },
            {
                key: 'productid',
                header: t('config.apiConfig.addApi.productId', 'Product Id'),
                width: '100px',
                render: (item) => (
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                        {item.productid || ''}
                    </span>
                ),
            },
        ],
        [t, isAllSelected, handleSelectAll, selectedApiIds, handleToggleApi]
    )

    const goToStep = (stepId: string) => {
        setVisitedSteps((prev) => new Set([...prev, stepId]))
        setCurrentStep(stepId)
    }

    const handleNext = () => {
        if (!isLastStep) goToStep(STEPS[currentIndex + 1].id)
    }

    const handlePrevious = () => {
        if (!isFirstStep) setCurrentStep(STEPS[currentIndex - 1].id)
    }

    const [isSaving, setIsSaving] = useState(false)

    const isEditMode = mode === 'edit' || mode === 'addApi'

    const handleSave = async (data: AddGroupFormData) => {
        const selectedApis = apiListData.filter((api) =>
            selectedApiIds.has(api.id)
        )

        const payload = {
            ...(isEditMode && editingGroup?.apigroupid
                ? { apigroupid: editingGroup.apigroupid }
                : {}),
            groupname: data.groupName || null,
            groupcodetype: data.groupCode.toLowerCase(),
            stepcode:
                data.groupCode === 'CUSTOM' ? data.stepCode || null : null,
            stepname:
                data.groupCode === 'CUSTOM' ? data.stepName || null : null,
            productid: data.productId === 'All' ? null : data.productId || null,
            lob: data.lob === 'All' ? null : data.lob || null,
            sublob: data.sublob === 'All' ? null : data.sublob || null,
            transactioncode:
                data.transactionCode === 'All'
                    ? null
                    : data.transactionCode || null,
            addedby: getUser()?.email || 'System',
            stepapimaprequests: selectedApis.map((api, index) => ({
                apicode: api.apicode,
                jsonuploadid: api.id,
                ...(isEditMode ? {} : { apicallsequence: index }),
            })),
            companycode: selectedConfig?.companycode || '',
        }

        setIsSaving(true)
        try {
            if (isEditMode) {
                await updateGroupDetails(payload)
            } else {
                await saveGroupDetails(payload)
            }
            await queryClient.invalidateQueries({ queryKey: ['apiGroups'] })
            await queryClient.invalidateQueries({ queryKey: ['apiList'] })
            toast.success(
                t('config.apiConfig.groupSaved', 'Group saved successfully')
            )
            onSave?.(data)
            onClose()
        } catch {
            toast.error(
                t('config.apiConfig.groupSaveFailed', 'Failed to save group')
            )
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={onClose}
            title={
                isEditMode
                    ? t('config.apiConfig.editGroup', 'Edit Group')
                    : t('config.apiConfig.addNewGroup', 'Add New Group')
            }
            size="wide"
            contentClassName="p-0 flex flex-col h-full"
        >
            {/* Step indicator */}
            <div className="px-5 pt-4 pb-2">
                <StepIndicator
                    steps={STEPS.map((step) => ({
                        id: step.id,
                        label: step.label,
                    }))}
                    currentStep={currentStep}
                    onStepClick={(stepId) => {
                        if (visitedSteps.has(stepId)) {
                            goToStep(stepId)
                        }
                    }}
                    visitedSteps={[...visitedSteps]}
                    variant="bar"
                    compact
                />
            </div>

            {/* Step content */}
            <div className="flex-1 overflow-y-auto p-5">
                <FormProvider {...form}>
                    {currentStep === 'basic' ? (
                        <FormLayout columns={2} gap="md">
                            <FormLayout.Item>
                                <RHFTextInput
                                    name="groupName"
                                    label={t(
                                        'config.apiConfig.addGroup.groupName',
                                        'Group Name'
                                    )}
                                    placeholder={t(
                                        'config.apiConfig.addGroup.enterGroupName',
                                        'Enter Group Name'
                                    )}
                                    size="sm"
                                    required
                                />
                            </FormLayout.Item>
                            <FormLayout.Item>
                                <RHFRadio
                                    name="groupCode"
                                    label={t(
                                        'config.apiConfig.addGroup.groupCode',
                                        'Group Code'
                                    )}
                                    options={[
                                        {
                                            value: 'STANDARD',
                                            label: 'Standard',
                                        },
                                        { value: 'CUSTOM', label: 'Custom' },
                                    ]}
                                    size="sm"
                                    orientation="horizontal"
                                />
                            </FormLayout.Item>
                            {form.watch('groupCode') === 'STANDARD' ? (
                                <FormLayout.Item>
                                    <RHFSelect
                                        name="groupMasters"
                                        label={t(
                                            'config.apiConfig.addGroup.groupMasters',
                                            'Group Masters'
                                        )}
                                        options={groupMasterOptions}
                                        placeholder={t(
                                            'config.apiConfig.addGroup.selectGroupMasters',
                                            'Select Group Masters'
                                        )}
                                        size="sm"
                                        searchable
                                    />
                                </FormLayout.Item>
                            ) : (
                                <>
                                    <FormLayout.Item>
                                        <RHFTextInput
                                            name="stepCode"
                                            label={t(
                                                'config.apiConfig.addGroup.stepCode',
                                                'Step Code'
                                            )}
                                            placeholder={t(
                                                'config.apiConfig.addGroup.enterStepCode',
                                                'Enter Step Code'
                                            )}
                                            size="sm"
                                            required
                                        />
                                    </FormLayout.Item>
                                    <FormLayout.Item>
                                        <RHFTextInput
                                            name="stepName"
                                            label={t(
                                                'config.apiConfig.addGroup.stepName',
                                                'Step Name'
                                            )}
                                            placeholder={t(
                                                'config.apiConfig.addGroup.enterStepName',
                                                'Enter Step Name'
                                            )}
                                            size="sm"
                                            required
                                        />
                                    </FormLayout.Item>
                                </>
                            )}
                            <FormLayout.Item>
                                <RHFDropdown
                                    name="apiLevel"
                                    label={t(
                                        'config.apiConfig.addApi.apiLevel',
                                        'API Level'
                                    )}
                                    options={apiLevelOptions}
                                    placeholder={t(
                                        'config.apiConfig.addApi.selectLevel',
                                        'Select Level'
                                    )}
                                    size="sm"
                                    required
                                />
                            </FormLayout.Item>
                            {showLob ? (
                                <FormLayout.Item>
                                    <RHFDropdown
                                        name="lob"
                                        label={t(
                                            'config.apiConfig.addApi.lob',
                                            'LOB'
                                        )}
                                        options={lobOptions}
                                        placeholder={t(
                                            'config.apiConfig.addApi.selectLob',
                                            'Select LOB'
                                        )}
                                        size="sm"
                                        required
                                    />
                                </FormLayout.Item>
                            ) : null}
                            {showSublob ? (
                                <FormLayout.Item>
                                    <RHFDropdown
                                        name="sublob"
                                        label={t(
                                            'config.apiConfig.addApi.sublob',
                                            'Sub LOB'
                                        )}
                                        options={sublobOptions}
                                        placeholder={t(
                                            'config.apiConfig.addApi.selectSublob',
                                            'Select Sub LOB'
                                        )}
                                        size="sm"
                                        required
                                    />
                                </FormLayout.Item>
                            ) : null}
                            {showTransaction ? (
                                <FormLayout.Item>
                                    <RHFSelect
                                        name="transactionCode"
                                        label={t(
                                            'config.apiConfig.addApi.transaction',
                                            'Transaction'
                                        )}
                                        options={transactionOptions}
                                        placeholder={t(
                                            'config.apiConfig.addApi.selectTransaction',
                                            'Select Transaction'
                                        )}
                                        size="sm"
                                        required
                                        searchable
                                    />
                                </FormLayout.Item>
                            ) : null}
                            {showProduct ? (
                                <FormLayout.Item>
                                    <RHFSelect
                                        name="productId"
                                        label={t(
                                            'config.apiConfig.addApi.productId',
                                            'Product ID'
                                        )}
                                        options={productOptions}
                                        placeholder={t(
                                            'config.apiConfig.addApi.selectProduct',
                                            'Select Product'
                                        )}
                                        size="sm"
                                        required
                                        searchable
                                    />
                                </FormLayout.Item>
                            ) : null}
                        </FormLayout>
                    ) : currentStep === 'rules' ? (
                        <div className="space-y-4">
                            <SectionHeader
                                icon={<ListChecks />}
                                title={t(
                                    'config.apiConfig.addGroup.selectApis',
                                    'Select APIs'
                                )}
                                size="sm"
                                badge={
                                    selectedApiIds.size > 0 ? (
                                        <Badge variant="info" size="sm">
                                            {selectedApiIds.size}{' '}
                                            {t('common.selected', 'selected')}
                                        </Badge>
                                    ) : undefined
                                }
                            />
                            <DraggableTable<ApiListItem>
                                columns={ruleColumns}
                                data={filteredApiList}
                                keyExtractor={(item) => item.id}
                                config={{
                                    enableDragDrop: true,
                                    enablePagination: true,
                                    enableSearch: true,
                                }}
                                searchTerm={ruleSearch}
                                onSearchChange={setRuleSearch}
                                searchPlaceholder={t('common.search', 'Search')}
                                pagination={{
                                    pageSize: 10,
                                    type: 'page',
                                }}
                                emptyMessage={t(
                                    'config.apiConfig.addGroup.noApis',
                                    'No APIs found'
                                )}
                                stickyHeader
                            />
                        </div>
                    ) : null}
                </FormProvider>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                    {!isFirstStep ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePrevious}
                        >
                            {t('common.previous', 'Previous')}
                        </Button>
                    ) : (
                        <span />
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {!isLastStep ? (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleNext}
                        >
                            {t('common.next', 'Next Step')}
                        </Button>
                    ) : (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={form.handleSubmit(handleSave)}
                            loading={isSaving}
                        >
                            <Save className="w-3.5 h-3.5 mr-1.5" />
                            {t(
                                'config.apiConfig.addGroup.saveGroup',
                                'Save Group'
                            )}
                        </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={onClose}>
                        {t('common.cancel', 'Cancel')}
                    </Button>
                </div>
            </div>
        </SlidePanel>
    )
}
