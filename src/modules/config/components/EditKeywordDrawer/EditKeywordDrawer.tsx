import { useQueryClient } from '@tanstack/react-query'
import {
    Edit3,
    Eye,
    Save,
    Loader2,
    ListChecks,
    GitBranch,
    GitMerge,
    Settings2,
    KeyRound,
    ShieldCheck,
} from 'lucide-react'
import React, { useCallback } from 'react'
import { FormProvider } from 'react-hook-form'

import { AccordionItem } from '@/components/ui/Accordion'
import { Button } from '@/components/ui/Button'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { useTranslation } from '@/context/LanguageContext'
import { getSelectedConfig, getUser } from '@/store/authStore'
import toast from '@/utils/toast'

import {
    useUpsertProductKeywordFull,
    useUpsertMasterKeyword,
    useSaveProductKeywordDatasource,
    keywordQueryKeys,
} from '../../hooks/useKeywords'
import type {
    UpsertProductKeywordPayload,
    SaveDatasourcePayload,
    SaveDatasourceItem,
} from '../../services/keywordService'
import type { IMasterKeywordUpsertPayload } from '../../types/inputKeywords/NewKeywordListV1Types'
import type { EditKeywordDrawerProps, NewInputFormData } from '../../types'
import { BasicInfoTab } from '../AddNewInputDrawer/components/BasicInfoTab'
import { CustomPropertiesTab } from '../AddNewInputDrawer/components/CustomPropertiesTab'
import { DependenciesTab } from '../AddNewInputDrawer/components/DependenciesTab'
import { DependencyListValuesTab } from '../AddNewInputDrawer/components/DependencyListValuesTab'
import { ListValuesTab } from '../AddNewInputDrawer/components/ListValuesTab'
import { ValidationsTab } from '../AddNewInputDrawer/components/ValidationsTab'

import { useEditKeywordDrawerLogic } from './useEditKeywordDrawerLogic'

// ============================================================================
// Component
// ============================================================================

export const EditKeywordDrawer: React.FC<EditKeywordDrawerProps> = ({
    isOpen,
    onClose,
    editingKeyword,
    apiFilter,
    isLobFlow = false,
    readOnly = false,
}) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const upsertMutation = useUpsertProductKeywordFull()
    const upsertMasterMutation = useUpsertMasterKeyword()
    const saveDatasourceMutation = useSaveProductKeywordDatasource()

    const logic = useEditKeywordDrawerLogic({
        editingKeyword,
        apiFilter,
        onClose,
    })

    const keyword = logic.form.getValues('keyword')

    // ── Build payload from form data ──
    const buildPayload = useCallback(
        (formData: NewInputFormData): UpsertProductKeywordPayload => {
            if (!editingKeyword) throw new Error('No editing keyword')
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
                skipcaptioncheck: true,
                productkeywords: [
                    {
                        keywordid: editingKeyword.keywordid,
                        metadata:
                            typeof editingKeyword.metadata === 'string'
                                ? editingKeyword.metadata
                                : editingKeyword.metadata
                                  ? JSON.stringify(editingKeyword.metadata)
                                  : null,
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
                        addedby: editingKeyword.addedby || user?.email || '',
                        updatedby: user?.email || null,
                        isdeleted: false,
                        regcode,
                        defaultadditionstep:
                            formData.defaultvalueadditionstep || null,
                        fromeffectivedate: formData.fromeffectivedate || null,
                        toeffectivedate: formData.toeffectivedate || null,
                        companycode,
                        prodtype: apiFilter.prodtype || 'PRODUCT',
                        fromversionid: formData.fromversionid
                            ? Number(formData.fromversionid)
                            : null,
                        toversionid: formData.toversionid
                            ? Number(formData.toversionid)
                            : null,
                        fkkeywordgroupid:
                            editingKeyword.fkkeywordgroupid || null,
                        chkfieldsource: formData.chkfieldsource || null,
                        keywordsection:
                            formData.keywordsectiondropdown ||
                            formData.keywordsection ||
                            null,
                        coveragecode: formData.coveragecode || null,
                        riskitemcode: formData.riskitemcode || null,
                        coverageriskcategory:
                            formData.coverageriskcategory || null,
                    },
                ],
            }
        },
        [editingKeyword, apiFilter]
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
                        prodtype: apiFilter.prodtype || 'PRODUCT',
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
                prodtype: apiFilter.prodtype || 'PRODUCT',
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
                        'config.editInput.datasourceSaved',
                        'Field source configuration saved.'
                    )
                )
            } catch {
                toast.error(
                    t(
                        'config.editInput.datasourceSaveFailed',
                        'Failed to save field source configuration.'
                    )
                )
            }
        },
        [apiFilter, saveDatasourceMutation, t]
    )

    // ── Build LOB flow (master) payload from form data ──
    const buildMasterPayload = useCallback(
        (formData: NewInputFormData): IMasterKeywordUpsertPayload => {
            if (!editingKeyword) throw new Error('No editing keyword')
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
                        addedby: editingKeyword.addedby || user?.email || '',
                        regcode: regcode || companycode,
                        companycode,
                        keywordid: editingKeyword.keywordid,
                        coverageriskcategory:
                            formData.coverageriskcategory || null,
                        coveragecode: formData.coveragecode || null,
                        riskitemcode: formData.riskitemcode || null,
                    },
                ],
            }
        },
        [editingKeyword, apiFilter]
    )

    // ------------------------------------------------------------------
    // Save basic info
    // ------------------------------------------------------------------
    const handleSaveBasicInfo = useCallback(() => {
        if (!editingKeyword) return

        logic.form.handleSubmit(
            async (formData) => {
                try {
                    if (isLobFlow) {
                        const masterPayload = buildMasterPayload(formData)
                        await upsertMasterMutation.mutateAsync(masterPayload)
                    } else {
                        const payload = buildPayload(formData)
                        await upsertMutation.mutateAsync(payload)
                        await saveDatasourceIfNeeded(formData)
                    }
                    toast.success(
                        t(
                            'config.editInput.saved',
                            'Keyword updated successfully.'
                        )
                    )
                    queryClient.invalidateQueries({
                        queryKey: keywordQueryKeys.all,
                    })
                    logic.refreshParentList()
                } catch {
                    toast.error(
                        t(
                            'config.editInput.saveFailed',
                            'Failed to update keyword. Please try again.'
                        )
                    )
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
        editingKeyword,
        logic,
        buildPayload,
        buildMasterPayload,
        upsertMutation,
        upsertMasterMutation,
        queryClient,
        saveDatasourceIfNeeded,
        isLobFlow,
        t,
    ])

    const isSaving =
        upsertMutation.isPending ||
        upsertMasterMutation.isPending ||
        saveDatasourceMutation.isPending

    if (!editingKeyword) return null

    return (
        <SlidePanel
            isOpen={isOpen}
            onClose={logic.handleClose}
            title={
                readOnly
                    ? t('config.editInput.viewTitle', 'View Keyword')
                    : t('config.editInput.title', 'Edit Keyword')
            }
            subtitle={editingKeyword.keyword}
            headerIcon={
                readOnly ? (
                    <Eye className="w-5 h-5" />
                ) : (
                    <Edit3 className="w-5 h-5" />
                )
            }
            size="wide"
            position="right"
            ariaLabel={readOnly ? 'View Keyword Drawer' : 'Edit Keyword Drawer'}
        >
            <FormProvider {...logic.form}>
                <div className="flex-1 overflow-y-auto min-h-0 p-5 space-y-3">
                    {/* ── Basic Info ── */}
                    <AccordionItem
                        id="basicInfo"
                        isOpen={logic.isSectionExpanded('basicInfo')}
                        onToggle={() => logic.toggleSection('basicInfo')}
                        className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                        headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                        bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                        header={
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 dark:text-slate-500">
                                    <KeyRound className="w-4 h-4" />
                                </span>
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'config.editInput.basicInfo',
                                        'Basic Info'
                                    )}
                                </span>
                            </div>
                        }
                    >
                        <BasicInfoTab
                            apiFilter={apiFilter}
                            isEditMode
                            isLobFlow={isLobFlow}
                            readOnly={readOnly}
                        />
                        {readOnly ? null : (
                            <div className="mt-4 pt-3 flex justify-end border-t border-slate-100 dark:border-slate-800">
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={
                                        isSaving ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Save className="w-4 h-4" />
                                        )
                                    }
                                    onClick={handleSaveBasicInfo}
                                    disabled={isSaving}
                                >
                                    {isSaving
                                        ? t('common.saving', 'Saving...')
                                        : t('common.save', 'Save')}
                                </Button>
                            </div>
                        )}
                    </AccordionItem>

                    {/* ── List Values (only for List type) ── */}
                    {logic.isListDataType && (
                        <AccordionItem
                            id="listValues"
                            isOpen={logic.isSectionExpanded('listValues')}
                            onToggle={() => logic.toggleSection('listValues')}
                            className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                            headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                            bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                            header={
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 dark:text-slate-500">
                                        <ListChecks className="w-4 h-4" />
                                    </span>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            'config.editInput.listValues',
                                            'List Values'
                                        )}
                                    </span>
                                </div>
                            }
                        >
                            <ListValuesTab
                                keyword={keyword}
                                apiFilter={apiFilter}
                                isLobFlow={isLobFlow}
                                readOnly={readOnly}
                            />
                        </AccordionItem>
                    )}

                    {/* ── Dependencies (hidden in LOB flow) ── */}
                    {!isLobFlow && (
                        <AccordionItem
                            id="dependencies"
                            isOpen={logic.isSectionExpanded('dependencies')}
                            onToggle={() => logic.toggleSection('dependencies')}
                            className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                            headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                            bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                            header={
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 dark:text-slate-500">
                                        <GitBranch className="w-4 h-4" />
                                    </span>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            'config.editInput.dependencies',
                                            'Dependencies'
                                        )}
                                    </span>
                                </div>
                            }
                        >
                            <DependenciesTab
                                keyword={keyword}
                                apiFilter={apiFilter}
                                readOnly={readOnly}
                            />
                        </AccordionItem>
                    )}

                    {/* ── Dependency List Values (only for List type, hidden in LOB flow) ── */}
                    {!isLobFlow && logic.isListDataType && (
                        <AccordionItem
                            id="depListValues"
                            isOpen={logic.isSectionExpanded('depListValues')}
                            onToggle={() =>
                                logic.toggleSection('depListValues')
                            }
                            className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                            headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                            bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                            header={
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-400 dark:text-slate-500">
                                        <GitMerge className="w-4 h-4" />
                                    </span>
                                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                        {t(
                                            'config.editInput.depListValues',
                                            'Dependency List Values'
                                        )}
                                    </span>
                                </div>
                            }
                        >
                            <DependencyListValuesTab
                                keyword={keyword}
                                apiFilter={apiFilter}
                                readOnly={readOnly}
                            />
                        </AccordionItem>
                    )}

                    {/* ── Custom Properties ── */}
                    <AccordionItem
                        id="customProperties"
                        isOpen={logic.isSectionExpanded('customProperties')}
                        onToggle={() => logic.toggleSection('customProperties')}
                        className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                        headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                        bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                        header={
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 dark:text-slate-500">
                                    <Settings2 className="w-4 h-4" />
                                </span>
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'config.editInput.customProperties',
                                        'Custom Properties'
                                    )}
                                </span>
                            </div>
                        }
                    >
                        <CustomPropertiesTab
                            apiFilter={apiFilter}
                            onSaveSuccess={() => {
                                logic.refreshParentList()
                            }}
                            editingKeyword={editingKeyword}
                            isLobFlow={isLobFlow}
                            readOnly={readOnly}
                        />
                    </AccordionItem>

                    {/* ── Validations (Keyword Property Overrides) ── */}
                    <AccordionItem
                        id="validations"
                        isOpen={logic.isSectionExpanded('validations')}
                        onToggle={() => logic.toggleSection('validations')}
                        className="border rounded-xl overflow-hidden border-slate-200 dark:border-slate-700 transition-all duration-200"
                        headerClassName="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800"
                        bodyClassName="border-t border-slate-200 dark:border-slate-700 p-4"
                        header={
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 dark:text-slate-500">
                                    <ShieldCheck className="w-4 h-4" />
                                </span>
                                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    {t(
                                        'config.editInput.validations',
                                        'Validations'
                                    )}
                                </span>
                            </div>
                        }
                    >
                        <ValidationsTab
                            apiFilter={apiFilter}
                            keyword={keyword}
                            isLobFlow={isLobFlow}
                            readOnly={readOnly}
                        />
                    </AccordionItem>
                </div>
            </FormProvider>
        </SlidePanel>
    )
}

export default EditKeywordDrawer
