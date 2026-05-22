import { Settings, Edit2, Plus, Minus } from 'lucide-react'
import { useState, useMemo, useCallback, useEffect } from 'react'
import { useForm, FormProvider } from 'react-hook-form'

import {
    Button,
    Checkbox,
    DraggableTable,
    Input,
    SlidePanel,
    TooltipIconButton,
    type IDraggableColumn,
} from '@/components/ui'
import { RHFTextInput, RHFSelect } from '@/components/ui/form-inputs/rhf'
import { useTranslation } from '@/context/LanguageContext'
import type {
    FundAllocationItem,
    FundStrategyCreationSubTabProps,
    IMasterData,
    SettingsFormValues,
    AddStrategyFormValues,
} from '@/modules/config/types/ProductGenericSetup/types'
import { getSelectedConfig } from '@/utils/apiClient'

import {
    useFundRuleData,
    useGetFundRule,
    useSaveFundRule,
    useUpsertMasterKeywordValue,
} from '../../../../hooks/ProductGenericSetup/useFundMapping'

export const FundStrategyCreationSubTab: React.FC<
    FundStrategyCreationSubTabProps
> = ({ masterValue, fundMasterRaw, onNavigateToMapping }) => {
    const { t } = useTranslation()
    const {
        productid,
        companycode,
        versionid,
        regcode,
        lob,
        sublob,
        transactioncode,
    } = getSelectedConfig()

    const [selection, setSelection] = useState<Record<string, boolean>>({})
    const [isAddStrategyOpen, setIsAddStrategyOpen] = useState(false)
    const [settingsItem, setSettingsItem] = useState<IMasterData | null>(null)
    const [selectedFund, setSelectedFund] = useState<string | number | boolean>(
        ''
    )

    const settingsForm = useForm<SettingsFormValues>({
        defaultValues: { selectedFund: '' },
    })
    const addStrategyForm = useForm<AddStrategyFormValues>({
        defaultValues: { strategyCode: '', strategyName: '' },
    })
    const [activeDependents, setActiveDependents] = useState<
        Record<string, boolean>
    >({
        age: false,
        pm: false,
        remainingPm: false,
    })
    const [settingsRows, setSettingsRows] = useState<Record<string, string>[]>(
        []
    )
    const [addFundInput, setAddFundInput] = useState(false)
    // ============ EDIT STRATEGY STATE ============
    const [editingStrategy, setEditingStrategy] = useState<IMasterData | null>(
        null
    )
    const [editFundInput, setEditFundInput] = useState(false)
    const editStrategyForm = useForm<AddStrategyFormValues>({
        defaultValues: { strategyCode: '', strategyName: '' },
    })

    /* ============================== API Calls ============================== */

    const isSidebarOpen = !!settingsItem
    const { data: fundRuleRaw = [] } = useFundRuleData(
        Number(productid) || 0,
        settingsItem?.keywordvalue ?? '',
        isSidebarOpen && !!productid
    )
    const { data: fundRuleResponse } = useGetFundRule(
        Number(productid) || 0,
        settingsItem?.keywordvalue ?? '',
        isSidebarOpen && !!productid
    )

    useEffect(() => {
        if (!fundRuleResponse) return
        const { dependon, fundRules } = fundRuleResponse
        if (dependon) {
            setActiveDependents({
                age: !!dependon.age,
                pm: !!dependon.pm,
                remainingPm: !!dependon.remainingpm,
            })
        }
        if (fundRules?.length) {
            setSettingsRows(
                fundRules.map((rule) => ({
                    fromAge: String(rule?.fromage ?? ''),
                    toAge: String(rule?.toage ?? ''),
                    fromPm: String(rule?.frompm ?? ''),
                    toPm: String(rule?.topm ?? ''),
                    fromRemainingPm: String(rule?.fromremainingpm ?? ''),
                    toRemainingPm: String(rule?.toremainingpm ?? ''),
                }))
            )
        } else {
            setSettingsRows([])
        }
    }, [fundRuleResponse])

    useEffect(() => {
        if (!fundRuleRaw?.length || !fundRuleRaw[0]?.fundallocation) return
        try {
            const allocation =
                typeof fundRuleRaw[0].fundallocation === 'string'
                    ? JSON.parse(fundRuleRaw[0]?.fundallocation)
                    : fundRuleRaw[0]?.fundallocation
            if (Array.isArray(allocation) && allocation?.length > 0) {
                const matchedFund = allocation?.find(
                    (item: FundAllocationItem) => item?.fundcode
                )
                if (matchedFund?.fundcode) {
                    setSelectedFund(matchedFund?.fundcode)
                    settingsForm.setValue(
                        'selectedFund',
                        String(matchedFund?.fundcode)
                    )
                }
            }
        } catch {
            // ignore parse errors
        }
    }, [fundRuleRaw])

    /* ============================== Data ============================== */

    const masterData = useMemo<IMasterData[]>(() => {
        if (!masterValue?.length) return []
        return masterValue.map((master, idx) => {
            const key = master?.keywordvalue ?? ''
            let hasFundInput = false
            try {
                if (master?.metadata) {
                    const meta =
                        typeof master?.metadata === 'string'
                            ? JSON.parse(master?.metadata)
                            : master?.metadata
                    hasFundInput = !!meta?.fundinput
                }
            } catch {
                hasFundInput = false
            }
            return {
                ...master,
                _uid: `sc-${key || idx}`,
                isSelected: selection[key] ?? hasFundInput,
                hasFundInput,
                keyworddisplay: master?.keyworddisplay ?? '',
                keywordvalue: key,
            } as IMasterData
        })
    }, [masterValue, selection])

    const dropdownOptions = useMemo(() => {
        if (!fundMasterRaw?.length) return []
        let productValueMap: Record<string, FundAllocationItem> = {}
        if (fundRuleRaw?.length > 0 && fundRuleRaw[0]?.fundallocation) {
            try {
                const allocation =
                    typeof fundRuleRaw[0]?.fundallocation === 'string'
                        ? JSON.parse(fundRuleRaw[0]?.fundallocation)
                        : fundRuleRaw[0]?.fundallocation
                if (Array.isArray(allocation)) {
                    productValueMap = allocation.reduce(
                        (
                            map: Record<string, FundAllocationItem>,
                            item: FundAllocationItem
                        ) => {
                            if (item?.fundcode) map[item?.fundcode] = item
                            return map
                        },
                        {}
                    )
                }
            } catch {
                productValueMap = {}
            }
        }
        return (
            fundMasterRaw?.map((fund) => {
                const key = fund?.fundcode ?? ''
                const matchingProduct = productValueMap[key]
                return {
                    value: key,
                    label: fund?.funddescription ?? fund?.fundname ?? key,
                    defaultFund: matchingProduct?.defaultfund ?? 0,
                }
            }) ?? []
        )
    }, [fundMasterRaw, fundRuleRaw])

    const allData = masterData

    /* ============================== Handlers ============================== */

    const handleCheckbox = (keywordvalue: string, checked: boolean) => {
        setSelection((prev) => ({ ...prev, [keywordvalue]: checked }))
    }

    const handleSettings = useCallback(
        (item: IMasterData) => {
            if (item?.isSelected) {
                onNavigateToMapping(item.keywordvalue)
            } else {
                setSettingsItem(item)
                setSelectedFund('')
            }
        },
        [onNavigateToMapping]
    )

    const handleEdit = useCallback(
        (item: IMasterData) => {
            setEditingStrategy(item)
            editStrategyForm.reset({
                strategyCode: item?.keywordvalue ?? '',
                strategyName: item?.keyworddisplay ?? '',
            })
            let fundInput = false
            try {
                if (item?.metadata) {
                    const meta =
                        typeof item.metadata === 'string'
                            ? JSON.parse(item.metadata)
                            : item.metadata
                    fundInput = !!meta?.fundinput
                }
            } catch {
                fundInput = false
            }
            setEditFundInput(fundInput)
        },
        [editStrategyForm]
    )

    const { mutate: upsertMasterKeyword, isPending: isUpsertingStrategy } =
        useUpsertMasterKeywordValue()

    const handleSaveEditStrategy = useCallback(() => {
        if (!editingStrategy || !productid) return
        const { strategyName, strategyCode } = editStrategyForm.getValues()
        if (!strategyName.trim() || !strategyCode.trim()) return

        upsertMasterKeyword(
            [
                {
                    lob: lob || '',
                    sublob: sublob || null,
                    productid: Number(productid),
                    transactioncode: transactioncode || 'ISSU',
                    keyword: 'FUNDSTRATEGYID',
                    keyworddisplay: strategyName.trim(),
                    keywordvalue: strategyCode.trim(),
                    metadata: JSON.stringify({ fundinput: editFundInput }),
                    regcode: regcode || '',
                    addedby: null,
                    id:
                        editingStrategy.id != null
                            ? String(editingStrategy.id)
                            : null,
                },
            ],
            {
                onSuccess: () => {
                    setEditingStrategy(null)
                    editStrategyForm.reset()
                },
            }
        )
    }, [
        editingStrategy,
        productid,
        lob,
        sublob,
        transactioncode,
        regcode,
        editStrategyForm,
        editFundInput,
        upsertMasterKeyword,
    ])

    const { mutate: saveFundRule, isPending: isSaving } = useSaveFundRule()

    const handleSaveTable = useCallback(() => {
        if (!settingsItem || !productid) return
        const pid = Number(productid)
        const fundrulelist = settingsRows?.map((row, index) => ({
            productid: pid,
            fundstrategycode: settingsItem.keywordvalue,
            fromage: row?.fromAge || '0',
            toage: row?.toAge || '0',
            frompm: row?.fromPm || '0',
            topm: row?.toPm || '0',
            fromremainingpm: row?.fromRemainingPm || '0',
            toremainingpm: row?.toRemainingPm || '0',
            addedby: null,
            addeddate: new Date().toISOString(),
            regcode: regcode || 'DEFAULT',
            fundallocation: selectedFund
                ? JSON.stringify([{ fundcode: String(selectedFund) }])
                : '[]',
            companycode: companycode || '',
            fromversionid: Number(versionid) || 1,
            fundruleid: index,
            toversionid: 0,
            fromeffectivedate: null,
            toeffectivedate: null,
        }))
        saveFundRule({ productId: pid, fundrulelist })
    }, [
        settingsItem,
        productid,
        settingsRows,
        selectedFund,
        companycode,
        versionid,
        saveFundRule,
    ])

    const toggleDependent = (key: string) => {
        setActiveDependents((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    const addSettingsRow = () => {
        setSettingsRows((prev) => [
            ...prev,
            {
                fromAge: '',
                toAge: '',
                fromPm: '',
                toPm: '',
                fromRemainingPm: '',
                toRemainingPm: '',
            },
        ])
    }

    const removeSettingsRow = (index: number) => {
        setSettingsRows((prev) => prev?.filter((_, i) => i !== index))
    }

    const updateSettingsRow = (index: number, field: string, value: string) => {
        setSettingsRows((prev) =>
            prev?.map((row, i) =>
                i === index ? { ...row, [field]: value } : row
            )
        )
    }

    /* ============================== Settings Panel Columns ============================== */

    const hasActiveDependents = Object.values(activeDependents).some(Boolean)

    const settingsTableData = useMemo(() => {
        if (!hasActiveDependents) return settingsRows
        return settingsRows?.length > 0
            ? settingsRows
            : [
                  {
                      fromAge: '',
                      toAge: '',
                      fromPm: '',
                      toPm: '',
                      fromRemainingPm: '',
                      toRemainingPm: '',
                  },
              ]
    }, [settingsRows, hasActiveDependents])

    const settingsColumns = useMemo(() => {
        const cols: IDraggableColumn<Record<string, string>>[] = []
        const makeInputCol = (
            key: string,
            header: string
        ): IDraggableColumn<Record<string, string>> => ({
            key,
            header,
            render: (item) => {
                const rowIndex = settingsTableData.indexOf(item)
                return (
                    <Input
                        type="number"
                        value={item[key] ?? ''}
                        onChange={(e) => {
                            if (settingsRows?.length === 0) {
                                setSettingsRows([
                                    {
                                        fromAge: '',
                                        toAge: '',
                                        fromPm: '',
                                        toPm: '',
                                        fromRemainingPm: '',
                                        toRemainingPm: '',
                                        [key]: e.target.value,
                                    },
                                ])
                            } else {
                                updateSettingsRow(rowIndex, key, e.target.value)
                            }
                        }}
                        placeholder={header}
                    />
                )
            },
        })

        if (activeDependents.age) {
            cols.push(
                makeInputCol(
                    'fromAge',
                    t('config.products.fundMapping.fromAge', 'From Age')
                ),
                makeInputCol(
                    'toAge',
                    t('config.products.fundMapping.toAge', 'To Age')
                )
            )
        }
        if (activeDependents.pm) {
            cols.push(
                makeInputCol(
                    'fromPm',
                    t('config.products.fundMapping.fromPm', 'From Pm')
                ),
                makeInputCol(
                    'toPm',
                    t('config.products.fundMapping.toPm', 'To Pm')
                )
            )
        }
        if (activeDependents.remainingPm) {
            cols.push(
                makeInputCol(
                    'fromRemainingPm',
                    t(
                        'config.products.fundMapping.fromRemainingPm',
                        'From Remaining Pm'
                    )
                ),
                makeInputCol(
                    'toRemainingPm',
                    t(
                        'config.products.fundMapping.toRemainingPm',
                        'To Remaining Pm'
                    )
                )
            )
        }

        cols.push({
            key: 'settingsActions',
            header: '',
            render: (item) => {
                const rowIndex = settingsTableData.indexOf(item)
                return (
                    <div className="flex items-center gap-1">
                        <TooltipIconButton
                            tooltip={t('common.add', 'Add')}
                            icon={<Plus className="w-4 h-4" />}
                            onClick={addSettingsRow}
                        />
                        <TooltipIconButton
                            tooltip={t('common.remove', 'Remove')}
                            icon={<Minus className="w-4 h-4" />}
                            onClick={() => {
                                if (settingsRows.length > 0)
                                    removeSettingsRow(rowIndex)
                            }}
                            disabled={settingsTableData?.length <= 1}
                        />
                    </div>
                )
            },
            className: 'w-24 text-center',
        })

        return cols
    }, [activeDependents, t, settingsTableData, settingsRows])

    /* ============================== Strategy Columns ============================== */

    const strategyColumns: IDraggableColumn<IMasterData>[] = [
        {
            key: 'selected',
            header: '',
            render: (item) => (
                <Checkbox
                    checked={item?.isSelected ?? false}
                    onChange={(e) =>
                        handleCheckbox(
                            item?.keywordvalue ?? '',
                            e.target.checked
                        )
                    }
                    className="w-4 h-4"
                    label=""
                />
            ),
            className: 'w-12 text-center',
        },
        {
            key: 'keyworddisplay',
            header: t('config.products.fundMapping.fundName', 'Fund Name'),
            render: (item) => <span>{item?.keyworddisplay}</span>,
        },
        {
            key: 'actions',
            header: '',
            render: (item) => (
                <div className="flex items-center gap-1">
                    <TooltipIconButton
                        tooltip={t(
                            'config.products.fundMapping.settings',
                            'Settings'
                        )}
                        icon={<Settings className="w-4 h-4" />}
                        onClick={() => handleSettings(item)}
                    />
                    <TooltipIconButton
                        tooltip={t('config.products.fundMapping.edit', 'Edit')}
                        icon={<Edit2 className="w-4 h-4" />}
                        onClick={() => handleEdit(item)}
                    />
                </div>
            ),
            className: 'w-20',
        },
    ]

    /* ============================== Render ============================== */

    return (
        <>
            <DraggableTable
                columns={strategyColumns}
                data={allData}
                keyExtractor={(item) =>
                    (item as any)._uid ?? `sc-${item?.keywordvalue || ''}`
                }
                config={{ enableDragDrop: true, enablePagination: true }}
                mobileConfig={{ titleKey: 'keyworddisplay' }}
                toolbarExtra={
                    <Button
                        size="sm"
                        variant="primary"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={() => {
                            addStrategyForm.reset()
                            setAddFundInput(false)
                            setIsAddStrategyOpen(true)
                        }}
                    >
                        {t(
                            'config.products.fundMapping.addStrategy',
                            'Add Strategy'
                        )}
                    </Button>
                }
            />

            {/* Settings Panel */}
            <SlidePanel
                isOpen={!!settingsItem}
                onClose={() => setSettingsItem(null)}
                title={
                    settingsItem?.keyworddisplay ??
                    t('config.products.fundMapping.settings', 'Settings')
                }
                headerIcon={<Settings className="w-4 h-4" />}
                size="wide"
                position="right"
                animation="slide-right"
            >
                <FormProvider {...settingsForm}>
                    <div className="p-5 space-y-6">
                        <RHFSelect<SettingsFormValues>
                            name="selectedFund"
                            label={t(
                                'config.products.fundMapping.fundName',
                                'Fund Name'
                            )}
                            options={dropdownOptions}
                            placeholder={t(
                                'config.products.fundMapping.selectFund',
                                'Select fund...'
                            )}
                            onAfterChange={(val) =>
                                setSelectedFund(val as string)
                            }
                        />

                        <div>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                                {t(
                                    'config.products.fundMapping.dependentOn',
                                    'Dependent on ?'
                                )}
                            </p>
                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant={
                                        activeDependents?.age
                                            ? 'primary'
                                            : 'outline'
                                    }
                                    onClick={() => toggleDependent('age')}
                                >
                                    {t(
                                        'config.products.fundMapping.age',
                                        'Age'
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        activeDependents?.pm
                                            ? 'primary'
                                            : 'outline'
                                    }
                                    onClick={() => toggleDependent('pm')}
                                >
                                    {t('config.products.fundMapping.pm', 'PM')}
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        activeDependents?.remainingPm
                                            ? 'primary'
                                            : 'outline'
                                    }
                                    onClick={() =>
                                        toggleDependent('remainingPm')
                                    }
                                >
                                    {t(
                                        'config.products.fundMapping.remainingPm',
                                        'Remaining PM'
                                    )}
                                </Button>
                            </div>
                        </div>

                        <DraggableTable
                            columns={settingsColumns}
                            data={settingsTableData}
                            keyExtractor={(item) =>
                                `${item?.fromAge}-${item?.toAge}-${item?.fromPm}-${item?.toPm}-${item?.fromRemainingPm}-${item?.toRemainingPm}-${settingsTableData.indexOf(item)}`
                            }
                            config={{
                                enableDragDrop: false,
                                enablePagination: false,
                            }}
                        />

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                onClick={handleSaveTable}
                                disabled={isSaving}
                            >
                                {isSaving
                                    ? t('common.saving', 'Saving...')
                                    : t(
                                          'config.products.fundMapping.saveTable',
                                          'Save Table'
                                      )}
                            </Button>
                        </div>
                    </div>
                </FormProvider>
            </SlidePanel>

            {/* Add Strategy Panel */}
            <SlidePanel
                isOpen={isAddStrategyOpen}
                onClose={() => setIsAddStrategyOpen(false)}
                title={t(
                    'config.products.fundMapping.addStrategy',
                    'Add Strategy'
                )}
                headerIcon={<Plus className="w-4 h-4" />}
                size="md"
                position="right"
                animation="slide-right"
            >
                <FormProvider {...addStrategyForm}>
                    <div className="p-5 space-y-6">
                        <RHFTextInput<AddStrategyFormValues>
                            name="strategyCode"
                            label={t(
                                'config.products.fundMapping.fundCode',
                                'Fund Code'
                            )}
                            placeholder={t(
                                'config.products.fundMapping.enterFundCode',
                                'Enter fund strategy code'
                            )}
                        />
                        <RHFTextInput<AddStrategyFormValues>
                            name="strategyName"
                            label={t(
                                'config.products.fundMapping.fundName',
                                'Fund Name'
                            )}
                            placeholder={t(
                                'config.products.fundMapping.enterFundName',
                                'Enter fund strategy name'
                            )}
                        />
                        <Checkbox
                            checked={addFundInput}
                            onChange={(e) => setAddFundInput(e.target.checked)}
                            label={t(
                                'config.products.fundMapping.fundInput',
                                'Fund Input'
                            )}
                        />
                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                onClick={() => {
                                    if (!productid) return
                                    const { strategyName, strategyCode } =
                                        addStrategyForm.getValues()
                                    if (
                                        !strategyName.trim() ||
                                        !strategyCode.trim()
                                    )
                                        return

                                    upsertMasterKeyword(
                                        [
                                            {
                                                lob: lob || '',
                                                sublob: sublob || null,
                                                productid: Number(productid),
                                                transactioncode:
                                                    transactioncode || 'ISSU',
                                                keyword: 'FUNDSTRATEGYID',
                                                keyworddisplay:
                                                    strategyName.trim(),
                                                keywordvalue:
                                                    strategyCode.trim(),
                                                metadata: JSON.stringify({
                                                    fundinput: addFundInput,
                                                }),
                                                regcode: regcode || '',
                                                addedby: null,
                                            },
                                        ],
                                        {
                                            onSuccess: () => {
                                                setIsAddStrategyOpen(false)
                                                addStrategyForm.reset()
                                                setAddFundInput(false)
                                            },
                                        }
                                    )
                                }}
                                disabled={
                                    isUpsertingStrategy ||
                                    !addStrategyForm
                                        .watch('strategyName')
                                        ?.trim() ||
                                    !addStrategyForm
                                        .watch('strategyCode')
                                        ?.trim()
                                }
                            >
                                {isUpsertingStrategy
                                    ? t('common.saving', 'Saving...')
                                    : t('common.save', 'Save')}
                            </Button>
                        </div>
                    </div>
                </FormProvider>
            </SlidePanel>

            {/* Edit Strategy Panel */}
            <SlidePanel
                isOpen={!!editingStrategy}
                onClose={() => {
                    setEditingStrategy(null)
                    editStrategyForm.reset()
                }}
                title={t(
                    'config.products.fundMapping.editStrategy',
                    'Edit Strategy'
                )}
                headerIcon={<Edit2 className="w-4 h-4" />}
                size="md"
                position="right"
                animation="slide-right"
            >
                <FormProvider {...editStrategyForm}>
                    <div className="p-5 space-y-6">
                        <RHFTextInput<AddStrategyFormValues>
                            name="strategyName"
                            label={t(
                                'config.products.fundMapping.fundName',
                                'Fund Name'
                            )}
                            placeholder={t(
                                'config.products.fundMapping.enterFundName',
                                'Enter fund strategy name'
                            )}
                        />
                        <Checkbox
                            checked={editFundInput}
                            onChange={(e) => setEditFundInput(e.target.checked)}
                            label={t(
                                'config.products.fundMapping.fundInput',
                                'Fund Input'
                            )}
                        />
                        <div className="flex justify-end pt-2">
                            <Button
                                variant="primary"
                                onClick={handleSaveEditStrategy}
                                disabled={
                                    isUpsertingStrategy ||
                                    !editStrategyForm
                                        .watch('strategyName')
                                        ?.trim()
                                }
                            >
                                {isUpsertingStrategy
                                    ? t('common.saving', 'Saving...')
                                    : t('common.save', 'Save')}
                            </Button>
                        </div>
                    </div>
                </FormProvider>
            </SlidePanel>
        </>
    )
}
