/**
 * useAddApiForm - Hook for Add/Edit API form state & handlers
 * Uses React Hook Form + Zod for form management
 */

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from '@/context/LanguageContext'
import { useAuthStore, getUser } from '@/store/authStore'
import { toast } from '@/utils/toast'
import type {
    ApiListItem,
    AddApiSidePanelProps,
    SaveNewApiPayload,
} from '../../../types/apiConfig/apiConfig.types'
import {
    saveNewApi,
    updateApiMaster,
    fetchApiList,
} from '../../../services/APIconfig/ApiConfigService'
import {
    useApiDetail,
    useApiConfigMasters,
    MASTER_TYPES,
} from '../../../hooks/APIconfig/useApiConfig'
import { ADD_API_STEPS } from '../constants/addApiStepsConstant'
import { addApiSchema, type AddApiFormData } from '../schemas/addApi.schema'

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_VALUES: AddApiFormData = {
    apiSource: 'UICONFIG',
    code: '',
    apiCategory: '',
    apiName: '',
    module: 'ALL',
    moduleFormCode: ['ALL'],
    apiLevel: '',
    lob: 'All',
    sublob: 'All',
    transactionCode: 'All',
    productId: 'All',
    companyCode: '',
    requestFormat: 'json',
    responseFormat: 'json',
    requestBody: '',
    responseBody: '',
    endpoints: [
        {
            id: crypto.randomUUID(),
            environment: ['All'],
            methodName: '',
            type: 'Internal',
            url: '',
        },
    ],
    logFilterQuery: '',
    dependentApi: [],
    apiLog: ['NONE'],
    addAdditionalProperties: false,
    addEncryptionDetails: false,
    // Additional Properties
    defaultKeywords: '',
    returnSampleResponse: [],
    persistLogs: '',
    expireDays: '',
    reuseApi: '',
    reuseApiExpiryTime: '',
    // Encryption Details
    encryptionRows: [
        {
            id: crypto.randomUUID(),
            environment: ['All'],
            requestEncryptionCode: [],
            requestEncryptionProp: '',
            requestEncryptionFlag: '',
            apiLog: [],
            apiResponseEncryptionCode: [],
            apiResponseEncryptionProp: '',
            responseEncryptionFlag: '',
        },
    ],
}

// ============================================================================
// Helpers
// ============================================================================

/** Map an API detail response to form data for editing */
function apiItemToFormData(item: ApiListItem): AddApiFormData {
    const str = (key: string): string => String(item[key] ?? '') || ''

    // Map requestdetail array to endpoint rows
    const requestdetail =
        (item['requestdetail'] as Array<Record<string, unknown>>) || []
    const endpoints =
        requestdetail.length > 0
            ? requestdetail.map((rd) => ({
                  id: crypto.randomUUID(),
                  environment: rd.apienvironment
                      ? String(rd.apienvironment).split(',')
                      : ['All'],
                  methodName: String(rd.apiinvokemethodname ?? ''),
                  type: 'Internal' as const,
                  url: String(rd.apiurl ?? ''),
              }))
            : [
                  {
                      id: crypto.randomUUID(),
                      environment: ['All'],
                      methodName: '',
                      type: 'Internal' as const,
                      url: '',
                  },
              ]

    // Extract jsonrequest fields
    const jsonrequest = (item['jsonrequest'] as Record<string, unknown>) || {}
    const metadict = (jsonrequest.metadict as Record<string, unknown>) || {}

    // Parse encryption details
    let encrRows: Record<string, unknown>[] = []
    try {
        const raw = jsonrequest.encrdetails
        if (typeof raw === 'string' && raw.length > 0) {
            encrRows = JSON.parse(raw)
        } else if (Array.isArray(raw)) {
            encrRows = raw as Record<string, unknown>[]
        }
    } catch {
        encrRows = []
    }

    return {
        apiSource: str('apipurpose'),
        code: str('moduleapicode') || item.apicode || '',
        apiCategory: str('apicategory'),
        apiName: item.apiname || '',
        module: str('module') || 'ALL',
        moduleFormCode: str('moduleformcode')
            ? [str('moduleformcode')]
            : ['ALL'],
        apiLevel: str('apilevel'),
        lob: str('lob') || 'All',
        sublob: str('sublob') || 'All',
        transactionCode: str('transactioncode') || 'All',
        productId: item['productid'] ? String(item['productid']) : 'All',
        companyCode: str('companycode'),
        requestFormat: String(jsonrequest.bodytype ?? 'json').toLowerCase(),
        responseFormat: 'json',
        requestBody: jsonrequest.apirequest
            ? String(jsonrequest.apirequest)
            : '',
        responseBody: jsonrequest.sampleresponse
            ? String(jsonrequest.sampleresponse)
            : '',
        endpoints,
        logFilterQuery: String(
            jsonrequest.apilogfilterdataquery ??
                jsonrequest.filterdataquery ??
                ''
        ),
        dependentApi: jsonrequest.dependentapi
            ? String(jsonrequest.dependentapi)
                  .split(',')
                  .map((s: string) => s.trim())
            : [],
        apiLog: jsonrequest.apilog
            ? String(jsonrequest.apilog).split(',')
            : ['NONE'],
        addAdditionalProperties: !!(
            metadict.samplejsonresponse ||
            metadict.ispersistent ||
            metadict.reuseapiresponse ||
            metadict.adddefaultkeywords
        ),
        addEncryptionDetails:
            encrRows.length > 0 &&
            !!(encrRows[0].reqencrcode || encrRows[0].respencrcode),
        defaultKeywords: String(metadict.adddefaultkeywords ?? ''),
        returnSampleResponse: metadict.samplejsonresponse
            ? String(metadict.samplejsonresponse).split(',')
            : [],
        persistLogs:
            'ispersistent' in metadict
                ? metadict.ispersistent
                    ? 'true'
                    : 'false'
                : '',
        expireDays: String(metadict.expiredays ?? ''),
        reuseApi:
            'reuseapiresponse' in metadict
                ? metadict.reuseapiresponse
                    ? 'true'
                    : 'false'
                : '',
        reuseApiExpiryTime: String(metadict.apirespexpirytimems ?? ''),
        encryptionRows:
            encrRows.length > 0
                ? encrRows.map((row: Record<string, unknown>) => ({
                      id: crypto.randomUUID(),
                      environment: row.environment
                          ? String(row.environment).split(',')
                          : ['All'],
                      requestEncryptionCode: row.reqencrcode
                          ? String(row.reqencrcode).split(',')
                          : [],
                      requestEncryptionProp: String(row.reqencrprop ?? ''),
                      requestEncryptionFlag: String(row.reqencrflag ?? ''),
                      apiLog: row.apilog ? String(row.apilog).split(',') : [],
                      apiResponseEncryptionCode: row.respencrcode
                          ? String(row.respencrcode).split(',')
                          : [],
                      apiResponseEncryptionProp: String(row.respencrprop ?? ''),
                      responseEncryptionFlag: String(row.resencrflag ?? ''),
                  }))
                : [
                      {
                          id: crypto.randomUUID(),
                          environment: ['All'],
                          requestEncryptionCode: [],
                          requestEncryptionProp: '',
                          requestEncryptionFlag: '',
                          apiLog: [],
                          apiResponseEncryptionCode: [],
                          apiResponseEncryptionProp: '',
                          responseEncryptionFlag: '',
                      },
                  ],
    }
}

// ============================================================================
// Hook
// ============================================================================

export function useAddApiForm({
    onClose,
    editingApi,
    panelMode = 'add',
}: Pick<AddApiSidePanelProps, 'onClose' | 'editingApi' | 'panelMode'>) {
    const { t } = useTranslation()
    const selectedConfig = useAuthStore((s) => s.selectedConfig)
    const isEditMode = panelMode === 'edit' && !!editingApi

    // Track newly created API item (after first save in add mode)
    const [savedApiItem, setSavedApiItem] = useState<ApiListItem | null>(null)

    // ============ SERVICE NAME → SERVICE CODE MAP ============
    const { data: serviceMasters } = useApiConfigMasters(
        MASTER_TYPES.SERVICEMASTER
    )
    const serviceCodeMap = useMemo(() => {
        const map = new Map<string, string | null>()
        const opts = serviceMasters?.[0]?.validoptions || []
        for (const opt of opts) {
            const name = String(opt['servicename'] ?? '')
            const code = opt['servicecode'] ?? null
            if (name) map.set(name, code as string | null)
        }
        return map
    }, [serviceMasters])

    // ============ FETCH FULL DETAIL FOR EDIT ============
    const { data: apiDetailData } = useApiDetail(
        editingApi?.id || '',
        selectedConfig?.companycode || '',
        isEditMode
    )

    // ============ FORM ============
    const form = useForm<AddApiFormData>({
        resolver: zodResolver(addApiSchema),
        defaultValues: DEFAULT_VALUES,
    })

    const endpointFields = useFieldArray({
        control: form.control,
        name: 'endpoints',
    })

    const encryptionFields = useFieldArray({
        control: form.control,
        name: 'encryptionRows',
    })

    // ============ STEP NAVIGATION ============
    const [currentStep, setCurrentStep] = useState(ADD_API_STEPS[0].id)
    const [visitedSteps, setVisitedSteps] = useState<string[]>(
        isEditMode ? ADD_API_STEPS.map((s) => s.id) : [ADD_API_STEPS[0].id]
    )

    // Pre-fill form when full detail is fetched / reset on open
    useEffect(() => {
        if (isEditMode && apiDetailData) {
            form.reset(apiItemToFormData(apiDetailData))
            setVisitedSteps(ADD_API_STEPS.map((s) => s.id))
        } else if (isEditMode && editingApi) {
            form.reset(apiItemToFormData(editingApi))
            setVisitedSteps(ADD_API_STEPS.map((s) => s.id))
        } else {
            form.reset({
                ...DEFAULT_VALUES,
                companyCode: selectedConfig?.companycode || '',
            })
            setVisitedSteps([ADD_API_STEPS[0].id])
        }
        setCurrentStep(ADD_API_STEPS[0].id)
    }, [
        apiDetailData,
        editingApi,
        panelMode,
        form,
        isEditMode,
        selectedConfig?.companycode,
    ])

    const currentIndex = ADD_API_STEPS.findIndex((s) => s.id === currentStep)
    const isLastStep = currentIndex === ADD_API_STEPS.length - 1

    // ============ ENDPOINT HANDLERS ============
    const handleAddEndpoint = useCallback(() => {
        endpointFields.append({
            id: crypto.randomUUID(),
            environment: ['All'],
            methodName: '',
            type: 'Internal',
            url: '',
        })
    }, [endpointFields])

    const handleRemoveEndpoint = useCallback(
        (index: number) => {
            if (endpointFields.fields.length > 1) {
                endpointFields.remove(index)
            }
        },
        [endpointFields]
    )

    // ============ ENCRYPTION ROW HANDLERS ============
    const handleAddEncryptionRow = useCallback(() => {
        encryptionFields.append({
            id: crypto.randomUUID(),
            environment: ['All'],
            requestEncryptionCode: [],
            requestEncryptionProp: '',
            requestEncryptionFlag: '',
            apiLog: [],
            apiResponseEncryptionCode: [],
            apiResponseEncryptionProp: '',
            responseEncryptionFlag: '',
        })
    }, [encryptionFields])

    const handleRemoveEncryptionRow = useCallback(
        (index: number) => {
            if (encryptionFields.fields.length > 1) {
                encryptionFields.remove(index)
            }
        },
        [encryptionFields]
    )

    // ============ STEP HANDLERS ============
    const handleNext = useCallback(() => {
        if (currentIndex < ADD_API_STEPS.length - 1) {
            const nextStep = ADD_API_STEPS[currentIndex + 1].id
            setVisitedSteps((prev) =>
                prev.includes(nextStep) ? prev : [...prev, nextStep]
            )
            setCurrentStep(nextStep)
        }
    }, [currentIndex])

    const handlePrevious = useCallback(() => {
        if (currentIndex > 0) {
            setCurrentStep(ADD_API_STEPS[currentIndex - 1].id)
        }
    }, [currentIndex])

    const handleStepClick = useCallback(
        (stepId: string) => {
            const targetIndex = ADD_API_STEPS.findIndex((s) => s.id === stepId)
            if (targetIndex <= currentIndex || visitedSteps.includes(stepId)) {
                setCurrentStep(stepId)
            }
        },
        [currentIndex, visitedSteps]
    )

    // ============ SAVE / CLOSE ============
    const queryClient = useQueryClient()
    const [isSaving, setIsSaving] = useState(false)

    const handleClose = useCallback(() => {
        setCurrentStep(ADD_API_STEPS[0].id)
        form.reset({ ...DEFAULT_VALUES })
        setVisitedSteps([ADD_API_STEPS[0].id])
        onClose()
    }, [onClose, form])

    const handleSave = useCallback(
        async (data: AddApiFormData, options?: { skipClose?: boolean }) => {
            const user = getUser()
            const companycode = selectedConfig?.companycode || ''

            const toNull = (val: string | undefined) =>
                !val || val === 'All' ? null : val

            const toNullArray = (arr: string[] | undefined) => {
                if (!arr || arr.length === 0 || arr.includes('All')) return null
                return arr.join(',')
            }

            const payload: SaveNewApiPayload = {
                moduleapicode: data?.code,
                apiname: data?.apiName,
                module: toNull(data?.module ?? undefined),
                moduleformcode: toNullArray(data?.moduleFormCode ?? undefined),
                isdeleted: false,
                requestdetail: (data.endpoints ?? []).map((ep) => ({
                    apiurl: ep?.url || null,
                    apiinvokemethodname: ep?.methodName || null,
                    apienvironment: ep?.environment?.includes('All')
                        ? null
                        : ep?.environment?.join(',') || null,
                    servicecode: serviceCodeMap.has(ep?.type)
                        ? (serviceCodeMap.get(ep?.type) ?? null)
                        : ep?.type || null,
                    requestdetaildeleted: false,
                })),
                jsonrequest: {
                    apirequest: data.requestBody || null,
                    bodytype: (data.requestFormat || 'json').toUpperCase(),
                    sampleresponse: data.responseBody || null,
                    apilogfilterdataquery: data.logFilterQuery || null,
                    dependentapi: toNullArray(data.dependentApi),
                    apilog: toNullArray(data.apiLog),
                    metadict: data?.addAdditionalProperties
                        ? Object.fromEntries(
                              Object.entries({
                                  ...(toNullArray(data?.returnSampleResponse)
                                      ? {
                                            samplejsonresponse: toNullArray(
                                                data?.returnSampleResponse
                                            ),
                                        }
                                      : {}),
                                  ...(data?.persistLogs
                                      ? {
                                            ispersistent:
                                                data?.persistLogs === 'true',
                                        }
                                      : {}),
                                  ...(data?.expireDays
                                      ? { expiredays: data?.expireDays }
                                      : {}),
                                  ...(data?.defaultKeywords
                                      ? {
                                            adddefaultkeywords:
                                                data?.defaultKeywords,
                                        }
                                      : {}),
                                  ...(data?.reuseApi
                                      ? {
                                            reuseapiresponse:
                                                data?.reuseApi === 'true',
                                        }
                                      : {}),
                                  ...(data?.reuseApiExpiryTime
                                      ? {
                                            apirespexpirytimems: Number(
                                                data?.reuseApiExpiryTime
                                            ),
                                        }
                                      : {}),
                              })
                          )
                        : null,
                    encrdetails: data?.addEncryptionDetails
                        ? JSON.stringify(
                              (data.encryptionRows ?? [])
                                  .map((row) => {
                                      const entry: Record<string, unknown> = {}
                                      const env = row.environment?.includes(
                                          'All'
                                      )
                                          ? null
                                          : row.environment?.join(',') || null
                                      if (env) entry.environment = env
                                      if (
                                          row.requestEncryptionCode?.length &&
                                          !row.requestEncryptionCode.includes(
                                              ''
                                          )
                                      )
                                          entry.reqencrcode =
                                              row.requestEncryptionCode.join(
                                                  ','
                                              )
                                      if (
                                          row.apiResponseEncryptionCode
                                              ?.length &&
                                          !row.apiResponseEncryptionCode.includes(
                                              ''
                                          )
                                      )
                                          entry.respencrcode =
                                              row.apiResponseEncryptionCode.join(
                                                  ','
                                              )
                                      if (row.requestEncryptionProp)
                                          entry.reqencrprop =
                                              row.requestEncryptionProp
                                      if (row.apiResponseEncryptionProp)
                                          entry.respencrprop =
                                              row.apiResponseEncryptionProp
                                      if (
                                          row.apiLog?.length &&
                                          !row.apiLog.includes('')
                                      )
                                          entry.apilog = row.apiLog.join(',')
                                      if (row.requestEncryptionFlag)
                                          entry.reqencrflag =
                                              row.requestEncryptionFlag
                                      if (row.responseEncryptionFlag)
                                          entry.resencrflag =
                                              row.responseEncryptionFlag
                                      return Object.keys(entry).length > 0
                                          ? entry
                                          : null
                                  })
                                  .filter(Boolean)
                          )
                        : null,
                },
                apiheaders: '',
                requiredparams: '',
                regcode: '',
                addedby: user?.email || '',
                updatedby: '',
                productid: toNull(data.productId),
                lob: toNull(data.lob),
                sublob: toNull(data.sublob),
                transactioncode: toNull(data.transactionCode),
                apipurpose: data.apiSource || 'UICONFIG',
                apicategory: data.apiCategory || '',
                apilevel: data.apiLevel || '',
                companycode,
                existingcompanycode: companycode,
                effectivedate: '',
            }

            setIsSaving(true)
            try {
                if (isEditMode && editingApi) {
                    // Edit mode: use update API
                    const originalRequestDetail =
                        ((apiDetailData || editingApi)[
                            'requestdetail'
                        ] as Array<Record<string, unknown>>) || []

                    await updateApiMaster({
                        ...payload,
                        id: editingApi.id,
                        rider: 0,
                        requestdetail: payload.requestdetail.map((rd, idx) => ({
                            ...rd,
                            requestdetailid: originalRequestDetail[idx]
                                ? Number(
                                      originalRequestDetail[idx].requestdetailid
                                  )
                                : undefined,
                        })),
                    })
                    toast.success(
                        t(
                            'config.apiConfig.apiUpdated',
                            'API updated successfully'
                        )
                    )
                } else {
                    await saveNewApi(payload)
                    // Fetch API list to get the jsonuploadid of the just-created API
                    const apiList = await fetchApiList(
                        {
                            productid: toNull(data.productId),
                            lob: toNull(data.lob),
                            sublob: toNull(data.sublob),
                            transactioncode: toNull(data.transactionCode),
                            effectivedate: null,
                            versionid: 1,
                            companycode,
                            filterparam: { noofrecord: -1 },
                        },
                        data.apiSource || null
                    )
                    const createdItem = apiList.find(
                        (item) => item.apicode === data.code
                    )
                    if (createdItem) setSavedApiItem(createdItem)
                    toast.success(
                        t('config.apiConfig.apiSaved', 'API saved successfully')
                    )
                }
                await queryClient.invalidateQueries({ queryKey: ['apiList'] })
                await queryClient.invalidateQueries({ queryKey: ['apiGroups'] })
                if (isEditMode && editingApi) {
                    await queryClient.invalidateQueries({
                        queryKey: ['apiDetail', editingApi.id],
                    })
                }
                if (!options?.skipClose) {
                    handleClose()
                }
            } catch {
                toast.error(
                    t('config.apiConfig.apiSaveFailed', 'Failed to save API')
                )
            } finally {
                setIsSaving(false)
            }
        },
        [
            selectedConfig?.companycode,
            t,
            queryClient,
            handleClose,
            isEditMode,
            editingApi,
            apiDetailData,
            serviceCodeMap,
        ]
    )

    return {
        t,
        form,
        isEditMode,
        panelMode,
        currentStep,
        visitedSteps,
        currentIndex,
        isLastStep,
        endpointFields,
        encryptionFields,
        handleAddEndpoint,
        handleRemoveEndpoint,
        handleAddEncryptionRow,
        handleRemoveEncryptionRow,
        handleNext,
        handlePrevious,
        handleStepClick,
        isSaving,
        handleSave,
        savedApiItem,
        handleClose,
    }
}
