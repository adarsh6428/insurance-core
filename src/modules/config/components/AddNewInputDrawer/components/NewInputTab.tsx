import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Save, Loader2, ShieldAlert } from 'lucide-react'
import axios from 'axios'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/context/LanguageContext'
import {
    useUpsertProductKeywordFull,
    useUpsertMasterKeyword,
    useSaveProductKeywordDatasource,
    keywordQueryKeys,
} from '../../../hooks/useKeywords'
import { useQueryClient } from '@tanstack/react-query'
import { getSelectedConfig, getUser } from '@/store/authStore'
import toast from '@/utils/toast'
import type {
    NewInputFormData,
    IProductKeywordFilter,
    ISimilarKeyword,
    IUpsertKeywordErrorResponse,
} from '../../../types'
import type {
    UpsertProductKeywordPayload,
    SaveDatasourcePayload,
    SaveDatasourceItem,
} from '../../../services/keywordService'
import type { IMasterKeywordUpsertPayload } from '../../../types/inputKeywords/NewKeywordListV1Types'
import type { NewInputSubTab } from '../useAddNewInputDrawerLogic'
import { BasicInfoTab } from './BasicInfoTab'
import { ListValuesTab } from './ListValuesTab'
import { DependenciesTab } from './DependenciesTab'
import { DependencyListValuesTab } from './DependencyListValuesTab'
import { CustomPropertiesTab } from './CustomPropertiesTab'
import { ValidationsTab } from './ValidationsTab'
import { SimilarKeywordsModal } from '../../SimilarKeywordsModal'

interface NewInputTabProps {
    isListDataType: boolean
    visibleSubTabs: { id: NewInputSubTab; label: string }[]
    activeSubTab: NewInputSubTab
    setActiveSubTab: (tab: NewInputSubTab) => void
    apiFilter: IProductKeywordFilter
    onSaveSuccess: () => void
    isLobFlow?: boolean
}

export const NewInputTab: React.FC<NewInputTabProps> = ({
    isListDataType,
    visibleSubTabs,
    activeSubTab,
    setActiveSubTab,
    apiFilter,
    onSaveSuccess,
    isLobFlow = false,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { handleSubmit, getValues, setValue, watch } =
        useFormContext<NewInputFormData>()
    const upsertMutation = useUpsertProductKeywordFull()
    const upsertMasterMutation = useUpsertMasterKeyword()
    const saveDatasourceMutation = useSaveProductKeywordDatasource()

    const keyword = getValues('keyword')

    // ── Similar keywords state ──
    const [similarKeywords, setSimilarKeywords] = useState<ISimilarKeyword[]>(
        []
    )
    const [showSimilarModal, setShowSimilarModal] = useState(false)
    const skipCaptionCheckRef = useRef(false)
    const lastSavedPayloadRef = useRef<UpsertProductKeywordPayload | null>(null)

    // Reset skipcaptioncheck when user changes the caption
    useEffect(() => {
        const subscription = watch((_, { name }) => {
            if (name === 'keywordcaption') {
                skipCaptionCheckRef.current = false
            }
        })
        return () => subscription.unsubscribe()
    }, [watch])

    // ── Build payload from form data ──
    const buildPayload = useCallback(
        (
            formData: NewInputFormData,
            skipCaptionCheck: boolean
        ): UpsertProductKeywordPayload => {
            const { companycode, regcode } = getSelectedConfig()
            const user = getUser()

            return {
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid || null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode,
                calcstep: apiFilter.calcstep,
                prodtype: apiFilter.prodtype || null,
                companycode,
                versionid: String(apiFilter.versionid ?? '1'),
                mergemetadata: 'true',
                skipcaptioncheck: skipCaptionCheck,
                productkeywords: [
                    {
                        keywordid: null,
                        metadata: null,
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        productid: apiFilter.productid
                            ? String(apiFilter.productid)
                            : null,
                        riderid: apiFilter.riderid || null,
                        transactioncode: apiFilter.transactioncode,
                        calcstep: apiFilter.calcstep,
                        keyword: formData.keyword,
                        keywordcaption: formData.keywordcaption,
                        keywordtype: formData.keywordtype,
                        keyworddatatype:
                            formData.keyworddatatype || formData.keywordtype,
                        parentkeyword: formData.parentkeyword || null,
                        keysequence: String(formData.keysequence || 0),
                        defaultvalue: formData.defaultvalue || '',
                        ismandatory: formData.ismandatory,
                        inputoroutput: formData.inputoroutput || 'Input',
                        reversecalctype: null,
                        addonstype: formData.addonstype || null,
                        controlgivento: null,
                        seporagg: null,
                        defaultuibehavior:
                            formData.defaultvisibility?.toUpperCase() === 'SHOW'
                                ? 'SHOW'
                                : 'HIDE',
                        defaultaccess: formData.defaultaccess || undefined,
                        maxrepeatercount: null,
                        keyminvalue: formData.minvalue
                            ? Number(formData.minvalue)
                            : null,
                        keymaxvalue: formData.maxvalue
                            ? Number(formData.maxvalue)
                            : null,
                        minlength: formData.minlength
                            ? Number(formData.minlength)
                            : null,
                        maxlength: formData.maxlength
                            ? Number(formData.maxlength)
                            : null,
                        regex: formData.regex || null,
                        lookupccondition: null,
                        addlcondition: null,
                        addedby: user?.email ?? '',
                        updatedby: null,
                        isdeleted: false,
                        regcode,
                        defaultadditionstep:
                            formData.defaultvalueadditionstep || null,
                        fromeffectivedate: formData.fromeffectivedate || null,
                        toeffectivedate: formData.toeffectivedate || null,
                        companycode,
                        prodtype: apiFilter.prodtype || null,
                        fromversionid: formData.fromversionid
                            ? Number(formData.fromversionid)
                            : null,
                        toversionid: formData.toversionid
                            ? Number(formData.toversionid)
                            : null,
                        fkkeywordgroupid: apiFilter.keywordgroupid?.[0] || null,
                        chkfieldsource: formData.chkfieldsource || null,
                        keywordsection:
                            formData.keywordsectiondropdown ||
                            formData.keywordsection ||
                            null,
                        coveragecode: formData.coveragecode || null,
                        riskitemcode: formData.riskitemcode || null,
                        coverageriskcategory:
                            formData.coverageriskcategory || null,
                        keywordsetcode: apiFilter.keywordsetcode || null,
                    },
                ],
            }
        },
        [apiFilter]
    )

    // ── Build LOB flow (master) payload from form data ──
    const buildMasterPayload = useCallback(
        (formData: NewInputFormData): IMasterKeywordUpsertPayload => {
            const { companycode, regcode } = getSelectedConfig()
            const user = getUser()

            return {
                productid: null,
                riderid: null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: null,
                calcstep: apiFilter.calcstep,
                versionid: null,
                fieldsToMatch: [null],
                prodtype: null,
                companycode,
                masterkeywords: [
                    {
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        keyword: formData.keyword,
                        keywordcaption: formData.keywordcaption,
                        keywordtype: formData.keywordtype,
                        keyworddatatype:
                            formData.keyworddatatype || formData.keywordtype,
                        defaultvalue: formData.defaultvalue || null,
                        ismandatory: formData.ismandatory,
                        defaultuibehavior:
                            formData.defaultvisibility?.toUpperCase() === 'SHOW'
                                ? 'SHOW'
                                : 'HIDE',
                        maxrepeatercount: null,
                        keyminvalue: formData.minvalue
                            ? Number(formData.minvalue)
                            : null,
                        keymaxvalue: formData.maxvalue
                            ? Number(formData.maxvalue)
                            : null,
                        minlength: formData.minlength
                            ? Number(formData.minlength)
                            : null,
                        maxlength: formData.maxlength
                            ? Number(formData.maxlength)
                            : null,
                        regex: formData.regex || null,
                        lookupccondition: null,
                        addlcondition: null,
                        addedby: user?.email ?? '',
                        regcode: regcode,
                        companycode,
                        keywordid: 0,
                        coverageriskcategory:
                            formData.coverageriskcategory || null,
                        coveragecode: formData.coveragecode || null,
                        riskitemcode: formData.riskitemcode || null,
                    },
                ],
            }
        },
        [apiFilter]
    )

    // ── Save datasource after successful keyword upsert ──
    const saveDatasourceIfNeeded = useCallback(
        async (formData: NewInputFormData) => {
            if (
                !formData.chkfieldsource ||
                formData.fieldSourceRows.length === 0
            )
                return

            const { companycode, regcode } = getSelectedConfig()
            const user = getUser()

            const datasourceItems: SaveDatasourceItem[] =
                formData.fieldSourceRows.map((row) => {
                    const metadataObj: Record<string, string> = {
                        fieldvaluesource: row.fieldvaluesource,
                    }
                    switch (row.fieldvaluesource) {
                        case 'INPUT':
                        case 'OUTPUT':
                            metadataObj.propertyinfo = row.propertyinfo
                            break
                        case 'EXPRESSION':
                            metadataObj.expression = row.expression
                            break
                        case 'METHOD':
                            metadataObj.methodname = row.methodname
                            break
                        case 'FIELDVALUECODE':
                            metadataObj.fieldvaluecode = row.fieldvaluecode
                            metadataObj.lookup = row.lookup
                            metadataObj.keywordvalue = row.keywordvalue
                            metadataObj.keyworddisplay = row.keyworddisplay
                            break
                    }

                    return {
                        lob: apiFilter.lob || null,
                        sublob: apiFilter.sublob || null,
                        productid: apiFilter.productid
                            ? String(apiFilter.productid)
                            : null,
                        riderid: apiFilter.riderid || null,
                        transactioncode: apiFilter.transactioncode,
                        calcstep: apiFilter.calcstep,
                        sourcetype: row.sourcetype,
                        keyword: formData.keyword,
                        storepriority: row.storepriority,
                        metadata: JSON.stringify(metadataObj),
                        regcode,
                        addedby: user?.email ?? '',
                        isdeleted: false,
                        companycode,
                        prodtype: apiFilter.prodtype || null,
                        fromversionid: null,
                        toversionid: null,
                        fkkeywordgroupid: apiFilter.keywordgroupid?.[0] || null,
                    }
                })

            const paramItems = datasourceItems.map((item) => ({
                ...item,
                fieldvaluecode: null as string | null,
            }))

            const datasourcePayload: SaveDatasourcePayload = {
                productid: apiFilter.productid
                    ? String(apiFilter.productid)
                    : null,
                riderid: apiFilter.riderid || null,
                lob: apiFilter.lob || null,
                sublob: apiFilter.sublob || null,
                transactioncode: apiFilter.transactioncode,
                calcstep: apiFilter.calcstep,
                versionid: String(apiFilter.versionid ?? '1'),
                fieldsToMatch: ['productid'],
                prodtype: apiFilter.prodtype || null,
                companycode,
                productkeyworddatasources: datasourceItems,
                param: {
                    skipparamreplace: true,
                    productkeyworddatasources: paramItems,
                    fieldsToMatch: 'productid',
                },
            }

            try {
                await saveDatasourceMutation.mutateAsync(datasourcePayload)
                toast.success(
                    t(
                        'config.addInput.datasourceSaved',
                        'Field source configuration saved.'
                    )
                )
            } catch {
                toast.error(
                    t(
                        'config.addInput.datasourceSaveFailed',
                        'Failed to save field source configuration.'
                    )
                )
            }
        },
        [apiFilter, saveDatasourceMutation, t]
    )

    // ── Extract similar keywords from error response ──
    const extractSimilarKeywords = (
        error: unknown
    ): ISimilarKeyword[] | null => {
        if (!axios.isAxiosError(error)) return null
        const data = error.response?.data as
            | IUpsertKeywordErrorResponse
            | undefined
        const keywords = data?.additionalinfo?.similarkeywords
        if (Array.isArray(keywords) && keywords.length > 0) return keywords
        return null
    }

    // ── Core save logic (reused for normal save and force save) ──
    const executeSave = useCallback(
        async (payload: UpsertProductKeywordPayload) => {
            await upsertMutation.mutateAsync(payload)
            toast.success(
                t('config.addInput.saved', 'Keyword saved successfully.')
            )
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
        [upsertMutation, queryClient, t, apiFilter]
    )

    const executeMasterSave = useCallback(
        async (payload: IMasterKeywordUpsertPayload) => {
            await upsertMasterMutation.mutateAsync(payload)
            toast.success(
                t('config.addInput.saved', 'Keyword saved successfully.')
            )
            queryClient.invalidateQueries({
                queryKey: keywordQueryKeys.all,
            })
        },
        [upsertMasterMutation, queryClient, t]
    )

    // ── Main save handler ──
    const handleSaveBasicInfo = useCallback(() => {
        handleSubmit(
            async (formData) => {
                try {
                    if (isLobFlow) {
                        const masterPayload = buildMasterPayload(formData)
                        await executeMasterSave(masterPayload)
                    } else {
                        const payload = buildPayload(
                            formData,
                            skipCaptionCheckRef.current
                        )
                        lastSavedPayloadRef.current = payload
                        await executeSave(payload)
                        await saveDatasourceIfNeeded(formData)
                    }
                    skipCaptionCheckRef.current = false
                    onSaveSuccess()
                } catch (error) {
                    const similar = extractSimilarKeywords(error)
                    if (similar) {
                        setSimilarKeywords(similar)
                        setShowSimilarModal(true)
                    } else {
                        toast.error(
                            t(
                                'config.addInput.saveFailed',
                                'Failed to save keyword. Please try again.'
                            )
                        )
                    }
                }
            },
            () => {
                toast.error(
                    t(
                        'validation.checkHighlightedFields',
                        'Please check the highlighted fields.'
                    )
                )
            }
        )()
    }, [
        handleSubmit,
        buildPayload,
        buildMasterPayload,
        executeSave,
        executeMasterSave,
        saveDatasourceIfNeeded,
        onSaveSuccess,
        isLobFlow,
        t,
    ])

    // ── Handle selecting an existing keyword from the modal ──
    const handleSelectSimilarKeyword = useCallback(
        async (selected: ISimilarKeyword) => {
            setShowSimilarModal(false)
            setSimilarKeywords([])

            // Update form with selected keyword's caption and re-save
            setValue('keywordcaption', selected.keywordcaption)
            skipCaptionCheckRef.current = true

            const formData = getValues()
            const payload = buildPayload(
                { ...formData, keywordcaption: selected.keywordcaption },
                true
            )

            try {
                await executeSave(payload)
                await saveDatasourceIfNeeded(formData)
                skipCaptionCheckRef.current = false
                // Keep drawer open so user can continue to other tabs
            } catch {
                toast.error(
                    t(
                        'config.addInput.saveFailed',
                        'Failed to save keyword. Please try again.'
                    )
                )
            }
        },
        [
            setValue,
            getValues,
            buildPayload,
            executeSave,
            saveDatasourceIfNeeded,
            t,
        ]
    )

    // ── Handle force save (skip caption check) ──
    const handleForceSave = useCallback(async () => {
        setShowSimilarModal(false)
        setSimilarKeywords([])
        skipCaptionCheckRef.current = true

        const formData = getValues()
        const payload = buildPayload(formData, true)

        try {
            await executeSave(payload)
            await saveDatasourceIfNeeded(formData)
            skipCaptionCheckRef.current = false
            // Keep drawer open so user can continue to other tabs
        } catch {
            toast.error(
                t(
                    'config.addInput.saveFailed',
                    'Failed to save keyword. Please try again.'
                )
            )
        }
    }, [getValues, buildPayload, executeSave, saveDatasourceIfNeeded, t])

    const handleCloseSimilarModal = useCallback(() => {
        setShowSimilarModal(false)
        setSimilarKeywords([])
        // Reset skip flag so next normal save uses false
        skipCaptionCheckRef.current = false
    }, [])

    const tabItems = visibleSubTabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
    }))

    return (
        <div className="flex flex-col h-full">
            <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-700">
                <Tabs
                    tabs={tabItems}
                    activeTab={activeSubTab}
                    onChange={(tabId) =>
                        setActiveSubTab(tabId as NewInputSubTab)
                    }
                    variant="pills"
                    size="sm"
                />
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 p-5">
                {activeSubTab === 'basicInfo' && (
                    <BasicInfoTab apiFilter={apiFilter} isLobFlow={isLobFlow} />
                )}

                {activeSubTab === 'listValues' && isListDataType && (
                    <ListValuesTab
                        keyword={keyword}
                        apiFilter={apiFilter}
                        isLobFlow={isLobFlow}
                    />
                )}

                {activeSubTab === 'dependencies' && (
                    <DependenciesTab
                        keyword={keyword}
                        apiFilter={apiFilter}
                        isAddMode
                    />
                )}

                {activeSubTab === 'dependencyListValues' && isListDataType && (
                    <DependencyListValuesTab
                        keyword={keyword}
                        apiFilter={apiFilter}
                        isAddMode
                    />
                )}

                {activeSubTab === 'customProperties' && (
                    <CustomPropertiesTab
                        apiFilter={apiFilter}
                        onSaveSuccess={onSaveSuccess}
                        isLobFlow={isLobFlow}
                    />
                )}

                {activeSubTab === 'validations' && (
                    <ValidationsTab
                        keyword={keyword}
                        apiFilter={apiFilter}
                        isLobFlow={isLobFlow}
                    />
                )}
            </div>

            {/* Footer - Save button for Basic Info */}
            {activeSubTab === 'basicInfo' && (
                <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex justify-end">
                    <Button
                        variant="primary"
                        size="sm"
                        icon={
                            upsertMutation.isPending ||
                            upsertMasterMutation.isPending ||
                            saveDatasourceMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : skipCaptionCheckRef.current ? (
                                <ShieldAlert className="w-4 h-4" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )
                        }
                        onClick={handleSaveBasicInfo}
                        disabled={
                            upsertMutation.isPending ||
                            upsertMasterMutation.isPending ||
                            saveDatasourceMutation.isPending
                        }
                    >
                        {upsertMutation.isPending ||
                        upsertMasterMutation.isPending ||
                        saveDatasourceMutation.isPending
                            ? t('common.saving', 'Saving...')
                            : skipCaptionCheckRef.current
                              ? t('config.addInput.forceSave', 'Force Save')
                              : t('common.save', 'Save')}
                    </Button>
                </div>
            )}

            {/* Similar Keywords Modal */}
            <SimilarKeywordsModal
                isOpen={showSimilarModal}
                onClose={handleCloseSimilarModal}
                similarKeywords={similarKeywords}
                onSelectKeyword={handleSelectSimilarKeyword}
                onForceSave={handleForceSave}
            />
        </div>
    )
}
